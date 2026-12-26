"use client";

// The new MBL PFin interface (prototype 05), running on real data.
// One client shell hosts every /tracker screen; the engine switches screens
// itself and keeps the address bar in step, so there's no page reload
// between Dashboard, Transactions, Wallets, Analytics, Settings and Pro.

import { useEffect, useRef, useState } from "react";
import { Bricolage_Grotesque, Kalam } from "next/font/google";
import { createClient } from "@/lib/supabase/client";
import { loadCfg, makeApi, type Engine } from "./data";
import { trackApi, trackClicks } from "./analytics";
import "./newui.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const kalam = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-kalam", display: "swap" });

const SKELETON = "<div class=\"app\" id=\"app\">\n      <header class=\"top\">\n        <button class=\"logo\" data-go=\"dashboard\" aria-label=\"MBL PFin, dashboard\"><svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" aria-hidden=\"true\"><rect width=\"100\" height=\"100\" rx=\"24\" fill=\"#0F1F57\"/><path fill=\"#F5A524\" fill-rule=\"evenodd\" d=\"M24 14H56C73 14 81 23 81 33C81 41 76 46 70 49C79 52 85 59 85 68C85 79 74 86 58 86H24ZM43 28V42H54C64 42 64 28 54 28ZM43 56V72H56C68 72 68 56 56 56Z\"/><path fill=\"none\" stroke=\"#0F1F57\" stroke-width=\"11\" stroke-linejoin=\"round\" d=\"M13 76L37 51L49 61L76 33\"/><path fill=\"none\" stroke=\"#FFF8E8\" stroke-width=\"5.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\" d=\"M13 76L37 51L49 61L76 33\"/><path fill=\"#FFF8E8\" stroke=\"#0F1F57\" stroke-width=\"3\" paint-order=\"stroke\" d=\"M89 20L85 42L68 26Z\"/></svg><span>MBL PFin</span></button>\n        <div class=\"ttl\" id=\"ttl\"></div>\n        <nav class=\"tabs\" aria-label=\"App\">\n          <button data-go=\"dashboard\">Dashboard</button><button data-go=\"transactions\">Transactions</button><button data-go=\"wallets\">Wallets</button><button data-go=\"analytics\">Analytics</button><button data-go=\"settings\">Settings</button>\n        </nav>\n        <span class=\"sp\"></span>\n        <button class=\"addbtn\" data-add><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#13224B\" stroke-width=\"2.4\" stroke-linecap=\"round\"><rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\" fill=\"#13224B\" stroke=\"none\"/><path d=\"M5 11a7 7 0 0 0 14 0M12 18v3\"/></svg>Add entry</button>\n        <button class=\"av\" id=\"avatar\" data-go=\"settings\" aria-label=\"Your profile\"></button>\n      </header>\n      <div class=\"scroll\" id=\"scroll\"><main class=\"page\" id=\"view\" tabindex=\"-1\"></main></div>\n      <nav class=\"bnav\" aria-label=\"App\">\n        <button data-go=\"dashboard\"><svg viewBox=\"0 0 24 24\"><path d=\"M3 10.5 12 3l9 7.5V21H3z\"/></svg>Home</button>\n        <button data-go=\"transactions\"><svg viewBox=\"0 0 24 24\"><path d=\"M4 6h16M4 12h16M4 18h10\"/></svg>Entries</button>\n        <button data-go=\"wallets\"><svg viewBox=\"0 0 24 24\"><rect x=\"3\" y=\"6\" width=\"18\" height=\"13\" rx=\"2\"/><path d=\"M3 10h18M16 15h2\"/></svg>Wallets</button>\n        <button data-go=\"analytics\"><svg viewBox=\"0 0 24 24\"><path d=\"M4 20V10M10 20V4M16 20v-7M22 20H2\"/></svg>Insights</button>\n        <button data-go=\"settings\"><svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"12\" r=\"1\"/><circle cx=\"5\" cy=\"12\" r=\"1\"/><circle cx=\"19\" cy=\"12\" r=\"1\"/></svg>More</button>\n      </nav>\n      <button class=\"fab\" data-add aria-label=\"Add entry\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#13224B\" stroke-width=\"2.4\" stroke-linecap=\"round\"><rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\" fill=\"#13224B\" stroke=\"none\"/><path d=\"M5 11a7 7 0 0 0 14 0M12 18v3\"/></svg></button>\n      <div class=\"layer\" id=\"layer\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"shTitle\"></div>\n      <div class=\"toast\" id=\"toast\" role=\"status\"><span id=\"toastMsg\"></span><button id=\"toastUndo\" type=\"button\" hidden>Undo</button></div>\n    </div>";

export default function TrackerApp() {
  const host = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let engine: Engine | null = null;
    let dead = false;
    let pending: Promise<void> | null = null;
    let again = false;
    let untrack: (() => void) | null = null;
    const supabase = createClient();

    const reload = () => {
      // Coalesce bursts of saves into one fetch.
      if (pending) { again = true; return; }
      pending = loadCfg(supabase)
        .then((cfg) => { if (!dead && engine) engine.reload(cfg); })
        .catch((e) => { if (e?.message === "signed_out") window.location.href = "/tracker/login"; })
        .finally(() => { pending = null; if (again) { again = false; reload(); } });
    };

    (async () => {
      try {
        const [cfg, mod] = await Promise.all([loadCfg(supabase), import("./engine.js")]);
        if (dead || !host.current || !shell.current) return;
        if (!shell.current.firstChild) shell.current.innerHTML = SKELETON;
        const av = host.current.querySelector(".top .av");
        if (av) av.textContent = (cfg.profile.name || cfg.profile.user || "•").trim().charAt(0).toUpperCase();
        const api = trackApi(makeApi(supabase, reload, () => undefined));
        untrack = trackClicks(host.current, api.walletUuid);
        engine = mod.mountTracker(cfg, api) as Engine;
        setState("ready");
      } catch (e: any) {
        if (e?.message === "signed_out") { window.location.href = "/tracker/login"; return; }
        console.error("[new ui] failed to start", e);
        setMessage("We couldn’t load your entries. Check your connection and refresh the page.");
        setState("error");
      }
    })();

    const onFocus = () => { if (document.visibilityState === "visible") reload(); };
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      dead = true;
      document.removeEventListener("visibilitychange", onFocus);
      untrack?.();
      engine?.destroy();
    };
  }, []);

  return (
    <div className={`mbl ${bricolage.variable} ${kalam.variable}`} ref={host} aria-busy={state === "loading"}>
      {/* The shell is inserted once, outside React, so a re-render can never replace it
          (that dropped the engine's listeners and the profile initial). */}
      <div style={{ display: "contents" }} ref={shell} />
      {state !== "ready" && (
        <div className="boot" role="status">
          {state === "loading" ? <p>Opening your ledger…</p> : <p>{message}</p>}
        </div>
      )}
    </div>
  );
}
