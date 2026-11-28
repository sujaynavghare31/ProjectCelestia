"use client";

import { useEffect, useMemo, useState } from "react";
import type { EphemerisResponse, PlanetPosition } from "@/lib/kundali-types";
import { fetchEphemeris } from "@/lib/astrology/ephemeris-client";
import {
  DEFAULT_NAVAMSA_COUNTS,
  NADIAMSA_METHODS,
  SIGNS,
  amshaOf,
  countNavamsa,
  formatDegreeMinutes,
  nadiamsaName,
  nadiamsaNeighbours,
  nadiamsaOf,
  navamsaInfo,
  navamsaNumber,
  type NadiamsaMethod,
} from "@/src/lib/nadi/navamsa";

const BODY_ORDER = ["Ascendant", "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
const TRANSIT_BODIES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"];
const SHORT: Record<string, string> = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke", Uranus: "Ur", Neptune: "Ne", Pluto: "Pl" };
type TransitMode = "off" | "custom" | "current";

function nowLocal(timezone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

function shiftText(minutes: number | null) {
  if (minutes === null) return "—";
  if (minutes === 0) return "birth time";
  const seconds = Math.round(Math.abs(minutes) * 60);
  return `${minutes < 0 ? "−" : "+"} ${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, "0")} s`;
}

function shiftedTime(time: string, minutes: number | null) {
  if (minutes === null) return "—";
  const [h = 0, m = 0, s = 0] = time.split(":").map(Number);
  const total = Math.round(((h * 60 + m) * 60 + s) + minutes * 60);
  const wrapped = ((total % 86400) + 86400) % 86400;
  return [Math.floor(wrapped / 3600), Math.floor((wrapped % 3600) / 60), wrapped % 60].map((part) => String(part).padStart(2, "0")).join(":");
}

const cell = "border-t border-border px-2 py-1.5";

export default function NadiPanel({ ascendant, planets, time, chartInput }: { ascendant: PlanetPosition; planets: PlanetPosition[]; time: string; chartInput?: EphemerisResponse["input"] }) {
  const bodies = useMemo(() => BODY_ORDER
    .map((name) => (name === "Ascendant" ? ascendant : planets.find((planet) => planet.name === name)))
    .filter((body): body is PlanetPosition => Boolean(body)), [ascendant, planets]);

  const [countFrom, setCountFrom] = useState("Moon");
  const [counts, setCounts] = useState<number[]>(DEFAULT_NAVAMSA_COUNTS);
  const [newCount, setNewCount] = useState("");
  const [method, setMethod] = useState<NadiamsaMethod>("fixed-reverse");
  const [transitMode, setTransitMode] = useState<TransitMode>("off");
  const [customDate, setCustomDate] = useState("");
  const [customTime, setCustomTime] = useState("12:00");
  const [transit, setTransit] = useState<{ planets: PlanetPosition[]; label: string; loading: boolean; error: string | null }>({ planets: [], label: "", loading: false, error: null });

  useEffect(() => {
    if (transitMode === "off" || !chartInput) { setTransit({ planets: [], label: "", loading: false, error: null }); return; }
    const moment = transitMode === "current" ? nowLocal(chartInput.timezone) : { date: customDate, time: customTime };
    if (!moment.date) return;
    let active = true;
    setTransit((current) => ({ ...current, loading: true, error: null }));
    fetchEphemeris({ ...chartInput, date: moment.date, time: moment.time.length === 5 ? `${moment.time}:00` : moment.time })
      .then((result) => { if (active) setTransit({ planets: result.planets, label: `${moment.date} ${moment.time}`, loading: false, error: null }); })
      .catch((error: unknown) => { if (active) setTransit({ planets: [], label: "", loading: false, error: error instanceof Error ? error.message : "Transit unavailable" }); });
    return () => { active = false; };
  }, [transitMode, customDate, customTime, chartInput]);
  const transitIn = (navamsa: number) => transit.planets
    .filter((planet) => TRANSIT_BODIES.includes(planet.name) && navamsaNumber(planet.longitude) === navamsa)
    .map((planet) => `${SHORT[planet.name] ?? planet.name}${planet.motion === "R" ? "℞" : ""}`)
    .join(" ") || "—";

  useEffect(() => {
    setCounts(readStorage("celestia-navamsa-counts", DEFAULT_NAVAMSA_COUNTS));
    setMethod(readStorage<NadiamsaMethod>("celestia-nadiamsa-method", "fixed-reverse"));
  }, []);
  useEffect(() => writeStorage("celestia-navamsa-counts", counts), [counts]);
  useEffect(() => writeStorage("celestia-nadiamsa-method", method), [method]);

  const source = bodies.find((body) => body.name === countFrom) ?? bodies[0];
  const start = navamsaNumber(source.longitude);
  const startInfo = navamsaInfo(start);
  const lagnaNadi = nadiamsaOf(ascendant.longitude, method);
  const neighbours = nadiamsaNeighbours(ascendant.longitude, Math.abs(ascendant.speed || 0), method);
  const secondsPerNadiamsa = ascendant.speed ? (0.2 / Math.abs(ascendant.speed)) * 86400 : null;

  const addCount = () => {
    const value = Number(newCount);
    if (Number.isInteger(value) && value >= 1 && value <= 108 && !counts.includes(value)) setCounts([...counts, value].sort((a, b) => a - b));
    setNewCount("");
  };

  return (
    <div className="space-y-4">
      {/* 1. 108 navamsa counting */}
      <section className="rounded-xl border border-border bg-card p-4" aria-labelledby="nadi-count-heading">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-muted-foreground">Transit</span>
          <div role="group" aria-label="Transit overlay" className="inline-flex rounded-lg border border-border p-0.5">
            {(["off", "custom", "current"] as const).map((mode) => <button key={mode} type="button" aria-pressed={transitMode === mode} onClick={() => { setTransitMode(mode); if (mode === "custom" && !customDate && chartInput) setCustomDate(nowLocal(chartInput.timezone).date); }} className={`rounded-md px-3 py-1 ${transitMode === mode ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{mode === "off" ? "Off" : mode === "custom" ? "Custom transit" : "Current"}</button>)}
          </div>
          {transitMode === "custom" && <>
            <input type="date" aria-label="Transit date" value={customDate} onChange={(event) => setCustomDate(event.target.value)} className="h-8 rounded-md border border-input bg-card px-2" />
            <input type="time" aria-label="Transit time" value={customTime} onChange={(event) => setCustomTime(event.target.value)} className="h-8 rounded-md border border-input bg-card px-2" />
          </>}
          {transit.loading && <span className="text-muted-foreground">Calculating transit…</span>}
          {transit.error && <span className="text-destructive">{transit.error}</span>}
          {!transit.loading && transit.label && <span className="text-muted-foreground">Transit at {transit.label}</span>}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 id="nadi-count-heading" className="text-sm font-semibold">108 Navamsa (pada) counting</h3>
            <p className="text-xs text-muted-foreground">Each navamsa = 3°20′ = one pada. Counting is inclusive: start is the 1st, so new = n + k − 1 (minus 108 above 108).</p>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">Count from
            <select aria-label="Count navamsas from" value={countFrom} onChange={(event) => setCountFrom(event.target.value)} className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground">
              {bodies.map((body) => <option key={body.name} value={body.name}>{body.name}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-3 max-w-full overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr><th className="px-2 py-1.5">Count</th><th>Navamsa</th><th>Span</th><th>Nakshatra-pada</th><th>D9 sign</th><th>Amsha (D1→D9)</th>{transitMode !== "off" && <th>Transiting planets</th>}<th /></tr>
            </thead>
            <tbody>
              <tr className="bg-muted/40 font-semibold">
                <td className={cell}>{source.name}</td><td className={cell}>{start}</td>
                <td className={cell}>{SIGNS[startInfo.sign]} {formatDegreeMinutes(startInfo.fromDegree)} – {formatDegreeMinutes(startInfo.toDegree)}</td>
                <td className={cell}>{startInfo.nakshatra} {startInfo.pada}</td><td className={cell}>{SIGNS[startInfo.d9Sign]}</td>
                <td className={cell}>{startInfo.amshaHouse}. {startInfo.amsha}</td>{transitMode !== "off" && <td className={`${cell} text-cyan-700 dark:text-cyan-300`}>{transitIn(start)}</td>}<td className={cell} />
              </tr>
              {counts.map((count) => {
                const info = navamsaInfo(countNavamsa(start, count));
                return (
                  <tr key={count}>
                    <td className={cell}>{count}</td>
                    <td className={`${cell} font-semibold`}>{info.number}</td>
                    <td className={cell}>{SIGNS[info.sign]} {formatDegreeMinutes(info.fromDegree)} – {formatDegreeMinutes(info.toDegree)}</td>
                    <td className={cell}>{info.nakshatra} {info.pada} <span className="text-muted-foreground">({info.nakshatraLord})</span></td>
                    <td className={cell}>{SIGNS[info.d9Sign]} <span className="text-muted-foreground">({info.d9Lord})</span></td>
                    <td className={cell} title={info.amshaMeaning}>{info.amshaHouse}. {info.amsha}</td>
                    {transitMode !== "off" && <td className={`${cell} font-semibold text-cyan-700 dark:text-cyan-300`}>{transitIn(info.number)}</td>}
                    <td className={cell}><button type="button" onClick={() => setCounts(counts.filter((item) => item !== count))} className="text-muted-foreground hover:text-destructive" aria-label={`Remove count ${count}`}>✕</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          <input type="number" min={1} max={108} value={newCount} onChange={(event) => setNewCount(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") addCount(); }} placeholder="Add count (1–108)" className="h-8 w-36 rounded-md border border-input bg-card px-2" aria-label="Add navamsa count" />
          <button type="button" onClick={addCount} className="h-8 rounded-md border border-border px-3">Add</button>
          <button type="button" onClick={() => setCounts(DEFAULT_NAVAMSA_COUNTS)} className="h-8 rounded-md border border-border px-3">Reset 36 · 64 · 72 · 96</button>
          <span className="text-muted-foreground">The 64th navamsa from the Moon is the classical Khara navamsa.</span>
        </div>
      </section>

      {/* 2. Amsha D1 → D9 */}
      <section className="rounded-xl border border-border bg-card p-4" aria-labelledby="nadi-amsha-heading">
        <h3 id="nadi-amsha-heading" className="text-sm font-semibold">Amsha of Lagna &amp; planets (D1 → D9)</h3>
        <p className="text-xs text-muted-foreground">Count from the D1 sign to the D9 sign: 1 Lagnamsha (vargottama), 2 Dhanamsha … 12 Vyayamsha. Example: D1 Aries, D9 Leo → 5th → Putramsha.</p>
        <div className="mt-3 max-w-full overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="text-muted-foreground"><tr><th className="px-2 py-1.5">Body</th><th>D1 sign</th><th>Navamsa no.</th><th>Navamsa in sign</th><th>D9 sign</th><th>Amsha</th><th>Signifies</th></tr></thead>
            <tbody>
              {bodies.map((body) => {
                const info = amshaOf(body.longitude);
                return (
                  <tr key={body.name}>
                    <td className={`${cell} font-medium`}>{body.name}</td>
                    <td className={cell}>{SIGNS[info.sign]} {formatDegreeMinutes(body.longitude % 30)}</td>
                    <td className={cell}>{info.number}</td>
                    <td className={cell}>{info.navamsaInSign} / 9</td>
                    <td className={cell}>{SIGNS[info.d9Sign]}</td>
                    <td className={`${cell} font-semibold ${info.amshaHouse === 1 ? "text-amber-700 dark:text-amber-300" : ""}`}>{info.amshaHouse}. {info.amsha}{info.amshaHouse === 1 ? " (vargottama)" : ""}</td>
                    <td className={`${cell} text-muted-foreground`}>{info.amshaMeaning}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Chandra Kala Nadi */}
      <section className="rounded-xl border border-border bg-card p-4" aria-labelledby="nadi-ckn-heading">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 id="nadi-ckn-heading" className="text-sm font-semibold">Chandra Kala Nadi · Lagna nadiamsa (D150)</h3>
            <p className="text-xs text-muted-foreground">Each sign = 150 nadiamsas of 12′. Readings depend on the exact Lagna, so check the neighbouring nadiamsas against past events to rectify the birth time.</p>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">Counting method
            <select aria-label="Nadiamsa counting method" value={method} onChange={(event) => setMethod(event.target.value as NadiamsaMethod)} className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground">
              {NADIAMSA_METHODS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <div className="rounded-lg bg-muted/40 p-2"><dt className="text-muted-foreground">Lagna</dt><dd className="font-semibold">{SIGNS[lagnaNadi.sign]} {formatDegreeMinutes(lagnaNadi.degree)}</dd></div>
          <div className="rounded-lg bg-muted/40 p-2"><dt className="text-muted-foreground">Nadiamsa</dt><dd className="font-semibold">{lagnaNadi.number} · {nadiamsaName(lagnaNadi.number)}</dd></div>
          <div className="rounded-lg bg-muted/40 p-2"><dt className="text-muted-foreground">Span in sign</dt><dd className="font-semibold">{formatDegreeMinutes((lagnaNadi.part - 1) * 0.2)} – {formatDegreeMinutes(lagnaNadi.part * 0.2)} ({Math.round(((lagnaNadi.degree - (lagnaNadi.part - 1) * 0.2) / 0.2) * 100)}% through)</dd></div>
          <div className="rounded-lg bg-muted/40 p-2"><dt className="text-muted-foreground">One nadiamsa ≈</dt><dd className="font-semibold">{secondsPerNadiamsa ? `${Math.round(secondsPerNadiamsa)} s of birth time` : "—"}</dd></div>
        </dl>
        <div className="mt-3 max-w-full overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="text-muted-foreground"><tr><th className="px-2 py-1.5">Step</th><th>Nadiamsa</th><th>Name</th><th>Lagna at middle</th><th>Time shift</th><th>Birth time for it</th></tr></thead>
            <tbody>
              {neighbours.map((row) => (
                <tr key={row.step} className={row.step === 0 ? "bg-muted/40 font-semibold" : undefined}>
                  <td className={cell}>{row.step > 0 ? `+${row.step}` : row.step}</td>
                  <td className={cell}>{row.number ?? "other sign"}</td>
                  <td className={cell}>{row.name}</td>
                  <td className={cell}>{row.number ? `${SIGNS[lagnaNadi.sign]} ${formatDegreeMinutes(row.middleDegree)}` : ""}</td>
                  <td className={cell}>{shiftText(row.minutesShift)}</td>
                  <td className={cell}>{shiftedTime(time, row.minutesShift)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">Planets&apos; nadiamsas: {bodies.filter((body) => body.name !== "Ascendant").map((body) => { const n = nadiamsaOf(body.longitude, method).number; return `${body.symbol ?? body.name} ${n}`; }).join(" · ")}</p>
      </section>
    </div>
  );
}
