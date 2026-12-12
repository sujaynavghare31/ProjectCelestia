import { describe, expect, it } from "vitest";
import { DAY_MS, LUNAR_MONTH_DAYS, exactDateEstimate, lunationPhase, normalizeProgressionOrb, progressedCusps, progressedMc, progressedMoment } from "./secondary";

describe("secondary progression", () => {
  it("adds one ephemeris day per year", () => {
    const birth = Date.UTC(1990, 0, 1);
    const result = progressedMoment(birth, birth + 30 * 365.2422 * DAY_MS);
    expect(Math.abs(result.progressedUtcMs - (birth + 30 * DAY_MS))).toBeLessThan(1000);
  });
  it("supports minor and tertiary lunar progressions", () => {
    const birth = Date.UTC(1990, 0, 1);
    const minor = progressedMoment(birth, birth + 365.2422 * DAY_MS, "minor");
    expect(Math.abs(minor.progressedUtcMs - (birth + LUNAR_MONTH_DAYS * DAY_MS))).toBeLessThan(1000);
    const tertiary = progressedMoment(birth, birth + LUNAR_MONTH_DAYS * DAY_MS, "tertiary");
    expect(Math.abs(tertiary.progressedUtcMs - (birth + DAY_MS))).toBeLessThan(1000);
  });
  it("calculates lunation phase names", () => {
    expect(lunationPhase(100, 10)).toEqual(expect.objectContaining({ angle: 90, index: 2, name: "First Quarter" }));
    expect(lunationPhase(5, 350)).toEqual(expect.objectContaining({ angle: 15, index: 0, name: "New" }));
  });
  it("uses lunar-month real time for tertiary exact dates", () => {
    const from = Date.UTC(2026, 0, 1);
    const exact = exactDateEstimate(1, 1, from, "tertiary");
    expect(exact).not.toBeNull();
    expect(Math.abs(exact! - (from + LUNAR_MONTH_DAYS * DAY_MS))).toBeLessThan(1000);
  });
  it("calculates solar arc and wrap-around", () => {
    expect(progressedMc(100, 10, 40, 30, "solarArc")).toBeCloseTo(130);
    expect(progressedMc(350, 10, 40, 30, "solarArc")).toBeCloseTo(20);
  });
  it("calculates Naibod arc", () => {
    expect(progressedMc(100, 10, 40, 10, "naibod")).toBeCloseTo(109.8564);
    expect(progressedMc(100, 10, 40, 1, "naibod", "tertiary")).toBeCloseTo(113.18, 1);
  });
  it("estimates exact dates only for applying motion", () => {
    const from = Date.UTC(2026, 0, 1);
    expect(exactDateEstimate(0.5, 1, from)).not.toBeNull();
    expect(exactDateEstimate(0.5, -1, from)).toBeNull();
  });

  it("calculates 12 progressed cusps and equal-house cusps", () => {
    const cusps = progressedCusps(350, 10, 28.6, 23.44, "placidus");
    expect(cusps).toHaveLength(12);
    expect(cusps[9]).toBeCloseTo(10, 1);
    for (let index = 0; index < 6; index += 1) {
      const difference = ((cusps[index + 6] - cusps[index] + 360) % 360);
      expect(Math.abs(difference - 180)).toBeLessThan(0.001);
    }
    const equal = progressedCusps(350, 100, 28.6, 23.44, "equal");
    expect(equal).toHaveLength(12);
    expect(equal[0]).toBe(350);
    for (let index = 1; index < 12; index += 1) {
      expect(Math.abs(((equal[index] - equal[index - 1] + 360) % 360) - 30)).toBeLessThan(0.001);
    }
  });

  it("uses the progressed angular cusps for Sripati and Placidus geometry for KP", () => {
    const placidus = progressedCusps(350, 260, 28.6, 23.44, "placidus");
    const kp = progressedCusps(350, 260, 28.6, 23.44, "kp");
    const sripati = progressedCusps(350, 260, 28.6, 23.44, "sripati");

    expect(kp).toEqual(placidus);
    expect(sripati).toHaveLength(12);
    expect(sripati[0]).toBeCloseTo(335, 8);
  });

  it("normalizes progression orb to 0.5-degree steps", () => {
    expect(normalizeProgressionOrb(1)).toBe(1);
    expect(normalizeProgressionOrb(1.3)).toBe(1.5);
    expect(normalizeProgressionOrb(4.9)).toBe(5);
  });
});
