import { useEffect, useRef, type ReactNode } from 'react';

export interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
  /** Max tilt per axis in degrees. */
  maxTiltDeg?: number;
  /** Theme-aware specular sheen following the pointer. */
  sheen?: boolean;
}

const FINE_HOVER_QUERY = '(pointer: fine) and (hover: hover)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Zero-rerender CSS 3D tilt wrapper. Pointer moves write CSS custom properties straight
 * onto the DOM node (one rAF per frame); React state is never touched. Listeners are not
 * attached at all on coarse / non-hover devices or under prefers-reduced-motion.
 */
export function Tilt3DCard({ children, className, maxTiltDeg = 5.5, sheen = true }: Tilt3DCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    if (!window.matchMedia(FINE_HOVER_QUERY).matches || window.matchMedia(REDUCED_MOTION_QUERY).matches) {
      return;
    }

    let raf = 0;
    let nx = 0.5;
    let ny = 0.5;

    const apply = () => {
      raf = 0;
      const gq = document.documentElement.dataset.graphicsQuality;
      if (gq === 'low') {
        delete el.dataset.tilting;
        el.style.setProperty('--tilt-rx', '0deg');
        el.style.setProperty('--tilt-ry', '0deg');
        el.style.setProperty('--sheen-o', '0');
        return;
      }
      const scale = gq === 'medium' ? 0.55 : 1;
      el.style.setProperty('--tilt-rx', `${((0.5 - ny) * 2 * maxTiltDeg * scale).toFixed(2)}deg`);
      el.style.setProperty('--tilt-ry', `${((nx - 0.5) * 2 * maxTiltDeg * scale).toFixed(2)}deg`);
      el.style.setProperty('--sheen-x', `${(nx * 100).toFixed(1)}%`);
      el.style.setProperty('--sheen-y', `${(ny * 100).toFixed(1)}%`);
    };

    const onMove = (event: PointerEvent) => {
      if (document.documentElement.dataset.graphicsQuality === 'low') return;
      if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      ny = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      el.dataset.tilting = 'true';
      el.style.setProperty('--sheen-o', '1');
      if (!raf) raf = window.requestAnimationFrame(apply);
    };

    const onLeave = () => {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      delete el.dataset.tilting;
      el.style.setProperty('--tilt-rx', '0deg');
      el.style.setProperty('--tilt-ry', '0deg');
      el.style.setProperty('--sheen-o', '0');
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointercancel', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointercancel', onLeave);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [maxTiltDeg]);

  return (
    <div
      ref={ref}
      data-testid="tilt-3d-card"
      data-sheen={sheen ? 'true' : 'false'}
      className={className ? `vm-tilt-card ${className}` : 'vm-tilt-card'}
    >
      {children}
    </div>
  );
}
