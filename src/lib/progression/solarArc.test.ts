import { describe, expect, it } from "vitest";
import { ageInYears, directChart, directPosition, directedHits } from "./solarArc";

const pos = (longitude: number) => ({ longitude, sign: Math.floor(longitude / 30), signName: "", degree: longitude % 30, nakshatra: 1, nakshatraName: "", pada: 1, nakshatraLord: "" });

describe("solar arc", () => {
  it("moves a point 1° per year and recomputes sign and nakshatra", () => {
    const d = directPosition(pos(355), 10);
    expect(d.longitude).toBeCloseTo(5);
    expect(d.sign).toBe(0);
    expect(d.signName).toBe("Aries");
    expect(d.nakshatraName).toBe("Ashwini");
    expect(d.pada).toBe(2);
  });
  it("directs the whole chart including cusps", () => {
    const c = directChart({ ascendant: pos(100), planets: [pos(10), pos(200)], points: [], houseCusps: [{ longitude: 100, sign: 3, signName: "Cancer" }] }, 25);
    expect(c.ascendant.longitude).toBeCloseTo(125);
    expect(c.planets.map((p) => p.sign)).toEqual([1, 7]);
    expect(c.houseCusps[0]).toMatchObject({ sign: 4, signName: "Leo" });
  });
  it("finds directed-to-natal aspects within 1°", () => {
    const hits = directedHits([{ name: "Sun", longitude: 10 }, { name: "Mars", longitude: 100.5 }], 30);
    expect(hits[0]).toMatchObject({ directed: "Sun", natal: "Mars", aspect: "sextile" });
  });
  it("computes age", () => {
    expect(ageInYears("2000-01-01", "2010-01-01")).toBeCloseTo(10, 2);
  });
});
