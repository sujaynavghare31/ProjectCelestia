import { describe, expect, it } from "vitest";
import { judgeSlot, MUHURAT_ACTIVITIES } from "./rules";

const marriage = MUHURAT_ACTIVITIES.find((a) => a.key === "marriage")!;
const base = { weekday: 4, tithi: 7, nakshatra: 4, yoga: 4, karanaIsVishti: false, lagnaSign: 1, inBadPeriod: null, inAbhijit: false, horaLord: "Jupiter", venusCombust: false, jupiterCombust: false, moonSign: 1 };

describe("muhurta rules", () => {
  it("Thursday, Shukla Saptami, Rohini, Saubhagya yoga, fixed lagna is a good marriage muhurta", () => {
    const v = judgeSlot(marriage, base);
    expect(v.ok).toBe(true);
    expect(v.score).toBeGreaterThan(80);
  });
  it("Rahu Kalam, Bhadra, Rikta tithi and a bad nakshatra are rejected", () => {
    expect(judgeSlot(marriage, { ...base, inBadPeriod: "Rahu Kalam" }).ok).toBe(false);
    expect(judgeSlot(marriage, { ...base, karanaIsVishti: true }).ok).toBe(false);
    expect(judgeSlot(marriage, { ...base, tithi: 9 }).ok).toBe(false);
    expect(judgeSlot(marriage, { ...base, nakshatra: 2 }).bad.join()).toContain("Bharani");
    expect(judgeSlot(marriage, { ...base, venusCombust: true }).ok).toBe(false);
  });
  it("travel checks Disha Shool", () => {
    const travel = MUHURAT_ACTIVITIES.find((a) => a.key === "travel")!;
    expect(judgeSlot(travel, { ...base, weekday: 1, nakshatra: 8 }, { direction: "east" }).bad.join()).toContain("Disha Shool");
  });
});
