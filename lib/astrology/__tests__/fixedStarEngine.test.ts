import { describe, expect, it } from "vitest";
import { starContacts, starTimeline } from "../fixedStarEngine";

describe("fixed star engine", () => {
  const stars = [{ name: "Regulus", longitude: 149.62, latitude: 0.46, magnitude: 1.4 }, { name: "Algol", longitude: 55.97, latitude: 22.4, magnitude: 2.1 }];
  it("finds conjunctions within orb (angles wider)", () => {
    const c = starContacts({ Sun: 150.2, Moon: 57.5, Ascendant: 57.3 }, stars);
    expect(c.map((x) => `${x.point}-${x.star.name}`)).toEqual(["Sun-Regulus", "Ascendant-Algol"]);
  });
  it("dates a solar-arc arrival at a star", () => {
    const birth = Date.UTC(1985, 8, 6);
    const ev = starTimeline({ Sun: 139.76 }, stars, birth, birth, birth + 20 * 365.25 * 86400000);
    expect(ev).toHaveLength(1);
    expect(new Date(ev[0].ms).getUTCFullYear()).toBe(1995);
  });
});
