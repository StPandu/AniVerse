import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from '../lib/api';

type Theme = 'dark' | 'light';
interface Ctx { theme: Theme; toggle: (origin?: HTMLElement | null) => void; setTheme: (t: Theme) => void }
const ThemeCtx = createContext<Ctx | null>(null);
const KEY = 'aniverse-theme'; // a UI preference only, not a credential

const read = (): Theme => {
  try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
};
const apply = (t: Theme) => { document.documentElement.dataset.theme = t; };

export function ThemeProvider({ children, loggedIn }: { children: ReactNode; loggedIn: boolean }) {
  const [theme, setThemeState] = useState<Theme>(read);
  const target = useRef<Theme>(theme); // always the latest requested theme, even if an animation is interrupted

  useEffect(() => { apply(theme); }, [theme]);

  const persist = useCallback((t: Theme) => {
    try { localStorage.setItem(KEY, t); } catch { /* private mode: still works for this session */ }
    if (loggedIn) api('/profile', { method: 'PATCH', body: { theme: t.toUpperCase() } }).catch(() => undefined);
  }, [loggedIn]);

  const setTheme = useCallback((t: Theme) => { target.current = t; setThemeState(t); apply(t); persist(t); }, [persist]);

  const toggle = useCallback((origin?: HTMLElement | null) => {
    const next: Theme = target.current === 'dark' ? 'light' : 'dark';
    target.current = next;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = (document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } }).startViewTransition;

    const commit = () => { apply(next); setThemeState(next); };
    if (!start || reduce || !origin) { commit(); persist(next); return; }

    const r = origin.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = start.call(document, commit);
    vt.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    }).catch(() => undefined);
    // Whatever happens to the animation (skipped, interrupted), the final theme is enforced.
    vt.finished.finally(() => { apply(target.current); setThemeState(target.current); });
    persist(next);
  }, [persist]);

  return <ThemeCtx.Provider value={{ theme, toggle, setTheme }}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => {
  const c = useContext(ThemeCtx);
  if (!c) throw new Error('useTheme outside ThemeProvider');
  return c;
};
