import type { Metadata } from "next";
import { decodeSharePayload } from "@/lib/charts/share-link";
import { SITE_URL } from "@/lib/seo/routes";
import { seoMetadata } from "@/components/seo/seo-section";
import { ShortShareDashboard } from "./share-dashboard";
import { ayanamsaDisplayName } from "@/lib/charts/share-link";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const payload = decodeSharePayload(code);
  const base = seoMetadata("/kundali");
  if (!payload) return base;
  const titleText = payload.n
    ? `${payload.n}'s Kundali — Project Celestia`
    : payload.lg
      ? `${payload.lg} Lagna Kundali — Project Celestia`
      : "Vedic Birth Chart — Project Celestia";
  const system = payload.z === "sidereal"
    ? `Vedic · Nirayana · ${ayanamsaDisplayName(payload.ay)}`
    : "Tropical · Sayana";
  const description = `${system} chart for ${payload.d} · ${payload.t} · ${payload.c}. Open the interactive D1, D9, Vimshottari Dasha, and KP charts.`;
  const imageUrl = new URL(`/api/og/chart?s=${encodeURIComponent(code)}`, SITE_URL).toString();
  const shareUrl = new URL(`/s/${encodeURIComponent(code)}`, SITE_URL).toString();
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

export default async function ShortSharePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return (
    <div data-short-share-code={code} className="min-h-screen">
      <ShortShareDashboard code={code} />
    </div>
  );
}
