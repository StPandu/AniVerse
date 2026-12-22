import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/** Respect the OS reduced-motion setting everywhere effects are used. */
export const useReduced = () => !!useReducedMotion();

/**
 * Number odometer: each digit is a vertical 0-9 reel that rolls to its value.
 * Only animates when the value changes after mount (not on every re-render) and the
 * first paint animates once from 0 so stats feel alive without replaying on re-render.
 */
export function Odometer({ value, className = '' }: { value: number; className?: string }) {
  const reduced = useReduced();
  const digits = String(Math.max(0, Math.round(value))).split('');
  return (
    <span className={`inline-flex tabular-nums ${className}`} aria-label={String(value)} role="text">
      {digits.map((d, i) => (
        <span key={digits.length - i} className="relative inline-block overflow-hidden" style={{ height: '1em', lineHeight: '1em', width: '0.62em' }} aria-hidden>
          <motion.span
            className="absolute left-0 top-0 flex flex-col"
            initial={{ y: reduced ? `${-Number(d)}em` : '0em' }}
            animate={{ y: `${-Number(d)}em` }}
            transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 18, delay: i * 0.04 }}
          >
            {Array.from({ length: 10 }, (_, n) => <span key={n} style={{ height: '1em', lineHeight: '1em' }}>{n}</span>)}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+';

/**
 * Text decode: letters scramble then resolve left-to-right. Used only on hero/featured titles.
 * Screen readers always get the real text; the scramble is aria-hidden.
 */
export function DecodeText({ text, className = '', duration = 700 }: { text: string; className?: string; duration?: number }) {
  const reduced = useReduced();
  const [shown, setShown] = useState(reduced ? text : '');
  const frame = useRef(0);
  useEffect(() => {
    if (reduced) { setShown(text); return; }
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const resolved = Math.floor(p * text.length);
      setShown(text.split('').map((c, i) => (c === ' ' || i < resolved ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(''));
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [text, duration, reduced]);
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{shown || '\u00A0'}</span>
    </span>
  );
}

/** Circle outline then checkmark drawn with stroke-dashoffset (pathLength). */
export function CheckDraw({ size = 56, className = '' }: { size?: number; className?: string }) {
  const reduced = useReduced();
  const t = (delay: number, duration: number) => (reduced ? { duration: 0 } : { delay, duration, ease: [0.22, 1, 0.36, 1] as const });
  return (
    <svg width={size} height={size} viewBox="0 0 52 52" fill="none" className={`text-success ${className}`} role="img" aria-label="Success">
      <motion.circle cx="26" cy="26" r="23" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={t(0, 0.35)} />
      <motion.path d="M15 27 l8 8 l14 -16" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={t(0.3, 0.28)} />
    </svg>
  );
}

/** Stacked avatars that fan apart on hover/focus. */
export function AvatarStack({ people }: { people: Array<{ name: string; avatar?: string | null }> }) {
  const [open, setOpen] = useState(false);
  const reduced = useReduced();
  return (
    <div className="flex items-center" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} role="group" aria-label="Members">
      {people.map((p, i) => (
        <motion.button
          key={p.name} type="button" aria-label={p.name} title={p.name}
          className="relative grid place-items-center size-10 rounded-full border-2 border-bg bg-surface-3 text-sm font-semibold overflow-hidden"
          animate={{ marginLeft: i === 0 ? 0 : open ? 6 : -14, y: open && !reduced ? -2 : 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 26, delay: open ? i * 0.02 : 0 }}
          style={{ zIndex: people.length - i }}
        >
          {p.avatar ? <img src={p.avatar} alt="" className="size-full object-cover" /> : p.name.slice(0, 1).toUpperCase()}
        </motion.button>
      ))}
    </div>
  );
}
