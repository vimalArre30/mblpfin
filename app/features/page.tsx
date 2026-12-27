import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";

export const metadata = pageMetadata("features", "/features", "Voice logging, wallets with transfers on both sides, plain-English insights and export. Everything MBL PFin does, free for the first 1,000 people.");

export default function FeaturesPage() {
  return <SitePage page="features" />;
}
