"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Sparkles, Sun } from "lucide-react";
import type { BirthProfile } from "@/lib/kundali-store";
import type { NodeType, PlanetPosition, ZodiacMode } from "@/lib/kundali-types";
import { getAyanamsaLabel as ayanamsaLabel } from "@/lib/ayanamsa-options";
import EphemerisLoader from "@/components/dashboard-tabs/ephemeris-loader";

const PLANET_COLORS: Record<string, string> = {
  Sun: "text-amber-700", Moon: "text-slate-500", Mars: "text-red-700", Mercury: "text-emerald-700",
  Jupiter: "text-orange-700", Venus: "text-pink-700", Saturn: "text-indigo-700", Rahu: "text-stone-700",
  Ketu: "text-stone-600", Uranus: "text-sky-700", Neptune: "text-blue-700", Pluto: "text-violet-700",
};
const SIGN_LIST = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const CALENDAR_BODIES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"];
// Classical combustion orbs (Surya Siddhanta); retrograde Mercury 12°, Venus 8°.
const COMBUST_ORB: Record<string, [number, number]> = { Moon: [12, 12], Mars: [17, 17], Mercury: [14, 12], Jupiter: [11, 11], Venus: [10, 8], Saturn: [15, 15] };
const isCombust = (planet: string, distance: number, retrograde: boolean) => {
  const orb = COMBUST_ORB[planet];
  return orb ? distance <= (retrograde ? orb[1] : orb[0]) : false;
};

type CalendarEvent = { utc: string; planet: string; type: "ingress" | "retrograde"; sign: number; signName: string; retrograde: boolean; sunDistance: number };
type MonthlySnapshot = { month: number; planets: Array<{ name: string; sign: number; signName: string; retrograde: boolean; sunDistance: number }> };
type Period = { planet: string; kind: "retrograde" | "combust"; start: string; end: string; fromPrevYear: boolean; intoNextYear: boolean };
type CalendarPayload = { events: CalendarEvent[]; monthly: MonthlySnapshot[]; periods?: Period[] };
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
  ayanamsa,
  zodiacMode,
  customAyanamsaDegrees,
  nodeType,
}: {
  natalPlanets: PlanetPosition[];
  active: boolean;
  profile: Pick<BirthProfile, "lat" | "lng" | "timezone" | "city">;
  ayanamsa: string;
  zodiacMode: ZodiacMode;
  customAyanamsaDegrees: number;
  nodeType: NodeType;
}) {
  const thisYear = new Date().getFullYear();
  const years = [thisYear - 1, thisYear, thisYear + 1, thisYear + 2];
  const [year, setYear] = useState<number>(thisYear);
  const [payload, setPayload] = useState<CalendarPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestKey = JSON.stringify([year, ayanamsa, zodiacMode, customAyanamsaDegrees, nodeType]);
  const loadedKey = useRef<string | null>(null);

  useEffect(() => {
    if (!active || loadedKey.current === requestKey) return;
    const cached = cache.get(requestKey);
    if (cached) { loadedKey.current = requestKey; setPayload(cached); setError(null); return; }
    let live = true;
    setLoading(true);
    setError(null);
    fetch("/api/transit-calendar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year, zodiacMode, ayanamsa, customAyanamsaDegrees, nodeType }),
    }).then(async (response) => {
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
  }, [active, requestKey, year, zodiacMode, ayanamsa, customAyanamsaDegrees, nodeType]);

  const periods = payload?.periods ?? [];
  const natalSigns = useMemo(() => new Set(natalPlanets.map((planet) => planet.sign)), [natalPlanets]);
  const zodiacLabel = zodiacMode === "tropical" ? "Sayana (tropical)" : `Nirayana · ${ayanamsa === "custom" ? `custom ${customAyanamsaDegrees.toFixed(4)}°` : ayanamsaLabel(ayanamsa)}`;

  return (
    <section className="space-y-6 rounded-[1.5rem] bg-[#FDFBF7] p-5 text-stone-800 sm:p-7" aria-labelledby="transit-calendar-heading">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><h2 id="transit-calendar-heading" className="font-serif text-2xl tracking-wide text-stone-900 sm:text-3xl">Cosmic Transit Calendar</h2><p className="mt-2 max-w-[62ch] text-sm leading-6 text-stone-600">Exact sign ingresses and retrograde / direct stations (to the minute, {profile.timezone} time), combustion and natal-sign activations.</p></div>
        <div className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs text-stone-600 shadow-sm"><Sun className="size-4 text-[#C05A3A]" /> {zodiacLabel} · {nodeType === "true" ? "True" : "Mean"} node <span className="text-stone-400">(from core dashboard)</span></div>
      </header>
      <div className="inline-flex rounded-full border border-stone-200 bg-white/80 p-1 shadow-sm" role="tablist" aria-label="Transit calendar year">
        {years.map((option) => <button key={option} type="button" role="tab" aria-selected={year === option} onClick={() => setYear(option)} className={`rounded-full px-4 py-2 text-xs tracking-wide transition ${year === option ? "bg-[#C05A3A] text-white shadow-md" : "text-stone-500 hover:text-stone-900"}`}>{option}</button>)}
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
              const events = payload.events.filter((event) => event.planet !== "Ketu" && localMonth(event.utc, profile.timezone) === month);
              return (
                <article key={name} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-4 border-b border-stone-200 pb-4">
                    <h3 className="font-serif text-xl tracking-wide text-stone-900">{name}</h3>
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
                          {event.type === "ingress" && natalSigns.has(event.sign) && <Sparkles className="mt-1 size-4 shrink-0 text-[#C05A3A]" aria-label="Enters a sign holding natal planets" />}
                        </div>
                      );
                    }) : <p className="py-5 text-sm leading-6 text-stone-500">No ingress or station this month (Moon excluded).</p>}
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
            <h3 className="font-serif text-lg tracking-wide text-stone-900">Positions on 15 December {year}</h3>
            <div className="mt-3 flex flex-wrap gap-2">{payload.monthly[11]?.planets.map((planet) => <span key={planet.name} className={`rounded-full bg-white px-3 py-1.5 text-xs shadow-sm ${PLANET_COLORS[planet.name]}`}>{planet.name} · {planet.signName}{planet.retrograde && planet.name !== "Rahu" && planet.name !== "Ketu" ? " · R" : ""}</span>)}</div>
          </div>
        </>
      )}
      <p className="text-center text-[11px] leading-5 tracking-wide text-stone-500">✦ = ingress into a sign that holds natal planets. Combustion orbs: Moon 12°, Mars 17°, Mercury 14° (12° R), Jupiter 11°, Venus 10° (8° R), Saturn 15°. Bodies used: {CALENDAR_BODIES.join(", ")}.</p>
    </section>
  );
}
