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
  northPlanetPositions,
  northTransitCalloutLayout,
  pointInNorthHouse,
} from "./north-chart-layout";

const distance = (first: readonly number[], second: readonly number[]) =>
  Math.hypot(first[0] - second[0], first[1] - second[1]);

describe("North Indian chart geometry", () => {
  it("uses shared tight and transit viewBox presets for D1 and every varga", () => {
    expect(northChartViewBox(false)).toEqual(NORTH_VIEWBOX_OFF);
    expect(northChartViewBox(true)).toEqual(NORTH_VIEWBOX_TRANSIT);
    expect(NORTH_VIEWBOX_OFF).toMatchObject({ width: 420, height: 420, squareX: 10, squareY: 10 });
    expect(NORTH_VIEWBOX_TRANSIT).toMatchObject({ width: 640, height: 580, squareX: 120, squareY: 90 });
    expect(NORTH_VIEWBOX_OFF.width - 20).toBe(NORTH_CHART_SIZE);
    expect(NORTH_VIEWBOX_TRANSIT.width - 240).toBe(NORTH_CHART_SIZE);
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

  it("gives all twelve houses fixed, non-overlapping transit zones for two to four planets", () => {
    const houses = Array.from({ length: 12 }, (_, index) => index + 1);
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
        const layout = northTransitCalloutLayout(house, count);
        expect(layout, `house ${house} with ${count} transits`).not.toBeNull();
        expect(layout?.positions).toHaveLength(count);
        for (const position of layout?.positions ?? []) {
          expect(position.x).toBeGreaterThanOrEqual(NORTH_TRANSIT_ZONE_BOUNDS[house].x);
          expect(position.x).toBeLessThanOrEqual(NORTH_TRANSIT_ZONE_BOUNDS[house].x + NORTH_TRANSIT_ZONE_BOUNDS[house].width);
          expect(position.y).toBeGreaterThanOrEqual(NORTH_TRANSIT_ZONE_BOUNDS[house].y);
          expect(position.y).toBeLessThanOrEqual(NORTH_TRANSIT_ZONE_BOUNDS[house].y + NORTH_TRANSIT_ZONE_BOUNDS[house].height);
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
});
