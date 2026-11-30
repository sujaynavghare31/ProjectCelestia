import { SeoSection, seoMetadata } from "@/components/seo/seo-section";

export const metadata = seoMetadata("/panchang");

export default function Page() {
  return <SeoSection path="/panchang" />;
}
