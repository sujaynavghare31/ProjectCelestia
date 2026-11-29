import { describe, expect, it } from "vitest";
import { jamakkol } from "../jamakkol";
import { boxDegree, navamsaLongitude, navamsaSign, renderJamakkolChart, toNavamsaResult } from "../chartSvg";

// Saturday 07-Nov-2026 21:21 Mumbai (positions from the screenshot).
const base = () => jamakkol({
  date: "2026-11-07", time: "21:21:00", tz: 5.5, lat: 19.076, lon: 72.8777, place: "Mumbai",
  ascendant: 71 + 21 / 60, mc: 330.5, ayanamsa: 24.2,
  planets: { Sun: 201 + 2 / 60, Moon: 182 + 11 / 60, Mars: 117 + 41 / 60, Mercury: 194 + 13 / 60, Jupiter: 120 + 52 / 60, Venus: 179 + 28 / 60, Saturn: 344 + 40 / 60, Rahu: 302 + 20 / 60 },
  retrograde: { Mercury: true },
  upagrahas: [
    { name: "Yamaghantaka", short: "Yk", longitude: 47 + 10 / 60 }, { name: "Kala", short: "Kl", longitude: 214.2 }, { name: "Mrityu", short: "Mr", longitude: 260.5 },
    { name: "Ardhaprahara", short: "Ap", longitude: 290.1 }, { name: "Gulika", short: "Gu", longitude: 101.3 }, { name: "Mandi", short: "Md", longitude: 101 + 28 / 60 },
  ],
});

describe("Jamakkol D9 and degrees", () => {
  it("maps navamsa signs", () => {
    expect(navamsaSign(0)).toBe(0);
    expect(navamsaSign(10 / 3 + 1e-6)).toBe(1);
    expect(navamsaSign(30)).toBe(9);
    expect(navamsaSign(359.9)).toBe(11);
    expect(navamsaLongitude(147 + 41 / 60) % 30).toBeCloseTo(9.15, 2);
  });
  it("formats box degrees", () => {
    expect(boxDegree(117 + 41 / 60, "degmin")).toBe("27°41′");
    expect(boxDegree(117 + 41 / 60, "deg")).toBe("27°");
    expect(boxDegree(117.5, "none")).toBe("");
  });
  it("adds MC and draws all six upagrahas with degrees", () => {
    const r = base();
    expect(r.mc?.signIndex).toBe(11);
    const svg = renderJamakkolChart(r);
    for (const abbr of ["Yk", "Kl", "Mr", "Ap", "Gu", "Md"]) expect(svg).toMatch(new RegExp(`>${abbr} \\d+°\\d{2}′`));
    expect(svg).toContain("MA 27°41′");
    expect(svg).toContain("(ME) 14°13′");
    expect(svg).toContain("ASC 11°21′");
  });
  it("degreeFormat none keeps labels without degrees in the boxes", () => {
    const svg = renderJamakkolChart(base(), { degreeFormat: "none" });
    expect(svg).not.toMatch(/>MA \d+°/);
  });
  it("D9 moves every point and drops the jama ring", () => {
    const d9 = toNavamsaResult(base());
    expect(d9.jamaGrahas).toHaveLength(0);
    const mars = d9.gochara.find((p) => p.name === "Mars")!;
    expect(mars.signIndex).toBe(navamsaSign(117 + 41 / 60));
    const svg = renderJamakkolChart(base(), { varga: 9 });
    expect(svg).toContain("NAVAMSA");
    expect(svg).not.toContain("J.SU");
  });
});

import { renderJamakkolNorthChart } from "../chartSvg";
import { EXALT_SIGN, JAMA_NAMES, jamaGrahas } from "../../../../src/lib/jamakkol/jamaGrahas";
describe("North Indian D9 and exaltation", () => {
  it("draws a North Indian D9 with all points", () => {
    const svg = renderJamakkolNorthChart(base(), { varga: 9 });
    expect(svg).toContain("North Indian");
    for (const s of ["SU", "MO", "MA", "Yk", "Md", "ASC", "UD"]) expect(svg).toMatch(new RegExp(`>\\(?${s}\\)? \\d+°`));
  });
  it("uses Vedic exaltation signs", () => {
    const expected: Record<string, number> = { Sun: 0, Mars: 9, Jupiter: 3, Mercury: 5, Venus: 11, Saturn: 6, Moon: 1, Snake: 1 };
    JAMA_NAMES.forEach((n, k) => expect(EXALT_SIGN[k]).toBe(expected[n]));
    // Saturn is no longer marked exalted in Pisces (the reported case).
    const g = jamaGrahas("2026-11-29", "22:22:33").grahas.find((x) => x.name === "Saturn")!;
    expect(g.exalted).toBe(g.signIndex === 6);
  });
});
