import { BRANCHES_VI } from './constants';
import type { WebTemporalViewModel } from '../types/viewModels';

export type SacredQualityTier = 'ultra' | 'balanced' | 'fallback-2d';

export interface SacredQualityProfile {
  tier: SacredQualityTier;
  dpr: [number, number];
  goldDustCount: number;
  incenseLayerCount: number;
  enableDynamicPointLight: boolean;
  enableOrbitPlaques3D: boolean;
}

export function detectSacredQualityProfile(prefersReducedMotion: boolean): SacredQualityProfile {
  if (typeof window === 'undefined') {
    return {
      tier: 'fallback-2d',
      dpr: [1, 1],
      goldDustCount: 0,
      incenseLayerCount: 0,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: false,
    };
  }

  const forceWebGL = Boolean(
    (window as unknown as { __VANMENH_FORCE_WEBGL__?: boolean }).__VANMENH_FORCE_WEBGL__,
  );
  if (
    prefersReducedMotion ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent ?? '')) ||
    (typeof navigator !== 'undefined' && navigator.webdriver === true && !forceWebGL)
  ) {
    return {
      tier: 'fallback-2d',
      dpr: [1, 1],
      goldDustCount: 0,
      incenseLayerCount: 0,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: false,
    };
  }

  // Probe WebGL support cleanly without leaving dangling contexts
  let hasWebGL = false;
  let isSoftwareRenderer = false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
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
      }
    }
  } catch {
    hasWebGL = false;
  }

  if (!hasWebGL) {
    return {
      tier: 'fallback-2d',
      dpr: [1, 1],
      goldDustCount: 0,
      incenseLayerCount: 0,
      enableDynamicPointLight: false,
      enableOrbitPlaques3D: false,
    };
  }

  const isSmallViewport = window.innerWidth < 768;
  const lowCores = typeof navigator !== 'undefined' && (navigator.hardwareConcurrency ?? 8) <= 4;

  if (isSmallViewport || lowCores || isSoftwareRenderer) {
    return {
      tier: 'balanced',
      dpr: [1, 1.35],
      goldDustCount: isSoftwareRenderer ? 220 : 650,
      incenseLayerCount: isSoftwareRenderer ? 1 : 2,
      enableDynamicPointLight: !isSoftwareRenderer,
      enableOrbitPlaques3D: true,
    };
  }

  return {
    tier: 'ultra',
    dpr: [1, 2],
    goldDustCount: 2200,
    incenseLayerCount: 4,
    enableDynamicPointLight: true,
    enableOrbitPlaques3D: true,
  };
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
  'Giờ Tý tĩnh lặng, hợp định tâm suy xét kế hoạch dài hạn và dưỡng thần.',
  'Giờ Sửu trầm ổn, thuận lợi chuẩn bị nền tảng và rà soát việc trọng sự.',
  'Giờ Dần dương khí khởi sinh, tốt cho khai mở ý tưởng và đặt mục tiêu mới.',
  'Giờ Mão thanh quang, hợp đọc sách, cầu học, giao tiếp ôn hòa và khởi sự sáng.',
  'Giờ Thìn vượng khí quy tụ, thuận lợi ký kết, quyết đoán công việc then chốt.',
  'Giờ Tỵ minh triết, hợp phân tích tài chính, tháo gỡ nút thắt chuyên môn.',
  'Giờ Ngọ nhật chính trung thiên, nên giữ tâm bình hòa, tránh nóng vội tranh biện.',
  'Giờ Mùi ôn nhu, thuận lợi kết nối quý nhân, vun đắp cộng sự và gia đạo.',
  'Giờ Thân linh hoạt, tốt cho di chuyển, thương thảo và xoay chuyển cục diện.',
  'Giờ Dậu thu liễm, hợp tổng kết thành quả trong ngày và chỉnh đốn sổ sách.',
  'Giờ Tuất an định, thuận lợi sum họp người thân và chiêm nghiệm nội tâm.',
  'Giờ Hợi thủy khí sâu lắng, hợp tĩnh tọa, đọc mệnh thư và nghỉ ngơi phục hồi.',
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
