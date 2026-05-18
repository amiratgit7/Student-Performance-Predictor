"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon,
  accent = "from-brand-500/25 to-accent-violet/15",
  delay = 0,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  accent?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className="glass relative overflow-hidden p-5"
    >
      <div
        className={cn(
          "pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br blur-2xl",
          accent,
        )}
      />
      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-2xl font-bold text-white">{value}</p>
        </div>
        {icon && (
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/[0.06] text-brand-200 ring-1 ring-white/10">
            {icon}
          </div>
        )}
      </div>
    </motion.div>
  );
}
