/**
 * Thin fetch wrapper. Cookies carry the session (HTTP-only, set by the server); the CSRF token
 * is held in memory only (never localStorage) and re-fetched from /auth/me on page load.
 */
let csrfToken: string | null = null;
export const setCsrf = (t: string | null) => { csrfToken = t; };

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string[]>;
  constructor(message: string, status: number, fields?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const method = init.method ?? 'GET';
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'include',
      signal: init.signal,
      headers: {
        ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(csrfToken && method !== 'GET' ? { 'X-CSRF-Token': csrfToken } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? 'Something went wrong.', res.status, data.fields);
  return data as T;
}

export type DataSource = 'mal' | 'fallback';

export interface AnimeCard {
  malId: number; title: string; titleEn: string | null; image: string | null;
  year: number | null; season: string | null; type: string | null; episodes: number | null;
  status: string | null; malScore: number | null; malRank: number | null; malPopularity: number | null;
  genres: string[]; synopsis: string | null;
}
export interface AnimeDetail extends AnimeCard {
  alternativeTitles: { english: string | null; japanese: string | null; synonyms: string[] };
  background: string | null; studios: string[]; source: string | null; startDate: string | null; endDate: string | null;
  pictures: string[]; scoringUsers: number | null;
  related: Array<AnimeCard & { relation: string; relationLabel: string }>;
  recommendations: Array<AnimeCard & { votes: number }>;
}
export interface Collection { label: string; origin: string; items: AnimeCard[] }
export type WatchStatus = 'WATCHING' | 'COMPLETED' | 'ON_HOLD' | 'DROPPED' | 'PLAN_TO_WATCH';
export const STATUS_LABEL: Record<WatchStatus, string> = {
  WATCHING: 'Watching', COMPLETED: 'Completed', ON_HOLD: 'On hold', DROPPED: 'Dropped', PLAN_TO_WATCH: 'Plan to watch',
};
export interface ListItem {
  id: string; malId: number; title: string; image: string | null; type: string | null; year: number | null;
  totalEpisodes: number | null; status: WatchStatus; watchedEpisodes: number; progress: number | null;
  personalRating: number | null; startDate: string | null; completionDate: string | null; notes: string | null;
}
