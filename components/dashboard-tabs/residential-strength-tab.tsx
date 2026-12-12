"use client";

import { useMemo, useState, type ComponentType } from "react";
import type { ChartStyle, CelestialLanguage, EphemerisResponse, ViewPreferences, PlanetPosition } from "@/lib/kundali-types";
import { chartPlanetVisible, chartPointVisible } from "@/components/charts/chart-display-helpers";
import { frameFromCusps, residentialStrength, sripatiFrame, type BhavaFrame } from "@/src/lib/strength/residential";

type ChartRendererProps = {
  style: ChartStyle;
  ascendant: PlanetPosition;
  planets: PlanetPosition[];
  points?: PlanetPosition[];
  houseCusps?: EphemerisResponse["houseCusps"];
  varga: number;
  houseBasedPlacement?: boolean;
  language?: CelestialLanguage;
  preferences?: ViewPreferences;
};

function degreeText(value: number) {
  const sign = Math.floor(((value % 360) + 360) % 360 / 30);
  const degree = ((value % 360) + 360) % 360 - sign * 30;
  const deg = Math.floor(degree);
  const min = Math.floor((degree - deg) * 60);
  return `${["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"][sign]} ${deg}°${String(min).padStart(2, "0")}′`;
}

export default function ResidentialStrengthTab({
  data,
  chartStyle,
  language,
  preferences,
  ChartRenderer,
}: {
  data: EphemerisResponse | null;
  chartStyle: ChartStyle;
  language: CelestialLanguage;
  preferences: ViewPreferences;
  ChartRenderer: ComponentType<ChartRendererProps>;
}) {
  const [frameKind, setFrameKind] = useState<"sripati" | "madhya" | "start">("sripati");
  const [showPoints, setShowPoints] = useState(false);
  const [style, setStyle] = useState<ChartStyle>(chartStyle === "placidus" || chartStyle === "bhava" ? "bhava" : chartStyle);

  const result = useMemo(() => {
    if (!data) return null;
    let frame: BhavaFrame;
    if (frameKind === "sripati") frame = sripatiFrame(data.ascendant.longitude, data.mc.longitude);
    else frame = frameFromCusps(data.houseCusps.map((cusp) => cusp.longitude), frameKind);
    const coreNames = new Set(["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Ascendant"]);
    const planets = data.planets.filter((planet) => coreNames.has(planet.name) && chartPlanetVisible(planet, preferences));
    const bodies: PlanetPosition[] = [
      data.ascendant,
      ...planets,
      ...(showPoints
        ? data.planets.filter((planet) => ["Uranus", "Neptune", "Pluto"].includes(planet.name) && chartPlanetVisible(planet, preferences))
        : []),
      ...(showPoints
        ? data.points.filter((point) => ["Gulika", "Mandi", "Part of Fortune", "Uranus", "Neptune", "Pluto"].includes(point.name) && chartPointVisible(point, preferences))
        : []),
    ];
    const rows = bodies.map((body) => residentialStrength(body.longitude, frame, body.name));
    rows.sort((a, b) => a.bhava - b.bhava || a.longitude - b.longitude);
    return { frame, bodies, rows };
  }, [data, frameKind, preferences, showPoints]);

  if (!data) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Load a chart to view residential strength.</p>;
  if (!result) return null;

  const houseCusps = result.frame.sandhi.map((longitude, index) => ({
    house: index + 1,
    longitude,
    sign: Math.floor(longitude / 30),
    signName: "",
  }));
  const chalitPlanets = result.bodies.map((body) => {
    const row = residentialStrength(body.longitude, result.frame, body.name);
    const signOffset = row.bhava - 1;
    const signBase = (Math.floor(data.ascendant.longitude / 30) + signOffset) % 12;
    const longitude = signBase * 30 + ((body.longitude - result.frame.sandhi[row.bhava - 1] + 360) % 360);
    return { ...body, longitude: longitude % 360, house: row.bhava };
  });
  const sandhiLabel = frameKind === "sripati" ? "Sripati" : frameKind === "madhya" ? "Chart cusps as madhya" : "Chart cusps as start";
  const strongest = [...result.rows].sort((a, b) => b.rupa - a.rupa)[0];
  const weakest = [...result.rows].sort((a, b) => a.rupa - b.rupa)[0];
  const sandhi = result.rows.filter((row) => row.label === "Sandhi");

  return (
    <section className="space-y-4" aria-label="Residential Strength">
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4 text-xs">
        <label className="space-y-1"><span className="block font-medium">Frame</span>
          <select value={frameKind} onChange={(event) => setFrameKind(event.target.value as typeof frameKind)} className="h-9 rounded-lg border border-input bg-card px-2">
            <option value="sripati">Sripati (Raman)</option>
            <option value="madhya">Chart cusps as madhya</option>
            <option value="start">Chart cusps as start (Placidus/KP)</option>
          </select>
        </label>
        <label className="space-y-1"><span className="block font-medium">Chart style</span>
          <select value={style} onChange={(event) => setStyle(event.target.value as ChartStyle)} className="h-9 rounded-lg border border-input bg-card px-2">
            <option value="diamond">North</option><option value="south">South</option><option value="east">East</option><option value="bhava">Bhava</option>
          </select>
        </label>
        <label className="inline-flex items-center gap-2 pb-2"><input type="checkbox" checked={showPoints} onChange={(event) => setShowPoints(event.target.checked)} />Include outer &amp; special points</label>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-border bg-card p-3">
          <h3 className="mb-2 text-sm font-semibold">Bhava Madhya chart</h3>
          <div className="aspect-square"><ChartRenderer style={style} ascendant={data.ascendant} planets={result.bodies.filter((body) => body.name !== "Ascendant")} points={[]} houseCusps={houseCusps} varga={1} houseBasedPlacement language={language} preferences={preferences} /></div>
        </article>
        <article className="rounded-xl border border-border bg-card p-3">
          <h3 className="mb-2 text-sm font-semibold">Bhava Chalit chart</h3>
          <div className="aspect-square"><ChartRenderer style={style} ascendant={{ ...data.ascendant, longitude: data.ascendant.longitude }} planets={chalitPlanets.filter((body) => body.name !== "Ascendant")} points={[]} houseCusps={houseCusps} varga={1} houseBasedPlacement language={language} preferences={preferences} /></div>
          <p className="mt-2 text-[11px] text-muted-foreground">Planets moved to the bhava they occupy between sandhis · frame: {sandhiLabel}</p>
        </article>
      </div>

      <section className="overflow-x-auto rounded-xl border border-border bg-card p-4">
        <h3 className="mb-3 text-sm font-semibold">Residential strength</h3>
        <table className="w-full min-w-[980px] text-xs">
          <thead className="text-muted-foreground"><tr><th className="py-2 text-left">Body</th><th>Longitude</th><th>Bhava</th><th>Madhya</th><th>Side</th><th>Distance</th><th>Half-span</th><th>Rupa</th><th>%</th><th className="text-left">Label</th></tr></thead>
          <tbody className="divide-y divide-border">
            {result.rows.map((row) => (
              <tr key={row.body} className={row.label === "Sandhi" ? "bg-amber-500/10" : ""}>
                <td className="py-2 font-semibold">{row.body}</td><td>{degreeText(row.longitude)}</td><td className="text-center">{row.bhava}</td><td>{degreeText(row.madhya)}</td>
                <td>{row.sandhiSide === "start" ? "Towards start" : "Towards end"}</td><td>{row.distanceFromMadhya.toFixed(2)}°</td><td>{row.halfSpan.toFixed(2)}°</td><td className="font-semibold">{row.rupa.toFixed(3)}</td>
                <td><div className="min-w-20"><div className="h-1.5 rounded bg-muted"><div className="h-1.5 rounded bg-primary" style={{ width: `${row.percent}%` }} /></div><span>{row.percent.toFixed(1)}%</span></div></td>
                <td>{row.label}{row.straddles ? ` · straddles ${row.straddles[0]}/${row.straddles[1]}` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-muted-foreground">
          Strongest: <strong className="text-foreground">{strongest?.body}</strong> ({strongest?.rupa.toFixed(3)} rupa) ·
          weakest: <strong className="text-foreground">{weakest?.body}</strong> ({weakest?.rupa.toFixed(3)} rupa) ·
          sandhi: {sandhi.length ? sandhi.map((row) => row.body).join(", ") : "none"}
        </p>
      </section>

      <details className="rounded-xl border border-border bg-card p-4 text-xs">
        <summary className="cursor-pointer font-semibold">How it is calculated</summary>
        <p className="mt-2 text-muted-foreground">Full strength (1 rupa) is at the bhava madhya and zero at the sandhi, proportional between them. Sripati sets Lagna and MC as madhyas of bhavas 1 and 10; each quadrant is divided into three and sandhis lie midway between madhyas (B. V. Raman). Example: madhya 280°, sandhi 295°, planet 288° → 1 − 8/15 = 0.467 rupa (46.7%).</p>
      </details>
    </section>
  );
}
