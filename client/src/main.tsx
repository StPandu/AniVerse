import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import App from './App';
import { AuthProvider, type User } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } },
});

// Applies the account's saved theme once the user is known, without re-triggering the wipe.
function Providers() {
  const [user, setUser] = useState<User | null>(null);
  return (
    <ThemeProvider loggedIn={!!user}>
      <ToastProvider>
        <AuthProvider onUser={setUser}>
          <ThemeSync user={user} />
          <App />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

import { useEffect } from 'react';
import { useTheme } from './context/ThemeContext';
function ThemeSync({ user }: { user: User | null }) {
  const { setTheme } = useTheme();
  useEffect(() => {
    if (user?.theme) document.documentElement.dataset.theme = user.theme.toLowerCase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);
  void setTheme;
  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Providers />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
