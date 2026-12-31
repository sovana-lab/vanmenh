import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { lazyWithRetry } from '../../lib/lazyWithRetry';
import {
  detectSacredQualityProfile,
  readPrefersReducedMotion,
  resolveEffectiveGraphicsQuality,
  subscribeGraphicsQuality,
  writeStoredGraphicsQuality,
  type GraphicsQualityMode,
  type SacredQualityProfile,
} from '../../lib/qualityGovernor';
import { sacredAudio } from '../../lib/sacredAudio';

const GRAPHICS_MODE_OPTIONS: readonly { id: GraphicsQualityMode; label: string; title: string }[] = [
  { id: 'high', label: 'Cao nhất', title: 'Đồ họa 3D WebGL đầy đủ ánh sáng & bụi sao' },
  { id: 'medium', label: 'Trung bình', title: 'Đồ họa 3D cân bằng mượt mà' },
  { id: 'low', label: 'Thấp nhất', title: 'Chế độ tĩnh nhẹ nhất, tắt WebGL & chuyển động' },
];

const LazyAstrolabe3DCanvas = lazyWithRetry(() => import('./Astrolabe3DCanvas'), 1);

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

const FALLBACK_2D_PROFILE: SacredQualityProfile = {
  tier: 'fallback-2d',
  dpr: [1, 1],
  enableAntialias: false,
  goldDustCount: 0,
  incenseLayerCount: 0,
  enableDynamicPointLight: false,
  enableOrbitPlaques3D: false,
};

function profilesEqual(a: SacredQualityProfile, b: SacredQualityProfile): boolean {
  return (
    a.tier === b.tier &&
    a.dpr[0] === b.dpr[0] &&
    a.dpr[1] === b.dpr[1] &&
    a.enableAntialias === b.enableAntialias &&
    a.goldDustCount === b.goldDustCount &&
    a.incenseLayerCount === b.incenseLayerCount &&
    a.enableDynamicPointLight === b.enableDynamicPointLight &&
    a.enableOrbitPlaques3D === b.enableOrbitPlaques3D
  );
}

class SilentStageErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  override componentDidCatch(): void {
    this.props.onError();
  }

  override render(): ReactNode {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function AstrolabeFallback2D({ visible }: { visible: boolean }) {
  return (
    <div
      data-testid="astrolabe-3d-fallback"
      className="vm-astro-fallback"
      data-hidden={visible ? 'false' : 'true'}
      aria-hidden="true"
    >
      <div className="vm-astro-fallback-aura" />
      <svg
        viewBox="0 0 280 280"
        className="vm-astro-fallback-svg"
        focusable="false"
        aria-hidden="true"
      >
        <g className="vm-astro-fallback-ring-outer">
          <circle
            cx="140"
            cy="140"
            r="122"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeOpacity="0.48"
            strokeDasharray="4 6"
          />
          <circle
            cx="140"
            cy="140"
            r="112"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeOpacity="0.68"
          />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1="140"
              y1="22"
              x2="140"
              y2="32"
              stroke="currentColor"
              strokeWidth="1.3"
              strokeOpacity="0.72"
              transform={`rotate(${deg} 140 140)`}
            />
          ))}
        </g>

        <g className="vm-astro-fallback-ring-ecliptic" transform="rotate(-23.44 140 140)">
          <ellipse
            cx="140"
            cy="140"
            rx="94"
            ry="52"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeOpacity="0.75"
          />
          <circle cx="46" cy="140" r="3" fill="currentColor" fillOpacity="0.88" />
          <circle cx="234" cy="140" r="3" fill="currentColor" fillOpacity="0.88" />
          <circle cx="140" cy="88" r="2.6" fill="currentColor" fillOpacity="0.78" />
          <circle cx="140" cy="192" r="2.6" fill="currentColor" fillOpacity="0.78" />
        </g>

        <g className="vm-astro-fallback-ring-inner">
          <circle
            cx="140"
            cy="140"
            r="70"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeOpacity="0.58"
          />
          <circle
            cx="140"
            cy="140"
            r="46"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeOpacity="0.44"
          />
        </g>
      </svg>

      <span className="vm-astro-fallback-seal" lang="zh-Hant">
        修
      </span>
    </div>
  );
}

/**
 * Lightweight 3D Hồn Thiên Nghi stage wrapper.
 * Renders the CSS/SVG 3D fallback immediately (zero CLS, fast LCP) and mounts
 * the bare Three.js canvas lazily after idle only when `tier !== 'fallback-2d'`.
 */
export function Astrolabe3DStage() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    readPrefersReducedMotion(),
  );
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQualityMode>(() =>
    resolveEffectiveGraphicsQuality(readPrefersReducedMotion()),
  );
  const [profile, setProfile] = useState<SacredQualityProfile>(() =>
    detectSacredQualityProfile(readPrefersReducedMotion()),
  );
  const [mountWebGL, setMountWebGL] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [fallbackForced, setFallbackForced] = useState(false);

  const didMountRef = useRef(false);
  const profileRef = useRef<SacredQualityProfile>(profile);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const nextProfile = detectSacredQualityProfile(prefersReducedMotion);
    if (nextProfile.tier === 'fallback-2d') {
      setMountWebGL(false);
      setCanvasReady(false);
    }
    if (profilesEqual(profileRef.current, nextProfile)) {
      return;
    }
    profileRef.current = nextProfile;
    setProfile(nextProfile);
    setCanvasReady(false);
  }, [prefersReducedMotion, graphicsQuality]);

  useEffect(() => {
    return subscribeGraphicsQuality((mode) => {
      setGraphicsQuality(mode);
      if (mode !== 'low') {
        setFallbackForced(false);
      }
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(REDUCED_MOTION_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

  const canUseWebGL =
    !prefersReducedMotion &&
    graphicsQuality !== 'low' &&
    !fallbackForced &&
    profile.tier !== 'fallback-2d';

  useEffect(() => {
    if (!canUseWebGL) {
      setMountWebGL(false);
      setCanvasReady(false);
      return;
    }
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(() => setMountWebGL(true), { timeout: 1200 });
      return () => w.cancelIdleCallback?.(idleId);
    }
    const timerId = window.setTimeout(() => setMountWebGL(true), 120);
    return () => window.clearTimeout(timerId);
  }, [canUseWebGL]);

  const effectiveProfile = canUseWebGL ? profile : FALLBACK_2D_PROFILE;
  const showWebGL = canUseWebGL && mountWebGL;
  const showFallback = !showWebGL || !canvasReady;

  return (
    <div
      data-testid="astrolabe-3d-stage"
      data-tier={effectiveProfile.tier}
      data-quality={graphicsQuality}
      data-mode={showWebGL && canvasReady ? 'webgl' : 'fallback-2d'}
      className="vm-astro-stage"
    >
      <div className="vm-astro-visual" aria-hidden="true">
        <AstrolabeFallback2D visible={showFallback} />
        {showWebGL ? (
          <SilentStageErrorBoundary
            onError={() => {
              setFallbackForced(true);
              setCanvasReady(false);
            }}
          >
            <Suspense fallback={null}>
              <LazyAstrolabe3DCanvas
                key={effectiveProfile.tier}
                profile={effectiveProfile}
                onReady={() => setCanvasReady(true)}
                onContextLost={() => {
                  setFallbackForced(true);
                  setCanvasReady(false);
                }}
              />
            </Suspense>
          </SilentStageErrorBoundary>
        ) : null}
      </div>

      <div
        role="group"
        aria-label="Chế độ đồ họa 3D trên PC"
        data-testid="graphics-quality-bar"
        className="vm-graphics-quality-bar hidden lg:inline-flex"
      >
        {GRAPHICS_MODE_OPTIONS.map((opt) => {
          const active = graphicsQuality === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              data-testid={`graphics-quality-${opt.id}`}
              aria-pressed={active}
              title={opt.title}
              onClick={() => {
                sacredAudio.playWoodblockTap();
                writeStoredGraphicsQuality(opt.id);
              }}
              className={active ? 'vm-gq-btn vm-gq-btn--active' : 'vm-gq-btn'}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default Astrolabe3DStage;
