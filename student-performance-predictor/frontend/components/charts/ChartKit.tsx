"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CohortPoint, HistoryRow, SweepPoint } from "@/lib/types";
import { formatDate, prettyFeature } from "@/lib/utils";

const AXIS = { stroke: "#64748b", fontSize: 11 };
const GRID = "rgba(255,255,255,0.06)";

function TipBox({
  active,
  payload,
  label,
  unit = "",
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string | number;
  unit?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass !rounded-xl border-white/15 px-3 py-2 text-xs">
      {label !== undefined && (
        <p className="mb-1 font-semibold text-white">{label}</p>
      )}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}:{" "}
          <span className="font-semibold text-white">
            {typeof p.value === "number" ? p.value.toFixed(1) : p.value}
            {unit}
          </span>
        </p>
      ))}
    </div>
  );
}

export function TrendChart({ data }: { data: HistoryRow[] }) {
  const series = [...data]
    .reverse()
    .map((d, i) => ({
      i: i + 1,
      marks: Number(d.predicted_marks.toFixed(1)),
      when: formatDate(d.created_at),
    }));
  if (!series.length)
    return <Empty msg="Run predictions to build your trend." />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={series} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="when" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip content={<TipBox unit=" / 100" />} />
        <Area
          type="monotone"
          dataKey="marks"
          name="Predicted"
          stroke="#818cf8"
          strokeWidth={2.5}
          fill="url(#trendFill)"
          dot={{ r: 3, fill: "#a5b4fc" }}
          activeDot={{ r: 5 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function SweepChart({
  data,
  current,
}: {
  data: SweepPoint[];
  current: number;
}) {
  const series = data.map((d) => ({
    study: Number(d.study_hours.toFixed(2)),
    marks: Number(d.predicted_marks.toFixed(1)),
  }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={series} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
        <defs>
          <linearGradient id="sweepGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#a855f7" />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey="study"
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          label={{
            value: "Study hours / day",
            position: "insideBottom",
            offset: -2,
            fill: "#64748b",
            fontSize: 11,
          }}
        />
        <YAxis domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip content={<TipBox unit=" marks" />} />
        <Line
          type="monotone"
          dataKey="marks"
          name="Predicted"
          stroke="url(#sweepGrad)"
          strokeWidth={3}
          dot={false}
          activeDot={{ r: 5, fill: "#a855f7" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function RadarHabits({
  values,
}: {
  values: Record<string, number>;
}) {
  const data = [
    { k: "Study", v: (values.study_hours / 16) * 100 },
    { k: "Attendance", v: values.attendance_pct },
    { k: "Sleep", v: (values.sleep_hours / 12) * 100 },
    { k: "Prev marks", v: values.previous_marks },
    { k: "Assignments", v: values.assignment_completion_pct },
    { k: "Participation", v: values.participation_score },
  ];
  return (
    <ResponsiveContainer width="100%" height={280}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="rgba(255,255,255,0.1)" />
        <PolarAngleAxis dataKey="k" tick={{ fill: "#94a3b8", fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Radar
          name="Profile"
          dataKey="v"
          stroke="#818cf8"
          fill="#6366f1"
          fillOpacity={0.38}
          strokeWidth={2}
        />
        <Tooltip content={<TipBox unit="%" />} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function CohortBar({
  you,
  cohort,
}: {
  you: number;
  cohort: number;
}) {
  const data = [
    { name: "You", v: Number(you.toFixed(1)), c: "#6366f1" },
    { name: "Cohort avg", v: Number(cohort.toFixed(1)), c: "#22d3ee" },
  ];
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} />
        <YAxis domain={[0, 100]} tick={AXIS} tickLine={false} axisLine={false} />
        <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<TipBox unit=" / 100" />} />
        <Bar dataKey="v" name="Marks" radius={[8, 8, 0, 0]} barSize={64}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.c} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ImportanceBar({
  items,
}: {
  items: { feature: string; importance: number }[];
}) {
  const data = [...items]
    .sort((a, b) => b.importance - a.importance)
    .map((d) => ({
      name: prettyFeature(d.feature),
      v: Number((d.importance * 100).toFixed(1)),
    }));
  return (
    <ResponsiveContainer width="100%" height={Math.max(260, data.length * 42)}>
      <BarChart
        layout="vertical"
        data={data}
        margin={{ top: 6, right: 24, left: 30, bottom: 6 }}
      >
        <defs>
          <linearGradient id="impGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} horizontal={false} />
        <XAxis type="number" tick={AXIS} tickLine={false} axisLine={false} unit="%" />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ fill: "#cbd5e1", fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          width={96}
        />
        <Tooltip cursor={{ fill: "rgba(255,255,255,0.04)" }} content={<TipBox unit="%" />} />
        <Bar dataKey="v" name="Importance" radius={[0, 8, 8, 0]} fill="url(#impGrad)" barSize={20} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CohortScatter({ points }: { points: CohortPoint[] }) {
  const data = points.map((p) => ({
    x: Number(p.attendance_pct.toFixed(1)),
    y: Number(p.final_marks.toFixed(1)),
  }));
  if (!data.length) return <Empty msg="No cohort sample available." />;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <ScatterChart margin={{ top: 10, right: 16, left: -12, bottom: 6 }}>
        <CartesianGrid stroke={GRID} />
        <XAxis
          type="number"
          dataKey="x"
          name="Attendance"
          unit="%"
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          domain={[0, 100]}
        />
        <YAxis
          type="number"
          dataKey="y"
          name="Final marks"
          tick={AXIS}
          tickLine={false}
          axisLine={false}
          domain={[0, 100]}
        />
        <Tooltip cursor={{ strokeDasharray: "3 3" }} content={<TipBox />} />
        <Scatter data={data} fill="#818cf8" fillOpacity={0.55} />
      </ScatterChart>
    </ResponsiveContainer>
  );
}

function Empty({ msg }: { msg: string }) {
  return (
    <div className="grid h-[220px] place-items-center rounded-xl border border-dashed border-white/10 text-sm text-slate-500">
      {msg}
    </div>
  );
}
