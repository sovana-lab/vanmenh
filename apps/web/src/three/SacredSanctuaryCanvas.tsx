import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BRANCHES_VI } from '../lib/constants';
import { createFallbackThienThoi, type SacredQualityProfile } from '../lib/qualityGovernor';
import {
  getSanctuaryWakeUntilMs,
  getStageSlotRect,
  isSanctuarySuspended,
  publishHero3DMetrics,
  recordSanctuaryEvent,
  refreshStageSlotRect,
  registerSanctuaryInvalidator,
  subscribeStageSlotRect,
  updateSanctuaryDiag,
  wakeSanctuaryLoop,
  type StageSlotRect,
} from '../lib/stageAnchor';
import type { SacredTheme } from '../lib/theme';
import { SACRED_COLORS } from '../styles/tokens';
import type { SacredRealm } from '../lib/urlState';
import type {
  WebBaziViewModel,
  WebLiuyaoViewModel,
  WebRectificationViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';
import { KimSachPalaceOrbit3D } from './KimSachPalaceOrbit3D';
import { NgocLuAstrolabe3D } from './NgocLuAstrolabe3D';
import {
  ROMAN_TWELVE,
  disposeProceduralTextures,
  getTextureCacheSize,
  invalidateTextTexturesOnFontsReady,
  setLowTierTextureDevice,
} from './proceduralMaterials';
import { RealmRelics3D } from './RealmRelics3D';
import { SacredAtmosphere } from './SacredAtmosphere';

type FrameloopState = 'active' | 'idle' | 'suspended';

/**
 * Procedural 100%-offline Sanctuary Metallic Environment Dome (PMREMGenerator).
 * Returns the full WebGLRenderTarget so caller disposes both `rt` and `rt.texture`.
 */
function createSanctuaryEnvironmentTarget(gl: THREE.WebGLRenderer): THREE.WebGLRenderTarget | null {
  try {
    const pmrem = new THREE.PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#1A130D');

    const domeGeo = new THREE.SphereGeometry(14, 24, 16);
    const domeMat = new THREE.MeshBasicMaterial({
      color: '#2B1F14',
      side: THREE.BackSide,
    });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));

    const panelGeo = new THREE.PlaneGeometry(9, 9);
    const addLightPanel = (
      pos: [number, number, number],
      look: [number, number, number],
      hex: string,
    ) => {
      const mat = new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(panelGeo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.lookAt(look[0], look[1], look[2]);
      envScene.add(mesh);
      return mat;
    };

    const mats = [
      domeMat,
      addLightPanel([0, 11, 2], [0, 0, 0], '#FFF0C4'),
      addLightPanel([8, 6, 7], [0, 0, 0], '#FFD28A'),
      addLightPanel([-8, 5, 6], [0, 0, 0], '#F0B865'),
      addLightPanel([0, 4, -9], [0, 0, 0], '#8CA8BD'),
      addLightPanel([0, -9, 0], [0, 0, 0], '#5E4426'),
    ];

    const rt = pmrem.fromScene(envScene, 0.045);
    domeGeo.dispose();
    panelGeo.dispose();
    mats.forEach((m) => m.dispose());
    pmrem.dispose();
    return rt;
  } catch {
    return null;
  }
}

const SANCTUARY_SCENE_THEME = {
  'son-mai': {
    containerGrad: `linear-gradient(180deg, ${SACRED_COLORS.bgAbyss} 0%, ${SACRED_COLORS.sanctuaryGradBottom} 100%)`,
    bgHex: SACRED_COLORS.bgAbyss,
    fogHex: SACRED_COLORS.bgAbyss,
    fogDensity: 0.044,
    ambientColor: SACRED_COLORS.ambientWarmLight,
    ambientBase: 0.72,
    ambientDim: 0.62,
    keyColor: SACRED_COLORS.oilLampAmber,
    keyBase: 5.8,
    keyDim: 5.1,
    fillColor: SACRED_COLORS.goldFoil,
    fillBase: 3.6,
    fillDim: 3.4,
    rimColor: SACRED_COLORS.moonlitRimLight,
    rimIntensity: 1.08,
    exposureBase: 1.22,
    exposureDim: 1.1,
    exposureCharge: 0.28,
  },
  'hoang-giay': {
    containerGrad: 'linear-gradient(180deg, #F7EFE0 0%, #E6D9BF 100%)',
    bgHex: '#EDE3CE',
    fogHex: '#EDE3CE',
    fogDensity: 0.022,
    ambientColor: '#FFF9ED',
    ambientBase: 1.08,
    ambientDim: 0.96,
    keyColor: '#FFE5B8',
    keyBase: 4.2,
    keyDim: 3.8,
    fillColor: '#F5D896',
    fillBase: 2.9,
    fillDim: 2.6,
    rimColor: '#E2EBF5',
    rimIntensity: 1.25,
    exposureBase: 1.12,
    exposureDim: 1.04,
    exposureCharge: 0.22,
  },
} as const;

interface RealmFramingSpec {
  radiusW: number;
  radiusH: number;
  lookAt: readonly [number, number, number];
  elevRad: number;
  fallbackDist: number;
}

const REALM_FRAMING: Record<SacredRealm, RealmFramingSpec> = {
  'thien-thoi': {
    radiusW: 2.85,
    // ponytail: +0.34 vertical headroom keeps tilted astrolabe disc at 0.0% overlap with bottom CTA dock
    radiusH: 2.42,
    lookAt: [0, 0, 0],
    elevRad: 0.52,
    fallbackDist: 8.1,
  },
  'khao-gio': {
    radiusW: 3.35,
    radiusH: 2.15,
    lookAt: [0, 0.05, 0],
    elevRad: 0.44,
    fallbackDist: 8.6,
  },
  'tu-vi': {
    radiusW: 3.55,
    radiusH: 2.25,
    lookAt: [0, 0.58, 0],
    elevRad: 0.38,
    fallbackDist: 9.2,
  },
  'bat-tu': {
    radiusW: 2.75,
    radiusH: 1.85,
    lookAt: [0, 0.05, -0.35],
    elevRad: 0.16,
    fallbackDist: 8.2,
  },
  'gieo-que': {
    radiusW: 2.45,
    radiusH: 1.85,
    lookAt: [0, 0.22, -0.1],
    elevRad: 0.36,
    fallbackDist: 7.2,
  },
};

const scratchChildBox = new THREE.Box3();
const scratchHeroBox = new THREE.Box3();
const scratchCorner = new THREE.Vector3();

function computeVisibleBox3(root: THREE.Object3D, out: THREE.Box3): THREE.Box3 {
  out.makeEmpty();
  const visit = (node: THREE.Object3D) => {
    if (!node.visible) return;
    if (node.scale.x < 0.02 && node.scale.y < 0.02 && node.scale.z < 0.02) return;
    if (node instanceof THREE.Mesh && node.geometry) {
      if (!node.geometry.boundingBox) {
        node.geometry.computeBoundingBox();
      }
      if (node.geometry.boundingBox) {
        scratchChildBox.copy(node.geometry.boundingBox).applyMatrix4(node.matrixWorld);
        out.union(scratchChildBox);
      }
    }
    for (let i = 0; i < node.children.length; i += 1) {
      visit(node.children[i]!);
    }
  };
  root.updateWorldMatrix(true, true);
  visit(root);
  return out;
}

export interface SacredSanctuaryCanvasProps {
  activeRealm: SacredRealm;
  theme?: SacredTheme;
  isChartUnlocked: boolean;
  isReadingFocused: boolean;
  isCalibrationOpen?: boolean;
  sealCharge: number;
  pulseTrigger: number;
  coinCastTrigger: number;
  selectedBranch: number;
  onSelectBranch: (branchIndex: number) => void;
  onActivateCalibration?: () => void;
  sheet?: WebZiweiSheetViewModel | null;
  bazi?: WebBaziViewModel | null;
  liuyao?: WebLiuyaoViewModel | null;
  rectification?: WebRectificationViewModel | null;
  quality: SacredQualityProfile;
  shichenBranch?: number;
  className?: string;
}

// ============================================================================
// WebGL Error Boundary -> Seamless Fallback to Fallback2DSanctuaryPlate
// ============================================================================

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class SanctuaryWebGLErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Gracefully degrade to static 2D Ngọc Lũ Sanctuary Plate without crashing app
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// ============================================================================
// Static Dark-Lacquer & Radial Golden Ngọc Lũ SVG Engraving Plate (Fallback 2D)
// ============================================================================

export interface Fallback2DSanctuaryPlateProps {
  activeRealm: SacredRealm;
  theme?: SacredTheme;
  isReadingFocused: boolean;
  selectedBranch: number;
  maskBranches: boolean;
  onSelectBranch: (branchIndex: number) => void;
}

export function Fallback2DSanctuaryPlate({
  activeRealm,
  theme = 'son-mai',
  isReadingFocused,
  selectedBranch,
  maskBranches,
  onSelectBranch,
}: Fallback2DSanctuaryPlateProps) {
  const normSelected = ((Math.trunc(selectedBranch) % 12) + 12) % 12;
  const sunRays = useMemo(() => Array.from({ length: 14 }, (_, i) => (i * 360) / 14), []);
  const sectors = useMemo(() => Array.from({ length: 12 }, (_, i) => i), []);
  const isLight = theme === 'hoang-giay';
  const [slotRect, setSlotRect] = useState<StageSlotRect | null>(() => getStageSlotRect());

  // ponytail: anchor 2D fallback wheel inside measured .vm-stage-slot so bottom "NGỌ" never tucks under CTA dock
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;
    const syncSlot = () => {
      const next = refreshStageSlotRect() ?? getStageSlotRect();
      setSlotRect((prev) => {
        if (
          prev &&
          next &&
          Math.abs(prev.left - next.left) < 1 &&
          Math.abs(prev.top - next.top) < 1 &&
          Math.abs(prev.width - next.width) < 1 &&
          Math.abs(prev.height - next.height) < 1 &&
          prev.visible === next.visible
        ) {
          return prev;
        }
        return next;
      });
    };
    const scheduleSync = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(syncSlot);
    };
    const unsubscribe = subscribeStageSlotRect(() => {
      scheduleSync();
    });
    syncSlot();
    scheduleSync();
    const timerId = window.setTimeout(syncSlot, 160);
    window.addEventListener('resize', scheduleSync, { passive: true });
    return () => {
      unsubscribe();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', scheduleSync);
    };
  }, [activeRealm, isReadingFocused]);

  // ponytail: anchor 2D fallback wheel inside measured .vm-stage-slot across all realms (prevents bottom NGỌ & right MÃO clipping)
  const useSlotAnchor =
    slotRect !== null &&
    slotRect.visible &&
    slotRect.height >= 80 &&
    slotRect.width >= 80;
  const anchoredDiameter = useSlotAnchor
    ? Math.max(120, Math.min(slotRect.width - 24, slotRect.height - 20, 440))
    : 0;

  return (
    <div
      data-testid="sacred-sanctuary-fallback-2d"
      aria-hidden="true"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '100%',
        overflow: 'hidden',
        background: isLight
          ? `radial-gradient(circle at ${isReadingFocused ? '28%' : '50%'} 50%, #FAF3E4 0%, #EAE0CA 54%, #DED2BA 100%)`
          : `radial-gradient(circle at ${isReadingFocused ? '28%' : '50%'} 50%, ${SACRED_COLORS.sanctuaryGlowCenter} 0%, ${SACRED_COLORS.bgLacquer} 52%, ${SACRED_COLORS.bgAbyss} 100%)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: isReadingFocused ? 'flex-start' : 'center',
        paddingLeft: isReadingFocused ? '6vw' : '0',
        opacity: isReadingFocused ? 0.72 : 1,
        transition: 'opacity 360ms ease',
        pointerEvents: 'none',
      }}
    >
      <svg
        viewBox="0 0 620 620"
        style={
          useSlotAnchor
            ? {
                position: 'absolute',
                left: `${(slotRect.left + slotRect.width / 2).toFixed(1)}px`,
                top: `${(slotRect.top + slotRect.height / 2).toFixed(1)}px`,
                width: `${anchoredDiameter.toFixed(1)}px`,
                height: `${anchoredDiameter.toFixed(1)}px`,
                transform: 'translate(-50%, -50%)',
                opacity: isLight ? 0.9 : 1,
                filter: isLight
                  ? 'drop-shadow(0 10px 24px rgba(48, 36, 20, 0.16))'
                  : 'drop-shadow(0 16px 40px rgba(0, 0, 0, 0.76))',
              }
            : {
                width:
                  activeRealm === 'thien-thoi' && !isReadingFocused
                    ? 'min(38vh, 72vw, 350px)'
                    : isReadingFocused
                      ? 'min(32vw, 58vh, 420px)'
                      : 'min(76vmin, 560px)',
                height:
                  activeRealm === 'thien-thoi' && !isReadingFocused
                    ? 'min(38vh, 72vw, 350px)'
                    : isReadingFocused
                      ? 'min(32vw, 58vh, 420px)'
                      : 'min(76vmin, 560px)',
                maxWidth: '92%',
                transform:
                  activeRealm === 'thien-thoi' && !isReadingFocused
                    ? 'translateY(-10%)'
                    : undefined,
                opacity: isLight ? 0.88 : 1,
                filter: isLight
                  ? 'drop-shadow(0 12px 28px rgba(48, 36, 20, 0.18))'
                  : 'drop-shadow(0 18px 48px rgba(0, 0, 0, 0.78))',
              }
        }
      >
        <defs>
          <radialGradient id="vm-ngoclu-plate-grad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={SACRED_COLORS.plateGradInner} />
            <stop offset="58%" stopColor={SACRED_COLORS.plateGradMid} />
            <stop offset="100%" stopColor={SACRED_COLORS.plateGradOuter} />
          </radialGradient>
          <radialGradient id="vm-ngoclu-sun-gold" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={SACRED_COLORS.goldBright} />
            <stop offset="100%" stopColor={SACRED_COLORS.goldFoil} />
          </radialGradient>
        </defs>

        {/* Outer Bronze & Patina Rings */}
        <circle
          cx="310"
          cy="310"
          r="290"
          fill="url(#vm-ngoclu-plate-grad)"
          stroke={SACRED_COLORS.goldFoil}
          strokeWidth="2.5"
        />
        <circle
          cx="310"
          cy="310"
          r="274"
          fill="none"
          stroke={SACRED_COLORS.bronzePatina}
          strokeOpacity="0.45"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />
        <circle
          cx="310"
          cy="310"
          r="208"
          fill="none"
          stroke={SACRED_COLORS.goldFoil}
          strokeOpacity="0.65"
          strokeWidth="1.8"
        />
        <circle
          cx="310"
          cy="310"
          r="134"
          fill="none"
          stroke={SACRED_COLORS.goldFoil}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />

        {/* 12 Sector Dividers & Labels (Strict Blindness-Safe in Khảo Giờ) */}
        {sectors.map((idx) => {
          const deg = idx * 30;
          const rad = (deg * Math.PI) / 180;
          const boundaryRad = ((deg - 15) * Math.PI) / 180;
          const x1 = 310 + Math.sin(boundaryRad) * 208;
          const y1 = 310 - Math.cos(boundaryRad) * 208;
          const x2 = 310 + Math.sin(boundaryRad) * 288;
          const y2 = 310 - Math.cos(boundaryRad) * 288;
          const lx = 310 + Math.sin(rad) * 245;
          const ly = 310 - Math.cos(rad) * 245;
          const isSel = idx === normSelected;
          const label = maskBranches
            ? ROMAN_TWELVE[idx]!
            : (BRANCHES_VI[idx] ?? '').toUpperCase();

          return (
            <g
              key={idx}
              style={{ pointerEvents: 'auto', cursor: 'pointer' }}
              onClick={() => onSelectBranch(idx)}
            >
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={SACRED_COLORS.goldFoil}
                strokeOpacity="0.35"
                strokeWidth="1"
              />
              {isSel && (
                <circle
                  cx={lx}
                  cy={ly}
                  r="24"
                  fill={SACRED_COLORS.cinnabarSeal}
                  fillOpacity="0.28"
                  stroke={SACRED_COLORS.goldBright}
                  strokeWidth="1.4"
                />
              )}
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="central"
                fill={isSel ? SACRED_COLORS.goldBright : SACRED_COLORS.inkSand}
                fontSize={maskBranches ? '14' : '15'}
                fontWeight={isSel ? '700' : '600'}
                fontFamily='"Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif'
              >
                {label}
              </text>
            </g>
          );
        })}

        {/* 14-Pointed Ngọc Lũ Sun Star */}
        <g transform="translate(310 310)">
          {sunRays.map((deg) => (
            <polygon
              key={deg}
              points="0,-96 10,-32 -10,-32"
              transform={`rotate(${deg})`}
              fill="url(#vm-ngoclu-sun-gold)"
              opacity={activeRealm === 'thien-thoi' ? 0.95 : 0.78}
            />
          ))}
          <circle
            cx="0"
            cy="0"
            r="26"
            fill={SACRED_COLORS.bgLacquer}
            stroke={SACRED_COLORS.goldBright}
            strokeWidth="2.5"
          />
          <circle cx="0" cy="0" r="12" fill="url(#vm-ngoclu-sun-gold)" />
        </g>
      </svg>
      {isLight && activeRealm === 'thien-thoi' && !isReadingFocused && (
        <div
          style={{
            position: 'absolute',
            insetInline: 0,
            bottom: 0,
            height: '46%',
            background:
              'linear-gradient(180deg, rgba(246, 238, 219, 0) 0%, rgba(244, 235, 216, 0.78) 48%, rgba(235, 224, 201, 0.94) 100%)',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
}

// ============================================================================
// 3-State Demand Frameloop Driver (active 60fps / idle ~20fps / suspended 0fps)
// ============================================================================

interface SanctuaryLoopDriverProps {
  activeRealm: SacredRealm;
  theme: SacredTheme;
  selectedBranch: number;
  isChartUnlocked: boolean;
  isReadingFocused: boolean;
  isCalibrationOpen: boolean;
  sealCharge: number;
  pulseTrigger: number;
  coinCastTrigger: number;
  frameloopStateRef: MutableRefObject<FrameloopState>;
}

function SanctuaryLoopDriver({
  activeRealm,
  theme,
  selectedBranch,
  isChartUnlocked,
  isReadingFocused,
  isCalibrationOpen,
  sealCharge,
  pulseTrigger,
  coinCastTrigger,
  frameloopStateRef,
}: SanctuaryLoopDriverProps) {
  const { invalidate } = useThree();
  const sealChargeRef = useRef(sealCharge);
  sealChargeRef.current = sealCharge;

  useEffect(() => {
    wakeSanctuaryLoop(950);
    updateSanctuaryDiag({ activeRealm, isCalibrationOpen });
  }, [
    activeRealm,
    theme,
    selectedBranch,
    isChartUnlocked,
    isReadingFocused,
    isCalibrationOpen,
    sealCharge,
    pulseTrigger,
    coinCastTrigger,
  ]);

  useEffect(() => {
    let rafId = 0;
    let timerId = 0;
    let scrollRafId = 0;
    let alive = true;

    const clearScheduled = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (timerId) {
        window.clearTimeout(timerId);
        timerId = 0;
      }
    };

    const setLoopState = (next: FrameloopState) => {
      if (frameloopStateRef.current !== next) {
        frameloopStateRef.current = next;
        updateSanctuaryDiag({ frameloopState: next });
      }
    };

    const step = () => {
      rafId = 0;
      timerId = 0;
      if (!alive) return;

      const slot = getStageSlotRect();
      const hidden = typeof document !== 'undefined' && document.hidden;
      const offscreen = slot !== null && !slot.inViewport;

      if (isSanctuarySuspended() || hidden || offscreen) {
        // True 0fps: schedule zero invalidate calls while suspended/offscreen/hidden
        setLoopState('suspended');
        return;
      }

      const isActive =
        performance.now() < getSanctuaryWakeUntilMs() || sealChargeRef.current > 0;
      if (isActive) {
        setLoopState('active');
        invalidate();
        rafId = requestAnimationFrame(step);
      } else {
        setLoopState('idle');
        invalidate();
        timerId = window.setTimeout(step, 50);
      }
    };

    const kickstart = () => {
      if (!alive) return;
      if (!rafId && !timerId) {
        rafId = requestAnimationFrame(step);
      }
    };

    registerSanctuaryInvalidator(() => {
      invalidate();
      kickstart();
    });

    const handleVisibility = () => {
      if (document.hidden) {
        clearScheduled();
        setLoopState('suspended');
      } else {
        refreshStageSlotRect();
        wakeSanctuaryLoop(600);
        kickstart();
      }
    };

    const handleViewportUpdate = () => {
      if (scrollRafId) return;
      scrollRafId = requestAnimationFrame(() => {
        scrollRafId = 0;
        if (!alive) return;
        const prevSlot = getStageSlotRect();
        const nextSlot = refreshStageSlotRect();
        if (nextSlot && !nextSlot.inViewport) {
          clearScheduled();
          setLoopState('suspended');
          return;
        }
        if (
          (nextSlot?.inViewport && !prevSlot?.inViewport) ||
          (nextSlot &&
            prevSlot &&
            (Math.abs(nextSlot.left - prevSlot.left) > 1 ||
              Math.abs(nextSlot.top - prevSlot.top) > 1 ||
              Math.abs(nextSlot.width - prevSlot.width) > 1 ||
              Math.abs(nextSlot.height - prevSlot.height) > 1))
        ) {
          wakeSanctuaryLoop(500);
          kickstart();
        }
      });
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('resize', handleViewportUpdate, { passive: true });
    window.addEventListener('scroll', handleViewportUpdate, { passive: true });

    kickstart();

    return () => {
      alive = false;
      clearScheduled();
      if (scrollRafId) cancelAnimationFrame(scrollRafId);
      registerSanctuaryInvalidator(null);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', handleViewportUpdate);
      window.removeEventListener('scroll', handleViewportUpdate);
    };
  }, [invalidate, frameloopStateRef]);

  return null;
}

// ============================================================================
// DOM-Slot Optical Projection Camera Rig & Box3 Screen-Space Telemetry
// ============================================================================

interface SanctuaryCameraRigProps {
  activeRealm: SacredRealm;
  theme: SacredTheme;
  isReadingFocused: boolean;
  isCalibrationOpen: boolean;
  sealCharge: number;
  frameloopStateRef: MutableRefObject<FrameloopState>;
}

function SanctuaryCameraRig({
  activeRealm,
  theme,
  isReadingFocused,
  isCalibrationOpen,
  sealCharge,
  frameloopStateRef,
}: SanctuaryCameraRigProps) {
  const desiredCamPos = useMemo(() => new THREE.Vector3(0, 3.1, 6.6), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const currentLookAtRef = useRef(new THREE.Vector3(0, 0, 0));
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const keyLightRef = useRef<THREE.PointLight>(null);
  const fillLightRef = useRef<THREE.PointLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const targetBgColor = useMemo(() => new THREE.Color(), []);
  const targetFogColor = useMemo(() => new THREE.Color(), []);
  const targetLightColor = useMemo(() => new THREE.Color(), []);

  const viewOffsetRef = useRef({ active: false, x: 0, y: 0 });
  const lastTelemetryMsRef = useRef(0);
  const isCoarsePointer = useMemo(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)')?.matches ?? false),
    [],
  );

  useFrame(({ camera, gl, scene, pointer, size }, delta) => {
    if (isSanctuarySuspended()) return;
    const dt = Math.min(delta, 0.05);
    const palette = SANCTUARY_SCENE_THEME[theme];
    const framing = REALM_FRAMING[activeRealm];

    const slot = getStageSlotRect();
    const perspCam = camera instanceof THREE.PerspectiveCamera ? camera : null;
    const fullW = Math.max(1, size.width);
    const fullH = Math.max(1, size.height);

    let targetDist = framing.fallbackDist;

    // DOM-Slot Optical Projection via camera.setViewOffset (zero hardcoded CSS pixel hacks)
    if (perspCam && slot && slot.visible && slot.width > 40 && slot.height > 40) {
      const halfFovTan = Math.tan(THREE.MathUtils.degToRad(perspCam.fov * 0.5));
      const aspect = fullW / fullH;
      const slotFracW = slot.width / fullW;
      const slotFracH = slot.height / fullH;
      const fillRatio = 0.86;

      const distForHeight = framing.radiusH / Math.max(0.05, halfFovTan * slotFracH * fillRatio);
      const distForWidth =
        framing.radiusW / Math.max(0.05, halfFovTan * aspect * slotFracW * fillRatio);
      targetDist = THREE.MathUtils.clamp(
        Math.max(distForHeight, distForWidth) + framing.radiusW * 0.16,
        4.8,
        30,
      );

      const slotCenterX = slot.left + slot.width * 0.5;
      const slotCenterY = slot.top + slot.height * 0.5;
      const targetOffX = fullW * 0.5 - slotCenterX;
      const targetOffY = fullH * 0.5 - slotCenterY;

      const vo = viewOffsetRef.current;
      if (!vo.active) {
        vo.x = targetOffX;
        vo.y = targetOffY;
        vo.active = true;
      } else {
        vo.x = THREE.MathUtils.lerp(vo.x, targetOffX, Math.min(1, dt * 9));
        vo.y = THREE.MathUtils.lerp(vo.y, targetOffY, Math.min(1, dt * 9));
        if (Math.abs(vo.x - targetOffX) < 0.4) vo.x = targetOffX;
        if (Math.abs(vo.y - targetOffY) < 0.4) vo.y = targetOffY;
      }

      perspCam.setViewOffset(fullW, fullH, vo.x, vo.y, fullW, fullH);
    } else if (perspCam && viewOffsetRef.current.active) {
      perspCam.clearViewOffset();
      viewOffsetRef.current.active = false;
      viewOffsetRef.current.x = 0;
      viewOffsetRef.current.y = 0;
    }

    const effectiveDist = Math.max(4.2, targetDist - sealCharge * 0.55);
    desiredLookAt.set(framing.lookAt[0], framing.lookAt[1], framing.lookAt[2]);
    desiredCamPos.set(
      framing.lookAt[0],
      framing.lookAt[1] + Math.sin(framing.elevRad) * effectiveDist - sealCharge * 0.16,
      framing.lookAt[2] + Math.cos(framing.elevRad) * effectiveDist,
    );

    if (!isCoarsePointer) {
      desiredCamPos.x += pointer.x * 0.18;
      desiredCamPos.y += pointer.y * 0.12;
    }

    camera.position.lerp(desiredCamPos, Math.min(1, dt * 4.8));
    currentLookAtRef.current.lerp(desiredLookAt, Math.min(1, dt * 5.2));
    camera.lookAt(currentLookAtRef.current);

    // Smoothly transition sky, fog, exposure & sanctuary lights between Sơn Mài & Hoàng Giấy
    const lerpRate = Math.min(1, dt * 6);
    targetBgColor.set(palette.bgHex);
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(targetBgColor, lerpRate);
    } else {
      scene.background = targetBgColor.clone();
    }

    targetFogColor.set(palette.fogHex);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(targetFogColor, lerpRate);
      // Scale fog density inversely with camera distance so narrow mobile slots stay luminous
      const camDist = camera.position.distanceTo(currentLookAtRef.current);
      const distFogScale = Math.min(1, 7.5 / Math.max(7.5, camDist));
      scene.fog.density = THREE.MathUtils.lerp(
        scene.fog.density,
        palette.fogDensity * distFogScale,
        lerpRate,
      );
    }

    if (ambientLightRef.current) {
      targetLightColor.set(palette.ambientColor);
      ambientLightRef.current.color.lerp(targetLightColor, lerpRate);
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(
        ambientLightRef.current.intensity,
        isReadingFocused ? palette.ambientDim : palette.ambientBase,
        lerpRate,
      );
    }
    if (keyLightRef.current) {
      targetLightColor.set(palette.keyColor);
      keyLightRef.current.color.lerp(targetLightColor, lerpRate);
      keyLightRef.current.intensity = THREE.MathUtils.lerp(
        keyLightRef.current.intensity,
        isReadingFocused ? palette.keyDim : palette.keyBase,
        lerpRate,
      );
    }
    if (fillLightRef.current) {
      targetLightColor.set(palette.fillColor);
      fillLightRef.current.color.lerp(targetLightColor, lerpRate);
      fillLightRef.current.intensity = THREE.MathUtils.lerp(
        fillLightRef.current.intensity,
        isReadingFocused ? palette.fillDim : palette.fillBase,
        lerpRate,
      );
    }
    if (rimLightRef.current) {
      targetLightColor.set(palette.rimColor);
      rimLightRef.current.color.lerp(targetLightColor, lerpRate);
      rimLightRef.current.intensity = THREE.MathUtils.lerp(
        rimLightRef.current.intensity,
        palette.rimIntensity,
        lerpRate,
      );
    }

    const targetExposure =
      (isReadingFocused ? palette.exposureDim : palette.exposureBase) +
      sealCharge * palette.exposureCharge;
    gl.toneMappingExposure = THREE.MathUtils.lerp(gl.toneMappingExposure, targetExposure, dt * 4);

    // Deterministic THREE.Box3 screen-space telemetry (~150ms throttle)
    const now = performance.now();
    if (now - lastTelemetryMsRef.current >= 150) {
      lastTelemetryMsRef.current = now;
      const heroGroup = scene.getObjectByName(`hero-group-${activeRealm}`);
      let heroBox2D: {
        left: number;
        top: number;
        right: number;
        bottom: number;
        width: number;
        height: number;
      } | null = null;

      if (heroGroup) {
        const box = computeVisibleBox3(heroGroup, scratchHeroBox);
        if (!box.isEmpty()) {
          camera.updateMatrixWorld();
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          const xs = [box.min.x, box.max.x];
          const ys = [box.min.y, box.max.y];
          const zs = [box.min.z, box.max.z];
          for (let ix = 0; ix < 2; ix += 1) {
            for (let iy = 0; iy < 2; iy += 1) {
              for (let iz = 0; iz < 2; iz += 1) {
                scratchCorner.set(xs[ix]!, ys[iy]!, zs[iz]!).project(camera);
                const px = (scratchCorner.x * 0.5 + 0.5) * fullW;
                const py = (-scratchCorner.y * 0.5 + 0.5) * fullH;
                if (px < minX) minX = px;
                if (px > maxX) maxX = px;
                if (py < minY) minY = py;
                if (py > maxY) maxY = py;
              }
            }
          }
          if (Number.isFinite(minX) && Number.isFinite(maxX)) {
            heroBox2D = {
              left: Math.round(minX * 10) / 10,
              top: Math.round(minY * 10) / 10,
              right: Math.round(maxX * 10) / 10,
              bottom: Math.round(maxY * 10) / 10,
              width: Math.round((maxX - minX) * 10) / 10,
              height: Math.round((maxY - minY) * 10) / 10,
            };
          }
        }
      }

      const cacheSize = getTextureCacheSize();
      publishHero3DMetrics({
        realm: activeRealm,
        stageRect: slot
          ? { left: slot.left, top: slot.top, width: slot.width, height: slot.height }
          : null,
        heroBox2D,
        viewport: { width: fullW, height: fullH },
        frameloopState: frameloopStateRef.current,
        textureCacheSize: cacheSize,
        updatedAt: now,
      });
      updateSanctuaryDiag({
        activeRealm,
        isCalibrationOpen,
        viewport: { width: fullW, height: fullH, dpr: gl.getPixelRatio() },
        stageRect: slot,
        frameloopState: frameloopStateRef.current,
        textureCacheSize: cacheSize,
      });
    }
  });

  const initialPalette = SANCTUARY_SCENE_THEME[theme];

  return (
    <>
      <ambientLight
        ref={ambientLightRef}
        color={initialPalette.ambientColor}
        intensity={isReadingFocused ? initialPalette.ambientDim : initialPalette.ambientBase}
      />
      <pointLight
        ref={keyLightRef}
        position={[3.4, 4.6, 3.8]}
        color={initialPalette.keyColor}
        intensity={isReadingFocused ? initialPalette.keyDim : initialPalette.keyBase}
        distance={26}
        decay={1.45}
      />
      <pointLight
        ref={fillLightRef}
        position={[-3.8, 3.2, 3.2]}
        color={initialPalette.fillColor}
        intensity={isReadingFocused ? initialPalette.fillDim : initialPalette.fillBase}
        distance={26}
        decay={1.45}
      />
      <directionalLight
        ref={rimLightRef}
        position={[-2.2, 6.5, -5.2]}
        color={initialPalette.rimColor}
        intensity={initialPalette.rimIntensity}
      />
    </>
  );
}

// ============================================================================
// Main Exported Component: SacredSanctuaryCanvas
// ============================================================================

export function SacredSanctuaryCanvas({
  activeRealm,
  theme = 'son-mai',
  isChartUnlocked,
  isReadingFocused,
  isCalibrationOpen = false,
  sealCharge,
  pulseTrigger,
  coinCastTrigger,
  selectedBranch,
  onSelectBranch,
  onActivateCalibration,
  sheet,
  bazi,
  liuyao,
  rectification,
  quality,
  shichenBranch,
  className,
}: SacredSanctuaryCanvasProps) {
  const [contextLost, setContextLost] = useState(false);
  const [contextEpoch, setContextEpoch] = useState(0);

  const frameloopStateRef = useRef<FrameloopState>('active');
  const envTargetRef = useRef<THREE.WebGLRenderTarget | null>(null);
  const cleanupWebGLRef = useRef<(() => void) | null>(null);
  const contextLossCountRef = useRef(0);
  const contextRestoredCountRef = useRef(0);

  useEffect(() => {
    invalidateTextTexturesOnFontsReady();
    return () => {
      cleanupWebGLRef.current?.();
      cleanupWebGLRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (quality.tier === 'fallback-2d' || contextLost) {
      updateSanctuaryDiag({
        activeRealm,
        isCalibrationOpen,
        qualityTier: quality.tier,
        frameloopState: 'suspended',
      });
    }
  }, [activeRealm, isCalibrationOpen, quality.tier, contextLost]);

  const effectiveShichenBranch = useMemo(() => {
    if (typeof shichenBranch === 'number' && Number.isFinite(shichenBranch)) {
      return shichenBranch;
    }
    return createFallbackThienThoi().shichenBranch;
  }, [shichenBranch]);

  const maskBranches =
    activeRealm === 'khao-gio' && (!rectification || rectification.status === 'IN_PROGRESS');

  const fallbackPlate = (
    <Fallback2DSanctuaryPlate
      activeRealm={activeRealm}
      theme={theme}
      isReadingFocused={isReadingFocused}
      selectedBranch={selectedBranch}
      maskBranches={maskBranches}
      onSelectBranch={onSelectBranch}
    />
  );

  if (quality.tier === 'fallback-2d' || contextLost) {
    return (
      <div
        className={className}
        style={{ width: '100%', height: '100%', position: 'relative' }}
      >
        {fallbackPlate}
      </div>
    );
  }

  const scenePalette = SANCTUARY_SCENE_THEME[theme];
  // ponytail: sync texture tier before Canvas children build CanvasTextures (keeps three lazy-loaded out of qualityGovernor)
  setLowTierTextureDevice(quality.tier === 'mobile-lite');

  return (
    <div
      className={className}
      data-testid="sacred-sanctuary-webgl"
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: scenePalette.containerGrad,
      }}
    >
      <SanctuaryWebGLErrorBoundary fallback={fallbackPlate}>
        <Canvas
          frameloop="demand"
          dpr={quality.dpr}
          gl={{
            antialias: quality.enableAntialias,
            alpha: false,
            powerPreference: 'high-performance',
            stencil: false,
          }}
          camera={{ fov: 42, near: 0.1, far: 64, position: [0, 3.1, 6.6] }}
          onCreated={({ gl, scene }) => {
            cleanupWebGLRef.current?.();

            const disposeEnvTarget = () => {
              const rt = envTargetRef.current;
              if (rt) {
                rt.texture.dispose();
                rt.dispose();
                envTargetRef.current = null;
              }
              scene.environment = null;
            };

            const mountEnvTarget = () => {
              disposeEnvTarget();
              const rt = createSanctuaryEnvironmentTarget(gl);
              if (rt) {
                envTargetRef.current = rt;
                scene.environment = rt.texture;
              }
            };

            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.18;
            scene.background = new THREE.Color(scenePalette.bgHex);
            scene.fog = new THREE.FogExp2(scenePalette.fogHex, scenePalette.fogDensity);
            mountEnvTarget();

            const dom = gl.domElement;
            let fallbackTimerId = 0;

            const handleContextLost = (ev: Event) => {
              ev.preventDefault();
              contextLossCountRef.current += 1;
              updateSanctuaryDiag({ contextLossCount: contextLossCountRef.current });
              recordSanctuaryEvent('webglcontextlost', `loss #${contextLossCountRef.current}`);
              disposeProceduralTextures();
              disposeEnvTarget();
              if (fallbackTimerId) window.clearTimeout(fallbackTimerId);
              fallbackTimerId = window.setTimeout(() => {
                fallbackTimerId = 0;
                setContextLost(true);
              }, 3000);
            };

            const handleContextRestored = () => {
              if (fallbackTimerId) {
                window.clearTimeout(fallbackTimerId);
                fallbackTimerId = 0;
              }
              contextRestoredCountRef.current += 1;
              updateSanctuaryDiag({ contextRestoredCount: contextRestoredCountRef.current });
              recordSanctuaryEvent(
                'webglcontextrestored',
                `restored #${contextRestoredCountRef.current}`,
              );
              setContextLost(false);
              mountEnvTarget();
              setContextEpoch((v) => v + 1);
              wakeSanctuaryLoop(1200);
            };

            // Persistent listeners (no { once: true }) so repeated context loss/restore cycles recover cleanly
            dom.addEventListener('webglcontextlost', handleContextLost);
            dom.addEventListener('webglcontextrestored', handleContextRestored);

            cleanupWebGLRef.current = () => {
              if (fallbackTimerId) {
                window.clearTimeout(fallbackTimerId);
                fallbackTimerId = 0;
              }
              dom.removeEventListener('webglcontextlost', handleContextLost);
              dom.removeEventListener('webglcontextrestored', handleContextRestored);
              disposeEnvTarget();
            };

            wakeSanctuaryLoop(1000);
          }}
        >
          <SanctuaryLoopDriver
            activeRealm={activeRealm}
            theme={theme}
            selectedBranch={selectedBranch}
            isChartUnlocked={isChartUnlocked}
            isReadingFocused={isReadingFocused}
            isCalibrationOpen={isCalibrationOpen}
            sealCharge={sealCharge}
            pulseTrigger={pulseTrigger}
            coinCastTrigger={coinCastTrigger}
            frameloopStateRef={frameloopStateRef}
          />

          <SanctuaryCameraRig
            activeRealm={activeRealm}
            theme={theme}
            isReadingFocused={isReadingFocused}
            isCalibrationOpen={isCalibrationOpen}
            sealCharge={sealCharge}
            frameloopStateRef={frameloopStateRef}
          />

          <group key={contextEpoch}>
            <SacredAtmosphere
              quality={quality}
              sealCharge={sealCharge}
              pulseTrigger={pulseTrigger}
              isReadingFocused={isReadingFocused}
              theme={theme}
            />

            <NgocLuAstrolabe3D
              activeRealm={activeRealm}
              theme={theme}
              isChartUnlocked={isChartUnlocked}
              sealCharge={sealCharge}
              selectedBranch={selectedBranch}
              shichenBranch={effectiveShichenBranch}
              maskBranches={maskBranches}
              onSelectBranch={onSelectBranch}
              onActivateCalibration={onActivateCalibration}
            />

            {sheet && (
              <KimSachPalaceOrbit3D
                activeRealm={activeRealm}
                theme={theme}
                isChartUnlocked={isChartUnlocked}
                selectedBranch={selectedBranch}
                onSelectBranch={onSelectBranch}
                sheet={sheet}
                enableOrbitPlaques3D={quality.enableOrbitPlaques3D}
              />
            )}

            {bazi && liuyao && (
              <RealmRelics3D
                activeRealm={activeRealm}
                theme={theme}
                coinCastTrigger={coinCastTrigger}
                selectedBranch={selectedBranch}
                onSelectBranch={onSelectBranch}
                bazi={bazi}
                liuyao={liuyao}
                rectification={rectification}
              />
            )}
          </group>
        </Canvas>
      </SanctuaryWebGLErrorBoundary>
    </div>
  );
}
