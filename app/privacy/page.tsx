import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { LegalSection } from "@/components/site/LegalPage";
import { BRAND } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy | Mr. Bottom Line",
  description:
    "How MrBottomLine handles your data — what we collect, how we store it, who we share it with, and how to delete it.",
  metadataBase: new URL(BRAND.url),
  alternates: { canonical: `${BRAND.url}/privacy` },
  robots: { index: true, follow: true },
};

const LAST_UPDATED = "26 December 2026";

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated={LAST_UPDATED}
      intro={
        <>
          <p>
            MrBottomLine (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;) operates the
            website <b>mrbottomline.club</b> and the
            MrBottomLine Tracker mobile app (collectively, the &ldquo;Service&rdquo;).
            This page explains what personal data we collect, why we collect it,
            how we store it, who we share it with, and how you can request its
            deletion.
          </p>
          <p>
            By using the Service, you agree to the collection and use of
            information in accordance with this policy.
          </p>
        </>
      }
    >

        {/* What we collect */}
        <LegalSection title="1. Information we collect">
          <H3>Account information</H3>
          <p>
            When you sign up, we collect your phone number (for OTP-based
            authentication via Supabase Auth) and optionally a name, username,
            and short bio if you choose to add them on your profile screen.
          </p>

          <H3>Financial transaction data you enter</H3>
          <p>
            The Service is an expense tracker. We store the transactions you log
            — including amount, date, description, category, wallet, optional
            note, and labels — in our database. We never connect to your bank
            account; everything is entered manually by you (typed or via voice
            input).
          </p>

          <H3>Voice and AI input</H3>
          <p>
            If you use the voice-input feature, your spoken text is transcribed
            on-device and the transcript is sent to Anthropic&apos;s Claude API
            for parsing into a structured transaction. Audio is not stored. The
            transcript is sent only to extract transaction fields; we do not
            retain it for training purposes.
          </p>
          <p>
            If you use the AI insights feature on the dashboard, an aggregated
            summary of your recent spending is sent to Anthropic&apos;s Claude
            API to generate a one-paragraph insight. The summary contains
            category totals and date ranges — never raw transaction text.
          </p>

          <H3>Payments</H3>
          <p>
            MBL PFin is free to use. There are no paid plans, and we do not ask
            for or collect any card, UPI or other payment details.
          </p>

          <H3>Technical &amp; usage data</H3>
          <p>
            We log standard server logs (IP address, user agent, request path,
            response time) for debugging and abuse prevention. These logs are
            retained for up to 30 days. We do not run third-party analytics or
            advertising trackers on the Service.
          </p>
        </LegalSection>

        {/* How we use */}
        <LegalSection title="2. How we use your data">
          <ul>
            <li>To operate the Service: render your dashboard, and save your transactions.</li>
            <li>To provide voice and AI features: send transcripts and summaries to Anthropic&apos;s Claude API as described above.</li>
            <li>To send essential service messages, such as security alerts.</li>
            <li>To debug and improve reliability: server logs, error reports.</li>
          </ul>
          <p>
            We do not sell or rent your personal data. We do not use your data
            to train any AI model.
          </p>
        </LegalSection>

        {/* Sharing */}
        <LegalSection title="3. Who we share data with">
          <p>The Service relies on a small number of trusted infrastructure providers:</p>
          <ul>
            <li>
              <strong>Supabase</strong> — database and authentication.
              All transaction data and user profiles are stored here in encrypted form.
            </li>
            <li>
              <strong>Vercel</strong> — application hosting for the website
              and API.
            </li>
            <li>
              <strong>Anthropic</strong> — only for the voice and AI insights
              features described above. Anthropic does not train on data sent
              via API. See{" "}
              <Link
                href="https://www.anthropic.com/legal/privacy"
                target="_blank"
                rel="noopener noreferrer"
              >
                Anthropic&apos;s privacy policy
              </Link>
              .
            </li>
          </ul>
          <p>
            We may also disclose information if required to do so by law or in
            response to a valid legal request.
          </p>
        </LegalSection>

        {/* Storage & security */}
        <LegalSection title="4. Where data is stored &amp; how it&apos;s protected">
          <p>
            All transaction data is stored in our Supabase database, hosted in
            the AWS Mumbai (ap-south-1) region. Data is encrypted in transit
            (TLS) and at rest. Database access is gated by row-level security
            (RLS) — you can only read or write your own rows.
          </p>
          <p>
            Server-side secrets (API keys, webhook signing secrets) are stored
            as encrypted environment variables on Vercel. We rotate sensitive
            credentials periodically.
          </p>
        </LegalSection>

        {/* Retention */}
        <LegalSection title="5. Data retention">
          <p>
            Your transactions and profile remain stored for as long as your
            account is active. If you delete your account, all data associated
            with it is removed from our active database within 30 days, with
            backups purged within 90 days.
          </p>
        </LegalSection>

        {/* Your rights */}
        <LegalSection title="6. Your rights">
          <p>You can, at any time:</p>
          <ul>
            <li>View your transactions, and export them from Settings.</li>
            <li>Edit or delete individual transactions.</li>
            <li>Request full account deletion (see contact below).</li>
            <li>Request a copy of all data we hold about you.</li>
          </ul>
        </LegalSection>

        {/* Children */}
        <LegalSection title="7. Children&apos;s privacy">
          <p>
            The Service is not directed at children under 13, and we do not
            knowingly collect personal data from children under 13. If you
            believe a child has provided us with personal data, please contact
            us and we will delete it.
          </p>
        </LegalSection>

        {/* Changes */}
        <LegalSection title="8. Changes to this policy">
          <p>
            We may update this policy from time to time. The &ldquo;Last
            updated&rdquo; date at the top of this page reflects the most recent
            change. Material changes will be communicated via in-app notice or
            email.
          </p>
        </LegalSection>

        {/* Contact */}
        <LegalSection title="9. Contact &amp; data deletion requests">
          <p>
            For privacy questions, data export, or account deletion, email{" "}
            <Link
              href="mailto:hello@mrbottomline.club"
            >
              hello@mrbottomline.club
            </Link>
            . We aim to respond within 7 business days.
          </p>
          <p>
            Operator: MrBottomLine, India.
          </p>
        </LegalSection>
    </LegalPage>
  );
}

function H3({ children }: { children: React.ReactNode }) {
  return <h3>{children}</h3>;
}
