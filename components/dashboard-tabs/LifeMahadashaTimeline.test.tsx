import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DashaPeriodNode } from "@/lib/astrology/timing/DashaEngine";
import LifeMahadashaTimeline, { buildLifeTimelineSegments, getSeamLabelLayout } from "./LifeMahadashaTimeline";

const year = 365.2425 * 86_400_000;

function period(id: string, lord: string, startYear: number, durationYears: number): DashaPeriodNode {
  const start = Date.UTC(1900 + startYear, 0, 1);
  return {
    id,
    name: "Maha Dasha",
    lord,
    start: new Date(start).toISOString(),
    end: new Date(start + durationYears * year).toISOString(),
    durationYears,
    yearLengthDays: 365.2425,
    reasons: [],
    subPeriods: [],
  };
}

describe("LifeMahadashaTimeline", () => {
  it("renders proportional 120-year Vimshottari and 36-year Yogini cycles", () => {
    const vim = [period("v1", "Ketu", 0, 7), period("v2", "Venus", 7, 20), period("v3", "Sun", 27, 6)];
    const vimMarkup = renderToStaticMarkup(
      <LifeMahadashaTimeline periods={vim} system="vimshottari" cycleYears={120} activeDate={Date.UTC(2026, 0, 1)} timezone="UTC" onSelectPeriod={() => {}} />,
    );
    expect(vimMarkup).toContain("120-year cycle");
    expect(vimMarkup).toContain("width:");
    expect(buildLifeTimelineSegments(vim)).toHaveLength(3);

    const yogini = [period("y1", "Mangala", 0, 1), period("y2", "Pingala", 1, 2), period("y3", "Dhanya", 3, 3)];
    const yoginiMarkup = renderToStaticMarkup(
      <LifeMahadashaTimeline periods={yogini} system="yogini" cycleYears={36} activeDate={Date.UTC(2026, 0, 1)} timezone="UTC" onSelectPeriod={() => {}} />,
    );
    expect(yoginiMarkup).toContain("36-year cycle");
  });

  it("avoids adjacent seam labels closer than the collision threshold", () => {
    expect(getSeamLabelLayout([10, 20, 100, 112, 200], 36)).toEqual([true, false, true, false, true]);
  });
});
