import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { Dice5, Network } from 'lucide-react';
import { api, type Collection } from '../lib/api';
import { AnimeCard, CardGridSkeleton, SourceBanner } from '../components/AnimeCard';
import { GENRES } from '../lib/constants';

export default function Discover() {
  const nav = useNavigate();
  const q = useQuery({ queryKey: ['home'], queryFn: () => api<{ source: 'mal' | 'fallback'; notice?: string; collections: Record<string, Collection> }>('/anime/home'), staleTime: 10 * 60_000 });

  const pool = q.data ? Object.values(q.data.collections).flatMap((c) => c.items).filter((a) => a.malScore != null || q.data!.source === 'fallback') : [];
  const surprise = () => { if (pool.length) nav(`/anime/${pool[Math.floor(Math.random() * pool.length)].malId}`); };

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6 md:px-8">
      <h1 className="text-3xl">Discover</h1>
      <p className="mt-1 text-sm text-muted">Three quick ways to find something to watch.</p>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <button className="card flex items-center gap-4 p-5 text-left transition hover:-translate-y-1" onClick={surprise} disabled={!pool.length}>
          <span className="grid size-12 place-items-center rounded-full bg-main text-white"><Dice5 aria-hidden /></span>
          <span><strong className="block">Surprise me</strong><span className="text-sm text-muted">Open a random pick from today's collections</span></span>
        </button>
        <Link to="/universe" className="card flex items-center gap-4 p-5 transition hover:-translate-y-1">
          <span className="grid size-12 place-items-center rounded-full bg-surface-3"><Network aria-hidden /></span>
          <span><strong className="block">Explore a franchise</strong><span className="text-sm text-muted">See how seasons, films and spin-offs connect</span></span>
        </Link>
        <Link to="/anime?status=currently_airing" className="card flex items-center gap-4 p-5 transition hover:-translate-y-1">
          <span className="grid size-12 place-items-center rounded-full bg-surface-3">▶</span>
          <span><strong className="block">What's airing now</strong><span className="text-sm text-muted">Follow along with current shows</span></span>
        </Link>
      </div>

      <section className="mt-10" aria-label="Genres">
        <h2 className="mb-3 text-xl">Pick a genre</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {GENRES.map((g) => <Link key={g} to={`/anime?genre=${encodeURIComponent(g)}`} className="card grid min-h-16 place-items-center px-3 text-center font-semibold transition hover:-translate-y-1 hover:border-main">{g}</Link>)}
        </div>
      </section>

      <div className="mt-10">
        <SourceBanner source={q.data?.source} notice={q.data?.notice} />
        {q.isPending ? <CardGridSkeleton n={6} /> : q.isError ? (
          <div role="alert" className="card p-8 text-center"><p>{(q.error as Error).message}</p><button className="btn btn-primary mt-3" onClick={() => q.refetch()}>Try again</button></div>
        ) : (['trending', 'hiddenGems', 'upcoming'] as const).map((k) => {
          const col = q.data.collections[k];
          return (
            <section key={k} className="mb-10" aria-label={col.label}>
              <h2 className="text-xl">{col.label}</h2>
              <p className="mb-3 text-xs text-muted">Source: {col.origin}</p>
              {col.items.length ? <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{col.items.slice(0, 6).map((a) => <AnimeCard key={a.malId} a={a} />)}</div> : <p className="text-sm text-muted">Nothing to show here yet.</p>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
