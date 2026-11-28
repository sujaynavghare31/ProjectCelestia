import { describe, expect, it } from "vitest";
import { ayuOfPair, buildPoints, houseOf, jaiminiLongevity, midpoint, solarArcHits } from "../engine";

describe("prediction engine", () => {
  it("midpoint takes the nearer arc", () => {
    expect(midpoint(350, 10)).toBeCloseTo(0);
    expect(midpoint(10, 50)).toBeCloseTo(30);
  });
  it("houseOf wraps cusps across 0°", () => {
    const cusps = Array.from({ length: 12 }, (_, i) => (340 + i * 30) % 360);
    expect(houseOf(345, cusps, 340)).toBe(1);
    expect(houseOf(5, cusps, 340)).toBe(1);
    expect(houseOf(15, cusps, 340)).toBe(2);
  });
  it("solar arc finds the conjunction at the right age", () => {
    const points = buildPoints([{ name: "Sun", longitude: 100 }, { name: "Venus", longitude: 120 }], 0, 270, []);
    const hits = solarArcHits(points, ["Sun"], ["Venus"], 0, 40, 1);
    expect(hits.find((h) => h.aspect === 0)?.age).toBeCloseTo(20);
  });
  it("Jaimini pairs", () => {
    expect(ayuOfPair(0, 3)).toBe("Deergha (long)");
    expect(ayuOfPair(1, 2)).toBe("Deergha (long)");
    expect(ayuOfPair(0, 1)).toBe("Madhya (middle)");
    expect(ayuOfPair(1, 4)).toBe("Alpa (short)");
    const r = jaiminiLongevity({ lagnaSign: 5, moonSign: 1, saturnSign: 7, horaLagnaSign: 5, planetSign: () => 0 });
    expect(r.pairs).toHaveLength(3);
  });
});
