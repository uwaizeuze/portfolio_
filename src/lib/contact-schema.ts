import { z } from "zod";

export const ENQUIRY_TYPES = [
  "Full-Time Job Opportunity",
  "Freelance Project",
  "Contract Opportunity",
  "AI & Automation Project",
  "Website Development",
  "Technical Collaboration",
  "General Enquiry",
] as const;

export type EnquiryType = (typeof ENQUIRY_TYPES)[number];

export const PROJECT_ENQUIRY_TYPES: readonly EnquiryType[] = [
  "Freelance Project",
  "Contract Opportunity",
  "AI & Automation Project",
  "Website Development",
];

export const BUDGET_OPTIONS = [
  "Under $1,000",
  "$1,000 – $3,000",
  "$3,000 – $7,500",
  "$7,500 – $15,000",
  "$15,000+",
  "Hourly / Retainer",
  "To be discussed",
] as const;

export const TIMELINE_OPTIONS = [
  "Immediate (< 2 weeks)",
  "2 – 4 weeks",
  "1 – 3 months",
  "3+ months",
  "Flexible",
] as const;

export function isProjectEnquiry(type?: string): boolean {
  if (!type) return false;
  return (PROJECT_ENQUIRY_TYPES as readonly string[]).includes(type);
}

const noControlBreaks = (label: string) =>
  z
    .string()
    .trim()
    .refine((val) => !/[\r\n]/.test(val), `${label} cannot contain line breaks`);

const optionalTrimmed = (max: number, label = "Field") =>
  noControlBreaks(label)
    .pipe(z.string().max(max, `Must be ${max} characters or fewer`))
    .optional()
    .or(z.literal(""));

export const contactSchema = z.object({
  fullName: noControlBreaks("Full name")
    .pipe(
      z
        .string()
        .min(2, "Full name must be at least 2 characters")
        .max(100, "Full name must be 100 characters or fewer")
    ),
  email: noControlBreaks("Email")
    .pipe(
      z
        .string()
        .email("Please enter a valid email address")
        .max(160, "Email address must be 160 characters or fewer")
    ),
  companyName: optionalTrimmed(120, "Company name"),
  phoneNumber: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[+\d\s().-]{7,20}$/.test(val),
      "Please enter a valid phone number (7–20 digits)"
    )
    .optional()
    .or(z.literal("")),
  enquiryType: z.enum(ENQUIRY_TYPES, {
    errorMap: () => ({ message: "Please select an enquiry type" }),
  }),
  subject: noControlBreaks("Subject")
    .pipe(
      z
        .string()
        .min(3, "Subject must be at least 3 characters")
        .max(160, "Subject must be 160 characters or fewer")
    ),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters about your enquiry")
    .max(5000, "Message must be 5,000 characters or fewer"),
  estimatedBudget: optionalTrimmed(80, "Estimated budget"),
  expectedTimeline: optionalTrimmed(80, "Expected timeline"),
  requiredTechnologies: optionalTrimmed(300, "Required technologies"),
  sendConfirmation: z.boolean().optional(),
  website: z.string().max(200).optional().or(z.literal("")),
});

export type ContactFormData = z.infer<typeof contactSchema>;
