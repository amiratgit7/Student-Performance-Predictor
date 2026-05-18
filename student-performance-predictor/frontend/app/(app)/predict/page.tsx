"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  SlidersHorizontal,
  Lightbulb,
  Loader2,
  Gauge as GaugeIcon,
  Radar as RadarIcon,
  LineChart as LineIcon,
  BarChart3,
  AlertTriangle,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import type { GradingMode, PredictResult } from "@/lib/types";
import { saveLastResult } from "@/lib/lastResult";
import { useToast } from "@/lib/useToast";
import { Card, CardTitle } from "@/components/ui/Card";
import { Slider } from "@/components/ui/Slider";
import { Gauge } from "@/components/ui/Gauge";
import { ToastStack } from "@/components/ui/Toast";
import {
  CohortBar,
  RadarHabits,
  SweepChart,
} from "@/components/charts/ChartKit";
import { cn, gradeTone } from "@/lib/utils";

const DEFAULTS = {
  study_hours: 3.5,
  attendance_pct: 85,
  sleep_hours: 7,
  previous_marks: 72,
  assignment_completion_pct: 80,
  participation_score: 70,
  internet_hours: 2,
  extra_activities: 0,
};

export default function PredictPage() {
  const { user } = useAuth();
  const { toasts, push, dismiss } = useToast();
  const [v, setV] = useState({ ...DEFAULTS });
  const [mode, setMode] = useState<GradingMode>("absolute");
  const [classAvg, setClassAvg] = useState(60);
  const [classStd, setClassStd] = useState(12);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<PredictResult | null>(null);

  const upd = (k: keyof typeof v) => (val: number) =>
    setV((s) => ({ ...s, [k]: val }));

  async function run() {
    if (!user) return;
    setBusy(true);
    try {
      const result = await api.predict({
        user_id: user.id,
        ...v,
        grading_mode: mode,
        class_avg: mode === "relative" ? classAvg : null,
        class_std: classStd,
      });
      setRes(result);
      saveLastResult({
        result,
        inputs: v,
        mode,
        at: new Date().toISOString(),
      });
      push("success", "Prediction complete.");
    } catch (err) {
      push("error", err instanceof Error ? err.message : "Prediction failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Inputs */}
      <div className="lg:col-span-2">
        <Card>
          <CardTitle
            title="Your habits"
            subtitle="Adjust the sliders, then run the model"
            icon={<SlidersHorizontal size={18} />}
          />

          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-white/[0.04] p-1">
            {(["absolute", "relative"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className="relative rounded-lg py-2 text-xs font-semibold transition"
              >
                {mode === m && (
                  <motion.div
                    layoutId="grade-mode"
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-brand-600 to-accent-violet"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  />
                )}
                <span
                  className={cn(
                    "relative z-10 capitalize",
                    mode === m ? "text-white" : "text-slate-400",
                  )}
                >
                  {m} marking
                </span>
              </button>
            ))}
          </div>

          <AnimatePresence>
            {mode === "relative" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-5 space-y-4 overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.02] p-4"
              >
                <Slider
                  label="Class average (%)"
                  value={classAvg}
                  min={0}
                  max={100}
                  step={0.5}
                  unit="%"
                  accent="#22d3ee"
                  onChange={setClassAvg}
                />
                <Slider
                  label="Class spread σ"
                  value={classStd}
                  min={6}
                  max={20}
                  step={0.5}
                  accent="#22d3ee"
                  onChange={setClassStd}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-5">
            <Slider label="Study hours / day" value={v.study_hours} min={0} max={16} step={0.25} unit="h" onChange={upd("study_hours")} />
            <Slider label="Attendance" value={v.attendance_pct} min={0} max={100} step={1} unit="%" onChange={upd("attendance_pct")} />
            <Slider label="Sleep / night" value={v.sleep_hours} min={0} max={12} step={0.25} unit="h" onChange={upd("sleep_hours")} />
            <Slider label="Previous marks" value={v.previous_marks} min={0} max={100} step={1} unit="%" onChange={upd("previous_marks")} />
            <Slider label="Assignments done" value={v.assignment_completion_pct} min={0} max={100} step={1} unit="%" onChange={upd("assignment_completion_pct")} />
            <Slider label="Participation" value={v.participation_score} min={0} max={100} step={1} onChange={upd("participation_score")} />
            <Slider label="Internet / social (h)" value={v.internet_hours} min={0} max={12} step={0.25} unit="h" accent="#fb7185" onChange={upd("internet_hours")} />

            <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-4 py-3">
              <span className="text-sm font-medium text-slate-300">
                Extra study activities
              </span>
              <button
                onClick={() =>
                  setV((s) => ({
                    ...s,
                    extra_activities: s.extra_activities ? 0 : 1,
                  }))
                }
                className={cn(
                  "relative h-7 w-12 rounded-full transition-colors",
                  v.extra_activities
                    ? "bg-gradient-to-r from-brand-500 to-accent-violet"
                    : "bg-white/10",
                )}
              >
                <motion.span
                  layout
                  transition={{ type: "spring", stiffness: 500, damping: 32 }}
                  className={cn(
                    "absolute top-1 h-5 w-5 rounded-full bg-white shadow",
                    v.extra_activities ? "left-6" : "left-1",
                  )}
                />
              </button>
            </div>
          </div>

          <button
            onClick={run}
            disabled={busy}
            className="btn-primary mt-6 w-full"
          >
            {busy ? (
              <>
                <Loader2 size={17} className="animate-spin" /> Running model…
              </>
            ) : (
              <>
                <Sparkles size={16} /> Run Prediction
              </>
            )}
          </button>
        </Card>
      </div>

      {/* Results */}
      <div className="space-y-6 lg:col-span-3">
        <AnimatePresence mode="wait">
          {!res ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Card className="grid min-h-[420px] place-items-center text-center">
                <div className="flex flex-col items-center gap-4">
                  <motion.div
                    animate={{ y: [0, -10, 0] }}
                    transition={{ duration: 4, repeat: Infinity }}
                    className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-brand-500/30 to-accent-violet/20 text-brand-200 ring-1 ring-white/10"
                  >
                    <GaugeIcon size={34} />
                  </motion.div>
                  <div>
                    <p className="text-lg font-semibold text-white">
                      Ready when you are
                    </p>
                    <p className="mt-1 max-w-xs text-sm text-slate-400">
                      Set your habits on the left and run the model to see your
                      predicted marks, grade, and tailored insights.
                    </p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <Card>
                <div className="grid items-center gap-6 sm:grid-cols-2">
                  <div className="flex justify-center">
                    <Gauge value={res.predicted_marks} label="Predicted / 100" />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "grid h-16 w-16 place-items-center rounded-2xl bg-white/[0.05] text-3xl font-bold ring-1 ring-white/10",
                          gradeTone(res.grade),
                        )}
                      >
                        {res.grade}
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-wider text-slate-400">
                          {mode} grade
                        </p>
                        {res.pass_status && (
                          <p className="mt-1 text-lg font-semibold text-white">
                            {res.pass_status}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-slate-300">{res.tip}</p>
                    <div className="chip">{res.confidence_note}</div>
                  </div>
                </div>

                {res.warnings.length > 0 && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-accent-amber/30 bg-accent-amber/10 p-3 text-xs text-accent-amber">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    <div>
                      {res.warnings.map((w, i) => (
                        <p key={i}>{w}</p>
                      ))}
                    </div>
                  </div>
                )}
              </Card>

              <Card delay={0.05}>
                <CardTitle
                  title="Suggested improvements"
                  subtitle="Rule-based tips from your inputs"
                  icon={<Lightbulb size={18} />}
                />
                <div className="space-y-2.5">
                  {res.recommendations.map((r, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                      className="flex items-start gap-3 rounded-xl bg-white/[0.03] p-3"
                    >
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-500/25 text-[10px] font-bold text-brand-200">
                        {i + 1}
                      </span>
                      <p className="text-sm text-slate-300">{r}</p>
                    </motion.div>
                  ))}
                </div>
              </Card>

              <div className="grid gap-6 sm:grid-cols-2">
                <Card delay={0.1}>
                  <CardTitle
                    title="You vs cohort"
                    icon={<BarChart3 size={18} />}
                  />
                  <CohortBar
                    you={res.predicted_marks}
                    cohort={res.cohort_mean}
                  />
                </Card>
                <Card delay={0.15}>
                  <CardTitle
                    title="Habit profile"
                    icon={<RadarIcon size={18} />}
                  />
                  <RadarHabits values={v} />
                </Card>
              </div>

              <Card delay={0.2}>
                <CardTitle
                  title="Study-hours sensitivity"
                  subtitle="How predicted marks shift as study time changes"
                  icon={<LineIcon size={18} />}
                />
                <SweepChart data={res.sweep} current={v.study_hours} />
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ToastStack toasts={toasts} dismiss={dismiss} />
    </div>
  );
}
