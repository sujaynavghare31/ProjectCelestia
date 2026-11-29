import { describe, expect, it } from "vitest";
import golden from "./medical-golden.json";
import { evaluateDiseases, ruleFlags } from "../medicalSheet";

describe("medical rules (Excel workbook)", () => {
  it("reproduces every rule flag of the workbook's sample chart", () => {
    const flags = ruleFlags(golden.planets as Record<string, number>, golden.cusps as number[], golden.orb);
    expect(flags).toEqual(golden.expected);
  });
  it("ranks diseases by match share", () => {
    const rows = evaluateDiseases(golden.planets as Record<string, number>, golden.cusps as number[], golden.orb);
    expect(rows).toHaveLength(37);
    expect(rows[0].match).toBeGreaterThanOrEqual(rows[1].match);
  });
});

import { mrityuBhaga } from "../mrityuBhaga";
describe("Mrityu Bhaga (Excel workbook sample)", () => {
  it("flags Rahu in and Ketu near, as in the workbook", () => {
    const S = (sign: number, d: number, m: number) => sign * 30 + d + m / 60;
    const rows = mrityuBhaga({ Lagna: S(8, 13, 56), Sun: S(2, 18, 48), Moon: S(8, 25, 40), Mars: S(4, 12, 47), Mercury: S(3, 4, 10), Jupiter: S(5, 12, 36), Venus: S(1, 4, 40), Saturn: S(10, 6, 5), Rahu: S(7, 21, 53), Ketu: S(1, 16, 53), Gulika: S(11, 29, 30) });
    expect(rows.filter((r) => r.status === "in").map((r) => r.name)).toEqual(["Rahu"]);
    expect(rows.filter((r) => r.status === "near").map((r) => r.name)).toEqual(["Ketu"]);
  });
});
