export const CUSTOM_AYANAMSA_MIN = -360;
export const CUSTOM_AYANAMSA_MAX = 360;
export const CUSTOM_AYANAMSA_FALLBACK = 24.24;

export function normalizeCustomAyanamsaDegrees(value: number): number | null {
  if (!Number.isFinite(value)) return null;
  const clamped = Math.min(CUSTOM_AYANAMSA_MAX, Math.max(CUSTOM_AYANAMSA_MIN, value));
  return Number(clamped.toFixed(4));
}

export function canonicalCustomAyanamsaDegrees(value: number): string {
  const normalized = normalizeCustomAyanamsaDegrees(value);
  if (normalized === null) throw new RangeError("Custom ayanamsa must be a finite number.");
  return normalized.toFixed(4);
}
