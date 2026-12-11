"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DashaPeriodNode, DashaSystem } from "@/lib/astrology/timing/DashaEngine";
import { formatDashaDate, formatDashaDuration } from "@/lib/astrology/timing/dasha-format";
import { createDashaSubperiods } from "@/lib/astrology/timing/period-expansion";
import { DASHA_LORDS } from "@/lib/astrology/timing/sequences";

const TRACKS: Record<DashaSystem, string[]> = {
  vimshottari: ["Mahadasha", "Antardasha", "Pratyantardasha", "Sookshma"],
  ashtottari: ["Maha", "Antar", "Pratyantar"],
  yogini: ["Maha", "Antar", "Pratyantar"],
  chara: ["Maha", "Antar"],
  kalachakra: ["Deha/Jeeva Maha", "Antar"],
};

export function getTimelineLabels(system: DashaSystem, showSookshma = false) {
  if (system === "vimshottari") return TRACKS.vimshottari.slice(0, showSookshma ? 4 : 3);
  return TRACKS[system];
}

// AI WARNING: Dasha graph color coding is user-locked. Do not edit this shared desktop/mobile palette without explicit user approval.
// Use the user-approved pastel palette from portal_theme.docx.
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

const PLANET_ABBREVIATIONS: Record<string, string> = {
  Sun: "Su",
  Moon: "Mo",
  Mars: "Ma",
  Mercury: "Me",
  Jupiter: "Ju",
  Venus: "Ve",
  Saturn: "Sa",
  Rahu: "Ra",
  Ketu: "Ke",
};

const YOGINI_PLANETS: Record<string, string> = {
  Mangala: "Moon",
  Pingala: "Sun",
  Dhanya: "Jupiter",
  Bhramari: "Mars",
  Bhadrika: "Mercury",
  Ulka: "Saturn",
  Siddha: "Venus",
  Sankata: "Rahu",
};

const ZODIAC = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const SIGN_RULERS: Record<string, string> = {
  Aries: "Mars",
  Taurus: "Venus",
  Gemini: "Mercury",
  Cancer: "Moon",
  Leo: "Sun",
  Virgo: "Mercury",
  Libra: "Venus",
  Scorpio: "Mars",
  Sagittarius: "Jupiter",
  Capricorn: "Saturn",
  Aquarius: "Saturn",
  Pisces: "Jupiter",
};

function getPlanetColors(planet: string) {
  return PLANET_COLORS[planet] ?? PLANET_COLORS.Saturn;
}

function colorClassesFor(period: DashaPeriodNode, system: DashaSystem) {
  const planet = system === "chara" || system === "kalachakra"
    ? SIGN_RULERS[period.lord]
    : YOGINI_PLANETS[period.lord] ?? period.lord;
  return getPlanetColors(planet ?? "Saturn");
}

function mobileColorClassesFor(period: DashaPeriodNode, system: DashaSystem) {
  const planet = system === "chara" || system === "kalachakra"
    ? SIGN_RULERS[period.lord]
    : YOGINI_PLANETS[period.lord] ?? period.lord;
  return PLANET_COLORS[planet ?? ""] ?? PLANET_COLORS.Saturn;
}

function abbreviationFor(period: DashaPeriodNode, system: DashaSystem) {
  if (system === "chara" || system === "kalachakra") return period.lord.slice(0, 3);
  const planet = YOGINI_PLANETS[period.lord] ?? period.lord;
  return PLANET_ABBREVIATIONS[planet] ?? period.lord.slice(0, 2);
}

interface TimelineRow {
  label: string;
  level: number;
  periods: DashaPeriodNode[];
  domainStart: number;
  domainEnd: number;
  activePeriod?: DashaPeriodNode;
}

function periodBounds(period: DashaPeriodNode) {
  const virtualStart = typeof period.details?.virtualStart === "string"
    ? Date.parse(period.details.virtualStart)
    : Number.NaN;
  return {
    start: Number.isFinite(virtualStart) ? virtualStart : Date.parse(period.start),
    end: Date.parse(period.end),
  };
}

function livedPeriodBounds(period: DashaPeriodNode) {
  const bounds = periodBounds(period);
  return { start: Math.max(bounds.start, Date.parse(period.start)), end: bounds.end };
}

function preBirthRange(period: DashaPeriodNode) {
  const bounds = periodBounds(period);
  const livedStart = Date.parse(period.start);
  const explicitEnd = typeof period.details?.preBirthEnd === "string"
    ? Date.parse(period.details.preBirthEnd)
    : Number.NaN;
  const end = Number.isFinite(explicitEnd)
    ? explicitEnd
    : period.clipped && bounds.start < livedStart ? livedStart : Number.NaN;
  return Number.isFinite(end) && end > bounds.start
    ? { start: bounds.start, end: Math.min(end, bounds.end) }
    : null;
}

function formatActivePeriodCaption(period: DashaPeriodNode, activeTime: number, timezone: string) {
  const bounds = periodBounds(period);
  const livedStart = Math.max(bounds.start, Date.parse(period.start));
  const elapsedDays = Math.max(0, Math.min(bounds.end, activeTime) - livedStart) / 86_400_000;
  const remainingDays = Math.max(0, bounds.end - Math.max(livedStart, activeTime)) / 86_400_000;
  const dateRange = `${formatDashaDate(livedStart, timezone)} – ${formatDashaDate(bounds.end, timezone)}`;
  const preBirthDays = period.clipped && bounds.start < livedStart
    ? (livedStart - bounds.start) / 86_400_000
    : 0;
  const preBirthNote = preBirthDays > 0
    ? ` · ${formatDashaDuration(preBirthDays)} pre-birth`
    : "";
  const nearBirth = period.name === "Maha Dasha" && preBirthDays > 0 && elapsedDays < 1;

  if (nearBirth) {
    return `${dateRange} · Birth balance: ${formatDashaDuration(remainingDays)} remaining${preBirthNote}`;
  }

  return `${dateRange} · ${formatDashaDuration(elapsedDays)} elapsed · ${formatDashaDuration(remainingDays)} left${preBirthNote}`;
}

function formatCurrentDasha(activePath: DashaPeriodNode[]) {
  return activePath.length
    ? `Current Dasha: ${activePath.map(({ lord }) => lord).join(" › ")}`
    : "Current Dasha is outside the calculated period range";
}

function getTimelineChildren(period: DashaPeriodNode, system: DashaSystem) {
  const bounds = periodBounds(period);
  const visibleStart = Date.parse(period.start);
  if (bounds.start < visibleStart) {
    const expanded = createDashaSubperiods({
      ...period,
      start: new Date(bounds.start).toISOString(),
      details: undefined,
      subPeriods: [],
    }, system);
    if (expanded.length) return expanded;
  }
  return period.subPeriods.length
    ? period.subPeriods
    : createDashaSubperiods(period, system);
}

function isActiveAt(period: DashaPeriodNode, activeTime: number) {
  const { start, end } = periodBounds(period);
  return start <= activeTime && activeTime < end;
}

function buildTimeline(
  periods: DashaPeriodNode[],
  system: DashaSystem,
  activeTime: number,
  labels: string[],
) {
  const activePath: DashaPeriodNode[] = [];
  const childrenByParent = new Map<string, DashaPeriodNode[]>();
  let candidates = periods;

  for (let level = 0; level < labels.length; level += 1) {
    const active = candidates.find((period) => isActiveAt(period, activeTime));
    if (!active) break;
    activePath.push(active);
    if (level < labels.length - 1) {
      candidates = getTimelineChildren(active, system);
      childrenByParent.set(active.id, candidates);
    }
  }

  const currentMaha = activePath[0];
  if (!currentMaha) {
    const emptyRows: TimelineRow[] = labels.map((label, level) => ({
      label,
      level: level + 1,
      periods: [],
      domainStart: activeTime,
      domainEnd: activeTime,
    }));
    return {
      activePath,
      rows: emptyRows,
    };
  }

  const currentMahaIndex = periods.findIndex(({ id }) => id === currentMaha.id);
  const mahaPeriods = periods.slice(currentMahaIndex, currentMahaIndex + 2);
  const firstMaha = periodBounds(mahaPeriods[0]);
  const lastMaha = periodBounds(mahaPeriods.at(-1)!);
  const rows: TimelineRow[] = [{
    label: labels[0],
    level: 1,
    periods: mahaPeriods,
    domainStart: firstMaha.start,
    domainEnd: lastMaha.end,
    activePeriod: currentMaha,
  }];

  for (let level = 1; level < labels.length; level += 1) {
    const parent = activePath[level - 1];
    if (!parent) {
      rows.push({
        label: labels[level],
        level: level + 1,
        periods: [],
        domainStart: activeTime,
        domainEnd: activeTime,
      });
      continue;
    }

    const parentBounds = periodBounds(parent);
    const childPeriods = childrenByParent.get(parent.id) ?? getTimelineChildren(parent, system);
    rows.push({
      label: labels[level],
      level: level + 1,
      periods: childPeriods,
      domainStart: parentBounds.start,
      domainEnd: parentBounds.end,
      activePeriod: activePath[level],
    });
  }

  return { activePath, rows };
}

function durationInDays(period: DashaPeriodNode) {
  const { start, end } = periodBounds(period);
  return Math.max(0, (end - start) / 86_400_000);
}

function formatDuration(period: DashaPeriodNode) {
  return formatDashaDuration(durationInDays(period));
}

function percentageAt(activeTime: number, start: number, end: number) {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.max(0, Math.min(100, ((activeTime - start) / (end - start)) * 100));
}

function mahaSiblings(period: DashaPeriodNode) {
  const activeIndex = DASHA_LORDS.findIndex(({ lord }) => lord === period.lord);
  if (activeIndex < 0) return [period];

  const yearMs = (period.yearLengthDays || 365.2425) * 86_400_000;
  const currentBounds = periodBounds(period);
  const birthTime = Date.parse(period.start);
  const cycleStart = currentBounds.start -
    DASHA_LORDS.slice(0, activeIndex).reduce((years, item) => years + item.years, 0) * yearMs;
  let elapsedYears = 0;

  return DASHA_LORDS.map(({ lord, years }) => {
    const start = cycleStart + elapsedYears * yearMs;
    elapsedYears += years;
    const end = cycleStart + elapsedYears * yearMs;
    const isBirthMaha = period.clipped && lord === period.lord && currentBounds.start < birthTime;
    return {
      ...period,
      id: `maha:${lord}:${new Date(start).toISOString()}`,
      lord,
      start: new Date(start).toISOString(),
      end: new Date(end).toISOString(),
      durationYears: years,
      details: isBirthMaha
        ? { ...period.details, preBirthEnd: new Date(birthTime).toISOString() }
        : undefined,
      subPeriods: [],
    };
  });
}

function formatChipDuration(period: DashaPeriodNode) {
  return formatDashaDuration(durationInDays(period))
    .replace(/\byrs?\b/g, "y")
    .replace(/\bdays?\b/g, "d")
    .replace(/\bhrs?\b/g, "h");
}

function mobileSelectionPath(
  activePath: DashaPeriodNode[],
  period: DashaPeriodNode,
  level: number,
  system: DashaSystem,
  activeTime: number,
  labels: string[],
) {
  const path = [...activePath.slice(0, level), period];
  let selected = period;
  for (let depth = level + 1; depth < labels.length; depth += 1) {
    const children = getTimelineChildren(selected, system);
    const child = children.find((candidate) => isActiveAt(candidate, activeTime)) ?? children[0];
    if (!child) break;
    path.push(child);
    selected = child;
  }
  return path;
}

function MobileVimshottariTimeline({
  activeTime,
  activePath,
  labels,
  timezone,
  showSookshma,
  onToggleSookshma,
  selectedPath,
  onSelectPath,
}: {
  activeTime: number;
  activePath: DashaPeriodNode[];
  labels: string[];
  timezone: string;
  showSookshma: boolean;
  onToggleSookshma: () => void;
  selectedPath: DashaPeriodNode[] | null;
  onSelectPath: (path: DashaPeriodNode[]) => void;
}) {
  const rows = useMemo(() => labels.map((label, level) => {
    const activePeriod = activePath[level];
    const parent = activePath[level - 1];
    const siblings = level === 0 && activePeriod
      ? mahaSiblings(activePeriod)
      : parent ? getTimelineChildren(parent, "vimshottari") : [];
    return { label, level, siblings, activePeriod };
  }), [activePath, labels]);
  const activeIds = rows.map(({ activePeriod }) => activePeriod?.id ?? "").join("|");
  const activeChipRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const siblingStripRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    activeChipRefs.current.forEach((element, level) => {
      const strip = siblingStripRefs.current[level];
      if (!element || !strip) return;
      const sidePadding = Math.max(0, (strip.clientWidth - element.offsetWidth) / 2);
      strip.style.paddingInline = `${sidePadding}px`;
      element.scrollIntoView({ inline: "center", block: "nearest" });
    });
  }, [activeIds]);

  const summary = formatCurrentDasha(activePath);

  return (
    <section aria-label="Dasha timeline" className="space-y-4 rounded-xl border border-border bg-card px-3 py-4 text-card-foreground">
      <header className="flex flex-col items-center gap-2 text-center">
        <h3 className="text-sm font-semibold leading-5">{summary}</h3>
        <button
          type="button"
          aria-pressed={showSookshma}
          onClick={onToggleSookshma}
          className="min-h-8 rounded-md border border-border px-2.5 py-1 text-[10px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50"
        >
          {showSookshma ? "Hide Sookshma (4th level)" : "Show Sookshma (4th level)"}
        </button>
        <span className="inline-flex rounded-full bg-accent px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-accent-foreground">Now</span>
      </header>

      <div className="space-y-4">
        {rows.map(({ label, level, siblings, activePeriod }) => {
          if (!activePeriod) return null;
          const bounds = livedPeriodBounds(activePeriod);
          const progress = percentageAt(activeTime, bounds.start, bounds.end);
          const caption = formatActivePeriodCaption(activePeriod, activeTime, timezone);
          const selectedId = selectedPath?.[level]?.id ?? activePath[level]?.id;

          return (
            <section key={label} aria-label={`${label} dasha periods`} className="min-w-0 space-y-2">
              <div className="flex min-w-0 items-baseline justify-between gap-2">
                <h4 className="min-w-0 truncate text-xs font-semibold">
                  <span className="tracking-wide">{label}</span> · {activePeriod.lord}
                </h4>
              </div>

              <div
                role="progressbar"
                aria-label={`${label} ${activePeriod.lord} elapsed`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress)}
                className="relative h-2.5 rounded-full bg-muted"
              >
                <span className="absolute inset-y-0 left-0 rounded-full bg-[#C05A3A]" style={{ width: `${progress}%` }} />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-[#C05A3A]"
                  style={{ left: `${progress}%` }}
                />
              </div>
              <p className="text-[9px] leading-3 tabular-nums text-muted-foreground">{caption}</p>

              <div
                ref={(element) => { siblingStripRefs.current[level] = element; }}
                className="no-scrollbar flex gap-1.5 overflow-x-auto py-1"
              >
                {siblings.map((period) => {
                  const isActive = period.id === activePeriod.id ||
                    (level === 0 && period.lord === activePeriod.lord && isActiveAt(period, activeTime));
                  const isSelected = period.id === selectedId || (level === 0 && isActive && selectedId === activePath[0]?.id);
                  const bounds = periodBounds(period);
                  const preBirth = preBirthRange(period);
                  const preBirthWidth = preBirth
                    ? (preBirth.end - preBirth.start) / (bounds.end - bounds.start) * 100
                    : 0;
                  const birthPosition = preBirth ? preBirthWidth : 0;
                  return (
                    <button
                      key={period.id}
                      ref={isActive ? (element) => { activeChipRefs.current[level] = element; } : undefined}
                      type="button"
                      aria-pressed={isSelected}
                      aria-current={isActive ? "time" : undefined}
                      title={`${period.lord} · ${formatDashaDate(periodBounds(period).start, timezone)} – ${formatDashaDate(periodBounds(period).end, timezone)} (${formatDuration(period)})`}
                      onClick={() => onSelectPath(mobileSelectionPath(activePath, period, level, "vimshottari", activeTime, labels))}
                      className={`relative min-h-11 shrink-0 min-w-[70px] overflow-hidden rounded-lg border px-2.5 py-1.5 text-center text-xs leading-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50 ${
                        isSelected
                          ? "border-[#C05A3A] bg-[#C05A3A]/10 font-semibold text-[#C05A3A]"
                          : mobileColorClassesFor(period, "vimshottari")
                      }`}
                    >
                      {preBirthWidth > 0 && (
                        <>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0"
                            style={{
                              width: `${preBirthWidth}%`,
                              backgroundImage: "repeating-linear-gradient(135deg, transparent 0, transparent 4px, rgba(15, 23, 42, .2) 4px, rgba(15, 23, 42, .2) 6px)",
                            }}
                          />
                          <span
                            aria-hidden="true"
                            title="Birth"
                            className="pointer-events-none absolute inset-y-0 z-10 border-l-2 border-dashed border-slate-600/70"
                            style={{ left: `${birthPosition}%` }}
                          />
                        </>
                      )}
                      <span className="relative z-20">
                        {PLANET_ABBREVIATIONS[period.lord] ?? period.lord.slice(0, 2)} · {formatChipDuration(period)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}

export default function CascadingDashaTimeline({
  periods,
  system,
  activeDate,
  timezone = "UTC",
  selectedPath,
  onSelectPath,
}: {
  periods: DashaPeriodNode[];
  system: DashaSystem;
  activeDate: Date | number;
  timezone?: string;
  selectedPath?: DashaPeriodNode[] | null;
  onSelectPath?: (path: DashaPeriodNode[]) => void;
}) {
  const activeTime = activeDate instanceof Date ? activeDate.getTime() : activeDate;
  const [showSookshma, setShowSookshma] = useState(false);
  const labels = getTimelineLabels(system, showSookshma);
  const { activePath, rows } = useMemo(
    () => buildTimeline(periods, system, activeTime, labels),
    [activeTime, labels.length, periods, system],
  );
  const summary = formatCurrentDasha(activePath);

  return (
    <>
      {system === "vimshottari" && onSelectPath && (
        <div className="md:hidden">
          <MobileVimshottariTimeline
            activeTime={activeTime}
            activePath={activePath}
            labels={labels}
            timezone={timezone}
            showSookshma={showSookshma}
            onToggleSookshma={() => setShowSookshma((visible) => !visible)}
            selectedPath={selectedPath ?? null}
            onSelectPath={onSelectPath}
          />
        </div>
      )}
      <div className={system === "vimshottari" ? "hidden md:block" : undefined}>
        <section aria-label="Dasha timeline" className="space-y-3 rounded-xl border border-border bg-card px-3 py-4 sm:px-4">
          <div className="flex flex-col items-center gap-2 text-center">
            <h3 className="text-sm font-semibold">{summary}</h3>
            {system === "vimshottari" && (
              <button
                type="button"
                aria-pressed={showSookshma}
                onClick={() => setShowSookshma((visible) => !visible)}
                className="min-h-8 rounded-md border border-border px-2.5 py-1 text-[10px] font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50"
              >
                {showSookshma ? "Hide Sookshma (4th level)" : "Show Sookshma (4th level)"}
              </button>
            )}
            <div className="flex items-center justify-center gap-2">
              <p className="text-[10px] text-muted-foreground">Maha window · active parent subperiods</p>
              <span className="rounded bg-accent px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-accent-foreground">Now</span>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="w-28 shrink-0 space-y-2">
              {rows.map(({ label }) => <div key={label} className="flex h-24 items-center text-[10px] font-medium text-muted-foreground">{label}</div>)}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              {rows.map((row) => {
                const domainDuration = row.domainEnd - row.domainStart;
                const nowPercent = percentageAt(activeTime, row.domainStart, row.domainEnd);
                const activeCaption = row.activePeriod
                  ? formatActivePeriodCaption(row.activePeriod, activeTime, timezone)
                  : null;

                return (
                  <div key={row.label} className="relative h-24 overflow-visible" aria-label={`${row.label} periods`}>
                    <div className="absolute inset-x-0 top-8 flex h-8 overflow-visible rounded-md bg-muted/50 ring-1 ring-inset ring-border/70">
                      {row.periods.map((period) => {
                        const bounds = periodBounds(period);
                        const visibleStart = Math.max(bounds.start, row.domainStart);
                        const visibleEnd = Math.min(bounds.end, row.domainEnd);
                        const duration = Math.max(0, visibleEnd - visibleStart);
                        const width = domainDuration > 0 ? duration / domainDuration * 100 : 0;
                        if (width <= 0) return null;

                        const active = isActiveAt(period, activeTime);
                        const durationLabel = width < 8
                          ? formatChipDuration(period)
                          : formatDuration(period);
                        const preBirth = preBirthRange(period);
                        const preBirthStart = preBirth ? Math.max(preBirth.start, visibleStart) : Number.NaN;
                        const visiblePreBirthEnd = preBirth ? Math.min(preBirth.end, visibleEnd) : Number.NaN;
                        const preBirthWidth = preBirth && visiblePreBirthEnd > preBirthStart
                          ? (visiblePreBirthEnd - preBirthStart) / duration * 100
                          : 0;
                        const birthPosition = preBirthWidth > 0
                          ? (visiblePreBirthEnd - visibleStart) / duration * 100
                          : 0;

                        return (
                          <div
                            key={period.id}
                            title={`${period.lord} · ${formatDashaDate(bounds.start, timezone)} – ${formatDashaDate(bounds.end, timezone)} (${durationLabel})`}
                            className="relative h-full shrink-0"
                            style={{ width: `${width}%` }}
                          >
                            <span className="absolute -top-6 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap text-[10px] font-medium text-muted-foreground">
                              {durationLabel}
                            </span>
                            <div className={`relative flex h-full w-full items-center justify-center overflow-hidden border-r px-0.5 text-xs font-medium transition-colors duration-200 ${colorClassesFor(period, system)} ${active ? "ring-1 ring-inset ring-current/40" : ""}`}>
                              {preBirthWidth > 0 && (
                                <>
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-y-0 z-0"
                                    style={{
                                      left: `${(preBirthStart - visibleStart) / duration * 100}%`,
                                      width: `${preBirthWidth}%`,
                                      backgroundImage: "repeating-linear-gradient(135deg, transparent 0, transparent 4px, rgba(15, 23, 42, .2) 4px, rgba(15, 23, 42, .2) 6px)",
                                    }}
                                  />
                                  <span
                                    aria-label="Birth"
                                    title="Birth"
                                    className="pointer-events-none absolute inset-y-0 z-10 border-l-2 border-dashed border-slate-600/70"
                                    style={{ left: `${birthPosition}%` }}
                                  />
                                </>
                              )}
                              <span className="relative z-20 truncate">
                                {abbreviationFor(period, system)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      {row.periods.length > 0 && domainDuration > 0 && (
                        <div
                          aria-label={`${row.label} current datetime`}
                          className="pointer-events-none absolute left-0 top-0 z-30 -translate-x-1/2"
                          style={{ left: `${nowPercent}%` }}
                        >
                          <span className="mx-auto block h-1 w-px bg-[#C05A3A]" />
                          <span className="block h-0 w-0 border-x-[4px] border-t-[5px] border-x-transparent border-t-[#C05A3A]" />
                        </div>
                      )}
                    </div>
                    {activeCaption && (
                      <p className="absolute inset-x-0 bottom-0 text-[9px] leading-3 tabular-nums text-muted-foreground">
                        {activeCaption}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
