"use client";

import { useEffect, useMemo, useState } from "react";
import { TOPIC_AGE_WINDOW, topicNarrative, type AgeBlock, type Period } from "@/lib/astrology/prediction/narrative";
import type { EphemerisResponse } from "@/lib/kundali-types";
import MedicalTab from "@/components/dashboard-tabs/medical-tab";
import { LegalDisclaimer } from "@/components/ui/legal-disclaimer";
import { FixedStarPrediction } from "@/components/dashboard-tabs/fixed-stars";
import { NadiPrediction } from "@/components/dashboard-tabs/nadi-prediction";
import { vitalityJudgement } from "@/lib/astrology/prediction/hyleg";
import { quadrantAnalysis } from "@/lib/astrology/prediction/quadrants";
import { possibility } from "@/lib/astrology/prediction/possibility";
import {
  BODY_PART, analyseTopic, midpoint, norm, signOf,
  type PredictionTopic,
} from "@/lib/astrology/prediction/engine";

type Sub = "medical" | PredictionTopic | "longevity" | "stars" | "nadi" | "quadrant";
const SUBS: Array<[Sub, string]> = [
  ["medical", "Medical"], ["profession", "Profession (vocation)"], ["education", "Education"], ["health", "Health report"],
  ["marriage", "Marriage"], ["children", "Children"], ["quadrant", "Quadrant–Hemisphere"], ["longevity", "Vitality"], ["stars", "Fixed stars"], ["nadi", "Nadi"],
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
      <p role="note" className="rounded-lg border border-amber-300/80 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
        Disclaimer: this is not a final judgement. It is generated from the horoscope only — please contact your astrologer before drawing any conclusion.
      </p>
      {sub === "medical" && <MedicalTab {...props} />}
      {data && sub === "quadrant" && <QuadrantReport data={data} />}
      {data && sub === "stars" && <FixedStarPrediction data={data} />}
      {data && sub === "nadi" && <NadiPrediction data={data} />}
      {data && sub !== "medical" && sub !== "longevity" && sub !== "stars" && sub !== "nadi" && sub !== "quadrant" && <TopicReport key={sub} topic={sub} data={data} transitData={props.transitData} />}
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
      {(topic === "marriage" || topic === "children") && <PossibilityCard topic={topic} data={data} />}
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

const sortedCusps = (data: EphemerisResponse) => (data.houseCusps.length === 12 ? [...data.houseCusps].sort((x, y) => x.house - y.house).map((c) => c.longitude) : []);
const LEVEL_TONE: Record<string, string> = {
  long: "border-emerald-300 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100",
  strong: "border-emerald-300 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100",
  good: "border-sky-300 bg-sky-50 text-sky-900 dark:bg-sky-950/30 dark:text-sky-100",
};
const toneOf = (level: string) => LEVEL_TONE[level] ?? "border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-100";

function PossibilityCard({ topic, data }: { topic: "marriage" | "children"; data: EphemerisResponse }) {
  const r = useMemo(() => possibility(topic, data.planets.map((p) => ({ name: p.name, longitude: p.longitude })), data.ascendant.longitude, sortedCusps(data)), [topic, data]);
  return (
    <section className="space-y-2 rounded-xl border border-border bg-card p-4" aria-label={`${topic} possibility`}>
      <h4 className="text-sm font-semibold">{topic === "marriage" ? "Possibility of marriage and married life" : "Possibility of children"}</h4>
      <p className={`rounded-lg border p-2 text-sm font-semibold ${toneOf(r.level)}`}>{r.headline}</p>
      <ul className="list-disc space-y-0.5 pl-4">{r.lines.map((l) => <li key={l}>{l}</li>)}</ul>
      {r.life && <>
        <p className="pt-1 text-sm font-semibold">{r.life.headline}</p>
        <ul className="list-disc space-y-0.5 pl-4">{r.life.lines.map((l) => <li key={l}>{l}</li>)}</ul>
      </>}
    </section>
  );
}

function QuadrantReport({ data }: { data: EphemerisResponse }) {
  const r = useMemo(() => quadrantAnalysis(data.planets.map((p) => ({ name: p.name, longitude: p.longitude })), data.ascendant.longitude, sortedCusps(data)), [data]);
  const cell = (title: string, names: string[]) => (
    <div className="rounded-lg border border-border p-2"><p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{title} · {names.length}</p><p className="mt-0.5 min-h-4">{names.join(", ") || "—"}</p></div>
  );
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4 text-xs" aria-label="Quadrant and hemisphere judgement">
      <h3 className="text-sm font-semibold">Quadrant & hemisphere judgement of the birth chart</h3>
      <div className="grid gap-2 sm:grid-cols-2">
        {cell("Quadrant IV · houses 10–12", r.quadrants[3])}{cell("Quadrant III · houses 7–9", r.quadrants[2])}
        {cell("Quadrant I · houses 1–3", r.quadrants[0])}{cell("Quadrant II · houses 4–6", r.quadrants[1])}
      </div>
      <div className="grid gap-2 sm:grid-cols-4">
        {cell("Eastern (self)", r.east)}{cell("Western (others)", r.west)}{cell("Southern (above horizon)", r.south)}{cell("Northern (below horizon)", r.north)}
      </div>
      <h4 className="pt-1 text-sm font-semibold">Judgement</h4>
      <ul className="list-disc space-y-1 pl-4 text-[13px] leading-relaxed">{r.judgement.map((l) => <li key={l}>{l}</li>)}</ul>
      <p className="text-[11px] text-muted-foreground">Houses from the chart&apos;s {data.houseCuspSystem || "house"} cusps; Sun to Pluto are counted (nodes excluded).</p>
    </section>
  );
}

function LongevityReport({ data }: { data: EphemerisResponse }) {
  const shift = data.input.zodiacMode === "tropical" ? 0 : data.ayanamsa.degrees;
  const r = useMemo(() => {
    const cusps = sortedCusps(data);
    return cusps.length === 12 ? vitalityJudgement(data.planets, data.ascendant.longitude, cusps, { tropicalShift: shift }) : null;
  }, [data, shift]);
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4 text-xs" aria-label="Vitality judgement">
      <h3 className="text-sm font-semibold">Vitality — overall judgement from the horoscope</h3>
      {r ? <p className={`rounded-lg border p-3 text-base font-semibold ${toneOf(r.level === "strong" ? "long" : r.level === "good" ? "good" : "care")}`}>{r.verdict}</p>
        : <p className="text-muted-foreground">House cusps are needed for this judgement.</p>}
      <p role="note" className="rounded-lg border border-amber-300 bg-amber-50 p-2 font-medium text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">This judgement comes from the horoscope only and is not final. Please contact your astrologer before drawing any conclusion.</p>
      <p className="text-[11px] text-muted-foreground">A symbolic indication of vitality only. It never forecasts an age or date of death, and none is made here.</p>
    </section>
  );
}
