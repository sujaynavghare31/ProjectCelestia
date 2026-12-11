import { describe, expect, it } from "vitest";
import {
  buildSignConditionSummary,
  getSignConditionBadges,
  getWholeSignHouse,
} from "./planet-position-summary";

describe("planet position summary", () => {
  it("lists all Krishna Ashtami Dagdha Rashis even when unoccupied", () => {
    const summary = buildSignConditionSummary(23, 11, [4, 10], []);

    expect(summary.tithiName).toBe("Krishna Ashtami");
    expect(summary.dagdha).toEqual([
      { sign: 2, house: 4, planets: [] },
      { sign: 5, house: 7, planets: [] },
    ]);
    expect(summary.intercepted).toEqual([
      { sign: 4, house: 6, planets: [] },
      { sign: 10, house: 12, planets: [] },
    ]);
  });

  it("keeps Dagdha and intercepted badges independent for a shared sign", () => {
    expect(getSignConditionBadges(2, [2, 5], [2])).toEqual({ dagdha: true, intercepted: true });
  });

  it("calculates Pisces-reference Whole-Sign houses from sign longitudes", () => {
    const signIndex = (longitude: number) => Math.floor((((longitude % 360) + 360) % 360) / 30);
    const piscesLagna = signIndex(330 + 17 + 44 / 60);
    const saturnInPisces = signIndex(330 + 13 + 41 / 60);
    const jupiterInLeo = signIndex(120 + 2 + 34 / 60);
    const marsInLeo = signIndex(120 + 7 + 49 / 60);

    expect(getWholeSignHouse(saturnInPisces, piscesLagna)).toBe(1);
    expect(getWholeSignHouse(jupiterInLeo, piscesLagna)).toBe(6);
    expect(getWholeSignHouse(marsInLeo, piscesLagna)).toBe(6);
  });
});
