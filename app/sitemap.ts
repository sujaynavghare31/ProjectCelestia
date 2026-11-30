import type { MetadataRoute } from "next";
import { SEO_PAGES, SITE_URL } from "@/lib/seo/routes";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const priority = (path: string) => (path === "/" ? 1 : ["/kundali", "/panchang", "/muhurat", "/jamakkol", "/kp-astrology"].includes(path) ? 0.9 : 0.7);
  return [
    ...SEO_PAGES.map((page) => ({ url: `${SITE_URL}${page.path === "/" ? "" : page.path}`, lastModified: now, changeFrequency: (page.path === "/panchang" || page.path === "/muhurat" ? "daily" : "weekly") as "daily" | "weekly", priority: priority(page.path) })),
    { url: `${SITE_URL}/help`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];
}
