import { z } from "zod";
import type {
  CohortAnalytics,
  HistoryRow,
  ImportanceItem,
  ModelStatus,
  PlannerInput,
  PlannerResult,
  PredictInput,
  PredictResult,
  User,
} from "./types";

// In production the frontend calls same-origin "/api/*", which Next.js
// rewrites server-side to the backend (see next.config.mjs) — so no CORS.
// For local dev, .env.local sets NEXT_PUBLIC_API_BASE to the FastAPI URL.
const API_BASE = process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") || "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Cannot reach the prediction service. Make sure the Python API is running.",
      0,
    );
  }

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const detail =
      (data as { detail?: string })?.detail ??
      (typeof data === "string" ? data : "Request failed");
    throw new ApiError(detail, res.status);
  }
  return data as T;
}

// --- zod schemas mirroring the FastAPI / pydantic contract ---

export const registerSchema = z
  .object({
    username: z
      .string()
      .regex(
        /^[a-zA-Z0-9_]{3,30}$/,
        "3–30 chars: letters, numbers or underscore",
      ),
    full_name: z.string().min(1, "Full name is required"),
    password: z.string().min(8, "At least 8 characters"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords do not match",
    path: ["confirm"],
  });

export const loginSchema = z.object({
  username: z.string().min(1, "Enter your username"),
  password: z.string().min(1, "Enter your password"),
});

export type RegisterValues = z.infer<typeof registerSchema>;
export type LoginValues = z.infer<typeof loginSchema>;

export const api = {
  health: () => request<{ status: string }>("/api/health"),

  modelStatus: () => request<ModelStatus>("/api/models/status"),

  register: (body: RegisterValues) =>
    request<{ ok: boolean; message: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: LoginValues) =>
    request<{ ok: boolean; user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  history: (userId: number, limit = 40) =>
    request<HistoryRow[]>(`/api/history/${userId}?limit=${limit}`),

  predict: (body: PredictInput) =>
    request<PredictResult>("/api/predict", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  planner: (body: PlannerInput) =>
    request<PlannerResult>("/api/planner", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  cohort: () => request<CohortAnalytics>("/api/analytics/cohort"),

  importances: () =>
    request<{ items: ImportanceItem[] }>("/api/analytics/importances"),
};

export { API_BASE };
