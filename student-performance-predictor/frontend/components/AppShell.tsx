"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { Sidebar } from "./Sidebar";
import { Loader } from "./ui/Loader";

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Dashboard",
    subtitle: "Your latest prediction snapshot and progress trend",
  },
  "/predict": {
    title: "Predict Performance",
    subtitle: "Tune your study habits and let the model estimate your marks",
  },
  "/planner": {
    title: "Target Score Planner",
    subtitle: "Reverse-engineer the effort needed to hit a target mark",
  },
  "/analytics": {
    title: "Analytics",
    subtitle: "Cohort correlations and model feature importances",
  },
  "/account": {
    title: "Account",
    subtitle: "Profile and security overview",
  },
};

export function AppShell({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [backendUp, setBackendUp] = useState<boolean | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  useEffect(() => {
    let alive = true;
    const ping = () =>
      api
        .health()
        .then(() => alive && setBackendUp(true))
        .catch(() => alive && setBackendUp(false));
    ping();
    const t = setInterval(ping, 15000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  if (!ready || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader label="Loading…" />
      </div>
    );
  }

  const meta = PAGE_META[pathname] ?? { title: "", subtitle: "" };

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[280px] shrink-0 border-r border-white/[0.06] lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 z-50 w-[280px] border-r border-white/10 bg-bg-soft lg:hidden"
            >
              <Sidebar onNavigate={() => setMobileOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-4 border-b border-white/[0.06] bg-bg/70 px-5 py-4 backdrop-blur-xl sm:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            className="btn-ghost !px-2.5 !py-2.5 lg:hidden"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold text-white sm:text-xl">
              {meta.title}
            </h1>
            <p className="hidden truncate text-xs text-slate-400 sm:block">
              {meta.subtitle}
            </p>
          </div>
          <div
            className="chip"
            title={backendUp ? "ML API connected" : "ML API unreachable"}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendUp === null
                  ? "bg-slate-500"
                  : backendUp
                    ? "bg-accent-emerald shadow-[0_0_8px_2px_rgba(52,211,153,0.6)]"
                    : "bg-accent-rose"
              }`}
            />
            <span className="hidden sm:inline">
              {backendUp === null
                ? "Connecting"
                : backendUp
                  ? "ML Engine"
                  : "Offline"}
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-6 sm:px-8 sm:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
