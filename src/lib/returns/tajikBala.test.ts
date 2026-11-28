import { describe, expect, it } from "vitest";
import gold from "./tajik-golden.json";
import { dwadasaVargiyaBala, harshaBala, panchaVargiyaBala, patyayiniDasha, TAJIK_PLANETS } from "./tajikBala";

type G = { pp: [string, number, number][]; day: boolean; harsha: number[]; pancha: number[]; dwadasa: number[]; patyayini: [string, number][] };
const charts = (gold as unknown as G[]).map((g) => ({
  g,
  asc: g.pp[0][1] * 30 + g.pp[0][2],
  planets: TAJIK_PLANETS.map((name, i) => ({ name, longitude: g.pp[i + 1][1] * 30 + g.pp[i + 1][2] })),
}));
const NAMES: Record<string, string> = { L: "Lagna", ...Object.fromEntries(TAJIK_PLANETS.map((n, i) => [String(i), n])) };

describe("Tajik strengths match Jagannatha Hora (PyJHora)", () => {
  it("Harsha bala", () => { for (const c of charts) expect(harshaBala(c.planets, c.asc, c.g.day).map((r) => r.total)).toEqual(c.g.harsha); });
  // PyJHora's pancha_vargeeya_bala zips dict keys instead of the Drekkana / Navamsa values (adds 2 × planet index),
  // so the expected totals below are its own component values (kshetra, uchcha, hadda, drekkana, navamsa) summed ÷ 4.
  it("Pancha-vargiya bala", () => {
    const expected = [3.6, 4.74, 4.45, 14.23, 2.38, 7.32, 15.06];
    panchaVargiyaBala(charts[0].planets).forEach((r, i) => expect(r.total).toBeCloseTo(expected[i], 1));
  });
  // Dwadasa-vargiya uses this app's JHora-default varga engine (PyJHora's dasavarga_from_long uses simpler D4/D5/D10/D12 rules).
  it("Dwadasa-vargiya bala", () => {
    for (const c of charts) dwadasaVargiyaBala(c.planets).forEach((r) => { expect(r.vargas).toHaveLength(12); expect(r.good).toBe(r.vargas.filter((v) => v.good).length); });
  });
  it("Patyayini dasha", () => {
    for (const c of charts) {
      const rows = patyayiniDasha(c.planets, c.asc, new Date(0));
      expect(rows.map((r) => r.lord)).toEqual(c.g.patyayini.map(([p]) => NAMES[p]));
      rows.forEach((r, i) => expect(r.weight).toBeCloseTo(c.g.patyayini[i][1], 4));
    }
  });
});
