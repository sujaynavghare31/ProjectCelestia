"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { EphemerisResponse } from "@/lib/kundali-types";
import { calculateUpagrahas } from "@/src/lib/jaimini/useUpagrahas";
import { PATEL_METHODS, patelCalc, patelTimeline, type PatelBody, type PatelEvent } from "@/src/lib/nadi/patelEventful";

const fmt = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

const SHOWN_KEY = "celestia-navamsa-timeline-shown";
const readShown = () => { try { return window.localStorage.getItem(SHOWN_KEY) === "1"; } catch { return false; } };
const writeShown = (v: boolean) => { try { window.localStorage.setItem(SHOWN_KEY, v ? "1" : "0"); } catch { /* storage unavailable */ } };

/** Prediction → Nadi: navamsa eventful years. Nothing is calculated until "Show timeline" is pressed;
 *  once shown, the timeline stays open and recalculates automatically when the birth details change. */
export function PatelTimeline({ data }: { data: EphemerisResponse }) {
  const [events, setEvents] = useState<PatelEvent[] | null>(null);
  const [withGulika, setWithGulika] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [strongOnly, setStrongOnly] = useState(false);

  const [shown, setShown] = useState(false);
  const run = useRef(0);
  const calculate = useCallback(async () => {
    const id = ++run.current;
    setBusy(true); setError(null);
    try {
      const lons: Partial<Record<PatelBody, number>> = { Lagna: data.ascendant.longitude };
      for (const p of data.planets) if (["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"].includes(p.name)) lons[p.name as PatelBody] = p.longitude;
      if (withGulika) {
        const g = (await calculateUpagrahas(data)).find((r) => r.name === "Gulika");
        if (g) lons.Gulika = g.longitude;
      }
      if (id === run.current) setEvents(patelTimeline(patelCalc(lons, data.input.date), data.input.date));
    } catch (e) {
      if (id === run.current) setError(e instanceof Error ? e.message : "Timeline could not be calculated.");
    } finally {
      if (id === run.current) setBusy(false);
    }
  }, [data, withGulika]);
  useEffect(() => { if (readShown()) setShown(true); }, []);
  // Recalculate whenever the timeline is open and the birth details (or the Gulika option) change.
  useEffect(() => { if (shown) void calculate(); }, [shown, calculate]);
  const toggle = () => { const next = !shown; setShown(next); writeShown(next); if (!next) setEvents(null); };

  const rows = events?.filter((e) => !strongOnly || e.hits > 1) ?? [];
  return (
    <section className="rounded-xl border border-border bg-card p-4" aria-label="Navamsa eventful years">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold">Eventful years from the Navamsa</h4>
          <p className="text-[11px] text-muted-foreground">One navamsa (3°20′) = one year of life. Five counting methods; years hit by several methods are the strongest.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1"><input type="checkbox" checked={withGulika} onChange={(e) => setWithGulika(e.target.checked)} /> Include Gulika</label>
          {events && <label className="flex items-center gap-1"><input type="checkbox" checked={strongOnly} onChange={(e) => setStrongOnly(e.target.checked)} /> Only years with 2+ hits</label>}
          <button type="button" onClick={toggle} disabled={busy && !shown} className="rounded-lg bg-primary px-3 py-1.5 font-semibold text-primary-foreground disabled:opacity-60">
            {shown ? (busy ? "Updating…" : "Hide timeline") : "Show timeline"}
          </button>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-destructive">{error}</p>}
      {shown && events && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Year</th><th>Age</th><th>From</th><th>To</th><th>Body</th><th>Method</th><th>Expected</th><th>Hits</th></tr></thead>
            <tbody className="divide-y divide-border">
              {rows.map((e, i) => (
                <tr key={`${e.method}-${e.body}-${i}`} className={e.hits > 1 ? "font-medium" : ""}>
                  <td className="py-1.5 font-semibold">{e.year}</td><td>{e.age}</td><td>{fmt(e.from)}</td><td>{fmt(e.to)}</td>
                  <td>{e.body}</td>
                  <td title={PATEL_METHODS[e.method].source}>{PATEL_METHODS[e.method].label}{e.exact ? <span className="block text-[10px] text-muted-foreground">exact ≈ {fmt(e.exact)}</span> : null}</td>
                  <td><span className={`rounded px-1.5 py-0.5 ${e.expected === "Good events" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200" : e.expected === "Difficult events" ? "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200" : "bg-muted"}`}>{e.expected}</span></td>
                  <td>{e.hits > 1 ? <strong>{e.hits}</strong> : e.hits}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-muted-foreground">
            M1 Hora Sara · M2 Prasna Marga · M3 from 0° Aries (gives an approximate date) · M4 Sanketa Nidhi (109 = body is its own navamsa lord) · M5 counted to the Moon.
            Very sensitive to birth time: one Lagna navamsa ≈ 13 minutes of clock time = one year. Confirm the years with the running dasha and transits.
          </p>
        </div>
      )}
    </section>
  );
}
