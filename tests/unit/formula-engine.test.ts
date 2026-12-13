import { describe, it, expect } from "vitest";
import { argError, buildReport, detectType, formatDuration, haversineKm, linearRegression, OPS, parseDuration, pearson, runFormula, type Column } from "@/lib/ml/formula-engine";
import { DATASETS } from "@/lib/ml/analytics-data";

describe("type detection", () => {
  it("detects each type", () => {
    expect(detectType(["01:23:10", "00:05:00", "12:00:59"]).type).toBe("duration");
    expect(detectType(["51.5, -0.12", "48.85,2.35"]).type).toBe("geo");
    expect(detectType(["yes", "no", "Yes"]).type).toBe("boolean");
    expect(detectType(["1", "2.5", "-3"]).type).toBe("numeric");
    expect(detectType(["alpha", "beta", "1"]).type).toBe("string");
  });
  it("tolerates a few dirty values but not many", () => {
    const ten = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "n/a"];
    expect(detectType(ten).type).toBe("numeric");
    expect(detectType([...ten.slice(0, 8), "x", "y"]).type).toBe("string");
  });
  it("rejects out-of-range coordinates", () => {
    expect(detectType(["95.0, 10.0", "91.2, 3.1"]).type).toBe("string");
  });
  it("types every synthetic dataset column sensibly", () => {
    const trips = DATASETS.find((d) => d.id === "trips")!;
    const types = trips.columns.map((_, i) => detectType(trips.rows.map((r) => r[i])).type);
    expect(types).toEqual(["string", "string", "duration", "numeric", "numeric", "boolean"]);
    const gps = DATASETS.find((d) => d.id === "gps")!;
    expect(gps.columns.map((_, i) => detectType(gps.rows.map((r) => r[i])).type)).toEqual(["string", "geo", "numeric", "numeric", "boolean"]);
  });
});

describe("operations", () => {
  it("parses and formats durations", () => {
    expect(parseDuration("01:23:10")).toBe(4990);
    expect(parseDuration("1:61:00")).toBeNull();
    expect(formatDuration(4990)).toBe("01:23:10");
  });
  it("haversine London → Paris ≈ 343.5 km", () => {
    expect(haversineKm({ lat: 51.5074, lon: -0.1278 }, { lat: 48.8566, lon: 2.3522 })).toBeCloseTo(343.5, 0);
  });
  it("linear regression recovers an exact line", () => {
    const x = [1, 2, 3, 4, 5];
    const r = linearRegression(x, x.map((v) => 3 * v - 2));
    expect(r.slope).toBeCloseTo(3);
    expect(r.intercept).toBeCloseTo(-2);
    expect(r.r2).toBeCloseTo(1);
    expect(pearson(x, [5, 4, 3, 2, 1])).toBeCloseTo(-1);
  });
  it("runs typed formulas and rejects invalid inputs", () => {
    const cols: Column[] = [
      { name: "d", type: "duration", values: ["00:10:00", "00:20:00", "01:00:00"] },
      { name: "n", type: "numeric", values: ["1", "2", "9"] },
      { name: "g", type: "geo", values: ["0, 0", "0, 1"] },
    ];
    expect(runFormula({ id: "f", op: "duration_sum", inputs: { x: "d" }, params: {} }, cols).display).toBe("01:30:00");
    expect(runFormula({ id: "f", op: "median", inputs: { x: "n" }, params: {} }, cols).values.median).toBe(2);
    expect(runFormula({ id: "f", op: "haversine_total", inputs: { x: "g" }, params: {} }, cols).values.km).toBeCloseTo(111.19, 1);
    expect(() => runFormula({ id: "f", op: "sum", inputs: { x: "g" }, params: {} }, cols)).toThrow(/needs numeric/);
    const sum = OPS.find((o) => o.id === "sum")!;
    expect(argError(sum.args[0], "geo")).toMatch(/column is geo/);
    expect(argError(sum.args[0], "numeric")).toBeNull();
  });
  it("min–max normalisation and z-score outliers", () => {
    const cols: Column[] = [{ name: "n", type: "numeric", values: ["0", "5", "10", "1", "2", "1", "0", "2", "1", "40"] }];
    const nm = runFormula({ id: "f", op: "minmax_normalise", inputs: { x: "n" }, params: {} }, cols);
    expect(nm.series?.[0]).toBe(0);
    expect(nm.series?.[9]).toBe(1);
    const z = runFormula({ id: "f", op: "zscore_outliers", inputs: { x: "n" }, params: { threshold: 2 } }, cols);
    expect(z.flagged).toEqual([9]);
  });
  it("builds a report definition", () => {
    const r = buildReport("trips", [{ name: "n", type: "numeric", values: [] }], [{ id: "f1", op: "sum", inputs: { x: "n" }, params: {} }]);
    expect(r).toEqual({ version: 1, dataset: "trips", fields: [{ name: "n", type: "numeric" }], formulas: [{ id: "f1", op: "sum", inputs: { x: "n" } }] });
  });
});
