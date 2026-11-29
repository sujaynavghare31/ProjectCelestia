"use client";

import { useEffect, useMemo, useState } from "react";
import { TOPIC_AGE_WINDOW, topicNarrative, type AgeBlock, type Period } from "@/lib/astrology/prediction/narrative";
import type { EphemerisResponse } from "@/lib/kundali-types";
import MedicalTab from "@/components/dashboard-tabs/medical-tab";
import { LegalDisclaimer } from "@/components/ui/legal-disclaimer";
import { FixedStarPrediction } from "@/components/dashboard-tabs/fixed-stars";
import { NadiPrediction } from "@/components/dashboard-tabs/nadi-prediction";
import { useSpecialLagnas } from "@/src/lib/jaimini/useUpagrahas";
import {
  BODY_PART, SIGNS, analyseTopic, jaiminiLongevity, midpoint, signOf,
  type PredictionTopic,
} from "@/lib/astrology/prediction/engine";

type Sub = "medical" | PredictionTopic | "longevity" | "stars" | "nadi";
const SUBS: Array<[Sub, string]> = [
  ["medical", "Medical"], ["profession", "Profession (vocation)"], ["education", "Education"], ["health", "Health report"],
  ["marriage", "Marriage"], ["children", "Children"], ["longevity", "Longevity"], ["stars", "Fixed stars"], ["nadi", "Nadi"],
];
type TransitWindow = { planet: string; target: string; aspect: number; start: string; end: string; exact: string; minOrb: number };

export default function PredictionTab(props: { data: EphemerisResponse | null; transitData: EphemerisResponse | null; chartMode: "transit" | "birth"; transitLoading: boolean; transitError: string | null }) {
  const [sub, setSub] = useState<Sub>("profession");
  const { data } = props;
  return (
    <section className="space-y-4" aria-label="Prediction">
      <div role="tablist" aria-label="Prediction topics" className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1 shadow-sm">
        {SUBS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={sub === id} onClick={() => setSub(id)} className={`rounded-lg px-3 py-2 text-xs ${sub === id ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}>{label}</button>)}
      </div>
      {sub === "medical" && <MedicalTab {...props} />}
      {data && sub === "stars" && <FixedStarPrediction data={data} />}
      {data && sub === "nadi" && <NadiPrediction data={data} />}
      {data && sub !== "medical" && sub !== "longevity" && sub !== "stars" && sub !== "nadi" && <TopicReport key={sub} topic={sub} data={data} transitData={props.transitData} />}
      {data && sub === "longevity" && <LongevityReport data={data} />}
      {!data && sub !== "medical" && <p className="text-sm text-muted-foreground">Calculate a chart first.</p>}
      <LegalDisclaimer topic={sub === "longevity" ? "longevity" : sub === "medical" || sub === "health" ? "health" : "general"} />
    </section>
  );
}

function TopicReport({ topic, data, transitData }: { topic: PredictionTopic; data: EphemerisResponse; transitData: EphemerisResponse | null }) {
  const [already, setAlready] = useState(false);
  const [slow, setSlow] = useState<{ loading: boolean; windows: TransitWindow[] | null; error: string | null }>({ loading: true, windows: null, error: null });
  const cusps = data.houseCusps.length === 12 ? [...data.houseCusps].sort((x, y) => x.house - y.house).map((c) => c.longitude) : [];
  const planets = data.planets.map((p) => ({ name: p.name, longitude: p.longitude, speed: p.speed }));
  const birthMs = Date.parse(`${data.input.date}T${data.input.time.length === 5 ? `${data.input.time}:00` : data.input.time}Z`);
  const a = useMemo(() => analyseTopic(topic, planets, data.ascendant.longitude, data.mc.longitude, cusps),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topic, data]);
  const upagrahaGulika = data.points.find((p) => p.name === "Gulika")?.longitude;
  const signature = JSON.stringify([topic, data.input.date, data.input.time, data.input.lat, data.input.lng, data.input.ayanamsa, data.input.zodiacMode]);
  useEffect(() => {
    let live = true;
    const resolve = (t: string) => (t.includes("/") ? midpoint(a.points.get(t.split("/")[0]) ?? 0, a.points.get(t.split("/")[1]) ?? 0) : a.points.get(t));
    const targets = [...new Set(a.transitTargets)].map((label) => ({ label, longitude: resolve(label) })).filter((t): t is { label: string; longitude: number } => t.longitude !== undefined);
    setSlow({ loading: true, windows: null, error: null });
    // Transit windows only for the upcoming part of the topic's age window.
    const birthYear = Number(data.input.date.slice(0, 4));
    const [ageFrom, ageTo] = TOPIC_AGE_WINDOW[topic];
    const fromYear = Math.max(new Date().getFullYear(), birthYear + ageFrom);
    const years = Math.min(40, birthYear + ageTo - fromYear);
    if (years < 1) { setSlow({ loading: false, windows: [], error: null }); return () => { live = false; }; }
    fetch("/api/prediction-transits", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ targets, fromYear, years, zodiacMode: data.input.zodiacMode === "tropical" ? "tropical" : "sidereal", ayanamsa: data.input.ayanamsa, customAyanamsaDegrees: data.input.customAyanamsaDegrees }) })
      .then(async (r) => { const j = await r.json() as { windows?: TransitWindow[]; error?: string }; if (!r.ok || !j.windows) throw new Error(j.error ?? "Timing unavailable"); return j.windows; })
      .then((w) => { if (live) setSlow({ loading: false, windows: w, error: null }); })
      .catch((e: unknown) => { if (live) setSlow({ loading: false, windows: [], error: e instanceof Error ? e.message : "Timing unavailable" }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  const n = useMemo(() => topicNarrative({
    topic, planets, ascendant: data.ascendant.longitude, mc: data.mc.longitude, cusps, birthMs, nowMs: Date.now(),
    female: data.input.gender === "female", transitNow: transitData?.planets, slow: (slow.windows ?? []).filter((w) => topic === "health" ? w.planet === "Saturn" : true), gulika: upagrahaGulika, alreadyHas: already,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [topic, data, transitData, slow.windows, already, upagrahaGulika]);
  const title = topic === "profession" ? "Profession & vocation" : topic === "education" ? "Education" : topic === "health" ? "Health report" : topic === "marriage" ? "Marriage" : "Children";
  const fmt = (ms: number) => new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(new Date(ms));
  const toneClass = (t: string) => t === "favourable" ? "border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/20" : t === "challenging" ? "border-rose-300 bg-rose-50/60 dark:border-rose-800 dark:bg-rose-950/20" : "border-amber-300 bg-amber-50/60 dark:border-amber-800 dark:bg-amber-950/20";
  const toneLabel = (t: string) => t === "favourable" ? "Favourable" : t === "challenging" ? (topic === "health" ? "Take care" : "Needs patience") : "Eventful";
  const card = (p: Period) => (
    <li key={`${p.start}-${p.headline}-${p.source}`} className={`rounded-lg border p-2.5 ${toneClass(p.tone)} ${n.mostLikely === p ? "ring-2 ring-emerald-500" : ""}`}>
      {n.mostLikely === p && <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">Most likely next period</p>}
      <p className="flex flex-wrap items-baseline justify-between gap-2"><strong>{fmt(p.start)} – {fmt(p.end)} <span className="font-normal text-muted-foreground">· age {p.ageFrom}{p.ageTo !== p.ageFrom ? `–${p.ageTo}` : ""}</span></strong><span className="text-[10px] font-semibold uppercase tracking-wider">{toneLabel(p.tone)}</span></p>
      <p className="mt-0.5 font-medium">{p.title ?? `${p.headline}.`}</p>
      {p.title && p.title !== p.headline && topic !== "profession" && topic !== "education" && <p className="mt-0.5">{p.headline}.</p>}
      {p.suggestion && <p className="mt-0.5 text-[11px]">Suggestion: {p.suggestion}</p>}
      {p.themes.length > 0 && <p className="mt-0.5 text-[11px] text-muted-foreground">Areas involved: {p.themes.slice(0, 3).join(", ")}</p>}
    </li>
  );
  const list = (rows: Period[], empty: string) => rows.length ? <ol className="space-y-2">{rows.map(card)}</ol> : <p className="text-muted-foreground">{empty}</p>;
  const blockList = (blocks: AgeBlock[], empty: string) => blocks.length ? (
    <div className="space-y-3">{blocks.map((b) => <div key={b.label}><p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{b.label}</p><ol className="space-y-2">{b.periods.map(card)}</ol></div>)}</div>
  ) : <p className="text-muted-foreground">{empty}</p>;
  return (
    <div className="space-y-4 text-xs">
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-4">
        <h3 className="text-sm font-semibold">{title}</h3>
        {(topic === "marriage" || topic === "children") && <label className="flex items-center gap-1.5"><input type="checkbox" checked={already} onChange={(e) => setAlready(e.target.checked)} />{topic === "marriage" ? "Already married" : "Already have children"}</label>}
      </header>
      <section className="rounded-xl border border-border bg-card p-4">
        <h4 className="mb-2 text-sm font-semibold">Summary</h4>
        <p className="mb-2 text-[11px] text-muted-foreground">{n.windowNote}</p>
        {n.jobBusiness && (
          <div className="mb-3">
            <div className="flex h-5 overflow-hidden rounded-full text-[10px] font-semibold text-white" role="img" aria-label={`Job ${n.jobBusiness.job} percent, business ${n.jobBusiness.business} percent`}>
              <span className="flex items-center justify-center bg-sky-600" style={{ width: `${n.jobBusiness.job}%` }}>{n.jobBusiness.job >= 15 ? `Job ${n.jobBusiness.job}%` : ""}</span>
              <span className="flex items-center justify-center bg-amber-600" style={{ width: `${n.jobBusiness.business}%` }}>{n.jobBusiness.business >= 15 ? `Business ${n.jobBusiness.business}%` : ""}</span>
            </div>
            <ul className="mt-1 list-disc pl-4 text-[11px] text-muted-foreground">{n.jobBusiness.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          </div>
        )}
        <ul className="list-disc space-y-1 pl-4 text-[13px] leading-relaxed">{n.summary.map((line) => <li key={line}>{line}</li>)}</ul>
        {n.promise.length > 0 && <><h5 className="mb-1 mt-3 font-semibold">What the chart shows</h5><ul className="list-disc space-y-0.5 pl-4">{n.promise.map((line) => <li key={line}>{line}</li>)}</ul></>}
        {topic === "health" && Array.isArray(n.extra?.diseases) && (n.extra!.diseases as Array<{ disease: string; match: number; reference?: { signs: string; houses: string } }>).length > 0 && (
          <div className="mt-3 overflow-x-auto"><table className="w-full text-left"><thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Tendency</th><th>Strength</th></tr></thead>
            <tbody className="divide-y divide-border">{(n.extra!.diseases as Array<{ disease: string; match: number }>).map((d) => <tr key={d.disease}><td className="py-1.5">{d.disease}</td><td><span className="whitespace-nowrap"><span className="inline-block h-1.5 rounded-full bg-rose-400 align-middle" style={{ width: `${Math.round(d.match * 50)}px` }} /> {d.match >= 0.6 ? "marked" : "moderate"}</span></td></tr>)}</tbody></table></div>
        )}
      </section>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-border bg-card p-4"><h4 className="mb-2 text-sm font-semibold">Past (to verify)</h4>{blockList(n.pastBlocks, "No past period in this age window.")}<p className="mt-2 text-[10px] text-muted-foreground">If these match your life, the birth time is reliable and future dates will be accurate.</p></section>
        <section className="rounded-xl border border-border bg-card p-4"><h4 className="mb-2 text-sm font-semibold">Current</h4>{slow.loading ? <p className="text-muted-foreground">Working out timing…</p> : list(n.current, "No strong influence on this area right now — a steady phase.")}</section>
        <section className="rounded-xl border border-border bg-card p-4"><h4 className="mb-2 text-sm font-semibold">Upcoming</h4>{slow.loading ? <p className="text-muted-foreground">Working out timing…</p> : blockList(n.upcomingBlocks, "No strong period left in this age window.")}{slow.error && <p className="mt-1 text-[10px] text-muted-foreground">Some timing could not be loaded: {slow.error}</p>}</section>
      </div>
      <section className="rounded-xl border border-border bg-card p-4"><h4 className="mb-2 text-sm font-semibold">Suggestions</h4><ul className="list-disc space-y-1 pl-4">{n.suggestions.map((line) => <li key={line}>{line}</li>)}</ul></section>
    </div>
  );
}

function LongevityReport({ data }: { data: EphemerisResponse }) {
  const special = useSpecialLagnas(data);
  const hl = special.rows.find((r) => r.key === "HL")?.longitude;
  const sign = (name: string) => signOf(data.planets.find((p) => p.name === name)?.longitude ?? 0);
  const result = hl === undefined ? null : jaiminiLongevity({ lagnaSign: data.ascendant.sign, moonSign: sign("Moon"), saturnSign: sign("Saturn"), horaLagnaSign: signOf(hl), planetSign: sign });
  const asc = data.ascendant.sign;
  const benefKendra = data.planets.filter((p) => ["Jupiter", "Venus", "Mercury"].includes(p.name) && [1, 4, 7, 10].includes(((p.sign - asc + 12) % 12) + 1)).map((p) => p.name);
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4 text-xs">
      <h3 className="text-sm font-semibold">Longevity (Ayur) — classical category</h3>
      {special.loading && <p className="text-muted-foreground">Calculating Hora Lagna…</p>}
      {special.error && <p role="alert" className="text-destructive">{special.error}</p>}
      {result && (
        <>
          <table className="w-full text-left"><thead className="text-[10px] uppercase text-muted-foreground"><tr><th className="py-1">Pair (Jaimini)</th><th>Signs</th><th>Indication</th></tr></thead>
            <tbody className="divide-y divide-border">{result.pairs.map((p) => <tr key={p.label}><td className="py-1.5">{p.label}</td><td>{p.signs.map((s) => SIGNS[s]).join(" + ")}</td><td className="font-semibold">{p.result}</td></tr>)}</tbody></table>
          <p className="text-sm">Overall: <strong>{result.final}</strong> <span className="text-xs text-muted-foreground">({result.rule})</span></p>
          <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
            <li>Movable + movable or fixed + dual → long; movable + fixed or dual + dual → middle; movable + dual or fixed + fixed → short (Jaimini Sutras 2.1).</li>
            <li>Classical texts then adjust the category (kakshya vriddhi / hrasa) for benefics or malefics in kendras, Saturn as Atmakaraka, etc. {benefKendra.length ? `Benefics in kendras here (${benefKendra.join(", ")}) are traditionally protective.` : ""}</li>
            <li>The category is a traditional, symbolic grouping. It is never a forecast of age or date of death, and this site makes no such forecast.</li>
          </ul>
          <p className="text-[11px] text-muted-foreground">Health areas to look after: {BODY_PART[asc]} (Ascendant), {BODY_PART[(asc + 5) % 12]} (6th sign), {BODY_PART[(asc + 7) % 12]} (8th sign).</p>
        </>
      )}
    </section>
  );
}
