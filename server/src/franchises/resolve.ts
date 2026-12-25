import { mal } from '../mal/client.js';
import { titleMatches } from './match.js';

/**
 * Returns the MyAnimeList record for a curated entry. If the stored id points at a different
 * anime, searches by title and accepts an exact title match only. Returns null rather than
 * ever showing an unrelated anime.
 */
export async function resolveEntry(malId: number, title: string) {
  try {
    const r = await mal.details(malId);
    if (r.source === 'fallback' || titleMatches(r.data, title)) return { node: r.data, source: r.source };
  } catch { /* fall through to title search */ }
  try {
    const s = await mal.search(title.slice(0, 64), 10);
    const hit = s.data.data.find((d) => titleMatches(d.node, title));
    if (hit) return { node: hit.node, source: s.source };
  } catch { /* unresolved */ }
  return null;
}
