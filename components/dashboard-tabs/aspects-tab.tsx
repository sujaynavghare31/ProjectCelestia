"use client";

import { useEffect, useMemo, useState } from "react";
import type { CelestialLanguage, PlanetPosition } from "@/lib/kundali-types";
import { planetName, signName } from "@/lib/astrology/localization";
import { ASPECT_SET, DEFAULT_ORBS, type AspectKey } from "@/src/lib/aspects/aspectSet";
import { calculateAspects, type AspectBody, type AspectHit } from "@/src/lib/aspects/calc";
import { POINT_CATALOG, type PointCatalogItem } from "@/src/lib/points/catalog";
import { fetchPointPositions, useAvailablePointKeys } from "@/src/lib/points/client";
import { findPatterns, PATTERN_INFO } from "@/src/lib/aspects/patterns";
import { ElementModalityGrid } from "@/components/dashboard-tabs/element-grid";


const DEFAULT_PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

function normalizeSign(sign: number) {
  return ((sign % 12) + 12) % 12;
}

function classForBody(name: string): AspectBody["kind"] {
  if (name === "Sun" || name === "Moon") return "luminary";
  if (name === "ASC" || name === "MC") return "angle";
  if (POINT_CATALOG.some((point) => point.name === name)) return "small";
  return "planet";
}

function orbText(value: number) {
  const magnitude = Math.abs(value);
  const degrees = Math.floor(magnitude);
  const minutes = Math.round((magnitude - degrees) * 60);
  return `${value >= 0 ? "+" : "-"}${degrees}°${String(minutes).padStart(2, "0")}′`;
}

function VedicDrishti({ planets, language }: { planets: PlanetPosition[]; ascendant: PlanetPosition; mc?: PlanetPosition; language: CelestialLanguage }) {
  return (
    <div className="overflow-x-auto">
      <GrahaDrishtiMatrix planets={planets} language={language} />
      <SignDrishtiTable planets={planets} language={language} />
    </div>
  );
}

const SIGN_SHORT = ["Ar", "Ta", "Ge", "Cn", "Le", "Vi", "Li", "Sc", "Sg", "Cp", "Aq", "Pi"];

/** Jaimini rashi drishti: movable → fixed (except adjacent), fixed → movable (except adjacent), dual → other duals. */
export function rashiDrishtiSigns(sign: number) {
  const modality = sign % 3;
  return Array.from({ length: 12 }, (_, target) => target).filter((target) => {
    if (target === sign) return false;
    if (modality === 2) return target % 3 === 2;
    const wanted = modality === 0 ? 1 : 0;
    const adjacent = (target - sign + 12) % 12 === 1 || (sign - target + 12) % 12 === 1;
    return target % 3 === wanted && !adjacent;
  });
}

/** Sign-wise view: every graha's full (7th) and special aspects as signs, plus Jaimini rashi drishti. */
function SignDrishtiTable({ planets, language }: { planets: PlanetPosition[]; language: CelestialLanguage }) {
  const [nodeAspects, setNodeAspects] = useState(false);
  const grahas = DRISHTI_GRAHAS.map((name) => planets.find((planet) => planet.name === name)).filter((planet): planet is PlanetPosition => Boolean(planet));
  return (
    <div className="mt-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-semibold">Sign-wise aspects (rashi)</h4>
        <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><input type="checkbox" checked={nodeAspects} onChange={(event) => setNodeAspects(event.target.checked)} />Rahu/Ketu 5·7·9</label>
      </div>
      <table className="w-full min-w-[560px] text-center text-[11px]">
        <thead><tr><th className="sticky left-0 bg-card px-2 py-1.5 text-left">Graha (sign)</th>{SIGN_SHORT.map((sign) => <th key={sign} className="px-1 py-1.5">{sign}</th>)}<th className="px-2 py-1.5 text-left">Jaimini rashi drishti</th></tr></thead>
        <tbody>
          {grahas.map((planet) => {
            const distances = grahaDrishtiDistances(planet.name, nodeAspects);
            const aspected = new Map(distances.map((distance) => [(planet.sign + distance - 1) % 12, distance]));
            return (
              <tr key={planet.id} className="border-t border-border">
                <th className="sticky left-0 bg-card px-2 py-1.5 text-left">{planetName(planet.name, language, planet.symbol)} <span className="font-normal text-muted-foreground">({SIGN_SHORT[planet.sign]})</span></th>
                {SIGN_SHORT.map((sign, index) => {
                  const distance = aspected.get(index);
                  const own = index === planet.sign;
                  return <td key={sign} className={distance ? (distance === 7 ? "font-semibold text-blue-700 dark:text-blue-300" : "font-semibold text-amber-700 dark:text-amber-300") : own ? "bg-muted/50" : "text-muted-foreground"} title={distance ? `${planet.name} aspects ${SIGNS[index]} (${distance}th)` : undefined}>{distance ?? (own ? "●" : "·")}</td>;
                })}
                <td className="px-2 text-left">{rashiDrishtiSigns(planet.sign).map((sign) => SIGN_SHORT[sign]).join(" ")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-muted-foreground">● own sign · <span className="text-blue-700 dark:text-blue-300">7</span> = full 7th aspect (every graha) · <span className="text-amber-700 dark:text-amber-300">4/8, 5/9, 3/10</span> = special aspects of Mars, Jupiter, Saturn. Jaimini rashi drishti: movable signs aspect fixed signs (not the adjacent one), fixed aspect movable (not adjacent), dual aspect the other duals.</p>
    </div>
  );
}

const DRISHTI_GRAHAS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];

/** Sign-based graha drishti (counted inclusively from the aspecting planet's sign). */
export function grahaDrishtiDistances(name: string, includeNodeAspects: boolean) {
  if (name === "Mars") return [4, 7, 8];
  if (name === "Jupiter") return [5, 7, 9];
  if (name === "Saturn") return [3, 7, 10];
  if ((name === "Rahu" || name === "Ketu") && includeNodeAspects) return [5, 7, 9];
  if (name === "Rahu" || name === "Ketu") return [];
  return [7];
}

function GrahaDrishtiMatrix({ planets, language }: { planets: PlanetPosition[]; language: CelestialLanguage }) {
  const [nodeAspects, setNodeAspects] = useState(false);
  const grahas = DRISHTI_GRAHAS.map((name) => planets.find((planet) => planet.name === name)).filter((planet): planet is PlanetPosition => Boolean(planet));
  return (
    <div className="mt-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-semibold">Graha drishti — planet to planet &amp; houses</h4>
        <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><input type="checkbox" checked={nodeAspects} onChange={(event) => setNodeAspects(event.target.checked)} />Rahu/Ketu 5·7·9</label>
      </div>
      <table className="w-full min-w-[560px] text-center text-[11px]">
        <thead><tr><th className="sticky left-0 bg-card px-2 py-1.5 text-left">Aspects →</th>{grahas.map((target) => <th key={target.id} className="px-1 py-1.5">{planetName(target.name, language, target.symbol).slice(0, 3)}</th>)}<th className="px-2 py-1.5 text-left">Houses aspected</th></tr></thead>
        <tbody>
          {grahas.map((source) => {
            const distances = grahaDrishtiDistances(source.name, nodeAspects);
            const houses = distances.map((distance) => ((source.house - 1 + distance - 1) % 12) + 1);
            return (
              <tr key={source.id} className="border-t border-border">
                <th className="sticky left-0 bg-card px-2 py-1.5 text-left">{planetName(source.name, language, source.symbol)}</th>
                {grahas.map((target) => {
                  if (target.id === source.id) return <td key={target.id} className="text-muted-foreground">—</td>;
                  const distance = ((target.sign - source.sign + 12) % 12) + 1;
                  const aspects = distances.includes(distance);
                  return <td key={target.id} className={aspects ? "font-semibold text-amber-700 dark:text-amber-300" : "text-muted-foreground"} title={`${source.name} → ${target.name}: ${distance}th sign`}>{aspects ? distance : "·"}</td>;
                })}
                <td className="px-2 text-left">{houses.length ? houses.map((house) => `H${house}`).join(", ") : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-1 text-[11px] text-muted-foreground">Numbers show the sign distance (inclusive) when the row planet aspects the column planet. Houses are whole-sign from the Lagna.</p>
    </div>
  );
}

function familyColor(family: string) {
  if (family === "hard") return "text-red-600 dark:text-red-300";
  if (family === "soft") return "text-blue-600 dark:text-blue-300";
  if (family === "quintile") return "text-purple-600 dark:text-purple-300";
  return "text-emerald-600 dark:text-emerald-300";
}

export default function AspectsTab({
  data,
  language,
  useSignIcons,
}: {
  data: { planets: PlanetPosition[]; ascendant: PlanetPosition; mc?: PlanetPosition; ayanamsa?: { degrees: number }; input?: { date: string; time: string; lat: number; lng: number; timezone: string; zodiacMode?: "sidereal" | "tropical" } } | null;
  language: CelestialLanguage;
  useSignIcons: boolean;
}) {
  const [enabled, setEnabled] = useState<Set<AspectKey>>(new Set(ASPECT_SET.filter((aspect) => aspect.defaultEnabled).map((aspect) => aspect.key)));
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const availableKeys = useAvailablePointKeys();
  const pointChoices = availableKeys ? POINT_CATALOG.filter((point) => availableKeys.includes(point.key)) : POINT_CATALOG;
  useEffect(() => {
    if (availableKeys) setSelectedKeys((current) => current.filter((key) => availableKeys.includes(key)));
  }, [availableKeys]);
  const [extraPositions, setExtraPositions] = useState<Record<string, { longitude: number; speed: number; error?: string }>>({});
  const [view, setView] = useState<"grid" | "list">("grid");
  const [excludeFormulaPairs, setExcludeFormulaPairs] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const saved = window.localStorage.getItem("celestia-aspect-points");
    const fromUrl = params.get("pts");
    const keys = (fromUrl ? fromUrl.split(",") : saved ? saved.split(",") : []).filter((key) => POINT_CATALOG.some((point) => point.key === key)).slice(0, 20);
    setSelectedKeys(keys);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("celestia-aspect-points", selectedKeys.join(","));
    const params = new URLSearchParams(window.location.search);
    if (selectedKeys.length) params.set("pts", selectedKeys.join(","));
    else params.delete("pts");
    window.history.replaceState({}, "", `${window.location.pathname}?${params.toString()}`);
  }, [selectedKeys]);

  useEffect(() => {
    if (!data || selectedKeys.length === 0) return;
    let active = true;
    if (!data.input) return;
    // Server returns tropical positions; subtract the chart's own ayanamsa so asteroids
    // match the planets exactly (same zodiac, same birth instant in UTC).
    fetchPointPositions({
      date: data.input.date,
      time: data.input.time,
      timezone: data.input.timezone,
      lat: data.input.lat,
      lng: data.input.lng,
      ayanamsaDegrees: data.ayanamsa?.degrees ?? 0,
      ascendantLongitude: data.ascendant.longitude,
    }, selectedKeys).then((positions) => {
      if (!active) return;
      setExtraPositions(Object.fromEntries(positions.map((position) => [position.key, {
        longitude: position.longitude,
        speed: position.speed,
        error: position.error,
      }])));
    }).catch(() => {
      if (active) setExtraPositions(Object.fromEntries(selectedKeys.map((key) => [key, { longitude: 0, speed: 0, error: "Unavailable" }])));
    });
    return () => { active = false; };
  }, [data, selectedKeys.join(","), selectedKeys]);

  const bodies = useMemo<AspectBody[]>(() => {
    if (!data) return [];
    const planets = DEFAULT_PLANETS.map((name) => data.planets.find((planet) => planet.name === name)).filter((planet): planet is PlanetPosition => Boolean(planet));
    if (!planets.some((planet) => planet.name === "True Node")) {
      const node = data.planets.find((planet) => planet.name === "Rahu");
      if (node) planets.push({ ...node, id: "true-node", name: "True Node", symbol: "N" });
    }
    const defaultBodies: AspectBody[] = planets.map((planet) => ({
      id: planet.id,
      name: planet.name,
      longitude: planet.longitude,
      speed: planet.speed,
      kind: classForBody(planet.name),
    }));
    if (data.ascendant) defaultBodies.push({ id: "asc", name: "ASC", longitude: data.ascendant.longitude, speed: 0, kind: "angle" });
    if (data.mc) defaultBodies.push({ id: "mc", name: "MC", longitude: data.mc.longitude, speed: 0, kind: "angle" });
    selectedKeys.forEach((key) => {
      const catalog = POINT_CATALOG.find((point) => point.key === key);
      const position = extraPositions[key];
      if (catalog && position && !position.error) {
        defaultBodies.push({ id: key, name: catalog.name, longitude: position.longitude, speed: position.speed, kind: "small" });
      }
    });
    return defaultBodies;
  }, [data, extraPositions, selectedKeys]);

  const hits = useMemo(() => calculateAspects(bodies, enabled, DEFAULT_ORBS, excludeFormulaPairs), [bodies, enabled, excludeFormulaPairs]);
  const hitMap = useMemo(() => new Map(hits.map((hit) => [`${hit.a}:${hit.b}`, hit])), [hits]);
  const patterns = useMemo(() => findPatterns(bodies), [bodies]);

  if (!data) return <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Load a chart to view planetary aspects.</p>;

  const toggle = (key: AspectKey) => setEnabled((current) => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    return next;
  });

  const togglePoint = (item: PointCatalogItem) => setSelectedKeys((current) => current.includes(item.key)
    ? current.filter((key) => key !== item.key)
    : current.length < 20 ? [...current, item.key] : current);

  const renderGlyph = (hit: AspectHit | undefined) => {
    if (!hit) return <span className="text-slate-300">·</span>;
    const aspect = ASPECT_SET.find((item) => item.key === hit.aspect);
    if (!aspect) return null;
    return <span title={`${aspect.name} · ${orbText(hit.orb)}${hit.applying === null ? "" : hit.applying ? " · applying" : " · separating"}`} className={familyColor(aspect.family)}>
      <span className="text-sm">{aspect.symbol}</span>
      <span className="block text-[10px] font-normal">{orbText(hit.orb)}</span>
      {hit.applying !== null && <span className="text-[9px]">{hit.applying ? "a" : "s"}</span>}
    </span>;
  };

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <ElementModalityGrid bodies={bodies.filter((b) => !POINT_CATALOG.some((p) => p.key === b.id))} tropicalShift={data.ayanamsa?.degrees ?? 0} chartSidereal={data.input?.zodiacMode !== "tropical"} />
      <section className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm" aria-labelledby="vedic-drishti-heading">
        <h3 id="vedic-drishti-heading" className="mb-3 text-sm font-semibold">Graha Drishti (Vedic)</h3>
        <VedicDrishti planets={data.planets} ascendant={data.ascendant} mc={data.mc} language={language} />
      </section>
      <section className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-1" aria-labelledby="western-aspects-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 id="western-aspects-heading" className="text-sm font-semibold">Western Drishti &amp; Aspects</h3>
          <div className="inline-flex rounded-md border border-border p-0.5 text-xs">
            <button type="button" onClick={() => setView("grid")} className={`rounded px-2 py-1 ${view === "grid" ? "bg-muted" : ""}`}>Grid</button>
            <button type="button" onClick={() => setView("list")} className={`rounded px-2 py-1 ${view === "list" ? "bg-muted" : ""}`}>List</button>
          </div>
        </div>
        <fieldset className="mb-3 flex flex-wrap gap-x-3 gap-y-2 text-xs" aria-label="Aspect legend">
          {ASPECT_SET.map((aspect) => (
            <label key={aspect.key} className={`inline-flex cursor-pointer items-center gap-1 ${enabled.has(aspect.key) ? familyColor(aspect.family) : "text-muted-foreground"}`} title={`${aspect.name} ${aspect.angle}°`}>
              <input type="checkbox" checked={enabled.has(aspect.key)} onChange={() => toggle(aspect.key)} className="size-3" />
              {aspect.symbol}
            </label>
          ))}
        </fieldset>
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between text-xs"><span className="font-medium">Add asteroids / points</span><span className="text-muted-foreground">{selectedKeys.length}/20</span></div>
          <div className="mb-2 flex gap-2 text-[11px]">
            <button type="button" onClick={() => setSelectedKeys(["chiron", "ceres", "pallas", "juno", "vesta", "lilith-mean"])} className="rounded border border-border px-2 py-1">Core 5 + Chiron</button>
            <button type="button" onClick={() => setSelectedKeys(pointChoices.filter((point) => point.group === "core").map((point) => point.key))} className="rounded border border-border px-2 py-1">All core</button>
            <button type="button" onClick={() => setSelectedKeys([])} className="rounded border border-border px-2 py-1">Clear</button>
          </div>
          <div className="max-h-36 overflow-y-auto rounded-md border border-border p-2">
            {pointChoices.map((item) => (
              <label key={item.key} className="flex cursor-pointer items-center gap-2 px-1 py-1 text-xs">
                <input type="checkbox" checked={selectedKeys.includes(item.key)} disabled={!selectedKeys.includes(item.key) && selectedKeys.length >= 20} onChange={() => togglePoint(item)} />
                <span title={item.group} className="text-muted-foreground">{item.glyph}</span>{item.name}
              </label>
            ))}
          </div>
        </div>
        <label className="mb-3 flex items-center gap-2 text-xs"><input type="checkbox" checked={excludeFormulaPairs} onChange={(event) => setExcludeFormulaPairs(event.target.checked)} />Exclude formula-related pairs</label>

        {view === "grid" ? (
          <div className="max-w-full overflow-x-auto">
            {bodies.length > 23 && <p className="mb-2 text-xs text-muted-foreground">Tip: switch to List view</p>}
            <table className="border-separate border-spacing-0 text-center text-[10px]">
              <thead><tr><th className="sticky left-0 z-20 min-w-24 bg-card px-2 py-2 text-left">Body</th>{bodies.map((body) => <th key={body.id} className="size-10 min-w-10 px-1 py-2 font-medium" title={body.name}>{body.name === "ASC" || body.name === "MC" ? body.name : body.name === "True Node" ? "N" : body.kind === "small" ? (POINT_CATALOG.find((point) => point.name === body.name)?.glyph ?? body.name.slice(0, 2)) : planetName(body.name, language).slice(0, 2)}</th>)}</tr></thead>
              <tbody>{bodies.map((body, row) => (
                <tr key={body.id}>
                  <th className="sticky left-0 z-10 min-w-24 bg-card px-2 py-2 text-left">{body.name}</th>
                  {bodies.map((other, column) => {
                    if (column >= row) return <td key={other.id} className="size-10 min-w-10 border-l border-t border-border text-muted-foreground">·</td>;
                    const hit = hitMap.get(`${body.id}:${other.id}`) ?? hitMap.get(`${other.id}:${body.id}`);
                    return <td key={other.id} className="size-10 min-w-10 border-l border-t border-border px-1 py-1">{renderGlyph(hit)}</td>;
                  })}
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead><tr><th className="px-2 py-2">Body A</th><th>Aspect</th><th>Body B</th><th>Orb</th><th>Applying</th><th>Exactness</th></tr></thead>
              <tbody>{hits.map((hit) => {
                const a = bodies.find((body) => body.id === hit.a);
                const b = bodies.find((body) => body.id === hit.b);
                const aspect = ASPECT_SET.find((item) => item.key === hit.aspect);
                return <tr key={`${hit.a}-${hit.b}`} className="border-t"><td className="px-2 py-2">{a?.name}</td><td>{aspect?.symbol} {aspect?.name}</td><td>{b?.name}</td><td>{orbText(hit.orb)}</td><td>{hit.applying === null ? "exact-by-angle" : hit.applying ? "Applying" : "Separating"}</td><td>{Math.round(hit.exactness)}%</td></tr>;
              })}</tbody>
            </table>
          </div>
        )}
      </section>
      <section className="min-w-0 rounded-xl border border-border bg-card p-4 shadow-sm lg:col-span-2" aria-labelledby="aspect-patterns-heading">
        <h3 id="aspect-patterns-heading" className="text-sm font-semibold">Aspect patterns</h3>
        <p className="mb-3 text-xs text-muted-foreground">Yod · T-Square · Grand Cross (Grand Square) · Grand Trine · Kite · Mystic Rectangle (Mystic Square) · Mystic Triangle (Minor Grand Trine). Uses the orbs above; includes ASC, MC and any added asteroids.</p>
        {patterns.length === 0 ? (
          <p className="text-xs text-muted-foreground">No major aspect patterns within orb in this chart.</p>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">
            {patterns.map((pattern) => (
              <li key={`${pattern.type}-${pattern.members.join("-")}-${pattern.apex ?? ""}`} className="rounded-lg border border-border bg-muted/20 p-3 text-xs">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold">{pattern.type}{PATTERN_INFO[pattern.type].aka ? <span className="font-normal text-muted-foreground"> · {PATTERN_INFO[pattern.type].aka}</span> : null}</span>
                  <span className="text-muted-foreground">max orb {orbText(pattern.maxOrb).slice(1)}</span>
                </div>
                <p className="mt-1">{pattern.members.join(" · ")}{pattern.apex ? <span className="font-semibold text-amber-700 dark:text-amber-300"> — apex {pattern.apex}</span> : null}</p>
                <p className="mt-1 text-muted-foreground">{pattern.description}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
