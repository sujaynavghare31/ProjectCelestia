"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import { Check, ChevronDown, Circle, Clock3, MapPin, X } from "lucide-react";
import PlaceSearch from "@/src/components/place/PlaceSearch";
import { fetchEphemeris } from "@/lib/astrology/ephemeris-client";
import { useVisibilityInterval } from "@/lib/hooks/use-visibility-interval";
import { signName } from "@/lib/astrology/localization";
import { useKundaliStore, type BirthProfile } from "@/lib/kundali-store";
import type { ChartStyle, EphemerisResponse, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import { DEFAULT_PLACE, type Place } from "@/src/lib/geocode/place";
import { navamsaInfo } from "@/src/lib/nadi/navamsa";
import type { Graha } from "@/src/lib/kp/constants";
import { detectQuestionCategory, HORARY_QUESTION_GROUPS, HORARY_QUESTIONS, type HoraryQuestionKey } from "@/src/lib/kp/horaryQuestions";
import { julianDayUT } from "@/src/lib/kp/placidus";
import {
  createVimshottariSchedule,
  expandVimshottariPeriod,
  planetBhava,
  prashnaBhavaCusps,
  prashnaLagna,
  scorePrashna,
  GENERAL_PRASHNA,
  VIMSHOTTARI_LEVELS,
  wholeSignHouse,
  type VedicHoraryDepth,
  type VedicHoraryPeriod,
} from "@/src/lib/horary/vedicHorary";

const STORAGE_KEY = "celestia-vedic-horary";
const GRAHAS: ReadonlySet<string> = new Set(["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]);
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"] as const;
const CONTROL_CLASS = "h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30";
const PANEL_CLASS = "min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5";

type ChartRendererProps = {
  expandTitle?: string;
  style: ChartStyle;
  ascendant: PlanetPosition;
  planets: PlanetPosition[];
  varga: number;
  houseBasedPlacement?: boolean;
  referenceHouse?: number;
  points?: PlanetPosition[];
  houseCusps?: EphemerisResponse["houseCusps"];
  language?: "en" | "hi" | "mr" | "initials";
  preferences?: ViewPreferences;
};

type Props = {
  active: boolean;
  profile: BirthProfile;
  chartStyle: ChartStyle;
  viewPreferences: ViewPreferences;
  ChartRenderer: ComponentType<ChartRendererProps>;
};

type SavedSettings = {
  number?: string;
  questionKey?: string;
  questionWords?: string;
  lagnaMode?: "pl" | "rising";
  spanYears?: string;
  depth?: number;
  showBhavaCusps?: boolean;
  momentDate?: string;
  momentTime?: string;
  place?: Place;
  placeCustomized?: boolean;
};

type DerivedChart = {
  lagna: number;
  prashna: number;
  rising: number;
  navamsa: ReturnType<typeof navamsaInfo>;
  score: ReturnType<typeof scorePrashna>;
  planets: PlanetPosition[];
  ascendant: PlanetPosition;
  ascendantPoint: PlanetPosition | null;
  cusps: number[] | null;
  cuspError: string | null;
  schedule: ReturnType<typeof createVimshottariSchedule>;
  momentMs: number;
};


function isGraha(name: string): name is Graha {
  return GRAHAS.has(name);
}

function isPlace(value: unknown): value is Place {
  if (typeof value !== "object" || value === null) return false;
  const place = value as Partial<Place>;
  return typeof place.name === "string"
    && typeof place.country === "string"
    && Number.isFinite(place.latitude)
    && Number.isFinite(place.longitude)
    && typeof place.timezone === "string";
}

function placeFromProfile(profile: BirthProfile): Place {
  if (!profile.city || !Number.isFinite(profile.lat) || !Number.isFinite(profile.lng) || !profile.timezone) return DEFAULT_PLACE;
  return {
    name: profile.city,
    country: "",
    latitude: profile.lat,
    longitude: profile.lng,
    timezone: profile.timezone,
    source: "custom",
  };
}

function localMomentInZone(timezone: string, value = new Date()) {
  const values = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value).map(({ type, value: part }) => [type, part]));
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}:${values.second}`,
  };
}

function timezoneOffsetHours(date: string, time: string, timezone: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute, second = 0] = time.split(":").map(Number);
  const wallTimeMs = Date.UTC(year, month - 1, day, hour, minute, second);
  let instantMs = wallTimeMs;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(instantMs)).map(({ type, value }) => [type, value]));
    const localAsUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    instantMs = wallTimeMs - (localAsUtc - instantMs);
  }
  return (wallTimeMs - instantMs) / 3_600_000;
}

function degreeText(value: number) {
  const totalMinutes = Math.round(value * 60);
  const degrees = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${degrees}°${String(minutes).padStart(2, "0")}′`;
}

function positionAt(base: PlanetPosition, longitude: number, name: string, symbol: string): PlanetPosition {
  const normalized = ((longitude % 360) + 360) % 360;
  const sign = Math.floor(normalized / 30);
  return {
    ...base,
    id: `vedic-horary-${name.toLowerCase().replaceAll(" ", "-")}`,
    name,
    symbol,
    longitude: normalized,
    sign,
    signName: SIGNS[sign],
    degree: normalized % 30,
    motion: "D",
  };
}

function periodKey(period: VedicHoraryPeriod) {
  return `${period.lords.join(":")}:${period.start}`;
}

type PeriodRow = { period: VedicHoraryPeriod; depth: number; key: string };

function flattenPeriods(
  periods: readonly VedicHoraryPeriod[],
  expanded: ReadonlySet<string>,
  generated: Readonly<Record<string, VedicHoraryPeriod[]>>,
  depth = 0,
  momentMs: number,
): PeriodRow[] {
  return periods.flatMap((period) => {
    if (period.end <= momentMs) return [];
    const key = periodKey(period);
    const row = { period, depth, key };
    const children = generated[key] ?? [];
    if (!expanded.has(key) || !children.length) return [row];
    return [row, ...flattenPeriods(children, expanded, generated, depth + 1, momentMs)];
  });
}

function formatPeriodDate(value: number, timezone: string, durationMs: number) {
  const showSeconds = durationMs < 86_400_000;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    ...(showSeconds ? { second: "2-digit" as const } : {}),
    hourCycle: "h23",
  }).format(new Date(value));
}

function DashaTree({
  periods,
  depth,
  momentMs,
  timezone,
  nowMs,
}: {
  periods: readonly VedicHoraryPeriod[];
  depth: VedicHoraryDepth;
  momentMs: number;
  timezone: string;
  nowMs: number;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [generated, setGenerated] = useState<Record<string, VedicHoraryPeriod[]>>({});
  const rows = useMemo(
    () => flattenPeriods(periods, expanded, generated, 0, momentMs),
    [periods, expanded, generated, momentMs],
  );

  return (
    <div className="max-h-[min(62vh,680px)] overflow-auto rounded-lg border border-border">
      <table className="w-full min-w-[690px] border-collapse text-left text-xs">
        <thead className="sticky top-0 z-10 bg-muted text-[10px] uppercase tracking-wide text-muted-foreground shadow-sm">
          <tr>
            <th scope="col" className="sticky left-0 z-20 w-[34%] bg-muted px-3 py-2.5">Period</th>
            <th scope="col" className="px-3 py-2.5">From</th>
            <th scope="col" className="px-3 py-2.5">To</th>
            <th scope="col" className="px-3 py-2.5 text-right">Length</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {rows.map(({ period, depth: rowDepth, key }) => {
            const children = generated[key] ?? [];
            const canExpand = period.level < depth;
            const isExpanded = expanded.has(key);
            const isAtQuestion = period.start <= momentMs && momentMs < period.end;
            const isNow = period.start <= nowMs && nowMs < period.end;
            const running = isAtQuestion || isNow;
            const durationMs = period.end - period.start;
            return (
              <tr
                key={key}
                aria-current={running ? "date" : undefined}
                className={running ? "bg-amber-50/80 dark:bg-amber-900/20" : "hover:bg-muted/40"}
              >
                <th scope="row" className={`sticky left-0 z-[1] px-3 py-2 text-left ${running ? "bg-amber-50 dark:bg-amber-900/20" : "bg-card"}`}>
                  <div className="flex min-w-0 items-center gap-1.5" style={{ paddingInlineStart: `${rowDepth * 16}px` }}>
                    {canExpand ? (
                      <button
                        type="button"
                        aria-label={`${isExpanded ? "Collapse" : "Expand"} ${period.lords.join(" to ")}`}
                        aria-expanded={isExpanded}
                        onClick={() => {
                          if (!isExpanded && !generated[key]) {
                            setGenerated((current) => ({ ...current, [key]: expandVimshottariPeriod(period, depth) }));
                          }
                          setExpanded((current) => {
                            const next = new Set(current);
                            if (next.has(key)) next.delete(key);
                            else next.add(key);
                            return next;
                          });
                        }}
                        className="grid size-5 shrink-0 place-items-center rounded text-muted-foreground hover:bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                      >
                        <ChevronDown className={`size-3.5 transition-transform ${isExpanded ? "" : "-rotate-90"}`} aria-hidden="true" />
                      </button>
                    ) : <span className="w-5 shrink-0" />}
                    <span className={rowDepth === 0 ? "font-semibold" : "font-medium"}>{period.lords.at(-1)}</span>
                    <span className="text-[10px] text-muted-foreground">{VIMSHOTTARI_LEVELS[period.level - 1]}</span>
                    {isAtQuestion && <span className="ml-auto shrink-0 text-[10px] font-semibold text-amber-800 dark:text-amber-200">▶ Question</span>}
                    {isNow && <span className="ml-auto shrink-0 text-[10px] font-semibold text-emerald-800 dark:text-emerald-200">▶ Now</span>}
                  </div>
                </th>
                <td className="whitespace-nowrap px-3 py-2 tabular-nums text-muted-foreground">{formatPeriodDate(period.start, timezone, durationMs)}</td>
                <td className="whitespace-nowrap px-3 py-2 tabular-nums text-muted-foreground">{formatPeriodDate(period.end, timezone, durationMs)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{period.years.toFixed(5)} y</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length && <p className="p-6 text-center text-sm text-muted-foreground">No periods overlap the question moment.</p>}
    </div>
  );
}

export default function VedicHoraryTab({ active, profile, chartStyle, viewPreferences, ChartRenderer }: Props) {
  const ayanamsa = useKundaliStore((state) => state.ayanamsa);
  const customAyanamsaDegrees = useKundaliStore((state) => state.customAyanamsaDegrees);
  const nodeType = useKundaliStore((state) => state.nodeType);
  const profilePlace = useMemo(() => placeFromProfile(profile), [profile.city, profile.lat, profile.lng, profile.timezone]);
  const [place, setPlace] = useState<Place>(() => profilePlace);
  const [placeCustomized, setPlaceCustomized] = useState(false);
  const [number, setNumber] = useState("1");
  const [questionKey, setQuestionKey] = useState<HoraryQuestionKey | "">("");
  const [questionWords, setQuestionWords] = useState("");
  const [lagnaMode, setLagnaMode] = useState<"pl" | "rising">("pl");
  const [spanYears, setSpanYears] = useState("1");
  const [depth, setDepth] = useState<VedicHoraryDepth>(5);
  const [showBhavaCusps, setShowBhavaCusps] = useState(false);
  const [momentDate, setMomentDate] = useState(() => localMomentInZone(profilePlace.timezone).date);
  const [momentTime, setMomentTime] = useState(() => localMomentInZone(profilePlace.timezone).time);
  const [settingsReady, setSettingsReady] = useState(false);
  const [customMoment, setCustomMoment] = useState(false);
  const [ephemeris, setEphemeris] = useState<EphemerisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const settings = JSON.parse(saved) as SavedSettings;
        if (typeof settings.number === "string") setNumber(settings.number);
        if (typeof settings.questionWords === "string") setQuestionWords(settings.questionWords);
        if (settings.lagnaMode === "pl" || settings.lagnaMode === "rising") setLagnaMode(settings.lagnaMode);
        if (typeof settings.spanYears === "string") setSpanYears(settings.spanYears);
        if (Number.isInteger(Number(settings.depth)) && Number(settings.depth) >= 1 && Number(settings.depth) <= 6) {
          setDepth(Number(settings.depth) as VedicHoraryDepth);
        }
        if (typeof settings.showBhavaCusps === "boolean") setShowBhavaCusps(settings.showBhavaCusps);
        if (settings.placeCustomized !== false && isPlace(settings.place)) {
          setPlace(settings.place);
          setPlaceCustomized(true);
        }
      }
    } catch {
      // Private browsing and malformed settings should not prevent the horary tool from opening.
    } finally {
      setSettingsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!placeCustomized) setPlace(profilePlace);
  }, [placeCustomized, profilePlace]);

  useEffect(() => {
    if (!settingsReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        number,
        questionKey,
        questionWords,
        lagnaMode,
        spanYears,
        depth,
        showBhavaCusps,
        momentDate,
        momentTime,
        place,
        placeCustomized,
      } satisfies SavedSettings));
    } catch {
      // The settings remain usable for this visit when browser storage is unavailable.
    }
  }, [settingsReady, number, questionKey, questionWords, lagnaMode, spanYears, depth, showBhavaCusps, momentDate, momentTime, place, placeCustomized]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFetchError(null);
    fetchEphemeris({
      date: momentDate,
      time: momentTime,
      lat: place.latitude,
      lng: place.longitude,
      timezone: place.timezone,
      ayanamsa,
      zodiacMode: "sidereal",
      customAyanamsaDegrees,
      nodeType,
      houseSystem: "placidus",
    }).then((result) => {
      if (active) setEphemeris(result);
    }).catch((error: unknown) => {
      if (!active) return;
      setFetchError(error instanceof Error ? error.message : "Unable to calculate the question chart.");
      setEphemeris(null);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [momentDate, momentTime, place.latitude, place.longitude, place.timezone, ayanamsa, customAyanamsaDegrees, nodeType]);

  const numericNumber = Number(number);
  const validNumber = Number.isInteger(numericNumber) && numericNumber >= 1 && numericNumber <= 108;
  const detectedKey = detectQuestionCategory(questionWords);
  const selectedQuestion = detectedKey ? HORARY_QUESTIONS[detectedKey] : questionKey ? HORARY_QUESTIONS[questionKey] : GENERAL_PRASHNA;
  const numericSpan = Number(spanYears);
  const validSpan = Number.isFinite(numericSpan) && numericSpan >= 0.1 && numericSpan <= 120;
  const selectedChartStyle = chartStyle === "bhava" ? "diamond" : chartStyle;

  const derived = useMemo<DerivedChart | null>(() => {
    if (!ephemeris || !validNumber || !validSpan) return null;
    const prashna = prashnaLagna(numericNumber);
    const rising = ephemeris.ascendant.longitude;
    const lagna = lagnaMode === "pl" ? prashna : rising;
    const risingCusps = [...ephemeris.houseCusps]
      .sort((left, right) => left.house - right.house)
      .map(({ longitude }) => longitude);
    const planetLongitudes: Partial<Record<Graha, number>> = {};
    for (const planet of ephemeris.planets) {
      if (isGraha(planet.name)) planetLongitudes[planet.name] = planet.longitude;
    }
    const score = scorePrashna(lagna, planetLongitudes, selectedQuestion);
    const momentMs = (julianDayUT(momentDate, momentTime, timezoneOffsetHours(momentDate, momentTime, place.timezone)) - 2440587.5) * 86_400_000;
    let cusps: number[] | null = null;
    let cuspError: string | null = null;
    if (showBhavaCusps || selectedChartStyle === "placidus") {
      try {
        cusps = prashnaBhavaCusps(
          lagna,
          {
            date: momentDate,
            time: momentTime,
            tzHours: timezoneOffsetHours(momentDate, momentTime, place.timezone),
            latitude: place.latitude,
            longitude: place.longitude,
          },
          ephemeris.ayanamsa.degrees,
          lagnaMode,
          risingCusps,
        );
      } catch (error) {
        cuspError = error instanceof Error ? error.message : "Bhava cusps could not be calculated.";
      }
    }
    const planets = ephemeris.planets.map((planet) => ({
      ...planet,
      house: wholeSignHouse(planet.longitude, lagna),
    }));
    const ascendant = positionAt(ephemeris.ascendant, lagna, lagnaMode === "pl" ? "PL" : "Asc", lagnaMode === "pl" ? "PL" : "Asc");
    const ascendantPoint = lagnaMode === "pl" ? positionAt(ephemeris.ascendant, rising, "Asc", "Asc") : null;
    const schedule = createVimshottariSchedule(
      planetLongitudes.Moon ?? Number.NaN,
      momentMs,
      numericSpan,
      depth,
    );
    return {
      lagna,
      prashna,
      rising,
      navamsa: navamsaInfo(numericNumber),
      score,
      planets,
      ascendant,
      ascendantPoint,
      cusps,
      cuspError,
      schedule,
      momentMs,
    };
  }, [
    ephemeris,
    validNumber,
    numericNumber,
    validSpan,
    numericSpan,
    lagnaMode,
    selectedQuestion,
    momentDate,
    momentTime,
    place,
    showBhavaCusps,
    selectedChartStyle,
    depth,
  ]);

  const [expandedTimestamp, setExpandedTimestamp] = useState(Date.now);
  useVisibilityInterval(() => setExpandedTimestamp(Date.now()), 60_000, active);

  const handleNow = () => {
    const current = localMomentInZone(place.timezone);
    setMomentDate(current.date);
    setMomentTime(current.time);
    setCustomMoment(false);
  };

  const numberInfo = validNumber ? navamsaInfo(numericNumber) : null;
  const degree = numberInfo ? `${degreeText(numberInfo.fromDegree)}–${degreeText(numberInfo.toDegree)}` : "";
  const dashaPath = derived?.schedule.questionPath ?? [];
  const validFormError = !validNumber ? "Enter a whole number from 1 to 108." : !validSpan ? "Dasha span must be between 0.1 and 120 years." : null;

  return (
    <div className="min-w-0 space-y-4 pt-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Vedic Horary</h2>
          <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">Build a Prashna chart from a number, a question and the moment it was asked.</p>
        </div>
        {loading && <span role="status" className="inline-flex items-center gap-2 text-xs text-muted-foreground"><Clock3 className="size-4 animate-pulse" aria-hidden="true" />Calculating the question chart…</span>}
      </header>

      <section className={PANEL_CLASS} aria-labelledby="vedic-horary-controls-title">
        <h3 id="vedic-horary-controls-title" className="mb-4 text-sm font-semibold">Question details</h3>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <label className="min-w-0 space-y-1.5 text-xs font-medium">
            <span>Number (1–108)</span>
            <input
              type="number"
              min={1}
              max={108}
              step={1}
              value={number}
              onChange={(event) => setNumber(event.target.value)}
              aria-invalid={!validNumber}
              aria-describedby={!validNumber ? "vedic-horary-number-error" : undefined}
              className={`${CONTROL_CLASS} font-mono tabular-nums`}
            />
            {!validNumber && <span id="vedic-horary-number-error" className="block text-xs font-normal text-rose-700 dark:text-rose-300">Use a whole number from 1 to 108.</span>}
          </label>

          <label className="min-w-0 space-y-1.5 text-xs font-medium">
            <span>Question</span>
            <select className={CONTROL_CLASS} value={detectedKey ?? questionKey} onChange={(event) => setQuestionKey(event.target.value as HoraryQuestionKey | "")}>
              <option value="">— None: judge my own query —</option>
              {HORARY_QUESTION_GROUPS.map(({ group, questions }) => (
                <optgroup key={group} label={group}>
                  {questions.map((question) => <option key={question.key} value={question.key}>{question.label}</option>)}
                </optgroup>
              ))}
            </select>
          </label>

          <label className="min-w-0 space-y-1.5 text-xs font-medium sm:col-span-2">
            <span>Question in words <span className="font-normal text-muted-foreground">(optional)</span></span>
            <input
              type="text"
              value={questionWords}
              onChange={(event) => setQuestionWords(event.target.value)}
              placeholder="e.g. Will I get a job?"
              className={CONTROL_CLASS}
            />
            {detectedKey && <span className="block text-xs font-normal text-muted-foreground">Using the matching question: {HORARY_QUESTIONS[detectedKey].label}</span>}
          </label>

          <fieldset className="min-w-0 space-y-1.5 text-xs font-medium">
            <legend>Lagna</legend>
            <div role="radiogroup" aria-label="Lagna source" className="flex min-h-10 rounded-lg border border-border bg-muted/40 p-1">
              {([
                ["pl", "From number (PL)"],
                ["rising", "Rising now"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={lagnaMode === value}
                  onClick={() => setLagnaMode(value)}
                  className={`min-w-0 flex-1 rounded-md px-2 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${lagnaMode === value ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="min-w-0 space-y-1.5 text-xs font-medium">
            <legend>Dasha span (years)</legend>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0.1}
                max={120}
                step={0.1}
                value={spanYears}
                onChange={(event) => setSpanYears(event.target.value)}
                aria-label="Dasha span in years"
                className={`${CONTROL_CLASS} font-mono tabular-nums`}
              />
              {[1, 2, 3].map((years) => (
                <button
                  key={years}
                  type="button"
                  aria-pressed={Number(spanYears) === years}
                  onClick={() => setSpanYears(String(years))}
                  className="grid size-9 shrink-0 place-items-center rounded-lg border border-border text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {years}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="min-w-0 space-y-1.5 text-xs font-medium">
            <span>Dasha depth</span>
            <select className={CONTROL_CLASS} value={depth} onChange={(event) => setDepth(Number(event.target.value) as VedicHoraryDepth)}>
              {VIMSHOTTARI_LEVELS.map((level, index) => <option key={level} value={index + 1}>{level}</option>)}
            </select>
          </label>

          <label className="flex min-h-10 min-w-0 cursor-pointer items-center gap-2 self-end rounded-lg border border-border px-3 text-xs font-medium">
            <input
              type="checkbox"
              checked={showBhavaCusps}
              onChange={(event) => setShowBhavaCusps(event.target.checked)}
              className="size-4 accent-primary"
            />
            Show bhava cusps chart
          </label>

          <div className="min-w-0 space-y-1.5 text-xs font-medium sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="vedic-horary-moment-date">Moment <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${customMoment ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200" : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"}`}>{customMoment ? "Custom date & time" : "Current time"}</span></label>
              <span className="flex gap-1">
              <button type="button" onClick={() => { setCustomMoment(true); document.getElementById("vedic-horary-moment-date")?.focus(); }} className="rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10">Custom</button>
              <button type="button" onClick={handleNow} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                <Clock3 className="size-3.5" aria-hidden="true" />Use now
              </button>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input id="vedic-horary-moment-date" type="date" value={momentDate} onChange={(event) => { setMomentDate(event.target.value); setCustomMoment(true); }} className={CONTROL_CLASS} />
              <input aria-label="Question time" type="time" step={1} value={momentTime} onChange={(event) => { setMomentTime(event.target.value); setCustomMoment(true); }} className={CONTROL_CLASS} />
            </div>
          </div>

          <div className="min-w-0 sm:col-span-2 xl:col-span-2">
            <PlaceSearch
              value={place}
              onChange={(nextPlace) => {
                setPlace(nextPlace);
                setPlaceCustomized(true);
              }}
              label="Question place"
            />
            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-muted-foreground"><MapPin className="size-3.5 shrink-0" aria-hidden="true" />{place.timezone} · {place.latitude.toFixed(3)}, {place.longitude.toFixed(3)}</p>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">Sidereal positions use your current ayanamsa and node setting from the Kundali controls. Chart style follows the portal preference.</p>
      </section>

      {validFormError && <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">{validFormError}</p>}
      {fetchError && <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">{fetchError}</p>}

      {derived && (
        <>
          <section className={`${PANEL_CLASS} border-l border-l-primary`} aria-labelledby="vedic-horary-verdict-title">
            <h3 id="vedic-horary-verdict-title" className="text-sm font-semibold">{derived.score.question}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{selectedQuestion === GENERAL_PRASHNA ? "No question selected — judge your own query from the lord of its house (2 money, 3 travel/siblings, 4 home/property, 5 children/education, 6 illness/service, 7 marriage/partner, 9 fortune/long journey, 10 career, 11 gains)" : `Matter = ${derived.score.matterHouse}th house`} · {place.name} · {momentDate} {momentTime} ({place.timezone})</p>
            <p className={`mt-3 text-base font-semibold ${derived.score.score >= 3 ? "text-emerald-700 dark:text-emerald-300" : derived.score.score >= 1 ? "text-amber-700 dark:text-amber-300" : "text-rose-700 dark:text-rose-300"}`}>
              {derived.score.verdict}
              <span className="ml-2 text-xs font-medium opacity-80">Score {derived.score.score}</span>
            </p>
            <ul className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              {derived.score.factors.map((factor, index) => {
                const FactorIcon = factor.value > 0 ? Check : factor.value < 0 ? X : Circle;
                return (
                  <li key={`${factor.text}-${index}`} className="flex min-w-0 items-start gap-2">
                    <FactorIcon aria-hidden="true" className={`mt-0.5 size-3.5 shrink-0 ${factor.value > 0 ? "text-emerald-600 dark:text-emerald-300" : factor.value < 0 ? "text-rose-600 dark:text-rose-300" : "text-muted-foreground"}`} />
                    <span className="min-w-0">{factor.text}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 border-t border-border pt-3 text-[11px] text-muted-foreground">Traditional prashna indications – for reflection, not a guarantee.</p>
          </section>

          <section className={`${PANEL_CLASS} grid gap-2 sm:grid-cols-2`} aria-label="Prashna and rising Lagna details">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold">Number {numericNumber} → {SIGNS[derived.navamsa.sign]} {degree}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{derived.navamsa.nakshatra} pada {derived.navamsa.pada} ({derived.navamsa.nakshatraLord}), D9 {SIGNS[derived.navamsa.d9Sign]} ({derived.navamsa.d9Lord})</p>
            </div>
            <dl className="grid grid-cols-2 gap-2 text-xs">
              <div><dt className="text-muted-foreground">Prashna Lagna</dt><dd className="mt-0.5 font-medium">{SIGNS[Math.floor(derived.prashna / 30)]} {degreeText(derived.prashna % 30)}</dd></div>
              <div><dt className="text-muted-foreground">Rising Lagna now</dt><dd className="mt-0.5 font-medium">{SIGNS[Math.floor(derived.rising / 30)]} {degreeText(derived.rising % 30)}</dd></div>
            </dl>
          </section>

          <div className={showBhavaCusps && derived.cusps ? "grid min-w-0 gap-4 lg:grid-cols-2" : ""}>
            <section className={`${PANEL_CLASS} min-w-0`} aria-label="Prashna chart">
              <h3 className="mb-3 text-sm font-semibold">Prashna chart · {lagnaMode === "pl" ? "PL" : "Rising Lagna"}</h3>
              <div className="mx-auto w-full max-w-[620px] min-w-0">
                <ChartRenderer
                  expandTitle="Vedic Horary Prashna chart"
                  style={selectedChartStyle}
                  ascendant={derived.ascendant}
                  planets={derived.planets}
                  points={derived.ascendantPoint ? [derived.ascendantPoint] : []}
                  houseCusps={derived.cusps && selectedChartStyle === "placidus" ? derived.cusps.map((longitude, index) => ({
                    house: index + 1,
                    longitude,
                    sign: Math.floor(longitude / 30),
                    signName: signName(SIGNS[Math.floor(longitude / 30)], "en"),
                  })) : ephemeris?.houseCusps ?? []}
                  varga={1}
                  language="en"
                  preferences={viewPreferences}
                />
              </div>
              <p className="mt-2 text-center text-[11px] text-muted-foreground">
                {lagnaMode === "pl" ? "PL marks the number-selected Prashna Lagna; Asc marks the actual rising point." : "Asc marks the sidereal rising Lagna at the question moment."}
              </p>
            </section>
            {showBhavaCusps && derived.cusps && (
              <section className={`${PANEL_CLASS} min-w-0`} aria-label="Bhava cusps chart">
                <h3 className="mb-3 text-sm font-semibold">Bhava cusps chart · Placidus</h3>
                <div className="mx-auto w-full max-w-[620px] min-w-0">
                  <ChartRenderer
                    expandTitle="Vedic Horary bhava cusps chart"
                    style="bhava"
                    ascendant={derived.ascendant}
                    planets={derived.planets}
                    points={derived.ascendantPoint ? [derived.ascendantPoint] : []}
                    houseCusps={derived.cusps.map((longitude, index) => ({
                      house: index + 1,
                      longitude,
                      sign: Math.floor(longitude / 30),
                      signName: signName(SIGNS[Math.floor(longitude / 30)], "en"),
                    }))}
                    varga={1}
                    language="en"
                    preferences={{ ...viewPreferences, showBhavaCusps: true, showSignNumbers: false, useSignIcons: false }}
                  />
                </div>
              </section>
            )}
          </div>
          {showBhavaCusps && derived.cuspError && <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{derived.cuspError}</p>}

          <section className={PANEL_CLASS} aria-labelledby="vedic-horary-dasha-title">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 id="vedic-horary-dasha-title" className="text-sm font-semibold">Vimshottari – compressed to {numericSpan} {numericSpan === 1 ? "year" : "years"}</h3>
                <p className="mt-1 text-xs text-muted-foreground">Question-time path: <span className="font-medium text-foreground">{dashaPath.join(" › ") || "No period found"}</span></p>
              </div>
              <p className="text-[11px] text-muted-foreground">Expand rows to show periods through {VIMSHOTTARI_LEVELS[depth - 1]}.</p>
            </div>
            <div className="mt-3">
              <DashaTree
                periods={derived.schedule.periods}
                depth={depth}
                momentMs={derived.momentMs}
                timezone={place.timezone}
                nowMs={expandedTimestamp}
              />
            </div>
          </section>

          <section className={`${PANEL_CLASS} min-w-0`} aria-labelledby="vedic-horary-positions-title">
            <h3 id="vedic-horary-positions-title" className="mb-3 text-sm font-semibold">Planet positions</h3>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="bg-muted/70 text-[10px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="sticky left-0 z-[1] bg-muted/70 px-3 py-2">Planet</th>
                    <th scope="col" className="px-3 py-2">Sign</th>
                    <th scope="col" className="px-3 py-2">Degree</th>
                    <th scope="col" className="px-3 py-2">House</th>
                    {showBhavaCusps && <th scope="col" className="px-3 py-2">Bhava</th>}
                    <th scope="col" className="px-3 py-2">Motion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {derived.planets.map((planet) => (
                    <tr key={planet.id}>
                      <th scope="row" className="sticky left-0 bg-card px-3 py-2 font-semibold">{planet.name}</th>
                      <td className="px-3 py-2">{SIGNS[planet.sign]}</td>
                      <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums">{degreeText(planet.degree)}</td>
                      <td className="px-3 py-2">{planet.house}</td>
                      {showBhavaCusps && <td className="px-3 py-2">{derived.cusps ? planetBhava(planet.longitude, derived.cusps) : "—"}</td>}
                      <td className="px-3 py-2">{planet.motion === "R" ? "Retrograde" : "Direct"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
