import SitePage from "@/components/site/SitePage";
import { pageMetadata } from "@/components/site/meta";

export const metadata = pageMetadata("salaried", "/salaried", "See exactly where your salary goes, category by category. A voice expense tracker for salaried professionals in India.");

export default function SalariedPage() {
  return <SitePage page="salaried" />;
}
