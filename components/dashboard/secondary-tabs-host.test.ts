import { describe, expect, it } from "vitest";
import { retainedTabPropsEqual } from "./secondary-tabs-host";

describe("RetainedTab memo comparator", () => {
  it("skips reconciliation whenever both states are inactive", () => {
    expect(retainedTabPropsEqual(
      { active: false, retained: true, children: "previous" },
      { active: false, retained: false, children: "next" },
    )).toBe(true);
  });

  it("reconciles once when a retained tab becomes active", () => {
    expect(retainedTabPropsEqual(
      { active: false, retained: true, children: "previous" },
      { active: true, retained: true, children: "next" },
    )).toBe(false);
  });

  it("skips unrelated inactive prop churn", () => {
    expect(retainedTabPropsEqual(
      { active: false, retained: false, children: "previous" },
      { active: false, retained: false, children: "next" },
    )).toBe(true);
  });

  it("reconciles active retained content when its children change", () => {
    expect(retainedTabPropsEqual(
      { active: true, retained: true, children: "previous" },
      { active: true, retained: true, children: "next" },
    )).toBe(false);
  });

  it("skips active reconciliation when retained props and children are unchanged", () => {
    const children = "Chart";
    expect(retainedTabPropsEqual(
      { active: true, retained: true, children },
      { active: true, retained: true, children },
    )).toBe(true);
  });
});
