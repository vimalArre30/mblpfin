/**
 * Post-login redirect helpers.
 *
 * `?next=/pro` lets a page bounce an unauthenticated user through login and
 * land back where they started. The value is user-controlled, so only
 * same-origin relative paths are accepted (blocks open redirects such as
 * `//evil.com` or `https://evil.com`).
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith("/")) return null;
  if (next.startsWith("//") || next.includes("\\")) return null;
  return next;
}
