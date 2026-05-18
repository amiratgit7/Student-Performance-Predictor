"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  TrendingUp,
  Award,
  Activity,
  ArrowRight,
  Lightbulb,
  History,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import type { HistoryRow } from "@/lib/types";
import { loadLastResult, type StoredResult } from "@/lib/lastResult";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Loader } from "@/components/ui/Loader";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { TrendChart } from "@/components/charts/ChartKit";
import { cn, formatDate, gradeTone } from "@/lib/utils";

export default function DashboardPage() {
  const { user } = useAuth();
  const [history, setHistory] = useState<HistoryRow[] | null>(null);
  const [last, setLast] = useState<StoredResult | null>(null);

  useEffect(() => {
    setLast(loadLastResult());
    if (!user) return;
    api
      .history(user.id, 40)
      .then(setHistory)
      .catch(() => setHistory([]));
  }, [user]);

  const avg =
    history && history.length
      ? history.reduce((s, h) => s + h.predicted_marks, 0) / history.length
      : 0;
  const best =
    history && history.length
      ? Math.max(...history.map((h) => h.predicted_marks))
      : 0;
  const latest = history?.[0];

  return (
    <div className="space-y-6">
      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass relative overflow-hidden p-6 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-48 w-48 rounded-full bg-accent-violet/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-400">
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </p>
            <h2 className="mt-1 text-3xl font-bold text-white">
              Welcome back,{" "}
              <span className="gradient-text">
                {user?.full_name?.split(" ")[0] ?? "Student"}
              </span>
            </h2>
            <p className="mt-2 max-w-md text-sm text-slate-400">
              Here&apos;s your performance overview. Run a new prediction to
              keep your trend fresh.
            </p>
          </div>
          <Link href="/predict" className="btn-primary shrink-0">
            <Sparkles size={16} />
            New Prediction
            <ArrowRight size={16} />
          </Link>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Latest mark"
          value={
            latest ? (
              <AnimatedNumber value={latest.predicted_marks} suffix=" / 100" />
            ) : (
              "—"
            )
          }
          icon={<Sparkles size={18} />}
          delay={0.05}
        />
        <StatCard
          label="Average"
          value={avg ? <AnimatedNumber value={avg} /> : "—"}
          icon={<Activity size={18} />}
          accent="from-accent-cyan/25 to-brand-500/15"
          delay={0.1}
        />
        <StatCard
          label="Personal best"
          value={best ? <AnimatedNumber value={best} /> : "—"}
          icon={<Award size={18} />}
          accent="from-accent-emerald/25 to-accent-cyan/15"
          delay={0.15}
        />
        <StatCard
          label="Predictions run"
          value={history ? history.length : "—"}
          icon={<TrendingUp size={18} />}
          accent="from-accent-violet/25 to-accent-pink/15"
          delay={0.2}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Trend */}
        <Card className="lg:col-span-2" delay={0.15}>
          <CardTitle
            title="Performance trend"
            subtitle="Predicted marks over your recent history"
            icon={<TrendingUp size={18} />}
          />
          {history === null ? (
            <div className="grid h-[260px] place-items-center">
              <Loader label="Loading history…" />
            </div>
          ) : (
            <TrendChart data={history} />
          )}
        </Card>

        {/* Latest snapshot */}
        <Card delay={0.2}>
          <CardTitle
            title="Latest snapshot"
            subtitle="Your most recent run"
            icon={<Award size={18} />}
          />
          {last ? (
            <div className="space-y-4">
              <div className="flex items-end justify-between rounded-xl bg-white/[0.04] p-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    Predicted
                  </p>
                  <p className="mt-1 text-3xl font-bold text-white">
                    <AnimatedNumber value={last.result.predicted_marks} />
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    Grade
                  </p>
                  <p
                    className={cn(
                      "mt-1 text-3xl font-bold",
                      gradeTone(last.result.grade),
                    )}
                  >
                    {last.result.grade}
                  </p>
                </div>
              </div>
              {last.result.pass_status && (
                <div className="chip">{last.result.pass_status}</div>
              )}
              <p className="text-sm text-slate-400">{last.result.tip}</p>
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-300">
                  <Lightbulb size={13} /> Top suggestion
                </p>
                <p className="text-sm text-slate-300">
                  {last.result.recommendations[0] ??
                    "Keep up the consistent effort."}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/[0.05] text-brand-300">
                <Sparkles size={24} />
              </div>
              <p className="text-sm text-slate-400">
                No predictions yet. Run one to populate your dashboard.
              </p>
              <Link href="/predict" className="btn-ghost">
                Go to Predict <ArrowRight size={15} />
              </Link>
            </div>
          )}
        </Card>
      </div>

      {/* Recent activity */}
      <Card delay={0.25}>
        <CardTitle
          title="Recent activity"
          subtitle="Last predictions saved to your history"
          icon={<History size={18} />}
        />
        {history === null ? (
          <div className="grid h-32 place-items-center">
            <Loader />
          </div>
        ) : history.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No history yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] text-left text-xs uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-4 font-medium">When</th>
                  <th className="pb-3 pr-4 font-medium">Marks</th>
                  <th className="pb-3 pr-4 font-medium">Grade</th>
                  <th className="pb-3 pr-4 font-medium">Mode</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 8).map((h, i) => (
                  <motion.tr
                    key={h.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="border-b border-white/[0.04] last:border-0"
                  >
                    <td className="py-3 pr-4 text-slate-400">
                      {formatDate(h.created_at)}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-white">
                      {h.predicted_marks.toFixed(1)}
                    </td>
                    <td
                      className={cn(
                        "py-3 pr-4 font-bold",
                        gradeTone(h.display_grade),
                      )}
                    >
                      {h.display_grade}
                    </td>
                    <td className="py-3 pr-4 capitalize text-slate-400">
                      {h.grading_mode}
                    </td>
                    <td className="py-3 text-slate-400">
                      {h.pass_status || "—"}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
