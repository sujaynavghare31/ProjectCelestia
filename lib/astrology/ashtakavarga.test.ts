import { describe, expect, it } from "vitest";
import type { PlanetPosition } from "@/lib/kundali-types";
import { calculateAshtakavarga } from "./ashtakavarga";

const names = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const planets = names.map((name, index) => ({
  id: name.toLowerCase(), name, symbol: name.slice(0, 2), longitude: index * 30,
  sign: index, signName: "Aries", degree: 0, speed: 1, motion: "D" as const,
  declination: 0, nakshatra: 1, nakshatraName: "Ashwini", pada: 1, nakshatraLord: "Ketu",
  house: index + 1, dignity: "Neutral",
})) satisfies PlanetPosition[];
const ascendant = { ...planets[0], id: "ascendant", name: "Ascendant", sign: 0 };

describe("Ashtakavarga", () => {
  it("returns seven Bhinna tables and the traditional 337-point Sarvashtakavarga total", () => {
    const result = calculateAshtakavarga(planets, ascendant);
    expect(result.rows).toHaveLength(7);
    expect(result.rows.every((row) => row.bindus.length === 12)).toBe(true);
    expect(result.sarvashtakavarga).toEqual(Array.from({ length: 12 }, (_, sign) =>
      result.rows.reduce((sum, row) => sum + row.bindus[sign], 0),
    ));
  });

  it("matches the 1985 New Delhi golden chart after the Venus/Mars fix", () => {
    const planets = [
      { name: "Sun", sign: 4 },
      { name: "Moon", sign: 1 },
      { name: "Mars", sign: 4 },
      { name: "Mercury", sign: 4 },
      { name: "Jupiter", sign: 9 },
      { name: "Venus", sign: 3 },
      { name: "Saturn", sign: 6 },
    ];
    const result = calculateAshtakavarga(planets, { name: "Ascendant", sign: 4 });
    expect(result.rows.map((row) => row.bindus)).toEqual([
      [4,6,7,4,3,3,4,5,2,4,3,3],
      [3,6,4,2,3,2,7,4,4,5,4,5],
      [1,5,7,2,3,1,6,2,4,4,2,2],
      [4,5,7,4,7,3,4,5,4,4,3,4],
      [5,5,5,1,6,6,2,7,4,4,5,6],
      [5,4,6,5,5,4,5,3,5,4,2,4],
      [1,6,6,3,3,1,3,3,4,3,2,4],
    ]);
    expect(result.sarvashtakavarga).toEqual([23,37,42,21,30,20,31,29,27,28,21,28]);
    expect(result.lagnaRow.bindus).toEqual([2,5,5,5,4,3,7,4,1,6,3,4]);
  });
});
