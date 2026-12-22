import { prisma } from '../db.js';
import { mal } from '../mal/client.js';
import { toCard } from '../mal/normalize.js';

/**
 * Ensures a local Anime row exists for a MAL id (needed for foreign keys), populated from
 * the MAL API. Returns null if MAL has no such anime. Never fabricates metadata.
 */
export async function ensureAnime(malId: number) {
  const existing = await prisma.anime.findUnique({ where: { malId } });
  if (existing) return existing;
  const r = await mal.details(malId);
  const c = toCard(r.data);
  return prisma.anime.upsert({
    where: { malId },
    update: {},
    create: {
      malId,
      title: c.title,
      synopsis: c.synopsis,
      imageUrl: c.image,
      releaseYear: c.year,
      episodeCount: c.episodes,
      type: c.type,
      status: c.status,
      externalMetadata: { source: r.source, genres: c.genres, malScore: c.malScore },
    },
  });
}
