// ---------------------------------------------------------------------------
// Jaimini rasi dashas exactly as Jagannatha Hora computes them (default methods),
// following the open-source PyJHora reference implementation. Golden-tested in
// __tests__/jhora-dashas.test.ts against PyJHora output for 8 charts.
//
// Sign indices 0 = Aries … 11 = Pisces; planets 0 Sun … 6 Saturn, 7 Rahu, 8 Ketu.
// ---------------------------------------------------------------------------

export type JhChart = { lagna: number; lagnaDegree: number; signs: number[]; degrees: number[] };

const mod12 = (x: number) => ((x % 12) + 12) % 12;
const SUN = 0, MARS = 2, MERCURY = 3, JUPITER = 4, SATURN = 6, RAHU = 7, KETU = 8;
const EXALTED = 4, DEBILITATED = 0, FRIEND = 3;
const SCORPIO = 7, AQUARIUS = 10;

/** PyJHora const.house_strengths_of_planets (rows Sun … Ketu, columns Aries … Pisces). */
export const HOUSE_STRENGTHS = [
  [4, 1, 2, 2, 5, 2, 0, 3, 3, 1, 1, 3],
  [2, 4, 3, 5, 3, 3, 2, 0, 2, 2, 2, 2],
  [5, 2, 1, 0, 3, 1, 2, 5, 3, 4, 2, 3],
  [2, 3, 5, 1, 3, 5, 3, 2, 2, 2, 2, 0],
  [3, 1, 1, 4, 3, 1, 1, 3, 5, 0, 2, 5],
  [2, 5, 3, 1, 1, 0, 5, 2, 3, 3, 3, 4],
  [0, 3, 3, 1, 1, 3, 4, 1, 2, 5, 5, 2],
  [1, 4, 4, 1, 1, 3, 3, 0, 0, 3, 1, 3],
  [1, 0, 0, 1, 1, 3, 3, 4, 4, 3, 1, 3],
];
export const OWNERS = [2, 5, 3, 1, 0, 3, 5, 2, 4, 6, 6, 4];
const ODD_SIGNS = new Set([0, 2, 4, 6, 8, 10]);
const EVEN_FOOTED = new Set([3, 4, 5, 9, 10, 11]);
const MOVABLE = new Set([0, 3, 6, 9]);
const FIXED = new Set([1, 4, 7, 10]);
const DUAL = new Set([2, 5, 8, 11]);
const isOdd = (s: number) => ODD_SIGNS.has(mod12(s));
const modalityRank = (s: number) => (DUAL.has(s) ? 3 : FIXED.has(s) ? 2 : 1);
const countRasis = (from: number, to: number) => mod12(to - from) + 1;

/** Rasi drishti: movable → fixed (not adjacent), fixed → movable (not adjacent), dual → other duals. */
export function rasiDrishti(sign: number): number[] {
  if (MOVABLE.has(sign)) return [...FIXED].filter((s) => s !== sign + 1 && s !== sign - 1);
  if (FIXED.has(sign)) return [...MOVABLE].filter((s) => s !== sign + 1 && s !== sign - 1);
  return [...DUAL].filter((s) => s !== sign);
}

function aspectingPlanets(chart: JhChart, rasi: number) {
  return chart.signs.map((s, p) => (rasiDrishti(s).includes(rasi) ? p : -1)).filter((p) => p >= 0);
}

const nodeAdjustedDegree = (chart: JhChart, p: number) => (p === RAHU || p === KETU ? 30 - chart.degrees[p] : chart.degrees[p]);

function strongerPlanetNew(chart: JhChart, p1: number, p2: number): number | null {
  if (p1 === p2) return p1;
  const h1 = chart.signs[p1], h2 = chart.signs[p2];
  const node = p1 === RAHU || p1 === KETU ? p1 : p2 === RAHU || p2 === KETU ? p2 : null;
  if (node !== null) {
    const lordHouse = node === RAHU ? AQUARIUS : SCORPIO;
    if (h1 === lordHouse && h2 !== lordHouse) return p2;
    if (h2 === lordHouse && h1 !== lordHouse) return p1;
  }
  // Rule 1: more planets (the Lagna counts as an occupant here, as in PyJHora).
  const occupants = (h: number) => chart.signs.filter((s) => s === h).length + (chart.lagna === h ? 1 : 0) - 1;
  const c1 = occupants(h1), c2 = occupants(h2);
  if (c1 !== c2) return c1 > c2 ? p1 : p2;
  // Rule 2: Mercury, Jupiter and the dispositor conjoining / aspecting.
  const rule2 = (h: number) => {
    const dispositor = OWNERS[h];
    let n = [chart.signs[MERCURY], chart.signs[JUPITER], dispositor].filter((x) => x === h).length;
    const asp = aspectingPlanets(chart, h);
    n += [MERCURY, JUPITER, dispositor].filter((p) => asp.includes(p)).length;
    return n;
  };
  const r1 = rule2(h1), r2 = rule2(h2);
  if (r1 !== r2) return r1 > r2 ? p1 : p2;
  // Rule 3: exaltation.
  const s1 = HOUSE_STRENGTHS[p1][h1], s2 = HOUSE_STRENGTHS[p2][h2];
  if (s1 === EXALTED && s1 > s2) return p1;
  if (s2 === EXALTED && s2 > s1) return p2;
  // Rule 4: dual > fixed > movable.
  const m1 = modalityRank(h1), m2 = modalityRank(h2);
  if (m1 !== m2) return m1 > m2 ? p1 : p2;
  return null;
}

export function strongerPlanet(chart: JhChart, p1: number, p2: number): number {
  if (p1 === p2) return p1;
  const result = strongerPlanetNew(chart, p1, p2);
  if (result !== null) return result;
  return nodeAdjustedDegree(chart, p1) > nodeAdjustedDegree(chart, p2) ? p1 : p2;
}

/** Sign lord; Scorpio / Aquarius take the stronger of Mars–Ketu / Saturn–Rahu. */
export function houseOwner(chart: JhChart, sign: number): number {
  sign = mod12(sign);
  if (sign === SCORPIO) return strongerPlanet(chart, MARS, KETU);
  if (sign === AQUARIUS) return strongerPlanet(chart, SATURN, RAHU);
  return OWNERS[sign];
}

export function strongerRasi(chart: JhChart, a: number, b: number): number {
  a = mod12(a); b = mod12(b);
  const count = (r: number) => chart.signs.filter((s) => s === r).length;
  if (count(a) !== count(b)) return count(a) > count(b) ? a : b;
  const rule2 = (r: number) => {
    const lord = OWNERS[r];
    let n = [chart.signs[MERCURY], chart.signs[JUPITER], chart.signs[lord]].filter((x) => x === r).length;
    const asp = aspectingPlanets(chart, r);
    n += [MERCURY, JUPITER, lord].filter((p) => asp.includes(p)).length;
    return n;
  };
  if (rule2(a) !== rule2(b)) return rule2(a) > rule2(b) ? a : b;
  const exalted = (r: number) => chart.signs.some((s, p) => s === r && HOUSE_STRENGTHS[p][r] === EXALTED);
  if (exalted(a) && !exalted(b)) return a;
  if (exalted(b) && !exalted(a)) return b;
  const oddity = (r: number) => isOdd(r) !== isOdd(chart.signs[OWNERS[r]]);
  if (oddity(a) && !oddity(b)) return a;
  if (oddity(b) && !oddity(a)) return b;
  if (modalityRank(a) !== modalityRank(b)) return modalityRank(a) > modalityRank(b) ? a : b;
  const la = houseOwner(chart, a), lb = houseOwner(chart, b);
  return nodeAdjustedDegree(chart, la) > nodeAdjustedDegree(chart, lb) ? a : b;
}

/** Brahma (house.brahma): among the 6th, 8th and 12th lords from the stronger of Lagna / 7th. */
export function brahmaPlanet(chart: JhChart): number {
  const sp = strongerRasi(chart, chart.lagna, chart.lagna + 6);
  const lords: number[] = [];
  for (const h of [5, 7, 11]) {
    const lord = houseOwner(chart, sp + h);
    if (lord !== RAHU && lord !== KETU && !lords.includes(lord)) lords.push(lord);
  }
  if (lords.length === 0) return houseOwner(chart, sp + 5);
  const invisible = new Set(Array.from({ length: 7 }, (_, j) => mod12(sp + j)));
  const scored = lords.map((l) => {
    const h = chart.signs[l];
    let score = 0;
    if (HOUSE_STRENGTHS[l][h] >= FRIEND) score += 1;
    if (isOdd(h)) score += 1;
    if (invisible.has(h)) score += 1;
    return { l, score };
  });
  const top = [...scored].sort((x, y) => y.score - x.score).slice(0, 2);
  return top.length === 1 ? top[0].l : strongerPlanet(chart, top[0].l, top[1].l);
}

// ------------------------------- durations -------------------------------

const exaltAdjust = (lord: number, house: number) => (HOUSE_STRENGTHS[lord][house] === EXALTED ? 1 : HOUSE_STRENGTHS[lord][house] === DEBILITATED ? -1 : 0);

/** Narayana / K.N. Rao Chara / Trikona duration. */
export function narayanaYears(chart: JhChart, sign: number) {
  const lord = houseOwner(chart, sign);
  const lh = chart.signs[lord];
  let years = (EVEN_FOOTED.has(sign) ? countRasis(lh, sign) : countRasis(sign, lh)) - 1;
  if (years <= 0) years = 12;
  return years + exaltAdjust(lord, lh);
}

function pvnYears(chart: JhChart, sign: number) {
  let lordHouse: number;
  const pair = sign === SCORPIO ? [MARS, KETU] : sign === AQUARIUS ? [SATURN, RAHU] : null;
  if (pair) {
    const [a, b] = pair;
    const inA = chart.signs[a] === sign, inB = chart.signs[b] === sign;
    if (inA && inB) return 12;
    if (inA) lordHouse = chart.signs[b];
    else if (inB) lordHouse = chart.signs[a];
    else lordHouse = chart.signs[houseOwner(chart, sign)];
  } else lordHouse = chart.signs[OWNERS[sign]];
  let years: number;
  if (EVEN_FOOTED.has(sign)) years = lordHouse < sign ? sign + 1 - lordHouse : sign + 13 - lordHouse;
  else years = lordHouse < sign ? lordHouse + 13 - sign : lordHouse + 1 - sign;
  years -= 1;
  return years <= 0 ? 12 : years;
}

const modalityYears = (s: number) => (MOVABLE.has(s) ? 7 : FIXED.has(s) ? 8 : 9);

function brahmaYears(chart: JhChart, sign: number) {
  const lord = houseOwner(chart, sign + 5);
  const lh = chart.signs[lord];
  // Inclusive count (PyJHora's modulo returns 0 for a count of 12; the classical count is 12 → 11 years).
  let years = (isOdd(sign) ? mod12(lh + 13 - sign) : mod12(sign + 13 - lh)) || 12;
  years -= 1;
  if (lh === sign) return 0;
  return Math.max(0, years + exaltAdjust(lord, lh));
}

function mandookaYears(chart: JhChart, sign: number) {
  const lh = chart.signs[OWNERS[sign]];
  if (lh === sign) return 12;
  if (lh === mod12(sign + 6)) return 10;
  return isOdd(sign) ? mod12(lh - sign + 1) : mod12(sign - lh + 1);
}

// ------------------------------- sequences -------------------------------

export type JhPeriod = { sign: number; years: number; cycle?: 1 | 2 };
export type JhDasha = { periods: JhPeriod[]; antardashaOrder?: (sign: number) => number[] };

function charaProgression(chart: JhChart) {
  const reverse = EVEN_FOOTED.has(mod12(chart.lagna + 8));
  return Array.from({ length: 12 }, (_, h) => mod12(chart.lagna + (reverse ? -h : h)));
}

export function charaKnRaoJh(chart: JhChart): JhDasha {
  const seq = charaProgression(chart);
  const first = seq.map((sign) => ({ sign, years: narayanaYears(chart, sign), cycle: 1 as const }));
  const second = first.map((p) => ({ sign: p.sign, years: Math.max(0, 12 - p.years), cycle: 2 as const }));
  const forward = new Set([0, 4, 5, 6, 10, 11]);
  return {
    periods: [...first, ...second],
    antardashaOrder: (parent) => Array.from({ length: 12 }, (_, h) => mod12(forward.has(parent) ? parent + 1 + h : parent - 1 - h)),
  };
}

export function charaParasharaJh(chart: JhChart): JhDasha {
  const seq = charaProgression(chart);
  const first = seq.map((sign) => ({ sign, years: pvnYears(chart, sign), cycle: 1 as const }));
  const second = first.map((p) => ({ sign: p.sign, years: 12 - p.years, cycle: 2 as const }));
  return {
    periods: [...first, ...second],
    antardashaOrder: (parent) => {
      const start = strongerRasi(chart, parent, parent + 6);
      const forward = isOdd(start);
      if (MOVABLE.has(start)) return Array.from({ length: 12 }, (_, i) => mod12(start + (forward ? i : -i)));
      if (FIXED.has(start)) return Array.from({ length: 12 }, (_, i) => mod12(start + (forward ? 5 : -5) * i));
      const out: number[] = [];
      for (let g = 0; g < 3; g++) {
        const anchor = mod12(start + (forward ? 4 : -4) * g);
        for (let i = 0; i < 4; i++) out.push(mod12(anchor + (forward ? 3 : -3) * i));
      }
      return out;
    },
  };
}

export function sthiraJh(chart: JhChart): JhDasha {
  const seed = chart.signs[brahmaPlanet(chart)];
  return { periods: Array.from({ length: 12 }, (_, i) => { const sign = mod12(seed + i); return { sign, years: modalityYears(sign) }; }) };
}

export function shoolaJh(chart: JhChart): JhDasha {
  const seed = strongerRasi(chart, chart.lagna, chart.lagna + 6);
  return {
    periods: Array.from({ length: 12 }, (_, i) => ({ sign: mod12(seed + i), years: 9 })),
    antardashaOrder: (parent) => { const s = strongerRasi(chart, parent, parent + 6); return Array.from({ length: 12 }, (_, i) => mod12(s + i)); },
  };
}

const SR_ADARSA = [7, 6, 5, 10, 9, 2, 1, 0, 11, 10, 9, 8];
export function navamsaJh(chart: JhChart): JhDasha {
  const seed = isOdd(chart.lagna) ? chart.lagna : SR_ADARSA[chart.lagna];
  return {
    periods: Array.from({ length: 12 }, (_, i) => ({ sign: mod12(seed + i), years: 9 })),
    antardashaOrder: (parent) => {
      const s = MOVABLE.has(parent) ? (isOdd(parent) ? 6 : 10) : FIXED.has(parent) ? (isOdd(parent) ? 4 : 0) : 8;
      return Array.from({ length: 12 }, (_, i) => mod12(s + i));
    },
  };
}

export function brahmaDashaJh(chart: JhChart): JhDasha {
  const seed = chart.signs[brahmaPlanet(chart)];
  const seq = Array.from({ length: 12 }, (_, h) => (isOdd(seed) ? mod12(seed + h) : mod12(seed + 6 - h)));
  return {
    periods: seq.map((sign) => ({ sign, years: brahmaYears(chart, sign) })),
    antardashaOrder: (parent) => { const lh = chart.signs[houseOwner(chart, parent)]; return Array.from({ length: 12 }, (_, k) => mod12(lh + k)); },
  };
}

function frogJump(seed: number, dir: 1 | -1) {
  const order: number[] = [];
  let anchor = seed;
  for (let g = 0; g < 3; g++) {
    for (let step = 0; step < 4; step++) order.push(mod12(anchor + dir * 3 * step));
    anchor = mod12(anchor + dir);
  }
  return order;
}

export function mandookaJh(chart: JhChart): JhDasha {
  const [seed, dir]: [number, 1 | -1] = isOdd(chart.lagna) ? [chart.lagna, 1] : [mod12(chart.lagna + 6), -1];
  return { periods: frogJump(seed, dir).map((sign) => ({ sign, years: mandookaYears(chart, sign) })), antardashaOrder: (parent) => frogJump(parent, dir) };
}

export function trikonaJh(chart: JhChart): JhDasha {
  const l = chart.lagna;
  const seed = strongerRasi(chart, strongerRasi(chart, l, l + 4), l + 8);
  const dir = isOdd(seed) ? 1 : -1;
  return { periods: Array.from({ length: 12 }, (_, h) => { const sign = mod12(seed + dir * h); return { sign, years: narayanaYears(chart, sign) }; }) };
}

export function drigJh(chart: JhChart): JhDasha {
  const seq: number[] = [];
  for (const offset of [8, 9, 10]) {
    const anchor = mod12(chart.lagna + offset);
    seq.push(anchor);
    const zodiacal = FIXED.has(anchor) || (DUAL.has(anchor) && isOdd(anchor));
    const dist = (t: number) => { const d = zodiacal ? mod12(t - anchor) : mod12(anchor - t); return d === 0 ? 12 : d; };
    seq.push(...rasiDrishti(anchor).sort((a, b) => dist(a) - dist(b)));
  }
  return { periods: seq.map((sign) => ({ sign, years: modalityYears(sign) })) };
}

/** Build a JhChart from sidereal longitudes (Lagna + Sun … Ketu). */
export function jhChartFromLongitudes(lagnaLongitude: number, planetLongitudes: number[]): JhChart {
  const norm = (x: number) => ((x % 360) + 360) % 360;
  return {
    lagna: Math.floor(norm(lagnaLongitude) / 30),
    lagnaDegree: norm(lagnaLongitude) % 30,
    signs: planetLongitudes.slice(0, 9).map((l) => Math.floor(norm(l) / 30)),
    degrees: planetLongitudes.slice(0, 9).map((l) => norm(l) % 30),
  };
}
