import { describe, expect, it } from "vitest";
import { ekadhipatyaShodhana, kakshyaOf, prastara, trikonaShodhana } from "./advanced";
import { calculateAshtakavarga } from "@/lib/astrology/ashtakavarga";

describe("advanced ashtakavarga", () => {
  it("trikona shodhana subtracts the least / zeroes equal groups / skips groups with a zero", () => {
    const bindus = [5, 3, 4, 2, 6, 3, 4, 0, 4, 3, 4, 2];
    expect(trikonaShodhana(bindus)).toEqual([1, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 2]);
  });
  it("ekadhipatya: occupied larger zeroes the empty one; both empty unequal → both the lesser", () => {
    const b = [4, 3, 0, 0, 0, 0, 5, 2, 0, 0, 0, 0];
    const occ = Array(12).fill(false); occ[0] = true;
    const out = ekadhipatyaShodhana(b, occ);
    expect(out[0]).toBe(4); expect(out[7]).toBe(0);
    expect(out[1]).toBe(3); expect(out[6]).toBe(3);
  });
  it("prastara totals equal the BAV", () => {
    const planets = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"].map((name, i) => ({ name, sign: (i * 5) % 12 }));
    const bav = calculateAshtakavarga(planets, { name: "Ascendant", sign: 3 });
    for (const row of bav.rows) expect(prastara(row.planet as "Sun", planets, 3).totals).toEqual(row.bindus);
  });
  it("kakshya", () => { expect(kakshyaOf(33.8).lord).toBe("Jupiter"); expect(kakshyaOf(29.9).lord).toBe("Ascendant"); });
});

describe("BAV totals (BPHS)", () => {
  it("Sun 48, Moon 49, Mars 39, Mercury 54, Jupiter 56, Venus 52, Saturn 39 → SAV 337", () => {
    const planets = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"].map((name, i) => ({ name, sign: (i * 7) % 12 }));
    const result = calculateAshtakavarga(planets, { name: "Ascendant", sign: 4 });
    expect(result.rows.map((row) => row.total)).toEqual([48, 49, 39, 54, 56, 52, 39]);
    expect(result.sarvashtakavarga.reduce((a, b) => a + b, 0)).toBe(337);
  });
});
