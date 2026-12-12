export type NorthChartPoint = readonly [number, number];

export const NORTH_CHART_SIZE = 400;

export type NorthChartViewBox = {
  x: number;
  y: number;
  width: number;
  height: number;
  squareX: number;
  squareY: number;
};

export const NORTH_VIEWBOX_OFF: NorthChartViewBox = {
  x: 0,
  y: 0,
  width: 412,
  height: 412,
  squareX: 6,
  squareY: 6,
};

export const NORTH_VIEWBOX_TRANSIT: NorthChartViewBox = {
  x: 0,
  y: 0,
  width: 576,
  height: 528,
  squareX: 88,
  squareY: 64,
};

const NORTH_TRANSIT_REFERENCE = { squareX: 120, squareY: 90 };
const NORTH_LEFT_TRANSIT_HOUSES = new Set([3, 4, 5]);
const NORTH_RIGHT_TRANSIT_HOUSES = new Set([9, 10, 11]);
const NORTH_TOP_TRANSIT_HOUSES = new Set([1, 2, 12]);
const NORTH_BOTTOM_TRANSIT_HOUSES = new Set([6, 7, 8]);
const NORTH_TRANSIT_SIDE_GUTTER = 88;
const NORTH_TRANSIT_DENSE_SIDE_GUTTER = 144;

export function northChartViewBox(transitActive: boolean, transitHouses: readonly number[] = []): NorthChartViewBox {
  if (!transitActive) return NORTH_VIEWBOX_OFF;

  const transitCounts = new Map<number, number>();
  transitHouses.forEach((house) => transitCounts.set(house, (transitCounts.get(house) ?? 0) + 1));
  const sideGutter = (houses: Set<number>) => {
    const activeHouses = transitHouses.filter((house) => houses.has(house));
    if (activeHouses.length === 0) return 6;
    return activeHouses.some((house) => (transitCounts.get(house) ?? 0) > 6)
      ? NORTH_TRANSIT_DENSE_SIDE_GUTTER
      : NORTH_TRANSIT_SIDE_GUTTER;
  };
  const left = sideGutter(NORTH_LEFT_TRANSIT_HOUSES);
  const right = sideGutter(NORTH_RIGHT_TRANSIT_HOUSES);
  const top = transitHouses.some((house) => NORTH_TOP_TRANSIT_HOUSES.has(house)) ? 64 : 6;
  const bottom = transitHouses.some((house) => NORTH_BOTTOM_TRANSIT_HOUSES.has(house)) ? 64 : 6;

  return {
    x: 0,
    y: 0,
    width: left + NORTH_CHART_SIZE + right,
    height: top + NORTH_CHART_SIZE + bottom,
    squareX: left,
    squareY: top,
  };
}

export const NORTH_HOUSE_POLYGONS: Record<number, readonly NorthChartPoint[]> = {
  1: [[200, 0], [300, 100], [200, 200], [100, 100]],
  2: [[0, 0], [200, 0], [100, 100]],
  3: [[0, 0], [100, 100], [0, 200]],
  4: [[0, 200], [100, 100], [200, 200], [100, 300]],
  5: [[0, 200], [100, 300], [0, 400]],
  6: [[0, 400], [100, 300], [200, 400]],
  7: [[200, 200], [300, 300], [200, 400], [100, 300]],
  8: [[200, 400], [300, 300], [400, 400]],
  9: [[400, 200], [400, 400], [300, 300]],
  10: [[200, 200], [300, 100], [400, 200], [300, 300]],
  11: [[400, 0], [400, 200], [300, 100]],
  12: [[200, 0], [400, 0], [300, 100]],
};

export const NORTH_SIGN_POSITIONS: Record<number, NorthChartPoint> = {
  1: [200, 24],
  2: [100, 88],
  3: [24, 40],
  4: [24, 200],
  5: [24, 360],
  6: [100, 312],
  7: [200, 376],
  8: [300, 312],
  9: [376, 360],
  10: [376, 200],
  11: [376, 40],
  12: [300, 88],
};

export const NORTH_ARUDHA_POSITIONS: Record<number, NorthChartPoint> = {
  1: [200, 172],
  2: [100, 70],
  3: [25, 150],
  4: [172, 200],
  5: [25, 250],
  6: [108.5, 329],
  7: [200, 228],
  8: [291.5, 329],
  9: [375, 250],
  10: [228, 200],
  11: [375, 150],
  12: [300, 70],
};

const CENTRAL_HOUSES = new Set([1, 4, 7, 10]);
const SIDE_TRIANGLES = new Set([3, 5, 9, 11]);
const WIDE_TRIANGLES = new Set([2, 6, 8, 12]);
const SIDE_EDGE_HOUSES = new Set([3, 4, 5, 9, 10, 11]);
const SIDE_TRIANGLE_CENTERS: Record<number, NorthChartPoint> = {
  3: [100 / 3, 100],
  5: [100 / 3, 300],
  9: [1100 / 3, 300],
  11: [1100 / 3, 100],
};

export const NORTH_TRANSIT_ARROW_TARGETS: Record<number, NorthChartPoint> = {
  1: [200, 3],
  2: [100, 10],
  3: [10, 100],
  4: [3, 200],
  5: [10, 300],
  6: [100, 390],
  7: [200, 397],
  8: [300, 390],
  9: [390, 300],
  10: [397, 200],
  11: [390, 100],
  12: [300, 10],
};

export type NorthTransitZone = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export const NORTH_TRANSIT_ZONE_BOUNDS: Record<number, NorthTransitZone> = {
  1: { x: 255, y: 0, width: 130, height: 90 },
  2: { x: 120, y: 0, width: 135, height: 90 },
  3: { x: 0, y: 140, width: 120, height: 100 },
  4: { x: 0, y: 240, width: 120, height: 100 },
  5: { x: 0, y: 340, width: 120, height: 100 },
  6: { x: 120, y: 490, width: 135, height: 90 },
  7: { x: 255, y: 490, width: 130, height: 90 },
  8: { x: 385, y: 490, width: 135, height: 90 },
  9: { x: 520, y: 340, width: 120, height: 100 },
  10: { x: 520, y: 240, width: 120, height: 100 },
  11: { x: 520, y: 140, width: 120, height: 100 },
  12: { x: 385, y: 0, width: 135, height: 90 },
};

export type NorthTransitCalloutLayout = {
  orientation: "horizontal" | "vertical";
  textAnchor: "middle" | "start" | "end";
  positions: { x: number; y: number; textAnchor: "middle" | "start" | "end" }[];
  arrowStart: NorthChartPoint;
  arrowTarget: NorthChartPoint;
  bracket:
    | { orientation: "horizontal"; x1: number; x2: number; y: number }
    | { orientation: "vertical"; x: number; y1: number; y2: number }
    | null;
};

export function northTransitCalloutLayout(
  house: number,
  count: number,
  viewBox: NorthChartViewBox = NORTH_VIEWBOX_TRANSIT,
): NorthTransitCalloutLayout | null {
  const zone = NORTH_TRANSIT_ZONE_BOUNDS[house];
  const localTarget = NORTH_TRANSIT_ARROW_TARGETS[house];
  if (!zone || !localTarget || count < 1) return null;

  const arrowTarget: NorthChartPoint = [
    NORTH_TRANSIT_REFERENCE.squareX + localTarget[0],
    NORTH_TRANSIT_REFERENCE.squareY + localTarget[1],
  ];

  if (SIDE_EDGE_HOUSES.has(house)) {
    const isLeft = house === 3 || house === 4 || house === 5;
    const bracketX = isLeft
      ? NORTH_TRANSIT_REFERENCE.squareX - 4
      : NORTH_TRANSIT_REFERENCE.squareX + NORTH_CHART_SIZE + 4;
    const labelAnchorX = isLeft
      ? NORTH_TRANSIT_REFERENCE.squareX - 8
      : NORTH_TRANSIT_REFERENCE.squareX + NORTH_CHART_SIZE + 8;
    const labelAnchor = isLeft ? "end" : "start";
    const rowCount = count > 6 ? Math.ceil(count / 2) : count;
    const rowGap = 16;
    const anchorY = arrowTarget[1];
    const firstY = anchorY - ((rowCount - 1) * rowGap) / 2;
    const positions = Array.from({ length: count }, (_, index) => {
      if (count > 6) {
        const row = Math.floor(index / 2);
        const column = index % 2;
        const x = isLeft
          ? column === 0 ? NORTH_TRANSIT_REFERENCE.squareX - 80 : labelAnchorX
          : column === 0 ? labelAnchorX : NORTH_TRANSIT_REFERENCE.squareX + NORTH_CHART_SIZE + 80;
        return { x, y: firstY + row * rowGap, textAnchor: labelAnchor as "start" | "end" };
      }
      return { x: labelAnchorX, y: firstY + index * rowGap, textAnchor: labelAnchor as "start" | "end" };
    });
    const ys = positions.map(({ y }) => y);
    const bracket = count > 1
      ? { orientation: "vertical" as const, x: bracketX, y1: Math.min(...ys) - 8, y2: Math.max(...ys) + 5 }
      : null;
    return translateNorthTransitLayout({
      orientation: "vertical",
      textAnchor: labelAnchor,
      positions,
      arrowStart: [bracketX, anchorY],
      arrowTarget,
      bracket,
    }, viewBox);
  }

  const centerX = zone.x + zone.width / 2;
  const isTop = house === 1 || house === 2 || house === 12;
  const bracketY = isTop ? 78 : 502;
  let positions: NorthTransitCalloutLayout["positions"];
  if (count >= 4) {
    const rows = Math.ceil(count / 2);
    const firstY = isTop ? 36 : 508;
    const lastY = isTop ? 68 : 540;
    const rowGap = rows === 1 ? 0 : (lastY - firstY) / (rows - 1);
    positions = Array.from({ length: count }, (_, index) => ({
      x: centerX + (index % 2 === 0 ? -33 : 33),
      y: firstY + Math.floor(index / 2) * rowGap,
      textAnchor: "middle",
    }));
  } else {
    const centerY = isTop ? 52 : 528;
    positions = Array.from({ length: count }, (_, index) => ({
      x: centerX,
      y: centerY + (index - (count - 1) / 2) * 18,
      textAnchor: "middle",
    }));
  }

  const bracket = count > 1
    ? { orientation: "horizontal" as const, x1: zone.x + 12, x2: zone.x + zone.width - 12, y: bracketY }
    : null;
  return translateNorthTransitLayout({
    orientation: "horizontal",
    textAnchor: "middle",
    positions,
    arrowStart: [centerX, count > 1 ? bracketY : isTop ? 68 : 512],
    arrowTarget,
    bracket,
  }, viewBox);
}

function translateNorthTransitLayout(layout: NorthTransitCalloutLayout, viewBox: NorthChartViewBox): NorthTransitCalloutLayout {
  const dx = viewBox.squareX - NORTH_TRANSIT_REFERENCE.squareX;
  const dy = viewBox.squareY - NORTH_TRANSIT_REFERENCE.squareY;
  const bracket = layout.bracket?.orientation === "vertical"
    ? { ...layout.bracket, x: layout.bracket.x + dx, y1: layout.bracket.y1 + dy, y2: layout.bracket.y2 + dy }
    : layout.bracket
      ? { ...layout.bracket, x1: layout.bracket.x1 + dx, x2: layout.bracket.x2 + dx, y: layout.bracket.y + dy }
      : null;

  return {
    ...layout,
    positions: layout.positions.map((position) => ({ ...position, x: position.x + dx, y: position.y + dy })),
    arrowStart: [layout.arrowStart[0] + dx, layout.arrowStart[1] + dy],
    arrowTarget: [layout.arrowTarget[0] + dx, layout.arrowTarget[1] + dy],
    bracket,
  };
}

function distanceToSegment(point: NorthChartPoint, start: NorthChartPoint, end: NorthChartPoint) {
  const [x, y] = point;
  const [x1, y1] = start;
  const [x2, y2] = end;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lengthSquared));
  return Math.hypot(x - (x1 + projection * dx), y - (y1 + projection * dy));
}

export function pointInNorthHouse(house: number, point: NorthChartPoint) {
  const polygon = NORTH_HOUSE_POLYGONS[house];
  if (!polygon) return false;
  let inside = false;
  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const [x, y] = polygon[index];
    const [previousX, previousY] = polygon[previous];
    const crosses = (y > point[1]) !== (previousY > point[1])
      && point[0] < ((previousX - x) * (point[1] - y)) / (previousY - y) + x;
    if (crosses) inside = !inside;
  }
  return inside;
}

export function northHouseEdgeClearance(house: number, point: NorthChartPoint) {
  const polygon = NORTH_HOUSE_POLYGONS[house];
  if (!polygon) return 0;
  return Math.min(...polygon.map((start, index) => distanceToSegment(point, start, polygon[(index + 1) % polygon.length])));
}

export function northHouseBoundsAtY(house: number, y: number): [number, number] | null {
  const polygon = NORTH_HOUSE_POLYGONS[house];
  if (!polygon) return null;
  const intersections: number[] = [];

  polygon.forEach(([x1, y1], index) => {
    const [x2, y2] = polygon[(index + 1) % polygon.length];
    if (y1 === y2) {
      if (y === y1) intersections.push(x1, x2);
      return;
    }
    if (y < Math.min(y1, y2) || y > Math.max(y1, y2)) return;
    intersections.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
  });

  if (intersections.length < 2) return null;
  return [Math.min(...intersections), Math.max(...intersections)];
}

export function northPlanetFontSize(house: number, count: number) {
  if (CENTRAL_HOUSES.has(house) && count >= 7) return 11.6;
  return 12;
}

export function northPlanetTextAnchor(house: number): "middle" | "start" | "end" {
  if (house === 3 || house === 5) return "start";
  if (house === 9 || house === 11) return "end";
  return "middle";
}

export function northPlanetPositions(house: number, count: number): NorthChartPoint[] {
  if (count < 1) return [];
  const center: Record<number, NorthChartPoint> = {
    1: [200, 100],
    4: [100, 200],
    7: [200, 300],
    10: [300, 200],
  };
  if (CENTRAL_HOUSES.has(house)) {
    const [x, y] = center[house];
    const lineHeight = count >= 7 ? 14.2 : count >= 6 ? 14.4 : 16;
    return Array.from({ length: count }, (_, index) => [
      x,
      y + (index - (count - 1) / 2) * lineHeight,
    ] as const);
  }

  if (SIDE_TRIANGLES.has(house)) {
    const x = house === 3 || house === 5 ? 8 : NORTH_CHART_SIZE - 8;
    const yCenter = SIDE_TRIANGLE_CENTERS[house][1];
    const lineHeight = count >= 4 ? 12.5 : 14;
    return Array.from({ length: count }, (_, index) => {
      const y = yCenter + (index - (count - 1) / 2) * lineHeight;
      return [x, y] as const;
    });
  }

  if (WIDE_TRIANGLES.has(house)) {
    const isBottom = house === 6 || house === 8;
    const isRight = house === 8 || house === 12;
    const x = isRight ? 300 : 100;
    const topRows = count <= 3
      ? count === 1 ? [56] : count === 2 ? [37, 56] : [18, 37, 56]
      : Array.from({ length: count }, (_, index) => 18 + index * 12.5);
    return topRows.map((row) => [x, isBottom ? 400 - row : row] as const);
  }

  return [];
}

export function northLabelFitsHouse(
  house: number,
  position: NorthChartPoint,
  width: number,
  height = 14,
  clearance = 3,
) {
  const [x, y] = position;
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const corners: NorthChartPoint[] = [
    [x - halfWidth, y - halfHeight],
    [x + halfWidth, y - halfHeight],
    [x - halfWidth, y + halfHeight],
    [x + halfWidth, y + halfHeight],
  ];
  return corners.every((corner) =>
    pointInNorthHouse(house, corner) && northHouseEdgeClearance(house, corner) >= clearance,
  );
}

export function northMaxLabelWidth(
  house: number,
  position: NorthChartPoint,
  height = 14,
  clearance = 3,
) {
  let low = 0;
  let high = NORTH_CHART_SIZE;
  for (let iteration = 0; iteration < 16; iteration += 1) {
    const width = (low + high) / 2;
    if (northLabelFitsHouse(house, position, width, height, clearance)) low = width;
    else high = width;
  }
  return low;
}
