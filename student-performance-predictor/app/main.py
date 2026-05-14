"""
Student Performance Predictor — Streamlit entry (auth + dashboard + ML).

Run from project root::

    streamlit run app/main.py

``st.set_page_config`` is the first Streamlit call, then optional CSS and imports.
"""

from __future__ import annotations

import streamlit as st

st.set_page_config(
    page_title="Student Analytics | Performance Predictor",
    page_icon="📊",
    layout="wide",
    initial_sidebar_state="expanded",
)

st.markdown(
    """
<style>
.block-container { padding-top: 1rem; }
</style>
""",
    unsafe_allow_html=True,
)

import time
from pathlib import Path
from typing import Any, List, Optional

import pandas as pd

import database
from auth import authenticate, register_user
from grading import apply_grading
from planner import plan_for_target, planner_summary_lines
from preprocessing import FEATURE_COLUMNS, build_feature_frame
from predictor import (
    feature_importance_series,
    list_model_files_status,
    load_artifacts,
    predict_marks,
)
from recommendations import build_recommendations
from ui_components import app_header, inject_custom_css, metric_row
from utils import PROJECT_ROOT, resource_path
from visualization import (
    plotly_attendance_impact,
    plotly_correlation_heatmap,
    plotly_feature_impact,
    plotly_performance_trend,
    plotly_prediction_vs_cohort,
    plotly_radar_habits,
    plotly_study_hours_sweep,
)


@st.cache_resource(show_spinner=False)
def cached_artifacts() -> tuple[Any, Any]:
    return load_artifacts()


@st.cache_data(show_spinner=False)
def load_plot_data(csv_path_str: str) -> pd.DataFrame:
    p = Path(csv_path_str)
    if not p.is_file():
        return pd.DataFrame()
    return pd.read_csv(p)


def _init_session() -> None:
    if "authenticated" not in st.session_state:
        st.session_state.authenticated = False
    if "user" not in st.session_state:
        st.session_state.user = None
    if "last_result" not in st.session_state:
        st.session_state.last_result = None
    if "last_inputs" not in st.session_state:
        st.session_state.last_inputs = None


def _logout() -> None:
    st.session_state.authenticated = False
    st.session_state.user = None
    st.session_state.last_result = None
    st.session_state.last_inputs = None


def _render_login() -> None:
    inject_custom_css()
    app_header(
        "Student Performance Predictor",
        "Sign in to access your analytics workspace.",
    )
    tab_in, tab_up = st.tabs(["Sign In", "Create Account"])
    with tab_in:
        u = st.text_input("Username", key="login_user")
        p = st.text_input("Password", type="password", key="login_pass")
        if st.button("Sign In", type="primary", width="stretch"):
            ok, msg, user = authenticate(u, p)
            if ok and user:
                st.session_state.authenticated = True
                st.session_state.user = user
                st.success(f"Welcome back, {user['full_name']}!")
                time.sleep(0.4)
                st.rerun()
            else:
                st.error(msg)
    with tab_up:
        nu = st.text_input("Username", key="reg_user")
        fn = st.text_input("Full name", key="reg_fn")
        pw = st.text_input("Password", type="password", key="reg_pw")
        pc = st.text_input("Confirm password", type="password", key="reg_pc")
        if st.button("Create account", width="stretch"):
            ok, msg = register_user(nu, fn, pw, pc)
            if ok:
                st.success(msg)
            else:
                st.error(msg)


def _render_predict_page(scaler: Any, model: Any, df_sample: pd.DataFrame) -> None:
    app_header("Predict performance", "Enter your habits; the RandomForest model estimates final marks.")
    ok, mmsg = list_model_files_status()
    if not ok:
        st.error(mmsg)
        return

    c1, c2 = st.columns((1, 1))
    with c1:
        grading_mode = st.radio(
            "Grading system",
            options=["absolute", "relative"],
            format_func=lambda x: "Absolute marking" if x == "absolute" else "Relative marking",
            horizontal=True,
            help="Absolute uses fixed grade bands. Relative compares you to the class average you enter.",
        )
    class_avg: Optional[float] = None
    class_std = 12.0
    with c2:
        if grading_mode == "relative":
            class_avg = st.number_input(
                "Enter class average (marks %)",
                min_value=0.0,
                max_value=100.0,
                value=60.0,
                step=0.5,
            )
            class_std = st.slider(
                "Assumed class spread (σ, for bell-style relative bands)",
                min_value=6.0,
                max_value=20.0,
                value=12.0,
                help="Higher σ means the same gap from average changes grade more slowly.",
            )

    with st.expander("How grading works", expanded=False):
        st.markdown(
            """
**Absolute marking** uses fixed percentage cut-offs (A+, A, A-, …) for everyone.

**Relative marking** compares your predicted marks to the **class average** you enter.
Standing well above average can yield a strong grade even when raw marks look modest;
standing far below average can lower your relative grade. **Pass/Fail** follows the
relative letter: **F** is a fail; other letters are treated as pass for this demo.
            """
        )

    col_a, col_b = st.columns(2)
    with col_a:
        study_hours = st.slider("Study hours per day", 0.0, 16.0, 3.5, 0.25)
        attendance_pct = st.slider("Attendance (%)", 0.0, 100.0, 85.0, 1.0)
        sleep_hours = st.slider("Sleep hours per night", 0.0, 12.0, 7.0, 0.25)
        previous_marks = st.slider("Previous marks (%)", 0.0, 100.0, 72.0, 1.0)
    with col_b:
        assignment_completion_pct = st.slider("Assignments completed (%)", 0.0, 100.0, 80.0, 1.0)
        participation_score = st.slider("Participation (0–100)", 0.0, 100.0, 70.0, 1.0)
        internet_hours = st.number_input(
            "Internet / social media (hours/day)",
            min_value=0.0,
            max_value=12.0,
            value=2.0,
            step=0.25,
        )
        extra_activities = st.selectbox(
            "Extra study activities",
            options=[("No", 0.0), ("Yes", 1.0)],
            format_func=lambda x: x[0],
        )[1]

    if st.button("Run prediction", type="primary", width="stretch"):
        try:
            with st.spinner("Running model…"):
                time.sleep(0.1)
                pre = build_feature_frame(
                    study_hours=study_hours,
                    attendance_pct=attendance_pct,
                    sleep_hours=sleep_hours,
                    previous_marks=previous_marks,
                    assignment_completion_pct=assignment_completion_pct,
                    participation_score=participation_score,
                    internet_hours=internet_hours,
                    extra_activities=extra_activities,
                )
                for w in pre.warnings:
                    st.warning(w)
                out = predict_marks(scaler, model, pre)
                grade, pass_status, tip = apply_grading(
                    grading_mode,
                    out.predicted_marks,
                    class_avg if grading_mode == "relative" else None,
                    class_std=class_std,
                )

            user = st.session_state.user
            if user:
                database.insert_prediction(
                    user_id=int(user["id"]),
                    predicted_marks=out.predicted_marks,
                    grading_mode=grading_mode,
                    class_avg=class_avg if grading_mode == "relative" else None,
                    display_grade=grade,
                    pass_status=pass_status or "",
                    study_hours=study_hours,
                    attendance_pct=attendance_pct,
                    sleep_hours=sleep_hours,
                    previous_marks=previous_marks,
                    assignment_completion_pct=assignment_completion_pct,
                    participation_score=participation_score,
                    internet_hours=internet_hours,
                    extra_activities=extra_activities,
                )

            recs = build_recommendations(
                study_hours,
                attendance_pct,
                sleep_hours,
                previous_marks,
                assignment_completion_pct,
                participation_score,
                internet_hours,
                extra_activities,
                out.predicted_marks,
            )

            st.session_state.last_inputs = {
                "study_hours": study_hours,
                "attendance_pct": attendance_pct,
                "sleep_hours": sleep_hours,
                "previous_marks": previous_marks,
                "assignment_completion_pct": assignment_completion_pct,
                "participation_score": participation_score,
                "internet_hours": internet_hours,
                "extra_activities": extra_activities,
            }
            st.session_state.last_result = {
                "predicted": out.predicted_marks,
                "grade": grade,
                "mode": grading_mode,
                "class_avg": class_avg,
                "pass_status": pass_status,
                "tip": tip,
                "recs": recs,
                "confidence": out.confidence_note,
                "tree_std": out.tree_std,
            }

            st.success("Prediction complete.")

            with st.container(border=True):
                st.subheader("Results")
                items: List[tuple[str, str, Optional[str]]] = [
                    ("Predicted marks", f"{out.predicted_marks:.1f}", None),
                    ("Grade (" + ("absolute" if grading_mode == "absolute" else "relative") + ")", grade, None),
                ]
                if pass_status:
                    items.append(("Status", pass_status, None))
                metric_row(items)
                st.caption(tip)
                st.caption(out.confidence_note)

            with st.container(border=True):
                st.subheader("Suggested improvements")
                for line in recs:
                    st.markdown(f"- {line}")

            cohort_mean = float(df_sample["final_marks"].mean()) if not df_sample.empty else 0.0
            st.plotly_chart(
                plotly_prediction_vs_cohort(out.predicted_marks, cohort_mean),
                width="stretch",
            )
            st.plotly_chart(
                plotly_study_hours_sweep(
                    scaler,
                    model,
                    study_hours,
                    attendance_pct,
                    sleep_hours,
                    previous_marks,
                    assignment_completion_pct,
                    participation_score,
                    internet_hours,
                    extra_activities,
                ),
                width="stretch",
            )
            st.plotly_chart(
                plotly_radar_habits(
                    study_hours,
                    attendance_pct,
                    sleep_hours,
                    previous_marks,
                    assignment_completion_pct,
                    participation_score,
                    internet_hours,
                    extra_activities,
                ),
                width="stretch",
            )

        except FileNotFoundError as e:
            st.error(str(e))
        except Exception as e:
            st.error(f"Prediction failed: {e!s}")


def _render_planner_page(scaler: Any, model: Any) -> None:
    app_header("Target Score Planner", "The optimizer adjusts study hours, attendance, and assignment completion using your real model.")
    if not list_model_files_status()[0]:
        st.error("Model files missing.")
        return
    target = st.number_input("Desired marks (0–100)", min_value=0.0, max_value=100.0, value=85.0, step=0.5)
    st.subheader("Hold these fixed while planning")
    c1, c2 = st.columns(2)
    with c1:
        sleep_hours = st.slider("Sleep (fixed)", 4.0, 12.0, 7.0, 0.25, key="pl_sleep")
        previous_marks = st.slider("Previous marks (fixed)", 40.0, 100.0, 72.0, 1.0, key="pl_prev")
    with c2:
        participation_score = st.slider("Participation (fixed)", 0.0, 100.0, 70.0, 1.0, key="pl_part")
        internet_hours = st.number_input("Internet h/day (fixed)", 0.0, 12.0, 2.0, 0.25, key="pl_net")
    extra_activities = st.selectbox(
        "Extra activities (fixed)",
        options=[("No", 0.0), ("Yes", 1.0)],
        format_func=lambda x: x[0],
        key="pl_extra",
    )[1]

    li = st.session_state.last_inputs or {}
    use_last = st.checkbox("Seed optimizer from last prediction inputs", value=bool(li))
    init_s = float(li.get("study_hours", 4.0)) if use_last else 4.0
    init_a = float(li.get("attendance_pct", 85.0)) if use_last else 85.0
    init_z = float(li.get("assignment_completion_pct", 80.0)) if use_last else 80.0

    if st.button("Compute plan", type="primary", width="stretch"):
        try:
            with st.spinner("Optimizing against the model…"):
                plan = plan_for_target(
                    scaler,
                    model,
                    target,
                    sleep_hours=sleep_hours,
                    previous_marks=previous_marks,
                    participation_score=participation_score,
                    internet_hours=internet_hours,
                    extra_activities=extra_activities,
                    initial_study=init_s,
                    initial_attend=init_a,
                    initial_assign=init_z,
                )
            st.success("Plan generated.")
            lines = planner_summary_lines(plan)
            st.markdown(f"**To approach {plan.target_marks:.0f}+ marks:**")
            for k in ("study", "attendance", "assignments", "model_check"):
                st.markdown(f"- {lines[k]}")
            st.info(plan.message)
        except Exception as e:
            st.error(f"Planner error: {e!s}")


def _render_dashboard(scaler: Any, model: Any, df_sample: pd.DataFrame) -> None:
    user = st.session_state.user or {}
    app_header("Dashboard", f"Welcome back, **{user.get('full_name', 'Student')}**!")
    ok, mmsg = list_model_files_status()
    st.caption(mmsg if ok else mmsg)

    lr = st.session_state.last_result
    if lr:
        with st.container(border=True):
            st.subheader("Latest prediction snapshot")
            metric_row(
                [
                    ("Predicted marks", f"{lr['predicted']:.1f}", None),
                    ("Grade", str(lr["grade"]), None),
                    ("Grading mode", str(lr["mode"]), None),
                ]
            )
            if lr.get("pass_status"):
                st.write("**Status:**", lr["pass_status"])
            st.caption(str(lr.get("tip", "")))
            with st.expander("Latest suggestions"):
                for line in lr.get("recs", []):
                    st.markdown(f"- {line}")
    else:
        st.info("Run a prediction from **Predict Performance** to populate your dashboard.")

    uid = int(user.get("id", 0))
    if uid:
        hist = database.fetch_prediction_history(uid, limit=40)
        hdf = pd.DataFrame(hist)
        st.plotly_chart(plotly_performance_trend(hdf), width="stretch")

    if not df_sample.empty:
        fig_att = plotly_attendance_impact(df_sample)
        if fig_att is not None:
            st.plotly_chart(fig_att, width="stretch")


def _render_analytics(scaler: Any, model: Any, df_sample: pd.DataFrame) -> None:
    app_header("Analytics", "Interactive exploration of cohort data and model structure.")
    if not df_sample.empty:
        fig_hm = plotly_correlation_heatmap(df_sample)
        if fig_hm is not None:
            st.plotly_chart(fig_hm, width="stretch")
    imp = feature_importance_series(model, FEATURE_COLUMNS)
    st.plotly_chart(plotly_feature_impact(imp), width="stretch")


def _render_account() -> None:
    user = st.session_state.user or {}
    app_header("Account / profile", "Session and security overview.")
    st.write("**Username:**", user.get("username", "—"))
    st.write("**Full name:**", user.get("full_name", "—"))
    st.markdown(
        "- Passwords are stored as **bcrypt** hashes in SQLite (`database/students.db`).\n"
        "- On Streamlit Cloud / Render, the DB file is **ephemeral** unless you attach persistent storage."
    )


def main() -> None:
    database.init_db()
    inject_custom_css()
    _init_session()

    if not st.session_state.authenticated:
        _render_login()
        return

    scaler, model = cached_artifacts()
    sample_path = resource_path("data", "sample_student_data.csv")
    df_sample = load_plot_data(str(sample_path))

    with st.sidebar:
        st.markdown("### Navigation")
        page = st.radio(
            "Go to",
            options=[
                "Dashboard",
                "Predict Performance",
                "Target Score Planner",
                "Analytics",
                "Account / Profile",
            ],
            label_visibility="collapsed",
        )
        st.divider()
        st.caption(f"Project: `{PROJECT_ROOT}`")
        if st.button("Logout", width="stretch"):
            _logout()
            st.rerun()

    if page == "Dashboard":
        _render_dashboard(scaler, model, df_sample)
    elif page == "Predict Performance":
        _render_predict_page(scaler, model, df_sample)
    elif page == "Target Score Planner":
        _render_planner_page(scaler, model)
    elif page == "Analytics":
        _render_analytics(scaler, model, df_sample)
    else:
        _render_account()


main()
