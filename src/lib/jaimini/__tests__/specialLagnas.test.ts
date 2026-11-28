import { describe, expect, it } from "vitest";
import { specialLagnas, timeMinutes } from "../specialLagnas";
import { timeUpagrahaMoments, timeUpagrahas } from "../upagrahas";

describe("Jaimini special lagnas", () => {
  const input = {
    lagnaLongitude: 153.303611111111,
    moonLongitude: 135.295833333333,
    sunLongitude: 94.7330555555556,
    sunriseSunLongitude: 90.25,
    rahuLongitude: 20.8458333333333,
    birthMinutes: timeMinutes("10:30:27"),
    sunriseMinutes: timeMinutes("06:11:18"),
  };

  it("uses the sidereal sunrise Sun as the base and keeps seconds in elapsed time", () => {
    const result = specialLagnas(input);
    const elapsed = input.birthMinutes - input.sunriseMinutes;

    expect(result.bl).toBeCloseTo((input.sunriseSunLongitude + elapsed * 0.25) % 360, 10);
    expect(result.hl).toBeCloseTo((input.sunriseSunLongitude + elapsed * 0.5) % 360, 10);
    expect(result.gl).toBeCloseTo((input.sunriseSunLongitude + elapsed * 1.25) % 360, 10);
    expect(result.vgL).toBeCloseTo((input.sunriseSunLongitude + elapsed * 5) % 360, 10); // Jagannatha Hora: 5° per minute
    expect(result.bl).not.toBeCloseTo((input.sunLongitude + elapsed * 0.25) % 360, 3);
    expect(timeMinutes("10:30:27") - timeMinutes("10:30:00")).toBeCloseTo(0.45, 10);
  });

  it("preserves the Moon degree for Indu Lagna and places Bhrigu Bindu halfway forward from Rahu", () => {
    const result = specialLagnas(input);

    expect(result.il % 30).toBeCloseTo(input.moonLongitude % 30, 10);
    expect(result.bb).toBeCloseTo(input.rahuLongitude + ((input.moonLongitude - input.rahuLongitude + 360) % 360) / 2, 10);
  });

  it("uses separate ascendant instants for the time-based upagrahas and places Mandi mid-Saturn-part", () => {
    const sunriseMs = Date.UTC(2026, 10, 20, 1, 25);
    const sunsetMs = Date.UTC(2026, 10, 20, 12, 55);
    const nextSunriseMs = Date.UTC(2026, 10, 21, 1, 24);
    const base = {
      birthMs: Date.UTC(2026, 10, 20, 8),
      sunriseMs,
      sunsetMs,
      nextSunriseMs,
      weekday: 5,
    };
    const schedule = timeUpagrahaMoments(base);
    const values = timeUpagrahas({
      ...base,
      ascendantAt: (moment) => moment / 60_000 % 360,
    });

    expect(new Set(schedule.slice(0, 5).map(({ momentMs }) => momentMs)).size).toBe(5);
    expect(new Set(values.slice(0, 5).map(({ longitude }) => longitude)).size).toBe(5);
    expect(values.at(-1)?.name).toBe("Mandi");
    expect(values.at(-1)?.longitude).not.toBe(values.find(({ name }) => name === "Gulika")?.longitude);
    expect(values.map(({ longitude }) => longitude)).toEqual(schedule.map(({ momentMs }) => momentMs / 60_000 % 360));
  });

  it("assigns post-midnight births to the preceding night interval", () => {
    const sunriseMs = Date.UTC(2026, 10, 19, 1, 25);
    const sunsetMs = Date.UTC(2026, 10, 19, 12, 55);
    const nextSunriseMs = Date.UTC(2026, 10, 20, 1, 24);
    const schedule = timeUpagrahaMoments({
      birthMs: Date.UTC(2026, 10, 20, 1, 0),
      sunriseMs,
      sunsetMs,
      nextSunriseMs,
      weekday: 5,
    });

    expect(schedule.every(({ momentMs }) => momentMs >= sunsetMs && momentMs < nextSunriseMs)).toBe(true);
  });

  it("keeps Mandi at Saturn part midpoint while the five time upagrahas use part starts", () => {
    const sunriseMs = Date.UTC(2026, 10, 20, 1, 25);
    const sunsetMs = Date.UTC(2026, 10, 20, 12, 55);
    const nextSunriseMs = Date.UTC(2026, 10, 21, 1, 24);
    const schedule = timeUpagrahaMoments({
      birthMs: Date.UTC(2026, 10, 20, 8),
      sunriseMs,
      sunsetMs,
      nextSunriseMs,
      weekday: 5,
      upagrahaPoint: "middle",
    });
    const partLength = (sunsetMs - sunriseMs) / 8;
    const gulika = schedule.find(({ name }) => name === "Gulika");
    const mandi = schedule.find(({ name }) => name === "Mandi");
    expect(gulika?.momentMs).not.toBe(mandi?.momentMs);
    expect(mandi && gulika ? mandi.momentMs - gulika.momentMs : 0).toBeCloseTo(partLength / 2, 6);
  });

  it("rejects a birth timestamp outside the supplied sunrise interval", () => {
    expect(() => timeUpagrahaMoments({
      birthMs: Date.UTC(2026, 10, 20, 1, 0),
      sunriseMs: Date.UTC(2026, 10, 20, 1, 25),
      sunsetMs: Date.UTC(2026, 10, 20, 12, 55),
      nextSunriseMs: Date.UTC(2026, 10, 21, 1, 24),
      weekday: 5,
    })).toThrow("Time-based upagrahas require ordered sunrise, sunset, next sunrise, and birth instants.");
  });
});

describe("special lagnas match Jagannatha Hora (6 Sep 1985, 06:55 IST, Delhi, Lahiri)", () => {
  // Positions from PyJHora (Lahiri); Hindu sunrise 06:05:19 IST. Expected values are read off the user's JHora screen.
  const result = specialLagnas({
    lagnaLongitude: 150.659036,
    moonLongitude: 33.865639,
    sunLongitude: 139.755869,
    sunriseSunLongitude: 139.755869 - (0.8281 * 0.9856) / 24,
    rahuLongitude: 17.147096,
    birthMinutes: timeMinutes("06:55:00"),
    sunriseMinutes: 6.088632 * 60,
  });
  const dms = (sign: number, d: number, m: number, s: number) => sign * 30 + d + m / 60 + s / 3600;
  it.each([
    ["bl", dms(5, 2, 9, 53), 0.1], ["hl", dms(5, 14, 35, 30), 0.1], ["gl", dms(6, 21, 52, 20), 0.15],
    ["vgL", dms(0, 28, 16, 30), 0.2], ["vl", dms(10, 0, 40, 51), 0.1], ["sl", dms(11, 15, 27, 48), 0.5],
    ["pp", dms(8, 28, 18, 31), 0.2], ["il", dms(1, 3, 52, 51), 0.1],
  ] as const)("%s", (key, expected, tolerance) => {
    const value = result[key as keyof typeof result];
    expect(Math.abs(((value - expected + 540) % 360) - 180)).toBeLessThan(tolerance);
  });
});
