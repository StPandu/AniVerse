import { MORE_FRANCHISES } from './more.js';
/**
 * HAND-CURATED FRANCHISE DATASET (the "locally maintained relationship dataset" required
 * by the spec). MyAnimeList's API exposes `related_anime` on each title, but it does not
 * provide viewing orders, so orders and relationship labels here are curated by hand.
 *
 * Rules for contributors:
 *  - Only add entries whose MAL id, release order and relationships you have verified.
 *  - `explanation` must state a verifiable relationship, not opinion presented as canon.
 *  - `recommended` is an editorial suggestion and is labelled as such in the UI.
 *  - Run `npm run verify:franchises -w server` (needs MAL_CLIENT_ID) to check ids/titles
 *    against the live API before publishing changes.
 */
export type Rel = 'MAIN' | 'SEQUEL' | 'PREQUEL' | 'MOVIE' | 'SPIN_OFF' | 'OVA_SPECIAL' | 'ALTERNATIVE';

export interface SeedEntry {
  malId: number;
  title: string;
  type: Rel;
  release: number;
  chrono: number;
  recommended: number;
  note?: string;
}
export interface SeedEdge { from: number; to: number; type: Rel; explanation: string }
export interface SeedFranchise {
  slug: string;
  name: string;
  description: string;
  orderNotes: { release: string; chronological: string; recommended: string };
  entries: SeedEntry[];
  edges: SeedEdge[];
}

const CORE: SeedFranchise[] = [
  {
    slug: 'naruto',
    name: 'Naruto',
    description: 'The Naruto series, its sequel Shippuden, the films that bridge them, and the next-generation series Boruto.',
    orderNotes: {
      release: 'Order of first release. Matches the order in which the story is told.',
      chronological: 'In-universe order. For this franchise it is identical to release order.',
      recommended: 'Editorial suggestion: watch the series in order, and see the films after the series they follow.',
    },
    entries: [
      { malId: 20, title: 'Naruto', type: 'MAIN', release: 1, chrono: 1, recommended: 1 },
      { malId: 1735, title: 'Naruto: Shippuuden', type: 'SEQUEL', release: 2, chrono: 2, recommended: 2 },
      { malId: 16870, title: 'The Last: Naruto the Movie', type: 'MOVIE', release: 3, chrono: 3, recommended: 3, note: 'Takes place after the events of Shippuuden.' },
      { malId: 28755, title: 'Boruto: Naruto the Movie', type: 'MOVIE', release: 4, chrono: 4, recommended: 4, note: 'Leads into the Boruto TV series.' },
      { malId: 34566, title: 'Boruto: Naruto Next Generations', type: 'SPIN_OFF', release: 5, chrono: 5, recommended: 5 },
    ],
    edges: [
      { from: 20, to: 1735, type: 'SEQUEL', explanation: 'Shippuuden continues the story of the original series.' },
      { from: 1735, to: 16870, type: 'MOVIE', explanation: 'Film set after the Shippuuden storyline.' },
      { from: 16870, to: 28755, type: 'MOVIE', explanation: 'Next film in the timeline.' },
      { from: 28755, to: 34566, type: 'SPIN_OFF', explanation: 'The Boruto TV series continues from the Boruto film with the next generation.' },
    ],
  },
  {
    slug: 'attack-on-titan',
    name: 'Attack on Titan',
    description: 'All television seasons of Shingeki no Kyojin, in the order they were released.',
    orderNotes: {
      release: 'Order of first release.',
      chronological: 'The seasons are told in sequence, so chronological order matches release order.',
      recommended: 'Editorial suggestion: watch every season in order.',
    },
    entries: [
      { malId: 16498, title: 'Shingeki no Kyojin', type: 'MAIN', release: 1, chrono: 1, recommended: 1 },
      { malId: 25777, title: 'Shingeki no Kyojin Season 2', type: 'SEQUEL', release: 2, chrono: 2, recommended: 2 },
      { malId: 35760, title: 'Shingeki no Kyojin Season 3', type: 'SEQUEL', release: 3, chrono: 3, recommended: 3 },
      { malId: 38524, title: 'Shingeki no Kyojin Season 3 Part 2', type: 'SEQUEL', release: 4, chrono: 4, recommended: 4 },
      { malId: 40028, title: 'Shingeki no Kyojin: The Final Season', type: 'SEQUEL', release: 5, chrono: 5, recommended: 5 },
      { malId: 48583, title: 'Shingeki no Kyojin: The Final Season Part 2', type: 'SEQUEL', release: 6, chrono: 6, recommended: 6 },
      { malId: 51535, title: 'Shingeki no Kyojin: The Final Season - Kanketsu-hen', type: 'SEQUEL', release: 7, chrono: 7, recommended: 7 },
    ],
    edges: [
      { from: 16498, to: 25777, type: 'SEQUEL', explanation: 'Season 2 continues directly from Season 1.' },
      { from: 25777, to: 35760, type: 'SEQUEL', explanation: 'Season 3 continues directly from Season 2.' },
      { from: 35760, to: 38524, type: 'SEQUEL', explanation: 'Second cour of Season 3.' },
      { from: 38524, to: 40028, type: 'SEQUEL', explanation: 'The Final Season continues from Season 3.' },
      { from: 40028, to: 48583, type: 'SEQUEL', explanation: 'Second part of The Final Season.' },
      { from: 48583, to: 51535, type: 'SEQUEL', explanation: 'Concluding special(s) of The Final Season.' },
    ],
  },
  {
    slug: 'fullmetal-alchemist',
    name: 'Fullmetal Alchemist',
    description: 'Two separate adaptations of the same manga: the 2003 series (with its film) and Fullmetal Alchemist: Brotherhood (2009) with a later film.',
    orderNotes: {
      release: 'Order of first release across both adaptations.',
      chronological: 'The two adaptations are separate continuities and do not share a timeline. Order is given within each adaptation (2003 series then its film; Brotherhood then its film).',
      recommended: 'Editorial suggestion: start with Fullmetal Alchemist: Brotherhood, which follows the manga throughout. The 2003 series is an alternative version with a different story.',
    },
    entries: [
      { malId: 5114, title: 'Fullmetal Alchemist: Brotherhood', type: 'MAIN', release: 3, chrono: 1, recommended: 1 },
      { malId: 6421, title: 'Fullmetal Alchemist: The Sacred Star of Milos', type: 'MOVIE', release: 4, chrono: 2, recommended: 2, note: 'Side story set during Brotherhood.' },
      { malId: 121, title: 'Fullmetal Alchemist (2003)', type: 'ALTERNATIVE', release: 1, chrono: 3, recommended: 3, note: 'Alternative adaptation with an original storyline.' },
      { malId: 430, title: 'Fullmetal Alchemist: The Conqueror of Shamballa', type: 'ALTERNATIVE', release: 2, chrono: 4, recommended: 4, note: 'Film continuing the 2003 series.' },
    ],
    edges: [
      { from: 5114, to: 6421, type: 'MOVIE', explanation: 'Film set within the Brotherhood continuity.' },
      { from: 5114, to: 121, type: 'ALTERNATIVE', explanation: 'Both adapt the same manga but tell different stories.' },
      { from: 121, to: 430, type: 'SEQUEL', explanation: 'Film continuing the 2003 series.' },
    ],
  },
];

export const FRANCHISES: SeedFranchise[] = [...CORE, ...MORE_FRANCHISES];
