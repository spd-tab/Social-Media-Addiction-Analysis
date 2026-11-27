export const BASE_URL = 'http://localhost:5000';

export function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return BASE_URL;
  return trimmed.replace(/\/+$/, '');
}
