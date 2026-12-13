/**
 * A synthetic telematics device frame, loosely modelled on NMEA-style ASCII
 * sentences: comma-separated KEY=VALUE pairs, lat/lon as ddmm.mmmm + hemisphere,
 * an IO bitmask and an XOR checksum. Encoder and parser are both real code.
 */

export type Frame = {
  imei: string;
  ts: number; // unix seconds
  lat: number;
  lon: number;
  speed: number; // km/h
  rpm: number;
  coolant: number; // °C
  fuel: number; // %
  vbat: number; // V
  io: { ignition: boolean; engine: boolean; seatbelt: boolean; door: boolean };
};

export const IO_BITS = ["ignition", "engine", "seatbelt", "door"] as const;

export function checksum(body: string): string {
  let c = 0;
  for (let i = 0; i < body.length; i++) c ^= body.charCodeAt(i);
  return c.toString(16).toUpperCase().padStart(2, "0");
}

/** Decimal degrees → NMEA ddmm.mmmm (lat) / dddmm.mmmm (lon) with hemisphere. */
export function toNmea(deg: number, isLat: boolean): string {
  const hemi = isLat ? (deg >= 0 ? "N" : "S") : deg >= 0 ? "E" : "W";
  const a = Math.abs(deg);
  let d = Math.floor(a);
  let m = (a - d) * 60;
  if (Number(m.toFixed(4)) >= 60) {
    d += 1;
    m = 0;
  }
  return `${String(d).padStart(isLat ? 2 : 3, "0")}${m.toFixed(4).padStart(7, "0")}${hemi}`;
}

export function fromNmea(s: string): number | null {
  const m = /^(\d{2,3})(\d{2}\.\d+)([NSEW])$/.exec(s);
  if (!m) return null;
  const v = Number(m[1]) + Number(m[2]) / 60;
  return m[3] === "S" || m[3] === "W" ? -v : v;
}

function fmtTs(ts: number): string {
  return new Date(ts * 1000).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function encodeFrame(f: Frame): string {
  const io = IO_BITS.map((b) => (f.io[b] ? 1 : 0))
    .reverse()
    .join("");
  const body = [
    "DEV",
    `IMEI=${f.imei}`,
    `TS=${fmtTs(f.ts)}`,
    `LAT=${toNmea(f.lat, true)}`,
    `LON=${toNmea(f.lon, false)}`,
    `SPD=${String(Math.round(f.speed)).padStart(3, "0")}`,
    `RPM=${Math.round(f.rpm)}`,
    `CLT=${String(Math.round(f.coolant)).padStart(3, "0")}`,
    `FUEL=${f.fuel.toFixed(1)}`,
    `VBAT=${f.vbat.toFixed(1)}`,
    `IO=0b${io}`,
  ].join(",");
  return `$${body}*${checksum(body)}`;
}

export type ParsedField = { key: string; raw: string; value: string; ok: boolean };
export type ParsedFrame = { checksumOk: boolean; expected: string; received: string; fields: ParsedField[] };

/** Luhn check, as used by IMEI numbers. */
export function luhnValid(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export function parseFrame(s: string): ParsedFrame {
  const m = /^\$(.*)\*([0-9A-F]{2})$/.exec(s.trim());
  if (!m) return { checksumOk: false, expected: "", received: "", fields: [{ key: "frame", raw: s, value: "not a $…*CS sentence", ok: false }] };
  const [, body, received] = m;
  const expected = checksum(body);
  const parts = body.split(",");
  const fields: ParsedField[] = [{ key: "type", raw: parts[0], value: parts[0] === "DEV" ? "device report" : "unknown", ok: parts[0] === "DEV" }];
  for (const p of parts.slice(1)) {
    const eq = p.indexOf("=");
    const key = p.slice(0, eq);
    const raw = p.slice(eq + 1);
    let value = raw;
    let ok = true;
    switch (key) {
      case "IMEI":
        ok = raw.length === 15 && luhnValid(raw);
        value = ok ? "15 digits, Luhn valid" : "invalid IMEI";
        break;
      case "TS": {
        const t = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(raw);
        ok = !!t;
        value = t ? `${t[1]}-${t[2]}-${t[3]} ${t[4]}:${t[5]}:${t[6]} UTC` : "bad timestamp";
        break;
      }
      case "LAT":
      case "LON": {
        const v = fromNmea(raw);
        ok = v !== null;
        value = v === null ? "bad coordinate" : `${v.toFixed(6)}°`;
        break;
      }
      case "SPD":
        value = `${Number(raw)} km/h`;
        break;
      case "RPM":
        value = `${Number(raw)} rpm`;
        break;
      case "CLT":
        value = `${Number(raw)} °C`;
        break;
      case "FUEL":
        value = `${Number(raw)} %`;
        break;
      case "VBAT":
        value = `${Number(raw)} V`;
        break;
      case "IO": {
        const bits = raw.replace(/^0b/, "");
        ok = /^[01]{4}$/.test(bits);
        value = ok
          ? IO_BITS.map((b, i) => `${b}:${bits[bits.length - 1 - i] === "1" ? "on" : "off"}`).join(" ")
          : "bad IO mask";
        break;
      }
      default:
        value = "unknown key";
        ok = false;
    }
    fields.push({ key, raw, value, ok });
  }
  return { checksumOk: expected === received, expected, received, fields };
}
