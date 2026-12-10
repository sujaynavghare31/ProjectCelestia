import { SIGN_LORDS } from "@/lib/astrology/avastha/graha";
import type { Graha } from "@/lib/astrology/avastha/types";

export function getLagnaLordFromLongitude(longitude: number): Graha | null {
  if (!Number.isFinite(longitude)) return null;
  const normalizedLongitude = ((longitude % 360) + 360) % 360;
  const sign = Math.floor(normalizedLongitude / 30) + 1;
  return SIGN_LORDS[sign] ?? null;
}
