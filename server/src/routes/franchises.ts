import { Router } from 'express';
import { prisma } from '../db.js';
import { mal } from '../mal/client.js';
import { toCard } from '../mal/normalize.js';
import { FRANCHISES } from '../franchises/data.js';
import { titleMatches } from '../franchises/match.js';
import { resolveEntry } from '../franchises/resolve.js';

export const franchiseRouter = Router();

franchiseRouter.get('/', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const rows = await prisma.animeFranchise.findMany({
    where: q ? { name: { contains: q, mode: 'insensitive' } } : undefined,
    orderBy: { name: 'asc' },
    include: { _count: { select: { relationships: true } } },
  });
  const entries = await prisma.franchiseEntry.groupBy({ by: ['franchiseId'], _count: true });
  const n = new Map(entries.map((e) => [e.franchiseId, e._count]));
  res.json({ franchises: rows.map((f) => ({ slug: f.slug, name: f.name, description: f.description, entryCount: n.get(f.id) ?? 0 })) });
});

// Which curated franchise (if any) contains this MAL id. Declared before "/:slug".
franchiseRouter.get('/by-anime/:malId', async (req, res) => {
  const malId = Number(req.params.malId);
  if (!Number.isInteger(malId)) return res.status(400).json({ error: 'Invalid id.' });
  // Match on the anime's real title, so a wrong curated id cannot attach a universe to an unrelated show.
  let node: Record<string, any>;
  try {
    node = (await mal.details(malId)).data;
  } catch {
    return res.json({ franchise: null });
  }
  const all = await prisma.franchiseEntry.findMany({ select: { franchiseId: true, title: true } });
  const entry = all.find((e) => titleMatches(node, e.title));
  if (!entry) return res.json({ franchise: null });
  const f = await prisma.animeFranchise.findUnique({ where: { id: entry.franchiseId } });
  res.json({ franchise: f ? { slug: f.slug, name: f.name } : null });
});

franchiseRouter.get('/:slug', async (req, res) => {
  const f = await prisma.animeFranchise.findUnique({ where: { slug: req.params.slug }, include: { relationships: true } });
  if (!f) return res.status(404).json({ error: 'Franchise not found.' });
  const entries = await prisma.franchiseEntry.findMany({ where: { franchiseId: f.id }, orderBy: { releaseOrder: 'asc' } });

  // Enrich each curated entry with live MAL metadata (artwork, year, type). Failure is per-entry
  // and never breaks the map: the node simply renders without a thumbnail.
  const enriched = await Promise.all(
    entries.map(async (e) => {
      const found = await resolveEntry(e.malId, e.title);
      const card = found ? toCard(found.node) : null;
      const source = found?.source ?? 'unavailable';
      return {
        malId: e.malId, pageId: card?.malId ?? null, title: card?.title ?? e.title, curatedTitle: e.title, image: card?.image ?? null,
        year: card?.year ?? null, mediaType: card?.type ?? null, relationship: e.entryType,
        order: { release: e.releaseOrder, chronological: e.chronoOrder, recommended: e.recommendedOrder },
        note: e.note, metadataSource: source,
      };
    }),
  );

  const seed = FRANCHISES.find((s) => s.slug === f.slug);
  res.json({
    franchise: { slug: f.slug, name: f.name, description: f.description },
    entries: enriched,
    edges: f.relationships.map((r) => ({ from: r.sourceMalId, to: r.targetMalId, type: r.relationshipType, explanation: r.explanation })),
    orderNotes: seed?.orderNotes ?? null,
    dataNote: 'Relationships and viewing orders come from AniVerse\u2019s hand-curated franchise dataset. Artwork and years come from MyAnimeList where available.',
  });
});
