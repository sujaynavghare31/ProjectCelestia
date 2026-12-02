// Midpoints of planets (incl. Rahu/Ketu), ASC, MC and house cusps, with the bodies that fall on them.
import { midpoint, TREE_ASPECTS, type TreeAspect, type TreeBody } from "./tree";

const norm = (v: number) => ((v % 360) + 360) % 360;
const separation = (a: number, b: number) => Math.abs(norm(a - b + 180) - 180);

export type MidpointContact = { name: string; aspect: TreeAspect; symbol: string; orb: number };
export type MidpointRow = { pair: [string, string]; midpoint: number; contacts: MidpointContact[] };

/** House cusps and angles: a midpoint of two of them is geometric, not a planetary picture. */
export const isCuspOrAngle = (name: string) => /^C\d{1,2}$/.test(name) || name === "ASC" || name === "MC";

/** Midpoints of every pair that contains at least one planet (cusp/cusp and angle/cusp pairs are skipped). */
export function planetMidpoints(bodies: TreeBody[], aspects: TreeAspect[], orb = 1): MidpointRow[] {
  const selected = TREE_ASPECTS.filter((a) => aspects.includes(a.key));
  const rows: MidpointRow[] = [];
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      if (isCuspOrAngle(bodies[i].name) && isCuspOrAngle(bodies[j].name)) continue;
      const mid = midpoint(bodies[i].longitude, bodies[j].longitude);
      const contacts: MidpointContact[] = [];
      for (const c of bodies) {
        if (c === bodies[i] || c === bodies[j]) continue;
        let best: MidpointContact | null = null;
        for (const a of selected) for (const point of [mid, norm(mid + 180)]) {
          const d = Math.abs(separation(c.longitude, point) - a.angle);
          if (d <= orb && (!best || d < best.orb)) best = { name: c.name, aspect: a.key, symbol: a.symbol, orb: d };
        }
        if (best) contacts.push(best);
      }
      rows.push({ pair: [bodies[i].name, bodies[j].name], midpoint: mid, contacts: contacts.sort((x, y) => x.orb - y.orb) });
    }
  }
  return rows;
}
