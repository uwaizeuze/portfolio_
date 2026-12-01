# Owais Ahmad — Portfolio

A cinematic, production-ready personal portfolio built with Next.js 15, Three.js, Framer Motion, and Tailwind CSS.

## Tech Stack

- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling:** Tailwind CSS
- **Animation:** Framer Motion + Lenis smooth scroll
- **3D:** Three.js + React Three Fiber + Drei
- **Theming:** next-themes (Dark + Light mode)
- **Forms:** React Hook Form + Zod

## Features

- Anti-gravity floating 3D shapes with mouse-reactive physics
- Custom cursor with particle trail
- Elegant 3D loading screen
- Interactive skills constellation
- Project cards with modal detail view
- Fully responsive design
- SEO optimized
- Dark/Light theme with smooth transitions

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Build

```bash
npm run build
npm start
```

## Project Structure

```
src/
├── app/              # Next.js App Router pages & API
├── components/
│   ├── cursor/       # Custom cursor
│   ├── layout/       # Navbar, Footer, ThemeToggle
│   ├── providers/    # Theme, Lenis, App providers
│   ├── sections/     # Hero, About, Skills, etc.
│   ├── three/        # R3F 3D scenes
│   └── ui/           # Reusable UI components
├── data/             # Portfolio content
├── hooks/            # Custom React hooks
└── lib/              # Utilities & schemas
```

## Contact Form & AI Integrations

Copy `.env.example` to `.env.local` and configure:

- `SMTP_HOST`: Gmail SMTP host (`smtp.gmail.com`)
- `SMTP_PORT`: SMTP port (`465` for SSL or `587` for STARTTLS)
- `SMTP_USER`: Your Gmail address (`owaisibnkhursheed@gmail.com`)
- `SMTP_PASS`: 16-character Google App Password (requires 2-Step Verification enabled on Google Account)
- `CONTACT_EMAIL`: Destination inbox (`owaisibnkhursheed@gmail.com`)
- `EMAIL_FROM` *(optional)*: Display sender header (defaults to `"Owais Ahmad Portfolio" <SMTP_USER>`)
- `GEMINI_API_KEY` / `OPENAI_API_KEY` *(optional)*: Enables live LLM responses in the Portfolio AI Assistant and AI-Powered WhatsApp Message Builder.

The contact API (`src/app/api/contact/route.ts`) runs on the Node.js runtime, validates submissions with Zod, enforces rate limiting and honeypot spam checks, and sends HTML/text emails via Gmail SMTP (Nodemailer) with `Reply-To` set to the visitor's email.

## License

Private — © Owais Ahmad
