import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/routes";

// Search engines and AI assistants may read the public pages; APIs, accounts and saved charts stay private.
const PRIVATE = ["/api/", "/admin", "/saved-charts", "/login", "/sign-in", "/sign-up"];
const AI_CRAWLERS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "Google-Extended", "PerplexityBot", "ClaudeBot", "Claude-SearchBot", "Applebot-Extended", "Bingbot"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: "/", disallow: PRIVATE })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
