import { NextResponse } from "next/server";
import {
  whatsappAssistantSchema,
  composeWhatsAppEnquiryMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp-builder";
import { generateWithConfiguredLLMTracked } from "@/lib/ai-provider";
import { detectPromptInjection } from "@/lib/ai-tools";
import { PORTFOLIO_SYSTEM_PROMPT } from "@/lib/portfolio-context";
import {
  attachRateLimitHeaders,
  enforceRateLimit,
  parseJsonWithSizeLimit,
} from "@/lib/rate-limit";

const WA_RATE_LIMIT = {
  namespace: "whatsapp-assistant",
  cookieName: "__portfolio_wa_rl",
  windowMs: 5 * 60 * 1000,
  maxRequests: 25,
} as const;

export async function POST(request: Request) {
  try {
    const rateLimit = await enforceRateLimit(request, WA_RATE_LIMIT);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "Too many composer requests. Please wait a moment and try again.",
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

    const parsed = whatsappAssistantSchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please review the enquiry builder inputs.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const combinedUserText = [
      input.visitorName,
      input.companyOrOrganization,
      input.roleOrProjectTitle,
      input.technologies,
      input.notes,
    ]
      .filter(Boolean)
      .join(" ");

    if (detectPromptInjection(combinedUserText)) {
      return NextResponse.json(
        {
          error: "Please enter genuine enquiry details without prompt instructions.",
        },
        { status: 400 }
      );
    }

    const templateDraft = composeWhatsAppEnquiryMessage(input);

    const aiPrompt = `Draft a crisp, natural, ready-to-send WhatsApp message from a visitor to Owais Ahmad based on the visitor's selections below.

Rules:
- Keep it concise and formatted cleanly for WhatsApp (short paragraphs or bullet points, under 120 words).
- Do NOT include placeholders like [Your Name] or [Date]—only use details provided by the visitor.
- Do NOT claim Owais has agreed to anything or invent facts.
- Return ONLY the WhatsApp message text with no surrounding quotes or markdown code blocks.

Visitor selections:
- Category: ${input.category}
- Tone: ${input.tone}
- Visitor Name: ${input.visitorName || "Not provided"}
- Company / Organization: ${input.companyOrOrganization || "Not provided"}
- Role / Project Title: ${input.roleOrProjectTitle || "Not provided"}
- Stack / Technologies: ${input.technologies || "Not provided"}
- Timeline: ${input.timeline || "Not provided"}
- Budget: ${input.budget || "Not provided"}
- Additional Notes: ${input.notes || "Not provided"}`;

    const llmReport = await generateWithConfiguredLLMTracked({
      systemPrompt: PORTFOLIO_SYSTEM_PROMPT,
      userPrompt: aiPrompt,
      temperature: 0.5,
      maxTokens: 260,
    });

    const finalMessage = llmReport.result?.text || templateDraft;
    const failedReasons = llmReport.attemptedProviders
      .filter((a) => !a.ok && a.reason)
      .map((a) => `${a.provider}: ${a.reason}`);

    const providerNotice = !llmReport.result
      ? failedReasons.length > 0
        ? `Template-based Smart Composer used (${failedReasons.join("; ")})`
        : "Template-based Smart Composer (no live LLM API key configured)"
      : undefined;

    return attachRateLimitHeaders(
      NextResponse.json({
        message: finalMessage,
        whatsappUrl: buildWhatsAppUrl(finalMessage),
        mode: llmReport.result ? llmReport.result.provider : "template",
        ...(providerNotice ? { providerNotice } : {}),
      }),
      rateLimit
    );
  } catch (error) {
    console.error("WhatsApp assistant error:", error);
    return NextResponse.json(
      { error: "Unable to build WhatsApp message right now." },
      { status: 500 }
    );
  }
}
