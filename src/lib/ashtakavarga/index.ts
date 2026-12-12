import { calculateAshtakavarga } from "@/lib/astrology/ashtakavarga";
import {
  prastara,
  trikonaShodhana,
  ekadhipatyaShodhana,
  kakshyaOf,
  savAnalysis,
  type AvPlanet,
} from "./advanced";

export type SignPosition = { name: string; sign: number; longitude?: number };

export function bav(target: AvPlanet | "Lagna", signs: SignPosition[]) {
  const ascendantSign = signs.find((position) => position.name === "Ascendant")?.sign ?? 0;
  const result = calculateAshtakavarga(signs, { name: "Ascendant", sign: ascendantSign });
  if (target === "Lagna") return result.lagnaRow.bindus;
  return result.rows.find((row) => row.planet === target)?.bindus ?? Array(12).fill(0);
}

export function sav(signs: SignPosition[], ascendantSign: number) {
  return calculateAshtakavarga(signs, { name: "Ascendant", sign: ascendantSign }).sarvashtakavarga;
}

export function kakshya(longitude: number) {
  return kakshyaOf(longitude);
}

export function shodhyaPinda(reducedRow: number[], grahaSigns: number[]) {
  const rashiMultipliers = [7, 10, 8, 4, 10, 5, 7, 8, 9, 5, 11, 12];
  const grahaMultipliers = [5, 5, 8, 5, 10, 7, 5];
  const rashiPinda = reducedRow.reduce((sum, value, sign) => sum + value * rashiMultipliers[sign], 0);
  const grahaPinda = grahaSigns.reduce((sum, sign, index) => sum + reducedRow[sign] * grahaMultipliers[index], 0);
  return { rashiPinda, grahaPinda, shodhyaPinda: rashiPinda + grahaPinda };
}

export {
  prastara,
  trikonaShodhana,
  ekadhipatyaShodhana,
  savAnalysis,
};
