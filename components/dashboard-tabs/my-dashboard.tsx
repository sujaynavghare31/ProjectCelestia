"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import type { CarterZodiac, CelestialLanguage, ChartStyle, EphemerisResponse, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import { calculateCarterCusps, getCarterPlacementCusps } from "@/lib/astrology/carter-chart";
import { getBhavaCusps } from "@/src/lib/chart/cusps";
import { VIMSHOTTARI_LEVEL_NAMES, dashaPath, subPeriods, vimshottari, type DashaPeriod } from "@/src/lib/kp/dasha";
import { localDateTimeToUtc } from "@/lib/astrology/timezone";
import { fetchEphemeris } from "@/lib/astrology/ephemeris-client";
import { TREE_ASPECTS, type TreeAspect } from "@/src/lib/midpoints/tree";
import { planetMidpoints } from "@/src/lib/midpoints/planetMidpoints";
import { ElementModalityGrid } from "@/components/dashboard-tabs/element-grid";
import { nakshatraName, planetName, signName } from "@/lib/astrology/localization";
import EssentialDignitiesCard from "@/components/dashboard-tabs/essential-dignities-card";
import CrossAspectGrid from "@/components/returns/CrossAspectGrid";
import dynamic from "next/dynamic";
import AshtakavargaKundli from "@/components/dashboard-tabs/ashtakavarga-kundli";
import { charaKarakas } from "@/src/lib/jaimini/jhoraExtras";
import { useSpecialLagnas } from "@/src/lib/jaimini/useUpagrahas";

const ReturnsTab = dynamic(() => import("@/components/returns/ReturnsTab"));
const AspectsTab = dynamic(() => import("@/components/dashboard-tabs/aspects-tab"));
const StrengthAnalysisTab = dynamic(() => import("@/components/dashboard-tabs/strength-analysis-tab"));
const NadiPanel = dynamic(() => import("@/src/components/nadi/NadiPanel"));

type Cusp = EphemerisResponse["houseCusps"][number];
type ChartRendererProps = {
  style: ChartStyle;
  ascendant: PlanetPosition;
  planets: PlanetPosition[];
  points?: PlanetPosition[];
  houseCusps?: Cusp[];
  varga: number;
  overlay?: PlanetPosition[];
  showTransitLabels?: boolean;
  language?: CelestialLanguage;
  preferences?: ViewPreferences;
};

type WidgetKey = "charts" | "dasha" | "midpoints" | "elements" | "planets" | "dignities" | "solar" | "returns" | "aspects" | "jaimini" | "ashtakavarga" | "strength" | "nadi";
type ReturnKey = "tithi" | "tajik" | "solar";
type StrengthKey = "shadbala" | "vimshopaka" | "bhavabala" | "yogas" | "upagrahas";
type ChartKind = "north" | "south" | "bhava" | "placidus";
type BhavaSystem = "placidus" | "carter" | "equal" | "sripati";
type Settings = {
  widgets: WidgetKey[];
  charts: ChartKind[];
  bhavaSystem: BhavaSystem;
  showD9: boolean;
  midpointCusps: boolean;
  midpointAspects: TreeAspect[];
  /** Orb for planet/cusp midpoints (default 1°). */
  mpOrb: number;
  midpointAll: boolean;
  dashaDepth: number;
  planetColumns: Array<"degree" | "declination" | "nakshatra" | "house" | "speed">;
  returns: ReturnKey[];
  strength: StrengthKey[];
};

const WIDGETS: Array<{ key: WidgetKey; label: string }> = [
  { key: "charts", label: "Chart" },
  { key: "dasha", label: "Dasha" },
  { key: "midpoints", label: "Midpoints (planets & cusps)" },
  { key: "elements", label: "Triplicity & quadruplicity" },
  { key: "planets", label: "Planet info" },
  { key: "dignities", label: "Essential dignities" },
  { key: "returns", label: "Returns" },
  { key: "aspects", label: "Drishti & aspects" },
  { key: "jaimini", label: "Jaimini karakas & special lagnas" },
  { key: "ashtakavarga", label: "Ashtakavarga kundli" },
  { key: "strength", label: "Strength" },
  { key: "nadi", label: "Navamsa counting · Amsha · Lagna nadiamsa" },
];
const RETURN_OPTIONS: Array<{ key: ReturnKey; label: string }> = [{ key: "tithi", label: "Tithi Pravesh" }, { key: "tajik", label: "Tajik · Varshaphala" }, { key: "solar", label: "Solar return (Western)" }];
const STRENGTH_OPTIONS: Array<{ key: StrengthKey; label: string }> = [{ key: "shadbala", label: "Shadbala" }, { key: "vimshopaka", label: "Vimshopaka" }, { key: "bhavabala", label: "Bhava bala" }, { key: "yogas", label: "Yogas" }, { key: "upagrahas", label: "Upagrahas" }];
const CHART_KINDS: Array<{ key: ChartKind; label: string }> = [
  { key: "north", label: "North" }, { key: "south", label: "South" }, { key: "bhava", label: "Bhava cusps" }, { key: "placidus", label: "Placidus wheel" },
];
const BHAVA_SYSTEMS: Array<{ key: BhavaSystem; label: string }> = [
  { key: "placidus", label: "Placidus" }, { key: "carter", label: "Carter (poli-equatorial)" }, { key: "equal", label: "Equal" }, { key: "sripati", label: "Sripati" },
];
const MIDPOINT_PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "Rahu", "Ketu"];
const DEFAULTS: Settings = {
  widgets: ["charts", "dasha", "planets", "dignities"],
  charts: ["north", "south"],
  bhavaSystem: "placidus",
  showD9: false,
  midpointCusps: true,
  midpointAspects: ["conjunction", "opposition", "square"],
  mpOrb: 1,
  midpointAll: false,
  dashaDepth: 4,
  planetColumns: ["degree", "declination", "nakshatra", "house"],
  returns: ["tajik"],
  strength: ["shadbala"],
};
const STORAGE_KEY = "celestia-my-dashboard-settings";
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

function dms(value: number) {
  const total = Math.round(Math.abs(value) * 3600);
  return `${value < 0 ? "−" : ""}${Math.floor(total / 3600)}°${String(Math.floor((total % 3600) / 60)).padStart(2, "0")}′${String(total % 60).padStart(2, "0")}″`;
}
const fmtDate = (date: Date, timezone: string) => new Intl.DateTimeFormat("en-GB", { timeZone: timezone, day: "2-digit", month: "short", year: "numeric" }).format(date);
const fmtDateTime = (date: Date, timezone: string) => new Intl.DateTimeFormat("en-GB", { timeZone: timezone, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(date);

function toggle<T>(list: T[], value: T) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function Card({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{title}</h3>{right}</div>
      {children}
    </section>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`rounded-md px-2 py-1 text-xs ${active ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted"}`}>{children}</button>;
}

function bhavaCusps(data: EphemerisResponse, system: BhavaSystem, carterZodiac: CarterZodiac): Cusp[] {
  const ayanamsaId = data.input.zodiacMode === "tropical" ? "tropical" : data.input.ayanamsa;
  const carter = system === "carter"
    ? getCarterPlacementCusps(calculateCarterCusps(data), data.input.zodiacMode === "tropical" ? "sayana" : carterZodiac, "carter").map((cusp) => cusp.longitude)
    : undefined;
  const longitudes = getBhavaCusps(system, {
    ascendantLongitude: data.ascendant.longitude,
    midheavenLongitude: data.mc.longitude,
    placidusCusps: data.houseCusps.map((cusp) => cusp.longitude),
    carterCusps: carter,
    latitude: data.input.lat,
    ayanamsaId,
  }, { id: ayanamsaId, degrees: data.ayanamsa.degrees });
  return longitudes.map((longitude, index) => {
    const sign = Math.floor((((longitude % 360) + 360) % 360) / 30);
    return { house: index + 1, longitude, sign, signName: SIGNS[sign] };
  });
}

function SolarReturnWidget({ data, Chart, preferences, language }: { data: EphemerisResponse; Chart: ComponentType<ChartRendererProps>; preferences: ViewPreferences; language: CelestialLanguage }) {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [state, setState] = useState<{ chart?: EphemerisResponse; utc?: string; loading: boolean; error?: string }>({ loading: false });
  useEffect(() => {
    let active = true;
    setState({ loading: true });
    (async () => {
      const time = data.input.time.length === 5 ? `${data.input.time}:00` : data.input.time;
      const birthUtc = localDateTimeToUtc(data.input.date, time, data.input.timezone).toISOString();
      const response = await fetch("/api/returns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ birthUtc, year, ayanamsaAtBirth: data.ayanamsa.degrees }) });
      const moments = await response.json() as { tropicalReturnUtc: string; siderealReturnUtc: string; error?: string };
      if (!response.ok) throw new Error(moments.error ?? "Solar return unavailable");
      const utc = data.input.zodiacMode === "tropical" ? moments.tropicalReturnUtc : moments.siderealReturnUtc;
      const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: data.input.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date(utc)).map(({ type, value }) => [type, value]));
      const chart = await fetchEphemeris({ ...data.input, date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}:${parts.second}` });
      if (active) setState({ chart, utc, loading: false });
    })().catch((error: unknown) => { if (active) setState({ loading: false, error: error instanceof Error ? error.message : "Solar return unavailable" }); });
    return () => { active = false; };
  }, [data, year]);
  return (
    <Card title={`Solar return ${year}`} right={<span className="flex items-center gap-1 text-xs"><button type="button" onClick={() => setYear(year - 1)} className="rounded border border-border px-2">−</button><button type="button" onClick={() => setYear(year + 1)} className="rounded border border-border px-2">+</button></span>}>
      {state.loading && <p className="text-xs text-muted-foreground">Calculating solar return…</p>}
      {state.error && <p className="text-xs text-destructive">{state.error}</p>}
      {state.chart && state.utc && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">{new Intl.DateTimeFormat("en-GB", { timeZone: data.input.timezone, dateStyle: "medium", timeStyle: "medium" }).format(new Date(state.utc))} · {data.input.zodiacMode === "tropical" ? "Sayana" : "Nirayana"} · birth place · Asc {signName(state.chart.ascendant.signName, language)} {dms(state.chart.ascendant.degree)}</p>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="mx-auto aspect-square w-full max-w-[380px]"><Chart style="placidus" ascendant={state.chart.ascendant} planets={state.chart.planets} points={state.chart.points} houseCusps={state.chart.houseCusps} varga={1} language={language} preferences={{ ...preferences, showBhavaCusps: true }} /></div>
            <div className="mx-auto aspect-square w-full max-w-[380px]"><Chart style="placidus" ascendant={data.ascendant} planets={data.planets} points={data.points} houseCusps={data.houseCusps} varga={1} overlay={state.chart.planets} language={language} preferences={{ ...preferences, showBhavaCusps: true }} /></div>
          </div>
          <CrossAspectGrid rowsChart={state.chart} columnsChart={data} rowLabel="Return" columnLabel="Natal" />
        </div>
      )}
    </Card>
  );
}

function JaiminiWidget({ data, Chart, preferences, language }: { data: EphemerisResponse; Chart: ComponentType<ChartRendererProps>; preferences: ViewPreferences; language: CelestialLanguage }) {
  const [scheme, setScheme] = useState<7 | 8>(7);
  const lagnas = useSpecialLagnas(data);
  const karakas = charaKarakas(data.planets, scheme);
  const markers: PlanetPosition[] = lagnas.rows.map((row) => {
    const longitude = ((row.longitude % 360) + 360) % 360;
    const sign = Math.floor(longitude / 30);
    return { ...data.ascendant, id: `sl-${row.key}`, name: row.key, symbol: row.key, longitude, sign, signName: SIGNS[sign], degree: longitude - sign * 30, house: ((sign - data.ascendant.sign + 12) % 12) + 1 };
  });
  return (
    <Card title="Jaimini karakas & special lagnas" right={<span className="flex gap-1 text-xs">{([7, 8] as const).map((n) => <Chip key={n} active={scheme === n} onClick={() => setScheme(n)}>{n} karakas</Chip>)}</span>}>
      <div className="grid gap-4 lg:grid-cols-[minmax(280px,420px)_1fr_1fr]">
        <div className="mx-auto aspect-square w-full max-w-[420px]"><Chart style="diamond" ascendant={data.ascendant} planets={data.planets} points={markers} varga={1} language={language} preferences={{ ...preferences, showBhavaCusps: false }} /></div>
        <table className="h-fit w-full text-left text-xs"><thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Karaka</th><th>Planet</th><th>Degree</th></tr></thead>
          <tbody className="divide-y divide-border">{karakas.map((row) => <tr key={row.karaka}><th className="py-1">{row.karaka}</th><td>{planetName(row.planet, language)}</td><td className="font-mono">{row.effective.toFixed(2)}°</td></tr>)}</tbody></table>
        <div className="text-xs">
          {lagnas.loading && <p className="text-muted-foreground">Calculating special lagnas…</p>}
          {lagnas.error && <p className="text-destructive">{lagnas.error}</p>}
          <table className="w-full text-left"><thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Lagna</th><th>Position</th><th>House</th></tr></thead>
            <tbody className="divide-y divide-border">{lagnas.rows.map((row) => { const longitude = ((row.longitude % 360) + 360) % 360; const sign = Math.floor(longitude / 30); return <tr key={row.key}><th className="py-1">{row.name} <span className="font-normal text-muted-foreground">({row.key})</span></th><td className="font-mono">{signName(SIGNS[sign], language)} {dms(longitude - sign * 30)}</td><td>{((sign - data.ascendant.sign + 12) % 12) + 1}</td></tr>; })}</tbody></table>
        </div>
      </div>
    </Card>
  );
}

export default function MyDashboard({ data, Chart, language, preferences, carterZodiac }: {
  data: EphemerisResponse | null;
  Chart: ComponentType<ChartRendererProps>;
  language: CelestialLanguage;
  preferences: ViewPreferences;
  carterZodiac: CarterZodiac;
}) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = { ...DEFAULTS, ...(JSON.parse(saved) as Partial<Settings>) };
        // Older layouts had a single "Solar return" widget: it is now part of Returns.
        if (parsed.widgets.includes("solar")) parsed.widgets = [...parsed.widgets.filter((w) => w !== "solar" && w !== "returns"), "returns"];
        if (parsed.widgets.includes("returns") && JSON.parse(saved).widgets?.includes("solar") && !JSON.parse(saved).returns) parsed.returns = ["solar"];
        setSettings(parsed);
      }
      else setEditing(true);
    } catch { /* storage unavailable */ }
  }, []);
  const update = (patch: Partial<Settings>) => setSettings((current) => {
    const next = { ...current, ...patch };
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
    return next;
  });

  const cusps = useMemo(() => {
    if (!data || !settings.charts.includes("bhava")) return { cusps: [] as Cusp[], error: null as string | null };
    try { return { cusps: bhavaCusps(data, settings.bhavaSystem, carterZodiac), error: null }; } catch (error) { return { cusps: [] as Cusp[], error: error instanceof Error ? error.message : "Cusps unavailable" }; }
  }, [data, settings.charts, settings.bhavaSystem, carterZodiac]);

  const dasha = useMemo(() => {
    const moon = data?.planets.find((planet) => planet.name === "Moon");
    if (!data || !moon) return null;
    const time = data.input.time.length === 5 ? `${data.input.time}:00` : data.input.time;
    const birthMs = localDateTimeToUtc(data.input.date, time, data.input.timezone).getTime();
    return { current: dashaPath(moon.longitude, birthMs, new Date(), 6), mahas: vimshottari(moon.longitude, birthMs, 1).periods };
  }, [data]);
  const dashaRows: DashaPeriod[] = useMemo(() => {
    if (!dasha) return [];
    const depth = Math.min(Math.max(1, settings.dashaDepth), 6);
    if (depth === 1) return dasha.mahas;
    const parent = dasha.current[depth - 2];
    return parent ? subPeriods(parent) : [];
  }, [dasha, settings.dashaDepth]);

  const midpointBodies = useMemo(() => {
    if (!data) return [];
    const planets = MIDPOINT_PLANETS.flatMap((name) => {
      const p = data.planets.find((x) => x.name === name);
      if (p) return [{ name, longitude: p.longitude }];
      const rahu = data.planets.find((x) => x.name === "Rahu");
      return name === "Ketu" && rahu ? [{ name, longitude: (rahu.longitude + 180) % 360 }] : [];
    });
    return [
      ...planets,
      { name: "ASC", longitude: data.ascendant.longitude },
      { name: "MC", longitude: data.mc.longitude },
      // House cusps C2 … C12 (C1 = ASC and C10 = MC are already included)
      ...(settings.midpointCusps ? data.houseCusps.filter((cusp) => cusp.house !== 1 && cusp.house !== 10).map((cusp) => ({ name: `C${cusp.house}`, longitude: cusp.longitude })) : []),
    ];
  }, [data, settings.midpointCusps]);
  const midpointRows = useMemo(() => {
    const rows = planetMidpoints(midpointBodies, settings.midpointAspects, settings.mpOrb > 0 ? settings.mpOrb : 1);
    return settings.midpointAll ? rows : rows.filter((r) => r.contacts.length > 0).sort((a, b) => a.contacts[0].orb - b.contacts[0].orb);
  }, [midpointBodies, settings.midpointAspects, settings.mpOrb, settings.midpointAll]);

  if (!data) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Calculate a chart to see your dashboard.</p>;
  const has = (key: WidgetKey) => settings.widgets.includes(key);
  const tz = data.input.timezone;
  const now = Date.now();

  return (
    <div className="space-y-4 pt-4">
      <header className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="text-base font-semibold">My Dashboard</h2><p className="text-xs text-muted-foreground">Pick what to show — your choice is saved on this device.</p></div>
          <button type="button" onClick={() => setEditing(!editing)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted">{editing ? "Done" : "Customize"}</button>
        </div>
        {editing && (
          <div className="mt-3 grid gap-3 text-xs md:grid-cols-2">
            <fieldset className="rounded-lg border border-border p-3"><legend className="px-1 font-semibold">Show</legend>
              <div className="grid grid-cols-2 gap-1.5">{WIDGETS.map((widget) => <label key={widget.key} className="flex items-center gap-2"><input type="checkbox" checked={has(widget.key)} onChange={() => update({ widgets: toggle(settings.widgets, widget.key) })} />{widget.label}</label>)}</div>
            </fieldset>
            <fieldset className="rounded-lg border border-border p-3"><legend className="px-1 font-semibold">Chart</legend>
              <div className="flex flex-wrap gap-3">{CHART_KINDS.map((kind) => <label key={kind.key} className="flex items-center gap-1.5"><input type="checkbox" checked={settings.charts.includes(kind.key)} onChange={() => update({ charts: toggle(settings.charts, kind.key) })} />{kind.label}</label>)}</div>
              <label className="mt-2 flex items-center gap-2">Bhava cusps type
                <select value={settings.bhavaSystem} onChange={(event) => update({ bhavaSystem: event.target.value as BhavaSystem })} className="h-7 rounded border border-input bg-card px-1">{BHAVA_SYSTEMS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select>
              </label>
              <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={settings.showD9} onChange={() => update({ showD9: !settings.showD9 })} />Also show D9 (South if South is ticked, otherwise North)</label>
            </fieldset>
            <fieldset className="rounded-lg border border-border p-3"><legend className="px-1 font-semibold">Midpoints (planets incl. Rahu/Ketu, ASC, MC, cusps)</legend>
              <div className="flex flex-wrap gap-1">{TREE_ASPECTS.map((aspect) => <Chip key={aspect.key} active={settings.midpointAspects.includes(aspect.key)} onClick={() => update({ midpointAspects: toggle(settings.midpointAspects, aspect.key) })}>{aspect.symbol} {aspect.label}</Chip>)}</div>
              <div className="mt-2 flex flex-wrap gap-3">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={settings.midpointCusps} onChange={() => update({ midpointCusps: !settings.midpointCusps })} />Include house cusps</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={settings.midpointAll} onChange={() => update({ midpointAll: !settings.midpointAll })} />Show all midpoints (not only occupied)</label>
              </div>
              <label className="mt-2 flex items-center gap-2">Orb <input type="number" min={0.1} max={5} step={0.1} value={settings.mpOrb} onChange={(event) => update({ mpOrb: Number(event.target.value) || 1 })} className="h-7 w-16 rounded border border-input bg-card px-1" />°</label>
            </fieldset>
            <fieldset className="rounded-lg border border-border p-3"><legend className="px-1 font-semibold">Planet info columns</legend>
              <div className="flex flex-wrap gap-3">{(["degree", "declination", "nakshatra", "house", "speed"] as const).map((column) => <label key={column} className="flex items-center gap-1.5 capitalize"><input type="checkbox" checked={settings.planetColumns.includes(column)} onChange={() => update({ planetColumns: toggle(settings.planetColumns, column) })} />{column}</label>)}</div>
            </fieldset>
            <fieldset className="rounded-lg border border-border p-3"><legend className="px-1 font-semibold">Returns</legend>
              <div className="flex flex-wrap gap-3">{RETURN_OPTIONS.map((item) => <label key={item.key} className="flex items-center gap-1.5"><input type="checkbox" checked={settings.returns.includes(item.key)} onChange={() => update({ returns: toggle(settings.returns, item.key) })} />{item.label}</label>)}</div>
            </fieldset>
            <fieldset className="rounded-lg border border-border p-3"><legend className="px-1 font-semibold">Strength</legend>
              <div className="flex flex-wrap gap-3">{STRENGTH_OPTIONS.map((item) => <label key={item.key} className="flex items-center gap-1.5"><input type="checkbox" checked={settings.strength.includes(item.key)} onChange={() => update({ strength: toggle(settings.strength, item.key) })} />{item.label}</label>)}</div>
            </fieldset>
          </div>
        )}
      </header>

      {has("charts") && (
        <Card title="Chart">
          {cusps.error && <p className="mb-2 text-xs text-destructive">{cusps.error}</p>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {settings.charts.map((kind) => (
              <figure key={kind} className="min-w-0">
                <figcaption className="mb-1 text-center text-xs font-medium text-muted-foreground">{kind === "bhava" ? `Bhava cusps · ${BHAVA_SYSTEMS.find((item) => item.key === settings.bhavaSystem)?.label}` : `D1 · ${CHART_KINDS.find((item) => item.key === kind)?.label}`}</figcaption>
                <div className="mx-auto aspect-square w-full max-w-[360px]">
                  {kind === "bhava"
                    ? cusps.cusps.length === 12 && <Chart style="bhava" ascendant={data.ascendant} planets={data.planets} points={data.points} houseCusps={cusps.cusps} varga={1} language="en" preferences={{ ...preferences, showBhavaCusps: true, showSignNumbers: false, useSignIcons: false }} />
                    : <Chart style={kind === "north" ? "diamond" : kind === "south" ? "south" : "placidus"} ascendant={data.ascendant} planets={data.planets} points={data.points} houseCusps={data.houseCusps} varga={1} language={language} preferences={kind === "placidus" ? { ...preferences, showBhavaCusps: true } : { ...preferences, showBhavaCusps: false }} />}
                </div>
              </figure>
            ))}
            {settings.showD9 && ([settings.charts.includes("south") ? "south" : "diamond"] as const).map((style) => (
              <figure key={`d9-${style}`} className="min-w-0">
                <figcaption className="mb-1 text-center text-xs font-medium text-muted-foreground">D9 · {style === "diamond" ? "North" : "South"}</figcaption>
                <div className="mx-auto aspect-square w-full max-w-[360px]"><Chart style={style} ascendant={data.ascendant} planets={data.planets} points={data.points} varga={9} language={language} preferences={{ ...preferences, showBhavaCusps: false }} /></div>
              </figure>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {has("dasha") && dasha && (
          <Card title="Vimshottari dasha" right={<label className="flex items-center gap-1.5 text-xs text-muted-foreground">Down to
            <select aria-label="Vimshottari depth" value={settings.dashaDepth} onChange={(event) => update({ dashaDepth: Number(event.target.value) })} className="h-7 rounded border border-input bg-card px-1 text-foreground">
              {VIMSHOTTARI_LEVEL_NAMES.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
            </select></label>}>
            <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              {VIMSHOTTARI_LEVEL_NAMES.slice(0, Math.max(1, settings.dashaDepth)).map((label, index) => {
                const period = dasha.current[index];
                const progress = period ? Math.min(100, Math.max(0, ((now - period.start.getTime()) / (period.end.getTime() - period.start.getTime())) * 100)) : 0;
                return (
                  <div key={label} className="rounded-lg bg-muted/40 p-2">
                    <p className="text-muted-foreground">{label}</p>
                    <p className="font-semibold">{period ? planetName(period.lords[index], language) : "—"}</p>
                    {period && <><p className="text-[10px] text-muted-foreground">until {index >= 4 ? fmtDateTime(period.end, tz) : fmtDate(period.end, tz)}</p><div className="mt-1 h-1.5 rounded bg-border"><div className="h-1.5 rounded bg-primary" style={{ width: `${progress}%` }} /></div></>}
                  </div>
                );
              })}
            </div>
            <table className="mt-3 w-full text-left text-xs">
              <thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">{VIMSHOTTARI_LEVEL_NAMES[Math.max(1, settings.dashaDepth) - 1]}{settings.dashaDepth > 1 ? ` (in current ${VIMSHOTTARI_LEVEL_NAMES[settings.dashaDepth - 2]})` : ""}</th><th>From</th><th>To</th></tr></thead>
              <tbody className="divide-y divide-border">{dashaRows.map((period) => { const current = period.start.getTime() <= now && now < period.end.getTime(); const f = settings.dashaDepth >= 5 ? fmtDateTime : fmtDate; return <tr key={period.start.toISOString()} className={current ? "bg-accent/50 font-semibold" : ""}><td className="py-1">{period.lords.map((l) => planetName(l, language)).join(" › ")}</td><td>{f(period.start, tz)}</td><td>{f(period.end, tz)}</td></tr>; })}</tbody>
            </table>
          </Card>
        )}

        {has("planets") && (
          <Card title="Planet info">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-xs">
                <thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1.5">Body</th><th>Sign</th>{settings.planetColumns.includes("degree") && <th>Degree</th>}{settings.planetColumns.includes("declination") && <th>Declination</th>}{settings.planetColumns.includes("nakshatra") && <th>Nakshatra</th>}{settings.planetColumns.includes("house") && <th>House</th>}{settings.planetColumns.includes("speed") && <th>Speed</th>}</tr></thead>
                <tbody className="divide-y divide-border">
                  {[data.ascendant, ...data.planets, data.mc].map((planet) => (
                    <tr key={planet.id}>
                      <th className="py-1.5 font-medium">{planetName(planet.name, language)}{planet.motion === "R" && planet.name !== "Rahu" && planet.name !== "Ketu" ? " ℞" : ""}</th>
                      <td>{signName(planet.signName, language)}</td>
                      {settings.planetColumns.includes("degree") && <td className="font-mono">{dms(planet.degree)}</td>}
                      {settings.planetColumns.includes("declination") && <td className={`font-mono ${Math.abs(planet.declination ?? 0) > 23.44 ? "font-semibold text-rose-700" : ""}`} title={Math.abs(planet.declination ?? 0) > 23.44 ? "Out of bounds" : undefined}>{Number.isFinite(planet.declination) ? `${planet.declination >= 0 ? "N" : "S"} ${dms(Math.abs(planet.declination))}` : "—"}</td>}
                      {settings.planetColumns.includes("nakshatra") && <td>{nakshatraName(planet.nakshatraName, language)} {planet.pada}</td>}
                      {settings.planetColumns.includes("house") && <td>{planet.house}</td>}
                      {settings.planetColumns.includes("speed") && <td className="font-mono">{planet.speed.toFixed(3)}°</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {has("midpoints") && (
        <Card title="Midpoints · planets & cusps" right={<span className="text-xs text-muted-foreground">orb {settings.mpOrb}° · {settings.midpointAspects.map((key) => TREE_ASPECTS.find((item) => item.key === key)?.symbol).join(" ")}</span>}>
          {midpointRows.length === 0 ? <p className="text-xs text-muted-foreground">No planet or cusp falls on a midpoint within {settings.mpOrb}°.</p> : (
            <div className="max-h-[480px] overflow-auto">
              <table className="w-full min-w-[420px] text-left text-xs">
                <thead className="sticky top-0 bg-card text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Midpoint</th><th>Position</th><th>Planets / cusps on it</th></tr></thead>
                <tbody className="divide-y divide-border">{midpointRows.map((row) => (
                  <tr key={row.pair.join("/")}>
                    <td className="py-1 font-medium">{row.pair[0]}/{row.pair[1]}</td>
                    <td className="font-mono">{SIGNS[Math.floor(row.midpoint / 30)].slice(0, 3)} {dms(row.midpoint % 30)}</td>
                    <td>{row.contacts.length ? row.contacts.map((c) => `${c.symbol} ${c.name} (${c.orb.toFixed(2)}°)`).join(", ") : <span className="text-muted-foreground">—</span>}</td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </Card>
      )}
      {has("elements") && <ElementModalityGrid bodies={[...data.planets.filter((p) => ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"].includes(p.name)).map((p) => ({ name: p.name, longitude: p.longitude })), ...(data.planets.find((p) => p.name === "Rahu") ? [{ name: "True Node", longitude: data.planets.find((p) => p.name === "Rahu")!.longitude }] : []), { name: "ASC", longitude: data.ascendant.longitude }, { name: "MC", longitude: data.mc.longitude }]} tropicalShift={data.ayanamsa.degrees} chartSidereal={data.input.zodiacMode !== "tropical"} />}

      {has("dignities") && <EssentialDignitiesCard data={data} />}
      {has("returns") && settings.returns.map((key) => (
        <section key={key} className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-semibold">{RETURN_OPTIONS.find((item) => item.key === key)?.label}</h3>
          <ReturnsTab lockTab={key} />
        </section>
      ))}
      {has("aspects") && <AspectsTab data={data} language={language} useSignIcons={preferences.useSignIcons} />}
      {has("jaimini") && <JaiminiWidget data={data} Chart={Chart} preferences={preferences} language={language} />}
      {has("ashtakavarga") && <Card title="Ashtakavarga kundli (bindus only)"><AshtakavargaKundli data={data} /></Card>}
      {has("strength") && settings.strength.map((key) => <StrengthAnalysisTab key={key} data={data} section={key} />)}
      {has("nadi") && <NadiPanel ascendant={data.ascendant} planets={data.planets} time={data.input.time} chartInput={data.input} />}
    </div>
  );
}
