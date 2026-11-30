import { SeoSection, seoMetadata } from "@/components/seo/seo-section";

export const metadata = seoMetadata("/prediction");

export default function Page() {
  return <SeoSection path="/prediction" />;
}
