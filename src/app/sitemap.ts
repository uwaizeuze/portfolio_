import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { resolveRequestOrigin } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = resolveRequestOrigin(headers());
  const now = new Date();

  if (!origin) {
    return [
      {
        url: "/",
        lastModified: now,
        changeFrequency: "weekly",
        priority: 1,
      },
    ];
  }

  return [
    {
      url: `${origin}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${origin}/resume.html`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];
}
