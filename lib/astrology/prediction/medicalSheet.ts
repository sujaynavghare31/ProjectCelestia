// A small in-memory copy of the "Calc" sheet of Medical_Astrology_Disease_Combinations.xlsx, so the
// workbook's rules (translated in medicalRules.generated.ts) run on a live chart.
import { DISEASE_REFERENCE, MEDICAL_RULES } from "./medicalRules.generated";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const RULER = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
export const SHEET_BODIES = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "Rahu", "Ketu", "Asc", "MC"];
const COLS = "BCDEFGHIJKLMNO".split("");
const norm = (x: number) => ((x % 360) + 360) % 360;

type Cell = string | number | boolean | null;
type Range = { cells: string[][] };
export type SheetFns = {
  c: (addr: string) => Cell;
  r: (range: string) => Range;
  eq: (a: unknown, b: unknown) => boolean;
  truthy: (v: unknown) => boolean;
  iferror: <T>(f: () => T, fallback: T) => T;
  index: (range: Range, row: unknown, col?: unknown) => Cell;
  match: (value: unknown, range: Range, mode?: unknown) => number;
};

function colIndex(col: string) { return col.split("").reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0); }
function colName(n: number) { let s = ""; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

/** Positions: longitude per body name (Sun … Rahu, optional Ketu), cusps 1–12 (or [] for whole sign from `asc`). */
export function buildSheet(positions: Record<string, number>, cusps: number[], orb = 8): SheetFns {
  const cells = new Map<string, Cell>();
  const asc = cusps.length === 12 ? cusps[0] : positions.Asc;
  const mc = cusps.length === 12 ? cusps[9] : positions.MC;
  const lon: Record<string, number | undefined> = { ...positions, Ketu: positions.Ketu ?? (positions.Rahu === undefined ? undefined : norm(positions.Rahu + 180)), Asc: asc, MC: mc };
  const house = (l: number) => {
    if (cusps.length === 12) {
      let best = 0, bestD = 999;
      cusps.forEach((c, i) => { const d = norm(l - c); if (d < bestD) { bestD = d; best = i + 1; } });
      return best;
    }
    return ((Math.floor(l / 30) - Math.floor(asc / 30) + 12) % 12) + 1;
  };
  SHEET_BODIES.forEach((name, i) => {
    const row = i + 2;
    const l = lon[name];
    cells.set(`A${row}`, name);
    cells.set(`B${row}`, l === undefined ? "" : SIGNS[Math.floor(norm(l) / 30)]);
    cells.set(`C${row}`, l === undefined ? "" : norm(l));
    cells.set(`D${row}`, l === undefined ? "" : house(norm(l)));
  });
  for (let h = 1; h <= 12; h += 1) {
    const row = 19 + h;
    const cl = cusps.length === 12 ? cusps[h - 1] : undefined;
    const sign = cl !== undefined ? Math.floor(norm(cl) / 30) : (Math.floor(asc / 30) + h - 1) % 12;
    cells.set(`A${row}`, h); cells.set(`B${row}`, SIGNS[sign]); cells.set(`C${row}`, cl ?? ""); cells.set(`D${row}`, RULER[sign]);
  }
  const aspect = (a?: number, b?: number) => {
    if (a === undefined || b === undefined) return "";
    const d = Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
    if (d <= orb) return "Conj";
    if (Math.abs(d - 180) <= orb) return "Opp";
    if (Math.abs(d - 90) <= orb) return "Square";
    if (Math.abs(d - 120) <= orb) return "Trine";
    if (Math.abs(d - 60) <= orb * 0.75) return "Sextile";
    return "";
  };
  SHEET_BODIES.forEach((rowName, i) => {
    cells.set(`A${37 + i}`, rowName); cells.set(`A${54 + i}`, rowName);
    SHEET_BODIES.forEach((colName_, j) => {
      const col = COLS[j];
      if (i === 0) { cells.set(`${col}36`, colName_); cells.set(`${col}53`, colName_); }
      const type = i === j ? "—" : aspect(lon[rowName], lon[colName_]);
      cells.set(`${col}${37 + i}`, type);
      cells.set(`${col}${54 + i}`, i === j ? 0 : ["Conj", "Square", "Opp"].includes(type) ? 1 : 0);
    });
  });
  const c = (addr: string) => cells.get(addr) ?? "";
  const r = (range: string): Range => {
    const [a, b] = range.split(":");
    const [, ca, ra] = a.match(/([A-Z]+)(\d+)/)!; const [, cb, rb] = b.match(/([A-Z]+)(\d+)/)!;
    const out: string[][] = [];
    for (let row = Number(ra); row <= Number(rb); row += 1) {
      const line: string[] = [];
      for (let col = colIndex(ca); col <= colIndex(cb); col += 1) line.push(`${colName(col)}${row}`);
      out.push(line);
    }
    return { cells: out };
  };
  const eq = (a: unknown, b: unknown) => (typeof a === "string" || typeof b === "string" ? String(a).toLowerCase() === String(b).toLowerCase() : Number(a) === Number(b));
  const truthy = (v: unknown) => v === true || (typeof v === "number" && v !== 0);
  const iferror = <T,>(f: () => T, fallback: T) => { try { return f(); } catch { return fallback; } };
  const flat = (range: Range) => range.cells.length === 1 ? range.cells[0] : range.cells.map((row) => row[0]);
  const match = (value: unknown, range: Range) => {
    const i = flat(range).findIndex((addr) => eq(c(addr), value));
    if (i < 0) throw new Error("#N/A");
    return i + 1;
  };
  const index = (range: Range, row: unknown, col?: unknown) => {
    const rr = Number(row), cc = col === undefined ? 1 : Number(col);
    const addr = range.cells.length === 1 && col === undefined ? range.cells[0][rr - 1] : range.cells[rr - 1]?.[cc - 1];
    if (!addr) throw new Error("#REF!");
    return c(addr);
  };
  return { c, r, eq, truthy, iferror, index, match };
}

export type DiseaseResult = { disease: string; present: number; tested: number; match: number; factors: string[]; reference?: (typeof DISEASE_REFERENCE)[number] };

/** Every disease in the workbook with the share of its traditional factors found in the chart (Results sheet). */
export function evaluateDiseases(positions: Record<string, number>, cusps: number[], orb = 8): DiseaseResult[] {
  const sheet = buildSheet(positions, cusps, orb);
  const by = new Map<string, DiseaseResult>();
  for (const rule of MEDICAL_RULES) {
    const row = by.get(rule.disease) ?? { disease: rule.disease, present: 0, tested: 0, match: 0, factors: [], reference: DISEASE_REFERENCE.find((d) => d.disease === rule.disease) };
    row.tested += 1;
    let ok = false;
    try { ok = rule.test(sheet); } catch { ok = false; }
    if (ok) { row.present += 1; row.factors.push(rule.factor); }
    by.set(rule.disease, row);
  }
  return [...by.values()].map((d) => ({ ...d, match: d.tested ? d.present / d.tested : 0 })).sort((a, b) => b.match - a.match || b.present - a.present);
}

export function ruleFlags(positions: Record<string, number>, cusps: number[], orb = 8) {
  const sheet = buildSheet(positions, cusps, orb);
  return MEDICAL_RULES.map((rule) => { try { return rule.test(sheet) ? 1 : 0; } catch { return 0; } });
}
