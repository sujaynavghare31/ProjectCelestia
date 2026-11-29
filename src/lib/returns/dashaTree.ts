// Sub-periods (Antar → Pratyantar → Sookshma → Prana) for any dasha: children start from the parent's
// lord and run through the same cycle; each child's share is its weight in that cycle.
export type TreePeriod = { lord: string; start: Date; end: Date };
export type TreeSpec = { order: string[]; weight: (lord: string) => number };

export function subPeriods(parent: TreePeriod, spec: TreeSpec): TreePeriod[] {
  const startIndex = Math.max(0, spec.order.indexOf(parent.lord));
  const lords = spec.order.map((_, i) => spec.order[(startIndex + i) % spec.order.length]);
  const total = lords.reduce((sum, lord) => sum + spec.weight(lord), 0) || 1;
  const span = parent.end.getTime() - parent.start.getTime();
  let cursor = parent.start.getTime();
  return lords.map((lord, i) => {
    const end = i === lords.length - 1 ? parent.end.getTime() : cursor + (span * spec.weight(lord)) / total;
    const period = { lord, start: new Date(cursor), end: new Date(end) };
    cursor = end;
    return period;
  });
}

export const VIMSHOTTARI_SPEC: TreeSpec = {
  order: ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"],
  weight: (lord) => ({ Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 } as Record<string, number>)[lord] ?? 0,
};
/** Mudda dasha uses the Vimshottari order starting from Sun (Sun, Moon, Mars, Rahu, Jupiter, Saturn, Mercury, Ketu, Venus). */
export const MUDDA_SPEC: TreeSpec = {
  order: ["Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury", "Ketu", "Venus"],
  weight: VIMSHOTTARI_SPEC.weight,
};
export const ASHTOTTARI_SPEC: TreeSpec = {
  order: ["Sun", "Moon", "Mars", "Mercury", "Saturn", "Jupiter", "Rahu", "Venus"],
  weight: (lord) => ({ Sun: 6, Moon: 15, Mars: 8, Mercury: 17, Saturn: 10, Jupiter: 19, Rahu: 12, Venus: 21 } as Record<string, number>)[lord] ?? 0,
};
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
/** Narayana sub-periods: 12 equal parts, zodiacal from an odd sign, reverse from an even sign. */
export function narayanaChildren(parent: TreePeriod): TreePeriod[] {
  const s = SIGNS.indexOf(parent.lord);
  const dir = s % 2 === 0 ? 1 : -1;
  const order = Array.from({ length: 12 }, (_, i) => SIGNS[(((s + dir * i) % 12) + 12) % 12]);
  return subPeriods(parent, { order, weight: () => 1 });
}
export function patyayiniSpec(weights: Array<{ lord: string; weight: number }>): TreeSpec {
  return { order: weights.map((w) => w.lord), weight: (lord) => weights.find((w) => w.lord === lord)?.weight ?? 0 };
}
