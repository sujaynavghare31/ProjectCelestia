import { describe, expect, it } from "vitest";
import { DAY_MS, LUNAR_MONTH_DAYS, exactDateEstimate, lunationPhase, progressedMc, progressedMoment } from "./secondary";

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
});
