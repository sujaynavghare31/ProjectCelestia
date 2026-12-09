export const TROPICAL_YEAR_DAYS = 365.2422;
export const DAY_MS = 86_400_000;
export const LUNAR_MONTH_DAYS = 27.321582;
export const SYNODIC_MONTH_DAYS = 29.5306;

export type ProgressionType = "secondary" | "minor" | "tertiary";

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
