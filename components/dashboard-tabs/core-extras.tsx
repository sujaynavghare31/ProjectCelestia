"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import type { CelestialLanguage, ChartStyle, EphemerisResponse, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import { useUpagrahas } from "@/src/lib/jaimini/useUpagrahas";
import { isDayChart, sahams } from "@/src/lib/returns/tajik";
import { fetchEphemeris } from "@/lib/astrology/ephemeris-client";
import { calculateBhriguBindu } from "@/lib/astrology/timing/bhrigu-bindu";
import { nakshatraName, planetName, signName } from "@/lib/astrology/localization";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const NAKS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
const norm = (x: number) => ((x % 360) + 360) % 360;
const find = (data: EphemerisResponse, name: string) => data.planets.find((p) => p.name === name);
function dms(longitude: number, language: CelestialLanguage = "en") {
  const l = norm(longitude);
  const s = Math.floor(l / 30);
  const total = Math.round((l - s * 30) * 3600);
  return `${signName(SIGNS[s], language)} ${Math.floor(total / 3600)}°${String(Math.floor((total % 3600) / 60)).padStart(2, "0")}′${String(total % 60).padStart(2, "0")}″`;
}
const nak = (longitude: number, language: CelestialLanguage = "en") => {
  const l = norm(longitude);
  const i = Math.floor(l / (360 / 27));
  return `${nakshatraName(i, language)} ${Math.floor((l % (360 / 27)) / (360 / 108)) + 1}`;
};

type ChartRendererProps = {
  style: ChartStyle; ascendant: PlanetPosition; planets: PlanetPosition[]; points?: PlanetPosition[]; varga: number;
  overlay?: PlanetPosition[]; language?: CelestialLanguage; preferences?: ViewPreferences;
};

// ------------------------------------------------------------------ Graha Yuddha
const WAR_PLANETS = ["Mars", "Mercury", "Jupiter", "Venus", "Saturn"];

/** Planetary war: two of Mars, Mercury, Jupiter, Venus, Saturn within 1° of longitude. The planet further north (declination) wins. */
export function grahaYuddha(planets: PlanetPosition[]) {
  const rows: Array<{ a: PlanetPosition; b: PlanetPosition; separation: number; winner: PlanetPosition; loser: PlanetPosition; exact: boolean }> = [];
  const list = planets.filter((p) => WAR_PLANETS.includes(p.name));
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const d = Math.abs(norm(list[i].longitude - list[j].longitude + 180) - 180);
      if (d <= 1) {
        const [winner, loser] = (list[i].declination ?? 0) >= (list[j].declination ?? 0) ? [list[i], list[j]] : [list[j], list[i]];
        rows.push({ a: list[i], b: list[j], separation: d, winner, loser, exact: d < 1 / 60 });
      }
    }
  }
  return rows;
}

export function GrahaYuddhaTab({ data, language }: { data: EphemerisResponse; language: CelestialLanguage }) {
  const [transit, setTransit] = useState<EphemerisResponse | null>(null);
  useEffect(() => {
    let active = true;
    const now = new Date();
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: data.input.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(now).map(({ type, value }) => [type, value]));
    fetchEphemeris({ ...data.input, date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}:${parts.second}` })
      .then((result) => { if (active) setTransit(result); }).catch(() => undefined);
    return () => { active = false; };
  }, [data.input]);
  const near = (planets: PlanetPosition[]) => {
    const list = planets.filter((p) => WAR_PLANETS.includes(p.name));
    const out: Array<{ a: string; b: string; d: number }> = [];
    for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) {
      const d = Math.abs(norm(list[i].longitude - list[j].longitude + 180) - 180);
      if (d > 1 && d <= 5) out.push({ a: list[i].name, b: list[j].name, d });
    }
    return out;
  };
  const table = (title: string, planets: PlanetPosition[]) => {
    const wars = grahaYuddha(planets);
    return (
      <section className="rounded-xl border border-border bg-card p-4">
        <h3 className="text-sm font-semibold">{title}</h3>
        {wars.length ? (
          <table className="mt-2 w-full text-left text-xs"><thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Planets</th><th>Separation</th><th>Winner (north)</th><th>Loser</th><th>Declinations</th></tr></thead>
            <tbody className="divide-y divide-border">{wars.map((w) => <tr key={`${w.a.name}-${w.b.name}`}><td className="py-1.5">{planetName(w.a.name, language)} – {planetName(w.b.name, language)}</td><td>{(w.separation * 60).toFixed(1)}′</td><td className="font-semibold text-emerald-700">{planetName(w.winner.name, language)}</td><td className="text-rose-700">{planetName(w.loser.name, language)}</td><td className="font-mono">{w.a.declination?.toFixed(2)}° / {w.b.declination?.toFixed(2)}°</td></tr>)}</tbody></table>
        ) : <p className="mt-2 text-xs text-muted-foreground">No planetary war (no two of Mars, Mercury, Jupiter, Venus, Saturn within 1°).</p>}
        {near(planets).length > 0 && <p className="mt-2 text-[11px] text-muted-foreground">Close but not at war (1°–5°): {near(planets).map((n) => `${n.a}–${n.b} ${n.d.toFixed(2)}°`).join(" · ")}</p>}
      </section>
    );
  };
  return (
    <div className="space-y-3 pt-4">
      {table("Birth chart", data.planets)}
      {transit ? table("Current sky (transit now)", transit.planets) : <p className="text-xs text-muted-foreground">Checking the current sky…</p>}
      <p className="text-[11px] text-muted-foreground">Graha Yuddha (Surya Siddhanta / BPHS): when two of the five tara grahas come within 1°, they are at war. The planet further north (greater declination) wins; the loser&apos;s significations weaken, especially in its dasha. Sun and Moon do not take part (a planet near the Sun is combust instead).</p>
    </div>
  );
}

// ------------------------------------------------------------------ Sphutas
export function SphutaTab({ data, Chart, language, preferences }: { data: EphemerisResponse; Chart: ComponentType<ChartRendererProps>; language: CelestialLanguage; preferences: ViewPreferences }) {
  const upagrahas = useUpagrahas(data);
  const gulika = upagrahas.rows.find((row) => row.name === "Gulika")?.longitude ?? data.points.find((p) => p.name === "Gulika")?.longitude;
  const L = (name: string) => find(data, name)?.longitude ?? 0;
  const asc = data.ascendant.longitude;
  const rows = useMemo(() => {
    const out: Array<{ key: string; name: string; formula: string; longitude: number | null; note: string }> = [];
    const yoga = norm(L("Sun") + L("Moon"));
    const yogi = norm(yoga + 93 + 1 / 3);
    out.push({ key: "Bj", name: "Beeja sphuta", formula: "Sun + Jupiter + Venus", longitude: norm(L("Sun") + L("Jupiter") + L("Venus")), note: "Male fertility — in an odd sign and odd navamsa it is strong." });
    out.push({ key: "Ks", name: "Kshetra sphuta", formula: "Moon + Mars + Jupiter", longitude: norm(L("Moon") + L("Mars") + L("Jupiter")), note: "Female fertility — in an even sign and even navamsa it is strong." });
    out.push({ key: "Ys", name: "Yoga sphuta", formula: "Sun + Moon", longitude: yoga, note: "Its nakshatra gives the birth yoga." });
    out.push({ key: "Yg", name: "Yogi sphuta", formula: "Sun + Moon + 93°20′", longitude: yogi, note: "Yogi point — its nakshatra lord is the Yogi planet (prosperity)." });
    out.push({ key: "Av", name: "Avayoga sphuta", formula: "Yogi + 186°40′", longitude: norm(yogi + 186 + 2 / 3), note: "Avayogi — its nakshatra lord brings losses." });
    out.push({ key: "Ts", name: "Tithi sphuta", formula: "Moon − Sun", longitude: norm(L("Moon") - L("Sun")), note: "" });
    out.push({ key: "Rt", name: "Rahu tithi sphuta", formula: "Rahu − Sun", longitude: norm(L("Rahu") - L("Sun")), note: "" });
    out.push({ key: "BP", name: "Bhrigu Bindu (BP)", formula: "(Rahu + Moon) / 2 (forward arc)", longitude: calculateBhriguBindu(L("Moon"), L("Rahu")), note: "Sensitive karmic midpoint between Rahu and Moon; major life events often trigger when benefics or malefics transit over it." });
    if (gulika !== undefined) {
      const tri = norm(asc + L("Moon") + gulika);
      const chatur = norm(tri + L("Sun"));
      const pancha = norm(chatur + L("Rahu"));
      const prana = norm(asc * 5 + gulika);
      const deha = norm(L("Moon") * 8 + gulika);
      const mrityu = norm(gulika * 7 + L("Sun"));
      out.push({ key: "T3", name: "Tri sphuta", formula: "Lagna + Moon + Gulika", longitude: tri, note: "Longevity / danger points when transited by malefics." });
      out.push({ key: "C4", name: "Chatur sphuta", formula: "Tri sphuta + Sun", longitude: chatur, note: "" });
      out.push({ key: "P5", name: "Pancha sphuta", formula: "Chatur sphuta + Rahu", longitude: pancha, note: "" });
      out.push({ key: "Pr", name: "Prana sphuta", formula: "Lagna × 5 + Gulika", longitude: prana, note: "" });
      out.push({ key: "Dh", name: "Deha sphuta", formula: "Moon × 8 + Gulika", longitude: deha, note: "" });
      out.push({ key: "Mr", name: "Mrityu sphuta", formula: "Gulika × 7 + Sun", longitude: mrityu, note: "" });
      out.push({ key: "Su", name: "Sookshma tri sphuta", formula: "Prana + Deha + Mrityu", longitude: norm(prana + deha + mrityu), note: "If Prana + Deha exceeds Mrityu the native is long-lived (classical)." });
    }
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, gulika]);
  const isDay = isDayChart(L("Sun"), asc);
  const sahamRows = sahams(data.planets.map((p) => ({ name: p.name, longitude: p.longitude })), asc, isDay);
  const [view, setView] = useState<"sphuta" | "saham">("sphuta");
  const [shown, setShown] = useState<string[]>(["Bj", "Ks", "Yg", "Av", "T3", "C4", "P5"]);
  const markers: PlanetPosition[] = rows.filter((row) => row.longitude !== null && shown.includes(row.key)).map((row) => {
    const longitude = row.longitude as number;
    const sign = Math.floor(longitude / 30);
    return { ...data.ascendant, id: `sph-${row.key}`, name: row.key, symbol: row.key, longitude, sign, signName: SIGNS[sign], degree: longitude - sign * 30, house: ((sign - data.ascendant.sign + 12) % 12) + 1 };
  });
  return (
    <div className="space-y-3 pt-4">
      <div role="tablist" className="inline-flex rounded-xl border border-border bg-card p-1 text-xs">
        {([["sphuta", "Sphutas"], ["saham", "Sahams (birth chart)"]] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)} className={`rounded-lg px-3 py-1.5 ${view === id ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{label}</button>)}
      </div>
      {view === "sphuta" ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(300px,460px)_1fr]">
          <div className="mx-auto aspect-square w-full max-w-[460px]"><Chart style="diamond" ascendant={data.ascendant} planets={data.planets} points={markers} varga={1} language={language} preferences={{ ...preferences, showBhavaCusps: false }} /></div>
          <div className="overflow-x-auto rounded-xl border border-border bg-card p-3">
            {upagrahas.loading && <p className="text-xs text-muted-foreground">Calculating Gulika (needed for Tri / Chatur / Pancha / Prana / Deha / Mrityu sphutas)…</p>}
            <table className="w-full min-w-[560px] text-left text-xs"><thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Chart</th><th>Sphuta</th><th>Position</th><th>Nakshatra</th><th>Formula</th></tr></thead>
              <tbody className="divide-y divide-border">{rows.map((row) => <tr key={row.key} title={row.note}><td className="py-1.5"><input type="checkbox" checked={shown.includes(row.key)} onChange={() => setShown((s) => s.includes(row.key) ? s.filter((k) => k !== row.key) : [...s, row.key])} aria-label={`Show ${row.name} in chart`} /> {row.key}</td><td className="font-medium">{row.name}{row.note && <span className="block text-[10px] font-normal text-muted-foreground">{row.note}</span>}</td><td className="font-mono">{row.longitude === null ? "—" : dms(row.longitude, language)}</td><td>{row.longitude === null ? "—" : nak(row.longitude, language)}</td><td className="text-muted-foreground">{row.formula}</td></tr>)}</tbody></table>
            <p className="mt-2 text-[11px] text-muted-foreground">Formulas as in Jagannatha Hora / PyJHora. Gulika = Lagna at the start of Saturn&apos;s part of the day/night (Hindu sunrise).</p>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card p-3">
          <table className="w-full min-w-[560px] text-left text-xs"><thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Saham</th><th>Position</th><th>House</th><th>Formula ({isDay ? "day" : "night"} birth)</th></tr></thead>
            <tbody className="divide-y divide-border">{sahamRows.map((row) => <tr key={row.name} title={row.meaning}><td className="py-1.5 font-medium">{row.name} <span className="font-normal text-muted-foreground">· {row.meaning}</span></td><td className="font-mono">{dms(row.longitude, language)}</td><td>{((Math.floor(row.longitude / 30) - data.ascendant.sign + 12) % 12) + 1}</td><td className="text-muted-foreground">{row.formula}</td></tr>)}</tbody></table>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ Sarvatobhadra chakra
// 9 × 9 grid. Outer ring: 28 nakshatras (with Abhijit) — East (top) Krittika…Ashlesha, South (right) Magha…Vishakha,
// West (bottom, right→left) Anuradha…Shravana, North (left, bottom→top) Dhanishta…Bharani. Corners: vowels.
const SBC: string[][] = [
  ["अ", "N:2", "N:3", "N:4", "N:5", "N:6", "N:7", "N:8", "आ"],
  ["N:1", "उ", "अ", "व", "क", "ह", "ड", "ऊ", "N:9"],
  ["N:0", "ल", "लृ", "S:1", "S:2", "S:3", "लॄ", "म", "N:10"],
  ["N:26", "च", "S:0", "ए", "T:Nanda", "ओ", "S:4", "ट", "N:11"],
  ["N:25", "द", "S:11", "T:Rikta", "T:Purna", "T:Bhadra", "S:5", "प", "N:12"],
  ["N:24", "स", "S:10", "अं", "T:Jaya", "अः", "S:6", "र", "N:13"],
  ["N:23", "ग", "ॠ", "S:9", "S:8", "S:7", "ऋ", "त", "N:14"],
  ["N:22", "ऐ", "ख", "ज", "भ", "य", "न", "ॐ", "N:15"],
  ["ई", "N:21", "N:27", "N:20", "N:19", "N:18", "N:17", "N:16", "इ"],
];
const SBC_NAK = [...NAKS.slice(0, 21), "Abhijit", ...NAKS.slice(21)]; // index 21 = Abhijit, 22… = Shravana…
const TITHI_DAYS: Record<string, string> = { Nanda: "Sun, Tue · tithi 1, 6, 11", Bhadra: "Mon, Wed · 2, 7, 12", Jaya: "Thu · 3, 8, 13", Rikta: "Fri · 4, 9, 14", Purna: "Sat · 5, 10, 15/30" };
const SHORT_P: Record<string, string> = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke" };

/** Nakshatra index in the 28-star list (Abhijit = last quarter of Uttara Ashadha to first 1/15 of Shravana). */
function sbcNakshatra(longitude: number) {
  const l = norm(longitude);
  if (l >= 276 + 40 / 60 && l < 280 + 53 / 60 + 20 / 3600) return 21;
  const i = Math.floor(l / (360 / 27));
  return i <= 20 ? i : i + 1;
}
function cellOfNak(index: number): [number, number] {
  for (let r = 0; r < 9; r += 1) for (let c = 0; c < 9; c += 1) if (SBC[r][c] === `N:${index}`) return [r, c];
  return [0, 0];
}
/** Vedha lines from an outer-ring cell: straight across (front) and both diagonals. */
function vedhaCells(r: number, c: number) {
  const dir: [number, number] = r === 0 ? [1, 0] : r === 8 ? [-1, 0] : c === 0 ? [0, 1] : [0, -1];
  const lines: Array<[number, number]> = [dir, dir[0] === 0 ? [1, dir[1]] : [dir[0], 1], dir[0] === 0 ? [-1, dir[1]] : [dir[0], -1]];
  const out = new Set<string>();
  for (const [dr, dc] of lines) {
    let rr = r + dr, cc = c + dc;
    while (rr >= 0 && rr < 9 && cc >= 0 && cc < 9) { out.add(`${rr},${cc}`); rr += dr; cc += dc; }
  }
  return out;
}

export function SarvatobhadraTab({ data }: { data: EphemerisResponse }) {
  const [transit, setTransit] = useState<EphemerisResponse | null>(null);
  const [selected, setSelected] = useState<string | null>("Saturn");
  useEffect(() => {
    let active = true;
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: data.input.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(({ type, value }) => [type, value]));
    fetchEphemeris({ ...data.input, date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}:${parts.second}` }).then((r) => { if (active) setTransit(r); }).catch(() => undefined);
    return () => { active = false; };
  }, [data.input]);
  const place = (planets: PlanetPosition[]) => {
    const map = new Map<string, string[]>();
    for (const p of planets) {
      if (!SHORT_P[p.name]) continue;
      const [r, c] = cellOfNak(sbcNakshatra(p.longitude));
      const key = `${r},${c}`;
      map.set(key, [...(map.get(key) ?? []), `${SHORT_P[p.name]}${p.motion === "R" && p.name !== "Rahu" && p.name !== "Ketu" ? "ᴿ" : ""}`]);
    }
    return map;
  };
  const natal = place(data.planets);
  const now = transit ? place(transit.planets) : new Map<string, string[]>();
  const selectedPlanet = transit?.planets.find((p) => p.name === selected);
  const vedha = selectedPlanet ? vedhaCells(...cellOfNak(sbcNakshatra(selectedPlanet.longitude))) : new Set<string>();
  const moonNak = cellOfNak(sbcNakshatra(find(data, "Moon")?.longitude ?? 0)).join(",");
  const lagnaNak = cellOfNak(sbcNakshatra(data.ascendant.longitude)).join(",");
  const label = (code: string) => code.startsWith("N:") ? SBC_NAK[Number(code.slice(2))] : code.startsWith("S:") ? SIGNS[Number(code.slice(2))].slice(0, 3) : code.startsWith("T:") ? code.slice(2) : code;
  const hitsBirthPoints = [moonNak, lagnaNak].filter((k) => vedha.has(k));
  return (
    <div className="grid gap-4 pt-4 xl:grid-cols-[minmax(520px,720px)_1fr]">
      <div className="overflow-x-auto">
        <div className="grid min-w-[520px] grid-cols-9 border border-border text-center text-[10px]">
          {SBC.flatMap((row, r) => row.map((code, c) => {
            const key = `${r},${c}`;
            const isNak = code.startsWith("N:");
            const tone = vedha.has(key) ? "bg-rose-100 dark:bg-rose-950/40" : code.startsWith("S:") ? "bg-sky-50 dark:bg-sky-950/20" : code.startsWith("T:") ? "bg-amber-50 dark:bg-amber-950/20" : isNak ? "bg-card" : "bg-muted/40";
            return (
              <div key={key} title={code.startsWith("T:") ? TITHI_DAYS[code.slice(2)] : undefined} className={`flex aspect-square min-h-14 flex-col items-center justify-center border border-border p-0.5 ${tone} ${key === moonNak ? "ring-2 ring-inset ring-amber-500" : ""} ${key === lagnaNak ? "ring-2 ring-inset ring-primary" : ""}`}>
                <span className={`${isNak ? "font-semibold" : ""} leading-tight`}>{label(code)}</span>
                {natal.get(key) && <span className="text-[9px] font-semibold text-foreground">{natal.get(key)!.join(" ")}</span>}
                {now.get(key) && <span className="text-[9px] font-semibold text-cyan-700 dark:text-cyan-300">T {now.get(key)!.join(" ")}</span>}
              </div>
            );
          }))}
        </div>
      </div>
      <div className="space-y-3 text-xs">
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold">Sarvatobhadra chakra</h3>
          <p className="mt-1 text-muted-foreground">28 nakshatras (with Abhijit) round the edge, the 12 signs in the second ring, letters, and the five tithi groups (with weekdays) in the centre. Black = birth planets, blue T = planets now. Gold ring = birth Moon&apos;s nakshatra, red ring = Lagna nakshatra.</p>
          <label className="mt-3 flex items-center gap-2">Show vedha of transit
            <select value={selected ?? ""} onChange={(e) => setSelected(e.target.value || null)} className="h-8 rounded-md border border-input bg-card px-2">
              <option value="">— none —</option>
              {Object.keys(SHORT_P).map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          {selectedPlanet && <p className="mt-2">{selected} is transiting <strong>{SBC_NAK[sbcNakshatra(selectedPlanet.longitude)]}</strong>; shaded cells receive its vedha (front and both diagonals). {hitsBirthPoints.length ? <strong className="text-rose-700">It hits {hitsBirthPoints.map((k) => (k === moonNak ? "the birth Moon nakshatra" : "the Lagna nakshatra")).join(" and ")}.</strong> : "No vedha on the birth Moon or Lagna nakshatra."}</p>}
        </section>
        <p className="text-[11px] text-muted-foreground">Vedha by a malefic (Saturn, Mars, Rahu, Ketu, Sun) on the birth nakshatra, sign, letter or tithi gives obstacles; by a benefic it helps. Traditional rule: retrograde planets give the stronger diagonal vedha, fast planets the forward one — all three lines are shaded here.</p>
      </div>
    </div>
  );
}
