"use client";

import type { CSSProperties } from "react";

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
  accent?: string;
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  unit = "",
  onChange,
  accent = "#6366f1",
}: SliderProps) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label className="text-sm font-medium text-slate-300">{label}</label>
        <span className="rounded-lg bg-white/[0.06] px-2.5 py-1 text-xs font-semibold tabular-nums text-white">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        style={
          {
            "--fill": `${fill}%`,
            "--track-fill": accent,
          } as CSSProperties
        }
      />
    </div>
  );
}
