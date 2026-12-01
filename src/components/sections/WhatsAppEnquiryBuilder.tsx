"use client";

import { useState, useEffect, useMemo } from "react";
import {
  WHATSAPP_CATEGORIES,
  WHATSAPP_TONES,
  composeWhatsAppEnquiryMessage,
  buildWhatsAppUrl,
  type WhatsAppCategory,
  type WhatsAppTone,
} from "@/lib/whatsapp-builder";
import { BUDGET_OPTIONS, TIMELINE_OPTIONS, type EnquiryType } from "@/lib/contact-schema";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

interface WhatsAppEnquiryBuilderProps {
  compact?: boolean;
  onTransferToEmail?: (payload: {
    fullName: string;
    companyName: string;
    enquiryType: EnquiryType;
    subject: string;
    message: string;
    estimatedBudget: string;
    expectedTimeline: string;
    requiredTechnologies: string;
  }) => void;
}

const CATEGORY_TO_ENQUIRY: Record<WhatsAppCategory, EnquiryType> = {
  "Full-time job opportunity": "Full-Time Job Opportunity",
  "Freelance project": "Freelance Project",
  "Contract opportunity": "Contract Opportunity",
  "Technical collaboration": "Technical Collaboration",
  "Website development": "Website Development",
  "AI and automation project": "AI & Automation Project",
  "General enquiry": "General Enquiry",
};

export function WhatsAppEnquiryBuilder({
  compact = false,
  onTransferToEmail,
}: WhatsAppEnquiryBuilderProps) {
  const [category, setCategory] = useState<WhatsAppCategory>("Full-time job opportunity");
  const [tone, setTone] = useState<WhatsAppTone>("Professional");
  const [visitorName, setVisitorName] = useState("");
  const [companyOrOrganization, setCompanyOrOrganization] = useState("");
  const [roleOrProjectTitle, setRoleOrProjectTitle] = useState("");
  const [technologies, setTechnologies] = useState("");
  const [timeline, setTimeline] = useState("");
  const [budget, setBudget] = useState("");
  const [notes, setNotes] = useState("");
  const [customDraft, setCustomDraft] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationMode, setGenerationMode] = useState<
    "template" | "gemini" | "openai"
  >("template");
  const [providerNotice, setProviderNotice] = useState<string | null>(null);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const autoDraft = useMemo(
    () =>
      composeWhatsAppEnquiryMessage({
        category,
        tone,
        visitorName,
        companyOrOrganization,
        roleOrProjectTitle,
        budget,
        timeline,
        technologies,
        notes,
      }),
    [
      category,
      tone,
      visitorName,
      companyOrOrganization,
      roleOrProjectTitle,
      budget,
      timeline,
      technologies,
      notes,
    ]
  );

  // Reset manual override whenever structured inputs change so draft stays synchronized
  useEffect(() => {
    setCustomDraft(null);
    setGenerationMode("template");
    setProviderNotice(null);
    setAssistantError(null);
  }, [
    category,
    tone,
    visitorName,
    companyOrOrganization,
    roleOrProjectTitle,
    budget,
    timeline,
    technologies,
    notes,
  ]);

  const activeMessage = customDraft ?? autoDraft;
  const isMessageValid = activeMessage.trim().length >= 5;
  const whatsappUrl = buildWhatsAppUrl(activeMessage);

  const handleAiGenerate = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    setAssistantError(null);
    setProviderNotice(null);

    try {
      const response = await fetch("/api/whatsapp-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          tone,
          visitorName,
          companyOrOrganization,
          roleOrProjectTitle,
          budget,
          timeline,
          technologies,
          notes,
        }),
      });

      let result: {
        message?: string;
        mode?: "template" | "gemini" | "openai";
        providerNotice?: string;
        error?: string;
      } = {};
      try {
        result = await response.json();
      } catch {
        result = {};
      }

      if (!response.ok || !result.message) {
        throw new Error(result.error || "Unable to draft message right now.");
      }

      setCustomDraft(result.message);
      setGenerationMode(result.mode ?? "template");
      if (result.providerNotice) {
        setProviderNotice(result.providerNotice);
      }
    } catch (err) {
      setAssistantError(
        err instanceof Error ? err.message : "Could not connect to composer API."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!isMessageValid) return;
    try {
      await navigator.clipboard.writeText(activeMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setAssistantError("Clipboard permission unavailable—please copy directly from the text box.");
    }
  };

  const handleTransferToContactForm = () => {
    if (!onTransferToEmail) return;
    onTransferToEmail({
      fullName: visitorName,
      companyName: companyOrOrganization,
      enquiryType: CATEGORY_TO_ENQUIRY[category],
      subject:
        roleOrProjectTitle ||
        `${category}${companyOrOrganization ? ` — ${companyOrOrganization}` : ""}`,
      message: activeMessage,
      estimatedBudget: budget,
      expectedTimeline: timeline,
      requiredTechnologies: technologies,
    });
  };

  const isHiring = category === "Full-time job opportunity";

  return (
    <div className="space-y-3.5">
      {/* Category Selection — all 7 categories supported */}
      <div>
        <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] mb-1.5">
          1. Select Enquiry Category
        </span>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {WHATSAPP_CATEGORIES.map((item) => {
            const active = category === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                data-cursor="pointer"
                className={`rounded-xl border px-2.5 py-2 text-left font-mono text-[11px] transition-all ${
                  active
                    ? "border-emerald-500/70 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold shadow-sm"
                    : "border-[var(--border)] bg-[var(--background)]/70 text-[var(--muted)] hover:border-emerald-500/40 hover:text-[var(--foreground)]"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tone + Basic Info */}
      <div className={`grid gap-2.5 ${compact ? "grid-cols-1" : "sm:grid-cols-2"}`}>
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Your Name (Optional)
          </label>
          <input
            type="text"
            value={visitorName}
            onChange={(e) => setVisitorName(e.target.value)}
            maxLength={100}
            placeholder="e.g. Alex Morgan"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] placeholder-[var(--muted)] focus:border-emerald-400 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Company / Team (Optional)
          </label>
          <input
            type="text"
            value={companyOrOrganization}
            onChange={(e) => setCompanyOrOrganization(e.target.value)}
            maxLength={120}
            placeholder="e.g. Acme Labs"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] placeholder-[var(--muted)] focus:border-emerald-400 focus:outline-none"
          />
        </div>
      </div>

      <div className={`grid gap-2.5 ${compact ? "grid-cols-1" : "sm:grid-cols-2"}`}>
        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            {isHiring ? "Role Title (Optional)" : "Project Title / Topic (Optional)"}
          </label>
          <input
            type="text"
            value={roleOrProjectTitle}
            onChange={(e) => setRoleOrProjectTitle(e.target.value)}
            maxLength={140}
            placeholder={
              isHiring
                ? "e.g. Senior Frontend / Next.js Engineer"
                : "e.g. 3D Map Dashboard / AI SaaS MVP"
            }
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] placeholder-[var(--muted)] focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
            Message Tone
          </label>
          <div className="flex gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1">
            {WHATSAPP_TONES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTone(t)}
                className={`flex-1 rounded-lg py-1.5 font-mono text-[10px] transition-colors ${
                  tone === t
                    ? "bg-emerald-500 text-black font-semibold"
                    : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!isHiring && (
        <div className={`grid gap-2.5 ${compact ? "grid-cols-1" : "sm:grid-cols-2"}`}>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
              Estimated Budget (Optional)
            </label>
            <select
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] focus:border-emerald-400 focus:outline-none"
            >
              <option value="">Select budget range</option>
              {BUDGET_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
              Timeline (Optional)
            </label>
            <select
              value={timeline}
              onChange={(e) => setTimeline(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] focus:border-emerald-400 focus:outline-none"
            >
              <option value="">Select timeline</option>
              {TIMELINE_OPTIONS.map((tl) => (
                <option key={tl} value={tl}>
                  {tl}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div>
        <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
          Key Technologies / Notes (Optional)
        </label>
        <input
          type="text"
          value={technologies}
          onChange={(e) => setTechnologies(e.target.value)}
          maxLength={240}
          placeholder="e.g. Next.js, TypeScript, Gemini AI, PostgreSQL"
          className="mb-2 w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] placeholder-[var(--muted)] focus:border-emerald-400 focus:outline-none"
        />
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={1200}
          placeholder={
            isHiring
              ? "Add remote/relocation info, interview process, or team context..."
              : "Briefly describe scope, features, or goals..."
          }
          className="w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-xs text-[var(--foreground)] placeholder-[var(--muted)] focus:border-emerald-400 focus:outline-none"
        />
      </div>

      {/* Generated Message Preview & Edit */}
      <div className="rounded-2xl border border-emerald-500/25 bg-[var(--background)]/80 p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">
              WhatsApp Message Preview
            </span>
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[9px] text-[var(--muted)]">
              {generationMode === "gemini"
                ? "Live AI (Gemini)"
                : generationMode === "openai"
                  ? "Live AI (OpenAI)"
                  : "Template-Based (Smart Composer)"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyMessage}
              disabled={!isMessageValid}
              data-cursor="pointer"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[10px] text-[var(--foreground)] transition-colors hover:border-emerald-400 hover:text-emerald-400 disabled:opacity-40"
            >
              {copied ? "✓ Copied" : "Copy"}
            </button>

            <button
              type="button"
              onClick={handleAiGenerate}
              disabled={isGenerating}
              data-cursor="pointer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)]/20 disabled:opacity-50"
            >
              <span>{isGenerating ? "Generating..." : customDraft ? "↻ Regenerate" : "✦ Generate with AI"}</span>
            </button>
          </div>
        </div>

        <textarea
          rows={compact ? 4 : 5}
          value={activeMessage}
          onChange={(e) => setCustomDraft(e.target.value)}
          aria-label="Editable WhatsApp message preview"
          className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 p-2.5 text-xs leading-relaxed text-[var(--foreground)] focus:border-emerald-400 focus:outline-none"
        />

        {!isMessageValid && (
          <p className="mt-1.5 text-[11px] text-amber-400" role="alert">
            Please enter at least 5 characters before copying or continuing to WhatsApp.
          </p>
        )}

        {providerNotice && (
          <p className="mt-1.5 text-[10px] text-[var(--muted)]">
            {providerNotice}
          </p>
        )}

        {assistantError && (
          <p className="mt-1.5 text-[11px] text-amber-400" role="alert">
            {assistantError}
          </p>
        )}

        <p className="mt-1.5 text-[10px] text-[var(--muted)]">
          Nothing is sent automatically—clicking below opens WhatsApp with this message prefilled for your review.
        </p>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2">
        <a
          href={isMessageValid ? whatsappUrl : undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!isMessageValid}
          onClick={(e) => {
            if (!isMessageValid) e.preventDefault();
          }}
          data-cursor="pointer"
          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-black shadow-md shadow-emerald-500/20 transition-all hover:bg-emerald-400 ${
            !isMessageValid ? "pointer-events-none opacity-50" : ""
          }`}
        >
          <WhatsAppIcon className="h-4 w-4" />
          <span>Continue to WhatsApp</span>
          <span>↗</span>
        </a>

        {onTransferToEmail && (
          <button
            type="button"
            onClick={handleTransferToContactForm}
            data-cursor="pointer"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            Use in Email Form
          </button>
        )}
      </div>
    </div>
  );
}
