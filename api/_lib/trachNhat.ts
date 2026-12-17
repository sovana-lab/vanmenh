import {
  findAuspiciousDates,
  sha256Canonical,
  type ElectionalActivity,
  type ElectionalDayResult,
  type ElectionalPersonalProfile,
  type ElectionalTierVi,
  type FindAuspiciousDatesResult,
} from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import {
  canonicalizeBirthInputForInvariant,
  shouldEnforceInvariantOnly,
} from './invariantSanitizer.js';
import { resolveChartTime } from './readingHour.js';
import type { ValidatedTrachNhatRequest } from './validation.js';

export interface ServerTrachNhatPersonalSummary {
  natalYearCanChi: string;
  natalDayCanChi: string;
  dayMasterVi: string;
  dungThanElementVi: string | null;
  hyThanElementVi: string | null;
  kyThanElementsVi: string[];
  menhBranchVi: string;
  hourUnknown?: boolean;
  caveatVi?: string;
}

export interface ServerTrachNhatScoreBreakdownItem {
  key: string;
  labelVi: string;
  delta: number;
}

export interface ServerTrachNhatDayResult extends ElectionalDayResult {
  scoreBreakdown: ServerTrachNhatScoreBreakdownItem[];
  hoangDaoGodNoteVi?: string;
  earlyLateZiNoteVi?: string;
}

export interface ServerTrachNhatReport
  extends Omit<FindAuspiciousDatesResult, 'days' | 'topDays'> {
  days: ServerTrachNhatDayResult[];
  topDays: ServerTrachNhatDayResult[];
  topDaysWarningVi?: string;
  personalProfile?: ServerTrachNhatPersonalSummary;
}

const BRANCHES_VI = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
] as const;

// Ngọc Hạp Chánh Tông: Sát Chủ Dương (kỵ việc dương) theo tháng Âm lịch 1..12
const SAT_CHU_DUONG_BY_LUNAR_MONTH = [0, 1, 1, 10, 4, 4, 1, 4, 1, 4, 7, 4] as const;
const THO_TU_BY_LUNAR_MONTH = [10, 4, 11, 5, 0, 6, 1, 7, 2, 8, 3, 9] as const;
const DUONG_CONG_KY_PAIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 13],
  [2, 11],
  [3, 9],
  [4, 7],
  [5, 5],
  [6, 3],
  [7, 1],
  [7, 29],
  [8, 27],
  [9, 25],
  [10, 23],
  [11, 21],
  [12, 19],
];
const TAM_NUONG_DAYS = new Set([3, 7, 13, 18, 22, 27]);
const NGUYET_KY_DAYS = new Set([5, 14, 23]);

const THO_PHU_BY_LUNAR_MONTH = [1, 5, 9, 1, 5, 9, 1, 5, 9, 1, 5, 9] as const;
const VANG_VONG_BY_LUNAR_MONTH = [2, 5, 8, 11, 3, 6, 9, 0, 4, 7, 10, 1] as const;
const THIEN_CUONG_BY_LUNAR_MONTH = [5, 0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10] as const;

const LUC_HAI_PARTNER = [7, 6, 5, 4, 3, 2, 1, 0, 11, 10, 9, 8] as const;

const BASE_SCORE = 58;
const HARD_VETO_CAP = 47;
const SOFT_TABOO_CAP = 64;
const EARLY_LATE_ZI_NOTE_VI =
  'Giờ Tý gồm Tý sớm (00:00–01:00 đầu ngày) và Tý muộn (23:00–24:00 cuối ngày, theo lịch cổ sang Can Chi ngày kế tiếp).';
const EARLY_LATE_ZI_TIME_RANGE = '00:00–01:00 (Tý sớm) · 23:00–24:00 (Tý muộn)';

function normalizeBranchIndex(branchIndex: number): number {
  return ((Math.trunc(branchIndex) % 12) + 12) % 12;
}

function parseBranchIndexFromCanChi(canChi: string): number | null {
  const tokens = canChi.trim().split(/\s+/);
  for (let i = tokens.length - 1; i >= 0; i -= 1) {
    const idx = (BRANCHES_VI as readonly string[]).indexOf(tokens[i]!);
    if (idx >= 0) return idx;
  }
  return null;
}

function computeTierVi(score: number): ElectionalTierVi {
  if (score >= 82) return 'Đại Cát';
  if (score >= 68) return 'Thuận Lợi';
  if (score >= 52) return 'Trung Hòa';
  if (score >= 36) return 'Cần Lưu Tâm';
  return 'Đại Kỵ';
}

function resolveTamHinhKind(dayBranch: number, natalYearBranch: number): string | null {
  if (dayBranch !== natalYearBranch) {
    if ([2, 5, 8].includes(dayBranch) && [2, 5, 8].includes(natalYearBranch)) {
      return 'Tam Hình Vô Ân';
    }
    if ([1, 10, 7].includes(dayBranch) && [1, 10, 7].includes(natalYearBranch)) {
      return 'Tam Hình Trì Thế';
    }
    if ([0, 3].includes(dayBranch) && [0, 3].includes(natalYearBranch)) {
      return 'Tam Hình Vô Lễ';
    }
    return null;
  }
  if ([4, 6, 9, 11].includes(dayBranch)) {
    return 'Tự Hình';
  }
  return null;
}

interface EventTabooCandidate {
  key: string;
  tag: string;
  breakdownLabelVi: string;
  clashReasonVi: string;
}

function collectEventTaboos(
  activity: ElectionalActivity,
  lunarMonth: number,
  dayBranch: number,
  dayBranchVi: string,
): EventTabooCandidate[] {
  if (lunarMonth < 1 || lunarMonth > 12) return [];
  const candidates: EventTabooCandidate[] = [];

  if (activity === 'cuoi-hoi') {
    const hongSaBranch = lunarMonth % 3 === 1 ? 5 : lunarMonth % 3 === 2 ? 9 : 1;
    if (hongSaBranch === dayBranch) {
      candidates.push({
        key: 'taboo_hong_sa',
        tag: 'Hồng Sa',
        breakdownLabelVi: 'Phạm kỵ Cưới hỏi: Hồng Sa',
        clashReasonVi: `Phạm ngày Hồng Sa (tháng ${lunarMonth} âm lịch, chi ${dayBranchVi} — kỵ cưới hỏi theo Ngọc Hạp Chánh Tông)`,
      });
    }
    const khongPhongBranches =
      lunarMonth <= 3 ? [4, 5] : lunarMonth <= 6 ? [8, 9] : lunarMonth <= 9 ? [11, 0] : [2, 3];
    if (khongPhongBranches.includes(dayBranch)) {
      candidates.push({
        key: 'taboo_khong_phong',
        tag: 'Không Phòng',
        breakdownLabelVi: 'Phạm kỵ Cưới hỏi: Không Phòng',
        clashReasonVi: `Phạm ngày Không Phòng (tháng ${lunarMonth} âm lịch, chi ${dayBranchVi} — kỵ cưới hỏi)`,
      });
    }
  }

  if (activity === 'dong-tho' || activity === 'nhap-trach') {
    if (THO_PHU_BY_LUNAR_MONTH[lunarMonth - 1] === dayBranch) {
      candidates.push({
        key: 'taboo_tho_phu',
        tag: 'Thổ Phủ',
        breakdownLabelVi: 'Phạm kỵ Địa cuộc: Thổ Phủ',
        clashReasonVi: `Phạm ngày Thổ Phủ (tháng ${lunarMonth} âm lịch, chi ${dayBranchVi} — kỵ động thổ, nhập trạch)`,
      });
    }
    if ((13 - lunarMonth) % 12 === dayBranch) {
      candidates.push({
        key: 'taboo_dia_tac',
        tag: 'Địa Tặc',
        breakdownLabelVi: 'Phạm kỵ Địa cuộc: Địa Tặc',
        clashReasonVi: `Phạm ngày Địa Tặc (tháng ${lunarMonth} âm lịch, chi ${dayBranchVi} — kỵ động thổ, nhập trạch)`,
      });
    }
    if (VANG_VONG_BY_LUNAR_MONTH[lunarMonth - 1] === dayBranch) {
      candidates.push({
        key: 'taboo_vang_vong',
        tag: 'Vãng Vong',
        breakdownLabelVi: 'Phạm kỵ Địa cuộc: Vãng Vong',
        clashReasonVi: `Phạm ngày Vãng Vong (tháng ${lunarMonth} âm lịch, chi ${dayBranchVi} — kỵ động thổ, nhập trạch)`,
      });
    }
  }

  if (activity === 'xuat-hanh' || activity === 'khai-truong') {
    if (VANG_VONG_BY_LUNAR_MONTH[lunarMonth - 1] === dayBranch) {
      candidates.push({
        key: 'taboo_vang_vong',
        tag: 'Vãng Vong',
        breakdownLabelVi: 'Phạm kỵ Khởi sự: Vãng Vong',
        clashReasonVi: `Phạm ngày Vãng Vong (tháng ${lunarMonth} âm lịch, chi ${dayBranchVi} — kỵ xuất hành, khai trương)`,
      });
    }
    if (THIEN_CUONG_BY_LUNAR_MONTH[lunarMonth - 1] === dayBranch) {
      candidates.push({
        key: 'taboo_thien_cuong',
        tag: 'Thiên Cương',
        breakdownLabelVi: 'Phạm kỵ Khởi sự: Thiên Cương',
        clashReasonVi: `Phạm ngày Thiên Cương (tháng ${lunarMonth} âm lịch, chi ${dayBranchVi} — kỵ xuất hành, khai trương)`,
      });
    }
  }

  return candidates;
}

function sortDaysForTop(a: ServerTrachNhatDayResult, b: ServerTrachNhatDayResult): number {
  return b.score !== a.score ? b.score - a.score : a.date.localeCompare(b.date);
}

export function enhanceTrachNhatReport(
  result: FindAuspiciousDatesResult,
  personal?: ElectionalPersonalProfile,
  topN?: number,
): ServerTrachNhatReport {
  const hardVetoFlags: boolean[] = [];

  const enhancedDays: ServerTrachNhatDayResult[] = result.days.map((wasmDay) => {
    const lunarMonth = wasmDay.lunarDate.month;
    const lunarDay = wasmDay.lunarDate.day;
    const dayBranch = normalizeBranchIndex(wasmDay.dayBranchIndex);
    const dayBranchVi = BRANCHES_VI[dayBranch]!;

    // 1. Reclassify WASM 'Sát Chủ' -> 'Sát Chủ Âm (kỵ mai táng)'
    const taboos: string[] = [];
    for (const rawTaboo of wasmDay.taboos) {
      const normalized = rawTaboo === 'Sát Chủ' ? 'Sát Chủ Âm (kỵ mai táng)' : rawTaboo;
      if (!taboos.includes(normalized)) {
        taboos.push(normalized);
      }
    }

    const clashReasons: string[] = wasmDay.clashReasons.map((reason) => {
      if (
        reason.startsWith('Phạm ngày Sát Chủ') &&
        !reason.startsWith('Phạm ngày Sát Chủ Âm') &&
        !reason.startsWith('Phạm ngày Sát Chủ Dương')
      ) {
        if (/^Phạm ngày Sát Chủ\s*\((.+)\)$/.test(reason)) {
          return reason.replace(
            /^Phạm ngày Sát Chủ\s*\((.+)\)$/,
            'Phạm ngày Sát Chủ Âm (kỵ mai táng — $1)',
          );
        }
        return 'Phạm ngày Sát Chủ Âm (kỵ mai táng — không kỵ việc dương)';
      }
      return reason;
    });

    const scoreBreakdown: ServerTrachNhatScoreBreakdownItem[] = [
      { key: 'base', labelVi: 'Điểm cơ sở Trạch Nhật', delta: BASE_SCORE },
    ];
    const wasmDelta = wasmDay.score - BASE_SCORE;
    if (wasmDelta !== 0) {
      scoreBreakdown.push({
        key: 'wasm_classical',
        labelVi: 'Tổng hợp 12 Trực · 28 Tú · Hoàng Đạo · Bản mệnh',
        delta: wasmDelta,
      });
    }

    let runningScore = wasmDay.score;

    // 2. Sát Chủ Dương (Ngọc Hạp Chánh Tông)
    const matchesSatChuDuong =
      lunarMonth >= 1 &&
      lunarMonth <= 12 &&
      SAT_CHU_DUONG_BY_LUNAR_MONTH[lunarMonth - 1] === dayBranch;
    if (matchesSatChuDuong) {
      if (!taboos.includes('Sát Chủ Dương (kỵ việc dương)')) {
        taboos.push('Sát Chủ Dương (kỵ việc dương)');
      }
      if (!clashReasons.some((r) => /Sát Chủ Dương/i.test(r))) {
        clashReasons.push(
          `Phạm ngày Sát Chủ Dương (tháng ${lunarMonth} âm lịch, chi ${dayBranchVi} — đại kỵ việc dương theo Ngọc Hạp Chánh Tông)`,
        );
      }
      if (!scoreBreakdown.some((b) => b.key === 'sat_chu_duong')) {
        scoreBreakdown.push({
          key: 'sat_chu_duong',
          labelVi: 'Đại kỵ Sát Chủ Dương (Ngọc Hạp Chánh Tông)',
          delta: -28,
        });
        runningScore -= 28;
      }
    }

    // 3. Event-specific taboos
    const eventTaboos = collectEventTaboos(result.activity, lunarMonth, dayBranch, dayBranchVi);
    let triggeredEventTaboo = false;
    for (const cand of eventTaboos) {
      const alreadyHasTag = taboos.some(
        (t) => t.toLowerCase() === cand.tag.toLowerCase() || t.toLowerCase().includes(cand.tag.toLowerCase()),
      );
      if (!alreadyHasTag) {
        taboos.push(cand.tag);
        if (!clashReasons.some((r) => r.toLowerCase().includes(cand.tag.toLowerCase()))) {
          clashReasons.push(cand.clashReasonVi);
        }
        if (!scoreBreakdown.some((b) => b.key === cand.key)) {
          scoreBreakdown.push({
            key: cand.key,
            labelVi: cand.breakdownLabelVi,
            delta: -12,
          });
          runningScore -= 12;
        }
        triggeredEventTaboo = true;
      }
    }

    // 4. Personal secondary interactions (Lục Hại & Tam Hình)
    if (personal !== undefined) {
      const natalYearBranch = normalizeBranchIndex(personal.natalYearBranchIndex);
      const natalYearBranchVi = BRANCHES_VI[natalYearBranch]!;

      if (LUC_HAI_PARTNER[natalYearBranch] === dayBranch) {
        if (!clashReasons.some((r) => /Lục Hại/i.test(r))) {
          clashReasons.push(
            `Lục Hại bản mệnh (ngày ${dayBranchVi} lục hại tuổi ${natalYearBranchVi})`,
          );
        }
        if (!scoreBreakdown.some((b) => b.key === 'personal_luc_hai')) {
          scoreBreakdown.push({
            key: 'personal_luc_hai',
            labelVi: `Lục Hại tuổi (${dayBranchVi}–${natalYearBranchVi})`,
            delta: -6,
          });
          runningScore -= 6;
        }
      }

      const tamHinhKind = resolveTamHinhKind(dayBranch, natalYearBranch);
      if (tamHinhKind) {
        if (!clashReasons.some((r) => /Tam Hình|Tự Hình|Vô Ân|Trì Thế|Vô Lễ/i.test(r))) {
          clashReasons.push(
            `Phạm ${tamHinhKind} bản mệnh (ngày ${dayBranchVi} tương hình tuổi ${natalYearBranchVi})`,
          );
        }
        if (!scoreBreakdown.some((b) => b.key === 'personal_tam_hinh')) {
          scoreBreakdown.push({
            key: 'personal_tam_hinh',
            labelVi: `${tamHinhKind} (${dayBranchVi}–${natalYearBranchVi})`,
            delta: -6,
          });
          runningScore -= 6;
        }
      }
    }

    // 5. Xung Thái Tuế (annual Tuế Phá + personal Xung Tuổi)
    const yearBranchIndex = parseBranchIndexFromCanChi(wasmDay.canChiYear);
    const isAnnualTuePha =
      yearBranchIndex !== null && (dayBranch + 6) % 12 === yearBranchIndex;
    const isPersonalXungTuoi =
      personal !== undefined &&
      (dayBranch + 6) % 12 === normalizeBranchIndex(personal.natalYearBranchIndex);
    const hasXungThaiTue =
      isAnnualTuePha ||
      isPersonalXungTuoi ||
      taboos.some((t) => /Xung Thái Tuế|Tuế Phá/i.test(t)) ||
      clashReasons.some((r) => /Xung Thái Tuế|Tuế Phá/i.test(r));

    if (isPersonalXungTuoi) {
      if (!taboos.includes('Xung Thái Tuế (Xung Tuổi)')) {
        taboos.push('Xung Thái Tuế (Xung Tuổi)');
      }
      if (!clashReasons.some((r) => /Xung Thái Tuế.*(?:tuổi|bản mệnh)|Xung Tuổi/i.test(r))) {
        const natalYearBranchVi =
          BRANCHES_VI[normalizeBranchIndex(personal!.natalYearBranchIndex)]!;
        clashReasons.push(
          `Xung Thái Tuế bản mệnh (ngày ${dayBranchVi} lục xung tuổi ${natalYearBranchVi})`,
        );
      }
    }

    if (isAnnualTuePha) {
      if (!taboos.includes('Xung Thái Tuế (Tuế Phá)')) {
        taboos.push('Xung Thái Tuế (Tuế Phá)');
      }
      if (!clashReasons.some((r) => /Tuế Phá/i.test(r))) {
        clashReasons.push(
          `Phạm Tuế Phá — Xung Thái Tuế năm ${wasmDay.canChiYear} (ngày ${dayBranchVi} lục xung Thái Tuế ${BRANCHES_VI[yearBranchIndex!]!})`,
        );
      }
    } else if (hasXungThaiTue && !isPersonalXungTuoi) {
      if (!taboos.some((t) => /Xung Thái Tuế/i.test(t))) {
        const fallbackTag = clashReasons.some((r) => /Xung Tuổi|bản mệnh/i.test(r))
          ? 'Xung Thái Tuế (Xung Tuổi)'
          : 'Xung Thái Tuế (Tuế Phá)';
        taboos.push(fallbackTag);
      }
      if (!clashReasons.some((r) => /Xung Thái Tuế|Tuế Phá/i.test(r))) {
        clashReasons.push(`Phạm Xung Thái Tuế (ngày ${dayBranchVi})`);
      }
    }

    // 6. Hard & Soft Veto Score Caps & Clamping
    const isSatChuDuong =
      matchesSatChuDuong || taboos.some((t) => /Sát Chủ Dương/i.test(t));
    const isThoTu =
      (lunarMonth >= 1 &&
        lunarMonth <= 12 &&
        THO_TU_BY_LUNAR_MONTH[lunarMonth - 1] === dayBranch) ||
      taboos.some((t) => /Thọ Tử/i.test(t));
    const isDuongCongKy =
      DUONG_CONG_KY_PAIRS.some(([m, d]) => m === lunarMonth && d === lunarDay) ||
      taboos.some((t) => /Dương Công/i.test(t));
    const isNguyetPha =
      wasmDay.truc12.isNguyetPha || taboos.some((t) => /Nguyệt Phá/i.test(t));

    const isHardVeto =
      isSatChuDuong || isThoTu || isDuongCongKy || isNguyetPha || hasXungThaiTue;
    hardVetoFlags.push(isHardVeto);

    const isTamNuong =
      TAM_NUONG_DAYS.has(lunarDay) || taboos.some((t) => /Tam Nương/i.test(t));
    const isNguyetKy =
      NGUYET_KY_DAYS.has(lunarDay) || taboos.some((t) => /Nguyệt Kỵ/i.test(t));
    const hasEventTaboo =
      triggeredEventTaboo ||
      taboos.some((t) =>
        /Hồng Sa|Không Phòng|Thổ Phủ|Địa Tặc|Vãng Vong|Thiên Cương/i.test(t),
      );
    const isSoftTaboo = !isHardVeto && (isTamNuong || isNguyetKy || hasEventTaboo);

    if (isHardVeto && runningScore > HARD_VETO_CAP) {
      scoreBreakdown.push({
        key: 'veto_hard_cap',
        labelVi: 'Giới hạn trần đại kỵ (≤47)',
        delta: HARD_VETO_CAP - runningScore,
      });
      runningScore = HARD_VETO_CAP;
    } else if (isSoftTaboo && runningScore > SOFT_TABOO_CAP) {
      scoreBreakdown.push({
        key: 'veto_soft_cap',
        labelVi: 'Giới hạn trần ngày kỵ (≤64)',
        delta: SOFT_TABOO_CAP - runningScore,
      });
      runningScore = SOFT_TABOO_CAP;
    }

    const clampedScore = Math.min(100, Math.max(0, Math.round(runningScore)));
    if (clampedScore !== runningScore) {
      scoreBreakdown.push({
        key: 'score_clamp',
        labelVi: 'Chuẩn hóa thang điểm 0–100',
        delta: clampedScore - runningScore,
      });
      runningScore = clampedScore;
    }

    const score = clampedScore;
    const tierVi = computeTierVi(score);

    // 7. Thiên Đức (Kim Đường) & Tý sớm/muộn notes (preserve day.hoangDaoGodVi untouched!)
    const hoangDaoGodNoteVi =
      wasmDay.hoangDaoGodVi === 'Thiên Đức' ? 'Thiên Đức (Kim Đường)' : undefined;
    const auspiciousReasons = wasmDay.auspiciousReasons.map((reason) =>
      reason === 'Ngày Hoàng Đạo (Thiên Đức)'
        ? 'Ngày Hoàng Đạo (Thiên Đức · Kim Đường)'
        : reason,
    );
    const hoangDaoHours = wasmDay.hoangDaoHours.map((slot) => ({
      ...slot,
      godVi: slot.godVi === 'Thiên Đức' ? 'Thiên Đức (Kim Đường)' : slot.godVi,
      timeRange: slot.branchIndex === 0 ? EARLY_LATE_ZI_TIME_RANGE : slot.timeRange,
    }));
    const earlyLateZiNoteVi = hoangDaoHours.some((slot) => slot.branchIndex === 0)
      ? EARLY_LATE_ZI_NOTE_VI
      : undefined;

    return {
      ...wasmDay,
      hoangDaoHours,
      taboos,
      score,
      tierVi,
      clashReasons,
      auspiciousReasons,
      scoreBreakdown,
      ...(hoangDaoGodNoteVi ? { hoangDaoGodNoteVi } : {}),
      ...(earlyLateZiNoteVi ? { earlyLateZiNoteVi } : {}),
    };
  });

  // 8. Demote Hard-Veto days out of topDays & recompute sha256
  const limit = Math.max(
    1,
    Math.trunc(topN ?? (result.topDays.length > 0 ? result.topDays.length : 5)),
  );
  const cleanDays = enhancedDays.filter((_, idx) => !hardVetoFlags[idx]);
  let topDays: ServerTrachNhatDayResult[];
  let topDaysWarningVi: string | undefined;

  if (cleanDays.length > 0) {
    topDays = [...cleanDays].sort(sortDaysForTop).slice(0, limit);
  } else {
    topDays = [...enhancedDays].sort(sortDaysForTop).slice(0, limit);
    if (enhancedDays.length > 0) {
      topDaysWarningVi =
        'Khoảng ngày đã chọn chưa có ngày sạch đại kỵ (Sát Chủ Dương, Thọ Tử, Dương Công Kỵ Nhật, Nguyệt Phá hoặc Xung Thái Tuế); tạm xếp hạng các ngày ít xung nhất để tham khảo hoặc mở rộng khoảng ngày.';
    }
  }

  const sha256 = sha256Canonical({
    basis: result.basis,
    calendarMode: result.calendarMode,
    location: result.location,
    startDate: result.startDate,
    endDate: result.endDate,
    activity: result.activity,
    personalized: result.personalized,
    totalDaysEvaluated: result.totalDaysEvaluated,
    days: enhancedDays,
    topDays,
    ...(topDaysWarningVi ? { topDaysWarningVi } : {}),
  });

  return {
    sha256,
    basis: result.basis,
    calendarMode: result.calendarMode,
    location: result.location,
    startDate: result.startDate,
    endDate: result.endDate,
    activity: result.activity,
    personalized: result.personalized,
    totalDaysEvaluated: result.totalDaysEvaluated,
    days: enhancedDays,
    topDays,
    ...(topDaysWarningVi ? { topDaysWarningVi } : {}),
  };
}

export function computeServerTrachNhat(req: ValidatedTrachNhatRequest): ServerTrachNhatReport {
  let personal: ElectionalPersonalProfile | undefined;
  let personalProfile: ServerTrachNhatPersonalSummary | undefined;

  if (req.birthInput) {
    const isInvariant = shouldEnforceInvariantOnly({
      input: req.birthInput,
      reqRectStatus: null,
      resolvedRectStatus: null,
      lockedBranch: req.birthInput.lockedShichenBranch,
    });
    const canonicalBirthInput = canonicalizeBirthInputForInvariant(req.birthInput, isInvariant);
    const { effectiveTemporal } = resolveChartTime(
      canonicalBirthInput,
      canonicalBirthInput.lockedShichenBranch,
      isInvariant,
    );

    const chart = compileChartIR({
      temporal: effectiveTemporal,
      gender: canonicalBirthInput.gender,
      targetYear: canonicalBirthInput.targetYear,
      ...(canonicalBirthInput.activeSilo === 'bac-phai-phi-tinh'
        ? { includeBacPhaiPhiTinh: true }
        : {}),
    });

    if (isInvariant) {
      // Classical Bát Tự invariant: never infer Thân Vượng/Nhược or Dụng Thần without the hour pillar.
      // Restrict personalization to safe Year-Branch + Day-Master / Day-Branch clash & harmony checks only.
      personal = {
        natalYearStemIndex: effectiveTemporal.pillars.baziYearPillar.stemIndex,
        natalYearBranchIndex: effectiveTemporal.pillars.baziYearPillar.branchIndex,
        natalDayStemIndex: effectiveTemporal.pillars.dayPillar.stemIndex,
        natalDayBranchIndex: effectiveTemporal.pillars.dayPillar.branchIndex,
      };

      personalProfile = {
        natalYearCanChi: effectiveTemporal.pillars.baziYearPillar.labelVi,
        natalDayCanChi: effectiveTemporal.pillars.dayPillar.labelVi,
        dayMasterVi: `${chart.bazi.dayMasterStemVi} (${chart.bazi.dayMasterElementVi})`,
        dungThanElementVi: null,
        hyThanElementVi: null,
        kyThanElementsVi: [],
        menhBranchVi: '',
        hourUnknown: true,
        caveatVi:
          'Chưa có giờ sinh xác thực nên không luận Thân Vượng/Nhược hay Dụng Thần (thiếu trụ Giờ); chỉ đối chiếu xung/hợp theo Niên chi và Nhật trụ.',
      };
    } else {
      const activeSheet =
        canonicalBirthInput.activeSilo === 'toan-thu'
          ? chart.ziweiToanThu
          : canonicalBirthInput.activeSilo === 'bac-phai-phi-tinh' && chart.ziweiBacPhaiPhiTinh
            ? chart.ziweiBacPhaiPhiTinh
            : chart.ziweiNamPhai;
      const dungThan = chart.bazi.dungThanSynthesis ?? chart.bazi.phuUcDungThan;

      personal = {
        natalYearStemIndex: effectiveTemporal.pillars.baziYearPillar.stemIndex,
        natalYearBranchIndex: effectiveTemporal.pillars.baziYearPillar.branchIndex,
        natalDayStemIndex: effectiveTemporal.pillars.dayPillar.stemIndex,
        natalDayBranchIndex: effectiveTemporal.pillars.dayPillar.branchIndex,
        dungThanElementVi: dungThan.dungThanElementVi,
        hyThanElementVi: dungThan.hyThanElementVi,
        kyThanElementsVi: dungThan.kyThanElementsVi,
        menhBranchIndex: activeSheet.menhBranch,
      };

      personalProfile = {
        natalYearCanChi: effectiveTemporal.pillars.baziYearPillar.labelVi,
        natalDayCanChi: effectiveTemporal.pillars.dayPillar.labelVi,
        dayMasterVi: `${chart.bazi.dayMasterStemVi} (${chart.bazi.dayMasterElementVi})`,
        dungThanElementVi: dungThan.dungThanElementVi,
        hyThanElementVi: dungThan.hyThanElementVi,
        kyThanElementsVi: dungThan.kyThanElementsVi,
        menhBranchVi: activeSheet.palaces[activeSheet.menhBranch]?.branchVi ?? '',
      };
    }
  }

  const result = findAuspiciousDates({
    startDate: req.startDate,
    endDate: req.endDate,
    activity: req.activity,
    location: req.location,
    calendarMode: req.calendarMode,
    topN: req.topN,
    ...(personal ? { personal } : {}),
  });

  const enhanced = enhanceTrachNhatReport(result, personal, req.topN);
  return {
    ...enhanced,
    ...(personalProfile ? { personalProfile } : {}),
  };
}
