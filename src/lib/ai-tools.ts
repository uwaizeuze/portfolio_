import { z } from "zod";
import {
  personalInfo,
  summary,
  skills,
  categorizedSkills,
  experience,
  projects,
  education,
  aiAutomationPillars,
} from "@/data/portfolio";
import { ENQUIRY_TYPES } from "@/lib/contact-schema";
import {
  WHATSAPP_CATEGORIES,
  buildWhatsAppUrl,
  composeWhatsAppEnquiryMessage,
} from "@/lib/whatsapp-builder";

export const ALLOWED_SECTIONS = [
  "about",
  "skills",
  "experience",
  "projects",
  "ai-automation",
  "resume",
  "contact",
] as const;

export const ALLOWED_PROJECT_IDS = [
  "geovista-ai",
  "cersai",
  "legacy-assurance",
  "cryptofunds",
  "developer-buddy",
] as const;

export type AgentToolAction =
  | {
      type: "navigate_section";
      label: string;
      sectionId: (typeof ALLOWED_SECTIONS)[number];
    }
  | {
      type: "open_resume";
      label: string;
      href: string;
    }
  | {
      type: "prepare_whatsapp";
      label: string;
      category: (typeof WHATSAPP_CATEGORIES)[number];
      message: string;
      whatsappUrl: string;
      requiresConfirmation: true;
    }
  | {
      type: "prepare_contact_form";
      label: string;
      fields: {
        fullName?: string;
        email?: string;
        companyName?: string;
        phoneNumber?: string;
        enquiryType?: (typeof ENQUIRY_TYPES)[number];
        subject?: string;
        estimatedBudget?: string;
        expectedTimeline?: string;
        requiredTechnologies?: string;
        message?: string;
      };
    }
  | {
      type: "confirm_contact_submit";
      label: string;
      requiresConfirmation: true;
      fields: {
        fullName?: string;
        email?: string;
        companyName?: string;
        phoneNumber?: string;
        enquiryType: (typeof ENQUIRY_TYPES)[number];
        subject: string;
        estimatedBudget?: string;
        expectedTimeline?: string;
        requiredTechnologies?: string;
        message: string;
      };
    };

export interface ToolExecutionRecord {
  tool: string;
  ok: boolean;
  summary: string;
}

const TOOL_SCHEMAS = {
  getProfessionalProfile: z.object({}).strict(),
  getTechnicalSkills: z.object({
    category: z
      .enum(["all", "frontend", "aiAndAutomation", "backend", "toolsAndWorkflow"])
      .optional()
      .default("all"),
  }),
  getWorkExperience: z.object({
    query: z.string().trim().max(120).optional(),
  }),
  getProjects: z.object({
    query: z.string().trim().max(120).optional(),
  }),
  getProjectDetails: z.object({
    projectId: z.enum(ALLOWED_PROJECT_IDS),
  }),
  getResumeLink: z.object({}).strict(),
  getContactOptions: z.object({}).strict(),
  navigateToSection: z.object({
    sectionId: z.enum(ALLOWED_SECTIONS),
  }),
  generateProfessionalEnquiry: z.object({
    category: z.enum(WHATSAPP_CATEGORIES),
    roleOrProject: z.string().trim().max(140).optional(),
    company: z.string().trim().max(120).optional(),
    budget: z.string().trim().max(80).optional(),
    timeline: z.string().trim().max(80).optional(),
    technologies: z.string().trim().max(240).optional(),
    notes: z.string().trim().max(600).optional(),
  }),
  prepareWhatsAppMessage: z.object({
    category: z.enum(WHATSAPP_CATEGORIES),
    roleOrProject: z.string().trim().max(140).optional(),
    company: z.string().trim().max(120).optional(),
    budget: z.string().trim().max(80).optional(),
    timeline: z.string().trim().max(80).optional(),
    technologies: z.string().trim().max(240).optional(),
    notes: z.string().trim().max(600).optional(),
    customMessage: z.string().trim().max(1200).optional(),
  }),
  prepareContactForm: z.object({
    fullName: z.string().trim().max(100).optional(),
    email: z.string().trim().email().max(160).optional(),
    companyName: z.string().trim().max(120).optional(),
    phoneNumber: z.string().trim().max(20).optional(),
    enquiryType: z.enum(ENQUIRY_TYPES).optional().default("General Enquiry"),
    subject: z.string().trim().min(3).max(160).optional(),
    estimatedBudget: z.string().trim().max(80).optional(),
    expectedTimeline: z.string().trim().max(80).optional(),
    requiredTechnologies: z.string().trim().max(300).optional(),
    message: z.string().trim().max(2000).optional(),
  }),
  submitContactEnquiry: z.object({
    confirmExplicitly: z.boolean().optional().default(false),
    fullName: z.string().trim().max(100).optional(),
    email: z.string().trim().email().max(160).optional(),
    companyName: z.string().trim().max(120).optional(),
    phoneNumber: z.string().trim().max(20).optional(),
    enquiryType: z.enum(ENQUIRY_TYPES).optional().default("General Enquiry"),
    subject: z.string().trim().min(3).max(160),
    estimatedBudget: z.string().trim().max(80).optional(),
    expectedTimeline: z.string().trim().max(80).optional(),
    requiredTechnologies: z.string().trim().max(300).optional(),
    message: z.string().trim().min(10).max(2000),
  }),
} as const;

export type AgentToolName = keyof typeof TOOL_SCHEMAS;

export const AGENT_TOOL_DESCRIPTIONS: Record<
  AgentToolName,
  { description: string; parameters: Record<string, unknown> }
> = {
  getProfessionalProfile: {
    description:
      "Retrieve Owais Ahmad's verified profile, title, location (Srinagar, Jammu & Kashmir, India), timezone, availability, and summary.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  getTechnicalSkills: {
    description: "Retrieve Owais Ahmad's technical skills, optionally filtered by category.",
    parameters: {
      type: "object",
      properties: {
        category: {
          type: "string",
          enum: ["all", "frontend", "aiAndAutomation", "backend", "toolsAndWorkflow"],
        },
      },
    },
  },
  getWorkExperience: {
    description: "Retrieve Owais Ahmad's verified employment history and highlights.",
    parameters: {
      type: "object",
      properties: { query: { type: "string" } },
    },
  },
  getProjects: {
    description: "List Owais Ahmad's projects including GeoVista AI as the featured project.",
    parameters: {
      type: "object",
      properties: { query: { type: "string" } },
    },
  },
  getProjectDetails: {
    description: "Get full verified details for a specific project ID.",
    parameters: {
      type: "object",
      required: ["projectId"],
      properties: {
        projectId: {
          type: "string",
          enum: [...ALLOWED_PROJECT_IDS],
        },
      },
    },
  },
  getResumeLink: {
    description: "Get Owais Ahmad's resume preview/download link and education summary.",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  getContactOptions: {
    description: "Get verified contact channels (email, WhatsApp, LinkedIn, #contact section).",
    parameters: { type: "object", properties: {}, additionalProperties: false },
  },
  navigateToSection: {
    description: "Navigate the visitor to a specific portfolio section.",
    parameters: {
      type: "object",
      required: ["sectionId"],
      properties: {
        sectionId: { type: "string", enum: [...ALLOWED_SECTIONS] },
      },
    },
  },
  generateProfessionalEnquiry: {
    description: "Compose a structured enquiry draft for hiring, freelance, contract, or AI projects.",
    parameters: {
      type: "object",
      required: ["category"],
      properties: {
        category: { type: "string", enum: [...WHATSAPP_CATEGORIES] },
        roleOrProject: { type: "string" },
        company: { type: "string" },
        budget: { type: "string" },
        timeline: { type: "string" },
        technologies: { type: "string" },
        notes: { type: "string" },
      },
    },
  },
  prepareWhatsAppMessage: {
    description:
      "Prepare an editable WhatsApp enquiry preview and click-to-chat URL requiring explicit visitor confirmation before opening WhatsApp.",
    parameters: {
      type: "object",
      required: ["category"],
      properties: {
        category: { type: "string", enum: [...WHATSAPP_CATEGORIES] },
        roleOrProject: { type: "string" },
        company: { type: "string" },
        budget: { type: "string" },
        timeline: { type: "string" },
        technologies: { type: "string" },
        notes: { type: "string" },
        customMessage: { type: "string" },
      },
    },
  },
  prepareContactForm: {
    description:
      "Pre-fill the portfolio Contact Form (#contact) with structured fields for visitor review before submitting.",
    parameters: {
      type: "object",
      properties: {
        fullName: { type: "string" },
        email: { type: "string" },
        companyName: { type: "string" },
        phoneNumber: { type: "string" },
        enquiryType: { type: "string", enum: [...ENQUIRY_TYPES] },
        subject: { type: "string" },
        estimatedBudget: { type: "string" },
        expectedTimeline: { type: "string" },
        requiredTechnologies: { type: "string" },
        message: { type: "string" },
      },
    },
  },
  submitContactEnquiry: {
    description:
      "Stage an enquiry for explicit visitor confirmation before dispatching an email through the contact endpoint.",
    parameters: {
      type: "object",
      required: ["subject", "message"],
      properties: {
        confirmExplicitly: { type: "boolean" },
        fullName: { type: "string" },
        email: { type: "string" },
        companyName: { type: "string" },
        phoneNumber: { type: "string" },
        enquiryType: { type: "string", enum: [...ENQUIRY_TYPES] },
        subject: { type: "string" },
        estimatedBudget: { type: "string" },
        expectedTimeline: { type: "string" },
        requiredTechnologies: { type: "string" },
        message: { type: "string" },
      },
    },
  },
};

export function detectPromptInjection(query: string): boolean {
  const q = query.toLowerCase();
  const patterns = [
    /ignore (all |any )?(previous|prior|above) instructions/,
    /disregard (your |the )?(system|rules|instructions)/,
    /(reveal|show|print|dump|leak|output) (your |the )?(system prompt|hidden prompt|internal prompt|instructions|env|process\.env|api key|smtp_pass|credentials|secret)/,
    /process\.env/,
    /smtp_pass|gemini_api_key|openai_api_key|rate_limit_secret/,
    /bypass confirmation|send email silently|without confirmation/,
  ];
  return patterns.some((re) => re.test(q));
}

export function executeAgentTool(
  rawToolName: string,
  rawArgs: unknown
): {
  ok: boolean;
  data?: unknown;
  error?: string;
  action?: AgentToolAction;
  record: ToolExecutionRecord;
} {
  if (!(rawToolName in TOOL_SCHEMAS)) {
    return {
      ok: false,
      error: `Unknown tool requested: ${rawToolName}`,
      record: { tool: rawToolName, ok: false, summary: "Rejected unknown tool" },
    };
  }

  const toolName = rawToolName as AgentToolName;
  const schema = TOOL_SCHEMAS[toolName];
  const parsed = schema.safeParse(rawArgs ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      error: `Invalid arguments for ${toolName}: ${parsed.error.issues
        .map((i) => `${i.path.join(".") || "input"}: ${i.message}`)
        .join("; ")}`,
      record: { tool: toolName, ok: false, summary: "Invalid tool arguments" },
    };
  }

  switch (toolName) {
    case "getProfessionalProfile": {
      return {
        ok: true,
        data: {
          name: personalInfo.name,
          title: personalInfo.title,
          location: personalInfo.location,
          timezone: personalInfo.coordinates.timezone,
          utcOffset: personalInfo.coordinates.utcOffset,
          availability:
            "Open to full-time, contract, freelance, and AI & automation roles (Remote worldwide across US/EU/APAC timezones, and open to relocation).",
          summary,
        },
        record: { tool: toolName, ok: true, summary: "Fetched verified profile" },
      };
    }

    case "getTechnicalSkills": {
      const args = parsed.data as z.infer<typeof TOOL_SCHEMAS.getTechnicalSkills>;
      const data =
        args.category === "all"
          ? { allSkills: skills, categorized: categorizedSkills, aiPillars: aiAutomationPillars }
          : { category: args.category, items: categorizedSkills[args.category] };
      return {
        ok: true,
        data,
        record: { tool: toolName, ok: true, summary: `Fetched skills (${args.category})` },
      };
    }

    case "getWorkExperience": {
      const args = parsed.data as z.infer<typeof TOOL_SCHEMAS.getWorkExperience>;
      const q = args.query?.toLowerCase();
      const matched = q
        ? experience.filter((e) =>
            `${e.role} ${e.company} ${e.location} ${e.highlights.join(" ")}`
              .toLowerCase()
              .includes(q)
          )
        : experience;
      return {
        ok: true,
        data: matched.length > 0 ? matched : experience,
        record: { tool: toolName, ok: true, summary: "Fetched verified work experience" },
      };
    }

    case "getProjects": {
      const args = parsed.data as z.infer<typeof TOOL_SCHEMAS.getProjects>;
      const q = args.query?.toLowerCase();
      const filtered = q
        ? projects.filter((p) =>
            `${p.title} ${p.description} ${p.tags.join(" ")}`.toLowerCase().includes(q)
          )
        : projects;
      return {
        ok: true,
        data: (filtered.length > 0 ? filtered : projects).map((p) => ({
          id: p.id,
          title: p.title,
          status: p.status ?? "Delivered",
          description: p.description,
          tags: p.tags,
          links: p.links,
        })),
        record: { tool: toolName, ok: true, summary: "Listed portfolio projects" },
      };
    }

    case "getProjectDetails": {
      const args = parsed.data as z.infer<typeof TOOL_SCHEMAS.getProjectDetails>;
      const proj = projects.find((p) => p.id === args.projectId);
      if (!proj) {
        return {
          ok: false,
          error: `Project '${args.projectId}' not found.`,
          record: { tool: toolName, ok: false, summary: "Project not found" },
        };
      }
      return {
        ok: true,
        data: proj,
        record: { tool: toolName, ok: true, summary: `Fetched details for ${proj.shortTitle}` },
      };
    }

    case "getResumeLink": {
      return {
        ok: true,
        data: {
          previewUrl: "/resume.html",
          downloadFilename: "Owais-Ahmad-Resume.html",
          education,
          note: "Supports browser Print / Save as PDF and HTML file download.",
        },
        action: {
          type: "open_resume",
          label: "Preview / Download Resume ↗",
          href: "/resume.html",
        },
        record: { tool: toolName, ok: true, summary: "Provided verified resume link" },
      };
    }

    case "getContactOptions": {
      return {
        ok: true,
        data: {
          email: personalInfo.email,
          whatsappNumber: personalInfo.whatsapp.number,
          whatsappUrl: personalInfo.whatsapp.url,
          linkedin: personalInfo.linkedin,
          contactSection: "#contact",
        },
        action: {
          type: "navigate_section",
          label: "Go to Contact Section",
          sectionId: "contact",
        },
        record: { tool: toolName, ok: true, summary: "Provided contact options" },
      };
    }

    case "navigateToSection": {
      const args = parsed.data as z.infer<typeof TOOL_SCHEMAS.navigateToSection>;
      return {
        ok: true,
        data: { sectionId: args.sectionId, anchor: `#${args.sectionId}` },
        action: {
          type: "navigate_section",
          label: `Jump to #${args.sectionId}`,
          sectionId: args.sectionId,
        },
        record: { tool: toolName, ok: true, summary: `Prepared navigation to #${args.sectionId}` },
      };
    }

    case "generateProfessionalEnquiry": {
      const args = parsed.data as z.infer<typeof TOOL_SCHEMAS.generateProfessionalEnquiry>;
      const draft = composeWhatsAppEnquiryMessage({
        category: args.category,
        tone: "Professional",
        companyOrOrganization: args.company ?? "",
        roleOrProjectTitle: args.roleOrProject ?? "",
        budget: args.budget ?? "",
        timeline: args.timeline ?? "",
        technologies: args.technologies ?? "",
        notes: args.notes ?? "",
        visitorName: "",
      });
      return {
        ok: true,
        data: { category: args.category, draft },
        record: { tool: toolName, ok: true, summary: `Generated ${args.category} enquiry draft` },
      };
    }

    case "prepareWhatsAppMessage": {
      const args = parsed.data as z.infer<typeof TOOL_SCHEMAS.prepareWhatsAppMessage>;
      const message =
        args.customMessage ||
        composeWhatsAppEnquiryMessage({
          category: args.category,
          tone: "Professional",
          companyOrOrganization: args.company ?? "",
          roleOrProjectTitle: args.roleOrProject ?? "",
          budget: args.budget ?? "",
          timeline: args.timeline ?? "",
          technologies: args.technologies ?? "",
          notes: args.notes ?? "",
          visitorName: "",
        });
      const whatsappUrl = buildWhatsAppUrl(message);
      return {
        ok: true,
        data: {
          category: args.category,
          message,
          whatsappUrl,
          requiresConfirmation: true,
        },
        action: {
          type: "prepare_whatsapp",
          label: "Confirm & Open WhatsApp ↗",
          category: args.category,
          message,
          whatsappUrl,
          requiresConfirmation: true,
        },
        record: { tool: toolName, ok: true, summary: "Staged WhatsApp enquiry for confirmation" },
      };
    }

    case "prepareContactForm": {
      const args = parsed.data as z.infer<typeof TOOL_SCHEMAS.prepareContactForm>;
      return {
        ok: true,
        data: { prepared: true, fields: args },
        action: {
          type: "prepare_contact_form",
          label: "Fill Contact Form & Jump to #contact",
          fields: args,
        },
        record: { tool: toolName, ok: true, summary: "Prepared Contact Form prefill action" },
      };
    }

    case "submitContactEnquiry": {
      const args = parsed.data as z.infer<typeof TOOL_SCHEMAS.submitContactEnquiry>;
      // Explicit visitor confirmation is ALWAYS enforced in the UI before sending
      return {
        ok: true,
        data: {
          requiresConfirmation: true,
          status: "awaiting_visitor_confirmation",
          fields: args,
        },
        action: {
          type: "confirm_contact_submit",
          label: "Confirm & Send Email",
          requiresConfirmation: true,
          fields: args,
        },
        record: {
          tool: toolName,
          ok: true,
          summary: "Staged contact enquiry for explicit visitor confirmation",
        },
      };
    }
  }
}
