// Port of Vocation_Calculator.xlsx (Calc + Report sheets): scores the seven planets' testimony for career.
import { VOCATION_TABLES as T } from "./vocationTables.generated";

const PLANETS = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const;
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const W = T.weights as Record<string, number>;
const norm = (x: number) => ((x % 360) + 360) % 360;
const dist = (a: number, b: number) => Math.min(norm(a - b), 360 - norm(a - b));
const nearAspect = (d: number, orb: number) => Math.min(Math.abs(d - 60), Math.abs(d - 90), Math.abs(d - 120), Math.abs(d - 180)) <= orb;

export type VocationRow = { planet: string; total: number; house: number; sign: string; dignity: string; reasons: string[] };

/** positions: Sun…Saturn longitudes; cusps: 12 cusp longitudes (cusp 1 = Ascendant, cusp 10 = MC). */
export function vocationReport(positions: Record<string, number>, cusps: number[]) {
  const mc = cusps[9];
  const mcSign = Math.floor(norm(mc) / 30);
  const mcDeg = norm(mc) - mcSign * 30;
  const houseOf = (l: number) => {
    for (let i = 0; i < 12; i += 1) if (norm(l - cusps[i]) < norm(cusps[(i + 1) % 12] - cusps[i])) return i + 1;
    return 0;
  };
  const sun = positions.Sun, moon = positions.Moon;
  const sect = houseOf(sun) >= 7 ? "Day" : "Night";
  // Almuten of the MC: domicile 5, exaltation 4, triplicity 3, term 2, face 1.
  const termIdx = (() => { let k = 0; T.termStart[mcSign].forEach((s, i) => { if (mcDeg >= s) k = i; }); return k; })();
  const almutenScore = (p: string) => (T.ruler[mcSign] === p ? 5 : 0) + (T.exalt[mcSign] === p ? 4 : 0)
    + ((sect === "Day" ? T.tripDay[mcSign] : T.tripNight[mcSign]) === p ? 3 : 0)
    + (T.termRul[mcSign][termIdx] === p ? 2 : 0) + (T.face[mcSign][Math.min(2, Math.floor(mcDeg / 10))] === p ? 1 : 0);
  const almScores = PLANETS.map((p) => almutenScore(p));
  const almuten = PLANETS[almScores.indexOf(Math.max(...almScores))];
  const rulerOfCusp = (h: number) => T.ruler[Math.floor(norm(cusps[h - 1]) / 30)];

  const rows: VocationRow[] = PLANETS.map((p) => {
    const l = norm(positions[p]);
    const s = Math.floor(l / 30);
    const house = houseOf(l);
    const dignity = T.ruler[s] === p ? "Domicile" : T.exalt[s] === p ? "Exaltation" : T.det[s] === p ? "Detriment" : T.fall[s] === p ? "Fall" : "-";
    const parts: Array<[boolean, number, string]> = [
      [T.ruler[mcSign] === p, W["MC ruler"], "MC ruler"],
      [house === 10, W["Planet in 10th house"], "in 10th"],
      [dist(l, mc) <= 5, W["Conjunct MC (within 5°)"], "conj MC"],
      [p === almuten, W["Almuten of MC"], "almuten MC"],
      [nearAspect(dist(l, mc), 5), W["Aspect to MC (within 5°)"], "aspects MC"],
      [house === 1, W["In 1st house"], "in 1st"],
      [house === 4 || house === 7, W["In 4th or 7th house"], "angular 4th/7th"],
      [rulerOfCusp(1) === p, W["Ascendant ruler"], "Asc ruler"],
      [rulerOfCusp(6) === p, W["6th ruler"], "6th ruler"],
      [house === 6, W["In 6th house"], "in 6th"],
      [rulerOfCusp(2) === p, W["2nd ruler"], "2nd ruler"],
      [house === 2, W["In 2nd house"], "in 2nd"],
      [dignity === "Domicile" || dignity === "Exaltation", W["Domicile or exaltation"], "dignified"],
      [dignity === "Detriment" || dignity === "Fall", W["Detriment or fall"], "debilitated"],
      [p === "Mercury" || p === "Venus" || p === "Mars", W["Ptolemy's planets of action (Mercury, Venus, Mars)"], "planet of action"],
      [p !== "Sun" && p !== "Moon" && norm(sun - l) < 180, W["Oriental of the Sun"], "oriental"],
      [p !== "Sun" && dist(l, sun) <= 8.5, W["Combust (within 8°30′ of Sun)"], "combust"],
      [p !== "Moon" && (dist(l, moon) <= 6 || nearAspect(dist(l, moon), 6)), W["Aspect to Moon (within 6°)"], "aspects Moon"],
    ];
    const hit = parts.filter(([ok]) => ok);
    return { planet: p, total: hit.reduce((sum, [, w]) => sum + w, 0), house, sign: SIGNS[s], dignity, reasons: hit.map(([, , r]) => r) };
  });
  const ranked = [...rows].sort((a, b) => b.total - a.total || PLANETS.indexOf(a.planet as never) - PLANETS.indexOf(b.planet as never));
  const top = ranked.slice(0, 3);
  const idx = (p: string) => T.plNames.indexOf(p as never) + 1;
  const pair = (a: string, b: string) => T.pairCareer[T.pairKey.indexOf(`${Math.min(idx(a), idx(b))}-${Math.max(idx(a), idx(b))}` as never)];
  const career = (p: string) => T.plCareer[T.plNames.indexOf(p as never)];
  const theme = (p: string) => T.plKey[T.plNames.indexOf(p as never)];
  // Element / modality: Sun and Moon count 2, other planets 1, Ascendant and MC signs 1 each.
  const tally = (key: "elem" | "mod", names: readonly string[]) => {
    const score = Object.fromEntries(names.map((n) => [n, 0])) as Record<string, number>;
    PLANETS.forEach((p) => { score[T[key][Math.floor(norm(positions[p]) / 30)]] += p === "Sun" || p === "Moon" ? 2 : 1; });
    score[T[key][Math.floor(norm(cusps[0]) / 30)]] += 1;
    score[T[key][mcSign]] += 1;
    return names.reduce((best, n) => (score[n] > score[best] ? n : best), names[0]);
  };
  const elem = tally("elem", T.elemNames);
  const mod = tally("mod", T.modNames);
  const mcRuler = T.ruler[mcSign];
  const mcRulerHouse = rows.find((r) => r.planet === mcRuler)!.house;
  return {
    sect, almuten, rows, top,
    careers: top.map((r) => ({ planet: r.planet, theme: theme(r.planet), careers: career(r.planet) })),
    combos: [[0, 1], [0, 2], [1, 2]].map(([a, b]) => ({ planets: `${top[a].planet} + ${top[b].planet}`, careers: pair(top[a].planet, top[b].planet) })),
    mcSign: SIGNS[mcSign], mcThemes: T.mcCareer[mcSign], mcRuler, mcRulerHouse, mcRulerMeaning: T.houseMeaning[mcRulerHouse - 1],
    almutenCareers: career(almuten),
    sixth: { sign: SIGNS[Math.floor(norm(cusps[5]) / 30)], themes: T.mcCareer[Math.floor(norm(cusps[5]) / 30)] },
    second: { sign: SIGNS[Math.floor(norm(cusps[1]) / 30)], themes: T.mcCareer[Math.floor(norm(cusps[1]) / 30)] },
    element: elem, elementStyle: T.elemStyle[T.elemNames.indexOf(elem as never)],
    modality: mod, modalityStyle: T.modStyle[T.modNames.indexOf(mod as never)],
    bestFit: pair(top[0].planet, top[1].planet),
  };
}
