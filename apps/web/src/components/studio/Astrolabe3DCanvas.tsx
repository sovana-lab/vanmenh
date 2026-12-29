import {
  AdditiveBlending,
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NormalBlending,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  RingGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  WebGLRenderer,
  type Blending,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { useEffect, useRef } from 'react';
import { BRANCHES_VI } from '../../lib/constants';
import type { SacredQualityProfile } from '../../lib/qualityGovernor';
import { setSanctuarySuspendReason, updateSanctuaryDiag } from '../../lib/stageAnchor';
import { normalizeSacredTheme, subscribeSacredTheme, type SacredTheme } from '../../lib/theme';

/**
 * Lazy WebGL armillary ("Hồn Thiên Nghi") scene. Bare `three` only — loaded through a
 * dynamic import from Astrolabe3DStage so the `three-vendor` chunk never touches the
 * entry bundle or the modulepreload list.
 */

export interface Astrolabe3DCanvasProps {
  profile: SacredQualityProfile;
  onReady?: () => void;
  onContextLost?: () => void;
}

interface Palette {
  brass: string;
  brassEmissive: string;
  brassEmissiveIntensity: number;
  metalness: number;
  roughness: number;
  glyphInk: string;
  glyphBand: string;
  glyphRim: string;
  seal: string;
  sealInk: string;
  halo: string;
  haloOpacity: number;
  haloBlending: Blending;
  dust: string;
  dustOpacity: number;
  dustBlending: Blending;
  ambient: string;
  ambientIntensity: number;
  key: string;
  keyIntensity: number;
  rim: string;
  rimIntensity: number;
}

const PALETTES: Record<SacredTheme, Palette> = {
  'son-mai': {
    brass: '#D8B365',
    brassEmissive: '#3A2408',
    brassEmissiveIntensity: 0.22,
    metalness: 0.86,
    roughness: 0.28,
    glyphInk: '#F0CF85',
    glyphBand: 'rgba(26, 20, 16, 0.86)',
    glyphRim: 'rgba(216, 179, 101, 0.55)',
    seal: '#C83219',
    sealInk: '#FFFBF4',
    halo: '#E89F42',
    haloOpacity: 0.5,
    haloBlending: AdditiveBlending,
    dust: '#F0CF85',
    dustOpacity: 0.62,
    dustBlending: AdditiveBlending,
    ambient: '#F5E3C3',
    ambientIntensity: 0.55,
    key: '#E89F42',
    keyIntensity: 2.2,
    rim: '#7D92AB',
    rimIntensity: 0.65,
  },
  'hoang-giay': {
    brass: '#8C621F',
    brassEmissive: '#2A1904',
    brassEmissiveIntensity: 0.06,
    metalness: 0.62,
    roughness: 0.38,
    glyphInk: '#4A3418',
    glyphBand: 'rgba(247, 239, 224, 0.92)',
    glyphRim: 'rgba(140, 98, 31, 0.55)',
    seal: '#A82616',
    sealInk: '#FFFBF4',
    halo: '#8C621F',
    haloOpacity: 0.28,
    haloBlending: NormalBlending,
    dust: '#704500',
    dustOpacity: 0.38,
    dustBlending: NormalBlending,
    ambient: '#FBF5E9',
    ambientIntensity: 0.95,
    key: '#FFF5E1',
    keyIntensity: 1.8,
    rim: '#D4C2A3',
    rimIntensity: 0.55,
  },
};

const GLYPH_INNER = 1.22;
const GLYPH_OUTER = 1.52;
const ECLIPTIC_TILT = 0.409; // 23.44°
const MAX_PARALLAX = 0.18;

function readTheme(): SacredTheme {
  if (typeof document === 'undefined') return 'son-mai';
  const root = document.documentElement;
  return normalizeSacredTheme(root.getAttribute('data-theme') ?? root.getAttribute('data-scroll-theme'));
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext('2d')];
}

function paintGlyphRing(canvas: HTMLCanvasElement, p: Palette): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const size = canvas.width;
  const c = size / 2;
  const rOut = c - 2;
  const rIn = rOut * (GLYPH_INNER / GLYPH_OUTER);
  const mid = (rIn + rOut) / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(c, c, rOut, 0, Math.PI * 2);
  ctx.arc(c, c, rIn, 0, Math.PI * 2, true);
  ctx.fillStyle = p.glyphBand;
  ctx.fill('evenodd');

  ctx.strokeStyle = p.glyphRim;
  ctx.lineWidth = Math.max(2, size * 0.005);
  for (const r of [rOut - size * 0.006, rIn + size * 0.006]) {
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(c, c);
  ctx.lineWidth = Math.max(1.5, size * 0.003);
  for (let i = 0; i < 12; i += 1) {
    ctx.save();
    ctx.rotate((i + 0.5) * (Math.PI / 6));
    ctx.beginPath();
    ctx.moveTo(0, -rIn - size * 0.01);
    ctx.lineTo(0, -rOut + size * 0.01);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = p.glyphInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round((rOut - rIn) * 0.46)}px "Newsreader", "Be Vietnam Pro", Georgia, serif`;
  BRANCHES_VI.forEach((branch, i) => {
    ctx.save();
    ctx.rotate(i * (Math.PI / 6));
    ctx.fillText(branch, 0, -mid);
    ctx.restore();
  });
  ctx.restore();
}

function paintSeal(canvas: HTMLCanvasElement, p: Palette): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const size = canvas.width;
  const c = size / 2;
  ctx.clearRect(0, 0, size, size);
  ctx.beginPath();
  ctx.arc(c, c, c - 4, 0, Math.PI * 2);
  ctx.fillStyle = p.seal;
  ctx.fill();
  ctx.lineWidth = size * 0.035;
  ctx.strokeStyle = p.glyphRim;
  ctx.stroke();
  ctx.strokeStyle = p.sealInk;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = size * 0.012;
  ctx.beginPath();
  ctx.arc(c, c, c * 0.8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.sealInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(size * 0.56)}px "LXGW WenKai TC", "Chiron Sung HK", "Noto Serif CJK TC", serif`;
  ctx.fillText('修', c, c + size * 0.03);
}

function paintSoftDot(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const s = canvas.width;
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.clearRect(0, 0, s, s);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
}

function disposeScene(scene: Scene): void {
  const textures = new Set<Texture>();
  const materials = new Set<Material>();
  scene.traverse((obj: Object3D) => {
    const mesh = obj as Mesh;
    mesh.geometry?.dispose();
    const mat = mesh.material as Material | Material[] | undefined;
    if (!mat) return;
    for (const m of Array.isArray(mat) ? mat : [mat]) {
      materials.add(m);
      const map = (m as MeshBasicMaterial).map;
      if (map) textures.add(map);
    }
  });
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
  scene.clear();
}

export function Astrolabe3DCanvas({ profile, onReady, onContextLost }: Astrolabe3DCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const cbRef = useRef({ onReady, onContextLost });
  cbRef.current = { onReady, onContextLost };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        antialias: profile.enableAntialias,
        alpha: true,
        powerPreference: profile.tier === 'mobile-lite' ? 'low-power' : 'high-performance',
      });
    } catch {
      cbRef.current.onContextLost?.();
      return;
    }

    let disposed = false;
    const lite = profile.tier === 'mobile-lite';
    const ultra = profile.tier === 'ultra';
    const torusRadial = ultra ? 20 : lite ? 8 : 14;
    const torusTubular = ultra ? 96 : lite ? 40 : 64;
    const ringSegs = ultra ? 72 : lite ? 32 : 48;
    const circleSegs = ultra ? 64 : lite ? 24 : 48;
    renderer.setPixelRatio(
      Math.min(Math.max(window.devicePixelRatio || 1, profile.dpr[0]), profile.dpr[1]),
    );
    renderer.setClearColor(0x000000, 0);
    const canvasEl = renderer.domElement;
    canvasEl.className = 'vm-astro-canvas';
    host.appendChild(canvasEl);

    const scene = new Scene();
    const camera = new PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 7.4);

    let currentPalette = PALETTES[readTheme()];
    const brass = new MeshStandardMaterial({
      color: currentPalette.brass,
      metalness: currentPalette.metalness,
      roughness: currentPalette.roughness,
      emissive: currentPalette.brassEmissive,
      emissiveIntensity: currentPalette.brassEmissiveIntensity,
    });

    const root = new Group();
    scene.add(root);

    const makeRing = (radius: number, tube: number) => {
      const pivot = new Group();
      pivot.add(new Mesh(new TorusGeometry(radius, tube, torusRadial, torusTubular), brass));
      root.add(pivot);
      return pivot;
    };
    const meridian = makeRing(2.18, 0.03);
    const ecliptic = makeRing(1.98, 0.036);
    const equatorial = makeRing(1.58, 0.024);

    const studGeo = new SphereGeometry(0.075, lite ? 8 : 14, lite ? 6 : 10);
    for (let i = 0; i < 4; i += 1) {
      const stud = new Mesh(studGeo, brass);
      const a = (i * Math.PI) / 2;
      stud.position.set(Math.cos(a) * 1.98, Math.sin(a) * 1.98, 0);
      ecliptic.add(stud);
    }

    const glyphSize = lite ? 512 : 1024;
    const [glyphCanvas] = makeCanvas(glyphSize);
    paintGlyphRing(glyphCanvas, currentPalette);
    const glyphTex = new CanvasTexture(glyphCanvas);
    const [sealCanvas] = makeCanvas(256);
    paintSeal(sealCanvas, currentPalette);
    const sealTex = new CanvasTexture(sealCanvas);
    const [dotCanvas] = makeCanvas(64);
    paintSoftDot(dotCanvas);
    const dotTex = new CanvasTexture(dotCanvas);
    const [haloCanvas] = makeCanvas(128);
    paintSoftDot(haloCanvas);
    const haloTex = new CanvasTexture(haloCanvas);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    for (const tex of [glyphTex, sealTex, dotTex, haloTex]) {
      tex.colorSpace = SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = LinearMipmapLinearFilter;
      tex.anisotropy = lite ? 1 : Math.min(4, maxAniso);
    }

    const glyphMat = new MeshBasicMaterial({
      map: glyphTex,
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
    });
    const glyphRing = new Mesh(new RingGeometry(GLYPH_INNER, GLYPH_OUTER, ringSegs, 1), glyphMat);
    root.add(glyphRing);

    const core = new Group();
    root.add(core);
    const haloMat = new MeshBasicMaterial({
      map: haloTex,
      color: currentPalette.halo,
      transparent: true,
      opacity: currentPalette.haloOpacity,
      depthWrite: false,
      blending: currentPalette.haloBlending,
    });
    const halo = new Mesh(new CircleGeometry(0.98, circleSegs), haloMat);
    halo.position.z = -0.05;
    core.add(halo);
    core.add(new Mesh(new RingGeometry(0.6, 0.635, ringSegs, 1), brass));
    const sealMat = new MeshBasicMaterial({ map: sealTex, transparent: true, side: DoubleSide });
    core.add(new Mesh(new CircleGeometry(0.5, circleSegs), sealMat));

    const dustCount = Math.max(60, profile.goldDustCount);
    const positions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const r = 1.7 + Math.random() * 1.4;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 1.6;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const dustGeo = new BufferGeometry();
    dustGeo.setAttribute('position', new BufferAttribute(positions, 3));
    const dustMat = new PointsMaterial({
      color: currentPalette.dust,
      size: lite ? 0.07 : 0.055,
      map: dotTex,
      transparent: true,
      opacity: currentPalette.dustOpacity,
      depthWrite: false,
      sizeAttenuation: true,
      blending: currentPalette.dustBlending,
    });
    const dust = new Points(dustGeo, dustMat);
    root.add(dust);

    const ambient = new AmbientLight(currentPalette.ambient, currentPalette.ambientIntensity);
    const keyLight = new DirectionalLight(currentPalette.key, currentPalette.keyIntensity);
    keyLight.position.set(2.5, 3.2, 5);
    const rimLight = new DirectionalLight(currentPalette.rim, currentPalette.rimIntensity);
    rimLight.position.set(-3.5, -1.5, -2.5);
    scene.add(ambient, keyLight, rimLight);
    let pointLight: PointLight | null = null;
    if (profile.enableDynamicPointLight) {
      pointLight = new PointLight(currentPalette.key, 1.4, 9, 2);
      pointLight.position.set(0, 0, 1.4);
      scene.add(pointLight);
    }

    const applyTheme = (theme: SacredTheme) => {
      const p = PALETTES[theme];
      currentPalette = p;
      brass.color.set(p.brass);
      brass.emissive.set(p.brassEmissive);
      brass.emissiveIntensity = p.brassEmissiveIntensity;
      brass.metalness = p.metalness;
      brass.roughness = p.roughness;
      haloMat.color.set(p.halo);
      haloMat.opacity = p.haloOpacity;
      haloMat.blending = p.haloBlending;
      haloMat.needsUpdate = true;
      dustMat.color.set(p.dust);
      dustMat.opacity = p.dustOpacity;
      dustMat.blending = p.dustBlending;
      dustMat.needsUpdate = true;
      ambient.color.set(p.ambient);
      ambient.intensity = p.ambientIntensity;
      keyLight.color.set(p.key);
      keyLight.intensity = p.keyIntensity;
      rimLight.color.set(p.rim);
      rimLight.intensity = p.rimIntensity;
      pointLight?.color.set(p.key);
      paintGlyphRing(glyphCanvas, p);
      glyphTex.needsUpdate = true;
      paintSeal(sealCanvas, p);
      sealTex.needsUpdate = true;
      if (!rafId) renderOnce();
    };

    // --- Interaction state (mutable refs only; no React state in the frame loop) ---
    const target = { px: 0, py: 0, scroll: 0 };
    const cur = { px: 0, py: 0, scroll: 0 };
    let maxScroll = 1;
    let t = 0;
    let rafId = 0;
    let lastTime = 0;
    let lastRender = 0;
    let inView = true;
    let readyFired = false;
    const minFrameMs = lite ? 1000 / 30 : 0;

    const spin = (dt: number) => {
      t += dt;
      meridian.rotation.y = t * 0.06;
      meridian.rotation.x = 0.12;
      ecliptic.rotation.set(Math.PI / 2 - ECLIPTIC_TILT, -t * 0.09, 0);
      equatorial.rotation.set(Math.PI / 2 + Math.sin(t * 0.31) * 0.12, 0, Math.sin(t * 0.23) * 0.1);
      glyphRing.rotation.z = -t * 0.04 + cur.scroll * 0.6;
      dust.rotation.y = t * 0.025;
      core.rotation.z = Math.sin(t * 0.4) * 0.04;
      halo.scale.setScalar(1 + Math.sin(t * 1.1) * 0.035);
    };

    const renderOnce = () => {
      root.rotation.x = 0.38 - cur.py * MAX_PARALLAX + cur.scroll * 0.6;
      root.rotation.y = cur.px * MAX_PARALLAX;
      camera.position.z = 7.4 + Math.max(0, cur.scroll - 0.5) * 0.45;
      haloMat.opacity = currentPalette.haloOpacity * (1 - cur.scroll * 0.22);
      renderer.render(scene, camera);
    };

    const frame = (now: number) => {
      rafId = 0;
      if (disposed || !inView || document.hidden) return;
      if (minFrameMs && lastRender && now - lastRender < minFrameMs - 1.5) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0.016;
      lastTime = now;
      lastRender = now;
      const kp = 1 - Math.exp(-5.5 * dt);
      const ks = 1 - Math.exp(-4 * dt);
      cur.px += (target.px - cur.px) * kp;
      cur.py += (target.py - cur.py) * kp;
      cur.scroll += (target.scroll - cur.scroll) * ks;
      spin(dt);
      renderOnce();
      if (!readyFired) {
        readyFired = true;
        cbRef.current.onReady?.();
      }
      rafId = requestAnimationFrame(frame);
    };

    const start = () => {
      if (disposed || rafId || !inView || document.hidden) return;
      lastTime = 0;
      rafId = requestAnimationFrame(frame);
    };
    const stop = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };

    // --- Observers & listeners ---
    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w <= 0 || h <= 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const doc = document.documentElement;
      maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      if (!rafId) renderOnce();
    };
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    resizeObserver?.observe(host);
    window.addEventListener('resize', resize, { passive: true });
    resize();

    const intersection =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[entries.length - 1];
              if (!entry) return;
              inView = entry.isIntersecting;
              setSanctuarySuspendReason('offscreen', !inView);
              if (inView) {
                maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
                start();
              } else {
                stop();
              }
            },
            { threshold: 0.01 },
          )
        : null;
    intersection?.observe(host);

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);

    const onScroll = () => {
      target.scroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const finePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;
    const onPointer = (e: PointerEvent) => {
      target.px = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      target.py = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    if (finePointer) window.addEventListener('pointermove', onPointer, { passive: true });

    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
      const prevLoss =
        (window as unknown as { __vmDiag?: { contextLossCount?: number } }).__vmDiag
          ?.contextLossCount ?? 0;
      updateSanctuaryDiag({ contextLossCount: prevLoss + 1 });
      cbRef.current.onContextLost?.();
    };
    canvasEl.addEventListener('webglcontextlost', onLost);

    const unsubscribeTheme = subscribeSacredTheme(applyTheme);
    const mutation =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => applyTheme(readTheme()))
        : null;
    mutation?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-scroll-theme'],
    });

    document.fonts?.ready
      .then(() => {
        if (disposed) return;
        const p = PALETTES[readTheme()];
        paintGlyphRing(glyphCanvas, p);
        glyphTex.needsUpdate = true;
        paintSeal(sealCanvas, p);
        sealTex.needsUpdate = true;
      })
      .catch(() => undefined);

    start();

    return () => {
      disposed = true;
      stop();
      resizeObserver?.disconnect();
      intersection?.disconnect();
      mutation?.disconnect();
      unsubscribeTheme();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('visibilitychange', onVisibility);
      canvasEl.removeEventListener('webglcontextlost', onLost);
      disposeScene(scene);
      renderer.dispose();
      canvasEl.remove();
      setSanctuarySuspendReason('offscreen', false);
    };
  }, [profile]);

  return <div ref={hostRef} className="vm-astro-canvas-host" data-testid="astrolabe-3d-canvas" />;
}

export default Astrolabe3DCanvas;
