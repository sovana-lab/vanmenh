import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sacredAudio } from '../lib/sacredAudio';
import { SACRED_COLORS } from '../styles/tokens';
import type { SacredRealm } from '../lib/urlState';
import type { WebPalaceViewModel, WebZiweiSheetViewModel } from '../types/viewModels';
import {
  branchIndexToAngleRad,
  createKimSachBackTexture,
  createKimSachPlaqueTexture,
} from './proceduralMaterials';

export interface KimSachPalaceOrbit3DProps {
  activeRealm: SacredRealm;
  isChartUnlocked: boolean;
  selectedBranch: number;
  onSelectBranch: (branchIndex: number) => void;
  sheet: WebZiweiSheetViewModel;
  enableOrbitPlaques3D: boolean;
}

const AMPHITHEATER_RX = 3.45;
const AMPHITHEATER_RZ = 2.95;

function computeAmphitheaterSlotPosition(
  branchIndex: number,
  isUnlocked: boolean,
  out: THREE.Vector3,
): THREE.Vector3 {
  const a = branchIndexToAngleRad(branchIndex);
  const rx = isUnlocked ? AMPHITHEATER_RX : 4.25;
  const rz = isUnlocked ? AMPHITHEATER_RZ : 3.75;
  const x = Math.sin(a) * rx;
  const z = -Math.cos(a) * rz;
  // Back row rises slightly like an imperial amphitheater so front plaques never occlude back plaques
  const backLift = (1 - Math.cos(a + Math.PI)) * 0.24;
  const y = isUnlocked ? 0.52 + backLift : 0.72 + Math.sin(a * 2) * 0.14;
  return out.set(x, y, z);
}

interface SingleKimSachTabletProps {
  palace: WebPalaceViewModel;
  isChartUnlocked: boolean;
  isSelected: boolean;
  activeRealm: SacredRealm;
  backTexture: THREE.Texture;
  edgeGoldMaterial: THREE.MeshStandardMaterial;
  lockBronzeMaterial: THREE.MeshStandardMaterial;
  cinnabarCrownMaterial: THREE.MeshStandardMaterial;
  onSelectBranch: (branchIndex: number) => void;
}

function SingleKimSachTablet({
  palace,
  isChartUnlocked,
  isSelected,
  activeRealm,
  backTexture,
  edgeGoldMaterial,
  lockBronzeMaterial,
  cinnabarCrownMaterial,
  onSelectBranch,
}: SingleKimSachTabletProps) {
  const groupRef = useRef<THREE.Group>(null);
  const hoveredRef = useRef(false);
  const tempPos = useMemo(() => new THREE.Vector3(), []);
  const lookTarget = useMemo(() => new THREE.Vector3(), []);

  const frontTexture = useMemo(() => createKimSachPlaqueTexture(palace), [palace]);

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

  const isInteractive =
    isChartUnlocked && (activeRealm === 'tu-vi' || activeRealm === 'thien-thoi');

  useFrame(({ clock, camera }, delta) => {
    const grp = groupRef.current;
    if (!grp) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    const showInRealm = activeRealm === 'tu-vi' || activeRealm === 'thien-thoi';
    const targetScaleBase = showInRealm
      ? isSelected && isChartUnlocked
        ? 1.12
        : hoveredRef.current && isInteractive
          ? 1.07
          : 1.0
      : 0.001;

    const nextScale = THREE.MathUtils.lerp(grp.scale.x, targetScaleBase, dt * 6);
    grp.scale.setScalar(nextScale);
    grp.visible = nextScale > 0.02;
    if (!grp.visible) return;

    // Slow mysterious orbital drift before chart is unlocked
    const orbitDrift = isChartUnlocked ? 0 : t * 0.065;
    const a = branchIndexToAngleRad(palace.branchIndex) + orbitDrift;
    const rx = isChartUnlocked ? AMPHITHEATER_RX : 4.25;
    const rz = isChartUnlocked ? AMPHITHEATER_RZ : 3.75;
    const backLift = (1 - Math.cos(a + Math.PI)) * 0.24;
    const hoverLift =
      (hoveredRef.current && isInteractive ? 0.22 : 0) +
      (isSelected && isChartUnlocked ? 0.16 : 0) +
      Math.sin(t * 1.4 + palace.branchIndex * 0.8) * 0.035;

    tempPos.set(
      Math.sin(a) * rx,
      (isChartUnlocked ? 0.52 + backLift : 0.72) + hoverLift,
      -Math.cos(a) * rz,
    );
    grp.position.lerp(tempPos, dt * 6.5);

    if (isChartUnlocked) {
      // Face gently toward a focal point between center and camera so every plaque reads effortlessly
      lookTarget.set(camera.position.x * 0.45, grp.position.y + 0.12, camera.position.z * 0.72 + 2.2);
      grp.lookAt(lookTarget);
      if (hoveredRef.current && isInteractive) {
        grp.rotateX(-0.09);
      }
    } else {
      // Veiled backs face outward/viewer mysteriously before unlock
      lookTarget.set(0, grp.position.y, 0);
      grp.lookAt(lookTarget);
    }

    const desiredEmissive = isSelected
      ? 0.46
      : hoveredRef.current && isInteractive
        ? 0.34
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
      onPointerOver={(e) => {
        if (!isInteractive) return;
        e.stopPropagation();
        hoveredRef.current = true;
        if (typeof document !== 'undefined') {
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        hoveredRef.current = false;
        if (typeof document !== 'undefined') {
          document.body.style.cursor = 'auto';
        }
      }}
      onClick={(e) => {
        if (!isInteractive) return;
        e.stopPropagation();
        sacredAudio.playBellHarmonic(palace.branchIndex);
        onSelectBranch(palace.branchIndex);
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
  selectedBranch: number;
  visible: boolean;
}

function TamPhuongSilkBeams({ selectedBranch, visible }: TamPhuongSilkBeamsProps) {
  const norm = ((Math.trunc(selectedBranch) % 12) + 12) % 12;

  const { tamHopGeoA, tamHopGeoB, xungChieuGeo } = useMemo(() => {
    const pOrigin = computeAmphitheaterSlotPosition(norm, true, new THREE.Vector3());
    const pTamA = computeAmphitheaterSlotPosition((norm + 4) % 12, true, new THREE.Vector3());
    const pTamB = computeAmphitheaterSlotPosition((norm + 8) % 12, true, new THREE.Vector3());
    const pXung = computeAmphitheaterSlotPosition((norm + 6) % 12, true, new THREE.Vector3());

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
  }, [norm]);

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
    return () => {
      goldSilkMaterial.dispose();
      cinnabarSilkMaterial.dispose();
    };
  }, [goldSilkMaterial, cinnabarSilkMaterial]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const targetOp = visible ? 1.0 : 0.0;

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
    <group name="tam-phuong-tu-chinh-beams">
      <mesh geometry={tamHopGeoA} material={goldSilkMaterial} />
      <mesh geometry={tamHopGeoB} material={goldSilkMaterial} />
      <mesh geometry={xungChieuGeo} material={cinnabarSilkMaterial} />
    </group>
  );
}

export function KimSachPalaceOrbit3D({
  activeRealm,
  isChartUnlocked,
  selectedBranch,
  onSelectBranch,
  sheet,
  enableOrbitPlaques3D,
}: KimSachPalaceOrbit3DProps) {
  const backTexture = useMemo(() => createKimSachBackTexture(), []);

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
    return { edgeGoldMaterial, lockBronzeMaterial, cinnabarCrownMaterial };
  }, []);

  useEffect(() => {
    return () => {
      sharedMaterials.edgeGoldMaterial.dispose();
      sharedMaterials.lockBronzeMaterial.dispose();
      sharedMaterials.cinnabarCrownMaterial.dispose();
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto';
      }
    };
  }, [sharedMaterials]);

  if (!enableOrbitPlaques3D) return null;

  const normSelected = ((Math.trunc(selectedBranch) % 12) + 12) % 12;
  const showBeams = isChartUnlocked && activeRealm === 'tu-vi';

  return (
    <group name="kim-sach-palace-orbit-3d">
      {sheet.palacesByBranch.map((palace) => (
        <SingleKimSachTablet
          key={palace.branchIndex}
          palace={palace}
          isChartUnlocked={isChartUnlocked}
          isSelected={palace.branchIndex === normSelected}
          activeRealm={activeRealm}
          backTexture={backTexture}
          edgeGoldMaterial={sharedMaterials.edgeGoldMaterial}
          lockBronzeMaterial={sharedMaterials.lockBronzeMaterial}
          cinnabarCrownMaterial={sharedMaterials.cinnabarCrownMaterial}
          onSelectBranch={onSelectBranch}
        />
      ))}
      <TamPhuongSilkBeams selectedBranch={normSelected} visible={showBeams} />
    </group>
  );
}
