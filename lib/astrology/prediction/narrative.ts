// Turns the technical engines (midpoint timing, vocation scoring, medical rules, Mrityu Bhaga, transits)
// into plain-language predictions: summary, past, current and upcoming periods, and suggestions.
import { analyseTopic, RULER, SIGNS, STUDY, type PredictionTopic } from "./engine";
import { evaluateDiseases } from "./medicalSheet";
import { midpoints, solarArcEvents, toShortPoints, transitsToMidpoints, type SAEvent } from "./midpointTiming";
import { mrityuBhaga } from "./mrityuBhaga";
import { vocationReport } from "./vocation";

export type Tone = "favourable" | "challenging" | "eventful";
export type Period = { start: number; end: number; tone: Tone; headline: string; themes: string[]; weight: number; source: "life" | "transit" };
export type SlowTransit = { planet: string; target: string; aspect: number; start: string; end: string; exact: string };
export type TopicNarrative = { summary: string[]; promise: string[]; past: Period[]; current: Period[]; upcoming: Period[]; suggestions: string[]; extra?: Record<string, unknown> };

const THEME: Record<string, string> = {
  Su: "recognition and authority", Mo: "home, family and feelings", Me: "communication, studies and paperwork", Ve: "love, comfort and money",
  Ma: "energy, competition and haste", Ju: "growth, luck and guidance", Sa: "responsibility, effort and delays", Ra: "ambition and foreign links",
  Ur: "sudden change", Ne: "inspiration or confusion", Pl: "deep transformation", As: "personal life and health", MC: "career and status",
};
const BENEFIC = new Set(["Ju", "Ve"]);
const MALEFIC = new Set(["Sa", "Ma", "Ur", "Pl", "Ne", "Ra"]);
const SHORT_OF: Record<string, string> = { Sun: "Su", Moon: "Mo", Mercury: "Me", Venus: "Ve", Mars: "Ma", Jupiter: "Ju", Saturn: "Sa" };

const HEADLINES: Record<PredictionTopic, Record<Tone, string>> = {
  profession: { favourable: "Career rise: promotion, new role, recognition or a good job offer", challenging: "Pressure at work: extra responsibility, changes or slow progress — stay patient", eventful: "Important career developments: change of role, employer or direction" },
  education: { favourable: "Good period for studies, exams, admissions and new courses", challenging: "Studies need more effort; distractions or breaks possible — keep a routine", eventful: "Change in the field or place of study; important academic decisions" },
  health: { favourable: "Good vitality and recovery; a good time to start healthy habits", challenging: "Take extra care of health; avoid stress, overwork and risky activities", eventful: "Health needs attention: routine check-ups and rest are advised" },
  marriage: { favourable: "Good period for love and commitment — a relationship can begin, deepen or be formalised", challenging: "Relationship needs patience; misunderstandings or delays possible — avoid hasty decisions", eventful: "Important relationship developments: meetings, proposals or decisions" },
  children: { favourable: "Favourable for conception, childbirth or good news about children", challenging: "Children-related matters need patience and care; plan with medical advice", eventful: "Important developments concerning children or family growth" },
};

function topicPoints(topic: PredictionTopic, ruler: (h: number) => string, female: boolean): string[] {
  const r = (h: number) => SHORT_OF[ruler(h)] ?? "";
  switch (topic) {
    case "profession": return ["MC", "Su", "Sa", "Ju", r(10)];
    case "education": return ["Me", "Ju", r(4), r(9)];
    case "health": return ["As", "Su", "Mo", r(1)];
    case "marriage": return female ? ["Ju", "Ve", "Mo", r(7)] : ["Ve", "Mo", r(7)];
    default: return ["Ju", "Mo", r(5)];
  }
}

function toneOf(names: string[], aspect: number): Tone {
  const b = names.some((n) => BENEFIC.has(n));
  const m = names.some((n) => MALEFIC.has(n));
  if (b && !m) return "favourable";
  if (m && !b) return aspect === 1 || aspect === 7 ? "eventful" : "challenging";
  return "eventful";
}

/** Group events of a topic into periods (events within ~5 months merge). */
function cluster(events: Array<{ ms: number; tone: Tone; names: string[]; weight: number }>, topic: PredictionTopic, source: Period["source"]): Period[] {
  const out: Period[] = [];
  const GAP = 150 * 86400000;
  for (const e of events.sort((a, b) => a.ms - b.ms)) {
    const last = out[out.length - 1];
    if (last && e.ms - last.end <= GAP && e.ms - last.start <= 540 * 86400000) {
      last.end = Math.max(last.end, e.ms); last.weight += e.weight;
      e.names.forEach((n) => { if (THEME[n] && !last.themes.includes(THEME[n])) last.themes.push(THEME[n]); });
      (last as Period & { tones: Tone[] }).tones.push(e.tone);
    } else {
      out.push(Object.assign({ start: e.ms, end: e.ms, tone: e.tone, headline: "", themes: e.names.map((n) => THEME[n]).filter(Boolean).filter((t, i, a) => a.indexOf(t) === i), weight: e.weight, source }, { tones: [e.tone] }));
    }
  }
  for (const p of out as Array<Period & { tones: Tone[] }>) {
    const count = (t: Tone) => p.tones.filter((x) => x === t).length;
    p.tone = count("favourable") > count("challenging") ? "favourable" : count("challenging") > count("favourable") ? "challenging" : "eventful";
    p.headline = HEADLINES[topic][p.tone];
    p.start -= 45 * 86400000; p.end += 45 * 86400000; // dates are approximate
    delete (p as Partial<typeof p>).tones;
  }
  return out;
}

export type NarrativeInput = {
  topic: PredictionTopic;
  planets: Array<{ name: string; longitude: number; speed?: number }>;
  ascendant: number; mc: number; cusps: number[];
  birthMs: number; nowMs: number; female: boolean;
  transitNow?: Array<{ name: string; longitude: number }>;
  slow?: SlowTransit[];
  gulika?: number;
  alreadyHas?: boolean;
};

export function topicNarrative(input: NarrativeInput): TopicNarrative {
  const { topic, planets, ascendant, mc, cusps, birthMs, nowMs } = input;
  const named = Object.fromEntries(planets.map((p) => [p.name, p.longitude]));
  const pts = toShortPoints({ ...named, ASC: ascendant, MC: mc });
  const a = analyseTopic(topic, planets, ascendant, mc, cusps);
  const focus = new Set(topicPoints(topic, a.cuspRuler, input.female).filter(Boolean));
  const YEAR = 365.2422 * 86400000;
  const relevant = (e: SAEvent) => {
    const [x, y] = e.pair.split("/");
    const names = [e.directed, x, y];
    const hits = names.filter((n) => focus.has(n)).length;
    return hits >= 2 || (hits === 1 && (e.aspect === 0 || e.aspect === 4) && names.some((n) => BENEFIC.has(n) || MALEFIC.has(n) || n === "As" || n === "MC"));
  };
  const toEvent = (e: SAEvent) => {
    const names = [e.directed, ...e.pair.split("/")];
    return { ms: e.ms, tone: toneOf(names, e.aspect), names, weight: e.aspect === 0 || e.aspect === 4 ? 3 : e.aspect === 2 || e.aspect === 6 ? 2 : 1 };
  };
  const pastFrom = Math.max(birthMs + 14 * YEAR, nowMs - 15 * YEAR);
  const past = cluster(solarArcEvents(pts, birthMs, pastFrom, nowMs - 0.5 * YEAR).filter(relevant).map(toEvent), topic, "life")
    .filter((p) => p.tone !== "challenging" || p.weight >= 3).sort((x, y) => y.weight - x.weight).slice(0, 6).sort((x, y) => x.start - y.start);
  const future = cluster(solarArcEvents(pts, birthMs, nowMs - 0.5 * YEAR, nowMs + 10 * YEAR).filter(relevant).map(toEvent), topic, "life");
  // Slow transits (Jupiter / Saturn) over the topic's key points add separate, shorter windows.
  const slow: Period[] = (input.slow ?? []).map((w) => {
    const tone: Tone = w.planet === "Jupiter" ? "favourable" : "challenging";
    return { start: Date.parse(w.start), end: Date.parse(w.end), tone, headline: HEADLINES[topic][tone], themes: [w.planet === "Jupiter" ? THEME.Ju : THEME.Sa], weight: w.aspect === 0 ? 3 : 2, source: "transit" as const };
  });
  // Merge a slow planet's repeated passes (retrograde loops, several targets) into one window.
  const merged: Period[] = [];
  for (const p of slow.sort((x, y) => x.start - y.start)) {
    const last = merged.find((m) => m.themes[0] === p.themes[0] && p.start - m.end <= 180 * 86400000);
    if (last) { last.end = Math.max(last.end, p.end); last.weight = Math.max(last.weight, p.weight); } else merged.push({ ...p });
  }
  const all = [...future, ...merged].sort((x, y) => x.start - y.start);
  const current = all.filter((p) => p.start <= nowMs + 0.25 * YEAR && p.end >= nowMs - 0.25 * YEAR);
  // Keep the strongest periods only (a weak challenging contact is not worth a warning).
  const upcoming = all.filter((p) => p.start > nowMs + 0.25 * YEAR && p.start < nowMs + 10 * YEAR && (p.tone !== "challenging" || p.weight >= 3))
    .sort((x, y) => y.weight - x.weight).slice(0, 8).sort((x, y) => x.start - y.start);

  // Current activations of natal midpoints by today's slow planets (plain words).
  const nowLines: string[] = [];
  if (input.transitNow) {
    const tr = toShortPoints(Object.fromEntries(input.transitNow.filter((p) => ["Jupiter", "Saturn", "Rahu", "Uranus", "Neptune", "Pluto"].includes(p.name)).map((p) => [p.name, p.longitude])));
    const hits = transitsToMidpoints(pts, tr, 1).filter((h) => h.pair.split("/").some((n) => focus.has(n)));
    const good = hits.filter((h) => h.transit === "Ju"), hard = hits.filter((h) => h.transit !== "Ju");
    const words = (list: typeof hits, skip = new Set<string>()) => [...new Set(list.flatMap((h) => h.pair.split("/")).filter((x) => focus.has(x) && !skip.has(x)).map((x) => THEME[x]))].slice(0, 3).join(", ");
    if (good.length && words(good, MALEFIC)) nowLines.push(`Right now there is support for ${words(good, MALEFIC)}.`);
    const goodWords = new Set(good.flatMap((h) => h.pair.split("/")));
    const hardOnly = hard.filter((h) => h.pair.split("/").some((x) => focus.has(x) && !goodWords.has(x)));
    if (hardOnly.length) nowLines.push(`Right now ${words(hardOnly, goodWords)} ${words(hardOnly, goodWords).includes(",") ? "need" : "needs"} patience and steady effort.`);
  }

  const summary: string[] = [];
  const promise: string[] = [...a.notes.filter((n) => !/sphuta|navamsa/i.test(n))];
  const suggestions: string[] = [];
  const extra: Record<string, unknown> = {};
  const cuspsOk = cusps.length === 12 ? cusps : Array.from({ length: 12 }, (_, i) => (Math.floor(ascendant / 30) * 30 + i * 30) % 360);

  if (topic === "profession") {
    const v = vocationReport(Object.fromEntries(["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"].map((n) => [n, named[n] ?? 0])), cuspsOk);
    extra.vocation = v;
    summary.push(`Best-fit careers: ${v.bestFit}.`);
    summary.push(`Also suitable: ${v.careers[0].careers}.`);
    summary.push(`Career setting: ${v.mcRulerMeaning}. Work style: ${v.elementStyle}; ${v.modalityStyle.toLowerCase()}.`);
    promise.splice(0, promise.length, `Strongest career planets: ${v.top.map((t) => t.planet).join(", ")}.`, `Career themes of the 10th house: ${v.mcThemes}.`, `Daily work (6th): ${v.sixth.themes}. Earnings (2nd): ${v.second.themes}.`);
    suggestions.push(`Build skills that combine ${v.careers[0].theme.toLowerCase()} with ${v.careers[1].theme.toLowerCase()}.`, "Apply for new roles or promotions in the favourable periods below; consolidate in the testing ones.");
  }
  if (topic === "education") {
    summary.push(`Suitable study streams: ${a.ranked.slice(0, 3).map((n) => STUDY[n]).filter(Boolean).join("; ")}.`);
    suggestions.push("Use the favourable periods for exams, admissions and new courses.", "Keep a fixed daily study time; revise regularly.");
  }
  if (topic === "health") {
    const positions = Object.fromEntries(["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "Rahu", "Ketu"].filter((n) => named[n] !== undefined).map((n) => [n, named[n]]));
    const SOFT: Record<string, string> = { "AIDS / immune deficiency": "Immunity weakness", "STD / Sexually transmitted": "Reproductive / urinary infections", "Schizophrenia / psychosis": "Mental stress (seek support early)", "Alcohol abuse": "Tendency towards habits / addictions", "Drug abuse / addictions": "Tendency towards habits / addictions", "Cancer (malignancy)": "Cell-growth disorders (screening advised)" };
    const diseases = evaluateDiseases(positions, cuspsOk, 8).filter((d) => d.match >= 0.5).map((d) => ({ ...d, disease: SOFT[d.disease] ?? d.disease })).filter((d, i, arr) => arr.findIndex((x) => x.disease === d.disease) === i).slice(0, 5);
    extra.diseases = diseases;
    summary.push(diseases.length ? `Areas that need the most care: ${diseases.map((d) => d.disease.toLowerCase()).join(", ")}.` : "No strong traditional health weakness stands out; keep a balanced routine.");
    const mb = mrityuBhaga({ Lagna: ascendant, ...Object.fromEntries(["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"].map((n) => [n, named[n]])), ...(input.gulika !== undefined ? { Gulika: input.gulika } : {}) }).filter((r) => r.status !== "clear");
    extra.mrityu = mb;
    mb.forEach((r) => promise.push(`Sensitive point (${r.name}${r.status === "near" ? ", mild" : ""}): ${r.effect}.`));
    suggestions.push("Have a routine health check-up once a year, and earlier during the care periods below.", "Regular sleep, exercise and a balanced diet matter more than any remedy.");
    diseases.slice(0, 3).forEach((d) => suggestions.push(`For ${d.disease.toLowerCase()}: ask your doctor about screening if there is any family history.`));
  }
  if (topic === "marriage") {
    summary.push(input.alreadyHas ? "Relationship periods ahead are listed below; favourable ones suit important family decisions." : "Possible marriage periods are listed below — favourable periods that repeat across methods are the strongest.");
    suggestions.push("Match horoscopes (Guna Milan and Manglik check) before finalising.", "Choose the wedding date with the Muhurat finder (Panchang & Muhurat tab).");
  }
  if (topic === "children") {
    summary.push(input.alreadyHas ? "Periods favourable for another child are listed below." : "If children have not come yet, the favourable periods below are the most likely times.");
    suggestions.push("Plan with medical advice; astrology only shows supportive times.", `Traditional: strengthen Jupiter (${RULER[Math.floor((((cuspsOk[4] % 360) + 360) % 360) / 30)] === "Jupiter" ? "also the 5th lord" : "putra karaka"}) — respect teachers and elders, charity on Thursdays.`);
  }
  if (nowLines.length) summary.push(...nowLines);
  // Keep the wording non-technical: drop orbs and aspect names, and say "house" in plain terms.
  const plain = (line: string) => line.replace(/\s*\([\d.]+°\)/g, "").replace(/\s(square|opposition|conjunction|trine|sextile)\b/g, "").replace(/\s+,/g, ",");
  promise.splice(0, promise.length, ...promise.map(plain));
  const firstGood = upcoming.find((p) => p.tone === "favourable");
  if (firstGood) summary.push(`Next favourable period starts around ${new Date(firstGood.start).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}.`);
  return { summary, promise, past, current, upcoming, suggestions, extra };
}

export { midpoints, SIGNS };
