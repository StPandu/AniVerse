import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

type Kind = 'success' | 'error' | 'warning' | 'info';
interface Toast { id: number; kind: Kind; message: string }
const ToastCtx = createContext<{ toast: (kind: Kind, message: string) => void } | null>(null);

const ICON = { success: CheckCircle2, error: XCircle, warning: AlertTriangle, info: Info } as const;
const COLOR = { success: 'text-success', error: 'text-danger', warning: 'text-warning', info: 'text-light' } as const;
const MAX = 5;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [expanded, setExpanded] = useState(false);
  const idRef = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((kind: Kind, message: string) => {
    const id = ++idRef.current;
    setToasts((t) => [...t.slice(-(MAX - 1)), { id, kind, message }]);
    setTimeout(() => dismiss(id), kind === 'error' ? 7000 : 4000);
  }, [dismiss]);

  // Newest first. Collapsed: older toasts peek out beneath, scaled down. Expanded: full list.
  const ordered = [...toasts].reverse();

  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div
        className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto z-[100] md:w-96 pointer-events-none"
        onMouseEnter={() => setExpanded(true)} onMouseLeave={() => setExpanded(false)}
        onFocus={() => setExpanded(true)} onBlur={() => setExpanded(false)}
        role="region" aria-label="Notifications"
      >
        <div className="relative flex flex-col-reverse gap-2 pointer-events-auto" aria-live="polite">
          <AnimatePresence initial={false}>
            {ordered.map((t, i) => {
              const Icon = ICON[t.kind];
              const depth = expanded ? 0 : Math.min(i, 3);
              return (
                <motion.div
                  key={t.id} layout
                  initial={{ opacity: 0, y: 24, scale: 0.95 }}
                  animate={{ opacity: 1 - depth * 0.18, y: expanded ? 0 : -depth * 0 , scale: 1 - depth * 0.05, marginBottom: expanded ? 0 : depth ? -52 : 0 }}
                  exit={{ opacity: 0, x: 60, transition: { duration: 0.18 } }}
                  transition={{ type: 'spring', stiffness: 500, damping: 34 }}
                  className="card flex items-start gap-3 p-3 pr-2 shadow-xl"
                  style={{ zIndex: 100 - i, transformOrigin: 'bottom center' }}
                  role={t.kind === 'error' ? 'alert' : 'status'}
                >
                  <Icon className={`mt-0.5 shrink-0 ${COLOR[t.kind]}`} size={20} aria-hidden />
                  <p className="flex-1 text-sm">{t.message}</p>
                  <button className="btn btn-ghost !min-h-9 !w-9 !p-0" onClick={() => dismiss(t.id)} aria-label="Dismiss notification"><X size={16} aria-hidden /></button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => {
  const c = useContext(ToastCtx);
  if (!c) throw new Error('useToast outside ToastProvider');
  return c.toast;
};
