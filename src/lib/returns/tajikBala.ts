// Tajik (Varshaphala) strengths and Patyayini dasha — Jagannatha Hora / PyJHora rules.
import { vargaSignOf } from "@/src/lib/vargas/engine";
import { HOUSE_STRENGTHS } from "@/src/lib/jaimini/jhora";

export const TAJIK_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"] as const;
type Body = { name: string; longitude: number };
const norm = (x: number) => ((x % 360) + 360) % 360;
const signOf = (longitude: number) => Math.floor(norm(longitude) / 30);
const OWN = 5, EXALTED = 4, FRIEND = 3, ENEMY = 1;
const OWN_SIGNS: Record<number, number[]> = { 0: [4], 1: [3], 2: [0, 7], 3: [2, 5], 4: [8, 11], 5: [1, 6], 6: [9, 10] };
const FEMININE = [1, 3, 5, 6];
const MASCULINE = [0, 2, 4];
const HARSHA_HOUSE = [8, 2, 5, 0, 10, 11, 11]; // 0-based house from the Varsha Lagna
const FEMININE_HOUSES = [0, 1, 2, 6, 7, 8];
const MASCULINE_HOUSES = [3, 4, 5, 9, 10, 11];
// Natural relationships (5 self, 3 friend, 2 neutral, 1 enemy)
const RELATION = [
  [5, 3, 3, 2, 3, 1, 1], [3, 5, 2, 3, 2, 2, 2], [3, 3, 5, 1, 3, 2, 2], [3, 1, 2, 5, 2, 3, 2],
  [3, 3, 3, 1, 5, 1, 2], [1, 1, 2, 3, 2, 5, 3], [1, 1, 1, 3, 2, 3, 5],
];
const HADDA: Array<Array<[number, number]>> = [
  [[4, 6], [5, 12], [3, 20], [2, 25], [6, 30]], [[5, 8], [3, 14], [5, 22], [6, 27], [2, 30]],
  [[3, 6], [5, 12], [4, 17], [2, 24], [6, 30]], [[2, 7], [5, 13], [3, 19], [4, 26], [6, 30]],
  [[4, 6], [5, 11], [6, 18], [3, 24], [2, 30]], [[3, 7], [5, 17], [4, 21], [2, 28], [6, 30]],
  [[6, 6], [3, 14], [4, 21], [5, 28], [2, 30]], [[2, 7], [5, 11], [3, 19], [4, 24], [6, 30]],
  [[4, 12], [5, 17], [3, 21], [2, 26], [6, 30]], [[3, 7], [4, 14], [5, 22], [6, 26], [2, 30]],
  [[3, 7], [5, 13], [4, 20], [2, 25], [6, 30]], [[5, 12], [4, 16], [3, 19], [2, 28], [6, 30]],
];
const DEEP_EXALTATION = [10, 33, 298, 165, 95, 357, 200];

function positions(planets: Body[]) {
  return TAJIK_PLANETS.map((name) => planets.find((planet) => planet.name === name)?.longitude ?? 0);
}

export type HarshaRow = { planet: string; sthana: number; swaUccha: number; gender: number; dayNight: number; total: number };

/** Harsha bala: 4 sources × 5 units (max 20). isDayStart = the Varsha Pravesh falls between sunrise and sunset. */
export function harshaBala(planets: Body[], ascendantLongitude: number, isDayStart: boolean): HarshaRow[] {
  const asc = signOf(ascendantLongitude);
  return positions(planets).map((longitude, p) => {
    const h = signOf(longitude);
    const fromAsc = (h - asc + 12) % 12;
    const sthana = HARSHA_HOUSE[p] === fromAsc ? 5 : 0;
    const swaUccha = HOUSE_STRENGTHS[p][h] > FRIEND || OWN_SIGNS[p].includes(h) ? 5 : 0;
    const gender = (FEMININE.includes(p) && FEMININE_HOUSES.includes(fromAsc)) || (MASCULINE.includes(p) && MASCULINE_HOUSES.includes(fromAsc)) ? 5 : 0;
    const dayNight = (isDayStart && MASCULINE.includes(p)) || (!isDayStart && FEMININE.includes(p)) ? 5 : 0;
    return { planet: TAJIK_PLANETS[p], sthana, swaUccha, gender, dayNight, total: sthana + swaUccha + gender + dayNight };
  });
}

const dignityPoints = (p: number, sign: number, [own, friend, enemy]: [number, number, number]) => {
  const s = HOUSE_STRENGTHS[p][sign];
  return s > FRIEND ? own : s === FRIEND ? friend : s === ENEMY ? enemy : 0;
};

export type PanchaRow = { planet: string; kshetra: number; uccha: number; hadda: number; drekkana: number; navamsa: number; total: number };

/** Pancha-vargiya bala (Tajik): (Kshetra + Uccha + Hadda + Drekkana + Navamsa) ÷ 4, max 20. */
export function panchaVargiyaBala(planets: Body[]): PanchaRow[] {
  return positions(planets).map((longitude, p) => {
    const sign = signOf(longitude);
    const degree = norm(longitude) % 30;
    const kshetra = dignityPoints(p, sign, [30, 15, 7.5]);
    let distance = norm(longitude - (DEEP_EXALTATION[p] + 180));
    if (distance > 180) distance = 360 - distance;
    const uccha = (distance / 180) * 20;
    const haddaLord = HADDA[sign].find(([, upTo]) => degree <= upTo)?.[0] ?? 6;
    const hadda = haddaLord === p ? 15 : RELATION[p][haddaLord] === 3 ? 7.5 : RELATION[p][haddaLord] === 1 ? 3.75 : 0;
    const drekkana = dignityPoints(p, vargaSignOf(longitude, 3), [10, 5, 2.5]);
    const navamsa = dignityPoints(p, vargaSignOf(longitude, 9), [5, 2.5, 1.25]);
    const total = (kshetra + uccha + hadda + drekkana + navamsa) / 4;
    return { planet: TAJIK_PLANETS[p], kshetra, uccha, hadda, drekkana, navamsa, total };
  });
}

export type DwadasaRow = { planet: string; good: number; vargas: Array<{ varga: number; sign: number; good: boolean }> };

/** Dwadasa-vargiya bala: in how many of D1…D12 the planet is in an own / exalted / friendly sign. */
export function dwadasaVargiyaBala(planets: Body[]): DwadasaRow[] {
  return positions(planets).map((longitude, p) => {
    const vargas = Array.from({ length: 12 }, (_, i) => {
      const sign = vargaSignOf(longitude, i + 1);
      return { varga: i + 1, sign, good: HOUSE_STRENGTHS[p][sign] >= FRIEND };
    });
    return { planet: TAJIK_PLANETS[p], good: vargas.filter((v) => v.good).length, vargas };
  });
}

export type PatyayiniPeriod = { lord: string; start: Date; end: Date; days: number; weight: number };

/**
 * Patyayini dasha: Lagna and the 7 planets sorted by degree within their signs (krisamsa);
 * each one's arc (patyamsa) from the previous one, as a share of the year. Antardashas run in the
 * same order starting from the dasha lord, with the same shares.
 */
export function patyayiniDasha(planets: Body[], ascendantLongitude: number, varshaStart: Date, yearDays = 365.256364) {
  const bodies = [{ name: "Lagna", degree: norm(ascendantLongitude) % 30 }, ...TAJIK_PLANETS.map((name, i) => ({ name, degree: norm(positions(planets)[i]) % 30 }))]
    .sort((a, b) => a.degree - b.degree);
  const arcs = bodies.map((body, i) => ({ name: body.name, arc: i === 0 ? body.degree : body.degree - bodies[i - 1].degree }));
  const sum = arcs.reduce((total, row) => total + row.arc, 0) || 1;
  const weights = arcs.map((row) => ({ lord: row.name, weight: row.arc / sum }));
  let cursor = varshaStart.getTime();
  const maha = weights.map((row, index) => {
    const days = row.weight * yearDays;
    const start = new Date(cursor);
    cursor += days * 86400000;
    const end = new Date(cursor);
    let sub = start.getTime();
    const antar = weights.map((_, k) => {
      const child = weights[(index + k) % weights.length];
      const childDays = days * child.weight;
      const s = new Date(sub);
      sub += childDays * 86400000;
      return { lord: child.lord, start: s, end: new Date(sub), days: childDays, weight: child.weight };
    });
    return { lord: row.lord, start, end, days, weight: row.weight, antar };
  });
  return maha;
}

export const TAJIK_OWN = OWN;
export const TAJIK_EXALTED = EXALTED;
