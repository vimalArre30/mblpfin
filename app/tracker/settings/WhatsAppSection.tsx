"use client";

import { useCallback, useEffect, useState } from "react";

type Status = {
  enabled: boolean;
  connected: boolean;
  phone_masked: string | null;
  bot_number: string | null;
};

export default function WhatsAppSection() {
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/tracker/whatsapp");
    if (res.ok) setStatus(await res.json());
  }, []);

  useEffect(() => { load(); }, [load]);

  async function disconnect() {
    setBusy(true);
    await fetch("/api/tracker/whatsapp", { method: "DELETE" });
    await load();
    setBusy(false);
  }

  if (!status) return null;

  return (
    <section className="mb-8 rounded-2xl border border-white/10 bg-white/5 p-5">
      <h2 className="font-playfair text-lg font-bold text-white">WhatsApp</h2>
      <p className="mt-1 text-sm text-white/40">
        Log entries by sending a text or voice note on WhatsApp. Nothing is saved until you tap Add.
      </p>

      {!status.enabled ? (
        <p className="mt-4 text-sm text-white/50">Coming soon.</p>
      ) : status.connected ? (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-sm text-white/80">Connected to {status.phone_masked}</p>
          <button onClick={disconnect} disabled={busy} className="text-sm text-red-400 hover:text-red-300">
            Disconnect
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3 text-sm text-white/80">
          <p>Message the MBL PFin bot and verify with an OTP to connect.</p>
          {status.bot_number && (
            <a href={`https://wa.me/${status.bot_number}?text=Hi`} target="_blank" rel="noreferrer" className="inline-block rounded-lg bg-green-600 px-4 py-2 text-white">
              Open WhatsApp
            </a>
          )}
        </div>
      )}
    </section>
  );
}
