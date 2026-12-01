import { describe, expect, it } from "vitest";
import { navamsaInfo } from "@/src/lib/nadi/navamsa";
import { DASHA_ORDER } from "@/src/lib/kp/constants";
import {
  NAVAMSA_SPAN,
  createVimshottariSchedule,
  expandVimshottariPeriod,
  prashnaBhavaCusps,
  prashnaLagna,
  scorePrashna,
} from "./vedicHorary";

describe("Vedic horary Prashna Lagna", () => {
  it("maps the first and last pada numbers to their Navamsa starts", () => {
    expect(prashnaLagna(1)).toBe(0);
    expect(prashnaLagna(2)).toBe(NAVAMSA_SPAN);
    expect(prashnaLagna(108)).toBeCloseTo(356.6666666667);
    expect(navamsaInfo(1)).toMatchObject({ nakshatra: "Ashwini", pada: 1, d9Sign: 0 });
    expect(navamsaInfo(108)).toMatchObject({ nakshatra: "Revati", pada: 4, d9Sign: 11 });
    expect(() => prashnaLagna(0)).toThrow("Number must be 1–108");
    expect(() => prashnaLagna(109)).toThrow("Number must be 1–108");
  });

  it("scores the question houses and returns the matching verdict", () => {
    const planets = {
      Mars: 10,
      Venus: 60,
      Mercury: 70,
      Moon: 250,
      Sun: 130,
      Jupiter: 15,
      Saturn: 280,
      Rahu: 70,
      Ketu: 250,
    } as const;
    const result = scorePrashna(0, planets, {
      label: "Will I get a job?",
      cusp: 10,
      favourable: [2, 6, 10, 11],
      negative: [1, 5, 9, 12],
    });
    expect(result).toMatchObject({
      score: 5,
      verdict: "Favourable – the matter is likely",
      matterHouse: 10,
    });
    expect(result.factors.map(({ value }) => value)).toEqual([1, 1, 1, 1, 1, -1, 1]);
  });

  it("creates a 120-year cycle scaled to the selected span and anchors the first period to the Moon", () => {
    const moment = Date.UTC(2026, 0, 1);
    const schedule = createVimshottariSchedule(0, moment, 1, 5, moment);
    expect(schedule.periods[0].lords).toEqual(["Ketu"]);
    expect(schedule.periods[0].start).toBe(moment);
    expect(schedule.periods.reduce((sum, period) => sum + period.end - period.start, 0)).toBeCloseTo(schedule.yearMs * 120, 3);
    expect(schedule.periods[0].end - schedule.periods[0].start).toBeCloseTo(schedule.yearMs * 7);
    expect(schedule.questionPath).toEqual(["Ketu", "Ketu", "Ketu", "Ketu", "Ketu"]);

    const halfNakshatra = createVimshottariSchedule(6 + 2 / 3, moment, 1, 1, moment);
    expect(moment - halfNakshatra.periods[0].start).toBeCloseTo(halfNakshatra.yearMs * 7 / 2);
  });

  it("keeps all lazily generated dasha levels aligned and the first child on its parent lord", () => {
    const schedule = createVimshottariSchedule(17.25, Date.UTC(2026, 0, 1), 2.5, 6);
    const check = (period: (typeof schedule.periods)[number]) => {
      const children = expandVimshottariPeriod(period, 6);
      if (!children.length) return;
      expect(children[0].lords.at(-1)).toBe(period.lords.at(-1));
      expect(children.reduce((sum, child) => sum + child.end - child.start, 0)).toBeCloseTo(period.end - period.start, 3);
      children.forEach(check);
    };
    schedule.periods.forEach(check);
    expect(schedule.periods.map(({ lords }) => lords[0])).toEqual(DASHA_ORDER.slice(DASHA_ORDER.indexOf(schedule.periods[0].lords[0])).concat(DASHA_ORDER.slice(0, DASHA_ORDER.indexOf(schedule.periods[0].lords[0]))));
  });

  it("builds distinct PL bhava cusps with the first cusp fixed to the exact Prashna Lagna", () => {
    const lagna = prashnaLagna(35);
    const cusps = prashnaBhavaCusps(
      lagna,
      { date: "2026-01-01", time: "12:00:00", tzHours: 5.5, latitude: 19.076, longitude: 72.8777 },
      24,
      "pl",
    );
    expect(cusps[0]).toBe(lagna);
    expect(new Set(cusps).size).toBe(12);
    for (let index = 0; index < cusps.length; index += 1) {
      expect(((cusps[(index + 1) % 12] - cusps[index] + 360) % 360)).toBeGreaterThan(0);
    }
  });
});
