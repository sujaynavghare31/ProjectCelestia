"use client";

import { useEffect, useMemo, useState } from "react";
import type { EphemerisResponse } from "@/lib/kundali-types";
import { NADIAMSA_METHODS, SIGNS, formatDegreeMinutes, nadiamsaName, nadiamsaNeighbours, nadiamsaOf, type NadiamsaMethod } from "@/src/lib/nadi/navamsa";
import { noteKey, portalNadiReading, type NadiNotes } from "@/lib/astrology/nadi/readings";
import { PatelTimeline } from "@/components/dashboard-tabs/patel-timeline";

const STORE = "celestia-nadi-notes";
const METHOD_KEY = "celestia-nadiamsa-method";
const BODIES = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

function readLocal(): NadiNotes { try { return JSON.parse(window.localStorage.getItem(STORE) ?? "{}") as NadiNotes; } catch { return {}; } }

/** Prediction → Nadi: Chandra Kala Nadi nadiamsa of the Lagna (and planets) by the chosen counting sequence. */
export function NadiPrediction({ data }: { data: EphemerisResponse }) {
  const [method, setMethod] = useState<NadiamsaMethod>("fixed-reverse");
  const [notes, setNotes] = useState<NadiNotes>({});
  useEffect(() => {
    // Same storage format as the Nadi & BTR tab (JSON string), so both tabs share the chosen sequence.
    try { const m = JSON.parse(window.localStorage.getItem(METHOD_KEY) ?? "null") as string | null; if (m && NADIAMSA_METHODS.some((x) => x.id === m)) setMethod(m as NadiamsaMethod); } catch { /* ignore */ }
    const local = readLocal();
    setNotes(local);
    fetch("/api/nadi-readings").then((r) => r.json()).then((j: { notes: NadiNotes | null }) => { if (j.notes && Object.keys(j.notes).length) setNotes({ ...local, ...j.notes }); }).catch(() => undefined);
  }, []);
  const chooseMethod = (m: NadiamsaMethod) => { setMethod(m); try { window.localStorage.setItem(METHOD_KEY, JSON.stringify(m)); } catch { /* ignore */ } };

  const asc = data.ascendant;
  const lagna = nadiamsaOf(asc.longitude, method);
  const reading = portalNadiReading(lagna.sign, lagna.part);
  const mine = notes[noteKey(lagna.sign, lagna.number)];
  const neighbours = useMemo(() => nadiamsaNeighbours(asc.longitude, Math.abs(asc.speed || 0), method, 3), [asc.longitude, asc.speed, method]);
  const birthClock = (() => { const [h, m, s = "0"] = data.input.time.split(":"); return Number(h) * 3600 + Number(m) * 60 + Number(s); })();
  const clock = (shiftMin: number | null) => {
    if (shiftMin === null) return "—";
    const t = ((Math.round(birthClock + shiftMin * 60) % 86400) + 86400) % 86400;
    return `${String(Math.floor(t / 3600)).padStart(2, "0")}:${String(Math.floor((t % 3600) / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
  };
  const span = (sign: number, part: number) => `${SIGNS[sign]} ${formatDegreeMinutes((part - 1) * 0.2)} – ${formatDegreeMinutes(part * 0.2)}`;
  const planets = data.planets.filter((p) => BODIES.includes(p.name));

  return (
    <div className="space-y-4 text-xs">
      <header className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div>
          <h3 className="text-sm font-semibold">Nadi prediction (Chandra Kala Nadi nadiamsa)</h3>
          <p className="mt-1 text-muted-foreground">Each sign has 150 nadiamsas of 12′ (≈ 1 minute of birth time). The reading follows the Lagna&apos;s nadiamsa in the counting sequence you choose.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 font-medium">Counting sequence
            <select aria-label="Nadiamsa counting sequence" value={method} onChange={(e) => chooseMethod(e.target.value as NadiamsaMethod)} className="h-9 rounded-md border border-input bg-card px-2">
              {NADIAMSA_METHODS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </label>
        </div>
      </header>

      <section className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-sm font-semibold">Lagna nadiamsa: No. {lagna.number} · {nadiamsaName(lagna.number)}</h4>
          <span className="text-muted-foreground">{span(lagna.sign, lagna.part)} · Lagna {SIGNS[lagna.sign]} {formatDegreeMinutes(lagna.degree)} · D150 {reading.d150Name} ({reading.lord})</span>
        </div>
        {mine?.summary || mine?.note ? (
          <div className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50/60 p-3 dark:bg-emerald-950/20">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-800">Your Chandra Kala Nadi notes</p>
            {mine.summary && <p className="mt-1 text-[13px] leading-relaxed">{mine.summary}</p>}
            {mine.note && <p className="mt-1 text-muted-foreground">Book note: {mine.note}</p>}
          </div>
        ) : (
          null
        )}
        <div className="mt-3 rounded-lg border border-border bg-muted/40 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Portal interpretation (rule-based, not from the book)</p>
          <ul className="mt-1 space-y-1 text-[13px] leading-relaxed">
            <li><strong>Personality:</strong> {reading.personality}</li>
            <li><strong>Career:</strong> {reading.career}</li>
            <li><strong>Marriage &amp; family:</strong> {reading.marriage}</li>
            <li><strong>Health focus:</strong> {reading.health}</li>
          </ul>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h4 className="mb-2 text-sm font-semibold">Neighbouring nadiamsas (birth-time rectification)</h4>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Step</th><th>No.</th><th>Name</th><th>Birth time for it</th><th>Reading</th></tr></thead>
            <tbody className="divide-y divide-border">{neighbours.map((n) => {
              const note = n.number ? notes[noteKey(lagna.sign, n.number)] : undefined;
              const pr = n.part ? portalNadiReading(lagna.sign, n.part) : null;
              return (
                <tr key={n.step} className={n.step === 0 ? "bg-amber-50/60 font-semibold dark:bg-amber-950/20" : ""}>
                  <td className="py-1.5">{n.step > 0 ? `+${n.step}` : n.step}</td><td>{n.number ?? "—"}</td><td>{n.name || "—"}</td><td className="font-mono">{clock(n.minutesShift)}</td>
                  <td className="max-w-[420px]">{note?.summary ?? note?.note ?? (pr ? <span className="text-muted-foreground">Portal: {pr.d150Name} nadiamsa ({pr.lord}) — {pr.career}</span> : "—")}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">Check past events against each candidate; the one that matches gives the rectified birth time.</p>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h4 className="mb-2 text-sm font-semibold">Planet positions in nadiamsa</h4>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Planet</th><th>Position</th><th>No.</th><th>Nadiamsa</th><th>D150 sign (lord)</th><th>Indication</th></tr></thead>
            <tbody className="divide-y divide-border">{planets.map((p) => {
              const n = nadiamsaOf(p.longitude, method);
              const r = portalNadiReading(n.sign, n.part);
              const note = notes[noteKey(n.sign, n.number)];
              return (
                <tr key={p.name}>
                  <td className="py-1.5 font-semibold">{p.name}{p.motion === "R" && p.name !== "Rahu" && p.name !== "Ketu" ? " (R)" : ""}</td>
                  <td>{SIGNS[n.sign]} {formatDegreeMinutes(n.degree)}</td><td>{n.number}</td><td>{nadiamsaName(n.number)}</td><td>{r.d150Name} ({r.lord})</td>
                  <td className="max-w-[380px] text-muted-foreground">{note?.summary ?? `${p.name} works through ${r.d150Name} themes — ${r.career.split(";")[0].toLowerCase()}`}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      </section>

      <PatelTimeline data={data} />

      <aside role="note" className="rounded-xl border border-amber-300/70 bg-amber-50/70 p-3 text-[11px] leading-relaxed text-stone-700 dark:bg-amber-950/20 dark:text-stone-300">
        <strong>About these readings.</strong> Nadi readings depend on a birth time accurate to the minute; a one-minute error can change the nadiamsa.
        The grey &quot;portal interpretation&quot; is generated from the Lagna sign and the nadiamsa&apos;s D150 sign and lord — it is not a Chandra Kala Nadi reading.
        Counting sequences differ between editions and commentators; compare the sequences against known life events before relying on one.
      </aside>
    </div>
  );
}
