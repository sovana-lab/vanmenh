/**
 * Clean-Room Deterministic Almanac Engine (`api/_lib/almanac.ts`)
 * ---------------------------------------------------------------------------
 * Computes 100% deterministic daily Vietnamese almanac data (1900–2100)
 * directly from `sovana-geo-time` (JPL DE440s ephemeris, Vietnam historical
 * timezones, 12 Trực, Nhị Thập Bát Tú, Hoàng Đạo, 63 & 34 provinces) paired
 * with clean-room Vietnamese cultural & seasonal notes in
 * `kb/src/vn_cultural_almanac_notes.mjs`.
 *
 * Zero APK-derived corpus, zero static 100-year JSON dump, zero fatalism.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  BRANCHES_VI,
  STEMS_VI,
  epochDayFromCivil,
  evaluateElectionalDay,
  findSolarTermAt,
  listProvinces34,
  listProvinces63,
  normalizeBirthTemporal,
  resolveLocation,
  type CalendarMode,
  type ElectionalActivity,
  type ElectionalDayResult,
  type ElectionalHourSlot,
  type ProvinceLegacy63,
  type ProvincePost2025,
} from 'sovana-geo-time';
import { loadElectionalAxiom, loadEphemeris } from 'sovana-geo-time/data';
import { ensureGeoTimeReady } from './data.js';

export const ALMANAC_FIRST_YEAR = 1900;
export const ALMANAC_LAST_YEAR = 2100;
export const ALMANAC_YEARS: readonly number[] = Object.freeze(
  Array.from(
    { length: ALMANAC_LAST_YEAR - ALMANAC_FIRST_YEAR + 1 },
    (_, i) => ALMANAC_FIRST_YEAR + i,
  ),
);

export const ALMANAC_CALENDAR_MODES: readonly CalendarMode[] = [
  'VN_UTC7',
  'VN_HISTORICAL',
  'CN_UTC8',
] as const;

export interface LunarFestivalNote {
  id: string;
  day: number;
  month: number;
  fallbackDayIfShortMonth?: number;
  name: string;
  category: string;
  culturalMeaningVi: string;
  traditionalCustomsVi: string;
  seasonalNoteVi: string;
}

export interface SolarObservanceNote {
  date: string;
  solar: boolean;
  name: string;
  category: string;
  noteVi: string;
}

export interface SolarTermNote {
  termIndex: number;
  nameVi: string;
  solarLongitudeDeg: number;
  seasonVi: string;
  isMajorTerm: boolean;
  phenologyVi: string;
  customNoteVi: string;
}

export interface CulturalCustomNote {
  id: string;
  topic: string;
  title: string;
  summaryVi: string;
  keyPointsVi: readonly string[];
}

export interface AlmanacMethodologyProvenance {
  id: string;
  license: string;
  astronomicalEngine: string;
  culturalSources: readonly string[];
  editorialPolicy: string;
}

interface CulturalNotesModule {
  VN_ALMANAC_METHODOLOGY_PROVENANCE: AlmanacMethodologyProvenance;
  VN_LUNAR_FESTIVALS: readonly LunarFestivalNote[];
  VN_SOLAR_OBSERVANCES: readonly SolarObservanceNote[];
  VN_SOLAR_TERM_NOTES: readonly SolarTermNote[];
  VN_TRUC_12_CULTURAL_NOTES: Readonly<Record<string, string>>;
  VN_CULTURAL_CUSTOM_NOTES: readonly CulturalCustomNote[];
  findLunarFestivals: (
    lunarDay: number,
    lunarMonth: number,
    monthLengthDays?: number,
  ) => LunarFestivalNote[];
  findSolarObservances: (solarDay: number, solarMonth: number) => SolarObservanceNote[];
  findSolarTermNote: (termNameOrIndex: string | number) => SolarTermNote | null;
  findCulturalNote: (idOrTopic: string) => CulturalCustomNote | null;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const NOTES_PATH_CANDIDATES = [
  path.resolve(process.cwd(), 'kb', 'src', 'vn_cultural_almanac_notes.mjs'),
  path.resolve(__dirname, '..', '..', 'kb', 'src', 'vn_cultural_almanac_notes.mjs'),
];

let culturalNotesCache: CulturalNotesModule | null = null;
let almanacReadyPromise: Promise<void> | null = null;

function resolveCulturalNotesPath(): string {
  for (const candidate of NOTES_PATH_CANDIDATES) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    'Clean-room almanac cultural notes not found (kb/src/vn_cultural_almanac_notes.mjs).',
  );
}

export async function ensureAlmanacReady(): Promise<void> {
  if (!almanacReadyPromise) {
    almanacReadyPromise = Promise.all([
      ensureGeoTimeReady(),
      (async () => {
        if (!culturalNotesCache) {
          const notesPath = resolveCulturalNotesPath();
          culturalNotesCache = (await import(
            pathToFileURL(notesPath).href
          )) as CulturalNotesModule;
        }
      })(),
    ])
      .then(() => undefined)
      .catch((err) => {
        almanacReadyPromise = null;
        throw err;
      });
  }
  return almanacReadyPromise;
}

function requireCulturalNotes(): CulturalNotesModule {
  if (!culturalNotesCache) {
    throw new Error('Almanac cultural notes not initialized. Call ensureAlmanacReady() first.');
  }
  return culturalNotesCache;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

const WEEKDAYS_VI = [
  'Chủ nhật',
  'Thứ hai',
  'Thứ ba',
  'Thứ tư',
  'Thứ năm',
  'Thứ sáu',
  'Thứ bảy',
] as const;

/**
 * Classical Hỷ Thần & Tài Thần directions by Day Stem (Giáp=0 .. Quý=9)
 * per public-domain Hiệp Kỷ Biện Phương Thư / Ngọc Hạp Thông Thư tables.
 */
const HY_THAN_BY_STEM = [
  'Đông Bắc', // Giáp
  'Tây Bắc', // Ất
  'Tây Nam', // Bính
  'Chính Nam', // Đinh
  'Đông Nam', // Mậu
  'Đông Bắc', // Kỷ
  'Tây Bắc', // Canh
  'Tây Nam', // Tân
  'Chính Nam', // Nhâm
  'Đông Nam', // Quý
] as const;

const TAI_THAN_BY_STEM = [
  'Đông Nam', // Giáp
  'Đông Nam', // Ất
  'Chính Đông', // Bính
  'Chính Đông', // Đinh
  'Chính Nam', // Mậu
  'Chính Nam', // Kỷ
  'Tây Nam', // Canh
  'Tây Nam', // Tân
  'Chính Tây', // Nhâm
  'Chính Tây', // Quý
] as const;

const ACTIVITY_LABEL_VI: Readonly<Record<ElectionalActivity, string>> = {
  'tong-quat': 'Sinh hoạt thường nhật',
  'khai-truong': 'Khai trương, mở hàng',
  'ky-hop-dong': 'Ký kết, thỏa thuận',
  'cuoi-hoi': 'Cưới hỏi, đính ước',
  'dong-tho': 'Động thổ, sửa chữa',
  'nhap-trach': 'Nhập trạch, dọn nhà',
  'xuat-hanh': 'Xuất hành, đi xa',
  'giao-dich': 'Giao dịch, buôn bán',
};

export function normalizeText(input: string): string {
  return input.normalize('NFC').replace(/\s+/g, ' ').trim();
}

/** Parse `YYYY-MM-DD` and confirm it is a valid civil date in 1900..2100. */
export function parseIsoDate(
  raw: string,
): { year: number; month: number; day: number } | null {
  const m = ISO_DATE_RE.exec(raw.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < ALMANAC_FIRST_YEAR || year > ALMANAC_LAST_YEAR) return null;
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/** Can-Chi of a solar year (Giáp Tý = 1984 & 1924), e.g. 1990 -> "Canh Ngọ". */
export function canChiForYear(year: number): string {
  const can = STEMS_VI[(((year - 4) % 10) + 10) % 10]!;
  const chi = BRANCHES_VI[(((year - 4) % 12) + 12) % 12]!;
  return `${can} ${chi}`;
}

export function getWeekdayVi(year: number, month: number, day: number): string {
  const dow = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return WEEKDAYS_VI[dow] ?? 'Chủ nhật';
}

export function getTravelDirections(dayStemIndex: number): {
  hyThan: string;
  taiThan: string;
  formatted: string;
} {
  const idx = ((Math.trunc(dayStemIndex) % 10) + 10) % 10;
  const hyThan = HY_THAN_BY_STEM[idx]!;
  const taiThan = TAI_THAN_BY_STEM[idx]!;
  return {
    hyThan,
    taiThan,
    formatted: `Hỷ Thần ${hyThan}, Tài Thần ${taiThan}`,
  };
}

export function getBranchRelations(
  dayStemIndex: number,
  dayBranchIndex: number,
): {
  lucXungBranch: string;
  thienKhacDiaXung: string[];
  tamHop: string[];
  lucHop: string;
} {
  const stem = ((Math.trunc(dayStemIndex) % 10) + 10) % 10;
  const branch = ((Math.trunc(dayBranchIndex) % 12) + 12) % 12;
  const oppBranch = (branch + 6) % 12;
  const oppBranchVi = BRANCHES_VI[oppBranch]!;
  const clashStemA = STEMS_VI[(stem + 4) % 10]!;
  const clashStemB = STEMS_VI[(stem + 6) % 10]!;
  const lucHopBranch = BRANCHES_VI[(13 - branch) % 12]!;
  const tamHop = [
    BRANCHES_VI[branch]!,
    BRANCHES_VI[(branch + 4) % 12]!,
    BRANCHES_VI[(branch + 8) % 12]!,
  ];
  return {
    lucXungBranch: oppBranchVi,
    thienKhacDiaXung: [`${clashStemA} ${oppBranchVi}`, `${clashStemB} ${oppBranchVi}`],
    tamHop,
    lucHop: lucHopBranch,
  };
}

function buildAllTwelveHours(
  dayStemIndex: number,
  dayBranchIndex: number,
): {
  hoangDaoHours: ElectionalHourSlot[];
  hacDaoHours: ElectionalHourSlot[];
  gioHoangDao: string;
  gioHacDao: string;
} {
  const axiom = loadElectionalAxiom();
  const stemMod = ((Math.trunc(dayStemIndex) % 5) + 5) % 5;
  const thanhLongStart = (((Math.trunc(dayBranchIndex) % 12) + 12) % 12 + 4) % 6 * 2;

  const hoangDaoHours: ElectionalHourSlot[] = [];
  const hacDaoHours: ElectionalHourSlot[] = [];

  for (let branchIdx = 0; branchIdx < 12; branchIdx += 1) {
    const hourStemIdx = (stemMod * 2 + branchIdx) % 10;
    const spiritIdx = (branchIdx - thanhLongStart + 12) % 12;
    const spirit = axiom.hoangDaoSpirits12[spiritIdx]!;
    const branchVi = BRANCHES_VI[branchIdx]!;
    const canChiVi = `${STEMS_VI[hourStemIdx]!} ${branchVi}`;
    const timeRange = axiom.shichenTimeRanges[branchIdx] ?? '';
    const slot: ElectionalHourSlot = {
      branchIndex: branchIdx,
      branchVi,
      canChiVi,
      timeRange,
      godVi: spirit.nameVi,
      isPersonalClash: false,
    };
    if (spirit.isHoangDao) {
      hoangDaoHours.push(slot);
    } else {
      hacDaoHours.push(slot);
    }
  }

  const formatSlot = (s: ElectionalHourSlot): string => `${s.canChiVi} (${s.timeRange})`;
  return {
    hoangDaoHours,
    hacDaoHours,
    gioHoangDao: hoangDaoHours.map(formatSlot).join(', '),
    gioHacDao: hacDaoHours.map(formatSlot).join(', '),
  };
}

function buildActivityGuidance(dayResult: ElectionalDayResult): {
  nenLam: string;
  khongNenLam: string;
} {
  const axiom = loadElectionalAxiom();
  const trucSpec = axiom.truc12[dayResult.truc12.index];
  const tuSpec = axiom.tu28[dayResult.tu28.index];

  const suitableSet = new Set<ElectionalActivity>();
  const avoidSet = new Set<ElectionalActivity>();

  if (trucSpec) {
    for (const a of trucSpec.suitableActivities) suitableSet.add(a);
    for (const a of trucSpec.avoidActivities) avoidSet.add(a);
  }
  if (tuSpec && tuSpec.rating === 'CAT') {
    for (const a of tuSpec.suitableActivities) {
      if (!avoidSet.has(a)) suitableSet.add(a);
    }
  }
  if (tuSpec) {
    for (const a of tuSpec.avoidActivities) {
      avoidSet.add(a);
      suitableSet.delete(a);
    }
  }

  const suitableLabels = [...suitableSet]
    .filter((a) => a !== 'tong-quat')
    .map((a) => ACTIVITY_LABEL_VI[a]);
  const avoidLabels = [...avoidSet]
    .filter((a) => a !== 'tong-quat')
    .map((a) => ACTIVITY_LABEL_VI[a]);

  const nenLam =
    suitableLabels.length > 0
      ? `Thuận lợi tham khảo cho: ${suitableLabels.join(', ')}. ${dayResult.truc12.summaryVi}`
      : dayResult.truc12.summaryVi;

  const khongNenLam =
    avoidLabels.length > 0
      ? `Nên cân nhắc kỹ hoặc hoãn sang ngày phù hợp hơn nếu thực hiện: ${avoidLabels.join(', ')}.`
      : dayResult.taboos.length > 0
        ? `Lưu ý ngày có tiết mục dân gian (${dayResult.taboos.join(', ')}); ưu tiên chuẩn bị kỹ lưỡng và tránh vội vàng.`
        : 'Không có điểm kiêng kỵ nổi bật theo 12 Trực; vẫn cần đối chiếu lịch trình thực tế và thời tiết.';

  return { nenLam, khongNenLam };
}

export interface AlmanacDay {
  date: string;
  weekday: string;
  lunar: string;
  lunarDate: ElectionalDayResult['lunarDate'] & {
    monthLengthDays: number;
    offsetSeconds: number;
  };
  dayCanChi: string;
  monthCanChi: string;
  yearCanChi: string;
  solarTerm: {
    termIndex: number;
    termNameVi: string;
    nextTermNameVi: string;
    isMajorTerm: boolean;
    culturalNote: SolarTermNote | null;
  };
  hoangDao: boolean;
  hoangDaoGodVi: string;
  gioHoangDao: string;
  gioHacDao: string;
  hoangDaoHours: ElectionalHourSlot[];
  hacDaoHours: ElectionalHourSlot[];
  truc12: ElectionalDayResult['truc12'] & { culturalNoteVi: string | null };
  tu28: ElectionalDayResult['tu28'];
  huongXuatHanh: string;
  travelDirections: {
    hyThan: string;
    taiThan: string;
  };
  tuoiXungKhac: string[];
  branchRelations: {
    lucXungBranch: string;
    thienKhacDiaXung: string[];
    tamHop: string[];
    lucHop: string;
  };
  taboos: string[];
  score: number;
  tierVi: ElectionalDayResult['tierVi'];
  auspiciousReasons: string[];
  clashReasons: string[];
  nenLam: string;
  khongNenLam: string;
}

export interface AlmanacDayResponse {
  date: string;
  calendarMode: CalendarMode;
  location: string;
  day: AlmanacDay;
  lunarFestivals: LunarFestivalNote[];
  solarObservances: SolarObservanceNote[];
  provenance: AlmanacMethodologyProvenance;
}

export interface BuildAlmanacDayOptions {
  location?: string | undefined;
  calendarMode?: CalendarMode | undefined;
}

export function buildAlmanacDay(
  rawDate: string,
  options: BuildAlmanacDayOptions = {},
): AlmanacDayResponse | null {
  const parsed = parseIsoDate(rawDate);
  if (!parsed) return null;

  const notes = requireCulturalNotes();
  const iso = `${parsed.year}-${String(parsed.month).padStart(2, '0')}-${String(parsed.day).padStart(2, '0')}`;
  const calendarMode: CalendarMode = options.calendarMode ?? 'VN_UTC7';
  const rawLocation = normalizeText(options.location ?? '') || 'Hà Nội';

  let resolvedLocName = 'Hà Nội';
  try {
    resolvedLocName = resolveLocation(rawLocation).canonicalName;
  } catch {
    resolvedLocName = 'Hà Nội';
  }

  const evalResult = evaluateElectionalDay({
    date: iso,
    location: resolvedLocName,
    calendarMode,
  });

  // Compute exact lunar date + monthLengthDays and solar term at local noon via normalizeBirthTemporal
  const temporal = normalizeBirthTemporal({
    year: parsed.year,
    month: parsed.month,
    day: parsed.day,
    hour: 12,
    minute: 0,
    second: 0,
    location: resolvedLocName,
    calendarMode,
    leapMonthPolicy: 'keep',
  });

  const eph = loadEphemeris();
  const noonUtcMs =
    epochDayFromCivil(parsed.year, parsed.month, parsed.day) * 86_400_000 +
    (12 * 3600 - temporal.timezone.utcOffsetSeconds) * 1000;
  const solarTermInfo = findSolarTermAt(eph, noonUtcMs);
  const solarTermNote = notes.findSolarTermNote(solarTermInfo.termIndex);

  const lunarActive = temporal.lunarActive;
  const lunarStr = `${lunarActive.lunarDay}/${lunarActive.lunarMonth}${lunarActive.isLeapMonth ? ' (Nhuận)' : ''}/${lunarActive.lunarYear}`;

  const hours = buildAllTwelveHours(evalResult.dayStemIndex, evalResult.dayBranchIndex);
  const directions = getTravelDirections(evalResult.dayStemIndex);
  const branchRelations = getBranchRelations(evalResult.dayStemIndex, evalResult.dayBranchIndex);
  const guidance = buildActivityGuidance(evalResult);

  const trucCulturalNote = notes.VN_TRUC_12_CULTURAL_NOTES[evalResult.truc12.nameVi] ?? null;

  const lunarFestivals = lunarActive.isLeapMonth
    ? []
    : notes.findLunarFestivals(
        lunarActive.lunarDay,
        lunarActive.lunarMonth,
        lunarActive.monthLengthDays,
      );
  const solarObservances = notes.findSolarObservances(parsed.day, parsed.month);

  const day: AlmanacDay = {
    date: iso,
    weekday: getWeekdayVi(parsed.year, parsed.month, parsed.day),
    lunar: lunarStr,
    lunarDate: {
      ...evalResult.lunarDate,
      year: lunarActive.lunarYear,
      month: lunarActive.lunarMonth,
      day: lunarActive.lunarDay,
      isLeapMonth: lunarActive.isLeapMonth,
      monthLengthDays: lunarActive.monthLengthDays,
      offsetSeconds: lunarActive.offsetSeconds,
    },
    dayCanChi: evalResult.canChiDay,
    monthCanChi: evalResult.canChiMonth,
    yearCanChi: evalResult.canChiYear,
    solarTerm: {
      termIndex: solarTermInfo.termIndex,
      termNameVi: solarTermInfo.termNameVi,
      nextTermNameVi: solarTermInfo.nextTermNameVi,
      isMajorTerm: solarTermInfo.isMajorTerm,
      culturalNote: solarTermNote,
    },
    hoangDao: evalResult.hoangDaoDay,
    hoangDaoGodVi: evalResult.hoangDaoGodVi,
    gioHoangDao: hours.gioHoangDao,
    gioHacDao: hours.gioHacDao,
    hoangDaoHours: hours.hoangDaoHours,
    hacDaoHours: hours.hacDaoHours,
    truc12: {
      ...evalResult.truc12,
      culturalNoteVi: trucCulturalNote,
    },
    tu28: evalResult.tu28,
    huongXuatHanh: directions.formatted,
    travelDirections: {
      hyThan: directions.hyThan,
      taiThan: directions.taiThan,
    },
    tuoiXungKhac: branchRelations.thienKhacDiaXung,
    branchRelations,
    taboos: evalResult.taboos,
    score: evalResult.score,
    tierVi: evalResult.tierVi,
    auspiciousReasons: evalResult.auspiciousReasons,
    clashReasons: evalResult.clashReasons,
    nenLam: guidance.nenLam,
    khongNenLam: guidance.khongNenLam,
  };

  return {
    date: iso,
    calendarMode,
    location: resolvedLocName,
    day,
    lunarFestivals,
    solarObservances,
    provenance: notes.VN_ALMANAC_METHODOLOGY_PROVENANCE,
  };
}

export function loadLunarFestivals(): readonly LunarFestivalNote[] {
  return requireCulturalNotes().VN_LUNAR_FESTIVALS;
}

export function loadSolarObservances(): readonly SolarObservanceNote[] {
  return requireCulturalNotes().VN_SOLAR_OBSERVANCES;
}

export function loadSolarTermNotes(): readonly SolarTermNote[] {
  return requireCulturalNotes().VN_SOLAR_TERM_NOTES;
}

export function findSolarTermNoteByQuery(query: string): SolarTermNote | null {
  const num = Number(query);
  if (Number.isInteger(num) && query.trim() !== '') {
    return requireCulturalNotes().findSolarTermNote(num);
  }
  return requireCulturalNotes().findSolarTermNote(query);
}

export function loadCulturalNotes(): readonly CulturalCustomNote[] {
  return requireCulturalNotes().VN_CULTURAL_CUSTOM_NOTES;
}

export function findCulturalNoteById(idOrTopic: string): CulturalCustomNote | null {
  return requireCulturalNotes().findCulturalNote(idOrTopic);
}

export function getAlmanacProvenance(): AlmanacMethodologyProvenance {
  return requireCulturalNotes().VN_ALMANAC_METHODOLOGY_PROVENANCE;
}

export function loadCities(): {
  provinces63: ProvinceLegacy63[];
  provinces34: ProvincePost2025[];
} {
  return {
    provinces63: listProvinces63(),
    provinces34: listProvinces34(),
  };
}
