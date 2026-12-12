"use client";

import { useMemo, useState } from "react";
import type { EphemerisResponse } from "@/lib/kundali-types";
import { ALL_TARGET_NAMES, calculateAshtakavarga } from "@/lib/astrology/ashtakavarga";
import { prastara, type AvPlanet } from "@/src/lib/ashtakavarga/advanced";
import ExpandableBox from "@/components/ui/expandable-box";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const SHORT = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];
// South Indian fixed cells (column, row) for Aries … Pisces
const SOUTH_CELL: Array<[number, number]> = [[1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0]];
// North Indian house label centres on a 400 × 400 box, houses 1 … 12
const NORTH_CENTRE: Array<[number, number]> = [[200, 110], [100, 50], [50, 110], [110, 200], [50, 290], [100, 350], [200, 290], [300, 350], [350, 290], [290, 200], [350, 110], [300, 50]];

function tone(value: number, sav: boolean) {
  if (sav) return value >= 28 ? "#047857" : value < 25 ? "#be123c" : "hsl(var(--foreground))";
  return value >= 5 ? "#047857" : value <= 2 ? "#be123c" : "hsl(var(--foreground))";
}

/** Ashtakavarga shown as a kundli: bindus in each sign, no planets. Click a sign for its breakdown. */
export default function AshtakavargaKundli({ data, style: initialStyle = "diamond" }: { data: EphemerisResponse; style?: "diamond" | "south" }) {
  const [style, setStyle] = useState<"diamond" | "south">(initialStyle === "south" ? "south" : "diamond");
  const [which, setWhich] = useState<"SAV" | AvPlanet>("SAV");
  const [selected, setSelected] = useState<number | null>(null);
  const positions = useMemo(() => data.planets.map(({ name, sign }) => ({ name, sign })), [data.planets]);
  const asc = data.ascendant.sign;
  const result = useMemo(() => calculateAshtakavarga(positions, { name: "Ascendant", sign: asc }), [positions, asc]);
  const values = which === "SAV" ? result.sarvashtakavarga : which === "Lagna" ? result.lagnaRow.bindus : result.rows.find((row) => row.planet === which)?.bindus ?? [];
  const sav = which === "SAV";
  const breakdown = selected === null ? null : sav
    ? result.rows.map((row) => ({ label: row.planet, value: row.bindus[selected] }))
    : prastara(which as AvPlanet, positions, asc).rows.map((row) => ({ label: row.contributor === "Ascendant" ? "Lagna" : row.contributor, value: row.cells[selected] }));

  const chart = style === "south" ? (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label={`${which} ashtakavarga, South Indian`}>
      {SOUTH_CELL.map(([c, r], sign) => (
        <g key={sign} onClick={() => setSelected(sign)} className="cursor-pointer">
          <rect x={c * 100} y={r * 100} width={100} height={100} fill={selected === sign ? "hsl(var(--accent))" : "hsl(var(--card))"} stroke="hsl(var(--border))" strokeWidth={sign === asc ? 3 : 1} />
          <text x={c * 100 + 8} y={r * 100 + 16} fontSize="11" fill="hsl(var(--muted-foreground))">{SHORT[sign]}{sign === asc ? " · Asc" : ""}</text>
          <text x={c * 100 + 50} y={r * 100 + 66} fontSize="30" fontWeight="700" textAnchor="middle" fill={tone(values[sign] ?? 0, sav)}>{values[sign] ?? 0}</text>
        </g>
      ))}
      <rect x="100" y="100" width="200" height="200" fill="hsl(var(--muted))" />
      <text x="200" y="195" fontSize="16" textAnchor="middle" fill="hsl(var(--foreground))" fontWeight="600">{which === "SAV" ? "Sarvashtakavarga" : `${which} BAV`}</text>
      <text x="200" y="218" fontSize="12" textAnchor="middle" fill="hsl(var(--muted-foreground))">Total {values.reduce((a, b) => a + b, 0)}</text>
    </svg>
  ) : (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label={`${which} ashtakavarga, North Indian`}>
      <rect x="1" y="1" width="398" height="398" fill="hsl(var(--card))" stroke="hsl(var(--border))" />
      <path d="M1 1 L399 399 M399 1 L1 399 M200 1 L399 200 L200 399 L1 200 Z" fill="none" stroke="hsl(var(--border))" />
      {NORTH_CENTRE.map(([x, y], index) => {
        const sign = (asc + index) % 12;
        return (
          <g key={index} onClick={() => setSelected(sign)} className="cursor-pointer">
            <circle cx={x} cy={y} r="30" fill={selected === sign ? "hsl(var(--accent))" : "transparent"} />
            <text x={x} y={y - 12} fontSize="10" textAnchor="middle" fill="hsl(var(--muted-foreground))">{sign + 1} {SHORT[sign]}{index === 0 ? " · Asc" : ""}</text>
            <text x={x} y={y + 14} fontSize="26" fontWeight="700" textAnchor="middle" fill={tone(values[sign] ?? 0, sav)}>{values[sign] ?? 0}</text>
          </g>
        );
      })}
    </svg>
  );

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-1 text-xs">
        {(["SAV", ...ALL_TARGET_NAMES] as const).map((key) => <button key={key} type="button" aria-pressed={which === key} onClick={() => setWhich(key)} className={`rounded-md px-2 py-1 ${which === key ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted"}`}>{key}</button>)}
        <span className="mx-1 text-muted-foreground">·</span>
        {(["diamond", "south"] as const).map((s) => <button key={s} type="button" aria-pressed={style === s} onClick={() => setStyle(s)} className={`rounded-md px-2 py-1 ${style === s ? "bg-primary text-primary-foreground" : "border border-border hover:bg-muted"}`}>{s === "diamond" ? "North" : "South"}</button>)}
      </div>
      <div className="grid gap-3 md:grid-cols-[minmax(260px,420px)_1fr]">
        <div className="aspect-square w-full"><ExpandableBox title={`${which === "SAV" ? "Sarvashtakavarga" : `${which} Bhinnashtakavarga`} kundli`}>{chart}</ExpandableBox></div>
        <div className="text-xs">
          {selected === null ? <p className="text-muted-foreground">Click a sign to see who contributes its bindus. Green = strong ({sav ? "28+" : "5+"}), red = weak ({sav ? "below 25" : "2 or less"}).</p> : (
            <>
              <p className="font-semibold">{SIGNS[selected]} · house {((selected - asc + 12) % 12) + 1} · {values[selected]} bindus</p>
              <ul className="mt-2 grid grid-cols-2 gap-1">{breakdown!.map((row) => <li key={row.label} className="flex justify-between rounded bg-muted/40 px-2 py-1"><span>{row.label}</span><strong className={row.value ? "text-emerald-700" : "text-muted-foreground"}>{sav ? row.value : row.value ? "●" : "·"}</strong></li>)}</ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
