import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { contactSchema } from "@/lib/contact-schema";
import {
  buildPortfolioNotificationEmail,
  buildVisitorAcknowledgementEmail,
} from "@/lib/email-templates";
import {
  attachRateLimitHeaders,
  enforceRateLimit,
  parseJsonWithSizeLimit,
} from "@/lib/rate-limit";
import { personalInfo } from "@/data/portfolio";

export const runtime = "nodejs";

const RECENT_SUBMISSIONS = new Map<string, number>();
const DUPLICATE_WINDOW_MS = 30_000;

const CONTACT_RATE_LIMIT = {
  namespace: "contact",
  cookieName: "__portfolio_contact_rl",
  windowMs: 10 * 60 * 1000,
  maxRequests: 8,
} as const;

function isDuplicateSubmission(key: string): boolean {
  const now = Date.now();
  for (const [k, ts] of RECENT_SUBMISSIONS.entries()) {
    if (now - ts > DUPLICATE_WINDOW_MS) {
      RECENT_SUBMISSIONS.delete(k);
    }
  }
  const previous = RECENT_SUBMISSIONS.get(key);
  if (previous && now - previous < DUPLICATE_WINDOW_MS) {
    return true;
  }
  RECENT_SUBMISSIONS.set(key, now);
  return false;
}

function hasExcessiveSpamLinks(message: string): boolean {
  const urlMatches = message.match(/https?:\/\/|www\./gi);
  return (urlMatches?.length ?? 0) > 8;
}

function formatIstTimestamp(date: Date): string {
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: personalInfo.coordinates.timezone,
      dateStyle: "medium",
      timeStyle: "medium",
      hour12: true,
    }).format(date) + " IST"
  );
}

function resolveSenderHeader(smtpUser: string, customFrom?: string): string {
  const trimmed = customFrom?.trim();
  if (!trimmed) {
    return `"${personalInfo.name} Portfolio" <${smtpUser}>`;
  }
  if (trimmed.includes("<") && trimmed.includes(">")) {
    return trimmed;
  }
  if (trimmed.includes("@")) {
    return `"${personalInfo.name} Portfolio" <${trimmed}>`;
  }
  return `"${trimmed.replace(/"/g, "")}" <${smtpUser}>`;
}

function buildSmtpErrorResponse(smtpError: unknown, logLabel: string) {
  const errObj = smtpError as { code?: string; responseCode?: number; message?: string };
  const rawMessage = errObj?.message || "SMTP delivery failed.";
  const isAuthFailure =
    errObj?.code === "EAUTH" ||
    errObj?.responseCode === 535 ||
    /Invalid login|BadCredentials|Application-specific password|Username and Password not accepted/i.test(
      rawMessage
    );
  const isTimeout =
    errObj?.code === "ETIMEDOUT" ||
    errObj?.code === "ECONNECTION" ||
    /timeout/i.test(rawMessage);

  console.error(logLabel, {
    code: errObj?.code,
    responseCode: errObj?.responseCode,
    message: rawMessage,
  });

  return NextResponse.json(
    {
      status: "failed",
      code: isAuthFailure
        ? "SMTP_AUTH_FAILED"
        : isTimeout
          ? "SMTP_CONNECTION_TIMEOUT"
          : "SMTP_DELIVERY_FAILED",
      configurationBlocker: isAuthFailure,
      error: isAuthFailure
        ? "Gmail SMTP authentication failed. Verify 2-Step Verification is enabled and SMTP_PASS is a valid 16-character Google App Password."
        : isTimeout
          ? "Could not reach Gmail SMTP (outbound ports 587/465 timed out on this network). Try another network or Vercel deployment, or contact Owais directly via email or WhatsApp."
          : "Unable to send email via Gmail SMTP right now. Please try again shortly or reach out directly.",
    },
    { status: isAuthFailure ? 503 : 502 }
  );
}

export async function POST(request: Request) {
  try {
    const rateLimit = await enforceRateLimit(request, CONTACT_RATE_LIMIT);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          status: "failed",
          code: "RATE_LIMIT_EXCEEDED",
          error:
            "Too many contact requests from this connection. Please wait a few minutes before trying again.",
        },
        {
          status: 429,
          headers: rateLimit.retryAfterSec
            ? { "Retry-After": String(rateLimit.retryAfterSec) }
            : undefined,
        }
      );
    }

    const bodyResult = await parseJsonWithSizeLimit(request, 32_768);
    if (!bodyResult.ok) {
      return NextResponse.json(
        {
          status: "failed",
          error: bodyResult.error,
        },
        { status: bodyResult.status }
      );
    }
    const body = bodyResult.data;

    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          status: "failed",
          error: "Please correct the highlighted fields and try again.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Honeypot spam trap
    if (data.website && data.website.trim().length > 0) {
      return NextResponse.json(
        {
          status: "failed",
          code: "SPAM_DETECTED",
          error: "Submission rejected.",
        },
        { status: 400 }
      );
    }

    // Excessive-URL spam heuristic
    if (hasExcessiveSpamLinks(data.message)) {
      return NextResponse.json(
        {
          status: "failed",
          code: "SPAM_DETECTED",
          error: "Message contains too many links. Please keep your enquiry concise.",
        },
        { status: 400 }
      );
    }

    const submissionKey = `${data.email.toLowerCase()}::${data.subject.toLowerCase()}`;
    if (isDuplicateSubmission(submissionKey)) {
      return NextResponse.json(
        {
          status: "failed",
          code: "DUPLICATE_SUBMISSION",
          error:
            "This enquiry was just submitted. Please wait 30 seconds before sending again.",
        },
        { status: 429 }
      );
    }

    const smtpHost = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
    const parsedPort = Number(process.env.SMTP_PORT?.trim() || "587");
    const smtpPort = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 587;
    const smtpSecure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === "true"
        : smtpPort === 465;

    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.replace(/\s+/g, "").trim();
    const contactEmail = process.env.CONTACT_EMAIL?.trim() || personalInfo.email;

    if (!smtpUser || !smtpPass) {
      return NextResponse.json(
        {
          status: "failed",
          code: "SMTP_NOT_CONFIGURED",
          configurationBlocker: true,
          error:
            "Gmail SMTP credentials (SMTP_USER / SMTP_PASS) are not configured on the server yet. Add your Gmail address and Google App Password in environment settings, or reach out directly via email or WhatsApp.",
        },
        { status: 503 }
      );
    }

    const fromHeader = resolveSenderHeader(smtpUser, process.env.EMAIL_FROM);
    const now = new Date();
    const submittedAtIst = formatIstTimestamp(now);
    const submittedAtIso = now.toISOString();

    const createSmtpTransporter = (port: number, secure: boolean) =>
      nodemailer.createTransport({
        host: smtpHost,
        port,
        secure,
        requireTLS:
          !secure &&
          (process.env.SMTP_REQUIRE_TLS === "true" ||
            smtpHost.toLowerCase().includes("gmail.com")),
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
        tls: {
          servername: smtpHost,
        },
        connectionTimeout: 6_000,
        greetingTimeout: 6_000,
        socketTimeout: 12_000,
      });

    let activeTransporter = createSmtpTransporter(smtpPort, smtpSecure);

    const notification = buildPortfolioNotificationEmail(
      data,
      submittedAtIst,
      submittedAtIso
    );

    const mailPayload = {
      from: fromHeader,
      to: contactEmail,
      replyTo: data.email,
      subject: notification.subject,
      html: notification.html,
      text: notification.text,
    };

    let primaryInfo;
    try {
      primaryInfo = await activeTransporter.sendMail(mailPayload);
    } catch (smtpError) {
      const errObj = smtpError as { code?: string };
      const isNetworkTimeout =
        errObj?.code === "ETIMEDOUT" ||
        errObj?.code === "ECONNRESET" ||
        errObj?.code === "ESOCKET" ||
        errObj?.code === "ECONNECTION";

      if (isNetworkTimeout && smtpHost === "smtp.gmail.com" && (smtpPort === 465 || smtpPort === 587)) {
        const fallbackPort = smtpPort === 465 ? 587 : 465;
        try {
          activeTransporter = createSmtpTransporter(fallbackPort, fallbackPort === 465);
          primaryInfo = await activeTransporter.sendMail(mailPayload);
        } catch (fallbackError) {
          return buildSmtpErrorResponse(fallbackError, "Gmail SMTP fallback delivery failed:");
        }
      } else {
        return buildSmtpErrorResponse(smtpError, "Gmail SMTP primary delivery failed:");
      }
    }

    const acceptedList = Array.isArray(primaryInfo.accepted) ? primaryInfo.accepted : [];
    if (!primaryInfo.messageId || acceptedList.length === 0) {
      return NextResponse.json(
        {
          status: "failed",
          code: "SMTP_REJECTED",
          error: "SMTP server did not accept the recipient address.",
        },
        { status: 502 }
      );
    }

    // Optional visitor acknowledgement email (best-effort after primary delivery succeeds)
    const wantConfirmation = data.sendConfirmation ?? true;
    let acknowledgement: {
      requested: boolean;
      status: "accepted" | "failed" | "skipped";
      messageId?: string;
      note?: string;
    } = {
      requested: wantConfirmation,
      status: "skipped",
    };

    if (wantConfirmation) {
      try {
        const ack = buildVisitorAcknowledgementEmail(data, submittedAtIst);
        const ackInfo = await activeTransporter.sendMail({
          from: fromHeader,
          to: data.email,
          replyTo: contactEmail,
          subject: ack.subject,
          html: ack.html,
          text: ack.text,
        });

        const ackAccepted = Array.isArray(ackInfo.accepted) ? ackInfo.accepted : [];
        if (ackInfo.messageId && ackAccepted.length > 0) {
          acknowledgement = {
            requested: true,
            status: "accepted",
            messageId: ackInfo.messageId,
          };
        } else {
          acknowledgement = {
            requested: true,
            status: "failed",
            note: "Visitor confirmation copy was not accepted by SMTP.",
          };
        }
      } catch (ackErr) {
        const ackMsg = ackErr instanceof Error ? ackErr.message : "SMTP error";
        console.warn("Visitor acknowledgement email skipped:", ackMsg);
        acknowledgement = {
          requested: true,
          status: "failed",
          note: "Primary message was delivered; visitor confirmation copy could not be dispatched.",
        };
      }
    }

    return attachRateLimitHeaders(
      NextResponse.json(
        {
          status: "accepted",
          message:
            "Thank you for reaching out! Your message has been submitted successfully. I will get back to you as soon as possible.",
          delivery: {
            provider: "gmail-smtp",
            state: "accepted",
            confirmedInboxDelivery: false,
            messageId: primaryInfo.messageId,
            recipient: contactEmail,
            submittedAt: submittedAtIst,
            note: "Accepted by Gmail SMTP server for delivery (inbox placement occurs asynchronously).",
          },
          acknowledgement,
        },
        { status: 200 }
      ),
      rateLimit
    );
  } catch (error) {
    console.error("Contact API unexpected error:", error);
    return NextResponse.json(
      {
        status: "failed",
        error: "An unexpected server error occurred while processing your message.",
      },
      { status: 500 }
    );
  }
}
