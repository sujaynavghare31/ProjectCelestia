import { describe, expect, it } from "vitest";
import { muddaDasha, muntha, sahams } from "./tajik";

describe("Tajik helpers", () => {
  it("Muntha advances one sign per completed year", () => {
    expect(muntha(5, 41, 9)).toEqual({ sign: 10, lord: "Saturn", house: 2 }); // Virgo + 41 → Aquarius
  });

  it("Mudda dasha covers one solar year and starts from the Vimshottari-style lord", () => {
    // Moon in Krittika (nakshatra 3), age 0 → (3 + 0 − 2) mod 9 = 1 → Sun
    const start = new Date("2026-01-01T00:00:00Z");
    const periods = muddaDasha(26.67 + 0.01, 0, start);
    expect(periods[0].lord).toBe("Sun");
    const total = periods.reduce((sum, period) => sum + period.days, 0);
    expect(total).toBeCloseTo(365.2425, 3);
  });

  it("Punya saham by day = Moon − Sun + Asc (with the 30° rule)", () => {
    const bodies = [{ name: "Sun", longitude: 100 }, { name: "Moon", longitude: 200 }];
    const punya = sahams(bodies, 150, true).find((row) => row.name === "Punya")!;
    expect(punya.longitude).toBeCloseTo(250, 6); // Asc 150 lies between Sun 100 and Moon 200 → no +30
    const outside = sahams(bodies, 20, true).find((row) => row.name === "Punya")!;
    expect(outside.longitude).toBeCloseTo(150, 6); // 200 − 100 + 20 + 30
  });
});
