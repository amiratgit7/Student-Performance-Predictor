import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const FEATURE_LABELS: Record<string, string> = {
  study_hours: "Study hours",
  attendance_pct: "Attendance %",
  sleep_hours: "Sleep hours",
  previous_marks: "Previous marks",
  assignment_completion_pct: "Assignments %",
  participation_score: "Participation",
  internet_hours: "Internet hours",
  extra_activities: "Extra activities",
  final_marks: "Final marks",
};

export function prettyFeature(key: string): string {
  return FEATURE_LABELS[key] ?? key.replace(/_/g, " ");
}

export function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

/** Strip simple **markdown bold** into plain text for inline display. */
export function stripMd(text: string): string {
  return text.replace(/\*\*(.*?)\*\*/g, "$1");
}

export function gradeTone(grade: string): string {
  const g = grade.toUpperCase();
  if (g.startsWith("A")) return "text-accent-emerald";
  if (g.startsWith("B")) return "text-accent-cyan";
  if (g.startsWith("C")) return "text-accent-amber";
  if (g.startsWith("D")) return "text-accent-rose";
  if (g.startsWith("F")) return "text-accent-pink";
  return "text-brand-300";
}
