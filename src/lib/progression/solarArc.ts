// Solar arc direction: every point of the natal chart moves forward by the same arc
// (here 1° per year of age), then divisional charts are cast from the directed longitudes.
import { NAKSHATRAS, NAKSHATRA_LORDS, SIGNS } from "@/src/lib/nadi/navamsa";

const norm = (x: number) => ((x % 360) + 360) % 360;
const NAK = 360 / 27;

export type DirectablePosition = {
  longitude: number; sign: number; signName: string; degree: number;
  nakshatra: number; nakshatraName: string; pada: number; nakshatraLord: string;
};

/** Arc in degrees for an age in years (1° per year). */
export const solarArcFor = (ageYears: number) => (Number.isFinite(ageYears) ? ageYears : 0);

/** Same position moved forward by `arc` degrees, with sign / nakshatra fields recomputed. KP details are dropped. */
export function directPosition<T extends DirectablePosition>(p: T, arc: number): T {
  const longitude = norm(p.longitude + arc);
  const sign = Math.floor(longitude / 30);
  const nak = Math.min(26, Math.floor(longitude / NAK));
  const out = {
    ...p, longitude, sign, signName: SIGNS[sign], degree: longitude - sign * 30,
    nakshatra: nak + 1, nakshatraName: NAKSHATRAS[nak], pada: Math.floor((longitude - nak * NAK) / (NAK / 4)) + 1,
    nakshatraLord: NAKSHATRA_LORDS[nak % 9],
  };
  delete (out as { kp?: unknown }).kp;
  return out;
}

/** Keeps the 0-based or 1-based nakshatra convention of the input chart. */
export function directChart<P extends DirectablePosition, C extends { longitude: number; sign: number; signName: string }>(
  chart: { ascendant: P; mc?: P; planets: P[]; points: P[]; houseCusps: C[] }, arc: number,
) {
  const zeroBased = chart.planets.some((p) => p.nakshatra === 0);
  const fix = <T extends DirectablePosition>(p: T) => { const d = directPosition(p, arc); return zeroBased ? { ...d, nakshatra: d.nakshatra - 1 } : d; };
  return {
    ascendant: fix(chart.ascendant),
    mc: chart.mc ? fix(chart.mc) : undefined,
    planets: chart.planets.map(fix),
    points: chart.points.map(fix),
    houseCusps: chart.houseCusps.map((c) => { const l = norm(c.longitude + arc); const s = Math.floor(l / 30); return { ...c, longitude: l, sign: s, signName: SIGNS[s], kp: undefined }; }),
  };
}

export type ArcHit = { directed: string; natal: string; aspect: string; orb: number };
const ASPECTS: Array<[number, string]> = [[0, "conjunction"], [60, "sextile"], [90, "square"], [120, "trine"], [180, "opposition"]];

/** Directed bodies in aspect to natal bodies within `orb` degrees (default 1°). */
export function directedHits(natal: Array<{ name: string; longitude: number }>, arc: number, orb = 1): ArcHit[] {
  const hits: ArcHit[] = [];
  for (const d of natal) {
    const dl = norm(d.longitude + arc);
    for (const n of natal) {
      if (n.name === d.name) continue;
      const sep = Math.abs(norm(dl - n.longitude + 180) - 180);
      for (const [a, name] of ASPECTS) {
        const o = Math.abs(sep - a);
        if (o <= orb) hits.push({ directed: d.name, natal: n.name, aspect: name, orb: o });
      }
    }
  }
  return hits.sort((x, y) => x.orb - y.orb);
}

/** Completed age in decimal years at `onDate` (yyyy-mm-dd) for a birth date. */
export function ageInYears(birthDate: string, onDate: string) {
  const b = Date.parse(`${birthDate}T00:00:00Z`), d = Date.parse(`${onDate}T00:00:00Z`);
  return Math.max(0, (d - b) / (365.2422 * 86400000));
}
