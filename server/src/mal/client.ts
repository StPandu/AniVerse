import { config } from '../config.js';
import { logger } from '../lib/logger.js';
import { FALLBACK_ANIME } from './fallback.js';

const BASE = 'https://api.myanimelist.net/v2';

/** Fields requested for list views / cards. Only fields documented by the MAL v2 API. */
export const LIST_FIELDS = 'id,title,alternative_titles,main_picture,start_date,mean,rank,popularity,num_episodes,media_type,status,genres,start_season,synopsis';
/** Fields for the detail page. related_anime and recommendations are only valid on the details endpoint. */
export const DETAIL_FIELDS =
  LIST_FIELDS +
  ',end_date,studios,source,background,pictures,related_anime,recommendations,num_list_users,num_scoring_users,average_episode_duration,rating';

export type DataSource = 'mal' | 'fallback';
export type MalResult<T> = { data: T; source: DataSource; cached: boolean; stale?: boolean; notice?: string };

export class MalError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

type CacheEntry = { at: number; ttl: number; value: unknown };
const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();

export const malConfigured = () => !!config.MAL_CLIENT_ID;

// Courtesy rate limit: at most ~3 concurrent outbound requests, so bursts of page loads
// cannot get the app throttled by MAL.
let active = 0;
const waiters: Array<() => void> = [];
async function slot() {
  if (active >= 3) await new Promise<void>((r) => waiters.push(r));
  active++;
  return () => {
    active--;
    waiters.shift()?.();
  };
}

async function malFetch<T>(path: string, params: Record<string, string | number | undefined>, ttlMs: number): Promise<{ value: T; cached: boolean; stale: boolean }> {
  if (!config.MAL_CLIENT_ID) throw new MalError('MAL_CLIENT_ID is not configured', 503);
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') qs.set(k, String(v));
  const url = `${BASE}${path}?${qs}`;

  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < hit.ttl) return { value: hit.value as T, cached: true, stale: false };
  const pending = inflight.get(url);
  if (pending) return { value: (await pending) as T, cached: false, stale: false };

  const run = (async () => {
    const release = await slot();
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch(url, { headers: { 'X-MAL-CLIENT-ID': config.MAL_CLIENT_ID! }, signal: ctrl.signal }).finally(() => clearTimeout(timer));
      if (res.status === 404) throw new MalError('Not found on MyAnimeList', 404);
      if (res.status === 429) throw new MalError('MyAnimeList rate limit reached. Try again shortly.', 429);
      if (res.status === 401 || res.status === 403) throw new MalError('MyAnimeList rejected the configured Client ID.', 502);
      if (!res.ok) throw new MalError(`MyAnimeList responded with ${res.status}`);
      const json = await res.json();
      cache.set(url, { at: Date.now(), ttl: ttlMs, value: json });
      return json;
    } finally {
      release();
    }
  })();
  inflight.set(url, run);
  try {
    return { value: (await run) as T, cached: false, stale: false };
  } catch (e) {
    // Serve stale data on network failure rather than breaking the page; the flag is surfaced to the UI.
    if (hit && !(e instanceof MalError && e.status === 404)) {
      logger.warn({ url: path }, 'MAL request failed, serving stale cache');
      return { value: hit.value as T, cached: true, stale: true };
    }
    if (e instanceof MalError) throw e;
    throw new MalError('Could not reach MyAnimeList. Check your connection and try again.');
  } finally {
    inflight.delete(url);
  }
}

const MIN = 60_000;
const HOUR = 60 * MIN;

export type MalNode = Record<string, any>;
export type MalList = { data: Array<{ node: MalNode; ranking?: { rank: number } }>; paging?: { next?: string } };

function fallbackList(): MalList {
  return { data: FALLBACK_ANIME.map((node) => ({ node })) };
}

async function withFallback<T>(fn: () => Promise<{ value: T; cached: boolean; stale: boolean }>, fb: () => T): Promise<MalResult<T>> {
  if (!malConfigured()) {
    return { data: fb(), source: 'fallback', cached: false, notice: 'MAL_CLIENT_ID is not set, so this is a small offline sample, not live MyAnimeList data.' };
  }
  const r = await fn();
  return { data: r.value, source: 'mal', cached: r.cached, stale: r.stale || undefined };
}

export const mal = {
  search: (q: string, limit = 20, offset = 0) =>
    withFallback(
      () => malFetch<MalList>('/anime', { q, limit, offset, fields: LIST_FIELDS, nsfw: 'false' }, 10 * MIN),
      (): MalList => ({ data: fallbackList().data.filter((x) => `${x.node.title} ${x.node.alternative_titles?.en ?? ''}`.toLowerCase().includes(q.toLowerCase())) }),
    ),
  ranking: (rankingType: string, limit = 20, offset = 0) =>
    withFallback(
      () => malFetch<MalList>('/anime/ranking', { ranking_type: rankingType, limit, offset, fields: LIST_FIELDS }, 30 * MIN),
      () => fallbackList(),
    ),
  season: (year: number, season: string, limit = 20, offset = 0, sort = 'anime_num_list_users') =>
    withFallback(
      () => malFetch<MalList>(`/anime/season/${year}/${season}`, { limit, offset, sort, fields: LIST_FIELDS }, 60 * MIN),
      (): MalList => ({ data: fallbackList().data.filter((x) => x.node.start_date?.startsWith(String(year))) }),
    ),
  details: (id: number) =>
    withFallback(
      () => malFetch<MalNode>(`/anime/${id}`, { fields: DETAIL_FIELDS }, 6 * HOUR),
      () => {
        const hit = FALLBACK_ANIME.find((a) => a.id === id);
        if (!hit) throw new MalError('Not found in the offline sample', 404);
        return hit;
      },
    ),
  /** Test hook. */
  _clearCache: () => cache.clear(),
};

export function currentSeason(d = new Date()) {
  const m = d.getUTCMonth();
  return { year: d.getUTCFullYear(), season: m < 3 ? 'winter' : m < 6 ? 'spring' : m < 9 ? 'summer' : 'fall' };
}
