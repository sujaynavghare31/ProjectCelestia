// One-year (compressed) dashas for annual charts, as in Jagannatha Hora:
//  • Varsha Narayana — Narayana dasa from the Muntha (stronger of Muntha / its 7th) on the Varsha chart, 3 "days" per year (1 year = 360 units)
//  • Tithi Ashtottari — Ashtottari dasa from the tithi lord, 108 years compressed into one year
//  • Vimshottari (1 year) — Vimshottari from the Moon's nakshatra, 120 years compressed into one year
import { houseOwner, narayanaYears, strongerRasi, type JhChart } from "@/src/lib/jaimini/jhora";

export type AnnualPeriod = { lord: string; start: Date; end: Date; days: number };
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const norm = (x: number) => ((x % 360) + 360) % 360;
const DAY = 86400000;

const NARAYANA_NORMAL = [[0,1,2,3,4,5,6,7,8,9,10,11],[1,8,3,10,5,0,7,2,9,4,11,6],[2,10,6,5,1,9,8,4,0,11,7,3],[3,2,1,0,11,10,9,8,7,6,5,4],[4,9,2,7,0,5,10,3,8,1,6,11],[5,9,1,2,6,10,11,3,7,8,0,4],[6,7,8,9,10,11,0,1,2,3,4,5],[7,2,9,4,11,6,1,8,3,10,5,0],[8,4,0,11,7,3,2,10,6,5,1,9],[9,8,7,6,5,4,3,2,1,0,11,10],[10,3,8,1,6,11,4,9,2,7,0,5],[11,3,7,8,0,4,5,9,1,2,6,10]];
const NARAYANA_SATURN = Array.from({ length: 12 }, (_, s) => Array.from({ length: 12 }, (_, i) => (s + i) % 12));
const NARAYANA_KETU = [[0,11,10,9,8,7,6,5,4,3,2,1],[1,6,11,4,9,2,7,0,5,10,3,8],[2,6,10,11,3,7,8,0,4,5,9,1],[3,4,5,6,7,8,9,10,11,0,1,2],[4,11,6,1,8,3,10,5,0,7,2,9],[5,1,9,8,4,0,11,7,3,2,10,6],[6,5,4,3,2,1,0,11,10,9,8,7],[7,0,5,10,3,8,1,6,11,4,9,2],[8,0,4,5,9,1,2,6,10,11,3,7],[9,10,11,0,1,2,3,4,5,6,7,8],[10,5,0,7,2,9,4,11,6,1,8,3],[11,7,3,2,10,6,5,1,9,8,4,0]];

/** Varsha Narayana dasa for the year (cycle 1, then cycle 2 = 36 − cycle 1, cut at the year end). */
export function varshaNarayana(varsha: JhChart, munthaSign: number, start: Date, yearDays = 365.256364): AnnualPeriod[] {
  const seed = strongerRasi(varsha, munthaSign, munthaSign + 6);
  const progression = varsha.signs[8] === seed ? NARAYANA_KETU[seed] : varsha.signs[6] === seed ? NARAYANA_SATURN[seed] : NARAYANA_NORMAL[seed];
  const unit = yearDays / 360;
  const first = progression.map((sign) => ({ sign, units: narayanaYears(varsha, sign) * 3 }));
  const all = [...first, ...first.map((p) => ({ sign: p.sign, units: Math.max(0, 36 - p.units) }))];
  const yearEnd = start.getTime() + yearDays * DAY;
  const out: AnnualPeriod[] = [];
  let cursor = start.getTime();
  for (const p of all) {
    if (cursor >= yearEnd) break;
    const end = Math.min(yearEnd, cursor + p.units * unit * DAY);
    if (end - cursor > 3600000) out.push({ lord: SIGNS[p.sign], start: new Date(cursor), end: new Date(end), days: (end - cursor) / DAY });
    cursor = end;
  }
  void houseOwner;
  return out;
}

const ASHTOTTARI_ORDER = ["Sun", "Moon", "Mars", "Mercury", "Saturn", "Jupiter", "Rahu", "Venus"];
const ASHTOTTARI_YEARS: Record<string, number> = { Sun: 6, Moon: 15, Mars: 8, Mercury: 17, Saturn: 10, Jupiter: 19, Rahu: 12, Venus: 21 };
const ASHTOTTARI_TITHIS: Record<string, number[]> = {
  Sun: [1, 9, 16, 24], Moon: [2, 10, 17, 25], Mars: [3, 11, 18, 26], Mercury: [4, 12, 19, 27],
  Saturn: [7, 15, 22], Jupiter: [5, 13, 20, 28], Rahu: [8, 23, 30], Venus: [6, 14, 21, 29],
};

function compressed(order: string[], years: Record<string, number>, total: number, firstIndex: number, elapsedFraction: number, start: Date, yearDays: number): AnnualPeriod[] {
  const scale = yearDays / total; // days per dasa-year
  const out: AnnualPeriod[] = [];
  let cursor = start.getTime() - elapsedFraction * years[order[firstIndex]] * scale * DAY;
  const yearEnd = start.getTime() + yearDays * DAY;
  for (let step = 0; step <= order.length && cursor < yearEnd; step += 1) {
    const lord = order[(firstIndex + step) % order.length];
    const end = cursor + years[lord] * scale * DAY;
    const from = Math.max(cursor, start.getTime());
    const to = Math.min(end, yearEnd);
    if (to > from) out.push({ lord, start: new Date(from), end: new Date(to), days: (to - from) / DAY });
    cursor = end;
  }
  return out;
}

/** Tithi Ashtottari compressed into the year, from the tithi running at the return moment. */
export function tithiAshtottari(sunLongitude: number, moonLongitude: number, start: Date, yearDays = 365.256364) {
  const elongation = norm(moonLongitude - sunLongitude);
  const tithi = Math.floor(elongation / 12) + 1;
  const lord = ASHTOTTARI_ORDER.find((name) => ASHTOTTARI_TITHIS[name].includes(tithi)) ?? "Sun";
  return { tithi, periods: compressed(ASHTOTTARI_ORDER, ASHTOTTARI_YEARS, 108, ASHTOTTARI_ORDER.indexOf(lord), (elongation % 12) / 12, start, yearDays) };
}

const VIMSHOTTARI_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
const VIMSHOTTARI_YEARS: Record<string, number> = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };

/** Vimshottari compressed into the year, from the Moon's nakshatra at the return moment. */
export function vimshottariOneYear(moonLongitude: number, start: Date, yearDays = 365.256364) {
  const span = 360 / 27;
  const nak = Math.floor(norm(moonLongitude) / span);
  return compressed(VIMSHOTTARI_ORDER, VIMSHOTTARI_YEARS, 120, nak % 9, (norm(moonLongitude) % span) / span, start, yearDays);
}
