export interface LLMGenerationResult {
  text: string;
  provider: "gemini" | "openai";
}

export interface LLMAttemptReport {
  result: LLMGenerationResult | null;
  attemptedProviders: Array<{
    provider: "gemini" | "openai";
    ok: boolean;
    reason?: string;
  }>;
}

interface GenerateParams {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
}

export function getConfiguredLLMProviders(): Array<"gemini" | "openai"> {
  const providers: Array<"gemini" | "openai"> = [];
  if (process.env.GEMINI_API_KEY?.trim()) providers.push("gemini");
  if (process.env.OPENAI_API_KEY?.trim()) providers.push("openai");
  return providers;
}

export async function generateWithConfiguredLLMTracked({
  systemPrompt,
  userPrompt,
  temperature = 0.4,
  maxTokens = 450,
}: GenerateParams): Promise<LLMAttemptReport> {
  const attemptedProviders: LLMAttemptReport["attemptedProviders"] = [];

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
          },
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = json.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("")
          .trim();

        if (text) {
          attemptedProviders.push({ provider: "gemini", ok: true });
          return { result: { text, provider: "gemini" }, attemptedProviders };
        }
        attemptedProviders.push({
          provider: "gemini",
          ok: false,
          reason: "Empty response payload from Gemini API",
        });
      } else {
        attemptedProviders.push({
          provider: "gemini",
          ok: false,
          reason: `Gemini API returned HTTP ${res.status}`,
        });
      }
    } catch (err) {
      attemptedProviders.push({
        provider: "gemini",
        ok: false,
        reason: err instanceof Error ? err.name : "Gemini request error",
      });
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature,
          max_tokens: maxTokens,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = json.choices?.[0]?.message?.content?.trim();
        if (text) {
          attemptedProviders.push({ provider: "openai", ok: true });
          return { result: { text, provider: "openai" }, attemptedProviders };
        }
        attemptedProviders.push({
          provider: "openai",
          ok: false,
          reason: "Empty response payload from OpenAI API",
        });
      } else {
        attemptedProviders.push({
          provider: "openai",
          ok: false,
          reason: `OpenAI API returned HTTP ${res.status}`,
        });
      }
    } catch (err) {
      attemptedProviders.push({
        provider: "openai",
        ok: false,
        reason: err instanceof Error ? err.name : "OpenAI request error",
      });
    }
  }

  return { result: null, attemptedProviders };
}

export async function generateWithConfiguredLLM(
  params: GenerateParams
): Promise<LLMGenerationResult | null> {
  const report = await generateWithConfiguredLLMTracked(params);
  return report.result;
}
