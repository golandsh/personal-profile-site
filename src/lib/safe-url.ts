const CONTROL_CHAR_OR_BACKSLASH = /[\u0000-\u001f\u007f\\]/;

/**
 * Validates that a URL is an `https:` link that is safe to bind to an anchor `href`.
 * Rejects control characters and backslashes (WHATWG URL normalization bypasses).
 */
export function isExternalHttpUrl(rawHref: string): boolean {
  const trimmed = rawHref.trim();
  if (trimmed.length === 0 || CONTROL_CHAR_OR_BACKSLASH.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}
