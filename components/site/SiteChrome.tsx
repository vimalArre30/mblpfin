"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/sections/Navbar";
import SiteFooter from "@/components/SiteFooter";
import SiteBehaviors from "./SiteBehaviors";
import { HEADER_HTML, FOOTER_HTML, SCREEN_TEMPLATES_HTML } from "./generated/chrome";

/**
 * Routes that use the new public site design (Dec 2026 redesign, prototype v7).
 * Everything else keeps the existing chrome: the logged-in tracker, article
 * pages under /writing/[slug] and /tools.
 */
const NEW_SITE_ROUTES = new Set([
  "/",
  "/features",
  "/salaried",
  "/freelancers",
  "/fire",
  "/compare",
  "/writing",
  "/about",
  "/get",
  "/security",
  "/whats-new",
  "/help",
  "/privacy",
  "/delete-account",
  "/tracker/login",
  "/tracker/onboarding",
]);

export function isNewSiteRoute(pathname: string): boolean {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  return NEW_SITE_ROUTES.has(p);
}

// Kept outside the component: React 19 rewrites the markup whenever this object
// changes, which would drop the menu button's click handler on each navigation.
const HEADER = { __html: HEADER_HTML };
const FOOTER = { __html: FOOTER_HTML };
const SCREENS = { __html: SCREEN_TEMPLATES_HTML };

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";

  if (!isNewSiteRoute(pathname)) {
    return (
      <>
        <Navbar />
        {children}
        <SiteFooter />
      </>
    );
  }

  return (
    <div className="mbl-site" id="mbl-site">
      <a className="skip" href="#main">Skip to content</a>
      {/* display: contents so the sticky header sticks to the whole page, not this wrapper */}
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={HEADER} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={FOOTER} />
      {/* Drawn phone screens, cloned into [data-screen] slots by SiteBehaviors */}
      <div hidden dangerouslySetInnerHTML={SCREENS} />
      <SiteBehaviors />
    </div>
  );
}
