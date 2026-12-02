import { describe, expect, it } from "vitest";
import { elementGrid, elementOf, modalityOf } from "./elements";

describe("triplicity / quadruplicity", () => {
  it("classifies signs", () => {
    expect([elementOf(5), modalityOf(5)]).toEqual(["Fire", "Cardinal"]); // Aries
    expect([elementOf(45), modalityOf(45)]).toEqual(["Earth", "Fixed"]); // Taurus
    expect([elementOf(75), modalityOf(75)]).toEqual(["Air", "Mutable"]); // Gemini
    expect([elementOf(345), modalityOf(345)]).toEqual(["Water", "Mutable"]); // Pisces
    expect([elementOf(255), modalityOf(255)]).toEqual(["Fire", "Mutable"]); // Sagittarius
  });
  it("counts and finds dominant / missing elements", () => {
    const g = elementGrid([{ name: "Sun", longitude: 130 }, { name: "Moon", longitude: 10 }, { name: "Mars", longitude: 250 }, { name: "Venus", longitude: 100 }]);
    expect(g.cells.Fire.Fixed).toEqual(["Sun"]);
    expect(g.elementCount.Fire).toBe(3);
    expect(g.dominantElement).toEqual(["Fire"]);
    expect(g.missingElement).toEqual(["Earth", "Air"]);
  });
});
