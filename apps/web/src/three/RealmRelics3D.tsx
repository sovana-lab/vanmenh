import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sacredAudio } from '../lib/sacredAudio';
import { isSanctuarySuspended, wakeSanctuaryLoop } from '../lib/stageAnchor';
import { SACRED_COLORS } from '../styles/tokens';
import type { SacredTheme } from '../lib/theme';
import type { SacredRealm } from '../lib/urlState';
import type {
  FiveElementVi,
  WebBaziViewModel,
  WebLiuyaoViewModel,
  WebRectificationViewModel,
} from '../types/viewModels';
import {
  branchIndexToAngleRad,
  createBaziMonolithTexture,
  createCanhHungCoinTexture,
  createLampOrdinalTexture,
  subscribeFontsReady,
} from './proceduralMaterials';

export interface RealmRelics3DProps {
  activeRealm: SacredRealm;
  theme?: SacredTheme;
  coinCastTrigger: number;
  selectedBranch: number;
  onSelectBranch: (branchIndex: number) => void;
  bazi: WebBaziViewModel;
  liuyao: WebLiuyaoViewModel;
  rectification?: WebRectificationViewModel | null;
}

// ============================================================================
// 1. KHẢO GIỜ — 12 Ngọn Đèn Dầu Sinh Thần 3D (Blindness-Preserving!)
// ponytail: 2 shared ShaderMaterial templates + 1 parent useFrame for all 12 lamps
// ============================================================================

const LAMP_FLAME_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  uniform float uVigor;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float sway = sin(uTime * 5.6 + uPhase + uv.y * 4.2) * 0.045 * uv.y * (0.4 + uVigor);
    pos.x += sway;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const LAMP_FLAME_FRAGMENT = /* glsl */ `
  uniform float uVigor;
  uniform vec3 uCore;
  uniform vec3 uMid;
  uniform vec3 uTip;
  varying vec2 vUv;

  void main() {
    if (uVigor <= 0.03) discard;
    vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
    float widthAtY = sin(clamp(p.y, 0.0, 1.0) * 3.14159) * (1.0 - p.y * 0.42);
    float dist = abs(p.x) / max(0.08, widthAtY);
    if (dist > 1.0) discard;

    float body = smoothstep(1.0, 0.15, dist) * smoothstep(0.0, 0.14, p.y) * (1.0 - smoothstep(0.86, 1.0, p.y));
    float hotCore = smoothstep(0.55, 0.0, dist) * (1.0 - smoothstep(0.15, 0.65, p.y));

    vec3 col = mix(uTip, uMid, 1.0 - p.y * 0.78);
    col = mix(col, uCore, hotCore);
    gl_FragColor = vec4(col, body * clamp(0.25 + uVigor * 0.85, 0.0, 1.0));
  }
`;

const LAMP_SMOKE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPhase;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.x += sin(uv.y * 6.0 - uTime * 1.9 + uPhase) * 0.08 * uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const LAMP_SMOKE_FRAGMENT = /* glsl */ `
  uniform float uSmokeStrength;
  varying vec2 vUv;
  void main() {
    if (uSmokeStrength <= 0.02) discard;
    float cx = 1.0 - smoothstep(0.05, 0.48, abs(vUv.x - 0.5));
    float cy = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
    gl_FragColor = vec4(vec3(0.46, 0.39, 0.33), cx * cy * uSmokeStrength * 0.42);
  }
`;

interface LampEntryData {
  index: number;
  x: number;
  z: number;
  probPct: number;
  isTop: boolean;
}

interface KhaoGioLampsGroupProps {
  visible: boolean;
  isBlind: boolean;
  theme?: SacredTheme;
  fontEpoch: number;
  rectification?: WebRectificationViewModel | null;
  onSelectBranch: (branchIndex: number) => void;
}

function KhaoGioLampsContent({
  visible,
  isBlind,
  theme = 'son-mai',
  fontEpoch,
  rectification,
  onSelectBranch,
}: KhaoGioLampsGroupProps) {
  const groupRef = useRef<THREE.Group>(null);
  const flameMeshARefs = useRef<(THREE.Mesh | null)[]>([]);
  const flameMeshBRefs = useRef<(THREE.Mesh | null)[]>([]);

  const lampData: LampEntryData[] = useMemo(() => {
    const radius = 3.1;
    return Array.from({ length: 12 }, (_, idx) => {
      const angle = branchIndexToAngleRad(idx);
      const posterior =
        rectification?.posteriors?.find((p) => p.branchIndex === idx) ??
        rectification?.posteriors?.[idx];
      const probPct = posterior?.probPct ?? 100 / 12;
      const isTop = Boolean(posterior?.isTop) || rectification?.topBranchIndex === idx;
      return {
        index: idx,
        x: Math.sin(angle) * radius,
        z: -Math.cos(angle) * radius,
        probPct,
        isTop,
      };
    });
  }, [rectification]);

  const sharedGeos = useMemo(
    () => ({
      pedestal: new THREE.CylinderGeometry(0.16, 0.25, 0.12, 24),
      stem: new THREE.CylinderGeometry(0.055, 0.085, 0.28, 20),
      bowl: new THREE.CylinderGeometry(0.22, 0.09, 0.11, 28),
      rim: new THREE.TorusGeometry(0.215, 0.016, 10, 32),
      wick: new THREE.CylinderGeometry(0.016, 0.02, 0.06, 8),
      plaque: new THREE.PlaneGeometry(0.42, 0.21),
      flame: new THREE.PlaneGeometry(1, 1, 1, 12),
      smoke: new THREE.PlaneGeometry(0.24, 0.78, 1, 14),
    }),
    [],
  );

  const sharedMats = useMemo(() => {
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: '#2E2319',
      metalness: 0.78,
      roughness: 0.38,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.goldFoil,
      emissive: '#3D2710',
      emissiveIntensity: 0.22,
      metalness: 0.88,
      roughness: 0.24,
    });

    // 2 compiled shader program templates shared across all 12 lamps via cloned uniforms
    const flameTemplate = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: 0 },
        uVigor: { value: 0.5 },
        uCore: { value: new THREE.Color('#FFF4D4') },
        uMid: { value: new THREE.Color(SACRED_COLORS.oilLampAmber) },
        uTip: { value: new THREE.Color(SACRED_COLORS.cinnabarSeal) },
      },
      vertexShader: LAMP_FLAME_VERTEX,
      fragmentShader: LAMP_FLAME_FRAGMENT,
    });
    flameTemplate.customProgramCacheKey = () => 'vanmenh-khao-gio-flame-v1';

    const smokeTemplate = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: 0 },
        uSmokeStrength: { value: 0 },
      },
      vertexShader: LAMP_SMOKE_VERTEX,
      fragmentShader: LAMP_SMOKE_FRAGMENT,
    });
    smokeTemplate.customProgramCacheKey = () => 'vanmenh-khao-gio-smoke-v1';

    const flameMats = Array.from({ length: 12 }, (_, idx) => {
      const m = flameTemplate.clone();
      m.customProgramCacheKey = () => 'vanmenh-khao-gio-flame-v1';
      m.uniforms.uPhase!.value = idx * 1.93;
      return m;
    });

    const smokeMats = Array.from({ length: 12 }, (_, idx) => {
      const m = smokeTemplate.clone();
      m.customProgramCacheKey = () => 'vanmenh-khao-gio-smoke-v1';
      m.uniforms.uPhase!.value = idx * 2.41;
      return m;
    });

    flameTemplate.dispose();
    smokeTemplate.dispose();

    return { bronzeMat, goldTrimMat, flameMats, smokeMats };
  }, []);

  const plaqueMats = useMemo(
    () =>
      lampData.map((d) => {
        const tex = createLampOrdinalTexture(d.index, isBlind, d.isTop);
        return new THREE.MeshStandardMaterial({
          map: tex,
          metalness: 0.5,
          roughness: 0.38,
        });
      }),
    [lampData, isBlind, fontEpoch],
  );

  useEffect(() => {
    const isLight = theme === 'hoang-giay';
    const nextBlending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    for (const mat of sharedMats.flameMats) {
      if (mat.blending !== nextBlending) {
        mat.blending = nextBlending;
        mat.needsUpdate = true;
      }
      (mat.uniforms.uCore!.value as THREE.Color).set(isLight ? '#FFE39E' : '#FFF4D4');
      (mat.uniforms.uMid!.value as THREE.Color).set(
        isLight ? '#D96A1B' : SACRED_COLORS.oilLampAmber,
      );
      (mat.uniforms.uTip!.value as THREE.Color).set(
        isLight ? '#A8241C' : SACRED_COLORS.cinnabarSeal,
      );
    }
  }, [sharedMats, theme]);

  useEffect(() => {
    return () => {
      Object.values(sharedGeos).forEach((g) => g.dispose());
      sharedMats.bronzeMat.dispose();
      sharedMats.goldTrimMat.dispose();
      sharedMats.flameMats.forEach((m) => m.dispose());
      sharedMats.smokeMats.forEach((m) => m.dispose());
    };
  }, [sharedGeos, sharedMats]);

  useEffect(() => {
    return () => {
      plaqueMats.forEach((m) => m.dispose());
    };
  }, [plaqueMats]);

  // Single parent useFrame updating all 12 lamps (zero per-lamp useFrame subscriptions)
  useFrame(({ clock }, delta) => {
    if (isSanctuarySuspended() || !visible) return;
    const grp = groupRef.current;
    if (!grp) return;

    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const nextScale = THREE.MathUtils.lerp(grp.scale.x, 1.0, dt * 6.0);
    grp.scale.setScalar(nextScale);

    for (let i = 0; i < 12; i += 1) {
      const d = lampData[i]!;
      const flameMat = sharedMats.flameMats[i]!;
      const smokeMat = sharedMats.smokeMats[i]!;

      const normalizedVigor = Math.max(0, Math.min(1, d.probPct / 28)) * (d.isTop ? 1.18 : 1.0);
      const clampedVigor = d.probPct < 1.6 ? 0.0 : Math.min(1.15, normalizedVigor);
      const curVigor = THREE.MathUtils.lerp(
        flameMat.uniforms.uVigor!.value as number,
        clampedVigor,
        dt * 6,
      );
      flameMat.uniforms.uTime!.value = t;
      flameMat.uniforms.uVigor!.value = curVigor;

      const flameH = Math.max(0.01, 0.18 + curVigor * 0.68);
      const flameW = Math.max(0.01, 0.14 + curVigor * 0.22);
      const meshA = flameMeshARefs.current[i];
      const meshB = flameMeshBRefs.current[i];
      if (meshA && meshB) {
        meshA.scale.set(flameW, flameH, 1);
        meshA.position.y = 0.42 + flameH * 0.48;
        meshB.scale.set(flameW, flameH, 1);
        meshB.position.y = 0.42 + flameH * 0.48;
      }

      const targetSmoke = d.probPct < 4.5 ? Math.min(1, (4.5 - d.probPct) / 4.0) : 0;
      smokeMat.uniforms.uTime!.value = t;
      smokeMat.uniforms.uSmokeStrength!.value = THREE.MathUtils.lerp(
        smokeMat.uniforms.uSmokeStrength!.value as number,
        targetSmoke,
        dt * 4,
      );
    }
  });

  return (
    <group ref={groupRef} scale={0.05}>
      {lampData.map((d, idx) => (
        <group
          key={d.index}
          position={[d.x, -0.35, d.z]}
          onClick={(e) => {
            e.stopPropagation();
            if (!isBlind) {
              sacredAudio.playWoodblockTap();
              wakeSanctuaryLoop(900);
              onSelectBranch(d.index);
            }
          }}
        >
          <mesh geometry={sharedGeos.pedestal} material={sharedMats.bronzeMat} />
          <mesh position={[0, 0.18, 0]} geometry={sharedGeos.stem} material={sharedMats.bronzeMat} />
          <mesh
            position={[0, 0.35, 0]}
            geometry={sharedGeos.bowl}
            material={d.isTop ? sharedMats.goldTrimMat : sharedMats.bronzeMat}
          />
          <mesh
            position={[0, 0.405, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            geometry={sharedGeos.rim}
            material={sharedMats.goldTrimMat}
          />
          <mesh position={[0, 0.42, 0]} geometry={sharedGeos.wick} material={sharedMats.bronzeMat} />

          <mesh
            position={[0, 0.06, 0.24]}
            rotation={[-0.22, 0, 0]}
            geometry={sharedGeos.plaque}
            material={plaqueMats[idx]}
          />

          <mesh
            ref={(el) => {
              flameMeshARefs.current[idx] = el;
            }}
            position={[0, 0.62, 0]}
            geometry={sharedGeos.flame}
            material={sharedMats.flameMats[idx]}
          />
          <mesh
            ref={(el) => {
              flameMeshBRefs.current[idx] = el;
            }}
            position={[0, 0.62, 0]}
            rotation={[0, Math.PI / 2, 0]}
            geometry={sharedGeos.flame}
            material={sharedMats.flameMats[idx]}
          />

          <mesh
            position={[0, 0.78, 0]}
            geometry={sharedGeos.smoke}
            material={sharedMats.smokeMats[idx]}
          />
        </group>
      ))}
    </group>
  );
}

// ============================================================================
// 2. BÁT TỰ — 4 Cột Đá Thanh Tứ Trụ 3D + 5 Orbiting Elemental Orbs
// ============================================================================

const ELEMENT_ORDER: readonly FiveElementVi[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'];
const ELEMENT_HEX: Record<FiveElementVi, string> = {
  Kim: '#DFD5C0',
  Mộc: '#3E8A63',
  Thủy: '#3B6E9C',
  Hỏa: SACRED_COLORS.cinnabarSeal,
  Thổ: '#C9933B',
};

const STELE_POSITIONS: readonly [number, number, number, number][] = [
  [-2.55, 0.35, -0.32, 0.22],
  [-0.86, 0.42, -0.78, 0.07],
  [0.86, 0.42, -0.78, -0.07],
  [2.55, 0.35, -0.32, -0.22],
];

interface BaziMonolithsContentProps {
  bazi: WebBaziViewModel;
  fontEpoch: number;
}

function BaziMonolithsContent({ bazi, fontEpoch }: BaziMonolithsContentProps) {
  const groupRef = useRef<THREE.Group>(null);
  const orbsGroupRef = useRef<THREE.Group>(null);
  const steleRefs = useRef<(THREE.Group | null)[]>([]);
  const hoveredSteleRef = useRef<number | null>(null);
  const clockSecRef = useRef(0);
  const pulsedSteleRef = useRef<{ idx: number; time: number } | null>(null);

  const steleTextures = useMemo(
    () => bazi.pillars.map((pillar, idx) => createBaziMonolithTexture(pillar, idx === 2)),
    [bazi.pillars, fontEpoch],
  );

  const stoneMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#211D1A',
        metalness: 0.28,
        roughness: 0.72,
      }),
    [],
  );

  const goldTrimMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: SACRED_COLORS.goldFoil,
        metalness: 0.86,
        roughness: 0.26,
      }),
    [],
  );

  const frontMaterials = useMemo(
    () =>
      steleTextures.map(
        (tex, idx) =>
          new THREE.MeshStandardMaterial({
            map: tex,
            emissive: idx === 2 ? new THREE.Color(SACRED_COLORS.goldFoil) : new THREE.Color('#221A10'),
            emissiveMap: tex,
            emissiveIntensity: idx === 2 ? 0.22 : 0.1,
            metalness: 0.32,
            roughness: 0.54,
          }),
      ),
    [steleTextures],
  );

  const orbMaterials = useMemo(
    () =>
      ELEMENT_ORDER.map((el) => {
        const isDM = el === bazi.dayMasterElement;
        const dmStrength = Math.max(0.35, Math.min(1.35, bazi.dayMasterScoreBps / 7500));
        return new THREE.MeshStandardMaterial({
          color: ELEMENT_HEX[el],
          emissive: ELEMENT_HEX[el],
          emissiveIntensity: isDM ? 0.55 * dmStrength : 0.22,
          metalness: 0.55,
          roughness: 0.24,
        });
      }),
    [bazi.dayMasterElement, bazi.dayMasterScoreBps],
  );

  useEffect(() => {
    return () => {
      stoneMat.dispose();
      goldTrimMat.dispose();
      frontMaterials.forEach((m) => m.dispose());
      orbMaterials.forEach((m) => m.dispose());
    };
  }, [stoneMat, goldTrimMat, frontMaterials, orbMaterials]);

  useFrame(({ clock }, delta) => {
    if (isSanctuarySuspended()) return;
    const grp = groupRef.current;
    if (!grp) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    clockSecRef.current = t;

    // Centered cleanly at x = 0 in local space; SacredSanctuaryCanvas setViewOffset handles all viewport framing
    const nextScale = THREE.MathUtils.lerp(grp.scale.x, 0.85, dt * 6.0);
    grp.scale.setScalar(nextScale);

    if (orbsGroupRef.current) {
      orbsGroupRef.current.rotation.y = t * 0.26;
      orbsGroupRef.current.position.y = 1.95 + Math.sin(t * 1.2) * 0.06;
    }

    STELE_POSITIONS.forEach(([, baseY], idx) => {
      const stele = steleRefs.current[idx];
      if (!stele) return;
      const isHovered = hoveredSteleRef.current === idx;
      const pulseAge =
        pulsedSteleRef.current && pulsedSteleRef.current.idx === idx
          ? t - pulsedSteleRef.current.time
          : 99;
      const tapBounce = pulseAge < 0.35 ? Math.sin((pulseAge / 0.35) * Math.PI) * 0.09 : 0;
      const targetY = baseY + (isHovered ? 0.11 : 0) + tapBounce;
      stele.position.y = THREE.MathUtils.lerp(stele.position.y, targetY, dt * 10);

      const mat = frontMaterials[idx];
      if (mat) {
        const baseEmissive = idx === 2 ? 0.22 : 0.1;
        const targetEmissive = isHovered ? baseEmissive + 0.2 : baseEmissive;
        mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissive, dt * 8);
      }
    });
  });

  return (
    <group ref={groupRef} position={[0, -0.55, 0]} scale={0.05}>
      {STELE_POSITIONS.map(([sx, sy, sz, rotY], idx) => {
        const frontMat = frontMaterials[idx] ?? stoneMat;
        const boxMats = [stoneMat, stoneMat, stoneMat, stoneMat, frontMat, stoneMat];
        const isDayPillar = idx === 2;
        return (
          <group
            key={idx}
            ref={(el) => {
              steleRefs.current[idx] = el;
            }}
            position={[sx, sy, sz]}
            rotation={[0, rotY, 0]}
            onPointerOver={(e) => {
              e.stopPropagation();
              hoveredSteleRef.current = idx;
              sacredAudio.playHoverGlint(idx * 2);
              wakeSanctuaryLoop(600);
              if (typeof document !== 'undefined') {
                document.body.style.cursor = 'pointer';
              }
            }}
            onPointerOut={() => {
              if (hoveredSteleRef.current === idx) {
                hoveredSteleRef.current = null;
              }
              if (typeof document !== 'undefined') {
                document.body.style.cursor = 'auto';
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              pulsedSteleRef.current = { idx, time: clockSecRef.current };
              sacredAudio.playWoodblockTap();
              sacredAudio.playBellHarmonic(idx * 3, 0.055);
              wakeSanctuaryLoop(900);
            }}
          >
            {/* Carved Stone Plinth */}
            <mesh position={[0, -1.22, 0]} material={stoneMat}>
              <boxGeometry args={[1.34, 0.18, 0.58]} />
            </mesh>
            <mesh position={[0, -1.09, 0]} material={isDayPillar ? goldTrimMat : stoneMat}>
              <boxGeometry args={[1.18, 0.08, 0.46]} />
            </mesh>

            {/* Stone Stele Shaft */}
            <mesh position={[0, 0.05, 0]} material={boxMats}>
              <boxGeometry args={[1.08, 2.2, 0.34]} />
            </mesh>

            {/* Traditional Stepped Stone Cap */}
            <mesh position={[0, 1.21, 0]} material={goldTrimMat}>
              <boxGeometry args={[1.16, 0.07, 0.42]} />
            </mesh>
            <mesh position={[0, 1.31, 0]} material={stoneMat}>
              <boxGeometry args={[0.96, 0.14, 0.32]} />
            </mesh>
          </group>
        );
      })}

      {/* 5 Orbiting Elemental Orbs (Kim · Mộc · Thủy · Hỏa · Thổ) */}
      <group ref={orbsGroupRef} position={[0, 1.95, -0.45]}>
        {ELEMENT_ORDER.map((el, idx) => {
          const ang = (idx / 5) * Math.PI * 2;
          const isDM = el === bazi.dayMasterElement;
          const orbScale = isDM ? 1.38 : 0.96;
          return (
            <group
              key={el}
              position={[Math.cos(ang) * 2.35, Math.sin(ang * 2) * 0.18, Math.sin(ang) * 1.45]}
              scale={orbScale}
            >
              <mesh material={orbMaterials[idx]}>
                <icosahedronGeometry args={[0.17, 2]} />
              </mesh>
              <mesh rotation={[Math.PI / 3, ang, 0]} material={goldTrimMat}>
                <torusGeometry args={[0.25, 0.012, 10, 40]} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

// ============================================================================
// 3. GIEO QUẺ — Đĩa Sơn Mài, 3 Đồng Xu "Cảnh Hưng Thông Bảo" & 6 Hào Ánh Sáng
// ============================================================================

interface CoinRigidBody {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vrz: number;
  targetTopYang: boolean;
  settled: boolean;
}

const DISH_SURFACE_Y = -0.38;
const DISH_CENTER_Z = 0.28;

interface LiuyaoSanctuaryGroupProps {
  visible: boolean;
  coinCastTrigger: number;
  liuyao: WebLiuyaoViewModel;
  fontEpoch: number;
}

function LiuyaoSanctuaryContent({
  liuyao,
  fontEpoch,
  coinsPhysicsRef,
  revealTimerRef,
}: {
  liuyao: WebLiuyaoViewModel;
  fontEpoch: number;
  coinsPhysicsRef: MutableRefObject<CoinRigidBody[]>;
  revealTimerRef: MutableRefObject<number>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const coinRefs = [
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
    useRef<THREE.Mesh>(null),
  ];
  const lineRowRefs = useRef<(THREE.Group | null)[]>([]);

  const obverseTex = useMemo(() => createCanhHungCoinTexture(true), [fontEpoch]);
  const reverseTex = useMemo(() => createCanhHungCoinTexture(false), []);

  const materials = useMemo(() => {
    const lacquerWell = new THREE.MeshStandardMaterial({
      color: '#130D09',
      metalness: 0.38,
      roughness: 0.18,
    });
    const lacquerRim = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.cinnabarDeep,
      emissive: '#3D0D05',
      emissiveIntensity: 0.25,
      metalness: 0.32,
      roughness: 0.22,
    });
    const coinEdge = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.goldFoil,
      metalness: 0.86,
      roughness: 0.28,
    });
    const coinObverse = new THREE.MeshStandardMaterial({
      map: obverseTex,
      bumpMap: obverseTex,
      bumpScale: 0.02,
      metalness: 0.82,
      roughness: 0.3,
    });
    const coinReverse = new THREE.MeshStandardMaterial({
      map: reverseTex,
      bumpMap: reverseTex,
      bumpScale: 0.02,
      metalness: 0.82,
      roughness: 0.32,
    });
    const staticJadeGoldLine = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.goldFoil,
      emissive: SACRED_COLORS.goldBright,
      emissiveIntensity: 0.34,
      metalness: 0.72,
      roughness: 0.24,
    });
    const movingCinnabarGoldLine = new THREE.MeshStandardMaterial({
      color: SACRED_COLORS.goldBright,
      emissive: SACRED_COLORS.cinnabarSeal,
      emissiveIntensity: 0.82,
      metalness: 0.76,
      roughness: 0.2,
    });
    return {
      lacquerWell,
      lacquerRim,
      coinCylinderMats: [coinEdge, coinObverse, coinReverse],
      staticJadeGoldLine,
      movingCinnabarGoldLine,
    };
  }, [obverseTex, reverseTex]);

  useEffect(() => {
    return () => {
      materials.lacquerWell.dispose();
      materials.lacquerRim.dispose();
      materials.coinCylinderMats.forEach((m) => m.dispose());
      materials.staticJadeGoldLine.dispose();
      materials.movingCinnabarGoldLine.dispose();
    };
  }, [materials]);

  useFrame(({ clock }, delta) => {
    if (isSanctuarySuspended()) return;
    const grp = groupRef.current;
    if (!grp) return;
    const dt = Math.min(delta, 0.045);
    const t = clock.getElapsedTime();

    const nextScale = THREE.MathUtils.lerp(grp.scale.x, 1.0, dt * 6.0);
    grp.scale.setScalar(nextScale);

    revealTimerRef.current = Math.min(1.0, revealTimerRef.current + dt * 0.95);
    lineRowRefs.current.forEach((rowGrp, idx) => {
      if (!rowGrp) return;
      const stagger = THREE.MathUtils.clamp((revealTimerRef.current - idx * 0.1) / 0.38, 0.05, 1.0);
      rowGrp.scale.set(stagger, 1, 1);
    });

    materials.movingCinnabarGoldLine.emissiveIntensity = 0.72 + Math.sin(t * 4.2) * 0.28;

    const gravity = -15.2;
    coinsPhysicsRef.current.forEach((c, idx) => {
      const mesh = coinRefs[idx]?.current;
      if (!mesh) return;

      if (!c.settled) {
        c.vy += gravity * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.z += c.vz * dt;
        c.rx += c.vrx * dt;
        c.rz += c.vrz * dt;

        const dx = c.x;
        const dz = c.z - DISH_CENTER_Z;
        const radial = Math.hypot(dx, dz);
        if (radial > 1.02) {
          const inv = 1.02 / radial;
          c.x = dx * inv;
          c.z = DISH_CENTER_Z + dz * inv;
          c.vx *= -0.45;
          c.vz *= -0.45;
        }

        if (c.y <= DISH_SURFACE_Y) {
          c.y = DISH_SURFACE_Y;
          if (Math.abs(c.vy) > 0.55) {
            const impactIntensity = Math.min(1, Math.abs(c.vy) / 5.8);
            sacredAudio.playCoinBounce(impactIntensity);
            c.vy = -c.vy * 0.45;
            c.vx *= 0.65;
            c.vz *= 0.65;
            c.vrx *= 0.55;
            c.vrz *= 0.52;
          } else {
            c.vy = 0;
            c.vx = 0;
            c.vz = 0;
            c.vrx = 0;
            c.vrz = 0;
            c.rx = c.targetTopYang ? 0 : Math.PI;
            c.rz = 0;
            c.settled = true;
          }
        }
      } else {
        const targetRx = c.targetTopYang ? 0 : Math.PI;
        c.rx = THREE.MathUtils.lerp(c.rx, targetRx, dt * 10);
        c.rz = THREE.MathUtils.lerp(c.rz, 0, dt * 10);
      }

      mesh.position.set(c.x, c.y, c.z);
      mesh.rotation.set(c.rx, c.ry, c.rz);
    });
  });

  const lines = liuyao.linesBottomToTop.slice(0, 6);

  return (
    <group ref={groupRef} position={[0, -0.25, 0]} scale={0.05}>
      {/* Đĩa Sơn Mài (Lacquered Ritual Dish centered in local space) */}
      <group position={[0, -0.44, DISH_CENTER_Z]}>
        <mesh position={[0, 0, 0]} material={materials.lacquerRim}>
          <cylinderGeometry args={[1.56, 1.32, 0.14, 64]} />
        </mesh>
        <mesh position={[0, 0.032, 0]} material={materials.lacquerWell}>
          <cylinderGeometry args={[1.42, 1.28, 0.09, 64]} />
        </mesh>
        <mesh position={[0, 0.078, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.coinCylinderMats[0]}>
          <torusGeometry args={[1.48, 0.022, 14, 72]} />
        </mesh>
      </group>

      {/* 3 Đồng Xu "Cảnh Hưng Thông Bảo" 3D */}
      {[0, 1, 2].map((idx) => (
        <mesh
          key={idx}
          ref={coinRefs[idx]}
          position={[0, DISH_SURFACE_Y, DISH_CENTER_Z]}
          material={materials.coinCylinderMats}
        >
          <cylinderGeometry args={[0.38, 0.38, 0.044, 48]} />
        </mesh>
      ))}

      {/* 6 Hào Ánh Sáng (6 Luminous Yang/Yin Jade-Gold Bars bottom-to-top) */}
      <group position={[0, 0.14, -0.68]}>
        {lines.map((line, idx) => {
          const ly = idx * 0.25;
          const barMat = line.isMoving
            ? materials.movingCinnabarGoldLine
            : materials.staticJadeGoldLine;

          return (
            <group
              key={line.lineNumber}
              ref={(el) => {
                lineRowRefs.current[idx] = el;
              }}
              position={[0, ly, 0]}
            >
              {line.isYang ? (
                <mesh material={barMat}>
                  <boxGeometry args={[2.32, 0.13, 0.13]} />
                </mesh>
              ) : (
                <>
                  <mesh position={[-0.68, 0, 0]} material={barMat}>
                    <boxGeometry args={[0.96, 0.13, 0.13]} />
                  </mesh>
                  <mesh position={[0.68, 0, 0]} material={barMat}>
                    <boxGeometry args={[0.96, 0.13, 0.13]} />
                  </mesh>
                </>
              )}

              {line.isMoving && (
                <mesh position={[1.42, 0, 0]} material={materials.movingCinnabarGoldLine}>
                  <octahedronGeometry args={[0.085, 0]} />
                </mesh>
              )}
            </group>
          );
        })}
      </group>
    </group>
  );
}

function LiuyaoSanctuaryGroup({
  visible,
  coinCastTrigger,
  liuyao,
  fontEpoch,
}: LiuyaoSanctuaryGroupProps) {
  const prevCastTriggerRef = useRef(coinCastTrigger);
  const revealTimerRef = useRef(1.0);
  const coinsPhysicsRef = useRef<CoinRigidBody[]>([
    {
      x: -0.52,
      y: DISH_SURFACE_Y,
      z: 0.14,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0.3,
      rz: 0,
      vrx: 0,
      vrz: 0,
      targetTopYang: true,
      settled: true,
    },
    {
      x: 0.54,
      y: DISH_SURFACE_Y,
      z: 0.1,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: Math.PI,
      ry: -0.5,
      rz: 0,
      vrx: 0,
      vrz: 0,
      targetTopYang: false,
      settled: true,
    },
    {
      x: 0.02,
      y: DISH_SURFACE_Y,
      z: 0.54,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 1.1,
      rz: 0,
      vrx: 0,
      vrz: 0,
      targetTopYang: true,
      settled: true,
    },
  ]);

  // Launch the 3 Cảnh Hưng Thông Bảo coins whenever coinCastTrigger fires & wake demand loop for full bounce
  useEffect(() => {
    if (coinCastTrigger === prevCastTriggerRef.current) return;
    prevCastTriggerRef.current = coinCastTrigger;
    revealTimerRef.current = 0.0;
    wakeSanctuaryLoop(2400);

    const topLine = liuyao.linesBottomToTop[liuyao.linesBottomToTop.length - 1];
    const rawVal = topLine?.rawVal ?? 7;
    const yangCount = rawVal === 9 ? 3 : rawVal === 8 ? 2 : rawVal === 7 ? 1 : 0;

    const scatterOffsets: [number, number][] = [
      [-0.54, 0.12],
      [0.54, 0.1],
      [0.0, 0.54],
    ];

    coinsPhysicsRef.current.forEach((c, idx) => {
      const [tx, tz] = scatterOffsets[idx]!;
      c.x = tx * 0.45;
      c.y = DISH_SURFACE_Y + 0.14 + idx * 0.06;
      c.z = DISH_CENTER_Z + (idx - 1) * 0.14;
      c.vx = (tx - c.x) * 1.45;
      c.vy = 5.4 + idx * 0.55;
      c.vz = (tz - c.z) * 1.45;
      c.vrx = 15.5 + idx * 3.8;
      c.vrz = (idx % 2 === 0 ? 1 : -1) * (9.2 + idx * 2.1);
      c.targetTopYang = idx < yangCount;
      c.settled = false;
    });
  }, [coinCastTrigger, liuyao.linesBottomToTop]);

  return (
    <group name="hero-group-gieo-que" visible={visible}>
      {visible && (
        <LiuyaoSanctuaryContent
          liuyao={liuyao}
          fontEpoch={fontEpoch}
          coinsPhysicsRef={coinsPhysicsRef}
          revealTimerRef={revealTimerRef}
        />
      )}
    </group>
  );
}

// ============================================================================
// MAIN ORCHESTRATOR: RealmRelics3D
// ============================================================================

export function RealmRelics3D({
  activeRealm,
  theme = 'son-mai',
  coinCastTrigger,
  onSelectBranch,
  bazi,
  liuyao,
  rectification,
}: RealmRelics3DProps) {
  const [fontEpoch, setFontEpoch] = useState(0);
  useEffect(() => subscribeFontsReady(() => setFontEpoch((v) => v + 1)), []);

  // Strict Blindness Invariant: NO Địa Chi text while rectification.status === 'IN_PROGRESS'
  const isBlind = !rectification || rectification.status === 'IN_PROGRESS';
  const isKhaoGio = activeRealm === 'khao-gio';
  const isBatTu = activeRealm === 'bat-tu';
  const isGieoQue = activeRealm === 'gieo-que';

  return (
    <group name="realm-relics-3d">
      {/* Khảo Giờ: 12 Ngọn Đèn Dầu Sinh Thần 3D */}
      <group name="hero-group-khao-gio" visible={isKhaoGio}>
        {isKhaoGio && (
          <KhaoGioLampsContent
            visible={isKhaoGio}
            isBlind={isBlind}
            theme={theme}
            fontEpoch={fontEpoch}
            rectification={rectification}
            onSelectBranch={onSelectBranch}
          />
        )}
      </group>

      {/* Bát Tự: 4 Cột Đá Thanh Tứ Trụ 3D */}
      <group name="hero-group-bat-tu" visible={isBatTu}>
        {isBatTu && <BaziMonolithsContent bazi={bazi} fontEpoch={fontEpoch} />}
      </group>

      {/* Gieo Quẻ: Đĩa Sơn Mài, 3 Đồng Xu Cảnh Hưng Thông Bảo & 6 Hào Ánh Sáng */}
      <LiuyaoSanctuaryGroup
        visible={isGieoQue}
        coinCastTrigger={coinCastTrigger}
        liuyao={liuyao}
        fontEpoch={fontEpoch}
      />
    </group>
  );
}
