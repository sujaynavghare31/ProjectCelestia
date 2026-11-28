// Kunda Lagna (Lagna × 81 = D81 / nava-navamsa longitude) birth-time rectification.
// Matches D81_Trinal_Nakshatra.xlsx: the Kunda nakshatra should fall in the trine group
// (same lord) of the target nakshatra — natal Asc nakshatra (user's method) or Moon's (classical).
import { NAKSHATRAS, NAKSHATRA_LORDS, SIGNS } from "./navamsa";

const NAK = 40 / 3;
const mod = (value: number, n: number) => ((value % n) + n) % n;
const EPS = 1e-9;

export type KundaTarget = "asc" | "moon";

export function kundaLongitude(lagna: number) {
  return mod(lagna * 81, 360);
}

export function nakshatraIndex(longitude: number) {
  return Math.min(26, Math.floor(mod(longitude, 360) / NAK + EPS));
}

export function trineGroup(index: number) {
  const base = mod(index, 9);
  return [base, base + 9, base + 18];
}

export type KundaResult = {
  kunda: number;
  kundaSign: string;
  kundaNakshatra: string;
  kundaLord: string;
  trines: Array<{ longitude: number; nakshatra: string }>;
  target: number;
  targetNakshatra: string;
  targetLord: string;
  targetGroup: string[];
  matches: boolean;
  back: { kundaArc: number; lagnaArc: number; minutes: number | null; lands: string } | null;
  forward: { kundaArc: number; lagnaArc: number; minutes: number | null; lands: string } | null;
};

/** ascendantSpeed in degrees per day (ephemeris value); minutes are clock minutes (negative = earlier). */
export function kundaRectification(lagna: number, targetLongitude: number, ascendantSpeed: number): KundaResult {
  const kunda = kundaLongitude(lagna);
  const k = nakshatraIndex(kunda);
  const t = nakshatraIndex(targetLongitude);
  const matches = mod(k, 9) === mod(t, 9);
  const perMinute = Math.abs(ascendantSpeed) / 1440;
  const minutesFor = (lagnaArc: number) => (perMinute > 0 ? lagnaArc / perMinute : null);
  let back: KundaResult["back"] = null;
  let forward: KundaResult["forward"] = null;
  if (!matches) {
    const backIndex = k - mod(k - t, 9); // latest target-group nakshatra before the Kunda
    const backArc = mod(kunda - (backIndex + 1) * NAK, 360) + 1e-6;
    const forwardIndex = k + mod(t - k, 9); // next target-group nakshatra after the Kunda
    const forwardArc = mod(forwardIndex * NAK - kunda, 360) + 1e-6;
    const landsAt = (lagnaShift: number) => NAKSHATRAS[nakshatraIndex(kundaLongitude(lagna + lagnaShift))];
    back = { kundaArc: backArc, lagnaArc: backArc / 81, minutes: minutesFor(backArc / 81) === null ? null : -minutesFor(backArc / 81)!, lands: landsAt(-backArc / 81 - 1e-7) };
    forward = { kundaArc: forwardArc, lagnaArc: forwardArc / 81, minutes: minutesFor(forwardArc / 81), lands: landsAt(forwardArc / 81 + 1e-7) };
  }
  return {
    kunda,
    kundaSign: SIGNS[Math.floor(kunda / 30)],
    kundaNakshatra: NAKSHATRAS[k],
    kundaLord: NAKSHATRA_LORDS[k % 9],
    trines: [120, 240].map((offset) => ({ longitude: mod(kunda + offset, 360), nakshatra: NAKSHATRAS[nakshatraIndex(kunda + offset)] })),
    target: t,
    targetNakshatra: NAKSHATRAS[t],
    targetLord: NAKSHATRA_LORDS[t % 9],
    targetGroup: trineGroup(t).map((index) => NAKSHATRAS[index]),
    matches,
    back,
    forward,
  };
}
