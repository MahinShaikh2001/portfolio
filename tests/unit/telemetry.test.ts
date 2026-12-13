import { describe, it, expect } from "vitest";
import { encodeFrame, fromNmea, luhnValid, parseFrame, toNmea, type Frame } from "@/lib/ml/telemetry";

const frame: Frame = {
  imei: "356938035643809",
  ts: 1767254400,
  lat: 51.50735,
  lon: -0.12776,
  speed: 54.2,
  rpm: 2210,
  coolant: 91,
  fuel: 62.44,
  vbat: 13.86,
  io: { ignition: true, engine: true, seatbelt: false, door: true },
};

describe("device frame", () => {
  it("round-trips NMEA coordinates", () => {
    expect(toNmea(51.5, true)).toBe("5130.0000N");
    expect(toNmea(-0.12776, false)).toMatch(/^00007\.\d{4}W$/);
    expect(fromNmea(toNmea(-33.8688, true))!).toBeCloseTo(-33.8688, 4);
  });
  it("validates IMEI with Luhn", () => {
    expect(luhnValid("356938035643809")).toBe(true);
    expect(luhnValid("356938035643808")).toBe(false);
  });
  it("encodes then parses with a valid checksum", () => {
    const s = encodeFrame(frame);
    expect(s).toMatch(/^\$DEV,IMEI=356938035643809,TS=20260101T080000Z,.*IO=0b1011\*[0-9A-F]{2}$/);
    const p = parseFrame(s);
    expect(p.checksumOk).toBe(true);
    expect(p.fields.find((f) => f.key === "IO")?.value).toBe("ignition:on engine:on seatbelt:off door:on");
    expect(p.fields.every((f) => f.ok)).toBe(true);
  });
  it("detects a corrupted frame", () => {
    const s = encodeFrame(frame).replace("SPD=054", "SPD=064");
    expect(parseFrame(s).checksumOk).toBe(false);
  });
});
