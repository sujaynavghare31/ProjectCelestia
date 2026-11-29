"use client";

import { useEffect, useState } from "react";
import { fetchEphemeris } from "@/lib/astrology/ephemeris-client";
import type { EphemerisResponse } from "@/lib/kundali-types";
import { dateInTimezone, parseLocalMs } from "./time";
import { sunUpagrahas, timeUpagrahaMoments } from "./upagrahas";

export type UpagrahaRow = { name: string; longitude: number; kind: "time" | "sun" };

function dateOffset(date: string, days: number) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function localDateTime(ms: number, timezone: string) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(ms)).map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}:${parts.second}` };
}

async function solarEvents(date: string, lat: number, lng: number) {
  const response = await fetch(`/api/panchang?date=${encodeURIComponent(date)}&lat=${lat}&lng=${lng}`);
  const payload = await response.json() as { solarEvents?: { sunrise?: string; sunset?: string; nextSunrise?: string; hinduSunrise?: string | null; hinduSunset?: string | null; hinduNextSunrise?: string | null }; error?: string };
  const events = payload.solarEvents;
  if (!response.ok || !events?.sunrise || !events.sunset || !events.nextSunrise) throw new Error(payload.error ?? "Sunrise could not be calculated.");
  // Hindu sunrise (disc centre, no refraction), as Jagannatha Hora uses.
  return { sunrise: Date.parse(events.hinduSunrise ?? events.sunrise), sunset: Date.parse(events.hinduSunset ?? events.sunset), nextSunrise: Date.parse(events.hinduNextSunrise ?? events.nextSunrise) };
}

const cache = new Map<string, UpagrahaRow[]>();

/** All 11 upagrahas (Parashara / JHora): time-based (Gulika, Mandi, Kala, Mrityu, Ardha Prahara, Yama Ghantaka) and Sun-based (Dhuma …). */
export async function calculateUpagrahas(data: EphemerisResponse): Promise<UpagrahaRow[]> {
  const { date, time, timezone, lat, lng } = data.input;
  const key = JSON.stringify([date, time, timezone, lat, lng, data.ayanamsa.degrees]);
  const cached = cache.get(key);
  if (cached) return cached;
  const birthMs = parseLocalMs(date, time.length === 5 ? `${time}:00` : time, timezone);
  const today = await solarEvents(date, lat, lng);
  const beforeSunrise = birthMs < today.sunrise;
  const day = beforeSunrise ? await solarEvents(dateOffset(date, -1), lat, lng) : today;
  const nextSunriseMs = beforeSunrise ? today.sunrise : today.nextSunrise;
  const sunriseDate = dateInTimezone(day.sunrise, timezone);
  const weekday = new Date(`${sunriseDate}T12:00:00Z`).getUTCDay();
  const schedule = timeUpagrahaMoments({ birthMs, sunriseMs: day.sunrise, sunsetMs: day.sunset, nextSunriseMs, weekday });
  const samples = await Promise.all(schedule.map(({ momentMs }) => {
    const local = localDateTime(momentMs, timezone);
    return fetchEphemeris({ ...data.input, date: local.date, time: local.time });
  }));
  const nameMap: Record<string, string> = { Ardhaprahara: "Ardha Prahara", Yamaghantaka: "Yama Ghantaka" };
  const timeRows = schedule.map((row, index) => ({ name: nameMap[row.name] ?? row.name, longitude: samples[index].ascendant.longitude, kind: "time" as const }));
  const sun = data.planets.find((planet) => planet.name === "Sun")?.longitude ?? 0;
  const s = sunUpagrahas(sun);
  const sunRows: UpagrahaRow[] = [
    ["Dhuma", s.dhuma], ["Vyatipata", s.vyatipata], ["Parivesha", s.parivesha], ["Indra Chapa", s.indrachapa], ["Upaketu", s.upaketu],
  ].map(([name, longitude]) => ({ name: String(name), longitude: Number(longitude), kind: "sun" }));
  const order = ["Gulika", "Mandi", "Kala", "Mrityu", "Ardha Prahara", "Yama Ghantaka"];
  const rows = [...timeRows.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name)), ...sunRows];
  cache.set(key, rows);
  return rows;
}

export function useUpagrahas(data: EphemerisResponse | null) {
  const [state, setState] = useState<{ rows: UpagrahaRow[]; loading: boolean; error: string | null }>({ rows: [], loading: false, error: null });
  const signature = data ? JSON.stringify([data.input.date, data.input.time, data.input.timezone, data.input.lat, data.input.lng, data.ayanamsa.degrees]) : "";
  useEffect(() => {
    if (!data) return;
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    calculateUpagrahas(data)
      .then((rows) => { if (active) setState({ rows, loading: false, error: null }); })
      .catch((error: unknown) => { if (active) setState({ rows: [], loading: false, error: error instanceof Error ? error.message : "Upagrahas unavailable" }); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return state;
}

// ---------------- Special lagnas (needs sunrise and the Sun at sunrise) ----------------
import { specialLagnas, timeMinutes } from "./specialLagnas";

export type SpecialLagnaRow = { key: string; name: string; longitude: number };
const lagnaCache = new Map<string, SpecialLagnaRow[]>();

export async function calculateSpecialLagnas(data: EphemerisResponse): Promise<SpecialLagnaRow[]> {
  const { date, time, timezone, lat, lng } = data.input;
  const key = JSON.stringify([date, time, timezone, lat, lng, data.ayanamsa.degrees]);
  const cached = lagnaCache.get(key);
  if (cached) return cached;
  const birthMs = parseLocalMs(date, time.length === 5 ? `${time}:00` : time, timezone);
  const today = await solarEvents(date, lat, lng);
  const sunriseMs = birthMs < today.sunrise ? (await solarEvents(dateOffset(date, -1), lat, lng)).sunrise : today.sunrise;
  const local = localDateTime(sunriseMs, timezone);
  const atSunrise = await fetchEphemeris({ ...data.input, date: local.date, time: local.time });
  const find = (name: string) => data.planets.find((planet) => planet.name === name)?.longitude ?? 0;
  const [hh, mm, ss] = local.time.split(":").map(Number);
  let sunriseMinutes = hh * 60 + mm + (ss || 0) / 60;
  let birthMinutes = timeMinutes(time);
  if (birthMs < today.sunrise) birthMinutes += 1440; // born before sunrise: count from the previous day's sunrise
  if (sunriseMinutes > birthMinutes) sunriseMinutes -= 1440;
  const s = specialLagnas({
    lagnaLongitude: data.ascendant.longitude,
    moonLongitude: find("Moon"),
    sunLongitude: find("Sun"),
    sunriseSunLongitude: atSunrise.planets.find((planet) => planet.name === "Sun")?.longitude ?? find("Sun"),
    rahuLongitude: find("Rahu"),
    birthMinutes,
    sunriseMinutes,
  });
  const rows: SpecialLagnaRow[] = [
    ["BL", "Bhava Lagna", s.bl], ["HL", "Hora Lagna", s.hl], ["GL", "Ghati Lagna", s.gl], ["VgL", "Vighati Lagna", s.vgL],
    ["SL", "Sree Lagna", s.sl], ["PP", "Pranapada", s.pp], ["VL", "Varnada Lagna", s.vl], ["IL", "Indu Lagna", s.il], ["BB", "Bhrigu Bindu", s.bb],
  ].map(([k, name, longitude]) => ({ key: String(k), name: String(name), longitude: Number(longitude) }));
  lagnaCache.set(key, rows);
  return rows;
}

export function useSpecialLagnas(data: EphemerisResponse | null, enabled = true) {
  const [state, setState] = useState<{ rows: SpecialLagnaRow[]; loading: boolean; error: string | null }>({ rows: [], loading: false, error: null });
  const signature = data && enabled ? JSON.stringify([data.input.date, data.input.time, data.input.timezone, data.input.lat, data.input.lng, data.ayanamsa.degrees]) : "";
  useEffect(() => {
    if (!data || !enabled) return;
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));
    calculateSpecialLagnas(data)
      .then((rows) => { if (active) setState({ rows, loading: false, error: null }); })
      .catch((error: unknown) => { if (active) setState({ rows: [], loading: false, error: error instanceof Error ? error.message : "Special lagnas unavailable" }); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return state;
}
