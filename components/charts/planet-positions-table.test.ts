import { describe, expect, it } from "vitest";
import { hasInterceptedSigns } from "./planet-positions-table";

describe("planetary position sign conditions", () => {
  it("hides intercepted-sign content when the list is empty", () => {
    expect(hasInterceptedSigns([])).toBe(false);
  });

  it("shows intercepted-sign content for one or more signs", () => {
    expect(hasInterceptedSigns([2])).toBe(true);
    expect(hasInterceptedSigns([2, 9])).toBe(true);
  });
});
