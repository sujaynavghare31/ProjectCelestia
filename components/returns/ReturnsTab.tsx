"use client";

import { useEffect, useMemo, useState } from "react";
import { formatInTimeZone } from "date-fns-tz";
import type { EphemerisResponse, PlanetPosition } from "@/lib/kundali-types";
import { useKundaliStore } from "@/lib/kundali-store";
import { localDateTimeToUtc } from "@/lib/astrology/timezone";
import { SvgChart } from "@/components/kundali-dashboard";
import CrossAspectGrid from "@/components/returns/CrossAspectGrid";
import DashaTreeTable from "@/components/returns/DashaTreeTable";
import { ASHTOTTARI_SPEC, MUDDA_SPEC, narayanaChildren, patyayiniSpec, subPeriods, VIMSHOTTARI_SPEC } from "@/src/lib/returns/dashaTree";
import EssentialDignitiesCard from "@/components/dashboard-tabs/essential-dignities-card";
import type { ViewPreferences } from "@/lib/kundali-types";
import { isDayChart, muddaDasha, muntha, sahams, yearLordCandidates } from "@/src/lib/returns/tajik";
import { tithiAshtottari, varshaNarayana, vimshottariOneYear } from "@/src/lib/returns/annualDashas";
import { jhChartFromLongitudes } from "@/src/lib/jaimini/jhora";
import { dwadasaVargiyaBala, harshaBala, panchaVargiyaBala, patyayiniDasha } from "@/src/lib/returns/tajikBala";
import { nakshatraName, planetName, signName } from "@/lib/astrology/localization";
import type { CelestialLanguage } from "@/lib/kundali-types";

type SubTab = "tithi" | "tajik" | "solar";
type ReturnMoments = { natalTithi: number; tropicalReturnUtc: string; siderealReturnUtc: string; tithiPraveshUtc: string | null };

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const TITHIS = ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"];
const WEEKDAY_LORDS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];

function tithiName(number: number) {
  if (number === 15) return "Purnima";
  if (number === 30) return "Amavasya";
  return `${number <= 15 ? "Shukla" : "Krishna"} ${TITHIS[(number - 1) % 15]}`;
}
let LANG: CelestialLanguage = "en";
function dm(longitude: number) {
  const value = ((longitude % 360) + 360) % 360;
  const total = Math.round((value % 30) * 60);
  return `${signName(SIGNS[Math.floor(value / 30)], LANG)} ${Math.floor(total / 60)}°${String(total % 60).padStart(2, "0")}′`;
}
const pn = (name: string) => (name === "Lagna" ? (LANG === "hi" || LANG === "mr" ? "लग्न" : "Lagna") : planetName(name, LANG === "initials" ? "en" : LANG, name));
const sn = (sign: number) => signName(SIGNS[sign], LANG);

async function fetchChart(params: { date: string; time: string; lat: number; lng: number; timezone: string; zodiacMode: "sidereal" | "tropical"; ayanamsa: string; customAyanamsaDegrees: number; nodeType: string }) {
  const query = new URLSearchParams({
    date: params.date, time: params.time, lat: String(params.lat), lon: String(params.lng), tz: params.timezone,
    ayanamsa: params.zodiacMode === "tropical" ? "lahiri" : params.ayanamsa, nodeType: params.nodeType, zodiacMode: params.zodiacMode,
    ...(params.ayanamsa === "custom" && params.zodiacMode === "sidereal" ? { customAyanamsaDegrees: String(params.customAyanamsaDegrees) } : {}),
  });
  const response = await fetch(`/api/ephemeris?${query.toString()}`);
  const payload = await response.json() as EphemerisResponse & { error?: string };
  if (!response.ok) throw new Error(payload.error ?? "Chart could not be calculated.");
  return payload;
}

function localParts(utc: string, timezone: string) {
  const date = new Date(utc);
  return { date: formatInTimeZone(date, timezone, "yyyy-MM-dd"), time: formatInTimeZone(date, timezone, "HH:mm:ss"), label: formatInTimeZone(date, timezone, "dd MMM yyyy, hh:mm:ss a") };
}

function ChartCard({ title, subtitle, chart, overlay, style = "diamond", preferences, referenceHouse = 1, extraPoints = [], language }: { title: string; subtitle?: string; chart: EphemerisResponse; overlay?: PlanetPosition[]; style?: "diamond" | "placidus" | "bhava" | "south"; preferences?: ViewPreferences; referenceHouse?: number; extraPoints?: PlanetPosition[]; language?: CelestialLanguage }) {
  const base = preferences ? { ...preferences, showHouseLabels: false } : undefined;
  const prefs = base && (style === "placidus" || style === "bhava")
    ? { ...base, showBhavaCusps: true, ...(style === "bhava" ? { showSignNumbers: false, useSignIcons: false } : {}) }
    : base && { ...base, showBhavaCusps: false };
  return (
    <article className="min-w-0 rounded-xl border border-border bg-card p-3 shadow-sm">
      <h3 className="text-sm font-semibold">{title}</h3>
      {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      <div className="relative mt-2 aspect-square w-full">
        <SvgChart expandTitle={title} style={style} ascendant={chart.ascendant} planets={chart.planets} points={[...chart.points, ...extraPoints]} houseCusps={chart.houseCusps} varga={1} overlay={overlay} showTransitLabels={false} preferences={prefs} referenceHouse={referenceHouse} language={style === "bhava" ? "en" : language} />
      </div>
    </article>
  );
}

function PositionsTable({ chart }: { chart: EphemerisResponse }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card p-3">
      <table className="w-full min-w-[420px] text-left text-xs">
        <thead className="text-muted-foreground"><tr><th className="py-1.5">Body</th><th>Position</th><th>House</th><th>Nakshatra</th></tr></thead>
        <tbody>{[chart.ascendant, ...chart.planets].map((planet) => <tr key={planet.id} className="border-t border-border"><td className="py-1.5 font-medium">{pn(planet.name)}{planet.motion === "R" && planet.name !== "Rahu" && planet.name !== "Ketu" ? " ℞" : ""}</td><td>{dm(planet.longitude)}</td><td>{planet.house}</td><td>{nakshatraName(planet.nakshatraName, LANG)} {planet.pada}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export default function ReturnsTab({ lockTab }: { lockTab?: SubTab } = {}) {
  const profile = useKundaliStore((state) => state.profile);
  const zodiacMode = useKundaliStore((state) => state.zodiacMode);
  const ayanamsa = useKundaliStore((state) => state.ayanamsa);
  const customAyanamsaDegrees = useKundaliStore((state) => state.customAyanamsaDegrees);
  const nodeType = useKundaliStore((state) => state.nodeType);
  const viewPreferences = useKundaliStore((state) => state.viewPreferences);
  const language = useKundaliStore((state) => state.language);
  const storeChartStyle = useKundaliStore((state) => state.chartStyle);
  LANG = language;
  const vedicStyle: "diamond" | "south" = storeChartStyle === "south" ? "south" : "diamond";
  const [reference, setReference] = useState("Ascendant");
  const referenceHouse = reference === "Ascendant" ? 1 : Number(reference.replace("house:", "")) || 1;
  const [solarStyle, setSolarStyle] = useState<"placidus" | "bhava">("placidus");
  const [shownSahams, setShownSahams] = useState<string[]>([]);
  const [tajikView, setTajikView] = useState<"charts" | "bala" | "dasha">("charts");
  const [tithiView, setTithiView] = useState<"charts" | "dasha">("charts");
  const [tabState, setTab] = useState<SubTab>(lockTab ?? "tajik");
  const tab = lockTab ?? tabState;
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [state, setState] = useState<{ loading: boolean; error: string | null; moments?: ReturnMoments; natalSidereal?: EphemerisResponse; natalWestern?: EphemerisResponse; varsha?: EphemerisResponse; tithi?: EphemerisResponse; solar?: EphemerisResponse }>({ loading: false, error: null });
  const ready = Boolean(profile.date && profile.time && profile.timezone && Number.isFinite(profile.lat));
  const siderealAyanamsa = zodiacMode === "tropical" ? "lahiri" : ayanamsa;
  const westernZodiac = zodiacMode;

  useEffect(() => {
    if (!ready) return;
    let active = true;
    (async () => {
      setState({ loading: true, error: null });
      try {
        const base = { date: profile.date, time: profile.time.length === 5 ? `${profile.time}:00` : profile.time, lat: profile.lat, lng: profile.lng, timezone: profile.timezone, customAyanamsaDegrees, nodeType };
        const [natalSidereal, natalWestern] = await Promise.all([
          fetchChart({ ...base, zodiacMode: "sidereal", ayanamsa: siderealAyanamsa }),
          fetchChart({ ...base, zodiacMode: westernZodiac, ayanamsa }),
        ]);
        const birthUtc = localDateTimeToUtc(base.date, base.time, base.timezone).toISOString();
        const response = await fetch("/api/returns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ birthUtc, year, ayanamsaAtBirth: natalSidereal.ayanamsa.degrees }) });
        const moments = await response.json() as ReturnMoments & { error?: string };
        if (!response.ok) throw new Error(moments.error ?? "Returns could not be calculated.");
        const at = (utc: string) => localParts(utc, base.timezone);
        const varshaLocal = at(moments.siderealReturnUtc);
        const solarLocal = at(westernZodiac === "tropical" ? moments.tropicalReturnUtc : moments.siderealReturnUtc);
        const tithiLocal = moments.tithiPraveshUtc ? at(moments.tithiPraveshUtc) : null;
        const [varsha, solar, tithi] = await Promise.all([
          fetchChart({ ...base, date: varshaLocal.date, time: varshaLocal.time, zodiacMode: "sidereal", ayanamsa: siderealAyanamsa }),
          fetchChart({ ...base, date: solarLocal.date, time: solarLocal.time, zodiacMode: westernZodiac, ayanamsa }),
          tithiLocal ? fetchChart({ ...base, date: tithiLocal.date, time: tithiLocal.time, zodiacMode: "sidereal", ayanamsa: siderealAyanamsa }) : Promise.resolve(undefined),
        ]);
        if (active) setState({ loading: false, error: null, moments, natalSidereal, natalWestern, varsha, solar, tithi });
      } catch (error) {
        if (active) setState({ loading: false, error: error instanceof Error ? error.message : "Returns could not be calculated." });
      }
    })();
    return () => { active = false; };
  }, [ready, profile.date, profile.time, profile.lat, profile.lng, profile.timezone, year, westernZodiac, ayanamsa, siderealAyanamsa, customAyanamsaDegrees, nodeType]);

  const birthYear = Number(profile.date.slice(0, 4));
  const completedYears = Math.max(0, year - birthYear);

  const tajik = useMemo(() => {
    const { natalSidereal, varsha } = state;
    if (!natalSidereal || !varsha) return null;
    const find = (name: string) => varsha.planets.find((planet) => planet.name === name);
    const sun = find("Sun"); const moon = find("Moon");
    const isDay = sun ? isDayChart(sun.longitude, varsha.ascendant.longitude) : true;
    const munthaInfo = muntha(natalSidereal.ascendant.sign, completedYears, varsha.ascendant.sign);
    const natalMoon = natalSidereal.planets.find((planet) => planet.name === "Moon");
    return {
      isDay,
      muntha: munthaInfo,
      candidates: yearLordCandidates({ munthaLord: munthaInfo.lord, natalAscSign: natalSidereal.ascendant.sign, varshaAscSign: varsha.ascendant.sign, sunSign: sun?.sign ?? 0, moonSign: moon?.sign ?? 0, isDay }),
      mudda: natalMoon && state.moments ? muddaDasha(natalMoon.longitude, completedYears, new Date(state.moments.siderealReturnUtc)) : [],
      sahams: sahams(varsha.planets, varsha.ascendant.longitude, isDay),
      harsha: harshaBala(varsha.planets, varsha.ascendant.longitude, isDay),
      pancha: panchaVargiyaBala(varsha.planets),
      dwadasa: dwadasaVargiyaBala(varsha.planets),
      narayana: state.moments ? varshaNarayana(jhChartFromLongitudes(varsha.ascendant.longitude, ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"].map((name) => varsha.planets.find((planet) => planet.name === name)?.longitude ?? 0)), munthaInfo.sign, new Date(state.moments.siderealReturnUtc)) : [],
      vimshottari: state.moments && moon ? vimshottariOneYear(moon.longitude, new Date(state.moments.siderealReturnUtc)) : [],
      patyayini: state.moments ? patyayiniDasha(varsha.planets, varsha.ascendant.longitude, new Date(state.moments.siderealReturnUtc)) : [],
    };
  }, [state, completedYears]);


  const tithiDashas = useMemo(() => {
    const chart = state.tithi;
    if (!chart || !state.moments?.tithiPraveshUtc) return null;
    const sun = chart.planets.find((planet) => planet.name === "Sun")?.longitude ?? 0;
    const moon = chart.planets.find((planet) => planet.name === "Moon")?.longitude ?? 0;
    const start = new Date(state.moments.tithiPraveshUtc);
    return { ashtottari: tithiAshtottari(sun, moon, start), vimshottari: vimshottariOneYear(moon, start) };
  }, [state.tithi, state.moments]);
  const sahamPoints: PlanetPosition[] = tajik && state.varsha
  ? tajik.sahams.filter((row) => shownSahams.includes(row.name)).map((row) => {
    const longitude = ((row.longitude % 360) + 360) % 360;
    const sign = Math.floor(longitude / 30);
    const short = row.name.split(" ")[0].slice(0, 3);
    return { ...state.varsha!.ascendant, id: `saham-${row.name}`, name: short, symbol: short, longitude, sign, signName: SIGNS[sign], degree: longitude - sign * 30, motion: "D", house: ((sign - state.varsha!.ascendant.sign + 12) % 12) + 1 };
  })
  : [];

  if (!ready) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Enter and calculate a birth chart in the Kundali section first — Returns use that birth data.</p>;
  const tz = profile.timezone;

  return (
    <section className="space-y-4" aria-labelledby="returns-heading">
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div>
          <h2 id="returns-heading" className="text-base font-semibold">Returns (Pravesh)</h2>
          <p className="text-xs text-muted-foreground">{profile.name || "Birth chart"} · {profile.date} {profile.time} · {profile.city || tz} · Western zodiac from Kundali settings: <strong>{zodiacMode === "tropical" ? "Sayana (tropical)" : `Nirayana (${ayanamsa})`}</strong></p>
        </div>
        <label className="flex items-center gap-2 text-xs text-muted-foreground">Year
          <button type="button" onClick={() => setYear(year - 1)} className="h-8 rounded-md border border-border px-2">−</button>
          <input type="number" value={year} min={birthYear} max={2200} onChange={(event) => setYear(Number(event.target.value) || year)} className="h-8 w-20 rounded-md border border-input bg-card px-2 text-center text-sm text-foreground" aria-label="Return year" />
          <button type="button" onClick={() => setYear(year + 1)} className="h-8 rounded-md border border-border px-2">+</button>
          <span>age {completedYears}</span>
        </label>
      </header>
      <div role="tablist" aria-label="Return types" className={`flex flex-wrap gap-2 ${lockTab ? "hidden" : ""}`}>
        {([["tithi", "Tithi Pravesh"], ["tajik", "Tajik · Varshaphala"], ["solar", "Solar Return (Western)"]] as const).map(([id, label]) => (
          <button key={id} role="tab" type="button" aria-selected={tab === id} onClick={() => setTab(id)} className={`h-9 rounded-lg border px-3 text-sm font-medium ${tab === id ? "border-[#C05A3A] bg-[#FBE9E1] text-[#A9472A]" : "border-border bg-card hover:bg-muted"}`}>{label}</button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        {tab !== "solar" ? (
          <label className="flex items-center gap-2">Reference Lagna
            <select aria-label="Chart rotation" value={reference} onChange={(event) => setReference(event.target.value)} className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground">
              <option value="Ascendant">Ascendant</option>
              {Array.from({ length: 12 }, (_, index) => <option key={index} value={`house:${index + 1}`}>House {index + 1}</option>)}
            </select>
          </label>
        ) : (
          <div role="group" aria-label="Solar return chart style" className="inline-flex rounded-lg border border-border p-0.5">
            {(["placidus", "bhava"] as const).map((style) => <button key={style} type="button" aria-pressed={solarStyle === style} onClick={() => setSolarStyle(style)} className={`rounded-md px-3 py-1 ${solarStyle === style ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>{style === "placidus" ? "Placidus wheel" : "Bhava cusps"}</button>)}
          </div>
        )}
        <span>Chart style and language follow the Kundali settings.</span>
      </div>
      {state.loading && <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Calculating returns for {year}…</p>}
      {state.error && <p role="alert" className="rounded-xl border border-destructive/40 bg-card p-6 text-sm text-destructive">{state.error}</p>}

      {!state.loading && !state.error && tab === "tithi" && state.moments && (
        state.tithi && state.moments.tithiPraveshUtc && tithiDashas ? (
          <div className="space-y-3">
            <div role="tablist" aria-label="Tithi Pravesh views" className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
              {([["charts", "Charts"], ["dasha", "Dasha"]] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tithiView === id} onClick={() => setTithiView(id)} className={`rounded-lg px-3 py-1.5 text-xs ${tithiView === id ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{label}</button>)}
            </div>
            <div className="rounded-xl border border-border bg-card p-4 text-sm">
                <p className="font-semibold">Tithi Pravesh {year}: {localParts(state.moments.tithiPraveshUtc, tz).label}</p>
                <p className="mt-1 text-xs text-muted-foreground">Same tithi as at birth (<strong>{tithiName(state.moments.natalTithi)}</strong>) with the Sun in its natal sign. Weekday lord of the moment: <strong>{pn(WEEKDAY_LORDS[Number(formatInTimeZone(new Date(state.moments.tithiPraveshUtc), tz, "i")) % 7])}</strong> (year lord in Tithi Pravesh). Lagna: <strong>{dm(state.tithi.ascendant.longitude)}</strong>.</p>
              </div>
            {tithiView === "charts" && (
              <div className="space-y-3">
                <div className="grid gap-4 lg:grid-cols-2">
                  <ChartCard title="Tithi Pravesh chart" subtitle="Sidereal · birth place" chart={state.tithi} style={vedicStyle} preferences={viewPreferences} referenceHouse={referenceHouse} language={language} />
                  {state.natalSidereal && <ChartCard title="Superimposed on birth chart" subtitle="Birth chart · T = Tithi Pravesh planets" chart={state.natalSidereal} overlay={state.tithi.planets} style={vedicStyle} preferences={viewPreferences} referenceHouse={referenceHouse} language={language} />}
                </div>
                <PositionsTable chart={state.tithi} />
              </div>
            )}
            {tithiView === "dasha" && (
              <div className="grid gap-3 lg:grid-cols-2">
                <DashaTreeTable title={`Tithi Ashtottari dasha (one year) · tithi ${tithiDashas.ashtottari.tithi}`} note="Ashtottari (108 years) from the lord of the tithi running at the Tithi Pravesh, compressed into the year." rows={tithiDashas.ashtottari.periods} tz={tz} labelOf={pn} childrenOf={(period) => subPeriods(period, ASHTOTTARI_SPEC)} />
                <DashaTreeTable title="Vimshottari dasha (one year)" note="Vimshottari (120 years) from the Moon's nakshatra at the Tithi Pravesh, compressed into the year." rows={tithiDashas.vimshottari} tz={tz} labelOf={pn} childrenOf={(period) => subPeriods(period, VIMSHOTTARI_SPEC)} />
              </div>
            )}
          </div>
        ) : <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">No Tithi Pravesh found for {year}.</p>
      )}

      {!state.loading && !state.error && tab === "tajik" && state.varsha && state.moments && tajik && (
        <div className="space-y-3">
          <div role="tablist" aria-label="Tajik views" className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
            {([["charts", "Charts"], ["bala", "Bala (strength)"], ["dasha", "Dasha"]] as const).map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tajikView === id} onClick={() => setTajikView(id)} className={`rounded-lg px-3 py-1.5 text-xs ${tajikView === id ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{label}</button>)}
          </div>
          {tajikView === "charts" && (
            <div className="space-y-3">
              <div className="rounded-xl border border-border bg-card p-4 text-sm">
              <p className="font-semibold">Varsha Pravesh {year}: {localParts(state.moments.siderealReturnUtc, tz).label}</p>
              <p className="mt-1 text-xs text-muted-foreground">Sidereal solar return ({siderealAyanamsa}) · {tajik.isDay ? "day" : "night"} chart · Varsha Lagna <strong>{dm(state.varsha.ascendant.longitude)}</strong></p>
              <p className="mt-2 text-xs">Muntha: <strong>{sn(tajik.muntha.sign)}</strong> · house <strong>{tajik.muntha.house}</strong> of the Varsha chart · lord <strong>{pn(tajik.muntha.lord)}</strong> {[6, 8, 12].includes(tajik.muntha.house) ? <span className="text-rose-700">(difficult house)</span> : [1, 2, 3, 9, 10, 11].includes(tajik.muntha.house) ? <span className="text-emerald-700">(favourable house)</span> : null}</p>
            </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <ChartCard title="Varshaphala chart" subtitle={`Tajik annual chart · birth place${shownSahams.length ? ` · ${shownSahams.length} saham(s) shown` : ""}`} chart={state.varsha} style={vedicStyle} preferences={viewPreferences} referenceHouse={referenceHouse} language={language} extraPoints={sahamPoints} />
                {state.natalSidereal && <ChartCard title="Superimposed on birth chart" subtitle="Birth chart · T = Varshaphala planets" chart={state.natalSidereal} overlay={state.varsha.planets} style={vedicStyle} preferences={viewPreferences} referenceHouse={referenceHouse} language={language} />}
              </div>
              <div className="overflow-x-auto rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Sahams</h3><span className="flex gap-2 text-[11px]"><button type="button" onClick={() => setShownSahams(tajik.sahams.map((row) => row.name))} className="rounded border border-border px-2 py-0.5">Show all in chart</button><button type="button" onClick={() => setShownSahams([])} className="rounded border border-border px-2 py-0.5">Clear</button></span></div>
              <table className="mt-2 w-full min-w-[460px] text-left text-xs"><thead className="text-muted-foreground"><tr><th className="py-1">Saham</th><th>Position</th><th>House</th><th>Formula ({tajik.isDay ? "day" : "night"})</th></tr></thead>
                <tbody>{tajik.sahams.map((row) => <tr key={row.name} className="border-t border-border" title={row.meaning}><td className="py-1 font-medium"><label className="flex items-center gap-1.5"><input type="checkbox" checked={shownSahams.includes(row.name)} onChange={() => setShownSahams((current) => current.includes(row.name) ? current.filter((name) => name !== row.name) : [...current, row.name])} aria-label={`Show ${row.name} in the chart`} />{row.name} <span className="font-normal text-muted-foreground">· {row.meaning}</span></label></td><td>{dm(row.longitude)}</td><td>{((Math.floor(row.longitude / 30) - state.varsha!.ascendant.sign + 12) % 12) + 1}</td><td className="text-muted-foreground">{row.formula}</td></tr>)}</tbody></table>
              <p className="mt-2 text-[11px] text-muted-foreground">A − B + C; 30° is added when C is not between B and A (Tajika Neelakanthi). Cusps for 2nd/8th/9th are equal houses from the Varsha Lagna.</p>
            </div>
            </div>
          )}
          {tajikView === "bala" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-4 text-xs">
              <h3 className="text-sm font-semibold">Year lord candidates (Pancha-adhikari)</h3>
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">{tajik.candidates.map((row) => <li key={row.office} className="flex justify-between rounded-md bg-muted/40 px-2 py-1"><span className="text-muted-foreground">{row.office}</span><strong>{pn(row.planet)}</strong></li>)}</ul>
              <p className="mt-2 text-[11px] text-muted-foreground">The year lord is the strongest of these that aspects the Varsha Lagna (Tajika strength rules).</p>
            </div>
              <div className="overflow-x-auto rounded-xl border border-border bg-card p-4">
                <h3 className="text-sm font-semibold">Harsha bala</h3>
                <p className="text-[11px] text-muted-foreground">5 units each: own Harsha house · own/exalted sign · gender house · {tajik.isDay ? "day" : "night"} year start. Max 20.</p>
                <table className="mt-2 w-full min-w-[380px] text-left text-xs"><thead className="text-muted-foreground"><tr><th className="py-1">Planet</th><th>Sthana</th><th>Swa/Uccha</th><th>Stree-Purusha</th><th>Dina-Ratri</th><th>Total</th></tr></thead>
                  <tbody>{tajik.harsha.map((row) => <tr key={row.planet} className="border-t border-border"><td className="py-1">{pn(row.planet)}</td><td>{row.sthana}</td><td>{row.swaUccha}</td><td>{row.gender}</td><td>{row.dayNight}</td><td className={`font-semibold ${row.total >= 15 ? "text-emerald-700" : row.total <= 5 ? "text-rose-700" : ""}`}>{row.total}</td></tr>)}</tbody></table>
              </div>
              <div className="overflow-x-auto rounded-xl border border-border bg-card p-4">
                <h3 className="text-sm font-semibold">Pancha-vargiya bala</h3>
                <p className="text-[11px] text-muted-foreground">(Kshetra 30 + Uccha 20 + Hadda 15 + Drekkana 10 + Navamsa 5) ÷ 4. Above 10 = strong, 5–10 medium, below 5 weak.</p>
                <table className="mt-2 w-full min-w-[460px] text-left text-xs"><thead className="text-muted-foreground"><tr><th className="py-1">Planet</th><th>Kshetra</th><th>Uccha</th><th>Hadda</th><th>Drekkana</th><th>Navamsa</th><th>Total</th></tr></thead>
                  <tbody>{tajik.pancha.map((row) => <tr key={row.planet} className="border-t border-border"><td className="py-1">{pn(row.planet)}</td><td>{row.kshetra}</td><td>{row.uccha.toFixed(2)}</td><td>{row.hadda}</td><td>{row.drekkana}</td><td>{row.navamsa}</td><td className={`font-semibold ${row.total >= 10 ? "text-emerald-700" : row.total < 5 ? "text-rose-700" : ""}`}>{row.total.toFixed(2)}</td></tr>)}</tbody></table>
              </div>
              <div className="overflow-x-auto rounded-xl border border-border bg-card p-4">
                <h3 className="text-sm font-semibold">Dwadasa-vargiya bala</h3>
                <p className="text-[11px] text-muted-foreground">✓ = own, exalted or friendly sign in D1…D12. More ✓ = stronger in the year.</p>
                <table className="mt-2 w-full min-w-[520px] text-center text-xs"><thead className="text-muted-foreground"><tr><th className="py-1 text-left">Planet</th>{Array.from({ length: 12 }, (_, i) => <th key={i}>D{i + 1}</th>)}<th>Total</th></tr></thead>
                  <tbody>{tajik.dwadasa.map((row) => <tr key={row.planet} className="border-t border-border"><td className="py-1 text-left">{pn(row.planet)}</td>{row.vargas.map((v) => <td key={v.varga} title={sn(v.sign)} className={v.good ? "text-emerald-700" : "text-muted-foreground/50"}>{v.good ? "✓" : "·"}</td>)}<td className="font-semibold">{row.good}</td></tr>)}</tbody></table>
              </div>
            </div>
          )}
          {tajikView === "dasha" && (
            <div className="grid gap-3 lg:grid-cols-2">
              <DashaTreeTable title="Mudda dasha (Vimshottari in one year)" note="From the natal Moon's nakshatra progressed by the completed years." rows={tajik.mudda} tz={tz} labelOf={pn} childrenOf={(period) => subPeriods(period, MUDDA_SPEC)} />
              <DashaTreeTable title="Vimshottari dasha (one year, Varsha Moon)" note="Vimshottari from the Moon's nakshatra in the Varshaphala chart, 120 years compressed into the year." rows={tajik.vimshottari} tz={tz} labelOf={pn} childrenOf={(period) => subPeriods(period, VIMSHOTTARI_SPEC)} />
              <DashaTreeTable title="Patyayini dasha" note="Lagna and planets in order of degree within their signs (krisamsa); each period ∝ its arc (patyamsa) from the previous one." rows={tajik.patyayini} tz={tz} labelOf={pn} childrenOf={(period) => subPeriods(period, patyayiniSpec(tajik.patyayini.map((row) => ({ lord: row.lord, weight: row.weight }))))} />
              <DashaTreeTable title="Varsha Narayana dasha" note="Narayana dasa from the stronger of Muntha and its 7th, on the Varsha chart; 3 units per dasa-year (1 year = 360 units). Sub-periods: 12 equal parts." rows={tajik.narayana} tz={tz} labelOf={(lord) => sn(SIGNS.indexOf(lord))} childrenOf={(period) => narayanaChildren(period)} />
            </div>
          )}
        </div>
      )}

      {!state.loading && !state.error && tab === "solar" && state.solar && state.natalWestern && state.moments && (
        <div className="space-y-4">
          <p className="rounded-xl border border-border bg-card p-3 text-xs text-muted-foreground">Solar return {year}: <strong className="text-foreground">{localParts(zodiacMode === "tropical" ? state.moments.tropicalReturnUtc : state.moments.siderealReturnUtc, tz).label}</strong> · {zodiacMode === "tropical" ? "Sayana (tropical)" : `Nirayana (${ayanamsa})`} · birth place · Placidus wheel</p>
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard title="Solar return chart" subtitle={solarStyle === "placidus" ? "Placidus wheel · cusps with sign" : "Bhava cusps (Placidus)"} chart={state.solar} style={solarStyle} preferences={viewPreferences} language={language} />
            <ChartCard title="Superimposed: natal + return" subtitle={`Natal ${solarStyle === "placidus" ? "Placidus wheel" : "bhava cusps"} · T = solar-return planets`} chart={state.natalWestern} overlay={state.solar.planets} style={solarStyle} preferences={viewPreferences} language={language} />
          </div>
          <section className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-sm font-semibold">Superimposed aspects (Western)</h3>
            <p className="mb-2 text-xs text-muted-foreground">Horizontal = natal, vertical = solar return.</p>
            <CrossAspectGrid rowsChart={state.solar} columnsChart={state.natalWestern} rowLabel="Return" columnLabel="Natal" />
          </section>
          <EssentialDignitiesCard data={state.solar} />
        </div>
      )}
    </section>
  );
}
