import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";
import { BRAND } from "@/lib/constants";

export const metadata = pageMetadata(
  "home",
  "",
  "Say “250, chai, cash” and MBL PFin logs it in three seconds. A voice expense tracker built for India: UPI, cash, cards and every bank. Free for the first 1,000 people."
);

const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "MBL PFin: AI Expense Tracker",
      url: `${BRAND.url}/`,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Any",
      browserRequirements: "Any modern browser",
      offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "How does voice expense tracking work in MBL PFin?",
          acceptedAnswer: { "@type": "Answer", text: "Tap the mic and speak naturally, for example 'spent 450 on Zomato from HDFC'. AI fills in the amount, category, wallet and date, and you confirm before it saves." },
        },
        {
          "@type": "Question",
          name: "Is MBL PFin free?",
          acceptedAnswer: { "@type": "Answer", text: "Yes. The first 1,000 people get everything free, with no limits on entries, wallets or categories." },
        },
        {
          "@type": "Question",
          name: "Does MBL PFin work with every bank and UPI app?",
          acceptedAnswer: { "@type": "Answer", text: "Yes. Every bank account, card, UPI app and cash is a wallet you name yourself, so it works with any bank." },
        },
      ],
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeSchema) }} />
      <SitePage page="home" />
    </>
  );
}
