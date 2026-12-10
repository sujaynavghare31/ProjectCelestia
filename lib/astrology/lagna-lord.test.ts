import { describe, expect, it } from "vitest";
import { getLagnaLordFromLongitude } from "./lagna-lord";

describe("getLagnaLordFromLongitude", () => {
  it.each([
    { sign: "Aries", longitude: 15, lord: "Mars" },
    { sign: "Taurus", longitude: 45, lord: "Venus" },
    { sign: "Gemini", longitude: 75, lord: "Mercury" },
    { sign: "Cancer", longitude: 105, lord: "Moon" },
    { sign: "Leo", longitude: 135, lord: "Sun" },
    { sign: "Virgo", longitude: 165, lord: "Mercury" },
    { sign: "Libra", longitude: 195, lord: "Venus" },
    { sign: "Scorpio", longitude: 225, lord: "Mars" },
    { sign: "Sagittarius", longitude: 255, lord: "Jupiter" },
    { sign: "Capricorn", longitude: 285, lord: "Saturn" },
    { sign: "Aquarius", longitude: 315, lord: "Saturn" },
    { sign: "Pisces", longitude: 345, lord: "Jupiter" },
  ])("returns the Vedic lord for $sign", ({ longitude, lord }) => {
    expect(getLagnaLordFromLongitude(longitude)).toBe(lord);
  });

  it("uses the absolute longitude for the Leo ascendant regression case", () => {
    expect(getLagnaLordFromLongitude(120 + 8 + 39 / 60)).toBe("Sun");
  });

  it("normalizes longitudes outside one zodiac cycle", () => {
    expect(getLagnaLordFromLongitude(488.65)).toBe("Sun");
    expect(getLagnaLordFromLongitude(-231.35)).toBe("Sun");
  });

  it("returns null for a non-finite longitude", () => {
    expect(getLagnaLordFromLongitude(Number.NaN)).toBeNull();
  });
});
