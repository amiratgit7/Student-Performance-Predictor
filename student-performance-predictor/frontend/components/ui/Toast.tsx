"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";

export type ToastKind = "success" | "error" | "info";

export interface ToastData {
  id: number;
  kind: ToastKind;
  message: string;
}

const ICONS = {
  success: CheckCircle2,
  error: AlertTriangle,
  info: Info,
};

const TONES = {
  success: "border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald",
  error: "border-accent-rose/40 bg-accent-rose/10 text-accent-rose",
  info: "border-brand-400/40 bg-brand-500/10 text-brand-200",
};

export function ToastStack({
  toasts,
  dismiss,
}: {
  toasts: ToastData[];
  dismiss: (id: number) => void;
}) {
  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[100] flex w-[min(92vw,360px)] flex-col gap-3">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = ICONS[t.kind];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: 60, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              className={`glass pointer-events-auto flex items-start gap-3 border p-4 ${TONES[t.kind]}`}
            >
              <Icon size={18} className="mt-0.5 shrink-0" />
              <p className="flex-1 text-sm text-slate-200">{t.message}</p>
              <button
                onClick={() => dismiss(t.id)}
                className="text-slate-400 transition hover:text-white"
              >
                <X size={15} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
