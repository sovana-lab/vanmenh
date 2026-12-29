import { getAiWorkerBaseUrl } from './aiChartEvidence';
import { convertCalendar } from './apiClient';
import { getTurnstileToken } from './turnstile';

export type ChartScanMode = 'full_birth_data' | 'partial_palaces' | 'unrecognized';
export type ChartScanConfidence = 'high' | 'medium' | 'low';

export interface ChartScanBirthData {
  fullName?: string;
  gender?: 'male' | 'female';
  calendarMode?: 'solar' | 'lunar';
  year?: number;
  month?: number;
  day?: number;
  isLeapMonth?: boolean;
  hour?: number;
  minute?: number;
  shichenBranch?: number;
  hourCertaintyMode?: 'EXACT' | 'SHICHEN' | 'UNKNOWN';
  birthLocation?: string;
}

export interface ChartScanDetectedChart {
  menhBranch?: string;
  thanBranch?: string;
  menhStars?: string[];
  cucName?: string;
  banMenh?: string;
  amDuong?: string;
}

export interface ChartScanResult {
  ok: true;
  mode: ChartScanMode;
  confidence: ChartScanConfidence;
  provider?: string;
  birthData?: ChartScanBirthData;
  detectedChart?: ChartScanDetectedChart;
  detectedSourceSchool?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | null;
  visualCues?: string[];
  warnings: string[];
}

export interface CompressedChartImage {
  imageBase64: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
  approxBytes: number;
}

export interface ResolvedScannedBirthProfile {
  calendarMode: 'solar' | 'lunar';
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  gender: 'male' | 'female';
  fullName: string;
  isLeapMonth: boolean;
  birthTimeMode: 'EXACT' | 'SHICHEN' | 'UNKNOWN';
  warnings: string[];
}

const MAX_DIMENSION_PX = 1280;
const PRIMARY_JPEG_QUALITY = 0.82;
const FALLBACK_JPEG_QUALITY = 0.70;
const TARGET_MAX_BYTES = 650 * 1024;
const SCAN_TIMEOUT_MS = 25_000;
const SHICHEN_REPRESENTATIVE_HOUR = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22] as const;

const ALLOWED_IMAGE_MIME_RE = /^image\/(jpeg|jpg|png|webp|heic|heif|gif|bmp)$/i;

function computeApproxBytes(base64: string): number {
  if (!base64) return 0;
  let padding = 0;
  if (base64.endsWith('==')) padding = 2;
  else if (base64.endsWith('=')) padding = 1;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function stripDataUrlPrefix(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(',');
  return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
}

function fitWithinMaxDimension(
  srcWidth: number,
  srcHeight: number,
  maxDim: number,
): { width: number; height: number } {
  const safeW = Math.max(1, Math.round(srcWidth));
  const safeH = Math.max(1, Math.round(srcHeight));
  const largest = Math.max(safeW, safeH);
  if (largest <= maxDim) {
    return { width: safeW, height: safeH };
  }
  const scale = maxDim / largest;
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
  };
}

async function loadImageSource(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof globalThis.createImageBitmap === 'function') {
    const bitmap = await globalThis.createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      cleanup: () => {
        if (typeof bitmap.close === 'function') bitmap.close();
      },
    };
  }

  if (typeof Image === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    throw new Error('Trình duyệt không hỗ trợ xử lý ảnh trực tiếp. Vui lòng thử trình duyệt khác.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc tệp ảnh đã chọn.'));
      el.src = objectUrl;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Compresses and resizes a chart image client-side before sending it in RAM to `/ai/scan-chart`.
 * Max dimension 1280px, JPEG quality 0.82 (falls back to 0.70 when > 650 KB).
 */
export async function compressChartImage(file: File): Promise<CompressedChartImage> {
  if (!file || !file.type || !ALLOWED_IMAGE_MIME_RE.test(file.type.trim())) {
    throw new Error('Vui lòng chọn tệp ảnh hợp lệ (JPEG, PNG hoặc WebP).');
  }

  const loaded = await loadImageSource(file);
  try {
    const { width, height } = fitWithinMaxDimension(
      loaded.width,
      loaded.height,
      MAX_DIMENSION_PX,
    );
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Không thể khởi tạo bộ nén ảnh trên trình duyệt.');
    }

    // Fill white background so transparent PNGs render cleanly as JPEG.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(loaded.source, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', PRIMARY_JPEG_QUALITY);
    let imageBase64 = stripDataUrlPrefix(dataUrl);
    let approxBytes = computeApproxBytes(imageBase64);

    if (approxBytes > TARGET_MAX_BYTES) {
      dataUrl = canvas.toDataURL('image/jpeg', FALLBACK_JPEG_QUALITY);
      imageBase64 = stripDataUrlPrefix(dataUrl);
      approxBytes = computeApproxBytes(imageBase64);
    }

    if (!imageBase64) {
      throw new Error('Không thể nén ảnh lá số. Vui lòng thử ảnh khác.');
    }

    return {
      imageBase64,
      mimeType: 'image/jpeg',
      width,
      height,
      approxBytes,
    };
  } finally {
    loaded.cleanup();
  }
}

/**
 * Sends a compressed chart image to the Cloudflare Worker vision scanner (`POST /ai/scan-chart`).
 * Images are processed in RAM only and never logged or stored.
 */
export async function scanChartImage(
  file: File,
  signal?: AbortSignal,
): Promise<ChartScanResult> {
  const compressed = await compressChartImage(file);
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const baseUrl = getAiWorkerBaseUrl().replace(/\/+$/, '');
  const turnstileToken = await getTurnstileToken('ai_synthesize', signal).catch(() => null);
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const timeoutCtrl = new AbortController();
  const onExternalAbort = () => timeoutCtrl.abort();
  let timedOut = false;
  if (signal) {
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }
  const timer = globalThis.setTimeout(() => {
    timedOut = true;
    timeoutCtrl.abort();
  }, SCAN_TIMEOUT_MS);

  try {
    const resp = await globalThis.fetch(`${baseUrl}/ai/scan-chart`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        imageBase64: compressed.imageBase64,
        mimeType: compressed.mimeType,
        ...(turnstileToken ? { turnstileToken } : {}),
      }),
      signal: timeoutCtrl.signal,
    });

    let payload: unknown = null;
    try {
      payload = await resp.json();
    } catch {
      payload = null;
    }

    if (!resp.ok) {
      const serverMsg =
        payload &&
        typeof payload === 'object' &&
        'error' in payload &&
        typeof (payload as { error?: unknown }).error === 'string'
          ? (payload as { error: string }).error
          : '';
      if (resp.status === 413) {
        throw new Error(serverMsg || 'Ảnh quá lớn. Vui lòng chọn ảnh nhỏ hơn 1.5 MB.');
      }
      if (resp.status === 429) {
        throw new Error(serverMsg || 'Bạn quét ảnh quá nhanh. Vui lòng thử lại sau ít phút.');
      }
      if (resp.status === 403) {
        throw new Error(serverMsg || 'Xác minh bảo mật chưa hoàn tất. Vui lòng thử lại.');
      }
      throw new Error(serverMsg || `Không thể quét ảnh lúc này (HTTP ${resp.status}).`);
    }

    if (
      !payload ||
      typeof payload !== 'object' ||
      (payload as { ok?: unknown }).ok !== true ||
      !['full_birth_data', 'partial_palaces', 'unrecognized'].includes(
        String((payload as { mode?: unknown }).mode),
      )
    ) {
      throw new Error('Phản hồi từ dịch vụ quét ảnh không hợp lệ.');
    }

    const data = payload as ChartScanResult;
    return {
      ...data,
      warnings: Array.isArray(data.warnings) ? data.warnings : [],
    };
  } catch (err) {
    if (timedOut && !signal?.aborted) {
      throw new Error('Quá thời gian quét ảnh lá số (25 giây). Vui lòng thử lại.');
    }
    throw err;
  } finally {
    globalThis.clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * Converts a confirmed `ChartScanResult` into a deterministic birth profile ready for casting.
 * If the scanned date is Lunar-only, converts Lunar -> Solar via `/api/calendar/convert`
 * and preserves a clear Vietnamese warning if conversion fails.
 */
export async function resolveScannedBirthProfile(
  scan: ChartScanResult,
  signal?: AbortSignal,
): Promise<ResolvedScannedBirthProfile> {
  const bd = scan.birthData;
  if (
    !bd ||
    typeof bd.year !== 'number' ||
    typeof bd.month !== 'number' ||
    typeof bd.day !== 'number'
  ) {
    throw new Error('Kết quả quét chưa có đủ ngày/tháng/năm sinh để an sao.');
  }

  const warnings = Array.isArray(scan.warnings) ? [...scan.warnings] : [];
  const gender: 'male' | 'female' = bd.gender === 'female' ? 'female' : 'male';
  const fullName = typeof bd.fullName === 'string' ? bd.fullName.trim() : '';
  const isLeapMonth = Boolean(bd.isLeapMonth);

  let hour = 12;
  let minute = 0;
  let birthTimeMode: 'EXACT' | 'SHICHEN' | 'UNKNOWN' = 'UNKNOWN';

  if (
    bd.hourCertaintyMode === 'EXACT' &&
    typeof bd.hour === 'number' &&
    bd.hour >= 0 &&
    bd.hour <= 23
  ) {
    hour = Math.trunc(bd.hour);
    minute =
      typeof bd.minute === 'number' && bd.minute >= 0 && bd.minute <= 59
        ? Math.trunc(bd.minute)
        : 0;
    birthTimeMode = 'EXACT';
  } else if (
    typeof bd.shichenBranch === 'number' &&
    Number.isInteger(bd.shichenBranch) &&
    bd.shichenBranch >= 0 &&
    bd.shichenBranch <= 11
  ) {
    hour = SHICHEN_REPRESENTATIVE_HOUR[bd.shichenBranch]!;
    minute = 0;
    birthTimeMode = 'SHICHEN';
  } else if (typeof bd.hour === 'number' && bd.hour >= 0 && bd.hour <= 23) {
    hour = Math.trunc(bd.hour);
    minute =
      typeof bd.minute === 'number' && bd.minute >= 0 && bd.minute <= 59
        ? Math.trunc(bd.minute)
        : 0;
    birthTimeMode = bd.hourCertaintyMode ?? 'EXACT';
  }

  let calendarMode: 'solar' | 'lunar' = bd.calendarMode === 'lunar' ? 'lunar' : 'solar';
  let year = Math.trunc(bd.year);
  let month = Math.trunc(bd.month);
  let day = Math.trunc(bd.day);
  let resolvedLeap = isLeapMonth;

  if (calendarMode === 'lunar') {
    try {
      const converted = await convertCalendar(
        {
          mode: 'lunar-to-solar',
          year,
          month,
          day,
          isLeapMonth,
        },
        signal,
      );
      if (
        converted?.solar &&
        Number.isFinite(converted.solar.year) &&
        Number.isFinite(converted.solar.month) &&
        Number.isFinite(converted.solar.day)
      ) {
        calendarMode = 'solar';
        year = converted.solar.year;
        month = converted.solar.month;
        day = converted.solar.day;
        resolvedLeap = false;
      } else {
        warnings.push(
          'Không thể quy đổi Âm lịch sang Dương lịch tự động. Vui lòng kiểm tra lại ngày sinh.',
        );
      }
    } catch {
      warnings.push(
        'Chưa thể quy đổi Âm lịch sang Dương lịch do lỗi kết nối. Giữ nguyên ngày Âm lịch để bạn đối chiếu.',
      );
    }
  }

  return {
    calendarMode,
    year,
    month,
    day,
    hour,
    minute,
    gender,
    fullName,
    isLeapMonth: resolvedLeap,
    birthTimeMode,
    warnings,
  };
}
