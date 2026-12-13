/**
 * Synthetic datasets for the analytics builder. All values are strings, as
 * they would arrive from a CSV export — type detection has to work them out.
 */
import { formatDuration } from "./formula-engine";
import { gaussian, mulberry32 } from "./prng";

export type Dataset = { id: string; label: string; description: string; columns: string[]; rows: string[][] };

function trips(): Dataset {
  const r = mulberry32(101);
  const drivers = ["A. Rahman", "J. Ortiz", "K. Mensah", "L. Novak", "S. Iyer"];
  const rows: string[][] = [];
  for (let i = 0; i < 24; i++) {
    const km = Math.max(2, 8 + r() * 60);
    const speed = 28 + r() * 40;
    let sec = (km / speed) * 3600 + gaussian(r) * 120;
    if (i === 17) sec *= 2.6; // a long stop-start trip: an outlier
    const fuel = km * (0.085 + r() * 0.03) + (i === 9 ? 6 : 0);
    rows.push([
      `T-${String(1040 + i)}`,
      drivers[i % drivers.length],
      formatDuration(Math.max(300, sec)),
      km.toFixed(1),
      fuel.toFixed(2),
      r() < 0.25 ? "yes" : "no",
    ]);
  }
  return {
    id: "trips",
    label: "Trips",
    description: "24 fleet trips: duration as HH:MM:SS, distance, fuel used, harsh-braking flag.",
    columns: ["trip_id", "driver", "duration", "distance_km", "fuel_l", "harsh_braking"],
    rows,
  };
}

function gpsTrace(): Dataset {
  const r = mulberry32(202);
  let lat = 51.4975;
  let lon = -0.1357;
  let heading = 0.6;
  const rows: string[][] = [];
  for (let i = 0; i < 30; i++) {
    const moving = !(i >= 12 && i <= 15);
    const speed = moving ? 22 + r() * 30 : 0;
    // one-minute samples: speed km/h → km per minute
    const d = speed / 60;
    heading += gaussian(r) * 0.25;
    lat += (d / 111.2) * Math.cos(heading);
    lon += (d / (111.2 * Math.cos((lat * Math.PI) / 180))) * Math.sin(heading);
    const mm = String(i % 60).padStart(2, "0");
    rows.push([
      `08:${mm}`,
      `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
      speed.toFixed(1),
      (88 + (moving ? 4 : 1) + gaussian(r) * 1.2 + (i === 22 ? 14 : 0)).toFixed(1),
      moving ? "on" : i === 13 ? "off" : "on",
    ]);
  }
  return {
    id: "gps",
    label: "GPS trace",
    description: "30 one-minute samples: “lat, lon” pairs, speed, coolant temperature and ignition.",
    columns: ["time", "position", "speed_kmh", "coolant_c", "ignition"],
    rows,
  };
}

function maintenance(): Dataset {
  const r = mulberry32(303);
  const rows: string[][] = [];
  const kinds = ["brakes", "tyres", "service", "battery", "coolant leak", "sensor"];
  for (let i = 0; i < 18; i++) {
    const odo = 20000 + i * 9000 + r() * 6000;
    const downtime = 1800 + odo * 0.02 + r() * 5400;
    const cost = 80 + downtime * 0.04 + gaussian(r) * 40 + (i === 11 ? 900 : 0);
    rows.push([
      `VAN-${String(10 + (i % 6)).padStart(2, "0")}`,
      kinds[Math.floor(r() * kinds.length)],
      Math.round(odo).toString(),
      formatDuration(downtime),
      cost.toFixed(2),
      odo < 100000 ? "true" : "false",
    ]);
  }
  return {
    id: "maintenance",
    label: "Maintenance",
    description: "18 workshop jobs: odometer, downtime as HH:MM:SS, cost and warranty status.",
    columns: ["vehicle", "job", "odometer_km", "downtime", "cost_gbp", "under_warranty"],
    rows,
  };
}

export const DATASETS: Dataset[] = [trips(), gpsTrace(), maintenance()];
