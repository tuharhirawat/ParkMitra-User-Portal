export type BannerType = "offer" | "announcement" | "maintenance";

export type SafeBannerLink =
  | { kind: "internal"; to: string }
  | { kind: "external"; href: string };

const VALID_BANNER_TYPES = new Set<BannerType>([
  "offer",
  "announcement",
  "maintenance",
]);

export function isValidBannerType(value: unknown): value is BannerType {
  return typeof value === "string" && VALID_BANNER_TYPES.has(value as BannerType);
}

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export function resolveSafeBannerLink(
  rawUrl: string | null | undefined,
): SafeBannerLink | null {
  if (typeof rawUrl !== "string") return null;

  const trimmed = rawUrl.trim();
  if (!trimmed || hasControlChars(trimmed)) return null;

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("\\")) {
      return null;
    }
    return { kind: "internal", to: trimmed };
  }

  if (!trimmed.startsWith("https://")) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return null;
    }

    if (
      typeof window !== "undefined" &&
      parsed.origin === window.location.origin
    ) {
      return {
        kind: "internal",
        to: `${parsed.pathname}${parsed.search}${parsed.hash}`,
      };
    }

    return { kind: "external", href: parsed.toString() };
  } catch {
    return null;
  }
}

export function resolveSafeBannerImageUrl(
  rawUrl: string | null | undefined,
): string | null {
  if (typeof rawUrl !== "string") return null;

  const trimmed = rawUrl.trim();
  if (!trimmed || hasControlChars(trimmed)) return null;
  if (!trimmed.startsWith("https://")) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
