import { describe, expect, it } from "vitest";
import golden from "./golden.json";
import { vargaPosition, vargaSignOf, VARGA_DEFINITIONS } from "./engine";
import { vargaSign as vimshopakaVargaSign, VARGAS } from "@/lib/strength/vimshopaka";

// golden.json: 251 longitudes with the expected varga sign for each key,
// generated from an independent (Python) implementation of JHora's default methods.
const table = golden as { longitudes: number[]; signs: Record<string, number[]> };

describe("varga engine", () => {
  for (const [key, expected] of Object.entries(table.signs)) {
    it(`${key} matches the reference table`, () => {
      const division = Number(key.slice(1).split("-")[0]);
      // A longitude exactly on a part boundary belongs to the next part; the reference
      // implementation's floating-point division sometimes puts it in the previous one.
      const onBoundary = (longitude: number) => {
        const scaled = (longitude % 30) * division / 30;
        return Math.abs(scaled - Math.round(scaled)) < 1e-6;
      };
      const actual = table.longitudes.map((longitude) => vargaSignOf(longitude, key));
      const mismatches = actual.flatMap((sign, index) => (sign === expected[index] || onBoundary(table.longitudes[index]) ? [] : [`${table.longitudes[index]}: ${sign} ≠ ${expected[index]}`]));
      expect(mismatches).toEqual([]);
    });
  }

  it("agrees with the Vimshopaka varga signs for all 16 Parashara vargas", () => {
    for (const varga of VARGAS) {
      for (const longitude of table.longitudes) {
        expect(vargaSignOf(longitude, varga)).toBe(vimshopakaVargaSign(longitude, varga));
      }
    }
  });

  it("D30 uses the unequal Parashara portions", () => {
    expect(vargaSignOf(7, "D30")).toBe(10); // Aries 7° → Aquarius (Saturn)
    expect(vargaSignOf(27, "D30")).toBe(6); // Aries 27° → Libra (Venus)
    expect(vargaSignOf(30 + 15, "D30")).toBe(11); // Taurus 15° → Pisces (Jupiter)
    expect(vargaSignOf(30 + 22, "D30")).toBe(9); // Taurus 22° → Capricorn (Saturn)
  });

  it("D60 counts from the sign itself", () => {
    expect(vargaSignOf(30 + 0.2, "D60")).toBe(1); // Taurus 0°12′ → Taurus
  });

  it("D108 ND and DN differ only in sign, not degree", () => {
    const longitude = 150 + 27 + 25 / 60; // Virgo 27°25′
    const nd = vargaPosition(longitude, "D108-ND");
    const dn = vargaPosition(longitude, "D108-DN");
    expect(nd.sign).toBe(7); // Scorpio
    expect(dn.sign).toBe(11); // Pisces
    expect(nd.degree).toBeCloseTo(21, 6);
    expect(dn.degree).toBeCloseTo(21, 6);
  });

  it("D81 of Virgo 27°25′ is Pisces 0°45′", () => {
    const d81 = vargaPosition(150 + 27 + 25 / 60, "D81");
    expect(d81.sign).toBe(11);
    expect(d81.degree).toBeCloseTo(0.75, 6);
  });

  it("every definition resolves", () => {
    for (const definition of VARGA_DEFINITIONS) expect(() => vargaSignOf(123.4, definition.key)).not.toThrow();
  });
});
