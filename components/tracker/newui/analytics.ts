// GA4 events for the app. Same names as the earlier React screens, so existing
// reports keep working. Actions that save something are counted when the save
// succeeds; plain clicks are read from the engine's data-* attributes.
// PRIVACY: never send amounts, descriptions, notes or wallet names.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { amountBucket, track } from "@/lib/analytics/track";

const view = () => window.location.pathname.split("/")[2] || "dashboard";
const screen = () => (/^\/tracker\/wallets\/./.test(window.location.pathname) ? "wallet_detail" : view());

export function trackApi<T extends Record<string, any>>(api: T): T {
  const a = api as any;
  const after = (name: string, done: (args: any[], result: any) => void, failed?: (args: any[]) => void) => {
    const real = a[name];
    a[name] = (...args: any[]) =>
      Promise.resolve(real.apply(a, args)).then(
        (r) => { done(args, r); return r; },
        (err) => { failed?.(args); track("action_failed", { action: name }); throw err; },
      );
  };

  after("persist", ([e, old]) => {
    const kind = e.type === "a" ? "adjustment" : e.internal ? "account_move" : e.debt ? "loan"
      : e.inv ? "investment" : e.type === "t" ? "transfer" : e.type === "i" ? "income" : "expense";
    // "entry_saved" stays new entries only, as before; everything else has its own name
    if (old) return track("entry_updated", { entry_type: kind });
    if (kind === "adjustment" || kind === "account_move") return track("balance_adjusted", { entry_type: kind });
    track("entry_saved", {
      entry_type: kind,
      category: kind === "expense" || kind === "income" ? e.cat : undefined,
      wallet_id: a.walletUuid(e.wal),
      amount_bucket: amountBucket(e.amt),
    });
  });
  after(
    "parseVoice",
    ([, mode], r) => track("voice_entry_parsed", { success: !!r?.amt, mode }),
    ([, mode]) => track("voice_entry_parsed", { success: false, mode }),
  );
  after("download", ([kind]) => track("export_downloaded", { kind }));
  after("saveProfile", () => track("profile_save_click"));
  after("addCategory", ([c]) => track("category_add", { entry_type: c.type }));
  after("addLabel", () => track("label_create_click"));
  after("remove", ([ref]) => { if (ref) track("entry_deleted"); });
  after("saveWallet", ([w]) => track("wallet_saved", { is_new: !w.id, wallet_group: w.g }));
  after("saveAccount", ([x]) => track("account_saved", { is_new: !x.pid, account_kind: x.kind }));
  after("addRecurring", ([r]) => track("recurring_added", { entry_type: r.type === "i" ? "income" : "expense" }));
  after("setRecurring", ([, on]) => track("recurring_toggled", { is_on: !!on }));
  after("markSet", () => track("balance_confirmed"));
  after("whatsappDisconnect", () => track("whatsapp_disconnected"));
  after("signOut", () => track("sign_out"));

  // the analytics screen always shows its insight note
  let last = "";
  const seen = () => {
    const now = view();
    if (now === "analytics" && last !== "analytics") track("ai_insight_view");
    last = now;
  };
  const url = a.url;
  a.url = (...args: any[]) => { url.apply(a, args); seen(); };
  seen();
  return api;
}

// data-* attributes whose value is a fixed choice in the interface. Every other
// value (ids, category, wallet and label names) is left out on purpose.
const SAFE_VALUES = new Set(["go", "t", "mode", "per", "txtab", "txtype", "wview", "sec", "group", "dk", "dl", "nak", "nwg", "rtype", "wflow", "kind", "via", "exr", "catf", "asset"]);

const on = (root: HTMLElement, attr: string) =>
  root.querySelector<HTMLElement>(`[data-${attr}][aria-pressed=true],[data-${attr}][aria-selected=true],[data-${attr}][aria-current=true]`)?.getAttribute(`data-${attr}`);

/** Which screen is showing, including the tab inside it. */
function screenName(host: HTMLElement): string {
  const base = screen();
  const attr = base === "transactions" ? "txtab" : base === "wallets" ? "wview" : base === "settings" ? "sec" : null;
  const tab = attr && on(host, attr);
  return tab ? `${base}_${tab}` : base;
}

/** Which panel is open. Read from its controls: titles can hold the user's own words. */
function sheetName(host: HTMLElement): string {
  const sheet = host.querySelector<HTMLElement>("#layer .sheet");
  if (!sheet) return "";
  const has = (q: string) => !!sheet.querySelector(q);
  if (has("#fSave")) return "entry_form";
  if (has("[data-dodelete]")) return "delete_confirm";
  if (has("[data-askdelete]")) return "entry_detail";
  if (has("#nwSave")) return "wallet_form";
  if (has("#naSave")) return "account_form";
  if (has("#ncSave")) return "category_form";
  if (has("#nlSave")) return "label_form";
  if (has("#rSave")) return "recurring_form";
  if (has("#rcIn")) return "balance_check";
  if (has("#delGo")) return "delete_wallet";
  if (has("[data-drillgo]")) return "category_detail";
  return "other";
}

export function trackClicks(host: HTMLElement, walletUuid: (id: string) => string | undefined): () => void {
  // one event each time a screen or panel appears
  let lastScreen = "";
  let lastSheet = "";
  let lastError = "";
  const look = () => {
    if (!host.querySelector("#view")?.firstChild) return;
    const s = screenName(host);
    if (s !== lastScreen) { lastScreen = s; track("app_screen", { screen_name: s }); }
    const p = sheetName(host);
    if (p !== lastSheet) { lastSheet = p; if (p) track("sheet_open", { sheet_name: p, screen_name: s }); }
    const bad = Array.from(host.querySelectorAll<HTMLElement>("#layer .err")).filter((e) => e.textContent?.trim());
    const fields = bad.map((e) => e.id || e.closest(".field")?.querySelector("span")?.textContent?.trim() || "form").join(",");
    if (fields && fields !== lastError) track("form_error", { sheet_name: p, field: fields.slice(0, 100) });
    lastError = fields;
  };
  const watcher = new MutationObserver(look);
  watcher.observe(host, { childList: true, subtree: true, characterData: true });
  look();

  // capture phase: runs before the engine redraws, so the old state is still readable
  const onClick = (ev: Event) => {
    const el = (ev.target as Element).closest?.<HTMLElement>("button,a,[data-entry],[data-wal],[data-go],[data-fsel],[data-drill]");
    if (!el || (el as HTMLButtonElement).disabled) return;
    const d = el.dataset;
    const key = Object.keys(d)[0];
    const name = key?.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
    track("ui_click", {
      control: el.id || name || el.getAttribute("aria-label")?.toLowerCase().replace(/[^a-z]+/g, "_") || el.tagName.toLowerCase(),
      control_value: key && SAFE_VALUES.has(key) ? d[key] : undefined,
      screen_name: screenName(host),
      sheet_name: sheetName(host) || undefined,
    });

    if (d.add !== undefined) track("add_entry_click", { cta_location: screen() });
    else if (d.newwal !== undefined) track("new_wallet_click", { cta_location: view() });
    else if (d.wal) track("wallet_card_click", { wallet_id: walletUuid(d.wal) });
    else if (d.entry) track("transaction_click", { transaction_id: d.entry.slice(1), source: screen() });
    else if (d.per) {
      const mode = host.querySelector<HTMLElement>("[data-mode][aria-pressed=true]")?.dataset.mode;
      track("date_nav_click", { direction: Number(d.per) < 0 ? "prev" : "next", period: mode });
    } else if (d.mode && el.getAttribute("aria-pressed") !== "true") track("period_toggle", { view_type: d.mode });
    if (d.delacct !== undefined) track("delete_account_click");
  };
  // which field was used, never what was typed or picked
  const onChange = (ev: Event) => {
    const t = ev.target as HTMLSelectElement;
    if (t.id === "dashWal") track("wallet_filter_change", { wallet_id: t.value === "all" ? "all" : walletUuid(t.value) });
    if (t.id) track("ui_change", { control: t.id, screen_name: screenName(host), sheet_name: sheetName(host) || undefined });
  };
  host.addEventListener("click", onClick, true);
  host.addEventListener("change", onChange, true);
  return () => {
    watcher.disconnect();
    host.removeEventListener("click", onClick, true);
    host.removeEventListener("change", onChange, true);
  };
}
