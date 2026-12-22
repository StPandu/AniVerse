import { Router } from 'express';
import { z } from 'zod';
import { MalError, currentSeason, mal } from '../mal/client.js';
import { toCard, toDetail, type AnimeCard } from '../mal/normalize.js';
import { prisma } from '../db.js';

export const animeRouter = Router();

const SEASONS = ['winter', 'spring', 'summer', 'fall'] as const;
const PAGE = 24;

function handle(e: unknown, res: any) {
  if (e instanceof MalError) return res.status(e.status === 404 ? 404 : e.status === 429 ? 429 : 502).json({ error: e.message });
  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
}

const browseSchema = z.object({
  q: z.string().trim().max(100).optional(),
  genre: z.string().max(40).optional(),
  year: z.coerce.number().int().min(1960).max(2100).optional(),
  type: z.string().max(20).optional(),
  status: z.enum(['currently_airing', 'finished_airing', 'not_yet_aired']).optional(),
  sort: z.enum(['rating', 'popularity', 'title']).default('popularity'),
  page: z.coerce.number().int().min(1).max(50).default(1),
});

/**
 * Catalogue browse. The MAL v2 API has no server-side genre/year/type/status filters on
 * its search endpoint, so we pick the best upstream source (search, season or ranking) and
 * apply the remaining filters to the fetched page. `meta.filtersApplied` tells the UI so it
 * can be honest that filters narrow the fetched page rather than all of MyAnimeList.
 */
animeRouter.get('/browse', async (req, res) => {
  const p = browseSchema.safeParse(req.query);
  if (!p.success) return res.status(400).json({ error: 'Invalid filters.' });
  const { q, genre, year, type, status, sort, page } = p.data;
  const offset = (page - 1) * PAGE;
  try {
    let upstream: string;
    let items: AnimeCard[];
    let source: 'mal' | 'fallback';
    let notice: string | undefined;
    let hasMore = false;

    if (q && q.length >= 3) {
      upstream = 'search';
      const r = await mal.search(q, PAGE, offset);
      source = r.source; notice = r.notice;
      items = r.data.data.map((d) => toCard(d.node));
      hasMore = !!r.data.paging?.next;
    } else if (q) {
      return res.status(400).json({ error: 'Type at least 3 characters to search (a MyAnimeList API requirement).' });
    } else if (year) {
      upstream = 'season';
      const results = await Promise.all(SEASONS.map((s) => mal.season(year, s, 50, 0, 'anime_score')));
      source = results[0].source; notice = results[0].notice;
      items = results.flatMap((r) => r.data.data.map((d) => toCard(d.node)));
    } else {
      upstream = 'ranking';
      const rankingType = status === 'currently_airing' ? 'airing' : status === 'not_yet_aired' ? 'upcoming' : sort === 'popularity' ? 'bypopularity' : type === 'movie' ? 'movie' : 'all';
      const r = await mal.ranking(rankingType, PAGE, offset);
      source = r.source; notice = r.notice;
      items = r.data.data.map((d) => toCard(d.node));
      hasMore = !!r.data.paging?.next;
    }

    const filtersApplied: string[] = [];
    if (genre) { items = items.filter((a) => a.genres.some((g) => g.toLowerCase() === genre.toLowerCase())); filtersApplied.push('genre'); }
    if (type) { items = items.filter((a) => a.type === type); filtersApplied.push('type'); }
    if (status) { items = items.filter((a) => a.status === status); filtersApplied.push('status'); }

    if (sort === 'rating') items.sort((a, b) => (b.malScore ?? -1) - (a.malScore ?? -1));
    else if (sort === 'title') items.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'popularity' && upstream !== 'ranking') items.sort((a, b) => (a.malPopularity ?? 1e9) - (b.malPopularity ?? 1e9));

    res.json({ items, meta: { source, notice, upstream, filtersApplied, page, hasMore } });
  } catch (e) {
    handle(e, res);
  }
});

/** Home page collections. Each collection states exactly where it came from. */
animeRouter.get('/home', async (_req, res) => {
  try {
    const { year, season } = currentSeason();
    const [top, popular, airing, upcoming, seasonal] = await Promise.all([
      mal.ranking('all', 20), mal.ranking('bypopularity', 20), mal.ranking('airing', 20), mal.ranking('upcoming', 20), mal.season(year, season, 20),
    ]);
    const cards = (r: typeof top) => r.data.data.map((d) => toCard(d.node));
    // "Hidden gems": derived by AniVerse from MAL data — high score, low popularity rank.
    const gems = cards(top).filter((a) => (a.malScore ?? 0) >= 8 && (a.malPopularity ?? 0) > 500).slice(0, 20);

    // Recently added to AniVerse = anime that AniVerse users actually saved (real DB rows).
    const recent = await prisma.anime.findMany({ orderBy: { createdAt: 'desc' }, take: 20 });

    res.json({
      source: top.source,
      notice: top.notice,
      collections: {
        trending: { label: 'Trending this season', origin: 'MyAnimeList seasonal, by list count', items: cards(seasonal) },
        topRated: { label: 'Top rated', origin: 'MyAnimeList ranking', items: cards(top) },
        popular: { label: 'Popular', origin: 'MyAnimeList popularity ranking', items: cards(popular) },
        airing: { label: 'Currently airing', origin: 'MyAnimeList airing ranking', items: cards(airing) },
        upcoming: { label: 'Upcoming', origin: 'MyAnimeList upcoming ranking', items: cards(upcoming) },
        hiddenGems: { label: 'Hidden gems', origin: 'Derived by AniVerse: MAL score ≥ 8 and popularity rank > 500', items: gems },
        recentlyAdded: {
          label: 'Recently added to AniVerse',
          origin: 'AniVerse database: anime members saved',
          items: recent.map((a) => ({ malId: a.malId, title: a.title, titleEn: null, image: a.imageUrl, year: a.releaseYear, season: null, type: a.type, episodes: a.episodeCount, status: a.status, malScore: null, malRank: null, malPopularity: null, genres: [], synopsis: null })),
        },
      },
    });
  } catch (e) {
    handle(e, res);
  }
});

animeRouter.get('/:malId', async (req, res) => {
  const id = Number(req.params.malId);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid anime id.' });
  try {
    const r = await mal.details(id);
    const [reviewAgg, favCount] = await Promise.all([
      prisma.review.aggregate({ where: { anime: { malId: id } }, _avg: { rating: true }, _count: true }),
      prisma.favourite.count({ where: { anime: { malId: id } } }),
    ]);
    res.json({
      anime: toDetail(r.data),
      meta: { source: r.source, notice: r.notice, stale: r.stale },
      // AniVerse community numbers come from our own rows only.
      community: { averageRating: reviewAgg._avg.rating, reviewCount: reviewAgg._count, favouriteCount: favCount },
    });
  } catch (e) {
    handle(e, res);
  }
});
