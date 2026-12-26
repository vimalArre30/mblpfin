import type { Metadata } from "next";
import { BRAND } from "@/lib/constants";
import { SITE_PAGES, type SitePageKey } from "./generated/pages";

/** Page metadata for the redesigned public pages. */
export function pageMetadata(page: SitePageKey, path: string, description: string): Metadata {
  const title = SITE_PAGES[page].title;
  const url = `${BRAND.url}${path}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: BRAND.name,
      type: "website",
      images: [{ url: `${BRAND.url}/images/og-image.jpg`, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [`${BRAND.url}/images/og-image.jpg`] },
  };
}
