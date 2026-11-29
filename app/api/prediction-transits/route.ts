import { NextResponse } from "next/server";
import swe from "swisseph";
import { z } from "zod";
import { AYANAMSA_MODES } from "@/lib/server/ayanamsa-modes";
import { withApiMetrics } from "@/lib/server/api-metrics";
import { canonicalJson, TtlLruCache } from "@/lib/server/lru-cache";
import { consumeRateLimit } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const preferredRegion = ["bom1"];

// Slow-planet transits (Jupiter, Saturn) over natal targets, merged into windows. Same zodiac as the chart.
const schema = z.object({
  targets: z.array(z.object({ label: z.string().max(40), longitude: z.number() })).min(1).max(12),
  fromYear: z.number().int().min(1900).max(2150),
  years: z.number().int().min(1).max(40),
  zodiacMode: z.enum(["sidereal", "tropical"]),
  ayanamsa: z.string().default("lahiri"),
  customAyanamsaDegrees: z.number().optional(),
  orb: z.number().min(0.5).max(3).default(1.5),
});

const norm = (x: number) => ((x % 360) + 360) % 360;
const sep = (a: number, b: number) => Math.abs(norm(a - b + 180) - 180);
const ASPECTS: Record<string, number[]> = { Jupiter: [0, 120, 240], Saturn: [0, 90, 180, 270] };
const responseCache = new TtlLruCache<unknown>(128, 6 * 60 * 60 * 1000);

async function postPredictionTransits(request: Request) {
  const limit = consumeRateLimit(request, "prediction-transits");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  const input = parsed.data;
  const cacheKey = canonicalJson(input);
  const cached = responseCache.get(cacheKey);
  if (cached) return NextResponse.json(cached, { headers: { "X-Celestia-Cache": "HIT" } });
  const custom = input.zodiacMode === "sidereal" && input.ayanamsa === "custom";
  const sidereal = input.zodiacMode === "sidereal" && !custom;
  if (sidereal) swe.swe_set_sid_mode(AYANAMSA_MODES[input.ayanamsa] ?? swe.SE_SIDM_LAHIRI, 0, 0);
  const flags = swe.SEFLG_MOSEPH | (sidereal ? swe.SEFLG_SIDEREAL : 0);
  const offset = custom ? input.customAyanamsaDegrees ?? 0 : 0;
  const start = swe.swe_julday(input.fromYear, 1, 1, 0, swe.SE_GREG_CAL);
  const end = swe.swe_julday(input.fromYear + input.years, 1, 1, 0, swe.SE_GREG_CAL);
  const toIso = (jd: number) => { const r = swe.swe_revjul(jd, swe.SE_GREG_CAL) as { year: number; month: number; day: number }; return `${r.year}-${String(r.month).padStart(2, "0")}-${String(r.day).padStart(2, "0")}`; };
  const windows: Array<{ planet: string; target: string; aspect: number; start: string; end: string; exact: string; minOrb: number }> = [];
  for (const [planet, code] of [["Jupiter", swe.SE_JUPITER], ["Saturn", swe.SE_SATURN]] as const) {
    const open = new Map<string, { start: number; exact: number; min: number; aspect: number; target: string }>();
    for (let jd = start; jd <= end; jd += 2) {
      const r = swe.swe_calc_ut(jd, code, flags) as { longitude: number; error?: string };
      if (r.error) return NextResponse.json({ error: r.error }, { status: 500 });
      const lon = norm(r.longitude - offset);
      for (const t of input.targets) for (const a of ASPECTS[planet]) {
        const key = `${t.label}|${a}`;
        const d = sep(lon, t.longitude + a);
        const cur = open.get(key);
        if (d <= input.orb) {
          if (!cur) open.set(key, { start: jd, exact: jd, min: d, aspect: a > 180 ? 360 - a : a, target: t.label });
          else if (d < cur.min) { cur.min = d; cur.exact = jd; }
        } else if (cur) {
          windows.push({ planet, target: cur.target, aspect: cur.aspect, start: toIso(cur.start), end: toIso(jd), exact: toIso(cur.exact), minOrb: cur.min });
          open.delete(key);
        }
      }
    }
    for (const cur of open.values()) windows.push({ planet, target: cur.target, aspect: cur.aspect, start: toIso(cur.start), end: toIso(end), exact: toIso(cur.exact), minOrb: cur.min });
  }
  windows.sort((a, b) => a.start.localeCompare(b.start));
  const response = { windows };
  responseCache.set(cacheKey, response);
  return NextResponse.json(response);
}

export function POST(request: Request) {
  return withApiMetrics("prediction_transits", "POST", () => postPredictionTransits(request));
}
