import { describe, expect, it } from "vitest";
import { chooseHyleg, moonAfflictions, vitalityJudgement } from "../hyleg";

// Equal 30° houses from 0° Aries.
const cusps = Array.from({ length: 12 }, (_, i) => i * 30);
const P = (o: Record<string, number>) => Object.entries(o).map(([name, longitude]) => ({ name, longitude }));

describe("Bonatti hyleg", () => {
  it("Sun in 1, 10, 11", () => {
    expect(chooseHyleg(5, 100, 0, cusps).hyleg).toBe("Sun");
    expect(chooseHyleg(275, 100, 0, cusps).hyleg).toBe("Sun");
    expect(chooseHyleg(305, 100, 0, cusps).hyleg).toBe("Sun");
  });
  it("Sun in 7, 8, 9 only in a masculine sign", () => {
    expect(chooseHyleg(185, 100, 0, cusps).hyleg).toBe("Sun"); // Libra
    expect(chooseHyleg(215, 100, 0, cusps).hyleg).toBe("Moon"); // Scorpio → Moon in 4 (100°)
  });
  it("Moon in 1, 4, 7, 10, or 2, 5, 8, 11 in a feminine sign", () => {
    expect(chooseHyleg(95, 190, 0, cusps).hyleg).toBe("Moon"); // Moon house 7
    expect(chooseHyleg(95, 45, 0, cusps).hyleg).toBe("Moon"); // Taurus, house 2
    expect(chooseHyleg(95, 75, 0, cusps).hyleg).not.toBe("Moon"); // Gemini, house 3
  });
  it("Ascendant for a waxing Moon, Fortune for a waning Moon", () => {
    expect(chooseHyleg(95, 75 + 360, 0, cusps)).toMatchObject({ hyleg: "Fortune", waxing: false });
    const wax = chooseHyleg(65, 140, 0, cusps); // Sun house 3, Moon Leo house 5 masculine → not Moon
    expect(wax).toMatchObject({ hyleg: "Ascendant", waxing: true });
    expect(chooseHyleg(95, 75, 10, cusps).longitude).toBeCloseTo(350);
  });
  it("6th/12th house at 25°+ counts (site rule)", () => {
    expect(chooseHyleg(150 + 26, 100, 0, cusps).hyleg).toBe("Sun");
  });
});

describe("vitality verdict", () => {
  it("strong chart", () => {
    const r = vitalityJudgement(P({ Sun: 280, Moon: 100, Mars: 130, Mercury: 290, Jupiter: 40, Venus: 120, Saturn: 70, Rahu: 160 }), 0, cusps);
    expect(r.choice.hyleg).toBe("Sun");
    expect(r.level).toBe("strong");
    expect(r.verdict).toMatch(/Strong vitality/);
  });
  it("weak chart needs care", () => {
    const r = vitalityJudgement(P({ Sun: 95, Moon: 75, Mars: 215, Mercury: 110, Jupiter: 160, Venus: 140, Saturn: 280, Rahu: 160 }), 10, cusps.map((c) => c + 10));
    expect(["moderate", "care"]).toContain(r.level);
  });
  it("Moon affliction detection", () => {
    expect(moonAfflictions(P({ Sun: 100, Moon: 5, Mars: 184, Saturn: 70 }))[0]).toMatch(/^Mars opposition/);
  });
});
