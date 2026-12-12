"use client";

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

export function buildLifeTimelineSegments(periods: DashaPeriodNode[]) {
  return periods.filter((period) => period.name === "Maha Dasha" || period.name === "Deha Dasha");
}

export function getSeamLabelLayout(seams: number[], minSpacing = 36) {
  let previous = -Infinity;
  return seams.map((position) => {
    const visible = position - previous >= minSpacing;
    if (visible) previous = position;
    return visible;
  });
}

export default function LifeMahadashaTimeline({
  periods,
  system,
  cycleYears,
  activeDate,
  timezone,
  onSelectPeriod,
  activePeriodId,
}: {
  periods: DashaPeriodNode[];
  system: DashaSystem;
  cycleYears: number;
  activeDate: number;
  timezone: string;
  onSelectPeriod: (period: DashaPeriodNode) => void;
  activePeriodId?: string;
}) {
  const segments = buildLifeTimelineSegments(periods);
  if (!segments.length) return null;
  const birthMs = Date.parse(segments[0].start);
  const endMs = Date.parse(segments.at(-1)!.end);
  const domain = endMs - birthMs;
  const seams = segments.slice(1).map((period) => (Date.parse(period.start) - birthMs) / domain * 100);
  const visibleSeams = getSeamLabelLayout(seams.map((position) => position * 7.6), 36);
  const nowPercent = domain > 0 ? Math.max(0, Math.min(100, (activeDate - birthMs) / domain * 100)) : 0;

  return (
    <section aria-label="Full life Mahadasha timeline" className="rounded-xl border border-border bg-card p-3 sm:p-4">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h3 className="text-sm font-semibold">Full {system === "vimshottari" ? "Vimshottari" : system === "yogini" ? "Yogini" : system === "ashtottari" ? "Ashtottari" : system === "chara" ? "Chara" : "Kalachakra"} Timeline</h3>
        <p className="text-[11px] tabular-nums text-muted-foreground">{cycleYears}-year cycle</p>
      </div>
      <div className="overflow-x-auto pb-7">
        <div className="relative h-24 min-w-[760px]">
          <div className="absolute left-0 right-0 top-4 h-12 overflow-visible rounded-lg border border-border bg-muted/40">
            {segments.map((period) => {
              const start = Date.parse(period.start);
              const end = Date.parse(period.end);
              const width = domain > 0 ? (end - start) / domain * 100 : 0;
              const left = domain > 0 ? (start - birthMs) / domain * 100 : 0;
              const signIndex = ZODIAC_NAMES.findIndex((sign) => sign.toLowerCase() === period.lord.toLowerCase());
              const planet = system === "chara" || system === "kalachakra"
                ? SIGN_LORDS[signIndex >= 0 ? signIndex : 0] ?? "Saturn"
                : YOGINI[period.lord] ?? period.lord;
              const style = PLANET_COLORS[planet] ?? PLANET_COLORS.Saturn;
              const days = Math.max(0, (end - start) / 86_400_000);
              const birthAge = Math.max(0, (start - birthMs) / 86_400_000 / 365.2425);
              const endAge = Math.max(0, (end - birthMs) / 86_400_000 / 365.2425);
              const active = period.id === activePeriodId;
              return (
                <button
                  key={period.id}
                  type="button"
                  aria-pressed={active}
                  title={`${period.lord}\n${formatDashaDate(start, timezone)} – ${formatDashaDate(end, timezone)}\n${formatDashaDuration(days)}\nAge ${birthAge.toFixed(1)}y – ${endAge.toFixed(1)}y`}
                  onClick={() => onSelectPeriod(period)}
                  className={`absolute top-0 h-full overflow-hidden border-r px-1 text-xs font-semibold transition-colors hover:brightness-[0.98] focus-visible:z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${style} ${active ? "ring-2 ring-inset ring-primary" : ""}`}
                  style={{ left: `${left}%`, width: `${width}%` }}
                >
                  {width >= 5 && <span>{ABBREV[planet] ?? period.lord.slice(0, 2)}</span>}
                </button>
              );
            })}
            <div className="pointer-events-none absolute inset-y-0 z-30" style={{ left: `${nowPercent}%` }}>
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-[#C05A3A]">NOW</span>
              <span className="block h-full w-px -translate-x-1/2 bg-[#C05A3A]" />
              <span className="absolute -bottom-2 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[6px] border-x-transparent border-t-[#C05A3A]" />
            </div>
          </div>
          <div className="absolute left-0 top-16 text-[10px] font-semibold text-muted-foreground">
            <span className="mr-1">Born</span><span className="tabular-nums">{new Date(birthMs).getUTCFullYear()}</span>
          </div>
          {segments.slice(1).map((period, index) => {
            const position = (Date.parse(period.start) - birthMs) / domain * 100;
            if (!visibleSeams[index]) return null;
            return (
              <div
                key={`seam-${period.id}`}
                className="absolute top-[68px] -translate-x-1/2 text-[9px] tabular-nums text-muted-foreground"
                style={{ left: `${position}%` }}
              >
                {formatDashaDate(Date.parse(period.start), timezone).slice(-4)}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
