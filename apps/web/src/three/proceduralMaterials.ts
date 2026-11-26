import * as THREE from 'three';
import { BRANCHES_VI } from '../lib/constants';
import { updateSanctuaryDiag, wakeSanctuaryLoop } from '../lib/stageAnchor';
import { SACRED_COLORS } from '../styles/tokens';
import type { WebBaziPillarViewModel, WebPalaceViewModel } from '../types/viewModels';

export const ROMAN_TWELVE = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
] as const;

const MAX_TEXTURE_CACHE = 24;
const textureCache = new Map<string, THREE.Texture>();
const textBearingKeys = new Set<string>();
const pinnedKeys = new Set<string>();

let fontsReadyInitialized = false;
let fontsReadyResolved = false;
const fontsReadyListeners = new Set<() => void>();

let lowTierTextureOverride: boolean | null = null;

export function setLowTierTextureDevice(lowTier: boolean): void {
  lowTierTextureOverride = lowTier;
}

export function isLowTierTextureDevice(): boolean {
  if (lowTierTextureOverride !== null) return lowTierTextureOverride;
  if (typeof navigator === 'undefined') return false;
  return ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
}

function getMaxAnisotropy(): number {
  // ponytail: keep oblique disc rings sharp on capable GPUs (clamped by WebGLRenderer), light on mobile-lite
  return isLowTierTextureDevice() ? 2 : 8;
}

function getCachedTexture(key: string): THREE.Texture | undefined {
  const hit = textureCache.get(key);
  if (!hit) return undefined;
  // Refresh LRU recency
  textureCache.delete(key);
  textureCache.set(key, hit);
  return hit;
}

function setCachedTexture(
  key: string,
  tex: THREE.Texture,
  options?: { isTextBearing?: boolean; pinned?: boolean },
): THREE.Texture {
  const existing = textureCache.get(key);
  if (existing && existing !== tex) {
    existing.dispose();
  }
  textureCache.delete(key);
  textureCache.set(key, tex);
  if (options?.isTextBearing) textBearingKeys.add(key);
  if (options?.pinned) pinnedKeys.add(key);

  while (textureCache.size > MAX_TEXTURE_CACHE) {
    let evictKey: string | undefined;
    for (const candidate of textureCache.keys()) {
      if (!pinnedKeys.has(candidate) && candidate !== key) {
        evictKey = candidate;
        break;
      }
    }
    if (!evictKey) {
      evictKey = textureCache.keys().next().value;
    }
    if (!evictKey || evictKey === key) break;
    const evicted = textureCache.get(evictKey);
    evicted?.dispose();
    textureCache.delete(evictKey);
    textBearingKeys.delete(evictKey);
    pinnedKeys.delete(evictKey);
  }

  updateSanctuaryDiag({ textureCacheSize: textureCache.size });
  return tex;
}

export function getTextureCacheSize(): number {
  return textureCache.size;
}

/**
 * Runs once when `document.fonts.ready` resolves, clearing cached text-bearing
 * CanvasTextures so 3D plaques re-render with loaded Vietnamese web fonts
 * instead of staying stuck on Georgia fallback.
 */
export function invalidateTextTexturesOnFontsReady(): void {
  if (fontsReadyInitialized) return;
  if (typeof document === 'undefined' || !('fonts' in document) || !document.fonts?.ready) {
    return;
  }
  fontsReadyInitialized = true;
  void document.fonts.ready.then((fontFaceSet) => {
    fontsReadyResolved = true;
    const loadedFonts: string[] = [];
    try {
      fontFaceSet.forEach((face) => {
        if (face.status === 'loaded' && !loadedFonts.includes(face.family)) {
          loadedFonts.push(face.family);
        }
      });
    } catch {
      // Ignore font set iteration quirks in non-standard environments
    }

    const stale: THREE.Texture[] = [];
    for (const key of Array.from(textBearingKeys)) {
      const tex = textureCache.get(key);
      if (tex) {
        stale.push(tex);
        textureCache.delete(key);
      }
      textBearingKeys.delete(key);
      pinnedKeys.delete(key);
    }

    updateSanctuaryDiag({
      textureCacheSize: textureCache.size,
      fontsLoaded: loadedFonts,
    });

    const hasListeners = fontsReadyListeners.size > 0;
    for (const cb of Array.from(fontsReadyListeners)) {
      try {
        cb();
      } catch {
        // Isolate subscriber errors
      }
    }

    if (stale.length > 0) {
      wakeSanctuaryLoop(600);
      // Dispose evicted GPU textures after React commits refreshed CanvasTexture maps
      if (hasListeners && typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
          for (const tex of stale) tex.dispose();
        });
      } else {
        for (const tex of stale) tex.dispose();
      }
    }
  });
}

export function subscribeFontsReady(cb: () => void): () => void {
  invalidateTextTexturesOnFontsReady();
  if (fontsReadyResolved) {
    return () => {};
  }
  fontsReadyListeners.add(cb);
  return () => {
    fontsReadyListeners.delete(cb);
  };
}

/**
 * Canonical clockwise angle (in radians) for Earthly Branch 0..11.
 * 0 = Tý (North / 0 rad), 3 = Mão (East / π/2), 6 = Ngọ (South-Front / π), 9 = Dậu (West / 3π/2).
 */
export function branchIndexToAngleRad(branchIndex: number): number {
  const normalized = ((Math.trunc(branchIndex) % 12) + 12) % 12;
  return normalized * (Math.PI / 6);
}

function createSolidFallbackTexture(hex: string): THREE.DataTexture {
  const color = new THREE.Color(hex);
  const r = Math.round(color.r * 255);
  const g = Math.round(color.g * 255);
  const b = Math.round(color.b * 255);
  const data = new Uint8Array(4 * 4 * 4);
  for (let i = 0; i < 16; i += 1) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, 4, 4, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCanvas2D(
  width: number,
  height: number,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    return { canvas, ctx };
  } catch {
    return null;
  }
}

function finalizeCanvasTexture(
  canvas: HTMLCanvasElement,
  isSRGB = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isSRGB) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = getMaxAnisotropy();
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  basePx: number,
  minPx: number,
  fontTemplate: (px: number) => string,
): void {
  let px = basePx;
  ctx.font = fontTemplate(px);
  while (px > minPx && ctx.measureText(text).width > maxWidth) {
    px -= 2;
    ctx.font = fontTemplate(px);
  }
}

function drawCornerCloudOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx: number,
  sy: number,
  strokeStyle: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.bezierCurveTo(0, 14, 14, 0, 34, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(16, 16, 8, Math.PI * 0.15, Math.PI * 1.45);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(8, 28);
  ctx.quadraticCurveTo(22, 22, 28, 8);
  ctx.stroke();
  ctx.restore();
}

/**
 * Procedural subtle brushed-bronze micro-relief bump map (no external assets).
 */
export function createBrushedBronzeBumpTexture(): THREE.Texture {
  const key = 'bump:brushed-bronze';
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const surface = createCanvas2D(512, 512);
  if (!surface) {
    return setCachedTexture(key, createSolidFallbackTexture('#808080'), { pinned: true });
  }

  const { canvas, ctx } = surface;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;
  for (let i = 0; i < 180; i += 1) {
    const r = 16 + (i / 180) * 236;
    const lum = 118 + Math.round(Math.sin(i * 1.7) * 18);
    ctx.strokeStyle = `rgba(${lum}, ${lum}, ${lum}, 0.35)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = finalizeCanvasTexture(canvas, false);
  return setCachedTexture(key, tex, { pinned: true });
}

/**
 * 1. HiDPI Ngọc Lũ / Đông Sơn bronze drum tympanum texture (512 on mobile-lite / coarse, 1024 on desktop):
 * - 14-pointed Đông Sơn Sun Star at center
 * - Concentric geometric fretwork (hồi văn) & sawtooth rings
 * - Stylized counter-clockwise Chim Lạc silhouettes in brushed antique gold on oxidized bronze
 */
export function createNgocLuSunTexture(): THREE.Texture {
  const size = isLowTierTextureDevice() ? 512 : 1024;
  const key = `ngoc-lu-sun:${size}`;
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const surface = createCanvas2D(size, size);
  if (!surface) {
    return setCachedTexture(key, createSolidFallbackTexture(SACRED_COLORS.bgSurface), {
      pinned: true,
    });
  }

  const { canvas, ctx } = surface;
  if (size !== 1024) {
    ctx.scale(size / 1024, size / 1024);
  }
  const cx = 512;
  const cy = 512;

  // Oxidized Đông Sơn bronze base with subtle verdigris patina ring
  const bgGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 512);
  bgGrad.addColorStop(0, '#2B2015');
  bgGrad.addColorStop(0.32, '#1D1610');
  bgGrad.addColorStop(0.62, '#1A211E');
  bgGrad.addColorStop(0.84, '#1D150F');
  bgGrad.addColorStop(1, '#120D0A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle concentric lathe striations
  for (let r = 40; r < 504; r += 6) {
    ctx.strokeStyle = r % 18 === 0 ? 'rgba(216, 179, 101, 0.08)' : 'rgba(78, 122, 107, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const ringRadii = [156, 182, 244, 268, 378, 404, 466, 492];
  for (const r of ringRadii) {
    ctx.strokeStyle = SACRED_COLORS.goldFoil;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Sawtooth band 1 (156..182) & outer sawtooth band (466..492)
  const drawSawtoothBand = (rInner: number, rOuter: number, teethCount: number) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(216, 179, 101, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i <= teethCount; i += 1) {
      const a0 = (i / teethCount) * Math.PI * 2;
      const aMid = ((i + 0.5) / teethCount) * Math.PI * 2;
      const x0 = cx + Math.cos(a0) * rInner;
      const y0 = cy + Math.sin(a0) * rInner;
      const xm = cx + Math.cos(aMid) * rOuter;
      const ym = cy + Math.sin(aMid) * rOuter;
      if (i === 0) ctx.moveTo(x0, y0);
      else ctx.lineTo(x0, y0);
      ctx.lineTo(xm, ym);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  };
  drawSawtoothBand(159, 179, 84);
  drawSawtoothBand(469, 489, 128);

  // Concentric Hồi Văn (interlocking geometric S-spiral fretwork) in 182..244 and 404..466
  const drawHoiVanBand = (rMid: number, count: number, size: number) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(240, 207, 133, 0.68)';
    ctx.lineWidth = 2.1;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx + Math.cos(angle) * rMid, cy + Math.sin(angle) * rMid);
      ctx.rotate(angle + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(-size * 0.85, -size * 0.45);
      ctx.lineTo(-size * 0.2, -size * 0.45);
      ctx.lineTo(-size * 0.2, size * 0.45);
      ctx.lineTo(size * 0.85, size * 0.45);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-size * 0.5, 0, size * 0.26, 0, Math.PI * 2);
      ctx.arc(size * 0.5, 0, size * 0.26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };
  drawHoiVanBand(213, 32, 16);
  drawHoiVanBand(435, 48, 17);

  // Counter-clockwise Chim Lạc silhouettes in main ceremonial band (268..378)
  const birdCount = 8;
  const birdRadius = 323;
  for (let i = 0; i < birdCount; i += 1) {
    // Counter-clockwise flight around the sun center
    const angle = -(i / birdCount) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * birdRadius, cy + Math.sin(angle) * birdRadius);
    // Tangent pointing counter-clockwise in canvas (x right, y down => decreasing angle is CCW)
    ctx.rotate(angle - Math.PI / 2);

    ctx.fillStyle = SACRED_COLORS.goldFoil;
    ctx.strokeStyle = SACRED_COLORS.goldBright;
    ctx.lineWidth = 1.8;

    // Slender Đông Sơn Lạc bird: long forward beak, swept crest, arched wings, streaming tail plumes
    ctx.beginPath();
    ctx.moveTo(52, -2); // tip of long beak
    ctx.lineTo(24, -6); // head forehead
    ctx.lineTo(6, -24); // swept crown crest
    ctx.lineTo(14, -7);
    ctx.quadraticCurveTo(2, -8, -8, -4); // neck into torso
    // Outer wing sweeping upward/outward
    ctx.lineTo(-2, -44);
    ctx.lineTo(-22, -34);
    ctx.lineTo(-16, -6);
    // Long streaming tail feathers
    ctx.lineTo(-56, -12);
    ctx.lineTo(-48, 0);
    ctx.lineTo(-58, 10);
    ctx.lineTo(-18, 5);
    // Inner wing sweeping inward
    ctx.lineTo(-24, 34);
    ctx.lineTo(-4, 42);
    ctx.lineTo(-4, 6);
    // Slender trailing legs
    ctx.quadraticCurveTo(10, 6, 22, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Solar eye dot between birds
    ctx.beginPath();
    ctx.arc(0, -49, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = SACRED_COLORS.bronzePatina;
    ctx.fill();
    ctx.restore();
  }

  // Iconic 14-pointed Ngọc Lũ Sun Star at center (radius 148)
  const rayCount = 14;
  const sunOuterR = 148;
  const sunInnerR = 48;

  // Peacock-feather / chevron motifs nestled between the 14 sun rays
  for (let i = 0; i < rayCount; i += 1) {
    const midAngle = ((i + 0.5) / rayCount) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(midAngle);
    ctx.strokeStyle = 'rgba(78, 122, 107, 0.85)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 3; k += 1) {
      const d = 76 + k * 20;
      ctx.beginPath();
      ctx.moveTo(d - 12, -10);
      ctx.lineTo(d + 8, 0);
      ctx.lineTo(d - 12, 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 14 sharp brushed-gold Sun Rays
  const sunGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, sunOuterR);
  sunGrad.addColorStop(0, '#FFF1C2');
  sunGrad.addColorStop(0.38, SACRED_COLORS.goldBright);
  sunGrad.addColorStop(1, SACRED_COLORS.goldFoil);

  ctx.fillStyle = sunGrad;
  ctx.strokeStyle = '#FFF3CC';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < rayCount; i += 1) {
    const aPeak = (i / rayCount) * Math.PI * 2 - Math.PI / 2;
    const aValleyLeft = ((i - 0.36) / rayCount) * Math.PI * 2 - Math.PI / 2;
    const aValleyRight = ((i + 0.36) / rayCount) * Math.PI * 2 - Math.PI / 2;
    const vxL = cx + Math.cos(aValleyLeft) * sunInnerR;
    const vyL = cy + Math.sin(aValleyLeft) * sunInnerR;
    const px = cx + Math.cos(aPeak) * sunOuterR;
    const py = cy + Math.sin(aPeak) * sunOuterR;
    const vxR = cx + Math.cos(aValleyRight) * sunInnerR;
    const vyR = cy + Math.sin(aValleyRight) * sunInnerR;
    if (i === 0) ctx.moveTo(vxL, vyL);
    else ctx.lineTo(vxL, vyL);
    ctx.lineTo(px, py);
    ctx.lineTo(vxR, vyR);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Raised central solar boss
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fillStyle = '#2B1F14';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = SACRED_COLORS.goldBright;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fillStyle = sunGrad;
  ctx.fill();

  const tex = finalizeCanvasTexture(canvas, true);
  return setCachedTexture(key, tex, { pinned: true });
}

/**
 * 2. Static circular dial ring texture with 12 crisp 30° sectors inscribed with
 * the 12 Vietnamese Earthly Branches (or Roman numerals when blind).
 * ponytail: single static texture per (maskBranches, lowTier) — selection highlight
 * is rendered dynamically via a lightweight 30° RingGeometry wedge in NgocLuAstrolabe3D.
 */
export function createBranchRingTexture(maskBranches?: boolean): THREE.Texture;
export function createBranchRingTexture(
  _ignoredSelectedBranch: number,
  maskBranches?: boolean,
): THREE.Texture;
export function createBranchRingTexture(
  arg0: boolean | number = false,
  arg1?: boolean,
): THREE.Texture {
  const maskBranches = typeof arg0 === 'boolean' ? arg0 : Boolean(arg1);
  const lowTier = isLowTierTextureDevice();
  const size = lowTier ? 512 : 1024;
  const key = `branch-ring:${maskBranches ? 'masked' : 'vi'}:${size}`;
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const surface = createCanvas2D(size, size);
  if (!surface) {
    return setCachedTexture(key, createSolidFallbackTexture(SACRED_COLORS.bgRecessed), {
      isTextBearing: true,
      pinned: true,
    });
  }

  const { canvas, ctx } = surface;
  ctx.clearRect(0, 0, size, size);
  if (size !== 1024) {
    ctx.scale(size / 1024, size / 1024);
  }
  const cx = 512;
  const cy = 512;
  const outerR = 502;
  const innerR = 312;

  // Dark bronze ring band
  const ringGrad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
  ringGrad.addColorStop(0, '#1C150F');
  ringGrad.addColorStop(0.5, '#261D15');
  ringGrad.addColorStop(1, '#17110C');

  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
  ctx.fillStyle = ringGrad;
  ctx.fill();

  // 360° degree ticks along outer & inner rims
  for (let deg = 0; deg < 360; deg += 2) {
    const rad = (deg * Math.PI) / 180;
    const sinA = Math.sin(rad);
    const cosA = Math.cos(rad);
    const isSectorBoundary = (deg + 15) % 30 === 0;
    const isMajorTen = deg % 10 === 0;
    const tickLen = isSectorBoundary ? outerR - innerR - 12 : isMajorTen ? 24 : 11;

    ctx.strokeStyle = isSectorBoundary
      ? 'rgba(216, 179, 101, 0.85)'
      : isMajorTen
        ? 'rgba(216, 179, 101, 0.55)'
        : 'rgba(169, 155, 132, 0.26)';
    ctx.lineWidth = isSectorBoundary ? 2.4 : isMajorTen ? 1.8 : 1.1;

    const rStart = outerR - 8;
    const rEnd = isSectorBoundary ? innerR + 8 : rStart - tickLen;
    ctx.beginPath();
    ctx.moveTo(cx + sinA * rStart, cy - cosA * rStart);
    ctx.lineTo(cx + sinA * rEnd, cy - cosA * rEnd);
    ctx.stroke();
  }

  // Concentric gold bevel hairlines
  for (const r of [innerR + 6, innerR + 36, outerR - 36, outerR - 6]) {
    ctx.strokeStyle =
      r === innerR + 6 || r === outerR - 6
        ? SACRED_COLORS.goldFoil
        : 'rgba(216, 179, 101, 0.32)';
    ctx.lineWidth = r === innerR + 6 || r === outerR - 6 ? 3 : 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 12 Earthly Branch inscriptions (uniform crisp ivory; dynamic highlight wedge adds active glow)
  const labelRadius = (innerR + outerR) * 0.5;
  for (let idx = 0; idx < 12; idx += 1) {
    const a = branchIndexToAngleRad(idx);
    const lx = cx + Math.sin(a) * labelRadius;
    const ly = cy - Math.cos(a) * labelRadius;
    const labelText = maskBranches
      ? ROMAN_TWELVE[idx]!
      : (BRANCHES_VI[idx] ?? '').toUpperCase();
    const degText = `${String(idx * 30).padStart(3, '0')}°`;

    ctx.save();
    ctx.translate(lx, ly);
    // Rotate by (a + π) so the front-most sector (a = π) reads completely upright toward the viewer
    ctx.rotate(a + Math.PI);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = `700 34px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif`;
    ctx.fillStyle = SACRED_COLORS.inkIvory;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 4;
    ctx.fillText(labelText, 0, -8);

    ctx.shadowBlur = 0;
    ctx.font = `500 15px "Chiron Sung HK Variable", Georgia, serif`;
    ctx.fillStyle = SACRED_COLORS.inkAsh;
    ctx.fillText(degText, 0, 24);
    ctx.restore();
  }

  const tex = finalizeCanvasTexture(canvas, true);
  return setCachedTexture(key, tex, { isTextBearing: true, pinned: true });
}

/**
 * Veiled reverse dark-lacquer texture for Kim Sách tablets.
 */
export function createKimSachBackTexture(): THREE.Texture {
  const key = 'kim-sach:back';
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const surface = createCanvas2D(512, 768);
  if (!surface) {
    return setCachedTexture(key, createSolidFallbackTexture(SACRED_COLORS.bgLacquer), {
      isTextBearing: true,
    });
  }

  const { canvas, ctx } = surface;
  const grad = ctx.createLinearGradient(0, 0, 512, 768);
  grad.addColorStop(0, '#17110C');
  grad.addColorStop(0.5, '#0F0B08');
  grad.addColorStop(1, '#1B140E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 768);

  // Double brushed-gold frame
  ctx.strokeStyle = SACRED_COLORS.goldFoil;
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 728);
  ctx.strokeStyle = 'rgba(216, 179, 101, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(32, 32, 448, 704);

  drawCornerCloudOrnament(ctx, 36, 36, 1, 1, SACRED_COLORS.goldFoil);
  drawCornerCloudOrnament(ctx, 476, 36, -1, 1, SACRED_COLORS.goldFoil);
  drawCornerCloudOrnament(ctx, 36, 732, 1, -1, SACRED_COLORS.goldFoil);
  drawCornerCloudOrnament(ctx, 476, 732, -1, -1, SACRED_COLORS.goldFoil);

  // Subtle central royal medallion
  ctx.save();
  ctx.translate(256, 384);
  ctx.strokeStyle = 'rgba(216, 179, 101, 0.5)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 28, Math.sin(a) * 28);
    ctx.lineTo(Math.cos(a) * 66, Math.sin(a) * 66);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(216, 179, 101, 0.65)';
  ctx.font = '600 20px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif';
  ctx.fillText('KIM SÁCH ĐẠI VIỆT', 0, 138);
  ctx.restore();

  const tex = finalizeCanvasTexture(canvas, true);
  return setCachedTexture(key, tex, { isTextBearing: true });
}

/**
 * 3. HiDPI 512x768 vertical Kim Sách Triều Nguyễn golden-lacquer tablet texture!
 */
export function createKimSachPlaqueTexture(palace: WebPalaceViewModel): THREE.Texture {
  const majorKey = palace.majorStars.map((s) => `${s.name}:${s.sihuaTransform ?? ''}`).join(',');
  const borrowedKey = palace.borrowedMajorStars.map((s) => s.name).join(',');
  const minorSihua = palace.minorStars
    .filter((s) => s.sihuaTransform)
    .map((s) => `${s.name}:${s.sihuaTransform}`)
    .join(',');
  const key = [
    'kim-sach',
    palace.branchIndex,
    palace.stemVi,
    palace.branchVi,
    palace.palaceName,
    palace.isMenh ? 'M' : '',
    palace.isThan ? 'T' : '',
    palace.tuanTrung ? 'tuan' : '',
    palace.trietLo ? 'triet' : '',
    palace.daiHanStartAge,
    palace.daiHanEndAge,
    majorKey,
    borrowedKey,
    minorSihua,
  ].join('|');

  const cached = getCachedTexture(key);
  if (cached) return cached;

  const surface = createCanvas2D(512, 768);
  if (!surface) {
    return setCachedTexture(key, createSolidFallbackTexture(SACRED_COLORS.bgLacquer), {
      isTextBearing: true,
    });
  }

  const { canvas, ctx } = surface;

  // Deep Huế sơn then lacquer plate
  const bg = ctx.createLinearGradient(0, 0, 0, 768);
  bg.addColorStop(0, '#1B140E');
  bg.addColorStop(0.45, '#110D09');
  bg.addColorStop(1, '#19120D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 768);

  // Subtle vertical silk-lacquer sheen
  const centerGlow = ctx.createRadialGradient(256, 320, 20, 256, 360, 340);
  centerGlow.addColorStop(
    0,
    palace.isMenh ? 'rgba(212, 59, 33, 0.16)' : 'rgba(216, 179, 101, 0.09)',
  );
  centerGlow.addColorStop(1, 'rgba(18, 14, 11, 0)');
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 0, 512, 768);

  // Double brushed-gold hairline frame
  ctx.strokeStyle = palace.isMenh ? SACRED_COLORS.goldBright : SACRED_COLORS.goldFoil;
  ctx.lineWidth = 4.5;
  ctx.strokeRect(18, 18, 476, 732);

  ctx.strokeStyle = 'rgba(216, 179, 101, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(30, 30, 452, 708);

  // Cloud-corner ornaments
  drawCornerCloudOrnament(ctx, 34, 34, 1, 1, SACRED_COLORS.goldFoil);
  drawCornerCloudOrnament(ctx, 478, 34, -1, 1, SACRED_COLORS.goldFoil);
  drawCornerCloudOrnament(ctx, 34, 734, 1, -1, SACRED_COLORS.goldFoil);
  drawCornerCloudOrnament(ctx, 478, 734, -1, -1, SACRED_COLORS.goldFoil);

  // Royal Kim Sách top binding ring eyelets
  for (const rx of [168, 344]) {
    ctx.beginPath();
    ctx.arc(rx, 30, 7, 0, Math.PI * 2);
    ctx.fillStyle = SACRED_COLORS.bgAbyss;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = SACRED_COLORS.goldBright;
    ctx.stroke();
  }

  // Top header: Can-Chi (left) + Đại Hạn age (right)
  const canChiText = `${palace.stemVi} ${palace.branchVi}`;
  const daiHanText = `ĐH ${palace.daiHanStartAge}–${palace.daiHanEndAge}`;

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '600 24px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif';
  ctx.fillStyle = SACRED_COLORS.inkSand;
  ctx.fillText(canChiText, 54, 82);

  ctx.textAlign = 'right';
  ctx.font = '600 23px "Chiron Sung HK Variable", Georgia, serif';
  ctx.fillStyle = SACRED_COLORS.goldFoil;
  ctx.fillText(daiHanText, 458, 82);

  // Divider line under top header
  ctx.strokeStyle = 'rgba(216, 179, 101, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(52, 114);
  ctx.lineTo(460, 114);
  ctx.stroke();

  // Palace Name Title + Cinnabar / Gold Royal Badge
  const palaceTitle = palace.palaceName.toUpperCase();
  ctx.textAlign = 'center';
  fitText(
    ctx,
    palaceTitle,
    396,
    46,
    28,
    (px) => `700 ${px}px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif`,
  );
  ctx.fillStyle = SACRED_COLORS.goldBright;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 8;
  ctx.fillText(palaceTitle, 256, 172);
  ctx.shadowBlur = 0;

  if (palace.isMenh || palace.isThan) {
    const badgeLabel =
      palace.isMenh && palace.isThan
        ? 'MỆNH · THÂN ĐỒNG CUNG'
        : palace.isMenh
          ? 'CHÍNH MỆNH ẤN'
          : 'THÂN CUNG';
    const badgeW = palace.isMenh && palace.isThan ? 276 : 196;
    const badgeX = 256 - badgeW / 2;
    const badgeY = 208;
    ctx.fillStyle = palace.isMenh ? SACRED_COLORS.cinnabarSeal : 'rgba(216, 179, 101, 0.22)';
    ctx.strokeStyle = palace.isMenh ? '#FF8E76' : SACRED_COLORS.goldBright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, 36, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = '700 18px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif';
    ctx.fillStyle = palace.isMenh ? '#FFF7EE' : SACRED_COLORS.goldBright;
    ctx.fillText(badgeLabel, 256, badgeY + 19);
  }

  // Center Major Stars section
  const centerY = palace.isMenh || palace.isThan ? 344 : 326;
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    const topMajors = palace.majorStars.slice(0, 2);
    if (topMajors.length === 1) {
      const star = topMajors[0]!;
      const label = star.brightness ? `${star.name} (${star.brightness})` : star.name;
      fitText(
        ctx,
        label,
        408,
        42,
        26,
        (px) => `700 ${px}px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif`,
      );
      ctx.fillStyle = SACRED_COLORS.inkIvory;
      ctx.fillText(label, 256, centerY + 14);
    } else {
      const combined = `${topMajors[0]!.name} · ${topMajors[1]!.name}`;
      fitText(
        ctx,
        combined,
        416,
        38,
        24,
        (px) => `700 ${px}px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif`,
      );
      ctx.fillStyle = SACRED_COLORS.inkIvory;
      ctx.fillText(combined, 256, centerY);

      const subBrightness = topMajors
        .map((s) => `${s.elementVi}${s.brightness ? ` (${s.brightness})` : ''}`)
        .join('  ·  ');
      ctx.font = '500 20px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif';
      ctx.fillStyle = SACRED_COLORS.inkAsh;
      ctx.fillText(subBrightness, 256, centerY + 46);
    }
  } else {
    ctx.font = 'italic 600 34px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif';
    ctx.fillStyle = SACRED_COLORS.inkSand;
    ctx.fillText('Vô Chính Diệu', 256, centerY - 6);

    if (palace.borrowedMajorStars.length > 0) {
      const borrowedNames = palace.borrowedMajorStars
        .slice(0, 2)
        .map((s) => s.name)
        .join(' · ');
      const borrowedLabel = `Xung chiếu: ${borrowedNames}`;
      fitText(ctx, borrowedLabel, 404, 23, 17, (px) => `500 ${px}px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif`);
      ctx.fillStyle = SACRED_COLORS.goldFoil;
      ctx.fillText(borrowedLabel, 256, centerY + 42);
    }
  }

  // Tứ Hóa royal seal stamps (Lộc / Quyền / Khoa / Kỵ)
  const sihuaStars = [...palace.majorStars, ...palace.minorStars].filter(
    (s) => s.sihuaTransform !== null,
  );
  if (sihuaStars.length > 0) {
    const seals = sihuaStars.slice(0, 4);
    const sealSize = 64;
    const gap = 18;
    const totalW = seals.length * sealSize + (seals.length - 1) * gap;
    const startX = 256 - totalW / 2;
    const sealY = 452;

    seals.forEach((star, idx) => {
      const x = startX + idx * (sealSize + gap);
      const kind = star.sihuaTransform;
      const shortText =
        kind === 'Hóa Lộc'
          ? 'LỘC'
          : kind === 'Hóa Quyền'
            ? 'QUYỀN'
            : kind === 'Hóa Khoa'
              ? 'KHOA'
              : 'KỴ';
      const isKy = kind === 'Hóa Kỵ';
      const bgFill = isKy ? 'rgba(158, 36, 16, 0.88)' : 'rgba(212, 59, 33, 0.24)';
      const borderCol = isKy ? '#FF7A5C' : SACRED_COLORS.goldBright;

      ctx.save();
      ctx.fillStyle = bgFill;
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(x, sealY, sealSize, sealSize, 8);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 240, 210, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 5, sealY + 5, sealSize - 10, sealSize - 10);

      ctx.font = '700 17px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif';
      ctx.fillStyle = isKy ? '#FFF2EC' : SACRED_COLORS.goldBright;
      ctx.fillText(shortText, x + sealSize / 2, sealY + sealSize / 2 + 1);
      ctx.restore();
    });
  }

  // Secondary ring metadata (Tràng Sinh · Thái Tuế)
  const ringMeta = [palace.trangSinhLabel, palace.thaiTueLabel].filter(Boolean).join('  ·  ');
  if (ringMeta) {
    ctx.font = '500 21px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif';
    ctx.fillStyle = SACRED_COLORS.inkAsh;
    ctx.fillText(ringMeta, 256, 580);
  }

  // Bottom: TUẦN / TRIỆT oxidized bronze lock bar if present
  if (palace.tuanTrung || palace.trietLo) {
    const lockLabel =
      palace.tuanTrung && palace.trietLo
        ? 'TUẦN TRUNG · TRIỆT LỘ'
        : palace.tuanTrung
          ? 'KHÓA TUẦN TRUNG'
          : 'KHÓA TRIỆT LỘ';

    const barGrad = ctx.createLinearGradient(56, 636, 456, 698);
    barGrad.addColorStop(0, '#2B2219');
    barGrad.addColorStop(0.5, '#3E382D');
    barGrad.addColorStop(1, '#26211B');

    ctx.fillStyle = barGrad;
    ctx.strokeStyle = SACRED_COLORS.bronzePatina;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(56, 636, 400, 62, 8);
    ctx.fill();
    ctx.stroke();

    // Bronze rivets on left & right
    for (const rx of [80, 432]) {
      ctx.beginPath();
      ctx.arc(rx, 667, 6, 0, Math.PI * 2);
      ctx.fillStyle = SACRED_COLORS.goldFoil;
      ctx.fill();
    }

    ctx.font = '700 23px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif';
    ctx.fillStyle = SACRED_COLORS.goldBright;
    ctx.fillText(lockLabel, 256, 668);
  } else {
    // Subtle decorative footer flourish when unlocked without Tuần/Triệt
    ctx.strokeStyle = 'rgba(216, 179, 101, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(136, 668);
    ctx.lineTo(376, 668);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 668, 5, 0, Math.PI * 2);
    ctx.fillStyle = SACRED_COLORS.goldFoil;
    ctx.fill();
  }

  const tex = finalizeCanvasTexture(canvas, true);
  return setCachedTexture(key, tex, { isTextBearing: true });
}

/**
 * 4. HiDPI 512x1024 carved stone-stele texture for each of the 4 Bát Tự pillars.
 */
export function createBaziMonolithTexture(
  pillar: WebBaziPillarViewModel,
  isDayMaster = false,
): THREE.Texture {
  const hiddenKey = pillar.hiddenStems.map((h) => `${h.stemVi}:${h.tenGodVi}`).join(',');
  const key = [
    'bazi-stele',
    pillar.roleVi,
    pillar.stemVi,
    pillar.branchVi,
    pillar.napAmVi,
    pillar.tenGodStemVi,
    isDayMaster ? 'DM' : '',
    hiddenKey,
  ].join('|');

  const cached = getCachedTexture(key);
  if (cached) return cached;

  const surface = createCanvas2D(512, 1024);
  if (!surface) {
    return setCachedTexture(key, createSolidFallbackTexture('#221E1B'), {
      isTextBearing: true,
    });
  }

  const { canvas, ctx } = surface;

  // Weathered Đại Việt青石 / đá thanh slate surface
  const stoneGrad = ctx.createLinearGradient(0, 0, 512, 1024);
  stoneGrad.addColorStop(0, '#272320');
  stoneGrad.addColorStop(0.5, '#1B1816');
  stoneGrad.addColorStop(1, '#141110');
  ctx.fillStyle = stoneGrad;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle horizontal quarry strata veins
  for (let y = 24; y < 1000; y += 19) {
    ctx.strokeStyle =
      y % 57 === 0 ? 'rgba(216, 179, 101, 0.06)' : 'rgba(169, 155, 132, 0.04)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(496, y + ((y % 38) - 19) * 0.35);
    ctx.stroke();
  }

  // Chiselled stele arch & gold-inlaid border
  ctx.strokeStyle = isDayMaster ? SACRED_COLORS.goldBright : SACRED_COLORS.goldFoil;
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, 468, 980);

  ctx.strokeStyle = 'rgba(216, 179, 101, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 440, 952);

  drawCornerCloudOrnament(ctx, 42, 42, 1, 1, SACRED_COLORS.goldFoil);
  drawCornerCloudOrnament(ctx, 470, 42, -1, 1, SACRED_COLORS.goldFoil);
  drawCornerCloudOrnament(ctx, 42, 982, 1, -1, SACRED_COLORS.goldFoil);
  drawCornerCloudOrnament(ctx, 470, 982, -1, -1, SACRED_COLORS.goldFoil);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Role header (e.g. TRỤ NĂM, TRỤ NGÀY)
  const roleLabel = pillar.roleVi.toUpperCase().startsWith('TRỤ')
    ? pillar.roleVi.toUpperCase()
    : `TRỤ ${pillar.roleVi.toUpperCase()}`;
  ctx.font = '700 30px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif';
  ctx.fillStyle = SACRED_COLORS.goldFoil;
  ctx.fillText(roleLabel, 256, 104);

  // Ten God / Nhật Chủ seal badge
  const tenGodText = isDayMaster ? 'NHẬT CHỦ (BẢN MỆNH)' : pillar.tenGodStemVi.toUpperCase();
  ctx.fillStyle = isDayMaster ? SACRED_COLORS.cinnabarSeal : 'rgba(216, 179, 101, 0.16)';
  ctx.strokeStyle = isDayMaster ? '#FF947D' : SACRED_COLORS.goldFoil;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(86, 146, 340, 48, 8);
  ctx.fill();
  ctx.stroke();

  fitText(ctx, tenGodText, 316, 22, 16, (px) => `700 ${px}px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif`);
  ctx.fillStyle = isDayMaster ? '#FFF7EE' : SACRED_COLORS.inkIvory;
  ctx.fillText(tenGodText, 256, 171);

  // Monumental Gilded Can & Chi Inscription
  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 12;
  ctx.font = '700 84px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif';
  ctx.fillStyle = SACRED_COLORS.goldBright;
  ctx.fillText(pillar.stemVi, 256, 326);

  ctx.font = '500 24px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif';
  ctx.fillStyle = SACRED_COLORS.inkAsh;
  ctx.shadowBlur = 0;
  ctx.fillText(`Thiên Can · ${pillar.stemElement}`, 256, 396);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 12;
  ctx.font = '700 84px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif';
  ctx.fillStyle = SACRED_COLORS.inkIvory;
  ctx.fillText(pillar.branchVi, 256, 504);

  ctx.shadowBlur = 0;
  ctx.font = '500 24px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif';
  ctx.fillStyle = SACRED_COLORS.inkAsh;
  ctx.fillText(`Địa Chi · ${pillar.branchElement}`, 256, 574);

  // Nạp Âm carved plaque
  ctx.strokeStyle = 'rgba(216, 179, 101, 0.45)';
  ctx.fillStyle = 'rgba(11, 9, 7, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(56, 628, 400, 74, 8);
  ctx.fill();
  ctx.stroke();

  fitText(
    ctx,
    pillar.napAmVi,
    372,
    30,
    20,
    (px) => `600 ${px}px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif`,
  );
  ctx.fillStyle = SACRED_COLORS.goldBright;
  ctx.fillText(pillar.napAmVi, 256, 666);

  // Hidden Stems (Tàng Can)
  ctx.font = '600 20px "Chiron Sung HK Variable", Georgia, serif';
  ctx.fillStyle = SACRED_COLORS.goldFoil;
  ctx.fillText('TÀNG CAN TRONG ĐỊA CHI', 256, 752);

  const hiddenSlice = pillar.hiddenStems.slice(0, 3);
  hiddenSlice.forEach((hs, idx) => {
    const hy = 798 + idx * 42;
    const rowLabel = `${hs.stemVi} (${hs.elementVi}) · ${hs.tenGodVi}`;
    fitText(ctx, rowLabel, 392, 22, 16, (px) => `500 ${px}px "LXGW WenKai TC", "Chiron Sung HK Variable", Georgia, serif`);
    ctx.fillStyle = SACRED_COLORS.inkSand;
    ctx.fillText(rowLabel, 256, hy);
  });

  if (pillar.tuanKhongVi) {
    ctx.font = '500 19px "Chiron Sung HK Variable", Georgia, serif';
    ctx.fillStyle = SACRED_COLORS.bronzePatina;
    ctx.fillText(`Tuần không: ${pillar.tuanKhongVi}`, 256, 942);
  }

  const tex = finalizeCanvasTexture(canvas, true);
  return setCachedTexture(key, tex, { isTextBearing: true });
}

/**
 * 5. HiDPI 512x512 round antique bronze coin texture with square center hole motif:
 * Obverse (Yang) inscribed "CẢNH HƯNG THÔNG BẢO" vs classical cloud/dragon Reverse (Yin).
 */
export function createCanhHungCoinTexture(isObverse: boolean): THREE.Texture {
  const key = `canh-hung-coin:${isObverse ? 'obverse-yang' : 'reverse-yin'}`;
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const surface = createCanvas2D(512, 512);
  if (!surface) {
    return setCachedTexture(key, createSolidFallbackTexture(SACRED_COLORS.goldFoil), {
      isTextBearing: isObverse,
    });
  }

  const { canvas, ctx } = surface;
  const cx = 256;
  const cy = 256;

  // Recessed oxidized bronze field
  const fieldGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 256);
  fieldGrad.addColorStop(0, '#2B2014');
  fieldGrad.addColorStop(0.55, '#241A10');
  fieldGrad.addColorStop(0.82, '#3C2D1B');
  fieldGrad.addColorStop(1, '#8C6C3A');
  ctx.fillStyle = fieldGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle verdigris patina ring in recessed field
  ctx.beginPath();
  ctx.arc(cx, cy, 196, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(78, 122, 107, 0.25)';
  ctx.lineWidth = 26;
  ctx.stroke();

  // Raised outer circular bronze rim
  ctx.beginPath();
  ctx.arc(cx, cy, 236, 0, Math.PI * 2);
  ctx.strokeStyle = SACRED_COLORS.goldFoil;
  ctx.lineWidth = 28;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 222, 0, Math.PI * 2);
  ctx.strokeStyle = SACRED_COLORS.goldBright;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Square center hole ("Trời tròn Đất vuông") + raised inner square rim
  const holeSize = 96;
  const rimPad = 15;
  ctx.fillStyle = SACRED_COLORS.goldFoil;
  ctx.fillRect(
    cx - holeSize / 2 - rimPad,
    cy - holeSize / 2 - rimPad,
    holeSize + rimPad * 2,
    holeSize + rimPad * 2,
  );
  ctx.strokeStyle = SACRED_COLORS.goldBright;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(
    cx - holeSize / 2 - rimPad,
    cy - holeSize / 2 - rimPad,
    holeSize + rimPad * 2,
    holeSize + rimPad * 2,
  );

  // Dark void inside square center hole
  ctx.fillStyle = SACRED_COLORS.bgAbyss;
  ctx.fillRect(cx - holeSize / 2, cy - holeSize / 2, holeSize, holeSize);

  if (isObverse) {
    // Obverse (Dương): CẢNH (top) - HƯNG (bottom) - THÔNG (right) - BẢO (left)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 34px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif';
    ctx.fillStyle = SACRED_COLORS.goldBright;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 6;

    ctx.fillText('CẢNH', cx, 98);
    ctx.fillText('HƯNG', cx, 414);

    ctx.save();
    ctx.translate(414, cy);
    ctx.rotate(Math.PI / 2);
    ctx.fillText('THÔNG', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(98, cy);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('BẢO', 0, 0);
    ctx.restore();
    ctx.shadowBlur = 0;
  } else {
    // Reverse (Âm): Classical Đại Việt cloud & dragon-scroll auspicious relief arcs
    ctx.strokeStyle = SACRED_COLORS.goldBright;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let q = 0; q < 4; q += 1) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((q * Math.PI) / 2);
      ctx.beginPath();
      ctx.moveTo(-48, -124);
      ctx.bezierCurveTo(-24, -172, 24, -172, 48, -124);
      ctx.stroke();

      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(-28, -134, 14, 0, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(28, -134, 14, -Math.PI * 0.4, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
  }

  const tex = finalizeCanvasTexture(canvas, true);
  return setCachedTexture(key, tex, { isTextBearing: isObverse });
}

/**
 * Helper plaque texture for the 12 Khảo Giờ bronze oil-lamp pedestals.
 * STRICT BLINDNESS INVARIANT: When `isBlind` is true (`rectification.status === 'IN_PROGRESS'`),
 * renders ONLY Roman numerals I..XII with ZERO Earthly Branch names!
 */
export function createLampOrdinalTexture(
  index: number,
  isBlind: boolean,
  isTop: boolean,
): THREE.Texture {
  const norm = ((Math.trunc(index) % 12) + 12) % 12;
  const key = `lamp-ordinal:${norm}:${isBlind ? 'blind' : 'locked'}:${isTop ? 'top' : 'std'}`;
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const surface = createCanvas2D(256, 128);
  if (!surface) {
    return setCachedTexture(key, createSolidFallbackTexture(SACRED_COLORS.bgRecessed), {
      isTextBearing: true,
    });
  }

  const { canvas, ctx } = surface;
  ctx.fillStyle = isTop ? '#2C1B12' : '#18120D';
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = isTop ? SACRED_COLORS.goldBright : SACRED_COLORS.goldFoil;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 112);

  const roman = ROMAN_TWELVE[norm]!;
  const label = isBlind ? `KHẮC ${roman}` : `${roman} · ${(BRANCHES_VI[norm] ?? '').toUpperCase()}`;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  fitText(
    ctx,
    label,
    218,
    36,
    22,
    (px) => `700 ${px}px "Chiron Sung HK Variable", "LXGW WenKai TC", Georgia, serif`,
  );
  ctx.fillStyle = isTop ? SACRED_COLORS.goldBright : SACRED_COLORS.inkIvory;
  ctx.fillText(label, 128, 66);

  const tex = finalizeCanvasTexture(canvas, true);
  return setCachedTexture(key, tex, { isTextBearing: true });
}

function periodicNoiseHash(ix: number, iy: number, period: number): number {
  const wx = ((ix % period) + period) % period;
  const wy = ((iy % period) + period) % period;
  const n = Math.sin(wx * 127.1 + wy * 311.7 + period * 17.3) * 43758.5453123;
  return n - Math.floor(n);
}

function samplePeriodicValueNoise(u: number, v: number, period: number): number {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = periodicNoiseHash(ix, iy, period);
  const b = periodicNoiseHash(ix + 1, iy, period);
  const c = periodicNoiseHash(ix, iy + 1, period);
  const d = periodicNoiseHash(ix + 1, iy + 1, period);
  const ab = a + (b - a) * sx;
  const cd = c + (d - c) * sx;
  return ab + (cd - ab) * sy;
}

/**
 * 6. Pre-baked 256x256 seamlessly tileable incense mist noise texture.
 * Replaces live 8-octave per-fragment fbm() in SacredAtmosphere with 2 texture taps.
 */
export function createIncenseMistTexture(): THREE.Texture {
  const key = 'incense-mist:256';
  const cached = getCachedTexture(key);
  if (cached) return cached;

  const size = 256;
  const surface = createCanvas2D(size, size);
  if (!surface) {
    return setCachedTexture(key, createSolidFallbackTexture('#808080'), { pinned: true });
  }

  const { canvas, ctx } = surface;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const inv = 1 / size;

  for (let py = 0; py < size; py += 1) {
    const v = py * inv;
    for (let px = 0; px < size; px += 1) {
      const u = px * inv;
      const val =
        samplePeriodicValueNoise(u, v, 4) * 0.52 +
        samplePeriodicValueNoise(u, v, 8) * 0.26 +
        samplePeriodicValueNoise(u, v, 16) * 0.14 +
        samplePeriodicValueNoise(u, v, 32) * 0.08;
      const lum = Math.max(0, Math.min(255, Math.round(val * 255)));
      const idx = (py * size + px) * 4;
      data[idx] = lum;
      data[idx + 1] = lum;
      data[idx + 2] = lum;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = finalizeCanvasTexture(canvas, false);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return setCachedTexture(key, tex, { pinned: true });
}

/**
 * Disposes all cached procedural textures (safe for tests / context loss / full teardown).
 */
export function disposeProceduralTextures(): void {
  for (const tex of textureCache.values()) {
    tex.dispose();
  }
  textureCache.clear();
  textBearingKeys.clear();
  pinnedKeys.clear();
  updateSanctuaryDiag({ textureCacheSize: 0 });
}
