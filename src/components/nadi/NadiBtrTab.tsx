"use client";

import { useEffect, useState } from "react";
import type { EphemerisResponse, PlanetPosition } from "@/lib/kundali-types";
import NadiPanel from "./NadiPanel";
import { kundaRectification, type KundaResult, type KundaTarget } from "@/src/lib/nadi/kunda";
import { NADIAMSA_METHODS, SIGNS, formatDegreeMinutes, nadiamsaName, nadiamsaOf, type NadiamsaMethod } from "@/src/lib/nadi/navamsa";

type SectionKey = "kunda" | "nadi" | "nadiamsa";
const SECTIONS: Array<{ key: SectionKey; label: string }> = [
  { key: "kunda", label: "Kunda Lagna BTR" },
  { key: "nadi", label: "Navamsa counting · Amsha · Lagna nadiamsa" },
  { key: "nadiamsa", label: "Nadiamsa of all planets" },
];
const BODY_ORDER = ["Ascendant", "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

function shift(minutes: number | null) {
  if (minutes === null) return "—";
  const seconds = Math.round(Math.abs(minutes) * 60);
  return `${minutes < 0 ? "−" : "+"} ${Math.floor(seconds / 60)} min ${String(seconds % 60).padStart(2, "0")} s`;
}

function addTime(time: string, minutes: number) {
  const [h = 0, m = 0, s = 0] = time.split(":").map(Number);
  const total = ((Math.round((h * 3600 + m * 60 + s) + minutes * 60) % 86400) + 86400) % 86400;
  return [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60].map((part) => String(part).padStart(2, "0")).join(":");
}

export default function NadiBtrTab({ ascendant, planets, time, onAdjustSeconds, chartInput }: {
  chartInput?: EphemerisResponse["input"];
  ascendant: PlanetPosition;
  planets: PlanetPosition[];
  time: string;
  onAdjustSeconds?: (seconds: number) => void;
}) {
  const [visible, setVisible] = useState<Record<SectionKey, boolean>>({ kunda: true, nadi: true, nadiamsa: true });
  const [target, setTarget] = useState<KundaTarget>("asc");
  const [kunda, setKunda] = useState<KundaResult | null>(null);
  const [method, setMethod] = useState<NadiamsaMethod>("fixed-reverse");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("celestia-nadi-sections-v2");
      if (saved) setVisible((current) => ({ ...current, ...JSON.parse(saved) as Partial<Record<SectionKey, boolean>> }));
    } catch { /* storage unavailable */ }
  }, []);
  // A new chart invalidates the previous Kunda check; it only runs again on click.
  useEffect(() => setKunda(null), [ascendant.longitude, target]);
  const toggle = (key: SectionKey) => setVisible((current) => {
    const next = { ...current, [key]: !current[key] };
    try { window.localStorage.setItem("celestia-nadi-sections-v2", JSON.stringify(next)); } catch { /* storage unavailable */ }
    return next;
  });
  const moon = planets.find((planet) => planet.name === "Moon");
  const runKunda = () => setKunda(kundaRectification(ascendant.longitude, target === "moon" && moon ? moon.longitude : ascendant.longitude, ascendant.speed));
  const bodies = BODY_ORDER.map((name) => (name === "Ascendant" ? ascendant : planets.find((planet) => planet.name === name))).filter((body): body is PlanetPosition => Boolean(body));

  return (
    <section className="space-y-4 pt-4" aria-labelledby="nadi-btr-heading">
      <header className="rounded-xl border border-border bg-card p-4">
        <h2 id="nadi-btr-heading" className="text-base font-semibold">Nadi &amp; BTR</h2>
        <p className="mt-1 text-xs text-muted-foreground">Birth-time rectification and Nadi tools. Tick what you need — hidden sections are not calculated.</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs" role="group" aria-label="Visible sections">
          {SECTIONS.map((section) => <label key={section.key} className="inline-flex cursor-pointer items-center gap-1.5"><input type="checkbox" checked={visible[section.key]} onChange={() => toggle(section.key)} />{section.label}</label>)}
        </div>
      </header>

      {visible.kunda && (
        <section className="rounded-xl border border-border bg-card p-4" aria-labelledby="kunda-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h3 id="kunda-heading" className="text-sm font-semibold">Kunda Lagna (D81) — birth-time rectification</h3>
              <p className="text-xs text-muted-foreground">Kunda = Lagna × 81. Its nakshatra should fall in the trine group (same lord) of the target nakshatra. Correction = Kunda distance ÷ 81 of Lagna, converted to clock time with the Lagna&apos;s actual rising speed.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label className="flex items-center gap-1.5 text-muted-foreground">Target
                <select aria-label="Kunda target nakshatra" value={target} onChange={(event) => setTarget(event.target.value as KundaTarget)} className="h-8 rounded-md border border-input bg-card px-2 text-foreground">
                  <option value="asc">Natal Asc nakshatra</option>
                  <option value="moon">Moon nakshatra (classical)</option>
                </select>
              </label>
              <button type="button" onClick={runKunda} className="h-8 rounded-md bg-[#C05A3A] px-3 font-semibold text-white hover:bg-[#A9472A]">Check Kunda Lagna</button>
            </div>
          </div>
          {!kunda ? (
            <p className="mt-3 text-xs text-muted-foreground">Click <strong>Check Kunda Lagna</strong> to test this birth time ({time}).</p>
          ) : (
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              <dl className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-muted/40 p-2"><dt className="text-muted-foreground">Lagna</dt><dd className="font-semibold">{SIGNS[Math.floor(ascendant.longitude / 30)]} {formatDegreeMinutes(ascendant.longitude % 30)}</dd></div>
                <div className="rounded-lg bg-muted/40 p-2"><dt className="text-muted-foreground">Kunda (D81)</dt><dd className="font-semibold">{kunda.kundaSign} {formatDegreeMinutes(kunda.kunda % 30)} · {kunda.kundaNakshatra} ({kunda.kundaLord})</dd></div>
                <div className="rounded-lg bg-muted/40 p-2"><dt className="text-muted-foreground">Kunda trines</dt><dd className="font-semibold">{kunda.trines.map((trine) => trine.nakshatra).join(" · ")}</dd></div>
                <div className="rounded-lg bg-muted/40 p-2"><dt className="text-muted-foreground">Target group ({kunda.targetLord})</dt><dd className="font-semibold">{kunda.targetGroup.join(" · ")}</dd></div>
                <div className={`col-span-2 rounded-lg p-2 font-semibold ${kunda.matches ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300"}`}>
                  {kunda.matches ? "✓ Kunda matches the target trine group — this birth time passes the Kunda test." : "✗ Kunda is not in the target trine group — see the suggested times."}
                </div>
              </dl>
              {!kunda.matches && (
                <div className="space-y-2 text-xs">
                  {[{ label: "Earlier (usually nearest)", row: kunda.back }, { label: "Later", row: kunda.forward }].map(({ label, row }) => row && (
                    <div key={label} className="rounded-lg border border-border p-3">
                      <p className="font-semibold">{label}: {row.minutes === null ? "—" : addTime(time, row.minutes)} <span className="font-normal text-muted-foreground">({shift(row.minutes)})</span></p>
                      <p className="mt-1 text-muted-foreground">Kunda moves {formatDegreeMinutes(row.kundaArc)} → Lagna moves {(row.lagnaArc * 60).toFixed(2)}′ · Kunda then falls in <strong className="text-foreground">{row.lands}</strong></p>
                      {onAdjustSeconds && row.minutes !== null && (
                        <button type="button" onClick={() => onAdjustSeconds(Math.round(row.minutes! * 60))} className="mt-2 h-7 rounded-md border border-[#C05A3A]/50 px-2 font-semibold text-[#A9472A] hover:bg-[#FDF2EC]">Apply this time</button>
                      )}
                    </div>
                  ))}
                  <p className="text-[11px] text-muted-foreground">Times land just inside the boundary; verify with life events (Nadiamsa, D60, dashas) before accepting.</p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {visible.nadi && <NadiPanel ascendant={ascendant} planets={planets} time={time} chartInput={chartInput} />}

      {visible.nadiamsa && (
        <section className="rounded-xl border border-border bg-card p-4" aria-labelledby="nadiamsa-all-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h3 id="nadiamsa-all-heading" className="text-sm font-semibold">Nadiamsa (D150) of Lagna &amp; planets</h3>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">Counting method
              <select aria-label="Nadiamsa method for all planets" value={method} onChange={(event) => setMethod(event.target.value as NadiamsaMethod)} className="h-8 rounded-md border border-input bg-card px-2 text-foreground">
                {NADIAMSA_METHODS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-3 max-w-full overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="text-muted-foreground"><tr><th className="px-2 py-1.5">Body</th><th>Position</th><th>12′ part</th><th>Nadiamsa</th><th>Name</th><th>Span</th></tr></thead>
              <tbody>
                {bodies.map((body) => {
                  const nadi = nadiamsaOf(body.longitude, method);
                  return (
                    <tr key={body.name} className="border-t border-border">
                      <td className="px-2 py-1.5 font-medium">{body.name}</td>
                      <td>{SIGNS[nadi.sign]} {formatDegreeMinutes(nadi.degree)}</td>
                      <td>{nadi.part}</td>
                      <td className="font-semibold">{nadi.number}</td>
                      <td>{nadiamsaName(nadi.number)}</td>
                      <td>{formatDegreeMinutes((nadi.part - 1) * 0.2)} – {formatDegreeMinutes(nadi.part * 0.2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </section>
  );
}
