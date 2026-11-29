// Midpoint trees (Ebertin style): for each focal point, the pairs X/Y whose midpoint it aspects.
export type TreeAspect = "conjunction" | "opposition" | "square" | "semi-square" | "sesquiquadrate" | "trine" | "sextile";

export const TREE_ASPECTS: Array<{ key: TreeAspect; label: string; symbol: string; angle: number }> = [
  { key: "conjunction", label: "Conjunction", symbol: "☌", angle: 0 },
  { key: "opposition", label: "Opposition", symbol: "☍", angle: 180 },
  { key: "square", label: "Square", symbol: "□", angle: 90 },
  { key: "semi-square", label: "Semi-square", symbol: "∠", angle: 45 },
  { key: "sesquiquadrate", label: "Sesquiquadrate", symbol: "⚼", angle: 135 },
  { key: "trine", label: "Trine", symbol: "△", angle: 120 },
  { key: "sextile", label: "Sextile", symbol: "⚹", angle: 60 },
];

const norm = (value: number) => ((value % 360) + 360) % 360;
const separation = (a: number, b: number) => Math.abs(norm(a - b + 180) - 180);

export type TreeBody = { name: string; longitude: number };
export type TreeLeaf = { pair: [string, string]; midpoint: number; aspect: TreeAspect; symbol: string; orb: number };

/** Midpoint of the shorter arc between a and b. */
export function midpoint(a: number, b: number) {
  const diff = norm(b - a);
  return diff <= 180 ? norm(a + diff / 2) : norm(b + (360 - diff) / 2);
}

export function midpointTree(focus: TreeBody, bodies: TreeBody[], aspects: TreeAspect[], orb = 1.5): TreeLeaf[] {
  const selected = TREE_ASPECTS.filter((item) => aspects.includes(item.key));
  const others = bodies.filter((body) => body.name !== focus.name);
  const leaves: TreeLeaf[] = [];
  for (let i = 0; i < others.length; i += 1) {
    for (let j = i + 1; j < others.length; j += 1) {
      const mid = midpoint(others[i].longitude, others[j].longitude);
      let best: TreeLeaf | null = null;
      for (const aspect of selected) {
        // The far midpoint (mid + 180) is covered by conjunction ↔ opposition symmetry for hard aspects;
        // for the others both midpoints are tested.
        for (const point of [mid, norm(mid + 180)]) {
          const delta = Math.abs(separation(focus.longitude, point) - aspect.angle);
          if (delta <= orb && (!best || delta < best.orb)) best = { pair: [others[i].name, others[j].name], midpoint: point, aspect: aspect.key, symbol: aspect.symbol, orb: delta };
        }
      }
      if (best) leaves.push(best);
    }
  }
  return leaves.sort((a, b) => a.orb - b.orb);
}
