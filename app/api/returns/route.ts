import { NextResponse } from "next/server";
import swe from "swisseph";
import { z } from "zod";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { withApiMetrics } from "@/lib/server/api-metrics";
import { canonicalJson, TtlLruCache } from "@/lib/server/lru-cache";

export const runtime = "nodejs";
export const preferredRegion = ["bom1"];

// Finds the return moments for a year: tropical & sidereal solar return and Tithi Pravesh.
// Charts for those moments are then calculated with /api/ephemeris by the client.
const schema = z.object({
  birthUtc: z.string().datetime(),
  year: z.number().int().min(1800).max(2200),
  /** Ayanamsa at birth in degrees (0 = tropical). Precession is added per year. */
  ayanamsaAtBirth: z.number().min(-60).max(60).default(0),
});

const PRECESSION_PER_YEAR = 50.29 / 3600;
const norm = (value: number) => ((value % 360) + 360) % 360;
const signed = (value: number) => norm(value + 180) - 180;
const responseCache = new TtlLruCache<unknown>(128, 24 * 60 * 60 * 1000);

function julian(date: Date) {
  return swe.swe_julday(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600, swe.SE_GREG_CAL);
}
function toDate(jd: number) {
  return new Date((jd - 2440587.5) * 86400000);
}
function lon(jd: number, body: number) {
  const result = swe.swe_calc_ut(jd, body, swe.SEFLG_MOSEPH) as { longitude: number; error?: string };
  if (result.error) throw new Error(result.error);
  return result.longitude;
}

/** Root of f in [a, b] by scanning (step days) then bisection; returns all roots. */
function roots(f: (jd: number) => number, a: number, b: number, step: number) {
  const found: number[] = [];
  let x0 = a;
  let y0 = f(x0);
  for (let x1 = a + step; x1 <= b + 1e-9; x1 += step) {
    const y1 = f(x1);
    if (y0 <= 0 && y1 > 0 && y1 - y0 < 180) {
      let lo = x0; let hi = x1;
      for (let i = 0; i < 50; i += 1) { const mid = (lo + hi) / 2; if (f(mid) <= 0) lo = mid; else hi = mid; }
      found.push((lo + hi) / 2);
    }
    x0 = x1; y0 = y1;
  }
  return found;
}

async function postReturns(request: Request) {
  const limit = consumeRateLimit(request, "returns");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid returns request." }, { status: 400 });
  const input = parsed.data;
  const cacheKey = canonicalJson(input);
  const cached = responseCache.get(cacheKey);
  if (cached) return NextResponse.json(cached, { headers: { "X-Celestia-Cache": "HIT" } });
  const { birthUtc, year, ayanamsaAtBirth } = input;
  try {
    const birth = new Date(birthUtc);
    const jdBirth = julian(birth);
    const natalSun = lon(jdBirth, swe.SE_SUN);
    const natalElongation = norm(lon(jdBirth, swe.SE_MOON) - natalSun);
    const ayanamsaAt = (jd: number) => (ayanamsaAtBirth === 0 ? 0 : ayanamsaAtBirth + ((jd - jdBirth) / 365.2425) * PRECESSION_PER_YEAR);
    const natalSiderealSun = norm(natalSun - ayanamsaAtBirth);

    const birthday = new Date(Date.UTC(year, birth.getUTCMonth(), Math.min(birth.getUTCDate(), 28), 12));
    const center = julian(birthday);
    const tropical = roots((jd) => signed(lon(jd, swe.SE_SUN) - natalSun), center - 6, center + 6, 0.5)[0];
    const sidereal = ayanamsaAtBirth === 0
      ? tropical
      : roots((jd) => signed(lon(jd, swe.SE_SUN) - ayanamsaAt(jd) - natalSiderealSun), center - 6, center + 6, 0.5)[0];
    if (tropical === undefined || sidereal === undefined) throw new Error("Solar return not found for that year.");

    // Tithi Pravesh: same Moon−Sun angle as at birth while the (sidereal) Sun is in its natal sign.
    const natalSign = Math.floor(natalSiderealSun / 30);
    const candidates = roots((jd) => signed(lon(jd, swe.SE_MOON) - lon(jd, swe.SE_SUN) - natalElongation), sidereal - 32, sidereal + 32, 0.25)
      .filter((jd) => Math.floor(norm(lon(jd, swe.SE_SUN) - ayanamsaAt(jd)) / 30) === natalSign)
      .sort((x, y) => Math.abs(x - sidereal) - Math.abs(y - sidereal));
    const tithiPravesh = candidates[0];

    const response = {
      natalSunTropical: natalSun,
      natalElongation,
      natalTithi: Math.floor(natalElongation / 12) + 1,
      tropicalReturnUtc: toDate(tropical).toISOString(),
      siderealReturnUtc: toDate(sidereal).toISOString(),
      tithiPraveshUtc: tithiPravesh === undefined ? null : toDate(tithiPravesh).toISOString(),
    };
    responseCache.set(cacheKey, response);
    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Return calculation failed." }, { status: 500 });
  }
}

export function POST(request: Request) {
  return withApiMetrics("returns", "POST", () => postReturns(request));
}
