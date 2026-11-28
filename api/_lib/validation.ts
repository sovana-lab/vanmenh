import {
  getCivilMonthDays,
  type CalendarMode,
  type LateZiPolicy,
  type LeapMonthPolicy,
} from '@sovana/geo-time';
import type { LiuyaoLineValue } from '@sovana/kernel';
import type { BirthTimeCertaintyMode, BirthTimeWindow } from '@sovana/solver';
import { errorResponse } from './http.js';

export type ActiveSiloMode = 'nam-phai' | 'toan-thu';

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
  birthLocation: string;
  currentLocation: string;
  activeSilo: ActiveSiloMode;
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

export interface ValidatedRectificationInitRequest {
  birthInput: ValidatedBirthInput;
}

export interface ValidatedRectificationStepRequest {
  birthInput: ValidatedBirthInput;
  answers: readonly ValidatedRectificationAnswer[];
}

export interface ValidatedHopBanRequest {
  personA: ValidatedBirthInput;
  personB: ValidatedBirthInput;
  activeSilo: ActiveSiloMode;
  targetYear: number;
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

const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/u;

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
  const location = typeof locRaw === 'string' ? locRaw.trim() : 'Hà Nội';
  if (location.length > 120) {
    return badRequest('location không được vượt quá 120 ký tự.');
  }
  if (hasControlChars(location)) {
    return badRequest('location chứa ký tự điều khiển không hợp lệ.');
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
  const fullName = typeof nameRaw === 'string' ? nameRaw.trim() : '';
  if (fullName.length > 120) {
    return badRequest('Họ tên không được vượt quá 120 ký tự.');
  }
  if (hasControlChars(fullName)) {
    return badRequest('Họ tên chứa ký tự điều khiển không hợp lệ.');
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

  const birthLocRaw = raw['birthLocation'];
  if (birthLocRaw !== undefined && typeof birthLocRaw !== 'string') {
    return badRequest('birthLocation phải là chuỗi.');
  }
  const birthLocation = typeof birthLocRaw === 'string' ? birthLocRaw.trim() : 'Hà Nội';
  if (birthLocation.length > 120) {
    return badRequest('birthLocation không được vượt quá 120 ký tự.');
  }
  if (hasControlChars(birthLocation)) {
    return badRequest('birthLocation chứa ký tự điều khiển không hợp lệ.');
  }

  const currLocRaw = raw['currentLocation'];
  if (currLocRaw !== undefined && typeof currLocRaw !== 'string') {
    return badRequest('currentLocation phải là chuỗi.');
  }
  const currentLocation = typeof currLocRaw === 'string' ? currLocRaw.trim() : '';
  if (currentLocation.length > 120) {
    return badRequest('currentLocation không được vượt quá 120 ký tự.');
  }
  if (hasControlChars(currentLocation)) {
    return badRequest('currentLocation chứa ký tự điều khiển không hợp lệ.');
  }

  const activeSiloRaw = raw['activeSilo'] ?? 'nam-phai';
  if (activeSiloRaw !== 'nam-phai' && activeSiloRaw !== 'toan-thu') {
    return badRequest('activeSilo phải là "nam-phai" hoặc "toan-thu".');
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
  const careerCategory = typeof careerRaw === 'string' && careerRaw.trim() ? careerRaw.trim() : 'finance_business';
  if (careerCategory.length > 64) {
    return badRequest('careerCategory không được vượt quá 64 ký tự.');
  }
  if (hasControlChars(careerCategory)) {
    return badRequest('careerCategory chứa ký tự điều khiển không hợp lệ.');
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
      birthLocation: birthLocation || 'Hà Nội',
      currentLocation,
      activeSilo: activeSiloRaw,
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
    out.push({ questionId: qId.trim(), optionId: optId.trim() });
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

  return {
    ok: true,
    data: {
      birthInput: birthCheck.data,
      customCoinLines,
      inquiryNowMs,
      rectAnswers: answersCheck.data,
      rectStatus,
    },
  };
}

export function validateRectificationInitBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedRectificationInitRequest } | { ok: false; response: Response } {
  const birthObj = isPlainObject(body['birthInput']) ? body['birthInput'] : body;
  const birthCheck = validateBirthInput(birthObj);
  if ('response' in birthCheck) return { ok: false, response: birthCheck.response };
  return { ok: true, data: { birthInput: birthCheck.data } };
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

  return {
    ok: true,
    data: {
      birthInput: birthCheck.data,
      answers: answersCheck.data,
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
  if (siloRaw !== 'nam-phai' && siloRaw !== 'toan-thu') {
    return badRequest('activeSilo phải là "nam-phai" hoặc "toan-thu".');
  }

  const targetYear = parseIntInRange(
    body['targetYear'] ?? checkA.data.targetYear ?? utc7CurrentYear(),
    1900,
    2100,
  );
  if (targetYear === null) {
    return badRequest('targetYear phải là số nguyên trong khoảng 1900..2100.');
  }

  return {
    ok: true,
    data: {
      personA: checkA.data,
      personB: checkB.data,
      activeSilo: siloRaw,
      targetYear,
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

  const rawQuestion = typeof body['questionText'] === 'string' ? body['questionText'].trim() : '';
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
