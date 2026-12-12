export const TROPICAL_YEAR_DAYS = 365.2422;
export const DAY_MS = 86_400_000;
export const LUNAR_MONTH_DAYS = 27.321582;
export const SYNODIC_MONTH_DAYS = 29.5306;
import { placidusTropical } from "@/src/lib/kp/placidus";
import { sripatiCusps } from "@/src/lib/chart/cusps";

export type ProgressionType = "secondary" | "minor" | "tertiary";
export type CuspSystem = "placidus" | "equal" | "sripati" | "kp";

export function norm360(value: number): number {
  return ((value % 360) + 360) % 360;
}

export function progressedMoment(
  birthUtcMs: number,
  targetUtcMs: number,
  type: ProgressionType = "secondary",
  monthDays: number = LUNAR_MONTH_DAYS,
): { ageYears: number; progressedUtcMs: number } {
  const ageDays = (targetUtcMs - birthUtcMs) / DAY_MS;
  const ageYears = ageDays / TROPICAL_YEAR_DAYS;
  let progressedDays: number;
  if (type === "minor") progressedDays = ageYears * monthDays;
  else if (type === "tertiary") progressedDays = ageDays / monthDays;
  else progressedDays = ageYears;
  return { ageYears, progressedUtcMs: birthUtcMs + progressedDays * DAY_MS };
}

export function realMsPerEphemerisDay(type: ProgressionType, monthDays: number = LUNAR_MONTH_DAYS): number {
  if (type === "secondary") return TROPICAL_YEAR_DAYS * DAY_MS;
  if (type === "minor") return (TROPICAL_YEAR_DAYS / monthDays) * DAY_MS;
  return monthDays * DAY_MS;
}

export function progressedMc(
  natalMc: number,
  natalSun: number,
  progressedSun: number,
  ageYears: number,
  method: "solarArc" | "naibod",
  type: ProgressionType = "secondary",
  monthDays: number = LUNAR_MONTH_DAYS,
): number {
  if (method === "naibod") {
    const naibodPerYear = (59 * 60 + 8) / 3600;
    const rate = type === "minor" ? naibodPerYear * monthDays
      : type === "tertiary" ? naibodPerYear * (TROPICAL_YEAR_DAYS / monthDays)
      : naibodPerYear;
    return norm360(natalMc + ageYears * rate);
  }
  return norm360(natalMc + progressedSun - natalSun);
}

export function exactDateEstimate(
  orbDeg: number,
  relativeSpeedDegPerDay: number,
  fromUtcMs: number,
  type: ProgressionType = "secondary",
  monthDays: number = LUNAR_MONTH_DAYS,
): number | null {
  if (relativeSpeedDegPerDay <= 0) return null;
  const ephemerisDays = orbDeg / relativeSpeedDegPerDay;
  return fromUtcMs + ephemerisDays * realMsPerEphemerisDay(type, monthDays);
}

export function lunationPhase(progMoon: number, progSun: number): {
  angle: number;
  index: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  name: string;
} {
  const angle = norm360(progMoon - progSun);
  const index = Math.floor(((angle + 22.5) % 360) / 45) as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  const names = ["New", "Crescent", "First Quarter", "Gibbous", "Full", "Disseminating", "Last Quarter", "Balsamic"];
  return { angle, index, name: names[index] };
}

export function normalizeProgressionOrb(value: number): number {
  if (!Number.isFinite(value)) return 1;
  const stepped = Math.round(value * 2) / 2;
  return Math.min(5, Math.max(0.5, stepped));
}

export function progressedCusps(
  progAsc: number,
  progMc: number,
  latitude: number,
  obliquityDeg: number,
  system: CuspSystem,
  ayanamsa: number = 0,
): number[] {
  const asc = norm360(progAsc);
  const mc = norm360(progMc);
  if (system === "equal") {
    return Array.from({ length: 12 }, (_, index) => norm360(asc + index * 30));
  }
  if (system === "sripati") return sripatiCusps(asc, mc);

  // Convert the target MC to tropical space, solve RAMC, then return sidereal
  // cusps using the chart ayanamsa. KP uses the same Placidus cusp geometry.
  const mcTropical = norm360(mc + ayanamsa);
  let ramc = mcTropical;
  for (let i = 0; i < 12; i += 1) {
    const cusps = placidusTropical(ramc, latitude, obliquityDeg);
    const error = norm360(cusps[9] - mcTropical);
    ramc = norm360(ramc - (error > 180 ? error - 360 : error));
  }
  const placidus = placidusTropical(ramc, latitude, obliquityDeg);

  const sidereal = placidus.map((longitude) => norm360(longitude - ayanamsa));
  return sidereal;
}
