import { NextResponse } from "next/server";
import { z } from "zod";
import { findMuhurats } from "@/lib/astrology/muhurat/engine";
import { withApiMetrics } from "@/lib/server/api-metrics";
import { canonicalJson, TtlLruCache } from "@/lib/server/lru-cache";
import { consumeRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const preferredRegion = ["bom1"];

const schema = z.object({
  activity: z.string().min(1).max(40),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  days: z.number().int().min(1).max(45),
  lat: z.number().min(-66).max(66),
  lng: z.number().min(-180).max(180),
  timezone: z.string().min(1).max(64),
  system: z.enum(["vedic", "western"]).default("vedic"),
  gemPlanet: z.string().max(12).optional(),
  direction: z.enum(["east", "west", "north", "south"]).optional(),
  natalMoonLongitude: z.number().min(0).max(360).optional(),
});
const responseCache = new TtlLruCache<unknown>(128, 60 * 60 * 1000);

async function postMuhurat(request: Request) {
  const limit = consumeRateLimit(request, "muhurat");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid muhurat request." }, { status: 400 });
  const cacheKey = canonicalJson(parsed.data);
  const cached = responseCache.get(cacheKey);
  if (cached) return NextResponse.json(cached, { headers: { "X-Celestia-Cache": "HIT" } });
  try {
    const response = findMuhurats(parsed.data);
    responseCache.set(cacheKey, response);
    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Muhurat search failed." }, { status: 500 });
  }
}

export function POST(request: Request) {
  return withApiMetrics("muhurat", "POST", () => postMuhurat(request));
}
