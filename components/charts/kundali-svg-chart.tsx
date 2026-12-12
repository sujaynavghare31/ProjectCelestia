"use client";

import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { memo, useEffect, useMemo, useState } from "react";
import type { ChartStyle, CelestialLanguage, EphemerisResponse, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import { normalizePlanetHoverCode, setHoveredPlanetHighlight } from "@/lib/charts/hover-highlight";
import { formatPlanetDegree } from "@/lib/astrology/localization";
import { splitHouseBodies } from "@/lib/astrology/chart-layout";
import { cuspLabels, northCuspAnchor } from "@/lib/astrology/cusp-labels";
import { calculateArudhaPadas, type ArudhaPada } from "@/lib/astrology/arudha-padas";
import { buildChartViewModel } from "@/src/lib/chart/bhava";
import { vargaShortLabel, type VargaKey } from "@/src/lib/vargas/engine";
import {
  NORTH_ARUDHA_POSITIONS,
  NORTH_CHART_SIZE,
  NORTH_HOUSE_POLYGONS,
  NORTH_SIGN_POSITIONS,
  northChartViewBox,
  northHouseBoundsAtY,
  northLabelFitsHouse,
  northPlanetFontSize,
  northPlanetPositions,
  northPlanetTextAnchor,
  northTransitCalloutLayout,
  type NorthChartViewBox,
} from "@/lib/astrology/north-chart-layout";
import {
  SIGNS,
  SIGN_GLYPHS,
  arudhaPadaLabels,
  chartPlanetVisible,
  chartPointVisible,
  chartSignDisplay,
  getReferenceHouse,
  getSignHouse,
  getVargaDegree,
  getVargaSign,
  northArudhaRows,
  normalizeSign,
  planetChartLabelParts,
  signFillClass,
  signHtmlFillClass,
  signSvgFill,
} from "@/components/charts/chart-display-helpers";

const PlacidusWheel = dynamic(() => import("@/components/PlacidusWheel"), {
  ssr: false,
  loading: () => null,
});

function ChartOverflowFrame({ children, northViewBox }: { children: React.ReactNode; northViewBox?: NorthChartViewBox }) {
  if (northViewBox) {
    return (
      <div
        className="relative mx-auto aspect-square w-full overflow-hidden rounded-xl"
        style={{ width: `min(100%, ${Math.max(540, northViewBox.width)}px)` }}
      >
        {children}
      </div>
    );
  }
  return <div className="relative aspect-square w-full overflow-hidden rounded-xl">{children}</div>;
}

const DEFAULT_CHART_PREFERENCES: ViewPreferences = {
  showHouseLabels: true,
  showOuterPlanets: true,
  showAsteroids: false,
  showUpagrahas: false,
  showFortune: true,
  usePlanetIcons: false,
  useSignIcons: false,
  showEqualHouses: false,
  showSignDivisions: true,
  showSignNumbers: true,
  showBhavaCusps: false,
  showArudhaPadas: false,
  arudhaPadaMode: "all",
  cuspLabelSignStyle: "short",
  cuspLabelDegreeFormat: "dms",
  cuspLabelStyle: "line",
};

function PlanetDegreeTspans({
  code,
  degreeText,
  isRetrograde,
  isCombust,
  transit = false,
  targetWidth,
  labelFontSize,
}: {
  code: string;
  degreeText?: string;
  isRetrograde: boolean;
  isCombust?: boolean;
  transit?: boolean;
  targetWidth?: number;
  labelFontSize?: number;
}) {
  const codeColor = transit ? "var(--chart-transit)" : "#1C1917";
  const widths = degreeText === undefined || labelFontSize === undefined
    ? null
    : [
      code.length * labelFontSize * 0.56,
      (3 + degreeText.length) * labelFontSize * 0.52 * 0.95,
      isCombust ? labelFontSize * 0.52 * 0.9 : 0,
      isRetrograde ? 2 * labelFontSize * 0.52 * 0.9 : 0,
    ];
  const scale = targetWidth !== undefined && widths
    ? targetWidth / widths.reduce((total, width) => total + width, 0)
    : 1;
  return (
    <>
      <tspan
        fill={codeColor}
        fontWeight="700"
        textLength={widths && targetWidth !== undefined ? widths[0] * scale : undefined}
        lengthAdjust={widths && targetWidth !== undefined ? "spacingAndGlyphs" : undefined}
      >
        {code}
      </tspan>
      {degreeText !== undefined && (
        <tspan
          fill={transit ? "var(--chart-transit)" : "#44403C"}
          fontWeight="400"
          fontSize="0.95em"
          style={{ fontVariantNumeric: "tabular-nums" }}
          textLength={widths && targetWidth !== undefined ? widths[1] * scale : undefined}
          lengthAdjust={widths && targetWidth !== undefined ? "spacingAndGlyphs" : undefined}
        >{` - ${degreeText}`}</tspan>
      )}
      {isRetrograde && (
        <tspan
          fill={codeColor}
          fontWeight="600"
          fontSize="0.9em"
          textLength={widths && targetWidth !== undefined ? widths[3] * scale : undefined}
          lengthAdjust={widths && targetWidth !== undefined ? "spacingAndGlyphs" : undefined}
        >
          {" R"}
        </tspan>
      )}
      {isCombust && (
        <tspan
          fill={codeColor}
          fontWeight="600"
          fontSize="0.78em"
          textLength={widths && targetWidth !== undefined ? widths[2] * scale : undefined}
          lengthAdjust={widths && targetWidth !== undefined ? "spacingAndGlyphs" : undefined}
        >
          {" ᶜ"}
        </tspan>
      )}
    </>
  );
}

function estimatePlanetLabelWidth(code: string, degreeText: string, isRetrograde: boolean, fontSize: number, isCombust = false) {
  const regularCharacterWidth = fontSize * 0.52;
  return code.length * fontSize * 0.56
    + (3 + degreeText.length) * regularCharacterWidth * 0.95
    + (isCombust ? regularCharacterWidth * 0.9 : 0)
    + (isRetrograde ? 2 * regularCharacterWidth * 0.9 : 0);
}

function SvgChartComponent({
  style,
  ascendant,
  planets,
  varga,
  houseBasedPlacement = false,
  referenceHouse = 1,
  referencePosition,
  overlay,
  transitRingActive,
  points = [],
  houseCusps = [],
  secondaryCusps = [],
  midheaven,
  ringLayers,
  aspectFilter,
  language = "en",
  showTransitLabels = false,
  overlayTag = "T",
  preferences = DEFAULT_CHART_PREFERENCES,
  sharedNorthViewBox,
  combustPlanetNames = [],
}: {
  style: ChartStyle;
  ascendant: PlanetPosition;
  planets: PlanetPosition[];
  varga: VargaKey | number;
  houseBasedPlacement?: boolean;
  referenceHouse?: number;
  referencePosition?: PlanetPosition;
  overlay?: PlanetPosition[];
  transitRingActive?: boolean;
  points?: PlanetPosition[];
  houseCusps?: EphemerisResponse["houseCusps"];
  secondaryCusps?: number[];
  midheaven?: PlanetPosition;
  ringLayers?: Array<{ layer: "natal" | "progressed" | "transit"; tag: string; bodies: PlanetPosition[] }>;
  aspectFilter?: "P-N" | "T-N" | "N-N" | "Off";
  language?: CelestialLanguage;
  showTransitLabels?: boolean;
  /** Letter shown before overlay bodies ("T" transit, "N" natal …). */
  overlayTag?: string;
  preferences?: ViewPreferences;
  sharedNorthViewBox?: NorthChartViewBox;
  combustPlanetNames?: readonly string[];
}) {
  const meridian = useMemo(() => {
    if (midheaven) return { ...midheaven, name: "MC", symbol: "MC" };
    const longitude = houseCusps.find((cusp) => cusp.house === 10)?.longitude;
    if (longitude === undefined) return undefined;
    const normalizedLongitude = ((longitude % 360) + 360) % 360;
    const sign = Math.floor(normalizedLongitude / 30);
    return {
      ...ascendant,
      id: "midheaven",
      name: "MC",
      symbol: "MC",
      longitude: normalizedLongitude,
      sign,
      signName: SIGNS[sign],
      degree: normalizedLongitude % 30,
      speed: 0,
      motion: "D" as const,
      house: 10,
    };
  }, [ascendant, houseCusps, midheaven]);
  const {
    ascSign,
    isRashiVarga,
    bhavaPlacement,
    chartBodies,
    transitBodies,
    birthBodies,
    arudhaPadas,
    houses,
    houseBodyGroups,
    placidusCusps,
    vargottamaIds,
  } = useMemo(() => {
    const ascSign = normalizeSign(getVargaSign(referencePosition ?? ascendant, varga) + referenceHouse - 1);
    const visiblePlanets = planets.filter((planet) => chartPlanetVisible(planet, preferences));
    const visiblePoints = points.filter((planet) => chartPointVisible(planet, preferences));
    const hasTwelveCusps = houseCusps.length === 12
      && houseCusps.every(({ longitude }) => Number.isFinite(longitude));
    const isRashiVarga = varga === 1 || varga === "D1";
    const bhavaPlacement = isRashiVarga && hasTwelveCusps && (
      houseBasedPlacement || style === "bhava" || (style === "diamond" && preferences.showBhavaCusps)
    );
    const sourceBodies = [
      ...[ascendant, ...visiblePlanets, ...visiblePoints].map((planet) => ({
        ...planet,
        isTransit: showTransitLabels && planet.name !== "Ascendant",
      })),
      ...(isRashiVarga && meridian && !visiblePlanets.some((planet) => planet.name === "MC")
        ? [{ ...meridian, isTransit: false }]
        : []),
      ...(overlay ?? []).filter((planet) => chartPlanetVisible(planet, preferences)).map((planet) => ({
        ...planet,
        id: `transit-${planet.id}`,
        isTransit: true,
        tag: overlayTag,
      })),
    ];
    const chartViewModel = buildChartViewModel(
      sourceBodies.map((planet) => ({
        ...planet,
        longitude: planet.longitude,
        signIndex: getVargaSign(planet, varga),
        wholeSignHouse: houseBasedPlacement && isRashiVarga
          ? normalizeSign(planet.house - referenceHouse) + 1
          : getSignHouse(getVargaSign(planet, varga), ascSign),
        retrograde: planet.motion === "R",
      })),
      houseCusps.map(({ longitude }) => longitude),
      bhavaPlacement ? "bhava" : "rasi",
    );
    const chartBodies = chartViewModel.bodies.map(({ source, signIndex, house }) => ({
      ...source,
      chartSign: signIndex,
      chartHouse: house,
    }));
    const transitBodies = chartBodies.filter((body) => body.isTransit);
    const birthBodies = chartBodies.filter((body) => !body.isTransit);
    let arudhaPadas: ArudhaPada[] = [];
    if (preferences.showArudhaPadas) {
      try {
        arudhaPadas = calculateArudhaPadas({
          lagnaSign: ascSign,
          planets: [
            { name: "Ascendant", sign: ascSign },
            ...visiblePlanets.map((planet) => ({ name: planet.name, sign: getVargaSign(planet, varga) })),
            ...visiblePoints.map((point) => ({ name: point.name, sign: getVargaSign(point, varga) })),
          ],
        }).filter((pada) =>
          preferences.arudhaPadaMode === "all"
          || pada.label === "AL"
          || pada.label === "UL",
        );
      } catch {
        arudhaPadas = [];
      }
    }
    const houses = Array.from({ length: 12 }, (_, index) => {
      const cusp = houseCusps.find((item) => item.house === index + 1);
      const sign = bhavaPlacement && cusp
        ? normalizeSign(Math.floor(cusp.longitude / 30))
        : normalizeSign(ascSign + index);
      return {
        house: index + 1,
        sign,
        bodies: birthBodies.filter((body) => body.chartHouse === index + 1),
      };
    });
    const houseBodyGroups = houses.map((house) => {
      const bodies = [...house.bodies, ...transitBodies.filter((body) => body.chartHouse === house.house)];
      bodies.sort((a, b) => getVargaDegree(a, varga) - getVargaDegree(b, varga));
      return { house: house.house, ...splitHouseBodies(bodies) };
    });
    const placidusCusps = isRashiVarga && houseCusps.length === 12
      ? houseCusps
      : Array.from({ length: 12 }, (_, index) => {
        const sign = normalizeSign(ascSign + index);
        return {
          house: index + 1,
          longitude: sign * 30 + (index === 0 && isRashiVarga ? ascendant.degree : 0),
          sign,
          signName: SIGNS[sign],
        };
      });
    const vargottamaIds = new Set(
      chartBodies
        .filter((body) => body.name !== "Ascendant" && body.sign === getVargaSign(body, 9))
        .map((body) => body.id),
    );
    return {
      ascSign,
      isRashiVarga,
      bhavaPlacement,
      chartBodies,
      transitBodies,
      birthBodies,
      arudhaPadas,
      houses,
      houseBodyGroups,
      placidusCusps,
      vargottamaIds,
    };
  }, [ascendant, planets, points, varga, houseBasedPlacement, referenceHouse, referencePosition, overlay, showTransitLabels, overlayTag, houseCusps, style, preferences, meridian]);
  const hasTransitRing = transitRingActive ?? Boolean(overlay?.length || showTransitLabels);
  const isVargottama = (body: PlanetPosition & { isTransit?: boolean }) => !body.isTransit && vargottamaIds.has(body.id);
  const placidusRingLayers = useMemo(() => {
    if (ringLayers || style !== "placidus" || !isRashiVarga || !transitRingActive || !overlay?.length) return ringLayers;
    const natalBodies = [
      ascendant,
      ...planets.filter((planet) => chartPlanetVisible(planet, preferences)),
      ...points.filter((point) => chartPointVisible(point, preferences)),
      ...(meridian && !planets.some((planet) => planet.name === "MC") ? [meridian] : []),
    ];
    return [
      { layer: "natal" as const, tag: "", bodies: natalBodies },
      {
        layer: "transit" as const,
        tag: "",
        bodies: overlay.filter((planet) => chartPlanetVisible(planet, preferences)),
      },
    ];
  }, [ringLayers, style, isRashiVarga, transitRingActive, overlay, ascendant, planets, points, preferences, meridian]);
  const cuspLabelResult = useMemo(() => {
    if (!isRashiVarga || houseCusps.length !== 12) return null;
    return cuspLabels(
      houseCusps.map((cusp) => cusp.longitude),
      {
        signStyle: preferences.cuspLabelSignStyle,
        degreeFormat: preferences.cuspLabelDegreeFormat,
        showHouseNumber: true,
      },
      ascendant.longitude,
    );
  }, [ascendant.longitude, houseCusps, isRashiVarga, preferences.cuspLabelDegreeFormat, preferences.cuspLabelSignStyle, preferences.cuspLabelStyle]);

  if (style === "placidus") {
    return (
      <div className="relative aspect-square w-full overflow-hidden rounded-xl">
        <PlacidusWheel ascendant={ascendant} planets={planets} points={points} cusps={placidusCusps} secondaryCusps={secondaryCusps} midheaven={isRashiVarga ? meridian : undefined} ringLayers={placidusRingLayers} aspectFilter={aspectFilter} referenceHouse={referenceHouse} overlay={overlay} labelPlanetsAsTransit={showTransitLabels} language={language} preferences={preferences} />
      </div>
    );
  }
  if (style === "east") {
    const eastCells = [
      { house: 1, polygon: "10,10 123,10 123,123 10,123", x: 66, y: 66 },
      { house: 2, polygon: "123,10 237,10 237,123 123,123", x: 180, y: 66 },
      { house: 3, polygon: "237,10 350,10 350,123 237,123", x: 294, y: 66 },
      { house: 4, polygon: "237,123 350,123 350,237 237,237", x: 294, y: 180 },
      { house: 5, polygon: "237,237 350,237 350,350 237,350", x: 294, y: 294 },
      { house: 6, polygon: "123,237 237,237 237,350 123,350", x: 180, y: 294 },
      { house: 7, polygon: "10,237 123,237 123,350 10,350", x: 66, y: 294 },
      { house: 8, polygon: "10,123 123,123 123,237 10,237", x: 66, y: 180 },
      { house: 9, polygon: "123,123 237,123 180,180", x: 180, y: 142 },
      { house: 10, polygon: "237,123 237,237 180,180", x: 218, y: 180 },
      { house: 11, polygon: "237,237 123,237 180,180", x: 180, y: 218 },
      { house: 12, polygon: "123,237 123,123 180,180", x: 142, y: 180 },
    ];
    return (
      <ChartOverflowFrame>
      <svg viewBox="0 0 360 360" className="absolute inset-0 h-full w-full object-contain rounded-xl" role="img" aria-label={`${vargaShortLabel(varga)} East Indian chart`}>
        <rect x="10" y="10" width="340" height="340" rx="8" fill="hsl(var(--card))" stroke="hsl(var(--chart-grid))" strokeWidth="1.5" />
        {eastCells.map(({ house: houseNumber, polygon, x, y }) => {
          const house = houses[houseNumber - 1];
          const contents = houseBodyGroups[houseNumber - 1].inline;
          return (
            <g key={house.house}>
              <polygon
                points={polygon}
                fill={signSvgFill(house.sign)}
                className="dark:opacity-40"
                stroke={house.house === 1 ? "#D97706" : "hsl(var(--chart-grid))"}
                strokeWidth={house.house === 1 ? "2" : "1"}
              />
              <text x={x} y={y - 10} fill="hsl(var(--foreground))" fontSize="8" fontWeight="600" textAnchor="middle">
                {bhavaPlacement
                  ? `${preferences.showHouseLabels ? `H${house.house} · ` : ""}${chartSignDisplay(house.sign, language, preferences)}`
                  : `${preferences.showHouseLabels ? `H${house.house} · ` : ""}${chartSignDisplay(house.sign, language, preferences)}`}
              </text>
              {preferences.showBhavaCusps && cuspLabelResult && cuspLabelResult.bySign[house.sign].cusps.map((cusp, cuspIndex) => (
                <text key={`cusp-${cusp.house}`} x={x} y={y + 3 + cuspIndex * 10} fill={cusp.shifted ? "hsl(var(--champagne-gold))" : "hsl(var(--foreground))"} fontSize="7" fontWeight="600" textAnchor="middle" opacity={preferences.cuspLabelStyle === "line" ? 0.9 : 1}>
                  {cusp.label}
                </text>
              ))}
              {contents.map((body, bodyIndex) => {
                const parts = planetChartLabelParts(
                  body,
                  language,
                  preferences.usePlanetIcons,
                  getVargaDegree(body, varga),
                  body.isTransit ? `${(body as { tag?: string }).tag ?? "T"} ` : "",
                );
                const { code, degreeText, isRetrograde } = parts;
                const fullLabel = `${code} - ${degreeText}${isRetrograde ? " R" : ""}`;
                const crowded = contents.length >= 5;
                const row = crowded ? Math.floor(bodyIndex / 2) : bodyIndex;
                const column = crowded ? bodyIndex % 2 : 0;
                const narrowHouse = houseNumber >= 9 && houseNumber <= 12;
                const columnOffset = narrowHouse ? 12 : 25;
                const maxLabelWidth = narrowHouse ? 24 : 46;
                const bodyX = x + (crowded ? column === 0 ? -columnOffset : columnOffset : 0);
                const bodyBaseline = y + row * (crowded ? 7 : 11) + 4;
                const fontSize = crowded ? "5.5" : bhavaPlacement ? (houseNumber >= 9 && houseNumber <= 12 ? "6" : "7") : houseNumber >= 9 && houseNumber <= 12 ? "7" : "8";
                const isCombust = combustPlanetNames.includes(body.name);
                const estimatedLabelWidth = estimatePlanetLabelWidth(code, degreeText, isRetrograde, Number(fontSize), isCombust) + 4;
                const targetWidth = estimatedLabelWidth > maxLabelWidth && crowded
                  ? maxLabelWidth
                  : fullLabel.length > 10 ? 48 : undefined;
                const labelWidth = Math.min(estimatedLabelWidth, crowded ? maxLabelWidth : estimatedLabelWidth);
                const vargottama = isVargottama(body);
                return (
                  <g key={body.id} data-planet={normalizePlanetHoverCode(body.name)} onMouseEnter={() => setHoveredPlanetHighlight(body.name)} onMouseLeave={() => setHoveredPlanetHighlight(null)}>
                    <title>{`${body.name} · ${formatPlanetDegree(getVargaDegree(body, varga))}${body.motion === "R" ? " · Retrograde" : ""}`}</title>
                    {vargottama && <rect x={bodyX - labelWidth / 2} y={bodyBaseline - 9} width={labelWidth} height="11" rx="4" fill="none" stroke="#C05A3A" strokeWidth="1" />}
                    <text x={bodyX} y={bodyBaseline} fontSize={fontSize} fontWeight="400" textAnchor="middle">
                      <PlanetDegreeTspans code={code} degreeText={degreeText} isRetrograde={isRetrograde} isCombust={isCombust} transit={body.isTransit} targetWidth={targetWidth} labelFontSize={Number(fontSize)} />
                    </text>
                  </g>
                );
              })}
              {arudhaPadas.length > 0 && (
                <text x={x} y={y + 54} fill="#C05A3A" fontSize="9" fontWeight="500" textAnchor="middle">
                  {arudhaPadaLabels(arudhaPadas, house.sign).map((pada) => (
                    <tspan key={pada.label} fontWeight={pada.label === "AL" || pada.label === "UL" ? "700" : "500"} dx="2">{pada.label}</tspan>
                  ))}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      </ChartOverflowFrame>
    );
  }

  if (style === "south") {
    const signOrder = [11, 0, 1, 2, 10, -1, -1, 3, 9, -1, -1, 4, 8, 7, 6, 5];
    return (
      <ChartOverflowFrame>
      <div className="absolute inset-0 grid h-full w-full grid-cols-4 grid-rows-4 overflow-hidden rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))]">
        {signOrder.map((sign, index) => {
          if (sign < 0) return <div key={`empty-${index}`} className="border border-border bg-muted dark:bg-muted/60" />;
          const signHouse = getSignHouse(sign, ascSign);
          const bodies = [
            ...birthBodies.filter((body) => body.chartSign === sign),
            ...transitBodies.filter((body) => body.chartSign === sign),
          ].sort((a, b) => getVargaDegree(a, varga) - getVargaDegree(b, varga));
          return (
            <div key={sign} className={`flex min-w-0 flex-col items-center justify-center gap-1 border border-slate-200 p-1 text-center dark:border-slate-700 ${signHtmlFillClass(sign)} ${signHouse === 1 ? "ring-2 ring-inset ring-amber-400/70" : ""}`}>
              <span className="text-xs text-foreground">{chartSignDisplay(sign, language, preferences)}{preferences.showHouseLabels ? ` · H${signHouse}` : ""}</span>
              {preferences.showBhavaCusps && cuspLabelResult && cuspLabelResult.bySign[sign].cusps.length > 0 && (
                <span className="flex flex-wrap justify-center gap-1">
                  {cuspLabelResult.bySign[sign].cusps.map((cusp) => (
                    <span key={`cusp-${cusp.house}`} title={`House ${cusp.house} starts in ${cusp.sign}`} className={`rounded px-1 text-[9px] font-semibold leading-4 ${preferences.cuspLabelStyle === "line" ? "bg-yellow-300/90 text-slate-900" : cusp.shifted ? "text-amber-700 dark:text-amber-300" : "text-foreground"}`}>
                      {cusp.label}
                    </span>
                  ))}
                </span>
              )}
              <span className={`${bodies.length >= 5 ? "grid w-full grid-cols-2 justify-items-center gap-x-0.5 gap-y-0 text-[7px] leading-[9px]" : `flex flex-wrap justify-center gap-1 ${bhavaPlacement ? "text-[9.5px] leading-3" : "text-[11px] leading-4"}`}`}>
                {bodies.map((body) => {
                  const parts = planetChartLabelParts(
                    body,
                    language,
                    preferences.usePlanetIcons,
                    getVargaDegree(body, varga),
                    body.isTransit ? `${(body as { tag?: string }).tag ?? "T"} ` : "",
                  );
                  const vargottama = isVargottama(body);
                  const superscript = ["", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹", "¹⁰", "¹¹", "¹²"][body.chartHouse] ?? "";
                  const bodyLabel = `${parts.code}${bhavaPlacement ? superscript : ""}`;
                  return (
                    <span key={body.id} title={`${body.name} · ${parts.degreeText}${body.name === "Ascendant" && bhavaPlacement && body.chartHouse !== 1 ? " · Ascendant falls before cusp 1 in this house system" : ""}`} className={`inline-flex items-center gap-0.5 whitespace-nowrap ${vargottama ? "rounded-full border border-[#C05A3A] px-1" : ""}`}>
                      <span style={{ color: body.isTransit ? "var(--chart-transit)" : "#1C1917", fontWeight: 700 }}>{bodyLabel}</span>
                      <span style={{ color: body.isTransit ? "var(--chart-transit)" : "#44403C", fontWeight: 400, fontSize: "0.95em", fontVariantNumeric: "tabular-nums" }}>{` - ${parts.degreeText}`}</span>
                      {parts.isRetrograde && <span style={{ color: body.isTransit ? "var(--chart-transit)" : "#1C1917", fontWeight: 600, fontSize: "0.9em" }}> R</span>}
                    </span>
                  );
                })}
              </span>
              {arudhaPadas.length > 0 && (
                <span className="flex flex-wrap justify-center gap-1 text-[9px] font-medium leading-3 text-[#C05A3A] dark:text-amber-300">
                  {arudhaPadaLabels(arudhaPadas, sign).map((pada) => (
                    <span key={pada.label} className={pada.label === "AL" || pada.label === "UL" ? "font-bold" : ""}>{pada.label}</span>
                  ))}
                </span>
              )}
            </div>
          );
        })}
      </div>
      </ChartOverflowFrame>
    );
  }

  const northHouseLayouts = houses.map((house) => {
    const bodies = [...house.bodies]
      .sort((a, b) => getVargaDegree(a, varga) - getVargaDegree(b, varga))
      .map((body) => {
        const parts = planetChartLabelParts(body, language, preferences.usePlanetIcons, getVargaDegree(body, varga));
        const code = `${parts.code}${bhavaPlacement && body.name !== "Ascendant" && body.sign !== house.sign ? ` ${SIGNS[body.sign].slice(0, 2)}` : ""}`;
        return { body, ...parts, code, vargottama: isVargottama(body) };
      });
    const fontSize = northPlanetFontSize(house.house, bodies.length);
    const positions = northPlanetPositions(house.house, bodies.length);
    const bodyWidths = bodies.map(({ body, code, degreeText, isRetrograde, vargottama }) => {
      const isCombust = combustPlanetNames.includes(body.name);
      const textWidth = estimatePlanetLabelWidth(code, degreeText, isRetrograde, fontSize, isCombust);
      return Math.max(fontSize * 2, textWidth + 6 + (vargottama ? 6 : 0));
    });
    const arudhaRows = northArudhaRows(house.house, arudhaPadaLabels(arudhaPadas, house.sign));
    return { house, bodies, positions, bodyWidths, fontSize, arudhaRows };
  });
  const transitBodiesByHouse = hasTransitRing
    ? houses.map((house) => {
      const bodies = transitBodies
        .filter((body) => body.chartHouse === house.house)
        .sort((a, b) => getVargaDegree(a, varga) - getVargaDegree(b, varga))
        .map((body) => {
          const parts = planetChartLabelParts(
            body,
            language,
            preferences.usePlanetIcons,
            getVargaDegree(body, varga),
            "",
          );
          const label = `${parts.code} - ${parts.degreeText}${parts.isRetrograde ? " R" : ""}`;
          return { body, ...parts, label };
        });
      return { house: house.house, bodies };
    })
    : [];
  const northViewBox = sharedNorthViewBox ?? northChartViewBox(
    hasTransitRing,
    transitBodiesByHouse.flatMap(({ house, bodies }) => bodies.map(() => house)),
  );
  const northTransitLayouts = transitBodiesByHouse.flatMap(({ house, bodies }) => {
    if (bodies.length === 0) return [];
    const layout = northTransitCalloutLayout(house, bodies.length, northViewBox);
    return layout ? [{ house, bodies, layout }] : [];
  });

  return (
    <ChartOverflowFrame northViewBox={northViewBox}>
    <svg viewBox={`${northViewBox.x} ${northViewBox.y} ${northViewBox.width} ${northViewBox.height}`} className="absolute inset-0 h-full w-full rounded-xl" role="img" aria-label={`${vargaShortLabel(varga)} North Indian diamond chart`}>
      <g transform={`translate(${northViewBox.squareX} ${northViewBox.squareY})`}>
      <rect x="3" y="3" width={NORTH_CHART_SIZE - 6} height={NORTH_CHART_SIZE - 6} rx="8" fill="hsl(var(--card))" stroke="hsl(var(--chart-grid))" strokeWidth="1" />
      {houses.map((house) => {
        const points = (NORTH_HOUSE_POLYGONS[house.house] ?? []).map(([x, y]) => `${x},${y}`).join(" ");
        return <polygon key={`sign-fill-${house.house}`} points={points} className={signFillClass(house.sign)} />;
      })}
      <path d="M0 0 400 400M400 0 0 400M200 0 400 200 200 400 0 200 200 0" fill="none" stroke="hsl(var(--chart-grid))" strokeWidth="1" />
      {northHouseLayouts.map(({ house, bodies, positions, bodyWidths, fontSize, arudhaRows }) => {
        const [signX, signY] = NORTH_SIGN_POSITIONS[house.house];
        const housePadas = arudhaPadaLabels(arudhaPadas, house.sign);
        const signLabel = chartSignDisplay(house.sign, language, preferences).toUpperCase();
        const houseLabel = style === "bhava" ? `H${house.house}` : house.house === 1 ? "1ST HOUSE" : `H${house.house}`;
        return (
          <g key={house.house}>
            {preferences.showHouseLabels && (
              <text x={signX} y={signY - 12} fill="hsl(var(--muted-foreground))" fontSize="6.5" fontWeight="600" textAnchor="middle">{houseLabel}</text>
            )}
            <text x={signX} y={signY} fill="hsl(var(--foreground))" fontSize={bhavaPlacement ? "7.5" : "9"} fontWeight="600" textAnchor="middle">{signLabel}</text>
            {preferences.showBhavaCusps && preferences.cuspLabelStyle === "box" && cuspLabelResult && cuspLabelResult.boxes[house.house - 1].cusps.map((cusp, cuspIndex) => (
              <text key={`cusp-${cusp.house}`} x={signX} y={signY + 11 + cuspIndex * 9} fill={cusp.shifted ? "hsl(var(--champagne-gold))" : "hsl(var(--foreground))"} fontSize="7" fontWeight="600" textAnchor="middle">
                {cusp.label}
              </text>
            ))}
            {bodies.map(({ body, code, degreeText, isRetrograde, vargottama }, index) => {
              const position = positions[index] ?? [NORTH_CHART_SIZE / 2, NORTH_CHART_SIZE / 2];
              const [x, y] = position;
              const padX = 2.75;
              const padY = house.house >= 2 && [2,6,8,12].includes(house.house) ? 2.5 : 1.5;
              const isCombust = combustPlanetNames.includes(body.name);
              const estimatedWidth = bodyWidths[index]
                ?? estimatePlanetLabelWidth(code, degreeText, isRetrograde, fontSize, isCombust) + 6 + (vargottama ? 6 : 0);
              const pillWidth = estimatedWidth;
              const textAnchor = northPlanetTextAnchor(house.house);
              const pillX = x + (textAnchor === "start" ? 0 : textAnchor === "end" ? -pillWidth : -pillWidth / 2) - padX;
              return (
                <g key={body.id} data-planet={normalizePlanetHoverCode(body.name)} onMouseEnter={() => setHoveredPlanetHighlight(body.name)} onMouseLeave={() => setHoveredPlanetHighlight(null)}>
                  <title>{`${body.name} · ${formatPlanetDegree(getVargaDegree(body, varga))}${body.motion === "R" ? " · Retrograde" : ""}${vargottama ? " · Vargottama" : ""}${body.name === "Ascendant" && bhavaPlacement && body.chartHouse !== 1 ? " · Ascendant falls before cusp 1 in this house system" : ""}`}</title>
                  {vargottama && <rect x={pillX} y={y - 10 - padY} width={pillWidth + padX * 2} height={13 + padY * 2} rx="7" fill="none" stroke="#C05A3A" strokeWidth="1" />}
                  <text className="kundali-chart-planet-label" data-chart-density={bodies.length >= 7 ? "dense" : "standard"} x={x} y={y} fontSize={fontSize} fontWeight="400" textAnchor={textAnchor}>
                    <PlanetDegreeTspans code={code} degreeText={degreeText} isRetrograde={isRetrograde} isCombust={isCombust} transit={body.isTransit} />
                  </text>
                  {body.name === "Ascendant" && bhavaPlacement && body.chartHouse !== 1 && (
                    <g transform={`translate(${x + 14} ${y - 7})`}>
                      <title>Ascendant falls before cusp 1 in this house system</title>
                      <circle r="4" fill="hsl(var(--card))" stroke="hsl(var(--muted-foreground))" />
                      <text y="2.5" textAnchor="middle" fill="hsl(var(--muted-foreground))" fontSize="6" fontWeight="700">i</text>
                    </g>
                  )}
                </g>
              );
            })}
            {arudhaRows.length > 0 ? arudhaRows.map((row, rowIndex) => (
              <text
                key={`arudha-${house.house}-${rowIndex}`}
                x={row.x}
                y={row.y}
                fill="#C05A3A"
                className="dark:fill-amber-300"
                fontSize="8.5"
                fontWeight="600"
                textAnchor="middle"
              >
                {row.labels.map((pada, index) => (
                  <tspan key={pada.label} dx={index ? 3 : 0} fontWeight={pada.label === "AL" || pada.label === "UL" ? "700" : "500"}>{pada.label}</tspan>
                ))}
              </text>
            )) : housePadas.map((pada, index) => (
              <text
                key={`arudha-${house.house}-${pada.label}`}
                x={NORTH_ARUDHA_POSITIONS[house.house][0]}
                y={NORTH_ARUDHA_POSITIONS[house.house][1] + index * 10}
                fill="#C05A3A"
                className="dark:fill-amber-300"
                fontSize="8.5"
                fontWeight={pada.label === "AL" || pada.label === "UL" ? "700" : "500"}
                textAnchor="middle"
              >
                {pada.label}
              </text>
            ))}
          </g>
        );
      })}
      {preferences.showBhavaCusps && preferences.cuspLabelStyle === "line" && cuspLabelResult?.cusps.map((cusp) => {
        const anchor = northCuspAnchor(cusp, NORTH_CHART_SIZE);
        const x = anchor.x;
        const y = anchor.y;
        return (
          <g key={`cusp-line-${cusp.house}`}>
            <title>House {cusp.house} starts in {cusp.sign}</title>
            <line x1={anchor.tick[0][0]} y1={anchor.tick[0][1]} x2={anchor.tick[1][0]} y2={anchor.tick[1][1]} stroke="hsl(var(--champagne-gold))" strokeWidth="1.5" />
            <g transform={`translate(${x} ${y}) rotate(${anchor.angle})`}>
              <text x="0" y="3" fill="hsl(var(--foreground))" stroke="hsl(var(--card))" strokeWidth="3" paintOrder="stroke" fontSize="7" fontWeight="700" textAnchor="middle" fontFamily="Segoe UI Symbol, Noto Sans Symbols 2, DejaVu Sans, sans-serif">{cusp.label}</text>
            </g>
          </g>
        );
      })}
      </g>
      {northTransitLayouts.map(({ house, bodies, layout }) => {
        const [targetX, targetY] = layout.arrowTarget;
        const [arrowStartX, arrowStartY] = layout.arrowStart;
        const isLeft = house === 3 || house === 4 || house === 5;
        const isRight = house === 9 || house === 10 || house === 11;
        const isTop = house === 1 || house === 2 || house === 12;
        const bracketPath = layout.bracket?.orientation === "vertical"
          ? `M ${layout.bracket.x} ${layout.bracket.y1} h ${isLeft ? -6 : 6} M ${layout.bracket.x} ${layout.bracket.y1} V ${layout.bracket.y2} M ${layout.bracket.x} ${layout.bracket.y2} h ${isLeft ? -6 : 6}`
          : layout.bracket
            ? `M ${layout.bracket.x1} ${layout.bracket.y} v ${isTop ? -5 : 5} M ${layout.bracket.x1} ${layout.bracket.y} H ${layout.bracket.x2} M ${layout.bracket.x2} ${layout.bracket.y} v ${isTop ? -5 : 5}`
            : null;
        const arrowHead = isLeft
          ? `M ${targetX - 7} ${targetY - 4} L ${targetX} ${targetY} L ${targetX - 7} ${targetY + 4}`
          : isRight
            ? `M ${targetX + 7} ${targetY - 4} L ${targetX} ${targetY} L ${targetX + 7} ${targetY + 4}`
            : isTop
              ? `M ${targetX - 4} ${targetY - 7} L ${targetX} ${targetY} L ${targetX + 4} ${targetY - 7}`
              : `M ${targetX - 4} ${targetY + 7} L ${targetX} ${targetY} L ${targetX + 4} ${targetY + 7}`;
        return (
          <g key={`transit-ring-${house}`}>
            {bracketPath && (
              <path
                d={bracketPath}
                fill="none"
                stroke="var(--chart-transit-arrow)"
                strokeWidth="1.2"
                strokeOpacity="var(--chart-transit-arrow-opacity)"
              />
            )}
            <line
              x1={arrowStartX}
              y1={arrowStartY}
              x2={targetX}
              y2={targetY}
              stroke="var(--chart-transit-arrow)"
              strokeWidth="1.2"
              strokeOpacity="var(--chart-transit-arrow-opacity)"
            />
            <path
              d={arrowHead}
              fill="none"
              stroke="var(--chart-transit-arrow)"
              strokeWidth="1.2"
              strokeOpacity="var(--chart-transit-arrow-opacity)"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {bodies.map(({ body, code, degreeText, isRetrograde }, index) => {
              const position = layout.positions[index];
              if (!position) return null;
              return (
                <g
                  key={body.id}
                data-planet={normalizePlanetHoverCode(body.name)}
                onMouseEnter={() => setHoveredPlanetHighlight(body.name)}
                onMouseLeave={() => setHoveredPlanetHighlight(null)}
                >
                  <title>{`${body.name} · ${formatPlanetDegree(getVargaDegree(body, varga))}${body.motion === "R" ? " · Retrograde" : ""}`}</title>
                  <text
                    x={position.x}
                    y={position.y}
                    fontSize="12"
                    fontWeight="400"
                    textAnchor={position.textAnchor}
                  >
                    <PlanetDegreeTspans
                      code={code}
                      degreeText={degreeText}
                      isRetrograde={isRetrograde}
                      isCombust={combustPlanetNames.includes(body.name)}
                      transit
                    />
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
    </ChartOverflowFrame>
  );
}

const SvgChartInner = memo(SvgChartComponent);
type SvgChartProps = Parameters<typeof SvgChartComponent>[0] & { expandable?: boolean; expandTitle?: string; hideExpandButton?: boolean };

/** Any chart: a small ⤢ button opens it large in a dialog on the same page (Esc / ✕ / backdrop closes). */
export const SvgChart = memo(function SvgChart({ expandable = true, hideExpandButton = false, expandTitle, ...props }: SvgChartProps) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  if (!expandable) return <SvgChartInner {...props} />;
  return (
    <div className="group/chart relative flex h-full w-full items-center">
      <SvgChartInner {...props} />
      {!hideExpandButton && <button type="button" onClick={() => setOpen(true)} aria-label="Expand chart" title="Expand chart" className="absolute right-1 top-1 z-10 grid size-7 place-items-center rounded-md border border-border bg-card/90 text-sm text-muted-foreground opacity-70 shadow-sm transition hover:text-foreground hover:opacity-100 focus-visible:opacity-100 group-hover/chart:opacity-100 print:hidden">⤢</button>}
      {open && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#2A211E]/80 p-3 sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-label={expandTitle ?? "Expanded chart"} className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[min(96vw,1000px)] flex-col rounded-2xl border border-border bg-card p-3 shadow-2xl sm:max-h-[calc(100dvh-3rem)]">
            <header className="mb-2 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">{expandTitle ?? `${typeof props.varga === "number" ? `D${props.varga}` : vargaShortLabel(props.varga)} chart`}</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid size-9 place-items-center rounded-lg border border-border text-lg hover:bg-muted">✕</button>
            </header>
            <div className="min-h-0 flex-1 overflow-auto">
              <div className="relative mx-auto flex aspect-square w-full max-w-[min(86vh,940px)] items-center [&>div]:!max-w-none [&>svg]:!max-w-none"><SvgChartInner {...props} /></div>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </div>
  );
});
