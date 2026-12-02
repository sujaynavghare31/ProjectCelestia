// ---------------------------------------------------------------------------
// Vitality judgement from the horoscope (tropical zodiac, quadrant houses, degree aspects).
//
// 1. Hyleg (giver of life), after Bonatti:
//    • Sun in house 1, 10 or 11 → hyleg; else Sun in 7, 8 or 9 in a masculine sign → hyleg.
//      (Site rule: a Sun in house 6 or 12 at 25° or more past the cusp also counts.)
//    • Otherwise the Moon: in house 1, 4, 7 or 10 → hyleg; else in 2, 5, 8 or 11 in a feminine sign.
//      (Same 6/12 ≥ 25° extension.)
//    • Otherwise the Ascendant if born on a waxing Moon, the Part of Fortune (Asc + Moon − Sun) if waning.
// 2. Supporting / weakening factors (used for the score, not shown to the user):
//    Sun–Jupiter trine (signs 1/5/9 or aspect) or exchange; Ascendant ruler's house and dignity;
//    Jupiter/Venus aspect to the Ascendant; benefic and malefic (anareta) aspects to the hyleg;
//    dignity of the hyleg; Moon affliction when the Moon is hyleg; Mars/Saturn in the 8th.
// 3. Result: one overall verdict.
// ---------------------------------------------------------------------------
import { RULER, dignity, norm, sep, signOf, type PBody } from "./engine";
import { bhavaOf } from "@/src/lib/chart/bhava";

export const GOOD_HOUSES = [1, 2, 4, 5, 7, 9, 10, 11];
export const ORB = 8;
const HARD = [0, 90, 180];
const SOFT = [0, 60, 120];
const NAMES: Record<number, string> = { 0: "conjunction", 60: "sextile", 90: "square", 120: "trine", 180: "opposition" };
export const isMaleSign = (sign: number) => sign % 2 === 0; // Aries, Gemini, Leo, Libra, Sagittarius, Aquarius
const houseFrom = (from: number, to: number) => ((to - from + 12) % 12) + 1;

export function aspectBetween(a: number, b: number, set: number[], orb = ORB) {
  const d = sep(a, b);
  let best: { aspect: string; orb: number } | null = null;
  for (const x of set) {
    const o = Math.abs(d - x);
    if (o <= orb && (!best || o < best.orb)) best = { aspect: NAMES[x], orb: o };
  }
  return best;
}

export type HylegName = "Sun" | "Moon" | "Ascendant" | "Fortune";
export type HylegChoice = { hyleg: HylegName; longitude: number; reason: string; waxing: boolean };

const lonOf = (planets: PBody[], name: string, shift: number) => {
  const p = planets.find((x) => x.name === name);
  if (p) return norm(p.longitude + shift);
  if (name === "Ketu") { const r = planets.find((x) => x.name === "Rahu"); return r ? norm(r.longitude + 180 + shift) : undefined; }
  return undefined;
};

const lateInCadent = (lon: number, cusps: number[], house: number) => (house === 6 || house === 12) && norm(lon - cusps[house - 1]) >= 25;

/** Bonatti's order: Sun, Moon, then Ascendant (waxing Moon) or Part of Fortune (waning Moon). Longitudes and cusps tropical. */
export function chooseHyleg(sun: number, moon: number, asc: number, cusps: number[]): HylegChoice {
  const waxing = norm(moon - sun) < 180;
  const sh = bhavaOf(sun, cusps);
  if ([1, 10, 11].includes(sh)) return { hyleg: "Sun", longitude: sun, reason: `Sun in house ${sh}`, waxing };
  if ([7, 8, 9].includes(sh) && isMaleSign(signOf(sun))) return { hyleg: "Sun", longitude: sun, reason: `Sun in house ${sh} in a masculine sign`, waxing };
  if (lateInCadent(sun, cusps, sh)) return { hyleg: "Sun", longitude: sun, reason: `Sun 25°+ into house ${sh}`, waxing };
  const mh = bhavaOf(moon, cusps);
  if ([1, 4, 7, 10].includes(mh)) return { hyleg: "Moon", longitude: moon, reason: `Moon in house ${mh}`, waxing };
  if ([2, 5, 8, 11].includes(mh) && !isMaleSign(signOf(moon))) return { hyleg: "Moon", longitude: moon, reason: `Moon in house ${mh} in a feminine sign`, waxing };
  if (lateInCadent(moon, cusps, mh)) return { hyleg: "Moon", longitude: moon, reason: `Moon 25°+ into house ${mh}`, waxing };
  if (waxing) return { hyleg: "Ascendant", longitude: asc, reason: "waxing Moon birth", waxing };
  return { hyleg: "Fortune", longitude: norm(asc + moon - sun), reason: "waning Moon birth", waxing };
}

export function moonAfflictions(planets: PBody[], shift = 0): string[] {
  const moon = lonOf(planets, "Moon", shift), sun = lonOf(planets, "Sun", shift);
  if (moon === undefined) return [];
  const out: string[] = [];
  for (const m of ["Mars", "Saturn"]) {
    const l = lonOf(planets, m, shift);
    const a = l === undefined ? null : aspectBetween(l, moon, HARD);
    if (a) out.push(`${m} ${a.aspect} (${a.orb.toFixed(1)}°)`);
  }
  for (const n of ["Rahu", "Ketu"]) {
    const l = lonOf(planets, n, shift);
    if (l !== undefined && sep(l, moon) <= 5) out.push(`conjunct the ${n === "Rahu" ? "North" : "South"} Node`);
  }
  if (sun !== undefined && sep(sun, moon) < 12) out.push("dark Moon");
  const ms = signOf(moon);
  if (ms === 7) out.push("Moon in fall");
  if (ms === 9) out.push("Moon in detriment");
  return out;
}

export type VitalityReport = {
  choice: HylegChoice;
  factors: Array<{ label: string; value: number }>; // internal; not shown in the UI
  score: number;
  level: "strong" | "good" | "moderate" | "care";
  verdict: string;
};

export function vitalityJudgement(planets: PBody[], ascendant: number, cusps: number[], opts: { tropicalShift?: number } = {}): VitalityReport {
  const shift = opts.tropicalShift ?? 0;
  const c = cusps.map((x) => norm(x + shift));
  const asc = norm(ascendant + shift);
  const lon = (n: string) => lonOf(planets, n, shift) ?? 0;
  const choice = chooseHyleg(lon("Sun"), lon("Moon"), asc, c);
  const f: Array<{ label: string; value: number }> = [];
  const add = (label: string, value: number) => { if (value) f.push({ label, value }); };

  add(`hyleg ${choice.hyleg}`, choice.hyleg === "Sun" || choice.hyleg === "Moon" ? 1 : choice.hyleg === "Fortune" ? -0.5 : 0);
  const ss = signOf(lon("Sun")), js = signOf(lon("Jupiter"));
  add("Sun–Jupiter trine or exchange", [1, 5, 9].includes(houseFrom(ss, js)) || !!aspectBetween(lon("Sun"), lon("Jupiter"), [120]) || (RULER[ss] === "Jupiter" && RULER[js] === "Sun") ? 1 : 0);
  const ruler = RULER[signOf(asc)];
  const rh = bhavaOf(lon(ruler), c), rd = dignity(ruler, lon(ruler));
  add("Ascendant ruler house", GOOD_HOUSES.includes(rh) ? 1 : [6, 8, 12].includes(rh) ? -1 : 0);
  add("Ascendant ruler dignity", rd === "exalted" || rd === "own sign" ? 0.5 : rd === "debilitated" || rd === "detriment" ? -0.5 : 0);
  add("benefic aspect on Ascendant", ["Jupiter", "Venus"].some((b) => aspectBetween(lon(b), asc, SOFT, 7)) ? 1 : 0);
  add("malefic hard aspect on Ascendant", ["Mars", "Saturn"].some((b) => aspectBetween(lon(b), asc, HARD, 4)) ? -0.5 : 0);
  const hl = choice.longitude;
  const self = choice.hyleg;
  add("benefic aspect to hyleg", ["Jupiter", "Venus"].filter((b) => b !== self).some((b) => aspectBetween(lon(b), hl, SOFT, 7)) ? 1 : 0);
  add("anareta (Mars/Saturn hard aspect to hyleg)", -0.75 * ["Mars", "Saturn"].filter((b) => aspectBetween(lon(b), hl, HARD, 5)).length);
  if (self === "Sun" || self === "Moon") {
    const d = dignity(self, hl);
    add("hyleg dignity", d === "exalted" || d === "own sign" ? 0.5 : d === "debilitated" || d === "detriment" ? -0.5 : 0);
  }
  if (self === "Moon") add("Moon afflicted", moonAfflictions(planets, shift).length ? -1 : 0);
  add("malefic in the 8th", -0.5 * ["Mars", "Saturn"].filter((b) => bhavaOf(lon(b), c) === 8).length);
  add("benefic in the 1st", ["Jupiter", "Venus"].some((b) => bhavaOf(lon(b), c) === 1) ? 0.5 : 0);

  const score = Math.round(f.reduce((s, x) => s + x.value, 0) * 100) / 100;
  const level: VitalityReport["level"] = score >= 3.5 ? "strong" : score >= 2 ? "good" : score >= 0.5 ? "moderate" : "care";
  const verdict = {
    strong: "Strong vitality — the chart promises long life and good health.",
    good: "Good vitality — health is generally good; normal care keeps it strong.",
    moderate: "Moderate vitality — health needs regular care, a disciplined routine and timely check-ups.",
    care: "Vitality needs care — protect health with a steady routine, rest and regular medical check-ups.",
  }[level];
  return { choice, factors: f, score, level, verdict };
}
