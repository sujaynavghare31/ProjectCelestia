// Turns the technical engines (midpoint timing, vocation scoring, medical rules, Mrityu Bhaga, transits)
// into plain-language predictions: summary, past, current and upcoming periods, and suggestions.
import { analyseTopic, RULER, SIGNS, STUDY, type PredictionTopic } from "./engine";
import { evaluateDiseases } from "./medicalSheet";
import { midpoints, solarArcEvents, toShortPoints, transitsToMidpoints, type SAEvent } from "./midpointTiming";
import { mrityuBhaga } from "./mrityuBhaga";
import { vocationReport } from "./vocation";
import { jobVsBusiness, type JobBusiness } from "./career";

export type Tone = "favourable" | "challenging" | "eventful";
export type Period = { start: number; end: number; tone: Tone; headline: string; themes: string[]; weight: number; source: "life" | "transit"; names?: string[]; severe?: number; title?: string; suggestion?: string; ageFrom?: number; ageTo?: number };
export type AgeBlock = { label: string; periods: Period[] };

/** Age window (years) in which each topic is read. */
export const TOPIC_AGE_WINDOW: Record<PredictionTopic, [number, number]> = { marriage: [21, 60], children: [21, 60], education: [5, 80], profession: [21, 65], health: [0, 90] };
export type SlowTransit = { planet: string; target: string; aspect: number; start: string; end: string; exact: string };
export type TopicNarrative = { summary: string[]; promise: string[]; past: Period[]; current: Period[]; upcoming: Period[]; pastBlocks: AgeBlock[]; upcomingBlocks: AgeBlock[]; suggestions: string[]; windowNote: string; mostLikely?: Period; jobBusiness?: JobBusiness; extra?: Record<string, unknown> };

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

function toneOf(names: string[], aspect: number, natural: Set<string> = new Set()): Tone {
  // Balanced score: benefics +1, malefics −1 (a topic's natural significator is neutral).
  const score = names.filter((n) => BENEFIC.has(n)).length - names.filter((n) => MALEFIC.has(n) && !natural.has(n)).length;
  if (score > 0) return "favourable";
  // Only squares and oppositions (k = 2, 4, 6) with a net malefic weight are "challenging"; conjunctions and 45°/135° are eventful.
  if (score < 0 && (aspect === 2 || aspect === 4 || aspect === 6)) return "challenging";
  return "eventful";
}

/** Group events of a topic into periods (events within ~5 months merge). */
function cluster(events: Array<{ ms: number; tone: Tone; names: string[]; weight: number; severe?: boolean }>, topic: PredictionTopic, source: Period["source"]): Period[] {
  const out: Period[] = [];
  const GAP = 150 * 86400000;
  for (const e of events.sort((a, b) => a.ms - b.ms)) {
    const last = out[out.length - 1];
    if (last && e.ms - last.end <= GAP && e.ms - last.start <= 540 * 86400000) {
      last.end = Math.max(last.end, e.ms); last.weight += e.weight; last.severe = (last.severe ?? 0) + (e.severe ? 1 : 0);
      e.names.forEach((n) => { if (THEME[n] && !last.themes.includes(THEME[n])) last.themes.push(THEME[n]); if (!last.names!.includes(n)) last.names!.push(n); });
      (last as Period & { tones: Tone[] }).tones.push(e.tone);
    } else {
      out.push(Object.assign({ start: e.ms, end: e.ms, tone: e.tone, headline: "", themes: e.names.map((n) => THEME[n]).filter(Boolean).filter((t, i, a) => a.indexOf(t) === i), weight: e.weight, source, names: [...new Set(e.names)], severe: e.severe ? 1 : 0 }, { tones: [e.tone] }));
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
  // Saturn is the natural significator of work, so for career it is not treated as a malefic by itself.
  const natural = new Set(topic === "profession" ? ["Sa"] : []);
  const careerFocus = new Set(["MC", "Su", SHORT_OF[a.cuspRuler(10)] ?? ""]);
  const toEvent = (e: SAEvent) => {
    const names = [e.directed, ...e.pair.split("/")];
    const hard = [0, 2, 4, 6].includes(e.aspect);
    const severe = (e.aspect === 2 || e.aspect === 4 || e.aspect === 6) && ["Ur", "Pl", "Ne", "Sa"].includes(e.directed) && e.pair.split("/").some((n) => careerFocus.has(n));
    void hard;
    return { ms: e.ms, tone: toneOf(names, e.aspect, natural), names, weight: e.aspect === 0 || e.aspect === 4 ? 3 : e.aspect === 2 || e.aspect === 6 ? 2 : 1, severe };
  };
  const [ageFrom, ageTo] = TOPIC_AGE_WINDOW[topic];
  const fromMs = birthMs + ageFrom * YEAR, toMs = birthMs + ageTo * YEAR;
  const HALF = 0.5 * YEAR;
  const life = cluster(solarArcEvents(pts, birthMs, fromMs, toMs).filter(relevant).map(toEvent), topic, "life");
  // Slow transits (Jupiter / Saturn) over the topic's key points add separate, shorter windows.
  const slow: Period[] = (input.slow ?? []).map((w) => {
    const tone: Tone = w.planet === "Jupiter" ? "favourable" : "challenging";
    return { start: Date.parse(w.start), end: Date.parse(w.end), tone, headline: HEADLINES[topic][tone], themes: [w.planet === "Jupiter" ? THEME.Ju : THEME.Sa], weight: w.aspect === 0 ? 3 : 2, source: "transit" as const, names: [w.planet === "Jupiter" ? "Ju" : "Sa", "MC"] };
  });
  // Merge a slow planet's repeated passes (retrograde loops, several targets) into one window.
  const merged: Period[] = [];
  for (const p of slow.sort((x, y) => x.start - y.start)) {
    const last = merged.find((m) => m.themes[0] === p.themes[0] && p.start - m.end <= 180 * 86400000);
    if (last) { last.end = Math.max(last.end, p.end); last.weight = Math.max(last.weight, p.weight); } else merged.push({ ...p });
  }
  const jb = topic === "profession" ? jobVsBusiness(planets, ascendant, mc, cusps) : undefined;
  const r7 = SHORT_OF[a.cuspRuler(7)], r11 = SHORT_OF[a.cuspRuler(11)], r10 = SHORT_OF[a.cuspRuler(10)];
  const age = (ms: number) => (ms - birthMs) / YEAR;
  const stage = (years: number) => years < 15 ? "School years" : years < 18 ? "Board exams / stream choice" : years < 25 ? "College / professional course" : "Higher studies, certifications, research";
  // Only the strongest third of the favourable career periods count as promotions; the rest are opportunities.
  const favWeights = [...life, ...merged].filter((p) => p.tone === "favourable").map((p) => p.weight).sort((x, y) => x - y);
  const promoCut = favWeights.length ? favWeights[Math.floor(favWeights.length * 0.67)] : Infinity;
  const decorate = (p: Period): Period => {
    // Keep every period inside the topic's age window.
    const start = Math.max(p.start, fromMs), end = Math.min(p.end, toMs);
    const out: Period = { ...p, start, end, ageFrom: Math.max(0, Math.floor(age(start))), ageTo: Math.max(0, Math.floor(age(end))) };
    const n = new Set(p.names ?? []);
    if (topic === "profession") {
      const careerPoint = n.has("MC") || (r10 && n.has(r10)) || n.has("Su");
      // Saturn is a natural career significator, so only strong, repeated hard contacts (or Uranus / Pluto / Neptune on the career points) count as a risk of a break.
      const severe = p.tone === "challenging" && careerPoint && ((p.severe ?? 0) >= 2 || (p.source === "transit" && p.weight >= 3));
      if (severe) { out.title = "Pressure in job — risk of break or change (prepare a backup)"; out.suggestion = "Keep savings for six months, update your CV and upskill."; }
      else if (p.tone === "challenging") { out.title = "Heavier responsibility — slow but steady progress"; out.suggestion = "Focus on skills and reliability; avoid quitting in haste."; }
      else if (p.tone === "favourable" && n.has("MC") && (n.has("Su") || n.has("Ju")) && p.weight >= promoCut) { out.title = "Promotion / recognition"; out.suggestion = "Ask for the promotion or the bigger role; make your results visible."; }
      else if (p.tone === "favourable" && (jb?.leaning === "Business" || (jb?.leaning === "Both" && p.weight >= 6)) && ["Ma", "Me"].some((x) => n.has(x)) && ((r7 && n.has(r7)) || (r11 && n.has(r11)))) { out.title = "Business start / expansion"; out.suggestion = "A good time to register, launch or expand the business."; }
      else if (p.tone === "favourable") { out.title = "Opportunity / new role"; out.suggestion = "Apply for openings, interviews and internal moves."; }
      else if (n.has("Ur") || n.has("Me")) { out.title = "Job change / shift"; out.suggestion = "Plan the move; negotiate terms before you switch."; }
      else out.title = "Important career developments";
    }
    if (topic === "education") out.title = `${stage(age(p.start))} — ${p.tone === "favourable" ? "good results, admissions, exams" : p.tone === "challenging" ? "extra effort needed" : "change of course or place of study"}`;
    if (topic === "marriage" && input.alreadyHas) out.title = p.tone === "favourable" ? "Important relationship period — harmony and family decisions" : "Relationship needs patience";
    if (topic === "children" && input.alreadyHas) out.title = p.tone === "favourable" ? "Favourable for another child or good news about children" : out.title;
    return out;
  };
  const all = [...life, ...merged].filter((p) => p.end >= fromMs && p.start <= toMs).map(decorate).sort((x, y) => x.start - y.start);
  const strong = (p: Period) => p.tone !== "challenging" || p.weight >= 3;
  const current = all.filter((p) => p.start <= nowMs + HALF && p.end >= nowMs - HALF);
  const pastAll = all.filter((p) => p.start < nowMs - HALF && !current.includes(p) && strong(p));
  const upcomingAll = all.filter((p) => p.start > nowMs + HALF && strong(p));
  // Strongest two periods per 5-year block of age.
  const blocks = (rows: Period[]): AgeBlock[] => {
    const by = new Map<number, Period[]>();
    rows.forEach((p) => { const k = Math.floor((age(p.start) - ageFrom) / 5); by.set(k, [...(by.get(k) ?? []), p]); });
    return [...by.entries()].sort((x, y) => x[0] - y[0]).map(([k, list]) => {
      const a0 = ageFrom + k * 5, a1 = a0 + 4;
      const y0 = new Date(birthMs + a0 * YEAR).getUTCFullYear(), y1 = new Date(birthMs + (a1 + 1) * YEAR).getUTCFullYear() - 1;
      return { label: `Age ${a0}–${a1} (${y0}–${y1})`, periods: [...list].sort((x, y) => y.weight - x.weight).slice(0, 2).sort((x, y) => x.start - y.start) };
    });
  };
  const pastBlocks = blocks(pastAll);
  const upcomingBlocks = blocks(upcomingAll);
  const past = pastBlocks.flatMap((b) => b.periods);
  const upcoming = upcomingBlocks.flatMap((b) => b.periods);
  const topicName = topic === "profession" ? "Career" : topic[0].toUpperCase() + topic.slice(1);
  const windowNote = nowMs > toMs ? `${topicName} indications are read from age ${ageFrom} to ${ageTo}; that window has passed.` : nowMs < fromMs ? `${topicName} indications start at age ${ageFrom} (${new Date(fromMs).getUTCFullYear()}).` : `${topicName} indications are read from age ${ageFrom} to ${ageTo}.`;
  const mostLikely = !input.alreadyHas && (topic === "marriage" || topic === "children") ? upcoming.find((p) => p.tone === "favourable") : undefined;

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

  if (topic === "profession" && jb) {
    summary.push(`Job ${jb.job}% · Business ${jb.business}% → ${jb.leaning === "Job" ? "mostly suited to a job / service" : jb.leaning === "Business" ? "mostly suited to business / self-employment" : "both — a job first, then business (or a side business)"}.`);
  }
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
    const nextTwo = upcoming.filter((p) => p.tone === "favourable").slice(0, 2);
    const fmtP = (p: Period) => `${new Date(p.start).toLocaleDateString("en-GB", { month: "short", year: "numeric" })} – ${new Date(p.end).toLocaleDateString("en-GB", { month: "short", year: "numeric" })} (age ${p.ageFrom}–${p.ageTo})`;
    summary.push(input.alreadyHas ? "Periods favourable for another child are listed below." : nextTwo.length && nowMs >= fromMs && nowMs <= toMs ? `If children have not come yet, the next favourable periods are ${nextTwo.map(fmtP).join(" and ")}.` : "If children have not come yet, the favourable periods below are the most likely times.");
    suggestions.push("Plan with medical advice; astrology only shows supportive times.", `Traditional: strengthen Jupiter (${RULER[Math.floor((((cuspsOk[4] % 360) + 360) % 360) / 30)] === "Jupiter" ? "also the 5th lord" : "putra karaka"}) — respect teachers and elders, charity on Thursdays.`);
  }
  if (nowLines.length) summary.push(...nowLines);
  // Keep the wording non-technical: drop orbs and aspect names, and say "house" in plain terms.
  const plain = (line: string) => line.replace(/\s*\([\d.]+°\)/g, "").replace(/\s(square|opposition|conjunction|trine|sextile)\b/g, "").replace(/\s+,/g, ",");
  promise.splice(0, promise.length, ...promise.map(plain));
  const firstGood = upcoming.find((p) => p.tone === "favourable");
  if (firstGood) summary.push(`Next favourable period starts around ${new Date(firstGood.start).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}.`);
  return { summary, promise, past, current, upcoming, pastBlocks, upcomingBlocks, suggestions, windowNote, mostLikely, jobBusiness: jb, extra };
}

export { midpoints, SIGNS };
