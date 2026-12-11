import { dagdhaRashis } from "@/lib/astrology/dagdha-rashi";

export type SignConditionPlanet = { name: string; sign: number };
export type SignCondition = { sign: number; house: number; planets: string[] };

const TITHI_NAMES = [
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami",
  "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi",
];

export function getTithiDisplayName(tithiNumber: number | null): string | null {
  if (tithiNumber === null || !Number.isInteger(tithiNumber) || tithiNumber < 1 || tithiNumber > 30) return null;
  if (tithiNumber === 15) return "Purnima";
  if (tithiNumber === 30) return "Amavasya";
  const paksha = tithiNumber < 15 ? "Shukla" : "Krishna";
  return `${paksha} ${TITHI_NAMES[(tithiNumber - 1) % 15]}`;
}

export function getWholeSignHouse(planetSign: number, referenceSign: number): number {
  return ((planetSign - referenceSign + 12) % 12) + 1;
}

export function getSignConditionBadges(sign: number, dagdhaSigns: readonly number[], interceptedSigns: readonly number[]) {
  return {
    dagdha: dagdhaSigns.includes(sign),
    intercepted: interceptedSigns.includes(sign),
  };
}

export function buildSignConditionSummary(
  tithiNumber: number | null,
  referenceSign: number,
  interceptedSignIndexes: readonly number[],
  planets: readonly SignConditionPlanet[],
) {
  const dagdhaSignIndexes = tithiNumber === null ? [] : dagdhaRashis(tithiNumber);
  const toCondition = (sign: number): SignCondition => ({
    sign,
    house: getWholeSignHouse(sign, referenceSign),
    planets: planets.filter((planet) => planet.sign === sign).map(({ name }) => name),
  });
  return {
    tithiName: getTithiDisplayName(tithiNumber),
    dagdha: dagdhaSignIndexes.map(toCondition),
    intercepted: [...new Set(interceptedSignIndexes)].map(toCondition),
    dagdhaSignIndexes,
  };
}
