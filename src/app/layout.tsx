import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AppProviders } from "@/components/providers/AppProviders";
import { Footer } from "@/components/layout/Footer";
import { personalInfo, summary, projects, education } from "@/data/portfolio";
import { getConfiguredSiteUrl } from "@/lib/site-url";
import "./globals.css";

const plusJakarta = localFont({
  src: "../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "200 800",
});

const spaceGrotesk = localFont({
  src: "../../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
  variable: "--font-display",
  display: "swap",
  weight: "300 700",
});

const jetbrainsMono = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  variable: "--font-jetbrains",
  display: "swap",
  weight: "100 800",
});

const configuredSiteUrl = getConfiguredSiteUrl();

export const metadata: Metadata = {
  ...(configuredSiteUrl ? { metadataBase: new URL(configuredSiteUrl) } : {}),
  alternates: {
    canonical: "/",
  },
  title:
    "Owais Ahmad — Software Engineer | React.js, Next.js, Full-Stack & AI Systems",
  description:
    "Software Engineer based in Srinagar, Jammu & Kashmir, India with 4+ years of experience building scalable Next.js, React.js, TypeScript, 3D geospatial, and AI agent web platforms including GeoVista AI.",
  keywords: [
    "Owais Ahmad",
    "Software Engineer",
    "React.js",
    "Next.js",
    "TypeScript",
    "Node.js",
    "Frontend Developer",
    "Full Stack Developer",
    "AI Agent Engineer",
    "GeoVista AI",
    "MapLibre GL JS",
    "Three.js",
    "PostGIS",
    "PostgreSQL",
    "Redis",
    "Gemini AI",
    "OpenAI",
    "Srinagar, Jammu & Kashmir, India",
    "Srinagar",
    "Jammu & Kashmir",
    "India",
  ],
  authors: [{ name: personalInfo.name, url: personalInfo.linkedin }],
  creator: personalInfo.name,
  openGraph: {
    type: "website",
    locale: "en_US",
    title: "Owais Ahmad — Software Engineer | Full-Stack, 3D Geospatial & AI",
    description:
      "Software Engineer in Srinagar, Jammu & Kashmir, India building scalable React, Next.js, TypeScript, 3D geospatial, and AI-powered applications.",
    siteName: "Owais Ahmad Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Owais Ahmad — Software Engineer | Full-Stack & AI",
    description:
      "Building scalable React, Next.js, TypeScript, 3D geospatial, and AI agent platforms from Srinagar, Jammu & Kashmir, India.",
  },
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
    apple: "/favicon.svg",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      name: personalInfo.name,
      jobTitle: personalInfo.title,
      description: summary,
      email: `mailto:${personalInfo.email}`,
      telephone: personalInfo.phone,
      address: {
        "@type": "PostalAddress",
        addressLocality: personalInfo.coordinates.city,
        addressRegion: personalInfo.coordinates.region,
        addressCountry: personalInfo.coordinates.country,
      },
      alumniOf: {
        "@type": "CollegeOrUniversity",
        name: education.institution,
      },
      sameAs: [personalInfo.linkedin],
      knowsAbout: [
        "React.js",
        "Next.js",
        "TypeScript",
        "Tailwind CSS",
        "Node.js",
        "MapLibre GL JS",
        "Three.js",
        "PostgreSQL",
        "PostGIS",
        "Redis",
        "Gemini AI",
        "OpenAI",
        "AI Agents",
        "RAG Architecture",
      ],
    },
    {
      "@type": "SoftwareApplication",
      name: projects[0].title,
      applicationCategory: "Geospatial Intelligence Application",
      operatingSystem: "Web",
      url: projects[0].links[0]?.url,
      description: projects[0].description,
      author: {
        "@type": "Person",
        name: personalInfo.name,
      },
    },
  ],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f9fc" },
    { media: "(prefers-color-scheme: dark)", color: "#050505" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  if (theme === 'light') {
                    document.documentElement.classList.remove('dark');
                  } else {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${plusJakarta.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <AppProviders>
          <main>{children}</main>
          <Footer />
        </AppProviders>
      </body>
    </html>
  );
}
