import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { api, STATUS_LABEL, ApiError, type WatchStatus } from '../lib/api';
import { Poster } from '../components/AnimeCard';
import { AvatarStack, Odometer } from '../components/fx';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { GENRES } from '../lib/constants';

interface ProfileResp {
  profile: { username: string; avatar: string | null; biography: string | null; memberSince: string; preferredGenres: string[]; emailVerified: boolean };
  stats: { tracked: number; completed: number; watching: number; planned: number; onHold: number; dropped: number; averageRating: number | null; episodesWatched: number };
  favourites: Array<{ malId: number; title: string; image: string | null }>;
  recentActivity: Array<{ malId: number; title: string; image: string | null; status: WatchStatus; watchedEpisodes: number; updatedAt: string }>;
}

export default function Profile() {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['profile', user?.id], queryFn: () => api<ProfileResp>('/profile') });
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');
  const [genres, setGenres] = useState<string[]>([]);
  const [errs, setErrs] = useState<Record<string, string[]>>({});

  const save = useMutation({
    mutationFn: () => api('/profile', { method: 'PATCH', body: { biography: bio || null, avatar: avatar || null, preferredGenres: genres } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['profile'] }); refresh(); setEditing(false); toast('success', 'Profile updated.'); },
    onError: (e: ApiError) => { setErrs(e.fields ?? {}); toast('error', e.fields ? 'Please fix the highlighted fields.' : e.message); },
  });

  if (q.isPending) return <div className="mx-auto max-w-4xl p-4 md:p-8"><div className="skeleton h-48" aria-hidden /></div>;
  if (q.isError) return <div role="alert" className="mx-auto max-w-lg px-4 py-24 text-center"><p>{(q.error as Error).message}</p><button className="btn btn-primary mt-4" onClick={() => q.refetch()}>Try again</button></div>;
  const { profile: p, stats: s, favourites, recentActivity } = q.data;

  const startEdit = () => { setBio(p.biography ?? ''); setAvatar(p.avatar ?? ''); setGenres(p.preferredGenres); setErrs({}); setEditing(true); };
  const submit = (e: FormEvent) => { e.preventDefault(); setErrs({}); save.mutate(); };
  const tiles: Array<[string, number]> = [['Tracked', s.tracked], ['Completed', s.completed], ['Watching', s.watching], ['Planned', s.planned], ['Episodes watched', s.episodesWatched]];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 md:px-8">
      <section className="card flex flex-wrap items-start gap-5 p-5 md:p-6">
        <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-surface-3 text-3xl font-bold">
          {p.avatar ? <img src={p.avatar} alt={`${p.username}'s avatar`} className="size-full object-cover" /> : p.username[0].toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl">{p.username}</h1>
          <p className="text-xs text-muted">Member since {new Date(p.memberSince).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })}</p>
          {p.biography ? <p className="prose-line mt-3 whitespace-pre-line text-text-2">{p.biography}</p> : <p className="mt-3 text-sm text-muted">No biography yet. Tell people what you like to watch.</p>}
          {p.preferredGenres.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{p.preferredGenres.map((g) => <Link key={g} to={`/anime?genre=${encodeURIComponent(g)}`} className="rounded-full bg-surface-3 px-3 py-1 text-xs">{g}</Link>)}</div>}
        </div>
        {!editing && <button className="btn" onClick={startEdit}><Pencil size={16} aria-hidden /> Edit profile</button>}
      </section>

      {editing && (
        <form onSubmit={submit} className="card mt-4 grid gap-4 p-5" noValidate>
          <h2 className="text-lg">Edit profile</h2>
          <div className="field"><label htmlFor="bio">Biography</label><textarea id="bio" rows={4} maxLength={500} value={bio} onChange={(e) => setBio(e.target.value)} aria-invalid={!!errs.biography} /><p className="hint">{bio.length}/500</p>{errs.biography && <p className="err" role="alert">{errs.biography[0]}</p>}</div>
          <div className="field"><label htmlFor="avatar">Avatar image URL</label><input id="avatar" type="url" value={avatar} onChange={(e) => setAvatar(e.target.value)} placeholder="https://…" aria-invalid={!!errs.avatar} /><p className="hint">Link to a square image. Leave empty to use your initial.</p>{errs.avatar && <p className="err" role="alert">Enter a valid web address starting with https://</p>}</div>
          <fieldset><legend className="mb-2 text-sm font-semibold">Favourite genres</legend>
            <div className="flex flex-wrap gap-2">{GENRES.map((g) => { const on = genres.includes(g); return <button type="button" key={g} aria-pressed={on} className={`btn !min-h-10 text-sm ${on ? 'btn-primary' : ''}`} onClick={() => setGenres((x) => (on ? x.filter((y) => y !== g) : [...x, g]))}>{on ? '✓ ' : ''}{g}</button>; })}</div></fieldset>
          <div className="flex gap-3"><button className="btn btn-primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save changes'}</button><button type="button" className="btn" onClick={() => setEditing(false)}>Cancel</button></div>
        </form>
      )}

      <section className="mt-6" aria-label="Statistics">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {tiles.map(([l, v]) => <div key={l} className="card p-4 text-center"><p className="text-3xl font-bold"><Odometer value={v} /></p><p className="text-xs text-muted">{l}</p></div>)}
          <div className="card p-4 text-center"><p className="text-3xl font-bold">{s.averageRating ?? '—'}</p><p className="text-xs text-muted">Avg. rating</p></div>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="fav"><h2 id="fav" className="text-xl">Favourite anime</h2>
        {favourites.length === 0 ? <p className="card mt-3 p-6 text-center text-sm text-muted">No favourites yet. Open any anime and press <strong>Favourite</strong> to pin it here.</p> : (
          <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-8">{favourites.map((f) => <Link key={f.malId} to={`/anime/${f.malId}`} title={f.title} className="block overflow-hidden rounded-lg aspect-[2/3] card"><Poster src={f.image} title={f.title} className="size-full" /><span className="sr-only">{f.title}</span></Link>)}</div>)}
      </section>

      <section className="mt-8" aria-labelledby="act"><h2 id="act" className="text-xl">Recent activity</h2>
        {recentActivity.length === 0 ? <p className="card mt-3 p-6 text-center text-sm text-muted">Nothing yet. <Link className="text-link underline" to="/discover">Find an anime to start tracking.</Link></p> : (
          <>
            <div className="mt-3 flex items-center gap-3 text-sm text-muted"><AvatarStack people={recentActivity.slice(0, 5).map((r) => ({ name: r.title, avatar: r.image }))} /><span>Your latest updates</span></div>
            <ul className="mt-3 space-y-2">{recentActivity.map((r) => (
              <li key={r.malId} className="card flex items-center gap-3 p-3"><div className="w-10 shrink-0 overflow-hidden rounded aspect-[2/3]"><Poster src={r.image} title={r.title} className="size-full" /></div>
                <div className="min-w-0 flex-1"><Link to={`/anime/${r.malId}`} className="line-clamp-1 font-medium hover:underline">{r.title}</Link><p className="text-xs text-muted">{STATUS_LABEL[r.status]} · {r.watchedEpisodes} ep watched</p></div>
                <time className="text-xs text-muted" dateTime={r.updatedAt}>{new Date(r.updatedAt).toLocaleDateString()}</time></li>))}</ul>
          </>)}
      </section>
    </div>
  );
}
