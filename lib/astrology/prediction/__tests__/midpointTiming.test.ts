import { describe, expect, it } from "vitest";
import golden from "./midpoint-golden.json";
import { ASPECT_SYMBOL, solarArcEvents, transitsToMidpoints } from "../midpointTiming";

describe("midpoint timing (Excel workbook)", () => {
  it("finds the same 209 solar-arc events as the workbook", () => {
    const ev = solarArcEvents(golden.points, Date.UTC(2018, 8, 18), Date.UTC(2024, 0, 1), Date.UTC(2036, 11, 31));
    expect(ev).toHaveLength(golden.events.length);
    const label = (e: (typeof ev)[number]) => `${new Date(e.ms).toISOString().slice(0, 10)} SA ${e.directed} ${ASPECT_SYMBOL[e.aspect]} ${e.pair}`;
    const exp = golden.events.map((e) => `${e.date} ${e.dir} ${e.asp} ${e.pair}`);
    expect(ev.map(label).map((s) => s.slice(0, 10))).toEqual(exp.map((s) => s.slice(0, 10)));
    expect(new Set(ev.map(label))).toEqual(new Set(exp));
  });
  it("matches the transit sheet", () => {
    for (const t of golden.transits) {
      const rows = transitsToMidpoints(golden.points, { [t.name]: t.lon }, 1);
      const got = rows.map((r) => `${r.pair} ${ASPECT_SYMBOL[r.aspect]} ${r.orb.toFixed(2)}°`).sort();
      const exp = String(t.hits ?? "").split(", ").filter(Boolean).sort();
      expect(got).toEqual(exp);
    }
  });
});
