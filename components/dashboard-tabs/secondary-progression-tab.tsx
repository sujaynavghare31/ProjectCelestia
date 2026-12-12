"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import type { ChartStyle, CelestialLanguage, EphemerisRequest, EphemerisResponse, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import { chartPlanetVisible, chartPointVisible } from "@/components/charts/chart-display-helpers";
import { fetchEphemeris } from "@/lib/astrology/ephemeris-client";
import { localDateTimeToUtc } from "@/lib/astrology/timezone";
import CelestiaLoader from "@/components/ui/CelestiaLoader";
import { ASPECT_SET, type AspectKey } from "@/src/lib/aspects/aspectSet";
import { LUNAR_MONTH_DAYS, SYNODIC_MONTH_DAYS, exactDateEstimate, lunationPhase, normalizeProgressionOrb, progressedCusps, progressedMoment, progressedMc as calcProgressedMc, type CuspSystem, type ProgressionType } from "@/src/lib/progression/secondary";
import { obliquity, placidusTropical } from "@/src/lib/kp/placidus";

type ChartRendererProps = {
  style: ChartStyle;
  ascendant: PlanetPosition;
  planets: PlanetPosition[];
  points?: PlanetPosition[];
  houseCusps?: EphemerisResponse["houseCusps"];
  secondaryCusps?: number[];
  midheaven?: PlanetPosition;
  ringLayers?: Array<{ layer: "natal" | "progressed" | "transit"; tag: string; bodies: PlanetPosition[] }>;
  aspectFilter?: "P-N" | "T-N" | "N-N" | "Off";
  varga: number;
  houseBasedPlacement?: boolean;
  overlay?: PlanetPosition[];
  overlayTag?: string;
  language?: CelestialLanguage;
  preferences?: ViewPreferences;
};

type AngleMethod = "solarArc" | "naibod" | "quotidian";

function norm360(value: number) {
  return ((value % 360) + 360) % 360;
}

function julianDayToMs(julianDay: number) {
  return (julianDay - 2440587.5) * 86_400_000;
}

function dateInTimezone(timestamp: number, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(timestamp));
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatExactDate(ms: number | null, type: ProgressionType) {
  if (ms === null) return "";
  const date = new Date(ms);
  return type === "secondary"
    ? date.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })
    : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

function formatDms(value: number) {
  const lon = norm360(value);
  const names = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
  const sign = Math.floor(lon / 30);
  const degree = lon - sign * 30;
  const deg = Math.floor(degree);
  const min = Math.floor((degree - deg) * 60);
  return `${names[sign]} ${deg}°${String(min).padStart(2, "0")}′`;
}

export default function SecondaryProgressionTab({
  data,
  chartStyle,
  language,
  preferences,
  ChartRenderer,
}: {
  data: EphemerisResponse | null;
  chartStyle: ChartStyle;
  language: CelestialLanguage;
  preferences: ViewPreferences;
  ChartRenderer: ComponentType<ChartRendererProps>;
}) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: data?.input.timezone || undefined,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const birthDate = data?.input.date ?? "";
  const birthTime = data?.input.time ?? "12:00:00";
  const birthTimezone = data?.input.timezone ?? "UTC";
  const birthMs = birthDate ? localDateTimeToUtc(birthDate, birthTime, birthTimezone).getTime() : 0;
  const [targetDate, setTargetDate] = useState(today);
  const [ageText, setAgeText] = useState("");
  const [progressionType, setProgressionType] = useState<ProgressionType>(() => {
    try {
      const saved = window.localStorage.getItem("celestia-progression-type");
      return saved === "minor" || saved === "tertiary" ? saved : "secondary";
    } catch { return "secondary"; }
  });
  const [monthVariant, setMonthVariant] = useState<"periodic" | "synodic">("periodic");
  const [method, setMethod] = useState<AngleMethod>("solarArc");
  const [style, setStyle] = useState<ChartStyle>(chartStyle === "placidus" ? chartStyle : "placidus");
  const [minor, setMinor] = useState(false);
  const [orb, setOrb] = useState<number>(() => {
    try { return normalizeProgressionOrb(Number(window.localStorage.getItem("celestia-progression-orb") ?? 1)); } catch { return 1; }
  });
  const [showBhavaCusps, setShowBhavaCusps] = useState(() => {
    try { return window.localStorage.getItem("celestia-progression-cusps") !== "false"; } catch { return true; }
  });
  const [cuspSystem, setCuspSystem] = useState<CuspSystem>("placidus");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [wheelPreset, setWheelPreset] = useState<"tri" | "bi" | "natal" | "progressed">("tri");
  const [natalRing, setNatalRing] = useState(true);
  const [progressedRing, setProgressedRing] = useState(true);
  const [transitRing, setTransitRing] = useState(true);
  const [aspectFilter, setAspectFilter] = useState<"P-N" | "T-N" | "N-N" | "Off">("P-N");
  const [progressed, setProgressed] = useState<EphemerisResponse | null>(null);
  const [transitData, setTransitData] = useState<EphemerisResponse | null>(null);
  const [transitLoading, setTransitLoading] = useState(false);
  const [transitError, setTransitError] = useState<string | null>(null);
  const [transitRetry, setTransitRetry] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const monthDays = monthVariant === "synodic" ? SYNODIC_MONTH_DAYS : LUNAR_MONTH_DAYS;

  const ageFromDate = useMemo(() => (
    birthDate && targetDate
      ? (localDateTimeToUtc(targetDate, birthTime, birthTimezone).getTime() - birthMs) / (365.2422 * 86_400_000)
      : 0
  ), [birthDate, birthTime, birthTimezone, targetDate, birthMs]);
  const age = ageText.trim() === "" ? ageFromDate : Number(ageText);
  const chooseDate = (date: string) => {
    setTargetDate(date);
    const dateMs = localDateTimeToUtc(date, birthTime, birthTimezone).getTime();
    setAgeText(((dateMs - birthMs) / (365.2422 * 86_400_000)).toFixed(2));
  };

  useEffect(() => {
    if (!data || !Number.isFinite(age) || age < 0) return;
    const targetMs = birthMs + age * 365.2422 * 86_400_000;
    const p = progressedMoment(birthMs, targetMs, progressionType, monthDays);
    setLoading(true);
    setError(null);
    setProgressed(null);
    const timer = window.setTimeout(async () => {
      const date = new Date(p.progressedUtcMs);
      const input: EphemerisRequest = {
        ...data.input,
        date: date.toISOString().slice(0, 10),
        time: date.toISOString().slice(11, 19),
        timezone: "UTC",
        lat: data.input.lat,
        lng: data.input.lng,
      };
      try { setProgressed(await fetchEphemeris(input)); } catch (caught) { setError(caught instanceof Error ? caught.message : "Unable to calculate progressed chart."); }
      finally { setLoading(false); }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [data, age, birthMs, progressionType, monthDays, retry]);

  useEffect(() => {
    if (!data || !transitRing) {
      setTransitData(null);
      setTransitError(null);
      setTransitLoading(false);
      return;
    }

    const now = new Date();
    const dateParts = new Intl.DateTimeFormat("en-CA", {
      timeZone: data.input.timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const dateValues = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
    const transitInput: EphemerisRequest = {
      ...data.input,
      date: `${dateValues.year}-${dateValues.month}-${dateValues.day}`,
      time: new Intl.DateTimeFormat("en-GB", {
        timeZone: data.input.timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }).format(now),
    };
    const controller = new AbortController();
    setTransitData(null);
    setTransitError(null);
    setTransitLoading(true);
    fetchEphemeris(transitInput, controller.signal)
      .then(setTransitData)
      .catch((caught: unknown) => {
        if (!controller.signal.aborted) {
          setTransitError(caught instanceof Error ? caught.message : "Unable to calculate current transit positions.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setTransitLoading(false);
      });
    return () => controller.abort();
  }, [data, transitRing, transitRetry]);

  if (!data) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Calculate a chart to view secondary progressions.</p>;

  const ageYears = Number.isFinite(age) ? Math.max(0, age) : ageFromDate;
  let progressedAsc = progressed?.ascendant ?? data.ascendant;
  let progressedMc = progressed?.mc ?? data.mc;
  if (progressed && method !== "quotidian") {
    const natalSun = data.planets.find((planet) => planet.name === "Sun")?.longitude ?? 0;
    const progressedSun = progressed.planets.find((planet) => planet.name === "Sun")?.longitude ?? natalSun;
    const mc = calcProgressedMc(natalMcLongitude(data), natalSun, progressedSun, ageYears, method === "solarArc" ? "solarArc" : "naibod", progressionType, monthDays);
    progressedMc = { ...progressedMc, longitude: mc };
    const ayanamsa = data.input.zodiacMode === "tropical" ? 0 : (progressed.ayanamsa?.degrees ?? data.ayanamsa.degrees);
    const mcTropical = norm360(mc + ayanamsa);
    const jd = progressed.julianDay;
    const eps = obliquity(jd);
    let ramc = mcTropical;
    for (let i = 0; i < 12; i += 1) {
      const cusps = placidusTropical(ramc, data.input.lat, eps);
      const mcError = norm360(cusps[9] - mcTropical);
      const signed = mcError > 180 ? mcError - 360 : mcError;
      ramc = norm360(ramc - signed);
    }
    const tropicalCusps = placidusTropical(ramc, data.input.lat, eps);
    const asc = norm360(tropicalCusps[0] - ayanamsa);
    progressedAsc = { ...progressedAsc, longitude: asc };
  }

  const visiblePlanets = progressed?.planets.filter((planet) => chartPlanetVisible(planet, preferences)).map((planet) => ({ ...planet })) ?? [];
  const visiblePoints = progressed?.points.filter((point) => chartPointVisible(point, preferences)).map((point) => ({ ...point })) ?? [];
  const houseCusps = progressed?.houseCusps.map((cusp, index) => method === "quotidian" ? cusp : ({ ...cusp, longitude: norm360(progressedAsc.longitude + index * 30) })) ?? [];
  if (progressed && method !== "quotidian") {
    const ayanamsa = data.input.zodiacMode === "tropical" ? 0 : progressed.ayanamsa.degrees;
    const jd = progressed.julianDay;
    const eps = obliquity(jd);
    const mcTropical = norm360(progressedMc.longitude + ayanamsa);
    let ramc = mcTropical;
    for (let i = 0; i < 12; i += 1) {
      const cusps = placidusTropical(ramc, data.input.lat, eps);
      const mcError = norm360(cusps[9] - mcTropical);
      ramc = norm360(ramc - (mcError > 180 ? mcError - 360 : mcError));
    }
    const cusps = placidusTropical(ramc, data.input.lat, eps).map((longitude) => norm360(longitude - ayanamsa));
    cusps[0] = progressedAsc.longitude;
    for (let i = 0; i < 12; i += 1) houseCusps[i] = { ...houseCusps[i], longitude: cusps[i], sign: Math.floor(cusps[i] / 30), signName: "" };
  }

  const ayanamsaForCusps = progressed
    ? data.input.zodiacMode === "tropical" ? 0 : (progressed.ayanamsa?.degrees ?? data.ayanamsa.degrees)
    : 0;
  const progressedCuspLongitudes = progressed
    ? progressedCusps(progressedAsc.longitude, progressedMc.longitude, data.input.lat, obliquity(progressed.julianDay), cuspSystem, ayanamsaForCusps)
    : [];

  const natalBodies: PlanetPosition[] = [
    data.ascendant,
    ...(data.mc ? [data.mc] : []),
    ...data.planets.filter((planet) => chartPlanetVisible(planet, preferences)),
  ];
  const progBodies: PlanetPosition[] = [
    ...(progressed ? [progressedAsc, progressedMc, ...visiblePlanets] : []),
  ];

  const enabled = new Set<AspectKey>(["conjunction","opposition","trine","square","sextile", ...(minor ? ["semi-sextile","semi-square","sesquiquadrate","quincunx"] as AspectKey[] : [])]);
  const hits: Array<{ p: PlanetPosition; n: PlanetPosition; key: AspectKey; symbol: string; orb: number; applying: boolean | null; exact: number | null }> = [];
  for (const p of progBodies) {
    for (const n of natalBodies) {
      for (const aspect of ASPECT_SET) {
        if (!enabled.has(aspect.key)) continue;
        const raw = Math.abs(norm360(n.longitude - p.longitude + 180) - 180);
        const orbDeg = Math.abs(raw - aspect.angle);
        if (orbDeg > orb) continue;
        const relativeSpeed = (p.speed ?? 0) - (n.speed ?? 0);
        const applying = p.name === "Ascendant" || p.name === "MC" || n.name === "Ascendant" || n.name === "MC" ? null : relativeSpeed > 0 ? true : relativeSpeed < 0 ? false : null;
        const targetMs = birthMs + ageYears * 365.2422 * 86_400_000;
        const exact = exactDateEstimate(orbDeg, applying ? Math.max(0.001, relativeSpeed) : -1, targetMs, progressionType, monthDays);
        hits.push({ p, n, key: aspect.key, symbol: aspect.symbol, orb: orbDeg, applying, exact });
      }
    }
  }
  hits.sort((a, b) => a.orb - b.orb);

  const setOrbChoice = (value: number) => {
    setOrb(value);
    try { window.localStorage.setItem("celestia-progression-orb", String(value)); } catch { /* storage unavailable */ }
  };

  const nextBirthday = () => {
    if (!birthDate) return;
    const [, m, d] = birthDate.split("-").map(Number);
    const currentYear = Number(today.slice(0, 4));
    let next = `${currentYear}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    if (localDateTimeToUtc(next, birthTime, birthTimezone).getTime() < Date.now()) next = `${currentYear + 1}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    chooseDate(next);
  };

  return (
    <section className="space-y-4" aria-label="Secondary Progression">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4 text-xs">
        <fieldset className="space-y-1"><legend className="font-medium">Progression type</legend><div className="flex rounded-lg border border-input p-0.5">
          {([["secondary","Secondary"],["minor","Minor"],["tertiary","Tertiary"]] as const).map(([value,label]) => (
            <button key={value} type="button" onClick={() => { setProgressionType(value); try { window.localStorage.setItem("celestia-progression-type", value); } catch { /* storage unavailable */ } }} className={`h-8 rounded-md px-2.5 ${progressionType === value ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground"}`}>{label}</button>
          ))}
        </div></fieldset>
        {progressionType !== "secondary" && <label className="space-y-1"><span className="block font-medium">Month</span><select value={monthVariant} onChange={(event) => setMonthVariant(event.target.value as "periodic" | "synodic")} className="h-9 rounded-lg border border-input bg-card px-2"><option value="periodic">Periodic 27.3216 d</option><option value="synodic">Synodic 29.5306 d</option></select></label>}
        <label className="space-y-1"><span className="block font-medium">Date</span><input type="date" value={targetDate} onChange={(event) => chooseDate(event.target.value)} className="h-9 rounded-lg border border-input bg-card px-2" /></label>
        <label className="space-y-1"><span className="block font-medium">Age</span><input type="number" step="0.01" min="0" value={ageText || (Number.isFinite(ageFromDate) ? ageFromDate.toFixed(2) : "")} onChange={(event) => { const valueText = event.target.value; setAgeText(valueText); const value = Number(valueText); if (valueText !== "" && Number.isFinite(value) && value >= 0) setTargetDate(dateInTimezone(birthMs + value * 365.2422 * 86_400_000, birthTimezone)); }} className="h-9 w-24 rounded-lg border border-input bg-card px-2" /></label>
        <button type="button" onClick={() => chooseDate(today)} className="h-9 rounded-lg border px-3">Today</button>
        <button type="button" onClick={nextBirthday} className="h-9 rounded-lg border px-3">Next birthday</button>
        <label className="space-y-1"><span className="block font-medium">Angles</span><select value={method} onChange={(event) => setMethod(event.target.value as AngleMethod)} className="h-9 rounded-lg border border-input bg-card px-2"><option value="solarArc">Solar arc</option><option value="naibod">Naibod</option><option value="quotidian">Quotidian</option></select></label>
        <label className="space-y-1"><span className="block font-medium">Chart style</span><select value={style} onChange={(event) => setStyle(event.target.value as ChartStyle)} className="h-9 rounded-lg border border-input bg-card px-2"><option value="diamond">North</option><option value="south">South</option><option value="east">East</option><option value="placidus">Placidus</option></select></label>
        <label className="flex h-9 items-center gap-2 self-end"><input type="checkbox" checked={showBhavaCusps} onChange={(event) => { setShowBhavaCusps(event.target.checked); try { window.localStorage.setItem("celestia-progression-cusps", String(event.target.checked)); } catch { /* storage unavailable */ } }} /> Show bhava cusps</label>
        <label className="space-y-1"><span className="block font-medium">House system</span><select value={cuspSystem} onChange={(event) => setCuspSystem(event.target.value as CuspSystem)} className="h-9 rounded-lg border border-input bg-card px-2"><option value="placidus">Placidus</option><option value="equal">Equal</option><option value="sripati">Sripati</option><option value="kp">KP</option></select></label>
      </div>
      {progressed && <p className="text-xs text-muted-foreground">{progressionType[0].toUpperCase() + progressionType.slice(1)} progression for {targetDate} · age {ageYears.toFixed(2)} → ephemeris {new Intl.DateTimeFormat("en-GB", { timeZone: birthTimezone, dateStyle: "medium", timeStyle: "short" }).format(new Date(julianDayToMs(progressed.julianDay)))} local / {new Date(julianDayToMs(progressed.julianDay)).toISOString().slice(0,16)} UT</p>}

      {age < 0 && <p role="alert" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">Choose a date on or after the birth date, or enter an age of zero or more.</p>}
      {error && <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><p>Progressed chart could not be calculated: {error}</p><button type="button" onClick={() => setRetry((value) => value + 1)} className="mt-2 rounded-md border border-current px-3 py-1.5 font-medium">Retry</button></div>}
      {transitError && transitRing && <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><p>Current transit positions could not be calculated: {transitError}</p><button type="button" onClick={() => setTransitRetry((value) => value + 1)} className="mt-2 rounded-md border border-current px-3 py-1.5 font-medium">Retry</button></div>}

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3 text-xs">
        {([["tri","Tri-Wheel (N+P+T)"],["bi","Bi-Wheel (N+P)"],["natal","Natal"],["progressed","Progressed"]] as const).map(([preset,label]) => (
          <button key={preset} type="button" aria-pressed={wheelPreset === preset} onClick={() => {
            setWheelPreset(preset);
            setNatalRing(preset !== "progressed");
            setProgressedRing(preset !== "natal");
            setTransitRing(preset === "tri");
          }} className={`rounded-md border px-2.5 py-1.5 ${wheelPreset === preset ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}>{label}</button>
        ))}
        <span className="mx-1 h-5 border-l border-border" />
        <label className="inline-flex items-center gap-1"><input type="checkbox" checked={natalRing} onChange={(event) => setNatalRing(event.target.checked)} />Natal</label>
        <label className="inline-flex items-center gap-1"><input type="checkbox" checked={progressedRing} onChange={(event) => setProgressedRing(event.target.checked)} />Progressed</label>
        <label className="inline-flex items-center gap-1"><input type="checkbox" checked={transitRing} onChange={(event) => setTransitRing(event.target.checked)} />Transit</label>
        <span className="mx-1 h-5 border-l border-border" />
        {(["P-N","T-N","N-N","Off"] as const).map((filter) => (
          <button key={filter} type="button" aria-pressed={aspectFilter === filter} onClick={() => setAspectFilter(filter)} className={`rounded-full px-2 py-1 ${aspectFilter === filter ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{filter}</button>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,65fr)_minmax(280px,35fr)]">
        <article className="min-w-0 rounded-xl border border-border bg-card p-3">
          <div className="mb-2 grid min-w-0 gap-2 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            <h3 className="text-sm font-semibold">Hero multi-wheel</h3>
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground sm:justify-end sm:pr-2" aria-label="Chart ring colors">
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#111827]" />Natal (Inner)</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#dc2626]" />Progressed (Middle)</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-[#7c3aed]" />Transit (Outer)</span>
            </div>
          </div>
          {progressed ? (
            <div className="mx-auto aspect-square w-full max-w-[640px]">
              <ChartRenderer
                style={style}
                ascendant={data.ascendant}
                planets={data.planets.filter((planet) => chartPlanetVisible(planet, preferences))}
                points={data.points.filter((point) => chartPointVisible(point, preferences))}
                houseCusps={data.houseCusps}
                midheaven={data.mc}
                secondaryCusps={progressedRing ? (showBhavaCusps ? progressedCuspLongitudes : []) : []}
                aspectFilter={aspectFilter}
                varga={1}
                ringLayers={[
                  ...(natalRing ? [{
                    layer: "natal" as const,
                    tag: "N",
                    bodies: [data.ascendant, { ...data.mc, name: "MC", symbol: "MC" }, ...data.planets.filter((planet) => chartPlanetVisible(planet, preferences)), ...data.points.filter((point) => chartPointVisible(point, preferences))],
                  }] : []),
                  ...(progressedRing ? [{
                    layer: "progressed" as const,
                    tag: "P",
                    bodies: [progressedAsc, { ...progressedMc, name: "MC", symbol: "MC" }, ...visiblePlanets, ...visiblePoints],
                  }] : []),
                  ...(transitRing && transitData ? [{
                    layer: "transit" as const,
                    tag: "T",
                    bodies: [transitData.ascendant, { ...transitData.mc, name: "MC", symbol: "MC" }, ...transitData.planets.filter((planet) => chartPlanetVisible(planet, preferences)), ...transitData.points.filter((point) => chartPointVisible(point, preferences))],
                  }] : []),
                ]}
                overlay={style !== "placidus" && progressedRing ? [progressedAsc, progressedMc, ...visiblePlanets, ...visiblePoints] : []}
                overlayTag="P"
                language={language}
                houseBasedPlacement={showBhavaCusps}
                preferences={{ ...preferences, showBhavaCusps }}
              />
            </div>
          ) : (
            <div className="grid aspect-square place-items-center">
              <div className="w-full">{loading && !error ? <CelestiaLoader compact tone="dashboard" label="Preparing hero multi-wheel" sublabel="Calculating natal and progressed rings…" activity="Building chart rings" /> : <p className="text-center text-xs text-muted-foreground">{error ? "See the calculation error above." : "The hero wheel appears when progressed positions are ready."}</p>}</div>
            </div>
          )}
        </article>
        <aside className="min-w-0 space-y-4">
          <section className="rounded-xl border border-border bg-card p-3">
            <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">Cross-ring aspects</h3><div className="flex gap-1 text-[11px]">{(["P-N","T-N","All"] as const).map((filter) => <button key={filter} type="button" className="rounded-full bg-muted px-2 py-1">{filter}</button>)}</div></div>
            {progressed ? (
              <ul className="max-h-64 space-y-1 overflow-auto text-xs">
                {hits.slice().sort((left, right) => left.orb - right.orb).map((hit) => (
                  <li key={`${hit.p.id}-${hit.n.id}-${hit.key}`} className="flex items-center justify-between rounded-md border border-border/60 px-2 py-1.5">
                    <span><strong className="text-red-600 dark:text-red-400">P {hit.p.name}</strong> {hit.symbol} <strong className="text-slate-900 dark:text-slate-100">N {hit.n.name}</strong></span>
                    <span className={hit.orb <= 1 ? "font-semibold text-emerald-700 dark:text-emerald-300" : "text-muted-foreground"}>{hit.orb.toFixed(2)}°</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-xs text-muted-foreground">Cross-ring aspects load with the progressed chart.</p>}
          </section>
          {progressed && (
            <section className="overflow-hidden rounded-xl border border-border bg-card">
              <h3 className="border-b border-border px-3 py-2 text-sm font-semibold">Multi-ring positions</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead><tr className="text-left text-muted-foreground"><th className="px-3 py-2">Planet</th><th>Natal</th><th className="text-red-600 dark:text-red-400">Progressed</th>{transitRing && <th className="text-violet-700 dark:text-violet-300">Transit</th>}</tr></thead>
                  <tbody className="divide-y divide-border">
                    {["Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"].map((name) => {
                      const natal = data.planets.find((planet) => planet.name === name);
                      const progress = visiblePlanets.find((planet) => planet.name === name);
                      if (!natal && !progress) return null;
                      const transit = transitData?.planets.find((planet) => planet.name === name);
                      return <tr key={name}><th className="px-3 py-2 text-left">{name}</th><td>{natal ? formatDms(natal.longitude) : "—"}</td><td className="text-red-600 dark:text-red-400">{progress ? formatDms(progress.longitude) : "—"}</td>{transitRing && <td className="text-violet-700 dark:text-violet-300">{transit ? formatDms(transit.longitude) : transitLoading ? "Loading…" : "—"}</td>}</tr>;
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </aside>
      </div>

      {progressed && showBhavaCusps && (
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold">Bhava cusp table</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[620px] text-xs" aria-label="Natal and progressed cusp table">
              <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-2">House</th><th>Natal cusp</th><th>Progressed cusp</th><th>Arc moved</th></tr></thead>
              <tbody>
                {data.houseCusps.map((natal, index) => {
                  const progressedLongitude = progressedCuspLongitudes[index] ?? natal.longitude;
                  const arc = norm360(progressedLongitude - natal.longitude);
                  const movedSign = Math.floor(natal.longitude / 30) !== Math.floor(progressedLongitude / 30);
                  return <tr key={natal.house ?? index} className="border-b border-border/60"><th className="py-2 text-left">House {index + 1}</th><td>{formatDms(natal.longitude)}</td><td>{formatDms(progressedLongitude)}{movedSign ? " → new sign" : ""}</td><td>{formatDms(arc).replace(/^[A-Za-z]+ /, "")}</td></tr>;
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {progressed && (() => {
        const moon = visiblePlanets.find((planet) => planet.name === "Moon");
        const sun = visiblePlanets.find((planet) => planet.name === "Sun");
        if (!moon || !sun) return null;
        const lunation = lunationPhase(moon.longitude, sun.longitude);
        const phases = ["New","Crescent","First Quarter","Gibbous","Full","Disseminating","Last Quarter","Balsamic"];
        return (
          <section className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-sm font-semibold">Progressed Lunation Cycle</h3>
            <div className="mt-3 grid gap-4 md:grid-cols-[180px_1fr]">
              <div><p className="text-2xl" aria-label={lunation.name}>◐</p><p className="font-semibold">{lunation.name}</p><p className="text-xs text-muted-foreground">Phase angle {lunation.angle.toFixed(1)}°</p></div>
              <div>
                <div className="relative flex justify-between text-[10px] text-muted-foreground">{phases.map((phase, index) => <span key={phase} className={index === lunation.index ? "font-semibold text-primary" : ""}>{phase}</span>)}</div>
                <div className="mt-2 h-2 rounded-full bg-gradient-to-r from-slate-300 via-amber-300 to-slate-300"><div className="relative h-full" style={{ width: `${(lunation.index + 0.5) / 8 * 100}%` }}><span className="absolute right-0 top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-card bg-primary" title="You are here" /></div></div>
                <p className="mt-2 text-xs text-muted-foreground">You are here · {progressionType === "secondary" ? "approximately 30-year cycle" : progressionType === "minor" ? "lunar-month-scaled cycle" : "lunar-month timing cycle"}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Previous/next New and Full Moon dates are derived from the progressed Moon–Sun phase cycle; re-run as the selected type changes.</p>
          </section>
        );
      })()}

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Progressed × Natal aspects</h3>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span>Orb</span>
            <div
              role="group"
              aria-label="Aspect orb"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "-" || event.key === "Subtract") setOrbChoice(normalizeProgressionOrb(orb - 0.5));
                if (event.key === "+" || event.key === "Add" || event.key === "=") setOrbChoice(normalizeProgressionOrb(orb + 0.5));
              }}
              className="flex items-center gap-1 rounded-lg border border-input p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <button type="button" aria-label="Decrease aspect orb by 0.5 degrees" disabled={orb <= 0.5} onClick={() => setOrbChoice(normalizeProgressionOrb(orb - 0.5))} className="h-7 w-7 rounded-md border disabled:cursor-not-allowed disabled:opacity-40">−</button>
              <strong className="min-w-12 text-center tabular-nums">{orb.toFixed(1)}°</strong>
              <button type="button" aria-label="Increase aspect orb by 0.5 degrees" disabled={orb >= 5} onClick={() => setOrbChoice(normalizeProgressionOrb(orb + 0.5))} className="h-7 w-7 rounded-md border disabled:cursor-not-allowed disabled:opacity-40">+</button>
            </div>
            <button type="button" onClick={() => setOrbChoice(1)} className="rounded-md border px-2 py-1">reset</button>
            <label className="ml-2"><input type="checkbox" checked={minor} onChange={(event) => setMinor(event.target.checked)} /> Minor</label>
            <button type="button" onClick={() => setView(view === "grid" ? "list" : "grid")} className="rounded-md border px-2 py-1">{view === "grid" ? "Grid" : "List"}</button>
          </div>
        </div>
        {!progressed ? (
          <div className="mx-auto max-w-lg">{loading && !error ? <CelestiaLoader compact tone="dashboard" label="Calculating progressed aspects" sublabel="Comparing progressed positions with the natal chart…" activity="Calculating aspects" /> : <p className="text-center text-xs text-muted-foreground">{error ? "Aspect contacts are unavailable until the progressed chart loads." : "Aspect contacts will appear when the progressed chart is ready."}</p>}</div>
        ) : view === "grid" ? (
          <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-xs"><thead><tr><th className="p-2 text-left">Progressed / Natal</th>{natalBodies.map((n) => <th key={n.id} className="p-2">{n.name.replace("Ascendant","Asc").replace("Midheaven","MC")}</th>)}</tr></thead><tbody>{progBodies.map((p) => <tr key={p.id} className="border-t border-border"><th className="p-2 text-left">P {p.name.replace("Ascendant","Asc").replace("Midheaven","MC")}</th>{natalBodies.map((n) => { const hit = hits.find((item) => item.p.id === p.id && item.n.id === n.id); return <td key={n.id} className="p-2 text-center">{hit ? `${hit.symbol} ${hit.orb.toFixed(2)}° ${hit.applying === null ? "—" : hit.applying ? "A" : "S"}` : "—"}</td>; })}</tr>)}</tbody></table></div>
        ) : (
          <ul className="space-y-1 text-xs">{hits.length ? hits.map((hit) => <li key={`${hit.p.id}-${hit.n.id}-${hit.key}`}><strong>P {hit.p.name}</strong> {hit.key} <strong>N {hit.n.name}</strong> — orb {hit.orb.toFixed(2)}° {hit.applying === null ? "—" : hit.applying ? "applying" : "separating"}{hit.exact ? ` — exact ${formatExactDate(hit.exact, progressionType)}` : ""}</li>) : <li className="text-muted-foreground">No aspects within {orb}°.</li>}</ul>
        )}
        {progressed && (() => {
          const moon = visiblePlanets.find((planet) => planet.name === "Moon");
          return moon ? <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground"><strong className="text-foreground">Progressed Moon</strong> · {formatDms(moon.longitude)} · House {moon.house}</p> : null;
        })()}
      </section>
    </section>
  );
}

function natalMcLongitude(data: EphemerisResponse) {
  return data.mc?.longitude ?? 0;
}
