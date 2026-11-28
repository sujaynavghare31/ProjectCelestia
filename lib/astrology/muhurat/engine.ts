// Server-side muhurta search: evaluates 10-minute slots across a date range with Swiss Ephemeris.
import swe from "swisseph";
import { calculatePanchang } from "@/lib/astrology/panchang/PanchangEngine";
import { judgeSlot, judgeWestern, lagnaKind, MUHURAT_ACTIVITIES, SIGN_NAMES, type SlotVerdict, type WesternFacts } from "./rules";

export type MuhuratRequest = {
  activity: string;
  from: string; // yyyy-mm-dd (local)
  days: number; // 1–45
  lat: number;
  lng: number;
  timezone: string;
  system: "vedic" | "western";
  gemPlanet?: string;
  direction?: string;
  natalMoonLongitude?: number; // sidereal (Lahiri)
};

export type MuhuratWindow = { start: string; end: string; score: number; ok: boolean; good: string[]; bad: string[]; lagna: string };

const STEP_MIN = 10;
const norm = (x: number) => ((x % 360) + 360) % 360;
const CHALDEAN = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon"];
const DAY_LORD = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
type Calc = { longitude: number; longitudeSpeed: number; error?: string };

function jdOf(ms: number) {
  const d = new Date(ms);
  return swe.swe_julday(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours() + d.getUTCMinutes() / 60 + d.getUTCSeconds() / 3600, swe.SE_GREG_CAL);
}
function calc(jd: number, body: number, sidereal: boolean) {
  const r = swe.swe_calc_ut(jd, body, swe.SEFLG_MOSEPH | swe.SEFLG_SPEED | (sidereal ? swe.SEFLG_SIDEREAL : 0)) as Calc;
  if (r.error) throw new Error(r.error);
  return { lon: norm(r.longitude), speed: r.longitudeSpeed };
}
function ascendant(jd: number, lat: number, lng: number, sidereal: boolean) {
  const r = swe.swe_houses_ex(jd, sidereal ? swe.SEFLG_SIDEREAL : 0, lat, lng, "P") as { ascendant: number; mc: number; house: number[]; error?: string };
  return { asc: norm(r.ascendant), mc: norm(r.mc) };
}
function within(ms: number, windows: Array<{ start: string; end: string }>) {
  return windows.some((w) => Date.parse(w.start) <= ms && ms < Date.parse(w.end));
}
function shiftDate(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

const ASPECTS: Array<[number, string]> = [[0, "conjunction"], [60, "sextile"], [90, "square"], [120, "trine"], [180, "opposition"]];
const DOMICILE = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
const EXALT: Record<string, number> = { Sun: 0, Moon: 1, Mercury: 5, Venus: 11, Mars: 9, Jupiter: 3, Saturn: 6 };

function westernFacts(jd: number, lat: number, lng: number): WesternFacts {
  const bodies = { Sun: swe.SE_SUN, Moon: swe.SE_MOON, Mercury: swe.SE_MERCURY, Venus: swe.SE_VENUS, Mars: swe.SE_MARS, Jupiter: swe.SE_JUPITER, Saturn: swe.SE_SATURN } as const;
  const pos = Object.fromEntries(Object.entries(bodies).map(([name, code]) => [name, calc(jd, code, false)])) as Record<keyof typeof bodies, { lon: number; speed: number }>;
  const moon = pos.Moon;
  const toSignEnd = (30 - (moon.lon % 30)) / Math.max(0.1, moon.speed);
  const moonAspects: WesternFacts["moonAspects"] = [];
  let voc = true;
  for (const [name, p] of Object.entries(pos)) {
    if (name === "Moon") continue;
    const rel = moon.speed - p.speed;
    const d0 = norm(moon.lon - p.lon);
    const d1 = d0 + rel * toSignEnd;
    for (const [angle, aspect] of ASPECTS) {
      for (const target of angle === 0 || angle === 180 ? [angle, angle + 360] : [angle, 360 - angle, angle + 360, 720 - angle]) {
        if (target > d0 && target <= d1) { voc = false; moonAspects.push({ planet: name, aspect, applying: true }); }
      }
    }
  }
  const { asc } = ascendant(jd, lat, lng, false);
  const ascSign = Math.floor(asc / 30);
  const houseOf = (lon: number) => Math.floor(norm(lon - (ascSign * 30)) / 30) + 1;
  const angularBenefics = (["Jupiter", "Venus"] as const).filter((n) => [1, 10].includes(houseOf(pos[n].lon)));
  const angularMalefics = (["Mars", "Saturn"] as const).filter((n) => [1, 7].includes(houseOf(pos[n].lon)));
  const ruler = DOMICILE[ascSign] as keyof typeof pos;
  const rulerSign = Math.floor(pos[ruler].lon / 30);
  const ascRulerDignity: WesternFacts["ascRulerDignity"] = DOMICILE[rulerSign] === ruler ? "domicile"
    : EXALT[ruler] === rulerSign ? "exaltation"
      : DOMICILE[(rulerSign + 6) % 12] === ruler ? "detriment"
        : (EXALT[ruler] + 6) % 12 === rulerSign ? "fall" : "peregrine";
  const elong = norm(moon.lon - pos.Sun.lon);
  return {
    moonSignTropical: Math.floor(moon.lon / 30),
    moonWaxing: elong < 180,
    moonVoidOfCourse: voc,
    moonSunDistance: Math.min(elong, 360 - elong),
    retrograde: { mercury: pos.Mercury.speed < 0, venus: pos.Venus.speed < 0, mars: pos.Mars.speed < 0 },
    moonAspects,
    angularBenefics: [...angularBenefics],
    angularMalefics: [...angularMalefics],
    ascRulerDignity,
  };
}

export function findMuhurats(req: MuhuratRequest) {
  const activity = MUHURAT_ACTIVITIES.find((a) => a.key === req.activity);
  if (!activity) throw new Error("Unknown activity.");
  const days = Math.max(1, Math.min(45, Math.floor(req.days)));
  const slots: Array<{ ms: number; verdict: SlotVerdict; lagna: string }> = [];
  const natalNak = req.natalMoonLongitude === undefined ? undefined : Math.floor(norm(req.natalMoonLongitude) / (360 / 27)) + 1;
  const natalSign = req.natalMoonLongitude === undefined ? undefined : Math.floor(norm(req.natalMoonLongitude) / 30);
  for (let d = 0; d < days; d += 1) {
    const date = shiftDate(req.from, d);
    const day = calculatePanchang({ date, latitude: req.lat, longitude: req.lng, timezone: req.timezone });
    swe.swe_set_sid_mode(swe.SE_SIDM_LAHIRI, 0, 0);
    const sunrise = Date.parse(day.solarEvents.sunrise);
    const sunset = Date.parse(day.solarEvents.sunset);
    const nextSunrise = Date.parse(day.solarEvents.nextSunrise);
    const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
    const badTimings = day.timings.inauspicious.filter((t) => ["Rahu Kalam", "Yamaganda", "Gulikai Kalam", "Dur Muhurtam", "Varjyam"].includes(t.name));
    const abhijit = day.timings.auspicious.find((t) => t.name === "Abhijit Muhurta")?.windows ?? [];
    const dayHora = (sunset - sunrise) / 12;
    const nightHora = (nextSunrise - sunset) / 12;
    for (let ms = sunrise; ms < nextSunrise; ms += STEP_MIN * 60000) {
      const jd = jdOf(ms);
      let verdict: SlotVerdict;
      let lagnaSign: number;
      if (req.system === "western") {
        const w = westernFacts(jd, req.lat, req.lng);
        verdict = judgeWestern(activity, w);
        lagnaSign = Math.floor(ascendant(jd, req.lat, req.lng, false).asc / 30);
      } else {
        const sun = calc(jd, swe.SE_SUN, true);
        const moon = calc(jd, swe.SE_MOON, true);
        const venus = calc(jd, swe.SE_VENUS, true);
        const jupiter = calc(jd, swe.SE_JUPITER, true);
        const elong = norm(moon.lon - sun.lon);
        const tithi = Math.floor(elong / 12) + 1;
        const karanaIndex = Math.floor(elong / 6); // 0–59
        const vishti = karanaIndex >= 1 && karanaIndex <= 56 && (karanaIndex - 1) % 7 === 6;
        lagnaSign = Math.floor(ascendant(jd, req.lat, req.lng, true).asc / 30);
        const badHit = badTimings.find((t) => within(ms, t.windows));
        const horaIndex = ms < sunset ? Math.floor((ms - sunrise) / dayHora) : 12 + Math.floor((ms - sunset) / nightHora);
        const horaLord = CHALDEAN[(CHALDEAN.indexOf(DAY_LORD[weekday]) + horaIndex) % 7];
        const sep = (a: number) => Math.min(norm(a - sun.lon), 360 - norm(a - sun.lon));
        verdict = judgeSlot(activity, {
          weekday,
          tithi,
          nakshatra: Math.floor(moon.lon / (360 / 27)) + 1,
          yoga: Math.floor(norm(sun.lon + moon.lon) / (360 / 27)) + 1,
          karanaIsVishti: vishti,
          lagnaSign,
          inBadPeriod: badHit ? badHit.name : null,
          inAbhijit: within(ms, abhijit),
          horaLord,
          venusCombust: sep(venus.lon) < 10,
          jupiterCombust: sep(jupiter.lon) < 11,
          natalMoonNakshatra: natalNak,
          natalMoonSign: natalSign,
          moonSign: Math.floor(moon.lon / 30),
          sunSign: Math.floor(sun.lon / 30),
        }, { gemPlanet: req.gemPlanet, direction: req.direction });
      }
      slots.push({ ms, verdict, lagna: `${SIGN_NAMES[lagnaSign]} (${lagnaKind(lagnaSign)})` });
    }
  }
  // Merge consecutive slots with the same verdict into windows.
  const windows: MuhuratWindow[] = [];
  for (const slot of slots) {
    const key = JSON.stringify([slot.verdict.ok, slot.verdict.good, slot.verdict.bad, slot.lagna]);
    const last = windows[windows.length - 1];
    const lastKey = last ? JSON.stringify([last.ok, last.good, last.bad, last.lagna]) : "";
    if (last && lastKey === key && Date.parse(last.end) === slot.ms) {
      last.end = new Date(slot.ms + STEP_MIN * 60000).toISOString();
    } else {
      windows.push({ start: new Date(slot.ms).toISOString(), end: new Date(slot.ms + STEP_MIN * 60000).toISOString(), score: slot.verdict.score, ok: slot.verdict.ok, good: slot.verdict.good, bad: slot.verdict.bad, lagna: slot.lagna });
    }
  }
  const good = windows.filter((w) => w.ok && Date.parse(w.end) - Date.parse(w.start) >= 20 * 60000).sort((a, b) => b.score - a.score || Date.parse(a.start) - Date.parse(b.start));
  const nearMisses = good.length ? [] : windows.filter((w) => w.bad.length === 1 && Date.parse(w.end) - Date.parse(w.start) >= 20 * 60000).sort((a, b) => b.score - a.score).slice(0, 15);
  return { activity, windows: good.slice(0, 40), nearMisses, evaluatedSlots: slots.length };
}
