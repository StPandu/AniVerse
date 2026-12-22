import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { CheckCheck, ChevronDown, Minus, Plus, Trash2 } from 'lucide-react';
import { api, STATUS_LABEL, type ListItem, type WatchStatus } from '../lib/api';
import { Poster } from '../components/AnimeCard';
import { CheckDraw, Odometer, useReduced } from '../components/fx';
import { useToast } from '../context/ToastContext';

interface ListResp { items: ListItem[]; counts: Partial<Record<WatchStatus, number>> }
const STATUSES = Object.keys(STATUS_LABEL) as WatchStatus[];
const REVEAL = 168; // px revealed by a swipe

export default function MyList() {
  const [status, setStatus] = useState<'ALL' | WatchStatus>('ALL');
  const [sort, setSort] = useState('updated');
  const qc = useQueryClient();
  const toast = useToast();
  const key = ['list', status, sort];
  const q = useQuery({ queryKey: key, queryFn: () => api<ListResp>(`/list?status=${status}&sort=${sort}`), placeholderData: (p) => p });
  const [removing, setRemoving] = useState<ListItem | null>(null);
  const [flash, setFlash] = useState<number | null>(null);

  const update = useMutation({
    mutationFn: (v: { malId: number; patch: Record<string, unknown> }) => api<{ item: ListItem }>(`/list/${v.malId}`, { method: 'PATCH', body: v.patch }),
    // Immediate UI: progress changes are applied optimistically and reconciled with the server's answer.
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: ['list'] });
      const prev = qc.getQueryData<ListResp>(key);
      if (prev) qc.setQueryData<ListResp>(key, { ...prev, items: prev.items.map((i) => {
        if (i.malId !== v.malId) return i;
        const p = v.patch as Partial<ListItem> & { status?: WatchStatus };
        let w = p.watchedEpisodes ?? i.watchedEpisodes;
        if (i.totalEpisodes) w = Math.min(w, i.totalEpisodes);
        return { ...i, watchedEpisodes: Math.max(0, w), progress: i.totalEpisodes ? Math.round((Math.max(0, w) / i.totalEpisodes) * 100) : null };
      }) });
      return { prev };
    },
    onError: (e: Error, _v, ctx) => { if (ctx?.prev) qc.setQueryData(key, ctx.prev); toast('error', e.message); },
    onSuccess: (_r, v) => { if ('watchedEpisodes' in v.patch) { setFlash(v.malId); setTimeout(() => setFlash(null), 1200); } },
    onSettled: () => { qc.invalidateQueries({ queryKey: ['list'] }); qc.invalidateQueries({ queryKey: ['list-ids'] }); qc.invalidateQueries({ queryKey: ['profile'] }); },
  });

  const del = useMutation({
    mutationFn: (malId: number) => api(`/list/${malId}`, { method: 'DELETE' }),
    // Rows are removed from the cache only after the server confirms, which is what triggers the collapse.
    onSuccess: (_r, malId) => {
      qc.setQueriesData<ListResp>({ queryKey: ['list'] }, (d) => d && { ...d, items: d.items.filter((i) => i.malId !== malId) });
      qc.invalidateQueries({ queryKey: ['list'] }); qc.invalidateQueries({ queryKey: ['list-ids'] }); qc.invalidateQueries({ queryKey: ['profile'] });
      toast('success', 'Removed from your list.'); setRemoving(null);
    },
    onError: (e: Error) => { toast('error', `Couldn't remove it: ${e.message}`); setRemoving(null); },
  });

  const counts = q.data?.counts ?? {};
  const total = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const items = q.data?.items ?? [];
  const episodes = items.reduce((s, i) => s + i.watchedEpisodes, 0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 md:px-8">
      <h1 className="text-3xl">My List</h1>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="card p-3"><p className="text-3xl font-bold"><Odometer value={total} /></p><p className="text-xs text-muted">Tracked</p></div>
        <div className="card p-3"><p className="text-3xl font-bold"><Odometer value={counts.COMPLETED ?? 0} /></p><p className="text-xs text-muted">Completed</p></div>
        <div className="card p-3"><p className="text-3xl font-bold"><Odometer value={episodes} /></p><p className="text-xs text-muted">Episodes{status === 'ALL' ? ' watched' : ' (in view)'}</p></div>
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div role="tablist" aria-label="Filter by status" className="flex flex-wrap gap-2">
          {(['ALL', ...STATUSES] as const).map((s) => (
            <button key={s} role="tab" aria-selected={status === s} onClick={() => setStatus(s)} className={`btn !min-h-10 text-sm ${status === s ? 'btn-primary' : ''}`}>
              {s === 'ALL' ? 'All' : STATUS_LABEL[s]} <span className="opacity-70">{s === 'ALL' ? total : counts[s] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="field flex items-center gap-2"><label htmlFor="lsort" className="!m-0 text-sm">Sort</label>
          <select id="lsort" className="!w-auto" value={sort} onChange={(e) => setSort(e.target.value)}><option value="updated">Recently updated</option><option value="title">Title</option><option value="rating">My rating</option></select></div>
      </div>

      <div className="mt-5" aria-live="polite">
        {q.isPending ? <div className="space-y-3" aria-hidden>{[0, 1, 2].map((i) => <div key={i} className="skeleton h-28" />)}</div>
          : q.isError ? <div role="alert" className="card p-8 text-center"><p>{(q.error as Error).message}</p><button className="btn btn-primary mt-3" onClick={() => q.refetch()}>Try again</button></div>
          : items.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-lg font-semibold">{total === 0 ? 'Your list is empty' : `Nothing marked "${status === 'ALL' ? 'All' : STATUS_LABEL[status]}" yet`}</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{total === 0 ? 'Find something you want to watch, then press the + button on any anime to add it here. You can track episodes, ratings and notes.' : 'Change a title\'s status from its row, or pick another tab.'}</p>
              <div className="mt-4 flex justify-center gap-3"><Link to="/discover" className="btn btn-primary">Discover anime</Link><Link to="/anime" className="btn">Browse catalogue</Link></div>
            </div>
          ) : (
            <ul className="space-y-3">
              <AnimatePresence initial={false}>
                {items.map((i) => (
                  <Row key={i.malId} item={i} flash={flash === i.malId}
                    onPatch={(patch) => update.mutate({ malId: i.malId, patch })} onRemove={() => setRemoving(i)} />
                ))}
              </AnimatePresence>
            </ul>
          )}
      </div>

      <ConfirmDialog item={removing} busy={del.isPending} onCancel={() => setRemoving(null)} onConfirm={() => removing && del.mutate(removing.malId)} />
    </div>
  );
}

function Row({ item: i, flash, onPatch, onRemove }: { item: ListItem; flash: boolean; onPatch: (p: Record<string, unknown>) => void; onRemove: () => void }) {
  const reduced = useReduced();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState(i.notes ?? '');
  const [x, setX] = useState(0);
  const settle = (_: unknown, info: PanInfo) => setX(info.offset.x < -REVEAL / 2 ? -REVEAL : 0);
  const done = i.totalEpisodes != null && i.watchedEpisodes >= i.totalEpisodes;

  return (
    <motion.li
      layout={!reduced}
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginTop: 0, transition: { duration: 0.28, ease: [0.4, 0, 0.2, 1] } }}
      className="relative overflow-hidden rounded-[var(--radius)]"
    >
      {/* Swipe-revealed actions (touch). Equivalent buttons always exist inside the row. */}
      <div className="absolute inset-y-0 right-0 flex w-[168px] md:hidden" aria-hidden={x === 0}>
        <button tabIndex={x === 0 ? -1 : 0} className="flex-1 bg-success/90 text-sm font-semibold text-black" onClick={() => { onPatch({ status: 'COMPLETED' }); setX(0); }}>Complete</button>
        <button tabIndex={x === 0 ? -1 : 0} className="flex-1 bg-danger text-sm font-semibold text-black" onClick={() => { onRemove(); setX(0); }}>Remove</button>
      </div>
      <motion.div
        drag={reduced ? false : 'x'} dragConstraints={{ left: -REVEAL, right: 0 }} dragElastic={0.08} onDragEnd={settle}
        animate={{ x }} transition={{ type: 'spring', stiffness: 500, damping: 40 }}
        whileDrag={{ scale: 1.02, y: -3, boxShadow: 'var(--shadow-lift)' }} /* drag lift */
        className="card relative touch-pan-y"
      >
        <div className="flex gap-3 p-3">
          <Link to={`/anime/${i.malId}`} className="w-16 shrink-0 overflow-hidden rounded-lg aspect-[2/3]" aria-label={`Open ${i.title}`}><Poster src={i.image} title={i.title} className="size-full" /></Link>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <Link to={`/anime/${i.malId}`} className="line-clamp-2 font-semibold leading-snug hover:underline">{i.title}</Link>
              <AnimatePresence>{flash && <motion.span initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="shrink-0"><CheckDraw size={26} /></motion.span>}</AnimatePresence>
            </div>
            <p className="text-xs text-muted">{[i.type?.toUpperCase().replace('_', ' '), i.year].filter(Boolean).join(' · ')}</p>

            <div className="mt-2 flex items-center gap-2">
              <button className="btn !min-h-11 !w-11 !p-0" aria-label={`Decrease watched episodes for ${i.title}`} disabled={i.watchedEpisodes <= 0} onClick={() => onPatch({ watchedEpisodes: i.watchedEpisodes - 1 })}><Minus size={16} aria-hidden /></button>
              <p className="min-w-[5.5rem] text-center text-sm tabular-nums" aria-live="polite"><strong>{i.watchedEpisodes}</strong> / {i.totalEpisodes ?? '?'} ep</p>
              <button className="btn !min-h-11 !w-11 !p-0" aria-label={`Increase watched episodes for ${i.title}`} disabled={done} title={done ? 'All episodes watched' : undefined} onClick={() => onPatch({ watchedEpisodes: i.watchedEpisodes + 1 })}><Plus size={16} aria-hidden /></button>
              {i.progress != null && <span className="text-xs text-muted">{i.progress}%</span>}
            </div>
            {i.progress != null && (
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={i.progress} aria-label={`${i.title} progress`}>
                <motion.div className="h-full rounded-full bg-main" initial={false} animate={{ width: `${i.progress}%` }} transition={{ type: 'spring', stiffness: 200, damping: 24 }} />
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="field"><label className="sr-only" htmlFor={`s-${i.malId}`}>Status for {i.title}</label>
                <select id={`s-${i.malId}`} className="!min-h-10 !w-auto !py-1 text-sm" value={i.status} onChange={(e) => onPatch({ status: e.target.value })}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select></div>
              <div className="field"><label className="sr-only" htmlFor={`r-${i.malId}`}>Your rating for {i.title}</label>
                <select id={`r-${i.malId}`} className="!min-h-10 !w-auto !py-1 text-sm" value={i.personalRating ?? ''} onChange={(e) => onPatch({ personalRating: e.target.value ? Number(e.target.value) : null })}><option value="">Not rated</option>{Array.from({ length: 10 }, (_, n) => 10 - n).map((n) => <option key={n} value={n}>{n} / 10</option>)}</select></div>
              <button className="btn !min-h-10 text-sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}><ChevronDown size={16} className={open ? 'rotate-180' : ''} aria-hidden /> Details</button>
              <button className="btn !min-h-10 text-sm hidden md:inline-flex" onClick={() => onPatch({ status: 'COMPLETED' })} disabled={i.status === 'COMPLETED'}><CheckCheck size={16} aria-hidden /> Complete</button>
              <button className="btn btn-danger !min-h-10 text-sm" onClick={onRemove} aria-label={`Remove ${i.title} from list`}><Trash2 size={16} aria-hidden /> Remove</button>
            </div>

            {open && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="field"><label htmlFor={`sd-${i.malId}`}>Start date</label><input id={`sd-${i.malId}`} type="date" defaultValue={i.startDate ?? ''} onBlur={(e) => e.target.value !== (i.startDate ?? '') && onPatch({ startDate: e.target.value || null })} /></div>
                <div className="field"><label htmlFor={`cd-${i.malId}`}>Completion date</label><input id={`cd-${i.malId}`} type="date" defaultValue={i.completionDate ?? ''} onBlur={(e) => e.target.value !== (i.completionDate ?? '') && onPatch({ completionDate: e.target.value || null })} /></div>
                <div className="field sm:col-span-2"><label htmlFor={`n-${i.malId}`}>Private notes</label><textarea id={`n-${i.malId}`} rows={3} value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (i.notes ?? '') && onPatch({ notes: notes || null })} /><p className="hint">Only you can see these. Saved when you leave the box.</p></div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.li>
  );
}

function ConfirmDialog({ item, busy, onCancel, onConfirm }: { item: ListItem | null; busy: boolean; onCancel: () => void; onConfirm: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (item) ref.current?.focus(); }, [item]);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && item && onCancel(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [item, onCancel]);
  return (
    <AnimatePresence>
      {item && (
        <motion.div className="fixed inset-0 z-[90] grid place-items-center bg-black/60 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCancel}>
          <motion.div role="alertdialog" aria-modal="true" aria-labelledby="cd-t" aria-describedby="cd-d" className="card w-full max-w-sm p-6" initial={{ scale: 0.92, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }} onClick={(e) => e.stopPropagation()}>
            <h2 id="cd-t" className="text-lg">Remove from your list?</h2>
            <p id="cd-d" className="mt-2 text-sm text-text-2">“{item.title}” and your progress, rating and notes for it will be deleted. This can't be undone.</p>
            <div className="mt-5 flex justify-end gap-3">
              <button ref={ref} className="btn" onClick={onCancel} disabled={busy}>Keep it</button>
              <button className="btn btn-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Removing…' : 'Remove'}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
