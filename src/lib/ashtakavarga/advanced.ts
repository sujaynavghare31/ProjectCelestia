// Advanced Ashtakavarga (BPHS ch. 66–70): Prastara / Kakshya, Trikona & Ekadhipatya Shodhana,
// Shodhya Pinda (Rashi + Graha pinda), SAV house analysis and transit kakshya.
import { BINDU_HOUSES, CONTRIBUTOR_NAMES, LAGNA_BINDU_HOUSES, TARGET_NAMES } from "@/lib/astrology/ashtakavarga";

export type AvPlanet = (typeof TARGET_NAMES)[number] | "Lagna";
type SignPosition = { name: string; sign: number };

/** Kakshya order inside each sign (8 × 3°45′): Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon, Lagna. */
export const KAKSHYA_LORDS = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon", "Ascendant"] as const;
export const RASHI_GUNAKARA = [7, 10, 8, 4, 10, 5, 7, 8, 9, 5, 11, 12];
export const GRAHA_GUNAKARA: Record<(typeof TARGET_NAMES)[number], number> = { Sun: 5, Moon: 5, Mars: 8, Mercury: 5, Jupiter: 10, Venus: 7, Saturn: 5 };
const mod12 = (value: number) => ((value % 12) + 12) % 12;

/** Prastara: for one planet's BAV, which contributor gives a bindu in each sign (rows in kakshya order). */
export function prastara(planet: AvPlanet, planets: SignPosition[], ascendantSign: number) {
  const signs = new Map(planets.map((p) => [p.name, p.sign]));
  signs.set("Ascendant", ascendantSign);
  const rules = planet === "Lagna" ? LAGNA_BINDU_HOUSES : BINDU_HOUSES[planet];
  const rows = KAKSHYA_LORDS.map((contributor) => {
    const rule = rules[CONTRIBUTOR_NAMES.indexOf(contributor)];
    const from = signs.get(contributor);
    const cells: number[] = Array.from({ length: 12 }, (_, sign) => from !== undefined && rule.includes(mod12(sign - from) + 1) ? 1 : 0);
    return { contributor, cells, total: cells.reduce((a, b) => a + b, 0) };
  });
  const totals = Array.from({ length: 12 }, (_, sign) => rows.reduce((sum, row) => sum + row.cells[sign], 0));
  return { rows, totals };
}

/** Kakshya (1–8) of a longitude and its lord. */
export function kakshyaOf(longitude: number) {
  const degree = ((longitude % 30) + 30) % 30;
  const index = Math.min(7, Math.floor(degree / 3.75));
  return { index, number: index + 1, lord: KAKSHYA_LORDS[index], from: index * 3.75, to: (index + 1) * 3.75 };
}

/** Trikona shodhana: in each trine group subtract the least; all equal → all zero; any zero → unchanged. */
export function trikonaShodhana(bindus: number[]) {
  const out = [...bindus];
  for (let start = 0; start < 4; start++) {
    const group = [start, start + 4, start + 8];
    const values = group.map((sign) => bindus[sign]);
    if (values.some((value) => value === 0)) continue;
    const min = Math.min(...values);
    if (values.every((value) => value === values[0])) group.forEach((sign) => { out[sign] = 0; });
    else group.forEach((sign) => { out[sign] = bindus[sign] - min; });
  }
  return out;
}

const OWNED_PAIRS: Array<[number, number]> = [[0, 7], [1, 6], [2, 5], [8, 11], [9, 10]];

/** Ekadhipatya shodhana on signs owned by the same planet (Cancer and Leo are untouched). Occupancy by the 7 planets. */
export function ekadhipatyaShodhana(bindus: number[], occupied: boolean[]) {
  const out = [...bindus];
  for (const [a, b] of OWNED_PAIRS) {
    const va = out[a], vb = out[b];
    if (va === 0 || vb === 0) continue;
    const oa = occupied[a], ob = occupied[b];
    if (oa && ob) continue;
    if (!oa && !ob) {
      if (va === vb) { out[a] = 0; out[b] = 0; } else { const m = Math.min(va, vb); out[a] = m; out[b] = m; }
      continue;
    }
    const [occ, empty] = oa ? [a, b] : [b, a];
    if (out[occ] < out[empty]) out[empty] = out[occ];
    else out[empty] = 0;
  }
  return out;
}

export function shodhyaPinda(planet: AvPlanet, reduced: number[], planets: SignPosition[]) {
  const rashiPinda = reduced.reduce((sum, value, sign) => sum + value * RASHI_GUNAKARA[sign], 0);
  const grahaPinda = (Object.keys(GRAHA_GUNAKARA) as (typeof TARGET_NAMES)[number][]).reduce((sum, name) => {
    const sign = planets.find((p) => p.name === name)?.sign;
    return sign === undefined ? sum : sum + reduced[sign] * GRAHA_GUNAKARA[name];
  }, 0);
  return { planet, rashiPinda, grahaPinda, shodhyaPinda: rashiPinda + grahaPinda };
}

export function advancedAshtakavarga(rows: Array<{ planet: string; bindus: number[] }>, planets: SignPosition[]) {
  const occupied = Array.from({ length: 12 }, (_, sign) => planets.some((p) => (TARGET_NAMES as readonly string[]).includes(p.name) && p.sign === sign));
  return rows.filter((row) => (TARGET_NAMES as readonly string[]).includes(row.planet)).map((row) => {
    const trikona = trikonaShodhana(row.bindus);
    const ekadhipatya = ekadhipatyaShodhana(trikona, occupied);
    return { bindus: row.bindus, trikona, ekadhipatya, ...shodhyaPinda(row.planet as AvPlanet, ekadhipatya, planets) };
  });
}

/** SAV by house from the Lagna with classical readings. */
export function savAnalysis(sav: number[], ascendantSign: number) {
  const byHouse = Array.from({ length: 12 }, (_, index) => sav[mod12(ascendantSign + index)]);
  const total = sav.reduce((a, b) => a + b, 0);
  return {
    byHouse,
    total,
    strongHouses: byHouse.flatMap((value, index) => (value >= 28 ? [index + 1] : [])),
    weakHouses: byHouse.flatMap((value, index) => (value < 25 ? [index + 1] : [])),
    gainsRule: byHouse[10] > byHouse[9] && byHouse[9] > byHouse[11],
    lagnaStrong: byHouse[0] >= byHouse[11],
    kendra: [0, 3, 6, 9].reduce((s, i) => s + byHouse[i], 0),
    trikona: [0, 4, 8].reduce((s, i) => s + byHouse[i], 0),
    dusthana: [5, 7, 11].reduce((s, i) => s + byHouse[i], 0),
    upachaya: [2, 5, 9, 10].reduce((s, i) => s + byHouse[i], 0),
  };
}
