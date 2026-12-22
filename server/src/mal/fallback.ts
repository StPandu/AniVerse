/**
 * OFFLINE DEVELOPMENT SAMPLE — used only when MAL_CLIENT_ID is not configured.
 *
 * Contains just identifiers, titles, years, formats and episode counts that are
 * stable public facts. It deliberately has NO scores, rankings, synopses or artwork:
 * those must come from the MyAnimeList API and are never invented. Every response
 * built from this file is flagged `source: "fallback"` and the UI labels it.
 */
export type FallbackNode = {
  id: number;
  title: string;
  start_date?: string;
  media_type?: string;
  num_episodes?: number;
  status?: string;
  genres?: Array<{ id: number; name: string }>;
  alternative_titles?: { en?: string };
  main_picture?: undefined;
  mean?: undefined;
};

const g = (...names: string[]) => names.map((name, i) => ({ id: i, name }));

export const FALLBACK_ANIME: FallbackNode[] = [
  { id: 20, title: 'Naruto', start_date: '2002-10-03', media_type: 'tv', num_episodes: 220, status: 'finished_airing', genres: g('Action', 'Adventure') },
  { id: 1735, title: 'Naruto: Shippuuden', start_date: '2007-02-15', media_type: 'tv', num_episodes: 500, status: 'finished_airing', genres: g('Action', 'Adventure') },
  { id: 34566, title: 'Boruto: Naruto Next Generations', start_date: '2017-04-05', media_type: 'tv', num_episodes: 293, status: 'finished_airing', genres: g('Action', 'Adventure') },
  { id: 5114, title: 'Fullmetal Alchemist: Brotherhood', start_date: '2009-04-05', media_type: 'tv', num_episodes: 64, status: 'finished_airing', genres: g('Action', 'Adventure', 'Fantasy', 'Drama') },
  { id: 16498, title: 'Shingeki no Kyojin', alternative_titles: { en: 'Attack on Titan' }, start_date: '2013-04-07', media_type: 'tv', num_episodes: 25, status: 'finished_airing', genres: g('Action', 'Drama') },
  { id: 1535, title: 'Death Note', start_date: '2006-10-04', media_type: 'tv', num_episodes: 37, status: 'finished_airing', genres: g('Mystery', 'Psychological') },
  { id: 9253, title: 'Steins;Gate', start_date: '2011-04-06', media_type: 'tv', num_episodes: 24, status: 'finished_airing', genres: g('Sci-Fi', 'Psychological') },
  { id: 1, title: 'Cowboy Bebop', start_date: '1998-04-03', media_type: 'tv', num_episodes: 26, status: 'finished_airing', genres: g('Action', 'Sci-Fi') },
  { id: 21, title: 'One Piece', start_date: '1999-10-20', media_type: 'tv', status: 'currently_airing', genres: g('Action', 'Adventure', 'Comedy') },
  { id: 11061, title: 'Hunter x Hunter (2011)', start_date: '2011-10-02', media_type: 'tv', num_episodes: 148, status: 'finished_airing', genres: g('Action', 'Adventure', 'Fantasy') },
  { id: 52991, title: 'Sousou no Frieren', alternative_titles: { en: 'Frieren: Beyond Journey\u2019s End' }, start_date: '2023-09-29', media_type: 'tv', num_episodes: 28, status: 'finished_airing', genres: g('Adventure', 'Drama', 'Fantasy') },
  { id: 2167, title: 'Clannad', start_date: '2007-10-04', media_type: 'tv', num_episodes: 23, status: 'finished_airing', genres: g('Drama', 'Romance', 'Slice of Life') },
];
