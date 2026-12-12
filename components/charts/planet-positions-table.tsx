"use client";

import { Fragment, memo } from "react";
import { Info } from "lucide-react";
import type { CelestialLanguage, EphemerisResponse, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import { normalizePlanetHoverCode, setHoveredPlanetHighlight } from "@/lib/charts/hover-highlight";
import { dagdhaRashis } from "@/lib/astrology/dagdha-rashi";
import { CUSP_SIGNS } from "@/lib/astrology/cusp-labels";
import {
  buildSignConditionSummary,
  getSignConditionBadges,
} from "@/lib/astrology/planet-position-summary";
import { nakshatraName, planetName, signName } from "@/lib/astrology/localization";
import {
  chartPlanetVisible,
  chartPointVisible,
  declinationToDms,
  degreeToDms,
  getBirthTithiNumber,
  getVargaSign,
  PLANET_GLYPHS,
  SIGN_GLYPHS,
} from "@/components/charts/chart-display-helpers";

function PlanetMark({ name, label, enabled }: { name: string; label: string; enabled: boolean }) {
  if (!enabled) return <>{label}</>;
  return <svg aria-label={name} role="img" viewBox="0 0 24 24" className="inline-block size-4 align-[-3px]"><text x="12" y="18" textAnchor="middle" fontSize="18" fill="currentColor">{PLANET_GLYPHS[name] ?? label}</text></svg>;
}

function SignMark({ sign, label, enabled }: { sign: number; label: string; enabled: boolean }) {
  if (!enabled) return <>{label}</>;
  return <svg aria-label={label} role="img" viewBox="0 0 24 24" className="inline-block size-4 align-[-3px]"><text x="12" y="18" textAnchor="middle" fontSize="18" fill="currentColor">{SIGN_GLYPHS[sign]}</text></svg>;
}

function AvasthaValue({ prefix, value, title }: { prefix: string; value: string; title: string }) {
  return (
    <span title={title} className="inline-flex items-baseline gap-1.5 rounded bg-muted/70 px-1.5 py-0.5">
      <span className="text-[9px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{prefix}</span>
      <span className="text-[10px] font-medium text-slate-800 dark:text-slate-200">{value}</span>
    </span>
  );
}

function DegreeValue({ position, decimal }: { position: PlanetPosition; decimal: boolean }) {
  return <span className="font-mono tabular-nums">{decimal ? `${position.degree.toFixed(4)}°` : degreeToDms(position.degree)}</span>;
}

function dignityStyle(dignity: string) {
  if (["Own", "Friend", "Friendly", "Mitra", "Adhimitra", "Exalted", "Moolatrikona"].includes(dignity)) return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300";
  if (["Enemy", "Debilitated", "Shatru", "Adhishatru"].includes(dignity)) return "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300";
  return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400";
}

function motionStyle(motion: PlanetPosition["motion"]) {
  return motion === "R"
    ? "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300"
    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
}

const JAIMINI_KARAKA_NAMES: Record<string, string> = {
  AK: "Atmakaraka",
  AmK: "Amatyakaraka",
  BK: "Bhratrikaraka",
  MK: "Matrikaraka",
  PK: "Putrakaraka",
  GK: "Gnatikaraka",
  DK: "Darakaraka",
};

const PLANETARY_ROW_ZEBRA = [
  "bg-white dark:bg-card",
  "bg-[#FAF8F5] dark:bg-muted/20",
];

export function hasInterceptedSigns(interceptedSigns: readonly number[]) {
  return interceptedSigns.length > 0;
}

function PlanetTableComponent({
  data,
  decimal,
  language,
  preferences,
  nodeType,
  interceptedSigns,
  houseSystem = "placidus",
  referenceSignIndex,
  activeMahadasha,
  activeAntardasha,
}: {
  data: EphemerisResponse;
  decimal: boolean;
  language: CelestialLanguage;
  preferences: ViewPreferences;
  nodeType: "true" | "mean";
  interceptedSigns: number[];
  houseSystem?: "equal" | "placidus" | "carter";
  referenceSignIndex: number;
  activeMahadasha?: string;
  activeAntardasha?: string;
}) {
  const tithiNumber = getBirthTithiNumber(data.planets);
  const dagdhaSigns = tithiNumber === null ? [] : dagdhaRashis(tithiNumber);
  const signConditions = buildSignConditionSummary(tithiNumber, referenceSignIndex, interceptedSigns, data.planets);
  const visiblePlanets = data.planets.filter((planet) => chartPlanetVisible(planet, preferences));
  const visiblePoints = data.points.filter((point) => chartPointVisible(point, preferences));
  const coreNames = new Set(["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]);
  const coreRows = [
    data.ascendant,
    ...visiblePlanets.filter((planet) => coreNames.has(planet.name)),
  ];
  const outerRows = [
    ...visiblePlanets.filter((planet) => ["Uranus", "Neptune", "Pluto"].includes(planet.name)),
    ...visiblePoints,
  ];
  const rows = [...coreRows, ...outerRows];
  return (
    <>
      <section aria-label="Sign conditions" className={`mb-2.5 grid grid-cols-1 gap-2 rounded-xl border border-stone-200/80 bg-stone-50/50 px-4 py-2.5 ${hasInterceptedSigns(interceptedSigns) ? "sm:grid-cols-2" : ""}`}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-stone-600">Dagdha Rashis (Burnt Signs)</h3>
            <span className="text-[11px] text-stone-500">{signConditions.tithiName ?? "Tithi unavailable"}</span>
          </div>
          {signConditions.dagdha.length ? (
            <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {signConditions.dagdha.map((condition) => (
                <li key={condition.sign} className={signConditions.intercepted.some(({ sign }) => sign === condition.sign) ? "font-semibold text-[#9F452C]" : "text-stone-800"}>
                  {CUSP_SIGNS[condition.sign]} (H{condition.house})
                  <span className="ml-1 text-[11px] text-stone-500">{condition.planets.length ? condition.planets.join(", ") : "Empty"}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-xs text-stone-500">None</p>}
        </div>
        {hasInterceptedSigns(interceptedSigns) && (
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-stone-600">Intercepted Signs</h3>
              <span className="text-[11px] text-stone-500">
                {houseSystem === "equal"
                  ? "Placidus reference"
                  : `${houseSystem === "carter" ? "Carter" : "Placidus"} houses`}
              </span>
            </div>
            <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
              {signConditions.intercepted.map((condition) => (
                <li key={condition.sign} className={signConditions.dagdha.some(({ sign }) => sign === condition.sign) ? "font-semibold text-[#9F452C]" : "text-stone-800"}>
                  {CUSP_SIGNS[condition.sign]} (H{condition.house})
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
      <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[1000px] table-fixed text-left text-[11px] xl:min-w-0">
        <colgroup>
          {[10, 13, 11, 11, 5, 9, 8, 10, 8, 15].map((width, index) => <col key={index} style={{ width: `${width}%` }} />)}
        </colgroup>
        <thead className="sticky top-0 bg-card text-[10px] uppercase tracking-[0.08em] text-[hsl(var(--muted-foreground))]">
          <tr>{["Graha", "Jaimini karaka", "Sign", "Nakshatra", "Pada", "Longitude", "Motion", "Declination", "Dignity", "States (Avasthas)"].map((heading, index) => <th key={heading} className={`${index === 0 ? "sticky left-0 z-20 bg-card" : ""} ${[4, 5, 7].includes(index) ? "text-right font-mono tabular-nums" : ""} whitespace-nowrap px-2 py-2 font-medium xl:px-2.5`}>{heading}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
          {rows.map((position, index) => {
            const isAscendant = position.name === "Ascendant";
            const vargottama = position.name !== "Ascendant" && position.sign === getVargaSign(position, 9);
            const badges = getSignConditionBadges(position.sign, dagdhaSigns, interceptedSigns);
            const detailedAvastha = data.avasthaReport?.planets.find((report) => report.planet === position.name);
            const rowTone = PLANETARY_ROW_ZEBRA[index % PLANETARY_ROW_ZEBRA.length];
            const isMd = Boolean(activeMahadasha && position.name === activeMahadasha);
            const isAd = Boolean(activeAntardasha && position.name === activeAntardasha);
            return (
              <Fragment key={position.id}>
              {position.name === "Ketu" && outerRows.length > 0 && (
                <tr className="border-y border-stone-200/80 bg-stone-50/70 dark:border-stone-800 dark:bg-stone-900/40">
                  <td colSpan={10} className="px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-stone-500">Outer planets &amp; special points</td>
                </tr>
              )}
              <tr key={position.id} data-planet={normalizePlanetHoverCode(position.name)} onMouseEnter={() => setHoveredPlanetHighlight(position.name)} onMouseLeave={() => setHoveredPlanetHighlight(null)} className={`${rowTone} text-slate-900 transition-colors hover:brightness-[0.98]`}>
                <td className={`sticky left-0 z-10 min-w-[108px] px-2 py-1.5 font-semibold xl:px-2.5 ${rowTone}`}>
                  <span className="block whitespace-nowrap">{preferences.usePlanetIcons && <PlanetMark name={position.name} label={position.symbol} enabled />} {planetName(position.name, language, position.name)}
                    {isMd && isAd && <span className="ml-1.5 inline-flex rounded-full border border-amber-300/70 bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-amber-800">MD · AD</span>}
                    {isMd && !isAd && <span className="ml-1.5 inline-flex rounded-full border border-amber-300/70 bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-amber-800">MD</span>}
                    {!isMd && isAd && <span className="ml-1.5 inline-flex rounded-full border border-sky-300/70 bg-sky-50 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-sky-800">AD</span>}
                  </span>
                  {(detailedAvastha?.isCombust || vargottama) && (
                    <div className="mt-0.5 flex flex-wrap items-center gap-1">
                      {detailedAvastha?.isCombust && <span title="Combust (Asta): planet is within combustion orb of the Sun" className="cursor-help inline-flex rounded bg-accent px-1 py-0.5 text-[11px] font-medium leading-none text-accent-foreground">Combusted</span>}
                      {vargottama && <span title="Vargottama: planet occupies the same sign in both D1 (Rashi) and D9 (Navamsha)" className="cursor-help inline-flex rounded bg-accent px-1 py-0.5 text-[11px] font-medium leading-none text-accent-foreground">Vargottama</span>}
                    </div>
                  )}
                </td>
                <td className="whitespace-nowrap px-2 py-1.5 font-semibold text-slate-800 xl:px-2.5">{position.jaimini ? <abbr title={JAIMINI_KARAKA_NAMES[position.jaimini] ?? position.jaimini} className="no-underline">{JAIMINI_KARAKA_NAMES[position.jaimini] ?? position.jaimini}</abbr> : "—"}</td>
                <td className="min-w-0 px-1 py-1.5">
                  <div className="whitespace-nowrap">
                    {preferences.useSignIcons ? <SignMark sign={position.sign} label={signName(position.signName, language)} enabled /> : signName(position.signName, language)}
                  </div>
                  {(badges.dagdha || badges.intercepted) && (
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {badges.dagdha && <span title="Dagdha (Burnt) Rashi for the active Tithi" className="cursor-help whitespace-nowrap rounded bg-rose-100 px-1 py-0.5 text-[10px] font-semibold leading-none text-rose-800 dark:bg-rose-400/10 dark:text-rose-300">Dagdha Rashi</span>}
                      {badges.intercepted && <span title={houseSystem === "equal" ? `No signs are intercepted in Equal houses. ${position.signName} is intercepted under the Placidus house system.` : `Intercepted in ${houseSystem === "carter" ? "Carter" : "Placidus"} houses.`} className={`${houseSystem === "equal" ? "bg-muted text-muted-foreground" : "bg-accent text-accent-foreground"} cursor-help whitespace-nowrap rounded px-1 py-0.5 text-[10px] font-semibold leading-none`}>{houseSystem === "equal" ? "Intercepted (Placidus)" : "Intercepted Sign"}</span>}
                    </div>
                  )}
                </td>
                <td className="min-w-0 px-2 py-1.5 xl:px-2.5">{nakshatraName(position.nakshatraName, language)}</td>
                <td className="px-2 py-1.5 text-right font-mono tabular-nums xl:px-2.5">{position.pada}</td>
                <td className="whitespace-nowrap px-2 py-1.5 text-right text-slate-700 xl:px-2.5"><DegreeValue position={position} decimal={decimal} /></td>
                <td className="px-2 py-1.5 xl:px-2.5">
                  {nodeType === "true" && (position.name === "Rahu" || position.name === "Ketu") && position.motion === "D"
                    ? <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${motionStyle(position.motion)}`}><span>Direct</span><span role="img" aria-label="Rahu/Ketu is in direct motion for this specific ephemeris calculation time." title="Rahu/Ketu is in direct motion for this specific ephemeris calculation time."><Info className="size-4" /></span></span>
                    : <span className={`inline-flex whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${motionStyle(position.motion)}`}>{position.motion === "R" ? "Retrograde" : "Direct"}</span>}
                </td>
                <td className={`whitespace-nowrap px-2 py-1.5 text-right font-mono text-slate-700 xl:px-2.5 ${Math.abs(position.declination) > 23.45 ? "font-semibold text-[hsl(var(--retrograde-crimson))]" : ""}`} title={Math.abs(position.declination) > 23.45 ? "Out of Bounds: planetary declination exceeds ±23°26'" : undefined}>
                  {declinationToDms(position.declination)}{Math.abs(position.declination) > 23.45 && <span className="ml-1 rounded bg-rose-100 px-1 py-0.5 align-middle text-[9px] font-semibold tracking-normal text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">OOB</span>}
                </td>
                <td className="whitespace-nowrap px-2 py-1.5 xl:px-2.5"><span className={`inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-medium ${dignityStyle(position.dignity)}`}>{position.dignity}</span></td>
                <td className="min-w-[220px] whitespace-normal px-2 py-1.5 xl:px-2.5">
                  {detailedAvastha ? (
                    <div className="flex flex-wrap gap-1 text-[10px] text-slate-600 dark:text-slate-400">
                      <AvasthaValue prefix="BAL" value={detailedAvastha.baladi.state} title="Baladi Avastha (age / maturity state of the planet)" />
                      <AvasthaValue prefix="JAG" value={detailedAvastha.jagradadi.state} title="Jagradadi Avastha (alertness state: Jagrat, Swapna, Sushupti)" />
                      {detailedAvastha.shayanadi && <AvasthaValue prefix="SHA" value={detailedAvastha.shayanadi.state} title="Shayanadi Avastha (activity / posture state)" />}
                      {!!detailedAvastha.lajjitadi?.length && <AvasthaValue prefix="LAJ" value={detailedAvastha.lajjitadi.map(({ state }) => state).join(", ")} title="Lajjitadi Avastha (dignity & planetary association state)" />}
                    </div>
                  ) : "—"}
                </td>
              </tr>
              </Fragment>
            );
          })}
        </tbody>
      </table>
      </div>
      <div className="min-w-0 md:hidden">
        <p className="px-3 pb-2 text-[11px] text-muted-foreground">Swipe horizontally to see all planetary details.</p>
        <div role="region" aria-label="Planetary positions; scroll horizontally to view all columns" tabIndex={0} className="overflow-x-auto overscroll-x-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="sticky top-0 z-20 bg-card text-[10px] uppercase tracking-wide text-muted-foreground">
              <tr>
                {["Graha", "Jaimini karaka", "Sign", "Nakshatra · Pada", "Longitude", "Motion", "Declination", "Dignity", "States (Avasthas)"].map((heading, index) => (
                  <th key={heading} className={`${index === 0 ? "sticky left-0 z-30 bg-card" : ""} ${[4, 6].includes(index) ? "text-right font-mono tabular-nums" : ""} whitespace-nowrap px-3 py-2 font-semibold`}>{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((position, index) => {
                const vargottama = position.name !== "Ascendant" && position.sign === getVargaSign(position, 9);
                const detailedAvastha = data.avasthaReport?.planets.find((report) => report.planet === position.name);
                const badges = getSignConditionBadges(position.sign, dagdhaSigns, interceptedSigns);
                const isMd = Boolean(activeMahadasha && position.name === activeMahadasha);
                const isAd = Boolean(activeAntardasha && position.name === activeAntardasha);
                const motionLabel = nodeType === "true" && (position.name === "Rahu" || position.name === "Ketu") && position.motion === "D"
                  ? "Direct"
                  : position.motion === "R" ? "Retrograde" : "Direct";
                const rowTone = PLANETARY_ROW_ZEBRA[index % PLANETARY_ROW_ZEBRA.length];

                return (
                   <Fragment key={position.id}>
                  {position.name === "Ketu" && outerRows.length > 0 && (
                    <tr className="border-y border-stone-200/80 bg-stone-50/70">
                      <td colSpan={9} className="px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-stone-500">Outer planets &amp; special points</td>
                    </tr>
                  )}
                  <tr key={position.id} data-planet={normalizePlanetHoverCode(position.name)} onMouseEnter={() => setHoveredPlanetHighlight(position.name)} onMouseLeave={() => setHoveredPlanetHighlight(null)} className={`${rowTone} border-t border-slate-900/5 text-foreground transition-colors hover:brightness-[0.98]`}>
                    <th scope="row" className={`sticky left-0 z-10 min-w-[110px] whitespace-nowrap px-3 py-2 text-left font-semibold ${rowTone}`}>
                      {preferences.usePlanetIcons && <PlanetMark name={position.name} label={position.symbol} enabled />}
                      {planetName(position.name, language, position.name)}
                      {isMd && isAd && <span className="ml-1 inline-flex rounded-full border border-amber-300/70 bg-amber-50 px-1 py-0.5 text-[9px] leading-none text-amber-800">MD · AD</span>}
                      {isMd && !isAd && <span className="ml-1 inline-flex rounded-full border border-amber-300/70 bg-amber-50 px-1 py-0.5 text-[9px] leading-none text-amber-800">MD</span>}
                      {!isMd && isAd && <span className="ml-1 inline-flex rounded-full border border-sky-300/70 bg-sky-50 px-1 py-0.5 text-[9px] leading-none text-sky-800">AD</span>}
                      {(detailedAvastha?.isCombust || vargottama) && (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {detailedAvastha?.isCombust && <span title="Combust (Asta): planet is within combustion orb of the Sun" className="cursor-help rounded bg-white/80 px-1 py-0.5 text-[10px] font-medium text-slate-800">Combusted</span>}
                          {vargottama && <span title="Vargottama: planet occupies the same sign in both D1 (Rashi) and D9 (Navamsha)" className="cursor-help rounded bg-white/80 px-1 py-0.5 text-[10px] font-medium text-slate-800">Vargottama</span>}
                        </span>
                      )}
                    </th>
                    <td className="whitespace-nowrap px-3 py-2 font-medium">{JAIMINI_KARAKA_NAMES[position.jaimini ?? ""] ?? position.jaimini ?? "—"}</td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {preferences.useSignIcons ? <SignMark sign={position.sign} label={signName(position.signName, language)} enabled /> : signName(position.signName, language)}
                      {(badges.dagdha || badges.intercepted) && (
                        <span className="mt-0.5 flex flex-wrap gap-1">
                          {badges.dagdha && <span title="Dagdha (Burnt) Rashi for the active Tithi" className="cursor-help whitespace-nowrap rounded bg-rose-100 px-1 py-0.5 text-[10px] font-semibold text-rose-800">Dagdha Rashi</span>}
                          {badges.intercepted && <span title={houseSystem === "equal" ? `No signs are intercepted in Equal houses. ${position.signName} is intercepted under the Placidus house system.` : `Intercepted in ${houseSystem === "carter" ? "Carter" : "Placidus"} houses.`} className="cursor-help whitespace-nowrap rounded bg-white/80 px-1 py-0.5 text-[10px] font-semibold text-slate-800">{houseSystem === "equal" ? "Intercepted (Placidus)" : "Intercepted Sign"}</span>}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{nakshatraName(position.nakshatraName, language)} · {position.pada}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-mono"><DegreeValue position={position} decimal={decimal} /></td>
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className={`inline-flex rounded px-2 py-0.5 font-medium ${motionStyle(position.motion)}`}>{motionLabel}</span>
                    </td>
                    <td className={`whitespace-nowrap px-3 py-2 text-right font-mono ${Math.abs(position.declination) > 23.45 ? "font-semibold text-[hsl(var(--retrograde-crimson))]" : ""}`} title={Math.abs(position.declination) > 23.45 ? "Out of Bounds: planetary declination exceeds ±23°26'" : undefined}>
                      {declinationToDms(position.declination)}{Math.abs(position.declination) > 23.45 && <span className="ml-1 rounded bg-rose-100 px-1 py-0.5 align-middle text-[9px] font-semibold tracking-normal text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">OOB</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2"><span className={`inline-flex rounded-full px-2 py-0.5 font-medium ${dignityStyle(position.dignity)}`}>{position.dignity}</span></td>
                    <td className="min-w-[220px] px-3 py-2 text-slate-700">
                      {detailedAvastha ? (
                        <div className="flex flex-wrap gap-1">
                          <AvasthaValue prefix="BAL" value={detailedAvastha.baladi.state} title="Baladi Avastha (age / maturity state of the planet)" />
                          <AvasthaValue prefix="JAG" value={detailedAvastha.jagradadi.state} title="Jagradadi Avastha (alertness state: Jagrat, Swapna, Sushupti)" />
                          {detailedAvastha.shayanadi && <AvasthaValue prefix="SHA" value={detailedAvastha.shayanadi.state} title="Shayanadi Avastha (activity / posture state)" />}
                          {!!detailedAvastha.lajjitadi?.length && <AvasthaValue prefix="LAJ" value={detailedAvastha.lajjitadi.map(({ state }) => state).join(", ")} title="Lajjitadi Avastha (dignity & planetary association state)" />}
                        </div>
                      ) : "—"}
                    </td>
                  </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

const PlanetTable = memo(PlanetTableComponent);

export default PlanetTable;
