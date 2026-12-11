"use client";

import { useMemo } from "react";
import type { EphemerisResponse } from "@/lib/kundali-types";
import { dagdhaRashis } from "@/lib/astrology/dagdha-rashi";
import { CUSP_SIGNS } from "@/lib/astrology/cusp-labels";
import { buildHouseAnalysisRows, PLANET_SHORT_NAMES } from "@/lib/astrology/house-analysis";
import { getBirthTithiNumber, degreeToDms } from "@/components/charts/chart-display-helpers";
import { getTithiDisplayName } from "@/lib/astrology/planet-position-summary";
import { normalizePlanetHoverCode, setHoveredPlanetHighlight } from "@/lib/charts/hover-highlight";

type HouseSystem = "equal" | "placidus" | "carter";

const PLANET_NAMES: Record<string, string> = {
  Sun: "Sun",
  Moon: "Moon",
  Mars: "Mars",
  Mercury: "Mercury",
  Jupiter: "Jupiter",
  Venus: "Venus",
  Saturn: "Saturn",
  Rahu: "Rahu",
  Ketu: "Ketu",
  Uranus: "Uranus",
  Neptune: "Neptune",
  Pluto: "Pluto",
};

function ordinal(value: number) {
  const suffix = value % 10 === 1 && value % 100 !== 11 ? "st"
    : value % 10 === 2 && value % 100 !== 12 ? "nd"
      : value % 10 === 3 && value % 100 !== 13 ? "rd" : "th";
  return `${value}${suffix}`;
}

function planetName(name: string) {
  return PLANET_NAMES[name] ?? name;
}

export default function HouseAnalysisTable({
  data,
  decimal,
  houseSystem,
  referenceSign,
  referenceHouse,
  interceptedSigns,
}: {
  data: EphemerisResponse;
  decimal: boolean;
  houseSystem: HouseSystem;
  referenceSign: number;
  referenceHouse: number;
  interceptedSigns: number[];
}) {
  const tithiNumber = getBirthTithiNumber(data.planets);
  const tithiName = getTithiDisplayName(tithiNumber);
  const dagdhaSigns = useMemo(() => tithiNumber === null ? [] : dagdhaRashis(tithiNumber), [tithiNumber]);
  const { rows, savTotal } = useMemo(
    () => buildHouseAnalysisRows({
      data,
      referenceSign,
      referenceHouse,
      dagdhaSigns,
      interceptedSigns,
    }),
    [data, referenceHouse, referenceSign, interceptedSigns, dagdhaSigns],
  );
  const systemName = houseSystem === "carter" ? "Carter" : houseSystem === "equal" ? "Equal" : "Placidus";
  const dagdhaNames = dagdhaSigns.map((sign) => CUSP_SIGNS[sign]);
  const interceptedNames = interceptedSigns.map((sign) => CUSP_SIGNS[sign]);

  return (
    <div className="min-w-0">
      <div role="region" aria-label="House analysis; scroll horizontally to view all columns" tabIndex={0} className="overflow-x-auto overscroll-x-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
        <table className="w-full min-w-[1260px] border-collapse text-left text-xs">
          <thead className="sticky top-0 z-20 bg-card text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
            <tr>
              {["House", "Sign & status", "Lord", "Occupants", "Aspects (Drishti)", "Bhava cusp", "KP star / sub", "SAV", "Arudha"].map((heading, index) => (
                <th key={heading} className={`${index === 0 ? "sticky left-0 z-30 w-20 min-w-20 bg-card" : ""} whitespace-nowrap px-2.5 py-2.5 font-semibold`}>{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row, index) => {
              const cuspSign = row.cusp ? Math.floor((((row.cusp.longitude % 360) + 360) % 360) / 30) : row.sign;
              const cuspDegree = row.cusp ? ((row.cusp.longitude % 30) + 30) % 30 : null;
              const cuspKp = row.kp;
              const rowTone = index % 2 === 0 ? "bg-card" : "bg-muted/25";
              return (
                <tr key={row.house} className="text-foreground">
                  <th scope="row" className={`sticky left-0 z-10 w-20 min-w-20 px-2.5 py-2 text-left ${rowTone}`}>
                    <span className="block font-semibold tabular-nums">H{row.house}</span>
                    <span className="block text-[10px] font-normal text-muted-foreground">{row.bhavaName}</span>
                  </th>
                  <td className="min-w-[155px] px-2.5 py-2">
                    <span className="block font-medium">{CUSP_SIGNS[row.sign]}</span>
                    {(row.dagdha || row.intercepted) && (
                      <span className="mt-0.5 flex flex-wrap gap-1">
                        {row.dagdha && <span title={`Dagdha Rashi for ${tithiName ?? "the active Tithi"}`} className="whitespace-nowrap rounded bg-rose-100 px-1 py-0.5 text-[10px] font-semibold leading-none text-rose-800">Dagdha Rashi</span>}
                        {row.intercepted && <span title={houseSystem === "equal" ? `${CUSP_SIGNS[row.sign]} is intercepted in the Placidus reference; Equal houses have no interceptions.` : `${CUSP_SIGNS[row.sign]} is intercepted in ${systemName} houses.`} className="whitespace-nowrap rounded bg-slate-100 px-1 py-0.5 text-[10px] font-semibold leading-none text-slate-700">{houseSystem === "equal" ? "Intercepted (Placidus)" : "Intercepted Sign"}</span>}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2">
                    {row.lordPlacement && row.lordHouse ? (
                      <button
                        type="button"
                        data-planet={normalizePlanetHoverCode(row.lord)}
                        onMouseEnter={() => setHoveredPlanetHighlight(row.lord)}
                        onMouseLeave={() => setHoveredPlanetHighlight(null)}
                        onFocus={() => setHoveredPlanetHighlight(row.lord)}
                        onBlur={() => setHoveredPlanetHighlight(null)}
                        className="rounded px-1 py-0.5 font-medium tabular-nums hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                        title={`${planetName(row.lord)} (Lord of H${row.house}) placed in H${row.lordHouse} · ${CUSP_SIGNS[row.lordPlacement.sign]}`}
                      >
                        {PLANET_SHORT_NAMES[row.lord] ?? row.lord} → H{row.lordHouse}
                      </button>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="min-w-[145px] px-2.5 py-2">
                    {row.occupants.length ? (
                      <div className="flex flex-wrap gap-1">
                        {row.occupants.map(({ planet, bhavaHouse }) => {
                          const shortName = PLANET_SHORT_NAMES[planet.name] ?? planet.symbol;
                          const shifted = bhavaHouse !== null && bhavaHouse !== row.house;
                          return (
                            <button
                              key={planet.id}
                              type="button"
                              data-planet={normalizePlanetHoverCode(planet.name)}
                              onMouseEnter={() => setHoveredPlanetHighlight(planet.name)}
                              onMouseLeave={() => setHoveredPlanetHighlight(null)}
                              onFocus={() => setHoveredPlanetHighlight(planet.name)}
                              onBlur={() => setHoveredPlanetHighlight(null)}
                              title={shifted ? `Whole-Sign H${row.house} · Bhava Chalit H${bhavaHouse}` : `${planetName(planet.name)} in Whole-Sign H${row.house}`}
                              className="rounded bg-muted px-1.5 py-0.5 font-medium tabular-nums hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                            >
                              {shortName}{shifted && <sup className="ml-0.5 text-[9px] text-muted-foreground">B{bhavaHouse}</sup>}
                            </button>
                          );
                        })}
                      </div>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="min-w-[200px] px-2.5 py-2">
                    {row.aspects.length ? (
                      <div className="flex flex-wrap gap-1">
                        {row.aspects.map(({ planet, distance }) => (
                          <button
                            key={`${planet.id}-${distance}`}
                            type="button"
                            data-planet={normalizePlanetHoverCode(planet.name)}
                            onMouseEnter={() => setHoveredPlanetHighlight(planet.name)}
                            onMouseLeave={() => setHoveredPlanetHighlight(null)}
                            onFocus={() => setHoveredPlanetHighlight(planet.name)}
                            onBlur={() => setHoveredPlanetHighlight(null)}
                            title={`${planetName(planet.name)} casts a ${ordinal(distance)} aspect to H${row.house}`}
                            className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800 hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                          >
                            {PLANET_SHORT_NAMES[planet.name] ?? planet.symbol} ({ordinal(distance)})
                          </button>
                        ))}
                      </div>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="min-w-[165px] px-2.5 py-2">
                    {row.cusp && cuspDegree !== null ? (
                      <>
                        <span className="block whitespace-nowrap font-mono tabular-nums">{decimal ? `${cuspDegree.toFixed(4)}°` : degreeToDms(cuspDegree)}</span>
                        <span className="mt-0.5 block text-[10px] text-muted-foreground">{CUSP_SIGNS[cuspSign]} · {cuspKp?.nakshatra} · {row.pada ?? "—"}</span>
                      </>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="min-w-[145px] px-2.5 py-2">
                    {cuspKp ? (
                      <span
                        title={`Sign Lord: ${PLANET_SHORT_NAMES[cuspKp.signLord] ?? cuspKp.signLord} · Star Lord: ${PLANET_SHORT_NAMES[cuspKp.starLord] ?? cuspKp.starLord} · Sub Lord: ${PLANET_SHORT_NAMES[cuspKp.subLord] ?? cuspKp.subLord} (computed on ${systemName} cusp; switch Bhava cusps to Placidus for standard KP cusps)`}
                        className="whitespace-nowrap font-medium tabular-nums"
                      >
                        {PLANET_SHORT_NAMES[cuspKp.starLord] ?? cuspKp.starLord} / {PLANET_SHORT_NAMES[cuspKp.subLord] ?? cuspKp.subLord}
                      </span>
                    ) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-2.5 py-2">
                    <span title={`Sarvashtakavarga: ${row.sav} bindus (28 is average; 30+ strong)`} className={`inline-flex min-w-8 justify-center rounded-full px-2 py-1 font-semibold tabular-nums ${row.sav >= 30 ? "bg-emerald-50 text-emerald-700" : row.sav >= 25 ? "bg-stone-100 text-stone-700" : "bg-amber-50 text-amber-700"}`}>
                      {row.sav}
                    </span>
                  </td>
                  <td className="min-w-[80px] px-2.5 py-2">
                    {row.arudhas.length ? <span className="flex flex-wrap gap-1">{row.arudhas.map((label) => <span key={label} className="rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold text-violet-800">{label}</span>)}</span> : <span className="text-muted-foreground">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
        Dagdha: {dagdhaNames.length ? dagdhaNames.join(", ") : "None"}
        <span className="mx-2">·</span>
        Intercepted: {interceptedNames.length ? interceptedNames.join(", ") : "None"}
        <span className="mx-2">·</span>
        Total SAV: <span className="font-semibold tabular-nums text-foreground">{savTotal}</span>
      </p>
    </div>
  );
}
