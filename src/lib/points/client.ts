"use client";

import { useEffect, useState } from "react";
import type { PlanetPosition } from "@/lib/kundali-types";
import { localDateTimeToUtc } from "@/lib/astrology/timezone";
import { POINT_CATALOG } from "./catalog";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];
const NAK_LORDS = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
const normalize = (value: number) => ((value % 360) + 360) % 360;

export type PointChartInput = {
  date: string;
  time: string;
  timezone: string;
  lat: number;
  lng: number;
  /** Ayanamsa of the chart in degrees (0 for tropical). Points are shifted by exactly this, so they match the planets. */
  ayanamsaDegrees: number;
  ascendantLongitude: number;
};

export type PointPosition = PlanetPosition & { isPoint: true; key: string; glyph: string; meaning: string; rightAscension?: number; error?: string };

type ApiPoint = { key: string; longitude?: number; latitude?: number; speed?: number; declination?: number; rightAscension?: number; error?: string };

const cache = new Map<string, PointPosition[]>();

function toPosition(point: ApiPoint, input: PointChartInput): PointPosition {
  const catalog = POINT_CATALOG.find((item) => item.key === point.key);
  const longitude = normalize((point.longitude ?? 0) - input.ayanamsaDegrees);
  const sign = Math.floor(longitude / 30);
  const nakshatraIndex = Math.floor(longitude / (360 / 27));
  const ascSign = Math.floor(normalize(input.ascendantLongitude) / 30);
  return {
    isPoint: true,
    key: point.key,
    glyph: catalog?.glyph ?? "•",
    meaning: catalog?.meaning ?? "",
    id: `point-${point.key}`,
    name: catalog?.name ?? point.key,
    symbol: catalog?.glyph ?? point.key.slice(0, 2),
    longitude,
    sign,
    signName: SIGNS[sign],
    degree: longitude - sign * 30,
    speed: point.speed ?? 0,
    motion: (point.speed ?? 0) < 0 ? "R" : "D",
    declination: point.declination ?? 0,
    rightAscension: point.rightAscension,
    nakshatra: nakshatraIndex + 1,
    nakshatraName: NAKSHATRAS[nakshatraIndex],
    pada: Math.floor((longitude % (360 / 27)) / (360 / 108)) + 1,
    nakshatraLord: NAK_LORDS[nakshatraIndex % 9],
    house: ((sign - ascSign + 12) % 12) + 1,
    dignity: "—",
    ...(point.error ? { error: point.error } : {}),
  };
}

/** Fetch asteroid / point positions for a chart (tropical from the server, shifted by the chart's own ayanamsa). */
export async function fetchPointPositions(input: PointChartInput, keys: string[]): Promise<PointPosition[]> {
  if (keys.length === 0) return [];
  const time = input.time.length === 5 ? `${input.time}:00` : input.time;
  const birthUtc = localDateTimeToUtc(input.date, time, input.timezone).toISOString();
  const cacheKey = JSON.stringify([birthUtc, input.lat, input.lng, input.ayanamsaDegrees, [...keys].sort()]);
  const cached = cache.get(cacheKey);
  if (cached) return cached;
  const response = await fetch("/api/points", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ birthUtc, lat: input.lat, lon: input.lng, keys, zodiac: "tropical" }),
  });
  if (!response.ok) throw new Error(response.status === 429 ? "Too many requests — try again shortly." : "Asteroid positions are unavailable.");
  const payload = (await response.json()) as { points?: ApiPoint[] };
  const positions = (payload.points ?? []).map((point) => toPosition(point, input));
  cache.set(cacheKey, positions);
  return positions;
}

/** React hook: positions for the selected keys, refetched only when the chart or the selection changes. */
export function usePointPositions(input: PointChartInput | null, keys: string[]) {
  const [state, setState] = useState<{ positions: PointPosition[]; loading: boolean; error: string | null }>({ positions: [], loading: false, error: null });
  const signature = input ? JSON.stringify([input.date, input.time, input.timezone, input.lat, input.lng, input.ayanamsaDegrees, input.ascendantLongitude, keys]) : "";
  useEffect(() => {
    if (!input || keys.length === 0) {
      setState({ positions: [], loading: false, error: null });
      return;
    }
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    fetchPointPositions(input, keys)
      .then((positions) => { if (active) setState({ positions, loading: false, error: null }); })
      .catch((error: unknown) => { if (active) setState({ positions: [], loading: false, error: error instanceof Error ? error.message : "Unavailable" }); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return state;
}

let availablePromise: Promise<string[] | null> | null = null;

/** Point keys the server can calculate (null while loading / unknown). */
export function useAvailablePointKeys(enabled = true) {
  const [keys, setKeys] = useState<string[] | null>(null);
  useEffect(() => {
    if (!enabled) return;
    availablePromise ??= fetch("/api/points").then((response) => (response.ok ? response.json() : null)).then((payload: { available?: string[] } | null) => payload?.available ?? null).catch(() => null);
    let active = true;
    void availablePromise.then((value) => { if (active) setKeys(value); });
    return () => { active = false; };
  }, [enabled]);
  return keys;
}
