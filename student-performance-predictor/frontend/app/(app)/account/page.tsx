"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { UserCircle, Database, LogOut, KeyRound, Hash } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import type { HistoryRow } from "@/lib/types";
import { Card } from "@/components/ui/Card";

export default function AccountPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (!user) return;
    api
      .history(user.id, 100)
      .then((h: HistoryRow[]) => setCount(h.length))
      .catch(() => setCount(0));
  }, [user]);

  const facts = [
    {
      icon: UserCircle,
      label: "Full name",
      value: user?.full_name ?? "—",
    },
    { icon: Hash, label: "Username", value: `@${user?.username ?? "—"}` },
    {
      icon: KeyRound,
      label: "User ID",
      value: `#${user?.id ?? "—"}`,
    },
    {
      icon: Database,
      label: "Predictions saved",
      value: count === null ? "…" : String(count),
    },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <Card>
        <div className="flex items-center gap-5">
          <div className="grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-brand-500 to-accent-violet text-3xl font-bold text-white shadow-glow">
            {user?.full_name?.[0]?.toUpperCase() ?? "S"}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">
              {user?.full_name}
            </h2>
            <p className="text-sm text-slate-400">@{user?.username}</p>
            <span className="chip mt-2">Active session</span>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {facts.map((f) => (
            <div
              key={f.label}
              className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-4"
            >
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.06] text-brand-200 ring-1 ring-white/10">
                <f.icon size={17} />
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  {f.label}
                </p>
                <p className="text-sm font-semibold text-white">{f.value}</p>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={() => {
            logout();
            router.replace("/login");
          }}
          className="btn-ghost mt-8 !border-accent-rose/30 !text-accent-rose hover:!bg-accent-rose/10"
        >
          <LogOut size={16} /> Sign out
        </button>
      </Card>
    </div>
  );
}
