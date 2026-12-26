import { SITE_PAGES, type SitePageKey } from "./generated/pages";

/**
 * Renders one page of the public site from the approved prototype markup.
 * The markup is our own static content (no user input), so injecting it is safe.
 * Interactive parts (demo ledger, app tabs, spots counter, one-screen fitting)
 * are wired up by SiteBehaviors once the page is on screen.
 */
export default function SitePage({ page }: { page: SitePageKey }) {
  const { html } = SITE_PAGES[page];
  return (
    <section
      className={`page active${page === "home" ? " home" : ""}`}
      data-route={page === "home" ? "" : page}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function sitePageTitle(page: SitePageKey): string {
  return SITE_PAGES[page].title;
}
