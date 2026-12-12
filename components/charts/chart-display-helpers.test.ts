import { describe, expect, it } from "vitest";
import type { PlanetPosition } from "@/lib/kundali-types";
import { planetChartCombustMarker, planetChartLabelParts } from "./chart-display-helpers";

const mercury: PlanetPosition = {
  id: "mercury",
  name: "Mercury",
  symbol: "☿",
  longitude: 73.433,
  sign: 2,
  signName: "Gemini",
  degree: 13 + 26 / 60,
  speed: -0.5,
  motion: "R",
  declination: 0,
  nakshatra: 0,
  nakshatraName: "Mrigashira",
  pada: 1,
  nakshatraLord: "Mars",
  house: 1,
  dignity: "neutral",
};

describe("planet chart label parts", () => {
  it.each([
    ["en", "Me"],
    ["hi", "बुध"],
    ["mr", "बुध"],
  ] as const)("keeps localized code, degree, and retrograde separate for %s", (language, code) => {
    expect(planetChartLabelParts(mercury, language, false)).toEqual({
      code,
      degreeText: "13°26'",
      isRetrograde: true,
    });
  });

  it("includes a transit tag in the bold code part", () => {
    expect(planetChartLabelParts(mercury, "en", false, 13 + 26 / 60, "T ")).toMatchObject({
      code: "T Me",
      degreeText: "13°26'",
      isRetrograde: true,
    });
  });

  it("renders a subtle combustion marker without changing the base planet hover code", () => {
    expect(planetChartCombustMarker("Me", true)).toBe("Meᶜ");
    expect(planetChartCombustMarker("Me", false)).toBe("Me");
  });
});
