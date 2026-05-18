import type { PredictResult } from "./types";

const KEY = "spp.lastResult";

export interface StoredResult {
  result: PredictResult;
  inputs: Record<string, number>;
  mode: string;
  at: string;
}

export function saveLastResult(data: StoredResult) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

export function loadLastResult(): StoredResult | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StoredResult) : null;
  } catch {
    return null;
  }
}
