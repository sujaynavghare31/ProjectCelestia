import { AYANAMSA_OPTIONS } from "@/lib/ayanamsa-options";
import { normalizeCustomAyanamsaDegrees } from "@/lib/ayanamsa-utils";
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
  customAyanamsaDegrees?: number;
  houseSystem: HouseSystem;
  chartStyle: ChartStyle;
  varga: number;
  referenceLagna: ShareReferenceLagna;
  lagnaSign?: string;
  moonSign?: string;
  nakshatra?: string;
};

export type SharePayload = {
  v: 1 | 2;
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
  ca?: number;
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
const TZ_PRESETS = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Africa/Johannesburg",
  "America/Chicago",
  "America/Toronto",
  "America/Sao_Paulo",
  "Asia/Dhaka",
] as const;
const ALLOWED_KEYS = new Set([
  "v", "n", "s", "d", "t", "c", "la", "ln", "tz", "z", "ay", "ca", "hs",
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

  function encodeBytesBase64Url(bytes: Uint8Array): string {
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function decodeBytesBase64Url(value: string): Uint8Array | null {
    if (!value || value.length > MAX_TOKEN_LENGTH || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
    try {
      const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
      const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
      return Uint8Array.from(binary, (character) => character.charCodeAt(0));
    } catch {
      return null;
    }
  }

  function readUint24(bytes: Uint8Array, offset: number): number {
    return (bytes[offset] << 16) | (bytes[offset + 1] << 8) | bytes[offset + 2];
  }

  function writeUint24(bytes: Uint8Array, offset: number, value: number) {
    bytes[offset] = (value >>> 16) & 255;
    bytes[offset + 1] = (value >>> 8) & 255;
    bytes[offset + 2] = value & 255;
  }

  function utf8Bytes(value: string, maxLength: number): Uint8Array {
    return new TextEncoder().encode(value).slice(0, maxLength);
  }

  function readUtf8(bytes: Uint8Array, offset: number, length: number): string | null {
    if (length < 0 || offset + length > bytes.length) return null;
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes.slice(offset, offset + length));
    } catch {
      return null;
    }
  }

  function ayanamsaIndex(value: string | undefined): number {
    const index = AYANAMSA_OPTIONS.findIndex(({ value: option }) => option === value);
    return index >= 0 && index < 16 ? index : 0;
  }

  function hasBinaryAyanamsa(value: string | undefined): boolean {
    const index = AYANAMSA_OPTIONS.findIndex(({ value: option }) => option === value);
    return index >= 0 && index < 16;
  }

  function signIndex(value: string | undefined): number {
    if (!value) return 0;
    const index = ["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"]
      .findIndex((sign) => sign.toLowerCase() === value.toLowerCase());
    return index >= 0 ? index : 0;
  }

  function encodeBinaryV2(input: ShareChartInput): string {
    const sex = input.sex === "female" || input.sex === "F" ? 1 : 0;
    const zodiac = input.zodiacMode === "tropical" ? 1 : 0;
    const ayan = ayanamsaIndex(input.ayanamsa);
    const house = ["equal", "placidus", "carter"].indexOf(input.houseSystem);
    const style = ["diamond", "south", "east", "placidus", "bhava"].indexOf(input.chartStyle);
    const varga = Math.max(1, Math.min(60, input.varga));
    const ref = ["ascendant", "moon", "sun"].indexOf(input.referenceLagna);
    const hasName = input.anonymous ? 0 : input.name?.trim() ? 1 : 0;
    const presetIndex = TZ_PRESETS.indexOf(input.timezone as typeof TZ_PRESETS[number]);
    const tzCode = presetIndex >= 0 ? presetIndex : 15;
    const lagna = signIndex(input.lagnaSign);
    const moon = signIndex(input.moonSign);
    const nakshatra = input.nakshatra ? Array.from(input.nakshatra).reduce((sum, character) => (sum + character.charCodeAt(0)) & 63, 0) : 0;

    const fields: Array<[number, number]> = [
      [sex, 1], [zodiac, 1], [ayan, 4], [house, 2], [style, 3],
      [varga, 6], [ref, 2], [hasName, 1], [tzCode, 4],
      [lagna, 5], [moon, 5], [nakshatra, 6],
    ];
    let value = 0;
    let bitLength = 0;
    for (const [field, width] of fields) {
      value = (value * (2 ** width)) + Math.max(0, field);
      bitLength += width;
    }
    const packed = new Uint8Array(18);
    packed[0] = 2;
    for (let index = 4; index >= 0; index -= 1) {
      packed[1 + index] = value & 255;
      value = Math.floor(value / 256);
    }

    const [year, month, day] = input.date.split("-").map(Number);
    const dateValue = (year << 9) | (month << 5) | day;
    const [hour, minute, second] = input.time.split(":").map(Number);
    const seconds = (hour * 3600) + (minute * 60) + second;
    const latValue = Math.round((input.lat + 90) * 10000);
    const lngValue = Math.round((input.lng + 180) * 10000);
    writeUint24(packed, 6, dateValue);
    writeUint24(packed, 9, seconds);
    writeUint24(packed, 12, latValue);
    writeUint24(packed, 15, lngValue);

    let tail: Uint8Array[] = [];
    if (tzCode === 15) {
      const timezone = utf8Bytes(input.timezone, 80);
      tail.push(Uint8Array.of(timezone.length), timezone);
    }
    const city = utf8Bytes(input.city?.trim() || "Custom coordinates", 40);
    tail.push(Uint8Array.of(city.length), city);
    if (hasName === 1) {
      const name = utf8Bytes(input.name?.trim() || "", 40);
      tail.push(Uint8Array.of(name.length), name);
    }
    const tailLength = tail.reduce((sum, bytes) => sum + bytes.length, 0);
    const result = new Uint8Array(packed.length + tailLength);
    result.set(packed, 0);
    let offset = packed.length;
    for (const bytes of tail) {
      result.set(bytes, offset);
      offset += bytes.length;
    }
    return encodeBytesBase64Url(result);
  }

  function decodeBinaryV2(bytes: Uint8Array): SharePayload | null {
    if (bytes.length < 18 || bytes[0] !== 2) return null;
    let value = 0;
    for (let index = 1; index <= 5; index += 1) value = (value * 256) + bytes[index];
    const readBits = (width: number) => {
      const mask = (1 << width) - 1;
      const field = value & mask;
      value = Math.floor(value / (2 ** width));
      return field;
    };
    const nakshatra = readBits(6);
    const moon = readBits(5);
    const lagna = readBits(5);
    const tzCode = readBits(4);
    const hasName = readBits(1);
    const ref = readBits(2);
    const varga = readBits(6);
    const style = readBits(3);
    const house = readBits(2);
    const ayan = readBits(4);
    const zodiac = readBits(1);
    const sex = readBits(1);
    void nakshatra;
    void moon;
    void lagna;

    const dateValue = readUint24(bytes, 6);
    const seconds = readUint24(bytes, 9);
    const latValue = readUint24(bytes, 12);
    const lngValue = readUint24(bytes, 15);
    const year = (dateValue >>> 9) & 4095;
    const month = (dateValue >>> 5) & 15;
    const day = dateValue & 31;
    if (seconds > 86399 || latValue > 2700000 || lngValue > 3600000) return null;
    const date = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const time = `${String(Math.floor(seconds / 3600)).padStart(2, "0")}:${String(Math.floor((seconds % 3600) / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    const lat = Math.round((((latValue / 10000) - 90) + Number.EPSILON) * 10000) / 10000;
    const lng = Math.round((((lngValue / 10000) - 180) + Number.EPSILON) * 10000) / 10000;

    let offset = 18;
    let timezone = tzCode < TZ_PRESETS.length ? TZ_PRESETS[tzCode] : "";
    if (tzCode === 15) {
      if (offset >= bytes.length) return null;
      const timezoneLength = bytes[offset++];
      if (timezoneLength > 80 || offset + timezoneLength > bytes.length) return null;
      timezone = readUtf8(bytes, offset, timezoneLength) ?? "";
      offset += timezoneLength;
    }
    if (offset >= bytes.length) return null;
    const cityLength = bytes[offset++];
    if (cityLength > 40 || offset + cityLength > bytes.length) return null;
    const city = readUtf8(bytes, offset, cityLength) ?? "";
    offset += cityLength;
    let name: string | undefined;
    if (hasName === 1) {
      if (offset >= bytes.length) return null;
      const nameLength = bytes[offset++];
      if (nameLength > 40 || offset + nameLength > bytes.length) return null;
      name = readUtf8(bytes, offset, nameLength) || undefined;
    }
    if (offset > bytes.length) return null;
    const ayanOptions = AYANAMSA_OPTIONS.map(({ value: option }) => option);
    return parsePayload({
      v: 1,
      ...(name ? { n: name } : {}),
      s: sex === 1 ? "F" : "M",
      d: date,
      t: time,
      c: city,
      la: lat,
      ln: lng,
      tz: timezone,
      z: zodiac === 1 ? "tropical" : "sidereal",
      ...(zodiac === 0 && ayanOptions[ayan] ? { ay: ayanOptions[ayan] } : {}),
      hs: ["equal", "placidus", "carter"][house] ?? "equal",
      st: ["diamond", "south", "east", "placidus", "bhava"][style] ?? "diamond",
      vg: varga,
      rl: ["ascendant", "moon", "sun"][ref] ?? "ascendant",
    });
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
  const customAyanamsaDegrees = candidate.ca === undefined
    ? null
    : typeof candidate.ca === "number"
      ? normalizeCustomAyanamsaDegrees(candidate.ca)
      : null;
  if (candidate.ay === "custom" && (customAyanamsaDegrees === null || typeof candidate.ca !== "number" || candidate.ca < -360 || candidate.ca > 360)) return null;
  if (candidate.ca !== undefined && candidate.ay !== "custom") return null;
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
    ...(customAyanamsaDegrees === null ? {} : { ca: customAyanamsaDegrees }),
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
    ...(input.zodiacMode === "sidereal" && input.ayanamsa === "custom" && input.customAyanamsaDegrees !== undefined
      ? { ca: input.customAyanamsaDegrees }
      : {}),
    hs: input.houseSystem,
    st: input.chartStyle,
    vg: input.varga,
    rl: input.referenceLagna,
    ...(input.lagnaSign ? { lg: input.lagnaSign } : {}),
    ...(input.moonSign ? { mn: input.moonSign } : {}),
    ...(input.nakshatra ? { nk: input.nakshatra } : {}),
  });
  if (!payload) throw new TypeError("The chart inputs are not valid for sharing.");
  if (input.zodiacMode === "sidereal" && !hasBinaryAyanamsa(input.ayanamsa)) {
    return encodeBase64Url(JSON.stringify(payload));
  }
  return encodeBinaryV2(input);
}

export function decodeSharePayload(token: string): SharePayload | null {
  const bytes = decodeBytesBase64Url(token);
  if (bytes?.[0] === 2) return decodeBinaryV2(bytes);
  const json = decodeBase64Url(token);
  if (!json) return null;
  try {
    return parsePayload(JSON.parse(json));
  } catch {
    return null;
  }
}

export function buildShareUrl(origin: string, input: ShareChartInput): string {
  const url = new URL(`/s/${encodeSharePayload(input)}`, origin);
  return url.toString();
}

function shareSummary(input: ShareChartInput) {
  const chartName = input.name?.trim();
  const name = input.anonymous
    ? "Anonymous Chart"
    : chartName && chartName !== "Current transit" && chartName !== "Live Moment Chart"
      ? chartName
      : "Birth Chart";
  const system = input.zodiacMode === "sidereal"
    ? `Vedic · Nirayana · ${ayanamsaDisplayName(input.ayanamsa)}${input.ayanamsa === "custom" && input.customAyanamsaDegrees !== undefined ? ` (${input.customAyanamsaDegrees.toFixed(4)}°)` : ""}`
    : "Tropical · Sayana";
  const date = formatShareDate(input.date);
  const time = formatShareTime(input.time);
  return `*${name}*\n${date} · ${time} · ${input.city?.trim() || "Custom coordinates"}\n${system}`;
}

export function ayanamsaDisplayName(value?: string): string {
  switch (value?.toLowerCase()) {
    case "lahiri": return "Lahiri";
    case "kp": case "krishnamurti": return "KP";
    case "raman": return "Raman";
    case "true_chitra": case "true-citra": case "true citra": return "True Citra";
    default: return value ? value.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) : "Lahiri";
  }
}

function formatShareDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(date).replace(/\s/g, " ");
}

function formatShareTime(value: string): string {
  const [hourText, minuteText] = value.split(":");
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return value;
  const suffix = hour >= 12 ? "PM" : "AM";
  const displayHour = hour % 12 || 12;
  return `${String(displayHour).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${suffix}`;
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
