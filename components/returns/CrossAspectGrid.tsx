"use client";

import { calculateAspects, type AspectBody, type AspectHit } from "@/src/lib/aspects/calc";
import { ASPECT_SET, type AspectKey } from "@/src/lib/aspects/aspectSet";
import type { EphemerisResponse } from "@/lib/kundali-types";

export const WESTERN_BODIES = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const SHORT: Record<string, string> = { Sun: "☉", Moon: "☽", Mercury: "☿", Venus: "♀", Mars: "♂", Jupiter: "♃", Saturn: "♄", Uranus: "♅", Neptune: "♆", Pluto: "♇", ASC: "AC", MC: "MC" };
const FAMILY_CLASS: Record<string, string> = { hard: "bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300", soft: "bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-300", quincunx: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300", quintile: "bg-violet-100 text-violet-800" };

export function chartBodies(chart: EphemerisResponse, prefix: string): AspectBody[] {
  return [
    ...WESTERN_BODIES.flatMap((name) => {
      const planet = chart.planets.find((item) => item.name === name);
      return planet ? [{ id: `${prefix}${name}`, name, longitude: planet.longitude, speed: planet.speed, kind: name === "Sun" || name === "Moon" ? "luminary" as const : "planet" as const }] : [];
    }),
    { id: `${prefix}ASC`, name: "ASC", longitude: chart.ascendant.longitude, speed: 0, kind: "angle" as const },
    { id: `${prefix}MC`, name: "MC", longitude: chart.mc.longitude, speed: 0, kind: "angle" as const },
  ];
}

export function crossAspects(rowsChart: EphemerisResponse, columnsChart: EphemerisResponse, enabled?: Set<AspectKey>) {
  const keys = enabled ?? new Set<AspectKey>(["conjunction", "opposition", "trine", "square", "sextile", "quincunx"]);
  return calculateAspects([...chartBodies(rowsChart, "R "), ...chartBodies(columnsChart, "C ")], keys, undefined, false)
    .filter((hit) => hit.a.startsWith("R ") !== hit.b.startsWith("R "))
    .map((hit) => (hit.a.startsWith("R ") ? hit : { ...hit, a: hit.b, b: hit.a }));
}

/** Aspect grid: columns (horizontal) = column chart, rows (vertical) = row chart — like the Aspects & Drishti grid. */
export default function CrossAspectGrid({ rowsChart, columnsChart, rowLabel, columnLabel, enabled }: { rowsChart: EphemerisResponse; columnsChart: EphemerisResponse; rowLabel: string; columnLabel: string; enabled?: Set<AspectKey> }) {
  const hits = crossAspects(rowsChart, columnsChart, enabled);
  const map = new Map<string, AspectHit>(hits.map((hit) => [`${hit.a}|${hit.b}`, hit]));
  const rows = chartBodies(rowsChart, "R ");
  const columns = chartBodies(columnsChart, "C ");
  return (
    <div className="overflow-x-auto">
      <table className="border-collapse text-center text-[11px]">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-card px-2 py-1 text-left text-[10px] font-normal text-muted-foreground">{rowLabel} ↓ · {columnLabel} →</th>
            {columns.map((column) => <th key={column.id} title={column.name} className="size-9 min-w-9 border border-border bg-muted/40 font-semibold">{SHORT[column.name] ?? column.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <th className="sticky left-0 z-10 border border-border bg-muted/40 px-2 text-left font-semibold" title={row.name}>{SHORT[row.name] ?? row.name} <span className="font-normal text-muted-foreground">{row.name.length > 3 ? row.name.slice(0, 3) : ""}</span></th>
              {columns.map((column) => {
                const hit = map.get(`${row.id}|${column.id}`);
                const aspect = hit ? ASPECT_SET.find((item) => item.key === hit.aspect) : undefined;
                return (
                  <td key={column.id} title={hit && aspect ? `${rowLabel} ${row.name} ${aspect.name} ${columnLabel} ${column.name} · orb ${Math.abs(hit.orb).toFixed(2)}°` : undefined} className={`size-9 min-w-9 border border-border ${aspect ? FAMILY_CLASS[aspect.family] ?? "" : ""}`}>
                    {aspect && <><span className="block text-sm leading-none">{aspect.symbol}</span><span className="block text-[9px] leading-tight">{Math.abs(hit!.orb).toFixed(1)}°</span></>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[11px] text-muted-foreground">Red = hard (☌ ☍ □), blue = soft (△ ⚹), green = quincunx. Hover a cell for the exact orb.</p>
    </div>
  );
}
