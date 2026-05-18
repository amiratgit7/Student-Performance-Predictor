"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Sparkles,
  Target,
  BarChart3,
  UserCircle,
  GraduationCap,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/predict", label: "Predict", icon: Sparkles },
  { href: "/planner", label: "Target Planner", icon: Target },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/account", label: "Account", icon: UserCircle },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="mb-4 flex items-center gap-3 px-2 pt-2">
        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-violet shadow-glow">
          <GraduationCap size={22} className="text-white" />
        </div>
        <div>
          <p className="text-sm font-bold leading-tight text-white">
            Performance
          </p>
          <p className="gradient-text text-sm font-bold leading-tight">
            Predictor
          </p>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1.5">
        {NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all duration-200",
                active
                  ? "text-white"
                  : "text-slate-400 hover:bg-white/[0.05] hover:text-white",
              )}
            >
              {active && (
                <motion.div
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-600/40 to-accent-violet/25 ring-1 ring-white/10"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <Icon
                size={18}
                className={cn(
                  "relative z-10 transition-colors",
                  active ? "text-brand-200" : "group-hover:text-brand-300",
                )}
              />
              <span className="relative z-10">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="glass mt-2 flex items-center gap-3 p-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent-cyan/30 to-brand-500/30 text-sm font-bold text-white ring-1 ring-white/10">
          {user?.full_name?.[0]?.toUpperCase() ?? "S"}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white">
            {user?.full_name ?? "Student"}
          </p>
          <p className="truncate text-xs text-slate-400">@{user?.username}</p>
        </div>
        <button
          onClick={logout}
          title="Log out"
          className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition hover:bg-accent-rose/15 hover:text-accent-rose"
        >
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
}
