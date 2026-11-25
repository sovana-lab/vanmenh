import {
  Component,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BRANCHES_VI } from '@sovana/geo-time';
import { computeLiveThienThoi, type SacredQualityProfile } from '../lib/qualityGovernor';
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
import { ROMAN_TWELVE } from './proceduralMaterials';
import { RealmRelics3D } from './RealmRelics3D';
import { SacredAtmosphere } from './SacredAtmosphere';

export interface SacredSanctuaryCanvasProps {
  activeRealm: SacredRealm;
  isChartUnlocked: boolean;
  isReadingFocused: boolean;
  sealCharge: number;
  pulseTrigger: number;
  coinCastTrigger: number;
  selectedBranch: number;
  onSelectBranch: (branchIndex: number) => void;
  onActivateCalibration?: () => void;
  sheet: WebZiweiSheetViewModel;
  bazi: WebBaziViewModel;
  liuyao: WebLiuyaoViewModel;
  rectification: WebRectificationViewModel;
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
  isReadingFocused: boolean;
  selectedBranch: number;
  maskBranches: boolean;
  onSelectBranch: (branchIndex: number) => void;
}

export function Fallback2DSanctuaryPlate({
  activeRealm,
  isReadingFocused,
  selectedBranch,
  maskBranches,
  onSelectBranch,
}: Fallback2DSanctuaryPlateProps) {
  const normSelected = ((Math.trunc(selectedBranch) % 12) + 12) % 12;
  const sunRays = useMemo(() => Array.from({ length: 14 }, (_, i) => (i * 360) / 14), []);
  const sectors = useMemo(() => Array.from({ length: 12 }, (_, i) => i), []);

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
        background: `radial-gradient(circle at ${isReadingFocused ? '28%' : '50%'} 50%, ${SACRED_COLORS.sanctuaryGlowCenter} 0%, ${SACRED_COLORS.bgLacquer} 52%, ${SACRED_COLORS.bgAbyss} 100%)`,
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
        style={{
          width: 'min(76vmin, 560px)',
          height: 'min(76vmin, 560px)',
          maxWidth: '92%',
          filter: 'drop-shadow(0 18px 48px rgba(0, 0, 0, 0.78))',
        }}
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
                fontFamily='"Newsreader", "Be Vietnam Pro", Georgia, serif'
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
    </div>
  );
}

// ============================================================================
// Smooth 60fps Sanctuary Camera & Exposure Rig (Zero React setState!)
// ============================================================================

interface SanctuaryCameraRigProps {
  activeRealm: SacredRealm;
  isChartUnlocked: boolean;
  isReadingFocused: boolean;
  sealCharge: number;
}

function SanctuaryCameraRig({
  activeRealm,
  isChartUnlocked,
  isReadingFocused,
  sealCharge,
}: SanctuaryCameraRigProps) {
  const desiredCamPos = useMemo(() => new THREE.Vector3(0, 3.1, 6.6), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(0, 0.15, 0), []);
  const currentLookAtRef = useRef(new THREE.Vector3(0, 0.15, 0));

  useFrame(({ camera, gl, pointer, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const isDesktop = size.width >= 960;

    // Frame camera per active realm
    switch (activeRealm) {
      case 'thien-thoi':
        desiredCamPos.set(0, isChartUnlocked ? 3.2 : 2.95, isChartUnlocked ? 6.8 : 6.1);
        desiredLookAt.set(0, 0.22, 0);
        break;
      case 'tu-vi':
        desiredCamPos.set(0, 3.05, 7.25);
        desiredLookAt.set(0, 0.35, 0);
        break;
      case 'khao-gio':
        desiredCamPos.set(0, 2.75, 6.45);
        desiredLookAt.set(0, -0.65, 0.15);
        break;
      case 'bat-tu':
        desiredCamPos.set(0, 1.65, 6.35);
        desiredLookAt.set(0, 0.38, -0.35);
        break;
      case 'gieo-que':
        desiredCamPos.set(0, 2.15, 5.75);
        desiredLookAt.set(0, 0.18, -0.05);
        break;
    }

    // When reading scroll is focused on desktop, pull camera & shift lookAt right
    // so the 3D astrolabe, 12 Kim Sách, 4 Stone Steles or 3 Coins sit squarely in the open left viewport!
    if (isReadingFocused && isDesktop) {
      desiredCamPos.x += 1.75;
      desiredCamPos.z += 0.85;
      desiredLookAt.x += 1.95;
      desiredLookAt.y -= 0.18;
    }

    // Subtle zoom-in tension during Seal press-and-hold
    desiredCamPos.z -= sealCharge * 0.68;
    desiredCamPos.y -= sealCharge * 0.22;

    // Gentle organic mouse parallax
    desiredCamPos.x += pointer.x * 0.28;
    desiredCamPos.y += pointer.y * 0.18;

    camera.position.lerp(desiredCamPos, dt * 3.8);
    currentLookAtRef.current.lerp(desiredLookAt, dt * 4.5);
    camera.lookAt(currentLookAtRef.current);

    // Keep rich bronze/gold luminescence on the left 3D relic stage while reading
    const targetExposure = (isReadingFocused ? 1.04 : 1.12) + sealCharge * 0.28;
    gl.toneMappingExposure = THREE.MathUtils.lerp(gl.toneMappingExposure, targetExposure, dt * 4);
  });

  return null;
}

// ============================================================================
// Main Exported Component: SacredSanctuaryCanvas
// ============================================================================

export function SacredSanctuaryCanvas({
  activeRealm,
  isChartUnlocked,
  isReadingFocused,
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

  const effectiveShichenBranch = useMemo(() => {
    if (typeof shichenBranch === 'number' && Number.isFinite(shichenBranch)) {
      return shichenBranch;
    }
    return computeLiveThienThoi().shichenBranch;
  }, [shichenBranch]);

  const maskBranches =
    activeRealm === 'khao-gio' && (!rectification || rectification.status === 'IN_PROGRESS');

  const fallbackPlate = (
    <Fallback2DSanctuaryPlate
      activeRealm={activeRealm}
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

  const ambientIntensity = isReadingFocused ? 0.52 : 0.56;

  return (
    <div
      className={className}
      data-testid="sacred-sanctuary-webgl"
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        background: `linear-gradient(180deg, ${SACRED_COLORS.bgAbyss} 0%, ${SACRED_COLORS.sanctuaryGradBottom} 100%)`,
      }}
    >
      <SanctuaryWebGLErrorBoundary fallback={fallbackPlate}>
        <Canvas
          dpr={quality.dpr}
          gl={{
            antialias: quality.tier === 'ultra',
            alpha: false,
            powerPreference: 'high-performance',
            stencil: false,
          }}
          camera={{ fov: 42, near: 0.1, far: 48, position: [0, 3.1, 6.6] }}
          onCreated={({ gl, scene }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.06;
            scene.background = new THREE.Color(SACRED_COLORS.bgAbyss);
            scene.fog = new THREE.FogExp2(SACRED_COLORS.bgAbyss, 0.052);

            const dom = gl.domElement;
            const handleLost = (ev: Event) => {
              ev.preventDefault();
              setContextLost(true);
            };
            dom.addEventListener('webglcontextlost', handleLost, { once: true });
          }}
        >
          {/* Warm Sanctuary Oil-Lamp Lighting & Cool Moonlit Thiên Tỉnh Rim Light */}
          <ambientLight color={SACRED_COLORS.ambientWarmLight} intensity={ambientIntensity} />
          <pointLight
            position={[3.4, 4.6, 3.8]}
            color={SACRED_COLORS.oilLampAmber}
            intensity={isReadingFocused ? 4.8 : 5.2}
            distance={18}
            decay={1.45}
          />
          <pointLight
            position={[-3.8, 3.2, 3.2]}
            color={SACRED_COLORS.goldFoil}
            intensity={isReadingFocused ? 3.4 : 3.0}
            distance={18}
            decay={1.45}
          />
          <directionalLight position={[-2.2, 6.5, -5.2]} color={SACRED_COLORS.moonlitRimLight} intensity={0.88} />

          <SanctuaryCameraRig
            activeRealm={activeRealm}
            isChartUnlocked={isChartUnlocked}
            isReadingFocused={isReadingFocused}
            sealCharge={sealCharge}
          />

          <SacredAtmosphere
            quality={quality}
            sealCharge={sealCharge}
            pulseTrigger={pulseTrigger}
            isReadingFocused={isReadingFocused}
          />

          <NgocLuAstrolabe3D
            activeRealm={activeRealm}
            isChartUnlocked={isChartUnlocked}
            sealCharge={sealCharge}
            selectedBranch={selectedBranch}
            shichenBranch={effectiveShichenBranch}
            maskBranches={maskBranches}
            onSelectBranch={onSelectBranch}
            onActivateCalibration={onActivateCalibration}
          />

          <KimSachPalaceOrbit3D
            activeRealm={activeRealm}
            isChartUnlocked={isChartUnlocked}
            selectedBranch={selectedBranch}
            onSelectBranch={onSelectBranch}
            sheet={sheet}
            enableOrbitPlaques3D={quality.enableOrbitPlaques3D}
          />

          <RealmRelics3D
            activeRealm={activeRealm}
            coinCastTrigger={coinCastTrigger}
            selectedBranch={selectedBranch}
            onSelectBranch={onSelectBranch}
            bazi={bazi}
            liuyao={liuyao}
            rectification={rectification}
          />
        </Canvas>
      </SanctuaryWebGLErrorBoundary>
    </div>
  );
}
