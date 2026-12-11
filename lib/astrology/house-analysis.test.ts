import { describe, expect, it } from "vitest";
import type { PlanetPosition } from "@/lib/kundali-types";
import { calculateHouseAspects, buildHouseAnalysisRows } from "./house-analysis";
import { grahaDrishtiDistances } from "./graha-drishti";
import { calculateKpDetails } from "./kp-calculations";

const names = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
const planets = names.map((name, index) => ({
  id: name.toLowerCase(),
  name,
  symbol: name.slice(0, 2),
  longitude: index * 30,
  sign: index,
  signName: "Aries",
  degree: 0,
  speed: 1,
  motion: "D" as const,
  declination: 0,
  nakshatra: 1,
  nakshatraName: "Ashwini",
  pada: 1,
  nakshatraLord: "Ketu",
  house: index + 1,
  dignity: "Neutral",
})) satisfies PlanetPosition[];

const ascendant = { ...planets[0], id: "ascendant", name: "Ascendant", sign: 0 };
const cusps = Array.from({ length: 12 }, (_, house) => ({
  house: house + 1,
  longitude: house * 30,
  sign: house,
  signName: "Aries",
}));
const chart = {
  ascendant,
  planets,
  bhavChalitPlanets: planets,
  houseCusps: cusps,
};

describe("house analysis", () => {
  it("builds twelve whole-sign rows, including empty houses with sign conditions", () => {
    const { rows } = buildHouseAnalysisRows({
      data: chart,
      referenceSign: 0,
      referenceHouse: 1,
      dagdhaSigns: [9],
      interceptedSigns: [10],
    });

    expect(rows.map(({ house }) => house)).toEqual(Array.from({ length: 12 }, (_, index) => index + 1));
    expect(rows[9]).toMatchObject({ sign: 9, dagdha: true, occupants: [] });
    expect(rows[10]).toMatchObject({ sign: 10, intercepted: true, occupants: [] });
  });

  it("uses Parashari aspects and inclusive sign distances", () => {
    expect(calculateHouseAspects(planets, 5).map(({ planet, distance }) => [planet.name, distance])).toContainEqual(["Mars", 4]);
    expect(calculateHouseAspects(planets, 8).map(({ planet, distance }) => [planet.name, distance])).toContainEqual(["Jupiter", 5]);
    expect(calculateHouseAspects(planets, 8).map(({ planet, distance }) => [planet.name, distance])).toContainEqual(["Saturn", 3]);
    expect(calculateHouseAspects(planets, 6).map(({ planet, distance }) => [planet.name, distance])).toContainEqual(["Sun", 7]);
    expect(grahaDrishtiDistances("Mars")).toEqual([4, 7, 8]);
    expect(grahaDrishtiDistances("Jupiter")).toEqual([5, 7, 9]);
    expect(grahaDrishtiDistances("Saturn")).toEqual([3, 7, 10]);
    for (const name of ["Sun", "Moon", "Mercury", "Venus"]) {
      expect(grahaDrishtiDistances(name)).toEqual([7]);
    }
    expect(grahaDrishtiDistances("Rahu", true)).toEqual([5, 7, 9]);
    expect(grahaDrishtiDistances("Ketu", true)).toEqual([5, 7, 9]);
  });

  it("maps house signs to their lords and reports the lord's whole-sign placement", () => {
    const { rows } = buildHouseAnalysisRows({
      data: chart,
      referenceSign: 0,
      referenceHouse: 1,
      dagdhaSigns: [],
      interceptedSigns: [],
    });

    expect(rows[4]).toMatchObject({ sign: 4, lord: "Sun", lordHouse: 1 });
    expect(rows[7]).toMatchObject({ sign: 7, lord: "Mars", lordHouse: 3 });
    expect(rows[10]).toMatchObject({ sign: 10, lord: "Saturn", lordHouse: 7 });
  });

  it("sums SAV to the traditional 337 bindus", () => {
    expect(buildHouseAnalysisRows({
      data: chart,
      referenceSign: 0,
      referenceHouse: 1,
      dagdhaSigns: [],
      interceptedSigns: [],
    }).savTotal).toBe(337);
  });

  it("returns valid KP star and sub lords at zodiac and nakshatra boundaries", () => {
    const valid = new Set(["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"]);
    for (const longitude of [0, 13 + 20 / 60, 359 + 59 / 60]) {
      const kp = calculateKpDetails(longitude);
      expect(valid.has(kp.starLord)).toBe(true);
      expect(valid.has(kp.subLord)).toBe(true);
    }
  });
});
