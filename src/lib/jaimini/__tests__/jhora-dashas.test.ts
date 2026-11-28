import { describe, expect, it } from "vitest";
import gold from "./jhora-golden.json";
import { brahmaDashaJh, charaKnRaoJh, charaParasharaJh, drigJh, mandookaJh, navamsaJh, shoolaJh, sthiraJh, trikonaJh, type JhChart } from "../jhora";

type Gold = { pp: [string, number, number][] } & Record<string, unknown>;
const chartOf = (g: Gold): JhChart => ({ lagna: g.pp[0][1], lagnaDegree: g.pp[0][2], signs: g.pp.slice(1).map((r) => r[1]), degrees: g.pp.slice(1).map((r) => r[2]) });
const fns = { charaKN: charaKnRaoJh, charaPVN: charaParasharaJh, sthira: sthiraJh, shoola: shoolaJh, navamsa: navamsaJh, brahma: brahmaDashaJh, mandooka: mandookaJh, trikona: trikonaJh, drig: drigJh };

describe("Jaimini dashas match Jagannatha Hora (PyJHora) on 8 charts", () => {
  for (const [name, fn] of Object.entries(fns)) {
    it(name, () => {
      for (const g of gold as unknown as Gold[]) {
        // PyJHora's Brahma dasha returns −1 where the inclusive count is 12 (modulo quirk); the classical value is 11.
        const expected = (g[name] as [number, number][]).map(([s, y]) => `${s}:${name === "brahma" && y < 0 ? y + 12 : y}`);
        const periods = fn(chartOf(g)).periods.slice(0, expected.length);
        expect(periods.map((p) => `${p.sign}:${p.years}`)).toEqual(expected);
      }
    });
  }
});
