// The new site pages are generated HTML, so their GA4 tags are added here after
// each navigation. GaTracker then reads them. Same event names as before.
import { track } from "@/lib/analytics/track";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80);
const SECTION: Record<string, string> = { how: "how_it_works", soon: "roadmap" };

function tag(el: HTMLElement, event: string, params: Record<string, string>) {
  if (el.dataset.ga) return;
  el.dataset.ga = event;
  for (const [k, v] of Object.entries(params)) el.dataset["ga" + k.charAt(0).toUpperCase() + k.slice(1)] = v;
}

export function tagForGa(root: HTMLElement, pathname: string): () => void {
  const page = slug(pathname) || "home";
  root.querySelectorAll<HTMLElement>("section.scr-s").forEach((s, i) => {
    const id = s.id.replace(/^s-/, "");
    s.dataset.gaSection ||= id ? SECTION[id] ?? slug(id) : `${page}_${i + 1}`;
  });

  root.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
    const href = a.getAttribute("href") || "";
    const text = (a.textContent || "").trim();
    const location = a.closest("header") ? "nav" : a.closest("footer") ? "footer"
      : a.closest<HTMLElement>("[data-ga-section]")?.dataset.gaSection ?? page;
    if (href.includes("youtube.com/watch")) {
      const title = (a.textContent || "").replace(/\s*[\d.]+[KM]? views\s*$/, "").trim();
      tag(a, "video_click", { videoTitle: title, ctaLocation: location });
    } else if (href.includes("play.google.com")) tag(a, "play_store_click", { ctaLocation: location });
    else if (/^\/writing\/.+/.test(href)) tag(a, "blog_card_click", { articleSlug: href.slice(9), ctaLocation: location });
    else if (href === "/tracker/login") {
      if (/log in/i.test(text)) tag(a, "login_click", { ctaLocation: location });
      else tag(a, "cta_click", { ctaName: slug(text), ctaLocation: location });
    } else if (location === "nav" || location === "footer") {
      tag(a, "nav_click", { linkName: href === "/" ? "home" : slug(text || href), ctaLocation: location });
    }
  });

  // <details> "toggle" doesn't bubble, so watch the click that is about to open it
  const onClick = (e: Event) => {
    const summary = (e.target as Element).closest?.("summary");
    const details = summary?.parentElement as HTMLDetailsElement | null | undefined;
    if (summary && details && !details.open) track("faq_expand", { question_id: slug(summary.textContent || "") });
  };
  root.addEventListener("click", onClick);
  return () => root.removeEventListener("click", onClick);
}
