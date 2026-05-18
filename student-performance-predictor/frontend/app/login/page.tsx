"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  GraduationCap,
  Sparkles,
  Target,
  BarChart3,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { api, loginSchema, registerSchema } from "@/lib/api";
import { useToast } from "@/lib/useToast";
import { ToastStack } from "@/components/ui/Toast";

const HIGHLIGHTS = [
  { icon: Sparkles, text: "RandomForest mark prediction with confidence" },
  { icon: Target, text: "SciPy optimizer plans the effort for a target score" },
  { icon: BarChart3, text: "Interactive cohort analytics & feature insights" },
];

export default function LoginPage() {
  const { user, ready, login } = useAuth();
  const router = useRouter();
  const { toasts, push, dismiss } = useToast();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    username: "",
    password: "",
    full_name: "",
    confirm: "",
  });

  useEffect(() => {
    if (ready && user) router.replace("/dashboard");
  }, [ready, user, router]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "in") {
        const parsed = loginSchema.safeParse({
          username: form.username,
          password: form.password,
        });
        if (!parsed.success) {
          push("error", parsed.error.issues[0].message);
          return;
        }
        const res = await api.login(parsed.data);
        login(res.user);
        push("success", `Welcome back, ${res.user.full_name}!`);
        router.replace("/dashboard");
      } else {
        const parsed = registerSchema.safeParse({
          username: form.username,
          full_name: form.full_name,
          password: form.password,
          confirm: form.confirm,
        });
        if (!parsed.success) {
          push("error", parsed.error.issues[0].message);
          return;
        }
        const res = await api.register(parsed.data);
        push("success", res.message);
        setMode("in");
        setForm((f) => ({ ...f, password: "", confirm: "" }));
      }
    } catch (err) {
      push("error", err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* floating orbs */}
      <div className="pointer-events-none absolute -left-32 top-10 h-80 w-80 rounded-full bg-brand-600/30 blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-accent-violet/25 blur-[130px]" />
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-72 w-72 rounded-full bg-accent-cyan/15 blur-[120px]" />

      <div className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-12 px-6 py-12 lg:grid-cols-2">
        {/* Brand / pitch */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="hidden flex-col lg:flex"
        >
          <div className="mb-8 flex items-center gap-3">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-violet shadow-glow">
              <GraduationCap size={28} className="text-white" />
            </div>
            <span className="text-lg font-semibold text-white">
              Student Analytics
            </span>
          </div>
          <h1 className="text-5xl font-bold leading-[1.1] tracking-tight text-white">
            Predict your
            <br />
            <span className="gradient-text">academic future.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-400">
            A machine-learning workspace that turns your study habits into
            actionable predictions, target plans, and insights — powered by a
            real RandomForest model.
          </p>
          <div className="mt-10 space-y-4">
            {HIGHLIGHTS.map((h, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.12 }}
                className="flex items-center gap-3"
              >
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.06] text-brand-300 ring-1 ring-white/10">
                  <h.icon size={17} />
                </div>
                <span className="text-sm text-slate-300">{h.text}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Auth card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="glass mx-auto w-full max-w-md p-8"
        >
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-violet">
              <GraduationCap size={22} className="text-white" />
            </div>
            <span className="gradient-text text-lg font-bold">
              Performance Predictor
            </span>
          </div>

          <h2 className="text-2xl font-bold text-white">
            {mode === "in" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {mode === "in"
              ? "Sign in to access your analytics workspace."
              : "Join in seconds — your data stays in a local SQLite DB."}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-white/[0.04] p-1">
            {(["in", "up"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className="relative rounded-lg py-2.5 text-sm font-semibold transition"
              >
                {mode === m && (
                  <motion.div
                    layoutId="auth-tab"
                    className="absolute inset-0 rounded-lg bg-gradient-to-r from-brand-600 to-accent-violet"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                  />
                )}
                <span
                  className={`relative z-10 ${
                    mode === m ? "text-white" : "text-slate-400"
                  }`}
                >
                  {m === "in" ? "Sign In" : "Create Account"}
                </span>
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <AnimatePresence mode="popLayout">
              {mode === "up" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <input
                    className="input-field"
                    placeholder="Full name"
                    value={form.full_name}
                    onChange={set("full_name")}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <input
              className="input-field"
              placeholder="Username"
              autoComplete="username"
              value={form.username}
              onChange={set("username")}
            />
            <input
              className="input-field"
              type="password"
              placeholder="Password"
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              value={form.password}
              onChange={set("password")}
            />

            <AnimatePresence mode="popLayout">
              {mode === "up" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <input
                    className="input-field"
                    type="password"
                    placeholder="Confirm password"
                    value={form.confirm}
                    onChange={set("confirm")}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <>
                  {mode === "in" ? "Sign In" : "Create Account"}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Passwords are bcrypt-hashed. The Python ML engine must be running.
          </p>
        </motion.div>
      </div>

      <ToastStack toasts={toasts} dismiss={dismiss} />
    </div>
  );
}
