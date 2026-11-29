// Port of Midpoints_Aspects_Timing.xlsx: midpoints (Ebertin mode: 0/45/90/135/180°), solar-arc events
// (Naibod rate) and transits to natal midpoints. Works in the chart's own zodiac.
export const SHORT: Record<string, string> = { Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke", Uranus: "Ur", Neptune: "Ne", Pluto: "Pl", ASC: "As", MC: "MC" };
const ORDER = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke", "Ur", "Ne", "Pl", "As", "MC"];
export const NAIBOD = 0.98564733;
const norm = (x: number) => ((x % 360) + 360) % 360;
export const ASPECT_SYMBOL = ["☌", "∠", "□", "⚼", "☍", "⚼", "□", "∠"];
export const ASPECT_ANGLE = [0, 45, 90, 135, 180, 135, 90, 45];

export type Midpoint = { pair: string; a: string; b: string; longitude: number };
export type SAEvent = { ms: number; age: number; directed: string; aspect: number; pair: string };

/** Pairs from the points that are "used in pairs" (all but Ketu), Rahu/Ketu pair excluded. Ordered as in the workbook. */
export function midpoints(points: Record<string, number>): Midpoint[] {
  const keys = ORDER.filter((k) => k !== "Ke" && points[k] !== undefined);
  const out: Midpoint[] = [];
  for (let i = 0; i < keys.length; i += 1) for (let j = i + 1; j < keys.length; j += 1) {
    const a = points[keys[i]], b = points[keys[j]];
    const d = norm(b - a);
    out.push({ pair: `${keys[i]}/${keys[j]}`, a: keys[i], b: keys[j], longitude: d <= 180 ? norm(a + d / 2) : norm(b + (360 - d) / 2) });
  }
  return out;
}

/** Solar-arc directed points reaching natal midpoints (exact dates) between fromMs and toMs. */
export function solarArcEvents(points: Record<string, number>, birthMs: number, fromMs: number, toMs: number, rate = NAIBOD): SAEvent[] {
  const mps = midpoints(points);
  const movers = ORDER.filter((k) => k !== "Ke" && points[k] !== undefined);
  const events: SAEvent[] = [];
  for (const x of movers) for (const mp of mps) {
    if (mp.a === x || mp.b === x) continue;
    for (let k = 0; k < 8; k += 1) {
      const arc = norm(mp.longitude + 45 * k - points[x]);
      const age = arc / rate;
      const ms = birthMs + age * 365.2422 * 86400000;
      if (ms >= fromMs && ms <= toMs) events.push({ ms, age, directed: x, aspect: k, pair: mp.pair });
    }
  }
  return events.sort((a, b) => a.ms - b.ms);
}

/** Transiting bodies on natal midpoints (Ebertin aspects, orb default 1°). */
export function transitsToMidpoints(natal: Record<string, number>, transit: Record<string, number>, orb = 1) {
  const mps = midpoints(natal);
  const rows: Array<{ transit: string; pair: string; aspect: number; orb: number }> = [];
  for (const [t, lon] of Object.entries(transit)) for (const mp of mps) {
    for (let k = 0; k < 8; k += 1) {
      const d = Math.abs(norm(lon - mp.longitude - 45 * k + 180) - 180);
      if (d <= orb) rows.push({ transit: t, pair: mp.pair, aspect: k, orb: d });
    }
  }
  return rows;
}

export function toShortPoints(named: Record<string, number>) {
  return Object.fromEntries(Object.entries(named).filter(([n]) => SHORT[n]).map(([n, l]) => [SHORT[n], l])) as Record<string, number>;
}
