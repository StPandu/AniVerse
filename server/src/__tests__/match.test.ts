import { describe, expect, it } from 'vitest';
import { normTitle, titleMatches } from '../franchises/match.js';
import { FRANCHISES } from '../franchises/data.js';

describe('franchise title matching', () => {
  it('rejects a different anime', () => expect(titleMatches({ title: 'Soul Eater' }, 'Soul Eater Not!')).toBe(false));
  it('keeps sequels marked only by punctuation apart', () => expect(titleMatches({ title: 'K-On!' }, 'K-On!!')).toBe(false));
  it('allows romanisation differences', () => expect(titleMatches({ title: 'Haikyu!!' }, 'Haikyuu!!')).toBe(true));
  it('uses alternative titles', () => expect(titleMatches({ title: 'Enen no Shouboutai', alternative_titles: { en: 'Fire Force' } }, 'Fire Force')).toBe(true));
});

describe('franchise titles', () => {
  it('stay distinct within each franchise, and slugs are unique', () => {
    const clashes = FRANCHISES.filter((f) => new Set(f.entries.map((e) => normTitle(e.title))).size !== f.entries.length).map((f) => f.slug);
    expect(clashes).toEqual([]);
    expect(new Set(FRANCHISES.map((f) => f.slug)).size).toBe(FRANCHISES.length);
  });
});
