import { describe, expect, it } from "vitest";
import {
  angularDistance,
  crossRingAspects,
  filterResidentialBodies,
  getMultiWheelGeometry,
  getPlacidusRingGeometry,
  grahaDrishtiDistances,
  PLACIDUS_RING_COLORS,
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
    for (let index = 0; index < placed.length; index += 1) {
      expect(angularDistance(placed[index], placed[(index + 1) % placed.length])).toBeGreaterThanOrEqual(5.5 - 1e-6);
    }
  });

  it("uses the requested Placidus ring order and expands natal when progression is hidden", () => {
    const tri = getPlacidusRingGeometry({ natal: true, progressed: true, transit: true });
    expect(tri.core).toEqual([0, 120]);
    expect(tri.natal).toEqual([120, 220]);
    expect(tri.progressed).toEqual([220, 310]);
    expect(tri.zodiac).toEqual([310, 370]);
    expect(tri.transit).toEqual([370, 470]);
    expect(tri.angles).toEqual([470, 500]);

    const bi = getPlacidusRingGeometry({ natal: true, progressed: false, transit: true });
    expect(bi.natal).toEqual([140, 320]);
    expect(bi.progressed).toBeNull();
  });

  it("keeps the Placidus ring palette consistent", () => {
    expect(PLACIDUS_RING_COLORS).toEqual({
      natal: "#111827",
      progressed: "#dc2626",
      transit: "#7c3aed",
    });
  });

  it("spreads clustered transit longitudes across the wrap without overlaps", () => {
    const placed = spreadRingDegrees([359, 0, 1, 1.5], 10);
    const sorted = placed.slice().sort((left, right) => left - right);
    for (let index = 0; index < sorted.length; index += 1) {
      const next = sorted[(index + 1) % sorted.length];
      expect(angularDistance(sorted[index], next)).toBeGreaterThanOrEqual(10 - 1e-6);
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
