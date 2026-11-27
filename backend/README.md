# Social Media Addiction Analysis - Flask backend

    pip install -r requirements.txt
    python train.py      # trains models, writes model.joblib + stats.json
    python app.py        # API on http://localhost:5000

| Method | Endpoint | Purpose |
|---|---|---|
| GET  | /api/health | liveness check |
| GET  | /api/options | dropdown values + allowed input ranges |
| POST | /api/analyze | personal analysis (JSON body below) |
| GET  | /api/dataset/overview | all dataset-level stats for page 4 |
| GET  | /api/model/info | model metrics + feature importance |

POST /api/analyze body:

    {"age":20,"gender":"Female","academic_level":"Undergraduate",
     "avg_daily_usage_hours":6.5,"most_used_platform":"TikTok",
     "sleep_hours_per_night":5.5,"mental_health_score":5,
     "conflicts_over_social_media":4}

Deploy (so AI Studio can reach it): Render / PythonAnywhere / Railway.
Start command: `gunicorn app:app`. Commit model.joblib + stats.json + dataset.csv.
