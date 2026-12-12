"use client";

import type { EphemerisResponse } from "../../lib/kundali-types";
import { GRAHAS } from "../../lib/astrology/avastha/types";

const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const CENTERS: Record<number, [number, number]> = {
  1: [180, 78], 2: [88, 42], 3: [42, 90], 4: [84, 180], 5: [42, 270], 6: [88, 318],
  7: [180, 282], 8: [272, 318], 9: [318, 270], 10: [276, 180], 11: [318, 90], 12: [272, 42],
};
const HOUSE_POLYGONS: Record<number, string> = {
  1: "180,10 265,95 180,180 95,95",
  2: "10,10 180,10 95,95 10,180",
  3: "10,10 95,95 10,180",
  4: "10,180 95,95 180,180 95,265",
  5: "10,180 95,265 10,350",
  6: "10,350 95,265 180,350",
  7: "180,180 265,265 180,350 95,265",
  8: "180,350 265,265 350,350",
  9: "350,350 265,265 350,180",
  10: "350,180 265,265 180,180 265,95",
  11: "350,180 265,95 350,10",
  12: "350,10 265,95 180,10",
};
const PLANET_CLASSES: Record<string, string> = {
  Sun: "fill-orange-800 dark:fill-orange-300",
  Moon: "fill-sky-800 dark:fill-sky-300",
  Mars: "fill-red-800 dark:fill-red-300",
  Mercury: "fill-emerald-800 dark:fill-emerald-300",
  Jupiter: "fill-amber-800 dark:fill-amber-300",
  Venus: "fill-pink-800 dark:fill-pink-300",
  Saturn: "fill-blue-800 dark:fill-blue-300",
  Rahu: "fill-purple-800 dark:fill-purple-300",
  Ketu: "fill-indigo-800 dark:fill-indigo-300",
};
const ELEMENT_SIGN_FILLS = ["#fff1f2", "#fffbeb", "#e0f2fe", "#ecfeff"];
const SIGN_LORDS = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];

function normalizeSign(sign: number) {
  const normalized = ((sign % 12) + 12) % 12;
  return normalized;
}

export default function DashaLagnaChart({
  data,
  activeLord,
  title = "Mahadasha Lagna Chart",
}: {
  data: EphemerisResponse;
  activeLord?: string;
  title?: string;
}) {
  const activeSignIndex = activeLord ? SIGNS.findIndex((sign) => sign.toLowerCase() === activeLord.toLowerCase()) : -1;
  const dashaLord = data.planets.find(({ name }) => name === activeLord)
    ?? (activeSignIndex >= 0 ? data.planets.find(({ name }) => name === SIGN_LORDS[activeSignIndex]) : undefined);
  const dashaSign = activeSignIndex >= 0
    ? normalizeSign(activeSignIndex)
    : dashaLord
      ? normalizeSign(dashaLord.sign)
      : normalizeSign(data.ascendant.sign);
  const natalAscSign = normalizeSign(data.ascendant.sign);
  const planetsByHouse = new Map<number, typeof data.planets>();
  data.planets.filter(({ name }) => GRAHAS.includes(name as (typeof GRAHAS)[number])).forEach((planet) => {
    const sign = normalizeSign(planet.sign);
    const house = ((sign - dashaSign + 12) % 12) + 1;
    planetsByHouse.set(house, [...(planetsByHouse.get(house) ?? []), planet]);
  });

  const ascHouse = ((natalAscSign - dashaSign + 12) % 12) + 1;
  const subtitleLord = dashaLord ? `${activeLord} rising · ${SIGNS[dashaSign]}` : `Janma Lagna · ${SIGNS[natalAscSign]}`;

  return (
    <figure className="space-y-2 rounded-xl border border-border bg-card p-3">
      <figcaption className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-0.5 text-[10px] text-muted-foreground">{subtitleLord}</p>
        </div>
        <span className="rounded-full bg-amber-50 px-2 py-1 text-[9px] font-semibold text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">D-1</span>
      </figcaption>
      <svg viewBox="0 0 360 360" role="img" aria-labelledby={`${title}-title ${title}-description`} className="mx-auto block w-full max-w-[410px]">
        <title id={`${title}-title`}>{title}</title>
        <desc id={`${title}-description`}>Natal planets and signs rotated to place the selected Dasha lord&apos;s natal sign in the first house.</desc>
        <rect x="10" y="10" width="340" height="340" rx="8" fill="hsl(var(--card))" stroke="hsl(var(--chart-grid))" strokeWidth="1" />
        {Array.from({ length: 12 }, (_, index) => {
          const house = index + 1;
          const signIndex = (dashaSign + house - 1) % 12;
          return (
            <polygon
              key={`house-${house}`}
              points={HOUSE_POLYGONS[house]}
              fill={ELEMENT_SIGN_FILLS[signIndex % 4]}
              stroke={house === 1 ? "#D97706" : "none"}
              strokeWidth={house === 1 ? "2" : "0"}
              className="dark:opacity-40"
            />
          );
        })}
        <path d="M10 10 350 350M350 10 10 350M180 10 350 180 180 350 10 180 180 10" fill="none" stroke="hsl(var(--chart-grid))" strokeWidth="1" />
        {Array.from({ length: 12 }, (_, index) => {
          const house = index + 1;
          const signNumber = (dashaSign + house - 1) % 12 + 1;
          const [x, y] = CENTERS[house];
          const planets = planetsByHouse.get(house) ?? [];
          const items = [
            ...planets.map((planet) => ({
              key: planet.id,
              label: planet.symbol,
              title: `${planet.name} · ${SIGNS[normalizeSign(planet.sign)]}, house ${house}`,
              active: Boolean(dashaLord && planet.name === dashaLord.name),
              asc: false,
              planetClass: PLANET_CLASSES[planet.name] ?? "fill-current text-foreground",
            })),
            ...(house === ascHouse ? [{
              key: "natal-asc",
              label: "As",
              title: `Natal Ascendant · ${SIGNS[natalAscSign]}, house ${house}`,
              active: false,
              asc: true,
              planetClass: "fill-[#9A3412] dark:fill-amber-200",
            }] : []),
          ];
          items.sort((a, b) => Number(b.active || b.asc) - Number(a.active || a.asc));
          return (
            <g key={`house-label-${house}`}>
              <text x={x} y={y - 22} textAnchor="middle" fill={house === 1 ? "#A16207" : "hsl(var(--muted-foreground))"} fontSize="9" fontWeight="700">
                {signNumber}
              </text>
              {items.map((item, itemIndex) => {
                const emphasized = item.active || item.asc;
                const yOffset = emphasized ? 14 : 14 + itemIndex * 10;
                const yPosition = y + yOffset + (itemIndex > 1 ? (itemIndex - 1) * 3 : 0);
                return (
                  <text
                    key={item.key}
                    x={x}
                    y={yPosition}
                    textAnchor="middle"
                    className={item.planetClass}
                    fontSize={emphasized ? "13" : "9"}
                    fontWeight={emphasized ? "800" : "600"}
                  >
                    {item.label}
                    <title>{item.title}</title>
                  </text>
                );
              })}
            </g>
          );
        })}
      </svg>
      <p className="text-[10px] leading-relaxed text-muted-foreground">
        {dashaLord ? `${SIGNS[dashaSign]} as House 1 · Bold = Dasha Lord & Natal As` : "Natal Lagna remains House 1 · Bold = Natal As"}
      </p>
    </figure>
  );
}
