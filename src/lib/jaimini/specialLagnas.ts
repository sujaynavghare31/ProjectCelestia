import { KALA, LORD1, mod, sign } from "./constants";

export interface SpecialLagnaInputs {
  lagnaLongitude: number;
  moonLongitude: number;
  sunLongitude: number;
  sunriseSunLongitude: number;
  rahuLongitude: number;
  birthMinutes: number;
  sunriseMinutes: number;
}

export interface SpecialLagnas {
  bl: number;
  hl: number;
  gl: number;
  vgL: number;
  sl: number;
  pp: number;
  vl: number;
  il: number;
  bb: number;
}

export function moduloLongitude(longitude: number): number {
  return mod(longitude, 360);
}

export function timeMinutes(value: string | number): number {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Time must be finite.");
    return value;
  }
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match) throw new Error("Time must use HH:MM[:SS].");
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] ?? 0);
  if (hours > 23 || minutes > 59 || seconds > 59) throw new Error("Time is outside the valid 24-hour range.");
  return hours * 60 + minutes + seconds / 60;
}

export function specialLagnas(input: SpecialLagnaInputs): SpecialLagnas {
  const {
    lagnaLongitude,
    moonLongitude,
    sunLongitude,
    sunriseSunLongitude,
    rahuLongitude,
    birthMinutes,
    sunriseMinutes,
  } = input;
  if (![lagnaLongitude, moonLongitude, sunLongitude, sunriseSunLongitude, rahuLongitude, birthMinutes, sunriseMinutes]
    .every(Number.isFinite)) {
    throw new Error("Special-lagna inputs must be finite.");
  }

  const elapsedMinutes = mod(birthMinutes - sunriseMinutes, 1440);
  const lagna = moduloLongitude(lagnaLongitude);
  const moon = moduloLongitude(moonLongitude);
  const sunAtBirth = moduloLongitude(sunLongitude);
  const sunAtSunrise = moduloLongitude(sunriseSunLongitude);

  const bl = moduloLongitude(sunAtSunrise + elapsedMinutes * 0.25);
  const hl = moduloLongitude(sunAtSunrise + elapsedMinutes * 0.5);
  const gl = moduloLongitude(sunAtSunrise + elapsedMinutes * 1.25);
  // Jagannatha Hora: Vighati Lagna advances 5° per minute from the Sun at sunrise.
  const vgL = moduloLongitude(sunAtSunrise + elapsedMinutes * 5);

  const nakshatraArc = 13 + 20 / 60;
  const sl = moduloLongitude(lagna + 360 * mod(moon, nakshatraArc) / nakshatraArc);
  // Pranapada = Vighati Lagna + 0° / 240° / 120° for the Sun (at birth) in a movable / fixed / dual sign.
  const sunSign = sign(sunAtBirth);
  const ppOffset = [0, 240, 120][sunSign % 3];
  const pp = moduloLongitude(vgL + ppOffset);

  // Varnada Lagna (B.V. Raman, Jagannatha Hora default): count from Aries (odd) or Pisces (even) to Lagna
  // and to Hora Lagna; add (same parity) or subtract; count that many signs from Aries / Pisces; Lagna's degree.
  const lagnaSign = sign(lagna);
  const horaSign = sign(hl);
  const isOdd = (s: number) => s % 2 === 0;
  const countFrom = (s: number) => (isOdd(s) ? s + 1 : 12 - s);
  const c1 = countFrom(lagnaSign);
  const c2 = countFrom(horaSign);
  const varnadaCount = isOdd(lagnaSign) === isOdd(horaSign) ? (c1 + c2) % 12 : Math.abs(c1 - c2) % 12;
  const varnadaSign = isOdd(lagnaSign) ? mod(varnadaCount - 1, 12) : mod(12 - varnadaCount, 12);
  const vl = moduloLongitude(varnadaSign * 30 + (lagna - lagnaSign * 30));

  const lagnaNinthLord = LORD1[mod(sign(lagna) + 8, 12)];
  const moonNinthLord = LORD1[mod(sign(moon) + 8, 12)];
  let count = mod(KALA[lagnaNinthLord] + KALA[moonNinthLord], 12);
  if (count === 0) count = 12;
  const il = moduloLongitude(moon + (count - 1) * 30);
  const bb = moduloLongitude(rahuLongitude + mod(moon - moduloLongitude(rahuLongitude), 360) / 2);

  return { bl, hl, gl, vgL, sl, pp, vl, il, bb };
}
