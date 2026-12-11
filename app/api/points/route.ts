import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { NextResponse } from "next/server";
import swe from "swisseph";
import { z } from "zod";
import { POINT_CATALOG } from "@/src/lib/points/catalog";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { withApiMetrics } from "@/lib/server/api-metrics";
import { canonicalJson } from "@/lib/server/lru-cache";
import { pointsCache } from "@/lib/server/points-cache";

export const runtime = "nodejs";
export const preferredRegion = ["bom1"];

const requestSchema = z.object({
  birthUtc: z.string().datetime(),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  keys: z.array(z.string()).min(1).max(30),
  zodiac: z.enum(["tropical", "sidereal"]).default("sidereal"),
  ayanamsaMode: z.string().optional(),
  houseSystem: z.string().optional(),
});

const ayanamsas: Record<string, number> = {
  lahiri: swe.SE_SIDM_LAHIRI,
  kp_new: swe.SE_SIDM_KRISHNAMURTI,
  raman: swe.SE_SIDM_RAMAN,
};

// Ephemeris data is local: ./ephe (asteroid files from `npm run fetch-ephe`) and the
// main files shipped inside the swisseph package (seas_18 = Chiron, Pholus, Ceres, Pallas, Juno, Vesta).
const EPHE_DIRS = ["ephe", "node_modules/swisseph/ephe"] as const;
const ephePathList = EPHE_DIRS.filter((dir) => existsSync(/*turbopackIgnore: true*/ dir)).join(delimiter);
const AVAILABLE_ASTEROID_FILES = new Set([
  "seas_18.se1",
  "semo_18.se1",
  "ast7/se07066s.se1",
  "ast1/se01181s.se1",
  "ast0/se00433s.se1",
  "ast0/se00016s.se1",
  "ast0/se00010s.se1",
  "ast0/se00005s.se1",
  "ast0/se00019s.se1",
  "ast136/s136199s.se1",
  "ast90/s090377s.se1",
  "ast136/s136472s.se1",
  "ast136/s136108s.se1",
  "ast50/s050000s.se1",
  "ast90/s090482s.se1",
]);
const fileAvailable = (file: string) =>
  AVAILABLE_ASTEROID_FILES.has(file)
  && EPHE_DIRS.some((dir) => existsSync(/*turbopackIgnore: true*/ join(dir, file)));

const normalize = (value: number) => ((value % 360) + 360) % 360;
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];

function houseFor(longitude: number, cusps: number[] | undefined) {
  if (!cusps?.length) return 1;
  const normalized = normalize(longitude);
  for (let house = 0; house < 12; house += 1) {
    const start = normalize(cusps[house]);
    const end = normalize(cusps[(house + 1) % 12]);
    const span = normalize(end - start);
    if (normalize(normalized - start) < span) return house + 1;
  }
  return 12;
}

/** Keys of the points that can be calculated with the ephemeris files present on this server. */
export async function GET() {
  const available = POINT_CATALOG.filter((item) => !item.file || fileAvailable(item.file)).map((item) => item.key);
  return NextResponse.json({ available }, {
    headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
  });
}

async function postPoints(request: Request) {
  const limit = consumeRateLimit(request, "points");
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid points request.", issues: parsed.error.issues }, { status: 400 });
  }
  const { birthUtc, lat, lon, keys, zodiac, ayanamsaMode = "lahiri", houseSystem = zodiac === "tropical" ? "P" : "P" } = parsed.data;
  const cacheKey = canonicalJson({ birthUtc, lat, lon, keys: [...keys].sort(), zodiac, ayanamsaMode, houseSystem });
  const cached = pointsCache.get(cacheKey);
  if (cached) return NextResponse.json(cached, { headers: { "X-Celestia-Cache": "HIT" } });

  const date = new Date(birthUtc);
  const jd = swe.swe_julday(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600, swe.SE_GREG_CAL);
  swe.swe_set_ephe_path(ephePathList || join(process.cwd(), "ephe"));
  if (zodiac === "sidereal") swe.swe_set_sid_mode(ayanamsas[ayanamsaMode] ?? swe.SE_SIDM_LAHIRI, 0, 0);
  const flags = swe.SEFLG_SWIEPH | swe.SEFLG_SPEED | (zodiac === "sidereal" ? swe.SEFLG_SIDEREAL : 0);
  // node-swisseph returns { house[12], ascendant, mc, armc, vertex, equatorialAscendant, … }
  const rawHouses = swe.swe_houses_ex(jd, zodiac === "sidereal" ? swe.SEFLG_SIDEREAL : 0, lat, lon, houseSystem as "P") as unknown as {
    house?: number[];
    ascendant: number;
    mc: number;
    vertex?: number;
    equatorialAscendant?: number;
  };
  const houses = { ...rawHouses, cusps: rawHouses.house };
  const ascmc: number[] = [];
  // Declination / right ascension do not depend on the zodiac: convert the tropical
  // ecliptic position with the true obliquity (negative eps = ecliptic → equator).
  const nutation = swe.swe_calc_ut(jd, swe.SE_ECL_NUT, swe.SEFLG_MOSEPH) as { longitude: number };
  const ayanamsaNow = zodiac === "sidereal" ? (swe.swe_get_ayanamsa_ut(jd) as number) : 0;
  const equatorialOf = (longitude: number, latitude: number) => {
    const result = swe.swe_cotrans([normalize(longitude + ayanamsaNow), latitude, 1], -nutation.longitude) as { longitude: number; latitude: number };
    return { declination: result.latitude, rightAscension: normalize(result.longitude) };
  };
  const sun = swe.swe_calc_ut(jd, swe.SE_SUN, flags) as { longitude: number; longitudeSpeed: number; error?: string };
  const moon = swe.swe_calc_ut(jd, swe.SE_MOON, flags) as { longitude: number; longitudeSpeed: number; error?: string };
  type PointResponse = {
    key: string;
    longitude?: number;
    latitude?: number;
    speed?: number;
    retrograde?: boolean;
    distance?: number;
    sign?: string;
    degreeText?: string;
    house?: number;
    declination?: number;
    rightAscension?: number;
    nakshatra?: string;
    pada?: number;
    error?: string;
  };
  const points: PointResponse[] = [];
  for (const key of keys) {
    const def = POINT_CATALOG.find((item) => item.key === key);
    if (!def) {
      points.push({ key, error: "unsupported point" });
      continue;
    }

    let longitude: number | undefined;
    let speed = 0;
    let latitude = 0;
    let distance = 0;
    if (def.calc === "fortuna") {
      const sunHouse = houseFor(normalize(sun.longitude), houses.cusps);
      const dayChart = sunHouse >= 7 && sunHouse <= 12;
      longitude = normalize(dayChart
        ? houses.ascendant + moon.longitude - sun.longitude
        : houses.ascendant + sun.longitude - moon.longitude);
    } else if (def.calc === "vertex") {
      longitude = normalize(houses.vertex ?? ascmc[3] ?? houses.ascendant);
    } else if (def.calc === "eastpoint") {
      longitude = normalize(houses.equatorialAscendant ?? ascmc[4] ?? houses.ascendant);
    } else if (def.calc === "priapus") {
      const lilith = swe.swe_calc_ut(jd, swe.SE_MEAN_APOG, flags) as { longitude: number; longitudeSpeed: number; error?: string };
      longitude = normalize(lilith.longitude + 180);
      speed = -(lilith.longitudeSpeed ?? 0);
    } else {
      if (def.file) {
        const fileExists = fileAvailable(def.file);
        if (!fileExists) {
          points.push({ key, error: "data file not installed" });
          continue;
        }
      }
      const code = def.ipl ?? (def.astNumber !== undefined ? (swe as unknown as { SE_AST_OFFSET: number }).SE_AST_OFFSET + def.astNumber : undefined);
      if (code === undefined) {
        points.push({ key, error: "unsupported point" });
        continue;
      }
      type CalcResult = { longitude: number; latitude: number; distance: number; longitudeSpeed: number; error?: string };
      let result = swe.swe_calc_ut(jd, code, flags) as CalcResult;
      // The first file read after switching files can report a spurious error; one retry clears it.
      if (result.error || !Number.isFinite(result.longitude)) result = swe.swe_calc_ut(jd, code, flags) as CalcResult;
      if (result.error || !Number.isFinite(result.longitude)) {
        if (Number.isFinite(date.getUTCFullYear()) && (date.getUTCFullYear() < 650 || date.getUTCFullYear() > 4650)) {
          points.push({ key, error: "outside ephemeris range" });
        } else {
          points.push({ key, error: result.error || "ephemeris unavailable" });
        }
        continue;
      }
      longitude = normalize(result.longitude);
      latitude = result.latitude ?? 0;
      distance = result.distance ?? 0;
      speed = result.longitudeSpeed ?? 0;
    }

    const normalized = normalize(longitude ?? 0);
    const equatorial = equatorialOf(normalized, latitude);
    const signIndex = Math.floor(normalized / 30);
    const nakIndex = Math.floor(normalized / (360 / 27));
    points.push({
      key,
      longitude: normalized,
      latitude,
      speed,
      retrograde: speed < 0,
      distance,
      sign: SIGNS[signIndex],
      degreeText: `${Math.floor(normalized % 30)}° ${Math.floor(((normalized % 30) % 1) * 60)}′`,
      house: houseFor(normalized, houses.cusps),
      declination: equatorial.declination,
      rightAscension: equatorial.rightAscension,
      nakshatra: zodiac === "sidereal" ? NAKSHATRAS[nakIndex] : undefined,
      pada: zodiac === "sidereal" ? Math.floor(((normalized % (360 / 27)) / (360 / 27)) * 4) + 1 : undefined,
    });
  }

  const body = {
    points,
    positions: points,
    ephemerisVersion: "Swiss Ephemeris",
    flags,
  };
  pointsCache.set(cacheKey, body);
  return NextResponse.json(body);
}

export function POST(request: Request) {
  return withApiMetrics("points", "POST", () => postPoints(request));
}
