// Prediction engine: natal promise (house rulers, occupants, aspects, midpoint pictures) plus timing by
// solar-arc directions. Works in whatever zodiac the chart was cast in (nirayana or sayana).

export type PBody = { name: string; longitude: number; speed?: number };
export type PredictionTopic = "profession" | "education" | "health" | "marriage" | "children";
export type Picture = { point: string; pair: [string, string]; orb: number };
export type ArcHit = { mover: string; target: string; aspect: number; age: number; tone: "supportive" | "testing" | "active"; weight: number };

export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
export const RULER = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
const EXALT: Record<string, number> = { Sun: 0, Moon: 1, Mars: 9, Mercury: 5, Jupiter: 3, Venus: 11, Saturn: 6 };
const BENEFIC = new Set(["Jupiter", "Venus", "Moon", "Sun", "Mercury"]);
const MALEFIC = new Set(["Saturn", "Mars", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"]);
export const ASPECT_NAMES: Record<number, string> = { 0: "conjunction", 60: "sextile", 90: "square", 120: "trine", 180: "opposition" };

export const norm = (x: number) => ((x % 360) + 360) % 360;
export const sep = (a: number, b: number) => Math.abs(norm(a - b + 180) - 180);
export const signOf = (lon: number) => Math.floor(norm(lon) / 30);

/** Nearer midpoint of two longitudes. */
export function midpoint(a: number, b: number) {
  const d = norm(b - a);
  return d <= 180 ? norm(a + d / 2) : norm(b + (360 - d) / 2);
}

/** House (1–12) of a longitude from 12 cusp longitudes (any quadrant system); whole sign if cusps are missing. */
export function houseOf(lon: number, cusps: number[], ascendant: number) {
  if (cusps.length !== 12) return ((signOf(lon) - signOf(ascendant) + 12) % 12) + 1;
  for (let i = 0; i < 12; i += 1) {
    const start = cusps[i];
    const span = norm(cusps[(i + 1) % 12] - start);
    if (norm(lon - start) < span) return i + 1;
  }
  return 1;
}

export function dignity(name: string, lon: number) {
  const s = signOf(lon);
  if (EXALT[name] === s) return "exalted";
  if (EXALT[name] !== undefined && (EXALT[name] + 6) % 12 === s) return "debilitated";
  if (RULER[s] === name) return "own sign";
  if (RULER[(s + 6) % 12] === name) return "detriment";
  return "neutral";
}

const CORE = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"];

export function buildPoints(planets: PBody[], ascendant: number, mc: number, cusps: number[]) {
  const map = new Map<string, number>();
  for (const p of planets) if (CORE.includes(p.name)) map.set(p.name, norm(p.longitude));
  map.set("ASC", norm(ascendant)); map.set("MC", norm(mc)); map.set("DSC", norm(ascendant + 180)); map.set("IC", norm(mc + 180));
  if (cusps.length === 12) cusps.forEach((c, i) => { if (![0, 3, 6, 9].includes(i)) map.set(`H${i + 1}`, norm(c)); });
  return map;
}

/** Midpoint pictures: point = A/B (direct or opposite) within orb. */
export function midpointPictures(points: Map<string, number>, focus: string[], orb = 1.5): Picture[] {
  // Ketu is always opposite Rahu, so it would only duplicate Rahu pictures.
  const names = [...points.keys()].filter((n) => !n.startsWith("H") && n !== "DSC" && n !== "IC" && n !== "Ketu");
  const out: Picture[] = [];
  for (const f of focus) {
    const fl = points.get(f);
    if (fl === undefined) continue;
    for (let i = 0; i < names.length; i += 1) for (let j = i + 1; j < names.length; j += 1) {
      if (names[i] === f || names[j] === f) continue;
      const m = midpoint(points.get(names[i])!, points.get(names[j])!);
      const d = Math.min(sep(fl, m), sep(fl, m + 180));
      if (d <= orb) out.push({ point: f, pair: [names[i], names[j]], orb: d });
    }
  }
  return out.sort((a, b) => a.orb - b.orb);
}

/**
 * Solar-arc hits between `ageFrom` and `ageTo`. Every point moves by the arc (natal Sun speed in °/day ≈ °/year).
 * Movers aspect targets (planets, angles, cusps or "A/B" midpoints).
 */
export function solarArcHits(points: Map<string, number>, movers: string[], targets: string[], ageFrom: number, ageTo: number, sunSpeed: number) {
  const rate = sunSpeed > 0.9 && sunSpeed < 1.1 ? sunSpeed : 0.9856;
  const resolve = (t: string) => {
    if (t.includes("/")) { const [a, b] = t.split("/"); const la = points.get(a); const lb = points.get(b); return la === undefined || lb === undefined ? undefined : midpoint(la, lb); }
    return points.get(t);
  };
  const hits: ArcHit[] = [];
  for (const mover of movers) {
    const ml = points.get(mover);
    if (ml === undefined) continue;
    for (const target of targets) {
      if (target === mover) continue;
      const tl = resolve(target);
      if (tl === undefined) continue;
      const aspects = target.includes("/") ? [0, 180] : [0, 60, 90, 120, 180, 240, 270, 300];
      for (const a of aspects) {
        const arc = norm(tl + a - ml);
        const age = arc / rate;
        if (age < ageFrom || age > ageTo) continue;
        const aspect = a > 180 ? 360 - a : a;
        const soft = aspect === 60 || aspect === 120;
        const tone = MALEFIC.has(mover) || MALEFIC.has(target) ? (soft ? "active" : "testing") : soft || aspect === 0 ? "supportive" : "active";
        const weight = (aspect === 0 ? 3 : aspect === 180 ? 2.5 : aspect === 90 ? 2 : 1.5) + (BENEFIC.has(mover) ? 0.5 : 0) + (["ASC", "MC", "DSC", "IC"].includes(mover) ? 0.5 : 0);
        hits.push({ mover, target, aspect, age, tone, weight });
      }
    }
  }
  return hits.sort((a, b) => a.age - b.age);
}

export type TopicSpec = { label: string; houses: number[]; key: string[]; movers: string[]; targets: (ctx: { cuspRuler: (h: number) => string }) => string[]; transitTargets: (ctx: { cuspRuler: (h: number) => string }) => string[] };

export const TOPICS: Record<PredictionTopic, TopicSpec> = {
  profession: {
    label: "Profession & vocation", houses: [10, 6, 2, 11], key: ["MC", "Sun", "Saturn", "Jupiter"],
    movers: ["MC", "Sun", "Jupiter", "Saturn", "ASC", "Mars"],
    targets: ({ cuspRuler }) => ["MC", "Sun", "Jupiter", "Saturn", cuspRuler(10), "MC/Sun", "MC/Jupiter", "Sun/Jupiter", "Saturn/MC"],
    transitTargets: ({ cuspRuler }) => ["MC", "Sun", cuspRuler(10)],
  },
  education: {
    label: "Education", houses: [4, 5, 9, 3], key: ["Mercury", "Jupiter", "Moon"],
    movers: ["Mercury", "Jupiter", "Sun", "MC", "ASC"],
    targets: ({ cuspRuler }) => ["Mercury", "Jupiter", "H9", "H5", cuspRuler(9), cuspRuler(4), "Mercury/Jupiter", "Mercury/MC", "Sun/Mercury"],
    transitTargets: ({ cuspRuler }) => ["Mercury", "H9", cuspRuler(9)],
  },
  health: {
    label: "Health", houses: [1, 6, 8, 12], key: ["ASC", "Sun", "Moon", "Mars", "Saturn"],
    movers: ["Mars", "Saturn", "ASC", "Sun", "Moon", "Neptune", "Uranus"],
    targets: ({ cuspRuler }) => ["ASC", "Sun", "Moon", cuspRuler(1), "H6", "Sun/Moon", "Mars/Saturn", "ASC/Saturn"],
    transitTargets: ({ cuspRuler }) => ["ASC", "Sun", "Moon", cuspRuler(1)],
  },
  marriage: {
    label: "Marriage", houses: [7, 2, 11, 5], key: ["Venus", "Moon", "DSC", "Mars"],
    movers: ["Venus", "Sun", "Moon", "Jupiter", "ASC", "MC", "Mars"],
    targets: ({ cuspRuler }) => ["DSC", "Venus", "Mars", "Moon", cuspRuler(7), "Sun/Moon", "Venus/Mars", "ASC/Venus", "Venus/Jupiter"],
    transitTargets: ({ cuspRuler }) => ["DSC", "Venus", cuspRuler(7)],
  },
  children: {
    label: "Children", houses: [5, 9, 11, 2], key: ["Jupiter", "Moon", "Venus", "H5"],
    movers: ["Jupiter", "Moon", "Sun", "Venus", "ASC", "MC"],
    targets: ({ cuspRuler }) => ["H5", "Jupiter", "Moon", cuspRuler(5), "Moon/Jupiter", "Venus/Jupiter", "Sun/Moon", "ASC/Jupiter"],
    transitTargets: ({ cuspRuler }) => ["H5", "Jupiter", cuspRuler(5)],
  },
};

export const VOCATION: Record<string, string> = {
  Sun: "government, administration, leadership, politics, management",
  Moon: "public dealing, hospitality, nursing, food, dairy, travel, care work",
  Mars: "engineering, defence, police, surgery, sports, construction, machinery",
  Mercury: "commerce, accounts, writing, IT/software, communication, teaching languages, trading",
  Jupiter: "teaching, law, finance, banking, advisory, religion, publishing",
  Venus: "arts, fashion, design, media, luxury goods, hospitality, beauty, vehicles",
  Saturn: "labour-intensive industry, mining, oil, real estate, research, public service, logistics",
  Rahu: "technology, foreign companies, aviation, electronics, unconventional fields",
  Ketu: "research, programming, occult, spirituality, medicine (alternative)",
  Uranus: "technology, aviation, innovation, start-ups, electronics",
  Neptune: "film, music, chemicals, pharma, healing, maritime",
  Pluto: "investigation, surgery, insurance, finance in crises, mining",
};
export const STUDY: Record<string, string> = {
  Sun: "administration, political science, medicine",
  Moon: "nursing, psychology, hotel management, food science",
  Mars: "engineering, defence, surgery, sports science",
  Mercury: "commerce, mathematics, computer science, languages, journalism",
  Jupiter: "law, finance, philosophy, teaching, management",
  Venus: "fine arts, design, music, fashion, media",
  Saturn: "civil/mining engineering, geology, research, history",
  Rahu: "computer science, electronics, foreign languages, aviation",
  Ketu: "research, mathematics, coding, spiritual studies",
  Uranus: "technology, aeronautics", Neptune: "film, chemistry, pharmacy", Pluto: "forensics, research, medicine",
};
export const BODY_PART = ["head, face, brain", "throat, neck, thyroid", "shoulders, arms, lungs, nerves", "chest, stomach, breasts", "heart, spine, upper back", "intestines, digestion", "kidneys, lower back, skin", "reproductive and excretory organs", "hips, thighs, liver", "knees, bones, joints, teeth", "calves, ankles, circulation", "feet, lymph, immunity"];
const ELEMENT = ["fire", "earth", "air", "water"];

export type PlanetFact = { name: string; sign: string; house: number; dignity: string; retro: boolean };

export function analyseTopic(topic: PredictionTopic, planets: PBody[], ascendant: number, mc: number, cusps: number[]) {
  const points = buildPoints(planets, ascendant, mc, cusps);
  const cuspLon = (h: number) => (cusps.length === 12 ? cusps[h - 1] : norm(signOf(ascendant) * 30 + (h - 1) * 30));
  const cuspRuler = (h: number) => RULER[signOf(cuspLon(h))];
  const spec = TOPICS[topic];
  const facts = (name: string): PlanetFact | null => {
    const lon = points.get(name);
    if (lon === undefined) return null;
    return { name, sign: SIGNS[signOf(lon)], house: houseOf(lon, cusps, ascendant), dignity: dignity(name, lon), retro: (planets.find((p) => p.name === name)?.speed ?? 0) < 0 };
  };
  const occupants = (h: number) => planets.filter((p) => CORE.includes(p.name) && houseOf(p.longitude, cusps, ascendant) === h).map((p) => p.name);
  const houses = spec.houses.map((h) => ({ house: h, sign: SIGNS[signOf(cuspLon(h))], ruler: cuspRuler(h), rulerFacts: facts(cuspRuler(h)), occupants: occupants(h) }));
  const keyFacts = spec.key.map((k) => facts(k)).filter(Boolean) as PlanetFact[];
  const aspectsTo = (target: string, orb = 6) => {
    const tl = points.get(target);
    if (tl === undefined) return [] as Array<{ planet: string; aspect: string; orb: number }>;
    return planets.filter((p) => CORE.includes(p.name) && p.name !== target).flatMap((p) => [0, 60, 90, 120, 180].map((a) => ({ planet: p.name, aspect: ASPECT_NAMES[a], orb: Math.abs(sep(p.longitude, tl) - a) })).filter((x) => x.orb <= orb)).sort((a, b) => a.orb - b.orb);
  };
  const pictures = midpointPictures(points, spec.key.filter((k) => !k.startsWith("H")));
  const notes: string[] = [];
  const score = new Map<string, number>();
  const add = (n: string, v: number) => { if (CORE.includes(n)) score.set(n, (score.get(n) ?? 0) + v); };

  if (topic === "profession") {
    add(cuspRuler(10), 3);
    occupants(10).forEach((n) => add(n, 3));
    aspectsTo("MC", 5).forEach((x) => add(x.planet, x.aspect === "conjunction" ? 3 : 1.5));
    occupants(6).forEach((n) => add(n, 1)); add(cuspRuler(6), 1);
    pictures.filter((p) => p.point === "MC").forEach((p) => p.pair.forEach((n) => add(n, 1)));
    const el = [0, 0, 0, 0];
    planets.filter((p) => ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"].includes(p.name)).forEach((p) => { el[signOf(p.longitude) % 4] += 1; });
    el[signOf(ascendant) % 4] += 1; el[signOf(mc) % 4] += 1;
    const top = el.indexOf(Math.max(...el));
    notes.push(`Element emphasis: ${ELEMENT[top]} (${el.map((v, i) => `${ELEMENT[i]} ${v}`).join(", ")}) — ${["initiative, leadership, competitive work", "practical, structured, financial or technical work", "ideas, communication, networking, analysis", "people-care, creative, intuitive or service work"][top]}.`);
    const mcR = facts(cuspRuler(10));
    if (mcR) notes.push(`Ruler of the 10th (${mcR.name}) is in ${mcR.sign}, house ${mcR.house} (${mcR.dignity}) — career develops through house ${mcR.house} matters.`);
  }
  if (topic === "education") {
    ["Mercury", "Jupiter"].forEach((n) => add(n, 2));
    [4, 5, 9].forEach((h) => { add(cuspRuler(h), 2); occupants(h).forEach((n) => add(n, 2)); });
    const me = facts("Mercury"); const ju = facts("Jupiter");
    if (me) notes.push(`Mercury (learning, memory) in ${me.sign}, house ${me.house}, ${me.dignity}${me.retro ? ", retrograde (revision-based learner)" : ""}.`);
    if (ju) notes.push(`Jupiter (higher knowledge) in ${ju.sign}, house ${ju.house}, ${ju.dignity}.`);
    const malefic9 = occupants(9).filter((n) => MALEFIC.has(n));
    if (malefic9.length) notes.push(`${malefic9.join(", ")} in the 9th: breaks or changes of stream in higher studies are possible; persistence pays.`);
    if (occupants(4).some((n) => BENEFIC.has(n))) notes.push("Benefics in the 4th support school education and a calm study environment.");
  }
  if (topic === "health") {
    const asc = signOf(ascendant);
    notes.push(`Ascendant ${SIGNS[asc]}: physique and vitality linked to the ${BODY_PART[asc]}.`);
    const el = [0, 0, 0, 0];
    [...planets.filter((p) => ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"].includes(p.name)).map((p) => p.longitude), ascendant].forEach((l) => { el[signOf(l) % 4] += 1; });
    const dosha = el[0] >= Math.max(el[1], el[2], el[3]) ? "Pitta (fire)" : el[2] >= Math.max(el[1], el[3]) ? "Vata (air)" : "Kapha (earth/water)";
    notes.push(`Element balance ${el.map((v, i) => `${ELEMENT[i]} ${v}`).join(", ")} → constitution leans towards ${dosha}.`);
    for (const lum of ["Sun", "Moon", "ASC"]) {
      const hard = aspectsTo(lum, 5).filter((x) => MALEFIC.has(x.planet) && ["conjunction", "square", "opposition"].includes(x.aspect));
      if (hard.length) notes.push(`${lum === "ASC" ? "Ascendant" : lum} under pressure from ${hard.map((h) => `${h.planet} ${h.aspect} (${h.orb.toFixed(1)}°)`).join(", ")} — area of the ${BODY_PART[signOf(points.get(lum)!)]} needs routine care.`);
    }
    occupants(6).forEach((n) => notes.push(`${n} in the 6th: sensitive area — ${BODY_PART[signOf(points.get(n)!)]}.`));
    [6, 8, 12].forEach((h) => occupants(h).forEach((n) => add(n, 1)));
  }
  if (topic === "marriage") {
    add("Venus", 2); add(cuspRuler(7), 3); occupants(7).forEach((n) => add(n, 3));
    const sevenM = occupants(7).filter((n) => MALEFIC.has(n));
    if (occupants(7).includes("Saturn")) notes.push("Saturn in the 7th: marriage tends to come after effort or a little later, but is durable once settled.");
    if (sevenM.some((n) => n === "Mars")) notes.push("Mars in the 7th (manglik factor in this house system): compatibility matching is advisable.");
    if (occupants(7).some((n) => n === "Jupiter" || n === "Venus")) notes.push("Benefic in the 7th: supportive, cultured partner indicated.");
    const ve = facts("Venus");
    if (ve) notes.push(`Venus in ${ve.sign}, house ${ve.house} (${ve.dignity}).`);
    const r7 = facts(cuspRuler(7));
    if (r7) notes.push(`Ruler of the 7th (${r7.name}) in house ${r7.house}${[6, 8, 12].includes(r7.house) ? " — a dusthana: delays or adjustment needed" : [1, 5, 7, 11].includes(r7.house) ? " — favourable placement" : ""}.`);
  }
  if (topic === "children") {
    const s5 = signOf(cuspLon(5));
    const fruitful = [3, 7, 11].includes(s5), barren = [2, 4, 5].includes(s5);
    notes.push(`5th cusp in ${SIGNS[s5]} — ${fruitful ? "a fruitful sign (good promise)" : barren ? "a less fruitful sign (children may come later or need support)" : "a moderately fruitful sign"}.`);
    const ju = facts("Jupiter");
    if (ju) notes.push(`Jupiter (putra karaka) in ${ju.sign}, house ${ju.house}, ${ju.dignity}${ju.dignity === "debilitated" ? " — remedial support is traditionally advised" : ""}.`);
    const r5 = facts(cuspRuler(5));
    if (r5) notes.push(`Ruler of the 5th (${r5.name}) in house ${r5.house}${[6, 8, 12].includes(r5.house) ? " — delays possible" : ""}.`);
    const m5 = occupants(5).filter((n) => MALEFIC.has(n));
    if (m5.length) notes.push(`${m5.join(", ")} in the 5th: timing may be delayed; medical guidance is worthwhile when planning.`);
    add("Jupiter", 2); add(cuspRuler(5), 2); occupants(5).forEach((n) => add(n, 2));
    const sun = points.get("Sun") ?? 0, moon = points.get("Moon") ?? 0, ve = points.get("Venus") ?? 0, ma = points.get("Mars") ?? 0, jup = points.get("Jupiter") ?? 0;
    const beeja = norm(sun + jup + ve), kshetra = norm(moon + ma + jup);
    const nav = (l: number) => Math.floor(norm(l) / (30 / 9)) % 12;
    notes.push(`Beeja sphuta ${SIGNS[signOf(beeja)]} (navamsa ${SIGNS[nav(beeja)]}) — ${signOf(beeja) % 2 === 0 && nav(beeja) % 2 === 0 ? "odd sign & odd navamsa: strong" : signOf(beeja) % 2 === 0 || nav(beeja) % 2 === 0 ? "moderate" : "weak"} (male chart).`);
    notes.push(`Kshetra sphuta ${SIGNS[signOf(kshetra)]} (navamsa ${SIGNS[nav(kshetra)]}) — ${signOf(kshetra) % 2 === 1 && nav(kshetra) % 2 === 1 ? "even sign & even navamsa: strong" : signOf(kshetra) % 2 === 1 || nav(kshetra) % 2 === 1 ? "moderate" : "weak"} (female chart).`);
  }
  const ranked = [...score.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n]) => n);
  return { spec, points, houses, keyFacts, pictures, notes, ranked, cuspRuler, targets: spec.targets({ cuspRuler }), transitTargets: spec.transitTargets({ cuspRuler }) };
}

// ---------------- Jaimini longevity (three pairs) ----------------
export type Ayu = "Alpa (short)" | "Madhya (middle)" | "Deergha (long)";
const modality = (sign: number) => (["movable", "fixed", "dual"] as const)[sign % 3];
export function ayuOfPair(a: number, b: number): Ayu {
  const m = [modality(a), modality(b)].sort().join("+");
  if (m === "movable+movable" || m === "dual+fixed") return "Deergha (long)";
  if (m === "fixed+movable" || m === "dual+dual") return "Madhya (middle)";
  return "Alpa (short)"; // movable+dual, fixed+fixed
}
export function jaiminiLongevity(input: { lagnaSign: number; moonSign: number; saturnSign: number; horaLagnaSign: number; planetSign: (name: string) => number }) {
  const lagnaLord = RULER[input.lagnaSign], eighthLord = RULER[(input.lagnaSign + 7) % 12];
  const raw: Array<[string, number, number]> = [
    [`Lagna lord (${lagnaLord}) & 8th lord (${eighthLord})`, input.planetSign(lagnaLord), input.planetSign(eighthLord)],
    ["Saturn & Moon", input.saturnSign, input.moonSign],
    ["Lagna & Hora Lagna", input.lagnaSign, input.horaLagnaSign],
  ];
  const pairs = raw.map(([label, a, b]) => ({ label, signs: [a, b] as [number, number], result: ayuOfPair(a, b) }));
  const counts = new Map<Ayu, number>();
  pairs.forEach((p) => counts.set(p.result, (counts.get(p.result) ?? 0) + 1));
  const majority = [...counts.entries()].find(([, n]) => n >= 2)?.[0];
  // All three differ: Jaimini prefers the Lagna–Hora Lagna pair, or Saturn–Moon when the Moon is in the 1st/7th.
  const moonKendra = [0, 6].includes((input.moonSign - input.lagnaSign + 12) % 12);
  const final = majority ?? (moonKendra ? pairs[1].result : pairs[2].result);
  return { pairs, final, rule: majority ? "majority of the three pairs" : moonKendra ? "all differ, Moon in 1st/7th → Saturn & Moon pair" : "all differ → Lagna & Hora Lagna pair" };
}
