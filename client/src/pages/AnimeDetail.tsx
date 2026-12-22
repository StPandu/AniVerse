import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Network, Star, Trash2 } from 'lucide-react';
import { api, ApiError, STATUS_LABEL, type AnimeCard as Card, type AnimeDetail as Detail, type WatchStatus } from '../lib/api';
import { AnimeCard, Poster, SourceBanner } from '../components/AnimeCard';
import { Carousel } from '../components/Carousel';
import { CheckDraw, DecodeText } from '../components/fx';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useAddToList, useListIds } from '../lib/hooks';

interface Resp { anime: Detail; meta: { source: 'mal' | 'fallback'; notice?: string; stale?: boolean }; community: { averageRating: number | null; reviewCount: number; favouriteCount: number } }
interface Review { id: string; rating: number; reviewText: string; createdAt: string; updatedAt: string; author: string; avatar: string | null; mine: boolean }

const label = (s: string | null) => (s ? s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : null);

export default function AnimeDetail() {
  const malId = Number(useParams().malId);
  const { user } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const ids = useListIds();
  const add = useAddToList();
  const status = ids.data?.get(malId);

  const q = useQuery({ queryKey: ['anime', malId], queryFn: () => api<Resp>(`/anime/${malId}`), enabled: Number.isInteger(malId) });
  const franchise = useQuery({ queryKey: ['franchise-of', malId], queryFn: () => api<{ franchise: { slug: string; name: string } | null }>(`/franchises/by-anime/${malId}`) });
  const favs = useQuery({ queryKey: ['favourites', user?.id], enabled: !!user, queryFn: () => api<{ items: Array<{ malId: number }> }>('/favourites') });
  const isFav = !!favs.data?.items.some((f) => f.malId === malId);

  const toggleFav = useMutation({
    mutationFn: () => api(`/favourites/${malId}`, { method: isFav ? 'DELETE' : 'PUT' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['favourites'] }); qc.invalidateQueries({ queryKey: ['profile'] }); qc.invalidateQueries({ queryKey: ['anime', malId] }); toast('success', isFav ? 'Removed from favourites.' : 'Added to favourites.'); },
    onError: (e: Error) => toast('error', e.message),
  });
  const setStatus = useMutation({
    mutationFn: (s: WatchStatus) => api(`/list/${malId}`, { method: 'PATCH', body: { status: s } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['list-ids'] }); qc.invalidateQueries({ queryKey: ['list'] }); qc.invalidateQueries({ queryKey: ['profile'] }); toast('success', 'Status updated.'); },
    onError: (e: Error) => toast('error', e.message),
  });

  const needLogin = () => nav('/login', { state: { from: `/anime/${malId}` } });

  if (q.isPending) return <div className="mx-auto max-w-6xl p-4 md:p-8"><div className="skeleton h-72" aria-hidden /><p className="sr-only" role="status">Loading anime…</p></div>;
  if (q.isError) {
    const notFound = (q.error as ApiError).status === 404;
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center" role="alert">
        <h1 className="text-2xl">{notFound ? 'Anime not found' : "Couldn't load this anime"}</h1>
        <p className="mt-2 text-muted">{(q.error as Error).message}</p>
        <div className="mt-6 flex justify-center gap-3">{!notFound && <button className="btn btn-primary" onClick={() => q.refetch()}>Try again</button>}<Link to="/anime" className="btn">Browse anime</Link></div>
      </div>
    );
  }

  const { anime: a, meta, community } = q.data;
  const facts: Array<[string, string | number | null]> = [
    ['Type', a.type ? a.type.toUpperCase().replace('_', ' ') : null], ['Episodes', a.episodes], ['Status', label(a.status)],
    ['Year', a.year], ['Season', a.season ? `${label(a.season)} ${a.year ?? ''}` : null], ['Source', label(a.source)],
    ['Studios', a.studios.join(', ') || null],
  ];
  const sequels = a.related.filter((r) => ['sequel', 'prequel', 'parent_story', 'side_story', 'spin_off', 'alternative_version', 'summary', 'full_story'].includes(r.relation));

  return (
    <div>
      <div className="relative overflow-hidden border-b border-line">
        <Poster src={a.pictures[1] ?? a.image} title={a.title} className="absolute inset-0 size-full scale-110 opacity-40 blur-md" />
        <div className="absolute inset-0" style={{ background: 'var(--hero-wash)' }} aria-hidden />
        <div className="relative mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-[240px_1fr] md:px-8 md:py-12">
          <div className="mx-auto w-48 overflow-hidden rounded-xl shadow-2xl md:w-full aspect-[2/3]"><Poster src={a.image} title={a.title} className="size-full" /></div>
          <div>
            <SourceBanner source={meta.source} notice={meta.notice} />
            {meta.stale && <p role="status" className="mb-3 text-sm text-warning">Showing saved data: MyAnimeList couldn't be reached just now.</p>}
            <h1 className="text-3xl md:text-4xl"><DecodeText text={a.title} /></h1>
            {(a.alternativeTitles.english || a.alternativeTitles.japanese) && (
              <p className="mt-1 text-sm text-muted">{[a.alternativeTitles.english, a.alternativeTitles.japanese].filter(Boolean).join(' · ')}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">{a.genres.map((g) => <Link key={g} to={`/anime?genre=${encodeURIComponent(g)}`} className="rounded-full bg-surface-3 px-3 py-1 text-xs font-medium">{g}</Link>)}</div>

            <div className="mt-4 flex flex-wrap items-center gap-6">
              <div title="Score from MyAnimeList"><p className="text-xs uppercase tracking-wide text-muted">MyAnimeList</p><p className="flex items-center gap-1 text-2xl font-bold"><Star className="fill-current text-warning" size={20} aria-hidden />{a.malScore != null ? a.malScore.toFixed(2) : 'N/A'}</p>{a.malRank && <p className="text-xs text-muted">Rank #{a.malRank} · Popularity #{a.malPopularity ?? '—'}</p>}</div>
              <div title="Average from AniVerse members' reviews"><p className="text-xs uppercase tracking-wide text-muted">AniVerse members</p><p className="text-2xl font-bold">{community.averageRating != null ? community.averageRating.toFixed(1) : '—'}<span className="text-sm font-normal text-muted"> / 10</span></p><p className="text-xs text-muted">{community.reviewCount} review{community.reviewCount === 1 ? '' : 's'} · {community.favouriteCount} favourite{community.favouriteCount === 1 ? '' : 's'}</p></div>
            </div>

            {/* Primary actions: same place on every detail page. */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {status ? (
                <div className="field !m-0 flex items-center gap-2">
                  <label htmlFor="mystatus" className="!m-0 text-sm">In your list:</label>
                  <select id="mystatus" className="!w-auto" value={status} onChange={(e) => setStatus.mutate(e.target.value as WatchStatus)}>
                    {(Object.keys(STATUS_LABEL) as WatchStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </select>
                </div>
              ) : (
                <button className="btn btn-primary" disabled={add.isPending} onClick={() => (user ? add.mutate({ malId, title: a.title }) : needLogin())}>{add.isPending ? 'Adding…' : 'Add to My List'}</button>
              )}
              <button className={`btn ${isFav ? 'border-main text-main' : ''}`} aria-pressed={isFav} disabled={toggleFav.isPending} onClick={() => (user ? toggleFav.mutate() : needLogin())}>
                <Heart size={18} className={isFav ? 'fill-current' : ''} aria-hidden /> {isFav ? 'Favourited' : 'Favourite'}
              </button>
              {franchise.data?.franchise && <Link to={`/universe/${franchise.data.franchise.slug}`} className="btn"><Network size={18} aria-hidden /> Explore {franchise.data.franchise.name} universe</Link>}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 md:px-8 lg:grid-cols-[1fr_300px]">
        <div className="space-y-10">
          <section aria-labelledby="syn"><h2 id="syn" className="text-xl">Synopsis</h2>
            {a.synopsis ? <p className="prose-line mt-2 whitespace-pre-line text-text-2">{a.synopsis}</p> : <p className="mt-2 text-muted">MyAnimeList has no synopsis for this title.</p>}
            {a.background && <details className="mt-3"><summary className="cursor-pointer text-sm font-semibold">Background</summary><p className="prose-line mt-2 text-sm text-text-2">{a.background}</p></details>}
          </section>

          <ReviewSection malId={malId} title={a.title} />
        </div>
        <aside aria-label="Details" className="card h-fit p-5">
          <h2 className="mb-3 text-lg">Details</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {facts.filter(([, v]) => v != null && v !== '').map(([k, v]) => (<div key={k} className="contents"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>))}
          </dl>
          <p className="mt-4 text-xs text-muted">Facts supplied by MyAnimeList{meta.source === 'fallback' ? ' (offline sample: some fields unavailable)' : ''}.</p>
        </aside>
      </div>

      {sequels.length > 0 && <Carousel title="Related anime & seasons" subtitle="Source: MyAnimeList related titles">{sequels.map((r: Card & { relationLabel: string }) => <div key={r.malId}><p className="mb-1 text-xs font-semibold text-light">{r.relationLabel}</p><AnimeCard a={r} compact /></div>)}</Carousel>}
      {a.recommendations.length > 0 && <Carousel title="Recommended titles" subtitle="Source: MyAnimeList user recommendations">{a.recommendations.slice(0, 15).map((r) => <AnimeCard key={r.malId} a={r} compact />)}</Carousel>}
    </div>
  );
}

function ReviewSection({ malId, title }: { malId: number; title: string }) {
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [sort, setSort] = useState<'date' | 'rating'>('date');
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [errs, setErrs] = useState<Record<string, string[]>>({});
  const [done, setDone] = useState(false);
  const [editing, setEditing] = useState(false);

  const q = useQuery({ queryKey: ['reviews', malId, sort], queryFn: () => api<{ reviews: Review[] }>(`/reviews/anime/${malId}?sort=${sort}`) });
  const mine = q.data?.reviews.find((r) => r.mine);

  const save = useMutation({
    mutationFn: () => api('/reviews/anime/' + malId, { method: 'PUT', body: { rating, reviewText: text } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reviews', malId] }); qc.invalidateQueries({ queryKey: ['anime', malId] }); setDone(true); setEditing(false); setTimeout(() => setDone(false), 1800); },
    onError: (e: ApiError) => { setErrs(e.fields ?? {}); toast('error', e.fields ? 'Please fix the highlighted fields.' : e.message); },
  });
  const remove = useMutation({
    mutationFn: () => api('/reviews/anime/' + malId, { method: 'DELETE' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reviews', malId] }); qc.invalidateQueries({ queryKey: ['anime', malId] }); setRating(0); setText(''); toast('success', 'Review deleted.'); },
    onError: (e: Error) => toast('error', e.message),
  });

  const submit = (e: FormEvent) => { e.preventDefault(); setErrs({}); save.mutate(); };
  const showForm = !!user && (!mine || editing);

  return (
    <section aria-labelledby="rev">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="rev" className="text-xl">AniVerse reviews</h2>
        <div className="field flex items-center gap-2"><label htmlFor="rsort" className="!m-0 text-sm">Sort</label><select id="rsort" className="!w-auto" value={sort} onChange={(e) => setSort(e.target.value as 'date' | 'rating')}><option value="date">Newest</option><option value="rating">Highest rated</option></select></div>
      </div>

      {!user ? (
        <p className="card mt-3 p-4 text-sm"><Link className="text-link underline" to="/login" state={{ from: `/anime/${malId}` }}>Log in</Link> to rate and review {title}.</p>
      ) : showForm ? (
        <form onSubmit={submit} className="card relative mt-3 grid gap-4 p-4" noValidate>
          <fieldset>
            <legend className="mb-1 text-sm font-semibold">Your rating (1–10)</legend>
            <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Rating from 1 to 10">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <button type="button" key={n} role="radio" aria-checked={rating === n} onClick={() => setRating(n)}
                  className={`grid size-11 place-items-center rounded-lg border text-sm font-semibold transition ${rating === n ? 'border-main bg-main text-white scale-110' : 'border-line bg-surface-2 hover:bg-surface-3'}`}>{n}</button>
              ))}
            </div>
            {errs.rating && <p className="err mt-1 text-sm text-danger" role="alert">{errs.rating[0]}</p>}
          </fieldset>
          <div className="field">
            <label htmlFor="rtext">Your review</label>
            <textarea id="rtext" rows={5} value={text} onChange={(e) => setText(e.target.value)} aria-invalid={!!errs.reviewText} maxLength={5000} />
            <p className="hint">Plain text, at least 10 characters. Please avoid spoilers or mark them clearly.</p>
            {errs.reviewText && <p className="err" role="alert">{errs.reviewText[0]}</p>}
          </div>
          <div className="flex gap-3"><button className="btn btn-primary" disabled={save.isPending || rating === 0}>{save.isPending ? 'Saving…' : mine ? 'Update review' : 'Submit review'}</button>{editing && <button type="button" className="btn" onClick={() => setEditing(false)}>Cancel</button>}</div>
          {rating === 0 && <p className="hint">Choose a rating to enable submitting.</p>}
        </form>
      ) : null}

      <AnimatePresence>{done && <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="mt-3 flex items-center gap-3 text-success" role="status"><CheckDraw size={36} /> Review saved</motion.div>}</AnimatePresence>

      <div className="mt-4 space-y-3">
        {q.isPending ? <div className="skeleton h-24" aria-hidden /> : q.isError ? <p role="alert" className="text-danger">{(q.error as Error).message}</p> : q.data.reviews.length === 0 ? (
          <p className="card p-6 text-center text-sm text-muted">No reviews yet. Be the first to share what you thought.</p>
        ) : q.data.reviews.map((r) => (
          <article key={r.id} className="card p-4">
            <header className="flex items-center justify-between gap-3">
              <p className="font-semibold">{r.author}{r.mine && <span className="ml-2 rounded-full bg-main/20 px-2 py-0.5 text-xs text-light">You</span>}</p>
              <p className="flex items-center gap-1 text-sm"><Star size={14} className="fill-current text-warning" aria-hidden />{r.rating}/10</p>
            </header>
            <p className="prose-line mt-2 whitespace-pre-line text-sm text-text-2">{r.reviewText}</p>
            <footer className="mt-2 flex items-center justify-between text-xs text-muted">
              <time dateTime={r.createdAt}>{new Date(r.createdAt).toLocaleDateString()}</time>
              {r.mine && (
                <span className="flex gap-2">
                  <button className="btn !min-h-9 !px-3 text-xs" onClick={() => { setRating(r.rating); setText(r.reviewText); setEditing(true); }}>Edit</button>
                  <button className="btn btn-danger !min-h-9 !px-3 text-xs" onClick={() => { if (confirm('Delete your review? This cannot be undone.')) remove.mutate(); }}><Trash2 size={14} aria-hidden /> Delete</button>
                </span>
              )}
            </footer>
          </article>
        ))}
      </div>
    </section>
  );
}
