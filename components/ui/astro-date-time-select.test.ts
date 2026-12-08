import { describe, expect, it } from "vitest";
import {
  parseDateParts,
  parseTimeParts,
  serializeDateParts,
  serializeTimeParts,
  toggleTimePeriod,
  updateDateParts,
} from "./astro-date-time-select";

describe("Astro date selector helpers", () => {
  it("clamps leap day when changing to a non-leap year", () => {
    const parts = updateDateParts(parseDateParts("2024-02-29"), "year", "2025");
    expect(serializeDateParts(parts)).toBe("2025-02-28");
  });

  it("clamps a 31st day when changing to a 30-day month", () => {
    const parts = updateDateParts(parseDateParts("2026-01-31"), "month", "04");
    expect(serializeDateParts(parts)).toBe("2026-04-30");
  });
});

describe("Astro time selector helpers", () => {
  it.each([
    ["00:00:00", "12", "00", "00", "AM"],
    ["00:30:45", "12", "30", "45", "AM"],
    ["12:00:00", "12", "00", "00", "PM"],
    ["12:45:10", "12", "45", "10", "PM"],
    ["18:33:47", "06", "33", "47", "PM"],
    ["23:59:59", "11", "59", "59", "PM"],
  ] as const)("converts %s to 12-hour parts and back", (value, hour, minute, second, period) => {
    const parts = parseTimeParts(value);
    expect(parts).toEqual({ hour, minute, second, period });
    expect(serializeTimeParts(parts)).toBe(value);
  });

  it("toggles AM and PM while preserving the displayed hour and smaller units", () => {
    expect(toggleTimePeriod("06:33:47")).toBe("18:33:47");
    expect(toggleTimePeriod("18:33:47")).toBe("06:33:47");
    expect(toggleTimePeriod("00:15:00")).toBe("12:15:00");
    expect(toggleTimePeriod("12:15:00")).toBe("00:15:00");
  });

  it("normalizes legacy minute-only values to full seconds", () => {
    expect(serializeTimeParts(parseTimeParts("06:33"))).toBe("06:33:00");
  });
});
