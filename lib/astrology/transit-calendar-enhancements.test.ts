import { describe, expect, it } from "vitest";
import swe from "swisseph";
import {
  createTransitCalendarCacheKey,
  makeCalculator,
  type TransitCalendarInput,
} from "@/app/api/transit-calendar/route";
import {
  createTransitCalendarUrl,
  DEFAULT_TRANSIT_CALENDAR_SETTINGS,
  getTransitSnapshotDate,
} from "./transit-calendar-client";
import {
  formatNatalActivation,
  shouldShowTransitEvent,
  shouldShowTransitPeriod,
  shouldShowTransitPlanet,
} from "./transit-calendar-filters";

describe("transit calendar custom settings", () => {
  it("defaults the independent calendar controls to Lahiri, Nirayana and True Node", () => {
    expect(DEFAULT_TRANSIT_CALENDAR_SETTINGS).toEqual({
      ayanamsa: "lahiri",
      zodiacMode: "sidereal",
      nodeType: "true",
    });
  });

  it("creates distinct canonical GET requests when ayanamsa, offset or node changes", () => {
    const base = {
      ...DEFAULT_TRANSIT_CALENDAR_SETTINGS,
      customAyanamsaDegrees: 24.24,
    };
    const lahiri = createTransitCalendarUrl(2026, base, "2026-12-12");
    const raman = createTransitCalendarUrl(2026, { ...base, ayanamsa: "raman" }, "2026-12-12");
    const custom = createTransitCalendarUrl(2026, { ...base, ayanamsa: "custom" }, "2026-12-12");
    const shiftedCustom = createTransitCalendarUrl(2026, {
      ...base,
      ayanamsa: "custom",
      customAyanamsaDegrees: 24.25,
    }, "2026-12-12");
    const meanNode = createTransitCalendarUrl(2026, { ...base, nodeType: "mean" }, "2026-12-12");

    expect(lahiri).not.toBe(raman);
    expect(custom).toContain("customAyanamsa=24.2400");
    expect(custom).not.toBe(shiftedCustom);
    expect(meanNode).not.toBe(lahiri);
  });

  it("uses today's date for the current year and clear reference dates for other years", () => {
    const now = new Date(2026, 11, 12, 12);
    expect(getTransitSnapshotDate(2026, now)).toBe("2026-12-12");
    expect(getTransitSnapshotDate(2025, now)).toBe("2025-07-01");
    expect(getTransitSnapshotDate(2027, now)).toBe("2027-12-31");
  });

  it("canonicalizes equivalent custom values into the same server cache key", () => {
    const input: TransitCalendarInput = {
      year: 2026,
      zodiacMode: "sidereal",
      ayanamsa: "custom",
      customAyanamsaDegrees: 24.24004,
      nodeType: "true",
      snapshotDate: "2026-12-12",
    };
    const key = createTransitCalendarCacheKey(input);

    expect(key).toContain('"customAyanamsa":"24.2400"');
    expect(createTransitCalendarCacheKey({ ...input, customAyanamsaDegrees: 24.24 })).toBe(key);
    expect(createTransitCalendarCacheKey({ ...input, customAyanamsaDegrees: 24.25 })).not.toBe(key);
  });

  it("applies the custom offset as an exact longitude shift from Lahiri", () => {
    const lahiri = makeCalculator({
      year: 2026,
      zodiacMode: "sidereal",
      ayanamsa: "lahiri",
      nodeType: "true",
    });
    const custom = makeCalculator({
      year: 2026,
      zodiacMode: "sidereal",
      ayanamsa: "custom",
      customAyanamsaDegrees: 24.24,
      nodeType: "true",
    });
    const jd = swe.swe_julday(2026, 12, 12, 12, swe.SE_GREG_CAL);
    const difference = Math.abs(((custom("Sun", jd).longitude - lahiri("Sun", jd).longitude + 540) % 360) - 180);
    expect(difference).toBeGreaterThan(0);
    expect(difference).toBeLessThan(0.02);
  });
});

describe("transit calendar client filters", () => {
  it("filters both planet groups and retrograde/combust events without changing source data", () => {
    expect(shouldShowTransitPlanet("Jupiter", "major", false)).toBe(true);
    expect(shouldShowTransitPlanet("Venus", "major", false)).toBe(false);
    expect(shouldShowTransitPlanet("Uranus", "all", false)).toBe(false);
    expect(shouldShowTransitPlanet("Uranus", "all", true)).toBe(true);
    expect(shouldShowTransitEvent({ planet: "Mars", type: "ingress", combust: false }, "retrograde-combust", true)).toBe(false);
    expect(shouldShowTransitEvent({ planet: "Mars", type: "ingress", combust: true }, "retrograde-combust", true)).toBe(true);
    expect(shouldShowTransitEvent({ planet: "Mars", type: "retrograde", retrograde: false, combust: false }, "retrograde-combust", true)).toBe(false);
    expect(shouldShowTransitPeriod({ planet: "Saturn", kind: "retrograde" }, "retrograde-combust", false)).toBe(true);
  });

  it("formats natal sign activations with symbols and an explanatory tooltip", () => {
    expect(formatNatalActivation(3, [
      { name: "Moon", symbol: "Mo", sign: 3 },
      { name: "Rahu", symbol: "Ra", sign: 3 },
      { name: "Mars", symbol: "Ma", sign: 0 },
    ])).toEqual({
      symbols: ["Mo", "Ra"],
      label: "Natal Mo, Ra",
      title: "This ingress activates Moon, Rahu in this natal sign.",
    });
    expect(formatNatalActivation(2, [])).toBeNull();
  });
});
