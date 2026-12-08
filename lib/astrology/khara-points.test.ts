import { describe, expect, it } from "vitest";
import { calculateKharaPoints } from "./khara-points";

describe("calculateKharaPoints", () => {
  it("counts the 64th Navamsha as fourth from D9 and the 22nd Drekkana as eighth from D3", () => {
    expect(calculateKharaPoints({ sign: 0, degree: 0 })).toEqual({
      navamsaSign: 0,
      sixtyFourthNavamsaSign: 3,
      drekkanaSign: 0,
      twentySecondDrekkanaSign: 7,
    });
  });

  it("uses the correct fixed-sign Navamsha and second Drekkana", () => {
    expect(calculateKharaPoints({ sign: 1, degree: 12 })).toEqual({
      navamsaSign: 0,
      sixtyFourthNavamsaSign: 3,
      drekkanaSign: 5,
      twentySecondDrekkanaSign: 0,
    });
  });

  it("wraps target signs across the end of the zodiac", () => {
    expect(calculateKharaPoints({ sign: 11, degree: 29.99 })).toEqual({
      navamsaSign: 11,
      sixtyFourthNavamsaSign: 2,
      drekkanaSign: 7,
      twentySecondDrekkanaSign: 2,
    });
  });

  it("returns Leo for Gemini 25°33′ Lagna (Taurus D9)", () => {
    expect(calculateKharaPoints({ sign: 2, degree: 25 + 33 / 60 })).toMatchObject({
      navamsaSign: 1,
      sixtyFourthNavamsaSign: 4,
    });
  });

  it("returns Pisces for Scorpio 17°43′ Moon (Sagittarius D9)", () => {
    expect(calculateKharaPoints({ sign: 7, degree: 17 + 43 / 60 })).toMatchObject({
      navamsaSign: 8,
      sixtyFourthNavamsaSign: 11,
    });
  });

  it("keeps the 22nd Drekkana results for Aquarius and Pisces D3", () => {
    expect(calculateKharaPoints({ sign: 10, degree: 5 }).twentySecondDrekkanaSign).toBe(5);
    expect(calculateKharaPoints({ sign: 11, degree: 5 }).twentySecondDrekkanaSign).toBe(6);
  });
});
