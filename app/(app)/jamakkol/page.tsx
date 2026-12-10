import type { Metadata } from "next";
import { SeoSection, seoMetadata } from "@/components/seo/seo-section";
import { decodeSharePayload } from "@/lib/charts/share-link";
import { SITE_URL } from "@/lib/seo/routes";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ s?: string | string[] }>;
}): Promise<Metadata> {
  const { s } = await searchParams;
  if (typeof s !== "string") return seoMetadata("/jamakkol");
  const payload = decodeSharePayload(s);
  if (!payload) return seoMetadata("/jamakkol");

  const title = payload.n
    ? `${payload.n}'s Jamakkol Chart — Project Celestia`
    : "Shared Jamakkol Chart — Project Celestia";
  const system = payload.z === "sidereal"
    ? `Vedic · Nirayana · ${payload.ay ?? "Lahiri"}`
    : "Tropical · Sayana";
  const description = `Jamakkol chart for ${payload.d} · ${payload.t} · ${payload.c}. ${system}. Open the interactive chart and its calculations.`;
  const imageUrl = new URL(`/api/og/chart?s=${encodeURIComponent(s)}&kind=jamakkol`, SITE_URL).toString();
  const shareUrl = new URL(`/jamakkol?s=${encodeURIComponent(s)}`, SITE_URL).toString();
  const base = seoMetadata("/jamakkol");

  return {
    ...base,
    title: { absolute: title },
    description,
    openGraph: {
      ...base.openGraph,
      title,
      description,
      url: shareUrl,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: "Shared Project Celestia Jamakkol chart" }],
    },
    twitter: {
      ...base.twitter,
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default function Page() {
  return <SeoSection path="/jamakkol" />;
}
