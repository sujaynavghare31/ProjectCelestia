import { describe, expect, it } from "vitest";
import { quadrantAnalysis } from "../quadrants";
import { possibility } from "../possibility";

const cusps = Array.from({ length: 12 }, (_, i) => i * 30);
const P = (o: Record<string, number>) => Object.entries(o).map(([name, longitude]) => ({ name, longitude }));

describe("quadrants and hemispheres", () => {
  it("counts eastern / southern emphasis", () => {
    const r = quadrantAnalysis(P({ Sun: 5, Moon: 35, Mercury: 65, Venus: 275, Mars: 305, Jupiter: 335, Saturn: 15, Uranus: 45, Neptune: 290, Pluto: 200 }), 0, cusps);
    expect(r.east).toHaveLength(9);
    expect(r.quadrants[0]).toEqual(["Sun", "Moon", "Mercury", "Saturn", "Uranus"]);
    expect(r.judgement[0]).toMatch(/Eastern hemisphere strong/);
  });
});

describe("marriage / children possibility", () => {
  it("benefics in the 7th and 5th give strong possibility", () => {
    const pl = P({ Sun: 10, Moon: 140, Mercury: 20, Venus: 185, Mars: 100, Jupiter: 190, Saturn: 300, Rahu: 50 });
    const m = possibility("marriage", pl, 0, cusps);
    expect(m.level).toBe("strong");
    expect(m.life?.headline).toMatch(/Married life/);
    const c = possibility("children", P({ Sun: 10, Moon: 125, Mercury: 20, Venus: 40, Mars: 70, Jupiter: 100, Saturn: 300, Rahu: 50 }), 0, cusps);
    expect(c.level).toBe("strong");
  });
});
