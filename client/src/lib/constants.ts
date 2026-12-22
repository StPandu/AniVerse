// Names match MyAnimeList genre names exactly so filters line up with API data.
export const GENRES = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Romance', 'Horror', 'Mystery', 'Psychological', 'Sci-Fi', 'Slice of Life', 'Sports'] as const;
export const TYPES = [
  { value: 'tv', label: 'TV' }, { value: 'movie', label: 'Movie' }, { value: 'ova', label: 'OVA' },
  { value: 'ona', label: 'ONA' }, { value: 'special', label: 'Special' },
];
export const AIRING = [
  { value: 'currently_airing', label: 'Currently airing' }, { value: 'finished_airing', label: 'Finished' }, { value: 'not_yet_aired', label: 'Not yet aired' },
];
