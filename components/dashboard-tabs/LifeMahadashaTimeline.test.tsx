import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { DashaPeriodNode, DashaSystem } from "@/lib/astrology/timing/DashaEngine";
import { formatDashaDate } from "@/lib/astrology/timing/dasha-format";
import LifeMahadashaTimeline, { buildLifeTimelineSegments, calculatePeriodProgress, formatTimelineDuration } from "./LifeMahadashaTimeline";

const year = 365.2425 * 86_400_000;
const birth = Date.UTC(1985, 8, 6);

function period(id: string, lord: string, startMs: number, durationYears: number): DashaPeriodNode {
  return {
    id,
    name: "Maha Dasha",
    lord,
    start: new Date(startMs).toISOString(),
    end: new Date(startMs + durationYears * year).toISOString(),
    durationYears,
    yearLengthDays: 365.2425,
    reasons: [],
    subPeriods: [],
  };
}

function periodsFor(durations: number[], lords: string[]) {
  let cursor = birth;
  return durations.map((duration, index) => {
    const result = period(`period-${index}`, lords[index % lords.length], cursor, duration);
    cursor = Date.parse(result.end);
    return result;
  });
}

function renderTimeline(periods: DashaPeriodNode[], system: DashaSystem = "vimshottari", activeDate = birth) {
  return renderToStaticMarkup(
    <LifeMahadashaTimeline
      periods={periods}
      system={system}
      cycleYears={system === "vimshottari" ? 120 : 36}
      activeDate={activeDate}
      timezone="UTC"
      subtitle="Moon in Krittika · 53.38% elapsed · 46.62% remaining"
      onSelectPeriod={() => {}}
    />,
  );
}

describe("LifeMahadashaTimeline", () => {
  const vimshottari = periodsFor(
    [3.8, 10, 7, 18, 16, 19, 17, 7, 20, 2.2],
    ["Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury", "Ketu", "Venus", "Sun"],
  );

  it("renders every period label in equal-width tracks, including birth balance and final spillover", () => {
    const markup = renderTimeline(vimshottari);

    expect(markup).toContain("repeat(10, minmax(0, 1fr))");
    expect(markup).toContain("min-width:1060px");
    for (const label of ["Su · 3.8y", "Mo · 10y", "Ma · 7y", "Ra · 18y", "Ju · 16y", "Sa · 19y", "Me · 17y", "Ke · 7y", "Ve · 20y", "Su · 2.2y"]) {
      expect(markup).toContain(label);
    }
    expect(buildLifeTimelineSegments(vimshottari)).toHaveLength(10);
  });

  it.each([
    ["yogini", 8],
    ["chara", 12],
  ] as const)("sets equal grid tracks dynamically for %s (%i periods)", (system, count) => {
    const periods = periodsFor(Array.from({ length: count }, () => 1), Array.from({ length: count }, (_, index) => `Lord ${index + 1}`));
    const markup = renderTimeline(periods, system);

    expect(markup).toContain(`repeat(${count}, minmax(0, 1fr))`);
    expect(markup.match(/data-seam-index=/g)).toHaveLength(count + 1);
  });

  it("renders canonical birth, transition, and cycle-end dates with matching ages at all seams", () => {
    const markup = renderTimeline(vimshottari);
    const firstTransition = Date.parse(vimshottari[1].start);
    const secondTransition = Date.parse(vimshottari[2].start);
    const cycleEnd = Date.parse(vimshottari.at(-1)!.end);
    const birthDate = formatDashaDate(birth, "UTC");
    const firstTransitionDate = formatDashaDate(firstTransition, "UTC");
    const secondTransitionDate = formatDashaDate(secondTransition, "UTC");
    const cycleEndDate = formatDashaDate(cycleEnd, "UTC");

    expect(markup).toContain("Born</span>");
    expect(markup).toContain(`>${birthDate}</p><p`);
    expect(markup).toContain(`Transition ${firstTransitionDate}, age 3.8 yrs`);
    expect(markup).toContain(`Transition ${secondTransitionDate}, age 13.8 yrs`);
    expect(markup).toContain(`Transition ${cycleEndDate}, age 120 yrs`);
    expect(markup).toContain("Cycle end");
    expect(markup).toContain("Dasha changed");
    expect(markup).toContain("0 yrs");
    expect(markup.match(/data-seam-index=/g)).toHaveLength(vimshottari.length + 1);
  });

  it("trims a final spillover segment at the active system's cycle end", () => {
    const overrun = periodsFor(
      [2.5, 10, 7, 18, 16, 19, 17, 7, 20, 6],
      ["Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury", "Ketu", "Venus", "Sun"],
    );
    const cycleEnd = birth + 120 * year;
    const markup = renderTimeline(overrun);

    expect(markup).toContain("Su · 3.5y");
    expect(markup).not.toContain("Su · 6y");
    expect(markup).toContain(`Transition ${formatDashaDate(cycleEnd, "UTC")}, age 120 yrs`);
  });

  it("places NOW within its equal-width segment using clamped intra-period progress", () => {
    const second = vimshottari[1];
    const secondStart = Date.parse(second.start);
    const secondEnd = Date.parse(second.end);
    const midpoint = secondStart + (secondEnd - secondStart) / 2;
    const markup = renderTimeline(vimshottari, "vimshottari", midpoint);

    expect(calculatePeriodProgress(secondStart, secondEnd, secondStart - year)).toBe(0);
    expect(calculatePeriodProgress(secondStart, secondEnd, secondEnd + year)).toBe(1);
    expect(calculatePeriodProgress(secondStart, secondEnd, midpoint)).toBeCloseTo(0.5);
    expect(calculatePeriodProgress(secondStart, secondStart, midpoint)).toBe(0);
    expect(markup).toContain('data-progress="0.500"');
    expect(markup).toContain("left:50%");
    expect(markup).toContain('data-progress-percent="50.000"');
  });

  it("keeps NOW fully visible at the left edge of the birth-balance segment", () => {
    const markup = renderTimeline(vimshottari, "vimshottari", birth);

    expect(markup).toContain('data-progress="0.000"');
    expect(markup).toContain('data-progress-percent="0.000"');
    expect(markup).toContain('data-segment-index="0"');
    expect(markup).toContain("left:0%");
    expect(markup).toContain("left-0 translate-x-0");
    expect(markup).toContain("pt-4");
    expect(markup).not.toContain("overflow-hidden");
  });

  it("formats sub-year durations as months or days rather than rounding up to a year", () => {
    const periods = periodsFor([0.98], ["Sun"]);

    expect(formatTimelineDuration(periods[0])).toBe("12m");
  });

  it("places the nakshatra metadata in the compact timeline header", () => {
    const markup = renderTimeline(vimshottari);

    expect(markup).toContain("Moon in Krittika · 53.38% elapsed · 46.62% remaining");
    expect(markup).toContain("120-year cycle");
    expect(markup).toContain("h-8");
  });
});
