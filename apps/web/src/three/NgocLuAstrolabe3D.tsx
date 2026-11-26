import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { sacredAudio } from '../lib/sacredAudio';
import { isSanctuarySuspended, wakeSanctuaryLoop } from '../lib/stageAnchor';
import { SACRED_COLORS } from '../styles/tokens';
import type { SacredTheme } from '../lib/theme';
import type { SacredRealm } from '../lib/urlState';
import {
  branchIndexToAngleRad,
  createBranchRingTexture,
  createBrushedBronzeBumpTexture,
  createNgocLuSunTexture,
  subscribeFontsReady,
} from './proceduralMaterials';

export interface NgocLuAstrolabe3DProps {
  activeRealm: SacredRealm;
  theme?: SacredTheme;
  isChartUnlocked: boolean;
  sealCharge: number;
  selectedBranch: number;
  shichenBranch: number;
  maskBranches?: boolean;
  onSelectBranch: (branchIndex: number) => void;
  onActivateCalibration?: () => void;
}

const SECTOR_RAD = Math.PI / 6;

function normalizeBranch(branch: number): number {
  return ((Math.round(branch) % 12) + 12) % 12;
}

/**
 * Angle around +Y that brings `branchIndex` to the South/Front active marker (angle = π).
 */
function targetDialRotationForBranch(branchIndex: number): number {
  return (normalizeBranch(branchIndex) - 6) * SECTOR_RAD;
}

function branchFromDialRotation(rotY: number): number {
  return normalizeBranch(Math.round((rotY + Math.PI) / SECTOR_RAD));
}

function shortestAngularDelta(from: number, to: number): number {
  const twoPi = Math.PI * 2;
  let diff = (to - from) % twoPi;
  if (diff > Math.PI) diff -= twoPi;
  if (diff < -Math.PI) diff += twoPi;
  return diff;
}

export function NgocLuAstrolabe3D({
  activeRealm,
  theme = 'son-mai',
  isChartUnlocked,
  sealCharge,
  selectedBranch,
  shichenBranch,
  maskBranches = false,
  onSelectBranch,
  onActivateCalibration,
}: NgocLuAstrolabe3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const dialGroupRef = useRef<THREE.Group>(null);
  const outerArmillaryRef = useRef<THREE.Group>(null);
  const innerArmillaryRef = useRef<THREE.Group>(null);
  const needleGroupRef = useRef<THREE.Group>(null);
  const sealGroupRef = useRef<THREE.Group>(null);
  const sealLightRef = useRef<THREE.PointLight>(null);

  const [fontEpoch, setFontEpoch] = useState(0);
  useEffect(() => subscribeFontsReady(() => setFontEpoch((v) => v + 1)), []);

  // Mechanical rotation & 30° detent physics state (zero React setState in useFrame)
  const dragStateRef = useRef({
    pointerDown: false,
    isDragging: false,
    abortedForScroll: false,
    pointerId: -1,
    startClientX: 0,
    startClientY: 0,
    lastClientX: 0,
    movedPx: 0,
    targetEl: null as HTMLElement | null,
    currentRotY: targetDialRotationForBranch(selectedBranch),
    targetRotY: targetDialRotationForBranch(selectedBranch),
    velocity: 0,
    lastSector: normalizeBranch(selectedBranch),
  });

  const ngocLuTexture = useMemo(() => createNgocLuSunTexture(), []);
  const bronzeBump = useMemo(() => createBrushedBronzeBumpTexture(), []);
  // ponytail: single static ring texture per maskBranches — selectedBranch highlighted via rotating 30° wedge
  const branchRingTexture = useMemo(
    () => createBranchRingTexture(maskBranches),
    [maskBranches, fontEpoch],
  );

  // Shared museum-grade PBR materials (reflective under procedural Sanctuary PMREM dome)
  const materials = useMemo(() => {
    const darkBronze = new THREE.MeshStandardMaterial({
      color: '#4A3824',
      emissive: '#171008',
      emissiveIntensity: 0.18,
      metalness: 0.82,
      roughness: 0.34,
      bumpMap: bronzeBump,
      bumpScale: 0.014,
    });
    const patinaBronze = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.bronzePatina,
      emissive: '#10241E',
      emissiveIntensity: 0.14,
      metalness: 0.62,
      roughness: 0.42,
      bumpMap: bronzeBump,
      bumpScale: 0.012,
    });
    const imperialGold = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.goldFoil,
      emissive: '#4A3312',
      emissiveIntensity: 0.24,
      metalness: 0.9,
      roughness: 0.22,
    });
    const sealGold = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.goldBright,
      emissive: SACRED_COLORS.cinnabarSeal,
      emissiveIntensity: 0.2,
      metalness: 0.92,
      roughness: 0.18,
    });
    const cinnabarLacquer = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.cinnabarSeal,
      emissive: SACRED_COLORS.cinnabarDeep,
      emissiveIntensity: 0.48,
      metalness: 0.28,
      roughness: 0.3,
    });
    const sunDisc = new THREE.MeshStandardMaterial({
      map: ngocLuTexture,
      bumpMap: ngocLuTexture,
      bumpScale: 0.024,
      emissive: '#2B1D0C',
      emissiveIntensity: 0.16,
      metalness: 0.76,
      roughness: 0.28,
    });
    const sectorHighlightFill = new THREE.MeshBasicMaterial({
      color: SACRED_COLORS.cinnabarSeal,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const sectorHighlightRim = new THREE.MeshBasicMaterial({
      color: SACRED_COLORS.goldBright,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    return {
      darkBronze,
      patinaBronze,
      imperialGold,
      sealGold,
      cinnabarLacquer,
      sunDisc,
      sectorHighlightFill,
      sectorHighlightRim,
    };
  }, [ngocLuTexture, bronzeBump]);

  useEffect(() => {
    const isLight = theme === 'hoang-giay';
    const nextBlending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    const { sectorHighlightFill, sectorHighlightRim } = materials;
    if (sectorHighlightFill.blending !== nextBlending) {
      sectorHighlightFill.blending = nextBlending;
      sectorHighlightFill.needsUpdate = true;
    }
    if (sectorHighlightRim.blending !== nextBlending) {
      sectorHighlightRim.blending = nextBlending;
      sectorHighlightRim.needsUpdate = true;
    }
    sectorHighlightFill.color.set(isLight ? '#9E2A22' : SACRED_COLORS.cinnabarSeal);
    sectorHighlightFill.opacity = isLight ? 0.28 : 0.34;
    sectorHighlightRim.color.set(isLight ? '#8C5D1A' : SACRED_COLORS.goldBright);
    sectorHighlightRim.opacity = isLight ? 0.72 : 0.82;
  }, [materials, theme]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, [materials]);

  // Sync external selectedBranch updates smoothly into targetRotY
  useEffect(() => {
    const st = dragStateRef.current;
    if (!st.isDragging) {
      const desired = targetDialRotationForBranch(selectedBranch);
      st.targetRotY = st.currentRotY + shortestAngularDelta(st.currentRotY, desired);
      st.lastSector = normalizeBranch(selectedBranch);
      wakeSanctuaryLoop(900);
    }
  }, [selectedBranch]);

  // Precompute 24 outer gear detent studs around the bronze ring
  const gearStudAngles = useMemo(
    () => Array.from({ length: 24 }, (_, idx) => (idx / 24) * Math.PI * 2),
    [],
  );

  // Touch-safe gesture arbitration: defer pointer capture until horizontal intent is clear
  const handleDialPointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const st = dragStateRef.current;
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

  const handleDialPointerMove = (e: ThreeEvent<PointerEvent>) => {
    const st = dragStateRef.current;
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

    const deltaRad = dx * 0.0075;
    st.currentRotY += deltaRad;
    st.targetRotY = st.currentRotY;
    st.velocity = THREE.MathUtils.lerp(st.velocity, deltaRad * 60, 0.45);

    const currentSector = branchFromDialRotation(st.currentRotY);
    if (currentSector !== st.lastSector) {
      st.lastSector = currentSector;
      sacredAudio.playBronzeDetent();
    }
  };

  const finishDialPointer = (e: ThreeEvent<PointerEvent>) => {
    const st = dragStateRef.current;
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
      const projected = st.currentRotY + throwVel * 0.09;
      const snappedSteps = Math.round((projected + Math.PI) / SECTOR_RAD);
      const snappedRotY = snappedSteps * SECTOR_RAD - Math.PI;
      st.targetRotY = snappedRotY;
      const snappedBranch = normalizeBranch(snappedSteps);
      if (snappedBranch !== st.lastSector) {
        st.lastSector = snappedBranch;
        sacredAudio.playBronzeDetent();
      }
      wakeSanctuaryLoop(900);
      onSelectBranch(snappedBranch);
      return;
    }

    if (wasPointerDown && e.type !== 'pointercancel' && dialGroupRef.current) {
      const totalDist = Math.hypot(
        e.nativeEvent.clientX - st.startClientX,
        e.nativeEvent.clientY - st.startClientY,
      );
      if (totalDist < 10) {
        e.stopPropagation();
        const localPt = dialGroupRef.current.worldToLocal(e.point.clone());
        const clickedAngle = Math.atan2(localPt.x, -localPt.z);
        const clickedBranch = normalizeBranch(Math.round(clickedAngle / SECTOR_RAD));
        const desired = targetDialRotationForBranch(clickedBranch);
        st.targetRotY = st.currentRotY + shortestAngularDelta(st.currentRotY, desired);
        st.lastSector = clickedBranch;
        sacredAudio.playBronzeDetent();
        wakeSanctuaryLoop(900);
        onSelectBranch(clickedBranch);
      }
    }
  };

  useFrame(({ clock }, delta) => {
    if (isSanctuarySuspended()) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const st = dragStateRef.current;

    // 1. Astrolabe scale & vertical stance per realm (centered cleanly at origin; camera setViewOffset handles slot projection)
    if (rootRef.current) {
      const targetScale =
        activeRealm === 'thien-thoi'
          ? 0.95
          : activeRealm === 'tu-vi'
            ? 0.85
            : activeRealm === 'khao-gio'
              ? 0.78
              : activeRealm === 'bat-tu'
                ? 0.52
                : 0.48;
      const targetY =
        activeRealm === 'gieo-que'
          ? -1.25
          : activeRealm === 'bat-tu'
            ? -1.15
            : activeRealm === 'thien-thoi'
              ? 0.0
              : activeRealm === 'khao-gio'
                ? -0.18
                : -0.12;

      const nextScale = THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, dt * 4.5);
      rootRef.current.scale.setScalar(nextScale);
      rootRef.current.position.y = THREE.MathUtils.lerp(rootRef.current.position.y, targetY, dt * 4.5);
    }

    // 2. Spring-damped 30° mechanical dial ring rotation
    if (!st.isDragging) {
      const diff = st.targetRotY - st.currentRotY;
      st.velocity = (st.velocity + diff * 42 * dt) * Math.exp(-10.5 * dt);
      st.currentRotY += st.velocity * dt + diff * Math.min(1, dt * 9);

      const liveSector = branchFromDialRotation(st.currentRotY);
      if (liveSector !== st.lastSector) {
        st.lastSector = liveSector;
        sacredAudio.playBronzeDetent();
      }
    }
    if (dialGroupRef.current) {
      dialGroupRef.current.rotation.y = st.currentRotY;
    }

    // 3. Precessing Hỗn Thiên Nghi armillary meridian rings
    const armillaryTiltFactor = activeRealm === 'tu-vi' ? 0.32 : 1.0;
    if (outerArmillaryRef.current) {
      outerArmillaryRef.current.rotation.x = THREE.MathUtils.lerp(
        outerArmillaryRef.current.rotation.x,
        0.41 * armillaryTiltFactor,
        dt * 3,
      );
      outerArmillaryRef.current.rotation.z = THREE.MathUtils.lerp(
        outerArmillaryRef.current.rotation.z,
        -0.22 * armillaryTiltFactor,
        dt * 3,
      );
      outerArmillaryRef.current.rotation.y = t * 0.08 + sealCharge * 0.9;
    }
    if (innerArmillaryRef.current) {
      innerArmillaryRef.current.rotation.x = THREE.MathUtils.lerp(
        innerArmillaryRef.current.rotation.x,
        -0.31 * armillaryTiltFactor,
        dt * 3,
      );
      innerArmillaryRef.current.rotation.y = -t * 0.11 - sealCharge * 1.25;
    }

    // 4. True Solar Time Azimuth Needle pointing to shichenBranch * 30°
    if (needleGroupRef.current) {
      const desiredNeedleRotY = -branchIndexToAngleRad(shichenBranch);
      const deltaRot = shortestAngularDelta(needleGroupRef.current.rotation.y, desiredNeedleRotY);
      needleGroupRef.current.rotation.y += deltaRot * Math.min(1, dt * 6.5);
    }

    // 5. Ấn Vàng "Sắc Mệnh Chi Bảo" — materializes & descends on sealCharge
    if (sealGroupRef.current) {
      const showSeal = sealCharge > 0.015;
      const targetSealScale = showSeal ? 0.55 + sealCharge * 0.52 : 0.001;
      const curScale = THREE.MathUtils.lerp(sealGroupRef.current.scale.x, targetSealScale, dt * 8);
      sealGroupRef.current.scale.setScalar(curScale);
      sealGroupRef.current.visible = curScale > 0.02;

      const sealY = THREE.MathUtils.lerp(1.12, 0.24, Math.pow(sealCharge, 1.35));
      sealGroupRef.current.position.y = sealY;
      sealGroupRef.current.rotation.y = t * (0.45 + sealCharge * 2.6);

      materials.sealGold.emissiveIntensity = 0.22 + sealCharge * 1.25;
      materials.cinnabarLacquer.emissiveIntensity = 0.48 + sealCharge * 1.65;
      materials.sunDisc.emissiveIntensity = (isChartUnlocked ? 0.24 : 0.16) + sealCharge * 0.25;
    }

    if (sealLightRef.current) {
      sealLightRef.current.intensity = 0.55 + sealCharge * 3.9;
    }
  });

  const highlightWedgeRotY = -branchIndexToAngleRad(selectedBranch);

  return (
    <group ref={rootRef} position={[0, 0, 0]} name="hero-group-thien-thoi">
      {/* Stepped Oxidized Bronze Sanctuary Base */}
      <mesh position={[0, -0.11, 0]} material={materials.darkBronze}>
        <cylinderGeometry args={[2.32, 2.48, 0.14, 72]} />
      </mesh>
      <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.patinaBronze}>
        <torusGeometry args={[2.34, 0.032, 16, 96]} />
      </mesh>

      {/* Fixed Front-South Vermilion Index Pointer ("Chuẩn Đích Châm") */}
      <mesh
        position={[0, 0.12, 2.26]}
        rotation={[-Math.PI / 2, 0, Math.PI]}
        material={materials.cinnabarLacquer}
      >
        <coneGeometry args={[0.085, 0.2, 4]} />
      </mesh>

      {/* Interactive Rotatable 12-Branch Bronze Dial Ring */}
      <group
        ref={dialGroupRef}
        onPointerDown={handleDialPointerDown}
        onPointerMove={handleDialPointerMove}
        onPointerUp={finishDialPointer}
        onPointerCancel={finishDialPointer}
        onPointerOver={() => {
          if (typeof document !== 'undefined' && !dragStateRef.current.isDragging) {
            document.body.style.cursor = 'grab';
          }
        }}
        onPointerOut={() => {
          if (typeof document !== 'undefined' && !dragStateRef.current.isDragging) {
            document.body.style.cursor = 'auto';
          }
        }}
      >
        {/* Beveled bronze ring body */}
        <mesh position={[0, 0.01, 0]} material={materials.darkBronze}>
          <cylinderGeometry args={[2.18, 2.24, 0.11, 72]} />
        </mesh>

        {/* Outer & inner brushed-gold bevel rims */}
        <mesh position={[0, 0.068, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.imperialGold}>
          <torusGeometry args={[2.16, 0.022, 16, 96]} />
        </mesh>
        <mesh position={[0, 0.068, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.imperialGold}>
          <torusGeometry args={[1.35, 0.02, 16, 96]} />
        </mesh>

        {/* 12-Branch Inscribed Static Top Ring Face */}
        <mesh position={[0, 0.069, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.34, 2.16, 96, 2]} />
          <meshStandardMaterial
            map={branchRingTexture}
            transparent
            metalness={0.62}
            roughness={0.36}
          />
        </mesh>

        {/* Dynamic Rotating 30° Sector Highlight Arc (replaces 12x 1024px baked ring textures) */}
        <group position={[0, 0.072, 0]} rotation={[0, highlightWedgeRotY, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={materials.sectorHighlightFill}>
            <ringGeometry args={[1.36, 2.14, 16, 1, Math.PI / 2 - Math.PI / 12, Math.PI / 6]} />
          </mesh>
          <mesh
            position={[0, 0.001, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={materials.sectorHighlightRim}
          >
            <ringGeometry args={[2.08, 2.15, 16, 1, Math.PI / 2 - Math.PI / 12, Math.PI / 6]} />
          </mesh>
        </group>

        {/* 24 Mechanical Gear Detent Studs around outer perimeter */}
        {gearStudAngles.map((ang, idx) => (
          <mesh
            key={idx}
            position={[Math.sin(ang) * 2.22, 0.02, -Math.cos(ang) * 2.22]}
            rotation={[0, -ang, 0]}
            material={idx % 2 === 0 ? materials.imperialGold : materials.patinaBronze}
          >
            <boxGeometry args={[idx % 2 === 0 ? 0.065 : 0.038, 0.065, 0.085]} />
          </mesh>
        ))}
      </group>

      {/* Central Ngọc Lũ Bronze Drum Tympanum Medallion */}
      <group
        position={[0, 0.045, 0]}
        onClick={(e) => {
          if (onActivateCalibration) {
            e.stopPropagation();
            sacredAudio.playWoodblockTap();
            wakeSanctuaryLoop(900);
            onActivateCalibration();
          }
        }}
      >
        <mesh position={[0, 0, 0]} material={materials.darkBronze}>
          <cylinderGeometry args={[1.32, 1.35, 0.12, 72]} />
        </mesh>
        <mesh position={[0, 0.062, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.sunDisc}>
          <circleGeometry args={[1.31, 72]} />
        </mesh>
        <mesh position={[0, 0.064, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.imperialGold}>
          <torusGeometry args={[1.31, 0.024, 16, 96]} />
        </mesh>
      </group>

      {/* True Solar Time Azimuth Needle ("Kim Chân Thái Dương") */}
      <group ref={needleGroupRef} position={[0, 0.145, 0]}>
        {/* Forward pointer toward North (-Z) at rotY = 0 */}
        <mesh position={[0, 0, -0.68]} rotation={[-Math.PI / 2, 0, 0]} material={materials.cinnabarLacquer}>
          <coneGeometry args={[0.048, 1.16, 4]} />
        </mesh>
        {/* Counterweight tail */}
        <mesh position={[0, 0, 0.34]} rotation={[Math.PI / 2, 0, 0]} material={materials.imperialGold}>
          <coneGeometry args={[0.038, 0.56, 4]} />
        </mesh>
        {/* Central gnomon boss */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={materials.imperialGold}>
          <torusGeometry args={[0.11, 0.024, 14, 42]} />
        </mesh>
      </group>

      {/* Outer Perimeter Armillary Meridian Rings ("Vòng Hỗn Thiên Xích Đạo & Hoàng Đạo") */}
      <group ref={outerArmillaryRef} position={[0, 0.04, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.imperialGold}>
          <torusGeometry args={[2.56, 0.024, 18, 112]} />
        </mesh>
        <mesh position={[2.56, 0, 0]} material={materials.imperialGold}>
          <octahedronGeometry args={[0.068, 0]} />
        </mesh>
        <mesh position={[-2.56, 0, 0]} material={materials.imperialGold}>
          <octahedronGeometry args={[0.068, 0]} />
        </mesh>
      </group>

      <group ref={innerArmillaryRef} position={[0, 0.04, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.patinaBronze}>
          <torusGeometry args={[2.41, 0.018, 16, 96]} />
        </mesh>
      </group>

      {/* Ấn Vàng "Sắc Mệnh Chi Bảo" Floating Imperial Seal */}
      <group
        ref={sealGroupRef}
        position={[0, 0.92, 0]}
        scale={0.001}
        visible={false}
        onClick={(e) => {
          if (onActivateCalibration) {
            e.stopPropagation();
            sacredAudio.playWoodblockTap();
            wakeSanctuaryLoop(900);
            onActivateCalibration();
          }
        }}
        onPointerOver={() => {
          if (onActivateCalibration && typeof document !== 'undefined') {
            document.body.style.cursor = 'pointer';
          }
        }}
        onPointerOut={() => {
          if (typeof document !== 'undefined' && !dragStateRef.current.isDragging) {
            document.body.style.cursor = 'auto';
          }
        }}
      >
        {/* Glowing Cinnabar Stamp Base Pad */}
        <mesh position={[0, -0.105, 0]} material={materials.cinnabarLacquer}>
          <boxGeometry args={[0.56, 0.04, 0.56]} />
        </mesh>
        {/* Main Square Imperial Gold Seal Block */}
        <mesh position={[0, 0, 0]} material={materials.sealGold}>
          <boxGeometry args={[0.54, 0.18, 0.54]} />
        </mesh>
        {/* Upper Stepped Shoulder */}
        <mesh position={[0, 0.115, 0]} material={materials.imperialGold}>
          <boxGeometry args={[0.4, 0.065, 0.4]} />
        </mesh>
        {/* Stylized Arched Royal Dragon Knob ("Quai Rồng Triều Nguyễn") */}
        <mesh position={[0, 0.21, 0]} rotation={[0, Math.PI / 4, 0]} material={materials.sealGold}>
          <torusGeometry args={[0.13, 0.038, 14, 32, Math.PI]} />
        </mesh>
        <mesh position={[0.09, 0.31, 0.09]} material={materials.imperialGold}>
          <octahedronGeometry args={[0.055, 0]} />
        </mesh>

        <pointLight
          ref={sealLightRef}
          position={[0, -0.18, 0]}
          color={SACRED_COLORS.cinnabarSeal}
          intensity={0.45}
          distance={3.6}
          decay={1.8}
        />
      </group>
    </group>
  );
}
