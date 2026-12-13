"use client";

import { useState } from "react";
import { Segmented, Slider, Stat } from "@/components/ui/controls";
import { calibratedLitres, type CalibrationPoint } from "@/lib/ml/fuel-calibration";

const tables = {
  straight: [{ reading: 0, litres: 0 }, { reading: 25, litres: 30 }, { reading: 50, litres: 60 }, { reading: 75, litres: 90 }, { reading: 100, litres: 120 }],
  shaped: [{ reading: 0, litres: 0 }, { reading: 25, litres: 15 }, { reading: 50, litres: 46 }, { reading: 75, litres: 88 }, { reading: 100, litres: 120 }],
} satisfies Record<string, CalibrationPoint[]>;
const x = (reading: number) => 42 + 3.9 * reading;
const y = (litres: number) => 230 - 1.7 * litres;

export default function FuelCalibration() {
  const [tank, setTank] = useState<keyof typeof tables>("shaped");
  const [reading, setReading] = useState(50);
  const points = tables[tank];
  const volume = calibratedLitres(reading, points);
  const linear = reading * 1.2;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <figure className="live-chart">
        <svg viewBox="0 0 462 270" role="img" aria-label={`Calibration curve. A ${reading}% sensor reading maps to ${volume.toFixed(1)} litres.`}>
          {[0, 30, 60, 90, 120].map((value) => (
            <g key={value}><line x1={42} x2={432} y1={y(value)} y2={y(value)} stroke="var(--rule-strong)" /><text x={32} y={y(value) + 4} textAnchor="end" fill="var(--ink-2)" fontSize={11}>{value}</text></g>
          ))}
          <line x1={42} x2={432} y1={y(0)} y2={y(120)} stroke="var(--ink-2)" strokeDasharray="5 6" />
          <polyline key={tank} className="lab-trace-path" pathLength="1" points={points.map((p) => `${x(p.reading)},${y(p.litres)}`).join(" ")} fill="none" stroke="var(--signal)" strokeWidth={3} />
          {points.map((p) => <circle key={p.reading} cx={x(p.reading)} cy={y(p.litres)} r={4} fill="var(--signal)" />)}
          <line x1={x(reading)} x2={x(reading)} y1={y(0)} y2={y(volume)} stroke="var(--signal)" strokeDasharray="3 4" />
          <circle cx={x(reading)} cy={y(volume)} r={7} fill="var(--bg)" stroke="var(--signal)" strokeWidth={3} />
          <text x={42} y={16} fill="var(--ink-2)" fontSize={11}>Volume · L</text>
          <text x={237} y={256} textAnchor="middle" fill="var(--ink-2)" fontSize={11}>Sensor reading · 0–100%</text>
        </svg>
        <figcaption className="text-sm text-ink-2">Solid line shows the calibration table. Dashed line shows a straight-line estimate.</figcaption>
      </figure>
      <div className="grid content-start gap-5">
        <Segmented label="Synthetic tank" value={tank} onChange={setTank} options={[{ value: "shaped", label: "Shaped tank" }, { value: "straight", label: "Straight tank" }]} />
        <Slider label="Sensor reading" value={reading} min={0} max={100} onChange={setReading} format={(value) => `${value}%`} />
        <div role="status" className="grid grid-cols-2 gap-4 rounded-lg border border-rule bg-bg-2 p-4">
          <Stat label="Calibrated volume" value={`${volume.toFixed(1)} L`} />
          <Stat label="Straight estimate" value={`${linear.toFixed(1)} L`} />
        </div>
        <p className="text-sm text-ink-2">Calibration tables record volume at known sensor readings. The demo interpolates between adjacent entries using fictional values.</p>
      </div>
    </div>
  );
}
