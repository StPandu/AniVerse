import type { MalNode } from './client.js';

/** Maps a MAL node to AniVerse's card shape. Missing values stay null; nothing is invented. */
export function toCard(n: MalNode) {
  return {
    malId: n.id as number,
    title: n.title as string,
    titleEn: (n.alternative_titles?.en as string | undefined) || null,
    image: (n.main_picture?.large ?? n.main_picture?.medium ?? null) as string | null,
    year: n.start_season?.year ?? (n.start_date ? Number(String(n.start_date).slice(0, 4)) : null),
    season: (n.start_season?.season ?? null) as string | null,
    type: (n.media_type ?? null) as string | null,
    episodes: n.num_episodes && n.num_episodes > 0 ? (n.num_episodes as number) : null,
    status: (n.status ?? null) as string | null,
    malScore: typeof n.mean === 'number' ? n.mean : null,
    malRank: typeof n.rank === 'number' ? n.rank : null,
    malPopularity: typeof n.popularity === 'number' ? n.popularity : null,
    genres: ((n.genres ?? []) as Array<{ name: string }>).map((g) => g.name),
    synopsis: (n.synopsis as string | undefined) ?? null,
  };
}

export type AnimeCard = ReturnType<typeof toCard>;

export function toDetail(n: MalNode) {
  const alt = n.alternative_titles ?? {};
  return {
    ...toCard(n),
    alternativeTitles: {
      english: (alt.en as string) || null,
      japanese: (alt.ja as string) || null,
      synonyms: (alt.synonyms ?? []) as string[],
    },
    background: (n.background as string) || null,
    studios: ((n.studios ?? []) as Array<{ name: string }>).map((s) => s.name),
    source: (n.source as string) || null,
    startDate: (n.start_date as string) || null,
    endDate: (n.end_date as string) || null,
    pictures: ((n.pictures ?? []) as Array<{ large?: string; medium: string }>).map((p) => p.large ?? p.medium),
    scoringUsers: (n.num_scoring_users as number) ?? null,
    related: ((n.related_anime ?? []) as Array<{ node: MalNode; relation_type: string; relation_type_formatted: string }>).map((r) => ({
      ...toCard(r.node),
      relation: r.relation_type,
      relationLabel: r.relation_type_formatted,
    })),
    recommendations: ((n.recommendations ?? []) as Array<{ node: MalNode; num_recommendations: number }>).map((r) => ({
      ...toCard(r.node),
      votes: r.num_recommendations,
    })),
  };
}
