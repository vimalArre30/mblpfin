import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";

export const metadata = pageMetadata("help", "/help", "Answers to common questions about MBL PFin: getting started, voice entries, free access and your data.");

export default function HelpPage() {
  return <SitePage page="help" />;
}
