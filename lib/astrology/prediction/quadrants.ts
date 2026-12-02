// Hemisphere and quadrant emphasis of the birth chart (houses from the chart's cusps).
import { houseOf, type PBody } from "./engine";

export const QUADRANT_BODIES = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];

export type QuadrantReport = {
  placements: Array<{ name: string; house: number }>;
  east: string[]; west: string[]; south: string[]; north: string[];
  quadrants: [string[], string[], string[], string[]];
  judgement: string[];
};

const QUAD_TEXT = [
  "Quadrant I (houses 1–3) — self-development: identity, personal resources and learning come first; the person builds life through their own effort and initiative.",
  "Quadrant II (houses 4–6) — self-expression: home, family, creativity, children and daily work are central; growth comes through nurturing and practical service.",
  "Quadrant III (houses 7–9) — relationships: partners, contracts, travel and wider learning shape life; success comes through cooperation and others' input.",
  "Quadrant IV (houses 10–12) — social role: career, status, friends, groups and service to society dominate; life is lived on a public stage.",
];

export function quadrantAnalysis(planets: PBody[], ascendant: number, cusps: number[]): QuadrantReport {
  const placements = QUADRANT_BODIES.flatMap((name) => {
    const p = planets.find((x) => x.name === name);
    return p ? [{ name, house: houseOf(p.longitude, cusps, ascendant) }] : [];
  });
  const by = (hs: number[]) => placements.filter((p) => hs.includes(p.house)).map((p) => p.name);
  const east = by([10, 11, 12, 1, 2, 3]), west = by([4, 5, 6, 7, 8, 9]);
  const south = by([7, 8, 9, 10, 11, 12]), north = by([1, 2, 3, 4, 5, 6]);
  const quadrants: QuadrantReport["quadrants"] = [by([1, 2, 3]), by([4, 5, 6]), by([7, 8, 9]), by([10, 11, 12])];
  const total = placements.length || 1;
  const j: string[] = [];

  if (east.length >= total * 0.7) j.push(`Eastern hemisphere strong (${east.length} of ${total}): self-made and self-directed — the person shapes circumstances, prefers to act independently and progresses most by personal initiative.`);
  else if (west.length >= total * 0.7) j.push(`Western hemisphere strong (${west.length} of ${total}): life unfolds through other people — partnerships, clients and timing matter; adaptability and cooperation bring the best results.`);
  else j.push(`East–west balance (${east.length} east, ${west.length} west): a mix of independence and cooperation — can lead or support as the situation demands.`);

  if (south.length >= total * 0.7) j.push(`Southern hemisphere (above the horizon) strong (${south.length} of ${total}): outgoing and objective — career, public life and recognition are important; achievements tend to be visible.`);
  else if (north.length >= total * 0.7) j.push(`Northern hemisphere (below the horizon) strong (${north.length} of ${total}): private and subjective — home, inner life and personal security come first; success often comes later or behind the scenes.`);
  else j.push(`North–south balance (${north.length} below, ${south.length} above the horizon): private life and public life both receive attention.`);

  const max = Math.max(...quadrants.map((q) => q.length));
  quadrants.forEach((q, i) => { if (q.length === max && max >= 3) j.push(`${QUAD_TEXT[i]} (${q.join(", ")})`); });
  const empty = quadrants.map((q, i) => (q.length === 0 ? i : -1)).filter((i) => i >= 0);
  if (empty.length) j.push(`Empty: ${empty.map((i) => `Quadrant ${["I", "II", "III", "IV"][i]}`).join(", ")} — those areas run through their house rulers rather than occupants; not a lack, but less natural focus.`);
  const lum = placements.filter((p) => p.name === "Sun" || p.name === "Moon");
  lum.forEach((p) => j.push(`${p.name} in house ${p.house} (${[1, 2, 3].includes(p.house) ? "Quadrant I" : [4, 5, 6].includes(p.house) ? "Quadrant II" : [7, 8, 9].includes(p.house) ? "Quadrant III" : "Quadrant IV"}, ${[10, 11, 12, 1, 2, 3].includes(p.house) ? "eastern" : "western"}, ${p.house >= 7 ? "above" : "below"} the horizon).`));
  return { placements, east, west, south, north, quadrants, judgement: j };
}
