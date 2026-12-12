import type { NodeType, ZodiacMode } from "@/lib/kundali-types";
import { canonicalCustomAyanamsaDegrees } from "@/lib/ayanamsa-utils";

export const DEFAULT_TRANSIT_CALENDAR_SETTINGS = {
  ayanamsa: "lahiri",
  zodiacMode: "sidereal",
  nodeType: "true",
} as const satisfies { ayanamsa: string; zodiacMode: ZodiacMode; nodeType: NodeType };

export interface TransitCalendarQuerySettings {
  ayanamsa: string;
  zodiacMode: ZodiacMode;
  customAyanamsaDegrees: number;
  nodeType: NodeType;
}

export function createTransitCalendarUrl(
  year: number,
  settings: TransitCalendarQuerySettings,
  snapshotDate: string,
) {
  const params: Record<string, string> = {
    year: String(year),
    zodiacMode: settings.zodiacMode,
    ayanamsa: settings.ayanamsa.toLowerCase(),
    nodeType: settings.nodeType,
    snapshotDate,
  };
  if (settings.zodiacMode === "sidereal" && settings.ayanamsa.toLowerCase() === "custom") {
    params.customAyanamsa = canonicalCustomAyanamsaDegrees(settings.customAyanamsaDegrees);
  }
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params).sort(([left], [right]) => left.localeCompare(right))) {
    query.set(key, value);
  }
  return `/api/transit-calendar?${query.toString()}`;
}

function isoDate(year: number, month: number, day: number) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getTransitSnapshotDate(year: number, now: Date = new Date()) {
  const currentYear = now.getFullYear();
  if (year === currentYear) return isoDate(currentYear, now.getMonth() + 1, now.getDate());
  return year < currentYear ? isoDate(year, 7, 1) : isoDate(year, 12, 31);
}
