"use client";

import type { ComponentType } from "react";
import { useEffect, useMemo, useState } from "react";
import type { ChartStyle, CelestialLanguage, EphemerisResponse, ViewPreferences } from "@/lib/kundali-types";
import type { ChartRendererProps } from "./shodashvarga-tab";
import { vargaDefinition } from "@/src/lib/vargas/engine";
import { SIGNS } from "@/src/lib/nadi/navamsa";
import { ageInYears, directChart, directedHits, solarArcFor } from "@/src/lib/progression/solarArc";

/** Selectable divisional charts (D1 is always shown). D30 in both Parashara and cyclic forms. */
const OPTIONS: Array<{ key: string; varga: string | number; label: string }> = [
  { key: "D3", varga: 3, label: "D3" }, { key: "D5", varga: "D5", label: "D5" }, { key: "D6", varga: "D6", label: "D6" },
  { key: "D7", varga: 7, label: "D7" }, { key: "D9", varga: 9, label: "D9" }, { key: "D10", varga: 10, label: "D10" },
  { key: "D12", varga: 12, label: "D12" }, { key: "D16", varga: 16, label: "D16" }, { key: "D20", varga: 20, label: "D20" },
  { key: "D24", varga: 24, label: "D24" }, { key: "D27", varga: 27, label: "D27" }, { key: "D30", varga: 30, label: "D30 (normal)" },
  { key: "D30-C", varga: "D30-C", label: "D30 (cyclic)" }, { key: "D40", varga: 40, label: "D40" }, { key: "D45", varga: 45, label: "D45" },
  { key: "D60", varga: 60, label: "D60" },
];
const STORE = "celestia-solar-arc-vargas";
const BODIES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"];
const dms = (lon: number) => { const s = Math.floor(lon / 30); const d = lon - s * 30; const deg = Math.floor(d); const min = Math.floor((d - deg) * 60); return `${SIGNS[s].slice(0, 3)} ${deg}°${String(min).padStart(2, "0")}′`; };

type Props = {
  data: EphemerisResponse | null;
  chartStyle: ChartStyle;
  language: CelestialLanguage;
  preferences: ViewPreferences;
  ChartRenderer: ComponentType<ChartRendererProps>;
};

export default function SolarArcTab({ data, chartStyle, language, preferences, ChartRenderer }: Props) {
  const today = new Date().toISOString().slice(0, 10);
  const currentAge = data ? Math.floor(ageInYears(data.input.date, today) * 100) / 100 : 0;
  const [ageText, setAgeText] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [showNatal, setShowNatal] = useState(false);
  useEffect(() => { try { const s = window.localStorage.getItem(STORE); if (s) setSelected(s.split(",").filter((k) => OPTIONS.some((o) => o.key === k))); } catch { /* storage unavailable */ } }, []);
  useEffect(() => { setAgeText(String(Math.floor(currentAge))); }, [currentAge]);
  const toggle = (key: string) => setSelected((cur) => {
    const next = cur.includes(key) ? cur.filter((k) => k !== key) : OPTIONS.filter((o) => o.key === key || cur.includes(o.key)).map((o) => o.key);
    try { window.localStorage.setItem(STORE, next.join(",")); } catch { /* storage unavailable */ }
    return next;
  });

  const age = Number(ageText);
  const validAge = ageText.trim() !== "" && Number.isFinite(age) && age >= 0 && age <= 120;
  const arc = validAge ? solarArcFor(age) : 0;
  const directed = useMemo(() => (data && validAge ? directChart({ ascendant: data.ascendant, mc: data.mc, planets: data.planets, points: data.points, houseCusps: data.houseCusps }, arc) : null), [data, arc, validAge]);
  const hits = useMemo(() => {
    if (!data || !validAge) return [];
    const natal = [...data.planets.filter((p) => BODIES.includes(p.name)).map((p) => ({ name: p.name, longitude: p.longitude })), { name: "Asc", longitude: data.ascendant.longitude }, { name: "MC", longitude: data.mc.longitude }];
    return directedHits(natal, arc, 1);
  }, [data, arc, validAge]);

  if (!data) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Calculate a chart to see solar arc progressions.</p>;

  const charts: Array<{ key: string; varga: string | number; label: string }> = [{ key: "D1", varga: 1, label: "D1 · Rasi" }, ...OPTIONS.filter((o) => selected.includes(o.key))];
  return (
    <section className="space-y-4 pt-4" aria-labelledby="solar-arc-heading">
      <header className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div>
          <h2 id="solar-arc-heading" className="text-base font-semibold">Progression · Solar arc</h2>
          <p className="mt-1 text-xs text-muted-foreground">Every planet, the Lagna, MC, cusps and points move forward 1° for each year of age. Enter an age of 10 and the whole chart is advanced 10° from the natal positions; divisional charts are cast from those directed degrees.</p>
        </div>
        <div className="flex flex-wrap items-end gap-3 text-xs">
          <label className="space-y-1 font-medium"><span className="block">Age (years)</span>
            <input type="number" min={0} max={120} step={0.1} value={ageText} onChange={(e) => setAgeText(e.target.value)} aria-invalid={!validAge} className="h-9 w-28 rounded-lg border border-input bg-card px-2 font-mono text-sm" />
          </label>
          <button type="button" onClick={() => setAgeText(String(currentAge))} className="h-9 rounded-lg border border-primary/40 px-3 font-semibold text-primary hover:bg-primary/10">Current age ({currentAge.toFixed(1)})</button>
          <p className="pb-2 text-muted-foreground">Arc applied: <strong className="text-foreground">{validAge ? `${arc.toFixed(2)}°` : "—"}</strong></p>
          <label className="flex items-center gap-1.5 pb-2"><input type="checkbox" checked={showNatal} onChange={(e) => setShowNatal(e.target.checked)} /> Show natal planets in the charts</label>
        </div>
        {!validAge && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">Enter an age from 0 to 120.</p>}
        <fieldset className="text-xs">
          <legend className="mb-1 font-medium text-muted-foreground">Divisional charts (D1 always shown)</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {OPTIONS.map((o) => (
              <label key={o.key} className="inline-flex cursor-pointer items-center gap-1.5" title={vargaDefinition(o.varga)?.label}>
                <input type="checkbox" checked={selected.includes(o.key)} onChange={() => toggle(o.key)} />{o.label}
              </label>
            ))}
          </div>
        </fieldset>
      </header>

      {directed && (
        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {charts.map((c) => (
            <article key={c.key} className="min-w-0 overflow-hidden rounded-xl border border-border bg-card p-3 shadow-sm">
              <header className="mb-2">
                <h3 className="text-sm font-semibold">{c.key === "D1" ? c.label : vargaDefinition(c.varga)?.label ?? c.label} · directed</h3>
                <p className="text-[10px] text-muted-foreground">Age {age} · arc {arc.toFixed(2)}°{showNatal ? " · natal planets marked N" : ""}</p>
              </header>
              <div className="relative aspect-square w-full">
                <ChartRenderer
                  style={chartStyle}
                  ascendant={directed.ascendant}
                  planets={directed.planets}
                  points={directed.points}
                  houseCusps={directed.houseCusps}
                  varga={c.varga}
                  overlay={showNatal ? data.planets : undefined}
                  overlayTag="N"
                  showTransitLabels={false}
                  language={language}
                  preferences={preferences}
                />
              </div>
            </article>
          ))}
        </div>
      )}

      {directed && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="overflow-x-auto rounded-xl border border-border bg-card p-4 text-xs">
            <h3 className="mb-2 text-sm font-semibold">Natal → directed positions</h3>
            <table className="w-full text-left">
              <thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Point</th><th>Natal</th><th>Directed</th><th>Sign change</th></tr></thead>
              <tbody className="divide-y divide-border">
                {[{ name: "Lagna", n: data.ascendant.longitude, d: directed.ascendant.longitude }, { name: "MC", n: data.mc.longitude, d: directed.mc?.longitude ?? 0 },
                  ...data.planets.filter((p) => BODIES.includes(p.name)).map((p) => ({ name: p.name, n: p.longitude, d: directed.planets.find((x) => x.name === p.name)?.longitude ?? 0 }))].map((r) => (
                  <tr key={r.name}><td className="py-1.5 font-semibold">{r.name}</td><td>{dms(r.n)}</td><td>{dms(r.d)}</td><td>{Math.floor(r.n / 30) !== Math.floor(r.d / 30) ? `${SIGNS[Math.floor(r.n / 30)]} → ${SIGNS[Math.floor(r.d / 30)]}` : "—"}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="rounded-xl border border-border bg-card p-4 text-xs">
            <h3 className="mb-2 text-sm font-semibold">Directed → natal contacts (orb 1°)</h3>
            {hits.length === 0 ? <p className="text-muted-foreground">No directed planet is within 1° of an aspect to a natal planet at this age.</p> : (
              <ul className="space-y-1">{hits.slice(0, 30).map((h) => <li key={`${h.directed}-${h.natal}-${h.aspect}`}><strong>SA {h.directed}</strong> {h.aspect} natal <strong>{h.natal}</strong> <span className="text-muted-foreground">(orb {h.orb.toFixed(2)}°)</span></li>)}</ul>
            )}
            <p className="mt-2 text-[11px] text-muted-foreground">A contact is usually active for about a year either side (1° = 1 year). Read it with the running dasha and transits.</p>
          </section>
        </div>
      )}
    </section>
  );
}
