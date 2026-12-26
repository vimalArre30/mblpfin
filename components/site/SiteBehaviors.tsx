"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { setupLedgerDemo } from "./ledgerDemo";
import { refinePage, sizePhones } from "./refinements";

/**
 * Wires up the public site after each navigation:
 *  - internal links navigate client-side
 *  - header menu, scroll state and current-page highlight
 *  - phone mockups cloned into [data-screen] slots
 *  - the "try it" ledger demo, the app tabs and the free-spots counter
 *  - one screen per section: snap scrolling, and long lists scroll inside
 *    their own box instead of spilling into the next screen
 */
const TOTAL_SPOTS = 1000;
let spotsCache: number | null = null;

const APP_CAPTIONS: Record<string, string> = {
  dashboard: "Your whole month on one screen: income, spending and what’s left, in rupees the way you think about them.",
  transactions: "Every entry, searchable by amount, category, wallet or date. Recurring rent, SIPs and EMIs repeat on their own.",
  wallets: "HDFC, SBI, UPI, card, cash. Move money between wallets and both sides update, so balances stay right.",
  analytics: "Which categories ate your salary, how six months compare, and a short note on what changed.",
  settings: "Your profile, categories and exports, for any date range.",
};

const LISTS = ".gl,.faq,.facts,.jobs,.tl,.get,.cmp-wrap,.a-scroll,.sits,.soon-grid,.lines,.checks,.gallery,.mini,.steps,ul,ol";

function qsa<T extends Element = HTMLElement>(sel: string, root: ParentNode = document): T[] {
  return Array.from(root.querySelectorAll<T>(sel as never)) as T[];
}

export default function SiteBehaviors() {
  const pathname = usePathname() ?? "/";
  const router = useRouter();

  // Once per mount: html flag, header menu, scroll state, client-side links.
  useEffect(() => {
    const root = document.getElementById("mbl-site");
    if (!root) return;
    document.documentElement.classList.add("mbl-on");
    const nav = root.querySelector<HTMLElement>("#nav");
    const btn = root.querySelector<HTMLButtonElement>("#menuBtn");
    const hdr = root.querySelector<HTMLElement>("#hdr");

    const menu = (open: boolean) => {
      nav?.classList.toggle("open", open);
      btn?.setAttribute("aria-expanded", String(open));
      btn?.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.documentElement.classList.toggle("mbl-menu-open", open);
    };
    const onBtn = () => menu(btn?.getAttribute("aria-expanded") !== "true");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && nav?.classList.contains("open")) { menu(false); btn?.focus(); }
    };
    const onScroll = () => hdr?.classList.toggle("scrolled", window.scrollY > 8);
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || !root.contains(a) || a.target || a.hasAttribute("download")) return;
      const href = a.getAttribute("href") || "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      e.preventDefault();
      menu(false);
      router.push(href);
    };
    btn?.addEventListener("click", onBtn);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("click", onClick);
    return () => {
      btn?.removeEventListener("click", onBtn);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
      root.removeEventListener("click", onClick);
      document.documentElement.classList.remove("mbl-on", "mbl-menu-open", "snap");
    };
  }, [router]);

  // After every navigation: page-level wiring.
  useEffect(() => {
    const root = document.getElementById("mbl-site");
    if (!root) return;
    const cleanups: Array<() => void> = [];
    const main = root.querySelector<HTMLElement>("#main")!;

    // close the menu, mark the current page
    root.querySelector("#nav")?.classList.remove("open");
    document.documentElement.classList.remove("mbl-menu-open");
    const key = pathname.replace(/^\/+/, "").split("/")[0];
    qsa<HTMLAnchorElement>("[data-nav]", root).forEach((a) =>
      a.dataset.nav === key ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")
    );

    // phone mockups
    qsa<HTMLElement>("[data-screen]", main).forEach((slot) => {
      if (slot.childElementCount) return;
      const t = document.getElementById("scr-" + slot.dataset.screen) as HTMLTemplateElement | null;
      if (t) slot.appendChild(t.content.cloneNode(true));
    });

    // our icons and amount formatting on the drawn pages (not on React-rendered lists)
    const drawn = main.querySelector<HTMLElement>(".page");
    if (drawn) refinePage(drawn);

    // ledger demo on the home page
    const ledger = setupLedgerDemo(main);
    if (ledger) cleanups.push(ledger);

    // free spots counter
    const paintSpots = (taken: number) => {
      const t = Math.max(0, Math.min(TOTAL_SPOTS, taken));
      qsa("[data-spots-left]", main).forEach((e) => (e.textContent = (TOTAL_SPOTS - t).toLocaleString("en-IN")));
      qsa("[data-spots-taken]", main).forEach((e) => (e.textContent = t.toLocaleString("en-IN")));
      qsa("[data-spots-bar]", main).forEach((e) => (e.style.width = (t / TOTAL_SPOTS) * 100 + "%"));
    };
    if (main.querySelector("[data-spots-left]")) {
      if (spotsCache !== null) paintSpots(spotsCache);
      else {
        // hide the sample figure until the real one arrives
        qsa(".spots, .spotcard .big, .spotcard .taken", main).forEach((e) => (e.style.visibility = "hidden"));
        fetch("/api/public/spots")
          .then((r) => (r.ok ? r.json() : Promise.reject()))
          .then((d: { taken: number }) => { spotsCache = d.taken; paintSpots(d.taken); })
          .catch(() => {
            // no live number: say it plainly rather than show a made-up one
            qsa(".spots", main).forEach((e) => { e.innerHTML = "<span>Free for the first 1,000 people</span>"; });
            qsa(".spotcard .big, .spotcard .taken, .spotcard .bar", main).forEach((e) => (e.style.display = "none"));
          })
          .finally(() => qsa(".spots, .spotcard .big, .spotcard .taken", main).forEach((e) => (e.style.visibility = "")));
      }
    }

    // app tabs on the home page
    const fit = main.querySelector<HTMLElement>("#winfit");
    const win = fit?.querySelector<HTMLElement>(".win") ?? null;
    const sizeWin = () => {
      if (!fit || !win || !fit.offsetParent) return;
      const sec = fit.closest<HTMLElement>(".scr-s")!;
      let used = 0;
      Array.from(sec.querySelector(".wrap")!.children).forEach((c) => {
        const el = c as HTMLElement;
        if (el !== fit && el.offsetParent) {
          const cs = getComputedStyle(el);
          used += el.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
        }
      });
      const cs = getComputedStyle(sec);
      const avail = sec.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - used - 6;
      win.style.zoom = "1";
      const sc = Math.min(fit.clientWidth / win.offsetWidth, 0.82);
      win.style.zoom = String(sc);
      fit.style.height = Math.max(180, Math.floor(avail)) + "px";
      fit.scrollTop = 0;
    };
    qsa<HTMLButtonElement>("[data-tab]", main).forEach((b) => {
      const onTab = () => {
        const k = b.dataset.tab!;
        qsa("[data-tab]", main).forEach((x) => x.setAttribute("aria-selected", String(x === b)));
        if (!win) return;
        qsa(".a-scr", win).forEach((x) => x.classList.toggle("on", x.dataset.s === k));
        qsa(".a-nav [data-n]", win).forEach((n) => n.classList.toggle("on", (n.dataset.n || "").split(" ").includes(k)));
        const on = win.querySelector<HTMLElement>(".a-scr.on");
        const url = main.querySelector("#vUrl");
        if (on && url) url.textContent = "mblpfin.com/" + on.dataset.url;
        const cap = main.querySelector("#appCap");
        if (cap) cap.textContent = APP_CAPTIONS[k] ?? "";
        sizeWin();
      };
      b.addEventListener("click", onTab);
      cleanups.push(() => b.removeEventListener("click", onTab));
    });

    // one screen per section
    const page = main.querySelector<HTMLElement>(".page");
    const sections = page ? qsa<HTMLElement>(":scope > .scr-s", page) : [];
    const fitSec = (sec: HTMLElement) => {
      if (sec.id === "s-ways") return; // sized by its phones
      sec.classList.remove("tall");
      qsa(".fitscroll", sec).forEach((e) => { e.classList.remove("fitscroll"); e.style.maxHeight = ""; });
      for (let pass = 0; pass < 3; pass++) {
        const over = sec.scrollHeight - sec.clientHeight;
        if (over <= 2) return;
        let best: HTMLElement | null = null, bh = 0;
        qsa(LISTS, sec).forEach((e) => {
          if (!e.offsetParent || e.closest(".winfit") || e.closest(".phone") || e.closest(".fitscroll")) return;
          const h = e.offsetHeight;
          if (h > bh && h - over > 120) { best = e; bh = h; }
        });
        if (!best) break;
        (best as HTMLElement).classList.add("fitscroll");
        (best as HTMLElement).style.maxHeight = bh - over - 4 + "px";
      }
      if (sec.scrollHeight > sec.clientHeight + 2) sec.classList.add("tall");
    };
    const check = () => {
      const on = sections.length > 0;
      document.documentElement.classList.toggle("snap", on);
      sizePhones(main);
      if (!on) return;
      sizeWin();
      sections.forEach(fitSec);
    };
    const onToggle = (e: Event) => {
      const d = e.target as HTMLDetailsElement;
      if (d.tagName !== "DETAILS" || !d.open) return;
      const sec = d.closest<HTMLElement>(".scr-s");
      if (!sec) return;
      qsa<HTMLDetailsElement>("details", sec).forEach((o) => { if (o !== d) o.open = false; });
      setTimeout(() => fitSec(sec), 0);
    };
    main.addEventListener("toggle", onToggle, true);
    window.addEventListener("resize", check);
    const t = setTimeout(check, 50);
    document.fonts?.ready.then(check).catch(() => {});
    cleanups.push(() => {
      main.removeEventListener("toggle", onToggle, true);
      window.removeEventListener("resize", check);
      clearTimeout(t);
      document.documentElement.classList.remove("snap");
    });

    return () => cleanups.forEach((f) => f());
  }, [pathname]);

  return null;
}
