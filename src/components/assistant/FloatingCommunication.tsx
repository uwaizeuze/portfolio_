"use client";

import { useState, useRef, useEffect, Fragment } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { personalInfo } from "@/data/portfolio";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { WhatsAppEnquiryBuilder } from "@/components/sections/WhatsAppEnquiryBuilder";
import { buildWhatsAppUrl } from "@/lib/whatsapp-builder";
import type { AgentToolAction, ToolExecutionRecord } from "@/lib/ai-tools";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "gemini" | "openai" | "tool_fallback" | "guardrail";
  providerNotice?: string;
  executedTools?: ToolExecutionRecord[];
  toolActions?: AgentToolAction[];
  suggestedActions?: Array<{ label: string; href: string; external?: boolean }>;
}

const QUICK_PROMPTS = [
  "Tell me about your professional experience",
  "Explain GeoVista AI",
  "What AI agents have you developed?",
  "Download your resume",
  "Open WhatsApp with a hiring message",
];

function renderInlineMarkdown(text: string): React.ReactNode[] {
  // Safe React-node inline parser for **bold**, `code`, and https:// links (no dangerouslySetInnerHTML)
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={`${match.index}-b`} className="font-semibold text-[var(--foreground)]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={`${match.index}-c`}
          className="rounded bg-[var(--surface)] px-1 py-0.5 font-mono text-[11px] text-[var(--accent)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("http")) {
      parts.push(
        <a
          key={`${match.index}-u`}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="underline text-[var(--accent)] hover:opacity-80 break-all"
        >
          {token}
        </a>
      );
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function MarkdownMessage({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);

  return (
    <div className="space-y-1.5 text-xs leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        if (trimmed.startsWith("- ") || trimmed.startsWith("• ")) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
              <span>{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          );
        }

        if (trimmed.startsWith("> ")) {
          return (
            <blockquote
              key={idx}
              className="border-l-2 border-emerald-400/60 pl-2.5 text-[11px] italic opacity-90"
            >
              {renderInlineMarkdown(trimmed.slice(2))}
            </blockquote>
          );
        }

        return <p key={idx}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content: `Hi! I'm **${personalInfo.name}'s Portfolio AI Assistant**. Ask me about **GeoVista AI**, his 4+ years of React/Next.js & AI engineering experience, location (**${personalInfo.location}**), or have me stage a **WhatsApp** or **Email** enquiry.`,
  suggestedActions: [
    { label: "Visit GeoVista AI ↗", href: "https://geovista-ai.vercel.app", external: true },
    { label: "Go to Contact", href: "#contact" },
  ],
};

export function FloatingCommunication() {
  const [activePanel, setActivePanel] = useState<"none" | "whatsapp" | "ai">("none");
  const [waMode, setWaMode] = useState<"quick" | "builder">("quick");
  const [quickWaText, setQuickWaText] = useState<string>(personalInfo.whatsapp.defaultMessage);
  const [quickWaCopied, setQuickWaCopied] = useState(false);

  // AI Assistant state
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [inputValue, setInputValue] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);
  const [confirmEmailSender, setConfirmEmailSender] = useState({ fullName: "", email: "" });
  const [confirmEmailStatus, setConfirmEmailStatus] = useState<{
    id: string;
    state: "sending" | "sent" | "error";
    text: string;
  } | null>(null);

  const chatScrollRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivePanel("none");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isReplying, activePanel, statusLabel]);

  const handleResetChat = () => {
    abortControllerRef.current?.abort();
    setIsReplying(false);
    setStatusLabel(null);
    setConfirmEmailStatus(null);
    setMessages([WELCOME_MESSAGE]);
  };

  const executeClientToolAction = (action: AgentToolAction) => {
    if (action.type === "navigate_section") {
      const el = document.getElementById(action.sectionId);
      el?.scrollIntoView({ behavior: "smooth" });
      setActivePanel("none");
      return;
    }
    if (action.type === "prepare_contact_form") {
      window.dispatchEvent(
        new CustomEvent("portfolio:prepare-contact-form", { detail: action.fields })
      );
      setActivePanel("none");
    }
  };

  const handleConfirmEmailSubmit = async (
    actionId: string,
    action: Extract<AgentToolAction, { type: "confirm_contact_submit" }>
  ) => {
    const finalName = (action.fields.fullName || confirmEmailSender.fullName).trim();
    const finalEmail = (action.fields.email || confirmEmailSender.email).trim();

    if (finalName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(finalEmail)) {
      setConfirmEmailStatus({
        id: actionId,
        state: "error",
        text: "Please enter a valid full name and email address to confirm sending.",
      });
      return;
    }

    setConfirmEmailStatus({ id: actionId, state: "sending", text: "Sending via Gmail SMTP..." });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...action.fields,
          fullName: finalName,
          email: finalEmail,
          sendConfirmation: true,
        }),
      });

      let json: { status?: string; message?: string; error?: string } = {};
      try {
        json = await res.json();
      } catch {
        json = {};
      }

      if (!res.ok || json.status !== "accepted") {
        throw new Error(json.error || "Unable to submit enquiry.");
      }

      setConfirmEmailStatus({
        id: actionId,
        state: "sent",
        text: json.message || "Enquiry accepted by Gmail SMTP.",
      });
    } catch (err) {
      setConfirmEmailStatus({
        id: actionId,
        state: "error",
        text: err instanceof Error ? err.message : "Failed to send email.",
      });
    }
  };

  const sendAssistantMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isReplying) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };

    const assistantId = `assistant-${Date.now() + 1}`;
    const nextHistory = [...messages, userMsg];

    setMessages([
      ...nextHistory,
      {
        id: assistantId,
        role: "assistant",
        content: "",
        executedTools: [],
        toolActions: [],
      },
    ]);
    setInputValue("");
    setIsReplying(true);
    setStatusLabel("Running portfolio tools...");

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          stream: true,
          history: nextHistory
            .filter((m) => m.id !== "welcome")
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok || !response.body) {
        let errJson: { error?: string } = {};
        try {
          errJson = await response.json();
        } catch {}
        throw new Error(errJson.error || `HTTP ${response.status}`);
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("text/event-stream")) {
        const data = (await response.json()) as Partial<ChatMessage> & { reply?: string };
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: data.reply || data.content || "",
                  mode: data.mode,
                  providerNotice: data.providerNotice,
                  executedTools: data.executedTools,
                  toolActions: data.toolActions,
                  suggestedActions: data.suggestedActions,
                }
              : m
          )
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const eventMatch = frame.match(/^event:\s*(.+)$/m);
          const dataMatch = frame.match(/^data:\s*(.+)$/m);
          if (!eventMatch || !dataMatch) continue;

          const eventName = eventMatch[1].trim();
          let payload: Record<string, unknown> = {};
          try {
            payload = JSON.parse(dataMatch[1]);
          } catch {
            continue;
          }

          if (eventName === "tool") {
            const rec = payload as unknown as ToolExecutionRecord;
            setStatusLabel(`Executed ${rec.tool}`);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, executedTools: [...(m.executedTools ?? []), rec] }
                  : m
              )
            );
          } else if (eventName === "delta") {
            const deltaText = String(payload.text ?? "");
            setStatusLabel(null);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + deltaText } : m
              )
            );
          } else if (eventName === "meta") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      mode: payload.mode as ChatMessage["mode"],
                      providerNotice: payload.providerNotice as string | undefined,
                      executedTools:
                        (payload.executedTools as ToolExecutionRecord[]) ?? m.executedTools,
                      toolActions: (payload.toolActions as AgentToolAction[]) ?? [],
                      suggestedActions:
                        (payload.suggestedActions as ChatMessage["suggestedActions"]) ?? [],
                    }
                  : m
              )
            );
          }
        }
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: `I couldn't complete that request right now. You can contact **${personalInfo.name}** directly at \`${personalInfo.email}\` or via WhatsApp (\`${personalInfo.whatsapp.number}\`).`,
                suggestedActions: [
                  { label: "Open Contact Form", href: "#contact" },
                  { label: "WhatsApp ↗", href: personalInfo.whatsapp.url, external: true },
                ],
              }
            : m
        )
      );
    } finally {
      setIsReplying(false);
      setStatusLabel(null);
    }
  };

  const quickWaUrl = buildWhatsAppUrl(quickWaText);
  const isQuickWaValid = quickWaText.trim().length >= 5;

  return (
    <>
      {/* ── FLOATING WHATSAPP LAUNCHER (Bottom-Left) ── */}
      <div className="fixed bottom-4 left-4 z-40 sm:bottom-6 sm:left-6">
        <AnimatePresence>
          {activePanel === "whatsapp" && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              data-lenis-prevent
              className="mb-3 w-[calc(100vw-2rem)] max-h-[75vh] overflow-y-auto rounded-3xl border border-emerald-500/35 bg-[var(--surface)]/95 p-5 shadow-2xl shadow-black/50 backdrop-blur-2xl sm:w-[410px]"
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    <WhatsAppIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--foreground)]">
                      WhatsApp Direct
                    </h3>
                    <p className="font-mono text-[10px] text-emerald-400">
                      {personalInfo.whatsapp.number} • {personalInfo.coordinates.city}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePanel("none")}
                  aria-label="Close WhatsApp panel"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] text-xs text-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  ✕
                </button>
              </div>

              {/* Mode Switcher */}
              <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1">
                <button
                  type="button"
                  onClick={() => setWaMode("quick")}
                  className={`rounded-lg py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                    waMode === "quick"
                      ? "bg-emerald-500 text-black font-semibold"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  Quick Chat
                </button>
                <button
                  type="button"
                  onClick={() => setWaMode("builder")}
                  className={`rounded-lg py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                    waMode === "builder"
                      ? "bg-emerald-500 text-black font-semibold"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  ✦ AI Message Builder
                </button>
              </div>

              {waMode === "quick" ? (
                <div className="mt-4 space-y-3">
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)]/70 p-3">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--muted)]">
                        Editable Message
                      </span>
                      <button
                        type="button"
                        disabled={!isQuickWaValid}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(quickWaText);
                            setQuickWaCopied(true);
                            setTimeout(() => setQuickWaCopied(false), 2000);
                          } catch {}
                        }}
                        className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--foreground)] hover:border-emerald-400 hover:text-emerald-400 disabled:opacity-40"
                      >
                        {quickWaCopied ? "✓ Copied" : "Copy"}
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      value={quickWaText}
                      onChange={(e) => setQuickWaText(e.target.value)}
                      aria-label="WhatsApp quick message"
                      className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 p-2.5 text-xs leading-relaxed text-[var(--foreground)] focus:border-emerald-400 focus:outline-none"
                    />
                  </div>

                  <a
                    href={isQuickWaValid ? quickWaUrl : undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={!isQuickWaValid}
                    onClick={(e) => {
                      if (!isQuickWaValid) e.preventDefault();
                    }}
                    data-cursor="pointer"
                    className={`flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-black shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400 ${
                      !isQuickWaValid ? "pointer-events-none opacity-50" : ""
                    }`}
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    <span>Continue to WhatsApp</span>
                    <span>↗</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setWaMode("builder")}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)]/60 py-2.5 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] transition-colors hover:border-[var(--accent)]"
                  >
                    Customize with AI Enquiry Builder →
                  </button>
                </div>
              ) : (
                <div className="mt-3.5">
                  <WhatsAppEnquiryBuilder compact />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating WhatsApp Trigger + Accessible Tooltip */}
        <div className="group relative inline-flex items-center">
          <button
            type="button"
            onClick={() =>
              setActivePanel((prev) => (prev === "whatsapp" ? "none" : "whatsapp"))
            }
            aria-label="Chat on WhatsApp"
            aria-expanded={activePanel === "whatsapp"}
            data-cursor="pointer"
            className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/50 bg-emerald-500 text-black shadow-lg shadow-emerald-500/30 transition-transform hover:scale-105 active:scale-95"
          >
            <WhatsAppIcon className="h-6 w-6" />
          </button>

          <span
            role="tooltip"
            className="pointer-events-none absolute left-14 hidden whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-1.5 font-mono text-[10px] text-[var(--foreground)] opacity-0 shadow-md backdrop-blur-md transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 sm:block"
          >
            WhatsApp • {personalInfo.whatsapp.number}
          </span>
        </div>
      </div>

      {/* ── FLOATING PORTFOLIO AI ASSISTANT (Bottom-Right) ── */}
      <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end sm:bottom-6 sm:right-6">
        <AnimatePresence>
          {activePanel === "ai" && (
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              data-lenis-prevent
              className="mb-3 flex w-[calc(100vw-2rem)] max-h-[75vh] flex-col overflow-hidden rounded-3xl border border-[var(--accent)]/40 bg-[var(--surface)]/95 shadow-2xl shadow-black/50 backdrop-blur-2xl sm:w-[410px]"
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/15 text-[var(--accent)]">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 2l2.4 5.6L20 10l-5.6 2.4L12 18l-2.4-5.6L4 10l5.6-2.4L12 2z" />
                    </svg>
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--foreground)]">
                      Portfolio AI Assistant
                    </h3>
                    <p className="font-mono text-[9px] uppercase tracking-wider text-[var(--accent)]">
                      Tool-Calling Agent
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="Reset conversation"
                    aria-label="Reset conversation"
                    className="rounded-lg border border-[var(--border)] px-2 py-1 font-mono text-[10px] text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePanel("none")}
                    aria-label="Close AI Assistant"
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] text-xs text-[var(--muted)] hover:text-[var(--foreground)]"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div
                ref={chatScrollRef}
                className="flex-1 space-y-3 overflow-y-auto px-4 py-3.5"
                style={{ maxHeight: "340px" }}
              >
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    {/* Executed Tools Pills */}
                    {msg.role === "assistant" &&
                      msg.executedTools &&
                      msg.executedTools.length > 0 && (
                        <div className="mb-1.5 flex flex-wrap gap-1">
                          {msg.executedTools.map((t, idx) => (
                            <span
                              key={`${t.tool}-${idx}`}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--muted)]"
                            >
                              <span className={t.ok ? "text-emerald-400" : "text-amber-400"}>
                                ⚙
                              </span>
                              {t.tool}
                            </span>
                          ))}
                        </div>
                      )}

                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 ${
                        msg.role === "user"
                          ? "bg-[var(--accent)] text-xs text-black font-medium"
                          : "border border-[var(--border)] bg-[var(--background)]/80 text-[var(--foreground)]"
                      }`}
                    >
                      {msg.role === "user" ? (
                        <p className="whitespace-pre-line">{msg.content}</p>
                      ) : msg.content ? (
                        <MarkdownMessage content={msg.content} />
                      ) : (
                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          {statusLabel || "Thinking..."}
                        </span>
                      )}
                    </div>

                    {msg.role === "assistant" && msg.mode && (
                      <span
                        className="mt-1 px-1 font-mono text-[9px] text-[var(--muted)]"
                        title={msg.providerNotice}
                      >
                        {msg.mode === "gemini"
                          ? "Live AI (Gemini)"
                          : msg.mode === "openai"
                            ? "Live AI (OpenAI)"
                            : msg.mode === "guardrail"
                              ? "Security Guardrail"
                              : "Grounded Tool Agent"}
                      </span>
                    )}

                    {/* Interactive Tool Actions (require explicit visitor click) */}
                    {msg.role === "assistant" &&
                      msg.toolActions &&
                      msg.toolActions.length > 0 && (
                        <div className="mt-2 w-full space-y-2">
                          {msg.toolActions.map((act, idx) => (
                            <Fragment key={`${act.type}-${idx}`}>
                              {act.type === "navigate_section" && (
                                <button
                                  type="button"
                                  onClick={() => executeClientToolAction(act)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3 py-1.5 font-mono text-[10px] font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-black"
                                >
                                  {act.label} →
                                </button>
                              )}

                              {act.type === "open_resume" && (
                                <div className="flex flex-wrap gap-1.5">
                                  <a
                                    href={act.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-1.5 font-mono text-[10px] font-semibold text-black"
                                  >
                                    {act.label}
                                  </a>
                                  <a
                                    href={act.href}
                                    download="Owais-Ahmad-Resume.html"
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-[10px] text-[var(--foreground)] hover:border-[var(--accent)]"
                                  >
                                    Download HTML
                                  </a>
                                </div>
                              )}

                              {act.type === "prepare_contact_form" && (
                                <button
                                  type="button"
                                  onClick={() => executeClientToolAction(act)}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--accent)]/50 bg-[var(--accent)]/15 px-3 py-1.5 font-mono text-[10px] font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-black"
                                >
                                  ✦ {act.label}
                                </button>
                              )}

                              {act.type === "prepare_whatsapp" && (
                                <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/5 p-2.5 space-y-2">
                                  <span className="block font-mono text-[9px] uppercase tracking-wider text-emerald-400">
                                    Staged WhatsApp Message ({act.category})
                                  </span>
                                  <a
                                    href={act.whatsappUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 font-mono text-[10px] font-semibold text-black hover:bg-emerald-400"
                                  >
                                    <WhatsAppIcon className="h-3.5 w-3.5" />
                                    <span>{act.label}</span>
                                  </a>
                                </div>
                              )}

                              {act.type === "confirm_contact_submit" && (
                                <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--background)] p-3 space-y-2">
                                  <span className="block font-mono text-[9px] uppercase tracking-wider text-[var(--accent)]">
                                    Confirmation Required Before Sending
                                  </span>
                                  <p className="text-[11px] text-[var(--muted)]">
                                    Subject: <strong className="text-[var(--foreground)]">{act.fields.subject}</strong>
                                  </p>
                                  {(!act.fields.fullName || !act.fields.email) && (
                                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                      <input
                                        type="text"
                                        placeholder="Your full name"
                                        value={confirmEmailSender.fullName}
                                        onChange={(e) =>
                                          setConfirmEmailSender((s) => ({
                                            ...s,
                                            fullName: e.target.value,
                                          }))
                                        }
                                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] text-[var(--foreground)]"
                                      />
                                      <input
                                        type="email"
                                        placeholder="Your email"
                                        value={confirmEmailSender.email}
                                        onChange={(e) =>
                                          setConfirmEmailSender((s) => ({
                                            ...s,
                                            email: e.target.value,
                                          }))
                                        }
                                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] text-[var(--foreground)]"
                                      />
                                    </div>
                                  )}
                                  <button
                                    type="button"
                                    disabled={
                                      confirmEmailStatus?.id === `${msg.id}-${idx}` &&
                                      confirmEmailStatus.state === "sending"
                                    }
                                    onClick={() =>
                                      handleConfirmEmailSubmit(`${msg.id}-${idx}`, act)
                                    }
                                    className="w-full rounded-lg bg-[var(--accent)] px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-black disabled:opacity-50"
                                  >
                                    {confirmEmailStatus?.id === `${msg.id}-${idx}` &&
                                    confirmEmailStatus.state === "sending"
                                      ? "Sending..."
                                      : "Confirm & Send Email"}
                                  </button>
                                  {confirmEmailStatus?.id === `${msg.id}-${idx}` && (
                                    <p
                                      className={`text-[10px] ${
                                        confirmEmailStatus.state === "sent"
                                          ? "text-emerald-400"
                                          : confirmEmailStatus.state === "error"
                                            ? "text-red-400"
                                            : "text-[var(--muted)]"
                                      }`}
                                    >
                                      {confirmEmailStatus.text}
                                    </p>
                                  )}
                                </div>
                              )}
                            </Fragment>
                          ))}
                        </div>
                      )}

                    {msg.role === "assistant" &&
                      msg.suggestedActions &&
                      msg.suggestedActions.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {msg.suggestedActions.map((act) => (
                            <a
                              key={act.label}
                              href={act.href}
                              target={act.external ? "_blank" : undefined}
                              rel={act.external ? "noopener noreferrer" : undefined}
                              onClick={() => {
                                if (!act.external) setActivePanel("none");
                              }}
                              className="rounded-full border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-2.5 py-1 font-mono text-[10px] text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-black"
                            >
                              {act.label}
                            </a>
                          ))}
                        </div>
                      )}
                  </div>
                ))}

                {isReplying && (
                  <div className="inline-flex items-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--background)]/80 px-3 py-2 text-xs text-[var(--muted)]">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)] [animation-delay:0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)] [animation-delay:0.3s]" />
                    {statusLabel && <span className="ml-1 font-mono text-[10px]">{statusLabel}</span>}
                  </div>
                )}
              </div>

              {/* Quick Prompts */}
              <div className="flex gap-1.5 overflow-x-auto border-t border-[var(--border)]/70 px-4 py-2">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => sendAssistantMessage(qp)}
                    className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--background)]/70 px-2.5 py-1 font-mono text-[10px] text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {qp}
                  </button>
                ))}
              </div>

              {/* Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendAssistantMessage(inputValue);
                }}
                className="flex items-center gap-2 border-t border-[var(--border)] p-3"
              >
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  maxLength={800}
                  placeholder="Ask about projects, skills, or hiring..."
                  className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] placeholder-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isReplying || !inputValue.trim()}
                  className="rounded-xl bg-[var(--accent)] px-3.5 py-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-black transition-opacity disabled:opacity-45"
                >
                  Ask
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating AI Assistant Trigger + Tooltip */}
        <div className="group relative inline-flex items-center">
          <span
            role="tooltip"
            className="pointer-events-none absolute right-14 hidden whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--surface)]/95 px-2.5 py-1.5 font-mono text-[10px] text-[var(--foreground)] opacity-0 shadow-md backdrop-blur-md transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 sm:block"
          >
            Portfolio AI Assistant
          </span>

          <button
            type="button"
            onClick={() =>
              setActivePanel((prev) => (prev === "ai" ? "none" : "ai"))
            }
            aria-label="Open Portfolio AI Assistant"
            aria-expanded={activePanel === "ai"}
            data-cursor="pointer"
            className="flex h-12 w-12 items-center justify-center gap-2 rounded-full border border-[var(--accent)]/50 bg-[var(--surface)]/95 font-mono text-xs font-semibold text-[var(--accent)] shadow-lg shadow-[var(--accent)]/20 backdrop-blur-xl transition-transform hover:scale-105 active:scale-95 sm:w-auto sm:px-4"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2l2.4 5.6L20 10l-5.6 2.4L12 18l-2.4-5.6L4 10l5.6-2.4L12 2z" />
            </svg>
            <span className="hidden sm:inline">AI Assistant</span>
          </button>
        </div>
      </div>
    </>
  );
}
