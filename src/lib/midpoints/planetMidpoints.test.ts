import { describe, expect, it } from "vitest";
import { planetMidpoints } from "./planetMidpoints";

describe("planet midpoints", () => {
  it("finds a body on a midpoint within orb (direct and far point)", () => {
    const rows = planetMidpoints([{ name: "Sun", longitude: 10 }, { name: "Moon", longitude: 50 }, { name: "Ketu", longitude: 30.6 }, { name: "C4", longitude: 210.4 }], ["conjunction", "opposition"], 1);
    const r = rows.find((x) => x.pair.join("/") === "Sun/Moon")!;
    expect(r.midpoint).toBeCloseTo(30);
    expect(r.contacts.map((c) => c.name)).toEqual(["C4", "Ketu"]);
    expect(planetMidpoints([{ name: "Sun", longitude: 10 }, { name: "Moon", longitude: 50 }, { name: "Ketu", longitude: 31.5 }], ["conjunction"], 1)[0].contacts).toHaveLength(0);
  });
  it("skips cusp/cusp and angle/cusp pairs", () => {
    const rows = planetMidpoints([{ name: "C2", longitude: 30 }, { name: "C4", longitude: 90 }, { name: "ASC", longitude: 0 }, { name: "C3", longitude: 60 }, { name: "Sun", longitude: 200 }], ["conjunction"], 1);
    expect(rows.every((r) => r.pair.includes("Sun"))).toBe(true);
  });
});
