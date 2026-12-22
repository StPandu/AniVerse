import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Info, Plus, Check, Star } from 'lucide-react';
import { api, STATUS_LABEL, type Collection } from '../lib/api';
import { AnimeCard, Poster, SourceBanner } from '../components/AnimeCard';
import { Carousel } from '../components/Carousel';
import { DecodeText } from '../components/fx';
import { GENRES } from '../lib/constants';
import { useAddToList, useListIds } from '../lib/hooks';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

interface Home { source: 'mal' | 'fallback'; notice?: string; collections: Record<string, Collection> }

export default function HomePage() {
  const q = useQuery({ queryKey: ['home'], queryFn: () => api<Home>('/anime/home'), staleTime: 10 * 60_000 });
  const { user } = useAuth();
  const ids = useListIds();
  const add = useAddToList();
  const nav = useNavigate();

  if (q.isPending) return <div className="p-4 md:p-8"><div className="skeleton h-[60vh]" aria-hidden /><p className="sr-only" role="status">Loading featured anime…</p></div>;
  if (q.isError) return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center" role="alert">
      <h1 className="text-2xl">We couldn't load anime right now</h1>
      <p className="mt-2 text-muted">{(q.error as Error).message}</p>
      <button className="btn btn-primary mt-6" onClick={() => q.refetch()}>Try again</button>
    </div>
  );

  const c = q.data.collections;
  // Featured = the highest-ranked title that has artwork, from the real MAL ranking.
  const featured = c.topRated.items.find((a) => a.image) ?? c.topRated.items[0] ?? c.popular.items[0];
  const status = featured ? ids.data?.get(featured.malId) : undefined;

  return (
    <div>
      <div className="px-4 pt-4 md:px-8"><SourceBanner source={q.data.source} notice={q.data.notice} /></div>

      {featured && (
        <section aria-label="Featured anime" className="relative mx-4 overflow-hidden rounded-3xl border border-line md:mx-8" style={{ minHeight: 'min(70vh, 560px)' }}>
          <Poster src={featured.image} title={featured.title} className="absolute inset-0 size-full scale-110 blur-[2px]" />
          <div className="absolute inset-0 bg-gradient-to-br from-deep/80 to-transparent" aria-hidden />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgb(14 7 7 / 0.95) 5%, rgb(14 7 7 / 0.6) 50%, rgb(68 16 16 / 0.3))' }} aria-hidden />
          <div className="relative flex w-full flex-col justify-end gap-4 p-6 md:flex-row md:items-end md:justify-start md:p-12" style={{ minHeight: "inherit" }}>
            <div className="hidden w-44 shrink-0 overflow-hidden rounded-xl shadow-2xl md:block aspect-[2/3]"><Poster src={featured.image} title={featured.title} className="size-full" /></div>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-light">Featured · from MyAnimeList</p>
              <h1 className="mt-1 text-3xl md:text-5xl text-white"><DecodeText text={featured.title} /></h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/85">
                {featured.malScore != null && <span className="inline-flex items-center gap-1"><Star size={14} className="fill-current text-warning" aria-hidden />{featured.malScore.toFixed(2)} MAL</span>}
                {featured.year && <span>{featured.year}</span>}
                {featured.genres.slice(0, 3).map((g) => <span key={g} className="rounded-full bg-white/15 px-2 py-0.5">{g}</span>)}
              </p>
              {featured.synopsis && <p className="prose-line mt-3 line-clamp-3 text-sm text-white/85 md:text-base">{featured.synopsis}</p>}
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to={`/anime/${featured.malId}`} className="btn btn-primary"><Info size={18} aria-hidden /> View details</Link>
                <button className="btn" disabled={!!status || add.isPending}
                  onClick={() => (user ? add.mutate({ malId: featured.malId, title: featured.title }) : nav('/login', { state: { from: '/' } }))}>
                  {status ? <><Check size={18} aria-hidden /> {STATUS_LABEL[status]}</> : <><Plus size={18} aria-hidden /> Add to My List</>}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <section aria-label="Browse by genre" className="px-4 py-8 md:px-8">
        <h2 className="mb-3 text-xl md:text-2xl">Explore by genre</h2>
        <div className="flex flex-wrap gap-2">
          {GENRES.map((g) => <Link key={g} to={`/anime?genre=${encodeURIComponent(g)}`} className="btn !min-h-11">{g}</Link>)}
        </div>
      </section>

      <div className="mt-2">
        {Object.entries(c).map(([key, col]) => (
          <Carousel key={key} title={col.label} subtitle={`Source: ${col.origin}`} count={col.items.length}>
            {col.items.map((a) => <AnimeCard key={a.malId} a={a} />)}
          </Carousel>
        ))}
      </div>
    </div>
  );
}
