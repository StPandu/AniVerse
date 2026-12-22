import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Network, Search } from 'lucide-react';
import { api } from '../lib/api';
import { useDebounced } from '../lib/hooks';

interface Franchises { franchises: Array<{ slug: string; name: string; description: string | null; entryCount: number }> }

export default function Universe() {
  const [text, setText] = useState('');
  const q = useDebounced(text.trim(), 300);
  const res = useQuery({ queryKey: ['franchises', q], queryFn: () => api<Franchises>(`/franchises?q=${encodeURIComponent(q)}`), placeholderData: (p) => p });

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-8">
      <h1 className="text-3xl">AniVerse Universe</h1>
      <p className="prose-line mt-1 text-text-2">Explore how seasons, films and spin-offs connect. Every map shows how entries relate and lets you switch between release, chronological and recommended viewing order.</p>

      <div className="field mt-6 max-w-md">
        <label htmlFor="fq">Search franchises</label>
        <div className="relative"><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden /><input id="fq" type="search" className="!pl-10" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Naruto" autoComplete="off" /></div>
      </div>

      <div className="mt-6" aria-live="polite">
        {res.isPending ? <div className="grid gap-4 sm:grid-cols-2" aria-hidden>{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-32" />)}</div>
          : res.isError ? <div role="alert" className="card p-8 text-center"><p>{(res.error as Error).message}</p><button className="btn btn-primary mt-3" onClick={() => res.refetch()}>Try again</button></div>
          : res.data.franchises.length === 0 ? (
            <div className="card p-10 text-center"><p className="font-semibold">{q ? `No franchise matches "${q}"` : 'No franchises available yet'}</p>
              <p className="mt-1 text-sm text-muted">{q ? 'Check the spelling or clear the search.' : 'Run the database seed (npm run db:seed) to load the curated franchise dataset.'}</p>
              {q && <button className="btn mt-4" onClick={() => setText('')}>Clear search</button>}</div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {res.data.franchises.map((f) => (
                <li key={f.slug}><Link to={`/universe/${f.slug}`} className="card flex h-full gap-4 p-5 transition hover:-translate-y-1 hover:border-main">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-main text-white"><Network aria-hidden /></span>
                  <span><strong className="block text-lg">{f.name}</strong><span className="line-clamp-2 text-sm text-muted">{f.description}</span><span className="mt-2 block text-xs text-light">{f.entryCount} entries</span></span>
                </Link></li>
              ))}
            </ul>
          )}
      </div>
      <p className="mt-8 text-xs text-muted">Franchise relationships and viewing orders are hand-curated by AniVerse; artwork and years come from MyAnimeList.</p>
    </div>
  );
}
