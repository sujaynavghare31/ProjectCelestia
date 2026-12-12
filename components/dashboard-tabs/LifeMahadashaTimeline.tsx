"use client";

import type { CSSProperties } from "react";
import type { DashaPeriodNode, DashaSystem } from "@/lib/astrology/timing/DashaEngine";
import { formatDashaDate, formatDashaDuration } from "@/lib/astrology/timing/dasha-format";

const PLANET_COLORS: Record<string, string> = {
  Sun: "bg-orange-100 text-orange-950 border-orange-200 dark:bg-orange-950/50 dark:text-orange-100 dark:border-orange-800",
  Moon: "bg-sky-100 text-sky-950 border-sky-200 dark:bg-sky-950/50 dark:text-sky-100 dark:border-sky-800",
  Mars: "bg-pink-100 text-pink-950 border-pink-200 dark:bg-pink-950/50 dark:text-pink-100 dark:border-pink-800",
  Mercury: "bg-green-100 text-green-950 border-green-200 dark:bg-green-950/50 dark:text-green-100 dark:border-green-800",
  Jupiter: "bg-yellow-100 text-yellow-950 border-yellow-200 dark:bg-yellow-950/50 dark:text-yellow-100 dark:border-yellow-800",
  Venus: "bg-rose-100 text-rose-950 border-rose-200 dark:bg-rose-950/50 dark:text-rose-100 dark:border-rose-800",
  Saturn: "bg-[#EFE0D2] text-[#593A28] border-[#D8C0A8] dark:bg-[#4A3425] dark:text-[#F4E7DA] dark:border-[#795C43]",
  Rahu: "bg-purple-100 text-purple-950 border-purple-200 dark:bg-purple-950/50 dark:text-purple-100 dark:border-purple-800",
  Ketu: "bg-cyan-100 text-cyan-950 border-cyan-200 dark:bg-cyan-950/50 dark:text-cyan-100 dark:border-cyan-800",
};

const ABBREV: Record<string, string> = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke" };
const YOGINI: Record<string, string> = { Mangala: "Moon", Pingala: "Sun", Dhanya: "Jupiter", Bhramari: "Mars", Bhadrika: "Mercury", Ulka: "Saturn", Siddha: "Venus", Sankata: "Rahu" };
const SIGN_LORDS = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
const ZODIAC_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const DAY_MS = 86_400_000;
const DAYS_PER_YEAR = 365.2425;

export function buildLifeTimelineSegments(periods: DashaPeriodNode[]) {
  return periods.filter((period) => period.name === "Maha Dasha" || period.name === "Deha Dasha");
}

export function calculatePeriodProgress(periodStartMs: number, periodEndMs: number, nowMs: number) {
  const duration = periodEndMs - periodStartMs;
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  return Math.max(0, Math.min(1, (nowMs - periodStartMs) / duration));
}

function formatAge(ageYears: number) {
  const roundedAge = Number(Math.max(0, ageYears).toFixed(1));
  const value = Number.isInteger(roundedAge) ? String(roundedAge) : roundedAge.toFixed(1);
  return `${value} yrs`;
}

export function formatTimelineDuration(period: DashaPeriodNode) {
  const years = Number(period.durationYears.toFixed(1));
  if (period.durationYears >= 1) return `${Number.isInteger(years) ? String(years) : years.toFixed(1)}y`;

  const days = Math.max(0, (Date.parse(period.end) - Date.parse(period.start)) / DAY_MS);
  const months = Math.round(days / (DAYS_PER_YEAR / 12));
  if (months >= 1) return `${months}m`;
  return `${Math.max(1, Math.round(days))}d`;
}

function getPlanet(period: DashaPeriodNode, system: DashaSystem) {
  if (system === "chara" || system === "kalachakra") {
    const signIndex = ZODIAC_NAMES.findIndex((sign) => sign.toLowerCase() === period.lord.toLowerCase());
    return SIGN_LORDS[signIndex >= 0 ? signIndex : 0] ?? "Saturn";
  }
  return YOGINI[period.lord] ?? period.lord;
}

function getTimelineMinimumWidth(segmentCount: number) {
  return segmentCount * 106;
}

export default function LifeMahadashaTimeline({
  periods,
  system,
  cycleYears,
  activeDate,
  timezone,
  onSelectPeriod,
  activePeriodId,
  subtitle,
}: {
  periods: DashaPeriodNode[];
  system: DashaSystem;
  cycleYears: number;
  activeDate: number;
  timezone: string;
  onSelectPeriod: (period: DashaPeriodNode) => void;
  activePeriodId?: string;
  subtitle?: string;
}) {
  const sourceSegments = buildLifeTimelineSegments(periods);
  if (!sourceSegments.length) return null;

  const birthMs = Date.parse(sourceSegments[0].start);
  const yearLengthDays = sourceSegments[0].yearLengthDays || DAYS_PER_YEAR;
  const cycleEndMs = birthMs + cycleYears * yearLengthDays * DAY_MS;
  const segments = sourceSegments
    .filter((period) => Date.parse(period.start) < cycleEndMs)
    .map((sourcePeriod) => {
      const startMs = Date.parse(sourcePeriod.start);
      const sourceEndMs = Date.parse(sourcePeriod.end);
      const endMs = Math.min(sourceEndMs, cycleEndMs);
      const period = endMs < sourceEndMs
        ? {
          ...sourcePeriod,
          end: new Date(endMs).toISOString(),
          durationYears: (endMs - startMs) / (sourcePeriod.yearLengthDays * DAY_MS),
          clipped: true,
        }
        : sourcePeriod;
      return { period, sourcePeriod };
    });
  if (!segments.length) return null;

  const nowIndex = segments.findIndex(({ period }) => {
    const start = Date.parse(period.start);
    const end = Date.parse(period.end);
    return start <= activeDate && activeDate < end;
  });
  const nowProgress = nowIndex >= 0
    ? calculatePeriodProgress(
      Date.parse(segments[nowIndex].period.start),
      Date.parse(segments[nowIndex].period.end),
      activeDate,
    )
    : null;
  const progressPct = nowProgress === null ? null : nowProgress * 100;
  const gridStyle = { gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` } satisfies CSSProperties;
  const innerStyle = { minWidth: `${getTimelineMinimumWidth(segments.length)}px` } satisfies CSSProperties;
  const systemName = system === "vimshottari" ? "Vimshottari" : system === "yogini" ? "Yogini" : system === "ashtottari" ? "Ashtottari" : system === "chara" ? "Chara" : "Kalachakra";
  const seams = [
    { timestamp: birthMs, position: 0 },
    ...segments.map((segment, index) => ({
      timestamp: index === segments.length - 1 ? cycleEndMs : Date.parse(segments[index + 1].period.start),
      position: ((index + 1) / segments.length) * 100,
    })),
  ];

  return (
    <section aria-label="Full life Mahadasha timeline" className="rounded-xl border border-border bg-card px-4 py-3">
      <div className="mb-2 flex min-w-0 items-center gap-3">
        <h3 className="shrink-0 whitespace-nowrap text-sm font-semibold">Full {systemName} Timeline</h3>
        {subtitle && <p className="min-w-0 truncate text-[11px] text-muted-foreground">{subtitle}</p>}
        <p className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground">{cycleYears}-year cycle</p>
      </div>
      <div className="overflow-x-auto">
        <div className="relative pt-4" style={innerStyle}>
          <div
            aria-label={`${segments.length} equal-width major periods`}
            className="relative grid h-8 overflow-visible rounded-lg border border-border bg-muted/40"
            style={gridStyle}
          >
            {segments.map(({ period, sourcePeriod }, index) => {
              const start = Date.parse(period.start);
              const end = Date.parse(period.end);
              const planet = getPlanet(period, system);
              const style = PLANET_COLORS[planet] ?? PLANET_COLORS.Saturn;
              const days = Math.max(0, (end - start) / DAY_MS);
              const birthAge = Math.max(0, (start - birthMs) / DAY_MS / DAYS_PER_YEAR);
              const endAge = Math.max(0, (end - birthMs) / DAY_MS / DAYS_PER_YEAR);
              const active = period.id === activePeriodId;
              const shortName = ABBREV[planet] ?? period.lord.slice(0, 2);
              return (
                <div key={period.id} className="relative min-w-0">
                  <button
                    type="button"
                    aria-pressed={active}
                    aria-label={`${period.lord}, ${formatTimelineDuration(period)}`}
                    title={`${planet}${planet !== period.lord ? ` (${period.lord})` : ""}\n${formatDashaDate(start, timezone)} – ${formatDashaDate(end, timezone)}\n${formatDashaDuration(days)}\nAge ${formatAge(birthAge)} – ${formatAge(endAge)}`}
                    onClick={() => onSelectPeriod(sourcePeriod)}
                    className={`relative z-10 flex h-full w-full min-w-0 items-center justify-center border-r px-1 text-[10px] font-semibold tabular-nums whitespace-nowrap transition-colors hover:brightness-[0.98] focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${index === segments.length - 1 ? "border-r-0" : ""} ${style} ${active ? "ring-2 ring-inset ring-primary" : ""}`}
                  >
                    <span>{shortName} · {formatTimelineDuration(period)}</span>
                  </button>
                  {index === nowIndex && progressPct !== null && (
                    <div
                      aria-label="NOW"
                      data-progress={(progressPct / 100).toFixed(3)}
                      data-progress-percent={progressPct.toFixed(3)}
                      data-segment-index={index}
                      className="pointer-events-none absolute inset-y-0 z-30"
                      style={{ left: `${progressPct}%` }}
                    >
                      <span className={`absolute -top-4 rounded bg-[#C05A3A] px-1 text-[9px] leading-4 font-bold text-white ${index === 0 && progressPct < 25 ? "left-0 translate-x-0" : index === segments.length - 1 && progressPct > 75 ? "right-0 translate-x-0" : "left-1/2 -translate-x-1/2"}`}>NOW</span>
                      <span className="block h-full w-px -translate-x-1/2 bg-[#C05A3A]" />
                      <span className="absolute -bottom-1.5 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[6px] border-x-transparent border-t-[#C05A3A]" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div aria-label="Mahadasha transition dates and ages" className="relative mt-2 h-12">
            {seams.map((seam, index) => {
              const date = formatDashaDate(seam.timestamp, timezone);
              const age = index === segments.length
                ? formatAge(cycleYears)
                : formatAge((seam.timestamp - birthMs) / DAY_MS / DAYS_PER_YEAR);
              const alignment = index === 0
                ? "left-0 text-left"
                : index === segments.length
                  ? "right-0 text-right"
                  : "-translate-x-1/2 text-center";
              return (
                <div
                  key={`seam-${index}`}
                  aria-label={`Transition ${date}, age ${age}`}
                  data-seam-index={index}
                  className={`absolute top-0 ${alignment}`}
                  style={index === segments.length ? undefined : { left: `${seam.position}%` }}
                >
                  <div className={`flex h-3 items-start ${index === 0 ? "justify-start" : index === segments.length ? "justify-end" : "justify-center"}`}>
                    {index === 0
                      ? <span className="text-[10px] leading-3 font-semibold text-foreground/80">Born</span>
                      : index === segments.length
                        ? <span className="text-[9.5px] leading-3 text-muted-foreground">Cycle end</span>
                        : <span className="flex items-center gap-1 whitespace-nowrap text-[9.5px] leading-3 text-muted-foreground"><span aria-hidden="true" className="h-1.5 w-px bg-border" />Dasha changed</span>}
                  </div>
                  <p className="mt-0.5 whitespace-nowrap text-[10.5px] leading-3 font-medium tabular-nums">{date}</p>
                  <p className="mt-0.5 whitespace-nowrap text-[10px] leading-3 text-muted-foreground">{age}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
