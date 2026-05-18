export interface User {
  id: number;
  username: string;
  full_name: string;
}

export interface ModelStatus {
  ok: boolean;
  message: string;
}

export type GradingMode = "absolute" | "relative";

export interface PredictInput {
  user_id: number;
  study_hours: number;
  attendance_pct: number;
  sleep_hours: number;
  previous_marks: number;
  assignment_completion_pct: number;
  participation_score: number;
  internet_hours: number;
  extra_activities: number;
  grading_mode: GradingMode;
  class_avg?: number | null;
  class_std: number;
}

export interface SweepPoint {
  study_hours: number;
  predicted_marks: number;
}

export interface PredictResult {
  predicted_marks: number;
  grade: string;
  pass_status: string | null;
  tip: string;
  recommendations: string[];
  confidence_note: string;
  tree_std: number;
  warnings: string[];
  cohort_mean: number;
  sweep: SweepPoint[];
}

export interface PlannerInput {
  target_marks: number;
  sleep_hours: number;
  previous_marks: number;
  participation_score: number;
  internet_hours: number;
  extra_activities: number;
  initial_study: number;
  initial_attend: number;
  initial_assign: number;
}

export interface PlannerResult {
  target_marks: number;
  achieved_marks: number;
  study_hours: number;
  attendance_pct: number;
  assignment_completion_pct: number;
  message: string;
  lines: {
    study: string;
    attendance: string;
    assignments: string;
    model_check: string;
  };
}

export interface HistoryRow {
  id: number;
  predicted_marks: number;
  grading_mode: string;
  class_avg: number | null;
  display_grade: string;
  pass_status: string | null;
  study_hours: number;
  attendance_pct: number;
  created_at: string;
}

export interface CohortPoint {
  attendance_pct: number;
  final_marks: number;
}

export interface CorrelationCell {
  x: string;
  y: string;
  value: number;
}

export interface CohortAnalytics {
  points: CohortPoint[];
  correlation: CorrelationCell[];
  columns: string[];
}

export interface ImportanceItem {
  feature: string;
  importance: number;
}
