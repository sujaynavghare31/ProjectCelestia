// ---------------------------------------------------------------------------
// Nadi helpers (pure TypeScript):
//  • 108-navamsa (pada) circle and inclusive counting (36th, 64th, 72nd, 96th …)
//  • Amsha (D1 → D9): house of the D9 sign counted from the D1 sign
//  • Chandra Kala Nadi nadiamsa (D150, 150 × 12′ per sign) with counting methods
// Matches the user's Excel workbooks Navamsa_108_Count and Chandra_Kala_Nadi_Nadiamsa.
// ---------------------------------------------------------------------------
import { NADIAMSA_NAMES } from "./nadiamsaNames";

export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"] as const;
export const SIGN_LORDS = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"] as const;
export const NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"] as const;
export const NAKSHATRA_LORDS = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"] as const;

export const AMSHAS = [
  { name: "Lagnamsha", meaning: "Self, body, inner nature; vargottama — strong" },
  { name: "Dhanamsha", meaning: "Wealth, family, speech, food" },
  { name: "Vikramamsha", meaning: "Courage, effort, younger siblings, communication" },
  { name: "Sukhamsha", meaning: "Happiness, home, mother, vehicles, property" },
  { name: "Putramsha", meaning: "Children, intelligence, mantra, past-life merit" },
  { name: "Shashamsha", meaning: "Enemies, disease, debts, service, competition" },
  { name: "Bharyamsha", meaning: "Spouse, marriage, partnership" },
  { name: "Nidhanamsha", meaning: "Longevity, sudden events, inheritance, occult" },
  { name: "Bhagyamsha", meaning: "Fortune, dharma, father, guru" },
  { name: "Karmamsha", meaning: "Career, actions, status" },
  { name: "Labhamsha", meaning: "Gains, income, elder siblings, wishes fulfilled" },
  { name: "Vyayamsha", meaning: "Expenses, losses, foreign lands, moksha" },
] as const;

export const DEFAULT_NAVAMSA_COUNTS = [36, 64, 72, 96];
const NAVAMSA_SPAN = 10 / 3; // 3°20′
const EPS = 1e-9;
const mod = (value: number, n: number) => ((value % n) + n) % n;

/** Navamsa (pada) number 1–108 of a sidereal longitude. */
export function navamsaNumber(longitude: number) {
  return Math.min(108, Math.floor(mod(longitude, 360) / NAVAMSA_SPAN + EPS) + 1);
}

/** Inclusive count: the starting navamsa is the 1st, so new = n + k − 1 (wrapped to 1–108). */
export function countNavamsa(start: number, count: number) {
  return mod(start + count - 2, 108) + 1;
}

export type NavamsaInfo = {
  number: number;
  startLongitude: number;
  sign: number;
  fromDegree: number;
  toDegree: number;
  nakshatra: string;
  nakshatraLord: string;
  pada: number;
  d9Sign: number;
  d9Lord: string;
  navamsaInSign: number;
  amshaHouse: number;
  amsha: string;
  amshaMeaning: string;
};

/** Details of navamsa n (1–108): span, nakshatra-pada, D9 sign and amsha (count from D1 sign to D9 sign). */
export function navamsaInfo(number: number): NavamsaInfo {
  const start = (number - 1) * NAVAMSA_SPAN;
  const sign = Math.floor(start / 30 + EPS);
  const fromDegree = start - sign * 30;
  const nakIndex = Math.floor((number - 1) / 4);
  const d9Sign = mod(number - 1, 12);
  const amshaHouse = mod(d9Sign - sign, 12) + 1;
  return {
    number,
    startLongitude: start,
    sign,
    fromDegree,
    toDegree: fromDegree + NAVAMSA_SPAN,
    nakshatra: NAKSHATRAS[nakIndex],
    nakshatraLord: NAKSHATRA_LORDS[nakIndex % 9],
    pada: mod(number - 1, 4) + 1,
    d9Sign,
    d9Lord: SIGN_LORDS[d9Sign],
    navamsaInSign: mod(number - 1, 9) + 1,
    amshaHouse,
    amsha: AMSHAS[amshaHouse - 1].name,
    amshaMeaning: AMSHAS[amshaHouse - 1].meaning,
  };
}

/** Amsha of a body: D9 sign counted from its D1 sign (1 = Lagnamsha / vargottama). */
export function amshaOf(longitude: number) {
  return navamsaInfo(navamsaNumber(longitude));
}

export type NadiamsaMethod = "forward" | "fixed-reverse" | "dual-middle";

export const NADIAMSA_METHODS: Array<{ id: NadiamsaMethod; label: string }> = [
  { id: "fixed-reverse", label: "Movable fwd · Fixed reverse · Dual fwd" },
  { id: "dual-middle", label: "Movable fwd · Fixed reverse · Dual from middle (76)" },
  { id: "forward", label: "Forward in all signs" },
];

/** Raw 12′ part of the sign (1–150) and the nadiamsa number by counting method. */
export function nadiamsaOf(longitude: number, method: NadiamsaMethod = "fixed-reverse") {
  const normalized = mod(longitude, 360);
  const sign = Math.min(11, Math.floor(normalized / 30 + EPS));
  const degree = normalized - sign * 30;
  const part = Math.min(150, Math.floor(degree * 5 + EPS) + 1);
  return { sign, degree, part, number: nadiamsaNumberForPart(sign, part, method) };
}

export function nadiamsaNumberForPart(sign: number, part: number, method: NadiamsaMethod) {
  if (method === "forward") return part;
  const modality = sign % 3; // 0 movable, 1 fixed, 2 dual
  if (modality === 0) return part;
  if (modality === 1) return 151 - part;
  return method === "dual-middle" ? mod(part + 74, 150) + 1 : part;
}

export function nadiamsaName(number: number) {
  return NADIAMSA_NAMES[number - 1] ?? "";
}

export type NadiamsaNeighbour = {
  step: number;
  part: number | null;
  number: number | null;
  name: string;
  middleDegree: number;
  minutesShift: number | null;
};

/**
 * Candidate nadiamsas around the Lagna (±range) with the clock-time shift that
 * brings the Lagna to the middle of each one. ascendantSpeed in degrees per day.
 */
export function nadiamsaNeighbours(longitude: number, ascendantSpeed: number, method: NadiamsaMethod, range = 3): NadiamsaNeighbour[] {
  const { sign, degree, part } = nadiamsaOf(longitude, method);
  const degreesPerMinute = ascendantSpeed / 1440;
  return Array.from({ length: range * 2 + 1 }, (_, index) => {
    const step = index - range;
    const candidate = part + step;
    const inSign = candidate >= 1 && candidate <= 150;
    const middleDegree = (candidate - 0.5) * 0.2;
    const number = inSign ? nadiamsaNumberForPart(sign, candidate, method) : null;
    return {
      step,
      part: inSign ? candidate : null,
      number,
      name: number ? nadiamsaName(number) : "",
      middleDegree,
      minutesShift: inSign && degreesPerMinute > 0 && step !== 0 ? (middleDegree - degree) / degreesPerMinute : step === 0 ? 0 : null,
    };
  });
}

export function formatDegreeMinutes(degree: number) {
  const totalMinutes = Math.round(degree * 60);
  return `${Math.floor(totalMinutes / 60)}°${String(totalMinutes % 60).padStart(2, "0")}′`;
}
