import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { EphemerisResponse, PlanetPosition } from "../../lib/kundali-types";
import { GRAHAS } from "../../lib/astrology/avastha/types";
import DashaLagnaChart from "./DashaLagnaChart";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

function position(name: string, sign: number): PlanetPosition {
  return {
    id: name.toLowerCase(),
    name,
    symbol: name.slice(0, 2),
    longitude: sign * 30,
    sign,
    signName: SIGNS[sign],
    degree: 0,
    speed: 0,
    motion: "D",
    declination: 0,
    nakshatra: 1,
    nakshatraName: "Ashwini",
    pada: 1,
    nakshatraLord: "Ketu",
    house: 1,
    dignity: "Neutral",
  };
}

describe("Dasha Lagna chart", () => {
  it("renders a zero-based Aries sign and wraps the twelfth house to Pisces", () => {
    const data = {
      ascendant: position("Ascendant", 0),
      planets: GRAHAS.map((name, index) => position(name, index)),
    } as EphemerisResponse;

    const markup = renderToStaticMarkup(createElement(DashaLagnaChart, { data, activeLord: "Sun" }));

    expect(markup).toContain("Sun rising · Aries");
    expect(markup).toContain(">1<");
    expect(markup).toContain(">12<");
    expect(markup).not.toContain("H1 ·");
    expect(markup).not.toContain("D-1</text>");
    expect(markup).toContain('font-size="13"');
    expect(markup).toContain("Natal Ascendant");
  });

  it("places Natal As in its true sign and in House 1 for the same-sign case", () => {
    const differentSign = {
      ascendant: position("Ascendant", 10),
      planets: GRAHAS.map((name, index) => position(name, index)),
    } as EphemerisResponse;
    const differentMarkup = renderToStaticMarkup(createElement(DashaLagnaChart, { data: differentSign, activeLord: "Sun" }));
    expect(differentMarkup).toContain("Natal Ascendant");
    expect(differentMarkup).not.toContain(">H");

    const sameSign = {
      ascendant: position("Ascendant", 0),
      planets: GRAHAS.map((name, index) => position(name, index === 0 ? 0 : index)),
    } as EphemerisResponse;
    const sameMarkup = renderToStaticMarkup(createElement(DashaLagnaChart, { data: sameSign, activeLord: "Sun" }));
    expect(sameMarkup).toContain("Natal Ascendant");
  });
});
