import { normalizeBaseUrl } from '../config/api';
import {
  AnalyzeRequestPayload,
  AnalyzeResponse,
  ApiOptionsResponse,
  DatasetOverviewResponse,
  ModelInfoResponse,
  NumericLimit,
} from '../types/api';

export class ApiValidationError extends Error {
  details: string[];
  status: number;

  constructor(details: string[], status = 400) {
    super(details.join('; ') || 'Validation failed');
    this.name = 'ApiValidationError';
    this.details = details;
    this.status = status;
  }
}

export class ApiConnectionError extends Error {
  url: string;
  status?: number;

  constructor(message: string, url: string, status?: number) {
    super(message);
    this.name = 'ApiConnectionError';
    this.url = url;
    this.status = status;
  }
}

async function requestJson<T>(
  baseUrl: string,
  path: string,
  init?: RequestInit
): Promise<T> {
  const cleanBase = normalizeBaseUrl(baseUrl);
  const url = `${cleanBase}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiConnectionError(
      `Could not reach the Flask API at ${cleanBase}. Check that the server is running and CORS is enabled.`,
      url
    );
  }

  let body: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  if (response.status === 400) {
    const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const rawDetails = obj.details ?? obj.errors ?? obj.error ?? obj.message;
    let details: string[] = [];
    if (Array.isArray(rawDetails)) {
      details = rawDetails.map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          if (rec.field && rec.message) return `${String(rec.field)}: ${String(rec.message)}`;
          if (rec.message) return String(rec.message);
          return JSON.stringify(item);
        }
        return String(item);
      });
    } else if (typeof rawDetails === 'string') {
      details = [rawDetails];
    } else {
      details = ['Invalid input values. Please check your entries and try again.'];
    }
    throw new ApiValidationError(details, 400);
  }

  if (!response.ok) {
    const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const serverMsg =
      typeof obj.error === 'string'
        ? obj.error
        : typeof obj.message === 'string'
          ? obj.message
          : `Server responded with status ${response.status}`;
    throw new ApiConnectionError(serverMsg, url, response.status);
  }

  return body as T;
}

function parseLimit(
  source: Record<string, unknown>,
  keys: string[],
  fallback: NumericLimit
): NumericLimit {
  for (const key of keys) {
    const candidate = source[key];
    if (candidate && typeof candidate === 'object') {
      const rec = candidate as Record<string, unknown>;
      const min = typeof rec.min === 'number' ? rec.min : fallback.min;
      const max = typeof rec.max === 'number' ? rec.max : fallback.max;
      const step = typeof rec.step === 'number' ? rec.step : fallback.step;
      const def = typeof rec.default === 'number' ? rec.default : fallback.default;
      return { min, max, step, default: def };
    }
  }
  return fallback;
}

function parseStringArray(source: Record<string, unknown>, keys: string[]): string[] {
  for (const key of keys) {
    const val = source[key];
    if (Array.isArray(val) && val.length > 0) {
      return val.map((item) => String(item));
    }
  }
  return [];
}

export async function getOptions(baseUrl: string): Promise<ApiOptionsResponse> {
  const raw = await requestJson<Record<string, unknown>>(baseUrl, '/api/options', {
    method: 'GET',
  });

  const limitsObj =
    raw.limits && typeof raw.limits === 'object'
      ? (raw.limits as Record<string, unknown>)
      : raw.ranges && typeof raw.ranges === 'object'
        ? (raw.ranges as Record<string, unknown>)
        : raw;

  return {
    genders: parseStringArray(raw, ['genders', 'gender', 'gender_options']),
    academic_levels: parseStringArray(raw, [
      'academic_levels',
      'academic_level',
      'academic_level_options',
    ]),
    platforms: parseStringArray(raw, [
      'platforms',
      'most_used_platform',
      'most_used_platforms',
      'platform_options',
    ]),
    limits: {
      age: parseLimit(limitsObj, ['age'], { min: 18, max: 60, step: 1, default: 21 }),
      avg_daily_usage_hours: parseLimit(
        limitsObj,
        ['avg_daily_usage_hours', 'daily_usage_hours', 'usage_hours', 'usage'],
        { min: 0, max: 12, step: 0.1, default: 5.0 }
      ),
      sleep_hours_per_night: parseLimit(
        limitsObj,
        ['sleep_hours_per_night', 'sleep_hours', 'sleep'],
        { min: 3, max: 10, step: 0.1, default: 7.0 }
      ),
      mental_health_score: parseLimit(
        limitsObj,
        ['mental_health_score', 'mental_health'],
        { min: 1, max: 10, step: 1, default: 6 }
      ),
      conflicts_over_social_media: parseLimit(
        limitsObj,
        ['conflicts_over_social_media', 'conflicts'],
        { min: 0, max: 5, step: 1, default: 2 }
      ),
    },
  };
}

export async function postAnalyze(
  baseUrl: string,
  payload: AnalyzeRequestPayload
): Promise<AnalyzeResponse> {
  return requestJson<AnalyzeResponse>(baseUrl, '/api/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getDatasetOverview(
  baseUrl: string
): Promise<DatasetOverviewResponse> {
  return requestJson<DatasetOverviewResponse>(baseUrl, '/api/dataset/overview', {
    method: 'GET',
  });
}

export async function getModelInfo(baseUrl: string): Promise<ModelInfoResponse> {
  return requestJson<ModelInfoResponse>(baseUrl, '/api/model/info', {
    method: 'GET',
  });
}
