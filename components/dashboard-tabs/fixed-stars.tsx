"use client";

import { useEffect, useMemo, useState } from "react";
import type { EphemerisResponse, PlanetPosition } from "@/lib/kundali-types";
import { contactReading, nearestStar, starContacts, starTimeline, type StarPosition } from "@/lib/astrology/fixedStarEngine";
import { lunarMansion } from "@/lib/astrology/lunarMansions";
import { POINT_CATALOG } from "@/src/lib/points/catalog";
import { VOCATION_TABLES } from "@/lib/astrology/prediction/vocationTables.generated";
import { STAR_POINT_THEME } from "@/lib/astrology/fixedStars";
const STAR_POINT_THEME_HAS = (point: string) => Boolean(STAR_POINT_THEME[point]);

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const cache = new Map<string, StarPosition[][]>();
const norm = (x: number) => ((x % 360) + 360) % 360;
const dms = (l: number) => { const s = Math.floor(norm(l) / 30); const t = Math.round((norm(l) - s * 30) * 60); return `${Math.floor(t / 60)}°${String(t % 60).padStart(2, "0")}′ ${SIGNS[s].slice(0, 3)}`; };

/** Fixed-star positions for the chart moment (and optional extra Julian days), in the chart's zodiac. */
export function useFixedStars(data: EphemerisResponse | null, extraJds: number[] = []) {
  const [state, setState] = useState<{ sets: StarPosition[][] | null; error: string | null }>({ sets: null, error: null });
  const jds = data ? [data.julianDay, ...extraJds] : [];
  const key = data ? JSON.stringify([jds.map((j) => j.toFixed(3)), data.input.zodiacMode, data.input.ayanamsa, data.input.customAyanamsaDegrees]) : "";
  useEffect(() => {
    if (!data) return;
    const hit = cache.get(key);
    if (hit) { setState({ sets: hit, error: null }); return; }
    let live = true;
    fetch("/api/fixed-stars", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ julianDays: jds, zodiacMode: data.input.zodiacMode === "tropical" ? "tropical" : "sidereal", ayanamsa: data.input.ayanamsa, customAyanamsaDegrees: data.input.customAyanamsaDegrees }) })
      .then(async (r) => { const j = await r.json() as { stars?: StarPosition[][]; error?: string }; if (!r.ok || !j.stars) throw new Error(j.error ?? "Fixed stars unavailable"); return j.stars; })
      .then((sets) => { cache.set(key, sets); if (live) setState({ sets, error: null }); })
      .catch((e: unknown) => { if (live) setState({ sets: null, error: e instanceof Error ? e.message : "Fixed stars unavailable" }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

const WESTERN_DIGNITY = (name: string, lon: number) => {
  const s = Math.floor(norm(lon) / 30);
  const T = VOCATION_TABLES;
  if (T.ruler[s] === name) return "Domicile";
  if (T.exalt[s] === name) return "Exaltation";
  if (T.det[s] === name) return "Detriment";
  if (T.fall[s] === name) return "Fall";
  return "Peregrine";
};
const decanRuler = (lon: number) => { const s = Math.floor(norm(lon) / 30); return VOCATION_TABLES.face[s][Math.min(2, Math.floor((norm(lon) - s * 30) / 10))]; };

/** Planet table for Sayana (tropical) charts: essential dignity, decan, nearest fixed star and lunar mansion instead of Vedic columns. */
export function TropicalPlanetTable({ data, rows }: { data: EphemerisResponse; rows: PlanetPosition[] }) {
  const stars = useFixedStars(data);
  const ANGLES = new Set(["Ascendant", "MC"]);
  const label = (name: string) => name === "Rahu" ? "North Node" : name === "Ketu" ? "South Node" : name;
  const rowInfo = useMemo(() => rows.map((p) => {
    const near = stars.sets ? nearestStar(p.longitude, stars.sets[0]) : null;
    const orb = ANGLES.has(p.name) ? 1.5 : 1;
    return { p, near, onStar: !!near && near.distance <= orb, closeBy: !!near && near.distance > orb && near.distance <= 5, mansion: lunarMansion(p.longitude) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [stars.sets, rows]);
  const contacts = useMemo(() => stars.sets ? starContacts(Object.fromEntries(rows.map((r) => [r.name, r.longitude])), stars.sets[0]) : [], [stars.sets, rows]);
  const catalogMeaning = (name: string) => POINT_CATALOG.find((c) => c.name === name || c.name.startsWith(`${name} `))?.meaning;
  const chip = (tone: string) => tone === "benefic" ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200" : tone === "malefic" ? "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200" : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200";
  const dist = (d: number) => `${Math.floor(d)}°${String(Math.round((d % 1) * 60)).padStart(2, "0")}′`;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-left text-xs">
        <thead className="sticky top-0 bg-card text-xs uppercase tracking-[0.12em] text-muted-foreground">
          <tr>{["Planet", "Sign", "Longitude", "Motion", "Declination", "Dignity", "Decan"].map((h) => <th key={h} className="whitespace-nowrap px-1.5 py-2 font-medium">{h}</th>)}
            <th className="px-1.5 py-2 font-medium" title="Sayana view: nearest major fixed star (★ = conjunction) and the Arabic lunar mansion, used instead of Vedic nakshatras.">Nakshatra (fixed star) ⓘ</th></tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
          {rowInfo.map(({ p, near, onStar, closeBy, mansion }) => {
            const classical = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"].includes(p.name);
            return (
              <tr key={p.id}>
                <td className="whitespace-nowrap px-1.5 py-1.5 font-semibold">{label(p.name)}</td>
                <td className="whitespace-nowrap px-1.5 py-1.5">{p.signName}</td>
                <td className="whitespace-nowrap px-1.5 py-1.5 font-mono">{dms(p.longitude)}</td>
                <td className="px-1.5 py-1.5">{ANGLES.has(p.name) ? "—" : p.motion === "R" ? "Retrograde" : "Direct"}</td>
                <td className="whitespace-nowrap px-1.5 py-1.5 font-mono">{p.declination >= 0 ? "N" : "S"} {Math.abs(p.declination ?? 0).toFixed(2)}°{Math.abs(p.declination ?? 0) > 23.45 ? " OOB" : ""}</td>
                <td className="px-1.5 py-1.5">{classical ? WESTERN_DIGNITY(p.name, p.longitude) : "—"}</td>
                <td className="px-1.5 py-1.5">{decanRuler(p.longitude)}</td>
                <td className="min-w-[200px] px-1.5 py-1.5">
                  {!stars.sets ? (stars.error ? "stars unavailable" : "…")
                    : onStar && near ? <span title={`${near.star.nature} · ${near.star.gift} · caution: ${near.star.caution}`} className={`inline-block rounded px-1.5 py-0.5 font-semibold ${chip(near.star.tone)}`}>{near.star.name} {dist(near.distance)} ★</span>
                      : closeBy && near ? <span title={`${near.star.nature} · ${near.star.gift}`}>near {near.star.name} {dist(near.distance)}</span>
                        : <span title={mansion.meaning}>{mansion.name}</span>}
                  <span className="block text-[10px] text-muted-foreground" title={mansion.meaning}>{mansion.name} · mansion {mansion.number}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 px-1.5 text-[11px] text-muted-foreground">Sayana (tropical) view: Western essential dignities, Chaldean decans, the nearest of 48 major fixed stars (★ = within 1°, angles 1.5°; &quot;near&quot; = within 5°) and the 28 Arabic lunar mansions in place of nakshatras.</p>
      {stars.sets && (
        <section className="mt-3 rounded-lg border border-border p-3 text-xs">
          <h4 className="mb-1 font-semibold">Planets on fixed stars</h4>
          {contacts.length ? <ul className="list-disc space-y-1 pl-4">{contacts.map((c) => {
            const m = catalogMeaning(c.point);
            return <li key={`${c.point}-${c.star.name}`}>{STAR_POINT_THEME_HAS(c.point) ? contactReading(c) : `${c.star.name} on ${label(c.point)}${m ? ` (${m})` : ""}: ${c.star.tone === "malefic" ? `${c.star.gift}, but take care — ${c.star.caution}` : c.star.gift}.`}</li>;
          })}</ul> : <p className="text-muted-foreground">No planet or asteroid sits within 1° of a major fixed star.</p>}
        </section>
      )}
    </div>
  );
}

/** Prediction from fixed stars: natal contacts read in plain words, plus past / upcoming periods when they are activated. */
export function FixedStarPrediction({ data }: { data: EphemerisResponse }) {
  const stars = useFixedStars(data);
  const points = useMemo(() => ({
    ...Object.fromEntries(data.planets.filter((p) => ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "Rahu"].includes(p.name)).map((p) => [p.name, p.longitude])),
    Ascendant: data.ascendant.longitude, MC: data.mc.longitude,
  }), [data]);
  const birthMs = Date.parse(`${data.input.date}T${data.input.time.length === 5 ? `${data.input.time}:00` : data.input.time}Z`);
  const now = Date.now();
  const YEAR = 365.2422 * 86400000;
  const view = useMemo(() => {
    if (!stars.sets) return null;
    const natal = stars.sets[0];
    const contacts = starContacts(points, natal);
    const timingPoints = Object.fromEntries(Object.entries(points).filter(([n]) => ["Sun", "Moon", "Venus", "Mars", "Jupiter", "Saturn", "Ascendant", "MC"].includes(n)));
    const past = starTimeline(timingPoints, natal, birthMs, Math.max(birthMs + 12 * YEAR, now - 20 * YEAR), now - 0.5 * YEAR);
    const current = starTimeline(timingPoints, natal, birthMs, now - 0.5 * YEAR, now + 0.5 * YEAR);
    const upcoming = starTimeline(timingPoints, natal, birthMs, now + 0.5 * YEAR, now + 12 * YEAR);
    return { contacts, past, current, upcoming };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stars.sets, points]);
  const fmt = (ms: number) => new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(new Date(ms));
  const tone = (t: string) => t === "benefic" ? "border-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/20" : t === "malefic" ? "border-rose-300 bg-rose-50/60 dark:bg-rose-950/20" : "border-amber-300 bg-amber-50/60 dark:bg-amber-950/20";
  const label = (t: string) => t === "benefic" ? "Favourable" : t === "malefic" ? "Take care" : "Turning point";
  const list = (rows: NonNullable<typeof view>["past"], empty: string) => rows.length ? <ol className="space-y-2">{rows.map((e) => (
    <li key={`${e.point}-${e.star.name}-${e.ms}`} className={`rounded-lg border p-2.5 ${tone(e.tone)}`}>
      <p className="flex flex-wrap justify-between gap-2"><strong>Around {fmt(e.ms)}</strong><span className="text-[10px] font-semibold uppercase tracking-wider">{label(e.tone)}</span></p>
      <p className="mt-0.5">{e.text}</p><p className="text-[11px] text-muted-foreground">Star: {e.star.name}</p>
    </li>))}</ol> : <p className="text-muted-foreground">{empty}</p>;
  if (stars.error) return <p role="alert" className="rounded-xl border border-border bg-card p-4 text-xs text-destructive">{stars.error}</p>;
  if (!view) return <p className="rounded-xl border border-border bg-card p-4 text-xs text-muted-foreground">Reading the fixed stars…</p>;
  return (
    <div className="space-y-4 text-xs">
      <section className="rounded-xl border border-border bg-card p-4">
        <h3 className="text-sm font-semibold">Fixed stars in your chart</h3>
        <p className="mt-1 text-muted-foreground">{data.input.zodiacMode === "tropical" ? "Sayana (tropical) positions." : "Positions in your chosen ayanamsa."} Only close conjunctions are used.</p>
        {view.contacts.length ? <ul className="mt-2 list-disc space-y-1 pl-4 text-[13px] leading-relaxed">{view.contacts.map((c) => <li key={`${c.point}-${c.star.name}`}>{contactReading(c)}</li>)}</ul>
          : <p className="mt-2">No planet or angle sits on a major fixed star — the chart is read mainly through the planets themselves.</p>}
      </section>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-border bg-card p-4"><h4 className="mb-2 text-sm font-semibold">Past (to verify)</h4>{list(view.past.slice(-8), "No star activations found in the past years.")}</section>
        <section className="rounded-xl border border-border bg-card p-4"><h4 className="mb-2 text-sm font-semibold">Current</h4>{list(view.current, "No fixed star is active right now.")}</section>
        <section className="rounded-xl border border-border bg-card p-4"><h4 className="mb-2 text-sm font-semibold">Upcoming</h4>{list(view.upcoming.slice(0, 10), "No star activations in the next years.")}</section>
      </div>
      <section className="rounded-xl border border-border bg-card p-4">
        <h4 className="mb-2 text-sm font-semibold">Suggestions</h4>
        <ul className="list-disc space-y-1 pl-4">
          <li>Use the favourable star periods to start important ventures, apply for positions or launch creative work.</li>
          <li>In &quot;take care&quot; periods, avoid risky travel, rash decisions and conflict; look after the body areas linked to the planet involved.</li>
          <li>Royal stars (Aldebaran, Regulus, Antares, Fomalhaut) reward integrity — success holds when it is earned honestly.</li>
        </ul>
      </section>
    </div>
  );
}
