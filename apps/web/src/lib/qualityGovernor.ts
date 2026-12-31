import { BRANCHES_VI } from './constants';
import { updateSanctuaryDiag } from './stageAnchor';
import type { WebTemporalViewModel } from '../types/viewModels';

export type SacredQualityTier = 'ultra' | 'balanced' | 'mobile-lite' | 'fallback-2d';
export type GraphicsQualityMode = 'high' | 'medium' | 'low';

export const GRAPHICS_QUALITY_STORAGE_KEY = 'vanmenh.graphicsQuality.v1';
const REDUCED_MOTION_MEDIA_QUERY = '(prefers-reduced-motion: reduce)';

export function readPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches;
}

const graphicsQualityListeners = new Set<(mode: GraphicsQualityMode) => void>();

export function normalizeGraphicsQuality(raw: unknown): GraphicsQualityMode | null {
  if (raw === 'high' || raw === 'medium' || raw === 'low') return raw;
  return null;
}

export function applyGraphicsQualityToDocument(mode: GraphicsQualityMode | null): void {
  if (typeof document === 'undefined') return;
  if (mode) {
    document.documentElement.dataset.graphicsQuality = mode;
  } else {
    delete document.documentElement.dataset.graphicsQuality;
  }
}

export function readStoredGraphicsQuality(): GraphicsQualityMode | null {
  if (typeof window === 'undefined') return null;
  try {
    return normalizeGraphicsQuality(window.localStorage.getItem(GRAPHICS_QUALITY_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function writeStoredGraphicsQuality(mode: GraphicsQualityMode): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GRAPHICS_QUALITY_STORAGE_KEY, mode);
    } catch {
      // Ignore storage quota / private mode failures
    }
  }
  applyGraphicsQualityToDocument(mode);
  for (const listener of graphicsQualityListeners) {
    try {
      listener(mode);
    } catch {
      // Ignore subscriber error
    }
  }
}

export function subscribeGraphicsQuality(listener: (mode: GraphicsQualityMode) => void): () => void {
  graphicsQualityListeners.add(listener);
  return () => {
    graphicsQualityListeners.delete(listener);
  };
}

export function resolveEffectiveGraphicsQuality(prefersReducedMotion: boolean): GraphicsQualityMode {
  const stored = readStoredGraphicsQuality();
  if (stored) {
    if (typeof document !== 'undefined' && document.documentElement.dataset.graphicsQuality !== stored) {
      applyGraphicsQualityToDocument(stored);
    }
    return stored;
  }
  if (prefersReducedMotion) return 'low';
  if (typeof window !== 'undefined') {
    const isSmallOrTouch =
      window.innerWidth < 768 ||
      (window.matchMedia?.('(pointer: coarse)')?.matches ?? false);
    if (isSmallOrTouch) return 'medium';
  }
  return 'high';
}

export interface SacredQualityProfile {
  tier: SacredQualityTier;
  dpr: [number, number];
  enableAntialias: boolean;
  goldDustCount: number;
  incenseLayerCount: number;
  enableDynamicPointLight: boolean;
  enableOrbitPlaques3D: boolean;
}

interface WebGLProbeResult {
  hasWebGL: boolean;
  isSoftwareRenderer: boolean;
  isBudgetGpu: boolean;
}

let cachedWebGLProbe: WebGLProbeResult | null = null;

export function resetWebGLProbeCacheForTests(): void {
  cachedWebGLProbe = null;
}

function probeWebGLSupport(): WebGLProbeResult {
  if (cachedWebGLProbe) {
    return cachedWebGLProbe;
  }

  let hasWebGL = false;
  let isSoftwareRenderer = false;
  let isBudgetGpu = false;
  let gl: WebGLRenderingContext | null = null;
  try {
    const canvas = document.createElement('canvas');
    gl =
      (canvas.getContext('webgl2', { powerPreference: 'high-performance' }) as WebGLRenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (gl) {
      hasWebGL = true;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '').toLowerCase();
        if (renderer.includes('swiftshader') || renderer.includes('llvmpipe') || renderer.includes('basic render')) {
          isSoftwareRenderer = true;
        }
        if (/powervr|mali-t|mali-g5|adreno(?:\s*\(tm\))?\s*(?:5\d{2}|6[01]\d)\b/.test(renderer)) {
          isBudgetGpu = true;
        }
      }
    }
  } catch {
    hasWebGL = false;
  } finally {
    try {
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      // Ignore probe context teardown errors
    }
  }

  cachedWebGLProbe = { hasWebGL, isSoftwareRenderer, isBudgetGpu };
  return cachedWebGLProbe;
}

export function detectSacredQualityProfile(prefersReducedMotion: boolean): SacredQualityProfile {
  const commit = (profile: SacredQualityProfile): SacredQualityProfile => {
    updateSanctuaryDiag({ qualityTier: profile.tier });
    return profile;
  };

  if (typeof window === 'undefined') {
    return commit({
      tier: 'fallback-2d',
      dpr: [1, 1],
      enableAntialias: false,
      goldDustCount: 0,
      incenseLayerCount: 0,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: false,
    });
  }

  const forceWebGL = Boolean(
    (window as unknown as { __VANMENH_FORCE_WEBGL__?: boolean }).__VANMENH_FORCE_WEBGL__,
  );
  const storedOverride = readStoredGraphicsQuality();
  if (storedOverride) {
    applyGraphicsQualityToDocument(storedOverride);
  }

  if (
    prefersReducedMotion ||
    storedOverride === 'low' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent ?? '')) ||
    (typeof navigator !== 'undefined' && navigator.webdriver === true && !forceWebGL)
  ) {
    return commit({
      tier: 'fallback-2d',
      dpr: [1, 1],
      enableAntialias: false,
      goldDustCount: 0,
      incenseLayerCount: 0,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: false,
    });
  }

  const { hasWebGL, isSoftwareRenderer, isBudgetGpu } = probeWebGLSupport();

  if (!hasWebGL) {
    return commit({
      tier: 'fallback-2d',
      dpr: [1, 1],
      enableAntialias: false,
      goldDustCount: 0,
      incenseLayerCount: 0,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: false,
    });
  }

  // Hardware safety ceilings: budget GPUs (e.g. PowerVR GE8320 on Galaxy A03s) and
  // software renderers must never run 2200 particles + 2x MSAA even with storedOverride === 'high'.
  if (isBudgetGpu) {
    return commit({
      tier: 'mobile-lite',
      dpr: [1, 1],
      enableAntialias: false,
      goldDustCount: 100,
      incenseLayerCount: 0,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: true,
    });
  }

  if (isSoftwareRenderer) {
    return commit({
      tier: 'balanced',
      dpr: [1, 1.25],
      enableAntialias: false,
      goldDustCount: 140,
      incenseLayerCount: 0,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: true,
    });
  }

  if (storedOverride === 'high') {
    return commit({
      tier: 'ultra',
      dpr: [1, 2],
      enableAntialias: true,
      goldDustCount: 2200,
      incenseLayerCount: 4,
      enableDynamicPointLight: true,
      enableOrbitPlaques3D: true,
    });
  }

  if (storedOverride === 'medium') {
    return commit({
      tier: 'balanced',
      dpr: [1, 1.5],
      enableAntialias: true,
      goldDustCount: 260,
      incenseLayerCount: 1,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: true,
    });
  }

  const isSmallViewport = window.innerWidth < 768;
  const isCoarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const lowMemory =
    typeof navigator !== 'undefined' &&
    ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;
  const lowCores = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 8) <= 4;

  // ponytail: restrict mobile-lite to genuine budget GPUs or <=4GB touch devices so Retina iPhones keep crisp 2x MSAA
  if ((isSmallViewport || isCoarsePointer) && lowMemory) {
    return commit({
      tier: 'mobile-lite',
      dpr: [1, 1],
      enableAntialias: false,
      goldDustCount: 100,
      incenseLayerCount: 0,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: true,
    });
  }

  if (isSmallViewport || isCoarsePointer || lowCores) {
    return commit({
      tier: 'balanced',
      dpr: [1, 2],
      enableAntialias: true,
      goldDustCount: isSmallViewport ? 180 : 280,
      incenseLayerCount: isSmallViewport || isCoarsePointer ? 0 : 1,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: true,
    });
  }

  return commit({
    tier: 'ultra',
    dpr: [1, 2],
    enableAntialias: true,
    goldDustCount: 2200,
    incenseLayerCount: 4,
    enableDynamicPointLight: true,
    enableOrbitPlaques3D: true,
  });
}

export interface LiveThienThoiSnapshot {
  solarDateLabel: string;
  lunarDateLabel: string;
  yearCanChiVi: string;
  monthCanChiVi: string;
  dayCanChiVi: string;
  hourCanChiVi: string;
  solarTermVi: string;
  shichenBranch: number;
  shichenNameVi: string;
  auspiciousGuidanceVi: string;
  temporal: WebTemporalViewModel | null;
}

const AUSPICIOUS_BY_BRANCH: readonly string[] = [
  'Giờ Tý âm cực sinh dương — tĩnh tâm thu thần, thích hợp cân nhắc đại kế dài lâu và giữ giấc ngủ sâu.',
  'Giờ Sửu đất lạnh khí trầm — hợp củng cố nền tảng, rà soát sổ sách và chuẩn bị chu đáo cho việc trọng.',
  'Giờ Dần dương khí mới khởi — cát lợi để khơi mở ý niệm mới, lập định hướng rõ ràng cho chặng đường tới.',
  'Giờ Mão bình minh thanh quang — thuận lợi đọc sách, trao đổi thiện chí, khởi đầu công việc trong tâm thế sáng suốt.',
  'Giờ Thìn long khí quy tụ — đắc thời để quyết đoán việc then chốt, ký kết và triển khai kế hoạch chủ lực.',
  'Giờ Tỵ hỏa minh trí sáng — thích hợp phân tích dòng tiền, gỡ nút thắt chuyên môn và xử lý việc đòi hỏi tỉnh táo.',
  'Giờ Ngọ nhật chính trung thiên — dương khí cực thịnh, nên giữ lòng bình hòa, chớ nóng vội tranh biện.',
  'Giờ Mùi thổ khí ôn nhu — hợp kết nối quý nhân, chăm lo hòa khí cộng sự và gìn giữ sự ấm êm gia đạo.',
  'Giờ Thân kim khí linh hoạt — thuận lợi cho di chuyển, thương thảo và xoay chuyển thế cục khi gặp biến.',
  'Giờ Dậu khí thu về gốc — thích hợp tổng kết thành quả trong ngày, thu vén việc dang dở và giữ nếp kỷ luật.',
  'Giờ Tuất tĩnh tại an cư — hợp quây quần người thân, lắng nghe nội tâm và buông bớt muộn phiền ban ngày.',
  'Giờ Hợi thủy khí sâu lắng — thuận lợi tĩnh tọa, chiêm nghiệm mệnh thư và dưỡng sức cho chu kỳ ngày mới.',
];

export function createFallbackThienThoi(now = new Date()): LiveThienThoiSnapshot {
  const vnWall = new Date(now.getTime() + 7 * 3600_000);
  const y = vnWall.getUTCFullYear();
  const m = vnWall.getUTCMonth() + 1;
  const d = vnWall.getUTCDate();
  const hh = vnWall.getUTCHours();
  const mm = vnWall.getUTCMinutes();
  const solarDateLabel = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const branch = Math.floor(((hh + 1) % 24) / 2);
  const branchName = BRANCHES_VI[branch] ?? 'Tý';

  return {
    solarDateLabel,
    lunarDateLabel: 'Lịch Thiên Văn Đại Việt',
    yearCanChiVi: 'Đang đồng bộ',
    monthCanChiVi: 'Đang đồng bộ',
    dayCanChiVi: 'Nhật Lệnh',
    hourCanChiVi: `Giờ ${branchName}`,
    solarTermVi: 'Thiên Thời',
    shichenBranch: branch,
    shichenNameVi: branchName,
    auspiciousGuidanceVi: AUSPICIOUS_BY_BRANCH[branch] ?? AUSPICIOUS_BY_BRANCH[0]!,
    temporal: null,
  };
}

if (typeof document !== 'undefined') {
  const initialStoredQuality = readStoredGraphicsQuality();
  if (initialStoredQuality) {
    applyGraphicsQualityToDocument(initialStoredQuality);
  }
}
