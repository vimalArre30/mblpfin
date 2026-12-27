"use client";

import { useEffect, type ReactNode } from "react";

/** Modal shell in the tracker's existing style (bottom sheet on phones). */
export default function Sheet({
  title,
  onClose,
  children,
  footer,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full sm:max-w-lg bg-[#0F1E40] border border-white/15 rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 flex-shrink-0 border-b border-white/10">
          <h2 className="font-playfair text-xl font-semibold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-white/40 hover:text-white/80 transition w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/10"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">{children}</div>
        {footer && <div className="flex gap-3 px-6 py-4 border-t border-white/10 flex-shrink-0">{footer}</div>}
      </div>
    </div>
  );
}

export const inputCls =
  "w-full bg-white/10 border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/40 focus:ring-1 focus:ring-white/20 transition";
export const selectCls =
  "w-full bg-[#0F1E40] border border-white/15 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-white/40 focus:ring-1 focus:ring-white/20 transition";
export const labelCls = "block text-xs font-medium text-white/50 mb-1.5";
export const primaryBtn =
  "flex-1 bg-white text-[#0F1E40] text-sm font-semibold rounded-xl py-2.5 hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed transition";
export const ghostBtn =
  "flex-1 text-sm text-white/60 border border-white/15 rounded-xl py-2.5 hover:border-white/30 hover:text-white/80 transition";

export function inr(n: number, paise = false): string {
  const neg = n < 0;
  const v = Math.abs(n).toLocaleString("en-IN", {
    minimumFractionDigits: paise || Math.round(n * 100) % 100 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${neg ? "−" : ""}₹${v}`;
}
