import { describe, expect, it } from "vitest";
import { calculateAspects, type AspectBody } from "./calc";
import { ASPECT_SET } from "./aspectSet";

const enabled = new Set(ASPECT_SET.map((aspect) => aspect.key));
const body = (id: string, longitude: number, kind: AspectBody["kind"] = "planet", speed = 0): AspectBody =>
  ({ id, name: id, longitude, speed, kind });

describe("western aspect calculation", () => {
  it("finds quintile and bi-quintile at the requested offsets", () => {
    const hits = calculateAspects([body("A", 0), body("B", 72.5)], enabled);
    expect(hits.find((hit) => hit.a === "A" && hit.b === "B")?.aspect).toBe("quintile");

    const bi = calculateAspects([body("A", 10), body("B", 154.8)], enabled);
    expect(bi.find((hit) => hit.a === "A" && hit.b === "B")?.aspect).toBe("bi-quintile");
  });

  it("keeps ASC-MC and labels angle aspects exact-by-angle", () => {
    const hits = calculateAspects([
      { id: "asc", name: "ASC", longitude: 10, speed: 0, kind: "angle" },
      { id: "mc", name: "MC", longitude: 100, speed: 0, kind: "angle" },
    ], enabled);
    expect(hits).toHaveLength(1);
    expect(hits[0].applying).toBeNull();
  });

  it("turning quintile off removes it", () => {
    const withoutQuintile = new Set(enabled);
    withoutQuintile.delete("quintile");
    const hits = calculateAspects([body("A", 0), body("B", 72.5)], withoutQuintile);
    expect(hits).toHaveLength(0);
  });

  it("applying / separating follows the faster body on either side", () => {
    // Moon (fast) 5° behind a square to Saturn → applying
    const behind = calculateAspects([body("Moon", 85, "luminary", 13), body("Saturn", 180, "planet", 0.03)], enabled);
    expect(behind[0].aspect).toBe("square");
    expect(behind[0].applying).toBe(true);
    // Moon already 5° past the square → separating
    const past = calculateAspects([body("Moon", 95, "luminary", 13), body("Saturn", 0, "planet", 0.03)], enabled);
    expect(past[0].aspect).toBe("square");
    expect(past[0].applying).toBe(false);
    // Same geometry with Moon ahead of Saturn (b − a negative) → still applying
    const reversed = calculateAspects([body("Saturn", 180, "planet", 0.03), body("Moon", 85, "luminary", 13)], enabled);
    expect(reversed[0].applying).toBe(true);
  });
});
