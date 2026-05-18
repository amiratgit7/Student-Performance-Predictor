"use client";

import { motion } from "framer-motion";
import type { CorrelationCell } from "@/lib/types";
import { prettyFeature } from "@/lib/utils";

function color(v: number): string {
  // v in [-1, 1]; blue (neg) -> slate (0) -> indigo/violet (pos)
  if (v >= 0) {
    const a = 0.12 + v * 0.78;
    return `rgba(129,140,248,${a})`;
  }
  const a = 0.12 + Math.abs(v) * 0.7;
  return `rgba(34,211,238,${a})`;
}

export function Heatmap({
  cells,
  columns,
}: {
  cells: CorrelationCell[];
  columns: string[];
}) {
  if (!cells.length || !columns.length)
    return (
      <div className="grid h-[260px] place-items-center rounded-xl border border-dashed border-white/10 text-sm text-slate-500">
        No correlation data available.
      </div>
    );

  const map = new Map<string, number>();
  cells.forEach((c) => map.set(`${c.y}|${c.x}`, c.value));

  return (
    <div className="overflow-x-auto pb-2">
      <div
        className="grid gap-1"
        style={{
          gridTemplateColumns: `120px repeat(${columns.length}, minmax(46px, 1fr))`,
        }}
      >
        <div />
        {columns.map((c) => (
          <div
            key={`h-${c}`}
            className="flex h-16 items-end justify-center pb-1 text-[10px] font-medium text-slate-400"
          >
            <span className="-rotate-45 origin-bottom-left whitespace-nowrap">
              {prettyFeature(c)}
            </span>
          </div>
        ))}

        {columns.map((row, ri) => (
          <div key={`row-${row}`} className="contents">
            <div className="flex items-center justify-end pr-2 text-[11px] font-medium text-slate-400">
              {prettyFeature(row)}
            </div>
            {columns.map((col, ci) => {
              const v = map.get(`${row}|${col}`) ?? 0;
              return (
                <motion.div
                  key={`${row}-${col}`}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    delay: (ri + ci) * 0.012,
                    duration: 0.3,
                  }}
                  title={`${prettyFeature(row)} × ${prettyFeature(col)} = ${v.toFixed(2)}`}
                  className="grid aspect-square min-w-[46px] place-items-center rounded-md text-[10px] font-semibold text-white/90 ring-1 ring-inset ring-white/[0.04]"
                  style={{ background: color(v) }}
                >
                  {v.toFixed(2)}
                </motion.div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
