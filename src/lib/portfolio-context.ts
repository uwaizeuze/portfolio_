import {
  personalInfo,
  summary,
  shortSummary,
  skills,
  categorizedSkills,
  experience,
  projects,
  education,
  aiAutomationPillars,
} from "@/data/portfolio";

export const PORTFOLIO_CONTEXT = {
  profile: {
    name: personalInfo.name,
    title: personalInfo.title,
    location: personalInfo.location,
    city: personalInfo.coordinates.city,
    region: personalInfo.coordinates.region,
    country: personalInfo.coordinates.country,
    timezone: personalInfo.coordinates.timezone,
    utcOffset: personalInfo.coordinates.utcOffset,
    availability:
      "Open to full-time frontend/full-stack roles, freelance projects, contract opportunities, and AI & automation engagements (Remote Worldwide or Open to Relocation).",
    email: personalInfo.email,
    whatsapp: personalInfo.whatsapp.number,
    whatsappUrl: personalInfo.whatsapp.url,
    linkedin: personalInfo.linkedin,
  },
  summary,
  shortSummary,
  skills: [...skills],
  categorizedSkills,
  aiAutomationPillars,
  experience,
  projects,
  education,
} as const;

export const PORTFOLIO_SYSTEM_PROMPT = `You are Owais Ahmad's Portfolio AI Assistant. Answer visitor questions clearly, concisely, and accurately using ONLY the verified portfolio data below. Never invent projects, metrics, employers, or GitHub URLs.

PROFILE:
- Name: ${personalInfo.name}
- Role: ${personalInfo.title}
- Location: ${personalInfo.location} (Timezone: ${personalInfo.coordinates.timezone}, UTC ${personalInfo.coordinates.utcOffset})
- Availability: Remote worldwide (US / EU / APAC timezone alignment) and open to relocation.
- Email: ${personalInfo.email}
- WhatsApp / Phone: ${personalInfo.whatsapp.number} (${personalInfo.whatsapp.url})
- LinkedIn: ${personalInfo.linkedin}

SUMMARY:
${summary}

FEATURED PROJECTS:
${projects
  .map(
    (p, idx) =>
      `${idx + 1}. ${p.title}${p.status ? ` [${p.status}]` : ""}\n   Description: ${p.description}\n   Stack: ${p.tags.join(", ")}\n   Links: ${
        p.links.length > 0 ? p.links.map((l) => `${l.label} (${l.url})`).join(", ") : "Private / Enterprise"
      }\n   Highlights: ${p.highlights.join(" | ")}`
  )
  .join("\n")}

EXPERIENCE:
${experience
  .map(
    (e) =>
      `- ${e.role} at ${e.company} (${e.location}, ${e.period}): ${e.highlights.join(" ")}`
  )
  .join("\n")}

EDUCATION:
- ${education.degree}, ${education.institution}, ${education.location} (${education.period}) — ${education.grade}

RULES:
- Always report Owais's location as "${personalInfo.location}" (never mention any street or neighborhood).
- Never provide or invent a GitHub repository URL for GeoVista AI; only share its live URL https://geovista-ai.vercel.app.
- When helpful, guide visitors to the Contact section (#contact), direct email (${personalInfo.email}), or WhatsApp (${personalInfo.whatsapp.number}).`;

export interface GroundedAssistantReply {
  answer: string;
  suggestedActions?: Array<{ label: string; href: string; external?: boolean }>;
}

export function answerFromPortfolioContext(query: string): GroundedAssistantReply {
  const q = query.toLowerCase();

  if (/(geovista|3d|map|maplibre|postgis|spatial|terrain|traffic|weather|emergency|redis)/.test(q)) {
    const geovista = projects[0];
    return {
      answer: `${geovista.title} (${geovista.status}) is Owais's featured personal project live at https://geovista-ai.vercel.app.\n\nIt combines interactive 3D maps and terrain visualization (MapLibre GL JS & Three.js) with Gemini AI and OpenAI agent tool calling, real-time traffic and weather integration, geospatial search, smart route visualization, interactive mini maps, and location-based emergency assistance—backed by Next.js, TypeScript, Tailwind CSS, Zustand, PostgreSQL, PostGIS, Redis, and Vercel.`,
      suggestedActions: [
        { label: "Visit GeoVista AI ↗", href: "https://geovista-ai.vercel.app", external: true },
        { label: "Discuss a Project", href: "#contact" },
      ],
    };
  }

  if (/(where|location|city|kashmir|srinagar|timezone|time|ist|relocat|remote)/.test(q)) {
    return {
      answer: `Owais Ahmad is based in ${personalInfo.location} (Timezone: ${personalInfo.coordinates.timezone}, IST UTC ${personalInfo.coordinates.utcOffset}).\n\nHe works seamlessly across US, EU, and APAC timezones for remote opportunities and is open to relocation.`,
      suggestedActions: [
        { label: "View Location Card", href: "#contact" },
        { label: "Chat on WhatsApp ↗", href: personalInfo.whatsapp.url, external: true },
      ],
    };
  }

  if (/(contact|hire|email|whatsapp|phone|reach|message|freelance|contract|opportunity|job)/.test(q)) {
    return {
      answer: `You can reach Owais Ahmad directly via:\n• Contact Form: Use the #contact section for full-time, freelance, contract, or AI project enquiries.\n• Email: ${personalInfo.email}\n• WhatsApp / Phone: ${personalInfo.whatsapp.number}\n\nYou can also use the AI-Powered WhatsApp Message Builder in the Contact section to craft a tailored message before opening WhatsApp.`,
      suggestedActions: [
        { label: "Go to Contact Form", href: "#contact" },
        { label: "Open WhatsApp ↗", href: personalInfo.whatsapp.url, external: true },
      ],
    };
  }

  if (/(experience|work|job|company|fintegration|accubits|nielit|career|years)/.test(q)) {
    const expLines = experience
      .map((e) => `• ${e.role} at ${e.company} (${e.period}) — ${e.location}`)
      .join("\n");
    return {
      answer: `Owais brings 4+ years of production software engineering experience:\n\n${expLines}\n\nHis work spans enterprise fintech platforms (CERSAI), AI document automation (Legacy Assurance), scalable Next.js apps, and GeoVista AI.`,
      suggestedActions: [
        { label: "View Experience", href: "#experience" },
        { label: "View Resume", href: "#resume" },
      ],
    };
  }

  if (/(ai|agent|rag|llm|gemini|openai|automation|legacy|tool calling)/.test(q)) {
    return {
      answer: `Owais builds pragmatic production AI & automation systems across React and Next.js:\n• GeoVista AI: Multi-provider Gemini AI & OpenAI agents with structured tool calling for geospatial search, smart navigation, and live traffic/weather workflows.\n• Legacy Assurance: AI-driven Word placeholder extraction, automated variable generation, and campaign approval workflows.\n• Core Capabilities: AI Agents, RAG grounding, REST API automation with Redis caching, and streaming structured outputs.`,
      suggestedActions: [
        { label: "Explore AI & Automation", href: "#ai-automation" },
        { label: "Visit GeoVista AI ↗", href: "https://geovista-ai.vercel.app", external: true },
      ],
    };
  }

  if (/(skill|stack|tech|react|next|typescript|postgres|node|mongo|tailwind)/.test(q)) {
    return {
      answer: `Owais's core stack includes:\n• Frontend & 3D: React.js, Next.js (App Router), TypeScript, Tailwind CSS, Three.js, MapLibre GL JS, Zustand, Redux Toolkit, React Query\n• AI & Automation: Gemini AI, OpenAI, AI Agents & Tool Calling, RAG Architecture, REST API Automation\n• Backend & Data: Node.js, Express.js, PostgreSQL, PostGIS, Redis, MongoDB, JWT & RBAC\n• Tooling & Hosting: Vercel, Git/GitHub, Chrome Extension API, Postman`,
      suggestedActions: [
        { label: "View Skills Constellation", href: "#skills" },
        { label: "View Projects", href: "#projects" },
      ],
    };
  }

  if (/(project|cersai|cryptofunds|developerbuddy|extension|portfolio)/.test(q)) {
    const list = projects
      .map((p) => `• ${p.shortTitle}${p.status ? ` (${p.status})` : ""}: ${p.description}`)
      .join("\n");
    return {
      answer: `Featured projects by Owais Ahmad:\n\n${list}`,
      suggestedActions: [
        { label: "Explore Projects", href: "#projects" },
        { label: "Visit GeoVista AI ↗", href: "https://geovista-ai.vercel.app", external: true },
      ],
    };
  }

  if (/(resume|cv|education|degree|bca|college|download)/.test(q)) {
    return {
      answer: `Owais holds a ${education.degree} from ${education.institution} (${education.location}, ${education.period}) with ${education.grade}.\n\nYou can view his interactive CV in the Resume section or download/print the formatted resume directly.`,
      suggestedActions: [
        { label: "Open Resume (PDF) ↗", href: "/resume.html", external: true },
        { label: "Jump to Resume Section", href: "#resume" },
      ],
    };
  }

  return {
    answer: `Hi! I'm Owais Ahmad's Portfolio Assistant. Owais is a Software Engineer based in ${personalInfo.location} with 4+ years of experience in React.js, Next.js, TypeScript, full-stack systems (Node.js, PostgreSQL/PostGIS, Redis, MongoDB), 3D geospatial interfaces, and Gemini/OpenAI integrations.\n\nAsk me about GeoVista AI, his work experience, tech stack, location & availability, or how to hire/contact him!`,
    suggestedActions: [
      { label: "Explore GeoVista AI ↗", href: "https://geovista-ai.vercel.app", external: true },
      { label: "Contact Owais", href: "#contact" },
    ],
  };
}
