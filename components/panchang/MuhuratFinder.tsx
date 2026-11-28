"use client";

import { useMemo, useState } from "react";
import { useKundaliStore } from "@/lib/kundali-store";
import { fetchEphemeris } from "@/lib/astrology/ephemeris-client";
import { GEM_PLANETS, MUHURAT_ACTIVITIES } from "@/lib/astrology/muhurat/rules";

type Window = { start: string; end: string; score: number; ok: boolean; good: string[]; bad: string[]; lagna: string };
type Result = { windows: Window[]; nearMisses: Window[]; evaluatedSlots: number };

function today(timezone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export default function MuhuratFinder() {
  const profile = useKundaliStore((state) => state.profile);
  const [activity, setActivity] = useState("marriage");
  const [system, setSystem] = useState<"vedic" | "western">("vedic");
  const [from, setFrom] = useState(() => today(profile.timezone || "Asia/Kolkata"));
  const [days, setDays] = useState(30);
  const [gemPlanet, setGemPlanet] = useState("Jupiter");
  const [direction, setDirection] = useState("east");
  const [useBirthMoon, setUseBirthMoon] = useState(true);
  const [state, setState] = useState<{ loading: boolean; error: string | null; result: Result | null }>({ loading: false, error: null, result: null });
  const groups = useMemo(() => [...new Set(MUHURAT_ACTIVITIES.map((a) => a.group))], []);
  const chosen = MUHURAT_ACTIVITIES.find((a) => a.key === activity)!;
  const tz = profile.timezone || "Asia/Kolkata";
  const fmt = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
  const fmtTime = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));

  const search = async () => {
    setState({ loading: true, error: null, result: null });
    try {
      let natalMoonLongitude: number | undefined;
      if (useBirthMoon && system === "vedic" && profile.date && profile.time) {
        const natal = await fetchEphemeris({ date: profile.date, time: profile.time.length === 5 ? `${profile.time}:00` : profile.time, lat: profile.lat, lng: profile.lng, timezone: profile.timezone, ayanamsa: "lahiri", zodiacMode: "sidereal", nodeType: "true", customAyanamsaDegrees: 0, dashaSeed: "moon" });
        natalMoonLongitude = natal.planets.find((planet) => planet.name === "Moon")?.longitude;
      }
      const response = await fetch("/api/muhurat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activity, from, days, lat: profile.lat, lng: profile.lng, timezone: tz, system, gemPlanet: activity === "gemstone" ? gemPlanet : undefined, direction: activity === "travel" ? direction : undefined, natalMoonLongitude }),
      });
      const json = await response.json() as Result & { error?: string };
      if (!response.ok) throw new Error(json.error ?? "Muhurat search failed.");
      setState({ loading: false, error: null, result: json });
    } catch (error) {
      setState({ loading: false, error: error instanceof Error ? error.message : "Muhurat search failed.", result: null });
    }
  };

  const list = (rows: Window[]) => (
    <div className="divide-y divide-border rounded-xl border border-border bg-card">
      {rows.map((w) => (
        <div key={w.start} className="grid gap-2 p-3 text-xs md:grid-cols-[220px_80px_1fr]">
          <div><p className="font-semibold">{fmt(w.start)} – {fmtTime(w.end)}</p><p className="text-muted-foreground">Lagna {w.lagna}</p></div>
          <div><span className={`inline-block rounded-full px-2 py-0.5 font-semibold ${w.score >= 80 ? "bg-emerald-100 text-emerald-800" : w.score >= 60 ? "bg-amber-100 text-amber-800" : "bg-muted"}`}>{w.score}</span></div>
          <div className="flex flex-wrap gap-1">
            {w.good.map((g) => <span key={g} className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-800">✓ {g}</span>)}
            {w.bad.map((b) => <span key={b} className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-800">✗ {b}</span>)}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <section className="space-y-4" aria-labelledby="muhurat-heading">
      <header className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="muhurat-heading" className="text-base font-semibold">Muhurat finder</h2>
            <p className="text-xs text-muted-foreground">Place: {profile.city || `${profile.lat.toFixed(2)}, ${profile.lng.toFixed(2)}`} ({tz}) — taken from the Kundali birth details.</p>
          </div>
          <div role="group" aria-label="Rules" className="inline-flex rounded-lg border border-border p-0.5 text-xs">
            <button type="button" aria-pressed={system === "vedic"} onClick={() => setSystem("vedic")} className={`rounded-md px-3 py-1.5 ${system === "vedic" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>Indian (Vedic)</button>
            <button type="button" aria-pressed={system === "western"} onClick={() => setSystem("western")} className={`rounded-md px-3 py-1.5 ${system === "western" ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>Western (electional)</button>
          </div>
        </div>
        <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
          <label className="grid gap-1 font-medium">Activity
            <select value={activity} onChange={(e) => setActivity(e.target.value)} className="h-9 rounded-md border border-input bg-card px-2">
              {groups.map((g) => <optgroup key={g} label={g}>{MUHURAT_ACTIVITIES.filter((a) => a.group === g).map((a) => <option key={a.key} value={a.key}>{a.label}</option>)}</optgroup>)}
            </select>
          </label>
          {activity === "gemstone" && (
            <label className="grid gap-1 font-medium">Gem / planet
              <select value={gemPlanet} onChange={(e) => setGemPlanet(e.target.value)} className="h-9 rounded-md border border-input bg-card px-2">{GEM_PLANETS.map((g) => <option key={g.key} value={g.key}>{g.gem} · {g.key}</option>)}</select>
            </label>
          )}
          {activity === "travel" && (
            <label className="grid gap-1 font-medium">Direction of travel
              <select value={direction} onChange={(e) => setDirection(e.target.value)} className="h-9 rounded-md border border-input bg-card px-2">{["east", "west", "north", "south"].map((d) => <option key={d} value={d}>{d[0].toUpperCase() + d.slice(1)}</option>)}</select>
            </label>
          )}
          <label className="grid gap-1 font-medium">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 rounded-md border border-input bg-card px-2" /></label>
          <label className="grid gap-1 font-medium">Search
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="h-9 rounded-md border border-input bg-card px-2">{[7, 15, 30, 45].map((d) => <option key={d} value={d}>{d} days</option>)}</select>
          </label>
          <div className="flex items-end gap-3">
            {system === "vedic" && <label className="flex items-center gap-1.5"><input type="checkbox" checked={useBirthMoon} onChange={(e) => setUseBirthMoon(e.target.checked)} />Tara &amp; Chandra bala from my birth Moon</label>}
            <button type="button" onClick={() => void search()} disabled={state.loading} className="h-9 rounded-md bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-60">{state.loading ? "Searching…" : "Find muhurat"}</button>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          {system === "vedic"
            ? "Checks tithi (no Rikta / Amavasya), weekday, nakshatra, yoga (no Vyatipata, Vaidhriti …), Bhadra, Rahu Kalam, Yamaganda, Gulika, Dur Muhurtam, lagna type, Shukla paksha, Abhijit, Guru/Shukra asta, and Tara / Chandra bala."
            : "Western electional (tropical): Moon not void of course or combust, Moon waxing and applying to Jupiter/Venus, no hard Moon aspects to Mars/Saturn, relevant planets not retrograde, benefics angular, Ascendant ruler dignified."}
          {chosen.note ? ` ${chosen.note}` : ""}
        </p>
      </header>
      {state.error && <p role="alert" className="rounded-xl border border-destructive/40 bg-card p-4 text-sm text-destructive">{state.error}</p>}
      {state.result && (
        state.result.windows.length ? (
          <div className="space-y-2"><h3 className="text-sm font-semibold">{state.result.windows.length} good windows for {chosen.label} (best first)</h3>{list(state.result.windows)}</div>
        ) : (
          <div className="space-y-2">
            <p className="rounded-xl border border-border bg-card p-4 text-sm">No fully clean muhurat in these {days} days. Closest options (one fault each):</p>
            {list(state.result.nearMisses)}
          </div>
        )
      )}
      <p className="text-[11px] text-muted-foreground">Traditional guidance only. For marriage and griha pravesh many families also check the couple&apos;s / owner&apos;s charts with their astrologer.</p>
    </section>
  );
}
