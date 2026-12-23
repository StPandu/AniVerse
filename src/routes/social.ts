import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../db.js';
import { ensureAnime } from '../lib/animeCache.js';
import { profileSchema, reviewSchema } from '../lib/validation.js';
import { requireAuth } from '../middleware/session.js';

export const reviewsRouter = Router();
export const favouritesRouter = Router();
export const profileRouter = Router();

// ---- Reviews -------------------------------------------------------------------------
// Review text is stored as plain text and rendered by React as text (never as HTML),
// which is what prevents stored XSS. We also strip control characters on write.
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

reviewsRouter.get('/anime/:malId', async (req, res) => {
  const malId = Number(req.params.malId);
  const sort = req.query.sort === 'rating' ? ({ rating: 'desc' } as const) : ({ createdAt: 'desc' } as const);
  const rows = await prisma.review.findMany({
    where: { anime: { malId } },
    orderBy: sort,
    take: 50,
    include: { user: { select: { username: true, avatar: true } } },
  });
  res.json({
    reviews: rows.map((r) => ({
      id: r.id, rating: r.rating, reviewText: r.reviewText, createdAt: r.createdAt, updatedAt: r.updatedAt,
      author: r.user.username, avatar: r.user.avatar, mine: req.user?.id === r.userId,
    })),
  });
});

reviewsRouter.put('/anime/:malId', requireAuth, async (req, res) => {
  const malId = Number(req.params.malId);
  const p = reviewSchema.safeParse(req.body);
  if (!Number.isInteger(malId) || !p.success) return res.status(400).json({ error: 'Please fix the highlighted fields.', fields: p.success ? undefined : p.error.flatten().fieldErrors });
  const anime = await ensureAnime(malId);
  const text = clean(p.data.reviewText);
  // Upsert on unique(userId, animeId): one editable review per user per anime.
  const review = await prisma.review.upsert({
    where: { userId_animeId: { userId: req.user!.id, animeId: anime.id } },
    update: { rating: p.data.rating, reviewText: text },
    create: { userId: req.user!.id, animeId: anime.id, rating: p.data.rating, reviewText: text },
  });
  res.json({ review: { id: review.id, rating: review.rating, reviewText: review.reviewText } });
});

reviewsRouter.delete('/anime/:malId', requireAuth, async (req, res) => {
  const r = await prisma.review.deleteMany({ where: { userId: req.user!.id, anime: { malId: Number(req.params.malId) } } });
  if (!r.count) return res.status(404).json({ error: 'You have no review for this anime.' });
  res.json({ ok: true });
});

// ---- Favourites ----------------------------------------------------------------------
favouritesRouter.use(requireAuth);
favouritesRouter.get('/', async (req, res) => {
  const rows = await prisma.favourite.findMany({ where: { userId: req.user!.id }, include: { anime: true }, orderBy: { createdAt: 'desc' } });
  res.json({ items: rows.map((f) => ({ malId: f.anime.malId, title: f.anime.title, image: f.anime.imageUrl, year: f.anime.releaseYear })) });
});
favouritesRouter.put('/:malId', async (req, res) => {
  const anime = await ensureAnime(Number(req.params.malId));
  try {
    await prisma.favourite.create({ data: { userId: req.user!.id, animeId: anime.id } });
  } catch (e) {
    if (!(e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002')) throw e; // already a favourite: idempotent
  }
  res.json({ favourite: true });
});
favouritesRouter.delete('/:malId', async (req, res) => {
  await prisma.favourite.deleteMany({ where: { userId: req.user!.id, anime: { malId: Number(req.params.malId) } } });
  res.json({ favourite: false });
});

// ---- Profile -------------------------------------------------------------------------
profileRouter.use(requireAuth);

profileRouter.get('/', async (req, res) => {
  const uid = req.user!.id;
  const [user, counts, avg, episodes, favs, recent] = await Promise.all([
    prisma.user.findUnique({ where: { id: uid }, include: { preferences: true } }),
    prisma.userAnimeList.groupBy({ by: ['watchingStatus'], where: { userId: uid }, _count: true }),
    prisma.userAnimeList.aggregate({ where: { userId: uid, personalRating: { not: null } }, _avg: { personalRating: true } }),
    prisma.userAnimeList.aggregate({ where: { userId: uid }, _sum: { watchedEpisodes: true } }),
    prisma.favourite.findMany({ where: { userId: uid }, include: { anime: true }, orderBy: { createdAt: 'desc' }, take: 8 }),
    prisma.userAnimeList.findMany({ where: { userId: uid }, include: { anime: true }, orderBy: { updatedAt: 'desc' }, take: 8 }),
  ]);
  if (!user) return res.status(404).json({ error: 'Account not found.' });
  const by = Object.fromEntries(counts.map((c) => [c.watchingStatus, c._count]));
  res.json({
    profile: {
      username: user.username, avatar: user.avatar, biography: user.biography, memberSince: user.createdAt,
      preferredGenres: user.preferences?.preferredGenres ?? [], theme: user.preferences?.theme ?? 'DARK',
      emailVerified: !!user.emailVerifiedAt,
    },
    // All statistics are computed from the user's real rows.
    stats: {
      tracked: counts.reduce((s, c) => s + c._count, 0),
      completed: by.COMPLETED ?? 0, watching: by.WATCHING ?? 0, planned: by.PLAN_TO_WATCH ?? 0,
      onHold: by.ON_HOLD ?? 0, dropped: by.DROPPED ?? 0,
      averageRating: avg._avg.personalRating ? Math.round(avg._avg.personalRating * 10) / 10 : null,
      episodesWatched: episodes._sum.watchedEpisodes ?? 0,
    },
    favourites: favs.map((f) => ({ malId: f.anime.malId, title: f.anime.title, image: f.anime.imageUrl })),
    recentActivity: recent.map((r) => ({ malId: r.anime.malId, title: r.anime.title, image: r.anime.imageUrl, status: r.watchingStatus, watchedEpisodes: r.watchedEpisodes, updatedAt: r.updatedAt })),
  });
});

profileRouter.patch('/', async (req, res) => {
  const p = profileSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Please fix the highlighted fields.', fields: p.error.flatten().fieldErrors });
  const uid = req.user!.id;
  const { biography, avatar, preferredGenres, theme } = p.data;
  await prisma.$transaction([
    prisma.user.update({ where: { id: uid }, data: { ...(biography !== undefined && { biography }), ...(avatar !== undefined && { avatar }) } }),
    prisma.userPreferences.upsert({
      where: { userId: uid },
      update: { ...(preferredGenres && { preferredGenres }), ...(theme && { theme }) },
      create: { userId: uid, preferredGenres: preferredGenres ?? [], theme: theme ?? 'DARK' },
    }),
  ]);
  res.json({ ok: true });
});
