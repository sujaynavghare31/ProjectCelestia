import { describe, expect, it } from "vitest";
import { vargaSignOf } from "../../src/lib/vargas/engine";
import {
  NORTH_ARUDHA_POSITIONS,
  NORTH_CHART_SIZE,
  NORTH_SIGN_POSITIONS,
  NORTH_TRANSIT_ARROW_TARGETS,
  NORTH_TRANSIT_ZONE_BOUNDS,
  NORTH_VIEWBOX_OFF,
  NORTH_VIEWBOX_TRANSIT,
  northChartViewBox,
  northHouseEdgeClearance,
  northLabelFitsHouse,
  northPlanetTextAnchor,
  northPlanetPositions,
  northTransitCalloutLayout,
  pointInNorthHouse,
} from "./north-chart-layout";

const distance = (first: readonly number[], second: readonly number[]) =>
  Math.hypot(first[0] - second[0], first[1] - second[1]);

describe("North Indian chart geometry", () => {
  it("uses shared tight and transit viewBox presets for D1 and every varga", () => {
    expect(northChartViewBox(false)).toEqual(NORTH_VIEWBOX_OFF);
    expect(NORTH_VIEWBOX_OFF).toMatchObject({ width: 412, height: 412, squareX: 6, squareY: 6 });
    expect(NORTH_VIEWBOX_TRANSIT).toMatchObject({ width: 576, height: 528, squareX: 88, squareY: 64 });
    expect(NORTH_VIEWBOX_OFF.width - 12).toBe(NORTH_CHART_SIZE);
    expect(NORTH_VIEWBOX_TRANSIT.width - 176).toBe(NORTH_CHART_SIZE);
    expect(NORTH_VIEWBOX_TRANSIT.height - 128).toBe(NORTH_CHART_SIZE);
  });

  it("uses one union-based transit viewBox for the D1 and D9 chart pair", () => {
    const d1TransitHouses = [3, 4, 10];
    const d9TransitHouses = [1, 9];
    const sharedViewBox = northChartViewBox(true, [...d1TransitHouses, ...d9TransitHouses]);

    expect(sharedViewBox).toEqual({ x: 0, y: 0, width: 576, height: 470, squareX: 88, squareY: 64 });
    expect(northChartViewBox(true, [...d1TransitHouses, ...d9TransitHouses])).toEqual(sharedViewBox);
    expect(northChartViewBox(false, [...d1TransitHouses, ...d9TransitHouses])).toEqual(NORTH_VIEWBOX_OFF);
  });

  it("adds transit gutters only on edges containing callouts", () => {
    expect(northChartViewBox(true, [3])).toEqual({
      x: 0,
      y: 0,
      width: 494,
      height: 412,
      squareX: 88,
      squareY: 6,
    });
    expect(northChartViewBox(true, [2])).toEqual({
      x: 0,
      y: 0,
      width: 412,
      height: 470,
      squareX: 6,
      squareY: 64,
    });
    expect(northChartViewBox(true)).toEqual(NORTH_VIEWBOX_OFF);
  });

  it("keeps dense side transit-label columns inside their expanded viewBox", () => {
    const leftViewBox = northChartViewBox(true, Array.from({ length: 7 }, () => 3));
    const rightViewBox = northChartViewBox(true, Array.from({ length: 7 }, () => 9));

    expect(leftViewBox).toMatchObject({ width: 550, height: 412, squareX: 144, squareY: 6 });
    expect(rightViewBox).toMatchObject({ width: 550, height: 412, squareX: 6, squareY: 6 });

    for (const [house, viewBox] of [[3, leftViewBox], [9, rightViewBox]] as const) {
      const layout = northTransitCalloutLayout(house, 7, viewBox);
      expect(layout).not.toBeNull();
      const bounds = (layout?.positions ?? []).map(({ x, y, textAnchor }) => ({
        left: textAnchor === "start" ? x : x - 64,
        right: textAnchor === "start" ? x + 64 : x,
        top: y - 7,
        bottom: y + 7,
      }));

      expect(bounds.every(({ left, right, top, bottom }) =>
        left >= viewBox.x
        && right <= viewBox.x + viewBox.width
        && top >= viewBox.y
        && bottom <= viewBox.y + viewBox.height,
      )).toBe(true);
      expect(bounds[0].right).toBeLessThan(bounds[1].left);
    }
  });

  it("translates callouts into the exact chart bounds of the shared viewBox", () => {
    const viewBox = northChartViewBox(true, [3]);
    const layout = northTransitCalloutLayout(3, 1, viewBox);

    expect(layout?.arrowTarget).toEqual([viewBox.squareX + 10, viewBox.squareY + 100]);
    expect(layout?.positions[0]?.x).toBe(viewBox.squareX - 8);
    expect((layout?.positions[0]?.x ?? Number.NEGATIVE_INFINITY) - 64).toBeGreaterThanOrEqual(viewBox.x);
  });

  it("keeps all sign labels inside their houses and at least 10 units from arrow targets", () => {
    for (const house of Array.from({ length: 12 }, (_, index) => index + 1)) {
      const signPosition = NORTH_SIGN_POSITIONS[house];
      const arrowTarget = NORTH_TRANSIT_ARROW_TARGETS[house];
      expect(pointInNorthHouse(house, signPosition), `house ${house} sign inside`).toBe(true);
      expect(northHouseEdgeClearance(house, signPosition), `house ${house} sign clearance`).toBeGreaterThanOrEqual(8);
      expect(pointInNorthHouse(house, arrowTarget), `house ${house} transit endpoint inside`).toBe(true);
      expect(distance(signPosition, arrowTarget), `house ${house} sign/arrow separation`).toBeGreaterThanOrEqual(10);
    }
  });

  it("separates outer-triangle sign labels from the Arudha label rows", () => {
    for (const house of [2, 6, 8, 12]) {
      const signY = NORTH_SIGN_POSITIONS[house][1];
      const arudhaY = NORTH_ARUDHA_POSITIONS[house][1];
      expect(Math.abs(signY - arudhaY), `house ${house} sign/Arudha spacing`).toBeGreaterThanOrEqual(17);
    }
  });

  it("keeps Arudha anchors inside their houses and central-diamond anchors clear of planet stacks", () => {
    const centralPlanetCenters: Record<number, readonly number[]> = {
      1: [200, 100],
      4: [100, 200],
      7: [200, 300],
      10: [300, 200],
    };

    for (const [houseText, position] of Object.entries(NORTH_ARUDHA_POSITIONS)) {
      const house = Number(houseText);
      expect(pointInNorthHouse(house, position), `house ${house} Arudha inside`).toBe(true);
      expect(northHouseEdgeClearance(house, position), `house ${house} Arudha clearance`).toBeGreaterThan(0);
      expect(northLabelFitsHouse(house, position, 18, 9, 1), `house ${house} Arudha label bounds`).toBe(true);
      if (house in centralPlanetCenters) {
        expect(distance(position, centralPlanetCenters[house]), `house ${house} Arudha/planet spacing`).toBeGreaterThanOrEqual(60);
      }
    }
  });

  it("keeps six natal planet anchors inside every house without routing natal bodies outward", () => {
    for (const house of Array.from({ length: 12 }, (_, index) => index + 1)) {
      const positions = northPlanetPositions(house, 6);
      expect(positions).toHaveLength(6);
      for (const [index, position] of positions.entries()) {
        expect(pointInNorthHouse(house, position), `house ${house}, natal planet ${index + 1}`).toBe(true);
        expect(northHouseEdgeClearance(house, position), `house ${house}, natal planet ${index + 1} clearance`).toBeGreaterThan(0);
      }
    }
  });

  it("uses one horizontal planet-stack anchor for every line in triangular houses", () => {
    for (const house of [2, 3, 5, 6, 8, 9, 11, 12]) {
      const positions = northPlanetPositions(house, 3);
      expect(new Set(positions.map(([x]) => x)).size, `house ${house} x anchors`).toBe(1);
      expect(new Set(positions.map(([, y]) => y)).size, `house ${house} line positions`).toBe(3);
    }
  });

  it("aligns side-triangle planet labels toward the chart edge without shrinking their text", () => {
    for (const house of [3, 5]) {
      expect(northPlanetTextAnchor(house)).toBe("start");
      expect(northPlanetPositions(house, 3)[0]?.[0]).toBe(8);
    }
    for (const house of [9, 11]) {
      expect(northPlanetTextAnchor(house)).toBe("end");
      expect(northPlanetPositions(house, 3)[0]?.[0]).toBe(NORTH_CHART_SIZE - 8);
    }
    for (const house of [1, 2, 4, 6, 7, 8, 10, 12]) {
      expect(northPlanetTextAnchor(house)).toBe("middle");
    }
  });

  it("gives all twelve houses fixed, non-overlapping transit zones for two to four planets", () => {
    const houses = Array.from({ length: 12 }, (_, index) => index + 1);
    const sharedViewBox = northChartViewBox(true, houses);
    const shiftX = sharedViewBox.squareX - 120;
    const shiftY = sharedViewBox.squareY - 90;
    const labelBounds: { house: number; left: number; right: number; top: number; bottom: number }[] = [];

    for (let firstIndex = 0; firstIndex < houses.length; firstIndex += 1) {
      const firstHouse = houses[firstIndex];
      const first = NORTH_TRANSIT_ZONE_BOUNDS[firstHouse];
      expect(first).toBeDefined();
      for (const secondHouse of houses.slice(firstIndex + 1)) {
        const second = NORTH_TRANSIT_ZONE_BOUNDS[secondHouse];
        const overlaps = first.x < second.x + second.width
          && first.x + first.width > second.x
          && first.y < second.y + second.height
          && first.y + first.height > second.y;
        expect(overlaps, `zones ${firstHouse} and ${secondHouse}`).toBe(false);
      }
    }

    for (const house of houses) {
      for (const count of [2, 3, 4]) {
        const layout = northTransitCalloutLayout(house, count, sharedViewBox);
        expect(layout, `house ${house} with ${count} transits`).not.toBeNull();
        expect(layout?.positions).toHaveLength(count);
        for (const position of layout?.positions ?? []) {
          expect(position.x).toBeGreaterThanOrEqual(NORTH_TRANSIT_ZONE_BOUNDS[house].x + shiftX);
          expect(position.x).toBeLessThanOrEqual(NORTH_TRANSIT_ZONE_BOUNDS[house].x + shiftX + NORTH_TRANSIT_ZONE_BOUNDS[house].width);
          expect(position.y).toBeGreaterThanOrEqual(NORTH_TRANSIT_ZONE_BOUNDS[house].y + shiftY);
          expect(position.y).toBeLessThanOrEqual(NORTH_TRANSIT_ZONE_BOUNDS[house].y + shiftY + NORTH_TRANSIT_ZONE_BOUNDS[house].height);
        }
        if (count === 4) {
          for (const position of layout?.positions ?? []) {
            const left = position.textAnchor === "start" ? position.x
              : position.textAnchor === "end" ? position.x - 64
                : position.x - 32;
            labelBounds.push({
              house,
              left,
              right: left + 64,
              top: position.y - 7,
              bottom: position.y + 7,
            });
          }
        }
      }
    }

    for (let firstIndex = 0; firstIndex < labelBounds.length; firstIndex += 1) {
      const first = labelBounds[firstIndex];
      for (const second of labelBounds.slice(firstIndex + 1)) {
        const overlaps = first.left < second.right
          && first.right > second.left
          && first.top < second.bottom
          && first.bottom > second.top;
        expect(overlaps, `four-transit labels in houses ${first.house} and ${second.house}`).toBe(false);
      }
    }
  });

  it("routes D9 transit positions by the selected varga and reference lagna", () => {
    const selectedVarga = 9;
    const transitLongitude = 5;
    const referenceLongitude = 0;
    const transitVargaSign = vargaSignOf(transitLongitude, selectedVarga);
    const referenceVargaSign = vargaSignOf(referenceLongitude, selectedVarga);
    const referenceHouse = 3;
    const chartAscendantSign = (referenceVargaSign + referenceHouse - 1) % 12;
    const transitHouse = ((transitVargaSign - chartAscendantSign + 12) % 12) + 1;
    const layout = northTransitCalloutLayout(transitHouse, 2);

    expect(transitVargaSign).not.toBe(vargaSignOf(transitLongitude, 1));
    expect(layout).not.toBeNull();
    expect(pointInNorthHouse(transitHouse, NORTH_TRANSIT_ARROW_TARGETS[transitHouse])).toBe(true);
  });

  it("keeps transit label boxes separated when each house has up to six bodies", () => {
    const houses = Array.from({ length: 12 }, (_, index) => index + 1);
    for (const count of [2, 3, 4, 5, 6]) {
      const bounds: { left: number; right: number; top: number; bottom: number; house: number }[] = [];
      for (const house of houses) {
        const layout = northTransitCalloutLayout(house, count);
        expect(layout, `house ${house} with ${count} transits`).not.toBeNull();
        for (const position of layout?.positions ?? []) {
          const left = position.textAnchor === "start" ? position.x
            : position.textAnchor === "end" ? position.x - 64
              : position.x - 32;
          bounds.push({ left, right: left + 64, top: position.y - 7, bottom: position.y + 7, house });
        }
      }

      for (let firstIndex = 0; firstIndex < bounds.length; firstIndex += 1) {
        const first = bounds[firstIndex];
        for (const second of bounds.slice(firstIndex + 1)) {
          const overlaps = first.left < second.right
            && first.right > second.left
            && first.top < second.bottom
            && first.bottom > second.top;
          expect(overlaps, `${count}-body labels in houses ${first.house} and ${second.house}`).toBe(false);
        }
      }
    }
  });

  it("pads and tightens 4–5 stacked outer-corner labels without border overlap", () => {
    for (const house of [2, 6, 8, 12]) {
      for (const count of [4, 5]) {
        const positions = northPlanetPositions(house, count);
        expect(positions).toHaveLength(count);
        for (let index = 0; index < positions.length - 1; index += 1) {
          expect(Math.abs(positions[index + 1][1] - positions[index][1])).toBeCloseTo(12.5);
        }
        for (const [x, y] of positions) {
          expect(pointInNorthHouse(house, [x, y - 10])).toBe(true);
          expect(northHouseEdgeClearance(house, [x, y - 10])).toBeGreaterThanOrEqual(3);
        }
        const first = positions[0][1];
        const last = positions[count - 1][1];
        expect(first).toBeGreaterThanOrEqual(10);
        expect(last).toBeLessThanOrEqual(390);
      }
    }
  });
});
