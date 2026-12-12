import { NextResponse } from "next/server";
import swe from "swisseph";
import { z } from "zod";
import { AYANAMSA_MODES } from "@/lib/server/ayanamsa-modes";
import { withApiMetrics } from "@/lib/server/api-metrics";
import { canonicalJson, TtlLruCache } from "@/lib/server/lru-cache";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { canonicalCustomAyanamsaDegrees, normalizeCustomAyanamsaDegrees } from "@/lib/ayanamsa-utils";

export const runtime = "nodejs";
export const preferredRegion = ["bom1"];

const schema = z.object({
  year: z.number().int().min(1800).max(2200),
  zodiacMode: z.enum(["sidereal", "tropical"]).default("sidereal"),
  ayanamsa: z.string().default("lahiri"),
  customAyanamsaDegrees: z.number().finite().min(-360).max(360).optional(),
  nodeType: z.enum(["true", "mean"]).default("true"),
  snapshotDate: z.iso.date().optional(),
}).superRefine((input, context) => {
  if (input.zodiacMode === "sidereal" && input.ayanamsa !== "custom" && !Object.hasOwn(AYANAMSA_MODES, input.ayanamsa)) {
    context.addIssue({ code: "custom", message: "Unsupported ayanamsa." });
  }
  if (input.ayanamsa === "custom" && input.zodiacMode === "sidereal" && input.customAyanamsaDegrees === undefined) {
    context.addIssue({ code: "custom", message: "customAyanamsaDegrees is required for a custom ayanamsa." });
  }
  if (input.snapshotDate && !input.snapshotDate.startsWith(`${input.year}-`)) {
    context.addIssue({ code: "custom", message: "snapshotDate must be within the selected year." });
  }
});

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const norm = (value: number) => ((value % 360) + 360) % 360;
type Calc = { longitude: number; longitudeSpeed: number; error?: string };
const responseCache = new TtlLruCache<unknown>(128, 24 * 60 * 60 * 1000);
const EDGE_CACHE_CONTROL = "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800";

export type TransitCalendarInput = z.infer<typeof schema>;

export function canonicalizeTransitCalendarInput(input: TransitCalendarInput): TransitCalendarInput {
  if (input.ayanamsa !== "custom" || input.zodiacMode !== "sidereal") return input;
  const degrees = normalizeCustomAyanamsaDegrees(input.customAyanamsaDegrees ?? Number.NaN);
  if (degrees === null) throw new Error("customAyanamsaDegrees is required for a custom ayanamsa.");
  return { ...input, customAyanamsaDegrees: degrees };
}

export function createTransitCalendarCacheKey(input: TransitCalendarInput) {
  const canonicalInput = canonicalizeTransitCalendarInput(input);
  if (canonicalInput.ayanamsa !== "custom" || canonicalInput.zodiacMode !== "sidereal") {
    return canonicalJson(canonicalInput);
  }
  const { customAyanamsaDegrees, ...rest } = canonicalInput;
  return canonicalJson({ ...rest, customAyanamsa: canonicalCustomAyanamsaDegrees(customAyanamsaDegrees!) });
}

export function makeCalculator(input: TransitCalendarInput) {
  const custom = input.zodiacMode === "sidereal" && input.ayanamsa === "custom";
  if (custom && input.customAyanamsaDegrees === undefined) {
    throw new Error("customAyanamsaDegrees is required for a custom ayanamsa.");
  }
  const sidereal = input.zodiacMode === "sidereal" && !custom;
  if (sidereal) swe.swe_set_sid_mode(AYANAMSA_MODES[input.ayanamsa] ?? swe.SE_SIDM_LAHIRI, 0, 0);
  const flags = swe.SEFLG_MOSEPH | swe.SEFLG_SPEED | (sidereal ? swe.SEFLG_SIDEREAL : 0);
  const offset = input.customAyanamsaDegrees ?? 0;
  const nodeCode = input.nodeType === "true" ? swe.SE_TRUE_NODE : swe.SE_MEAN_NODE;
  const codes: Record<string, number> = {
    Sun: swe.SE_SUN, Moon: swe.SE_MOON, Mars: swe.SE_MARS, Mercury: swe.SE_MERCURY, Jupiter: swe.SE_JUPITER, Venus: swe.SE_VENUS,
    Saturn: swe.SE_SATURN, Rahu: nodeCode, Ketu: nodeCode, Uranus: swe.SE_URANUS, Neptune: swe.SE_NEPTUNE, Pluto: swe.SE_PLUTO,
  };
  return (body: string, jd: number) => {
    const result = swe.swe_calc_ut(jd, codes[body], flags) as Calc;
    if (result.error) throw new Error(result.error);
    const longitude = norm(result.longitude - offset + (body === "Ketu" ? 180 : 0));
    return { longitude, speed: result.longitudeSpeed };
  };
}

const jdToIso = (jd: number) => {
  const r = swe.swe_revjul(jd, swe.SE_GREG_CAL) as { year: number; month: number; day: number; hour: number };
  const ms = Date.UTC(r.year, r.month - 1, r.day) + r.hour * 3_600_000;
  return new Date(Math.round(ms / 60_000) * 60_000).toISOString();
};

function bisect(f: (jd: number) => boolean, lo: number, hi: number) {
  // f(lo) === false, f(hi) === true
  for (let i = 0; i < 40 && hi - lo > 1 / 1440; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid)) hi = mid; else lo = mid;
  }
  return hi;
}

function getQueryInput(request: Request) {
  const params = new URL(request.url).searchParams;
  const input: Record<string, unknown> = {
    year: Number(params.get("year")),
    zodiacMode: params.get("zodiacMode") ?? "sidereal",
    ayanamsa: params.get("ayanamsa") ?? "lahiri",
    nodeType: params.get("nodeType") ?? "true",
  };
  const customAyanamsa = params.get("customAyanamsa") ?? params.get("customAyanamsaDegrees");
  if (customAyanamsa !== null) input.customAyanamsaDegrees = customAyanamsa.trim() ? Number(customAyanamsa) : Number.NaN;
  const snapshotDate = params.get("snapshotDate");
  if (snapshotDate !== null) input.snapshotDate = snapshotDate;
  return input;
}

async function handleTransitCalendar(request: Request, method: "GET" | "POST") {
  const limit = consumeRateLimit(request, "transit-calendar");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  let rawInput: unknown;
  try {
    rawInput = method === "GET" ? getQueryInput(request) : await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid transit calendar request." }, { status: 400 });
  }
  const parsed = schema.safeParse(rawInput);
  if (!parsed.success) return NextResponse.json({ error: "Invalid transit calendar request." }, { status: 400 });
  const input = canonicalizeTransitCalendarInput(parsed.data);
  const cacheKey = createTransitCalendarCacheKey(input);
  const headers = method === "GET" ? { "Cache-Control": EDGE_CACHE_CONTROL } : undefined;
  const cached = responseCache.get(cacheKey);
  if (cached) return NextResponse.json(cached, { headers: { ...headers, "X-Celestia-Cache": "HIT" } });
  try {
    const calc = makeCalculator(input);
    const start = swe.swe_julday(input.year, 1, 1, 0, swe.SE_GREG_CAL);
    const end = swe.swe_julday(input.year + 1, 1, 1, 0, swe.SE_GREG_CAL);
    const bodies = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"];
    const events: Array<{ utc: string; planet: string; type: "ingress" | "retrograde"; sign: number; signName: string; retrograde: boolean; sunDistance: number }> = [];
    for (const body of bodies) {
      if (body === "Moon") continue; // Moon changes sign every ~2.5 days — too many for a yearly calendar.
      const step = body === "Mercury" || body === "Venus" || body === "Sun" ? 0.25 : 0.5;
      let previous = calc(body, start);
      for (let jd = start + step; jd <= end + 1e-9; jd += step) {
        const current = calc(body, jd);
        const prevSign = Math.floor(previous.longitude / 30);
        const curSign = Math.floor(current.longitude / 30);
        if (prevSign !== curSign) {
          const t = bisect((x) => Math.floor(calc(body, x).longitude / 30) !== prevSign, jd - step, jd);
          const at = calc(body, t);
          const sun = calc("Sun", t);
          const d = Math.abs(norm(at.longitude - sun.longitude + 180) - 180);
          events.push({ utc: jdToIso(t), planet: body, type: "ingress", sign: Math.floor(at.longitude / 30), signName: SIGNS[Math.floor(at.longitude / 30)], retrograde: at.speed < 0, sunDistance: d });
        }
        const nodes = body === "Rahu" || body === "Ketu";
        if (!nodes && Math.sign(previous.speed) !== Math.sign(current.speed) && previous.speed !== 0) {
          const wasRetro = previous.speed < 0;
          const t = bisect((x) => (calc(body, x).speed < 0) !== wasRetro, jd - step, jd);
          const at = calc(body, t);
          const sun = calc("Sun", t);
          events.push({ utc: jdToIso(t), planet: body, type: "retrograde", sign: Math.floor(at.longitude / 30), signName: SIGNS[Math.floor(at.longitude / 30)], retrograde: !wasRetro, sunDistance: Math.abs(norm(at.longitude - sun.longitude + 180) - 180) });
        }
        previous = current;
      }
    }
    events.sort((a, b) => a.utc.localeCompare(b.utc));
    const monthly = Array.from({ length: 12 }, (_, month) => {
      const jd = swe.swe_julday(input.year, month + 1, 15, 12, swe.SE_GREG_CAL);
      const sun = calc("Sun", jd);
      return {
        month,
        planets: bodies.map((name) => {
          const p = calc(name, jd);
          return { name, longitude: p.longitude, sign: Math.floor(p.longitude / 30), signName: SIGNS[Math.floor(p.longitude / 30)], retrograde: name === "Rahu" || name === "Ketu" ? true : p.speed < 0, sunDistance: Math.abs(norm(p.longitude - sun.longitude + 180) - 180) };
        }),
      };
    });
    const snapshotDate = input.snapshotDate ?? `${input.year}-07-01`;
    const [snapshotYear, snapshotMonth, snapshotDay] = snapshotDate.split("-").map(Number);
    const snapshotJd = swe.swe_julday(snapshotYear, snapshotMonth, snapshotDay, 12, swe.SE_GREG_CAL);
    const snapshotSun = calc("Sun", snapshotJd);
    const snapshot = {
      date: snapshotDate,
      planets: bodies.map((name) => {
        const p = calc(name, snapshotJd);
        return {
          name,
          longitude: p.longitude,
          sign: Math.floor(p.longitude / 30),
          signName: SIGNS[Math.floor(p.longitude / 30)],
          retrograde: name === "Rahu" || name === "Ketu" ? true : p.speed < 0,
          sunDistance: Math.abs(norm(p.longitude - snapshotSun.longitude + 180) - 180),
        };
      }),
    };
    // Retrograde and combustion periods (each listed once, with exact start and end).
    const COMBUST: Record<string, [number, number]> = { Mars: [17, 17], Mercury: [14, 12], Jupiter: [11, 11], Venus: [10, 8], Saturn: [15, 15] };
    const periods: Array<{ planet: string; kind: "retrograde" | "combust"; start: string; end: string; fromPrevYear: boolean; intoNextYear: boolean }> = [];
    const state = (body: string, kind: "retrograde" | "combust", jd: number) => {
      const p = calc(body, jd);
      if (kind === "retrograde") return p.speed < 0;
      const sun = calc("Sun", jd);
      const d = Math.abs(norm(p.longitude - sun.longitude + 180) - 180);
      return d <= (p.speed < 0 ? COMBUST[body][1] : COMBUST[body][0]);
    };
    for (const body of ["Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]) {
      for (const kind of ["retrograde", "combust"] as const) {
        if (kind === "combust" && !COMBUST[body]) continue;
        let on = state(body, kind, start);
        let openAt = on ? start : null as number | null;
        for (let jd = start + 0.5; jd <= end + 1e-9; jd += 0.5) {
          const now = state(body, kind, jd);
          if (now !== on) {
            const t = bisect((x) => state(body, kind, x) === now, jd - 0.5, jd);
            if (now) openAt = t;
            else if (openAt !== null) { periods.push({ planet: body, kind, start: jdToIso(openAt), end: jdToIso(t), fromPrevYear: openAt === start, intoNextYear: false }); openAt = null; }
            on = now;
          }
        }
        if (on && openAt !== null) periods.push({ planet: body, kind, start: jdToIso(openAt), end: jdToIso(end), fromPrevYear: openAt === start, intoNextYear: true });
      }
    }
    periods.sort((a, b) => a.start.localeCompare(b.start));
    const response = {
      year: input.year,
      zodiacMode: input.zodiacMode,
      ayanamsa: input.zodiacMode === "tropical" ? "tropical" : input.ayanamsa,
      customAyanamsaDegrees: input.customAyanamsaDegrees,
      snapshot,
      events,
      monthly,
      periods,
    };
    responseCache.set(cacheKey, response);
    return NextResponse.json(response, { headers });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Transit calendar failed." }, { status: 500 });
  }
}

export function POST(request: Request) {
  return withApiMetrics("transit_calendar", "POST", () => handleTransitCalendar(request, "POST"));
}

export function GET(request: Request) {
  return withApiMetrics("transit_calendar", "GET", () => handleTransitCalendar(request, "GET"));
}
