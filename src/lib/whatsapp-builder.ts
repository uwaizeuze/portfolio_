import { z } from "zod";
import { personalInfo } from "@/data/portfolio";

export const WHATSAPP_CATEGORIES = [
  "Full-time job opportunity",
  "Freelance project",
  "Contract opportunity",
  "Technical collaboration",
  "Website development",
  "AI and automation project",
  "General enquiry",
] as const;

export type WhatsAppCategory = (typeof WHATSAPP_CATEGORIES)[number];

export const WHATSAPP_TONES = ["Professional", "Concise", "Friendly"] as const;
export type WhatsAppTone = (typeof WHATSAPP_TONES)[number];

const noControlBreaks = z
  .string()
  .trim()
  .refine((v) => !/[\r\n]/.test(v), "Single-line fields cannot contain line breaks");

export const whatsappAssistantSchema = z.object({
  category: z.enum(WHATSAPP_CATEGORIES),
  tone: z.enum(WHATSAPP_TONES).optional().default("Professional"),
  visitorName: noControlBreaks.pipe(z.string().max(100)).optional().or(z.literal("")),
  companyOrOrganization: noControlBreaks.pipe(z.string().max(120)).optional().or(z.literal("")),
  roleOrProjectTitle: noControlBreaks.pipe(z.string().max(140)).optional().or(z.literal("")),
  budget: noControlBreaks.pipe(z.string().max(80)).optional().or(z.literal("")),
  timeline: noControlBreaks.pipe(z.string().max(80)).optional().or(z.literal("")),
  technologies: noControlBreaks.pipe(z.string().max(240)).optional().or(z.literal("")),
  notes: z.string().trim().max(1200).optional().or(z.literal("")),
});

export type WhatsAppAssistantInput = z.infer<typeof whatsappAssistantSchema>;

export function buildWhatsAppUrl(message: string): string {
  const cleanMessage = message.trim() || personalInfo.whatsapp.defaultMessage;
  return `https://wa.me/${personalInfo.whatsapp.digits}?text=${encodeURIComponent(cleanMessage)}`;
}

export function composeWhatsAppEnquiryMessage(input: WhatsAppAssistantInput): string {
  const greeting = input.visitorName
    ? `Hi Owais, I'm ${input.visitorName}${input.companyOrOrganization ? ` from ${input.companyOrOrganization}` : ""}.`
    : `Hi Owais, I came across your portfolio${input.companyOrOrganization ? ` (reaching out from ${input.companyOrOrganization})` : ""}.`;

  const lines: string[] = [];
  const topic = input.roleOrProjectTitle?.trim();

  if (input.tone === "Concise") {
    lines.push(greeting);
    switch (input.category) {
      case "Full-time job opportunity":
        lines.push(
          `I'd like to discuss a full-time opportunity${topic ? ` for a ${topic} role` : ""}.`
        );
        break;
      case "Freelance project":
        lines.push(`I'd like to discuss a freelance project${topic ? ` (${topic})` : ""}.`);
        break;
      case "Contract opportunity":
        lines.push(`I'd like to discuss a contract engagement${topic ? ` (${topic})` : ""}.`);
        break;
      case "Website development":
        lines.push(`I'm looking for website development support${topic ? ` (${topic})` : ""}.`);
        break;
      case "AI and automation project":
        lines.push(
          `I'm interested in collaborating on an AI & automation project${topic ? ` (${topic})` : ""}.`
        );
        break;
      case "Technical collaboration":
        lines.push(
          `I'd like to connect regarding a technical collaboration${topic ? ` (${topic})` : ""}.`
        );
        break;
      default:
        lines.push(`I'd like to connect regarding ${topic || "a potential opportunity"}.`);
    }
  } else if (input.tone === "Friendly") {
    lines.push(`${greeting} Hope you're doing well!`);
    switch (input.category) {
      case "Full-time job opportunity":
        lines.push(
          `I really liked your portfolio—especially GeoVista AI—and wanted to reach out about a full-time ${topic || "software engineering"} role with our team.`
        );
        break;
      case "Freelance project":
        lines.push(
          `I saw your Next.js and AI work and would love to chat about a freelance project${topic ? `: ${topic}` : ""}.`
        );
        break;
      case "Contract opportunity":
        lines.push(
          `We're looking for an experienced engineer for a contract engagement${topic ? ` (${topic})` : ""} and your stack is a great fit.`
        );
        break;
      case "Website development":
        lines.push(
          `I'd love to discuss building a modern web application${topic ? ` (${topic})` : ""} with React / Next.js.`
        );
        break;
      case "AI and automation project":
        lines.push(
          `Your AI agent and automation work stood out to me, and I'd love to discuss building ${topic || "an AI-powered workflow"}.`
        );
        break;
      case "Technical collaboration":
        lines.push(
          `I'd love to connect and explore a potential technical collaboration${topic ? ` around ${topic}` : ""}.`
        );
        break;
      default:
        lines.push(
          `I came across your work and wanted to say hello regarding ${topic || "working together"}.`
        );
    }
  } else {
    lines.push(greeting);
    switch (input.category) {
      case "Full-time job opportunity":
        lines.push(
          `I am reaching out regarding a full-time ${topic || "Software Engineering"} opportunity that aligns well with your React.js, Next.js, TypeScript, and AI engineering experience.`
        );
        break;
      case "Freelance project":
        lines.push(
          `I would like to discuss a freelance project${topic ? ` focused on ${topic}` : ""}.`
        );
        break;
      case "Contract opportunity":
        lines.push(
          `I am reaching out about a contract engineering opportunity${topic ? ` for ${topic}` : ""}.`
        );
        break;
      case "Website development":
        lines.push(
          `I would like to discuss a website or web application build${topic ? ` (${topic})` : ""}.`
        );
        break;
      case "AI and automation project":
        lines.push(
          `I would like to explore an AI & automation engagement${topic ? ` for ${topic}` : ""}.`
        );
        break;
      case "Technical collaboration":
        lines.push(
          `I would like to discuss a technical collaboration opportunity${topic ? ` involving ${topic}` : ""}.`
        );
        break;
      default:
        lines.push(
          `I would like to connect regarding ${topic || "a professional enquiry"}.`
        );
    }
  }

  const metaDetails: string[] = [];
  if (input.technologies) metaDetails.push(`Stack / Focus: ${input.technologies}`);
  if (input.timeline) metaDetails.push(`Timeline: ${input.timeline}`);
  if (input.budget && input.category !== "Full-time job opportunity") {
    metaDetails.push(`Estimated Budget: ${input.budget}`);
  }

  if (metaDetails.length > 0) {
    lines.push("");
    lines.push(...metaDetails.map((item) => `• ${item}`));
  }

  if (input.notes) {
    lines.push("");
    lines.push(`Details: ${input.notes}`);
  }

  lines.push("");
  lines.push("Let me know when you're available for a quick chat!");

  return lines.join("\n");
}
