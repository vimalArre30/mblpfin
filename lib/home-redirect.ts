/**
 * Should a visit to "/" be checked for a signed-in user (who goes to the dashboard)?
 * Not when they moved there from inside the site (logo, "Features", etc.), so the
 * home page stays reachable, and not for visitors with no session cookie.
 */
export function mayOpenDashboard(fetchSite: string | null, cookieNames: string[]): boolean {
  if (fetchSite === "same-origin") return false;
  return cookieNames.some((n) => n.startsWith("sb-") && n.includes("-auth-token"));
}
