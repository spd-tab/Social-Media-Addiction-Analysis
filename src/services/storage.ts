import { BASE_URL, normalizeBaseUrl } from '../config/api';
import {
  AnalyzeRequestPayload,
  AnalyzeResponse,
  SavedAnalysisRecord,
  UserProfile,
} from '../types/api';

const PROFILE_KEY = 'smaa_profile_v1';
const LATEST_KEY = 'smaa_latest_result_v1';
const HISTORY_KEY = 'smaa_history_v1';
const MAX_HISTORY_ITEMS = 50;

export const AVATAR_COLORS = [
  { id: 'blue', label: 'Cobalt', hex: '#2563EB', softBg: '#DBE1FF' },
  { id: 'navy', label: 'Deep Blue', hex: '#004AC6', softBg: '#DBE1FF' },
  { id: 'teal', label: 'Teal', hex: '#0D9488', softBg: '#CCFBF1' },
  { id: 'amber', label: 'Amber', hex: '#D97706', softBg: '#FEF3C7' },
  { id: 'orange', label: 'Burnt Orange', hex: '#EA580C', softBg: '#FFDBCD' },
  { id: 'slate', label: 'Slate', hex: '#334155', softBg: '#E2E8F0' },
] as const;

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Elena',
  avatarColor: AVATAR_COLORS[0].hex,
  apiUrl: BASE_URL,
};

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : DEFAULT_PROFILE.name,
      avatarColor:
        typeof parsed.avatarColor === 'string' && parsed.avatarColor
          ? parsed.avatarColor
          : DEFAULT_PROFILE.avatarColor,
      apiUrl:
        typeof parsed.apiUrl === 'string' && parsed.apiUrl.trim()
          ? normalizeBaseUrl(parsed.apiUrl)
          : BASE_URL,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    const normalized: UserProfile = {
      ...profile,
      apiUrl: normalizeBaseUrl(profile.apiUrl),
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage quota failures
  }
}

export function loadLatestResult(): SavedAnalysisRecord | null {
  try {
    const raw = localStorage.getItem(LATEST_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedAnalysisRecord;
    if (!parsed || typeof parsed.score !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLatestResult(record: SavedAnalysisRecord | null): void {
  try {
    if (!record) {
      localStorage.removeItem(LATEST_KEY);
    } else {
      localStorage.setItem(LATEST_KEY, JSON.stringify(record));
    }
  } catch {
    // ignore storage quota failures
  }
}

export function loadHistory(): SavedAnalysisRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedAnalysisRecord[]).slice(0, MAX_HISTORY_ITEMS) : [];
  } catch {
    return [];
  }
}

export function saveHistory(history: SavedAnalysisRecord[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    // If full analysis payloads exceed quota, strip nested analysis objects from older items
    try {
      const compact = history.slice(0, MAX_HISTORY_ITEMS).map((item, idx) =>
        idx < 5 ? item : { id: item.id, date: item.date, score: item.score, level: item.level, inputs: item.inputs }
      );
      localStorage.setItem(HISTORY_KEY, JSON.stringify(compact));
    } catch {
      // ignore
    }
  }
}

export function createSavedRecord(
  inputs: AnalyzeRequestPayload,
  analysis: AnalyzeResponse
): SavedAnalysisRecord {
  const now = new Date();
  return {
    id: `rec_${now.getTime()}`,
    date: now.toISOString(),
    score: Number(analysis.addiction.score),
    level: analysis.addiction.level,
    inputs,
    analysis,
  };
}

export function clearStoredAnalysisData(): void {
  try {
    localStorage.removeItem(LATEST_KEY);
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatRecordDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const now = new Date();
  const isToday =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (isToday) return `Today, ${timeStr}`;
  const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `${dateStr}, ${timeStr}`;
}

export function formatShortAxisDate(iso: string, isLatest: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  if (isLatest) {
    const now = new Date();
    if (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    ) {
      return 'Today';
    }
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}
