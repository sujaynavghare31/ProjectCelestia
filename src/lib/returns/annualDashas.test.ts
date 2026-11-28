import { describe, expect, it } from "vitest";
import { tithiAshtottari, varshaNarayana, vimshottariOneYear } from "./annualDashas";

const start = new Date("2026-01-01T00:00:00Z");
const total = (rows: Array<{ days: number }>) => rows.reduce((sum, row) => sum + row.days, 0);

describe("one-year annual dashas", () => {
  it("Vimshottari (1 year) covers exactly one year and starts from the Moon's nakshatra lord", () => {
    const rows = vimshottariOneYear(10 + 1 / 3 * 0, start); // Ashwini → Ketu
    expect(rows[0].lord).toBe("Ketu");
    expect(total(rows)).toBeCloseTo(365.256364, 3);
  });
  it("Tithi Ashtottari starts from the tithi lord (Shukla Pratipada → Sun) and fills the year", () => {
    const result = tithiAshtottari(0, 6, start);
    expect(result.tithi).toBe(1);
    expect(result.periods[0].lord).toBe("Sun");
    expect(total(result.periods)).toBeCloseTo(365.256364, 3);
  });
  it("Varsha Narayana fills the year", () => {
    const chart = { lagna: 0, lagnaDegree: 5, signs: [0, 1, 2, 3, 4, 5, 6, 7, 1], degrees: [10, 10, 10, 10, 10, 10, 10, 10, 20] };
    const rows = varshaNarayana(chart, 0, start);
    expect(total(rows)).toBeCloseTo(365.256364, 3);
  });
});
