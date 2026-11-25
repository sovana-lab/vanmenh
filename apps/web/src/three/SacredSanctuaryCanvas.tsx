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
import { BRANCHES_VI } from '../lib/constants';
import { createFallbackThienThoi, type SacredQualityProfile } from '../lib/qualityGovernor';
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
import { ROMAN_TWELVE } from './proceduralMaterials';
import { RealmRelics3D } from './RealmRelics3D';
import { SacredAtmosphere } from './SacredAtmosphere';

const SANCTUARY_SCENE_THEME = {
  'son-mai': {
    containerGrad: `linear-gradient(180deg, ${SACRED_COLORS.bgAbyss} 0%, ${SACRED_COLORS.sanctuaryGradBottom} 100%)`,
    bgHex: SACRED_COLORS.bgAbyss,
    fogHex: SACRED_COLORS.bgAbyss,
    fogDensity: 0.052,
    ambientColor: SACRED_COLORS.ambientWarmLight,
    ambientBase: 0.56,
    ambientDim: 0.52,
    keyColor: SACRED_COLORS.oilLampAmber,
    keyBase: 5.2,
    keyDim: 4.8,
    fillColor: SACRED_COLORS.goldFoil,
    fillBase: 3.0,
    fillDim: 3.4,
    rimColor: SACRED_COLORS.moonlitRimLight,
    rimIntensity: 0.88,
    exposureBase: 1.12,
    exposureDim: 1.04,
    exposureCharge: 0.28,
  },
  'hoang-giay': {
    containerGrad: 'linear-gradient(180deg, #F4EAD5 0%, #DFD2B8 100%)',
    bgHex: '#EAE0CA',
    fogHex: '#EAE0CA',
    fogDensity: 0.028,
    ambientColor: '#FFF6E5',
    ambientBase: 0.94,
    ambientDim: 0.88,
    keyColor: '#FFE3B3',
    keyBase: 3.8,
    keyDim: 3.5,
    fillColor: '#F2D28B',
    fillBase: 2.6,
    fillDim: 2.4,
    rimColor: '#DCE6F2',
    rimIntensity: 1.15,
    exposureBase: 1.02,
    exposureDim: 0.96,
    exposureCharge: 0.22,
  },
} as const;

export interface SacredSanctuaryCanvasProps {
  activeRealm: SacredRealm;
  theme?: SacredTheme;
  isChartUnlocked: boolean;
  isReadingFocused: boolean;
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
        style={{
          width: 'min(76vmin, 560px)',
          height: 'min(76vmin, 560px)',
          maxWidth: '92%',
          filter: isLight
            ? 'drop-shadow(0 14px 34px rgba(48, 36, 20, 0.24))'
            : 'drop-shadow(0 18px 48px rgba(0, 0, 0, 0.78))',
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
  theme: SacredTheme;
  isChartUnlocked: boolean;
  isReadingFocused: boolean;
  sealCharge: number;
}

function SanctuaryCameraRig({
  activeRealm,
  theme,
  isChartUnlocked,
  isReadingFocused,
  sealCharge,
}: SanctuaryCameraRigProps) {
  const desiredCamPos = useMemo(() => new THREE.Vector3(0, 3.1, 6.6), []);
  const desiredLookAt = useMemo(() => new THREE.Vector3(0, 0.15, 0), []);
  const currentLookAtRef = useRef(new THREE.Vector3(0, 0.15, 0));
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const keyLightRef = useRef<THREE.PointLight>(null);
  const fillLightRef = useRef<THREE.PointLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const targetBgColor = useMemo(() => new THREE.Color(), []);
  const targetFogColor = useMemo(() => new THREE.Color(), []);
  const targetLightColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ camera, gl, scene, pointer, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const isDesktop = size.width >= 960;
    const palette = SANCTUARY_SCENE_THEME[theme];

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
      scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, palette.fogDensity, lerpRate);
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

    // Keep rich bronze/gold luminescence on the left 3D relic stage while reading
    const targetExposure =
      (isReadingFocused ? palette.exposureDim : palette.exposureBase) +
      sealCharge * palette.exposureCharge;
    gl.toneMappingExposure = THREE.MathUtils.lerp(gl.toneMappingExposure, targetExposure, dt * 4);
  });

  const initialPalette = SANCTUARY_SCENE_THEME[theme];

  return (
    <>
      {/* Warm Sanctuary Oil-Lamp / Daylight Parchment Lighting & Thiên Tỉnh Rim Light */}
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
        distance={18}
        decay={1.45}
      />
      <pointLight
        ref={fillLightRef}
        position={[-3.8, 3.2, 3.2]}
        color={initialPalette.fillColor}
        intensity={isReadingFocused ? initialPalette.fillDim : initialPalette.fillBase}
        distance={18}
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
            scene.background = new THREE.Color(scenePalette.bgHex);
            scene.fog = new THREE.FogExp2(scenePalette.fogHex, scenePalette.fogDensity);

            const dom = gl.domElement;
            const handleLost = (ev: Event) => {
              ev.preventDefault();
              setContextLost(true);
            };
            dom.addEventListener('webglcontextlost', handleLost, { once: true });
          }}
        >
          <SanctuaryCameraRig
            activeRealm={activeRealm}
            theme={theme}
            isChartUnlocked={isChartUnlocked}
            isReadingFocused={isReadingFocused}
            sealCharge={sealCharge}
          />

          <SacredAtmosphere
            quality={quality}
            sealCharge={sealCharge}
            pulseTrigger={pulseTrigger}
            isReadingFocused={isReadingFocused}
            theme={theme}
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

          {sheet && (
            <KimSachPalaceOrbit3D
              activeRealm={activeRealm}
              isChartUnlocked={isChartUnlocked}
              selectedBranch={selectedBranch}
              onSelectBranch={onSelectBranch}
              sheet={sheet}
              enableOrbitPlaques3D={quality.enableOrbitPlaques3D}
            />
          )}

          {bazi && liuyao && rectification && (
            <RealmRelics3D
              activeRealm={activeRealm}
              coinCastTrigger={coinCastTrigger}
              selectedBranch={selectedBranch}
              onSelectBranch={onSelectBranch}
              bazi={bazi}
              liuyao={liuyao}
              rectification={rectification}
            />
          )}
        </Canvas>
      </SanctuaryWebGLErrorBoundary>
    </div>
  );
}
