import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { sacredAudio } from '../lib/sacredAudio';
import { isSanctuarySuspended, wakeSanctuaryLoop } from '../lib/stageAnchor';
import { SACRED_COLORS } from '../styles/tokens';
import type { SacredTheme } from '../lib/theme';
import type { SacredRealm } from '../lib/urlState';
import type { WebPalaceViewModel, WebZiweiSheetViewModel } from '../types/viewModels';
import {
  branchIndexToAngleRad,
  createKimSachBackTexture,
  createKimSachPlaqueTexture,
  subscribeFontsReady,
} from './proceduralMaterials';

export interface KimSachPalaceOrbit3DProps {
  activeRealm: SacredRealm;
  theme?: SacredTheme;
  isChartUnlocked: boolean;
  selectedBranch: number;
  onSelectBranch: (branchIndex: number) => void;
  sheet: WebZiweiSheetViewModel;
  enableOrbitPlaques3D: boolean;
}

const AMPHITHEATER_RX = 3.24;
const AMPHITHEATER_RZ = 2.78;
const SECTOR_RAD = Math.PI / 6;

interface OrbitCarouselState {
  currentOffset: number;
  targetOffset: number;
  velocity: number;
  pointerDown: boolean;
  isDragging: boolean;
  abortedForScroll: boolean;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  lastClientX: number;
  movedPx: number;
  targetEl: HTMLElement | null;
  lastDetentBranch: number;
}

function normalizeBranch(branch: number): number {
  return ((Math.round(branch) % 12) + 12) % 12;
}

/**
 * Orbital offset that brings `branchIndex` sequentially to the front-center spotlight (angle = π).
 * Matches `NgocLuAstrolabe3D` South/Front index alignment (`(branch - 6) * π/6`).
 */
function targetOrbitOffsetForBranch(branchIndex: number): number {
  return (normalizeBranch(branchIndex) - 6) * SECTOR_RAD;
}

function branchFromOrbitOffset(offsetRad: number): number {
  return normalizeBranch(Math.round(offsetRad / SECTOR_RAD) + 6);
}

function shortestAngularDelta(from: number, to: number): number {
  const twoPi = Math.PI * 2;
  let diff = (to - from) % twoPi;
  if (diff > Math.PI) diff -= twoPi;
  if (diff < -Math.PI) diff += twoPi;
  return diff;
}

function computeCanonicalAmphitheaterSlot(
  canonicalAngle: number,
  isFrontSelected: boolean,
  out: THREE.Vector3,
): THREE.Vector3 {
  const zProminence = isFrontSelected ? 0.36 : 0;
  const x = Math.sin(canonicalAngle) * AMPHITHEATER_RX;
  const z = -Math.cos(canonicalAngle) * AMPHITHEATER_RZ + zProminence;
  const backLift = (1 - Math.cos(canonicalAngle + Math.PI)) * 0.24;
  const y = 0.52 + backLift + (isFrontSelected ? 0.22 : 0);
  return out.set(x, y, z);
}

interface SingleKimSachTabletProps {
  palace: WebPalaceViewModel;
  isChartUnlocked: boolean;
  isSelected: boolean;
  activeRealm: SacredRealm;
  fontEpoch: number;
  orbitStateRef: MutableRefObject<OrbitCarouselState>;
  backTexture: THREE.Texture;
  edgeGoldMaterial: THREE.MeshStandardMaterial;
  lockBronzeMaterial: THREE.MeshStandardMaterial;
  cinnabarCrownMaterial: THREE.MeshStandardMaterial;
  onStartOrbitDrag: (e: ThreeEvent<PointerEvent>) => void;
  onMoveOrbitDrag: (e: ThreeEvent<PointerEvent>) => void;
  onEndOrbitDrag: (e: ThreeEvent<PointerEvent>, clickedBranch: number) => void;
}

function SingleKimSachTablet({
  palace,
  isChartUnlocked,
  isSelected,
  activeRealm,
  fontEpoch,
  orbitStateRef,
  backTexture,
  edgeGoldMaterial,
  lockBronzeMaterial,
  cinnabarCrownMaterial,
  onStartOrbitDrag,
  onMoveOrbitDrag,
  onEndOrbitDrag,
}: SingleKimSachTabletProps) {
  const groupRef = useRef<THREE.Group>(null);
  const hoveredRef = useRef(false);
  const pressedRef = useRef(false);
  const tempPos = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  const frontTexture = useMemo(() => createKimSachPlaqueTexture(palace), [palace, fontEpoch]);

  const frontMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: frontTexture,
        emissive: new THREE.Color(SACRED_COLORS.goldFoil),
        emissiveMap: frontTexture,
        emissiveIntensity: 0.16,
        metalness: 0.42,
        roughness: 0.34,
      }),
    [frontTexture],
  );

  const backMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: backTexture,
        metalness: 0.48,
        roughness: 0.38,
      }),
    [backTexture],
  );

  // BoxGeometry 6-face material array: [+x, -x, +y, -y, +z (front), -z (back)]
  const boxMaterials = useMemo(
    () => [
      edgeGoldMaterial,
      edgeGoldMaterial,
      edgeGoldMaterial,
      edgeGoldMaterial,
      frontMaterial,
      backMaterial,
    ],
    [edgeGoldMaterial, frontMaterial, backMaterial],
  );

  useEffect(() => {
    return () => {
      frontMaterial.dispose();
      backMaterial.dispose();
    };
  }, [frontMaterial, backMaterial]);

  const isInteractive = isChartUnlocked && activeRealm === 'tu-vi';

  useFrame(({ clock, camera }, delta) => {
    if (isSanctuarySuspended()) return;
    const grp = groupRef.current;
    if (!grp) return;
    const showInRealm = activeRealm === 'tu-vi';
    if (!showInRealm && !grp.visible) return;

    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    const pressScale = pressedRef.current ? 0.95 : 1.0;
    const targetScaleBase = showInRealm
      ? (isSelected && isChartUnlocked
          ? 1.24
          : hoveredRef.current && isInteractive
            ? 1.1
            : 0.98) * pressScale
      : 0.001;

    const nextScale = THREE.MathUtils.lerp(grp.scale.x, targetScaleBase, dt * 8.5);
    grp.scale.setScalar(nextScale);
    grp.visible = nextScale > 0.02;
    if (!grp.visible) return;

    // Sequential 3D ring rotation when unlocked: brings selectedBranch smoothly to front-center (angle = π)
    const a = isChartUnlocked
      ? branchIndexToAngleRad(palace.branchIndex) - orbitStateRef.current.currentOffset
      : branchIndexToAngleRad(palace.branchIndex) + t * 0.065;

    const rx = isChartUnlocked ? AMPHITHEATER_RX : 3.45;
    const rz = isChartUnlocked ? AMPHITHEATER_RZ : 2.95;
    const backLift = (1 - Math.cos(a + Math.PI)) * 0.24;

    // Front-spotlight prominence smoothly peaks when card approaches angle = π (-cos(a) -> +1)
    const frontFocusWeight = isChartUnlocked ? Math.pow(Math.max(0, -Math.cos(a)), 3) : 0;
    const zProminence = frontFocusWeight * 0.36;
    const hoverLift =
      (hoveredRef.current && isInteractive ? 0.22 : 0) +
      frontFocusWeight * 0.22 +
      Math.sin(t * 1.4 + palace.branchIndex * 0.8) * 0.03;

    tempPos.set(
      Math.sin(a) * rx,
      (isChartUnlocked ? 0.52 + backLift : 0.72) + hoverLift,
      -Math.cos(a) * rz + zProminence,
    );
    grp.position.lerp(tempPos, dt * 11);

    if (isChartUnlocked) {
      lookTarget.set(camera.position.x * 0.45, grp.position.y + 0.1, camera.position.z * 0.72 + 2.2);
      grp.lookAt(lookTarget);
      if (hoveredRef.current && isInteractive) {
        grp.rotateX(-0.085);
      }
    } else {
      lookTarget.set(0, grp.position.y, 0);
      grp.lookAt(lookTarget);
    }

    const desiredEmissive = isSelected
      ? 0.5
      : hoveredRef.current && isInteractive
        ? 0.36
        : 0.16;
    frontMaterial.emissiveIntensity = THREE.MathUtils.lerp(
      frontMaterial.emissiveIntensity,
      desiredEmissive,
      dt * 8,
    );
  });

  const hasLockCollar = palace.tuanTrung || palace.trietLo;

  return (
    <group
      ref={groupRef}
      scale={0.05}
      onPointerOver={(e) => {
        if (!isInteractive) return;
        e.stopPropagation();
        hoveredRef.current = true;
        sacredAudio.playHoverGlint(palace.branchIndex);
        wakeSanctuaryLoop(600);
        if (typeof document !== 'undefined' && !orbitStateRef.current.isDragging) {
          document.body.style.cursor = 'grab';
        }
      }}
      onPointerOut={() => {
        hoveredRef.current = false;
        pressedRef.current = false;
        if (typeof document !== 'undefined' && !orbitStateRef.current.isDragging) {
          document.body.style.cursor = 'auto';
        }
      }}
      onPointerDown={(e) => {
        if (!isInteractive) return;
        pressedRef.current = true;
        onStartOrbitDrag(e);
      }}
      onPointerMove={(e) => {
        if (!isInteractive) return;
        onMoveOrbitDrag(e);
      }}
      onPointerUp={(e) => {
        if (!isInteractive) return;
        pressedRef.current = false;
        onEndOrbitDrag(e, palace.branchIndex);
      }}
      onPointerCancel={(e) => {
        if (!isInteractive) return;
        pressedRef.current = false;
        onEndOrbitDrag(e, palace.branchIndex);
      }}
    >
      {/* Kim Sách Golden-Lacquer Tablet Body */}
      <mesh material={boxMaterials}>
        <boxGeometry args={[0.92, 1.38, 0.045]} />
      </mesh>

      {/* Outer Brushed-Gold Bevel Trim Silhouette */}
      <mesh position={[0, 0.705, 0]} material={edgeGoldMaterial}>
        <boxGeometry args={[0.76, 0.032, 0.062]} />
      </mesh>

      {/* Selected Palace Royal Finial Marker */}
      {isChartUnlocked && isSelected && (
        <mesh position={[0, 0.82, 0]} material={cinnabarCrownMaterial}>
          <octahedronGeometry args={[0.075, 0]} />
        </mesh>
      )}

      {/* Oxidized Bronze Tuần / Triệt Lock Collar */}
      {isChartUnlocked && hasLockCollar && (
        <mesh position={[0, -0.54, 0]} material={lockBronzeMaterial}>
          <boxGeometry args={[0.98, 0.13, 0.068]} />
        </mesh>
      )}
    </group>
  );
}

interface TamPhuongSilkBeamsProps {
  orbitStateRef: MutableRefObject<OrbitCarouselState>;
  visible: boolean;
  theme?: SacredTheme;
}

function TamPhuongSilkBeams({
  orbitStateRef,
  visible,
  theme = 'son-mai',
}: TamPhuongSilkBeamsProps) {
  const beamsGroupRef = useRef<THREE.Group>(null);

  const { tamHopGeoA, tamHopGeoB, xungChieuGeo } = useMemo(() => {
    const pOrigin = computeCanonicalAmphitheaterSlot(Math.PI, true, new THREE.Vector3());
    const pTamA = computeCanonicalAmphitheaterSlot(
      Math.PI + (Math.PI * 2) / 3,
      false,
      new THREE.Vector3(),
    );
    const pTamB = computeCanonicalAmphitheaterSlot(
      Math.PI + (Math.PI * 4) / 3,
      false,
      new THREE.Vector3(),
    );
    const pXung = computeCanonicalAmphitheaterSlot(0, false, new THREE.Vector3());

    const makeArc = (from: THREE.Vector3, to: THREE.Vector3, apexLift: number) => {
      const mid1 = from.clone().lerp(to, 0.33);
      mid1.y += apexLift * 0.85;
      mid1.multiplyScalar(0.84);

      const mid2 = from.clone().lerp(to, 0.67);
      mid2.y += apexLift * 0.85;
      mid2.multiplyScalar(0.84);

      const curve = new THREE.CatmullRomCurve3([from, mid1, mid2, to]);
      return new THREE.TubeGeometry(curve, 52, 0.022, 10, false);
    };

    const makeHighXungArc = (from: THREE.Vector3, to: THREE.Vector3) => {
      const mid = from.clone().lerp(to, 0.5);
      mid.set(0, Math.max(from.y, to.y) + 1.05, 0);
      const curve = new THREE.CatmullRomCurve3([from, mid, to]);
      return new THREE.TubeGeometry(curve, 56, 0.026, 10, false);
    };

    return {
      tamHopGeoA: makeArc(pOrigin, pTamA, 0.62),
      tamHopGeoB: makeArc(pOrigin, pTamB, 0.62),
      xungChieuGeo: makeHighXungArc(pOrigin, pXung),
    };
  }, []);

  const goldSilkMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uBaseColor: { value: new THREE.Color(SACRED_COLORS.goldFoil) },
          uPulseColor: { value: new THREE.Color(SACRED_COLORS.goldBright) },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uOpacity;
          uniform vec3 uBaseColor;
          uniform vec3 uPulseColor;
          varying vec2 vUv;

          void main() {
            float edgeFade = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
            float shimmer = 0.55 + 0.45 * sin(vUv.x * 16.0 - uTime * 3.4);
            float travelingSpark = pow(max(0.0, sin(vUv.x * 6.2831 - uTime * 2.2)), 6.0);
            vec3 col = mix(uBaseColor, uPulseColor, shimmer * 0.6 + travelingSpark * 0.6);
            gl_FragColor = vec4(col, edgeFade * (0.42 + travelingSpark * 0.48) * uOpacity);
          }
        `,
      }),
    [],
  );

  const cinnabarSilkMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uBaseColor: { value: new THREE.Color(SACRED_COLORS.cinnabarSeal) },
          uPulseColor: { value: new THREE.Color(SACRED_COLORS.goldBright) },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uOpacity;
          uniform vec3 uBaseColor;
          uniform vec3 uPulseColor;
          varying vec2 vUv;

          void main() {
            float edgeFade = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
            float wave = 0.5 + 0.5 * sin(vUv.x * 14.0 - uTime * 3.8);
            vec3 col = mix(uBaseColor, uPulseColor, wave * 0.65);
            gl_FragColor = vec4(col, edgeFade * (0.48 + wave * 0.42) * uOpacity);
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      tamHopGeoA.dispose();
      tamHopGeoB.dispose();
      xungChieuGeo.dispose();
    };
  }, [tamHopGeoA, tamHopGeoB, xungChieuGeo]);

  useEffect(() => {
    // ponytail: switch AdditiveBlending -> NormalBlending on Hoàng Giấy so silk arcs stay crisp bronze/vermilion instead of clamping to white
    const isLight = theme === 'hoang-giay';
    const nextBlending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    if (goldSilkMaterial.blending !== nextBlending) {
      goldSilkMaterial.blending = nextBlending;
      goldSilkMaterial.needsUpdate = true;
    }
    if (cinnabarSilkMaterial.blending !== nextBlending) {
      cinnabarSilkMaterial.blending = nextBlending;
      cinnabarSilkMaterial.needsUpdate = true;
    }
    (goldSilkMaterial.uniforms.uBaseColor!.value as THREE.Color).set(
      isLight ? '#8C5D1A' : SACRED_COLORS.goldFoil,
    );
    (goldSilkMaterial.uniforms.uPulseColor!.value as THREE.Color).set(
      isLight ? '#B88122' : SACRED_COLORS.goldBright,
    );
    (cinnabarSilkMaterial.uniforms.uBaseColor!.value as THREE.Color).set(
      isLight ? '#9E2A22' : SACRED_COLORS.cinnabarSeal,
    );
    (cinnabarSilkMaterial.uniforms.uPulseColor!.value as THREE.Color).set(
      isLight ? '#C9442E' : SACRED_COLORS.goldBright,
    );
  }, [goldSilkMaterial, cinnabarSilkMaterial, theme]);

  useEffect(() => {
    return () => {
      goldSilkMaterial.dispose();
      cinnabarSilkMaterial.dispose();
    };
  }, [goldSilkMaterial, cinnabarSilkMaterial]);

  useFrame(({ clock }, delta) => {
    if (isSanctuarySuspended()) return;
    if (!visible && (goldSilkMaterial.uniforms.uOpacity!.value as number) < 0.01) return;

    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const targetOp = visible ? 1.0 : 0.0;

    if (beamsGroupRef.current) {
      const lag = orbitStateRef.current.targetOffset - orbitStateRef.current.currentOffset;
      beamsGroupRef.current.rotation.y = -lag;
    }

    goldSilkMaterial.uniforms.uTime!.value = t;
    cinnabarSilkMaterial.uniforms.uTime!.value = t;
    goldSilkMaterial.uniforms.uOpacity!.value = THREE.MathUtils.lerp(
      goldSilkMaterial.uniforms.uOpacity!.value as number,
      targetOp,
      dt * 6,
    );
    cinnabarSilkMaterial.uniforms.uOpacity!.value = THREE.MathUtils.lerp(
      cinnabarSilkMaterial.uniforms.uOpacity!.value as number,
      targetOp,
      dt * 6,
    );
  });

  if (!visible && (goldSilkMaterial.uniforms.uOpacity!.value as number) < 0.01) {
    return null;
  }

  return (
    <group ref={beamsGroupRef} name="tam-phuong-tu-chinh-beams">
      <mesh geometry={tamHopGeoA} material={goldSilkMaterial} />
      <mesh geometry={tamHopGeoB} material={goldSilkMaterial} />
      <mesh geometry={xungChieuGeo} material={cinnabarSilkMaterial} />
    </group>
  );
}

export function KimSachPalaceOrbit3D({
  activeRealm,
  theme = 'son-mai',
  isChartUnlocked,
  selectedBranch,
  onSelectBranch,
  sheet,
  enableOrbitPlaques3D,
}: KimSachPalaceOrbit3DProps) {
  const normSelected = normalizeBranch(selectedBranch);
  const isTuViActive = activeRealm === 'tu-vi';
  const [fontEpoch, setFontEpoch] = useState(0);
  useEffect(() => subscribeFontsReady(() => setFontEpoch((v) => v + 1)), []);

  const orbitStateRef = useRef<OrbitCarouselState>({
    currentOffset: targetOrbitOffsetForBranch(normSelected),
    targetOffset: targetOrbitOffsetForBranch(normSelected),
    velocity: 0,
    pointerDown: false,
    isDragging: false,
    abortedForScroll: false,
    pointerId: -1,
    startClientX: 0,
    startClientY: 0,
    lastClientX: 0,
    movedPx: 0,
    targetEl: null,
    lastDetentBranch: normSelected,
  });

  useEffect(() => {
    const st = orbitStateRef.current;
    if (!st.isDragging) {
      const desired = targetOrbitOffsetForBranch(normSelected);
      st.targetOffset = st.currentOffset + shortestAngularDelta(st.currentOffset, desired);
      st.lastDetentBranch = normSelected;
      if (isTuViActive) {
        wakeSanctuaryLoop(900);
      }
    }
  }, [normSelected, isTuViActive]);

  useFrame((_, delta) => {
    if (isSanctuarySuspended() || !isTuViActive) return;
    const dt = Math.min(delta, 0.05);
    const st = orbitStateRef.current;
    if (!st.isDragging) {
      const diff = st.targetOffset - st.currentOffset;
      st.velocity = (st.velocity + diff * 38 * dt) * Math.exp(-10 * dt);
      st.currentOffset += st.velocity * dt + diff * Math.min(1, dt * 8.5);
    }
  });

  // Touch-safe gesture arbitration: defer pointer capture until horizontal drag intent is clear
  const handleStartOrbitDrag = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const st = orbitStateRef.current;
    st.pointerDown = true;
    st.isDragging = false;
    st.abortedForScroll = false;
    st.pointerId = e.pointerId;
    st.startClientX = e.nativeEvent.clientX;
    st.startClientY = e.nativeEvent.clientY;
    st.lastClientX = e.nativeEvent.clientX;
    st.movedPx = 0;
    st.velocity = 0;
    st.targetEl = e.nativeEvent.target as HTMLElement | null;
    wakeSanctuaryLoop(900);
  };

  const handleMoveOrbitDrag = (e: ThreeEvent<PointerEvent>) => {
    const st = orbitStateRef.current;
    if ((!st.pointerDown && !st.isDragging) || st.abortedForScroll || e.pointerId !== st.pointerId) {
      return;
    }

    if (!st.isDragging) {
      const totalDx = e.nativeEvent.clientX - st.startClientX;
      const totalDy = e.nativeEvent.clientY - st.startClientY;
      if (Math.abs(totalDy) > 10 && Math.abs(totalDy) >= Math.abs(totalDx)) {
        st.pointerDown = false;
        st.abortedForScroll = true;
        return;
      }
      if (Math.abs(totalDx) > 10 && Math.abs(totalDx) > Math.abs(totalDy) * 1.3) {
        st.isDragging = true;
        st.lastClientX = e.nativeEvent.clientX;
        st.targetEl?.setPointerCapture?.(e.pointerId);
        if (typeof document !== 'undefined') {
          document.body.style.cursor = 'grabbing';
        }
        wakeSanctuaryLoop(900);
      } else {
        return;
      }
    }

    e.stopPropagation();
    wakeSanctuaryLoop(900);

    const dx = e.nativeEvent.clientX - st.lastClientX;
    st.lastClientX = e.nativeEvent.clientX;
    st.movedPx += Math.abs(dx);

    const deltaRad = -dx * 0.008;
    st.currentOffset += deltaRad;
    st.targetOffset = st.currentOffset;
    st.velocity = THREE.MathUtils.lerp(st.velocity, deltaRad * 55, 0.45);

    const liveBranch = branchFromOrbitOffset(st.currentOffset);
    if (liveBranch !== st.lastDetentBranch) {
      st.lastDetentBranch = liveBranch;
      sacredAudio.playBronzeDetent();
    }
  };

  const handleEndOrbitDrag = (e: ThreeEvent<PointerEvent>, clickedBranch: number) => {
    const st = orbitStateRef.current;
    if ((!st.pointerDown && !st.isDragging) || e.pointerId !== st.pointerId) return;
    const wasDragging = st.isDragging;
    const wasPointerDown = st.pointerDown;
    st.pointerDown = false;
    st.isDragging = false;
    st.abortedForScroll = false;

    if (wasDragging) {
      e.stopPropagation();
      try {
        st.targetEl?.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore if capture was already released
      }
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'grab';
      }

      const throwVel = e.type === 'pointercancel' ? 0 : st.velocity;
      const projected = st.currentOffset + throwVel * 0.085;
      const snappedSteps = Math.round(projected / SECTOR_RAD);
      st.targetOffset = snappedSteps * SECTOR_RAD;
      const snappedBranch = normalizeBranch(snappedSteps + 6);
      sacredAudio.playSwipeWhoosh(throwVel >= 0 ? 1 : -1);
      wakeSanctuaryLoop(900);
      onSelectBranch(snappedBranch);
      return;
    }

    if (wasPointerDown && e.type !== 'pointercancel') {
      const totalDist = Math.hypot(
        e.nativeEvent.clientX - st.startClientX,
        e.nativeEvent.clientY - st.startClientY,
      );
      if (totalDist < 10) {
        e.stopPropagation();
        const desired = targetOrbitOffsetForBranch(clickedBranch);
        st.targetOffset = st.currentOffset + shortestAngularDelta(st.currentOffset, desired);
        st.lastDetentBranch = normalizeBranch(clickedBranch);
        sacredAudio.playBellHarmonic(clickedBranch);
        wakeSanctuaryLoop(900);
        onSelectBranch(clickedBranch);
      }
    }
  };

  // Lazy texture creation: only populate the 13 Kim Sách textures when active in Realm IV
  const backTexture = useMemo(
    () => (isTuViActive ? createKimSachBackTexture() : null),
    [isTuViActive, fontEpoch],
  );

  const sharedMaterials = useMemo(() => {
    const edgeGoldMaterial = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.goldFoil,
      emissive: '#3D2B12',
      emissiveIntensity: 0.2,
      metalness: 0.88,
      roughness: 0.25,
    });
    const lockBronzeMaterial = new THREE.MeshStandardMaterial({
      color: '#3B342A',
      emissive: SACRED_COLORS.bronzePatina,
      emissiveIntensity: 0.14,
      metalness: 0.72,
      roughness: 0.44,
    });
    const cinnabarCrownMaterial = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.cinnabarSeal,
      emissive: SACRED_COLORS.goldBright,
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.22,
    });
    const spotlightHaloMaterial = new THREE.MeshBasicMaterial({
      color: SACRED_COLORS.goldBright,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { edgeGoldMaterial, lockBronzeMaterial, cinnabarCrownMaterial, spotlightHaloMaterial };
  }, []);

  useEffect(() => {
    const isLight = theme === 'hoang-giay';
    const mat = sharedMaterials.spotlightHaloMaterial;
    const nextBlending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    if (mat.blending !== nextBlending) {
      mat.blending = nextBlending;
      mat.needsUpdate = true;
    }
    mat.color.set(isLight ? '#9A6D24' : SACRED_COLORS.goldBright);
    mat.opacity = isLight ? 0.36 : 0.42;
  }, [sharedMaterials, theme]);

  useEffect(() => {
    return () => {
      sharedMaterials.edgeGoldMaterial.dispose();
      sharedMaterials.lockBronzeMaterial.dispose();
      sharedMaterials.cinnabarCrownMaterial.dispose();
      sharedMaterials.spotlightHaloMaterial.dispose();
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, [sharedMaterials]);

  if (!enableOrbitPlaques3D) return null;

  const showBeams = isChartUnlocked && isTuViActive;

  return (
    <group name="hero-group-tu-vi" visible={isTuViActive}>
      {isTuViActive && backTexture && (
        <>
          {/* Front-center golden astrolabe pedestal halo for the active Kim Sách tablet */}
          {showBeams && (
            <mesh
              position={[0, 0.05, AMPHITHEATER_RZ + 0.36]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={sharedMaterials.spotlightHaloMaterial}
            >
              <ringGeometry args={[0.52, 0.74, 48]} />
            </mesh>
          )}
          {sheet.palacesByBranch.map((palace) => (
            <SingleKimSachTablet
              key={palace.branchIndex}
              palace={palace}
              isChartUnlocked={isChartUnlocked}
              isSelected={palace.branchIndex === normSelected}
              activeRealm={activeRealm}
              fontEpoch={fontEpoch}
              orbitStateRef={orbitStateRef}
              backTexture={backTexture}
              edgeGoldMaterial={sharedMaterials.edgeGoldMaterial}
              lockBronzeMaterial={sharedMaterials.lockBronzeMaterial}
              cinnabarCrownMaterial={sharedMaterials.cinnabarCrownMaterial}
              onStartOrbitDrag={handleStartOrbitDrag}
              onMoveOrbitDrag={handleMoveOrbitDrag}
              onEndOrbitDrag={handleEndOrbitDrag}
            />
          ))}
          <TamPhuongSilkBeams orbitStateRef={orbitStateRef} visible={showBeams} theme={theme} />
        </>
      )}
    </group>
  );
}
