import { describe, expect, it } from "vitest";
import { kundaRectification } from "./kunda";

describe("Kunda Lagna rectification (matches D81_Trinal_Nakshatra.xlsx)", () => {
  const lagna = 150 + 27 + 25 / 60; // Virgo 27°25′
  const speedPerDay = 0.218696232694271 * 1440; // Delhi, from the workbook

  it("Kunda = Pisces 0°45′ in Purva Bhadrapada; trines Punarvasu / Vishakha", () => {
    const result = kundaRectification(lagna, lagna, speedPerDay);
    expect(result.kundaSign).toBe("Pisces");
    expect(result.kunda).toBeCloseTo(330.75, 6);
    expect(result.kundaNakshatra).toBe("Purva Bhadrapada");
    expect(result.trines.map((trine) => trine.nakshatra)).toEqual(["Punarvasu", "Vishakha"]);
  });

  it("target natal Asc nakshatra (Chitra): back 24°05′ → 17.84′ Lagna → −1 min 22 s", () => {
    const result = kundaRectification(lagna, lagna, speedPerDay);
    expect(result.matches).toBe(false);
    expect(result.targetGroup).toEqual(["Mrigashira", "Chitra", "Dhanishta"]);
    expect(result.back!.kundaArc).toBeCloseTo(24 + 5 / 60, 4);
    expect(result.back!.lagnaArc * 60).toBeCloseTo(17.84, 2);
    expect(result.back!.minutes! * 60).toBeCloseTo(-81.6, 0);
    expect(result.back!.lands).toBe("Dhanishta");
    expect(result.forward!.minutes! * 60).toBeCloseTo(279.7, 0);
    expect(result.forward!.lands).toBe("Mrigashira");
  });
});
