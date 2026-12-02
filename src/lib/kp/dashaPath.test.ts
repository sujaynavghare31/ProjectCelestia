import { describe, expect, it } from "vitest";
import { dashaAt, dashaPath, subPeriods } from "./dasha";

describe("Vimshottari to Deha", () => {
  const moon = 123.4, birth = Date.UTC(1985, 5, 9, 4, 0), when = new Date(Date.UTC(2026, 11, 2));
  it("matches the 4-level tree for the first four levels", () => {
    const path = dashaPath(moon, birth, when, 6);
    expect(path).toHaveLength(6);
    const four = dashaAt(moon, birth, when);
    four.forEach((p, i) => { expect(path[i].lords).toEqual(p!.lords); expect(Math.abs(path[i].start.getTime() - p!.start.getTime())).toBeLessThan(5); });
    expect(path[5].start <= when && when < path[5].end).toBe(true);
  });
  it("sub-periods cover the parent exactly", () => {
    const p = dashaPath(moon, birth, when, 2)[1];
    const kids = subPeriods(p);
    expect(kids[0].start.getTime()).toBe(p.start.getTime());
    expect(Math.abs(kids[8].end.getTime() - p.end.getTime())).toBeLessThan(2);
    expect(kids[0].lords.at(-1)).toBe(p.lords.at(-1));
  });
});
