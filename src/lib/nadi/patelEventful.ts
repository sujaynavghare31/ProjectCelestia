// ---------------------------------------------------------------------------
// C.S. Patel — eventful years from the Navamsa (Navamsa in Astrology, ch. 10).
// One navamsa (3°20′ = 200 arc-minutes) = one year of life; counts are inclusive.
// Port of the workbook Patel_Navamsa_Eventful_Years.xlsx (Calc / Events / Timeline sheets).
// ---------------------------------------------------------------------------

export const PATEL_SIGN_LORDS = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"] as const;
export const PATEL_BODIES = ["Lagna", "Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Gulika"] as const;
export type PatelBody = (typeof PATEL_BODIES)[number];
export type PatelNature = "Neutral" | "Benefic" | "Malefic";
export type PatelMethod = "M1" | "M2" | "M3" | "M4" | "M5";

export const PATEL_METHODS: Record<PatelMethod, { label: string; source: string }> = {
  M1: { label: "M1 Body → Lagna", source: "Hora Sara" },
  M2: { label: "M2 Lagna → Body", source: "Prasna Marga" },
  M3: { label: "M3 0° Aries → Body", source: "Exact date" },
  M4: { label: "M4 Body → its navamsa lord", source: "Sanketa Nidhi" },
  M5: { label: "M5 Body → Moon", source: "Moon count" },
};

export const PATEL_NATURE: Record<PatelBody, PatelNature> = {
  Lagna: "Neutral", Sun: "Malefic", Moon: "Benefic", Mars: "Malefic", Mercury: "Benefic", Jupiter: "Benefic",
  Venus: "Benefic", Saturn: "Malefic", Rahu: "Malefic", Ketu: "Malefic", Gulika: "Malefic",
};

const mod = (v: number, n: number) => ((v % n) + n) % n;

export type PatelCalcRow = {
  body: PatelBody;
  arcMinutes: number;
  navamsa: number; // 1–108
  remainder: number; // arc-minutes inside the navamsa
  navamsaSign: number; // 0–11
  navamsaLord: string;
  nature: PatelNature;
  m1: number | null; m2: number | null; m3: number; m4: number | null; m5: number | null;
  m3Date: string; // exact date from method 3 (yyyy-mm-dd)
};

export type PatelEvent = {
  body: PatelBody; method: PatelMethod; year: number; age: number; nature: PatelNature;
  expected: "Good events" | "Difficult events" | "Notable year"; from: string; to: string; hits: number; exact?: string;
};

/** Sidereal longitude (degrees) → arc-minutes, truncated to whole minutes like the workbook input (sign, degree, minute). */
export const arcMinutesOf = (longitude: number) => Math.floor(mod(longitude, 360) * 60 + 1e-7);
export const patelNavamsa = (arcMin: number) => Math.floor(mod(arcMin, 21600) / 200) + 1;

/** Excel EDATE on a yyyy-mm-dd string (day clamped to the month's end). */
export function edate(iso: string, months: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12), nm = mod(total, 12);
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return new Date(Date.UTC(ny, nm, Math.min(d, last)));
}
const iso = (dt: Date) => dt.toISOString().slice(0, 10);
const addDays = (dt: Date, days: number) => new Date(dt.getTime() + days * 86400000);

/** Year N of life: EDATE(DOB,(N−1)·12) … EDATE(DOB,N·12) − 1. */
export function yearRange(dob: string, year: number) {
  return { from: iso(edate(dob, (year - 1) * 12)), to: iso(addDays(edate(dob, year * 12), -1)) };
}

export function patelCalc(longitudes: Partial<Record<PatelBody, number>>, dob: string): PatelCalcRow[] {
  const lons: Partial<Record<PatelBody, number>> = { ...longitudes };
  if (lons.Ketu === undefined && lons.Rahu !== undefined) lons.Ketu = mod(lons.Rahu + 180, 360);
  if (lons.Lagna === undefined) throw new Error("Lagna longitude is required.");
  const nums = new Map<string, number>();
  const base = PATEL_BODIES.filter((b) => lons[b] !== undefined).map((body) => {
    const arc = arcMinutesOf(lons[body]!);
    const n = patelNavamsa(arc);
    nums.set(body, n);
    return { body, arc, n };
  });
  const lagna = nums.get("Lagna")!;
  const moon = nums.get("Moon");
  return base.map(({ body, arc, n }) => {
    const navamsaSign = mod(n - 1, 12);
    const navamsaLord = PATEL_SIGN_LORDS[navamsaSign];
    const lordNum = nums.get(navamsaLord);
    const remainder = mod(arc, 200);
    const extraDays = Math.round((remainder / 200) * 360);
    const exact = addDays(edate(dob, (n - 1) * 12 + Math.floor(extraDays / 30)), extraDays % 30);
    return {
      body, arcMinutes: arc, navamsa: n, remainder, navamsaSign, navamsaLord, nature: PATEL_NATURE[body],
      m1: body === "Lagna" ? null : mod(lagna - n, 108) + 1,
      m2: body === "Lagna" ? null : mod(n - lagna, 108) + 1,
      m3: n,
      m4: navamsaLord === body ? 109 : lordNum === undefined ? null : mod(lordNum - n, 108) + 1,
      m5: body === "Moon" || moon === undefined ? null : mod(moon - n, 108) + 1,
      m3Date: iso(exact),
    };
  });
}

/** Flat events (workbook "Events" order: method block, then body) sorted by year; hits = events in the same year. */
export function patelTimeline(rows: PatelCalcRow[], dob: string): PatelEvent[] {
  const methods: PatelMethod[] = ["M1", "M2", "M3", "M4", "M5"];
  const events: Omit<PatelEvent, "hits">[] = [];
  for (const method of methods) {
    for (const r of rows) {
      const year = method === "M1" ? r.m1 : method === "M2" ? r.m2 : method === "M3" ? r.m3 : method === "M4" ? r.m4 : r.m5;
      if (year === null) continue;
      const expected = r.nature === "Benefic" ? "Good events" : r.nature === "Malefic" ? "Difficult events" : "Notable year";
      events.push({ body: r.body, method, year, age: year - 1, nature: r.nature, expected, ...yearRange(dob, year), ...(method === "M3" ? { exact: r.m3Date } : {}) });
    }
  }
  const counts = new Map<number, number>();
  for (const e of events) counts.set(e.year, (counts.get(e.year) ?? 0) + 1);
  return events.map((e, i) => ({ e, i })).sort((a, b) => a.e.year - b.e.year || a.i - b.i).map(({ e }) => ({ ...e, hits: counts.get(e.year)! }));
}
