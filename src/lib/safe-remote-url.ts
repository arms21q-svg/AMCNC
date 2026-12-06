import "server-only";

const ALLOWED_LINK_PROTOCOLS = new Set([
  "http:",
  "https:",
  "tel:",
  "mailto:",
]);

function getConfiguredImageHosts(): string[] {
  const hosts = new Set<string>();
  for (const raw of [
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
  ]) {
    const value = raw?.trim();
    if (!value) continue;
    try {
      hosts.add(new URL(value).hostname.toLowerCase());
    } catch {
      /* ignore invalid env */
    }
  }
  hosts.add("images.unsplash.com");
  return [...hosts];
}

/** Only allow fetching image bytes from trusted hosts (SSRF guard). */
export function isAllowedImageFetchUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) {
      return false;
    }
    // Block obvious private/link-local IPs
    if (
      /^(10\.|192\.168\.|169\.254\.|127\.|0\.|::1|fc|fd)/i.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }

    const allowed = getConfiguredImageHosts();
    if (allowed.some((h) => host === h || host.endsWith(`.${h}`))) {
      return true;
    }
    if (host.endsWith(".supabase.co") || host.endsWith(".supabase.in")) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/** Safe href for floating/social CTAs — blocks javascript: and data:. */
export function isAllowedPublicHref(url: string): boolean {
  const value = url.trim();
  if (!value) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  if (value.startsWith("tel:") || value.startsWith("mailto:")) return true;
  try {
    const parsed = new URL(value);
    return ALLOWED_LINK_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

export const publicHrefSchemaRefine = {
  message: "رابط غير صالح",
  check: (value: string) => isAllowedPublicHref(value),
};
