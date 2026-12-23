import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../db.js';
import { ensureAnime } from '../lib/animeCache.js';
import { clampEpisodes, listAddSchema, listUpdateSchema } from '../lib/validation.js';
import { MalError } from '../mal/client.js';
import { requireAuth } from '../middleware/session.js';

export const listRouter = Router();
listRouter.use(requireAuth);

const include = { anime: true } as const;

type Entry = Prisma.UserAnimeListGetPayload<{ include: typeof include }>;
const shape = (e: Entry) => ({
  id: e.id,
  malId: e.anime.malId,
  title: e.anime.title,
  image: e.anime.imageUrl,
  type: e.anime.type,
  year: e.anime.releaseYear,
  totalEpisodes: e.anime.episodeCount,
  status: e.watchingStatus,
  watchedEpisodes: e.watchedEpisodes,
  progress: e.anime.episodeCount ? Math.round((e.watchedEpisodes / e.anime.episodeCount) * 100) : null,
  personalRating: e.personalRating,
  startDate: e.startDate?.toISOString().slice(0, 10) ?? null,
  completionDate: e.completionDate?.toISOString().slice(0, 10) ?? null,
  notes: e.notes,
  updatedAt: e.updatedAt,
});

// Every query below filters by req.user.id from the SESSION; a user id is never read from the request.
listRouter.get('/', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const sort = req.query.sort as string | undefined;
  const orderBy: Prisma.UserAnimeListOrderByWithRelationInput =
    sort === 'title' ? { anime: { title: 'asc' } } : sort === 'rating' ? { personalRating: { sort: 'desc', nulls: 'last' } } : { updatedAt: 'desc' };
  const rows = await prisma.userAnimeList.findMany({
    where: { userId: req.user!.id, ...(status && status !== 'ALL' ? { watchingStatus: status as any } : {}) },
    include,
    orderBy,
  });
  const all = await prisma.userAnimeList.groupBy({ by: ['watchingStatus'], where: { userId: req.user!.id }, _count: true });
  res.json({ items: rows.map(shape), counts: Object.fromEntries(all.map((g) => [g.watchingStatus, g._count])) });
});

listRouter.get('/ids', async (req, res) => {
  const rows = await prisma.userAnimeList.findMany({ where: { userId: req.user!.id }, select: { watchingStatus: true, anime: { select: { malId: true } } } });
  res.json({ entries: rows.map((r) => ({ malId: r.anime.malId, status: r.watchingStatus })) });
});

listRouter.post('/', async (req, res) => {
  const p = listAddSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid request.', fields: p.error.flatten().fieldErrors });
  try {
    const anime = await ensureAnime(p.data.malId);
    const entry = await prisma.userAnimeList.create({
      data: {
        userId: req.user!.id,
        animeId: anime.id,
        watchingStatus: p.data.status,
        startDate: p.data.status === 'WATCHING' ? new Date() : null,
      },
      include,
    });
    res.status(201).json({ item: shape(entry) });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      return res.status(409).json({ error: 'This anime is already in your list.' }); // unique(userId, animeId)
    }
    if (e instanceof MalError) return res.status(e.status === 404 ? 404 : 502).json({ error: e.message });
    throw e;
  }
});

listRouter.patch('/:malId', async (req, res) => {
  const malId = Number(req.params.malId);
  const p = listUpdateSchema.safeParse(req.body);
  if (!Number.isInteger(malId) || !p.success) return res.status(400).json({ error: 'Invalid request.', fields: p.success ? undefined : p.error.flatten().fieldErrors });

  const current = await prisma.userAnimeList.findFirst({ where: { userId: req.user!.id, anime: { malId } }, include });
  if (!current) return res.status(404).json({ error: 'That anime is not in your list.' });

  const d = p.data;
  const total = current.anime.episodeCount;
  const data: Prisma.UserAnimeListUpdateInput = {};
  if (d.status) data.watchingStatus = d.status;
  if (d.watchedEpisodes !== undefined) data.watchedEpisodes = clampEpisodes(d.watchedEpisodes, total);
  if (d.personalRating !== undefined) data.personalRating = d.personalRating;
  if (d.notes !== undefined) data.notes = d.notes;
  if (d.startDate !== undefined) data.startDate = d.startDate ? new Date(d.startDate) : null;
  if (d.completionDate !== undefined) data.completionDate = d.completionDate ? new Date(d.completionDate) : null;

  // Business rules: completing fills progress; finishing every episode marks completed.
  const status = d.status ?? current.watchingStatus;
  if (d.status === 'COMPLETED' && total) data.watchedEpisodes = total;
  if (d.status === 'COMPLETED' && d.completionDate === undefined && !current.completionDate) data.completionDate = new Date();
  if (d.status === 'WATCHING' && !current.startDate && d.startDate === undefined) data.startDate = new Date();
  if (d.watchedEpisodes !== undefined && total && clampEpisodes(d.watchedEpisodes, total) === total && status === 'WATCHING') {
    data.watchingStatus = 'COMPLETED';
    if (!current.completionDate) data.completionDate = new Date();
  }

  const updated = await prisma.userAnimeList.update({ where: { id: current.id }, data, include });
  res.json({ item: shape(updated) });
});

listRouter.delete('/:malId', async (req, res) => {
  const malId = Number(req.params.malId);
  const r = await prisma.userAnimeList.deleteMany({ where: { userId: req.user!.id, anime: { malId } } });
  if (r.count === 0) return res.status(404).json({ error: 'That anime is not in your list.' });
  res.json({ ok: true }); // the UI only animates the row away after this confirmation
});
