import { SeoSection, seoMetadata } from "@/components/seo/seo-section";

export const metadata = seoMetadata("/transit-calendar");

export default function Page() {
  return <SeoSection path="/transit-calendar" />;
}
