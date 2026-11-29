import { describe, expect, it } from "vitest";
import { essentialDignity, essentialDignities, faceRuler, isDayChart, termRuler } from "./essentialDignities";

describe("Western essential dignities (Lilly scores)", () => {
  it("Sun in Leo by day is domicile + triplicity", () => {
    const row = essentialDignity("Sun", 120 + 5, true);
    expect(row.domicile).toBe(true);
    expect(row.triplicity).toBe(true);
    expect(row.score).toBeGreaterThanOrEqual(8);
  });

  it("Venus in Virgo is in fall; Mars in Libra in detriment", () => {
    expect(essentialDignity("Venus", 150 + 20, true).fall).toBe(true);
    expect(essentialDignity("Mars", 180 + 10, true).detriment).toBe(true);
  });

  it("Saturn in Libra 21° is exalted, and day triplicity ruler of air", () => {
    const row = essentialDignity("Saturn", 180 + 21, true);
    expect(row.exaltation).toBe(true);
    expect(row.triplicity).toBe(true);
    expect(row.score).toBe(7);
  });

  it("Egyptian terms and Chaldean faces", () => {
    expect(termRuler(0, 5)).toBe("Jupiter");
    expect(termRuler(0, 27)).toBe("Saturn");
    expect(termRuler(11, 13)).toBe("Jupiter");
    expect(faceRuler(0)).toBe("Mars");
    expect(faceRuler(10)).toBe("Sun");
    expect(faceRuler(350)).toBe("Mars"); // Pisces 3rd decan
  });

  it("peregrine planet scores −5", () => {
    // Mercury at Aries 25° by day: not ruler of anything there.
    const row = essentialDignity("Mercury", 25, true);
    expect(row.peregrine).toBe(true);
    expect(row.score).toBe(-5);
  });

  it("sect: Sun above the horizon is a day chart", () => {
    expect(isDayChart(270, 0)).toBe(true); // Sun on the MC side (house 10)
    expect(isDayChart(90, 0)).toBe(false); // Sun near the IC (house 4)
  });

  it("zodiac shift converts sidereal to tropical", () => {
    const sidereal = [{ name: "Sun", longitude: 139.75 }];
    const tropical = essentialDignities(sidereal, 150.66, 23.65).rows[0];
    expect(tropical.sign).toBe(5); // Sidereal Leo 19°45′ → tropical Virgo 13°24′
  });
});
