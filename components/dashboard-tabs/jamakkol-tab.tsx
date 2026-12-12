"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useKundaliStore, type BirthProfile } from "@/lib/kundali-store";
import { AstroDateSelect, AstroTimeSelect } from "@/components/ui/astro-date-time-select";
import type { EphemerisResponse } from "@/lib/kundali-types";
import { fetchEphemeris } from "@/lib/astrology/ephemeris-client";
import PlaceSearch from "@/src/components/place/PlaceSearch";
import { DEFAULT_PLACE, type Place } from "@/src/lib/geocode/place";
import ShareChartMenu from "@/components/dashboard/share-chart-menu";
import { decodeSharePayload, encodeSharePayload, type ShareChartInput } from "@/lib/charts/share-link";
import { decodeJamakkolShareSettings, encodeJamakkolShareSettings } from "@/lib/charts/jamakkol-share-link";
import type { KundaliExportInput } from "@/lib/charts/export-kundali-report";
import {
  COLORS,
  colorForPoint,
  jamakkol,
  PLANET_COLORS,
  renderJamakkolChart,
  renderJamakkolNorthChart,
  type JamakkolDegreeFormat,
  type JamakkolResult,
} from "@/lib/astro/jamakkol-engine";
import { nakshatraName } from "@/lib/astrology/localization";
import { formatJama, jamaGrahas } from "@/src/lib/jamakkol/jamaGrahas";
import {
  JAMAKKOL_COPY,
  translateCategory,
  translateJamakkolHalf,
  translateNakshatraPada,
  translatePanchangValue,
  translatePlanet,
  translatePoint,
  translateSign,
  translateWeekday,
  type JamakkolLanguage,
} from "@/src/lib/jamakkol/jamakkol-locale";

type Props = {
  profile: BirthProfile;
  data: EphemerisResponse | null;
  chartMode: "transit" | "birth";
  transitDate: string;
  transitTime: string;
  transitMode: "current" | "specific";
};

const categoryLabels = {
  jama: "Jama",
  gochara: "Gochara",
  upagraha: "Upagraha",
  points: "Udayam · Aarudam · Kavippu",
} as const;

function timezoneOffset(date: string, time: string, timezone: string) {
  const instant = new Date(`${date}T${time.length === 5 ? `${time}:00` : time}Z`);
  if (Number.isNaN(instant.getTime())) return 0;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  const localAsUtc = Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day),
    Number(values.hour),
    Number(values.minute),
    Number(values.second),
  );
  return (localAsUtc - instant.getTime()) / 3_600_000;
}

function JamakkolChart({ result, language, degreeFormat, varga = 1, subtitle, upagrahaLabels, north = false }: { result: JamakkolResult; language: JamakkolLanguage; degreeFormat: JamakkolDegreeFormat; varga?: 1 | 9; subtitle?: string; upagrahaLabels: string[]; north?: boolean }) {
  const copy = JAMAKKOL_COPY[language];
  const svg = north ? renderJamakkolNorthChart(result, { size: 620, language, degreeFormat, varga, subtitle }) : renderJamakkolChart(result, { size: 620, language, degreeFormat, varga, subtitle });
  return (
    <div className="mx-auto w-full max-w-[620px]">
      <div
        className="aspect-square w-full overflow-hidden [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground" aria-label={copy.legend}>
        {Object.entries(PLANET_COLORS).map(([planet, color]) => (
          <span key={planet} className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
            {translatePlanet(planet, language)}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ backgroundColor: COLORS.points.text }} />{copy.udayam} · {copy.aarudam} · {copy.kavippu}</span>
        {upagrahaLabels.map((label) => <span key={label} className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ backgroundColor: COLORS.upagraha.text }} />{label}</span>)}
        {varga === 9 && <span>V = vargottama (same sign in D1 and D9)</span>}
        <span>{language === "ta" ? "↑ உச்சம் · (வ) வக்கிரம்" : "↑ exalted · (R) retrograde"}</span>
      </div>
    </div>
  );
}

function PositionsTable({ result, language }: { result: JamakkolResult; language: JamakkolLanguage }) {
  const copy = JAMAKKOL_COPY[language];
  return (
    <>
    <div className="hidden overflow-x-auto rounded-xl border border-border md:block">
      <table className="w-full min-w-[620px] text-left text-xs">
        <thead className="bg-muted/60 text-[10px] uppercase tracking-wide text-muted-foreground">
          <tr><th scope="col" className="sticky left-0 z-20 bg-muted/60 px-3 py-2">{copy.point}</th><th scope="col" className="px-3 py-2">{copy.type}</th><th scope="col" className="px-3 py-2">{copy.sign}</th><th scope="col" className="px-3 py-2">{copy.degree}</th><th scope="col" className="px-3 py-2">{copy.nakshatraPada}</th></tr>
        </thead>
        <tbody className="divide-y divide-border">
          {result.points.map((point) => (
            <tr key={`${point.category}-${point.name}`}>
              <th scope="row" className="sticky left-0 z-10 whitespace-nowrap bg-card px-3 py-2 font-semibold">{translatePoint(point.name, language)}</th>
              <td className="px-3 py-2 font-medium" style={{ color: colorForPoint(point) }}>{translateCategory(categoryLabels[point.category], language)}</td>
              <td className="whitespace-nowrap px-3 py-2">{translateSign(point.sign, language)}</td>
              <td className="whitespace-nowrap px-3 py-2 font-mono">{point.degree}{point.retrograde ? (language === "ta" ? " (வ)" : " (R)") : point.exalted ? " ↑" : ""}</td>
              <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">{translateNakshatraPada(point.nakshatraPada, language)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="grid gap-2 md:hidden">
      {result.points.map((point) => (
        <article key={`${point.category}-${point.name}`} className="rounded-lg border border-border bg-background p-3">
          <div className="flex flex-wrap items-start justify-between gap-1.5">
            <h4 className="text-xs font-semibold">{translatePoint(point.name, language)}</h4>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{translateCategory(categoryLabels[point.category], language)}</span>
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
            <div className="min-w-0"><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{copy.sign}</dt><dd className="break-words text-xs font-medium">{translateSign(point.sign, language)}</dd></div>
            <div className="min-w-0"><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{copy.degree}</dt><dd className="break-words font-mono text-xs">{point.degree}{point.retrograde ? (language === "ta" ? " (வ)" : " (R)") : point.exalted ? " ↑" : ""}</dd></div>
            <div className="col-span-2 min-w-0"><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">{copy.nakshatraPada}</dt><dd className="break-words text-xs text-muted-foreground">{translateNakshatraPada(point.nakshatraPada, language)}</dd></div>
          </dl>
        </article>
      ))}
    </div>
    </>
  );
}

function PanchangCard({ result, language }: { result: JamakkolResult; language: JamakkolLanguage }) {
  const copy = JAMAKKOL_COPY[language];
  const items: Array<[keyof typeof copy, string, string]> = [
    ["vara", "vara", result.panchang.vara], ["tamilMonth", "tamilMonth", result.panchang.tamilMonth],
    ["sunriseSunset", "sunriseSunset", `${result.panchang.sunrise} · ${result.panchang.sunset}`],
    ["tithi", "tithi", result.panchang.tithi], ["nakshatra", "nakshatra", result.panchang.nakshatra],
    ["yoga", "yoga", result.panchang.yoga], ["karana", "karana", result.panchang.karana],
    ["moonSign", "moonSign", result.panchang.moonSign], ["sunSign", "sunSign", result.panchang.sunSign],
    ["horaLord", "horaLord", result.panchang.horaLord], ["jamakkolDay", "jamakkolDay", result.panchang.jamakkolDay],
    ["ayanamsa", "ayanamsa", result.panchang.ayanamsa],
  ];
  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-sm" aria-labelledby="jamakkol-panchang-title">
      <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <h3 id="jamakkol-panchang-title" className="text-sm font-semibold">{copy.panchang}</h3>
        <span className="break-words text-[11px] text-muted-foreground">{language === "ta" ? `${copy.rahuKalam} · ${copy.yamagandam} · ${copy.gulikaKalam}` : "Rahu · Yamagandam · Gulika"}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(([labelKey, valueKey, value]) => <div key={labelKey} className="min-w-0 rounded-lg border border-border bg-background px-3 py-2"><p className="text-[10px] uppercase tracking-wide text-muted-foreground">{copy[labelKey]}</p><p className="mt-0.5 break-words text-xs font-medium">{translatePanchangValue(valueKey, value, language)}</p></div>)}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {[[copy.rahuKalam, result.panchang.rahuKalam], [copy.yamagandam, result.panchang.yamagandam], [copy.gulikaKalam, result.panchang.gulikaKalam]].map(([label, value]) => <div key={label} className="min-w-0 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/25 dark:text-rose-200"><p className="break-words text-[10px] uppercase tracking-wide">{label}</p><p className="mt-0.5 break-words text-xs font-semibold">{value}</p></div>)}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-3 text-xs">
        <p className="min-w-0 break-words"><span className="font-semibold">{language === "ta" ? "உச்சம் பெற்ற ஜாம கிரகங்கள்" : "Exalted Jama grahas"}:</span> {result.exaltedJama.map((planet) => translatePlanet(planet, language)).join(", ") || copy.none}</p>
        <p className="min-w-0 break-words"><span className="font-semibold">{copy.kavippu}:</span> {translatePoint(result.veediSign, language)} · {copy.count} {result.kavippuCount}</p>
      </div>
    </section>
  );
}

function JamaGrahaTable({ date, time, language }: { date: string; time: string; language: JamakkolLanguage }) {
  const copy = JAMAKKOL_COPY[language];
  const result = jamaGrahas(date, time);
  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-sm" aria-labelledby="jama-grahas-title">
      <h3 id="jama-grahas-title" className="mb-3 text-sm font-semibold">{copy.jamaGrahas}</h3>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[420px] text-left text-xs">
          <thead className="bg-muted/60 text-[10px] uppercase tracking-wide text-muted-foreground">
            <tr><th scope="col" className="sticky left-0 z-20 bg-muted/60 px-3 py-2">{copy.graha}</th><th scope="col" className="px-3 py-2">{language === "ta" ? copy.sign : "Sign (Tamil)"}</th><th scope="col" className="px-3 py-2">{copy.degree}</th><th scope="col" className="px-3 py-2">{copy.exalted}</th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {result.grahas.map((graha) => {
              const formattedPosition = formatJama(graha.longitude);
              return (
                <tr key={graha.short}>
                  <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-2 font-semibold">{translatePlanet(graha.name, language)}</th>
                  <td className="px-3 py-2">{translateSign(graha.sign, language)}</td>
                  <td className="px-3 py-2 font-mono">{language === "ta" ? formattedPosition.slice(formattedPosition.indexOf(" ") + 1) : formattedPosition}</td>
                  <td className="px-3 py-2">{graha.exalted ? "✓" : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 md:hidden">
        {result.grahas.map((graha) => {
          const formattedPosition = formatJama(graha.longitude);
          const degree = language === "ta" ? formattedPosition.slice(formattedPosition.indexOf(" ") + 1) : formattedPosition;
          return (
            <article key={graha.short} className="min-w-0 rounded-lg border border-border bg-background p-3">
              <div className="flex items-start justify-between gap-2">
                <h4 className="break-words text-xs font-semibold">{translatePlanet(graha.name, language)}</h4>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${graha.exalted ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>
                  {graha.exalted ? copy.exalted : copy.none}
                </span>
              </div>
              <p className="mt-1 break-words text-xs text-muted-foreground">{translateSign(graha.sign, language)}</p>
              <p className="mt-1 font-mono text-xs">{degree}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function JamakkolLanguageSelector({
  language,
  onChange,
}: {
  language: JamakkolLanguage;
  onChange: (language: JamakkolLanguage) => void;
}) {
  const copy = JAMAKKOL_COPY[language];
  return (
    <fieldset aria-label={copy.displayLanguage} className="flex items-center gap-3 text-sm">
      <legend className="sr-only">{copy.displayLanguage}</legend>
      <label className="inline-flex cursor-pointer items-center gap-1.5">
        <input type="radio" name="jamakkol-language" value="en" checked={language === "en"} onChange={() => onChange("en")} className="size-4 accent-[#C64F30]" />
        English
      </label>
      <label className="inline-flex cursor-pointer items-center gap-1.5">
        <input type="radio" name="jamakkol-language" value="ta" checked={language === "ta"} onChange={() => onChange("ta")} className="size-4 accent-[#C64F30]" />
        தமிழ்
      </label>
    </fieldset>
  );
}

export default function JamakkolTab({ profile: birthProfile, data, chartMode, transitDate, transitTime, transitMode }: Props) {
  // Optional question place (like Vedic Horary); by default the chart's place is used.
  const [customPlace, setCustomPlace] = useState<Place | null>(null);
  const [placeOpen, setPlaceOpen] = useState(false);
  const profile = useMemo(() => (customPlace
    ? { ...birthProfile, city: customPlace.name, lat: customPlace.latitude, lng: customPlace.longitude, timezone: customPlace.timezone }
    : birthProfile), [birthProfile, customPlace]);
  const [language, setLanguage] = useState<JamakkolLanguage>("en");
  const [upagrahaSelection, setUpagrahaSelection] = useState<string[]>(["yk"]);
  const [computedUpagrahas, setComputedUpagrahas] = useState<Array<{ key: string; name: string; abbr: string; longitude: number; partNo: number; lord: string; startTime: string }>>([]);
  const [upagrahasOpen, setUpagrahasOpen] = useState(false);
  const copy = JAMAKKOL_COPY[language];
  const [jamaData, setJamaData] = useState<EphemerisResponse | null>(null);
  const [jamaError, setJamaError] = useState<string | null>(null);
  const ayanamsa = useKundaliStore((state) => state.ayanamsa);
  const zodiacMode = useKundaliStore((state) => state.zodiacMode);
  const customAyanamsaDegrees = useKundaliStore((state) => state.customAyanamsaDegrees);
  const houseSystem = useKundaliStore((state) => state.houseSystem);
  const chartStyle = useKundaliStore((state) => state.chartStyle);
  // Jamakkol uses its own node setting (Mean by default); the Core Dashboard setting is not changed.
  const [nodeType, setNodeType] = useState<"true" | "mean">("mean");
  const [degreeFormat, setDegreeFormat] = useState<JamakkolDegreeFormat>("degmin");
  const [showD9, setShowD9] = useState(false);
  const [d9Style, setD9Style] = useState<"south" | "north" | "both">("both");
  const remember = (key: string, value: string) => { try { window.localStorage.setItem(key, value); } catch { /* ignore */ } };
  const [momentMode, setMomentMode] = useState<"chart" | "now" | "custom">("chart");
  const [customMoment, setCustomMoment] = useState<{ date: string; time: string }>({ date: profile.date, time: profile.time });
  const [appliedCustomMoment, setAppliedCustomMoment] = useState<{ date: string; time: string }>({ date: profile.date, time: profile.time });
  const [initialUrlSettingsLoaded, setInitialUrlSettingsLoaded] = useState(false);
  const d1ImageRef = useRef<HTMLDivElement>(null);
  const d9ImageRef = useRef<HTMLDivElement>(null);
  const nowInZone = () => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: profile.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const read = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
    return { date: `${read("year")}-${read("month")}-${read("day")}`, time: `${read("hour")}:${read("minute")}:${read("second")}` };
  };
  const useNow = () => {
    const now = nowInZone();
    setCustomMoment(now);
    setAppliedCustomMoment(now);
    setMomentMode("now");
  };
  const chartDateTime = chartMode === "birth"
    ? { date: profile.date, time: profile.time }
    : transitMode === "specific"
      ? { date: transitDate, time: transitTime }
      : data
        ? { date: data.input.date, time: data.input.time }
        : { date: profile.date, time: profile.time };
  const jamaDateTime = momentMode === "chart" ? chartDateTime : appliedCustomMoment;
  const customMomentPending = customMoment.date !== appliedCustomMoment.date || customMoment.time !== appliedCustomMoment.time;
  const applyCustomMoment = () => {
    if (!customMoment.date || !customMoment.time) return;
    setAppliedCustomMoment(customMoment);
    setMomentMode("custom");
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedSettings = decodeJamakkolShareSettings(params.get("j") ?? "");
    const sharedChart = decodeSharePayload(params.get("s") ?? "");
    const valid = new Set(["yk", "kl", "mr", "ap", "gu", "md"]);
    try {
      const node = window.localStorage.getItem("celestia-jamakkol-node");
      if (node === "true" || node === "mean") setNodeType(node);
      const degrees = window.localStorage.getItem("celestia-jamakkol-degrees");
      if (degrees === "deg" || degrees === "degmin" || degrees === "none") setDegreeFormat(degrees);
      setShowD9(window.localStorage.getItem("celestia-jamakkol-d9") === "1");
      const style = window.localStorage.getItem("celestia-jamakkol-d9-style");
      if (style === "south" || style === "north" || style === "both") setD9Style(style);
    } catch {
      // URL-provided settings still apply when local storage is unavailable.
    }

    if (sharedSettings) {
      setNodeType(sharedSettings.node);
      setDegreeFormat(sharedSettings.degrees);
      setShowD9(sharedSettings.showD9);
      setD9Style(sharedSettings.d9Style);
      setLanguage(sharedSettings.language);
      setMomentMode(sharedSettings.moment);
      if (sharedChart && sharedSettings.moment !== "chart") {
        const sharedMoment = { date: sharedChart.d, time: sharedChart.t };
        setCustomMoment(sharedMoment);
        setAppliedCustomMoment(sharedMoment);
      }
    }

    const urlKeys = params.get("up");
    let savedKeys: string | null = null;
    try {
      savedKeys = window.localStorage.getItem("celestia-jamakkol-upagrahas");
    } catch {
      // URL settings remain usable when browser storage is disabled.
    }
    const keys = (sharedSettings
      ? sharedSettings.upagrahas
      : urlKeys
        ? urlKeys.split(",")
        : savedKeys
          ? savedKeys.split(",")
          : ["yk"]).filter((key) => valid.has(key));
    setUpagrahaSelection(sharedSettings ? keys : keys.length ? keys : ["yk"]);
    setInitialUrlSettingsLoaded(true);
  }, []);

  useEffect(() => {
    if (!initialUrlSettingsLoaded) return;
    try {
      window.localStorage.setItem("celestia-jamakkol-upagrahas", upagrahaSelection.join(","));
    } catch {
      // Sharing and chart calculations do not depend on local storage.
    }
    const params = new URLSearchParams(window.location.search);
    if (upagrahaSelection.join(",") === "yk") params.delete("up");
    else params.set("up", upagrahaSelection.join(","));
    const query = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }, [initialUrlSettingsLoaded, upagrahaSelection]);

  useEffect(() => {
    let active = true;
    import("@/src/lib/jaimini/timePoints")
      .then(async ({ fetchTimeUpagrahas }) => {
        const values = await fetchTimeUpagrahas({
          date: jamaDateTime.date,
          time: jamaDateTime.time.length === 5 ? `${jamaDateTime.time}:00` : jamaDateTime.time,
          lat: profile.lat,
          lng: profile.lng,
          timezone: profile.timezone,
          ayanamsa,
          customAyanamsaDegrees,
        });
        if (active) setComputedUpagrahas(values);
      })
      .catch(() => {
        if (active) setComputedUpagrahas([]);
      });
    return () => { active = false; };
  }, [jamaDateTime.date, jamaDateTime.time, profile.lat, profile.lng, profile.timezone, ayanamsa, customAyanamsaDegrees]);

  useEffect(() => {
    let isMounted = true;
    const timeout = window.setTimeout(async () => {
      setJamaError(null);
      try {
        const result = await fetchEphemeris({
          date: jamaDateTime.date,
          time: jamaDateTime.time,
          lat: profile.lat,
          lng: profile.lng,
          timezone: profile.timezone,
          ayanamsa,
          zodiacMode,
          customAyanamsaDegrees,
          nodeType,
        });
        if (!isMounted) return;
        setJamaData(result);
      } catch (error) {
        if (isMounted) setJamaError(error instanceof Error ? error.message : "Unable to calculate Jamakkol positions.");
      }
    }, 100);
    return () => {
      isMounted = false;
      window.clearTimeout(timeout);
    };
  }, [jamaDateTime.date, jamaDateTime.time, profile.lat, profile.lng, profile.timezone, ayanamsa, zodiacMode, customAyanamsaDegrees, nodeType]);

  const activeEphemeris = useMemo(() => {
    const matchesInput = (ephemeris: EphemerisResponse | null) => ephemeris !== null &&
      ephemeris.input.date === jamaDateTime.date &&
      (ephemeris.input.time.length === 5 ? `${ephemeris.input.time}:00` : ephemeris.input.time) ===
        (jamaDateTime.time.length === 5 ? `${jamaDateTime.time}:00` : jamaDateTime.time) &&
      ephemeris.input.lat === profile.lat &&
      ephemeris.input.lng === profile.lng &&
      ephemeris.input.timezone === profile.timezone &&
      (ephemeris.input.nodeType ?? "true") === nodeType;
    return [jamaData, data].find(matchesInput) ?? null;
  }, [data, jamaData, jamaDateTime.date, jamaDateTime.time, profile.lat, profile.lng, profile.timezone, nodeType]);

  const active = useMemo(() => {
    if (!activeEphemeris) return null;
    const planets = Object.fromEntries(activeEphemeris.planets.map((planet) => [planet.name, planet.longitude]));
    const required = ["Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
    if (required.some((name) => typeof planets[name] !== "number")) return null;
    return jamakkol({
      date: jamaDateTime.date,
      time: jamaDateTime.time,
      tz: timezoneOffset(jamaDateTime.date, jamaDateTime.time, profile.timezone),
      lat: profile.lat,
      lon: profile.lng,
      place: profile.city,
      ascendant: activeEphemeris.ascendant.longitude,
      mc: activeEphemeris.mc?.longitude ?? null,
      ayanamsa: activeEphemeris.ayanamsa.degrees,
      planets: planets as { Mars: number; Mercury: number; Jupiter: number; Venus: number; Saturn: number; Sun?: number; Moon?: number; Rahu?: number },
      retrograde: Object.fromEntries(activeEphemeris.planets.filter((planet) => ["Mars", "Mercury", "Jupiter", "Venus", "Saturn"].includes(planet.name)).map((planet) => [planet.name, planet.motion === "R"])),
      upagrahas: computedUpagrahas
        .filter((upagraha) => upagrahaSelection.includes(upagraha.key))
        .map((upagraha) => ({ name: upagraha.name, short: upagraha.abbr, longitude: upagraha.longitude })),
    });
  }, [activeEphemeris, jamaDateTime.date, jamaDateTime.time, profile, computedUpagrahas, upagrahaSelection]);

  const shareInput: ShareChartInput = {
    name: profile.name || "Jamakkol Chart",
    sex: profile.sex,
    date: jamaDateTime.date,
    time: jamaDateTime.time,
    city: profile.city,
    lat: profile.lat,
    lng: profile.lng,
    timezone: profile.timezone,
    zodiacMode,
    ayanamsa,
    customAyanamsaDegrees,
    houseSystem,
    chartStyle,
    varga: 9,
    referenceLagna: "ascendant",
    lagnaSign: activeEphemeris?.ascendant.signName,
    moonSign: activeEphemeris?.planets.find((planet) => planet.name.toLowerCase() === "moon")?.signName,
    nakshatra: activeEphemeris?.planets.find((planet) => planet.name.toLowerCase() === "moon")?.nakshatraName,
  };
  const buildJamakkolLink = (input: ShareChartInput) => {
    const url = new URL("/jamakkol", "https://jyotishi.tech");
    url.searchParams.set("s", encodeSharePayload(input));
    url.searchParams.set("j", encodeJamakkolShareSettings({
      moment: momentMode,
      node: nodeType,
      degrees: degreeFormat,
      showD9,
      d9Style,
      language,
      upagrahas: upagrahaSelection,
    }));
    url.searchParams.set("kind", "jamakkol");
    return url.toString();
  };
  const createJamakkolImageInput = (anonymous: boolean): KundaliExportInput | null => {
    const primarySvg = d1ImageRef.current?.querySelector("svg");
    const companionSvg = d9ImageRef.current?.querySelector("svg");
    if (!activeEphemeris || !primarySvg || !companionSvg) return null;
    const name = anonymous ? "Anonymous Chart" : profile.name || "Jamakkol Chart";
    return {
      primarySvg,
      companionSvg,
      chartName: name,
      chartMode: "birth",
      profile: { ...profile, name, date: jamaDateTime.date, time: jamaDateTime.time, notes: "" },
      activeData: activeEphemeris,
      birthData: activeEphemeris,
      primaryChartTitle: "Jamakkol D1",
      companionChartTitle: "Jamakkol D9 · Navamsa",
      primaryReference: "Udayam",
      companionReference: "D9 Udayam",
      houseCusps: "Jamakkol",
      overlayTransits: false,
      transitTimestamp: "",
      kharaPoints: [],
    };
  };

  if (!active) {
    return (
      <div className="space-y-4 pt-4">
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
          <h2 className="text-base font-semibold">{copy.heading}</h2>
          <JamakkolLanguageSelector language={language} onChange={setLanguage} />
        </section>
        <div role={jamaError ? "alert" : undefined} className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          {jamaError ?? copy.unavailable}
        </div>
      </div>
    );
  }
  const jamaCalculation = jamaGrahas(jamaDateTime.date, jamaDateTime.time);
  const selectedUpagrahaLabels = computedUpagrahas.filter((item) => upagrahaSelection.includes(item.key)).map((item) => `${item.name} (${item.abbr})`);
  const nakPada = (longitude: number) => { const l = ((longitude % 360) + 360) % 360; return `${nakshatraName(Math.floor(l / (360 / 27)), "en")} ${Math.floor((l % (360 / 27)) / (360 / 108)) + 1}`; };
  const [year, month, day] = jamaDateTime.date.split("-").map(Number);
  const monthName = language === "ta"
    ? new Intl.DateTimeFormat("ta-IN", { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, day)))
    : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month - 1];
  const [hours, minutes, seconds = "00"] = jamaDateTime.time.split(":");
  const hour = Number(hours);
  const displayTime = `${String(((hour + 11) % 12) + 1).padStart(2, "0")}:${minutes}:${seconds} ${language === "ta" ? (hour < 12 ? "காலை" : "மாலை") : hour < 12 ? "AM" : "PM"}`;
  const calculatedFor = language === "ta"
    ? `${copy.calculatedFor}: ${translateWeekday(jamaCalculation.weekday, language)}, ${String(day).padStart(2, "0")}-${monthName}-${year} ${displayTime} (${profile.city}, ${profile.timezone}) — ${translateJamakkolHalf(jamaCalculation.half, language)} ஜாமம் #${jamaCalculation.jamam}`
    : `${copy.calculatedFor}: ${jamaCalculation.weekday}, ${String(day).padStart(2, "0")}-${monthName}-${year} ${displayTime} (${profile.city}, ${profile.timezone}) — ${jamaCalculation.half} Jamam #${jamaCalculation.jamam}`;

  return (
    <>
    <div aria-hidden="true" className="pointer-events-none fixed left-[-10000px] top-0 w-[620px] opacity-0">
      <div ref={d1ImageRef} className="aspect-square w-full [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: renderJamakkolChart(active, { size: 620, language, degreeFormat, varga: 1, subtitle: nodeType === "mean" ? "Mean node" : "True node" }) }} />
      <div ref={d9ImageRef} className="aspect-square w-full [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: renderJamakkolChart(active, { size: 620, language, degreeFormat, varga: 9, subtitle: "D9 · Navamsa" }) }} />
    </div>
    <div className="space-y-4 pt-4">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-base font-semibold">{copy.heading}</h2>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5">Node
            <select aria-label="Rahu Ketu node mode" value={nodeType} onChange={(event) => { const value = event.target.value as "true" | "mean"; setNodeType(value); remember("celestia-jamakkol-node", value); }} className="h-8 rounded-md border border-input bg-card px-2">
              <option value="mean">Mean Node</option><option value="true">True Node</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5">Degrees in chart
            <select aria-label="Degrees in chart" value={degreeFormat} onChange={(event) => { const value = event.target.value as JamakkolDegreeFormat; setDegreeFormat(value); remember("celestia-jamakkol-degrees", value); }} className="h-8 rounded-md border border-input bg-card px-2">
              <option value="none">Off</option><option value="deg">Degree</option><option value="degmin">Degree + minute</option>
            </select>
          </label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={showD9} onChange={(event) => { setShowD9(event.target.checked); remember("celestia-jamakkol-d9", event.target.checked ? "1" : "0"); }} />Show D9 (Navamsa) chart</label>
          {showD9 && (
            <label className="flex items-center gap-1.5">D9 style
              <select aria-label="D9 chart style" value={d9Style} onChange={(event) => { const value = event.target.value as "south" | "north" | "both"; setD9Style(value); remember("celestia-jamakkol-d9-style", value); }} className="h-8 rounded-md border border-input bg-card px-2">
                <option value="south">South Indian</option><option value="north">North Indian</option><option value="both">South + North</option>
              </select>
            </label>
          )}
          <JamakkolLanguageSelector language={language} onChange={setLanguage} />
          <ShareChartMenu input={shareInput} disabled={!activeEphemeris} imageInput={createJamakkolImageInput} buildLink={buildJamakkolLink} />
        </div>
      </section>
      <section className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-card p-3 text-xs shadow-sm" aria-label="Jamakkol moment">
        <span className="mb-1.5 font-semibold">Moment</span>
        <span className={`mb-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${momentMode === "custom" ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200" : momentMode === "now" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : "bg-muted text-muted-foreground"}`}>{momentMode === "custom" ? "Custom date & time" : momentMode === "now" ? "Current time" : "Chart time"}</span>
        <button type="button" onClick={useNow} className="h-8 rounded-md border border-primary/40 px-3 font-semibold text-primary hover:bg-primary/10">Use now</button>
        <button type="button" onClick={() => { setCustomMoment(jamaDateTime); setAppliedCustomMoment(jamaDateTime); setMomentMode("custom"); }} className="h-8 rounded-md border border-input px-3 font-semibold">Custom</button>
        {momentMode !== "chart" && <button type="button" onClick={() => { setCustomMoment(chartDateTime); setAppliedCustomMoment(chartDateTime); setMomentMode("chart"); }} className="h-8 rounded-md border border-input px-3">Back to chart time</button>}
        <button type="button" onClick={() => setPlaceOpen((v) => !v)} className={`h-8 rounded-md border px-3 font-semibold ${customPlace ? "border-amber-400 text-amber-800 dark:text-amber-200" : "border-input"}`}>{customPlace ? `Place: ${customPlace.name}` : "Custom place"}</button>
        {customPlace && <button type="button" onClick={() => { setCustomPlace(null); setPlaceOpen(false); }} className="h-8 rounded-md border border-input px-3">Chart place</button>}
        {momentMode === "custom" && <>
          <AstroDateSelect id="jamakkol-date" value={customMoment.date} onChange={(date) => setCustomMoment((moment) => ({ ...moment, date }))} />
          <AstroTimeSelect id="jamakkol-time" value={customMoment.time} onChange={(time) => setCustomMoment((moment) => ({ ...moment, time }))} />
          <button type="button" onClick={applyCustomMoment} disabled={!customMomentPending || !customMoment.date || !customMoment.time} className={`h-8 rounded-md px-3 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${customMomentPending ? "bg-[#C05A3A] text-white hover:bg-[#A94B30]" : "border border-input text-muted-foreground"}`}>Apply moment</button>
        </>}
      </section>
      {placeOpen && (
        <section className="rounded-xl border border-border bg-card p-3 text-xs shadow-sm" aria-label="Jamakkol place">
          <PlaceSearch
            value={customPlace ?? { name: birthProfile.city || DEFAULT_PLACE.name, country: "", latitude: Number.isFinite(birthProfile.lat) ? birthProfile.lat : DEFAULT_PLACE.latitude, longitude: Number.isFinite(birthProfile.lng) ? birthProfile.lng : DEFAULT_PLACE.longitude, timezone: birthProfile.timezone || DEFAULT_PLACE.timezone, source: "custom" }}
            onChange={(next) => { setCustomPlace(next); setPlaceOpen(false); }}
            label="Jamakkol place"
          />
          <p className="mt-1.5 text-[11px] text-muted-foreground">Pick the place where the question is asked. The chart, Jamam and upagrahas use this place and its time zone.</p>
        </section>
      )}
      <p className="text-xs font-medium text-muted-foreground">{calculatedFor} · {nodeType === "mean" ? "Mean node" : "True node"}</p>
      <section className="rounded-xl border border-border bg-card p-3 shadow-sm" aria-label="Upagrahas on chart">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <strong>Upagrahas on chart:</strong>
          {[
            ["yk", "Yamaghantaka", "Yk"],
            ["kl", "Kala", "Kl"],
            ["mr", "Mrityu", "Mr"],
            ["ap", "Ardhaprahara", "Ap"],
            ["gu", "Gulika", "Gu"],
            ["md", "Mandi", "Md"],
          ].map(([key, name, abbr]) => {
            const value = computedUpagrahas.find((item) => item.key === key);
            return (
              <label key={key} className="inline-flex cursor-pointer items-center gap-1.5" title={value ? `${name} · ${value.lord}'s part #${value.partNo} · starts ${value.startTime}` : name}>
                <input type="checkbox" checked={upagrahaSelection.includes(key)} onChange={(event) => setUpagrahaSelection((current) => event.target.checked ? [...current, key] : current.filter((item) => item !== key))} />
                {name} ({abbr})
              </label>
            );
          })}
          <button type="button" onClick={() => setUpagrahaSelection(["yk", "kl", "mr", "ap", "gu", "md"])} className="rounded-md border border-border px-2 py-1">Show all</button>
          <button type="button" onClick={() => setUpagrahaSelection(["yk"])} className="rounded-md border border-border px-2 py-1">Reset</button>
        </div>
      </section>
      <div className={showD9 ? "grid gap-4 lg:grid-cols-2" : ""}>
        <section className="rounded-xl border border-border bg-card p-3 shadow-sm sm:p-5"><JamakkolChart result={active} language={language} degreeFormat={degreeFormat} subtitle={nodeType === "mean" ? "Mean node" : "True node"} upagrahaLabels={selectedUpagrahaLabels} /></section>
        {showD9 && d9Style !== "north" && <section className="rounded-xl border border-border bg-card p-3 shadow-sm sm:p-5" aria-label="D9 Navamsa chart, South Indian"><JamakkolChart result={active} language={language} degreeFormat={degreeFormat} varga={9} subtitle="D9 · Navamsa" upagrahaLabels={selectedUpagrahaLabels} /></section>}
        {showD9 && d9Style !== "south" && <section className="rounded-xl border border-border bg-card p-3 shadow-sm sm:p-5" aria-label="D9 Navamsa chart, North Indian"><JamakkolChart north result={active} language={language} degreeFormat={degreeFormat} varga={9} subtitle={`Houses from the D9 Udayam · ${nodeType === "mean" ? "Mean" : "True"} node`} upagrahaLabels={selectedUpagrahaLabels} /></section>}
      </div>
      <details open={upagrahasOpen} onToggle={(event) => setUpagrahasOpen(event.currentTarget.open)} className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold">Upagraha details</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="px-2 py-2">Upagraha</th><th>Part</th><th>Lord</th><th>Starts</th><th>Longitude</th><th>Nakshatra-pada</th><th>On chart</th></tr></thead>
            <tbody>{computedUpagrahas.map((upagraha) => (
              <tr key={upagraha.key} className="border-b border-border">
                <td className="px-2 py-2 font-medium">{upagraha.name} ({upagraha.abbr})</td>
                <td>{upagraha.partNo}</td><td>{upagraha.lord}</td><td>{upagraha.startTime}</td>
                <td className="font-mono">{upagraha.longitude.toFixed(5)}°</td><td>{nakPada(upagraha.longitude)}</td>
                <td><input aria-label={`Show ${upagraha.name} on chart`} type="checkbox" checked={upagrahaSelection.includes(upagraha.key)} onChange={(event) => setUpagrahaSelection((current) => event.target.checked ? [...current, upagraha.key] : current.filter((key) => key !== upagraha.key))} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </details>
      <JamaGrahaTable date={jamaDateTime.date} time={jamaDateTime.time} language={language} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] lg:gap-6">
        <section className="rounded-xl border border-border bg-card p-4 shadow-sm" aria-labelledby="jamakkol-positions-title"><h3 id="jamakkol-positions-title" className="mb-3 text-sm font-semibold">{copy.positions}</h3><PositionsTable result={active} language={language} /></section>
        <PanchangCard result={active} language={language} />
      </div>
    </div>
    </>
  );
}
