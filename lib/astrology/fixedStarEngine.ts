import { FIXED_STARS, STAR_POINT_THEME, type FixedStar } from "./fixedStars";
import { NAIBOD } from "./prediction/midpointTiming";

export type StarPosition = { name: string; longitude: number; latitude: number; magnitude: number | null };
export type StarContact = { point: string; star: FixedStar; position: StarPosition; orb: number };
const norm = (x: number) => ((x % 360) + 360) % 360;
const sep = (a: number, b: number) => Math.abs(norm(a - b + 180) - 180);
const ANGLES = new Set(["Ascendant", "MC"]);

/** Conjunctions (in longitude) of chart points with fixed stars: 1° for planets, 1.5° for the angles (Brady / Robson usage). */
export function starContacts(points: Record<string, number>, stars: StarPosition[], orbPlanet = 1, orbAngle = 1.5): StarContact[] {
  const out: StarContact[] = [];
  for (const [point, lon] of Object.entries(points)) for (const position of stars) {
    const star = FIXED_STARS.find((s) => s.name === position.name);
    if (!star) continue;
    const orb = sep(lon, position.longitude);
    if (orb <= (ANGLES.has(point) ? orbAngle : orbPlanet)) out.push({ point, star, position, orb });
  }
  return out.sort((a, b) => a.orb - b.orb);
}

export function contactReading(c: StarContact) {
  const theme = STAR_POINT_THEME[c.point] ?? c.point;
  return c.star.tone === "benefic"
    ? `${c.star.name} on ${c.point === "MC" ? "the MC" : c.point} brings ${c.star.gift} to ${theme}.`
    : c.star.tone === "malefic"
      ? `${c.star.name} on ${c.point === "MC" ? "the MC" : c.point} gives ${c.star.gift}, but ${theme} need care: ${c.star.caution}.`
      : `${c.star.name} on ${c.point === "MC" ? "the MC" : c.point} promises ${c.star.gift} for ${theme} — provided you avoid ${c.star.caution}.`;
}

export type StarEvent = { ms: number; point: string; star: FixedStar; tone: FixedStar["tone"]; text: string };

/** Directed (solar-arc, Naibod) points reaching natal fixed-star positions between fromMs and toMs. */
export function starTimeline(points: Record<string, number>, stars: StarPosition[], birthMs: number, fromMs: number, toMs: number): StarEvent[] {
  const out: StarEvent[] = [];
  for (const [point, lon] of Object.entries(points)) for (const position of stars) {
    const star = FIXED_STARS.find((s) => s.name === position.name);
    if (!star) continue;
    const arc = norm(position.longitude - lon);
    const ms = birthMs + (arc / NAIBOD) * 365.2422 * 86400000;
    if (ms < fromMs || ms > toMs) continue;
    const theme = STAR_POINT_THEME[point] ?? point;
    const text = star.tone === "benefic" ? `A lucky phase for ${theme}: ${star.gift}.`
      : star.tone === "malefic" ? `Take care with ${theme}: ${star.caution}. Strength available: ${star.gift}.`
        : `A turning point for ${theme}: ${star.gift} — avoid ${star.caution}.`;
    out.push({ ms, point, star, tone: star.tone, text });
  }
  return out.sort((a, b) => a.ms - b.ms);
}

/** Nearest catalogue star in longitude, with its distance. */
export function nearestStar(longitude: number, stars: StarPosition[]) {
  let best: { star: FixedStar; position: StarPosition; distance: number } | null = null;
  for (const position of stars) {
    const star = FIXED_STARS.find((s) => s.name === position.name);
    if (!star) continue;
    const distance = sep(longitude, position.longitude);
    if (!best || distance < best.distance) best = { star, position, distance };
  }
  return best;
}
