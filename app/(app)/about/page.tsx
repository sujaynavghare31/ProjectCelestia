import { SeoSection, seoMetadata } from "@/components/seo/seo-section";

export const metadata = seoMetadata("/about");

export default function Page() {
  return <SeoSection path="/about" />;
}
