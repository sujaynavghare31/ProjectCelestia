// Muhurta rules (Muhurta Chintamani / common Indian practice) for everyday activities.
// Nakshatra numbers 1 = Ashwini … 27 = Revati; weekdays 0 = Sunday … 6 = Saturday;
// tithi numbers 1–15 inside a paksha (15 = Purnima in Shukla, Amavasya in Krishna).

export type LagnaKind = "fixed" | "movable" | "dual" | "any";
export type MuhuratActivity = {
  key: string;
  label: string;
  group: string;
  nakshatras: number[];
  weekdays: number[];
  tithis: number[];
  lagna: LagnaKind | LagnaKind[];
  shuklaPreferred?: boolean;
  /** Venus and Jupiter must not be combust (marriage, griha pravesh …) */
  needsGuruShukra?: boolean;
  /** Western electional: Mercury retrograde is a strong negative */
  mercurySensitive?: boolean;
  venusSensitive?: boolean;
  marsSensitive?: boolean;
  note?: string;
};

const UTTARA = [12, 21, 26];
const PURVA = [11, 20, 25];
const STHIRA = [4, ...UTTARA];            // Rohini + 3 Uttaras — fixed nakshatras
const MRIDU = [5, 14, 17, 27];            // Mrigashira, Chitra, Anuradha, Revati — soft
const KSHIPRA = [1, 8, 13];               // Ashwini, Pushya, Hasta (Abhijit is handled by time)
const CHARA = [7, 15, 22, 23, 24];        // Punarvasu, Swati, Shravana, Dhanishta, Shatabhisha — movable
const GOOD_TITHIS = [2, 3, 5, 7, 10, 11, 13];
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const BENEFIC_DAYS = [1, 3, 4, 5];        // Mon, Wed, Thu, Fri
const uniq = (list: number[]) => [...new Set(list.filter((n) => n >= 1 && n <= 27))].sort((a, b) => a - b);

export const MUHURAT_ACTIVITIES: MuhuratActivity[] = [
  { key: "marriage", label: "Marriage (Vivah)", group: "Family", nakshatras: [4, 5, 10, 12, 13, 15, 17, 19, 21, 26, 27], weekdays: BENEFIC_DAYS, tithis: [...GOOD_TITHIS, 15], lagna: ["fixed", "dual"], shuklaPreferred: true, needsGuruShukra: true, venusSensitive: true },
  { key: "engagement", label: "Engagement / Sagai", group: "Family", nakshatras: [4, 5, 10, 12, 13, 15, 17, 19, 21, 26, 27, 22, 23], weekdays: BENEFIC_DAYS, tithis: GOOD_TITHIS, lagna: ["fixed", "dual"], shuklaPreferred: true, needsGuruShukra: true, venusSensitive: true },
  { key: "griha_pravesh", label: "Griha Pravesh (house warming)", group: "Property", nakshatras: uniq([...STHIRA, ...MRIDU, 23, 24]), weekdays: [1, 3, 4, 5, 6], tithis: GOOD_TITHIS, lagna: "fixed", shuklaPreferred: true, needsGuruShukra: true },
  { key: "bhoomi_pujan", label: "Bhoomi Pujan / foundation", group: "Property", nakshatras: uniq([...STHIRA, ...MRIDU, 8, 13, 15, 22, 23, 24]), weekdays: [1, 3, 4, 5, 6], tithis: GOOD_TITHIS, lagna: "fixed", shuklaPreferred: true },
  { key: "buy_property", label: "Buy property / land", group: "Property", nakshatras: [4, 5, 7, 8, 10, 11, 12, 16, 19, 20, 21, 25, 26, 27], weekdays: [1, 4, 5, 6], tithis: [...GOOD_TITHIS, 1, 6, 12], lagna: "fixed", mercurySensitive: true },
  { key: "buy_vehicle", label: "Buy vehicle", group: "Purchase", nakshatras: uniq([...KSHIPRA, ...CHARA, 4, 5, 14, 17, 27]), weekdays: BENEFIC_DAYS, tithis: [1, 2, 3, 5, 6, 7, 10, 11, 12, 13, 15], lagna: ["movable", "dual", "fixed"], mercurySensitive: true },
  { key: "gold", label: "Buy gold / jewellery", group: "Purchase", nakshatras: uniq([...KSHIPRA, ...STHIRA, 14, 15, 17, 22, 23, 27]), weekdays: [0, 3, 4, 5], tithis: [...GOOD_TITHIS, 1, 12, 15], lagna: "any", venusSensitive: true },
  { key: "gemstone", label: "Wear gemstone (ratna dharan)", group: "Remedies", nakshatras: uniq([...KSHIPRA, ...STHIRA, 14, 15, 17, 22, 23, 27]), weekdays: ALL_DAYS, tithis: [...GOOD_TITHIS, 1, 12, 15], lagna: "any", shuklaPreferred: true, venusSensitive: true, note: "Worn on the gem planet's weekday, preferably in its hora, in Shukla paksha." },
  { key: "travel", label: "Travel / journey", group: "Travel", nakshatras: [1, 5, 7, 8, 13, 17, 22, 23, 27], weekdays: BENEFIC_DAYS, tithis: GOOD_TITHIS, lagna: ["movable", "dual"], mercurySensitive: true, note: "Disha Shool is checked for the chosen direction." },
  { key: "business", label: "Start business / shop opening", group: "Work", nakshatras: uniq([...KSHIPRA, ...STHIRA, 14, 17, 22, 23, 24, 27]), weekdays: [1, 3, 4, 5], tithis: GOOD_TITHIS, lagna: ["fixed", "dual"], shuklaPreferred: true, mercurySensitive: true },
  { key: "job_joining", label: "Join new job", group: "Work", nakshatras: uniq([...KSHIPRA, ...STHIRA, 5, 14, 17, 27]), weekdays: [0, 1, 3, 4, 5], tithis: GOOD_TITHIS, lagna: ["fixed", "dual", "movable"], mercurySensitive: true },
  { key: "interview", label: "Interview / exam", group: "Work", nakshatras: uniq([...KSHIPRA, ...STHIRA, 14, 17, 22, 27]), weekdays: [0, 3, 4, 5], tithis: [...GOOD_TITHIS, 1, 6, 12], lagna: "any", mercurySensitive: true },
  { key: "agreement", label: "Sign agreement / contract", group: "Work", nakshatras: uniq([...KSHIPRA, ...STHIRA, 5, 14, 15, 17, 22, 23, 27]), weekdays: [1, 3, 4, 5], tithis: GOOD_TITHIS, lagna: "fixed", mercurySensitive: true },
  { key: "investment", label: "Investment / open bank account", group: "Money", nakshatras: uniq([...KSHIPRA, ...STHIRA, 14, 17, 22, 23, 24, 27]), weekdays: [3, 4, 5], tithis: GOOD_TITHIS, lagna: "fixed", mercurySensitive: true },
  { key: "take_loan", label: "Take a loan", group: "Money", nakshatras: [1, 7, 8, 13, 15, 22, 23, 24], weekdays: [1, 3, 4, 5], tithis: GOOD_TITHIS, lagna: ["movable", "dual"], note: "Traditionally a loan is never taken on Tuesday." },
  { key: "repay_loan", label: "Repay a loan", group: "Money", nakshatras: uniq([1, 3, 6, 7, 8, 9, 13, 15, 16, 18, 19, 22, 23, 24]), weekdays: [2, 6], tithis: [...GOOD_TITHIS, 4, 9, 14], lagna: "any", note: "Tuesday is traditional for clearing debts (not for taking them)." },
  { key: "namakaran", label: "Namakaran (naming)", group: "Samskara", nakshatras: uniq([...KSHIPRA, ...STHIRA, ...MRIDU, ...CHARA]), weekdays: BENEFIC_DAYS, tithis: [1, 2, 3, 5, 7, 10, 11, 13], lagna: "any", shuklaPreferred: true },
  { key: "annaprashan", label: "Annaprashan (first food)", group: "Samskara", nakshatras: uniq([...KSHIPRA, ...STHIRA, ...MRIDU, ...CHARA]), weekdays: BENEFIC_DAYS, tithis: [2, 3, 5, 7, 10, 13], lagna: "any", shuklaPreferred: true },
  { key: "mundan", label: "Mundan (first haircut)", group: "Samskara", nakshatras: [1, 5, 7, 8, 13, 14, 15, 18, 22, 23, 24, 27], weekdays: BENEFIC_DAYS, tithis: GOOD_TITHIS, lagna: "any", shuklaPreferred: true, needsGuruShukra: true },
  { key: "vidyarambh", label: "Vidyarambh / start education", group: "Samskara", nakshatras: uniq([1, 6, 7, 8, 13, 14, 15, 19, 22, 23, 24, 27, ...PURVA]), weekdays: [0, 3, 4, 5], tithis: [2, 3, 5, 6, 10, 11, 12], lagna: "any", mercurySensitive: true },
  { key: "upanayana", label: "Upanayana (sacred thread)", group: "Samskara", nakshatras: uniq([...KSHIPRA, ...STHIRA, ...MRIDU, ...CHARA]), weekdays: [0, 1, 3, 4, 5], tithis: [2, 3, 5, 10, 11, 12], lagna: "any", shuklaPreferred: true, needsGuruShukra: true },
  { key: "puja", label: "Puja / havan / katha", group: "Religious", nakshatras: uniq([...KSHIPRA, ...STHIRA, ...MRIDU, 22, 23]), weekdays: ALL_DAYS, tithis: [...GOOD_TITHIS, 1, 12, 15], lagna: "any" },
  { key: "medical", label: "Start medical treatment", group: "Health", nakshatras: [1, 5, 7, 8, 13, 14, 15, 17, 22, 23, 24, 27], weekdays: [0, 1, 3, 4, 5], tithis: GOOD_TITHIS, lagna: "any", note: "Traditional timing only — follow your doctor's advice." },
  { key: "surgery", label: "Surgery (planned)", group: "Health", nakshatras: [1, 6, 8, 9, 13, 18, 19], weekdays: [0, 2, 6], tithis: [2, 3, 5, 7, 10, 11, 12, 13], lagna: "any", marsSensitive: true, note: "Traditional timing only — medical needs always come first." },
  { key: "court_case", label: "File court case", group: "Legal", nakshatras: [1, 3, 6, 9, 10, 11, 16, 18, 19, 20, 25], weekdays: [0, 2, 4, 6], tithis: [...GOOD_TITHIS, 6, 12], lagna: "any", mercurySensitive: true },
  { key: "agriculture", label: "Sowing / agriculture", group: "Other", nakshatras: uniq([...KSHIPRA, ...STHIRA, ...MRIDU, ...CHARA, 7, 10, 19]), weekdays: BENEFIC_DAYS, tithis: GOOD_TITHIS, lagna: "any" },
];

export const GEM_PLANETS = [
  { key: "Sun", gem: "Ruby (Manik)", weekday: 0 }, { key: "Moon", gem: "Pearl (Moti)", weekday: 1 },
  { key: "Mars", gem: "Red coral (Moonga)", weekday: 2 }, { key: "Mercury", gem: "Emerald (Panna)", weekday: 3 },
  { key: "Jupiter", gem: "Yellow sapphire (Pukhraj)", weekday: 4 }, { key: "Venus", gem: "Diamond / white sapphire", weekday: 5 },
  { key: "Saturn", gem: "Blue sapphire (Neelam)", weekday: 6 }, { key: "Rahu", gem: "Hessonite (Gomed)", weekday: 6 },
  { key: "Ketu", gem: "Cat's eye (Lehsunia)", weekday: 2 },
] as const;

/** Disha Shool: travel towards the direction is avoided on these weekdays. */
export const DISHA_SHOOL: Record<string, number[]> = { east: [1, 6], west: [0, 5], north: [2, 3], south: [4] };

export const NAKSHATRA_NAMES = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
export const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const YOGA_NAMES = ["Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma", "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva", "Vyaghata", "Harshana", "Vajra", "Siddhi", "Vyatipata", "Variyana", "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha", "Shukla", "Brahma", "Indra", "Vaidhriti"];
/** Yogas always avoided for good work. */
export const BAD_YOGAS = [1, 6, 9, 10, 13, 15, 17, 19, 27];
export const SIGN_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];

export function lagnaKind(sign: number): LagnaKind {
  return sign % 3 === 0 ? "movable" : sign % 3 === 1 ? "fixed" : "dual";
}

export type SlotFacts = {
  weekday: number;
  tithi: number;            // 1–30
  nakshatra: number;        // 1–27
  yoga: number;             // 1–27
  karanaIsVishti: boolean;
  lagnaSign: number;
  inBadPeriod: string | null; // Rahu Kaal etc.
  inAbhijit: boolean;
  horaLord: string;
  venusCombust: boolean;
  jupiterCombust: boolean;
  natalMoonNakshatra?: number;
  natalMoonSign?: number;
  moonSign: number;
  /** sidereal Sun sign 0–11 (Kharmas = Sun in Sagittarius or Pisces) */
  sunSign?: number;
};

export type SlotVerdict = { ok: boolean; score: number; good: string[]; bad: string[] };

const TARA_NAMES = ["Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhaka", "Vadha", "Mitra", "Parama Mitra"];

/** Judge one time slot for an activity (Indian / Vedic rules). */
export function judgeSlot(activity: MuhuratActivity, f: SlotFacts, options: { gemPlanet?: string; direction?: string } = {}): SlotVerdict {
  const good: string[] = [];
  const bad: string[] = [];
  let score = 50;
  const pakshaTithi = ((f.tithi - 1) % 15) + 1;
  const shukla = f.tithi <= 15;
  // Hard rules
  if (f.inBadPeriod) bad.push(f.inBadPeriod);
  if (f.karanaIsVishti) bad.push("Bhadra (Vishti karana)");
  if (f.tithi === 30) bad.push("Amavasya");
  if ([4, 9, 14].includes(pakshaTithi) && activity.key !== "repay_loan") bad.push(`Rikta tithi (${pakshaTithi})`);
  if (BAD_YOGAS.includes(f.yoga)) bad.push(`${YOGA_NAMES[f.yoga - 1]} yoga`);
  if (activity.nakshatras.includes(f.nakshatra)) { good.push(`${NAKSHATRA_NAMES[f.nakshatra - 1]} nakshatra`); score += 15; } else bad.push(`${NAKSHATRA_NAMES[f.nakshatra - 1]} nakshatra not suitable`);
  const weekdays = activity.key === "gemstone" && options.gemPlanet
    ? [GEM_PLANETS.find((g) => g.key === options.gemPlanet)?.weekday ?? 0]
    : activity.weekdays;
  if (weekdays.includes(f.weekday)) { good.push(`${WEEKDAY_NAMES[f.weekday]}`); score += 10; } else bad.push(`${WEEKDAY_NAMES[f.weekday]} not suitable`);
  if (activity.tithis.includes(pakshaTithi) || (pakshaTithi === 15 && activity.tithis.includes(15))) { good.push(`Tithi ${shukla ? "Shukla" : "Krishna"} ${pakshaTithi}`); score += 10; }
  else if (![4, 9, 14].includes(pakshaTithi) && f.tithi !== 30) { score -= 5; }
  if (activity.key === "travel" && options.direction && DISHA_SHOOL[options.direction]?.includes(f.weekday)) bad.push(`Disha Shool (${options.direction})`);
  if (activity.needsGuruShukra && f.sunSign !== undefined && (f.sunSign === 8 || f.sunSign === 11)) bad.push(`Kharmas (Sun in ${f.sunSign === 8 ? "Sagittarius" : "Pisces"})`);
  if (activity.needsGuruShukra && (f.venusCombust || f.jupiterCombust)) bad.push(`${f.venusCombust ? "Venus" : "Jupiter"} combust (Guru/Shukra asta)`);
  // Soft rules
  const kinds = Array.isArray(activity.lagna) ? activity.lagna : [activity.lagna];
  if (kinds.includes("any") || kinds.includes(lagnaKind(f.lagnaSign))) { if (!kinds.includes("any")) { good.push(`${SIGN_NAMES[f.lagnaSign]} lagna (${lagnaKind(f.lagnaSign)})`); score += 10; } } else { score -= 10; }
  if (shukla) { score += activity.shuklaPreferred ? 8 : 3; if (activity.shuklaPreferred) good.push("Shukla paksha"); } else if (activity.shuklaPreferred) score -= 5;
  if (f.inAbhijit) { good.push("Abhijit muhurta"); score += 8; }
  if (activity.key === "gemstone" && options.gemPlanet && f.horaLord === options.gemPlanet) { good.push(`${options.gemPlanet} hora`); score += 8; }
  if (f.nakshatra === 8) { good.push("Pushya (best for most work)"); score += 5; }
  if (f.natalMoonNakshatra) {
    const tara = ((f.nakshatra - f.natalMoonNakshatra + 27) % 27) % 9;
    if ([2, 4, 6].includes(tara)) { bad.push(`${TARA_NAMES[tara]} tara`); } else { good.push(`${TARA_NAMES[tara]} tara`); score += 5; }
  }
  if (f.natalMoonSign !== undefined) {
    const house = ((f.moonSign - f.natalMoonSign + 12) % 12) + 1;
    if ([1, 3, 6, 7, 10, 11].includes(house)) { good.push(`Chandra bala (Moon ${house}th from birth Moon)`); score += 5; } else if ([4, 8, 12].includes(house)) { score -= 8; bad.push(`Moon ${house}th from birth Moon`); }
  }
  return { ok: bad.length === 0, score: Math.max(0, Math.min(100, score - bad.length * 15)), good, bad };
}

export type WesternFacts = {
  moonSignTropical: number;
  moonWaxing: boolean;
  moonVoidOfCourse: boolean;
  moonSunDistance: number;
  retrograde: { mercury: boolean; venus: boolean; mars: boolean };
  moonAspects: Array<{ planet: string; aspect: string; applying: boolean }>;
  angularBenefics: string[];
  angularMalefics: string[];
  ascRulerDignity: "domicile" | "exaltation" | "detriment" | "fall" | "peregrine";
};

/** Western electional rules (William Lilly / modern electional practice). */
export function judgeWestern(activity: MuhuratActivity, w: WesternFacts): SlotVerdict {
  const good: string[] = [];
  const bad: string[] = [];
  let score = 50;
  if (w.moonVoidOfCourse) bad.push("Moon void of course");
  if (w.moonSunDistance < 12) bad.push("Moon combust (within 12° of Sun)");
  if (w.moonWaxing) { good.push("Moon waxing"); score += 8; } else score -= 5;
  if ([1, 3].includes(w.moonSignTropical)) { good.push(`Moon in ${SIGN_NAMES[w.moonSignTropical]} (dignified)`); score += 8; }
  if ([7, 9].includes(w.moonSignTropical)) { bad.push(`Moon in ${SIGN_NAMES[w.moonSignTropical]} (fall/detriment)`); }
  if (w.retrograde.mercury && activity.mercurySensitive) bad.push("Mercury retrograde");
  if (w.retrograde.venus && activity.venusSensitive) bad.push("Venus retrograde");
  if (w.retrograde.mars && activity.marsSensitive) bad.push("Mars retrograde");
  for (const a of w.moonAspects.filter((x) => x.applying)) {
    if ((a.planet === "Jupiter" || a.planet === "Venus") && ["trine", "sextile", "conjunction"].includes(a.aspect)) { good.push(`Moon applying ${a.aspect} ${a.planet}`); score += 8; }
    if ((a.planet === "Mars" || a.planet === "Saturn") && ["square", "opposition", "conjunction"].includes(a.aspect)) { bad.push(`Moon applying ${a.aspect} ${a.planet}`); }
  }
  if (w.angularBenefics.length) { good.push(`${w.angularBenefics.join(", ")} angular`); score += 8; }
  if (w.angularMalefics.length) { score -= 8; bad.push(`${w.angularMalefics.join(", ")} on 1st/7th`); }
  if (w.ascRulerDignity === "domicile" || w.ascRulerDignity === "exaltation") { good.push(`Ascendant ruler in ${w.ascRulerDignity}`); score += 6; }
  if (w.ascRulerDignity === "detriment" || w.ascRulerDignity === "fall") { score -= 6; bad.push(`Ascendant ruler in ${w.ascRulerDignity}`); }
  return { ok: bad.length === 0, score: Math.max(0, Math.min(100, score - bad.length * 15)), good, bad };
}
