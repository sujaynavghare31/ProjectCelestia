import { describe, expect, it } from "vitest";
import { lunarMansion } from "../lunarMansions";
import { nearestStar } from "../fixedStarEngine";

describe("lunar mansions", () => {
  it("maps longitudes to the 28 mansions", () => {
    expect(lunarMansion(0).name).toBe("Al Sharatain");
    expect(lunarMansion(12 + 51 / 60).name).toBe("Al Sharatain");
    expect(lunarMansion(12 + 52 / 60).name).toBe("Al Butain");
    expect(lunarMansion(359.9).name).toBe("Batn al Hut");
    expect(lunarMansion(359.9).number).toBe(28);
  });
  it("finds the nearest star", () => {
    const n = nearestStar(150.2, [{ name: "Regulus", longitude: 149.62, latitude: 0.4, magnitude: 1.4 }, { name: "Spica", longitude: 203.6, latitude: -2, magnitude: 1 }]);
    expect(n?.star.name).toBe("Regulus");
    expect(n?.distance).toBeCloseTo(0.58, 2);
  });
});
