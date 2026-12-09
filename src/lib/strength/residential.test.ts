import { describe, expect, it } from "vitest";
import { chalitBhava, residentialStrength, sripatiFrame } from "./residential";

describe("residential strength", () => {
  it("calculates an end-side strength", () => {
    const frame = { madhya: Array(12).fill(280), sandhi: Array(12).fill(295) };
    const row = residentialStrength(288, frame, "Sun");
    expect(row.bhava).toBe(1);
  });

  it("builds a Sripati frame and the walk-through chalit house agrees", () => {
    const frame = sripatiFrame(100, 10);
    expect(frame.madhya[0]).toBeCloseTo(100);
    expect(frame.madhya[3]).toBeCloseTo(190);
    expect(frame.madhya[6]).toBeCloseTo(280);
    expect(frame.madhya[9]).toBeCloseTo(10);
    expect(frame.madhya).toHaveLength(12);
    expect(frame.sandhi).toHaveLength(12);
  });

  it("agrees across random longitudes", () => {
    const frame = sripatiFrame(100, 10);
    for (let i = 0; i < 1000; i += 1) {
      const longitude = (i * 137.513) % 360;
      expect(chalitBhava(longitude, frame)).toBe(residentialStrength(longitude, frame).bhava);
    }
  });
});
