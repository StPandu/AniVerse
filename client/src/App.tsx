import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useAuth } from './context/AuthContext';
import HomePage from './pages/Home';
import { Login, Register, ForgotPassword, ResetPassword, VerifyEmail } from './pages/Auth';
import NotFound from './pages/NotFound';

// The map library is heavy, so Universe and the list/profile pages load on demand.
const Discover = lazy(() => import('./pages/Discover'));
const Catalogue = lazy(() => import('./pages/Catalogue'));
const AnimeDetail = lazy(() => import('./pages/AnimeDetail'));
const MyList = lazy(() => import('./pages/MyList'));
const Profile = lazy(() => import('./pages/Profile'));
const Universe = lazy(() => import('./pages/Universe'));
const UniverseFranchise = lazy(() => import('./pages/UniverseFranchise'));

/** Client-side guard for UX only; every protected API route independently enforces auth on the server. */
function Protected({ children }: { children: React.ReactElement }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="grid min-h-[50vh] place-items-center text-muted" role="status">Loading…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  return children;
}

export default function App() {
  return (
    <Suspense fallback={<div className="grid min-h-[50vh] place-items-center text-muted" role="status">Loading…</div>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="discover" element={<Discover />} />
          <Route path="anime" element={<Catalogue />} />
          <Route path="anime/:malId" element={<AnimeDetail />} />
          <Route path="my-list" element={<Protected><MyList /></Protected>} />
          <Route path="profile" element={<Protected><Profile /></Protected>} />
          <Route path="universe" element={<Universe />} />
          <Route path="universe/:slug" element={<UniverseFranchise />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="verify-email" element={<VerifyEmail />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
