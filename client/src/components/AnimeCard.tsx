import { Link, useNavigate } from 'react-router-dom';
import { Check, ImageOff, Plus, Star } from 'lucide-react';
import { motion } from 'framer-motion';
import type { AnimeCard as Card } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useAddToList, useListIds } from '../lib/hooks';
import { STATUS_LABEL } from '../lib/api';

export function Poster({ src, title, className = '' }: { src: string | null; title: string; className?: string }) {
  // Missing artwork gets a deliberate placeholder instead of a broken image.
  return src ? (
    <img src={src} alt="" loading="lazy" className={`object-cover ${className}`} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
  ) : (
    <div className={`grid place-items-center bg-surface-3 text-muted ${className}`} role="img" aria-label={`No artwork for ${title}`}>
      <ImageOff size={28} aria-hidden />
    </div>
  );
}

export function AnimeCard({ a, compact = false }: { a: Card; compact?: boolean }) {
  const { user } = useAuth();
  const ids = useListIds();
  const add = useAddToList();
  const nav = useNavigate();
  const status = ids.data?.get(a.malId);

  const onAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!user) return nav('/login', { state: { from: `/anime/${a.malId}` } });
    if (!status) add.mutate({ malId: a.malId, title: a.title });
  };

  return (
    <motion.article whileHover={{ y: -6, scale: 1.02 }} transition={{ type: 'spring', stiffness: 400, damping: 26 }} className="group relative">
      <Link to={`/anime/${a.malId}`} className="block card overflow-hidden transition-shadow group-hover:shadow-[var(--shadow-lift)]" aria-label={`${a.title}, open details`}>
        <div className="relative aspect-[2/3]">
          <Poster src={a.image} title={a.title} className="absolute inset-0 size-full" />
          {a.malScore != null && (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-xs font-semibold text-white" title="MyAnimeList score">
              <Star size={12} className="fill-current text-warning" aria-hidden /> {a.malScore.toFixed(2)}<span className="sr-only"> MyAnimeList score</span>
            </span>
          )}
        </div>
        <div className="p-3">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug">{a.title}</h3>
          {!compact && (
            <p className="mt-1 text-xs text-muted">
              {[a.type?.toUpperCase().replace('_', ' '), a.year, a.episodes ? `${a.episodes} ep` : null].filter(Boolean).join(' · ') || 'Details unavailable'}
            </p>
          )}
        </div>
      </Link>
      {/* 44px hit area, larger than the visible icon. */}
      <button
        type="button" onClick={onAdd} disabled={!!status || add.isPending}
        aria-label={status ? `${a.title} is in your list: ${STATUS_LABEL[status]}` : `Add ${a.title} to My List`}
        title={status ? STATUS_LABEL[status] : 'Add to My List'}
        className="absolute right-2 top-2 grid size-11 place-items-center rounded-full bg-black/60 text-white opacity-100 md:opacity-0 transition focus-visible:opacity-100 group-hover:opacity-100 hover:bg-main disabled:hover:bg-black/60"
      >
        {status ? <Check size={18} aria-hidden /> : <Plus size={18} aria-hidden />}
      </button>
    </motion.article>
  );
}

export function CardGridSkeleton({ n = 12 }: { n?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6" aria-hidden>
      {Array.from({ length: n }, (_, i) => <div key={i} className="skeleton aspect-[2/3.6]" />)}
    </div>
  );
}

export function SourceBanner({ source, notice }: { source?: string; notice?: string }) {
  if (source !== 'fallback') return null;
  return (
    <p role="status" className="mb-4 rounded-lg border border-warning/50 bg-warning/10 px-4 py-3 text-sm">
      <strong>Offline sample.</strong> {notice ?? 'This is not live MyAnimeList data.'} Add a MyAnimeList Client ID to the server's <code>.env</code> to see real data.
    </p>
  );
}
