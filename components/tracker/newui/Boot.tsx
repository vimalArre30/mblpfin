import { Bricolage_Grotesque } from "next/font/google";
import "./newui.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });

/** Shown while a /tracker screen loads: the same screen TrackerApp shows while fetching. */
export default function Boot() {
  return (
    <div className={`mbl ${bricolage.variable}`} aria-busy="true">
      <div className="boot" role="status">
        <p>Opening your ledger…</p>
      </div>
    </div>
  );
}
