import { describe, expect, it } from "vitest";
import { calibratedLitres } from "@/lib/ml/fuel-calibration";
import { shortestRoute } from "@/lib/ml/shortest-route";
import { scanWalls } from "@/lib/ml/wall-scan";
import { DEFAULT_RADIO, estimatePosition, rssi } from "@/lib/ml/signal";

describe("fuel sensor calibration", () => {
  const points = [{ reading: 0, litres: 0 }, { reading: 40, litres: 16 }, { reading: 100, litres: 80 }];

  it("interpolates between measured points and clamps beyond them", () => {
    expect(calibratedLitres(70, points)).toBe(48);
    expect(calibratedLitres(-1, points)).toBe(0);
    expect(calibratedLitres(101, points)).toBe(80);
  });
});

describe("route weight selection", () => {
  const roads = [
    { id: "ab", a: "A", b: "B", km: 1, minutes: 10 },
    { id: "bc", a: "B", b: "C", km: 1, minutes: 10 },
    { id: "ac", a: "A", b: "C", km: 4, minutes: 8 },
  ];

  it("finds different paths for distance and time", () => {
    expect(shortestRoute(roads, "A", "C", "km")?.path).toEqual(["A", "B", "C"]);
    expect(shortestRoute(roads, "A", "C", "minutes")?.path).toEqual(["A", "C"]);
    expect(shortestRoute([roads[0]], "A", "C", "km")).toBeNull();
    expect(shortestRoute(roads, "A", "A", "km")?.km).toBe(0);
  });
});

describe("synthetic wall scan", () => {
  it("finds both wall orientations and drops short runs at a higher minimum", () => {
    const walls = scanWalls(105, 10);
    expect(walls.some((wall) => wall.w > wall.h)).toBe(true);
    expect(walls.some((wall) => wall.h > wall.w)).toBe(true);
    expect(scanWalls(105, 45).length).toBeLessThan(walls.length);
    expect(scanWalls(10, 10)).toEqual([]);
  });
});

describe("indoor position estimation", () => {
  it("recovers a grid point from three noiseless signal readings", () => {
    const actual = { x: 4.125, y: 2.625 };
    const anchors = [{ x: 1, y: 1 }, { x: 8, y: 1 }, { x: 6, y: 5 }];
    const measurements = anchors.map((router) => ({ router, power: rssi(router, actual, []) }));
    expect(estimatePosition(10, 6, measurements, [], DEFAULT_RADIO)).toEqual(actual);
  });
});
