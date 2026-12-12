import { describe, expect, it } from "vitest";
import { canonicalCustomAyanamsaDegrees, normalizeCustomAyanamsaDegrees } from "./ayanamsa-utils";

describe("custom ayanamsa input normalization", () => {
  it("rounds finite offsets to four decimals and clamps to safe bounds", () => {
    expect(normalizeCustomAyanamsaDegrees(24.24004)).toBe(24.24);
    expect(normalizeCustomAyanamsaDegrees(-361)).toBe(-360);
    expect(normalizeCustomAyanamsaDegrees(361)).toBe(360);
    expect(normalizeCustomAyanamsaDegrees(Number.NaN)).toBeNull();
    expect(normalizeCustomAyanamsaDegrees(Number.POSITIVE_INFINITY)).toBeNull();
  });

  it("formats the canonical cache value with four decimal places", () => {
    expect(canonicalCustomAyanamsaDegrees(24.24)).toBe("24.2400");
  });
});
