import {
  isValidCivilDate,
  normalizeBirthTemporal,
  resolveLocation,
  type CalendarMode,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import { ensureServerDataReady } from './_lib/data.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from './_lib/http.js';
import {
  buildQimenClassicalAnalysis,
  computeGateRelation,
  detectNguBatNgoThoi,
  getOppositePalaceSafe,
  KHAC_UNG_TABLE,
  NGU_BAT_NGO_THOI_MAP,
  normalizeEffectivePalace,
  parseQimenIntent,
  QIMEN_ACTIVE_STEMS,
  QIMEN_INTENT_LABELS_VI,
  STEM_TOMB_PALACES,
  VALID_QIMEN_INTENTS,
  type KhacUngSpec,
  type QimenCenterPalaceInfo,
  type QimenClassicalAnalysis,
  type QimenCuuDonId,
  type QimenCuuDonItem,
  type QimenDirectionRecommendation,
  type QimenGateRelation,
  type QimenGateRelationCode,
  type QimenIntent,
  type QimenKhacUngHighlight,
  type QimenKhacUngMatch,
  type QimenKichHinhItem,
  type QimenNguBatNgoThoi,
  type QimenNhapMoItem,
  type QimenPalaceAnalysis,
  type QimenPolarity,
  type QimenStructuralPatterns,
  type QimenTamKyDacSuItem,
  type QimenTuanKhongEffect,
  type QimenWasmChart,
  type QimenWasmPalace,
  type QimenWasmPillar,
} from './_lib/qimenAnalysis.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';
import { computeServerThienThoi, type ServerThienThoiPayload } from './_lib/thienThoi.js';
import { callQimenWasmFromTemporal } from './_lib/westEngine.js';

export {
  buildQimenClassicalAnalysis,
  computeGateRelation,
  detectNguBatNgoThoi,
  getOppositePalaceSafe,
  KHAC_UNG_TABLE,
  NGU_BAT_NGO_THOI_MAP,
  normalizeEffectivePalace,
  parseQimenIntent,
  QIMEN_ACTIVE_STEMS,
  QIMEN_INTENT_LABELS_VI,
  STEM_TOMB_PALACES,
  VALID_QIMEN_INTENTS,
  type KhacUngSpec,
  type QimenCenterPalaceInfo,
  type QimenClassicalAnalysis,
  type QimenCuuDonId,
  type QimenCuuDonItem,
  type QimenDirectionRecommendation,
  type QimenGateRelation,
  type QimenGateRelationCode,
  type QimenIntent,
  type QimenKhacUngHighlight,
  type QimenKhacUngMatch,
  type QimenKichHinhItem,
  type QimenNguBatNgoThoi,
  type QimenNhapMoItem,
  type QimenPalaceAnalysis,
  type QimenPolarity,
  type QimenStructuralPatterns,
  type QimenTamKyDacSuItem,
  type QimenTuanKhongEffect,
  type QimenWasmChart,
  type QimenWasmPalace,
  type QimenWasmPillar,
};

export interface ThienThoiWithQimenResponse extends ServerThienThoiPayload {
  intent: QimenIntent;
  qimen: QimenWasmChart;
  qimenAnalysis: QimenClassicalAnalysis;
}

const VALID_CALENDAR_MODES: ReadonlySet<CalendarMode> = new Set([
  'VN_HISTORICAL',
  'VN_UTC7',
  'CN_UTC8',
]);

const MIN_TIMESTAMP_MS = Date.UTC(1900, 0, 1, 0, 0, 0, 0);
const MAX_TIMESTAMP_MS = Date.UTC(2100, 11, 31, 23, 59, 59, 999);
const MAX_LOCATION_CHARS = 120;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F-\u009F]/u;
const DATE_YYYY_MM_DD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_HH_MM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

interface ParsedQimenRequestParams {
  intent: QimenIntent;
  timestampMs: number | undefined;
  dateParts: { year: number; month: number; day: number } | undefined;
  timeParts: { hour: number; minute: number } | undefined;
  location: string;
  calendarMode: CalendarMode;
}

function validateAndParseRequestParams(raw: {
  intent?: unknown;
  timestampMs?: unknown;
  date?: unknown;
  time?: unknown;
  location?: unknown;
  calendarMode?: unknown;
  timestampFromQuery: boolean;
}): { ok: true; data: ParsedQimenRequestParams } | { ok: false; response: Response } {
  // 1. intent
  let intent: QimenIntent = 'tong-quat';
  if (raw.intent !== undefined) {
    if (typeof raw.intent !== 'string') {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'intent' phải là chuỗi hợp lệ (tong-quat, tong-quan, xuat-hanh, cau-tai, cong-danh, dam-phan, ky-ket, thi-cu).",
        ),
      };
    }
    const parsedIntent = parseQimenIntent(raw.intent);
    if (!parsedIntent) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Giá trị 'intent' không hợp lệ. Chỉ chấp nhận: tong-quat, tong-quan, xuat-hanh, cau-tai, cong-danh, dam-phan, ky-ket, thi-cu.",
        ),
      };
    }
    intent = parsedIntent;
  }

  // 2. timestampMs
  let timestampMs: number | undefined;
  if (raw.timestampMs !== undefined) {
    let parsedTs: number;
    if (raw.timestampMs === null) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'timestampMs' phải là số nguyên hợp lệ.",
        ),
      };
    }
    if (raw.timestampMs !== '' && raw.timestampFromQuery && typeof raw.timestampMs === 'string') {
      const trimmedTs = raw.timestampMs.trim();
      if (!/^-?\d+$/.test(trimmedTs)) {
        return {
          ok: false,
          response: errorResponse(
            400,
            'VALIDATION_ERROR',
            "Tham số 'timestampMs' phải là số nguyên UTC hợp lệ.",
          ),
        };
      }
      parsedTs = Number(trimmedTs);
    } else if (typeof raw.timestampMs === 'number') {
      parsedTs = raw.timestampMs;
    } else {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'timestampMs' phải là số nguyên hợp lệ.",
        ),
      };
    }

    if (
      !Number.isFinite(parsedTs) ||
      !Number.isInteger(parsedTs) ||
      !Number.isSafeInteger(parsedTs) ||
      parsedTs < MIN_TIMESTAMP_MS ||
      parsedTs > MAX_TIMESTAMP_MS
    ) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          'Mốc timestampMs phải nằm trong khoảng năm 1900–2100 UTC.',
        ),
      };
    }
    timestampMs = parsedTs;
  }

  // 3. date
  let dateParts: { year: number; month: number; day: number } | undefined;
  if (raw.date !== undefined) {
    if (typeof raw.date !== 'string') {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'date' phải là chuỗi định dạng YYYY-MM-DD.",
        ),
      };
    }
    const trimmedDate = raw.date.trim();
    const match = DATE_YYYY_MM_DD_RE.exec(trimmedDate);
    if (!match) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'date' phải đúng định dạng YYYY-MM-DD.",
        ),
      };
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year < 1900 || year > 2100 || !isValidCivilDate(year, month, day)) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          'Ngày Dương lịch không hợp lệ hoặc nằm ngoài phạm vi 1900–2100.',
        ),
      };
    }
    dateParts = { year, month, day };
  }

  // 4. time
  let timeParts: { hour: number; minute: number } | undefined;
  if (raw.time !== undefined) {
    if (typeof raw.time !== 'string') {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'time' phải là chuỗi định dạng HH:MM.",
        ),
      };
    }
    const trimmedTime = raw.time.trim();
    const match = TIME_HH_MM_RE.exec(trimmedTime);
    if (!match) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'time' phải đúng định dạng HH:MM (00:00–23:59).",
        ),
      };
    }
    timeParts = { hour: Number(match[1]), minute: Number(match[2]) };
  }

  // 5. location
  let location = 'Hà Nội';
  if (raw.location !== undefined) {
    if (typeof raw.location !== 'string' || CONTROL_CHAR_RE.test(raw.location)) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'location' chứa ký tự không hợp lệ.",
        ),
      };
    }
    const trimmedLoc = raw.location.trim();
    if (!trimmedLoc || trimmedLoc.length > MAX_LOCATION_CHARS) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          `Địa danh phải có độ dài từ 1 đến ${MAX_LOCATION_CHARS} ký tự.`,
        ),
      };
    }
    location = trimmedLoc;
  }

  // 6. calendarMode
  let calendarMode: CalendarMode = 'VN_HISTORICAL';
  if (raw.calendarMode !== undefined) {
    if (typeof raw.calendarMode !== 'string') {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'calendarMode' phải là chuỗi hợp lệ.",
        ),
      };
    }
    const trimmedMode = raw.calendarMode.trim();
    if (!VALID_CALENDAR_MODES.has(trimmedMode as CalendarMode)) {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'calendarMode' chỉ chấp nhận: VN_HISTORICAL, VN_UTC7, CN_UTC8.",
        ),
      };
    }
    calendarMode = trimmedMode as CalendarMode;
  }

  return {
    ok: true,
    data: {
      intent,
      timestampMs,
      dateParts,
      timeParts,
      location,
      calendarMode,
    },
  };
}

function normalizeInstantForLocation(
  instantMs: number,
  location: string,
  calendarMode: CalendarMode,
): NormalizedBirthTemporal {
  const initialOffsetMs = calendarMode === 'CN_UTC8' ? 28_800_000 : 25_200_000;
  const wallFromMs = (ms: number) => {
    const d = new Date(ms);
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
      hour: d.getUTCHours(),
      minute: d.getUTCMinutes(),
      second: d.getUTCSeconds(),
    };
  };

  const first = normalizeBirthTemporal({
    ...wallFromMs(instantMs + initialOffsetMs),
    location,
    calendarMode,
  });

  const resolvedOffsetMs = first.timezone.utcOffsetSeconds * 1000;
  if (resolvedOffsetMs === initialOffsetMs) {
    return first;
  }
  return normalizeBirthTemporal({
    ...wallFromMs(instantMs + resolvedOffsetMs),
    location,
    calendarMode,
  });
}

function synchronizeThienThoiWithTemporal(
  thienThoi: ServerThienThoiPayload,
  temporal: NormalizedBirthTemporal,
): ServerThienThoiPayload {
  const yearLabel = temporal.pillars.baziYearPillar.labelVi;
  const monthLabel = temporal.pillars.baziMonthPillar.labelVi;
  const dayLabel = temporal.pillars.dayPillar.labelVi;
  const hourLabel = temporal.pillars.hourPillar.labelVi;
  const shichenBranch = temporal.pillars.hourPillar.branchIndex;
  const shichenNameVi = temporal.pillars.hourPillar.branchVi;
  const solarTermVi = temporal.solarTerm.termNameVi || thienThoi.solarTermVi;

  return {
    ...thienThoi,
    canChiYear: yearLabel,
    canChiMonth: monthLabel,
    canChiDay: dayLabel,
    canChiHour: hourLabel,
    yearCanChiVi: yearLabel,
    monthCanChiVi: monthLabel,
    dayCanChiVi: dayLabel,
    hourCanChiVi: hourLabel,
    shichenBranch,
    shichenNameVi,
    shichenLabel: `Giờ ${shichenNameVi} (${hourLabel})`,
    solarTerm: solarTermVi,
    solarTermVi,
    temporal,
  };
}

function resolveThienThoiAndTemporal(params: ParsedQimenRequestParams): {
  thienThoi: ServerThienThoiPayload;
  temporal: NormalizedBirthTemporal;
} {
  // Verify location cleanly via sovana-geo-time before computing
  resolveLocation(params.location);

  if (params.dateParts) {
    const hour = params.timeParts?.hour ?? 12;
    const minute = params.timeParts?.minute ?? 0;
    const temporal = normalizeBirthTemporal({
      year: params.dateParts.year,
      month: params.dateParts.month,
      day: params.dateParts.day,
      hour,
      minute,
      location: params.location,
      calendarMode: params.calendarMode,
    });
    const rawThienThoi = computeServerThienThoi(temporal.trueSolarTime.instantUnixMs);
    return { thienThoi: synchronizeThienThoiWithTemporal(rawThienThoi, temporal), temporal };
  }

  if (params.timestampMs === undefined && params.timeParts) {
    const nowThienThoi = computeServerThienThoi(Date.now());
    const dateMatch = DATE_YYYY_MM_DD_RE.exec(nowThienThoi.solarDate);
    if (dateMatch) {
      const temporal = normalizeBirthTemporal({
        year: Number(dateMatch[1]),
        month: Number(dateMatch[2]),
        day: Number(dateMatch[3]),
        hour: params.timeParts.hour,
        minute: params.timeParts.minute,
        location: params.location,
        calendarMode: params.calendarMode,
      });
      const rawThienThoi = computeServerThienThoi(temporal.trueSolarTime.instantUnixMs);
      return { thienThoi: synchronizeThienThoiWithTemporal(rawThienThoi, temporal), temporal };
    }
  }

  const targetMs = params.timestampMs ?? Date.now();
  const rawThienThoi = computeServerThienThoi(targetMs);
  const temporal =
    params.location === 'Hà Nội' &&
    params.calendarMode === 'VN_HISTORICAL' &&
    rawThienThoi.temporal !== null
      ? rawThienThoi.temporal
      : normalizeInstantForLocation(targetMs, params.location, params.calendarMode);

  return { thienThoi: synchronizeThienThoiWithTemporal(rawThienThoi, temporal), temporal };
}

function isKnownValidationError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message;
  return (
    msg.startsWith('Unable to resolve Vietnam location') ||
    msg.startsWith('Invalid location') ||
    msg.startsWith('Invalid calendarMode') ||
    msg.startsWith('Invalid civil') ||
    msg.startsWith('Location coordinates') ||
    msg.startsWith('Timestamp ')
  );
}

async function handleQimenRequest(params: ParsedQimenRequestParams): Promise<Response> {
  try {
    await ensureServerDataReady();
    const { thienThoi, temporal } = resolveThienThoiAndTemporal(params);
    const qimen = callQimenWasmFromTemporal(temporal) as unknown as QimenWasmChart;
    const qimenAnalysis = buildQimenClassicalAnalysis(qimen, params.intent);
    const payload: ThienThoiWithQimenResponse = {
      ...thienThoi,
      temporal,
      intent: params.intent,
      qimen,
      qimenAnalysis,
    };
    return jsonResponse(payload);
  } catch (err) {
    if (isKnownValidationError(err)) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'Không thể phân giải địa danh hoặc mốc thời gian đầu vào.',
      );
    }
    return errorResponse(
      500,
      'INTERNAL_ERROR',
      'Không thể tính toán Thiên Thời và Kỳ Môn từ dữ liệu đầu vào.',
    );
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'POST') {
      return methodNotAllowed(['GET', 'POST']);
    }

    if (request.method === 'POST') {
      const originErr = enforceSameOriginForWebUi(request);
      if (originErr) return originErr;
      const limited = await checkRateLimitAsync(request, 'thien-thoi');
      if (limited) return limited;

      const bodyCheck = await readJsonBody(request, 16 * 1024);
      if (!bodyCheck.ok) return bodyCheck.response;

      const parsed = validateAndParseRequestParams({
        intent: bodyCheck.data.intent,
        timestampMs: bodyCheck.data.timestampMs,
        date: bodyCheck.data.date,
        time: bodyCheck.data.time,
        location: bodyCheck.data.location,
        calendarMode: bodyCheck.data.calendarMode,
        timestampFromQuery: false,
      });
      if (!parsed.ok) return parsed.response;

      return handleQimenRequest(parsed.data);
    }

    // GET
    const limited = await checkRateLimitAsync(request, 'thien-thoi');
    if (limited) return limited;

    let url: URL;
    try {
      url = new URL(request.url, 'http://localhost');
    } catch {
      return errorResponse(400, 'INVALID_URL', 'URL truy vấn không hợp lệ.');
    }

    const includeQimenParam = url.searchParams.get('includeQimen');
    if (includeQimenParam !== '1' && includeQimenParam !== 'true') {
      try {
        await ensureServerDataReady();
        return jsonResponse(computeServerThienThoi(Date.now()));
      } catch {
        return errorResponse(500, 'INTERNAL_ERROR', 'Không thể tính toán Thiên Thời hiện tại.');
      }
    }

    const parsed = validateAndParseRequestParams({
      intent: url.searchParams.has('intent') ? url.searchParams.get('intent') : undefined,
      timestampMs: url.searchParams.has('timestampMs')
        ? url.searchParams.get('timestampMs')
        : undefined,
      date: url.searchParams.has('date') ? url.searchParams.get('date') : undefined,
      time: url.searchParams.has('time') ? url.searchParams.get('time') : undefined,
      location: url.searchParams.has('location') ? url.searchParams.get('location') : undefined,
      calendarMode: url.searchParams.has('calendarMode')
        ? url.searchParams.get('calendarMode')
        : undefined,
      timestampFromQuery: true,
    });
    if (!parsed.ok) return parsed.response;

    return handleQimenRequest(parsed.data);
  },
};
