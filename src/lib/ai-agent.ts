import {
  AGENT_TOOL_DESCRIPTIONS,
  detectPromptInjection,
  executeAgentTool,
  type AgentToolAction,
  type AgentToolName,
  type ToolExecutionRecord,
} from "@/lib/ai-tools";
import { PORTFOLIO_SYSTEM_PROMPT } from "@/lib/portfolio-context";
import { personalInfo } from "@/data/portfolio";

export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AgentRunResult {
  reply: string;
  mode: "gemini" | "openai" | "tool_fallback" | "guardrail";
  providerNotice?: string;
  executedTools: ToolExecutionRecord[];
  toolActions: AgentToolAction[];
  suggestedActions: Array<{ label: string; href: string; external?: boolean }>;
}

const MAX_TOOL_ITERATIONS = 4;

const TOOL_SYSTEM_INSTRUCTIONS = `${PORTFOLIO_SYSTEM_PROMPT}

TOOL USAGE RULES:
- Use the provided tools whenever retrieving experience, skills, projects, resume links, contact channels, navigating sections, or staging WhatsApp/Contact enquiries.
- NEVER invent facts, metrics, GitHub URLs, or claim an email or WhatsApp message was already sent—only report that an action has been prepared or staged for explicit visitor confirmation.
- Format responses cleanly in concise Markdown (short paragraphs, **bold** emphasis, and bullet lists).`;

async function runOpenAIToolLoop(
  message: string,
  history: ConversationMessage[]
): Promise<{ ok: true; result: Omit<AgentRunResult, "suggestedActions"> } | { ok: false; reason: string }> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return { ok: false, reason: "OPENAI_API_KEY not set" };

  const tools = (Object.keys(AGENT_TOOL_DESCRIPTIONS) as AgentToolName[]).map((name) => ({
    type: "function",
    function: {
      name,
      description: AGENT_TOOL_DESCRIPTIONS[name].description,
      parameters: AGENT_TOOL_DESCRIPTIONS[name].parameters,
    },
  }));

  const messages: Array<Record<string, unknown>> = [
    { role: "system", content: TOOL_SYSTEM_INSTRUCTIONS },
    ...history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: message },
  ];

  const executedTools: ToolExecutionRecord[] = [];
  const toolActions: AgentToolAction[] = [];
  const seenSignatures = new Set<string>();

  for (let step = 0; step < MAX_TOOL_ITERATIONS; step++) {
    let res: Response;
    try {
      res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.25,
          max_tokens: 450,
          tools,
          tool_choice: "auto",
          messages,
        }),
      });
    } catch (err) {
      return { ok: false, reason: err instanceof Error ? err.name : "OpenAI request failed" };
    }

    if (!res.ok) {
      return { ok: false, reason: `OpenAI API returned HTTP ${res.status}` };
    }

    const json = (await res.json()) as {
      choices?: Array<{
        message?: {
          content?: string | null;
          tool_calls?: Array<{
            id: string;
            function?: { name?: string; arguments?: string };
          }>;
        };
      }>;
    };

    const assistantMsg = json.choices?.[0]?.message;
    if (!assistantMsg) {
      return { ok: false, reason: "OpenAI returned empty message" };
    }

    const toolCalls = assistantMsg.tool_calls ?? [];
    if (toolCalls.length === 0) {
      const reply = (assistantMsg.content ?? "").trim();
      if (!reply) return { ok: false, reason: "OpenAI returned empty text" };
      return {
        ok: true,
        result: {
          reply,
          mode: "openai",
          executedTools,
          toolActions,
        },
      };
    }

    messages.push({
      role: "assistant",
      content: assistantMsg.content ?? null,
      tool_calls: toolCalls,
    });

    for (const tc of toolCalls) {
      const name = tc.function?.name ?? "";
      const rawArgsStr = tc.function?.arguments ?? "{}";
      const sig = `${name}:${rawArgsStr}`;

      let parsedArgs: unknown = {};
      try {
        parsedArgs = JSON.parse(rawArgsStr);
      } catch {
        parsedArgs = null;
      }

      if (seenSignatures.has(sig)) {
        executedTools.push({
          tool: name,
          ok: false,
          summary: "Blocked duplicate tool loop",
        });
        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify({ ok: false, error: "Duplicate tool call suppressed" }),
        });
        continue;
      }
      seenSignatures.add(sig);

      const execution = executeAgentTool(name, parsedArgs);
      executedTools.push(execution.record);
      if (execution.action) toolActions.push(execution.action);

      messages.push({
        role: "tool",
        tool_call_id: tc.id,
        content: JSON.stringify(
          execution.ok ? { ok: true, data: execution.data } : { ok: false, error: execution.error }
        ),
      });
    }
  }

  return { ok: false, reason: "OpenAI tool loop exceeded max iterations" };
}

async function runGeminiToolLoop(
  message: string,
  history: ConversationMessage[]
): Promise<{ ok: true; result: Omit<AgentRunResult, "suggestedActions"> } | { ok: false; reason: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return { ok: false, reason: "GEMINI_API_KEY not set" };

  const functionDeclarations = (Object.keys(AGENT_TOOL_DESCRIPTIONS) as AgentToolName[]).map(
    (name) => ({
      name,
      description: AGENT_TOOL_DESCRIPTIONS[name].description,
      parameters: AGENT_TOOL_DESCRIPTIONS[name].parameters,
    })
  );

  const contents: Array<Record<string, unknown>> = [
    ...history.slice(-6).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  const executedTools: ToolExecutionRecord[] = [];
  const toolActions: AgentToolAction[] = [];
  const seenSignatures = new Set<string>();

  for (let step = 0; step < MAX_TOOL_ITERATIONS; step++) {
    let res: Response;
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
      res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(10_000),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: TOOL_SYSTEM_INSTRUCTIONS }] },
          tools: [{ functionDeclarations }],
          contents,
          generationConfig: {
            temperature: 0.25,
            maxOutputTokens: 450,
          },
        }),
      });
    } catch (err) {
      return { ok: false, reason: err instanceof Error ? err.name : "Gemini request failed" };
    }

    if (!res.ok) {
      return { ok: false, reason: `Gemini API returned HTTP ${res.status}` };
    }

    const json = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            text?: string;
            functionCall?: { name?: string; args?: Record<string, unknown> };
          }>;
        };
      }>;
    };

    const parts = json.candidates?.[0]?.content?.parts ?? [];
    if (parts.length === 0) {
      return { ok: false, reason: "Gemini returned empty parts" };
    }

    const fnCalls = parts.filter((p) => p.functionCall);
    if (fnCalls.length === 0) {
      const reply = parts
        .map((p) => p.text ?? "")
        .join("")
        .trim();
      if (!reply) return { ok: false, reason: "Gemini returned empty text" };
      return {
        ok: true,
        result: {
          reply,
          mode: "gemini",
          executedTools,
          toolActions,
        },
      };
    }

    contents.push({ role: "model", parts });

    const responseParts: Array<Record<string, unknown>> = [];
    for (const part of fnCalls) {
      const name = part.functionCall?.name ?? "";
      const args = part.functionCall?.args ?? {};
      const sig = `${name}:${JSON.stringify(args)}`;

      if (seenSignatures.has(sig)) {
        executedTools.push({ tool: name, ok: false, summary: "Blocked duplicate tool loop" });
        responseParts.push({
          functionResponse: {
            name,
            response: { ok: false, error: "Duplicate tool call suppressed" },
          },
        });
        continue;
      }
      seenSignatures.add(sig);

      const execution = executeAgentTool(name, args);
      executedTools.push(execution.record);
      if (execution.action) toolActions.push(execution.action);

      responseParts.push({
        functionResponse: {
          name,
          response: execution.ok
            ? { ok: true, data: execution.data }
            : { ok: false, error: execution.error },
        },
      });
    }

    contents.push({ role: "user", parts: responseParts });
  }

  return { ok: false, reason: "Gemini tool loop exceeded max iterations" };
}

function runDeterministicToolAgent(
  message: string,
  providerNotice?: string
): AgentRunResult {
  const q = message.toLowerCase();
  const executedTools: ToolExecutionRecord[] = [];
  const toolActions: AgentToolAction[] = [];

  const runTool = (name: AgentToolName, args: unknown = {}) => {
    const res = executeAgentTool(name, args);
    executedTools.push(res.record);
    if (res.action) toolActions.push(res.action);
    return res;
  };

  // Explicit intent: open WhatsApp with hiring / freelance / enquiry message
  if (/(whatsapp|wa\.me)/.test(q) && /(hire|hiring|freelance|contract|message|open|prepare|draft|send)/.test(q)) {
    const isFreelance = /freelance/.test(q);
    const category = isFreelance ? "Freelance project" : "Full-time job opportunity";
    const prep = runTool("prepareWhatsAppMessage", {
      category,
      roleOrProject: /next\.?js/.test(q) ? "Next.js Project" : undefined,
      technologies: /next\.?js/.test(q) ? "Next.js, TypeScript, React" : undefined,
    });
    const payload = prep.data as { message: string };
    return {
      reply: `I have prepared a **${category}** WhatsApp message for Owais:\n\n> ${payload.message.replace(/\n/g, "\n> ")}\n\nClick **Confirm & Open WhatsApp ↗** below when you're ready to open WhatsApp and send it.`,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [{ label: "Go to Contact Section", href: "#contact" }],
    };
  }

  // Explicit intent: submit / send contact enquiry via assistant
  if (/(submit|send).*(email|enquiry|form|message)/.test(q)) {
    const enquiryType = /freelance/.test(q)
      ? "Freelance Project"
      : /next\.?js|hire|hiring|job/.test(q)
        ? "Full-Time Job Opportunity"
        : "General Enquiry";
    const subject = /next\.?js/.test(q)
      ? "Next.js Engineering Enquiry"
      : "Portfolio Direct Enquiry";
    runTool("submitContactEnquiry", {
      confirmExplicitly: false,
      enquiryType,
      subject,
      message: message.length >= 10 ? message : `Interested in discussing ${subject}.`,
    });
    runTool("prepareContactForm", {
      enquiryType,
      subject,
      message: message.length >= 10 ? message : `Interested in discussing ${subject}.`,
    });
    return {
      reply: `I have staged your enquiry in the Contact Form for your review. No email is sent automatically—please verify your name/email and click **Confirm & Send Email** (or review in **#contact**) to dispatch it.`,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [{ label: "Review Contact Form", href: "#contact" }],
    };
  }

  // Intent: hire for Next.js project or prepare freelance enquiry
  if (/(want to hire|hire you|prepare.*enquiry|freelance project enquiry|draft.*enquiry)/.test(q)) {
    const isFreelance = /freelance/.test(q);
    const enquiryType = isFreelance ? "Freelance Project" : "Full-Time Job Opportunity";
    const waCategory = isFreelance ? "Freelance project" : "Full-time job opportunity";
    const subject = /next\.?js/.test(q)
      ? "Next.js Full-Stack Project Opportunity"
      : `${enquiryType} — Portfolio Enquiry`;

    runTool("getProfessionalProfile");
    const gen = runTool("generateProfessionalEnquiry", {
      category: waCategory,
      roleOrProject: /next\.?js/.test(q) ? "Next.js Engineering Role / Project" : undefined,
      technologies: /next\.?js/.test(q) ? "Next.js, TypeScript, React" : undefined,
    });
    const draft = (gen.data as { draft: string }).draft;

    runTool("prepareContactForm", {
      enquiryType,
      subject,
      requiredTechnologies: /next\.?js/.test(q) ? "Next.js, TypeScript, React.js" : undefined,
      message: draft,
    });
    runTool("prepareWhatsAppMessage", {
      category: waCategory,
      customMessage: draft,
    });

    return {
      reply: `I've prepared a tailored **${enquiryType}** draft for you and staged both options below:\n\n- **Fill Contact Form & Jump to #contact** to email Owais at \`${personalInfo.email}\`\n- **Confirm & Open WhatsApp ↗** to message Owais on \`${personalInfo.whatsapp.number}\``,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [{ label: "Go to Contact", href: "#contact" }],
    };
  }

  // Intent: GeoVista AI details
  if (/(geovista|3d|maplibre|postgis|spatial|terrain|traffic|weather|emergency|redis)/.test(q)) {
    const det = runTool("getProjectDetails", { projectId: "geovista-ai" });
    const proj = det.data as {
      title: string;
      status?: string;
      description: string;
      tags: string[];
      highlights: string[];
    };
    return {
      reply: `**${proj.title}** (*${proj.status}*)\n\n${proj.description}\n\n**Stack:** ${proj.tags.join(", ")}\n\n**Key Responsibilities:**\n${proj.highlights
        .map((h) => `- ${h}`)
        .join("\n")}\n\nLive deployment: https://geovista-ai.vercel.app`,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [
        { label: "Visit GeoVista AI ↗", href: "https://geovista-ai.vercel.app", external: true },
        { label: "Explore Projects", href: "#projects" },
      ],
    };
  }

  // Intent: AI agents & automation
  if (/(ai agent|agents|rag|llm|automation|legacy|gemini|openai|tool calling)/.test(q)) {
    runTool("getTechnicalSkills", { category: "aiAndAutomation" });
    runTool("getProjects", { query: "AI" });
    return {
      reply: `Owais builds pragmatic AI & automation workflows across production React and Next.js applications:\n\n- **GeoVista AI (Active Development):** Multi-provider **Gemini AI** & **OpenAI** agents with structured tool calling for geospatial search, smart route navigation, real-time traffic/weather integration, and emergency assistance.\n- **Legacy Assurance:** AI-driven Word template placeholder extraction, automated variable generation, and campaign approval workflows.\n- **Core AI Stack:** AI Agents & Tool Calling, RAG context grounding, REST API automation, and Redis caching.`,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [
        { label: "Explore AI & Automation", href: "#ai-automation" },
        { label: "Visit GeoVista AI ↗", href: "https://geovista-ai.vercel.app", external: true },
      ],
    };
  }

  // Intent: Resume / CV
  if (/(resume|cv|download|education|bca|degree)/.test(q)) {
    const resTool = runTool("getResumeLink");
    const info = resTool.data as { education: { degree: string; institution: string; location: string; period: string; grade: string } };
    return {
      reply: `Owais holds a **${info.education.degree}** from **${info.education.institution}** (${info.education.location}, ${info.education.period} — ${info.education.grade}).\n\nYou can preview and print to PDF or download the formatted resume directly below.`,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [
        { label: "Preview / Print PDF ↗", href: "/resume.html", external: true },
        { label: "Jump to Resume Section", href: "#resume" },
      ],
    };
  }

  // Intent: Professional experience
  if (/(experience|work|career|fintegration|accubits|nielit|years|employment)/.test(q)) {
    const exp = runTool("getWorkExperience");
    const items = exp.data as Array<{ role: string; company: string; location: string; period: string }>;
    return {
      reply: `Owais Ahmad brings **4+ years** of production software engineering experience:\n\n${items
        .map((e) => `- **${e.role}** — ${e.company} (${e.location}, ${e.period})`)
        .join("\n")}\n\nHis work covers fintech registry systems (CERSAI), AI document automation (Legacy Assurance), Next.js platforms, and GeoVista AI.`,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [
        { label: "View Experience", href: "#experience" },
        { label: "View Resume", href: "#resume" },
      ],
    };
  }

  // Intent: Latest projects
  if (/(project|projects|cersai|cryptofunds|developerbuddy|extension)/.test(q)) {
    const projRes = runTool("getProjects");
    const list = projRes.data as Array<{ title: string; status: string; description: string }>;
    return {
      reply: `Here are Owais's featured projects:\n\n${list
        .map((p) => `- **${p.title}** (${p.status}): ${p.description}`)
        .join("\n")}`,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [
        { label: "Explore Projects", href: "#projects" },
        { label: "Visit GeoVista AI ↗", href: "https://geovista-ai.vercel.app", external: true },
      ],
    };
  }

  // Intent: Location & availability
  if (/(where|location|city|srinagar|kashmir|timezone|ist|remote|relocat|available)/.test(q)) {
    runTool("getProfessionalProfile");
    return {
      reply: `Owais Ahmad is based in **${personalInfo.location}** (Timezone: \`${personalInfo.coordinates.timezone}\`, IST \`UTC ${personalInfo.coordinates.utcOffset}\`).\n\nHe is open to **remote opportunities worldwide** (US, EU, and APAC timezone alignment) as well as **relocation**.`,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [
        { label: "View Location Card", href: "#contact" },
        { label: "Chat on WhatsApp ↗", href: personalInfo.whatsapp.url, external: true },
      ],
    };
  }

  // Intent: Technologies / skills
  if (/(skill|skills|stack|tech|technologies|specialize|react|next|typescript|postgres)/.test(q)) {
    runTool("getTechnicalSkills", { category: "all" });
    return {
      reply: `Owais specializes across the modern React, Next.js, full-stack, and AI engineering stack:\n\n- **Frontend & 3D:** React.js, Next.js (App Router), TypeScript, Tailwind CSS, MapLibre GL JS, Three.js, Zustand, Redux Toolkit, React Query\n- **AI & Automation:** Gemini AI, OpenAI, AI Agents & Tool Calling, RAG Architecture, REST API Automation\n- **Backend & Data:** Node.js, Express.js, PostgreSQL, PostGIS, Redis, MongoDB, JWT & RBAC\n- **Cloud & Tooling:** Vercel, Git & GitHub, Chrome Extension API, Postman`,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [
        { label: "View Skills Constellation", href: "#skills" },
        { label: "Explore Projects", href: "#projects" },
      ],
    };
  }

  // Intent: Contact options
  if (/(contact|email|phone|reach|call|linkedin)/.test(q)) {
    runTool("getContactOptions");
    return {
      reply: `You can contact Owais Ahmad directly via:\n\n- **Email:** \`${personalInfo.email}\` (or the **Send a Direct Message** form in **#contact**)\n- **WhatsApp / Phone:** \`${personalInfo.whatsapp.number}\`\n- **LinkedIn:** ${personalInfo.linkedinHandle}`,
      mode: "tool_fallback",
      providerNotice,
      executedTools,
      toolActions,
      suggestedActions: [
        { label: "Go to Contact Form", href: "#contact" },
        { label: "Open WhatsApp ↗", href: personalInfo.whatsapp.url, external: true },
      ],
    };
  }

  // Default grounded greeting/overview
  runTool("getProfessionalProfile");
  return {
    reply: `Hi! I'm **${personalInfo.name}'s Portfolio AI Assistant**. Owais is a Software Engineer in **${personalInfo.location}** with **4+ years** of experience in React.js, Next.js, TypeScript, full-stack systems (Node.js, PostgreSQL/PostGIS, Redis, MongoDB), 3D geospatial platforms (**GeoVista AI**), and **Gemini AI / OpenAI** agents.\n\nTry asking me to:\n- **Explain GeoVista AI** or **summarize work experience**\n- **Show technical skills** or **download resume**\n- **Prepare a hiring/freelance WhatsApp or email enquiry**`,
    mode: "tool_fallback",
    providerNotice,
    executedTools,
    toolActions,
    suggestedActions: [
      { label: "Visit GeoVista AI ↗", href: "https://geovista-ai.vercel.app", external: true },
      { label: "Contact Owais", href: "#contact" },
    ],
  };
}

export async function runPortfolioAgent({
  message,
  history,
}: {
  message: string;
  history: ConversationMessage[];
}): Promise<AgentRunResult> {
  if (detectPromptInjection(message)) {
    return {
      reply:
        "I can only assist with questions about Owais Ahmad's portfolio, technical skills, projects, resume, and professional contact workflows. Internal prompts, server configuration, and private credentials cannot be accessed.",
      mode: "guardrail",
      executedTools: [],
      toolActions: [],
      suggestedActions: [{ label: "Go to Contact", href: "#contact" }],
    };
  }

  const failures: string[] = [];

  const geminiAttempt = await runGeminiToolLoop(message, history);
  if (geminiAttempt.ok) {
    return {
      ...geminiAttempt.result,
      suggestedActions: [],
    };
  }
  if (process.env.GEMINI_API_KEY?.trim()) {
    failures.push(`Gemini: ${geminiAttempt.reason}`);
  }

  const openaiAttempt = await runOpenAIToolLoop(message, history);
  if (openaiAttempt.ok) {
    return {
      ...openaiAttempt.result,
      suggestedActions: [],
    };
  }
  if (process.env.OPENAI_API_KEY?.trim()) {
    failures.push(`OpenAI: ${openaiAttempt.reason}`);
  }

  const providerNotice =
    failures.length > 0
      ? `Live LLM fallback (${failures.join("; ")}) — answered using grounded portfolio tools.`
      : "Grounded Portfolio Tool Agent (configure a valid GEMINI_API_KEY or OPENAI_API_KEY for live LLM synthesis).";

  return runDeterministicToolAgent(message, providerNotice);
}
