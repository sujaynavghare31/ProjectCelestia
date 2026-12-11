"use client";

import { memo } from "react";
import { Info } from "lucide-react";
import type { CelestialLanguage, EphemerisResponse, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import { useKundaliStore } from "@/lib/kundali-store";
import { dagdhaRashis } from "@/lib/astrology/dagdha-rashi";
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

function PlanetTableComponent({
  data,
  decimal,
  language,
  preferences,
  nodeType,
  interceptedSigns,
  houseSystem = "placidus",
}: {
  data: EphemerisResponse;
  decimal: boolean;
  language: CelestialLanguage;
  preferences: ViewPreferences;
  nodeType: "true" | "mean";
  interceptedSigns: number[];
  houseSystem?: "equal" | "placidus" | "carter";
}) {
  const hoveredPlanet = useKundaliStore((state) => state.hoveredPlanet);
  const setHoveredPlanet = useKundaliStore((state) => state.setHoveredPlanet);
  const tithiNumber = getBirthTithiNumber(data.planets);
  const dagdhaSigns = tithiNumber === null ? [] : dagdhaRashis(tithiNumber);
  const rows = [
    data.ascendant,
    ...data.planets.filter((planet) => chartPlanetVisible(planet, preferences)),
    ...data.points.filter((point) => chartPointVisible(point, preferences)),
  ];
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
      <table className="w-full min-w-[690px] text-left text-xs">
        <thead className="sticky top-0 bg-card text-xs uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">
          <tr>{["Graha", "Jaimini karaka", "Sign", "House", "Nakshatra", "Pada", "Longitude", "Motion", "Declination", "Dignity", "STATES (AVASTHAS)"].map((heading, index) => <th key={heading} className={`${index === 0 ? "sticky left-0 z-20 bg-card" : ""} ${[4, 5, 7].includes(index) ? "text-right font-mono tabular-nums" : ""} whitespace-nowrap px-1.5 py-2 font-medium`}>{heading}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800/50">
          {rows.map((position, index) => {
            const isAscendant = position.name === "Ascendant";
            const vargottama = position.name !== "Ascendant" && position.sign === getVargaSign(position, 9);
            const bhavaPosition = data.bhavChalitPlanets?.find((planet) => planet.name === position.name);
            const rashiHouse = typeof position.house === "number" ? position.house : 1;
            const bhavaHouse = bhavaPosition && typeof bhavaPosition.house === "number" ? bhavaPosition.house : rashiHouse;
            const houseTitle = `Rashi House H${rashiHouse} · Bhava Chalit House H${bhavaHouse}`;
            const detailedAvastha = data.avasthaReport?.planets.find((report) => report.planet === position.name);
            const rowTone = hoveredPlanet === position.name ? "bg-[#FDF2EC]/70" : PLANETARY_ROW_ZEBRA[index % PLANETARY_ROW_ZEBRA.length];
            return (
              <tr key={position.id} onMouseEnter={() => setHoveredPlanet(position.name)} onMouseLeave={() => setHoveredPlanet(null)} className={`${rowTone} text-slate-900 transition-colors hover:brightness-[0.98]`}>
                <td className={`sticky left-0 z-10 min-w-[108px] px-1.5 py-1.5 font-semibold ${rowTone}`}>
                  <span className="block whitespace-nowrap">{preferences.usePlanetIcons && <PlanetMark name={position.name} label={position.symbol} enabled />} {planetName(position.name, language, position.name)}</span>
                  {(detailedAvastha?.isCombust || vargottama) && (
                    <div className="mt-0.5 flex flex-wrap items-center gap-1">
                      {detailedAvastha?.isCombust && <span title="Combust (Asta): planet is within combustion orb of the Sun" className="cursor-help inline-flex rounded bg-accent px-1 py-0.5 text-[11px] font-medium leading-none text-accent-foreground">Combusted</span>}
                      {vargottama && <span title="Vargottama: planet occupies the same sign in both D1 (Rashi) and D9 (Navamsha)" className="cursor-help inline-flex rounded bg-accent px-1 py-0.5 text-[11px] font-medium leading-none text-accent-foreground">Vargottama</span>}
                    </div>
                  )}
                </td>
                <td className="whitespace-nowrap px-1.5 py-1.5 font-semibold text-slate-800">{position.jaimini ? <abbr title={JAIMINI_KARAKA_NAMES[position.jaimini] ?? position.jaimini} className="no-underline">{JAIMINI_KARAKA_NAMES[position.jaimini] ?? position.jaimini}</abbr> : "—"}</td>
                <td className="px-1.5 py-1.5">
                  <div className="whitespace-nowrap">
                    {preferences.useSignIcons ? <SignMark sign={position.sign} label={signName(position.signName, language)} enabled /> : signName(position.signName, language)}
                  </div>
                  {(dagdhaSigns.includes(position.sign) || interceptedSigns.includes(position.sign)) && (
                    <div className="mt-1 flex flex-col items-start gap-0.5">
                      {dagdhaSigns.includes(position.sign) && <span title="Dagdha (Burnt) Rashi for the active Tithi" className="cursor-help rounded bg-rose-100 px-1 py-0.5 text-[11px] font-semibold leading-none text-rose-800 dark:bg-rose-400/10 dark:text-rose-300">Dagdha Rashi</span>}
                      {interceptedSigns.includes(position.sign) && <span title={houseSystem === "equal" ? `No signs are intercepted in Equal houses. ${position.signName} is intercepted under the Placidus house system.` : `Intercepted in ${houseSystem === "carter" ? "Carter" : "Placidus"} houses.`} className={`${houseSystem === "equal" ? "bg-muted text-muted-foreground" : "bg-accent text-accent-foreground"} cursor-help rounded px-1 py-0.5 text-[11px] font-semibold leading-none`}>{houseSystem === "equal" ? "Intercepted (Placidus)" : "Intercepted Sign"}</span>}
                    </div>
                  )}
                </td>
                <td title={houseTitle} className="cursor-help px-1.5 py-1.5 text-right font-medium tabular-nums text-stone-700">H{rashiHouse}</td>
                <td className="whitespace-nowrap px-1.5 py-1.5">{nakshatraName(position.nakshatraName, language)}</td>
                <td className="px-1.5 py-1.5 text-right font-mono tabular-nums">{position.pada}</td>
                <td className="whitespace-nowrap px-1.5 py-1.5 text-right text-slate-700"><DegreeValue position={position} decimal={decimal} /></td>
                <td className="px-1.5 py-1.5">
                  {nodeType === "true" && (position.name === "Rahu" || position.name === "Ketu") && position.motion === "D"
                    ? <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${motionStyle(position.motion)}`}><span>Direct</span><span role="img" aria-label="Rahu/Ketu is in direct motion for this specific ephemeris calculation time." title="Rahu/Ketu is in direct motion for this specific ephemeris calculation time."><Info className="size-4" /></span></span>
                    : <span className={`inline-flex whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium ${motionStyle(position.motion)}`}>{position.motion === "R" ? "Retrograde" : "Direct"}</span>}
                </td>
                <td className={`whitespace-nowrap px-1.5 py-1.5 text-right font-mono text-slate-700 ${Math.abs(position.declination) > 23.45 ? "font-semibold text-[hsl(var(--retrograde-crimson))]" : ""}`} title={Math.abs(position.declination) > 23.45 ? "Out of Bounds: planetary declination exceeds ±23°26'" : undefined}>
                  {declinationToDms(position.declination)}{Math.abs(position.declination) > 23.45 && <span className="ml-1 rounded bg-rose-100 px-1 py-0.5 align-middle text-[9px] font-semibold tracking-normal text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">OOB</span>}
                </td>
                <td className="whitespace-nowrap px-1.5 py-1.5"><span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${dignityStyle(position.dignity)}`}>{position.dignity}</span></td>
                <td className="px-1.5 py-1.5">
                  {detailedAvastha ? (
                    <div className="flex min-w-36 flex-wrap gap-1 text-[10px] text-slate-600 dark:text-slate-400">
                      <AvasthaValue prefix="BAL" value={detailedAvastha.baladi.state} title="Baladi Avastha (age / maturity state of the planet)" />
                      <AvasthaValue prefix="JAG" value={detailedAvastha.jagradadi.state} title="Jagradadi Avastha (alertness state: Jagrat, Swapna, Sushupti)" />
                      {detailedAvastha.shayanadi && <AvasthaValue prefix="SHA" value={detailedAvastha.shayanadi.state} title="Shayanadi Avastha (activity / posture state)" />}
                      {!!detailedAvastha.lajjitadi?.length && <AvasthaValue prefix="LAJ" value={detailedAvastha.lajjitadi.map(({ state }) => state).join(", ")} title="Lajjitadi Avastha (dignity & planetary association state)" />}
                    </div>
                  ) : "—"}
                </td>
              </tr>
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
                {["Graha", "Jaimini karaka", "Sign", "House", "Nakshatra · Pada", "Longitude", "Motion", "Declination", "Dignity", "States (Avasthas)"].map((heading, index) => (
                  <th key={heading} className={`${index === 0 ? "sticky left-0 z-30 bg-card" : ""} ${[4, 6].includes(index) ? "text-right font-mono tabular-nums" : ""} whitespace-nowrap px-3 py-2 font-semibold`}>{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((position, index) => {
                const vargottama = position.name !== "Ascendant" && position.sign === getVargaSign(position, 9);
                const detailedAvastha = data.avasthaReport?.planets.find((report) => report.planet === position.name);
                const bhavaPosition = data.bhavChalitPlanets?.find((planet) => planet.name === position.name);
                const rashiHouse = typeof position.house === "number" ? position.house : 1;
                const bhavaHouse = bhavaPosition && typeof bhavaPosition.house === "number" ? bhavaPosition.house : rashiHouse;
                const motionLabel = nodeType === "true" && (position.name === "Rahu" || position.name === "Ketu") && position.motion === "D"
                  ? "Direct"
                  : position.motion === "R" ? "Retrograde" : "Direct";
                const rowTone = hoveredPlanet === position.name ? "bg-[#FDF2EC]/70" : PLANETARY_ROW_ZEBRA[index % PLANETARY_ROW_ZEBRA.length];

                return (
                  <tr key={position.id} onMouseEnter={() => setHoveredPlanet(position.name)} onMouseLeave={() => setHoveredPlanet(null)} className={`${rowTone} border-t border-slate-900/5 text-foreground transition-colors hover:brightness-[0.98]`}>
                    <th scope="row" className={`sticky left-0 z-10 min-w-[110px] whitespace-nowrap px-3 py-2 text-left font-semibold ${rowTone}`}>
                      {preferences.usePlanetIcons && <PlanetMark name={position.name} label={position.symbol} enabled />}
                      {planetName(position.name, language, position.name)}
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
                      {(dagdhaSigns.includes(position.sign) || interceptedSigns.includes(position.sign)) && (
                        <span className="mt-1 flex gap-1">
                          {dagdhaSigns.includes(position.sign) && <span title="Dagdha (Burnt) Rashi for the active Tithi" className="cursor-help rounded bg-rose-100 px-1 py-0.5 text-[10px] font-semibold text-rose-800">Dagdha Rashi</span>}
                          {interceptedSigns.includes(position.sign) && <span title={houseSystem === "equal" ? `No signs are intercepted in Equal houses. ${position.signName} is intercepted under the Placidus house system.` : `Intercepted in ${houseSystem === "carter" ? "Carter" : "Placidus"} houses.`} className="cursor-help rounded bg-white/80 px-1 py-0.5 text-[10px] font-semibold text-slate-800">{houseSystem === "equal" ? "Intercepted (Placidus)" : "Intercepted Sign"}</span>}
                        </span>
                      )}
                    </td>
                    <td title={`Rashi House H${rashiHouse} · Bhava Chalit House H${bhavaHouse}`} className="cursor-help px-3 py-2 text-right font-medium tabular-nums text-stone-700">H{rashiHouse}</td>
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
