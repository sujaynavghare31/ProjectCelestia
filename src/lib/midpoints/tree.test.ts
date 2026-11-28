import { describe, expect, it } from "vitest";
import { midpoint, midpointTree } from "./tree";

describe("midpoint tree", () => {
  it("shorter-arc midpoint", () => {
    expect(midpoint(10, 50)).toBe(30);
    expect(midpoint(350, 30)).toBe(10);
  });
  it("finds Sun = Moon/Venus and square", () => {
    const bodies = [{ name: "Sun", longitude: 30.5 }, { name: "Moon", longitude: 10 }, { name: "Venus", longitude: 50 }, { name: "Mars", longitude: 300 }, { name: "Saturn", longitude: 0 }];
    const leaves = midpointTree(bodies[0], bodies, ["conjunction", "square"], 1.5);
    expect(leaves[0]).toMatchObject({ pair: ["Moon", "Venus"], aspect: "conjunction" });
    expect(leaves.some((leaf) => leaf.pair.join() === "Mars,Saturn" && leaf.aspect === "square")).toBe(false);
    expect(midpointTree(bodies[0], bodies, ["trine"], 1.5).map((leaf) => leaf.pair.join())).toEqual(["Mars,Saturn"]); // far midpoint 150° is 119.5° from the Sun
  });
});
