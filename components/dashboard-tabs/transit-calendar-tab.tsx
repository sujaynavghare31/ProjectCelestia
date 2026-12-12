"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Sparkles, Sun } from "lucide-react";
import type { BirthProfile } from "@/lib/kundali-store";
import type { NodeType, PlanetPosition, ZodiacMode } from "@/lib/kundali-types";
import { getAyanamsaLabel, AYANAMSA_OPTIONS } from "@/lib/ayanamsa-options";
import { CustomAyanamsaInput } from "@/components/ui/custom-ayanamsa-input";
import { useKundaliStore } from "@/lib/kundali-store";
import { CUSTOM_AYANAMSA_FALLBACK } from "@/lib/ayanamsa-utils";
import {
  createTransitCalendarUrl,
  DEFAULT_TRANSIT_CALENDAR_SETTINGS,
  getTransitSnapshotDate,
} from "@/lib/astrology/transit-calendar-client";
import {
  formatNatalActivation,
  shouldShowTransitEvent,
  shouldShowTransitPlanet,
  shouldShowTransitPeriod,
  type TransitPlanetFilter,
} from "@/lib/astrology/transit-calendar-filters";
import EphemerisLoader from "@/components/dashboard-tabs/ephemeris-loader";

const PLANET_COLORS: Record<string, string> = {
  Sun: "text-amber-700", Moon: "text-slate-500", Mars: "text-red-700", Mercury: "text-emerald-700",
  Jupiter: "text-orange-700", Venus: "text-pink-700", Saturn: "text-indigo-700", Rahu: "text-stone-700",
  Ketu: "text-stone-600", Uranus: "text-sky-700", Neptune: "text-blue-700", Pluto: "text-violet-700",
};
const SIGN_LIST = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const CALENDAR_BODIES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"];
const QUICK_YEARS = [2025, 2026, 2027, 2028];
const FILTER_PRESETS: Array<{ value: TransitPlanetFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "major", label: "Major (Sa, Ju, Ra/Ke)" },
  { value: "inner", label: "Inner (Su, Ma, Me, Ve)" },
  { value: "retrograde-combust", label: "Retrograde & Combust" },
];
// Classical combustion orbs (Surya Siddhanta); retrograde Mercury 12°, Venus 8°.
const COMBUST_ORB: Record<string, [number, number]> = { Moon: [12, 12], Mars: [17, 17], Mercury: [14, 12], Jupiter: [11, 11], Venus: [10, 8], Saturn: [15, 15] };
const isCombust = (planet: string, distance: number, retrograde: boolean) => {
  const orb = COMBUST_ORB[planet];
  return orb ? distance <= (retrograde ? orb[1] : orb[0]) : false;
};

type CalendarEvent = { utc: string; planet: string; type: "ingress" | "retrograde"; sign: number; signName: string; retrograde: boolean; sunDistance: number };
type MonthlySnapshot = { month: number; planets: Array<{ name: string; longitude: number; sign: number; signName: string; retrograde: boolean; sunDistance: number }> };
type Period = { planet: string; kind: "retrograde" | "combust"; start: string; end: string; fromPrevYear: boolean; intoNextYear: boolean };
type CalendarPayload = {
  events: CalendarEvent[];
  monthly: MonthlySnapshot[];
  periods?: Period[];
  snapshot?: { date: string; planets: MonthlySnapshot["planets"] };
};
const cache = new Map<string, CalendarPayload>();

function localStamp(utc: string, timezone: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: timezone, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(utc));
  } catch {
    return utc.slice(0, 16).replace("T", " ");
  }
}

function localDay(utc: string, timezone: string) {
  try { return new Intl.DateTimeFormat("en-GB", { timeZone: timezone, day: "2-digit", month: "short" }).format(new Date(utc)); } catch { return utc.slice(0, 10); }
}

function localMonth(utc: string, timezone: string) {
  try {
    return Number(new Intl.DateTimeFormat("en-US", { timeZone: timezone, month: "numeric" }).format(new Date(utc))) - 1;
  } catch {
    return new Date(utc).getUTCMonth();
  }
}

export default function TransitCalendarTab({
  natalPlanets,
  active,
  profile,
  customAyanamsaDegrees,
  ayanamsaDegrees,
}: {
  natalPlanets: PlanetPosition[];
  active: boolean;
  profile: Pick<BirthProfile, "lat" | "lng" | "timezone" | "city">;
  customAyanamsaDegrees: number;
  ayanamsaDegrees?: number;
}) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState<number>(thisYear);
  const [payload, setPayload] = useState<CalendarPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ayanamsa, setAyanamsa] = useState<string>(DEFAULT_TRANSIT_CALENDAR_SETTINGS.ayanamsa);
  const [zodiacMode, setZodiacMode] = useState<ZodiacMode>(DEFAULT_TRANSIT_CALENDAR_SETTINGS.zodiacMode);
  const [calendarNodeType, setCalendarNodeType] = useState<NodeType>(DEFAULT_TRANSIT_CALENDAR_SETTINGS.nodeType);
  const customAyanamsaInitialized = useKundaliStore((state) => state.customAyanamsaInitialized);
  const setStoredCustomAyanamsa = useKundaliStore((state) => state.setCustomAyanamsaDegrees);
  const [customDegrees, setCustomDegrees] = useState(() => (
    customAyanamsaInitialized ? customAyanamsaDegrees : ayanamsaDegrees ?? CUSTOM_AYANAMSA_FALLBACK
  ));
  const [customDegreesOverridden, setCustomDegreesOverridden] = useState(false);
  const [filter, setFilter] = useState<TransitPlanetFilter>("all");
  const [showOuterPlanets, setShowOuterPlanets] = useState(false);
  const today = new Date();
  const snapshotDate = getTransitSnapshotDate(year, today);
  const requestKey = createTransitCalendarUrl(year, {
    ayanamsa,
    zodiacMode,
    customAyanamsaDegrees: customDegrees,
    nodeType: calendarNodeType,
  }, snapshotDate);
  const loadedKey = useRef<string | null>(null);

  useEffect(() => {
    if (customDegreesOverridden) return;
    setCustomDegrees(customAyanamsaInitialized
      ? customAyanamsaDegrees
      : ayanamsaDegrees ?? CUSTOM_AYANAMSA_FALLBACK);
  }, [customAyanamsaInitialized, customAyanamsaDegrees, ayanamsaDegrees, customDegreesOverridden]);

  useEffect(() => {
    if (!active || loadedKey.current === requestKey) return;
    const cached = cache.get(requestKey);
    if (cached) { loadedKey.current = requestKey; setPayload(cached); setError(null); return; }
    let live = true;
    setLoading(true);
    setError(null);
    fetch(requestKey).then(async (response) => {
      const json = await response.json() as CalendarPayload & { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Unable to load transit calendar.");
      return json;
    }).then((json) => {
      if (!live) return;
      cache.set(requestKey, json);
      loadedKey.current = requestKey;
      setPayload(json);
    }).catch((requestError: unknown) => {
      if (live) setError(requestError instanceof Error ? requestError.message : "Unable to load transit calendar.");
    }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [active, requestKey]);

  const periods = (payload?.periods ?? []).filter((period) => shouldShowTransitPeriod(period, filter, showOuterPlanets));
  const zodiacLabel = zodiacMode === "tropical"
    ? "Sayana"
    : `Nirayana · ${ayanamsa === "custom" ? `Custom ${customDegrees.toFixed(4)}°` : getAyanamsaLabel(ayanamsa)}`;
  const currentMonthName = MONTH_NAMES[today.getMonth()];
  const formattedSnapshotDate = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${payload?.snapshot?.date ?? snapshotDate}T12:00:00Z`));
  const selectCustomDegree = (degrees: number) => {
    setCustomDegrees(degrees);
    setCustomDegreesOverridden(true);
    setStoredCustomAyanamsa(degrees);
  };
  const jumpToCurrentMonth = () => {
    document.getElementById(`transit-month-${today.getMonth()}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="space-y-6 rounded-[1.5rem] bg-[#FDFBF7] p-5 text-stone-800 sm:p-7" aria-labelledby="transit-calendar-heading">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="transit-calendar-heading" className="font-serif text-2xl tracking-wide text-stone-900 sm:text-3xl">Cosmic Transit Calendar</h2>
            <p className="mt-2 max-w-[62ch] text-sm leading-6 text-stone-600">Exact sign ingresses and retrograde / direct stations (to the minute, {profile.timezone} time), combustion and natal-sign activations.</p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-stone-600" title="A transit entering a sign with natal planets activates those planets.">
              <Sparkles aria-hidden="true" className="size-3.5 text-[#B44E2F]" />
              Natal activation: transit enters a sign occupied by natal planets.
            </p>
          </div>
          <div className="flex max-w-full flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-white px-2.5 py-2 shadow-sm">
            <label className="flex items-center gap-1.5 text-xs text-stone-600">
              <span className="sr-only">Ayanamsa</span>
              <Sun aria-hidden="true" className="size-3.5 shrink-0 text-[#C05A3A]" />
              <select
                aria-label="Transit calendar ayanamsa"
                value={ayanamsa}
                onChange={(event) => setAyanamsa(event.target.value)}
                className="max-w-[150px] bg-transparent py-1 text-xs font-semibold text-stone-800 outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50"
              >
                {AYANAMSA_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            {ayanamsa === "custom" && zodiacMode === "sidereal" && (
              <span className="inline-flex items-center border-l border-stone-200 pl-1">
                <CustomAyanamsaInput value={customDegrees} onCommit={selectCustomDegree} className="w-[72px]" />
                <span aria-hidden="true" className="font-mono text-[10px] text-stone-500">°</span>
              </span>
            )}
            <label className="flex items-center gap-1.5 border-l border-stone-200 pl-2 text-xs text-stone-600">
              <span className="sr-only">Zodiac</span>
              <select
                aria-label="Transit calendar zodiac"
                value={zodiacMode}
                onChange={(event) => setZodiacMode(event.target.value as ZodiacMode)}
                className="bg-transparent py-1 text-xs font-semibold text-stone-800 outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50"
              >
                <option value="sidereal">Nirayana</option>
                <option value="tropical">Sayana</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5 border-l border-stone-200 pl-2 text-xs text-stone-600">
              <span className="sr-only">Node type</span>
              <select
                aria-label="Transit calendar node type"
                value={calendarNodeType}
                onChange={(event) => setCalendarNodeType(event.target.value as NodeType)}
                className="bg-transparent py-1 text-xs font-semibold text-stone-800 outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50"
              >
                <option value="true">True Node</option>
                <option value="mean">Mean Node</option>
              </select>
            </label>
            <span className="w-full text-[10px] text-stone-500 sm:w-auto">{zodiacLabel}</span>
          </div>
        </div>
      </header>
      <div className="flex flex-col gap-3 border-y border-stone-200/80 py-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-stone-200 bg-white/80 p-1 shadow-sm" role="group" aria-label="Transit calendar year">
            <button type="button" aria-label="Previous year" title="Previous year" onClick={() => setYear((value) => Math.max(1800, value - 1))} className="grid size-8 place-items-center rounded-full text-stone-600 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50">
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            {QUICK_YEARS.map((option) => (
              <button key={option} type="button" aria-pressed={year === option} onClick={() => setYear(option)} className={`min-h-8 rounded-full px-3 text-xs tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50 ${year === option ? "bg-[#C05A3A] text-white shadow-sm" : "text-stone-500 hover:text-stone-900"}`}>{option}</button>
            ))}
            <span className="px-1 text-xs font-semibold tabular-nums text-stone-700" aria-live="polite">{year}</span>
            <button type="button" aria-label="Next year" title="Next year" onClick={() => setYear((value) => Math.min(2200, value + 1))} className="grid size-8 place-items-center rounded-full text-stone-600 transition hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50">
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </div>
          {year === thisYear && (
            <button type="button" onClick={jumpToCurrentMonth} className="min-h-9 rounded-full border border-[#C05A3A]/35 bg-[#FDF2EC] px-3 text-xs font-medium text-[#9F452A] transition hover:bg-[#FBE6DA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50">
              Jump to {currentMonthName}
            </button>
          )}
        </div>
        <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto pb-1 xl:pb-0" aria-label="Planet and event filters">
          {FILTER_PRESETS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`min-h-8 shrink-0 rounded-full border px-3 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50 ${filter === value ? "border-[#C05A3A] bg-[#C05A3A] text-white" : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900"}`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={showOuterPlanets}
            onClick={() => setShowOuterPlanets((visible) => !visible)}
            className={`min-h-8 shrink-0 rounded-full border px-3 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C05A3A]/50 ${showOuterPlanets ? "border-[#C05A3A]/50 bg-[#FDF2EC] text-[#9F452A]" : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900"}`}
          >
            Outer Planets (Ur, Ne, Pl)
          </button>
        </div>
      </div>
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
      {loading || !payload ? (
        <EphemerisLoader title={`Mapping the ${year} sky`} description="Finding exact ingresses and stations…" detail={zodiacLabel} />
      ) : (
        <>
          {periods.length > 0 && (
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h3 className="font-serif text-lg tracking-wide text-stone-900">Retrograde &amp; combust periods {year}</h3>
              <div className="mt-3 grid gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
                {periods.map((pr) => (
                  <p key={`${pr.kind}-${pr.planet}-${pr.start}`} className="flex justify-between gap-3 border-b border-stone-100 pb-1">
                    <span className={PLANET_COLORS[pr.planet]}>{pr.planet} <span className="text-stone-500">{pr.kind === "retrograde" ? "retrograde (vakri)" : "combust (asta)"}</span></span>
                    <span className="whitespace-nowrap text-stone-600">{pr.fromPrevYear ? `before 1 Jan` : localDay(pr.start, profile.timezone)} – {pr.intoNextYear ? "after 31 Dec" : localDay(pr.end, profile.timezone)}</span>
                  </p>
                ))}
              </div>
            </section>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {MONTH_NAMES.map((name, month) => {
              const isCurrentMonth = year === thisYear && month === today.getMonth();
              const events = payload.events.filter((event) => {
                if (event.planet === "Ketu" || localMonth(event.utc, profile.timezone) !== month) return false;
                const combust = isCombust(event.planet, event.sunDistance, event.retrograde);
                return shouldShowTransitEvent({ ...event, combust }, filter, showOuterPlanets);
              });
              return (
                <article
                  id={`transit-month-${month}`}
                  key={name}
                  className={`scroll-mt-24 rounded-2xl border bg-white p-5 shadow-sm ${isCurrentMonth ? "border-[#C05A3A]/55 ring-1 ring-[#C05A3A]/15" : "border-stone-200"}`}
                >
                  <div className="flex items-center justify-between gap-4 border-b border-stone-200 pb-4">
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-xl tracking-wide text-stone-900">{name}</h3>
                      {isCurrentMonth && <span className="rounded-full bg-[#FDF2EC] px-2 py-1 text-[9px] font-semibold tracking-[0.12em] text-[#9F452A]">CURRENT</span>}
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.16em] text-stone-400">{events.length} events</span>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {events.length ? events.map((event) => {
                      const combust = isCombust(event.planet, event.sunDistance, event.retrograde);
                      return (
                        <div key={`${event.utc}-${event.planet}-${event.type}`} className="flex items-start gap-3 py-3">
                          <div className={`mt-1.5 size-2 shrink-0 rounded-full bg-current ${PLANET_COLORS[event.planet] ?? "text-stone-600"}`} />
                          <div className="min-w-0 flex-1">
                            <p className={`font-serif text-base leading-6 ${PLANET_COLORS[event.planet] ?? "text-stone-700"}`}>
                              {event.type === "ingress" ? (event.planet === "Rahu" ? `Rahu enters ${event.signName} · Ketu enters ${SIGN_LIST[(event.sign + 6) % 12]}` : `${event.planet} enters ${event.signName}`) : `${event.planet} ${event.retrograde ? "stations retrograde" : "turns direct"} in ${event.signName}`}
                            </p>
                            <p className="mt-0.5 text-xs tracking-wide text-stone-500">{localStamp(event.utc, profile.timezone)}{combust ? " · combust" : ""}</p>
                          </div>
                          {event.type === "retrograde" && event.retrograde && <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/50 px-2 py-1 text-[10px] uppercase tracking-[0.1em] text-amber-800"><RotateCcw className="size-3" /> Vakri</span>}
                          {event.type === "ingress" && (() => {
                            const activation = formatNatalActivation(event.sign, natalPlanets);
                            return activation ? (
                              <span title={`${activation.title} Destination: ${event.signName}.`} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#C05A3A]/20 bg-[#FDF2EC] px-2 py-1 text-[10px] font-medium text-[#9F452A]">
                                <Sparkles aria-hidden="true" className="size-3" />
                                {activation.label}
                              </span>
                            ) : null;
                          })()}
                        </div>
                      );
                    }) : <p className="py-5 text-sm leading-6 text-stone-500">{filter === "all" && !showOuterPlanets ? "No ingress or station this month (Moon excluded)." : "No events match these filters this month."}</p>}
                  </div>
                  {periods.some((pr) => localMonth(pr.start, profile.timezone) === month && !pr.fromPrevYear) && (
                    <div className="mt-2 flex flex-wrap gap-1.5 border-t border-stone-100 pt-3">
                      {periods.filter((pr) => localMonth(pr.start, profile.timezone) === month && !pr.fromPrevYear).map((pr) => <span key={`${pr.kind}-${pr.planet}-${pr.start}`} className={`rounded-full px-2.5 py-1 text-[10px] ${pr.kind === "retrograde" ? "bg-amber-100/50 text-amber-800" : "bg-stone-100 text-stone-600"}`}>{pr.planet} {pr.kind} {localDay(pr.start, profile.timezone)} – {pr.intoNextYear ? "next year" : localDay(pr.end, profile.timezone)}</span>)}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          <div className="border-t border-stone-200 pt-5">
            <h3 className="font-serif text-lg tracking-wide text-stone-900">
              Positions on {formattedSnapshotDate}
              {year === thisYear ? " (Today)" : ""}
            </h3>
            {year !== thisYear && (
              <p className="mt-1 text-xs text-stone-500">
                {year < thisYear ? `Mid-year snapshot · 1 Jul ${year}` : `Year-end snapshot · 31 Dec ${year}`}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {payload.snapshot?.planets
                .filter((planet) => shouldShowTransitPlanet(planet.name, filter, showOuterPlanets)
                  && (filter !== "retrograde-combust" || planet.retrograde || isCombust(planet.name, planet.sunDistance, planet.retrograde)))
                .map((planet) => <span key={planet.name} className={`rounded-full bg-white px-3 py-1.5 text-xs shadow-sm ${PLANET_COLORS[planet.name]}`}>{planet.name} · {planet.signName}{planet.retrograde && planet.name !== "Rahu" && planet.name !== "Ketu" ? " · R" : ""}</span>)}
            </div>
          </div>
        </>
      )}
      <p className="text-center text-[11px] leading-5 tracking-wide text-stone-500">Combustion orbs: Moon 12°, Mars 17°, Mercury 14° (12° R), Jupiter 11°, Venus 10° (8° R), Saturn 15°. Bodies used: {CALENDAR_BODIES.join(", ")}.</p>
    </section>
  );
}
