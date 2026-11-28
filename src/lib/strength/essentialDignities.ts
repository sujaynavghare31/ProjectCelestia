// ---------------------------------------------------------------------------
// Western (Ptolemaic / Lilly) essential dignities for the seven classical planets.
// Scores (William Lilly): domicile +5, exaltation +4, triplicity +3, term +2,
// face +1; detriment −5, fall −4; peregrine (no essential dignity) −5.
// Traditionally computed in the TROPICAL zodiac; the card lets the user switch.
// ---------------------------------------------------------------------------

export const CLASSICAL = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const;
export type Classical = (typeof CLASSICAL)[number];
export const SIGN_NAMES = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"] as const;

export const DOMICILE: Classical[] = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
export const EXALTATION: Partial<Record<Classical, number>> = { Sun: 0, Moon: 1, Mercury: 5, Venus: 11, Mars: 9, Jupiter: 3, Saturn: 6 };
export const EXALTATION_DEGREE: Partial<Record<Classical, number>> = { Sun: 19, Moon: 3, Mercury: 15, Venus: 27, Mars: 28, Jupiter: 15, Saturn: 21 };

/** Dorothean triplicity rulers: [day, night, participating] for fire, earth, air, water. */
export const TRIPLICITY: Array<[Classical, Classical, Classical]> = [
  ["Sun", "Jupiter", "Saturn"],
  ["Venus", "Moon", "Mars"],
  ["Saturn", "Mercury", "Jupiter"],
  ["Venus", "Mars", "Moon"],
];

/** Egyptian terms (bounds): [planet, end degree] per sign. */
export const EGYPTIAN_TERMS: Array<Array<[Classical, number]>> = [
  [["Jupiter", 6], ["Venus", 12], ["Mercury", 20], ["Mars", 25], ["Saturn", 30]],
  [["Venus", 8], ["Mercury", 14], ["Jupiter", 22], ["Saturn", 27], ["Mars", 30]],
  [["Mercury", 6], ["Jupiter", 12], ["Venus", 17], ["Mars", 24], ["Saturn", 30]],
  [["Mars", 7], ["Venus", 13], ["Mercury", 19], ["Jupiter", 26], ["Saturn", 30]],
  [["Jupiter", 6], ["Venus", 11], ["Saturn", 18], ["Mercury", 24], ["Mars", 30]],
  [["Mercury", 7], ["Venus", 17], ["Jupiter", 21], ["Mars", 28], ["Saturn", 30]],
  [["Saturn", 6], ["Mercury", 14], ["Jupiter", 21], ["Venus", 28], ["Mars", 30]],
  [["Mars", 7], ["Venus", 11], ["Mercury", 19], ["Jupiter", 24], ["Saturn", 30]],
  [["Jupiter", 12], ["Venus", 17], ["Mercury", 21], ["Saturn", 26], ["Mars", 30]],
  [["Mercury", 7], ["Jupiter", 14], ["Venus", 22], ["Saturn", 26], ["Mars", 30]],
  [["Mercury", 7], ["Venus", 13], ["Jupiter", 20], ["Mars", 25], ["Saturn", 30]],
  [["Venus", 12], ["Jupiter", 16], ["Mercury", 19], ["Mars", 28], ["Saturn", 30]],
];

/** Chaldean faces (decans) from Aries 0°: Mars, Sun, Venus, Mercury, Moon, Saturn, Jupiter, … */
const CHALDEAN: Classical[] = ["Mars", "Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter"];

const mod = (value: number, n: number) => ((value % n) + n) % n;

export function termRuler(sign: number, degree: number): Classical {
  return EGYPTIAN_TERMS[sign].find(([, end]) => degree < end)?.[0] ?? EGYPTIAN_TERMS[sign][4][0];
}

export function faceRuler(longitude: number): Classical {
  return CHALDEAN[Math.floor(mod(longitude, 360) / 10) % 7];
}

export type DignityRow = {
  planet: Classical;
  longitude: number;
  sign: number;
  degree: number;
  domicile: boolean;
  exaltation: boolean;
  triplicity: boolean;
  term: boolean;
  face: boolean;
  detriment: boolean;
  fall: boolean;
  peregrine: boolean;
  score: number;
  rulers: { domicile: Classical; exaltation: Classical | "—"; triplicity: [Classical, Classical, Classical]; term: Classical; face: Classical };
  labels: string[];
};

export function essentialDignity(planet: Classical, longitude: number, isDayChart: boolean): DignityRow {
  const L = mod(longitude, 360);
  const sign = Math.floor(L / 30);
  const degree = L - sign * 30;
  const opposite = mod(sign + 6, 12);
  const exaltedIn = EXALTATION[planet];
  const triplicityRulers = TRIPLICITY[sign % 4];
  const domicile = DOMICILE[sign] === planet;
  const exaltation = exaltedIn === sign;
  const triplicity = (isDayChart ? triplicityRulers[0] : triplicityRulers[1]) === planet;
  const term = termRuler(sign, degree) === planet;
  const face = faceRuler(L) === planet;
  const detriment = DOMICILE[opposite] === planet;
  const fall = exaltedIn !== undefined && mod(exaltedIn + 6, 12) === sign;
  const peregrine = !domicile && !exaltation && !triplicity && !term && !face;
  const score = (domicile ? 5 : 0) + (exaltation ? 4 : 0) + (triplicity ? 3 : 0) + (term ? 2 : 0) + (face ? 1 : 0)
    - (detriment ? 5 : 0) - (fall ? 4 : 0) - (peregrine ? 5 : 0);
  const exaltationRuler = (Object.entries(EXALTATION).find(([, value]) => value === sign)?.[0] as Classical | undefined) ?? "—";
  const labels = [
    domicile && "Domicile +5", exaltation && "Exaltation +4", triplicity && "Triplicity +3", term && "Term +2", face && "Face +1",
    detriment && "Detriment −5", fall && "Fall −4", peregrine && "Peregrine −5",
  ].filter((label): label is string => Boolean(label));
  return {
    planet, longitude: L, sign, degree, domicile, exaltation, triplicity, term, face, detriment, fall, peregrine, score,
    rulers: { domicile: DOMICILE[sign], exaltation: exaltationRuler, triplicity: triplicityRulers, term: termRuler(sign, degree), face: faceRuler(L) },
    labels,
  };
}

/** Day chart when the Sun is above the horizon (houses 7–12 counted from the Ascendant). */
export function isDayChart(sunLongitude: number, ascendantLongitude: number) {
  return mod(sunLongitude - ascendantLongitude, 360) >= 180;
}

export function essentialDignities(planets: Array<{ name: string; longitude: number }>, ascendantLongitude: number, zodiacShift = 0) {
  const sun = planets.find((planet) => planet.name === "Sun");
  const day = sun ? isDayChart(sun.longitude, ascendantLongitude) : true;
  const rows = CLASSICAL.flatMap((name) => {
    const planet = planets.find((item) => item.name === name);
    return planet ? [essentialDignity(name, planet.longitude + zodiacShift, day)] : [];
  });
  return { isDayChart: day, rows };
}
