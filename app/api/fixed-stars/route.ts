import { NextResponse } from "next/server";
import { join } from "node:path";
import swe from "swisseph";
import { z } from "zod";
import { FIXED_STARS } from "@/lib/astrology/fixedStars";
import { AYANAMSA_MODES } from "@/lib/server/ayanamsa-modes";

export const runtime = "nodejs";

const schema = z.object({
  julianDays: z.array(z.number()).min(1).max(5),
  zodiacMode: z.enum(["sidereal", "tropical"]).default("tropical"),
  ayanamsa: z.string().default("lahiri"),
  customAyanamsaDegrees: z.number().optional(),
});

// Star positions for each requested moment (UT Julian days), in the chart's zodiac.
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input." }, { status: 400 });
  const { julianDays, zodiacMode, ayanamsa, customAyanamsaDegrees } = parsed.data;
  swe.swe_set_ephe_path(join(process.cwd(), "node_modules", "swisseph", "ephe"));
  const custom = zodiacMode === "sidereal" && ayanamsa === "custom";
  const sidereal = zodiacMode === "sidereal" && !custom;
  if (sidereal) swe.swe_set_sid_mode(AYANAMSA_MODES[ayanamsa] ?? swe.SE_SIDM_LAHIRI, 0, 0);
  const flags = swe.SEFLG_SWIEPH | (sidereal ? swe.SEFLG_SIDEREAL : 0);
  const offset = custom ? customAyanamsaDegrees ?? 0 : 0;
  const sets = julianDays.map((jd) => FIXED_STARS.map((star) => {
    const r = swe.swe_fixstar2_ut(star.swe, jd, flags) as { longitude?: number; latitude?: number; error?: string };
    const mag = swe.swe_fixstar2_mag(star.swe) as { magnitude?: number };
    if (r.error || r.longitude === undefined) return null;
    return { name: star.name, longitude: (((r.longitude - offset) % 360) + 360) % 360, latitude: r.latitude ?? 0, magnitude: mag.magnitude ?? null };
  }).filter(Boolean));
  return NextResponse.json({ stars: sets });
}
