export function getConfiguredSiteUrl(): string | null {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  return null;
}

export function resolveRequestOrigin(headersList: Headers): string {
  const configured = getConfiguredSiteUrl();
  if (configured) return configured;

  const host =
    headersList.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    headersList.get("host")?.trim();
  const proto =
    headersList.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (host && (host.startsWith("localhost") || host.startsWith("127.0.0.1"))
      ? "http"
      : "https");

  if (host) {
    return `${proto}://${host}`;
  }

  return "";
}
