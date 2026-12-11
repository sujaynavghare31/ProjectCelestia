import { describe, expect, it } from "vitest";
import { formatDashaDate, formatDashaDuration } from "./dasha-format";

describe("formatDashaDuration", () => {
  it("formats years without trailing decimals or incorrect singulars", () => {
    expect(formatDashaDuration(365)).toBe("1 yr");
    expect(formatDashaDuration(2.7 * 365.2425)).toBe("2.7 yrs");
    expect(formatDashaDuration(20 * 365.2425)).toBe("20 yrs");
  });

  it("formats day durations with singular and plural grammar", () => {
    expect(formatDashaDuration(1)).toBe("1 day");
    expect(formatDashaDuration(18)).toBe("18 days");
    expect(formatDashaDuration(138)).toBe("138 days");
  });

  it("uses hours for sub-two-day periods without clamping to a day", () => {
    expect(formatDashaDuration(0.75)).toBe("18 hrs");
    expect(formatDashaDuration(1.25)).toBe("1 day 6 hrs");
    expect(formatDashaDuration(1.5)).toBe("1 day 12 hrs");
    expect(formatDashaDuration(0.75)).not.toContain("1 days");
  });
});

describe("formatDashaDate", () => {
  it("uses the chart timezone, including fixed offsets, for calendar dates", () => {
    const timestamp = Date.UTC(2026, 2, 31, 20);

    expect(formatDashaDate(timestamp, "UTC")).toBe("31 Mar 2026");
    expect(formatDashaDate(timestamp, "Asia/Kolkata")).toBe("01 Apr 2026");
    expect(formatDashaDate(timestamp, "+05:30")).toBe("01 Apr 2026");
  });
});
