import { describe, expect, it } from "vitest";
import {
  angularDistance,
  crossRingAspects,
  filterResidentialBodies,
  getMultiWheelGeometry,
  grahaDrishtiDistances,
  presetRingVisibility,
  spreadRingDegrees,
} from "./multi-wheel";

describe("concentric multi-wheel geometry", () => {
  it("uses monotonically increasing, non-overlapping radial bands", () => {
    const single = getMultiWheelGeometry("single");
    const bi = getMultiWheelGeometry("bi");
    const tri = getMultiWheelGeometry("tri");
    for (const geometry of [single, bi, tri]) {
      const bounds = [geometry.core, geometry.ring1, geometry.ring2, geometry.ring3, geometry.zodiac, geometry.angles]
        .filter((bound): bound is [number, number] => Boolean(bound));
      for (let index = 1; index < bounds.length; index += 1) {
        expect(bounds[index][0]).toBeGreaterThanOrEqual(bounds[index - 1][1]);
      }
    }
  });

  it("spreads clustered glyphs independently with a minimum gap", () => {
    const placed = spreadRingDegrees([10, 10.5, 11, 11.5, 12], 5.5);
    for (let index = 1; index < placed.length; index += 1) {
      expect(angularDistance(placed[index], placed[index - 1])).toBeGreaterThanOrEqual(5.5);
    }
  });

  it("calculates cross-ring major aspects across the Aries/Pisces wrap", () => {
    const hits = crossRingAspects(
      [{ name: "Progressed Sun", longitude: 359 }],
      [{ name: "Natal Sun", longitude: 1 }, { name: "Natal Jupiter", longitude: 119 }],
    );
    expect(hits[0].fromName).toBe("Progressed Sun");
    expect(hits.some((hit) => hit.orb <= 8)).toBe(true);
  });

  it("filters Residential Strength to Core 9 unless optional points are enabled", () => {
    const names = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Gulika", "Part of Fortune", "Neptune"];
    expect(filterResidentialBodies(names)).not.toContain("Gulika");
    expect(filterResidentialBodies(names)).not.toContain("Part of Fortune");
    expect(filterResidentialBodies(names, true)).toContain("Gulika");
  });

  it("returns special Vedic drishti distances and preset ring visibility", () => {
    expect(grahaDrishtiDistances("Mars")).toEqual([4, 7, 8]);
    expect(grahaDrishtiDistances("Jupiter")).toEqual([5, 7, 9]);
    expect(grahaDrishtiDistances("Saturn")).toEqual([3, 7, 10]);
    expect(presetRingVisibility("tri")).toEqual({ natal: true, progressed: true, transit: true });
    expect(presetRingVisibility("natal")).toEqual({ natal: true, progressed: false, transit: false });
  });
});
