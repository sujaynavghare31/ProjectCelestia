import { bhavaOf } from "@/src/lib/chart/bhava";
import { DASHA_ORDER, DASHA_YEARS, SIGN_LORD, type Graha } from "@/src/lib/kp/constants";
import { ramcForAscendant } from "@/src/lib/kp/horary";
import { julianDayUT, obliquity, placidusTropical, type BirthMoment } from "@/src/lib/kp/placidus";
import type { HoraryQuestion } from "@/src/lib/kp/horaryQuestions";

export const NAVAMSA_SPAN = 10 / 3;
export const VIMSHOTTARI_YEARS = 120;
export const VIMSHOTTARI_LEVELS = ["Maha", "Antar", "Pratyantar", "Sookshma", "Prana", "Deha"] as const;

export type VedicHoraryDepth = 1 | 2 | 3 | 4 | 5 | 6;

export type VedicHoraryPeriod = {
  lords: Graha[];
  level: VedicHoraryDepth;
  start: number;
  end: number;
  years: number;
};

export type HoraryFactor = { text: string; value: -1 | 0 | 1 };

const BENEFICS: Graha[] = ["Jupiter", "Venus", "Mercury", "Moon"];
const MALEFICS: Graha[] = ["Sun", "Mars", "Saturn", "Rahu", "Ketu"];
const FAVOURABLE_HOUSES = new Set([1, 4, 5, 7, 9, 10, 11]);
const NEGATIVE_HOUSES = new Set([6, 8, 12]);
const KENDRAS = new Set([1, 4, 7, 10]);
const AFFLICTED_HOUSES = new Set([1, 7, 8]);

const norm = (value: number) => ((value % 360) + 360) % 360;
const signOf = (longitude: number) => Math.floor(norm(longitude) / 30);
const rotate = <T,>(values: readonly T[], first: T) => {
  const index = values.indexOf(first);
  if (index < 0) throw new Error("Cannot rotate a sequence from an unknown value.");
  return [...values.slice(index), ...values.slice(0, index)];
};

export function prashnaLagna(number: number): number {
  if (!Number.isInteger(number) || number < 1 || number > 108) {
    throw new Error("Number must be 1–108");
  }
  return (number - 1) * NAVAMSA_SPAN;
}

export function wholeSignHouse(longitude: number, lagna: number): number {
  return ((signOf(longitude) - signOf(lagna) + 12) % 12) + 1;
}

function requiredLongitude(planets: Partial<Record<Graha, number>>, planet: Graha): number {
  const longitude = planets[planet];
  if (typeof longitude !== "number" || !Number.isFinite(longitude)) {
    throw new Error(`Missing finite longitude for ${planet}.`);
  }
  return norm(longitude);
}

/** No question selected: the querent judges their own query; only the general Prashna factors are scored. */
export const GENERAL_PRASHNA = { label: "Your own query — general judgement of the Prashna chart", cusp: 1, favourable: [] as number[], negative: [] as number[] };

export function scorePrashna(
  lagna: number,
  planets: Partial<Record<Graha, number>>,
  question: Pick<HoraryQuestion, "label" | "cusp" | "favourable" | "negative">,
) {
  const longitudes = Object.fromEntries(
    (["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"] as const)
      .map((planet) => [planet, requiredLongitude(planets, planet)]),
  ) as Record<Graha, number>;
  const matterHouse = question.cusp;
  const lagnaLord = SIGN_LORD[signOf(lagna)];
  const karyaLord = SIGN_LORD[(signOf(lagna) + matterHouse - 1) % 12];
  const lagnaLordHouse = wholeSignHouse(longitudes[lagnaLord], lagna);
  const karyaLordHouse = wholeSignHouse(longitudes[karyaLord], lagna);
  const moonHouse = wholeSignHouse(longitudes.Moon, lagna);
  const lordRelation = ((karyaLordHouse - lagnaLordHouse + 12) % 12) + 1;
  const connected = lordRelation === 1
    || [4, 7, 10, 5, 9].includes(lordRelation)
    || signOf(longitudes[lagnaLord]) === (signOf(lagna) + matterHouse - 1) % 12
    || signOf(longitudes[karyaLord]) === signOf(lagna);
  const occupiedHouses = (bodies: readonly Graha[]) => bodies.map((body) => wholeSignHouse(longitudes[body], lagna));

  const placementValue = (house: number): -1 | 0 | 1 =>
    FAVOURABLE_HOUSES.has(house) ? 1 : NEGATIVE_HOUSES.has(house) ? -1 : 0;
  if (question === GENERAL_PRASHNA || (question.cusp === 1 && question.favourable.length === 0 && question.negative.length === 0)) {
    const moonSun = ((longitudes.Moon - longitudes.Sun) % 360 + 360) % 360;
    const beneficInLagna = occupiedHouses(BENEFICS).includes(1);
    const general: HoraryFactor[] = [
      { text: `Lagna lord ${lagnaLord} in house ${lagnaLordHouse}`, value: placementValue(lagnaLordHouse) },
      { text: `Moon in house ${moonHouse}`, value: placementValue(moonHouse) },
      { text: `Moon ${moonSun < 180 ? "waxing (growing strength)" : "waning"}`, value: moonSun < 180 ? 1 : 0 },
      { text: `Benefic in the Lagna (${beneficInLagna ? "present" : "none"})`, value: beneficInLagna ? 1 : 0 },
      { text: `Benefics in kendras (${occupiedHouses(BENEFICS).some((house) => KENDRAS.has(house)) ? "present" : "none"})`, value: occupiedHouses(BENEFICS).some((house) => KENDRAS.has(house)) ? 1 : 0 },
      { text: `Malefics in houses 1, 7 or 8 (${occupiedHouses(MALEFICS).some((house) => AFFLICTED_HOUSES.has(house)) ? "present" : "none"})`, value: occupiedHouses(MALEFICS).some((house) => AFFLICTED_HOUSES.has(house)) ? -1 : 0 },
    ];
    const total = general.reduce((sum, factor) => sum + factor.value, 0);
    return {
      score: total,
      verdict: total >= 3 ? "Favourable moment – the querent is supported" : total >= 1 ? "Mixed – judge your matter's house lord" : "Difficult moment – obstacles around the querent",
      factors: general, question: question.label, matterHouse: 1,
    };
  }
  const karyaFavourable = question.favourable.includes(karyaLordHouse);
  const karyaNegative = question.negative.includes(karyaLordHouse);
  const factors: HoraryFactor[] = [
    { text: `Lagna lord ${lagnaLord} in house ${lagnaLordHouse}`, value: placementValue(lagnaLordHouse) },
    { text: `${matterHouse}th-house lord ${karyaLord} in house ${karyaLordHouse}`, value: placementValue(karyaLordHouse) },
    { text: `Moon in house ${moonHouse}`, value: placementValue(moonHouse) },
    { text: `${lagnaLord} and ${karyaLord} are ${connected ? "connected" : "not connected"}`, value: connected ? 1 : -1 },
    { text: `Benefics in kendras (${occupiedHouses(BENEFICS).some((house) => KENDRAS.has(house)) ? "present" : "none"})`, value: occupiedHouses(BENEFICS).some((house) => KENDRAS.has(house)) ? 1 : 0 },
    { text: `Malefics in houses 1, 7 or 8 (${occupiedHouses(MALEFICS).some((house) => AFFLICTED_HOUSES.has(house)) ? "present" : "none"})`, value: occupiedHouses(MALEFICS).some((house) => AFFLICTED_HOUSES.has(house)) ? -1 : 0 },
    {
      text: `${karyaLord} in ${matterHouse}th-house question ${karyaFavourable ? "favourable" : karyaNegative ? "negative" : "neutral"} houses`,
      value: karyaFavourable ? 1 : karyaNegative ? -1 : 0,
    },
  ];
  const score = factors.reduce((total, factor) => total + factor.value, 0);
  const verdict = score >= 3
    ? "Favourable – the matter is likely"
    : score >= 1
      ? "Mixed – possible with effort or delay"
      : "Unfavourable – obstacles indicated";
  return { score, verdict, factors, question: question.label, matterHouse };
}

export function prashnaBhavaCusps(
  lagna: number,
  moment: BirthMoment,
  ayanamsa: number,
  mode: "pl" | "rising",
  risingCusps?: readonly number[],
): number[] {
  if (mode === "rising") {
    if (!risingCusps || risingCusps.length !== 12 || risingCusps.some((cusp) => !Number.isFinite(cusp))) {
      throw new Error("Rising bhava cusps require 12 finite sidereal house cusps.");
    }
    return risingCusps.map(norm);
  }

  const jd = julianDayUT(moment.date, moment.time, moment.tzHours);
  const eps = obliquity(jd);
  const ramc = ramcForAscendant(norm(lagna + ayanamsa), moment.latitude, eps);
  const cusps = placidusTropical(ramc, moment.latitude, eps).map((cusp) => norm(cusp - ayanamsa));
  cusps[0] = lagna;
  return cusps;
}

export function planetBhava(longitude: number, cusps: readonly number[]) {
  return bhavaOf(longitude, cusps);
}

function childrenOf(period: VedicHoraryPeriod): VedicHoraryPeriod[] {
  const parentLord = period.lords[period.lords.length - 1];
  const yearMs = (period.end - period.start) / period.years;
  let start = period.start;
  return rotate(DASHA_ORDER, parentLord).map((lord) => {
    const years = period.years * DASHA_YEARS[lord] / VIMSHOTTARI_YEARS;
    const child: VedicHoraryPeriod = {
      lords: [...period.lords, lord],
      level: (period.level + 1) as VedicHoraryDepth,
      start,
      end: start + years * yearMs,
      years,
    };
    start = child.end;
    return child;
  });
}

export function expandVimshottariPeriod(period: VedicHoraryPeriod, depth: VedicHoraryDepth): VedicHoraryPeriod[] {
  if (period.level >= depth) return [];
  return childrenOf(period);
}

function pathAt(periods: readonly VedicHoraryPeriod[], timestamp: number, depth: VedicHoraryDepth): Graha[] {
  const period = periods.find(({ start, end }) => timestamp >= start && timestamp < end);
  if (!period) return [];
  const path = [...period.lords];
  if (period.level >= depth) return path;
  const childPath = pathAt(childrenOf(period), timestamp, depth);
  return childPath.length ? childPath : path;
}

export function createVimshottariSchedule(
  moonLongitude: number,
  momentMs: number,
  spanYears: number,
  depth: VedicHoraryDepth,
  nowMs = Date.now(),
) {
  if (!Number.isFinite(moonLongitude)) throw new Error("Moon longitude must be finite.");
  if (!Number.isFinite(momentMs)) throw new Error("Question moment must be finite.");
  if (!Number.isFinite(spanYears) || spanYears < 0.1 || spanYears > 120) throw new Error("Dasha span must be between 0.1 and 120 years.");
  if (!Number.isInteger(depth) || depth < 1 || depth > 6) throw new Error("Dasha depth must be between 1 and 6.");

  const moon = norm(moonLongitude);
  const nakshatraSpan = 360 / 27;
  const nakshatra = Math.floor(moon / nakshatraSpan);
  const firstLord = DASHA_ORDER[nakshatra % DASHA_ORDER.length];
  const elapsedNakshatra = (moon - nakshatra * nakshatraSpan) / nakshatraSpan;
  const yearMs = (365.2425 * spanYears / VIMSHOTTARI_YEARS) * 86_400_000;
  let start = momentMs - elapsedNakshatra * DASHA_YEARS[firstLord] * yearMs;
  const periods = rotate(DASHA_ORDER, firstLord).map((lord): VedicHoraryPeriod => {
    const years = DASHA_YEARS[lord];
    const period: VedicHoraryPeriod = { lords: [lord], level: 1, start, end: start + years * yearMs, years };
    start = period.end;
    return period;
  });

  return {
    periods,
    questionPath: pathAt(periods, momentMs, depth),
    nowPath: pathAt(periods, nowMs, depth),
    yearMs,
  };
}
