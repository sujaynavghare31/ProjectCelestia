// ---------------------------------------------------------------------------
// Divisional-chart (varga) engine — one place for every varga used by the portal.
//
// Standard keys "D1" … "D60" follow the traditional Parashara rules used by
// Jagannatha Hora's defaults. Extra keys cover the higher vargas:
//   D81       Nava-navamsa (parivritti / cyclic: L × 81)
//   D108-ND   Ashtottaramsa, Navamsa → Dwadasamsa (D12 of the D9)  — JHora default
//   D108-DN   Ashtottaramsa, Dwadasamsa → Navamsa (D9 of the D12)
//   D108-C    Ashtottaramsa, cyclic (L × 108)
//   D144      Dwadas-dwadasamsa (D12 of the D12)
//   D144-C    Dwadas-dwadasamsa, cyclic
//   D150      Nadiamsa, JHora (own sign, forward)
//   D150-C    Nadiamsa, cyclic
// Pure TypeScript; verified against a golden table generated with an
// independent implementation (see engine.test.ts / golden.json).
// ---------------------------------------------------------------------------

export type VargaKey = string;

export type VargaDefinition = {
  key: VargaKey;
  division: number;
  label: string;
  description: string;
  group: "shodasha" | "other";
  method: string;
};

const mod = (value: number, n: number) => ((value % n) + n) % n;
const EPS = 1e-9;

export const VARGA_DEFINITIONS: VargaDefinition[] = [
  { key: "D1", division: 1, label: "D1 · Rashi", description: "Primary birth chart", group: "shodasha", method: "Rashi" },
  { key: "D2", division: 2, label: "D2 · Hora", description: "Wealth & sustenance", group: "shodasha", method: "Parashara (Leo / Cancer)" },
  { key: "D3", division: 3, label: "D3 · Drekkana", description: "Siblings & courage", group: "shodasha", method: "Parashara (1st, 5th, 9th)" },
  { key: "D4", division: 4, label: "D4 · Chaturthamsha", description: "Fortune, property & comforts", group: "shodasha", method: "Parashara (kendras)" },
  { key: "D7", division: 7, label: "D7 · Saptamsha", description: "Children & progeny", group: "shodasha", method: "Parashara (even from 7th)" },
  { key: "D9", division: 9, label: "D9 · Navamsha", description: "Marriage, dharma & inner self", group: "shodasha", method: "Parashara" },
  { key: "D10", division: 10, label: "D10 · Dashamsha", description: "Career, profession & status", group: "shodasha", method: "Parashara (even from 9th)" },
  { key: "D12", division: 12, label: "D12 · Dwadashamsha", description: "Parents & ancestry", group: "shodasha", method: "Parashara" },
  { key: "D16", division: 16, label: "D16 · Shodashamsha", description: "Vehicles & comforts", group: "shodasha", method: "Parashara" },
  { key: "D20", division: 20, label: "D20 · Vimshamsha", description: "Spiritual progress & devotion", group: "shodasha", method: "Parashara" },
  { key: "D24", division: 24, label: "D24 · Chaturvimshamsha", description: "Education & learning", group: "shodasha", method: "Parashara" },
  { key: "D27", division: 27, label: "D27 · Saptavimshamsha", description: "Strengths & weaknesses", group: "shodasha", method: "Parashara" },
  { key: "D30", division: 30, label: "D30 · Trimshamsha", description: "Misfortunes & diseases", group: "shodasha", method: "Parashara (unequal)" },
  { key: "D40", division: 40, label: "D40 · Khavedamsha", description: "Auspicious & inauspicious effects", group: "shodasha", method: "Parashara" },
  { key: "D45", division: 45, label: "D45 · Akshavedamsha", description: "Paternal & maternal legacy", group: "shodasha", method: "Parashara" },
  { key: "D60", division: 60, label: "D60 · Shashtiamsha", description: "Past-life karma", group: "shodasha", method: "Parashara (from the sign)" },
  { key: "D5", division: 5, label: "D5 · Panchamsha", description: "Power, fame & authority", group: "other", method: "Parashara" },
  { key: "D6", division: 6, label: "D6 · Shashthamsha", description: "Health & enemies", group: "other", method: "Parashara" },
  { key: "D8", division: 8, label: "D8 · Ashtamsha", description: "Sudden events & longevity", group: "other", method: "Parashara" },
  { key: "D11", division: 11, label: "D11 · Rudramsha", description: "Gains, destruction & battles", group: "other", method: "Parashara (Sanjay Rath)" },
  { key: "D30-C", division: 30, label: "D30 · Trimshamsha (cyclic)", description: "Parivritti / cyclic (30 equal parts of 1°)", group: "other", method: "Parivritti / cyclic" },
  { key: "D81", division: 81, label: "D81 · Nava-navamsha", description: "Subtle karma, rectification", group: "other", method: "Parivritti / cyclic" },
  { key: "D108-ND", division: 108, label: "D108 ND · Ashtottaramsha", description: "Navamsa → Dwadasamsa (D12 of D9)", group: "other", method: "Navamsa-Dwadasamsa" },
  { key: "D108-DN", division: 108, label: "D108 DN · Ashtottaramsha", description: "Dwadasamsa → Navamsa (D9 of D12)", group: "other", method: "Dwadasamsa-Navamsa" },
  { key: "D108-C", division: 108, label: "D108 · Ashtottaramsha (cyclic)", description: "Parivritti / cyclic", group: "other", method: "Parivritti / cyclic" },
  { key: "D144", division: 144, label: "D144 · Dwadas-dwadashamsha", description: "D12 of the D12", group: "other", method: "Parashara" },
  { key: "D144-C", division: 144, label: "D144 · Dwadas-dwadashamsha (cyclic)", description: "Parivritti / cyclic", group: "other", method: "Parivritti / cyclic" },
  { key: "D150", division: 150, label: "D150 · Nadiamsha", description: "Nadi readings, finest timing", group: "other", method: "JHora (own sign, forward)" },
  { key: "D150-C", division: 150, label: "D150 · Nadiamsha (cyclic)", description: "Parivritti / cyclic", group: "other", method: "Parivritti / cyclic" },
];

export const SHODASHA_VARGA_KEYS = VARGA_DEFINITIONS.filter((item) => item.group === "shodasha").map((item) => item.key);
export const OTHER_VARGA_KEYS = VARGA_DEFINITIONS.filter((item) => item.group === "other").map((item) => item.key);

export function vargaDefinition(key: VargaKey | number) {
  const normalized = normalizeVargaKey(key);
  return VARGA_DEFINITIONS.find((item) => item.key === normalized);
}

export function normalizeVargaKey(key: VargaKey | number): VargaKey {
  if (typeof key === "number") return `D${key}`;
  const trimmed = key.trim().toUpperCase();
  return trimmed.startsWith("D") ? trimmed : `D${trimmed}`;
}

/** Short label for chart titles, e.g. "D9" or "D108 ND". */
export function vargaShortLabel(key: VargaKey | number) {
  return normalizeVargaKey(key).replace("-", " ");
}

type Position = { sign: number; degree: number };

const part = (degree: number, size: number) => Math.floor(degree / size + EPS);

/** Traditional Parashara sign of a (sign, degree-in-sign) for one division. */
function parasharaSign(sign: number, degree: number, division: number): number {
  const odd = sign % 2 === 0; // Aries (0) is an odd sign
  const modality = sign % 3; // 0 movable, 1 fixed, 2 dual
  const p = Math.min(division - 1, part(degree, 30 / division));
  switch (division) {
    case 1: return sign;
    case 2: return odd ? (p === 0 ? 4 : 3) : (p === 0 ? 3 : 4);
    case 3: return mod(sign + 4 * p, 12);
    case 4: return mod(sign + 3 * p, 12);
    case 5: return odd ? [0, 10, 8, 2, 6][p] : [1, 5, 11, 9, 7][p];
    case 6: return mod((odd ? 0 : 6) + p, 12);
    case 7: return mod((odd ? sign : sign + 6) + p, 12);
    case 8: return mod([0, 8, 4][modality] + p, 12);
    case 9: return mod([sign, sign + 8, sign + 4][modality] + p, 12);
    case 10: return mod((odd ? sign : sign + 8) + p, 12);
    case 11: return mod(12 - sign + p, 12);
    case 12: return mod(sign + p, 12);
    case 16: return mod([0, 4, 8][modality] + p, 12);
    case 20: return mod([0, 8, 4][modality] + p, 12);
    case 24: return mod((odd ? 4 : 3) + p, 12);
    case 27: return mod([0, 3, 6, 9][sign % 4] + p, 12);
    case 30:
      return odd
        ? (degree < 5 ? 0 : degree < 10 ? 10 : degree < 18 ? 8 : degree < 25 ? 2 : 6)
        : (degree < 5 ? 1 : degree < 12 ? 5 : degree < 20 ? 11 : degree < 25 ? 9 : 7);
    case 40: return mod((odd ? 0 : 6) + p, 12);
    case 45: return mod([0, 4, 8][modality] + p, 12);
    case 60: return mod(sign + p, 12);
    case 150: return mod(sign + p, 12);
    default: return mod(sign * division + p, 12);
  }
}

function cyclicSign(sign: number, degree: number, division: number) {
  return mod(sign * division + Math.min(division - 1, part(degree, 30 / division)), 12);
}

/** Varga position with the degree inside the varga sign (forward projection, as JHora). */
function project(position: Position, division: number, cyclic = false): Position {
  const sign = cyclic ? cyclicSign(position.sign, position.degree, division) : parasharaSign(position.sign, position.degree, division);
  return { sign, degree: mod(position.degree * division, 30) };
}

function toPosition(longitude: number): Position {
  const normalized = mod(longitude, 360);
  const sign = Math.min(11, Math.floor(normalized / 30 + EPS));
  return { sign, degree: Math.max(0, normalized - sign * 30) };
}

/** Sign (0 = Aries) and degree of a sidereal longitude in a varga. */
export function vargaPosition(longitude: number, key: VargaKey | number): Position {
  const normalizedKey = normalizeVargaKey(key);
  const position = toPosition(longitude);
  switch (normalizedKey) {
    case "D30-C": return project(position, 30, true);
    case "D81": return project(position, 81, true);
    case "D108-ND": return project(project(position, 9), 12);
    case "D108-DN": return project(project(position, 12), 9);
    case "D108":
    case "D108-C": return project(position, 108, true);
    case "D144": return project(project(position, 12), 12);
    case "D144-C": return project(position, 144, true);
    case "D150": return project(position, 150);
    case "D150-C": return project(position, 150, true);
    default: {
      const division = Number(normalizedKey.slice(1));
      if (!Number.isInteger(division) || division < 1) throw new Error(`Unknown varga ${String(key)}`);
      return project(position, division);
    }
  }
}

export function vargaSignOf(longitude: number, key: VargaKey | number): number {
  return vargaPosition(longitude, key).sign;
}
