"use client";

import { useMemo } from "react";
import type { CelestialLanguage, EphemerisResponse, PlanetPosition, ViewPreferences } from "@/lib/kundali-types";
import { normalizePlanetHoverCode, setHoveredPlanetHighlight } from "@/lib/charts/hover-highlight";
import { formatPlanetDegree, planetChartDisplayName, planetChartName, signName } from "@/lib/astrology/localization";
import { cuspLabels } from "@/lib/astrology/cusp-labels";
import { calculateArudhaPadas, type ArudhaPada } from "@/lib/astrology/arudha-padas";
import { COMBUSTION_ORBS } from "@/lib/astrology/avastha/graha";
import { getPlacidusRingGeometry, PLACIDUS_RING_COLORS, spreadRingDegrees, type PlacidusRingGeometry } from "@/lib/astrology/multi-wheel";

const CENTER = 500;
const ZODIAC_OUTER_RADIUS = 370;
const ZODIAC_INNER_RADIUS = 310;
const DEGREE_RADIUS = 302;
const HOUSE_OUTER_RADIUS = 298;
const HOUSE_INNER_RADIUS = 190;
const ASPECT_RADIUS = 90;
const ANGLE_LABEL_RADIUS = 488;
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
const PLANET_GLYPHS: Record<string, string> = {
  Sun: "☉", Moon: "☽", Mars: "♂", Mercury: "☿", Jupiter: "♃", Venus: "♀",
  Saturn: "♄", Rahu: "☊", Ketu: "☋", Uranus: "♅", Neptune: "♆", Pluto: "♇",
  Ascendant: "ASC", Chiron: "⚷", Lilith: "⚸", "Part of Fortune": "⊗", Mandi: "Md", Gulika: "Gu",
};
const ELEMENT_GRADIENTS = [
  { id: "fire-glow", signs: [0, 4, 8], color: "#fb7185" },
  { id: "earth-glow", signs: [1, 5, 9], color: "#84cc16" },
  { id: "air-glow", signs: [2, 6, 10], color: "#38bdf8" },
  { id: "water-glow", signs: [3, 7, 11], color: "#2dd4bf" },
];
const ASPECTS = [
  { angle: 0, orb: 8, color: "#b99a62" },
  { angle: 60, orb: 5, color: "#56a8a5" },
  { angle: 90, orb: 6, color: "#e47783" },
  { angle: 120, orb: 6, color: "#72b89d" },
  { angle: 180, orb: 8, color: "#df6f7a" },
];
const ELEMENT_COLORS = ["#FCA5A5", "#FDE68A", "#BAE6FD", "#A7F3D0"];

type WheelLayer = "natal" | "progressed" | "transit";
type WheelBody = PlanetPosition & { transit: boolean; layer: WheelLayer; combust?: boolean };
type Point = { x: number; y: number };
type Bounds = { left: number; top: number; right: number; bottom: number };
type AspectLine = { key: string; from: Point; to: Point; color: string; firstName: string; secondName: string; label: string; orb: number; tight: boolean };
type BodyPlacement = { body: WheelBody; point: Point; degreePoint: Point; labelPoint: Point; tickStart?: Point; tickEnd?: Point };
type RingLayer = { layer: WheelLayer; bodies: PlanetPosition[] };
type AspectFilter = "P-N" | "T-N" | "N-N" | "Off";

function normalizeDegrees(degrees: number) {
  return ((degrees % 360) + 360) % 360;
}

function polarToCartesian(longitude: number, radius: number, referenceLongitude: number): Point {
  const radians = (180 + normalizeDegrees(longitude - referenceLongitude)) * Math.PI / 180;
  return {
    x: CENTER + radius * Math.cos(radians),
    y: CENTER - radius * Math.sin(radians),
  };
}

function angularDistance(first: number, second: number) {
  const difference = normalizeDegrees(first - second);
  return Math.min(difference, 360 - difference);
}

function boundsOverlap(first: Bounds, second: Bounds) {
  return first.left < second.right && first.right > second.left && first.top < second.bottom && first.bottom > second.top;
}

function ringSegmentPath(startLongitude: number, endLongitude: number, outerRadius: number, innerRadius: number, referenceLongitude: number) {
  const start = polarToCartesian(startLongitude, outerRadius, referenceLongitude);
  const end = polarToCartesian(endLongitude, outerRadius, referenceLongitude);
  const innerEnd = polarToCartesian(endLongitude, innerRadius, referenceLongitude);
  const innerStart = polarToCartesian(startLongitude, innerRadius, referenceLongitude);
  const span = normalizeDegrees(endLongitude - startLongitude);
  const largeArc = span > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${outerRadius} ${outerRadius} 0 ${largeArc} 0 ${end.x} ${end.y} L ${innerEnd.x} ${innerEnd.y} A ${innerRadius} ${innerRadius} 0 ${largeArc} 1 ${innerStart.x} ${innerStart.y} Z`;
}

function getNavamsaSign(position: PlanetPosition) {
  const segment = Math.min(8, Math.floor(position.degree / (30 / 9)));
  const signStart = position.sign % 3 === 0
    ? position.sign
    : position.sign % 3 === 1
      ? position.sign + 8
      : position.sign + 4;
  return ((signStart + segment) % 12 + 12) % 12;
}

function bodyName(body: WheelBody, language: CelestialLanguage, usePlanetIcons: boolean) {
  return planetChartDisplayName(body.name, language, usePlanetIcons, PLANET_GLYPHS[body.name] ?? body.symbol, body.name);
}

function getCombustionOrb(body: PlanetPosition) {
  if (!(body.name in COMBUSTION_ORBS)) return undefined;
  return COMBUSTION_ORBS[body.name as keyof typeof COMBUSTION_ORBS];
}

function isCombust(body: PlanetPosition, sun: PlanetPosition | undefined) {
  const orb = getCombustionOrb(body);
  if (!sun || !orb || body.name === "Sun") return false;
  const limit = body.motion === "R" ? orb.retrograde ?? orb.direct : orb.direct;
  return angularDistance(body.longitude, sun.longitude) <= limit;
}

function getConcentricBodyPlacements(
  bodies: WheelBody[],
  referenceLongitude: number,
  geometry: PlacidusRingGeometry,
  language: CelestialLanguage,
): BodyPlacement[] {
  const placements = new Map<number, BodyPlacement>();
  const placedPoints: Point[] = [];

  for (const layer of ["natal", "progressed", "transit"] as const) {
    const ring = geometry[layer];
    if (!ring) continue;
    const entries = bodies
      .map((body, index) => ({ body, index }))
      .filter(({ body }) => body.layer === layer);
    if (!entries.length) continue;

    const isNatalExpanded = layer === "natal" && !geometry.progressed;
    const innerRadius = ring[0] + 20;
    const outerRadius = Math.min(ring[1] - 20, isNatalExpanded ? geometry.zodiac[0] - 22 : ring[1] - 20);
    const laneCount = Math.max(2, Math.min(5, Math.ceil(Math.sqrt(entries.length))));
    const radii = Array.from({ length: laneCount }, (_, index) => (
      innerRadius + (outerRadius - innerRadius) * (laneCount === 1 ? 0 : index / (laneCount - 1))
    ));
    const labelRadius = layer === "transit"
      ? geometry.transit![1] - 16
      : Math.min(ring[1] - 8, geometry.zodiac[0] - (layer === "natal" ? 18 : 12));
    const widestLabel = Math.max(
      ...entries.map(({ body }) => Math.max(
        formatPlanetDegree(body.degree).length * 5,
        signName(body.signName, language).length * 5,
      )),
    );
    const minGap = Math.max(5, ((widestLabel + 6) / labelRadius) * (180 / Math.PI));
    const spreadAngles = spreadRingDegrees(entries.map(({ body }) => body.longitude), minGap);
    const exactOuterRadius = layer === "transit" ? geometry.zodiac[1] : Math.min(ring[1], geometry.zodiac[0]);

    entries.forEach(({ body, index }, entryIndex) => {
      const baseAngle = spreadAngles[entryIndex];
      const angleOffsets = [0, -1.5, 1.5, -3, 3, -4.5, 4.5];
      const radiusOrder = radii.map((_, laneIndex) => radii[(laneIndex + entryIndex) % radii.length]);
      let point: Point | undefined;
      let placedAngle = baseAngle;

      for (const radius of radiusOrder) {
        for (const offset of angleOffsets) {
          const candidate = polarToCartesian(baseAngle + offset, radius, referenceLongitude);
          const minDistance = layer === "progressed" ? 34 : 24;
          if (placedPoints.every((other) => Math.hypot(candidate.x - other.x, candidate.y - other.y) >= minDistance)) {
            point = candidate;
            placedAngle = baseAngle + offset;
            break;
          }
        }
        if (point) break;
      }

      point ??= polarToCartesian(baseAngle, radiusOrder[0], referenceLongitude);
      placedPoints.push(point);
      const labelPoint = polarToCartesian(placedAngle, labelRadius, referenceLongitude);
      const tickStart = polarToCartesian(body.longitude, exactOuterRadius - (layer === "transit" ? 0 : 9), referenceLongitude);
      const tickEnd = polarToCartesian(
        body.longitude,
        layer === "transit" ? geometry.transit![0] + 12 : exactOuterRadius,
        referenceLongitude,
      );
      const degreePoint = layer === "transit"
        ? polarToCartesian(body.longitude, geometry.transit![0] + 12, referenceLongitude)
        : tickEnd;

      placements.set(index, { body, point, degreePoint, labelPoint, tickStart, tickEnd });
    });
  }

  return bodies.map((_, index) => placements.get(index)!).filter(Boolean);
}

function getBodyPlacements(
  bodies: WheelBody[],
  referenceLongitude: number,
  ringGeometry: PlacidusRingGeometry | null,
  language: CelestialLanguage,
): BodyPlacement[] {
  if (ringGeometry) {
    return getConcentricBodyPlacements(bodies, referenceLongitude, ringGeometry, language);
  }

  const sorted = bodies
    .map((body, index) => ({ body, index }))
    .sort((left, right) => normalizeDegrees(left.body.longitude) - normalizeDegrees(right.body.longitude));
  const placed: Array<{ point: Point; layer: WheelLayer }> = [];
  const standardRadialSlots = [256, 275, 237, 294, 218, 306, 198, 317, 179, 328, 160];
  const angularOffsets = [0, -1.2, 1.2, -2.4, 2.4, -3.6, 3.6, -4.8, 4.8, -6, 6];
  const placements = new Map<number, BodyPlacement>();

  for (const { body, index } of sorted) {
    let point: Point | undefined;
    for (const angularOffset of angularOffsets) {
      for (const radius of standardRadialSlots) {
        const candidate = polarToCartesian(body.longitude + angularOffset, radius, referenceLongitude);
        if (placed.every((other) => Math.hypot(candidate.x - other.point.x, candidate.y - other.point.y) >= 23)) {
          point = candidate;
          break;
        }
      }
      if (point) break;
    }

    point ??= polarToCartesian(body.longitude, 320, referenceLongitude);
    placed.push({ point, layer: body.layer });
    const displayPoint = body.transit ? { x: point.x, y: point.y + 10 } : point;
    placements.set(index, {
      body,
      point: displayPoint,
      degreePoint: polarToCartesian(body.longitude, DEGREE_RADIUS, referenceLongitude),
      labelPoint: { x: displayPoint.x, y: displayPoint.y + 25 },
    });
  }

  return bodies.map((_, index) => placements.get(index)!);
}

function getAspectLines(planets: PlanetPosition[], referenceLongitude: number, radius = ASPECT_RADIUS): AspectLine[] {
  const lines: AspectLine[] = [];
  for (let first = 0; first < planets.length; first += 1) {
    for (let second = first + 1; second < planets.length; second += 1) {
      const from = planets[first];
      const to = planets[second];
      const separation = angularDistance(from.longitude, to.longitude);
      const aspect = ASPECTS
        .map((candidate) => ({ ...candidate, difference: Math.abs(separation - candidate.angle) }))
        .filter((candidate) => candidate.difference <= candidate.orb)
        .sort((left, right) => left.difference - right.difference)[0];
      if (!aspect) continue;

      const orb = aspect.difference;
      lines.push({
        key: `${from.id}-${to.id}`,
        from: polarToCartesian(from.longitude, radius, referenceLongitude),
        to: polarToCartesian(to.longitude, radius, referenceLongitude),
        color: aspect.angle === 90 || aspect.angle === 180 ? "#DC2626" : aspect.angle === 120 ? "#16A34A" : "#2563EB",
        firstName: from.name,
        secondName: to.name,
        label: aspect.angle === 60 ? "Sextile" : aspect.angle === 90 ? "Square" : aspect.angle === 120 ? "Trine" : aspect.angle === 180 ? "Opposition" : "Conjunction",
        orb,
        tight: orb <= 3,
      });
    }
  }
  return lines;
}

function getCrossAspectLines(
  fromPlanets: PlanetPosition[],
  toPlanets: PlanetPosition[],
  referenceLongitude: number,
  keyPrefix: string,
): AspectLine[] {
  const lines: AspectLine[] = [];
  for (const from of fromPlanets) {
    for (const to of toPlanets) {
      const separation = angularDistance(from.longitude, to.longitude);
      const aspect = ASPECTS
        .map((candidate) => ({ ...candidate, difference: Math.abs(separation - candidate.angle) }))
        .filter((candidate) => candidate.difference <= candidate.orb)
        .sort((left, right) => left.difference - right.difference)[0];
      if (!aspect) continue;

      const orb = aspect.difference;
      lines.push({
        key: `${keyPrefix}-${from.id}-${to.id}`,
        from: polarToCartesian(from.longitude, ASPECT_RADIUS, referenceLongitude),
        to: polarToCartesian(to.longitude, ASPECT_RADIUS, referenceLongitude),
        color: aspect.angle === 90 || aspect.angle === 180 ? "#DC2626" : aspect.angle === 120 ? "#16A34A" : "#2563EB",
        firstName: from.name,
        secondName: to.name,
        label: aspect.angle === 60 ? "Sextile" : aspect.angle === 90 ? "Square" : aspect.angle === 120 ? "Trine" : aspect.angle === 180 ? "Opposition" : "Conjunction",
        orb,
        tight: orb <= 3,
      });
    }
  }
  return lines;
}

function PlacidusWheel({
  ascendant,
  planets,
  points,
  cusps,
  secondaryCusps = [],
  midheaven,
  ringLayers,
  aspectFilter,
  referenceHouse,
  overlay,
  labelPlanetsAsTransit = false,
  language,
  preferences,
}: {
  ascendant: PlanetPosition;
  planets: PlanetPosition[];
  points: PlanetPosition[];
  cusps: EphemerisResponse["houseCusps"];
  secondaryCusps?: number[];
  midheaven?: PlanetPosition;
  ringLayers?: RingLayer[];
  aspectFilter?: AspectFilter;
  referenceHouse: number;
  overlay?: PlanetPosition[];
  labelPlanetsAsTransit?: boolean;
  language: CelestialLanguage;
  preferences: ViewPreferences;
}) {
  const {
    referenceLongitude,
    arudhaPadas,
    sortedCusps,
    cuspLabelResult,
    bodyPlacements,
    aspectLines,
    ringGeometry,
  } = useMemo(() => {
    const ringGeometry = ringLayers
      ? getPlacidusRingGeometry({
        natal: ringLayers.some(({ layer }) => layer === "natal"),
        progressed: ringLayers.some(({ layer }) => layer === "progressed"),
        transit: ringLayers.some(({ layer }) => layer === "transit"),
      })
      : null;
    const referenceLongitude = cusps.find((cusp) => cusp.house === referenceHouse)?.longitude ?? ascendant.longitude;
    const visiblePlanets = planets.filter((planet) => (
      (preferences.showOuterPlanets || !["Uranus", "Neptune", "Pluto"].includes(planet.name))
      && (preferences.showAsteroids || !["Chiron", "Lilith"].includes(planet.name))
    ));
    const visiblePoints = points.filter((planet) => {
      if (planet.name === "Part of Fortune") return preferences.showFortune;
      if (planet.name === "Mandi" || planet.name === "Gulika") return preferences.showUpagrahas;
      if (planet.name === "Chiron" || planet.name === "Lilith") return preferences.showAsteroids;
      return true;
    });
    const isVisible = (planet: PlanetPosition) => (
      (preferences.showOuterPlanets || !["Uranus", "Neptune", "Pluto"].includes(planet.name))
      && (preferences.showAsteroids || !["Chiron", "Lilith"].includes(planet.name))
    );
    const chartBodies: WheelBody[] = ringLayers
      ? ringLayers.flatMap(({ layer, bodies }) => {
        const layerSun = bodies.find((body) => body.name === "Sun");
        return bodies
          .filter(isVisible)
          .filter((body) => layer !== "transit" || !["Ascendant", "ASC", "MC"].includes(body.name))
          .map((body) => ({
          ...body,
          transit: layer !== "natal",
          layer,
          combust: isCombust(body, layerSun),
          }));
      })
      : (() => {
        const natalSun = visiblePlanets.find((body) => body.name === "Sun");
        const transitSun = overlay?.find((body) => body.name === "Sun");
        return [
          ...visiblePlanets.map((planet) => ({
            ...planet,
            transit: labelPlanetsAsTransit && planet.name !== "Ascendant",
            layer: labelPlanetsAsTransit ? "transit" as const : "natal" as const,
            combust: isCombust(planet, natalSun),
          })),
          ...visiblePoints.map((planet) => ({
            ...planet,
            transit: labelPlanetsAsTransit,
            layer: labelPlanetsAsTransit ? "transit" as const : "natal" as const,
            combust: isCombust(planet, natalSun),
          })),
          ...(midheaven ? [{ ...midheaven, transit: false, layer: "natal" as const }] : []),
          ...(overlay ?? [])
            .filter(isVisible)
            .map((planet) => ({
              ...planet,
              transit: true,
              layer: "transit" as const,
              combust: isCombust(planet, transitSun),
            })),
        ];
      })();
    let arudhaPadas: ArudhaPada[] = [];
    if (preferences.showArudhaPadas) {
      try {
        arudhaPadas = calculateArudhaPadas({
          lagnaSign: Math.floor(((ascendant.longitude % 360) + 360) % 360 / 30),
          planets: [
            { name: "Ascendant", sign: Math.floor(((ascendant.longitude % 360) + 360) % 360 / 30) },
            ...visiblePlanets.map((planet) => ({ name: planet.name, sign: Math.floor((((planet.longitude % 360) + 360) % 360) / 30) })),
            ...visiblePoints.map((point) => ({ name: point.name, sign: Math.floor((((point.longitude % 360) + 360) % 360) / 30) })),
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
    const sortedCusps = Array.from({ length: 12 }, (_, index) => cusps.find((cusp) => cusp.house === index + 1))
      .filter((cusp): cusp is EphemerisResponse["houseCusps"][number] => cusp !== undefined);
    const cuspLabelResult = cusps.length === 12
      ? cuspLabels(
        cusps.map((cusp) => cusp.longitude),
        {
          signStyle: preferences.cuspLabelSignStyle,
          degreeFormat: preferences.cuspLabelDegreeFormat,
          showHouseNumber: true,
        },
        ascendant.longitude,
      )
      : null;
    return {
      referenceLongitude,
      arudhaPadas,
      sortedCusps,
      cuspLabelResult,
      bodyPlacements: getBodyPlacements(chartBodies, referenceLongitude, ringGeometry, language),
      aspectLines: ringLayers
        ? (() => {
          const planetsForLayer = (layer: WheelLayer) => ringLayers
            .find((entry) => entry.layer === layer)?.bodies.filter((body) => (
              isVisible(body) && ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu", "Uranus", "Neptune", "Pluto"].includes(body.name)
            )) ?? [];
          const selectedAspect = aspectFilter ?? (ringLayers.some(({ layer }) => layer === "progressed") ? "P-N" : ringLayers.some(({ layer }) => layer === "transit") ? "T-N" : "N-N");
          if (selectedAspect === "Off") return [];
          if (selectedAspect === "N-N") return getAspectLines(planetsForLayer("natal"), referenceLongitude);
          if (selectedAspect === "P-N") return getCrossAspectLines(planetsForLayer("progressed"), planetsForLayer("natal"), referenceLongitude, "P-N");
          return getCrossAspectLines(planetsForLayer("transit"), planetsForLayer("natal"), referenceLongitude, "T-N");
        })()
        : getAspectLines(visiblePlanets, referenceLongitude),
      ringGeometry,
    };
  }, [ascendant, planets, points, cusps, midheaven, ringLayers, aspectFilter, referenceHouse, overlay, labelPlanetsAsTransit, preferences, language]);
  const houseInnerRadius = ringGeometry?.core[1] ?? HOUSE_INNER_RADIUS;
  const houseOuterRadius = ringGeometry?.zodiac[0] ?? HOUSE_OUTER_RADIUS;
  const midheavenLongitude = midheaven?.longitude ?? sortedCusps.find((cusp) => cusp.house === 10)?.longitude ?? ascendant.longitude;
  const angleLabels = [
    { label: "ASC", longitude: ascendant.longitude },
    { label: "DSC", longitude: ascendant.longitude + 180 },
    { label: "MC", longitude: midheavenLongitude },
    { label: "IC", longitude: midheavenLongitude + 180 },
  ];
  const usedAngleBounds: Bounds[] = [];
  const outerAngleLabels = ringGeometry
    ? angleLabels.map(({ label, longitude }) => {
      const point = polarToCartesian(longitude, ANGLE_LABEL_RADIUS, referenceLongitude);
      const normalized = normalizeDegrees(longitude);
      const text = `${label} ${formatPlanetDegree(normalized % 30)} ${signName(SIGNS[Math.floor(normalized / 30)], language)}`;
      const textAnchor = point.x < CENTER - 8 ? "start" as const : point.x > CENTER + 8 ? "end" as const : "middle" as const;
      const horizontalAxis = Math.abs(point.y - CENTER) < 8;
      const baseTextY = horizontalAxis
        ? point.y + (label === "ASC" ? -18 : 24)
        : point.y < CENTER ? point.y - 6 : point.y + 13;
      const width = text.length * 4.8;
      const left = textAnchor === "start" ? point.x : textAnchor === "end" ? point.x - width : point.x - width / 2;
      const candidateBaselines = [0, -12, 12, -24, 24, -36, 36, -48, 48].map((offset) => baseTextY + offset);
      const planetLabelBounds = bodyPlacements.map(({ body, labelPoint }) => {
        const labelWidth = Math.max(
          formatPlanetDegree(body.degree).length * 4.7,
          signName(body.signName, language).length * 4.7,
        ) + (body.motion === "R" ? 7 : 0) + (body.combust ? 7 : 0);
        const top = labelPoint.y - 8;
        return { left: labelPoint.x - labelWidth / 2, top, right: labelPoint.x + labelWidth / 2, bottom: top + 20 };
      });
      const baseline = candidateBaselines.find((candidate) => {
        const bounds = { left, top: candidate - 8, right: left + width, bottom: candidate + 2 };
        return !planetLabelBounds.some((other) => boundsOverlap(bounds, other))
          && !usedAngleBounds.some((other) => boundsOverlap(bounds, other));
      }) ?? baseTextY;
      const bounds = { left, top: baseline - 8, right: left + width, bottom: baseline + 2 };
      usedAngleBounds.push(bounds);
      return { label, longitude, point, text, textAnchor, textY: baseline };
    })
    : [];
  return (
    <svg
      viewBox="-50 -50 1100 1100"
      className="absolute inset-0 h-full w-full object-contain"
      role="img"
      aria-label={`Placidus chart with ${referenceHouse === 1 ? "Ascendant" : `House ${referenceHouse}`} as reference lagna at nine o'clock`}
    >
      <defs>
        <filter id="planet-shadow" x="-80%" y="-80%" width="260%" height="260%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.18" />
        </filter>
        {ELEMENT_GRADIENTS.map(({ id, color }) => (
          <radialGradient key={id} id={id} cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor={color} stopOpacity="0.44" />
            <stop offset="100%" stopColor={color} stopOpacity="0.08" />
          </radialGradient>
        ))}
        {aspectLines.map((aspect, index) => (
          <linearGradient
            key={aspect.key}
            id={`aspect-gradient-${index}`}
            gradientUnits="userSpaceOnUse"
            x1={aspect.from.x}
            y1={aspect.from.y}
            x2={aspect.to.x}
            y2={aspect.to.y}
          >
            <stop offset="0%" stopColor={aspect.color} stopOpacity="0.62" />
            <stop offset="50%" stopColor={aspect.color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={aspect.color} stopOpacity="0.62" />
          </linearGradient>
        ))}
      </defs>

      <circle cx={CENTER} cy={CENTER} r={ZODIAC_OUTER_RADIUS} fill="hsl(var(--card))" fillOpacity="0.5" stroke="hsl(var(--chart-grid))" strokeWidth="1.5" />
      {Array.from({ length: 12 }, (_, sign) => {
        const label = polarToCartesian(sign * 30 + 15, (ZODIAC_OUTER_RADIUS + ZODIAC_INNER_RADIUS) / 2, referenceLongitude);
        return (
          <g key={`zodiac-${sign}`} aria-label={signName(SIGNS[sign], language)}>
            <path
              d={ringSegmentPath(sign * 30, (sign + 1) * 30, ZODIAC_OUTER_RADIUS, ZODIAC_INNER_RADIUS, referenceLongitude)}
              fill={ELEMENT_COLORS[sign % 4]}
              fillOpacity="0.72"
              stroke="#64748B"
              strokeOpacity="0.9"
              strokeWidth="1.2"
            />
            <text
              x={label.x}
              y={label.y + (preferences.showSignNumbers ? 4 : 7)}
              fill="hsl(var(--foreground))"
              fontFamily={preferences.useSignIcons ? "serif" : undefined}
              fontSize={preferences.useSignIcons ? "31" : "15"}
              fontWeight="600"
              textAnchor="middle"
            >
              {preferences.useSignIcons ? `${SIGN_GLYPHS[sign]}\uFE0E` : signName(SIGNS[sign], language)}
            </text>
            {preferences.showSignNumbers && (
              <text x={label.x} y={label.y + 22} fill="hsl(var(--muted-foreground))" fontSize="11" fontWeight="500" textAnchor="middle">
                {sign + 1}
              </text>
            )}
            {arudhaPadas.length > 0 && (
              <text x={label.x} y={label.y + (preferences.showSignNumbers ? 38 : 28)} fill="#C05A3A" className="dark:fill-amber-300" fontSize="9" fontWeight="500" textAnchor="middle">
                {arudhaPadas.filter((pada) => pada.signIndex === sign).map((pada, index) => (
                  <tspan key={pada.label} dx={index ? 3 : 0} fontWeight={pada.label === "AL" || pada.label === "UL" ? "700" : "500"}>{pada.label}</tspan>
                ))}
              </text>
            )}
          </g>
        );
      })}

      <circle cx={CENTER} cy={CENTER} r={ZODIAC_INNER_RADIUS} fill="none" stroke="hsl(var(--chart-grid))" strokeWidth="1.5" />
      {!ringGeometry && <circle cx={CENTER} cy={CENTER} r={DEGREE_RADIUS} fill="none" stroke="hsl(var(--chart-grid))" strokeOpacity="0.6" strokeWidth="1" />}
      {Array.from({ length: 360 }, (_, degree) => {
        const major = degree % 10 === 0;
        const medium = degree % 5 === 0;
        const innerStart = polarToCartesian(degree, ZODIAC_INNER_RADIUS + 3, referenceLongitude);
        const innerEnd = polarToCartesian(degree, ZODIAC_INNER_RADIUS + (major ? 14 : medium ? 10 : 6), referenceLongitude);
        const outerStart = polarToCartesian(degree, ZODIAC_OUTER_RADIUS - 3, referenceLongitude);
        const outerEnd = polarToCartesian(degree, ZODIAC_OUTER_RADIUS - (major ? 14 : medium ? 10 : 6), referenceLongitude);
        return (
          <g key={`degree-${degree}`} data-degree-tick={degree}>
            <line
              x1={innerStart.x}
              y1={innerStart.y}
              x2={innerEnd.x}
              y2={innerEnd.y}
              stroke="#475569"
              strokeOpacity={major ? 0.95 : medium ? 0.72 : 0.42}
              strokeWidth={major ? 1.2 : medium ? 0.9 : 0.55}
            />
            <line
              x1={outerStart.x}
              y1={outerStart.y}
              x2={outerEnd.x}
              y2={outerEnd.y}
              stroke="#475569"
              strokeOpacity={major ? 0.95 : medium ? 0.72 : 0.42}
              strokeWidth={major ? 1.2 : medium ? 0.9 : 0.55}
            />
          </g>
        );
      })}
      {secondaryCusps.length === 12 && secondaryCusps.map((longitude, index) => {
        const outer = polarToCartesian(longitude, houseOuterRadius - 4, referenceLongitude);
        const inner = polarToCartesian(longitude, houseInnerRadius + 4, referenceLongitude);
        return (
          <g key={`secondary-cusp-${index}`} data-progressed-cusp="true">
            <line
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="hsl(var(--foreground))"
              strokeDasharray="5 4"
              strokeOpacity="0.82"
              strokeWidth={index === 0 || index === 9 ? 2 : 1}
            />
            <text
              x={outer.x}
              y={outer.y - 4}
              fill="hsl(var(--foreground))"
              fontSize={index === 0 || index === 9 ? "11" : "9"}
              fontWeight={index === 0 || index === 9 ? "800" : "600"}
              textAnchor="middle"
              stroke="hsl(var(--card))"
              strokeWidth="3"
              paintOrder="stroke"
            >
              P{index + 1}{index === 0 ? " AC" : index === 9 ? " MC" : ""}
            </text>
          </g>
        );
      })}
      {ringGeometry?.progressed && <circle cx={CENTER} cy={CENTER} r={ringGeometry.progressed[0]} fill="none" stroke="hsl(var(--chart-grid))" strokeWidth="1" />}
      {ringGeometry?.transit && <circle cx={CENTER} cy={CENTER} r={ringGeometry.transit[1]} fill="none" stroke={PLACIDUS_RING_COLORS.transit} strokeOpacity="0.52" strokeWidth="1" />}
      {!ringGeometry && <circle cx={CENTER} cy={CENTER} r={houseOuterRadius} fill="none" stroke="hsl(var(--chart-grid))" strokeWidth="1" />}
      {sortedCusps.map((cusp, index) => {
        const next = sortedCusps[(index + 1) % sortedCusps.length];
        if (!next) return null;
        const span = normalizeDegrees(next.longitude - cusp.longitude);
        const midpoint = cusp.longitude + span / 2;
        const outer = polarToCartesian(cusp.longitude, houseOuterRadius, referenceLongitude);
        const inner = polarToCartesian(cusp.longitude, houseInnerRadius, referenceLongitude);
        const label = polarToCartesian(midpoint, ringGeometry ? houseInnerRadius + 10 : 296, referenceLongitude);
        const cuspPoint = polarToCartesian(cusp.longitude, ZODIAC_INNER_RADIUS, referenceLongitude);
        const relativeHouse = ((cusp.house - referenceHouse + 12) % 12) + 1;
        const majorAxis = [1, 4, 7, 10].includes(cusp.house);
        const markerSize = majorAxis ? 5 : 3.5;
        return (
          <g key={`house-${cusp.house}`}>
            <line
              x1={outer.x}
              y1={outer.y}
              x2={inner.x}
              y2={inner.y}
              stroke={majorAxis ? "hsl(var(--champagne-gold))" : "hsl(var(--chart-grid))"}
              strokeDasharray={majorAxis ? undefined : "4 4"}
              strokeWidth={majorAxis ? 2.2 : 1}
            />
            {majorAxis && !ringGeometry && (
              <>
                <path
                  d={`M ${cuspPoint.x} ${cuspPoint.y - markerSize} L ${cuspPoint.x + markerSize} ${cuspPoint.y} L ${cuspPoint.x} ${cuspPoint.y + markerSize} L ${cuspPoint.x - markerSize} ${cuspPoint.y} Z`}
                  fill="hsl(var(--champagne-gold))"
                />
                <text x={label.x} y={label.y + 4} fill="hsl(var(--champagne-gold))" fontSize="12" fontWeight="700" textAnchor="middle">
                  {cusp.house === 1 ? "AC" : cusp.house === 4 ? "IC" : cusp.house === 7 ? "DC" : "MC"}
                </text>
              </>
            )}
            {(
              <text
                x={label.x}
                y={label.y + (ringGeometry ? 3 : majorAxis ? 20 : 4)}
                fill="hsl(var(--foreground))"
                fontSize={ringGeometry ? "9" : "15"}
                fontWeight="800"
                textAnchor="middle"
                stroke="hsl(var(--card))"
                strokeWidth="3"
                paintOrder="stroke"
              >
                {relativeHouse}
              </text>
            )}
            {preferences.showBhavaCusps && cuspLabelResult && (() => {
              const label = cuspLabelResult.cusps[cusp.house - 1];
              if (!label) return null;
              return (
                <text
                  x={outer.x}
                  y={outer.y + 3}
                  fill="hsl(var(--foreground))"
                  fontSize="9"
                  fontWeight="600"
                  textAnchor="middle"
                  stroke="hsl(var(--card))"
                  strokeWidth="3"
                  strokeLinecap="round"
                  paintOrder="stroke"
                  fontFamily={preferences.cuspLabelSignStyle === "glyph" ? "Segoe UI Symbol, Noto Sans Symbols 2, DejaVu Sans, sans-serif" : undefined}
                >
                  {label.label}
                </text>
              );
            })()}
          </g>
        );
      })}
      {ringGeometry && outerAngleLabels.map(({ label, longitude, point: anglePoint, text, textAnchor, textY }) => {
        const outer = polarToCartesian(longitude, ANGLE_LABEL_RADIUS - 9, referenceLongitude);
        const inner = polarToCartesian(longitude, ZODIAC_OUTER_RADIUS, referenceLongitude);
        return (
          <g key={`outer-angle-${label}`} data-outer-angle={label}>
            <line
              x1={inner.x}
              y1={inner.y}
              x2={outer.x}
              y2={outer.y}
              stroke="hsl(var(--champagne-gold))"
              strokeOpacity="0.42"
              strokeWidth="1"
            />
            <text
              x={anglePoint.x}
              y={textY}
              fill="hsl(var(--foreground))"
              fontSize="9"
              fontWeight="700"
              textAnchor={textAnchor}
              stroke="hsl(var(--card))"
              strokeWidth="3"
              paintOrder="stroke"
            >
              {text}
            </text>
          </g>
        );
      })}

      <circle cx={CENTER} cy={CENTER} r={houseInnerRadius} fill="hsl(var(--card))" fillOpacity="0.26" stroke="hsl(var(--chart-grid))" strokeWidth="1.3" />

      {preferences.showSignDivisions && Array.from({ length: 12 }, (_, sign) => {
        const point = polarToCartesian(sign * 30, houseInnerRadius, referenceLongitude);
        const outer = polarToCartesian(sign * 30, houseOuterRadius, referenceLongitude);
        return <line key={`sign-division-${sign}`} x1={point.x} y1={point.y} x2={outer.x} y2={outer.y} stroke="hsl(var(--muted-foreground))" strokeDasharray="2 4" strokeOpacity="0.55" strokeWidth="1" />;
      })}
      {preferences.showEqualHouses && Array.from({ length: 12 }, (_, index) => {
        const longitude = ascendant.longitude + index * 30;
        const start = polarToCartesian(longitude, houseInnerRadius, referenceLongitude);
        const end = polarToCartesian(longitude, houseInnerRadius - 16, referenceLongitude);
        return <line key={`equal-house-${index}`} x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke="hsl(var(--muted-foreground))" strokeDasharray="3 4" strokeWidth="1" />;
      })}

      {aspectLines.map((aspect) => {
        return (
          <line
            key={aspect.key}
            x1={aspect.from.x}
            y1={aspect.from.y}
            x2={aspect.to.x}
            y2={aspect.to.y}
            stroke={aspect.color}
            strokeWidth={aspect.tight ? 2.2 : 1.8}
            strokeOpacity={aspect.tight ? 0.95 : 0.48}
            strokeDasharray={aspect.tight ? undefined : "5 4"}
            pointerEvents="stroke"
          >
            <title>{`${aspect.firstName} ${PLANET_GLYPHS[aspect.firstName] ?? ""} · ${aspect.secondName} ${PLANET_GLYPHS[aspect.secondName] ?? ""} · ${aspect.label} (${aspect.orb.toFixed(2)}° orb)`}</title>
          </line>
        );
      })}
      {!ringGeometry && <circle cx={CENTER} cy={CENTER} r="188" fill="none" stroke="hsl(var(--chart-grid))" strokeOpacity="0.5" strokeWidth="1" />}

      {bodyPlacements.map(({ body, point, degreePoint, labelPoint, tickStart, tickEnd }, index) => {
        const glyph = PLANET_GLYPHS[body.name] ?? body.symbol;
        const displayName = bodyName(body, language, preferences.usePlanetIcons);
        const signLabel = signName(body.signName, language);
        const display = `${displayName} · ${formatPlanetDegree(body.degree)} ${signLabel}`;
        const layerColor = PLACIDUS_RING_COLORS[body.layer];
        const color = ringGeometry ? layerColor : body.transit ? "var(--chart-transit)" : "hsl(var(--foreground))";
        const degreeColor = ringGeometry ? layerColor : body.transit ? "var(--chart-transit)" : "#44403C";
        const retrograde = body.motion === "R";
        const combust = body.combust === true;
        const vargottama = body.name !== "Ascendant" && body.sign === getNavamsaSign(body);
        const glyphSize = glyph.length > 2 ? 10 : 17;

        return (
          <g
            key={`${body.id}-${body.transit ? "transit" : "natal"}-${index}`}
            data-planet={normalizePlanetHoverCode(body.name)}
            data-wheel-layer={body.layer}
            tabIndex={0}
            role="img"
            aria-label={display}
            onMouseEnter={() => setHoveredPlanetHighlight(body.name)}
            onMouseLeave={() => setHoveredPlanetHighlight(null)}
            onFocus={() => setHoveredPlanetHighlight(body.name)}
            onBlur={() => setHoveredPlanetHighlight(null)}
          >
            <title>{`${body.layer} ${display}${retrograde ? " · Retrograde" : ""}${combust ? " · Combust" : ""}${vargottama ? " · Vargottama" : ""}`}</title>
            {ringGeometry && tickStart && tickEnd && (
              <>
                <line
                  x1={tickStart.x}
                  y1={tickStart.y}
                  x2={tickEnd.x}
                  y2={tickEnd.y}
                  stroke={layerColor}
                  strokeOpacity="0.72"
                  strokeWidth="1"
                />
                <line
                  x1={degreePoint.x}
                  y1={degreePoint.y}
                  x2={point.x}
                  y2={point.y}
                  stroke={layerColor}
                  strokeOpacity="0.34"
                  strokeWidth="0.8"
                />
                <line
                  x1={point.x}
                  y1={point.y}
                  x2={labelPoint.x}
                  y2={labelPoint.y}
                  stroke={layerColor}
                  strokeOpacity="0.24"
                  strokeWidth="0.65"
                />
              </>
            )}
            <line
              x1={point.x}
              y1={point.y}
              x2={degreePoint.x}
              y2={degreePoint.y}
              stroke={ringGeometry ? layerColor : body.transit ? "var(--chart-transit-arrow)" : "hsl(var(--muted-foreground))"}
              strokeOpacity={ringGeometry ? "0" : body.transit ? "var(--chart-transit-arrow-opacity)" : "0.65"}
              strokeWidth="0.5"
            />
            {vargottama && body.layer === "progressed" && <circle cx={point.x} cy={point.y} r="13" fill="none" stroke="#C05A3A" strokeWidth="1.5" />}
            {body.layer === "progressed" && (
              <circle
                cx={point.x}
                cy={point.y}
                r="15"
                className="fill-white dark:fill-slate-800"
                stroke={layerColor}
                strokeWidth="1.5"
                filter="url(#planet-shadow)"
              />
            )}
            <text
              x={point.x}
              y={point.y + 3.2}
              fill={color}
              fillOpacity={1}
              fontSize={glyphSize}
              textAnchor="middle"
            >
              <tspan fill={color} fontWeight="700">
                {glyph}
              </tspan>
            </text>
            <text
              x={labelPoint.x}
              y={labelPoint.y - (ringGeometry ? 1 : -3)}
              fill={degreeColor}
              fontSize={ringGeometry ? "9" : "10"}
              fontWeight="400"
              textAnchor="middle"
              stroke="hsl(var(--card))"
              strokeWidth="3"
              paintOrder="stroke"
              data-planet-label={body.id}
            >
              <tspan
                fill={degreeColor}
                fontWeight="400"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatPlanetDegree(body.degree)}
              </tspan>
              {retrograde ? (
                <tspan
                  fill={degreeColor}
                  fontSize="0.9em"
                  fontWeight="800"
                  dx="3"
                >
                  R
                </tspan>
              ) : null}
              {combust ? <tspan fill={degreeColor} fontWeight="800" dx="3">C</tspan> : null}
              <tspan x={labelPoint.x} dy={ringGeometry ? "10" : "11"} fill={degreeColor} fontWeight="400">
                {signLabel}
              </tspan>
            </text>
          </g>
        );
      })}

    </svg>
  );
}

export default PlacidusWheel;
