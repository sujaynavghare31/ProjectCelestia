import { describe, expect, it } from "vitest";
import { retainedTabPropsEqual } from "./secondary-tabs-host";

describe("RetainedTab memo comparator", () => {
  it("skips reconciliation whenever both states are inactive", () => {
    expect(retainedTabPropsEqual(
      { active: false, retained: true },
      { active: false, retained: false },
    )).toBe(true);
  });

  it("reconciles once when a retained tab becomes active", () => {
    expect(retainedTabPropsEqual(
      { active: false, retained: true },
      { active: true, retained: true },
    )).toBe(false);
  });

  it("skips unrelated inactive prop churn", () => {
    expect(retainedTabPropsEqual(
      { active: false, retained: false },
      { active: false, retained: false },
    )).toBe(true);
  });
});
