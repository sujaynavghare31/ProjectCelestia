// Tajika (Varshaphala) helpers: Muntha, Mudda (Vimshottari) dasha, Sahams, year-lord candidates.
const SIGN_LORDS = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
const norm = (value: number) => ((value % 360) + 360) % 360;
const NAK = 40 / 3;

export type Body = { name: string; longitude: number };

/** Muntha moves one sign per year from the natal Lagna sign. */
export function muntha(natalAscSign: number, completedYears: number, varshaAscSign: number) {
  const sign = (natalAscSign + completedYears) % 12;
  return { sign, lord: SIGN_LORDS[sign], house: ((sign - varshaAscSign + 12) % 12) + 1 };
}

const MUDDA_ORDER = ["Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury", "Ketu", "Venus"];
const MUDDA_DAYS: Record<string, number> = { Sun: 18, Moon: 30, Mars: 21, Rahu: 54, Jupiter: 48, Saturn: 57, Mercury: 51, Ketu: 21, Venus: 60 };

/**
 * Mudda dasha: Vimshottari compressed into one solar year.
 * Start lord = (janma nakshatra no. + completed years − 2) mod 9 → 1 Sun, 2 Moon, 3 Mars, 4 Rahu,
 * 5 Jupiter, 6 Saturn, 7 Mercury, 8 Ketu, 0 Venus. The first period keeps the natal Moon's balance.
 */
export function muddaDasha(natalMoonLongitude: number, completedYears: number, start: Date) {
  const nakshatraNumber = Math.floor(norm(natalMoonLongitude) / NAK) + 1;
  const remainder = (((nakshatraNumber + completedYears - 2) % 9) + 9) % 9;
  const firstIndex = (remainder + 8) % 9; // remainder 1 → Sun (index 0), 0 → Venus (index 8)
  const elapsed = (norm(natalMoonLongitude) % NAK) / NAK;
  const yearScale = 365.2425 / 360;
  const periods: Array<{ lord: string; start: Date; end: Date; days: number }> = [];
  let cursor = start.getTime();
  for (let step = 0; step < 9; step += 1) {
    const lord = MUDDA_ORDER[(firstIndex + step) % 9];
    const days = MUDDA_DAYS[lord] * yearScale * (step === 0 ? 1 - elapsed : 1);
    const end = cursor + days * 86400000;
    periods.push({ lord, start: new Date(cursor), end: new Date(end), days });
    cursor = end;
  }
  // The balance left at the start is added back at the end so the year closes on the next return.
  const lastLord = MUDDA_ORDER[firstIndex];
  const tailDays = MUDDA_DAYS[lastLord] * yearScale * elapsed;
  if (tailDays > 0.01) periods.push({ lord: lastLord, start: new Date(cursor), end: new Date(cursor + tailDays * 86400000), days: tailDays });
  return periods;
}

/** A − B + C, adding 30° when C is not between B and A (counted from B to A), per Tajika Neelakanthi. */
function saham(a: number, b: number, c: number) {
  const arcBA = norm(a - b);
  const arcBC = norm(c - b);
  const between = arcBC <= arcBA;
  return norm(a - b + c + (between ? 0 : 30));
}

export type SahamRow = { name: string; meaning: string; formula: string; longitude: number };

export function sahams(bodies: Body[], ascendant: number, isDay: boolean): SahamRow[] {
  const L = (name: string) => bodies.find((body) => body.name === name)?.longitude ?? NaN;
  const asc = ascendant;
  const lagnaLord = SIGN_LORDS[Math.floor(norm(asc) / 30)];
  const cusp = (house: number) => norm(asc + (house - 1) * 30);
  const lordOfCusp = (house: number) => SIGN_LORDS[Math.floor(cusp(house) / 30)];
  const punya = isDay ? saham(L("Moon"), L("Sun"), asc) : saham(L("Sun"), L("Moon"), asc);
  const rows: Array<[string, string, string, number]> = [
    ["Punya", "Fortune, merit", "Moon − Sun + Asc (night: Sun − Moon)", punya],
    ["Vidya", "Education, learning", "Sun − Moon + Asc (night reversed)", isDay ? saham(L("Sun"), L("Moon"), asc) : saham(L("Moon"), L("Sun"), asc)],
    ["Yasas", "Fame", "Jupiter − Punya + Asc (night reversed)", isDay ? saham(L("Jupiter"), punya, asc) : saham(punya, L("Jupiter"), asc)],
    ["Mitra", "Friends", "Jupiter − Punya + Venus (night reversed)", isDay ? saham(L("Jupiter"), punya, L("Venus")) : saham(punya, L("Jupiter"), L("Venus"))],
    ["Mahatmya", "Greatness", "Punya − Mars + Asc (night reversed)", isDay ? saham(punya, L("Mars"), asc) : saham(L("Mars"), punya, asc)],
    ["Asha", "Hopes, desires", "Saturn − Mars + Asc (night reversed)", isDay ? saham(L("Saturn"), L("Mars"), asc) : saham(L("Mars"), L("Saturn"), asc)],
    ["Samartha", "Capability", "Mars − Lagna lord + Asc (night reversed)", isDay ? saham(L("Mars"), L(lagnaLord), asc) : saham(L(lagnaLord), L("Mars"), asc)],
    ["Bhratri", "Siblings", "Jupiter − Saturn + Asc", saham(L("Jupiter"), L("Saturn"), asc)],
    ["Pitri", "Father", "Saturn − Sun + Asc (night reversed)", isDay ? saham(L("Saturn"), L("Sun"), asc) : saham(L("Sun"), L("Saturn"), asc)],
    ["Matri", "Mother", "Moon − Venus + Asc (night reversed)", isDay ? saham(L("Moon"), L("Venus"), asc) : saham(L("Venus"), L("Moon"), asc)],
    ["Putra", "Children", "Jupiter − Moon + Asc (night reversed)", isDay ? saham(L("Jupiter"), L("Moon"), asc) : saham(L("Moon"), L("Jupiter"), asc)],
    ["Vivaha", "Marriage", "Venus − Saturn + Asc (night reversed)", isDay ? saham(L("Venus"), L("Saturn"), asc) : saham(L("Saturn"), L("Venus"), asc)],
    ["Karma", "Work, career", "Mars − Mercury + Asc (night reversed)", isDay ? saham(L("Mars"), L("Mercury"), asc) : saham(L("Mercury"), L("Mars"), asc)],
    ["Roga", "Disease", "Asc − Moon + Asc", saham(asc, L("Moon"), asc)],
    ["Mrityu", "Danger, death", "8th cusp − Moon + Saturn", saham(cusp(8), L("Moon"), L("Saturn"))],
    ["Paradesa", "Foreign travel", "9th cusp − 9th lord + Asc", saham(cusp(9), L(lordOfCusp(9)), asc)],
    ["Dhana", "Wealth", "2nd cusp − 2nd lord + Asc", saham(cusp(2), L(lordOfCusp(2)), asc)],
  ];
  return rows.filter(([, , , value]) => Number.isFinite(value)).map(([name, meaning, formula, longitude]) => ({ name, meaning, formula, longitude }));
}

/** Day chart when the Sun is above the horizon (houses 7–12 from the Ascendant). */
export function isDayChart(sun: number, ascendant: number) {
  return norm(sun - ascendant) >= 180;
}

/** The five office-bearers (Pancha-adhikari) from which the year lord is chosen by strength. */
export function yearLordCandidates(opts: { munthaLord: string; natalAscSign: number; varshaAscSign: number; sunSign: number; moonSign: number; isDay: boolean }) {
  return [
    { office: "Muntha lord", planet: opts.munthaLord },
    { office: "Janma Lagna lord", planet: SIGN_LORDS[opts.natalAscSign] },
    { office: "Varsha Lagna lord", planet: SIGN_LORDS[opts.varshaAscSign] },
    { office: opts.isDay ? "Dina pati (Sun-sign lord, day)" : "Ratri pati (Moon-sign lord, night)", planet: SIGN_LORDS[opts.isDay ? opts.sunSign : opts.moonSign] },
  ];
}
