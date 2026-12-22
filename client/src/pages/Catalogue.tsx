import { useEffect, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { api, type AnimeCard as Card } from '../lib/api';
import { AnimeCard, CardGridSkeleton, SourceBanner } from '../components/AnimeCard';
import { AIRING, GENRES, TYPES } from '../lib/constants';
import { useDebounced, useScrollRestore } from '../lib/hooks';

interface Browse { items: Card[]; meta: { source: 'mal' | 'fallback'; notice?: string; upstream: string; filtersApplied: string[]; page: number; hasMore: boolean } }

const YEARS = Array.from({ length: new Date().getFullYear() + 1 - 1990 + 1 }, (_, i) => new Date().getFullYear() + 1 - i);

export default function Catalogue() {
  // Filter state lives in the URL, so it survives navigation, refresh and the back button.
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const debounced = useDebounced(text, 400);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if ((params.get('q') ?? '') === debounced) return;
    const p = new URLSearchParams(params);
    debounced ? p.set('q', debounced) : p.delete('q');
    setParams(p, { replace: true });
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: string, v: string) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); setParams(p, { replace: true }); };
  const clear = () => { setText(''); setParams({}, { replace: true }); };
  const filters = ['genre', 'year', 'type', 'status'].filter((k) => params.get(k));
  const qs = params.toString();
  const searchTooShort = !!params.get('q') && params.get('q')!.length < 3;

  const q = useInfiniteQuery({
    queryKey: ['browse', qs],
    enabled: !searchTooShort,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => api<Browse>(`/anime/browse?${qs}${qs ? '&' : ''}page=${pageParam}`, { signal }),
    getNextPageParam: (last) => (last.meta.hasMore ? last.meta.page + 1 : undefined),
  });
  useScrollRestore(`catalogue:${qs}`, !q.isPending);

  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const meta = q.data?.pages[0]?.meta;
  const sel = (k: string, label: string, options: Array<{ value: string; label: string }>) => (
    <div className="field">
      <label htmlFor={`f-${k}`}>{label}</label>
      <select id={`f-${k}`} value={params.get(k) ?? ''} onChange={(e) => set(k, e.target.value)}>
        <option value="">Any</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8">
      <h1 className="text-3xl">Anime</h1>
      <p className="mt-1 text-sm text-muted">Search and filter the MyAnimeList catalogue.</p>

      <div className="mt-5 flex flex-wrap items-end gap-3">
        <div className="field min-w-[220px] flex-1">
          <label htmlFor="cat-q">Search by title</label>
          <div className="relative">
            <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            <input id="cat-q" type="search" className="!pl-10" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Cowboy Bebop" autoComplete="off" />
          </div>
          <p className="hint">{searchTooShort ? 'Type at least 3 characters to search.' : 'Results update as you type.'}</p>
        </div>
        <div className="field w-44"><label htmlFor="f-sort">Sort by</label>
          <select id="f-sort" value={params.get('sort') ?? 'popularity'} onChange={(e) => set('sort', e.target.value)}>
            <option value="popularity">Popularity</option><option value="rating">MAL rating</option><option value="title">Title</option>
          </select></div>
        <button className="btn md:hidden" aria-expanded={showFilters} onClick={() => setShowFilters((s) => !s)}><SlidersHorizontal size={16} aria-hidden /> Filters{filters.length ? ` (${filters.length})` : ''}</button>
      </div>

      <div className={`${showFilters ? 'grid' : 'hidden'} mt-3 grid-cols-2 gap-3 md:grid md:grid-cols-4`}>
        {sel('genre', 'Genre', GENRES.map((g) => ({ value: g, label: g })))}
        {sel('year', 'Release year', YEARS.map((y) => ({ value: String(y), label: String(y) })))}
        {sel('type', 'Type', TYPES)}
        {sel('status', 'Airing status', AIRING)}
      </div>

      {(filters.length > 0 || params.get('q')) && (
        <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Active filters">
          {[...filters, ...(params.get('q') ? ['q'] : [])].map((k) => (
            <button key={k} className="btn !min-h-9 !px-3 text-sm" onClick={() => { if (k === 'q') setText(''); set(k, ''); }} aria-label={`Remove ${k} filter: ${params.get(k)}`}>
              {k === 'q' ? 'Title' : k}: {params.get(k)} <X size={14} aria-hidden />
            </button>
          ))}
          <button className="text-sm text-link underline" onClick={clear}>Clear all</button>
        </div>
      )}

      <div className="mt-6" aria-live="polite">
        <SourceBanner source={meta?.source} notice={meta?.notice} />
        {meta && meta.filtersApplied.length > 0 && (
          <p className="mb-4 text-xs text-muted">MyAnimeList's API can't filter by {meta.filtersApplied.join(', ')} directly, so those filters narrow the titles loaded so far. Use "Load more" to widen the pool.</p>
        )}
        {searchTooShort ? null : q.isPending ? <CardGridSkeleton /> : q.isError ? (
          <div role="alert" className="card p-8 text-center">
            <p className="font-semibold">Couldn't load anime.</p><p className="text-sm text-muted">{(q.error as Error).message}</p>
            <button className="btn btn-primary mt-4" onClick={() => q.refetch()}>Try again</button>
          </div>
        ) : items.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="text-lg font-semibold">No anime match those filters</p>
            <p className="mt-1 text-sm text-muted">Try removing a filter or checking the spelling.{meta?.hasMore ? ' More results may be available on the next page.' : ''}</p>
            <div className="mt-4 flex justify-center gap-3">
              <button className="btn" onClick={clear}>Clear filters</button>
              {meta?.hasMore && <button className="btn btn-primary" onClick={() => q.fetchNextPage()}>Load more</button>}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {items.map((a) => <AnimeCard key={a.malId} a={a} />)}
            </div>
            {q.hasNextPage && (
              <div className="mt-8 text-center">
                <button className="btn btn-primary" onClick={() => q.fetchNextPage()} disabled={q.isFetchingNextPage}>{q.isFetchingNextPage ? 'Loading…' : 'Load more'}</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
