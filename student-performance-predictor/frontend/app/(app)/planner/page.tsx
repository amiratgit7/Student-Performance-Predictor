"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Target,
  Loader2,
  BookOpen,
  CalendarCheck,
  ClipboardCheck,
  Cpu,
  Rocket,
} from "lucide-react";
import { api } from "@/lib/api";
import type { PlannerResult } from "@/lib/types";
import { loadLastResult } from "@/lib/lastResult";
import { useToast } from "@/lib/useToast";
import { Card, CardTitle } from "@/components/ui/Card";
import { Slider } from "@/components/ui/Slider";
import { ToastStack } from "@/components/ui/Toast";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { RichText } from "@/components/ui/RichText";

export default function PlannerPage() {
  const { toasts, push, dismiss } = useToast();
  const [target, setTarget] = useState(85);
  const [fixed, setFixed] = useState({
    sleep_hours: 7,
    previous_marks: 72,
    participation_score: 70,
    internet_hours: 2,
    extra_activities: 0,
  });
  const [seed, setSeed] = useState(true);
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState<PlannerResult | null>(null);

  const upd = (k: keyof typeof fixed) => (val: number) =>
    setFixed((s) => ({ ...s, [k]: val }));

  async function compute() {
    setBusy(true);
    try {
      const li = seed ? loadLastResult()?.inputs : undefined;
      const result = await api.planner({
        target_marks: target,
        ...fixed,
        initial_study: li?.study_hours ?? 4,
        initial_attend: li?.attendance_pct ?? 85,
        initial_assign: li?.assignment_completion_pct ?? 80,
      });
      setPlan(result);
      push("success", "Plan generated.");
    } catch (err) {
      push("error", err instanceof Error ? err.message : "Planner failed");
    } finally {
      setBusy(false);
    }
  }

  const levers = plan
    ? [
        {
          icon: BookOpen,
          label: "Study time",
          value: plan.study_hours,
          unit: " h/day",
          accent: "from-brand-500/25 to-accent-violet/15",
          text: plan.lines.study,
        },
        {
          icon: CalendarCheck,
          label: "Attendance",
          value: plan.attendance_pct,
          unit: "%",
          accent: "from-accent-cyan/25 to-brand-500/15",
          text: plan.lines.attendance,
        },
        {
          icon: ClipboardCheck,
          label: "Assignments",
          value: plan.assignment_completion_pct,
          unit: "%",
          accent: "from-accent-emerald/25 to-accent-cyan/15",
          text: plan.lines.assignments,
        },
      ]
    : [];

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <Card>
          <CardTitle
            title="Set your target"
            subtitle="The SciPy optimizer searches the real model"
            icon={<Target size={18} />}
          />

          <div className="mb-6 rounded-2xl bg-gradient-to-br from-brand-600/20 to-accent-violet/10 p-5 ring-1 ring-white/10">
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Desired marks
            </p>
            <p className="my-2 text-5xl font-bold gradient-text">
              {target.toFixed(0)}
            </p>
            <Slider
              label=""
              value={target}
              min={0}
              max={100}
              step={1}
              onChange={setTarget}
            />
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Hold these fixed
          </p>
          <div className="space-y-5">
            <Slider label="Sleep / night" value={fixed.sleep_hours} min={4} max={12} step={0.25} unit="h" onChange={upd("sleep_hours")} />
            <Slider label="Previous marks" value={fixed.previous_marks} min={40} max={100} step={1} unit="%" onChange={upd("previous_marks")} />
            <Slider label="Participation" value={fixed.participation_score} min={0} max={100} step={1} onChange={upd("participation_score")} />
            <Slider label="Internet / social (h)" value={fixed.internet_hours} min={0} max={12} step={0.25} unit="h" accent="#fb7185" onChange={upd("internet_hours")} />

            <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-4 py-3">
              <span className="text-sm font-medium text-slate-300">
                Extra activities
              </span>
              <button
                onClick={() =>
                  setFixed((s) => ({
                    ...s,
                    extra_activities: s.extra_activities ? 0 : 1,
                  }))
                }
                className={`relative h-7 w-12 rounded-full transition-colors ${
                  fixed.extra_activities
                    ? "bg-gradient-to-r from-brand-500 to-accent-violet"
                    : "bg-white/10"
                }`}
              >
                <motion.span
                  layout
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white ${
                    fixed.extra_activities ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={seed}
                onChange={(e) => setSeed(e.target.checked)}
                className="h-4 w-4 accent-brand-500"
              />
              Seed optimizer from last prediction
            </label>
          </div>

          <button
            onClick={compute}
            disabled={busy}
            className="btn-primary mt-6 w-full"
          >
            {busy ? (
              <>
                <Loader2 size={17} className="animate-spin" /> Optimizing…
              </>
            ) : (
              <>
                <Rocket size={16} /> Compute Plan
              </>
            )}
          </button>
        </Card>
      </div>

      <div className="lg:col-span-3">
        <AnimatePresence mode="wait">
          {!plan ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Card className="grid min-h-[420px] place-items-center text-center">
                <div className="flex flex-col items-center gap-4">
                  <motion.div
                    animate={{ rotate: [0, 8, -8, 0] }}
                    transition={{ duration: 5, repeat: Infinity }}
                    className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-accent-cyan/25 to-brand-500/20 text-accent-cyan ring-1 ring-white/10"
                  >
                    <Target size={34} />
                  </motion.div>
                  <p className="max-w-xs text-sm text-slate-400">
                    Choose a target and the optimizer will reverse-engineer the
                    study hours, attendance and assignment effort to reach it.
                  </p>
                </div>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="plan"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-400">
                      Target
                    </p>
                    <p className="text-3xl font-bold text-white">
                      {plan.target_marks.toFixed(0)}
                    </p>
                  </div>
                  <div className="text-accent-violet">→</div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-400">
                      Model predicts
                    </p>
                    <p className="text-3xl font-bold gradient-text">
                      <AnimatedNumber value={plan.achieved_marks} />
                    </p>
                  </div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.min(100, (plan.achieved_marks / Math.max(plan.target_marks, 1)) * 100)}%`,
                      }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="h-full rounded-full bg-gradient-to-r from-brand-500 to-accent-cyan"
                    />
                  </div>
                </div>
              </Card>

              <div className="grid gap-4 sm:grid-cols-3">
                {levers.map((l, i) => (
                  <motion.div
                    key={l.label}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="glass relative overflow-hidden p-5"
                  >
                    <div
                      className={`pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-gradient-to-br blur-2xl ${l.accent}`}
                    />
                    <l.icon size={20} className="text-brand-200" />
                    <p className="mt-3 text-xs uppercase tracking-wider text-slate-400">
                      {l.label}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-white">
                      <AnimatedNumber
                        value={l.value}
                        decimals={l.unit === "%" ? 0 : 1}
                        suffix={l.unit}
                      />
                    </p>
                  </motion.div>
                ))}
              </div>

              <Card delay={0.15}>
                <CardTitle
                  title="Your plan"
                  subtitle="Effort levers to approach the target"
                  icon={<ClipboardCheck size={18} />}
                />
                <ul className="space-y-3">
                  {(["study", "attendance", "assignments", "model_check"] as const).map(
                    (k, i) => (
                      <motion.li
                        key={k}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 + i * 0.07 }}
                        className="flex items-start gap-3 rounded-xl bg-white/[0.03] p-3 text-sm text-slate-300"
                      >
                        <Cpu
                          size={15}
                          className="mt-0.5 shrink-0 text-accent-cyan"
                        />
                        <RichText text={plan.lines[k]} />
                      </motion.li>
                    ),
                  )}
                </ul>
                <div className="mt-4 rounded-xl border border-brand-400/25 bg-brand-500/10 p-3 text-sm text-brand-100">
                  <RichText text={plan.message} />
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <ToastStack toasts={toasts} dismiss={dismiss} />
    </div>
  );
}
