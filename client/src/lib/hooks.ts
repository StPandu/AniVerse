import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api, type ListItem, type WatchStatus } from './api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

/** Which anime the signed-in user already tracks (for quick-add buttons). */
export function useListIds() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['list-ids', user?.id],
    enabled: !!user,
    queryFn: () => api<{ entries: Array<{ malId: number; status: WatchStatus }> }>('/list/ids'),
    select: (d) => new Map(d.entries.map((e) => [e.malId, e.status])),
  });
}

export function useAddToList() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (v: { malId: number; title?: string; status?: WatchStatus }) => api<{ item: ListItem }>('/list', { method: 'POST', body: { malId: v.malId, status: v.status ?? 'PLAN_TO_WATCH' } }),
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: ['list-ids'] });
      qc.invalidateQueries({ queryKey: ['list'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
      toast('success', `${v.title ?? 'Anime'} added to your list.`);
    },
    onError: (e: Error) => toast('error', e.message),
  });
}

/** Saves a scroll position per key so returning from a detail page lands where the user left. */
export function useScrollRestore(key: string, ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const saved = sessionStorage.getItem(`scroll:${key}`);
    if (saved) window.scrollTo(0, Number(saved));
    const save = () => sessionStorage.setItem(`scroll:${key}`, String(window.scrollY));
    window.addEventListener('pagehide', save);
    return () => { save(); window.removeEventListener('pagehide', save); };
  }, [key, ready]);
}
