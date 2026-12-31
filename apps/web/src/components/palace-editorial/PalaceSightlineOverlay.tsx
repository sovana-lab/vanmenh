import { useEffect, useState, type CSSProperties } from 'react';
import { m } from 'motion/react';
import { subscribeSacredTheme } from '../../lib/theme';
import type { PhiArrowPathItem, SightlineData } from './palaceGeometry';

const SIGHTLINE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SIGHTLINE_DURATION_S = 0.36;
const VERTEX_ANCHOR_RADIUS_PX = 3.6;
const VERTEX_ANCHOR_DIAMETER_PX = VERTEX_ANCHOR_RADIUS_PX * 2;
const HOANG_GIAY_STROKE_OPACITY_BOOST = 0.08;
// Gen-8 Hoàng Giấy daylight legibility cap: keep Tam Phương Tứ Chính SVG sightlines subtly <= 0.35
// over light Dó-paper courtyard text.
const HOANG_GIAY_SIGHTLINE_LAYER_OPACITY = 0.34;
// Gen-11/Gen-15 Sơn Mài lacquer dark-mode sightline layer opacity (0.58)
// while keeping Thiên Bàn courtyard text effortlessly legible.
const SON_MAI_SIGHTLINE_LAYER_OPACITY = 0.58;

// Gen-5 Hoàng Giấy daylight polish: deepen light-mode sightline stroke opacities by +0.08
// relative to app.css base tokens (0.48 / 0.32 / 0.66 / 0.52) while keeping CSS var() bindings intact.
const HOANG_GIAY_SIGHTLINE_OPACITY_OVERRIDES = {
  '--sightline-tamhop-opacity': (0.48 + HOANG_GIAY_STROKE_OPACITY_BOOST).toFixed(2),
  '--sightline-tamhop-chord-opacity': (0.32 + HOANG_GIAY_STROKE_OPACITY_BOOST).toFixed(2),
  '--sightline-xung-opacity': (0.66 + HOANG_GIAY_STROKE_OPACITY_BOOST).toFixed(2),
  '--sightline-nhihop-opacity': (0.52 + HOANG_GIAY_STROKE_OPACITY_BOOST).toFixed(2),
} as CSSProperties;

// Gen-9 Sơn Mài dark-mode overrides: warmer luminous vermilion/amber/jade strokes and boosted
// stroke opacities relative to app.css base tokens (#E5735E/0.62, 0.48, #F0A875/0.78, #6FD4A8/0.55)
// while keeping CSS var() bindings and Phi Tinh dimming tokens intact.
const SON_MAI_SIGHTLINE_OVERRIDES = {
  '--sightline-tamhop-stroke': '#F0826C',
  '--sightline-xung-stroke': '#F6B982',
  '--sightline-nhihop-stroke': '#7CE0B5',
  '--sightline-tamhop-opacity': '0.74',
  '--sightline-tamhop-chord-opacity': '0.60',
  '--sightline-xung-opacity': '0.88',
  '--sightline-nhihop-opacity': '0.68',
} as CSSProperties;

function readIsHoangGiayTheme(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute('data-theme') === 'hoang-giay';
}

function useIsHoangGiayTheme(): boolean {
  const [isHoangGiay, setIsHoangGiay] = useState<boolean>(readIsHoangGiayTheme);

  useEffect(() => {
    setIsHoangGiay(readIsHoangGiayTheme());
    return subscribeSacredTheme((theme) => {
      setIsHoangGiay(theme === 'hoang-giay');
    });
  }, []);

  return isHoangGiay;
}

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

function resolveSightlineAnchorFill(anchorKey: string, fallback: string): string {
  switch (anchorKey) {
    case 'self':
    case 'th1':
    case 'th2':
      return 'var(--sightline-anchor-fill, var(--sightline-tamhop-stroke))';
    case 'xc':
      return 'var(--sightline-anchor-fill, var(--sightline-xung-stroke))';
    case 'nh':
      return 'var(--sightline-anchor-fill, var(--sightline-nhihop-stroke))';
    default:
      return fallback;
  }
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
  const isHoangGiay = useIsHoangGiayTheme();
  const layerOpacity = isHoangGiay
    ? HOANG_GIAY_SIGHTLINE_LAYER_OPACITY
    : SON_MAI_SIGHTLINE_LAYER_OPACITY;
  const themeSightlineOverrides = isHoangGiay
    ? HOANG_GIAY_SIGHTLINE_OPACITY_OVERRIDES
    : SON_MAI_SIGHTLINE_OVERRIDES;
  const reduceMotion = shouldReduceMotion || mediaReducedMotion;
  const entryTransition = {
    duration: reduceMotion ? 0 : SIGHTLINE_DURATION_S,
    ease: SIGHTLINE_EASE,
  };
  const initialBeam = reduceMotion ? false : { opacity: 0, strokeDashoffset: 100 };
  const initialDashedBeam = reduceMotion ? false : { opacity: 0, strokeDashoffset: 24 };

  return (
    <>
      {/* Tam Phương Tứ Chính Sightlines (pathLength=100 normalizes stroke-dashoffset cleanly across non-scaling-stroke) */}
      {sightlineData && activeBranch !== null && (
        <>
          <svg
            data-testid="laso-sightlines"
            data-reduced-motion={reduceMotion ? 'true' : 'false'}
            data-phi-tinh={isPhiTinh ? 'true' : 'false'}
            data-sightline-theme={isHoangGiay ? 'hoang-giay' : 'son-mai'}
            data-sightline-opacity={String(layerOpacity)}
            viewBox="0 0 400 400"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{
              ...themeSightlineOverrides,
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              zIndex: 3,
              opacity: layerOpacity,
            }}
          >
            <defs>
              <filter id="vm-sightline-soft-glow" x="-15%" y="-15%" width="130%" height="130%">
                <feGaussianBlur
                  in="SourceGraphic"
                  stdDeviation={isHoangGiay ? 0.9 : 1.7}
                  result="glowBlur"
                />
                <feMerge>
                  <feMergeNode in="glowBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <g
              key={`sightlines-${activeBranch}`}
              className={reduceMotion ? undefined : 'laso-sightline-enter'}
              filter={reduceMotion ? undefined : 'url(#vm-sightline-soft-glow)'}
            >
              <m.path
                data-sightline="tam-hop-1"
                d={sightlineData.tamHopPath1}
                fill="none"
                stroke="var(--sightline-tamhop-stroke)"
                strokeWidth={1.6}
                pathLength={100}
                strokeDasharray={reduceMotion ? undefined : '100'}
                style={{
                  strokeOpacity: isPhiTinh
                    ? 'var(--sightline-tamhop-phi-opacity)'
                    : 'var(--sightline-tamhop-opacity)',
                }}
                vectorEffect="non-scaling-stroke"
                initial={initialBeam}
                animate={{ opacity: 1, strokeDashoffset: 0 }}
                transition={entryTransition}
              />
              <m.path
                data-sightline="tam-hop-2"
                d={sightlineData.tamHopPath2}
                fill="none"
                stroke="var(--sightline-tamhop-stroke)"
                strokeWidth={1.6}
                pathLength={100}
                strokeDasharray={reduceMotion ? undefined : '100'}
                style={{
                  strokeOpacity: isPhiTinh
                    ? 'var(--sightline-tamhop-phi-opacity)'
                    : 'var(--sightline-tamhop-opacity)',
                }}
                vectorEffect="non-scaling-stroke"
                initial={initialBeam}
                animate={{ opacity: 1, strokeDashoffset: 0 }}
                transition={{ ...entryTransition, delay: reduceMotion ? 0 : 0.04 }}
              />
              <m.path
                data-sightline="tam-hop-chord"
                d={sightlineData.tamHopChord}
                fill="none"
                stroke="var(--sightline-tamhop-stroke)"
                strokeWidth={1.15}
                pathLength={100}
                strokeDasharray={reduceMotion ? undefined : '100'}
                style={{
                  strokeOpacity: isPhiTinh
                    ? 'var(--sightline-tamhop-chord-phi-opacity)'
                    : 'var(--sightline-tamhop-chord-opacity)',
                }}
                vectorEffect="non-scaling-stroke"
                initial={initialBeam}
                animate={{ opacity: 1, strokeDashoffset: 0 }}
                transition={{ ...entryTransition, delay: reduceMotion ? 0 : 0.08 }}
              />
              <m.path
                data-sightline="xung-chieu"
                className={reduceMotion ? undefined : 'laso-sightline-flow'}
                d={sightlineData.xungChieuPath}
                fill="none"
                stroke="var(--sightline-xung-stroke)"
                strokeWidth={1.5}
                strokeDasharray="5 4"
                style={{
                  strokeOpacity: isPhiTinh
                    ? 'var(--sightline-xung-phi-opacity)'
                    : 'var(--sightline-xung-opacity)',
                }}
                vectorEffect="non-scaling-stroke"
                initial={initialDashedBeam}
                animate={{ opacity: 1, strokeDashoffset: 0 }}
                transition={{ ...entryTransition, delay: reduceMotion ? 0 : 0.05 }}
              />
              <m.path
                data-sightline="nhi-hop"
                className={reduceMotion ? undefined : 'laso-sightline-flow'}
                d={sightlineData.nhiHopPath}
                fill="none"
                stroke="var(--sightline-nhihop-stroke)"
                strokeWidth={1.35}
                strokeDasharray="3 4"
                style={{
                  strokeOpacity: isPhiTinh
                    ? 'var(--sightline-nhihop-phi-opacity)'
                    : 'var(--sightline-nhihop-opacity)',
                }}
                vectorEffect="non-scaling-stroke"
                initial={initialDashedBeam}
                animate={{ opacity: 1, strokeDashoffset: 0 }}
                transition={{ ...entryTransition, delay: reduceMotion ? 0 : 0.1 }}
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
                className="laso-vertex-anchor"
                data-sightline-anchor={a.key}
                data-anchor-radius={String(VERTEX_ANCHOR_RADIUS_PX)}
                style={{
                  position: 'absolute',
                  left: a.left,
                  top: a.top,
                  width: `${VERTEX_ANCHOR_DIAMETER_PX}px`,
                  height: `${VERTEX_ANCHOR_DIAMETER_PX}px`,
                  borderRadius: '999px',
                  background: resolveSightlineAnchorFill(a.key, a.color),
                  boxShadow: 'var(--sightline-anchor-halo)',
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
            <filter id="vm-phi-arrow-glow" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur
                in="SourceGraphic"
                stdDeviation={isHoangGiay ? 0.8 : 1.5}
                result="phiBlur"
              />
              <feMerge>
                <feMergeNode in="phiBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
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
          <g
            key={`phi-arrows-${activeBranch}`}
            filter={reduceMotion ? undefined : 'url(#vm-phi-arrow-glow)'}
          >
            {phiArrowPaths.map((arc, idx) => {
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
              const isOut = arc.kind === 'OUT';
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
                  pathLength={isOut ? undefined : 100}
                  strokeDasharray={isOut ? '5 3' : reduceMotion ? undefined : '100'}
                  markerEnd={markerId}
                  initial={
                    reduceMotion
                      ? false
                      : isOut
                        ? { opacity: 0, strokeDashoffset: 18 }
                        : initialBeam
                  }
                  animate={{ opacity: 1, strokeDashoffset: 0 }}
                  transition={{ ...entryTransition, delay: reduceMotion ? 0 : idx * 0.03 }}
                />
              );
            })}
          </g>
        </svg>
      )}
    </>
  );
}
