"""Social Media Addiction Analysis - Flask API.

Run:  python train.py   (once)   then   python app.py
"""
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS

from train import CAT, FEATURES, NUM, risk_level

BASE = Path(__file__).parent
app = Flask(__name__)
CORS(app)  # lets the AI Studio / browser front-end call this API

models = joblib.load(BASE / "model.joblib")
REG, CLF = models["reg"], models["clf"]
STATS = json.loads((BASE / "stats.json").read_text())
DF = pd.read_csv(BASE / "dataset.csv").dropna()
DF["Affected"] = (DF["Affects_Academic_Performance"] == "Yes").astype(int)

OPT = STATS["options"]
LIMITS = {  # (min, max) accepted from the user
    "age": (13, 60),
    "avg_daily_usage_hours": (0, 16),
    "sleep_hours_per_night": (2, 12),
    "mental_health_score": (1, 10),
    "conflicts_over_social_media": (0, 10),
}
COLMAP = {
    "age": "Age", "gender": "Gender", "academic_level": "Academic_Level",
    "avg_daily_usage_hours": "Avg_Daily_Usage_Hours",
    "most_used_platform": "Most_Used_Platform",
    "sleep_hours_per_night": "Sleep_Hours_Per_Night",
    "mental_health_score": "Mental_Health_Score",
    "conflicts_over_social_media": "Conflicts_Over_Social_Media",
}


# ---------------------------------------------------------------- helpers
def validate(payload):
    errors, clean = [], {}
    for key, (lo, hi) in LIMITS.items():
        try:
            v = float(payload[key])
        except (KeyError, TypeError, ValueError):
            errors.append(f"'{key}' is required and must be a number")
            continue
        if not lo <= v <= hi:
            errors.append(f"'{key}' must be between {lo} and {hi}")
        clean[key] = v
    for key, allowed in [("gender", OPT["gender"]),
                         ("academic_level", OPT["academic_level"]),
                         ("most_used_platform", OPT["platform"])]:
        if payload.get(key) not in allowed:
            errors.append(f"'{key}' must be one of {allowed}")
        clean[key] = payload.get(key)
    return clean, errors


def to_row(clean):
    return pd.DataFrame([{COLMAP[k]: v for k, v in clean.items()}])[FEATURES]


def predict_score(clean):
    return float(np.clip(REG.predict(to_row(clean))[0], 1, 10))


def with_change(clean, **changes):
    c = dict(clean)
    c.update(changes)
    return c


def norm(col, value):
    lo, hi = STATS["ranges"][col]
    return round(float(np.clip((value - lo) / (hi - lo), 0, 1)) * 100, 1)


def build_insights(clean, score, level, p_aff, pct_rank):
    t = STATS["totals"]
    tips = []
    u, s = clean["avg_daily_usage_hours"], clean["sleep_hours_per_night"]
    if u > t["avg_usage"] + 0.5:
        tips.append(f"You use social media {u - t['avg_usage']:.1f} h/day more than the average student in the dataset ({t['avg_usage']} h).")
    elif u < t["avg_usage"] - 0.5:
        tips.append(f"Your usage is {t['avg_usage'] - u:.1f} h/day below the dataset average - a healthy sign.")
    if s < 6.5:
        tips.append(f"You sleep {s:.1f} h per night; students sleeping under 6 h show the highest addiction scores.")
    elif s >= 7.5:
        tips.append("Your sleep is in the healthy 7-8+ hour range, which is linked to lower addiction scores.")
    if clean["conflicts_over_social_media"] >= 3:
        tips.append("Frequent conflicts over social media are the strongest behavioural warning sign in the data.")
    if clean["mental_health_score"] <= 5:
        tips.append("A low mental-health rating goes with higher addiction in this dataset - consider talking to someone you trust or a counsellor.")
    if p_aff >= 0.5:
        tips.append(f"Your profile resembles students who report that social media hurts their academics ({p_aff * 100:.0f}% likelihood).")
    tips.append(f"Your predicted score places you higher than {pct_rank:.0f}% of students in the dataset.")
    return tips


# ----------------------------------------------------------------- routes
@app.get("/api/health")
def health():
    return jsonify(status="ok", records=len(DF))


@app.get("/api/options")
def options():
    return jsonify(options=OPT, limits=LIMITS)


@app.post("/api/analyze")
def analyze():
    payload = request.get_json(silent=True) or {}
    clean, errors = validate(payload)
    if errors:
        return jsonify(error="Invalid input", details=errors), 400

    row = to_row(clean)
    score = predict_score(clean)
    level = risk_level(score)
    p_aff = float(CLF.predict_proba(row)[0][1])
    pct_rank = float((DF["Addicted_Score"] < score).mean() * 100)
    t = STATS["totals"]

    # Compare against dataset average and against students at the same academic level
    peers = DF[DF["Academic_Level"] == clean["academic_level"]]
    comparisons = []
    for label, key, col, unit in [
        ("Daily usage", "avg_daily_usage_hours", "Avg_Daily_Usage_Hours", "h"),
        ("Sleep", "sleep_hours_per_night", "Sleep_Hours_Per_Night", "h"),
        ("Mental health", "mental_health_score", "Mental_Health_Score", "/10"),
        ("Conflicts", "conflicts_over_social_media", "Conflicts_Over_Social_Media", ""),
    ]:
        comparisons.append({
            "metric": label, "unit": unit, "you": clean[key],
            "dataset_avg": round(float(DF[col].mean()), 2),
            "peer_avg": round(float(peers[col].mean()), 2),
        })
    comparisons.append({"metric": "Addiction score", "unit": "/10", "you": round(score, 2),
                        "dataset_avg": t["avg_addiction"],
                        "peer_avg": round(float(peers["Addicted_Score"].mean()), 2)})

    radar = {
        "labels": ["Usage", "Sleep", "Mental health", "Conflicts", "Addiction"],
        "you": [norm("Avg_Daily_Usage_Hours", clean["avg_daily_usage_hours"]),
                norm("Sleep_Hours_Per_Night", clean["sleep_hours_per_night"]),
                norm("Mental_Health_Score", clean["mental_health_score"]),
                norm("Conflicts_Over_Social_Media", clean["conflicts_over_social_media"]),
                norm("Addicted_Score", score)],
        "dataset_avg": [norm("Avg_Daily_Usage_Hours", DF["Avg_Daily_Usage_Hours"].mean()),
                        norm("Sleep_Hours_Per_Night", DF["Sleep_Hours_Per_Night"].mean()),
                        norm("Mental_Health_Score", DF["Mental_Health_Score"].mean()),
                        norm("Conflicts_Over_Social_Media", DF["Conflicts_Over_Social_Media"].mean()),
                        norm("Addicted_Score", DF["Addicted_Score"].mean())],
    }

    # Score as daily usage changes, everything else fixed (line chart)
    usage_curve = [{"hours": h, "score": round(predict_score(with_change(clean, avg_daily_usage_hours=float(h))), 2)}
                   for h in range(1, 10)]

    # Same for sleep
    sleep_curve = [{"hours": h, "score": round(predict_score(with_change(clean, sleep_hours_per_night=float(h))), 2)}
                   for h in range(4, 11)]

    # What-if scenarios (bar chart)
    scenarios = []
    for name, change in [
        ("Use 1 h less per day", {"avg_daily_usage_hours": max(clean["avg_daily_usage_hours"] - 1, 0)}),
        ("Use 2 h less per day", {"avg_daily_usage_hours": max(clean["avg_daily_usage_hours"] - 2, 0)}),
        ("Sleep 1 h more", {"sleep_hours_per_night": min(clean["sleep_hours_per_night"] + 1, 12)}),
        ("Fewer conflicts (-1)", {"conflicts_over_social_media": max(clean["conflicts_over_social_media"] - 1, 0)}),
        ("All three together", {
            "avg_daily_usage_hours": max(clean["avg_daily_usage_hours"] - 1, 0),
            "sleep_hours_per_night": min(clean["sleep_hours_per_night"] + 1, 12),
            "conflicts_over_social_media": max(clean["conflicts_over_social_media"] - 1, 0)}),
    ]:
        new = predict_score(with_change(clean, **change))
        scenarios.append({"scenario": name, "new_score": round(new, 2),
                          "change": round(new - score, 2), "new_level": risk_level(new)})

    # Platform context
    plat = next(p for p in STATS["platforms"] if p["name"] == clean["most_used_platform"])
    rank = 1 + sum(p["avg_addiction"] > plat["avg_addiction"] for p in STATS["platforms"])

    # Students with a similar profile
    sim = DF[(DF["Most_Used_Platform"] == clean["most_used_platform"]) &
             (DF["Avg_Daily_Usage_Hours"].between(clean["avg_daily_usage_hours"] - 1,
                                                  clean["avg_daily_usage_hours"] + 1))]
    same_level = int((DF["Addicted_Score"].round().map(risk_level) == level).sum())

    return jsonify({
        "input": clean,
        "addiction": {"score": round(score, 1), "level": level,
                      "percentile": round(pct_rank, 1),
                      "dataset_avg": t["avg_addiction"]},
        "academic_impact": {"probability": round(p_aff, 3),
                            "label": "Likely affected" if p_aff >= 0.5 else "Unlikely affected"},
        "comparisons": comparisons,
        "radar": radar,
        "usage_curve": usage_curve,
        "sleep_curve": sleep_curve,
        "what_if": scenarios,
        "platform": {"name": plat["name"], "avg_addiction": plat["avg_addiction"],
                     "rank_of_total": f"{rank} of {len(STATS['platforms'])}",
                     "users": plat["count"]},
        "similar_users": {
            "count": int(len(sim)),
            "avg_addiction": round(float(sim["Addicted_Score"].mean()), 2) if len(sim) else None,
            "pct_affected": round(float(sim["Affected"].mean() * 100), 1) if len(sim) else None},
        "same_risk_level": {"count": same_level,
                            "pct": round(same_level / len(DF) * 100, 1)},
        "insights": build_insights(clean, score, level, p_aff, pct_rank),
    })


@app.get("/api/dataset/overview")
def dataset_overview():
    return jsonify(STATS)


@app.get("/api/model/info")
def model_info():
    return jsonify(metrics=STATS["model_metrics"],
                   feature_importance=STATS["feature_importance"])


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
