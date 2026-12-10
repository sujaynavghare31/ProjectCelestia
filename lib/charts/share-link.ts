import { AYANAMSA_OPTIONS } from "@/lib/ayanamsa-options";
import type { ChartStyle, HouseSystem, ZodiacMode } from "@/lib/kundali-types";

export type ShareReferenceLagna = "ascendant" | "moon" | "sun";

export type ShareChartInput = {
  name?: string;
  anonymous?: boolean;
  sex: "male" | "female" | "not-applicable" | "M" | "F";
  date: string;
  time: string;
  city?: string;
  lat: number;
  lng: number;
  timezone: string;
  zodiacMode: ZodiacMode;
  ayanamsa?: string;
  houseSystem: HouseSystem;
  chartStyle: ChartStyle;
  varga: number;
  referenceLagna: ShareReferenceLagna;
  lagnaSign?: string;
  moonSign?: string;
  nakshatra?: string;
};

export type SharePayload = {
  v: 1;
  n?: string;
  s: "M" | "F";
  d: string;
  t: string;
  c: string;
  la: number;
  ln: number;
  tz: string;
  z: ZodiacMode;
  ay?: string;
  hs: HouseSystem;
  st: ChartStyle;
  vg: number;
  rl: ShareReferenceLagna;
  lg?: string;
  mn?: string;
  nk?: string;
};

const MAX_TOKEN_LENGTH = 4096;
const MAX_NAME_LENGTH = 120;
const MAX_CITY_LENGTH = 120;
const MAX_TIMEZONE_LENGTH = 80;
const MAX_HINT_LENGTH = 60;
const ALLOWED_KEYS = new Set([
  "v", "n", "s", "d", "t", "c", "la", "ln", "tz", "z", "ay", "hs",
  "st", "vg", "rl", "lg", "mn", "nk",
]);
const AYANAMSA_KEYS = new Set<string>(AYANAMSA_OPTIONS.map(({ value }) => value));

function cleanText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
  return cleaned.length > 0 && cleaned.length <= maxLength ? cleaned : null;
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1 || month < 1 || month > 12) return false;
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= daysInMonth[month - 1];
}

function isValidTime(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{2}:\d{2}:\d{2}$/.test(value)) return false;
  const [hour, minute, second] = value.split(":").map(Number);
  return hour <= 23 && minute <= 59 && second <= 59;
}

function isValidTimezone(value: unknown): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > MAX_TIMEZONE_LENGTH) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === "string" && allowed.includes(value as T);
}

function encodeBase64Url(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: string): string | null {
  if (!value || value.length > MAX_TOKEN_LENGTH || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function parsePayload(value: unknown): SharePayload | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (Object.keys(candidate).some((key) => !ALLOWED_KEYS.has(key))) return null;
  if (candidate.v !== 1 || (candidate.s !== "M" && candidate.s !== "F")) return null;
  if (!isValidDate(candidate.d) || !isValidTime(candidate.t) || !isValidTimezone(candidate.tz)) return null;
  if (
    typeof candidate.la !== "number" || !Number.isFinite(candidate.la) || candidate.la < -90 || candidate.la > 90
    || typeof candidate.ln !== "number" || !Number.isFinite(candidate.ln) || candidate.ln < -180 || candidate.ln > 180
  ) return null;
  if (!isOneOf(candidate.z, ["sidereal", "tropical"] as const)) return null;
  if (!isOneOf(candidate.hs, ["equal", "placidus", "carter"] as const)) return null;
  if (!isOneOf(candidate.st, ["diamond", "south", "east", "placidus", "bhava"] as const)) return null;
  if (!isOneOf(candidate.rl, ["ascendant", "moon", "sun"] as const)) return null;
  if (typeof candidate.vg !== "number" || !Number.isInteger(candidate.vg) || candidate.vg < 1 || candidate.vg > 60) return null;

  const city = cleanText(candidate.c, MAX_CITY_LENGTH);
  if (!city) return null;
  const name = candidate.n === undefined ? undefined : cleanText(candidate.n, MAX_NAME_LENGTH);
  if (name === null) return null;
  if (candidate.ay !== undefined && (candidate.z !== "sidereal" || !isOneOf(candidate.ay, [...AYANAMSA_KEYS]))) return null;
  const lagnaSign = candidate.lg === undefined ? undefined : cleanText(candidate.lg, MAX_HINT_LENGTH);
  const moonSign = candidate.mn === undefined ? undefined : cleanText(candidate.mn, MAX_HINT_LENGTH);
  const nakshatra = candidate.nk === undefined ? undefined : cleanText(candidate.nk, MAX_HINT_LENGTH);
  if (lagnaSign === null || moonSign === null || nakshatra === null) return null;

  return {
    v: 1,
    ...(name === undefined ? {} : { n: name }),
    s: candidate.s,
    d: candidate.d,
    t: candidate.t,
    c: city,
    la: candidate.la,
    ln: candidate.ln,
    tz: candidate.tz,
    z: candidate.z,
    ...(candidate.ay === undefined ? {} : { ay: candidate.ay as string }),
    hs: candidate.hs,
    st: candidate.st,
    vg: candidate.vg,
    rl: candidate.rl,
    ...(lagnaSign === undefined ? {} : { lg: lagnaSign }),
    ...(moonSign === undefined ? {} : { mn: moonSign }),
    ...(nakshatra === undefined ? {} : { nk: nakshatra }),
  };
}

export function encodeSharePayload(input: ShareChartInput): string {
  const sex = input.sex === "female" || input.sex === "F" ? "F" : "M";
  const payload = parsePayload({
    v: 1,
    ...(input.anonymous ? {} : input.name?.trim() ? { n: input.name } : {}),
    s: sex,
    d: input.date,
    t: input.time,
    c: input.city?.trim() || "Custom coordinates",
    la: input.lat,
    ln: input.lng,
    tz: input.timezone,
    z: input.zodiacMode,
    ...(input.zodiacMode === "sidereal" && input.ayanamsa ? { ay: input.ayanamsa } : {}),
    hs: input.houseSystem,
    st: input.chartStyle,
    vg: input.varga,
    rl: input.referenceLagna,
    ...(input.lagnaSign ? { lg: input.lagnaSign } : {}),
    ...(input.moonSign ? { mn: input.moonSign } : {}),
    ...(input.nakshatra ? { nk: input.nakshatra } : {}),
  });
  if (!payload) throw new TypeError("The chart inputs are not valid for sharing.");
  return encodeBase64Url(JSON.stringify(payload));
}

export function decodeSharePayload(token: string): SharePayload | null {
  const json = decodeBase64Url(token);
  if (!json) return null;
  try {
    return parsePayload(JSON.parse(json));
  } catch {
    return null;
  }
}

export function buildShareUrl(origin: string, input: ShareChartInput): string {
  const url = new URL("/kundali", origin);
  url.searchParams.set("s", encodeSharePayload(input));
  return url.toString();
}

function shareSummary(input: ShareChartInput) {
  const chartName = input.name?.trim();
  const name = input.anonymous
    ? "Anonymous Chart"
    : chartName === "Current transit"
      ? "Shared Chart"
      : chartName || "Vedic Birth Chart";
  const system = input.zodiacMode === "sidereal"
    ? `Vedic · Nirayana · ${input.ayanamsa ?? "Lahiri"}`
    : "Tropical · Sayana";
  return `${name}\n${input.date} · ${input.time} · ${input.city?.trim() || "Custom coordinates"}\n${system}`;
}

export function buildWhatsAppShareText(input: ShareChartInput, url: string): string {
  return `${shareSummary(input)}\n${url}`;
}

export function buildTwitterShareUrl(input: ShareChartInput, url: string): string {
  const text = `${shareSummary(input)} #VedicAstrology #Jyotish`;
  const intent = new URL("https://twitter.com/intent/tweet");
  intent.searchParams.set("text", text);
  intent.searchParams.set("url", url);
  return intent.toString();
}
