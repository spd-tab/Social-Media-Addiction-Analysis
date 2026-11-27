export interface NumericLimit {
  min: number;
  max: number;
  step?: number;
  default?: number;
}

export interface ApiOptionsResponse {
  genders: string[];
  academic_levels: string[];
  platforms: string[];
  limits: {
    age: NumericLimit;
    avg_daily_usage_hours: NumericLimit;
    sleep_hours_per_night: NumericLimit;
    mental_health_score: NumericLimit;
    conflicts_over_social_media: NumericLimit;
  };
}

export interface AnalyzeRequestPayload {
  age: number;
  gender: string;
  academic_level: string;
  avg_daily_usage_hours: number;
  most_used_platform: string;
  sleep_hours_per_night: number;
  mental_health_score: number;
  conflicts_over_social_media: number;
}

export interface AnalyzeResponse {
  addiction: {
    score: number;
    level: string;
    percentile: number;
    dataset_avg: number;
  };
  academic_impact: {
    probability: number;
    label: string;
  };
  comparisons: Array<{
    metric: string;
    unit: string;
    you: number;
    dataset_avg: number;
    peer_avg: number;
  }>;
  radar: {
    labels: string[];
    you: number[];
    dataset_avg: number[];
  };
  usage_curve: Array<{
    hours: number;
    score: number;
  }>;
  sleep_curve: Array<{
    hours: number;
    score: number;
  }>;
  what_if: Array<{
    scenario: string;
    new_score: number;
    change: number;
    new_level: string;
  }>;
  platform: {
    name: string;
    avg_addiction: number;
    rank_of_total: string | number;
    users: number;
  };
  similar_users: {
    count: number;
    avg_addiction: number;
    pct_affected: number;
  };
  same_risk_level: {
    count: number;
    pct: number;
  };
  insights: string[];
}

export interface DatasetOverviewTotals {
  total_students?: number;
  students?: number;
  count?: number;
  avg_addiction?: number;
  avg_score?: number;
  avg_usage?: number;
  avg_daily_usage_hours?: number;
  avg_sleep?: number;
  avg_sleep_hours?: number;
  pct_affected?: number;
  academics_affected_pct?: number;
  [key: string]: unknown;
}

export interface DatasetGroupRow {
  label: string;
  count?: number;
  avg_addiction: number;
  pct_affected?: number;
}

export interface DatasetOverviewResponse {
  totals: DatasetOverviewTotals;
  risk_distribution: Array<{
    level: string;
    count: number;
    pct: number;
  }>;
  score_distribution: Array<{
    score: number | string;
    count: number;
  }>;
  platforms: Array<{
    name: string;
    count: number;
    avg_addiction: number;
    avg_usage: number;
    pct_affected: number;
  }>;
  gender: Array<Record<string, unknown>>;
  academic_level: Array<Record<string, unknown>>;
  age: Array<Record<string, unknown>>;
  usage_buckets: Array<{
    bucket: string;
    count: number;
    avg_addiction: number;
    pct_affected: number;
  }>;
  sleep_buckets: Array<{
    bucket: string;
    count: number;
    avg_addiction: number;
    pct_affected: number;
  }>;
  correlations: Array<{
    feature: string;
    r: number;
  }>;
  feature_importance: Array<{
    feature: string;
    importance: number;
  }>;
  model_metrics?: Record<string, unknown>;
}

export interface ModelInfoResponse {
  model_name?: string;
  algorithm?: string;
  model?: string;
  metrics?: Record<string, unknown>;
  model_metrics?: Record<string, unknown>;
  r2?: number;
  mae?: number;
  rmse?: number;
  accuracy?: number;
  feature_importance?: Array<{
    feature: string;
    importance: number;
  }>;
  [key: string]: unknown;
}

export interface SavedAnalysisRecord {
  id: string;
  date: string;
  score: number;
  level: string;
  inputs: AnalyzeRequestPayload;
  analysis?: AnalyzeResponse;
}

export interface UserProfile {
  name: string;
  avatarColor: string;
  apiUrl: string;
}
