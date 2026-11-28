import { describe, expect, it } from "vitest";
import golden from "./vocation-golden.json";
import { vocationReport } from "../vocation";

describe("vocation calculator (Excel workbook)", () => {
  it("matches the workbook's sample report", () => {
    const names = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];
    const positions = Object.fromEntries(names.map((n, i) => [n, golden.input.planets[i]]));
    const r = vocationReport(positions, golden.input.cusps);
    expect(r.rows.map((x) => x.total)).toEqual(golden.expected.totals);
    expect(r.top.map((x) => x.planet)).toEqual(golden.expected.top);
    expect(r.almuten).toBe(golden.expected.almuten);
    expect(r.element).toBe(golden.expected.elem);
    expect(r.modality).toBe(golden.expected.mod);
    expect(r.sect).toBe(golden.expected.sect);
    expect(r.bestFit).toBe(golden.expected.best);
  });
});
