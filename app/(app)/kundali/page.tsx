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
  if (typeof s !== "string") return seoMetadata("/kundali");
  const payload = decodeSharePayload(s);
  if (!payload) return seoMetadata("/kundali");

  const titleText = payload.n
    ? `${payload.n}'s Kundali — Project Celestia`
    : payload.lg
      ? `${payload.lg} Lagna Kundali — Project Celestia`
      : "Vedic Birth Chart — Project Celestia";
  const system = payload.z === "sidereal"
    ? `Vedic · Nirayana · ${payload.ay ?? "Lahiri"}`
    : "Tropical · Sayana";
  const description = [
    `${system} chart for ${payload.d} · ${payload.t} · ${payload.c}.`,
    payload.lg ? `Lagna: ${payload.lg}.` : "",
    payload.nk ? `Nakshatra: ${payload.nk}.` : "",
    "Open the interactive D1, D9, Vimshottari Dasha, and KP charts.",
  ].filter(Boolean).join(" ");
  const imagePath = `/api/og/chart?s=${encodeURIComponent(s)}`;
  const imageUrl = new URL(imagePath, SITE_URL).toString();
  const shareUrl = new URL(`/kundali?s=${encodeURIComponent(s)}`, SITE_URL).toString();
  const base = seoMetadata("/kundali");

  return {
    ...base,
    title: { absolute: titleText },
    description,
    openGraph: {
      ...base.openGraph,
      title: titleText,
      description,
      url: shareUrl,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: "Shared Project Celestia Kundali chart" }],
    },
    twitter: {
      ...base.twitter,
      card: "summary_large_image",
      title: titleText,
      description,
      images: [imageUrl],
    },
  };
}

export default function Page() {
  return <SeoSection path="/kundali" />;
}
