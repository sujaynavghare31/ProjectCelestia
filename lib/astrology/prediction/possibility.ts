// Possibility of marriage / children and quality of married life from the birth chart.
import { RULER, dignity, houseOf, sep, signOf, type PBody } from "./engine";

export type Possibility = { headline: string; level: "strong" | "good" | "delayed"; lines: string[]; life?: { headline: string; lines: string[] } };

const GOOD = [1, 2, 4, 5, 7, 9, 10, 11];
const hard = (a: number, b: number, orb = 6) => [0, 90, 180].some((x) => Math.abs(sep(a, b) - x) <= orb);
const soft = (a: number, b: number, orb = 6) => [0, 60, 120].some((x) => Math.abs(sep(a, b) - x) <= orb);

export function possibility(topic: "marriage" | "children", planets: PBody[], ascendant: number, cusps: number[]): Possibility {
  const lon = (n: string) => planets.find((p) => p.name === n)?.longitude;
  const house = (n: string) => { const l = lon(n); return l === undefined ? 0 : houseOf(l, cusps, ascendant); };
  const cusp = (h: number) => (cusps.length === 12 ? cusps[h - 1] : (signOf(ascendant) * 30 + (h - 1) * 30) % 360);
  const occ = (h: number) => ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu", "Uranus"].filter((n) => lon(n) !== undefined && house(n) === h);
  const lines: string[] = [];
  let s = 0;
  if (topic === "marriage") {
    const r7 = RULER[signOf(cusp(7))];
    const h = house(r7);
    if (GOOD.includes(h)) { s += 1; lines.push(`Ruler of the 7th (${r7}) in house ${h} — supports marriage.`); } else lines.push(`Ruler of the 7th (${r7}) in house ${h} — marriage may need more time or effort.`);
    const vd = dignity("Venus", lon("Venus") ?? 0);
    if (vd === "exalted" || vd === "own sign") { s += 1; lines.push(`Venus ${vd} — attraction and partnership are well supported.`); }
    else if (vd === "debilitated" || vd === "detriment") { s -= 1; lines.push(`Venus ${vd} — expectations in love need adjusting.`); }
    const o7 = occ(7);
    if (o7.some((n) => ["Jupiter", "Venus", "Mercury", "Moon"].includes(n))) { s += 1; lines.push(`${o7.filter((n) => ["Jupiter", "Venus", "Mercury", "Moon"].includes(n)).join(", ")} in the 7th — a caring partner and good chances of marriage.`); }
    if (o7.includes("Saturn")) { s -= 0.5; lines.push("Saturn in the 7th — marriage likely after some delay, but stable."); }
    const mal7 = o7.filter((n) => ["Mars", "Rahu", "Ketu", "Uranus"].includes(n));
    if (mal7.length) { s -= 1; lines.push(`${mal7.join(", ")} in the 7th — sudden turns or strong temperaments; careful matching helps.`); }
    const jup = lon("Jupiter"); if (jup !== undefined && soft(jup, cusp(7))) { s += 0.5; lines.push("Jupiter favours the 7th cusp — protection for marriage."); }
    const level = s >= 2 ? "strong" : s >= 0.5 ? "good" : "delayed";
    const headline = level === "strong" ? "Marriage: strong possibility" : level === "good" ? "Marriage: good possibility" : "Marriage: possible, likely after delay or effort";
    // Married life
    const ll: string[] = []; let q = 0;
    const ve = lon("Venus"), mo = lon("Moon");
    for (const m of ["Saturn", "Mars", "Uranus"]) { const l = lon(m); if (l !== undefined && ve !== undefined && hard(l, ve)) { q -= 1; ll.push(`${m} in hard aspect to Venus — ${m === "Saturn" ? "duties can cool affection; keep time for each other" : m === "Mars" ? "passion with quarrels; patience needed" : "need for freedom; avoid sudden decisions"}.`); } }
    for (const b of ["Jupiter", "Moon"]) { const l = lon(b); if (l !== undefined && ve !== undefined && b !== "Venus" && soft(l, ve)) { q += 1; ll.push(`${b} in harmony with Venus — warmth and mutual support.`); } }
    if (mo !== undefined && ve !== undefined && hard(mo, ve) && !soft(mo, ve)) { q -= 0.5; ll.push("Moon–Venus tension — emotional needs differ; talk openly."); }
    if (o7.some((n) => ["Jupiter", "Venus"].includes(n))) q += 1;
    if (mal7.length) q -= 1;
    const lifeHead = q >= 1 ? "Married life: harmonious and supportive" : q >= 0 ? "Married life: generally good, with normal ups and downs" : "Married life: needs understanding and patience";
    if (!ll.length) ll.push("No strong Venus aspects — married life follows the overall chart and effort of both partners.");
    return { headline, level, lines, life: { headline: lifeHead, lines: ll } };
  }
  const s5 = signOf(cusp(5));
  if ([3, 7, 11].includes(s5)) { s += 1; lines.push("5th cusp in a fruitful (water) sign — good promise of children."); }
  else if ([2, 4, 5].includes(s5)) { s -= 1; lines.push("5th cusp in a less fruitful sign — children may come later or with support."); }
  else lines.push("5th cusp in a moderately fruitful sign.");
  const jd = dignity("Jupiter", lon("Jupiter") ?? 0);
  if (jd === "exalted" || jd === "own sign") { s += 1; lines.push(`Jupiter ${jd} — strong blessing for children.`); }
  else if (jd === "debilitated") { s -= 1; lines.push("Jupiter debilitated — patience and support may be needed."); }
  const r5 = RULER[s5], h5 = house(r5);
  if (GOOD.includes(h5)) { s += 1; lines.push(`Ruler of the 5th (${r5}) in house ${h5} — supports progeny.`); } else lines.push(`Ruler of the 5th (${r5}) in house ${h5} — timing may be delayed.`);
  const o5 = occ(5);
  if (o5.some((n) => ["Jupiter", "Venus", "Moon"].includes(n))) { s += 1; lines.push(`${o5.filter((n) => ["Jupiter", "Venus", "Moon"].includes(n)).join(", ")} in the 5th — joy through children.`); }
  const m5 = o5.filter((n) => ["Saturn", "Mars", "Rahu", "Ketu", "Uranus"].includes(n));
  if (m5.length) { s -= 1; lines.push(`${m5.join(", ")} in the 5th — delays or fewer children are possible; medical guidance helps when planning.`); }
  const level = s >= 2 ? "strong" : s >= 0.5 ? "good" : "delayed";
  return { headline: level === "strong" ? "Children: strong possibility" : level === "good" ? "Children: good possibility" : "Children: possible, likely after delay or with support", level, lines };
}
