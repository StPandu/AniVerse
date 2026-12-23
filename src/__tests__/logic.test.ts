import { describe, expect, it } from 'vitest';
import { clampEpisodes, passwordSchema, registerSchema, reviewSchema, listUpdateSchema } from '../lib/validation.js';
import { hashToken, newToken, safeEqual } from '../lib/tokens.js';
import { toCard, toDetail } from '../mal/normalize.js';
import { FRANCHISES } from '../franchises/data.js';

describe('episode progress', () => {
  it('never exceeds known total', () => expect(clampEpisodes(30, 12)).toBe(12));
  it('never goes negative', () => expect(clampEpisodes(-4, 12)).toBe(0));
  it('is unbounded when total unknown', () => expect(clampEpisodes(900, null)).toBe(900));
});

describe('validation', () => {
  it('rejects weak passwords', () => {
    expect(passwordSchema.safeParse('short1A').success).toBe(false);
    expect(passwordSchema.safeParse('alllowercase123').success).toBe(false);
    expect(passwordSchema.safeParse('GoodPassword123').success).toBe(true);
  });
  it('requires matching confirm and terms', () => {
    const base = { username: 'ani_fan', email: 'A@B.com', password: 'GoodPassword123', confirmPassword: 'GoodPassword123', acceptTerms: true };
    const ok = registerSchema.safeParse(base);
    expect(ok.success && ok.data.email).toBe('a@b.com');
    expect(registerSchema.safeParse({ ...base, confirmPassword: 'nope' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, acceptTerms: false }).success).toBe(false);
  });
  it('bounds ratings 1-10', () => {
    expect(reviewSchema.safeParse({ rating: 0, reviewText: 'long enough text' }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 11, reviewText: 'long enough text' }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 10, reviewText: 'long enough text' }).success).toBe(true);
    expect(listUpdateSchema.safeParse({ personalRating: 11 }).success).toBe(false);
  });
});

describe('tokens', () => {
  it('hashes deterministically and never stores raw', () => {
    const t = newToken();
    expect(t.length).toBeGreaterThan(40);
    expect(hashToken(t)).toBe(hashToken(t));
    expect(hashToken(t)).not.toContain(t);
    expect(safeEqual('a', 'a')).toBe(true);
    expect(safeEqual('a', 'b')).toBe(false);
  });
});

describe('MAL normalisation', () => {
  it('keeps missing values null instead of inventing them', () => {
    const c = toCard({ id: 1, title: 'X' });
    expect(c).toMatchObject({ malId: 1, image: null, malScore: null, episodes: null, year: null, genres: [] });
  });
  it('maps related anime', () => {
    const d = toDetail({ id: 1, title: 'X', related_anime: [{ node: { id: 2, title: 'Y' }, relation_type: 'sequel', relation_type_formatted: 'Sequel' }] });
    expect(d.related[0]).toMatchObject({ malId: 2, relation: 'sequel' });
  });
});

describe('curated franchise dataset integrity', () => {
  for (const f of FRANCHISES) {
    it(`${f.slug}: edges reference entries and orders are unique`, () => {
      const ids = new Set(f.entries.map((e) => e.malId));
      expect(ids.size).toBe(f.entries.length);
      for (const e of f.edges) { expect(ids.has(e.from)).toBe(true); expect(ids.has(e.to)).toBe(true); }
      for (const k of ['release', 'chrono', 'recommended'] as const) expect(new Set(f.entries.map((e) => e[k])).size).toBe(f.entries.length);
    });
  }
});
