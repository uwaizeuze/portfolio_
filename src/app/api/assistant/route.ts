import { NextResponse } from "next/server";
import { z } from "zod";
import { runPortfolioAgent } from "@/lib/ai-agent";
import {
  attachRateLimitHeaders,
  enforceRateLimit,
  parseJsonWithSizeLimit,
} from "@/lib/rate-limit";

const assistantRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Please enter a question.")
    .max(800, "Question must be 800 characters or fewer."),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().max(1200),
      })
    )
    .max(8)
    .optional()
    .default([]),
  stream: z.boolean().optional().default(false),
});

const ASSISTANT_RATE_LIMIT = {
  namespace: "assistant",
  cookieName: "__portfolio_ai_rl",
  windowMs: 5 * 60 * 1000,
  maxRequests: 25,
} as const;

export async function POST(request: Request) {
  try {
    const rateLimit = await enforceRateLimit(request, ASSISTANT_RATE_LIMIT);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "Too many assistant requests. Please wait a moment before asking again.",
          code: "RATE_LIMIT_EXCEEDED",
        },
        {
          status: 429,
          headers: rateLimit.retryAfterSec
            ? { "Retry-After": String(rateLimit.retryAfterSec) }
            : undefined,
        }
      );
    }

    const bodyResult = await parseJsonWithSizeLimit(request, 16_384);
    if (!bodyResult.ok) {
      return NextResponse.json(
        { error: bodyResult.error },
        { status: bodyResult.status }
      );
    }

    const parsed = assistantRequestSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please enter a valid question.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { message, history, stream } = parsed.data;
    const agentResult = await runPortfolioAgent({ message, history });

    if (!stream) {
      return attachRateLimitHeaders(
        NextResponse.json(agentResult),
        rateLimit
      );
    }

    // Stream structured SSE events (tool execution records -> text chunks -> metadata -> done)
    const encoder = new TextEncoder();
    const sseStream = new ReadableStream({
      async start(controller) {
        const emit = (event: string, data: unknown) => {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        };

        for (const toolRec of agentResult.executedTools) {
          emit("tool", toolRec);
        }

        const tokens = agentResult.reply.split(/(\s+)/);
        const chunkSize = 6;
        for (let i = 0; i < tokens.length; i += chunkSize) {
          const piece = tokens.slice(i, i + chunkSize).join("");
          emit("delta", { text: piece });
          await new Promise((r) => setTimeout(r, 12));
        }

        emit("meta", {
          mode: agentResult.mode,
          providerNotice: agentResult.providerNotice,
          executedTools: agentResult.executedTools,
          toolActions: agentResult.toolActions,
          suggestedActions: agentResult.suggestedActions,
        });
        emit("done", { ok: true });
        controller.close();
      },
    });

    const response = new NextResponse(sseStream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
    return attachRateLimitHeaders(response, rateLimit);
  } catch (error) {
    console.error("Portfolio assistant API error:", error);
    return NextResponse.json(
      { error: "Unable to process assistant request right now." },
      { status: 500 }
    );
  }
}
