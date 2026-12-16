import { useEffect, useState } from 'react';
import { m } from 'motion/react';
import type { PhiArrowPathItem, SightlineData } from './palaceGeometry';

const SIGHTLINE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SIGHTLINE_DURATION_S = 0.22;

function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setPrefersReduced(event.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    if (typeof mq.addListener === 'function') {
      mq.addListener(onChange);
      return () => mq.removeListener(onChange);
    }
    return undefined;
  }, []);

  return prefersReduced;
}

export interface PalaceSightlineOverlayProps {
  activeBranch: number | null;
  isPhiTinh: boolean;
  shouldReduceMotion: boolean;
  sightlineData: SightlineData | null;
  phiArrowPaths: readonly PhiArrowPathItem[];
  gridSize: { w: number; h: number };
}

export function PalaceSightlineOverlay({
  activeBranch,
  isPhiTinh,
  shouldReduceMotion,
  sightlineData,
  phiArrowPaths,
  gridSize,
}: PalaceSightlineOverlayProps) {
  const mediaReducedMotion = usePrefersReducedMotion();
  const reduceMotion = shouldReduceMotion || mediaReducedMotion;
  const entryTransition = {
    duration: reduceMotion ? 0 : SIGHTLINE_DURATION_S,
    ease: SIGHTLINE_EASE,
  };
  const initialOpacity = reduceMotion ? false : { opacity: 0 };

  return (
    <>
      {/* Tam Phương Tứ Chính Sightlines (animate opacity only so non-scaling-stroke never breaks dasharray lengths) */}
      {sightlineData && activeBranch !== null && (
        <>
          <svg
            data-testid="laso-sightlines"
            data-reduced-motion={reduceMotion ? 'true' : 'false'}
            viewBox="0 0 400 400"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 3,
            }}
          >
            <g
              key={`sightlines-${activeBranch}`}
              className={reduceMotion ? undefined : 'laso-sightline-enter'}
            >
              <m.path
                data-sightline="tam-hop-1"
                d={sightlineData.tamHopPath1}
                fill="none"
                stroke="var(--vermilion-anchor)"
                strokeWidth="1.5"
                strokeOpacity={isPhiTinh ? '0.24' : '0.48'}
                vectorEffect="non-scaling-stroke"
                initial={initialOpacity}
                animate={{ opacity: 1 }}
                transition={entryTransition}
              />
              <m.path
                data-sightline="tam-hop-2"
                d={sightlineData.tamHopPath2}
                fill="none"
                stroke="var(--vermilion-anchor)"
                strokeWidth="1.5"
                strokeOpacity={isPhiTinh ? '0.24' : '0.48'}
                vectorEffect="non-scaling-stroke"
                initial={initialOpacity}
                animate={{ opacity: 1 }}
                transition={entryTransition}
              />
              <m.path
                data-sightline="tam-hop-chord"
                d={sightlineData.tamHopChord}
                fill="none"
                stroke="var(--vermilion-anchor)"
                strokeWidth="1.1"
                strokeOpacity={isPhiTinh ? '0.16' : '0.32'}
                vectorEffect="non-scaling-stroke"
                initial={initialOpacity}
                animate={{ opacity: 1 }}
                transition={entryTransition}
              />
              <m.path
                data-sightline="xung-chieu"
                d={sightlineData.xungChieuPath}
                fill="none"
                stroke="var(--jade-ink)"
                strokeWidth="1.6"
                strokeDasharray="5 4"
                strokeOpacity={isPhiTinh ? '0.32' : '0.66'}
                vectorEffect="non-scaling-stroke"
                initial={initialOpacity}
                animate={{ opacity: 1 }}
                transition={entryTransition}
              />
              <m.path
                data-sightline="nhi-hop"
                d={sightlineData.nhiHopPath}
                fill="none"
                stroke="var(--elem-thuy)"
                strokeWidth="1.35"
                strokeDasharray="3 4"
                strokeOpacity={isPhiTinh ? '0.24' : '0.52'}
                vectorEffect="non-scaling-stroke"
                initial={initialOpacity}
                animate={{ opacity: 1 }}
                transition={entryTransition}
              />
            </g>
          </svg>

          {/* True circular vertex anchor dots (unaffected by SVG preserveAspectRatio="none") */}
          <div
            className="laso-vertex-anchors"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              zIndex: 3,
            }}
          >
            {sightlineData.anchors.map((a) => (
              <span
                key={a.key}
                style={{
                  position: 'absolute',
                  left: a.left,
                  top: a.top,
                  width: `${a.size}px`,
                  height: `${a.size}px`,
                  borderRadius: '999px',
                  background: a.color,
                  opacity: isPhiTinh ? a.opacity * 0.45 : a.opacity,
                  transform: 'translate(-50%, -50%)',
                }}
              />
            ))}
          </div>
        </>
      )}

      {/* Bắc Phái Phi Tinh Directional Lộc–Kỵ Flight Arrows */}
      {isPhiTinh && phiArrowPaths.length > 0 && (
        <svg
          data-testid="laso-phi-tinh-arrows"
          data-reduced-motion={reduceMotion ? 'true' : 'false'}
          viewBox={`0 0 ${gridSize.w} ${gridSize.h}`}
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 3,
          }}
        >
          <defs>
            <marker
              id="vm-phi-arrow-loc"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--elem-moc)" />
            </marker>
            <marker
              id="vm-phi-arrow-quyen"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--vermilion-anchor)" />
            </marker>
            <marker
              id="vm-phi-arrow-khoa"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--elem-thuy)" />
            </marker>
            <marker
              id="vm-phi-arrow-ky"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--sihua-ky-ink, var(--ink-deep))" />
            </marker>
          </defs>
          <g key={`phi-arrows-${activeBranch}`}>
            {phiArrowPaths.map((arc) => {
              const strokeColor =
                arc.transform === 'Hóa Lộc'
                  ? 'var(--elem-moc)'
                  : arc.transform === 'Hóa Quyền'
                    ? 'var(--vermilion-anchor)'
                    : arc.transform === 'Hóa Khoa'
                      ? 'var(--elem-thuy)'
                      : 'var(--sihua-ky-ink, var(--ink-deep))';
              const markerId =
                arc.transform === 'Hóa Lộc'
                  ? 'url(#vm-phi-arrow-loc)'
                  : arc.transform === 'Hóa Quyền'
                    ? 'url(#vm-phi-arrow-quyen)'
                    : arc.transform === 'Hóa Khoa'
                      ? 'url(#vm-phi-arrow-khoa)'
                      : 'url(#vm-phi-arrow-ky)';
              return (
                <m.path
                  key={arc.key}
                  data-phi-kind={arc.kind}
                  data-phi-transform={arc.transform}
                  d={arc.d}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={arc.kind === 'IN' ? '1.85' : '1.45'}
                  strokeOpacity={arc.kind === 'IN' ? '0.72' : '0.56'}
                  strokeDasharray={arc.kind === 'OUT' ? '5 3' : undefined}
                  markerEnd={markerId}
                  initial={initialOpacity}
                  animate={{ opacity: 1 }}
                  transition={entryTransition}
                />
              );
            })}
          </g>
        </svg>
      )}
    </>
  );
}
