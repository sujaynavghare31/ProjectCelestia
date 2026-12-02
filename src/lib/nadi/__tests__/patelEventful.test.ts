import { describe, expect, it } from "vitest";
import { patelCalc, patelTimeline, type PatelBody } from "../patelEventful";

// Patel's Standard Horoscope — sample of Patel_Navamsa_Eventful_Years.xlsx (DOB 1985-06-09).
const dm = (sign: number, d: number, m: number) => sign * 30 + d + m / 60;
const LONS: Partial<Record<PatelBody, number>> = {
  Lagna: dm(5, 1, 13), Sun: dm(4, 19, 46), Moon: dm(1, 3, 53), Mars: dm(4, 3, 49), Mercury: dm(4, 5, 3),
  Jupiter: dm(9, 14, 40), Venus: dm(3, 16, 58), Saturn: dm(6, 29, 14), Rahu: dm(0, 17, 10), Gulika: dm(5, 9, 44),
};
// [navamsa, M1, M2, M3, M4, M5, M3 exact date] — values computed by the workbook's Calc sheet.
const GOLDEN: Record<string, [number, number | null, number | null, number, number, number | null, string]> = {
  Lagna: [46, null, null, 46, 18, 74, "2030-10-20"],
  Sun: [42, 5, 105, 42, 105, 78, "2027-05-14"],
  Moon: [11, 36, 74, 11, 53, null, "1995-08-07"],
  Mars: [38, 9, 101, 38, 104, 82, "2022-07-31"],
  Mercury: [38, 9, 101, 38, 104, 82, "2022-12-14"],
  Jupiter: [86, 69, 41, 86, 56, 34, "2070-11-02"],
  Venus: [33, 14, 96, 33, 54, 87, "2017-07-11"],
  Saturn: [63, 92, 18, 63, 84, 57, "2048-03-16"],
  Rahu: [6, 41, 69, 6, 33, 6, "1990-08-02"],
  Ketu: [60, 95, 15, 60, 27, 60, "2044-08-02"],
  Gulika: [48, 107, 3, 48, 39, 72, "2033-05-10"],
};

describe("Patel navamsa eventful years", () => {
  const rows = patelCalc(LONS, "1985-06-09");
  it("matches the workbook Calc sheet for every body and method", () => {
    expect(rows).toHaveLength(11);
    for (const r of rows) {
      const g = GOLDEN[r.body];
      expect([r.navamsa, r.m1, r.m2, r.m3, r.m4, r.m5, r.m3Date], r.body).toEqual(g);
    }
  });
  it("sorts the timeline like the workbook Timeline sheet", () => {
    const t = patelTimeline(rows, "1985-06-09");
    expect(t).toHaveLength(52);
    expect(t.slice(0, 7).map((e) => [e.year, e.body, e.method, e.hits])).toEqual([
      [3, "Gulika", "M2", 1], [5, "Sun", "M1", 1], [6, "Rahu", "M3", 2], [6, "Rahu", "M5", 2],
      [9, "Mars", "M1", 2], [9, "Mercury", "M1", 2], [11, "Moon", "M3", 1],
    ]);
    expect(t[0]).toMatchObject({ from: "1987-06-09", to: "1988-06-08", expected: "Difficult events", age: 2 });
    expect(t[5].expected).toBe("Good events");
    expect(t.at(-1)).toMatchObject({ year: 107, body: "Gulika", method: "M1", from: "2091-06-09", to: "2092-06-08" });
  });
});
