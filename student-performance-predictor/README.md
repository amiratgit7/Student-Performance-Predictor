# Student Performance Predictor

A **student analytics** web app: sign in, run ML predictions on study habits, compare **absolute vs relative** grading, get **actionable recommendations**, plan toward a **target score** with optimizer-backed levers, and explore **Plotly** dashboards backed by SQLite history.

## Features

| Area | Description |
|------|-------------|
| **Authentication** | Sign up / sign in with **bcrypt**-hashed passwords stored in **SQLite** (`database/students.db`). |
| **Dashboard** | Personalized greeting, latest prediction snapshot, suggestion recap, performance trend from history. |
| **Predict** | Same RandomForest pipeline as before; adds **grading mode**, **relative class average**, dynamic **recommendations**, Plotly charts (cohort comparison, study sweep, habit radar). |
| **Target Score Planner** | **SciPy L-BFGS-B** optimization over study hours, attendance, and assignment % to approach a target mark using the **real model**. |
| **Analytics** | Correlation heatmap (sample cohort) + **RandomForest feature importances**. |
| **Account** | Profile summary and security notes (ephemeral DB on cloud hosts). |

## Tech stack

Python 3.10+, Streamlit, pandas, numpy, scikit-learn, joblib, matplotlib, **plotly**, **scipy**, **bcrypt**, SQLite (`sqlite3`).

## Folder structure

```text
student-performance-predictor/
├── app/
│   ├── main.py              # Entry: auth gate, navigation, pages
│   ├── auth.py              # bcrypt + validation + register/login
│   ├── database.py          # SQLite schema, CRUD, prediction history
│   ├── predictor.py         # Model load + predict + feature importances
│   ├── preprocessing.py     # Feature frame + scaler input
│   ├── visualization.py     # Plotly (+ optional matplotlib helpers)
│   ├── grading.py           # Absolute table + relative vs class average
│   ├── recommendations.py # Rule-based improvement tips
│   ├── planner.py           # Target-marks optimizer (model-in-the-loop)
│   ├── ui_components.py     # CSS injection, headers, metrics
│   └── utils.py             # Paths (project root, database file)
├── models/
│   ├── student_model.pkl
│   └── scaler.pkl
├── database/
│   └── students.db          # Created automatically (gitignored)
├── data/
│   └── sample_student_data.csv
├── assets/
│   ├── screenshots/
│   └── styles/custom.css
├── notebooks/
│   └── exploration.ipynb
├── requirements.txt
├── runtime.txt
├── README.md
└── .gitignore
```

## Installation

```bash
cd student-performance-predictor
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

## Run locally

```bash
streamlit run app/main.py
```

1. **Create Account** once (username, full name, password).  
2. **Sign In**.  
3. Use sidebar: **Dashboard**, **Predict Performance**, **Target Score Planner**, **Analytics**, **Account / Profile**, **Logout**.

## Authentication (how it works)

- On sign-up, passwords are hashed with **bcrypt** (`auth.hash_password`); only the **hash** is stored (`users.password_hash`).
- Sign-in loads the row by **case-insensitive username** (`database.get_user_by_username`) and verifies with `bcrypt.checkpw`.
- Streamlit **`st.session_state`** holds `authenticated` and `user` (`id`, `username`, `full_name`) for the browser session. **Logout** clears that state.
- **SQLite** file path: `database/students.db` (directory created on first run). **Prediction history** is appended after each successful prediction when logged in.

## Grading (how it works)

### Absolute marking

Fixed percentage bands (see `grading.absolute_grade`): e.g. 90+ → **A+**, 86–89 → **A**, …, 49 or below → **F**. Independent of other students.

### Relative marking

Compares **predicted marks** to the **class average** you enter. Standing **above** the average improves the relative letter grade even when raw marks are modest (e.g. 49 vs average 45 → around **C**, **Pass**). Far **below** average yields weaker grades (e.g. 60 vs 75 → **D**). **Pass/Fail** in the UI: **F** = Fail; other letters = Pass for this educational demo.

Optional **σ (class spread)** slider shapes how aggressively gaps translate to grade steps.

## Target planner (how it works)

`planner.plan_for_target` fixes sleep, prior marks, participation, internet, and extras from your inputs, then **minimizes** \((\hat{y} - \text{target})^2\) over **study hours**, **attendance**, and **assignment completion** with realistic bounds using **scipy.optimize.minimize** (L-BFGS-B). The objective calls the **same** `predict_marks_from_preprocessed` path as live predictions.

## Deployment

Paths are **always relative** to the project root via `app/utils.py`.

### Streamlit Community Cloud

- Main file: `app/main.py`  
- `requirements.txt` must include **plotly**, **bcrypt**, **scipy**.  
- **SQLite** on Cloud is **ephemeral** unless you attach persistent storage — users may need to re-register after redeploys.

### Render

- **Build:** `pip install -r requirements.txt`  
- **Start:** `streamlit run app/main.py --server.port $PORT --server.address 0.0.0.0`  
- For a durable DB, mount a **persistent disk** and symlink or set env for DB path (advanced).

## Screenshots

Add PNGs under `assets/screenshots/` after you run the app.

## Future improvements

- Email verification / password reset  
- External auth (OAuth)  
- Hosted PostgreSQL for multi-instance deployments  
- Export prediction PDF reports  

## License

Educational use.
