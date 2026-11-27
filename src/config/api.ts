export const BASE_URL = 'https://social-media-addiction-analysis.onrender.com';

export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return BASE_URL;
  return trimmed.replace(/\/+$/, '');
}
