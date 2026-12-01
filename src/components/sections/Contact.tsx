"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { personalInfo } from "@/data/portfolio";
import {
  contactSchema,
  ENQUIRY_TYPES,
  BUDGET_OPTIONS,
  TIMELINE_OPTIONS,
  isProjectEnquiry,
  type ContactFormData,
} from "@/lib/contact-schema";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { LocationCard } from "@/components/sections/LocationCard";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { WhatsAppEnquiryBuilder } from "@/components/sections/WhatsAppEnquiryBuilder";

interface SubmissionFeedback {
  type: "success" | "error";
  message: string;
  deliveryInfo?: string;
  acknowledgementNote?: string;
}

const inputBaseClass =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--background)] pl-10 pr-4 py-3 text-sm text-[var(--foreground)] placeholder-[var(--muted)] transition-all focus:border-[var(--accent)] focus:outline-none focus:shadow-lg focus:shadow-[var(--accent)]/10 focus:bg-[var(--surface)]";

export function Contact() {
  const [feedback, setFeedback] = useState<SubmissionFeedback | null>(null);
  const [showWaBuilder, setShowWaBuilder] = useState(false);
  const [waCopied, setWaCopied] = useState(false);
  const submittingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: {
      fullName: "",
      email: "",
      companyName: "",
      phoneNumber: "",
      enquiryType: "Full-Time Job Opportunity",
      subject: "",
      message: "",
      estimatedBudget: "",
      expectedTimeline: "",
      requiredTechnologies: "",
      sendConfirmation: true,
      website: "",
    },
  });

  const selectedEnquiryType = watch("enquiryType");
  const messageValue = watch("message") ?? "";
  const showProjectFields = isProjectEnquiry(selectedEnquiryType);

  useEffect(() => {
    const onPrepareForm = (event: Event) => {
      const custom = event as CustomEvent<Partial<ContactFormData>>;
      const detail = custom.detail;
      if (!detail) return;
      if (detail.fullName) setValue("fullName", detail.fullName, { shouldValidate: true });
      if (detail.email) setValue("email", detail.email, { shouldValidate: true });
      if (detail.companyName) setValue("companyName", detail.companyName);
      if (detail.phoneNumber) setValue("phoneNumber", detail.phoneNumber);
      if (detail.enquiryType && ENQUIRY_TYPES.includes(detail.enquiryType)) {
        setValue("enquiryType", detail.enquiryType, { shouldValidate: true });
      }
      if (detail.subject) setValue("subject", detail.subject, { shouldValidate: true });
      if (detail.estimatedBudget) setValue("estimatedBudget", detail.estimatedBudget);
      if (detail.expectedTimeline) setValue("expectedTimeline", detail.expectedTimeline);
      if (detail.requiredTechnologies) setValue("requiredTechnologies", detail.requiredTechnologies);
      if (detail.message) setValue("message", detail.message, { shouldValidate: true });
      setFeedback(null);
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    };

    window.addEventListener("portfolio:prepare-contact-form", onPrepareForm);
    return () => window.removeEventListener("portfolio:prepare-contact-form", onPrepareForm);
  }, [setValue]);

  const onSubmit = async (data: ContactFormData) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setFeedback(null);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      let result: {
        status?: "accepted" | "failed";
        message?: string;
        error?: string;
        delivery?: {
          messageId?: string;
          submittedAt?: string;
        };
        acknowledgement?: {
          requested?: boolean;
          status?: "accepted" | "failed" | "skipped";
          note?: string;
        };
      } = {};

      try {
        result = await response.json();
      } catch {
        result = {};
      }

      if (!response.ok || result.status !== "accepted") {
        throw new Error(
          result.error ||
            "Unable to deliver your enquiry right now. Please try email or WhatsApp directly."
        );
      }

      const deliveryInfo = result.delivery?.messageId
        ? `SMTP Status: Accepted by Gmail SMTP (Ref: ${result.delivery.messageId}) — final inbox placement occurs asynchronously.`
        : undefined;

      let acknowledgementNote: string | undefined;
      if (result.acknowledgement?.requested) {
        if (result.acknowledgement.status === "accepted") {
          acknowledgementNote = "A confirmation email copy was also sent to your inbox.";
        } else if (result.acknowledgement.status === "failed") {
          acknowledgementNote =
            "Primary message was accepted by Gmail SMTP; visitor confirmation copy could not be dispatched.";
        }
      }

      setFeedback({
        type: "success",
        message:
          result.message ||
          "Thank you for reaching out! Your message has been submitted successfully. I will get back to you as soon as possible.",
        deliveryInfo,
        acknowledgementNote,
      });

      // Clear form ONLY after confirmed provider acceptance
      reset();
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : `Could not send message automatically. Please reach out directly to ${personalInfo.email}.`,
      });
    } finally {
      submittingRef.current = false;
    }
  };

  const handleTransferFromWhatsApp = (payload: {
    fullName: string;
    companyName: string;
    enquiryType: (typeof ENQUIRY_TYPES)[number];
    subject: string;
    message: string;
    estimatedBudget: string;
    expectedTimeline: string;
    requiredTechnologies: string;
  }) => {
    if (payload.fullName) setValue("fullName", payload.fullName, { shouldValidate: true });
    if (payload.companyName) setValue("companyName", payload.companyName);
    setValue("enquiryType", payload.enquiryType, { shouldValidate: true });
    if (payload.subject) setValue("subject", payload.subject, { shouldValidate: true });
    if (payload.message) setValue("message", payload.message, { shouldValidate: true });
    if (payload.estimatedBudget) setValue("estimatedBudget", payload.estimatedBudget);
    if (payload.expectedTimeline) setValue("expectedTimeline", payload.expectedTimeline);
    if (payload.requiredTechnologies) setValue("requiredTechnologies", payload.requiredTechnologies);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  return (
    <section id="contact" className="section-padding relative overflow-hidden">
      {/* Ambient background glow */}
      <div className="pointer-events-none absolute left-1/3 bottom-0 -z-10 h-80 w-80 rounded-full bg-cyan-500/10 blur-[100px]" />

      <div className="section-container">
        <SectionHeading
          label="Get In Touch"
          title="Let's Build Something Exceptional"
          description="Open to full-time software engineering roles, freelance & contract builds, and AI & automation initiatives."
          align="center"
        />

        <div className="mt-12 grid gap-8 lg:grid-cols-12 items-start">
          {/* Left Column (5 cols): Location Card + Direct Contact + WhatsApp Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="space-y-6 lg:col-span-5"
          >
            {/* Interactive Location Map */}
            <LocationCard />

            {/* Direct Email & Phone Card */}
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 p-6 backdrop-blur-xl shadow-lg">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] font-semibold">
                Direct Communication
              </span>

              <div className="mt-4 space-y-3">
                {/* Email */}
                <a
                  href={`mailto:${personalInfo.email}`}
                  data-cursor="pointer"
                  className="group flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--background)]/60 p-3.5 transition-all hover:border-[var(--accent)] hover:bg-[var(--surface)]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <span className="block font-mono text-[10px] text-[var(--muted)]">EMAIL ADDRESS</span>
                      <span className="block truncate text-xs font-medium text-[var(--foreground)] group-hover:text-[var(--accent)]">
                        {personalInfo.email}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-[var(--muted)] group-hover:text-[var(--accent)]">↗</span>
                </a>

                {/* Phone */}
                <a
                  href={`tel:${personalInfo.phone.replace(/\s/g, "")}`}
                  data-cursor="pointer"
                  className="group flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--background)]/60 p-3.5 transition-all hover:border-emerald-400/60 hover:bg-[var(--surface)]"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                      <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
                      </svg>
                    </span>
                    <div>
                      <span className="block font-mono text-[10px] text-[var(--muted)]">DIRECT PHONE</span>
                      <span className="text-xs font-medium text-[var(--foreground)] group-hover:text-emerald-400">
                        {personalInfo.phone}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-[var(--muted)] group-hover:text-emerald-400">↗</span>
                </a>
              </div>
            </div>

            {/* Dedicated WhatsApp Contact Card + AI Message Assistant */}
            <div
              id="whatsapp-assistant"
              className="rounded-3xl border border-emerald-500/30 bg-[var(--surface)]/85 p-6 backdrop-blur-xl shadow-lg"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-400">
                    <WhatsAppIcon className="h-6 w-6" />
                  </span>
                  <div>
                    <span className="block font-mono text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">
                      WhatsApp Instant Chat
                    </span>
                    <h3 className="text-sm font-bold text-[var(--foreground)]">
                      {personalInfo.whatsapp.number}
                    </h3>
                  </div>
                </div>

                <div className="group relative">
                  <button
                    type="button"
                    onClick={() => setShowWaBuilder((v) => !v)}
                    aria-expanded={showWaBuilder}
                    data-cursor="pointer"
                    className={`rounded-xl border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-all ${
                      showWaBuilder
                        ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                        : "border-[var(--border)] bg-[var(--background)] text-[var(--accent)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {showWaBuilder ? "Hide Builder" : "✦ AI Builder"}
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute -top-9 right-0 hidden whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-1 font-mono text-[9px] text-[var(--foreground)] opacity-0 shadow-md transition-opacity group-hover:opacity-100 sm:block"
                  >
                    Tailor your WhatsApp enquiry
                  </span>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
                Prefilled intro: “{personalInfo.whatsapp.defaultMessage}”
              </p>

              <div className="mt-4 flex flex-wrap gap-2.5">
                <a
                  href={personalInfo.whatsapp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="pointer"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-black shadow-md shadow-emerald-500/20 transition-all hover:bg-emerald-400"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>Start Conversation</span>
                  <span>↗</span>
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(personalInfo.whatsapp.defaultMessage);
                      setWaCopied(true);
                      setTimeout(() => setWaCopied(false), 2000);
                    } catch {}
                  }}
                  data-cursor="pointer"
                  className="rounded-xl border border-[var(--border)] bg-[var(--background)] px-3.5 py-2.5 font-mono text-xs text-[var(--foreground)] transition-colors hover:border-emerald-400 hover:text-emerald-400"
                >
                  {waCopied ? "✓ Copied" : "Copy"}
                </button>
              </div>

              <AnimatePresence initial={false}>
                {showWaBuilder && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.28 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-5 border-t border-[var(--border)] pt-4">
                      <WhatsAppEnquiryBuilder onTransferToEmail={handleTransferFromWhatsApp} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Right Column (7 cols): Functional Contact Form */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-7"
          >
            <form
              ref={formRef}
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/90 p-6 sm:p-8 shadow-xl backdrop-blur-xl space-y-5"
            >
              <div className="border-b border-[var(--border)] pb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-bold text-[var(--foreground)]">
                    Send a Direct Message
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
                    Delivers straight to {personalInfo.email}. I typically respond within 24 hours.
                  </p>
                </div>
                <span className="rounded-full border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                  Verified Form
                </span>
              </div>

              {/* Honeypot field for bot filtering */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input
                  {...register("website")}
                  id="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              {/* Row 1: Full Name & Email */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="fullName"
                    className="mb-2 block font-mono text-xs uppercase tracking-wider text-[var(--muted)]"
                  >
                    Full Name <span className="text-[var(--accent)]">*</span>
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                    </span>
                    <input
                      {...register("fullName")}
                      id="fullName"
                      type="text"
                      autoComplete="name"
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={errors.fullName ? "fullName-error" : undefined}
                      placeholder="e.g. Alex Morgan"
                      className={inputBaseClass}
                    />
                  </div>
                  {errors.fullName && (
                    <p id="fullName-error" role="alert" className="mt-1.5 text-xs text-red-400">
                      {errors.fullName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block font-mono text-xs uppercase tracking-wider text-[var(--muted)]"
                  >
                    Email Address <span className="text-[var(--accent)]">*</span>
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                    </span>
                    <input
                      {...register("email")}
                      id="email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? "email-error" : undefined}
                      placeholder="e.g. alex@company.com"
                      className={inputBaseClass}
                    />
                  </div>
                  {errors.email && (
                    <p id="email-error" role="alert" className="mt-1.5 text-xs text-red-400">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 2: Company (Optional) & Phone (Optional) */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="companyName"
                    className="mb-2 block font-mono text-xs uppercase tracking-wider text-[var(--muted)]"
                  >
                    Company Name <span className="text-[10px] lowercase opacity-70">(optional)</span>
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="4" y="2" width="16" height="20" rx="2" />
                        <path d="M9 22v-4h6v4" />
                        <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
                      </svg>
                    </span>
                    <input
                      {...register("companyName")}
                      id="companyName"
                      type="text"
                      autoComplete="organization"
                      aria-invalid={Boolean(errors.companyName)}
                      aria-describedby={errors.companyName ? "companyName-error" : undefined}
                      placeholder="e.g. Acme Corp"
                      className={inputBaseClass}
                    />
                  </div>
                  {errors.companyName && (
                    <p id="companyName-error" role="alert" className="mt-1.5 text-xs text-red-400">
                      {errors.companyName.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="phoneNumber"
                    className="mb-2 block font-mono text-xs uppercase tracking-wider text-[var(--muted)]"
                  >
                    Phone Number <span className="text-[10px] lowercase opacity-70">(optional)</span>
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                      </svg>
                    </span>
                    <input
                      {...register("phoneNumber")}
                      id="phoneNumber"
                      type="tel"
                      autoComplete="tel"
                      aria-invalid={Boolean(errors.phoneNumber)}
                      aria-describedby={errors.phoneNumber ? "phoneNumber-error" : undefined}
                      placeholder="e.g. +1 555 234 5678"
                      className={inputBaseClass}
                    />
                  </div>
                  {errors.phoneNumber && (
                    <p id="phoneNumber-error" role="alert" className="mt-1.5 text-xs text-red-400">
                      {errors.phoneNumber.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Row 3: Enquiry Type & Subject */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="enquiryType"
                    className="mb-2 block font-mono text-xs uppercase tracking-wider text-[var(--muted)]"
                  >
                    Enquiry Type <span className="text-[var(--accent)]">*</span>
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="2" y="7" width="20" height="14" rx="2" />
                        <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
                      </svg>
                    </span>
                    <select
                      {...register("enquiryType")}
                      id="enquiryType"
                      aria-invalid={Boolean(errors.enquiryType)}
                      aria-describedby={errors.enquiryType ? "enquiryType-error" : undefined}
                      className={inputBaseClass}
                    >
                      {ENQUIRY_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                  </div>
                  {errors.enquiryType && (
                    <p id="enquiryType-error" role="alert" className="mt-1.5 text-xs text-red-400">
                      {errors.enquiryType.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="subject"
                    className="mb-2 block font-mono text-xs uppercase tracking-wider text-[var(--muted)]"
                  >
                    Subject <span className="text-[var(--accent)]">*</span>
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="4" y1="9" x2="20" y2="9" />
                        <line x1="4" y1="15" x2="14" y2="15" />
                      </svg>
                    </span>
                    <input
                      {...register("subject")}
                      id="subject"
                      type="text"
                      aria-invalid={Boolean(errors.subject)}
                      aria-describedby={errors.subject ? "subject-error" : undefined}
                      placeholder="e.g. Full-Stack Developer Opportunity"
                      className={inputBaseClass}
                    />
                  </div>
                  {errors.subject && (
                    <p id="subject-error" role="alert" className="mt-1.5 text-xs text-red-400">
                      {errors.subject.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Conditional Project Scope Fields */}
              <AnimatePresence initial={false}>
                {showProjectFields && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <div className="rounded-2xl border border-[var(--accent)]/25 bg-[var(--background)]/55 p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)] font-semibold">
                          Project Scope Details (Optional)
                        </span>
                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          Helps tailor a faster proposal
                        </span>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="estimatedBudget"
                            className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]"
                          >
                            Estimated Budget
                          </label>
                          <div className="relative">
                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <line x1="12" y1="1" x2="12" y2="23" />
                                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                              </svg>
                            </span>
                            <select
                              {...register("estimatedBudget")}
                              id="estimatedBudget"
                              className={inputBaseClass}
                            >
                              <option value="">Select estimated budget</option>
                              {BUDGET_OPTIONS.map((b) => (
                                <option key={b} value={b}>
                                  {b}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="expectedTimeline"
                            className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]"
                          >
                            Expected Timeline
                          </label>
                          <div className="relative">
                            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="3" y="4" width="18" height="18" rx="2" />
                                <line x1="16" y1="2" x2="16" y2="6" />
                                <line x1="8" y1="2" x2="8" y2="6" />
                                <line x1="3" y1="10" x2="21" y2="10" />
                              </svg>
                            </span>
                            <select
                              {...register("expectedTimeline")}
                              id="expectedTimeline"
                              className={inputBaseClass}
                            >
                              <option value="">Select expected timeline</option>
                              {TIMELINE_OPTIONS.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="requiredTechnologies"
                          className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]"
                        >
                          Required Technologies
                        </label>
                        <div className="relative">
                          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]">
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="16 18 22 12 16 6" />
                              <polyline points="8 6 2 12 8 18" />
                            </svg>
                          </span>
                          <input
                            {...register("requiredTechnologies")}
                            id="requiredTechnologies"
                            type="text"
                            placeholder="e.g. Next.js, TypeScript, MapLibre GL JS, PostgreSQL, Gemini AI"
                            className={inputBaseClass}
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Message */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="message"
                    className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]"
                  >
                    Message / Project Requirements <span className="text-[var(--accent)]">*</span>
                  </label>
                  <span className="font-mono text-[10px] text-[var(--muted)]">
                    {messageValue.length}/5000
                  </span>
                </div>
                <textarea
                  {...register("message")}
                  id="message"
                  rows={4}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "message-error" : undefined}
                  placeholder="Share role details, project goals, architecture needs, or questions..."
                  className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--foreground)] placeholder-[var(--muted)] transition-all focus:border-[var(--accent)] focus:outline-none focus:shadow-lg focus:shadow-[var(--accent)]/10 focus:bg-[var(--surface)]"
                />
                {errors.message && (
                  <p id="message-error" role="alert" className="mt-1.5 text-xs text-red-400">
                    {errors.message.message}
                  </p>
                )}
              </div>

              {/* Optional Acknowledgement Toggle */}
              <label
                htmlFor="sendConfirmation"
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--background)]/50 px-3.5 py-2.5 text-xs text-[var(--muted)] transition-colors hover:border-[var(--accent)]/40"
              >
                <input
                  {...register("sendConfirmation")}
                  id="sendConfirmation"
                  type="checkbox"
                  className="h-4 w-4 rounded border-[var(--border)] accent-[var(--accent)]"
                />
                <span>Send me an automated confirmation copy to my email address</span>
              </label>

              {/* Submit Button (Preserves cyan primary accent) */}
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl py-3.5 font-mono text-xs uppercase tracking-wider"
              >
                {isSubmitting ? (
                  <span className="inline-flex items-center gap-2">
                    <svg
                      className="h-4 w-4 animate-spin"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                      />
                    </svg>
                    <span>Sending Message...</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2">
                    <span>Send Direct Message</span>
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                  </span>
                )}
              </Button>

              {/* Status Notifications */}
              <AnimatePresence mode="wait">
                {feedback?.type === "success" && (
                  <motion.div
                    key="success"
                    role="status"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-xs text-emerald-700 dark:text-emerald-300 space-y-1.5"
                  >
                    <p className="font-semibold text-sm text-emerald-700 dark:text-emerald-300">
                      ✓ {feedback.message}
                    </p>
                    {feedback.deliveryInfo && (
                      <p className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400/85">
                        {feedback.deliveryInfo}
                      </p>
                    )}
                    {feedback.acknowledgementNote && (
                      <p className="text-[11px] text-emerald-700/80 dark:text-emerald-200/80">
                        {feedback.acknowledgementNote}
                      </p>
                    )}
                  </motion.div>
                )}

                {feedback?.type === "error" && (
                  <motion.div
                    key="error"
                    role="alert"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="rounded-2xl border border-red-500/35 bg-red-500/10 p-4 text-xs text-red-700 dark:text-red-300 space-y-2"
                  >
                    <p className="font-medium leading-relaxed">{feedback.message}</p>
                    <div className="flex flex-wrap gap-3 pt-1 font-mono text-[11px]">
                      <a
                        href={`mailto:${personalInfo.email}`}
                        className="underline hover:opacity-80"
                      >
                        Email {personalInfo.email} ↗
                      </a>
                      <a
                        href={personalInfo.whatsapp.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-700 dark:text-emerald-300 underline hover:opacity-80"
                      >
                        WhatsApp {personalInfo.whatsapp.number} ↗
                      </a>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
