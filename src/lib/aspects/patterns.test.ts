import { describe, expect, it } from "vitest";
import { findPatterns } from "./patterns";
import type { AspectBody } from "./calc";

const b = (id: string, longitude: number): AspectBody => ({ id, name: id, longitude, speed: 0, kind: "planet" });
const types = (bodies: AspectBody[]) => findPatterns(bodies).map((pattern) => `${pattern.type}${pattern.apex ? `@${pattern.apex}` : ""}`);

describe("aspect patterns", () => {
  it("T-square with apex", () => {
    expect(types([b("A", 10), b("B", 190), b("C", 100)])).toContain("T-Square@C");
  });
  it("Grand Cross (Grand Square)", () => {
    const found = types([b("A", 10), b("B", 100), b("C", 190), b("D", 280)]);
    expect(found).toContain("Grand Cross");
    expect(found.filter((type) => type.startsWith("T-Square"))).toHaveLength(4);
  });
  it("Yod (Finger of God)", () => {
    expect(types([b("A", 0), b("B", 60), b("C", 210)])).toContain("Yod@C");
  });
  it("Grand Trine and Kite", () => {
    const found = types([b("A", 0), b("B", 120), b("C", 240), b("D", 180)]);
    expect(found).toContain("Grand Trine");
    expect(found).toContain("Kite@D");
  });
  it("Mystic Rectangle", () => {
    expect(types([b("A", 0), b("B", 60), b("C", 180), b("D", 240)])).toContain("Mystic Rectangle");
  });
  it("Mystic Triangle (minor grand trine)", () => {
    expect(types([b("A", 0), b("B", 120), b("C", 60)])).toContain("Mystic Triangle@C");
  });
  it("no pattern for scattered bodies", () => {
    expect(types([b("A", 0), b("B", 37), b("C", 151)])).toEqual([]);
  });
});
