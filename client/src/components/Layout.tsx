import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Compass, Home, LibraryBig, LogOut, Moon, Network, Search, Sun, User as UserIcon, Clapperboard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';

const NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/anime', label: 'Anime', icon: Clapperboard },
  { to: '/my-list', label: 'My List', icon: LibraryBig },
  { to: '/universe', label: 'Universe', icon: Network },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 font-extrabold tracking-tight text-lg" aria-label="AniVerse home">
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="var(--brand-main)" />
        <circle cx="16" cy="16" r="9" fill="none" stroke="var(--brand-accent)" strokeWidth="2" opacity="0.9" />
        <circle cx="16" cy="16" r="3.2" fill="var(--brand-accent)" />
      </svg>
      <span>Ani<span className="text-main">Verse</span></span>
    </Link>
  );
}

function SearchBox() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  return (
    <form role="search" className="relative w-full max-w-xs" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { nav(`/anime?q=${encodeURIComponent(q.trim())}`); } }}>
      <label htmlFor="global-search" className="sr-only">Search anime</label>
      <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
      <input id="global-search" value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Search anime" autoComplete="off"
        className="h-11 w-full rounded-full border border-line bg-input pl-10 pr-3 text-sm" />
    </form>
  );
}

export function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const loc = useLocation();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => { setMenu(false); }, [loc.pathname]);

  const resend = async () => {
    try { await api('/auth/resend-verification', { method: 'POST' }); toast('info', 'Verification email sent. Check your inbox.'); }
    catch (e) { toast('error', (e as Error).message); }
  };

  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-main focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      <header className="sticky top-0 z-50 border-b border-line bg-bg/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-3 px-4 md:px-8">
          <Logo />
          <nav aria-label="Primary" className="ml-4 hidden items-center gap-1 lg:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) => `relative rounded-full px-3 py-2 text-sm font-medium transition-colors hover:bg-surface-2 ${isActive ? 'text-text' : 'text-muted'}`}>
                {({ isActive }) => (<>{n.label}{isActive && <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded bg-main" aria-hidden />}{isActive && <span className="sr-only"> (current page)</span>}</>)}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden md:block w-64"><SearchBox /></div>
            <button ref={toggleRef} className="btn !w-11 !p-0" onClick={() => toggle(toggleRef.current)} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
              {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
            </button>
            {user ? (
              <>
                <button className="btn !w-11 !p-0 hidden sm:inline-flex" aria-label="Notifications" onClick={() => toast('info', user.emailVerified ? 'You are all caught up.' : 'Verify your email to unlock everything.')}><Bell size={18} aria-hidden /></button>
                <div className="relative">
                  <button className="grid size-11 place-items-center overflow-hidden rounded-full border border-line bg-surface-3 font-semibold" aria-label="Account menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
                    {user.avatar ? <img src={user.avatar} alt="" className="size-full object-cover" /> : user.username[0].toUpperCase()}
                  </button>
                  {menu && (
                    <div className="card absolute right-0 mt-2 w-56 p-2" role="menu">
                      <p className="truncate px-3 py-2 text-sm text-muted">Signed in as <strong className="text-text">{user.username}</strong></p>
                      <Link role="menuitem" to="/profile" className="block rounded-lg px-3 py-3 text-sm hover:bg-surface-2">Profile &amp; settings</Link>
                      <button role="menuitem" className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left text-sm hover:bg-surface-2" onClick={async () => { await logout(); setMenu(false); toast('info', 'You have been logged out.'); }}>
                        <LogOut size={16} aria-hidden /> Log out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="btn hidden sm:inline-flex">Log in</Link>
                <Link to="/register" className="btn btn-primary">Sign up</Link>
              </>
            )}
          </div>
        </div>
        <div className="px-4 pb-3 md:hidden"><SearchBox /></div>
      </header>

      {user && !user.emailVerified && (
        <div role="status" className="border-b border-warning/40 bg-warning/10 px-4 py-2 text-center text-sm">
          Please verify your email address. <button className="font-semibold underline" onClick={resend}>Resend verification email</button>
        </div>
      )}

      <main id="main" tabIndex={-1}><Outlet /></main>

      <footer className="mx-auto mt-16 max-w-[1500px] border-t border-line px-4 py-8 text-xs text-muted md:px-8">
        Anime data provided by <a className="underline" href="https://myanimelist.net" target="_blank" rel="noreferrer">MyAnimeList</a> via its official API.
        Franchise relationships are curated by AniVerse. AniVerse is not affiliated with MyAnimeList.
      </footer>

      {/* Mobile bottom navigation: large 56px targets. */}
      <nav aria-label="Primary mobile" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-6 border-t border-line bg-bg/95 backdrop-blur lg:hidden">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${isActive ? 'text-main' : 'text-muted'}`}>
            {({ isActive }) => (<><n.icon size={20} aria-hidden strokeWidth={isActive ? 2.6 : 2} /><span>{n.label}</span>{isActive && <span className="sr-only">(current page)</span>}</>)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
