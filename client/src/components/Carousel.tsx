import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Horizontal scroll-snap carousel with depth: the card nearest the centre is largest and fully
 * opaque; neighbours shrink and fade slightly. Works with touch swipe, trackpad, arrow buttons
 * and the Left/Right arrow keys.
 */
export function Carousel({ title, subtitle, children, count }: { title: string; subtitle?: string; children: ReactNode[]; count?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    for (const child of Array.from(el.children) as HTMLElement[]) {
      const c = child.offsetLeft + child.offsetWidth / 2;
      const d = Math.min(1, Math.abs(c - mid) / (el.clientWidth / 1.6));
      child.style.transform = `scale(${1 - d * 0.1})`;
      child.style.opacity = String(1 - d * 0.35);
    }
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const onScroll = () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(update); };
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', update);
    return () => { el.removeEventListener('scroll', onScroll); window.removeEventListener('resize', update); cancelAnimationFrame(raf.current); };
  }, [update, children.length]);

  const page = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <section aria-label={title} className="mb-10">
      <div className="mb-3 flex items-end justify-between gap-4 px-4 md:px-8">
        <div>
          <h2 className="text-xl md:text-2xl">{title}</h2>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        <div className="hidden gap-2 md:flex">
          <button className="btn !min-h-11 !w-11 !p-0" onClick={() => page(-1)} aria-label={`Scroll ${title} left`}><ChevronLeft aria-hidden /></button>
          <button className="btn !min-h-11 !w-11 !p-0" onClick={() => page(1)} aria-label={`Scroll ${title} right`}><ChevronRight aria-hidden /></button>
        </div>
      </div>
      {(count ?? children.length) === 0 ? (
        <p className="px-4 md:px-8 text-sm text-muted">Nothing to show here yet.</p>
      ) : (
        <div
          ref={ref} tabIndex={0} role="group" aria-roledescription="carousel"
          onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); page(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); page(-1); } }}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 py-4 md:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {children.map((c, i) => (
            <div key={i} className="w-40 shrink-0 snap-center sm:w-44 md:w-48 transition-[transform,opacity] duration-150 ease-out will-change-transform">{c}</div>
          ))}
        </div>
      )}
    </section>
  );
}
