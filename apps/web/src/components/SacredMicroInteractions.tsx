import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { sacredAudio } from '../lib/sacredAudio';

interface SacredRipple {
  id: number;
  x: number;
  y: number;
}

let rippleSeq = 0;

/**
 * Zero-layout-shift Vietnamese sanctuary micro-interaction layer:
 * 1. Top golden Sắc Phong scroll progress ribbon (--vm-scroll-pct) + subtle bamboo scroll tick
 * 2. Concentric Chu Sa & Kim Bạc click seal ripple at pointer coordinates (fine pointer only)
 * 3. Warm lacquer pointer spotlight coordinates (--vm-card-mx, --vm-card-my) on fine pointer devices only
 */
export function SacredMicroInteractions() {
  const shouldReduceMotion = useReducedMotion();
  const [ripples, setRipples] = useState<SacredRipple[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    let lastScrollBucket = 0;
    let rafId: number | null = null;

    const updateScrollProgress = () => {
      rafId = null;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = maxScroll > 24 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      doc.style.setProperty('--vm-scroll-pct', pct.toFixed(4));

      const bucket = Math.floor(window.scrollY / 360);
      if (bucket !== lastScrollBucket && window.scrollY > 40 && !shouldReduceMotion) {
        lastScrollBucket = bucket;
        sacredAudio.playScrollBambooTick();
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateScrollProgress);
      }
    };

    updateScrollProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [shouldReduceMotion]);

  useEffect(() => {
    if (shouldReduceMotion || typeof window === 'undefined') return;
    // ponytail: skip pointer ripple & spotlight listeners on coarse/touch screens to prevent scroll/tap React rerenders
    const hasFineHoverPointer = window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches;
    if (!hasFineHoverPointer) return;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const id = ++rippleSeq;
      setRipples((prev) => [...prev.slice(-4), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 640);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const target = e.target as HTMLElement | null;
      const card = target?.closest?.('.vm-card') as HTMLElement | null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--vm-card-mx', `${Math.round(e.clientX - rect.left)}px`);
      card.style.setProperty('--vm-card-my', `${Math.round(e.clientY - rect.top)}px`);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [shouldReduceMotion]);

  if (shouldReduceMotion || ripples.length === 0) {
    return null;
  }

  return (
    <div className="vm-ripple-stage" aria-hidden="true">
      {ripples.map((r) => (
        <span
          key={r.id}
          className="vm-sacred-ripple"
          style={{ left: `${r.x}px`, top: `${r.y}px` }}
        />
      ))}
    </div>
  );
}
