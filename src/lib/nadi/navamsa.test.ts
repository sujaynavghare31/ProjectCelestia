import { describe, expect, it } from "vitest";
import { amshaOf, countNavamsa, nadiamsaName, nadiamsaNeighbours, nadiamsaOf, navamsaInfo, navamsaNumber } from "./navamsa";

const longitude = (sign: number, degree: number, minutes = 0) => sign * 30 + degree + minutes / 60;

describe("108-navamsa counting (matches Navamsa_108_Count.xlsx)", () => {
  it("Moon Taurus 3°52′ is navamsa 11 and the counts land on 46, 74, 82, 106", () => {
    const start = navamsaNumber(longitude(1, 3, 52));
    expect(start).toBe(11);
    expect([36, 64, 72, 96].map((count) => countNavamsa(start, count))).toEqual([46, 74, 82, 106]);
  });

  it("21 + 96 − 1 = 116 → 8 → Aries 23°20′–26°40′", () => {
    const info = navamsaInfo(countNavamsa(21, 96));
    expect(info.number).toBe(8);
    expect(info.sign).toBe(0);
    expect(info.fromDegree).toBeCloseTo(23 + 1 / 3, 6);
    expect(info.nakshatra).toBe("Bharani");
    expect(info.pada).toBe(4);
  });

  it("amsha counts from the D1 sign to the D9 sign", () => {
    expect(amshaOf(longitude(0, 15)).amsha).toBe("Putramsha"); // Aries → Leo
    expect(amshaOf(longitude(1, 3, 52)).amsha).toBe("Karmamsha"); // Taurus → Aquarius
    expect(amshaOf(longitude(5, 27, 25)).amsha).toBe("Lagnamsha"); // Virgo → Virgo (vargottama)
    expect(navamsaInfo(106).amsha).toBe("Labhamsha"); // Pisces → Capricorn
  });
});

describe("Chandra Kala Nadi nadiamsa (matches Chandra_Kala_Nadi_Nadiamsa.xlsx)", () => {
  const lagna = longitude(5, 27, 25); // Virgo 27°25′

  it("default method gives 138 · Kandalaa; dual-from-middle gives 63", () => {
    const result = nadiamsaOf(lagna, "fixed-reverse");
    expect(result.part).toBe(138);
    expect(result.number).toBe(138);
    expect(nadiamsaName(138)).toBe("Kandalaa");
    expect(nadiamsaOf(lagna, "dual-middle").number).toBe(63);
  });

  it("fixed signs count in reverse", () => {
    expect(nadiamsaOf(longitude(1, 0, 5), "fixed-reverse").number).toBe(150);
  });

  it("neighbours give the clock shift to the middle of each nadiamsa", () => {
    const ascendantSpeedDegPerDay = 0.218696 * 1440; // Delhi example from the workbook
    const rows = nadiamsaNeighbours(lagna, ascendantSpeedDegPerDay, "fixed-reverse");
    expect(rows.map((row) => row.number)).toEqual([135, 136, 137, 138, 139, 140, 141]);
    const minus1 = rows.find((row) => row.step === -1)!;
    expect(minus1.minutesShift! * 60).toBeCloseTo(-32, 0); // − 0 min 32 s
    const plus1 = rows.find((row) => row.step === 1)!;
    expect(plus1.minutesShift! * 60).toBeCloseTo(78, 0); // + 1 min 18 s
  });
});
