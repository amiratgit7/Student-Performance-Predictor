"use client";

import { useEffect, useState } from "react";
import { Grid3x3, BarChart3, ScatterChart as ScatterIcon } from "lucide-react";
import { api } from "@/lib/api";
import type { CohortAnalytics, ImportanceItem } from "@/lib/types";
import { Card, CardTitle } from "@/components/ui/Card";
import { Loader } from "@/components/ui/Loader";
import { Heatmap } from "@/components/charts/Heatmap";
import { CohortScatter, ImportanceBar } from "@/components/charts/ChartKit";

export default function AnalyticsPage() {
  const [cohort, setCohort] = useState<CohortAnalytics | null>(null);
  const [imp, setImp] = useState<ImportanceItem[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api
      .cohort()
      .then(setCohort)
      .catch(() => setCohort({ points: [], correlation: [], columns: [] }));
    api
      .importances()
      .then((r) => setImp(r.items))
      .catch((e) =>
        setErr(e instanceof Error ? e.message : "Could not load importances"),
      );
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardTitle
            title="Feature importances"
            subtitle="What the RandomForest weighs most"
            icon={<BarChart3 size={18} />}
          />
          {imp === null && !err ? (
            <div className="grid h-64 place-items-center">
              <Loader label="Loading model insights…" />
            </div>
          ) : err ? (
            <p className="py-10 text-center text-sm text-accent-rose">{err}</p>
          ) : (
            <ImportanceBar items={imp ?? []} />
          )}
        </Card>

        <Card delay={0.05}>
          <CardTitle
            title="Attendance vs final marks"
            subtitle="Sample cohort distribution"
            icon={<ScatterIcon size={18} />}
          />
          {cohort === null ? (
            <div className="grid h-64 place-items-center">
              <Loader />
            </div>
          ) : (
            <CohortScatter points={cohort.points} />
          )}
        </Card>
      </div>

      <Card delay={0.1}>
        <CardTitle
          title="Correlation matrix"
          subtitle="Pairwise correlation across cohort features"
          icon={<Grid3x3 size={18} />}
        />
        {cohort === null ? (
          <div className="grid h-64 place-items-center">
            <Loader />
          </div>
        ) : (
          <Heatmap cells={cohort.correlation} columns={cohort.columns} />
        )}
        <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
          <span className="flex items-center gap-2">
            <span className="h-3 w-6 rounded bg-[rgba(34,211,238,0.7)]" />
            Negative
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-6 rounded bg-[rgba(255,255,255,0.12)]" />
            Neutral
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-6 rounded bg-[rgba(129,140,248,0.85)]" />
            Positive
          </span>
        </div>
      </Card>
    </div>
  );
}
