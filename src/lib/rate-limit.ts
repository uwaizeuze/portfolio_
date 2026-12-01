import crypto from "node:crypto";
import { NextResponse } from "next/server";

export interface RateLimitPolicy {
  namespace: string;
  cookieName: string;
  windowMs: number;
  maxRequests: number;
}

export interface RateLimitOutcome {
  allowed: boolean;
  remaining: number;
  retryAfterSec?: number;
  setCookieHeader?: string;
}

const MEMORY_WINDOWS = new Map<string, number[]>();

function getHmacSecret(): string {
  const g = globalThis as typeof globalThis & { __portfolioRlSecret?: string };
  if (process.env.RATE_LIMIT_SECRET?.trim()) {
    return process.env.RATE_LIMIT_SECRET.trim();
  }
  if (!g.__portfolioRlSecret) {
    g.__portfolioRlSecret = crypto.randomBytes(32).toString("hex");
  }
  return g.__portfolioRlSecret;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getHmacSecret())
    .update(payload)
    .digest("base64url");
}

function readSignedWindow(
  cookieVal: string | undefined,
  cutoff: number
): number[] {
  if (!cookieVal) return [];
  const dot = cookieVal.indexOf(".");
  if (dot === -1) return [];
  const payload = cookieVal.slice(0, dot);
  const sig = cookieVal.slice(dot + 1);
  const expected = signPayload(payload);

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return [];
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (ts): ts is number => typeof ts === "number" && Number.isFinite(ts) && ts > cutoff
    );
  } catch {
    return [];
  }
}

function buildSignedCookie(
  cookieName: string,
  timestamps: number[],
  windowMs: number
): string {
  const payload = Buffer.from(JSON.stringify(timestamps)).toString("base64url");
  const sig = signPayload(payload);
  const value = encodeURIComponent(`${payload}.${sig}`);
  const maxAge = Math.ceil(windowMs / 1000);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookieName}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`;
}

async function checkUpstashSlidingWindow(
  key: string,
  now: number,
  windowMs: number,
  maxRequests: number
): Promise<{ allowed: boolean; count: number } | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  try {
    const cutoff = now - windowMs;
    const member = `${now}-${crypto.randomUUID()}`;
    const res = await fetch(`${url.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(2500),
      body: JSON.stringify([
        ["ZREMRANGEBYSCORE", key, 0, cutoff],
        ["ZCARD", key],
        ["ZADD", key, now, member],
        ["PEXPIRE", key, windowMs],
      ]),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result?: number }>;
    const currentCount = Number(data?.[1]?.result ?? 0);
    return {
      allowed: currentCount < maxRequests,
      count: currentCount + 1,
    };
  } catch {
    return null;
  }
}

export async function enforceRateLimit(
  request: Request,
  policy: RateLimitPolicy
): Promise<RateLimitOutcome> {
  const now = Date.now();
  const cutoff = now - policy.windowMs;
  const ip = getClientIp(request);

  // 1. Optional distributed Upstash Redis check (cross-instance global limit)
  const upstashResult = await checkUpstashSlidingWindow(
    `rl:${policy.namespace}:${ip}`,
    now,
    policy.windowMs,
    policy.maxRequests
  );
  if (upstashResult && !upstashResult.allowed) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.ceil(policy.windowMs / 1000),
    };
  }

  // 2. Per-instance in-memory sliding window
  const memKey = `${policy.namespace}:${ip}`;
  for (const [k, list] of MEMORY_WINDOWS.entries()) {
    const pruned = list.filter((ts) => ts > cutoff);
    if (pruned.length === 0) MEMORY_WINDOWS.delete(k);
    else MEMORY_WINDOWS.set(k, pruned);
  }
  const memHistory = MEMORY_WINDOWS.get(memKey) ?? [];

  // 3. Stateless HMAC-signed cookie window (travels across Vercel cold starts)
  const cookies = parseCookies(request.headers.get("cookie"));
  const cookieHistory = readSignedWindow(cookies[policy.cookieName], cutoff);

  const effectiveCount = Math.max(memHistory.length, cookieHistory.length);
  if (effectiveCount >= policy.maxRequests) {
    const oldest = Math.min(
      memHistory[0] ?? now,
      cookieHistory[0] ?? now
    );
    const retryAfterSec = Math.max(1, Math.ceil((oldest + policy.windowMs - now) / 1000));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec,
    };
  }

  const nextMem = [...memHistory, now];
  MEMORY_WINDOWS.set(memKey, nextMem);

  const nextCookie = [...cookieHistory, now];
  const setCookieHeader = buildSignedCookie(
    policy.cookieName,
    nextCookie,
    policy.windowMs
  );

  return {
    allowed: true,
    remaining: Math.max(0, policy.maxRequests - Math.max(nextMem.length, nextCookie.length)),
    setCookieHeader,
  };
}

export function attachRateLimitHeaders(
  response: NextResponse,
  outcome: RateLimitOutcome
): NextResponse {
  if (outcome.setCookieHeader) {
    response.headers.append("Set-Cookie", outcome.setCookieHeader);
  }
  response.headers.set("X-RateLimit-Remaining", String(outcome.remaining));
  return response;
}

export async function parseJsonWithSizeLimit(
  request: Request,
  maxBytes = 32_768
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; status: 400 | 413; error: string }
> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: "Request payload exceeds the allowed size limit.",
    };
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, status: 400, error: "Unable to read request body." };
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: "Request payload exceeds the allowed size limit.",
    };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON request body." };
  }
}
