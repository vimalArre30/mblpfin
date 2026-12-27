import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";

export const metadata = pageMetadata("fire", "/fire", "Your FIRE number starts with real annual expenses. Log twelve months with MBL PFin and get the real one.");

export default function FirePage() {
  return <SitePage page="fire" />;
}
