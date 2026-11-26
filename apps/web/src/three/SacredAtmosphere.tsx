import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SACRED_COLORS } from '../styles/tokens';
import type { SacredQualityProfile } from '../lib/qualityGovernor';
import { isSanctuarySuspended, wakeSanctuaryLoop } from '../lib/stageAnchor';
import type { SacredTheme } from '../lib/theme';
import { createIncenseMistTexture } from './proceduralMaterials';

export interface GoldDustFieldProps {
  count: number;
  sealCharge: number;
  isReadingFocused: boolean;
  theme?: SacredTheme;
}

export function GoldDustField({
  count,
  sealCharge,
  isReadingFocused,
  theme = 'son-mai',
}: GoldDustFieldProps) {
  const chargeSmoothRef = useRef(0);
  const dimSmoothRef = useRef(1);
  const targetCoreColor = useMemo(() => new THREE.Color(), []);
  const targetRimColor = useMemo(() => new THREE.Color(), []);

  const geometry = useMemo(() => {
    const safeCount = Math.max(0, Math.trunc(count));
    const geo = new THREE.BufferGeometry();
    if (safeCount === 0) return geo;

    const positions = new Float32Array(safeCount * 3);
    const seeds = new Float32Array(safeCount * 3);
    const scales = new Float32Array(safeCount);

    // Deterministic LCG PRNG so stardust field is reproducible & silky
    let rng = 0x5f3759df;
    const nextRand = () => {
      rng = (rng * 1664525 + 1013904223) >>> 0;
      return rng / 0xffffffff;
    };

    for (let i = 0; i < safeCount; i += 1) {
      const theta = nextRand() * Math.PI * 2;
      const radius = 0.85 + Math.pow(nextRand(), 0.72) * 8.4;
      const y = (nextRand() - 0.36) * 6.8;

      positions[i * 3] = Math.cos(theta) * radius;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * radius;

      seeds[i * 3] = nextRand() * Math.PI * 2;
      seeds[i * 3 + 1] = 0.35 + nextRand() * 1.15;
      seeds[i * 3 + 2] = nextRand();

      // Cubic size distribution: abundant fine golden dust + rare luminous sparks
      const u = nextRand();
      scales[i] = 0.42 + u * u * u * 3.1;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    return geo;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uSealCharge: { value: 0 },
          uPixelRatio: {
            value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1,
          },
          uDimFactor: { value: 1 },
          uPointer: { value: new THREE.Vector2(0, 0) },
          uColorCore: { value: new THREE.Color(SACRED_COLORS.goldBright) },
          uColorRim: { value: new THREE.Color(SACRED_COLORS.goldFoil) },
          uColorCinnabar: { value: new THREE.Color(SACRED_COLORS.cinnabarSeal) },
        },
        vertexShader: /* glsl */ `
          attribute vec3 aSeed;
          attribute float aScale;

          uniform float uTime;
          uniform float uSealCharge;
          uniform float uPixelRatio;
          uniform vec2 uPointer;

          varying float vAlpha;
          varying float vSpark;
          varying float vCharge;

          void main() {
            float phase = aSeed.x;
            float speed = aSeed.y;
            float t = uTime * 0.28 * speed + phase;

            // Smooth 3D curl-like sinusoidal drift
            vec3 pos = position;
            pos.x += sin(t + pos.y * 0.45) * 0.26 + cos(t * 0.7 + pos.z * 0.3) * 0.14;
            pos.y += sin(t * 0.85 + pos.x * 0.35) * 0.22;
            pos.z += cos(t * 0.92 + pos.x * 0.4) * 0.26;

            // Subtle camera/pointer parallax
            pos.x += uPointer.x * (0.18 + aSeed.z * 0.22);
            pos.y += uPointer.y * (0.12 + aSeed.z * 0.16);

            // Radial vortex attraction toward sacred seal center [0.0, 0.2, 0.0]
            vec3 vortexCenter = vec3(0.0, 0.2, 0.0);
            vec3 rel = pos - vortexCenter;
            float radialDist = length(rel.xz);
            float baseAngle = atan(rel.z, rel.x);
            float swirlAngle = baseAngle + uSealCharge * (3.6 + aSeed.y * 2.8) + uSealCharge * uTime * 2.4;
            float contractedRadius = mix(radialDist, max(0.12, radialDist * 0.14), smoothstep(0.0, 1.0, uSealCharge));

            vec3 vortexPos = vec3(
              cos(swirlAngle) * contractedRadius,
              mix(pos.y, vortexCenter.y + sin(phase + uTime * 3.0) * 0.16, smoothstep(0.0, 1.0, uSealCharge) * 0.88),
              sin(swirlAngle) * contractedRadius
            );
            vec3 finalPos = mix(pos, vortexPos, smoothstep(0.0, 1.0, uSealCharge) * 0.92);

            vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
            gl_Position = projectionMatrix * mvPosition;

            float depthScale = 24.0 / max(1.35, -mvPosition.z);
            gl_PointSize = clamp(aScale * uPixelRatio * depthScale * (1.0 + uSealCharge * 0.55), 1.2, 18.0);

            float twinkle = 0.58 + 0.42 * sin(uTime * (1.4 + speed) + phase * 3.0);
            float distFade = 1.0 - smoothstep(6.2, 10.2, length(finalPos));
            vAlpha = twinkle * distFade;
            vSpark = aSeed.z;
            vCharge = uSealCharge;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uDimFactor;
          uniform vec3 uColorCore;
          uniform vec3 uColorRim;
          uniform vec3 uColorCinnabar;

          varying float vAlpha;
          varying float vSpark;
          varying float vCharge;

          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;

            float halo = smoothstep(0.5, 0.04, d);
            float core = smoothstep(0.22, 0.0, d);

            vec3 goldMix = mix(uColorRim, uColorCore, core);
            vec3 chargedTint = mix(goldMix, mix(uColorCore, uColorCinnabar, 0.35), vCharge * (0.4 + 0.6 * vSpark));

            float alpha = (halo * 0.62 + core * 0.48) * vAlpha * uDimFactor * (0.72 + vCharge * 0.45);
            gl_FragColor = vec4(chargedTint, clamp(alpha, 0.0, 1.0));
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useEffect(() => {
    const desiredBlending = theme === 'hoang-giay' ? THREE.NormalBlending : THREE.AdditiveBlending;
    if (material.blending !== desiredBlending) {
      material.blending = desiredBlending;
      material.needsUpdate = true;
    }
  }, [material, theme]);

  useFrame(({ clock, pointer }, delta) => {
    if (isSanctuarySuspended() || count <= 0) return;
    const dt = Math.min(delta, 0.05);
    const isLight = theme === 'hoang-giay';
    chargeSmoothRef.current = THREE.MathUtils.lerp(chargeSmoothRef.current, sealCharge, dt * 8);
    const targetDim = isLight
      ? (isReadingFocused ? 0.1 : 0.16)
      : (isReadingFocused ? 0.54 : 0.92);
    dimSmoothRef.current = THREE.MathUtils.lerp(dimSmoothRef.current, targetDim, dt * 4);

    targetCoreColor.set(isLight ? '#FFFDF7' : SACRED_COLORS.goldBright);
    targetRimColor.set(isLight ? '#DFC178' : SACRED_COLORS.goldFoil);
    (material.uniforms.uColorCore!.value as THREE.Color).lerp(targetCoreColor, dt * 5);
    (material.uniforms.uColorRim!.value as THREE.Color).lerp(targetRimColor, dt * 5);

    material.uniforms.uTime!.value = clock.getElapsedTime();
    material.uniforms.uSealCharge!.value = chargeSmoothRef.current;
    material.uniforms.uDimFactor!.value = dimSmoothRef.current;
    (material.uniforms.uPointer!.value as THREE.Vector2).lerp(pointer, dt * 4);
  });

  if (count <= 0) return null;

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

export interface IncenseMistVeilProps {
  layerCount: number;
  pointerWorldRef: MutableRefObject<THREE.Vector3>;
  isReadingFocused: boolean;
  theme?: SacredTheme;
}

export function IncenseMistVeil({
  layerCount,
  pointerWorldRef,
  isReadingFocused,
  theme = 'son-mai',
}: IncenseMistVeilProps) {
  const safeLayers = Math.max(0, Math.min(4, Math.trunc(layerCount)));
  const targetWarmColor = useMemo(() => new THREE.Color(), []);
  const targetHighlightColor = useMemo(() => new THREE.Color(), []);

  const mistTex = useMemo(
    () => (safeLayers > 0 ? createIncenseMistTexture() : null),
    [safeLayers],
  );
  const planeGeo = useMemo(
    () => (safeLayers > 0 ? new THREE.PlaneGeometry(14.5, 14.5, 1, 1) : null),
    [safeLayers],
  );

  // ponytail: 2 scrolling UV taps into pre-baked 256x256 tileable mist texture (~95% less ALU than 8-octave fbm)
  const materials = useMemo(() => {
    if (safeLayers <= 0 || !mistTex) return [];
    return Array.from({ length: safeLayers }, (_, idx) => {
      return new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uMistTex: { value: mistTex },
          uTime: { value: 0 },
          uSeedOffset: { value: idx * 3.17 },
          uPointerWorld: { value: new THREE.Vector3(0, 0, 10) },
          uOpacity: { value: 0.2 - idx * 0.028 },
          uSmokeWarm: { value: new THREE.Color('#3A2C20') },
          uSmokeHighlight: { value: new THREE.Color('#6B5334') },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vWorldPos;

          void main() {
            vUv = uv;
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMistTex;
          uniform float uTime;
          uniform float uSeedOffset;
          uniform vec3 uPointerWorld;
          uniform float uOpacity;
          uniform vec3 uSmokeWarm;
          uniform vec3 uSmokeHighlight;

          varying vec2 vUv;
          varying vec3 vWorldPos;

          void main() {
            vec2 centered = vUv - vec2(0.5);
            float radialMask = 1.0 - smoothstep(0.18, 0.49, length(centered));
            if (radialMask <= 0.001) discard;

            vec2 deltaPtr = vWorldPos.xz - uPointerWorld.xz;
            float distPtr = length(deltaPtr);
            float partMask = smoothstep(0.25, 2.35, distPtr);
            vec2 pushOffset = normalize(deltaPtr + vec2(0.0001)) * (1.0 - partMask) * 0.22;

            float t = uTime * 0.022;
            vec2 uv1 = (vUv + pushOffset) * 1.45 + vec2(t + uSeedOffset * 0.13, -t * 0.65);
            float n1 = texture2D(uMistTex, uv1).r;
            vec2 uv2 = (vUv + pushOffset) * 2.15 + vec2(n1 * 0.28 - t * 0.48, t * 0.52 + uSeedOffset * 0.21);
            float n2 = texture2D(uMistTex, uv2).r;

            float mist = n1 * 0.45 + n2 * 0.55;
            float wisp = smoothstep(0.32, 0.78, mist);

            vec3 col = mix(uSmokeWarm, uSmokeHighlight, smoothstep(0.5, 0.85, mist) * 0.45);
            float alpha = wisp * radialMask * (0.35 + 0.65 * partMask) * uOpacity;
            gl_FragColor = vec4(col, alpha);
          }
        `,
      });
    });
  }, [safeLayers, mistTex]);

  useEffect(() => {
    return () => {
      planeGeo?.dispose();
      for (const m of materials) {
        m.dispose();
      }
    };
  }, [planeGeo, materials]);

  useFrame(({ clock }, delta) => {
    if (isSanctuarySuspended() || safeLayers <= 0) return;
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const isLight = theme === 'hoang-giay';
    const targetScale = isReadingFocused ? 0.65 : 1.0;
    targetWarmColor.set(isLight ? '#CBB896' : '#3A2C20');
    targetHighlightColor.set(isLight ? '#F2E7D0' : '#6B5334');

    materials.forEach((mat, idx) => {
      mat.uniforms.uTime!.value = t;
      (mat.uniforms.uPointerWorld!.value as THREE.Vector3).lerp(pointerWorldRef.current, dt * 6);
      (mat.uniforms.uSmokeWarm!.value as THREE.Color).lerp(targetWarmColor, dt * 5);
      (mat.uniforms.uSmokeHighlight!.value as THREE.Color).lerp(targetHighlightColor, dt * 5);
      const baseOp = (isLight ? 0.1 - idx * 0.015 : 0.2 - idx * 0.028) * targetScale;
      mat.uniforms.uOpacity!.value = THREE.MathUtils.lerp(
        mat.uniforms.uOpacity!.value as number,
        baseOp,
        dt * 4,
      );
    });
  });

  if (safeLayers <= 0 || !planeGeo) return null;

  return (
    <group>
      {materials.map((mat, idx) => (
        <mesh
          key={idx}
          geometry={planeGeo}
          material={mat}
          position={[0, -1.05 + idx * 0.22, 0.2]}
          rotation={[-Math.PI / 2 + (idx % 2 === 0 ? 0.04 : -0.04), 0, idx * 0.78]}
          renderOrder={-2 + idx}
        />
      ))}
    </group>
  );
}

export interface CursorOilLampLightProps {
  enabled: boolean;
  sealCharge: number;
  pointerWorldRef: MutableRefObject<THREE.Vector3>;
  theme?: SacredTheme;
}

export function CursorOilLampLight({
  enabled,
  sealCharge,
  pointerWorldRef,
  theme = 'son-mai',
}: CursorOilLampLightProps) {
  const lightRef = useRef<THREE.PointLight>(null);
  const targetVec = useMemo(() => new THREE.Vector3(0, 1.2, 2.5), []);
  const targetColor = useMemo(() => new THREE.Color(), []);
  const isCoarsePointer = useMemo(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)')?.matches ?? false),
    [],
  );
  const active = enabled && !isCoarsePointer;

  useFrame(({ pointer, viewport, clock }, delta) => {
    if (!active || isSanctuarySuspended()) return;
    const dt = Math.min(delta, 0.05);
    const wx = pointer.x * viewport.width * 0.52;
    const wy = pointer.y * viewport.height * 0.42 + 0.95;
    const wz = 2.4 - pointer.y * 0.9;

    pointerWorldRef.current.lerp(targetVec.set(wx, -0.6, -pointer.y * 2.8), dt * 8);

    if (!lightRef.current) return;
    lightRef.current.position.lerp(targetVec.set(wx, wy, wz), dt * 7.5);

    const isLight = theme === 'hoang-giay';
    targetColor.set(isLight ? '#FFE0A8' : SACRED_COLORS.oilLampAmber);
    lightRef.current.color.lerp(targetColor, dt * 5);

    const t = clock.getElapsedTime();
    const candleFlicker = 1.0 + Math.sin(t * 7.1) * 0.045 + Math.sin(t * 13.7) * 0.025;
    const baseIntensity = isLight ? 1.35 + sealCharge * 0.9 : 2.15 + sealCharge * 1.4;
    lightRef.current.intensity = baseIntensity * candleFlicker;
  });

  if (!active) return null;

  return (
    <pointLight
      ref={lightRef}
      position={[0, 1.2, 2.5]}
      color={SACRED_COLORS.oilLampAmber}
      intensity={2.15}
      distance={9.5}
      decay={1.65}
    />
  );
}

export interface ShockwavePulseProps {
  pulseTrigger: number;
  theme?: SacredTheme;
}

export function ShockwavePulse({ pulseTrigger, theme = 'son-mai' }: ShockwavePulseProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const prevTriggerRef = useRef(pulseTrigger);
  const progressRef = useRef(1.2); // > 1 means inactive

  const geometry = useMemo(() => new THREE.PlaneGeometry(2.2, 2.2, 1, 1), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uProgress: { value: 1.0 },
          uGold: { value: new THREE.Color(SACRED_COLORS.goldBright) },
          uCinnabar: { value: new THREE.Color(SACRED_COLORS.cinnabarSeal) },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uProgress;
          uniform vec3 uGold;
          uniform vec3 uCinnabar;
          varying vec2 vUv;

          void main() {
            float r = length(vUv - vec2(0.5)) * 2.0;
            if (r > 1.0) discard;

            float ringWidth = mix(0.18, 0.055, uProgress);
            float ring = smoothstep(1.0 - ringWidth * 2.0, 1.0 - ringWidth * 0.65, r) *
                         (1.0 - smoothstep(1.0 - ringWidth * 0.35, 1.0, r));
            float innerEcho = smoothstep(0.66, 0.72, r) * (1.0 - smoothstep(0.74, 0.8, r)) * 0.45;

            float fade = pow(max(0.0, 1.0 - uProgress), 1.85);
            vec3 col = mix(uCinnabar, uGold, smoothstep(0.75, 0.96, r));
            gl_FragColor = vec4(col, (ring + innerEcho) * fade * 0.92);
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    const isLight = theme === 'hoang-giay';
    const nextBlending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    if (material.blending !== nextBlending) {
      material.blending = nextBlending;
      material.needsUpdate = true;
    }
    (material.uniforms.uGold!.value as THREE.Color).set(
      isLight ? '#9A6D24' : SACRED_COLORS.goldBright,
    );
    (material.uniforms.uCinnabar!.value as THREE.Color).set(
      isLight ? '#A8241C' : SACRED_COLORS.cinnabarSeal,
    );
  }, [material, theme]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useEffect(() => {
    if (pulseTrigger !== prevTriggerRef.current) {
      prevTriggerRef.current = pulseTrigger;
      progressRef.current = 0.0;
      wakeSanctuaryLoop(1250);
    }
  }, [pulseTrigger]);

  useFrame((_, delta) => {
    if (isSanctuarySuspended()) return;
    const mesh = meshRef.current;
    if (!mesh) return;

    if (progressRef.current >= 1.0) {
      if (mesh.visible) mesh.visible = false;
      return;
    }

    mesh.visible = true;
    progressRef.current = Math.min(1.0, progressRef.current + Math.min(delta, 0.05) * 0.92);
    const p = progressRef.current;
    const eased = 1 - Math.pow(1 - p, 3);
    const scale = 0.85 + eased * 6.8;
    mesh.scale.set(scale, scale, 1);
    material.uniforms.uProgress!.value = p;
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      position={[0, 0.04, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      visible={false}
    />
  );
}

export interface SacredAtmosphereProps {
  quality: SacredQualityProfile;
  sealCharge: number;
  pulseTrigger: number;
  isReadingFocused: boolean;
  theme?: SacredTheme;
}

export function SacredAtmosphere({
  quality,
  sealCharge,
  pulseTrigger,
  isReadingFocused,
  theme = 'son-mai',
}: SacredAtmosphereProps) {
  const pointerWorldRef = useRef(new THREE.Vector3(0, -0.6, 4));
  const isCoarsePointer = useMemo(
    () =>
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)')?.matches ?? false),
    [],
  );

  return (
    <group name="sacred-atmosphere">
      <CursorOilLampLight
        enabled={quality.enableDynamicPointLight && !isCoarsePointer}
        sealCharge={sealCharge}
        pointerWorldRef={pointerWorldRef}
        theme={theme}
      />
      <GoldDustField
        count={quality.goldDustCount}
        sealCharge={sealCharge}
        isReadingFocused={isReadingFocused}
        theme={theme}
      />
      {quality.incenseLayerCount > 0 && (
        <IncenseMistVeil
          layerCount={quality.incenseLayerCount}
          pointerWorldRef={pointerWorldRef}
          isReadingFocused={isReadingFocused}
          theme={theme}
        />
      )}
      <ShockwavePulse pulseTrigger={pulseTrigger} theme={theme} />
    </group>
  );
}
