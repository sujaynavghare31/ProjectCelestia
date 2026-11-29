// Western aspect patterns from the aspect hits: T-square, Grand Cross (Grand Square),
// Grand Trine, Kite, Yod, Mystic Rectangle and Mystic Triangle (minor grand trine).
import { calculateAspects, type AspectBody } from "./calc";
import { DEFAULT_ORBS, type AspectKey, type OrbSettings } from "./aspectSet";

export type PatternType = "T-Square" | "Grand Cross" | "Grand Trine" | "Kite" | "Yod" | "Mystic Rectangle" | "Mystic Triangle";

export type AspectPattern = {
  type: PatternType;
  members: string[];
  apex?: string;
  maxOrb: number;
  description: string;
};

export const PATTERN_INFO: Record<PatternType, { aka: string; meaning: string }> = {
  "T-Square": { aka: "", meaning: "Two planets in opposition, both square a third (apex): tension and drive focused through the apex." },
  "Grand Cross": { aka: "Grand Square", meaning: "Two oppositions linked by four squares: strong pressure from four directions, great resilience." },
  "Grand Trine": { aka: "", meaning: "Three planets mutually trine: natural talent and ease in one element." },
  Kite: { aka: "", meaning: "Grand trine plus a planet opposite one corner (sextile the other two): talent given direction." },
  Yod: { aka: "Finger of God", meaning: "Two planets in sextile, both quincunx a third (apex): a fated adjustment or special mission." },
  "Mystic Rectangle": { aka: "Mystic Square", meaning: "Two oppositions joined by alternating trines and sextiles: practical mysticism, balanced tension." },
  "Mystic Triangle": { aka: "Minor Grand Trine", meaning: "A trine with a third planet sextile both ends: talent with an easy outlet." },
};

const PATTERN_ASPECTS = new Set<AspectKey>(["opposition", "square", "trine", "sextile", "quincunx"]);

export function findPatterns(bodies: AspectBody[], orbs: OrbSettings = DEFAULT_ORBS): AspectPattern[] {
  const hits = calculateAspects(bodies, PATTERN_ASPECTS, orbs, true);
  const index = new Map<string, { aspect: AspectKey; orb: number }>();
  for (const hit of hits) {
    index.set(`${hit.a}|${hit.b}`, { aspect: hit.aspect, orb: Math.abs(hit.orb) });
    index.set(`${hit.b}|${hit.a}`, { aspect: hit.aspect, orb: Math.abs(hit.orb) });
  }
  const ids = bodies.map((body) => body.id);
  const nameOf = new Map(bodies.map((body) => [body.id, body.name]));
  const has = (a: string, b: string, aspect: AspectKey) => index.get(`${a}|${b}`)?.aspect === aspect;
  const orbOf = (pairs: Array<[string, string]>) => Math.max(...pairs.map(([a, b]) => index.get(`${a}|${b}`)?.orb ?? 0));
  const seen = new Set<string>();
  const patterns: AspectPattern[] = [];
  const add = (type: PatternType, members: string[], pairs: Array<[string, string]>, apex?: string) => {
    const key = `${type}:${[...members].sort().join(",")}:${apex ?? ""}`;
    if (seen.has(key)) return;
    seen.add(key);
    patterns.push({ type, members: members.map((id) => nameOf.get(id) ?? id), apex: apex ? nameOf.get(apex) : undefined, maxOrb: orbOf(pairs), description: PATTERN_INFO[type].meaning });
  };

  for (let i = 0; i < ids.length; i += 1) {
    for (let j = i + 1; j < ids.length; j += 1) {
      const [a, b] = [ids[i], ids[j]];
      for (const c of ids) {
        if (c === a || c === b) continue;
        if (has(a, b, "opposition") && has(c, a, "square") && has(c, b, "square")) add("T-Square", [a, b, c], [[a, b], [c, a], [c, b]], c);
        if (has(a, b, "sextile") && has(c, a, "quincunx") && has(c, b, "quincunx")) add("Yod", [a, b, c], [[a, b], [c, a], [c, b]], c);
        if (has(a, b, "trine") && has(c, a, "sextile") && has(c, b, "sextile")) add("Mystic Triangle", [a, b, c], [[a, b], [c, a], [c, b]], c);
        if (c > b && has(a, b, "trine") && has(b, c, "trine") && has(a, c, "trine")) {
          add("Grand Trine", [a, b, c], [[a, b], [b, c], [a, c]]);
          for (const d of ids) {
            if ([a, b, c].includes(d)) continue;
            for (const [opp, s1, s2] of [[a, b, c], [b, a, c], [c, a, b]] as const) {
              if (has(d, opp, "opposition") && has(d, s1, "sextile") && has(d, s2, "sextile")) add("Kite", [a, b, c, d], [[a, b], [b, c], [a, c], [d, opp], [d, s1], [d, s2]], d);
            }
          }
        }
      }
    }
  }

  // Four-body patterns built from two oppositions.
  const oppositions = hits.filter((hit) => hit.aspect === "opposition");
  for (let i = 0; i < oppositions.length; i += 1) {
    for (let j = i + 1; j < oppositions.length; j += 1) {
      const [a, b] = [oppositions[i].a, oppositions[i].b];
      const [c, d] = [oppositions[j].a, oppositions[j].b];
      if (new Set([a, b, c, d]).size < 4) continue;
      const sides: Array<[string, string]> = [[a, c], [c, b], [b, d], [d, a]];
      const opp: Array<[string, string]> = [[a, b], [c, d]];
      if (sides.every(([x, y]) => has(x, y, "square"))) add("Grand Cross", [a, b, c, d], [...opp, ...sides]);
      const kinds = sides.map(([x, y]) => index.get(`${x}|${y}`)?.aspect);
      const alternating = (kinds[0] === "trine" && kinds[1] === "sextile" && kinds[2] === "trine" && kinds[3] === "sextile")
        || (kinds[0] === "sextile" && kinds[1] === "trine" && kinds[2] === "sextile" && kinds[3] === "trine");
      if (alternating) add("Mystic Rectangle", [a, b, c, d], [...opp, ...sides]);
    }
  }

  const order: PatternType[] = ["Grand Cross", "T-Square", "Yod", "Kite", "Grand Trine", "Mystic Rectangle", "Mystic Triangle"];
  return patterns.sort((x, y) => order.indexOf(x.type) - order.indexOf(y.type) || x.maxOrb - y.maxOrb);
}
