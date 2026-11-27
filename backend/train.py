"""Train models on dataset.csv and precompute dataset-level statistics.

Run once:  python train.py
Outputs:   model.joblib, stats.json
"""
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import Ridge
from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

CAT = ["Gender", "Academic_Level", "Most_Used_Platform"]
NUM = ["Age", "Avg_Daily_Usage_Hours", "Sleep_Hours_Per_Night",
       "Mental_Health_Score", "Conflicts_Over_Social_Media"]
FEATURES = CAT + NUM
RISK_BINS = [(0, 4, "Low"), (5, 6, "Moderate"), (7, 8, "High"), (9, 10, "Severe")]


def risk_level(score: float) -> str:
    s = round(score)
    for lo, hi, name in RISK_BINS:
        if lo <= s <= hi:
            return name
    return "Severe"


def make_pipe(model):
    pre = ColumnTransformer(
        [("cat", OneHotEncoder(handle_unknown="ignore"), CAT)],
        remainder="passthrough",
    )
    return Pipeline([("pre", pre), ("model", model)])


def main():
    df = pd.read_csv("dataset.csv").dropna()
    df["Affected"] = (df["Affects_Academic_Performance"] == "Yes").astype(int)
    X, y_reg, y_clf = df[FEATURES], df["Addicted_Score"], df["Affected"]

    X_tr, X_te, yr_tr, yr_te, yc_tr, yc_te = train_test_split(
        X, y_reg, y_clf, test_size=0.2, random_state=42, stratify=y_clf)

    reg = make_pipe(Ridge(alpha=1.0))
    clf = make_pipe(RandomForestClassifier(300, min_samples_leaf=2, random_state=42))
    reg.fit(X_tr, yr_tr)
    clf.fit(X_tr, yc_tr)

    metrics = {
        "regression": {
            "model": "Ridge Linear Regression",
            "r2": round(r2_score(yr_te, reg.predict(X_te)), 3),
            "mae": round(mean_absolute_error(yr_te, reg.predict(X_te)), 3),
        },
        "classification": {
            "model": "Random Forest Classifier",
            "accuracy": round(accuracy_score(yc_te, clf.predict(X_te)), 3),
            "f1": round(f1_score(yc_te, clf.predict(X_te)), 3),
        },
        "train_rows": int(len(X_tr)), "test_rows": int(len(X_te)),
    }

    # Refit on all data for deployment
    reg.fit(X, y_reg)
    clf.fit(X, y_clf)

    # Feature importance: |coefficient| x feature std (comparable across features),
    # one-hot columns folded back to the original feature
    names = reg.named_steps["pre"].get_feature_names_out()
    coefs = np.abs(reg.named_steps["model"].coef_)
    Xt = reg.named_steps["pre"].transform(X)
    Xt = Xt.toarray() if hasattr(Xt, "toarray") else np.asarray(Xt)
    imp = coefs * Xt.std(axis=0)
    imp = imp / imp.sum()
    fi = {f: 0.0 for f in FEATURES}
    for n, v in zip(names, imp):
        raw = n.split("__", 1)[1]
        for f in FEATURES:
            if raw == f or raw.startswith(f + "_"):
                fi[f] += float(v)
                break
    feature_importance = [{"feature": k, "importance": round(v, 4)}
                          for k, v in sorted(fi.items(), key=lambda kv: -kv[1])]

    # ---------- dataset-level stats ----------
    df["Risk"] = df["Addicted_Score"].apply(risk_level)
    n = len(df)

    def grp(col):
        g = df.groupby(col).agg(
            count=("Addicted_Score", "size"),
            avg_addiction=("Addicted_Score", "mean"),
            avg_usage=("Avg_Daily_Usage_Hours", "mean"),
            avg_sleep=("Sleep_Hours_Per_Night", "mean"),
            pct_affected=("Affected", "mean"),
        ).reset_index().rename(columns={col: "name"})
        g["avg_addiction"] = g["avg_addiction"].round(2)
        g["avg_usage"] = g["avg_usage"].round(2)
        g["avg_sleep"] = g["avg_sleep"].round(2)
        g["pct_affected"] = (g["pct_affected"] * 100).round(1)
        return g.sort_values("count", ascending=False).to_dict("records")

    def bucket(col, edges, labels):
        b = pd.cut(df[col], bins=edges, labels=labels, right=False)
        g = df.groupby(b, observed=True).agg(
            count=("Addicted_Score", "size"),
            avg_addiction=("Addicted_Score", "mean"),
            pct_affected=("Affected", "mean")).reset_index()
        return [{"bucket": str(r[col]), "count": int(r["count"]),
                 "avg_addiction": round(r["avg_addiction"], 2),
                 "pct_affected": round(r["pct_affected"] * 100, 1)}
                for _, r in g.iterrows()]

    corr = df[NUM + ["Addicted_Score"]].corr()["Addicted_Score"].drop("Addicted_Score")
    risk_order = [r[2] for r in RISK_BINS]

    stats = {
        "totals": {
            "records": n,
            "avg_usage": round(df["Avg_Daily_Usage_Hours"].mean(), 2),
            "avg_sleep": round(df["Sleep_Hours_Per_Night"].mean(), 2),
            "avg_mental_health": round(df["Mental_Health_Score"].mean(), 2),
            "avg_conflicts": round(df["Conflicts_Over_Social_Media"].mean(), 2),
            "avg_addiction": round(df["Addicted_Score"].mean(), 2),
            "pct_affected_academics": round(df["Affected"].mean() * 100, 1),
            "pct_high_or_severe": round(df["Risk"].isin(["High", "Severe"]).mean() * 100, 1),
        },
        "risk_distribution": [{"level": r, "count": int((df["Risk"] == r).sum()),
                               "pct": round((df["Risk"] == r).mean() * 100, 1)}
                              for r in risk_order],
        "score_distribution": [{"score": int(k), "count": int(v)}
                               for k, v in df["Addicted_Score"].value_counts().sort_index().items()],
        "platforms": grp("Most_Used_Platform"),
        "gender": grp("Gender"),
        "academic_level": grp("Academic_Level"),
        "age": grp("Age"),
        "usage_buckets": bucket("Avg_Daily_Usage_Hours", [0, 3, 4, 5, 6, 7, 20],
                                ["<3h", "3-4h", "4-5h", "5-6h", "6-7h", "7h+"]),
        "sleep_buckets": bucket("Sleep_Hours_Per_Night", [0, 5, 6, 7, 8, 20],
                                ["<5h", "5-6h", "6-7h", "7-8h", "8h+"]),
        "correlations": [{"feature": k, "r": round(float(v), 3)}
                         for k, v in corr.sort_values(key=abs, ascending=False).items()],
        "feature_importance": feature_importance,
        "model_metrics": metrics,
        # raw columns used at inference time for percentiles / comparisons
        "ranges": {c: [float(df[c].min()), float(df[c].max())] for c in NUM + ["Addicted_Score"]},
        "options": {
            "gender": sorted(df["Gender"].unique().tolist()),
            "academic_level": ["High School", "Undergraduate", "Graduate"],
            "platform": df["Most_Used_Platform"].value_counts().index.tolist(),
        },
    }

    joblib.dump({"reg": reg, "clf": clf}, "model.joblib")
    with open("stats.json", "w") as f:
        json.dump(stats, f, indent=2)
    print("Saved model.joblib and stats.json")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
