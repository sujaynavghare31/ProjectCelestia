import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DashaPeriodNode } from "@/lib/astrology/timing/DashaEngine";
import { formatDashaDate } from "@/lib/astrology/timing/dasha-format";
import CascadingDashaTimeline, { getTimelineLabels } from "./CascadingDashaTimeline";

const yearLengthDays = 365.2425;
const start = Date.UTC(2020, 0, 1);
const period: DashaPeriodNode = {
  id: "maha:Venus",
  name: "Maha Dasha",
  lord: "Venus",
  start: new Date(start).toISOString(),
  end: new Date(start + 20 * yearLengthDays * 86_400_000).toISOString(),
  durationYears: 20,
  yearLengthDays,
  reasons: [],
  subPeriods: [],
};
const previousPeriod: DashaPeriodNode = {
  ...period,
  id: "maha:Ketu",
  lord: "Ketu",
  start: new Date(Date.UTC(1990, 0, 1)).toISOString(),
  end: new Date(start).toISOString(),
  durationYears: 30,
};
const nextPeriod: DashaPeriodNode = {
  ...period,
  id: "maha:Sun",
  lord: "Sun",
  start: period.end,
  end: new Date(Date.parse(period.end) + 6 * yearLengthDays * 86_400_000).toISOString(),
  durationYears: 6,
};

describe("CascadingDashaTimeline", () => {
  it("renders three Vimshottari levels by default and adds only Sookshma when enabled", () => {
    const markup = renderToStaticMarkup(
      <CascadingDashaTimeline
        periods={[previousPeriod, period, nextPeriod]}
        system="vimshottari"
        activeDate={Date.UTC(2026, 0, 1)}
        onSelectPath={() => {}}
      />,
    );
    const defaultRows = [...markup.matchAll(/aria-label="([^"]+) dasha periods"/g)].map((match) => match[1]);

    expect(defaultRows).toEqual(["Mahadasha", "Antardasha", "Pratyantardasha"]);
    expect(markup).toContain("Show Sookshma (4th level)");
    expect(markup).not.toMatch(/\b(?:Prana|Deha)\b/);
    expect(markup).not.toContain("Ketu · 01 Jan 1990");
    expect(markup).toContain(`Sun · ${formatDashaDate(Date.parse(period.end))}`);
    expect(getTimelineLabels("vimshottari", false)).toEqual([
      "Mahadasha",
      "Antardasha",
      "Pratyantardasha",
    ]);
    expect(getTimelineLabels("vimshottari", true)).toEqual([
      "Mahadasha",
      "Antardasha",
      "Pratyantardasha",
      "Sookshma",
    ]);
  });
});
