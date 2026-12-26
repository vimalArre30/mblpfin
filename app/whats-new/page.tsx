import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";

export const metadata = pageMetadata("whats-new", "/whats-new", "What has shipped in MBL PFin and what is coming next.");

export default function WhatsNewPage() {
  return <SitePage page="whats-new" />;
}
