"""
Charts: Plotly (primary, interactive) and Matplotlib helpers where useful.

Plotly figures are returned for ``st.plotly_chart``; Matplotlib figures remain
available for static export or mixed layouts.
"""

from __future__ import annotations

from typing import Any, List, Optional

import numpy as np
import pandas as pd
import plotly.graph_objects as go

import matplotlib.pyplot as plt

from preprocessing import build_feature_frame
from predictor import predict_marks_from_preprocessed


def style_axes(ax, xlabel: str, ylabel: str, title: str) -> None:
    ax.set_xlabel(xlabel)
    ax.set_ylabel(ylabel)
    ax.set_title(title)
    ax.grid(True, alpha=0.3)


def fig_study_vs_marks(df: pd.DataFrame) -> Optional[plt.Figure]:
    if df.empty or "study_hours" not in df.columns or "final_marks" not in df.columns:
        return None
    fig, ax = plt.subplots(figsize=(6, 4))
    ax.scatter(df["study_hours"], df["final_marks"], alpha=0.35, edgecolors="none")
    z = np.polyfit(df["study_hours"], df["final_marks"], 1)
    p = np.poly1d(z)
    xs = np.linspace(df["study_hours"].min(), df["study_hours"].max(), 50)
    ax.plot(xs, p(xs), color="darkorange", linewidth=2, label="Trend line")
    style_axes(ax, "Study hours / day", "Final marks", "Study hours vs final marks")
    ax.legend()
    fig.tight_layout()
    return fig


def plotly_prediction_vs_cohort(predicted: float, cohort_mean: float) -> go.Figure:
    fig = go.Figure(
        data=[
            go.Bar(
                x=["Your prediction", "Sample cohort mean"],
                y=[predicted, cohort_mean],
                marker_color=["#4C78A8", "#B279A2"],
                text=[f"{predicted:.1f}", f"{cohort_mean:.1f}"],
                textposition="outside",
            )
        ]
    )
    fig.update_layout(
        title="Prediction vs sample cohort average",
        yaxis_title="Marks (0–100)",
        yaxis_range=[0, 105],
        template="plotly_white",
        height=400,
        margin=dict(t=50, b=40),
    )
    return fig


def plotly_study_hours_sweep(
    scaler: Any,
    model: Any,
    study_hours: float,
    attendance_pct: float,
    sleep_hours: float,
    previous_marks: float,
    assignment_completion_pct: float,
    participation_score: float,
    internet_hours: float,
    extra_activities: float,
) -> go.Figure:
    """Model-based curve: predicted marks vs study hours (other inputs fixed)."""
    grid = np.linspace(0.25, 14.0, 45)
    preds: List[float] = []
    for s in grid:
        pre = build_feature_frame(
            study_hours=float(s),
            attendance_pct=attendance_pct,
            sleep_hours=sleep_hours,
            previous_marks=previous_marks,
            assignment_completion_pct=assignment_completion_pct,
            participation_score=participation_score,
            internet_hours=internet_hours,
            extra_activities=extra_activities,
        )
        preds.append(predict_marks_from_preprocessed(scaler, model, pre))
    fig = go.Figure()
    fig.add_trace(
        go.Scatter(
            x=grid,
            y=preds,
            mode="lines",
            name="Model curve",
            line=dict(color="#4C78A8", width=3),
        )
    )
    cur = predict_marks_from_preprocessed(
        scaler,
        model,
        build_feature_frame(
            study_hours=study_hours,
            attendance_pct=attendance_pct,
            sleep_hours=sleep_hours,
            previous_marks=previous_marks,
            assignment_completion_pct=assignment_completion_pct,
            participation_score=participation_score,
            internet_hours=internet_hours,
            extra_activities=extra_activities,
        ),
    )
    fig.add_trace(
        go.Scatter(
            x=[study_hours],
            y=[cur],
            mode="markers",
            name="Current inputs",
            marker=dict(size=14, color="#F58518", line=dict(width=1, color="white")),
        )
    )
    fig.update_layout(
        title="Study hours vs predicted marks (model sweep)",
        xaxis_title="Study hours / day",
        yaxis_title="Predicted marks",
        template="plotly_white",
        height=420,
        legend=dict(orientation="h", yanchor="bottom", y=1.02),
    )
    return fig


def plotly_attendance_impact(df: pd.DataFrame) -> Optional[go.Figure]:
    if df.empty or "attendance_pct" not in df.columns or "final_marks" not in df.columns:
        return None
    fig = go.Figure(
        data=go.Scatter(
            x=df["attendance_pct"],
            y=df["final_marks"],
            mode="markers",
            marker=dict(size=8, opacity=0.35, color="#2CA02C"),
            name="Students",
        )
    )
    fig.update_layout(
        title="Attendance vs performance (sample cohort)",
        xaxis_title="Attendance (%)",
        yaxis_title="Final marks",
        template="plotly_white",
        height=400,
    )
    return fig


def plotly_feature_impact(importances: pd.Series) -> go.Figure:
    if importances.empty:
        fig = go.Figure()
        fig.add_annotation(text="Feature importances not available for this model.", showarrow=False)
        return fig
    s = importances.sort_values(ascending=True)
    fig = go.Figure(
        go.Bar(
            x=s.values,
            y=s.index.astype(str),
            orientation="h",
            marker_color="#6A51A3",
        )
    )
    fig.update_layout(
        title="Feature impact (RandomForest importances)",
        xaxis_title="Importance",
        template="plotly_white",
        height=max(360, 40 * len(s)),
        margin=dict(l=120),
    )
    return fig


def plotly_radar_habits(
    study_hours: float,
    attendance_pct: float,
    sleep_hours: float,
    previous_marks: float,
    assignment_completion_pct: float,
    participation_score: float,
    internet_hours: float,
    extra_activities: float,
) -> go.Figure:
    """Spider chart: normalized 0–1 within typical good ranges for display."""
    categories = [
        "Study",
        "Attendance",
        "Sleep",
        "Prior marks",
        "Assignments",
        "Participation",
        "Offline focus",
        "Extras",
    ]
    # Normalize roughly to 0–1 (higher is better except internet inverted)
    def norm(v: float, lo: float, hi: float) -> float:
        return float(np.clip((v - lo) / (hi - lo), 0, 1))

    offline = norm(12.0 - min(internet_hours, 12.0), 0, 12)  # less screen time -> higher
    values = [
        norm(study_hours, 0, 10),
        norm(attendance_pct, 50, 100),
        norm(sleep_hours, 5, 9),
        norm(previous_marks, 40, 100),
        norm(assignment_completion_pct, 40, 100),
        norm(participation_score, 40, 100),
        offline,
        float(extra_activities),
    ]
    values += values[:1]
    cats = categories + [categories[0]]
    fig = go.Figure(
        data=go.Scatterpolar(
            r=values,
            theta=cats,
            fill="toself",
            fillcolor="rgba(76, 120, 168, 0.35)",
            line=dict(color="#4C78A8", width=2),
            name="Your profile",
        )
    )
    fig.update_layout(
        polar=dict(radialaxis=dict(visible=True, range=[0, 1], tickformat=".0%")),
        showlegend=False,
        title="Habit radar (normalized view)",
        template="plotly_white",
        height=480,
    )
    return fig


def plotly_performance_trend(history: pd.DataFrame) -> go.Figure:
    """Line chart from prediction history (newest on the right)."""
    if history.empty or "created_at" not in history.columns:
        fig = go.Figure()
        fig.add_annotation(text="No history yet — run a prediction after login.", showarrow=False, yshift=20)
        fig.update_layout(title="Performance trend", template="plotly_white", height=360)
        return fig
    h = history.sort_values("created_at")
    fig = go.Figure(
        go.Scatter(
            x=h["created_at"],
            y=h["predicted_marks"],
            mode="lines+markers",
            line=dict(color="#4C78A8", width=2),
            marker=dict(size=8),
            name="Predicted marks",
        )
    )
    fig.update_layout(
        title="Your prediction history",
        xaxis_title="Time (UTC stored)",
        yaxis_title="Predicted marks",
        template="plotly_white",
        height=400,
    )
    return fig


def plotly_correlation_heatmap(df: pd.DataFrame) -> Optional[go.Figure]:
    cols = [
        "study_hours",
        "attendance_pct",
        "sleep_hours",
        "previous_marks",
        "assignment_completion_pct",
        "participation_score",
        "internet_hours",
        "extra_activities",
        "final_marks",
    ]
    present = [c for c in cols if c in df.columns]
    if len(present) < 3 or df.empty:
        return None
    corr = df[present].corr()
    fig = go.Figure(
        data=go.Heatmap(
            z=corr.values,
            x=present,
            y=present,
            colorscale="RdBu",
            zmin=-1,
            zmax=1,
        )
    )
    fig.update_layout(
        title="Correlation heatmap (sample data)",
        template="plotly_white",
        height=520,
        xaxis_tickangle=-35,
    )
    return fig
