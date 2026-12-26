import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { LegalSection } from "@/components/site/LegalPage";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Delete your account | MBL PFin",
  description:
    "How to request deletion of your MBL PFin (MrBottomLine) account and all associated data. Steps, what's deleted, what's kept.",
  metadataBase: new URL(BRAND.url),
  alternates: { canonical: `${BRAND.url}/delete-account` },
  robots: { index: true, follow: true },
};

const LAST_UPDATED = "26 December 2026";

export default function DeleteAccountPage() {
  return (
    <LegalPage
      title="Delete your account"
      updated={LAST_UPDATED}
      intro={
        <>
          <p>
            This page explains how to request deletion of your{" "}
            <span>MBL PFin</span> account (the Android
            app published by MrBottomLine on Google Play) and all data
            associated with it. We process every deletion request manually and
            confirm by email within 7 business days.
          </p>
          <p>
            If you only want to remove specific transactions or wallets without
            deleting your whole account, you can do that yourself from the app —
            no need to contact us.
          </p>
        </>
      }
      action={
        <a className="btn" href="mailto:hello@mrbottomline.club?subject=Delete%20my%20MBL%20PFin%20account">
          Write the email
        </a>
      }
    >

        {/* How to request deletion */}
        <LegalSection title="1. How to request account deletion">
          <p>
            In the web app, <span>Settings → Account → Delete account</span>{" "}
            brings you to this page.
          </p>
          <p>
            Send an email from the address you have access to (it doesn&apos;t
            need to match anything we have on file) with the following:
          </p>
          <ul className="lp-mail">
            <li>
              <span>To:</span>{" "}
              <Link
                href="mailto:hello@mrbottomline.club?subject=Delete%20my%20MBL%20PFin%20account"
              >
                hello@mrbottomline.club
              </Link>
            </li>
            <li>
              <span>Subject:</span> Delete my MBL PFin
              account
            </li>
            <li>
              <span>Body:</span> the phone number you
              signed up with (in international format, e.g.{" "}
              <span>+91 98XXX XXXXX</span>), and a brief
              confirmation that you want the account permanently deleted.
            </li>
          </ul>
          <p>
            We will reply within 7 business days confirming the deletion. You
            don&apos;t need to send any sensitive information (no passwords, no
            OTP codes, no payment details).
          </p>
        </LegalSection>

        {/* What gets deleted */}
        <LegalSection title="2. What data is deleted">
          <p>
            On confirmation, the following is permanently removed from our
            active database within 30 days:
          </p>
          <ul>
            <li>
              Your <span>user profile</span> — phone
              number, name, username, bio.
            </li>
            <li>
              Every <span>transaction</span> you logged
              (income, expense, transfer, loan, balance adjustment and opening balance),
              including recurring ones.
            </li>
            <li>
              Every <span>wallet</span>, <span>account</span>,{" "}
              <span>category</span> and <span>label</span> you created.
            </li>
            <li>
              Every <span>voice transcript</span> sent
              for AI parsing (these are already not stored long-term — Anthropic
              processes them and discards; nothing about them is retained on our
              side once parsing returns).
            </li>
            <li>
              Authentication records (Supabase Auth user) — your phone number
              cannot log in to MBL PFin again unless you create a new account.
            </li>
          </ul>
          <p>
            All database backups containing your data are purged within 90 days
            of the active-database deletion.
          </p>
        </LegalSection>

        {/* What is kept */}
        <LegalSection title="3. What data is retained, and for how long">
          <p>
            A small amount of data is kept even after account deletion:
          </p>
          <ul>
            <li>
              <span>Anonymised aggregate metrics</span> —
              counts like &ldquo;total active users in May 2026&rdquo; that
              cannot be linked back to any individual user. Retained
              indefinitely for product analytics.
            </li>
            <li>
              <span>Email correspondence</span> with
              hello@mrbottomline.club regarding your deletion request — retained
              for up to 12 months for support/audit reference.
            </li>
          </ul>
        </LegalSection>

        {/* Self-serve alternatives */}
        <LegalSection title="4. Self-serve alternatives (no email needed)">
          <p>
            If you only want partial control over your data, you can do the
            following yourself from inside the app — no deletion request
            needed:
          </p>
          <ul>
            <li>
              <span>Export</span> your transactions —
              from
              Settings → Export, as CSV, Excel or PDF.
            </li>
            <li>
              <span>Delete individual transactions</span>
              {" "}— open the entry and choose Delete. In the web app you can undo it
              for a few seconds.
            </li>
            <li>
              <span>Delete wallets, categories, or
              labels</span> — from the Settings screen in the Android app.
            </li>
          </ul>
        </LegalSection>

        {/* Contact */}
        <LegalSection title="5. Contact">
          <p>
            For account deletion requests or any privacy-related question, email{" "}
            <Link
              href="mailto:hello@mrbottomline.club"
            >
              hello@mrbottomline.club
            </Link>
            .
          </p>
          <p>
            Operator: MrBottomLine, India. App: MBL PFin
            (package <span>club.mblpfin</span>) on Google
            Play. See also our{" "}
            <Link
              href="/privacy"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </LegalSection>
    </LegalPage>
  );
}
