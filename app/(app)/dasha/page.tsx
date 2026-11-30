import { SeoSection, seoMetadata } from "@/components/seo/seo-section";

export const metadata = seoMetadata("/dasha");

export default function Page() {
  return <SeoSection path="/dasha" />;
}
