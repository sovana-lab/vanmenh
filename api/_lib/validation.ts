import {
  ELECTIONAL_MAX_RANGE_DAYS,
  epochDayFromCivil,
  getCivilMonthDays,
  isValidCivilDate,
  normalizeElectionalActivity,
  type CalendarMode,
  type ElectionalActivity,
  type LateZiPolicy,
  type LeapMonthPolicy,
  type LocationQuery,
} from 'sovana-geo-time';
import type { GengSihuaVariant, LiuyaoFocusRelative, LiuyaoLineValue, ZiweiSilo } from 'sovana-kernel';
import type { BirthTimeCertaintyMode, BirthTimeWindow } from 'sovana-solver';
import { errorResponse } from './http.js';

export type ActiveSiloMode = ZiweiSilo;
export type BirthTimeMode = 'civil' | 'true-solar';

const VALID_SILOS = new Set<ActiveSiloMode>(['nam-phai', 'toan-thu', 'bac-phai-phi-tinh']);
const VALID_GENG_VARIANTS = new Set<GengSihuaVariant>([
  'default',
  'duong-vu-am-dong',
  'duong-vu-dong-am',
  'duong-vu-phu-dong',
  'duong-vu-phu-tuong',
  'duong-vu-dong-tuong',
]);
const VALID_LIUYAO_FOCUS_RELATIVES = new Set<LiuyaoFocusRelative>([
  'Phụ Mẫu',
  'Huynh Đệ',
  'Tử Tôn',
  'Thê Tài',
  'Quan Quỷ',
  'Thế',
  'Ứng',
]);

export interface ValidatedBirthInput {
  id: string;
  fullName: string;
  gender: 'male' | 'female';
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  calendarMode: CalendarMode;
  leapMonthPolicy: LeapMonthPolicy;
  lateZiPolicy: LateZiPolicy;
  timeMode: BirthTimeMode;
  birthLocation: string;
  currentLocation: string;
  activeSilo: ActiveSiloMode;
  gengSihuaVariant?: GengSihuaVariant;
  targetYear: number;
  hourCertaintyMode: BirthTimeCertaintyMode;
  birthTimeWindow: BirthTimeWindow;
  hospitalVerifiedHour: boolean;
  lockedShichenBranch: number | null;
  careerCategory: string;
}

export interface ValidatedRectificationAnswer {
  questionId: string;
  optionId: string;
}

export interface ValidatedChartBundleRequest {
  birthInput: ValidatedBirthInput;
  customCoinLines: readonly LiuyaoLineValue[] | null;
  focusRelative?: LiuyaoFocusRelative;
  inquiryNowMs: number;
  rectAnswers: readonly ValidatedRectificationAnswer[];
  rectStatus: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
}

export interface ValidatedCalendarConvertRequest {
  mode: 'solar-to-lunar' | 'lunar-to-solar';
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
  calendarMode: CalendarMode;
  leapMonthPolicy: LeapMonthPolicy;
  location: string;
}

export interface ValidatedLocationQuery {
  q: string;
  limit: number;
}

export type RectificationLifeEventCategory =
  | 'RELOCATION'
  | 'CAREER_EXAM'
  | 'FINANCE_LOSS'
  | 'RELATIONSHIP'
  | 'HEALTH_ACCIDENT';

export interface ValidatedRectificationLifeEvent {
  year: number;
  category: RectificationLifeEventCategory;
}

export type HeadToHeadChoice = 'A' | 'B' | 'UNSURE';

export interface ValidatedRectificationInitRequest {
  birthInput: ValidatedBirthInput;
  lifeEvents?: readonly ValidatedRectificationLifeEvent[];
}

export interface ValidatedRectificationStepRequest {
  birthInput: ValidatedBirthInput;
  answers: readonly ValidatedRectificationAnswer[];
  lifeEvents?: readonly ValidatedRectificationLifeEvent[];
  headToHeadChoice?: HeadToHeadChoice;
}

export type ValidatedHopBanMode = 'HON_NHAN' | 'HOP_TAC' | 'CHA_ME_CON_CAI';

export interface ValidatedHopBanRequest {
  personA: ValidatedBirthInput;
  personB: ValidatedBirthInput;
  activeSilo: ActiveSiloMode;
  targetYear: number;
  mode?: ValidatedHopBanMode;
}

export type ValidatedExpertQaTopicId =
  | 'cong-danh'
  | 'tien-bac'
  | 'tinh-duyen'
  | 'nha-dat'
  | 'suc-khoe'
  | 'con-cai'
  | 'nam-hien-tai';

export interface ValidatedExpertAskRequest {
  birthInput: ValidatedBirthInput;
  rectAnswers: readonly ValidatedRectificationAnswer[];
  rectStatus: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
  topicId?: ValidatedExpertQaTopicId;
  questionText: string;
}

export interface ValidatedTrachNhatRequest {
  birthInput?: ValidatedBirthInput;
  startDate: string;
  endDate: string;
  activity: ElectionalActivity;
  location: LocationQuery;
  calendarMode: CalendarMode;
  topN: number;
}

const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F-\u009F]/u;
const ISO_YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function hasControlChars(s: string): boolean {
  return CONTROL_CHAR_RE.test(s);
}

function badRequest(message: string): { ok: false; response: Response } {
  return {
    ok: false,
    response: errorResponse(400, 'VALIDATION_ERROR', message),
  };
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function parseIntInRange(
  raw: unknown,
  min: number,
  max: number,
): number | null {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < min || raw > max) {
    return null;
  }
  return raw;
}

function parseCalendarMode(raw: unknown): CalendarMode | null {
  if (raw === undefined) return 'VN_HISTORICAL';
  if (raw === 'VN_UTC7' || raw === 'CN_UTC8' || raw === 'VN_HISTORICAL') return raw;
  return null;
}

function parseLeapMonthPolicy(raw: unknown): LeapMonthPolicy | null {
  if (raw === undefined) return 'keep';
  if (raw === 'keep' || raw === 'split-15' || raw === 'next-month' || raw === 'prev-month') {
    return raw;
  }
  return null;
}

function parseLateZiPolicy(raw: unknown): LateZiPolicy | null {
  if (raw === undefined) return 'next-day';
  if (raw === 'next-day' || raw === 'current-day') return raw;
  return null;
}

function parseCertaintyMode(raw: unknown): BirthTimeCertaintyMode | null {
  if (raw === undefined) return 'EXACT_TIME';
  if (raw === 'EXACT_TIME' || raw === 'TIME_WINDOW' || raw === 'UNKNOWN') return raw;
  return null;
}

function parseTimeWindow(raw: unknown): BirthTimeWindow | null {
  if (raw === undefined) return 'SANG';
  if (raw === 'SANG' || raw === 'TRUA' || raw === 'CHIEU' || raw === 'TOI' || raw === 'DEM') {
    return raw;
  }
  return null;
}

function utc7CurrentYear(): number {
  return new Date(Date.now() + 7 * 3600_000).getUTCFullYear();
}

export function validateLocationQuery(
  url: URL,
): { ok: true; data: ValidatedLocationQuery } | { ok: false; response: Response } {
  const q = url.searchParams.get('q') ?? '';
  if (q.length > 120) {
    return badRequest('Từ khóa tìm kiếm địa danh không được vượt quá 120 ký tự.');
  }
  if (hasControlChars(q)) {
    return badRequest('Từ khóa địa danh chứa ký tự điều khiển không hợp lệ.');
  }

  const limitRaw = url.searchParams.get('limit');
  let limit = 10;
  if (limitRaw !== null && limitRaw !== '') {
    if (!/^\d+$/.test(limitRaw)) {
      return badRequest('Tham số limit phải là số nguyên từ 1 đến 20.');
    }
    const n = Number(limitRaw);
    if (!Number.isInteger(n) || n < 1 || n > 20) {
      return badRequest('Tham số limit phải nằm trong khoảng 1..20.');
    }
    limit = n;
  }

  return { ok: true, data: { q: q.trim(), limit } };
}

export function validateCalendarConvertBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedCalendarConvertRequest } | { ok: false; response: Response } {
  const mode = body['mode'];
  if (mode !== 'solar-to-lunar' && mode !== 'lunar-to-solar') {
    return badRequest('mode phải là "solar-to-lunar" hoặc "lunar-to-solar".');
  }

  const year = parseIntInRange(body['year'], 1900, 2100);
  if (year === null) {
    return badRequest('year phải là số nguyên trong khoảng 1900..2100.');
  }

  const month = parseIntInRange(body['month'], 1, 12);
  if (month === null) {
    return badRequest('month phải là số nguyên trong khoảng 1..12.');
  }

  const maxDay = mode === 'solar-to-lunar' ? getCivilMonthDays(year, month) : 30;
  const day = parseIntInRange(body['day'], 1, maxDay);
  if (day === null) {
    return badRequest(`day phải là số nguyên hợp lệ trong khoảng 1..${maxDay}.`);
  }

  const isLeapRaw = body['isLeapMonth'];
  if (isLeapRaw !== undefined && typeof isLeapRaw !== 'boolean') {
    return badRequest('isLeapMonth phải là boolean.');
  }

  const calendarMode = parseCalendarMode(body['calendarMode']);
  if (!calendarMode) {
    return badRequest('calendarMode không hợp lệ.');
  }

  const leapMonthPolicy = parseLeapMonthPolicy(body['leapMonthPolicy']);
  if (!leapMonthPolicy) {
    return badRequest('leapMonthPolicy không hợp lệ.');
  }

  const locRaw = body['location'];
  if (locRaw !== undefined && typeof locRaw !== 'string') {
    return badRequest('location phải là chuỗi.');
  }
  if (typeof locRaw === 'string' && hasControlChars(locRaw)) {
    return badRequest('location chứa ký tự điều khiển không hợp lệ.');
  }
  const location = typeof locRaw === 'string' ? locRaw.trim() : 'Hà Nội';
  if (location.length > 120) {
    return badRequest('location không được vượt quá 120 ký tự.');
  }

  return {
    ok: true,
    data: {
      mode,
      year,
      month,
      day,
      isLeapMonth: Boolean(isLeapRaw),
      calendarMode,
      leapMonthPolicy,
      location: location || 'Hà Nội',
    },
  };
}

export function validateBirthInput(
  raw: Record<string, unknown>,
): { ok: true; data: ValidatedBirthInput } | { ok: false; response: Response } {
  const nameRaw = raw['name'] ?? raw['fullName'];
  if (nameRaw !== undefined && typeof nameRaw !== 'string') {
    return badRequest('name/fullName phải là chuỗi.');
  }
  if (typeof nameRaw === 'string' && hasControlChars(nameRaw)) {
    return badRequest('Họ tên chứa ký tự điều khiển không hợp lệ.');
  }
  const fullName = typeof nameRaw === 'string' ? nameRaw.trim() : '';
  if (fullName.length > 120) {
    return badRequest('Họ tên không được vượt quá 120 ký tự.');
  }

  const genderRaw = raw['gender'] ?? 'male';
  if (genderRaw !== 'male' && genderRaw !== 'female') {
    return badRequest('gender phải là "male" hoặc "female".');
  }

  const year = parseIntInRange(raw['year'], 1900, 2100);
  if (year === null) {
    return badRequest('year phải là số nguyên trong khoảng 1900..2100.');
  }

  const month = parseIntInRange(raw['month'], 1, 12);
  if (month === null) {
    return badRequest('month phải là số nguyên trong khoảng 1..12.');
  }

  const maxDay = getCivilMonthDays(year, month);
  const day = parseIntInRange(raw['day'], 1, maxDay);
  if (day === null) {
    return badRequest(`day không hợp lệ cho tháng ${month}/${year} (1..${maxDay}).`);
  }

  const hour = parseIntInRange(raw['hour'] ?? 12, 0, 23);
  if (hour === null) {
    return badRequest('hour phải là số nguyên trong khoảng 0..23.');
  }

  const minute = parseIntInRange(raw['minute'] ?? 0, 0, 59);
  if (minute === null) {
    return badRequest('minute phải là số nguyên trong khoảng 0..59.');
  }

  const calendarMode = parseCalendarMode(raw['calendarMode']);
  if (!calendarMode) {
    return badRequest('calendarMode không hợp lệ.');
  }

  const leapMonthPolicy = parseLeapMonthPolicy(raw['leapMonthPolicy']);
  if (!leapMonthPolicy) {
    return badRequest('leapMonthPolicy không hợp lệ.');
  }

  const lateZiPolicy = parseLateZiPolicy(raw['lateZiPolicy']);
  if (!lateZiPolicy) {
    return badRequest('lateZiPolicy không hợp lệ.');
  }

  const timeModeRaw = raw['timeMode'];
  if (timeModeRaw !== undefined && timeModeRaw !== 'civil' && timeModeRaw !== 'true-solar') {
    return badRequest('timeMode phải là "civil" hoặc "true-solar".');
  }
  const timeMode: BirthTimeMode = timeModeRaw === 'true-solar' ? 'true-solar' : 'civil';

  const birthLocRaw = raw['birthLocation'] !== undefined ? raw['birthLocation'] : raw['location'];
  if (birthLocRaw !== undefined && typeof birthLocRaw !== 'string') {
    return badRequest('birthLocation phải là chuỗi.');
  }
  if (typeof birthLocRaw === 'string' && hasControlChars(birthLocRaw)) {
    return badRequest('birthLocation chứa ký tự điều khiển không hợp lệ.');
  }
  const birthLocation = typeof birthLocRaw === 'string' ? birthLocRaw.trim() : 'Hà Nội';
  if (birthLocation.length > 120) {
    return badRequest('birthLocation không được vượt quá 120 ký tự.');
  }

  const currLocRaw = raw['currentLocation'];
  if (currLocRaw !== undefined && typeof currLocRaw !== 'string') {
    return badRequest('currentLocation phải là chuỗi.');
  }
  if (typeof currLocRaw === 'string' && hasControlChars(currLocRaw)) {
    return badRequest('currentLocation chứa ký tự điều khiển không hợp lệ.');
  }
  const currentLocation = typeof currLocRaw === 'string' ? currLocRaw.trim() : '';
  if (currentLocation.length > 120) {
    return badRequest('currentLocation không được vượt quá 120 ký tự.');
  }

  const activeSiloRaw = raw['activeSilo'] ?? 'nam-phai';
  if (typeof activeSiloRaw !== 'string' || !VALID_SILOS.has(activeSiloRaw as ActiveSiloMode)) {
    return badRequest('activeSilo phải là "nam-phai", "toan-thu" hoặc "bac-phai-phi-tinh".');
  }
  const activeSilo = activeSiloRaw as ActiveSiloMode;

  const gengRaw = raw['gengSihuaVariant'] ?? raw['gengVariant'];
  let gengSihuaVariant: GengSihuaVariant | undefined;
  if (gengRaw !== undefined && gengRaw !== null && gengRaw !== '') {
    if (typeof gengRaw !== 'string' || !VALID_GENG_VARIANTS.has(gengRaw as GengSihuaVariant)) {
      return badRequest('gengSihuaVariant không hợp lệ.');
    }
    gengSihuaVariant = gengRaw as GengSihuaVariant;
  }

  const targetYear = parseIntInRange(raw['targetYear'] ?? utc7CurrentYear(), 1900, 2100);
  if (targetYear === null) {
    return badRequest('targetYear phải là số nguyên trong khoảng 1900..2100.');
  }

  const hourCertaintyMode = parseCertaintyMode(raw['birthTimeMode'] ?? raw['hourCertaintyMode']);
  if (!hourCertaintyMode) {
    return badRequest('birthTimeMode / hourCertaintyMode không hợp lệ.');
  }

  const birthTimeWindow = parseTimeWindow(raw['twinPosition'] ?? raw['birthTimeWindow']);
  if (!birthTimeWindow) {
    return badRequest('twinPosition / birthTimeWindow không hợp lệ.');
  }

  const hospRaw = raw['hospitalVerifiedHour'];
  if (hospRaw !== undefined && typeof hospRaw !== 'boolean') {
    return badRequest('hospitalVerifiedHour phải là boolean.');
  }

  const lockedRaw = raw['lockedShichenBranch'];
  let lockedShichenBranch: number | null = null;
  if (lockedRaw !== undefined && lockedRaw !== null) {
    const parsedLock = parseIntInRange(lockedRaw, 0, 11);
    if (parsedLock === null) {
      return badRequest('lockedShichenBranch phải là null hoặc số nguyên 0..11.');
    }
    lockedShichenBranch = parsedLock;
  }

  const careerRaw = raw['careerCategory'];
  if (careerRaw !== undefined && typeof careerRaw !== 'string') {
    return badRequest('careerCategory phải là chuỗi.');
  }
  if (typeof careerRaw === 'string' && hasControlChars(careerRaw)) {
    return badRequest('careerCategory chứa ký tự điều khiển không hợp lệ.');
  }
  const careerCategory = typeof careerRaw === 'string' && careerRaw.trim() ? careerRaw.trim() : 'finance_business';
  if (careerCategory.length > 64) {
    return badRequest('careerCategory không được vượt quá 64 ký tự.');
  }

  const idRaw = raw['id'];
  if (typeof idRaw === 'string' && hasControlChars(idRaw)) {
    return badRequest('id chứa ký tự điều khiển không hợp lệ.');
  }
  const id = typeof idRaw === 'string' && idRaw.trim() && idRaw.length <= 64 ? idRaw.trim() : 'api';

  return {
    ok: true,
    data: {
      id,
      fullName,
      gender: genderRaw,
      year,
      month,
      day,
      hour,
      minute,
      calendarMode,
      leapMonthPolicy,
      lateZiPolicy,
      timeMode,
      birthLocation: birthLocation || 'Hà Nội',
      currentLocation,
      activeSilo,
      ...(gengSihuaVariant ? { gengSihuaVariant } : {}),
      targetYear,
      hourCertaintyMode,
      birthTimeWindow,
      hospitalVerifiedHour: Boolean(hospRaw),
      lockedShichenBranch,
      careerCategory,
    },
  };
}

function validateAnswersArray(
  rawAnswers: unknown,
): { ok: true; data: ValidatedRectificationAnswer[] } | { ok: false; response: Response } {
  if (rawAnswers === undefined || rawAnswers === null) {
    return { ok: true, data: [] };
  }
  if (!Array.isArray(rawAnswers)) {
    return badRequest('answers phải là một mảng.');
  }
  if (rawAnswers.length > 12) {
    return badRequest('Số lượng answers vượt quá giới hạn (12).');
  }

  const seenQuestionIds = new Set<string>();
  const out: ValidatedRectificationAnswer[] = [];
  for (const item of rawAnswers) {
    if (!isPlainObject(item)) {
      return badRequest('Mỗi phần tử trong answers phải là object.');
    }
    const qId = item['questionId'];
    const optId = item['optionId'];
    if (
      typeof qId !== 'string' ||
      typeof optId !== 'string' ||
      !qId.trim() ||
      !optId.trim() ||
      qId.length > 64 ||
      optId.length > 64 ||
      hasControlChars(qId) ||
      hasControlChars(optId)
    ) {
      return badRequest('questionId và optionId phải là chuỗi hợp lệ không rỗng <= 64 ký tự.');
    }
    const trimmedQId = qId.trim();
    if (seenQuestionIds.has(trimmedQId)) {
      return badRequest(`Câu hỏi '${trimmedQId}' bị lặp lại trong mảng answers.`);
    }
    seenQuestionIds.add(trimmedQId);
    out.push({ questionId: trimmedQId, optionId: optId.trim() });
  }
  return { ok: true, data: out };
}

export function validateChartBundleBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedChartBundleRequest } | { ok: false; response: Response } {
  const birthObj = isPlainObject(body['birthInput']) ? body['birthInput'] : body;
  const birthCheck = validateBirthInput(birthObj);
  if ('response' in birthCheck) return { ok: false, response: birthCheck.response };

  let customCoinLines: readonly LiuyaoLineValue[] | null = null;
  const rawLines = body['customCoinLines'];
  if (rawLines !== undefined && rawLines !== null) {
    if (!Array.isArray(rawLines) || rawLines.length !== 6) {
      return badRequest('customCoinLines phải là null hoặc mảng gồm đúng 6 số nguyên (6..9).');
    }
    const parsedLines: LiuyaoLineValue[] = [];
    for (const v of rawLines) {
      if (v !== 6 && v !== 7 && v !== 8 && v !== 9) {
        return badRequest('Mỗi hào trong customCoinLines phải là 6, 7, 8 hoặc 9.');
      }
      parsedLines.push(v);
    }
    customCoinLines = parsedLines;
  }

  const inquiryRaw = body['inquiryNowMs'];
  let inquiryNowMs = Date.now();
  if (inquiryRaw !== undefined && inquiryRaw !== null) {
    if (
      typeof inquiryRaw !== 'number' ||
      !Number.isFinite(inquiryRaw) ||
      inquiryRaw < 0 ||
      inquiryRaw > 4_102_444_800_000
    ) {
      return badRequest('inquiryNowMs không hợp lệ.');
    }
    inquiryNowMs = Math.trunc(inquiryRaw);
  }

  const answersCheck = validateAnswersArray(body['rectAnswers'] ?? body['rectificationAnswers']);
  if ('response' in answersCheck) return { ok: false, response: answersCheck.response };

  const rectStatusRaw = body['rectStatus'];
  let rectStatus: ValidatedChartBundleRequest['rectStatus'] = null;
  if (rectStatusRaw !== undefined && rectStatusRaw !== null) {
    if (
      rectStatusRaw !== 'IN_PROGRESS' &&
      rectStatusRaw !== 'LOCKED' &&
      rectStatusRaw !== 'INVARIANT_INTERSECTION' &&
      rectStatusRaw !== 'HOSPITAL_VERIFIED'
    ) {
      return badRequest('rectStatus không hợp lệ.');
    }
    rectStatus = rectStatusRaw;
  }

  const topGengRaw = body['gengSihuaVariant'] ?? body['gengVariant'];
  let mergedBirthInput = birthCheck.data;
  if (topGengRaw !== undefined && topGengRaw !== null && topGengRaw !== '') {
    if (typeof topGengRaw !== 'string' || !VALID_GENG_VARIANTS.has(topGengRaw as GengSihuaVariant)) {
      return badRequest('gengSihuaVariant không hợp lệ.');
    }
    mergedBirthInput = { ...mergedBirthInput, gengSihuaVariant: topGengRaw as GengSihuaVariant };
  }

  const focusRaw = body['focusRelative'] ?? body['liuyaoFocusRelative'];
  let focusRelative: LiuyaoFocusRelative | undefined;
  if (focusRaw !== undefined && focusRaw !== null && focusRaw !== '') {
    if (
      typeof focusRaw !== 'string' ||
      !VALID_LIUYAO_FOCUS_RELATIVES.has(focusRaw as LiuyaoFocusRelative)
    ) {
      return badRequest('focusRelative không hợp lệ.');
    }
    focusRelative = focusRaw as LiuyaoFocusRelative;
  }

  return {
    ok: true,
    data: {
      birthInput: mergedBirthInput,
      customCoinLines,
      ...(focusRelative ? { focusRelative } : {}),
      inquiryNowMs,
      rectAnswers: answersCheck.data,
      rectStatus,
    },
  };
}

const VALID_LIFE_EVENT_CATEGORIES = new Set<RectificationLifeEventCategory>([
  'RELOCATION',
  'CAREER_EXAM',
  'FINANCE_LOSS',
  'RELATIONSHIP',
  'HEALTH_ACCIDENT',
]);

function validateLifeEventsArray(
  rawEvents: unknown,
): { ok: true; data: ValidatedRectificationLifeEvent[] | undefined } | { ok: false; response: Response } {
  if (rawEvents === undefined || rawEvents === null) {
    return { ok: true, data: undefined };
  }
  if (!Array.isArray(rawEvents)) {
    return badRequest('lifeEvents phải là một mảng.');
  }
  if (rawEvents.length > 5) {
    return badRequest('Số lượng lifeEvents tối đa là 5 mốc biến cố.');
  }
  const out: ValidatedRectificationLifeEvent[] = [];
  for (const item of rawEvents) {
    if (!isPlainObject(item)) {
      return badRequest('Mỗi phần tử trong lifeEvents phải là object { year, category }.');
    }
    const year = parseIntInRange(item['year'], 1900, 2100);
    if (year === null) {
      return badRequest('year trong lifeEvents phải là số nguyên trong khoảng 1900..2100.');
    }
    const cat = item['category'];
    if (typeof cat !== 'string' || !VALID_LIFE_EVENT_CATEGORIES.has(cat as RectificationLifeEventCategory)) {
      return badRequest(
        'category trong lifeEvents phải là RELOCATION, CAREER_EXAM, FINANCE_LOSS, RELATIONSHIP hoặc HEALTH_ACCIDENT.',
      );
    }
    out.push({ year, category: cat as RectificationLifeEventCategory });
  }
  return { ok: true, data: out.length > 0 ? out : undefined };
}

function validateHeadToHeadChoice(
  raw: unknown,
): { ok: true; data: HeadToHeadChoice | undefined } | { ok: false; response: Response } {
  if (raw === undefined || raw === null) {
    return { ok: true, data: undefined };
  }
  if (raw !== 'A' && raw !== 'B' && raw !== 'UNSURE') {
    return badRequest('headToHeadChoice phải là "A", "B" hoặc "UNSURE".');
  }
  return { ok: true, data: raw };
}

export function validateRectificationInitBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedRectificationInitRequest } | { ok: false; response: Response } {
  const birthObj = isPlainObject(body['birthInput']) ? body['birthInput'] : body;
  const birthCheck = validateBirthInput(birthObj);
  if ('response' in birthCheck) return { ok: false, response: birthCheck.response };

  const eventsCheck = validateLifeEventsArray(body['lifeEvents']);
  if ('response' in eventsCheck) return { ok: false, response: eventsCheck.response };

  return {
    ok: true,
    data: {
      birthInput: birthCheck.data,
      ...(eventsCheck.data ? { lifeEvents: eventsCheck.data } : {}),
    },
  };
}

export function validateRectificationStepBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedRectificationStepRequest } | { ok: false; response: Response } {
  if (!isPlainObject(body['birthInput'])) {
    return badRequest('Thiếu đối tượng birthInput trong yêu cầu.');
  }
  const birthCheck = validateBirthInput(body['birthInput']);
  if ('response' in birthCheck) return { ok: false, response: birthCheck.response };

  const answersCheck = validateAnswersArray(body['answers']);
  if ('response' in answersCheck) return { ok: false, response: answersCheck.response };

  const eventsCheck = validateLifeEventsArray(body['lifeEvents']);
  if ('response' in eventsCheck) return { ok: false, response: eventsCheck.response };

  const h2hCheck = validateHeadToHeadChoice(body['headToHeadChoice']);
  if ('response' in h2hCheck) return { ok: false, response: h2hCheck.response };

  return {
    ok: true,
    data: {
      birthInput: birthCheck.data,
      answers: answersCheck.data,
      ...(eventsCheck.data ? { lifeEvents: eventsCheck.data } : {}),
      ...(h2hCheck.data ? { headToHeadChoice: h2hCheck.data } : {}),
    },
  };
}

export function validateHopBanBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedHopBanRequest } | { ok: false; response: Response } {
  if (!isPlainObject(body['personA']) || !isPlainObject(body['personB'])) {
    return badRequest('Yêu cầu Hợp bàn cần đủ thông tin của cả personA và personB.');
  }
  const checkA = validateBirthInput(body['personA']);
  if ('response' in checkA) return { ok: false, response: checkA.response };
  const checkB = validateBirthInput(body['personB']);
  if ('response' in checkB) return { ok: false, response: checkB.response };

  const siloRaw = body['activeSilo'] ?? checkA.data.activeSilo ?? 'nam-phai';
  if (typeof siloRaw !== 'string' || !VALID_SILOS.has(siloRaw as ActiveSiloMode)) {
    return badRequest('activeSilo phải là "nam-phai", "toan-thu" hoặc "bac-phai-phi-tinh".');
  }
  const activeSilo = siloRaw as ActiveSiloMode;

  const targetYear = parseIntInRange(
    body['targetYear'] ?? checkA.data.targetYear ?? utc7CurrentYear(),
    1900,
    2100,
  );
  if (targetYear === null) {
    return badRequest('targetYear phải là số nguyên trong khoảng 1900..2100.');
  }

  let mode: ValidatedHopBanMode | undefined;
  if (Object.prototype.hasOwnProperty.call(body, 'mode') && body['mode'] !== undefined) {
    const rawMode = body['mode'];
    if (rawMode !== 'HON_NHAN' && rawMode !== 'HOP_TAC' && rawMode !== 'CHA_ME_CON_CAI') {
      return badRequest('mode phải là "HON_NHAN", "HOP_TAC" hoặc "CHA_ME_CON_CAI".');
    }
    mode = rawMode;
  }

  return {
    ok: true,
    data: {
      personA: checkA.data,
      personB: checkB.data,
      activeSilo,
      targetYear,
      ...(mode ? { mode } : {}),
    },
  };
}

const VALID_EXPERT_TOPICS = new Set<ValidatedExpertQaTopicId>([
  'cong-danh',
  'tien-bac',
  'tinh-duyen',
  'nha-dat',
  'suc-khoe',
  'con-cai',
  'nam-hien-tai',
]);

export function validateExpertAskBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedExpertAskRequest } | { ok: false; response: Response } {
  const birthObj = isPlainObject(body['birthInput']) ? body['birthInput'] : null;
  if (!birthObj) {
    return badRequest('Thiếu đối tượng birthInput trong yêu cầu hỏi chuyên gia.');
  }
  const birthCheck = validateBirthInput(birthObj);
  if ('response' in birthCheck) return { ok: false, response: birthCheck.response };

  const answersCheck = validateAnswersArray(body['rectAnswers'] ?? body['rectificationAnswers']);
  if ('response' in answersCheck) return { ok: false, response: answersCheck.response };

  const rectStatusRaw = body['rectStatus'];
  let rectStatus: ValidatedExpertAskRequest['rectStatus'] = null;
  if (rectStatusRaw !== undefined && rectStatusRaw !== null) {
    if (
      rectStatusRaw !== 'IN_PROGRESS' &&
      rectStatusRaw !== 'LOCKED' &&
      rectStatusRaw !== 'INVARIANT_INTERSECTION' &&
      rectStatusRaw !== 'HOSPITAL_VERIFIED'
    ) {
      return badRequest('rectStatus không hợp lệ.');
    }
    rectStatus = rectStatusRaw;
  }

  let topicId: ValidatedExpertQaTopicId | undefined;
  const rawTopic = body['topicId'];
  if (rawTopic !== undefined && rawTopic !== null && rawTopic !== '') {
    if (typeof rawTopic !== 'string' || !VALID_EXPERT_TOPICS.has(rawTopic as ValidatedExpertQaTopicId)) {
      return badRequest('Chủ đề câu hỏi không hợp lệ.');
    }
    topicId = rawTopic as ValidatedExpertQaTopicId;
  }

  const rawQuestionInput = body['questionText'];
  if (typeof rawQuestionInput !== 'string') {
    return badRequest('Vui lòng nhập câu hỏi hoặc chọn một câu hỏi gợi ý.');
  }
  if (hasControlChars(rawQuestionInput)) {
    return badRequest('Câu hỏi chứa ký tự điều khiển không hợp lệ.');
  }
  const rawQuestion = rawQuestionInput.trim();
  if (rawQuestion.length < 2) {
    return badRequest('Vui lòng nhập câu hỏi hoặc chọn một câu hỏi gợi ý.');
  }
  if (rawQuestion.length > 600) {
    return badRequest('Câu hỏi tối đa 600 ký tự để bảo đảm phân tích tập trung.');
  }

  return {
    ok: true,
    data: {
      birthInput: birthCheck.data,
      rectAnswers: answersCheck.data,
      rectStatus,
      ...(topicId ? { topicId } : {}),
      questionText: rawQuestion,
    },
  };
}

function parseIsoCivilDateField(
  raw: unknown,
  fieldName: string,
): { ok: true; isoDate: string; epochDay: number } | { ok: false; response: Response } {
  if (typeof raw !== 'string') {
    return badRequest(`${fieldName} phải là chuỗi ngày định dạng YYYY-MM-DD.`);
  }
  if (hasControlChars(raw)) {
    return badRequest(`${fieldName} chứa ký tự điều khiển không hợp lệ.`);
  }
  const m = ISO_YMD_RE.exec(raw.trim());
  if (!m) {
    return badRequest(`${fieldName} phải đúng định dạng YYYY-MM-DD.`);
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 1900 || year > 2100) {
    return badRequest(`${fieldName} phải nằm trong khoảng 1900-01-01 đến 2100-12-31.`);
  }
  if (!isValidCivilDate(year, month, day)) {
    return badRequest(`${fieldName} không phải là ngày dương lịch hợp lệ.`);
  }
  return {
    ok: true,
    isoDate: `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    epochDay: epochDayFromCivil(year, month, day),
  };
}

function validateTrachNhatLocation(
  raw: unknown,
  fallback: string,
): { ok: true; location: LocationQuery } | { ok: false; response: Response } {
  if (raw === undefined || raw === null) {
    return { ok: true, location: fallback };
  }
  if (typeof raw === 'string') {
    if (hasControlChars(raw)) {
      return badRequest('location chứa ký tự điều khiển không hợp lệ.');
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      return badRequest('location không được để trống.');
    }
    if (trimmed.length > 120) {
      return badRequest('location không được vượt quá 120 ký tự.');
    }
    return { ok: true, location: trimmed };
  }
  if (!isPlainObject(raw)) {
    return badRequest('location phải là chuỗi địa danh hoặc đối tượng tọa độ hợp lệ.');
  }
  const code = raw['code'];
  if (code !== undefined) {
    if (typeof code !== 'string' || hasControlChars(code) || code.trim().length > 120) {
      return badRequest('location.code không hợp lệ.');
    }
  }
  const name = raw['name'];
  if (name !== undefined) {
    if (typeof name !== 'string' || hasControlChars(name) || name.trim().length > 120) {
      return badRequest('location.name không hợp lệ.');
    }
  }
  const lat = raw['lat'];
  const lon = raw['lon'];
  if (lat !== undefined || lon !== undefined) {
    if (
      typeof lat !== 'number' ||
      !Number.isFinite(lat) ||
      lat < -90 ||
      lat > 90 ||
      typeof lon !== 'number' ||
      !Number.isFinite(lon) ||
      lon < -180 ||
      lon > 180
    ) {
      return badRequest('Tọa độ location phải nằm trong chuẩn WGS-84 (lat [-90..90], lon [-180..180]).');
    }
  }
  const hasCodeOrName =
    (typeof code === 'string' && code.trim().length > 0) ||
    (typeof name === 'string' && name.trim().length > 0);
  const hasCoords = typeof lat === 'number' && typeof lon === 'number';
  if (!hasCodeOrName && !hasCoords) {
    return badRequest('Đối tượng location phải cung cấp code, name hoặc cặp tọa độ lat/lon.');
  }
  return {
    ok: true,
    location: {
      ...(typeof code === 'string' && code.trim() ? { code: code.trim() } : {}),
      ...(typeof name === 'string' && name.trim() ? { name: name.trim() } : {}),
      ...(hasCoords ? { lat, lon } : {}),
    },
  };
}

export function validateTrachNhatBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedTrachNhatRequest } | { ok: false; response: Response } {
  const startCheck = parseIsoCivilDateField(body['startDate'], 'startDate');
  if ('response' in startCheck) return { ok: false, response: startCheck.response };

  const rawEnd = body['endDate'];
  const endCheck =
    rawEnd === undefined || rawEnd === null || rawEnd === ''
      ? startCheck
      : parseIsoCivilDateField(rawEnd, 'endDate');
  if ('response' in endCheck) return { ok: false, response: endCheck.response };

  if (endCheck.epochDay < startCheck.epochDay) {
    return badRequest('endDate phải lớn hơn hoặc bằng startDate.');
  }
  const spanDays = endCheck.epochDay - startCheck.epochDay + 1;
  if (spanDays > ELECTIONAL_MAX_RANGE_DAYS) {
    return badRequest(
      `Khoảng ngày tra cứu (${spanDays} ngày) vượt quá giới hạn tối đa ${ELECTIONAL_MAX_RANGE_DAYS} ngày.`,
    );
  }

  let activity: ElectionalActivity = 'tong-quat';
  const rawActivity = body['activity'];
  if (rawActivity !== undefined && rawActivity !== null) {
    if (typeof rawActivity !== 'string') {
      return badRequest('activity phải là chuỗi hợp lệ.');
    }
    if (hasControlChars(rawActivity)) {
      return badRequest('activity chứa ký tự điều khiển không hợp lệ.');
    }
    if (rawActivity.trim().length === 0 || rawActivity.length > 64) {
      return badRequest('activity không được rỗng và tối đa 64 ký tự.');
    }
    try {
      activity = normalizeElectionalActivity(rawActivity);
    } catch {
      return badRequest(`Loại việc (activity) không được hỗ trợ: '${rawActivity.trim()}'.`);
    }
  }

  let birthInput: ValidatedBirthInput | undefined;
  const rawBirth = body['birthInput'] !== undefined ? body['birthInput'] : body['birth'];
  if (rawBirth !== undefined && rawBirth !== null) {
    if (!isPlainObject(rawBirth)) {
      return badRequest('birthInput phải là một đối tượng hợp lệ.');
    }
    const birthCheck = validateBirthInput(rawBirth);
    if ('response' in birthCheck) return { ok: false, response: birthCheck.response };
    birthInput = birthCheck.data;
  }

  const calendarMode = parseCalendarMode(body['calendarMode'] ?? birthInput?.calendarMode);
  if (!calendarMode) {
    return badRequest('calendarMode không hợp lệ.');
  }

  const locCheck = validateTrachNhatLocation(
    body['location'],
    birthInput?.birthLocation || 'Hà Nội',
  );
  if ('response' in locCheck) return { ok: false, response: locCheck.response };

  const topN = parseIntInRange(body['topN'] ?? 5, 1, ELECTIONAL_MAX_RANGE_DAYS);
  if (topN === null) {
    return badRequest(`topN phải là số nguyên trong khoảng 1..${ELECTIONAL_MAX_RANGE_DAYS}.`);
  }

  return {
    ok: true,
    data: {
      ...(birthInput ? { birthInput } : {}),
      startDate: startCheck.isoDate,
      endDate: endCheck.isoDate,
      activity,
      location: locCheck.location,
      calendarMode,
      topN,
    },
  };
}
