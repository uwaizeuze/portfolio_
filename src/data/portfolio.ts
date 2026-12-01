export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  shortTitle: string;
  status?: string;
  screenshot?: string;
  description: string;
  tags: readonly string[];
  links: readonly ProjectLink[];
  highlights: readonly string[];
}

const WHATSAPP_NUMBER = "916006212896";
const WHATSAPP_DEFAULT_MESSAGE =
  "Hi, I came across your portfolio and would like to discuss a professional opportunity.";

export const personalInfo = {
  name: "Owais Ahmad",
  title: "Software Engineer — React.js / Next.js / Full-Stack & AI",
  location: "Srinagar, Jammu & Kashmir, India",
  coordinates: {
    lat: 34.0837,
    lng: 74.7973,
    city: "Srinagar",
    region: "Jammu & Kashmir",
    country: "India",
    timezone: "Asia/Kolkata",
    utcOffset: "+05:30",
  },
  phone: "+91 6006212896",
  whatsapp: {
    number: "+91 6006212896",
    digits: WHATSAPP_NUMBER,
    defaultMessage: WHATSAPP_DEFAULT_MESSAGE,
    url: `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_DEFAULT_MESSAGE)}`,
  },
  email: "owaisibnkhursheed@gmail.com",
  linkedin: "https://linkedin.com/in/owais-ahmad-87093a225",
  linkedinHandle: "linkedin.com/in/owais-ahmad-87093a225",
} as const;

export const summary =
  "Software Engineer with 4+ years of experience building scalable, user-focused web applications and AI-powered platforms using React.js, Next.js, TypeScript, Node.js, Express.js, PostgreSQL/PostGIS, and MongoDB. Experienced across the modern full stack, delivering interactive 3D geospatial intelligence interfaces with MapLibre GL JS and Three.js, Redis caching layers, secure enterprise authentication systems, CMS platforms, and Gemini AI / OpenAI agent integrations.";

export const shortSummary =
  "Building scalable full-stack web applications, interactive 3D geospatial platforms, and AI agent workflows with Next.js, React, TypeScript, and modern LLM integrations.";

export const skills = [
  "JavaScript (ES6+)",
  "TypeScript",
  "HTML5",
  "CSS3",
  "React.js",
  "Next.js",
  "Three.js",
  "MapLibre GL JS",
  "Redux Toolkit",
  "Context API",
  "React Query",
  "Zustand",
  "Tailwind CSS",
  "Bootstrap",
  "Node.js",
  "Express.js",
  "PostgreSQL",
  "PostGIS",
  "Redis",
  "MongoDB",
  "Gemini AI",
  "OpenAI",
  "RESTful APIs",
  "JWT Authentication",
  "Axios",
  "Vercel",
  "Git & GitHub",
] as const;

export const categorizedSkills = {
  frontend: [
    { name: "React.js", level: "Expert", years: "4+ yrs" },
    { name: "Next.js (App Router)", level: "Advanced", years: "3+ yrs" },
    { name: "TypeScript", level: "Advanced", years: "3+ yrs" },
    { name: "Tailwind CSS & CSS3", level: "Expert", years: "4+ yrs" },
    { name: "MapLibre GL JS & Three.js", level: "Advanced", years: "2+ yrs" },
    { name: "Zustand & Redux Toolkit", level: "Advanced", years: "3+ yrs" },
    { name: "React Query & Context API", level: "Advanced", years: "3+ yrs" },
  ],
  aiAndAutomation: [
    {
      name: "Gemini AI & OpenAI",
      level: "Advanced",
      desc: "Multi-provider LLM integration, structured outputs & streaming UX",
    },
    {
      name: "AI Agents & Tool Calling",
      level: "Advanced",
      desc: "Autonomous planning, geospatial tool calling & multi-step workflows",
    },
    {
      name: "RAG Architecture",
      level: "Proficient",
      desc: "Context grounding with vector search & document chunking",
    },
    {
      name: "API Automation",
      level: "Expert",
      desc: "Automated REST data pipelines, live feeds, template processing & webhooks",
    },
    {
      name: "AI Integration",
      level: "Advanced",
      desc: "Embedding intelligent workflows into React & Next.js applications",
    },
  ],
  backend: [
    { name: "Node.js & Express.js", level: "Advanced", years: "3+ yrs" },
    { name: "PostgreSQL & PostGIS", level: "Advanced", years: "2+ yrs" },
    { name: "Redis Caching", level: "Advanced", years: "2+ yrs" },
    { name: "MongoDB & Mongoose", level: "Advanced", years: "3+ yrs" },
    { name: "RESTful API Integration", level: "Expert", years: "4+ yrs" },
    { name: "JWT & Role-Based Auth", level: "Advanced", years: "3+ yrs" },
  ],
  toolsAndWorkflow: [
    { name: "Git & Version Control", level: "Expert" },
    { name: "Vercel & Production Testing", level: "Advanced" },
    { name: "Chrome Extension API", level: "Advanced" },
    { name: "Vite & Webpack", level: "Advanced" },
    { name: "Postman & API Debugging", level: "Expert" },
  ],
} as const;

export const aiAutomationPillars = [
  {
    id: "ai-integration",
    title: "AI Integration",
    tagline: "Intelligent Full-Stack Interfaces",
    icon: "sparkles",
    description:
      "Integrating AI capabilities directly into React and Next.js interfaces—from geospatial discovery in GeoVista AI to responsive state sync and reliable fallback UX.",
    tags: ["Next.js App Router", "Gemini AI", "OpenAI"],
  },
  {
    id: "ai-agents",
    title: "AI Agents & Tool Calling",
    tagline: "Autonomous Geospatial & Task Logic",
    icon: "bot",
    description:
      "Engineering agents that dynamically invoke tools, validate JSON schemas, and orchestrate spatial search, smart navigation, and location-aware actions.",
    tags: ["Function Calling", "Geospatial AI", "Schema Validation"],
  },
  {
    id: "rag",
    title: "RAG (Retrieval-Augmented Generation)",
    tagline: "Context-Aware Knowledge Retrieval",
    icon: "database",
    description:
      "Grounding LLM interactions in verified enterprise documents and spatial data via semantic retrieval, structured context injection, and PostgreSQL/PostGIS backing.",
    tags: ["PostGIS Queries", "Context Grounding", "Embeddings"],
  },
  {
    id: "api-automation",
    title: "API Automation & Caching",
    tagline: "Real-Time Feeds & Workflow Sync",
    icon: "cpu",
    description:
      "Automating real-time traffic and weather REST pipelines with Redis caching, plus AI-driven placeholder extraction and campaign workflows in Legacy Assurance.",
    tags: ["REST APIs", "Redis Caching", "Document Parsing"],
  },
  {
    id: "llm-integration",
    title: "Multi-LLM Engineering",
    tagline: "Structured Outputs & Streaming UI",
    icon: "message",
    description:
      "Connecting Gemini AI and OpenAI models with structured tool schemas, streaming UI responses, markdown rendering, and server-side validation guardrails.",
    tags: ["Gemini & OpenAI", "Structured Outputs", "Prompt Engineering"],
  },
] as const;

export const experience = [
  {
    id: "fintegration",
    role: "Software Engineer (React.js)",
    company: "MobileFirst Applications – Fintegration",
    location: "Gujarat, India",
    period: "Mar 2024 – Jun 2026",
    highlights: [
      "Designed and built reusable React components used across multiple product modules, improving development speed and consistency.",
      "Managed application state using Redux and Context API, reducing bugs related to data flow across components.",
      "Integrated RESTful APIs to connect frontend interfaces with backend services, ensuring reliable data exchange.",
      "Collaborated with designers to translate UI/UX designs into functional, responsive interfaces.",
      "Wrote clean, maintainable, and scalable code following industry best practices; tested and debugged features across the development lifecycle.",
    ],
  },
  {
    id: "accubits",
    role: "Software Engineer (React.js)",
    company: "Accubits Technologies Inc.",
    location: "Thiruvananthapuram, Kerala, India",
    period: "Mar 2022 – Aug 2023",
    highlights: [
      "Optimized React.js components to improve user experience and application performance.",
      "Implemented state management solutions using Redux and Context API for complex, data-driven interfaces.",
      "Built responsive, cross-browser-compatible interfaces and integrated third-party APIs reliably.",
      "Collaborated within an agile team, contributing to code reviews and maintaining code quality standards.",
    ],
  },
  {
    id: "nielit",
    role: "Software Engineer Intern (Web Developer)",
    company:
      "National Institute of Electronics & Information Technology (NIELIT)",
    location: "Rangreth, Budgam, Kashmir, India",
    period: "Sep 2021 – Feb 2022",
    highlights: [
      "Developed responsive web applications using HTML, CSS, JavaScript, and React.js.",
      "Enhanced application interactivity and collaborated with cross-functional teams on feature delivery.",
      "Gained hands-on experience with modern web development practices and version control workflows.",
    ],
  },
] as const;

export const projects: readonly ProjectItem[] = [
  {
    id: "geovista-ai",
    title: "GeoVista AI — AI-Powered 3D Geospatial Intelligence Platform",
    shortTitle: "GeoVista AI",
    status: "Active Development",
    description:
      "AI-powered 3D geospatial intelligence platform featuring interactive 3D maps and terrain visualization, Gemini AI & OpenAI agent tool calling, real-time traffic and weather integration, smart navigation, geospatial search, and location-based emergency assistance.",
    tags: [
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "MapLibre GL JS",
      "Three.js",
      "Zustand",
      "PostgreSQL",
      "PostGIS",
      "Redis",
      "Gemini AI",
      "OpenAI",
      "AI Agents",
      "REST APIs",
      "Vercel",
    ],
    links: [
      {
        label: "Visit Live Project",
        url: "https://geovista-ai.vercel.app",
      },
    ],
    highlights: [
      "Architected the full-stack Next.js and TypeScript platform with Zustand state management, REST API integrations, and Vercel production deployment.",
      "Built interactive 3D maps, terrain visualization, and interactive mini maps powered by MapLibre GL JS and Three.js.",
      "Integrated Gemini AI and OpenAI agents with structured tool calling for geospatial search, local discovery, and smart navigation.",
      "Implemented real-time traffic and weather integrations alongside route visualization and location-based emergency assistance.",
      "Engineered cloud database persistence and caching with PostgreSQL, PostGIS, and Redis, backed by production testing.",
    ],
  },
  {
    id: "cersai",
    title: "CERSAI — Central Registry Platform",
    shortTitle: "CERSAI",
    description:
      "Secure registry platform with authentication, CMS, and role-based management for securitisation asset reconstruction.",
    tags: ["React.js", "TypeScript", "REST APIs", "CMS", "RBAC"],

    links: [
      {
        label: "Preprod Admin",
        url: "https://preprod-admin.niyamitnivesh.in/",
      },
      { label: "Preprod App", url: "https://preprod.niyamitnivesh.in/" },
    ],
    highlights: [
      "Built responsive web interfaces using React.js and TypeScript, and implemented secure authentication and authorization mechanisms.",
      "Collaborated with backend developers to integrate RESTful APIs and streamline data exchange.",
      "Built a content management system (CMS) and role-based management system to support administrative control and scalability.",
      "Designed dynamic input fields for the admin panel and developed a portal for streamlined access and communication.",
    ],
  },
  {
    id: "legacy-assurance",
    title: "Legacy Assurance — AI Document Automation",
    shortTitle: "Legacy Assurance",
    description:
      "AI-powered document automation system with role-based access, CMS, and intelligent campaign workflows.",
    tags: ["React.js", "TypeScript", "Zustand", "React Query", "AI"],
    links: [
      { label: "Admin Panel", url: "https://admin.networkattorney.net/" },
      { label: "UAT Admin", url: "https://adminuat.networkattorney.net/" },
    ],

    highlights: [
      "Developed a responsive, dynamic frontend using React.js, TypeScript, Zustand, and React Query.",
      "Integrated role-based access management and CMS features for flexible content control.",
      "Implemented AI-driven document processing to extract placeholders from Word files and auto-generate variables.",
      "Built an AI-driven campaign creation module to generate and manage document-based responses, streamlining approval workflows.",
    ],
  },
  {
    id: "cryptofunds",
    title: "CryptoFundsToday.com & CodeEgo",
    shortTitle: "CryptoFundsToday",
    description:
      "Scalable Next.js platforms with modern state management and third-party API integrations.",
    tags: ["Next.js", "React Query", "Context API", "Tailwind CSS"],
    links: [],
    highlights: [
      "Developed scalable Next.js components and interfaces, integrating React Context, React Query, and third-party APIs.",
      "Implemented Tailwind CSS for efficient, maintainable styling.",
    ],
  },
  {
    id: "developer-buddy",
    title: "DeveloperBuddy — Chrome Extension",
    shortTitle: "DeveloperBuddy",
    description:
      "Chrome extension built for developer productivity workflows using React and TypeScript.",
    tags: ["React.js", "TypeScript", "Chrome Extension"],
    links: [
      {
        label: "Chrome Web Store",
        url: "https://chrome.google.com/webstore/detail/bud-studio/hfnliplfeblcbeaaikaajpjedmpgniac?hl=en&authuser=6",
      },
    ],
    highlights: [
      "Built a Chrome extension using React.js and TypeScript to support developer productivity workflows.",
    ],
  },
];

export const education = {
  degree: "Bachelor of Computer Applications (BCA)",
  institution: "Amar Singh College",
  location: "Srinagar, Jammu & Kashmir, India",
  period: "May 2018 – Aug 2021",
  grade: "First Class / Distinction",
} as const;

export const navLinks = [
  { href: "#about", label: "About" },
  { href: "#skills", label: "Skills" },
  { href: "#experience", label: "Experience" },
  { href: "#projects", label: "Projects" },
  { href: "#ai-automation", label: "AI & Automation" },
  { href: "#resume", label: "Resume" },
  { href: "#contact", label: "Contact" },
] as const;
