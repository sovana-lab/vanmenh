import type { NormalizedBirthTemporal } from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  castZiweiChart,
  detectDinhTapCuc,
  detectStructuredPatterns,
  type BaziChartIR,
  type BaziStrengthClass,
  type Gender,
  type ZiweiChartIR,
  type ZiweiMultiLayerSihuaIR,
  type ZiweiPalaceIR,
  type ZiweiSilo,
  type ZiweiStructuredPatternIR,
} from 'sovana-kernel';
import {
  CAT_AUX_STARS,
  SAT_AUX_STARS,
  STRONG_SAT_STARS,
  computeExpertPalaceScores as computeWasmExpertPalaceScores,
  getEffectiveMajorStars,
  scoreTierFromNumber,
} from 'sovana-solver';
import type {
  ExpertMonthlyWaveEntry,
  ExpertPalaceScore,
  ExpertPastYearCheck,
  ExpertTuHuyetAlert,
} from './expertTypes.js';

export {
  CAT_AUX_STARS,
  SAT_AUX_STARS,
  STRONG_SAT_STARS,
  getEffectiveMajorStars,
  scoreTierFromNumber,
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

const SENSITIVE_MALEFIC_PALACES = new Set([
  'Phu Thê',
  'Phúc Đức',
  'Mệnh',
  'Tài Bạch',
  'Tật Ách',
]);

function isStrongBrightness(b: string | null | undefined): boolean {
  return Boolean(b && /^(Miếu|Vượng|M|V)/i.test(b.trim()));
}

function isHamBrightness(b: string | null | undefined): boolean {
  return Boolean(b && /^(Hãm|H)/i.test(b.trim()));
}

/**
 * Non-Masking Malefic Cap & "Cát trung tàng Sát" detector.
 * Prevents bright major stars or auspicious combos from inflating palaces that
 * co-locate Địa Không / Địa Kiếp or compound Kình/Đà Hãm + Thiên Hình + Cô/Quả
 * into deceptive 90+ scores.
 */
export function computeExpertPalaceScores(sheet: ZiweiChartIR): ExpertPalaceScore[] {
  const baseScores = computeWasmExpertPalaceScores(sheet) as ExpertPalaceScore[];

  return baseScores.map((entry) => {
    const palace = sheet.palaces[entry.branchIndex];
    if (!palace) return entry;

    const allStars = [...palace.majorStars, ...palace.minorStars];
    const minorNames = new Set(palace.minorStars.map((s) => s.name));
    const hasDiaKhong = minorNames.has('Địa Không');
    const hasDiaKiep = minorNames.has('Địa Kiếp');
    const khongKiepCount = (hasDiaKhong ? 1 : 0) + (hasDiaKiep ? 1 : 0);

    const kinhDaStars = palace.minorStars.filter(
      (s) => s.name === 'Kình Dương' || s.name === 'Đà La',
    );
    const hasKinhDa = kinhDaStars.length > 0;
    const hasKinhDaHam = kinhDaStars.some((s) => isHamBrightness(s.brightness));
    const hasThienHinh = minorNames.has('Thiên Hình');
    const hasCoQua = minorNames.has('Cô Thần') || minorNames.has('Quả Tú');
    const hasHoaLinh = minorNames.has('Hỏa Tinh') || minorNames.has('Linh Tinh');
    const hasHoaKy = allStars.some((s) => s.sihuaTransform === 'Hóa Kỵ');

    const severeMalefics: string[] = [];
    if (hasDiaKhong) severeMalefics.push('Địa Không');
    if (hasDiaKiep) severeMalefics.push('Địa Kiếp');
    for (const kd of kinhDaStars) {
      severeMalefics.push(isHamBrightness(kd.brightness) ? `${kd.name} (Hãm)` : kd.name);
    }
    if (hasThienHinh) severeMalefics.push('Thiên Hình');
    if (minorNames.has('Cô Thần')) severeMalefics.push('Cô Thần');
    if (minorNames.has('Quả Tú')) severeMalefics.push('Quả Tú');
    if (hasHoaKy) severeMalefics.push('Hóa Kỵ');

    const extraCluster =
      (hasKinhDa ? 1 : 0) +
      (hasThienHinh ? 1 : 0) +
      (hasCoQua ? 1 : 0) +
      (hasHoaLinh ? 1 : 0) +
      (hasHoaKy ? 1 : 0);

    const isSensitive = SENSITIVE_MALEFIC_PALACES.has(entry.palaceName);
    let penalty = 0;
    let cap = 100;

    if (isSensitive) {
      if (
        khongKiepCount >= 2 ||
        (khongKiepCount >= 1 && (hasKinhDaHam || extraCluster >= 2))
      ) {
        penalty = 18;
        cap = 60;
      } else if (khongKiepCount === 1) {
        penalty = 14;
        cap = 74;
      } else if (hasKinhDaHam && (hasThienHinh || hasCoQua || hasHoaKy)) {
        penalty = 12;
        cap = 68;
      }
    } else if (khongKiepCount >= 2) {
      penalty = 12;
      cap = 72;
    } else if (khongKiepCount === 1 && extraCluster >= 2) {
      penalty = 10;
      cap = 74;
    }

    if (penalty === 0 && cap === 100) {
      return entry;
    }

    const rawScore = entry.score;
    const adjustedScore = clamp(Math.min(rawScore - penalty, cap), 18, 98);
    const hasBrightMask =
      rawScore >= 72 ||
      palace.majorStars.some((s) => isStrongBrightness(s.brightness)) ||
      entry.catStars.length >= 2;

    const maleficLabel = severeMalefics.slice(0, 4).join(', ');
    const catTrungTangSatVi =
      hasBrightMask && severeMalefics.length > 0
        ? `Cát trung tàng Sát: cung ${entry.palaceName} đồng cung ${maleficLabel}, dễ có áp lực ngầm nếu chủ quan.`
        : null;

    const annualDelta = entry.annualDelta ?? 0;
    const adjustedAnnualScore = clamp(adjustedScore + annualDelta, 15, 99);
    const adjustedTier = scoreTierFromNumber(adjustedScore);

    return {
      ...entry,
      score: adjustedScore,
      tierVi: adjustedTier,
      annualScore: adjustedAnnualScore,
      catTrungTangSatVi,
      summaryVi:
        catTrungTangSatVi && !entry.summaryVi.includes('Cát trung tàng Sát')
          ? `${entry.summaryVi} [Cát trung tàng Sát: đồng cung ${maleficLabel}]`
          : entry.summaryVi,
    };
  });
}

const PALACE_RISK_REMEDY: Record<string, string> = {
  Mệnh: 'Giữ nhịp quyết định điềm tĩnh, tránh nóng vội khi gặp áp lực.',
  'Phụ Mẫu': 'Quan tâm sức khỏe cha mẹ và giữ giao tiếp mềm mỏng với cấp trên.',
  'Phúc Đức': 'Ưu tiên ngủ đủ, giải tỏa căng thẳng định kỳ và tránh thị phi.',
  'Điền Trạch': 'Kiểm tra kỹ giấy tờ pháp lý trước khi mua bán nhà đất.',
  'Quan Lộc': 'Làm việc theo quy trình rõ ràng, lưu văn bản và tránh ôm đồm.',
  'Nô Bộc': 'Thận trọng khi cho vay mượn, bảo lãnh hoặc hùn hạp làm ăn.',
  'Thiên Di': 'Chuẩn bị kế hoạch dự phòng khi đi xa và giữ lời nói chuẩn mực.',
  'Tật Ách': 'Khám sức khỏe định kỳ, điều chỉnh giờ ngủ và ăn uống điều độ.',
  'Tài Bạch': 'Giữ quỹ dự phòng tối thiểu 6 tháng, tránh lướt sóng hay vay nợ quá sức.',
  'Tử Tức': 'Kiên nhẫn lắng nghe con cái, đồng hành nhẹ nhàng thay vì áp đặt.',
  'Phu Thê': 'Tìm hiểu kỹ trước khi cam kết, ưu tiên đối thoại thẳng thắn.',
  'Huynh Đệ': 'Minh bạch ranh giới tài chính giữa anh em, tránh đứng ra vay hộ.',
};

export function detectTuHuyetAlert(
  sheet: ZiweiChartIR,
  scores: readonly ExpertPalaceScore[],
  lunarBirthYear?: number,
): ExpertTuHuyetAlert {
  const patterns = detectStructuredPatterns(sheet);
  const dinhTap = lunarBirthYear ? detectDinhTapCuc(sheet, lunarBirthYear) : { allHits: [], activeHits: [] };

  const sorted = [...scores].sort((a, b) => a.score - b.score);
  const lowest = sorted[0]!;
  const riskPercent = clamp(100 - lowest.score, 8, 75);

  const severePattern = patterns.find(
    (p) => p.effectiveLevel === 'PHA_CACH' || p.effectiveLevel === 'CANH_BAO',
  );
  const hungActiveHit = dinhTap.activeHits.find((h) => h.polarity === 'HUNG');

  const satList = lowest.satStars.slice(0, 3);
  const pressList = lowest.externalPressures.slice(0, 2);
  const reasonParts: string[] = [];

  if (satList.length > 0) {
    reasonParts.push(`tụ ${satList.join(', ')} ngay tại cung`);
  }
  if (pressList.length > 0) {
    reasonParts.push(`chịu lực xung từ ${pressList.join(' và ')}`);
  }
  if (lowest.tuanTrietFlags.length > 0 && lowest.score < 55) {
    reasonParts.push(`có ${lowest.tuanTrietFlags.join('/')} cản nhịp phát triển sớm`);
  }
  if (severePattern && severePattern.palaces.includes(lowest.palaceName)) {
    reasonParts.push(`ứng thế "${severePattern.nameVi}"`);
  }

  const reasonBody =
    reasonParts.length > 0
      ? `Cung ${lowest.palaceName} (${lowest.branchVi}) là điểm yếu rõ nhất trên lá số (${lowest.score}/100) do ${reasonParts.join('; ')}.`
      : `Cung ${lowest.palaceName} (${lowest.branchVi}) có điểm vận khí thấp nhất bàn (${lowest.score}/100), đòi hỏi sự tỉnh táo hơn các mảng khác.`;

  const extraActive = hungActiveHit
    ? ` Trong năm xem hạn, cần chú ý thêm tín hiệu "${hungActiveHit.nameVi}" tại cung ${hungActiveHit.palaceName}.`
    : '';

  const remedyVi =
    PALACE_RISK_REMEDY[lowest.palaceName] ??
    'Chủ động quản trị rủi ro, đi chậm ở các quyết định lớn và giữ quỹ dự phòng an toàn.';

  return {
    palaceName: lowest.palaceName,
    branchVi: lowest.branchVi,
    branchIndex: lowest.branchIndex,
    score: lowest.score,
    riskPercent,
    headlineVi: `Điểm cần lưu tâm nhất: Cung ${lowest.palaceName} (${lowest.branchVi})`,
    plainReasonVi: `${reasonBody}${extraActive}`,
    remedyVi,
    sourceVi: severePattern
      ? severePattern.classicalSource
      : hungActiveHit
        ? `Định Tập · ${hungActiveHit.classicalNote}`
        : 'Tử Vi Đẩu Số Toàn Thư · Nguyên tắc Cát Hung Tam Phương Tứ Chính',
  };
}

const PALACE_YEAR_THEME: Record<string, string> = {
  Mệnh: 'định hướng cá nhân',
  'Phụ Mẫu': 'gia đình & giấy tờ',
  'Phúc Đức': 'tinh thần & nghỉ ngơi',
  'Điền Trạch': 'nhà cửa & tài sản',
  'Quan Lộc': 'công việc & học tập',
  'Nô Bộc': 'đồng nghiệp & hợp tác',
  'Thiên Di': 'di chuyển & giao tiếp',
  'Tật Ách': 'sức khỏe & sinh hoạt',
  'Tài Bạch': 'thu chi & dòng tiền',
  'Tử Tức': 'con cái & sáng tạo',
  'Phu Thê': 'tình cảm & gia đạo',
  'Huynh Đệ': 'anh em & bạn thân',
};

export function computePastThreeYears(
  temporal: NormalizedBirthTemporal,
  gender: Gender,
  birthYear: number,
  targetYear: number,
  silo: ZiweiSilo,
): ExpertPastYearCheck[] {
  const results: ExpertPastYearCheck[] = [];

  for (let y = targetYear - 3; y <= targetYear - 1; y++) {
    if (y < birthYear) continue;
    const yearSheet = castZiweiChart(temporal, gender, silo, y);
    const ln = yearSheet.luuNien;
    if (!ln) continue;

    const lnPalace = yearSheet.palaces[ln.luuNienPalaceBranch]!;
    const tieuHanPalace = yearSheet.palaces[ln.tieuHanPalaceBranch]!;
    const dhPalace =
      ln.activeDaiHanPalaceBranch !== null
        ? yearSheet.palaces[ln.activeDaiHanPalaceBranch]!
        : yearSheet.palaces[yearSheet.menhBranch]!;

    const lnStars = ln.luuDongTinhByBranch[ln.luuNienPalaceBranch] ?? [];
    const sihuaInLn = ln.luuNienSihua.filter(
      (s) => s.branchIndex === ln.luuNienPalaceBranch || s.branchIndex === ln.tieuHanPalaceBranch,
    );
    const hoaKy = ln.luuNienSihua.find((s) => s.transform === 'Hóa Kỵ');
    const hoaLoc = ln.luuNienSihua.find((s) => s.transform === 'Hóa Lộc');

    const satInPalace = lnPalace.minorStars
      .filter((s) => STRONG_SAT_STARS.has(s.name))
      .map((s) => s.name);
    const hasHardTransit =
      lnStars.some((s) => s === 'Lưu Kình Dương' || s === 'Lưu Đà La' || s === 'Lưu Bạch Hổ' || s === 'Lưu Tang Môn') ||
      sihuaInLn.some((s) => s.transform === 'Hóa Kỵ') ||
      satInPalace.length >= 2;
    const hasGoodTransit =
      lnStars.some((s) => s === 'Lưu Lộc Tồn' || s === 'Lưu Thiên Mã') ||
      sihuaInLn.some((s) => s.transform === 'Hóa Lộc' || s.transform === 'Hóa Khoa' || s.transform === 'Hóa Quyền');

    const tone: 'CAT' | 'TRUNG' | 'THU_THACH' =
      hasHardTransit && !hasGoodTransit
        ? 'THU_THACH'
        : hasGoodTransit && !hasHardTransit
          ? 'CAT'
          : 'TRUNG';

    const themeMain = PALACE_YEAR_THEME[lnPalace.palaceName] ?? 'nhịp sống thường ngày';
    const themeSub =
      tieuHanPalace.palaceName !== lnPalace.palaceName
        ? ` và mảng ${PALACE_YEAR_THEME[tieuHanPalace.palaceName] ?? tieuHanPalace.palaceName}`
        : '';

    const headlineVi =
      tone === 'THU_THACH'
        ? `Năm ${y} (${ln.yearCanChiVi}) · Thử thách tại ${lnPalace.palaceName}`
        : tone === 'CAT'
          ? `Năm ${y} (${ln.yearCanChiVi}) · Điểm sáng tại ${lnPalace.palaceName}`
          : `Năm ${y} (${ln.yearCanChiVi}) · Chuyển nhịp tại ${lnPalace.palaceName}`;

    const transitNotes: string[] = [];
    if (hoaLoc) transitNotes.push(`Lưu Hóa Lộc tại ${hoaLoc.palaceName}`);
    if (hoaKy) transitNotes.push(`Lưu Hóa Kỵ tại ${hoaKy.palaceName}`);
    if (lnStars.length > 0) transitNotes.push(lnStars.slice(0, 2).join(', '));

    const summaryVi = `Tuổi ${ln.nominalAge} (ĐH ${dhPalace.palaceName}), trọng tâm ${themeMain}${themeSub}.${
      transitNotes.length > 0 ? ` ${transitNotes.join('; ')}.` : ''
    }`;

    const checkPromptVi = `Đối chiếu ${y}: mảng ${themeMain} có nổi bật không?`;

    const transitTags = Array.from(
      new Set([
        `LN: ${lnPalace.palaceName}`,
        `TH: ${tieuHanPalace.palaceName}`,
        ...lnStars.slice(0, 1),
        ...sihuaInLn.slice(0, 1).map((s) => `Lưu ${s.transform}`),
      ]),
    );

    results.push({
      year: y,
      yearCanChiVi: ln.yearCanChiVi,
      nominalAge: ln.nominalAge,
      luuNienPalaceName: lnPalace.palaceName,
      luuNienBranchVi: lnPalace.branchVi,
      tieuHanPalaceName: tieuHanPalace.palaceName,
      activeDaiHanPalaceName: dhPalace.palaceName,
      transitTags,
      headlineVi,
      summaryVi,
      checkPromptVi,
      tone,
    });
  }

  return results;
}

const MONTH_ACTION_BY_PALACE: Record<string, { do1: string; do2: string; dont1: string; dont2: string }> = {
  Mệnh: {
    do1: 'Chốt mục tiêu cốt lõi.',
    do2: 'Giữ kỷ luật kế hoạch.',
    dont1: 'Tránh ôm việc quá sức.',
    dont2: 'Tránh quyết định vội.',
  },
  'Phụ Mẫu': {
    do1: 'Hoàn tất giấy tờ, trao đổi rõ.',
    do2: 'Quan tâm sức khỏe gia đình.',
    dont1: 'Tránh tranh cãi, ký vội.',
    dont2: 'Tránh quyết định vội.',
  },
  'Phúc Đức': {
    do1: 'Nghỉ ngơi đều, giữ tinh thần.',
    do2: 'Giữ kỷ luật kế hoạch.',
    dont1: 'Tránh thức khuya, lo nghĩ.',
    dont2: 'Tránh tranh cãi không cần thiết.',
  },
  'Điền Trạch': {
    do1: 'Kiểm kỹ pháp lý nhà đất.',
    do2: 'Giữ quỹ dự phòng an toàn.',
    dont1: 'Tránh cọc thiếu giấy tờ.',
    dont2: 'Tránh quyết định vội.',
  },
  'Quan Lộc': {
    do1: 'Bàn giao kết quả rõ ràng.',
    do2: 'Giữ kỷ luật kế hoạch.',
    dont1: 'Tránh ôm việc quá sức.',
    dont2: 'Tránh quyết định vội.',
  },
  'Nô Bộc': {
    do1: 'Kết nối cộng sự tin cậy.',
    do2: 'Rà soát kỹ trước khi chốt.',
    dont1: 'Tránh cho vay, bảo lãnh.',
    dont2: 'Tránh tranh cãi không cần thiết.',
  },
  'Thiên Di': {
    do1: 'Chủ động gặp đối tác mới.',
    do2: 'Rà soát kỹ trước khi chốt.',
    dont1: 'Tránh đi vội, giữ an toàn.',
    dont2: 'Tránh quyết định vội.',
  },
  'Tật Ách': {
    do1: 'Ưu tiên giấc ngủ, khám sớm.',
    do2: 'Quan tâm sức khỏe gia đình.',
    dont1: 'Tránh thức khuya, bỏ bữa.',
    dont2: 'Tránh ôm việc quá sức.',
  },
  'Tài Bạch': {
    do1: 'Rà soát thu chi, giữ quỹ.',
    do2: 'Giữ quỹ dự phòng an toàn.',
    dont1: 'Tránh vay nợ, lướt sóng.',
    dont2: 'Tránh quyết định vội.',
  },
  'Tử Tức': {
    do1: 'Dành thời gian cho gia đình.',
    do2: 'Quan tâm sức khỏe gia đình.',
    dont1: 'Tránh nóng nảy, áp đặt.',
    dont2: 'Tránh tranh cãi không cần thiết.',
  },
  'Phu Thê': {
    do1: 'Trò chuyện thẳng thắn.',
    do2: 'Giữ kỷ luật kế hoạch.',
    dont1: 'Tránh nóng nảy, áp đặt.',
    dont2: 'Tránh tranh cãi không cần thiết.',
  },
  'Huynh Đệ': {
    do1: 'Giữ hòa nhã, minh bạch tiền.',
    do2: 'Rà soát kỹ trước khi chốt.',
    dont1: 'Tránh cho vay, bảo lãnh.',
    dont2: 'Tránh tranh cãi không cần thiết.',
  },
};

const LUC_SAT_STARS = new Set([
  'Địa Không',
  'Địa Kiếp',
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
]);

const PALACE_PLAIN_DOMAIN: Record<string, string> = {
  Mệnh: 'định hướng cá nhân',
  'Phụ Mẫu': 'gia đình & giấy tờ',
  'Phúc Đức': 'tinh thần & nghỉ ngơi',
  'Điền Trạch': 'nhà cửa & tài sản',
  'Quan Lộc': 'công việc & học tập',
  'Nô Bộc': 'đồng nghiệp & hợp tác',
  'Thiên Di': 'di chuyển & giao tiếp',
  'Tật Ách': 'sức khỏe & sinh hoạt',
  'Tài Bạch': 'thu chi & dòng tiền',
  'Tử Tức': 'con cái & sáng tạo',
  'Phu Thê': 'tình cảm & gia đạo',
  'Huynh Đệ': 'anh em & bạn thân',
};

export interface EnrichedExpertMonthlyWaveEntry extends ExpertMonthlyWaveEntry {
  plainSummaryVi: string;
  expertDetailVi: string;
}

export interface ExpertAnnualSihuaPlacement {
  transform: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';
  starName: string;
  palaceName: string;
  branchIndex: number;
  branchVi: string;
}

export interface ExpertAnnualMonthHighlight {
  lunarMonth: number;
  palaceName: string;
  branchVi: string;
  score: number;
  reasonVi: string;
}

export interface ExpertAnnualTransitSummary {
  targetYear: number;
  yearCanChiVi: string;
  nominalAge: number;
  luuNienPalaceName: string;
  luuNienBranchIndex: number;
  luuNienBranchVi: string;
  tieuHanPalaceName: string;
  tieuHanBranchIndex: number;
  tieuHanBranchVi: string;
  luuNienSihua: ExpertAnnualSihuaPlacement[];
  brightestMonths: ExpertAnnualMonthHighlight[];
  defensiveMonths: ExpertAnnualMonthHighlight[];
  plainSummaryVi: string;
  expertSummaryVi: string;
}

export function computeMonthlyFortuneWave(
  sheet: ZiweiChartIR,
  temporal: NormalizedBirthTemporal,
  scores: readonly ExpertPalaceScore[],
  targetYear: number,
): EnrichedExpertMonthlyWaveEntry[] {
  const ln = sheet.luuNien;
  const multi = analyzeZiweiMultiLayerSihua(sheet, temporal, { targetYear });
  const scoreByBranch = new Map(scores.map((s) => [s.branchIndex, s.score]));

  const entries: EnrichedExpertMonthlyWaveEntry[] = [];

  for (let m = 1; m <= 12; m++) {
    const nh = ln?.nguyetHan[m - 1];
    const branchIndex = nh?.branchIndex ?? (m - 1) % 12;
    const oppBranchIndex = (branchIndex + 6) % 12;
    const palace = sheet.palaces[branchIndex]!;
    const baseScore = scoreByBranch.get(branchIndex) ?? 64;

    // 1. Chính tinh (Miếu/Vượng/Hãm) including borrowed major stars for Vô Chính Diệu
    const effectiveMajors = getEffectiveMajorStars(palace);
    const brightMajors = effectiveMajors.filter((s) => isStrongBrightness(s.brightness));
    const dimMajors = effectiveMajors.filter((s) => isHamBrightness(s.brightness));
    let majorDelta = 0;
    majorDelta += Math.min(6, brightMajors.length * 3);
    majorDelta -= Math.min(6, dimMajors.length * 3);
    if (palace.voChinhDieu) majorDelta -= 1;

    // 2. Lục Sát Tinh (Không/Kiếp/Kình/Đà/Hỏa/Linh)
    const satStarsHere = palace.minorStars
      .filter((s) => LUC_SAT_STARS.has(s.name))
      .map((s) => (isHamBrightness(s.brightness) ? `${s.name} (Hãm)` : s.name));
    let satDelta = 0;
    for (const s of palace.minorStars) {
      if (s.name === 'Địa Không' || s.name === 'Địa Kiếp') satDelta -= 4;
      else if (s.name === 'Kình Dương' || s.name === 'Đà La') satDelta -= 3;
      else if (s.name === 'Hỏa Tinh' || s.name === 'Linh Tinh') satDelta -= 2;
    }
    satDelta = Math.max(-12, satDelta);

    // 3. Tứ Hóa Lưu Nguyệt + Lưu Niên + Bản Mệnh (Song Lộc, Song Kỵ, Lộc Kỵ giao chiến)
    const monthSihuaEntry = multi.luuNguyetSihua.find((x) => x.lunarMonth === m);
    const monthSihuaHere = (monthSihuaEntry?.transforms ?? []).filter(
      (t) => t.branchIndex === branchIndex || t.branchIndex === oppBranchIndex,
    );
    const annualSihuaHere = (ln?.luuNienSihua ?? []).filter(
      (t) => t.branchIndex === branchIndex || t.branchIndex === oppBranchIndex,
    );
    const natalSihuaHere = [...palace.majorStars, ...palace.minorStars].filter((s) => Boolean(s.sihuaTransform));

    let sihuaDelta = 0;
    const sihuaTags: string[] = [];
    let locCount = 0;
    let kyCount = 0;

    for (const s of natalSihuaHere) {
      if (s.sihuaTransform === 'Hóa Lộc') locCount += 1;
      else if (s.sihuaTransform === 'Hóa Kỵ') kyCount += 1;
    }

    for (const t of monthSihuaHere) {
      const hitSelf = t.branchIndex === branchIndex;
      sihuaTags.push(`L.Nguyệt ${t.transform} (${t.starName})`);
      if (t.transform === 'Hóa Lộc') {
        sihuaDelta += hitSelf ? 12 : 7;
        locCount += 1;
      } else if (t.transform === 'Hóa Khoa') {
        sihuaDelta += hitSelf ? 9 : 5;
      } else if (t.transform === 'Hóa Quyền') {
        sihuaDelta += hitSelf ? 8 : 4;
      } else if (t.transform === 'Hóa Kỵ') {
        sihuaDelta -= hitSelf ? 14 : 9;
        kyCount += 1;
      }
    }

    for (const t of annualSihuaHere) {
      const hitSelf = t.branchIndex === branchIndex;
      sihuaTags.push(`L.Niên ${t.transform} (${t.starName})`);
      if (t.transform === 'Hóa Lộc') {
        sihuaDelta += hitSelf ? 7 : 4;
        locCount += 1;
      } else if (t.transform === 'Hóa Khoa') {
        sihuaDelta += hitSelf ? 5 : 3;
      } else if (t.transform === 'Hóa Quyền') {
        sihuaDelta += hitSelf ? 5 : 3;
      } else if (t.transform === 'Hóa Kỵ') {
        sihuaDelta -= hitSelf ? 8 : 5;
        kyCount += 1;
      }
    }

    // Lưu Động Tinh
    const lnStarsHere = ln?.luuDongTinhByBranch[branchIndex] ?? [];
    let luuTinhDelta = 0;
    let hasLuuLocTon = false;
    const maleficLuuTinh: string[] = [];
    for (const s of lnStarsHere) {
      if (s === 'Lưu Lộc Tồn') {
        luuTinhDelta += 6;
        hasLuuLocTon = true;
      } else if (s === 'Lưu Thiên Mã') {
        luuTinhDelta += 5;
      } else if (s === 'Lưu Kình Dương' || s === 'Lưu Đà La' || s === 'Lưu Bạch Hổ') {
        luuTinhDelta -= 7;
        maleficLuuTinh.push(s);
      } else if (s === 'Lưu Tang Môn' || s === 'Lưu Thiên Khốc' || s === 'Lưu Thiên Hư') {
        luuTinhDelta -= 4;
        maleficLuuTinh.push(s);
      }
    }

    const isSongLoc = locCount >= 2 || (locCount >= 1 && hasLuuLocTon);
    const isSongKy = kyCount >= 2;
    const isLocKyClash = locCount >= 1 && kyCount >= 1;
    const comboTags: string[] = [];
    if (isSongLoc && !isLocKyClash) {
      sihuaDelta += 7;
      comboTags.push('Song Lộc');
    }
    if (isSongKy) {
      sihuaDelta -= 10;
      comboTags.push('Song Kỵ');
    }
    if (isLocKyClash) {
      sihuaDelta -= 4;
      comboTags.push('Lộc Kỵ giao chiến');
    }
    const monthlyOnlyTags = monthSihuaHere.map((t) => `L.Nguyệt ${t.transform} (${t.starName})`);
    const finalSihuaTags = Array.from(new Set([...comboTags, ...monthlyOnlyTags])).slice(0, 3);

    // 4. Tuần / Triệt modifier
    const tuanTrietFlags: string[] = [];
    if (palace.tuanTrung) tuanTrietFlags.push('Tuần Trung');
    if (palace.trietLo) tuanTrietFlags.push('Triệt Lộ');
    let tuanTrietDelta = 0;
    if (tuanTrietFlags.length > 0) {
      if (satDelta <= -6 || kyCount >= 1) {
        tuanTrietDelta = 2;
      } else if (sihuaDelta >= 8 || brightMajors.length > 0) {
        tuanTrietDelta = -3;
      }
    }

    let anchorDelta = 0;
    if (ln && ln.luuNienPalaceBranch === branchIndex) anchorDelta += 3;
    if (ln && ln.tieuHanPalaceBranch === branchIndex) anchorDelta += 2;

    const totalDelta = majorDelta + satDelta + sihuaDelta + luuTinhDelta + tuanTrietDelta + anchorDelta;
    const finalScore = clamp(baseScore + totalDelta, 30, 96);
    const acts = MONTH_ACTION_BY_PALACE[palace.palaceName] ?? MONTH_ACTION_BY_PALACE.Mệnh!;

    const hasKy = kyCount > 0;
    const hasLoc = locCount > 0;

    // 2-tier narrative: plainSummaryVi (everyday Vietnamese, zero jargon, gzip-friendly via shared tokens)
    const plainTone =
      isSongKy || finalScore <= 50 || satStarsHere.length >= 2 || maleficLuuTinh.length > 0
        ? 'ưu tiên an toàn.'
        : isSongLoc || finalScore >= 78
          ? 'thuận đẩy tiến độ.'
          : 'ổn định từng bước.';
    const plainSummaryVi = `T${m} ÂL: ${plainTone} ${acts.do1}`;

    // 2-tier narrative: expertDetailVi (palace, key stars, monthly/annual Tứ Hóa, malefic alerts, Tuần/Triệt)
    const majorLabel = palace.voChinhDieu
      ? effectiveMajors.length > 0
        ? `Vô Chính Diệu (${effectiveMajors.map((s) => s.name).join(', ')})`
        : 'Vô Chính Diệu'
      : effectiveMajors.length > 0
        ? `Chính tinh: ${effectiveMajors.map((s) => s.name).join(', ')}`
        : 'Chính tinh: Không';

    const primaryMalefic = satStarsHere[0] ?? maleficLuuTinh[0] ?? null;
    const expertParts: string[] = [`Cung ${palace.palaceName}: ${majorLabel}`];
    if (finalSihuaTags.length > 0) expertParts.push(finalSihuaTags[0]!);
    if (tuanTrietFlags.length > 0) expertParts.push(tuanTrietFlags.join('/'));
    if (primaryMalefic) expertParts.push(`Sát: ${primaryMalefic}`);
    const expertDetailVi = `${expertParts.join('; ')}.`;

    entries.push({
      lunarMonth: m,
      branchIndex,
      branchVi: palace.branchVi,
      palaceName: palace.palaceName,
      score: finalScore,
      tag: 'BINH',
      sihuaTags: finalSihuaTags,
      headlineVi: `T${m} ÂL · ${palace.palaceName}`,
      plainSummaryVi,
      expertDetailVi,
      nenLamVi: [
        acts.do1,
        hasLoc ? 'Tận dụng Hóa Lộc để chốt việc.' : acts.do2,
      ],
      canTranhVi: [
        acts.dont1,
        hasKy ? 'Kiểm kỹ, tránh vội do Hóa Kỵ.' : acts.dont2,
      ],
    });
  }

  // Mark clear peak(s) and trough(s)
  let maxScore = -Infinity;
  let minScore = Infinity;
  for (const e of entries) {
    if (e.score > maxScore) maxScore = e.score;
    if (e.score < minScore) minScore = e.score;
  }

  for (const e of entries) {
    if (e.score === maxScore || e.score >= 82) {
      e.tag = 'DINH_LOC';
    } else if (e.score === minScore || e.score <= 48) {
      e.tag = 'DAY_HAN';
    } else if (e.score >= 68) {
      e.tag = 'THUAN';
    } else {
      e.tag = 'BINH';
    }
  }

  // Ensure strictly at least one DINH_LOC and one DAY_HAN even on flat charts
  if (!entries.some((e) => e.tag === 'DINH_LOC')) {
    const best = entries.find((e) => e.score === maxScore);
    if (best) best.tag = 'DINH_LOC';
  }
  if (!entries.some((e) => e.tag === 'DAY_HAN')) {
    const worst = [...entries].reverse().find((e) => e.score === minScore && e.tag !== 'DINH_LOC') ?? entries[entries.length - 1];
    if (worst) worst.tag = 'DAY_HAN';
  }

  return entries;
}

export function computeAnnualTransitSummary(
  sheet: ZiweiChartIR,
  _temporal: NormalizedBirthTemporal,
  _scores: readonly ExpertPalaceScore[],
  monthlyWave: readonly ExpertMonthlyWaveEntry[],
  targetYear: number,
): ExpertAnnualTransitSummary {
  const ln = sheet.luuNien;
  const lnBranch = ln?.luuNienPalaceBranch ?? sheet.menhBranch;
  const thBranch = ln?.tieuHanPalaceBranch ?? sheet.menhBranch;
  const lnPalace = sheet.palaces[lnBranch] ?? sheet.palaces[sheet.menhBranch]!;
  const thPalace = sheet.palaces[thBranch] ?? sheet.palaces[sheet.menhBranch]!;

  const luuNienSihua: ExpertAnnualSihuaPlacement[] = (ln?.luuNienSihua ?? []).map((item) => {
    const p = sheet.palaces[item.branchIndex];
    return {
      transform: item.transform,
      starName: item.starName,
      palaceName: item.palaceName,
      branchIndex: item.branchIndex,
      branchVi: p?.branchVi ?? '',
    };
  });

  const sortedDesc = [...monthlyWave].sort((a, b) => b.score - a.score || a.lunarMonth - b.lunarMonth);
  const brightestMonths: ExpertAnnualMonthHighlight[] = sortedDesc.slice(0, 2).map((m) => ({
    lunarMonth: m.lunarMonth,
    palaceName: m.palaceName,
    branchVi: m.branchVi,
    score: m.score,
    reasonVi: `${m.palaceName} (${m.score}/100)`,
  }));

  const brightSet = new Set(brightestMonths.map((m) => m.lunarMonth));
  const sortedAsc = [...monthlyWave]
    .filter((m) => !brightSet.has(m.lunarMonth))
    .sort((a, b) => a.score - b.score || a.lunarMonth - b.lunarMonth);
  const defensiveMonths: ExpertAnnualMonthHighlight[] = sortedAsc.slice(0, 2).map((m) => ({
    lunarMonth: m.lunarMonth,
    palaceName: m.palaceName,
    branchVi: m.branchVi,
    score: m.score,
    reasonVi: `${m.palaceName} (${m.score}/100)`,
  }));

  const yearCanChiVi = ln?.yearCanChiVi ?? String(targetYear);
  const nominalAge = ln?.nominalAge ?? 0;

  const mainTheme = PALACE_PLAIN_DOMAIN[lnPalace.palaceName] ?? 'định hướng chung';
  const brightLabel = brightestMonths.map((m) => `T${m.lunarMonth}`).join(', ');
  const defensiveLabel = defensiveMonths.map((m) => `T${m.lunarMonth}`).join(', ');

  const plainSummaryVi = `Năm ${targetYear} (${yearCanChiVi}): trọng tâm ${mainTheme}. Thuận: ${brightLabel} ÂL; phòng thủ: ${defensiveLabel} ÂL.`;

  const sihuaSummary = luuNienSihua
    .map((s) => `${s.transform.replace('Hóa ', '')}(${s.starName})→${s.palaceName}`)
    .join(', ');
  const expertSummaryVi = `Lưu Niên ${targetYear} (${yearCanChiVi}, ${nominalAge}t) ${lnPalace.palaceName}(${lnPalace.branchVi}), Tiểu Hạn ${thPalace.palaceName}(${thPalace.branchVi}). Tứ Hóa Lưu Niên: ${sihuaSummary}.`;

  return {
    targetYear,
    yearCanChiVi,
    nominalAge,
    luuNienPalaceName: lnPalace.palaceName,
    luuNienBranchIndex: lnPalace.branchIndex,
    luuNienBranchVi: lnPalace.branchVi,
    tieuHanPalaceName: thPalace.palaceName,
    tieuHanBranchIndex: thPalace.branchIndex,
    tieuHanBranchVi: thPalace.branchVi,
    luuNienSihua,
    brightestMonths,
    defensiveMonths,
    plainSummaryVi,
    expertSummaryVi,
  };
}

export interface BaziStrengthAssessment {
  effectiveStrengthClass: BaziStrengthClass;
  rawStrengthClass: BaziStrengthClass;
  effectiveDayMasterScoreBps: number;
  isBorderline: boolean;
  strengthLabelVi: 'Thân Vượng' | 'Thân Nhược' | 'Cân Bằng';
  borderlineNoteVi: string | null;
  specialPattern: string;
  specialPatternLabelVi: string;
  priorityMode: string;
  dungThanElementVi: string;
  hyThanElementVi: string;
  kyThanElementsVi: string[];
  dieuHauPrimaryStemsVi: string[];
  benhDuocSummaryVi: string;
  dieuHauSummaryVi: string;
}

const BORDERLINE_HALF_BAND_BPS = 450;

export function formatBaziStrengthLabelVi(cls: BaziStrengthClass): 'Thân Vượng' | 'Thân Nhược' | 'Cân Bằng' {
  if (cls === 'THAN_VUONG') return 'Thân Vượng';
  if (cls === 'THAN_NHUOC') return 'Thân Nhược';
  return 'Cân Bằng';
}

export function assessBaziStrengthConsistency(bazi: BaziChartIR): BaziStrengthAssessment {
  const breakdown = bazi.strengthBreakdown;
  const effectiveStrengthClass: BaziStrengthClass =
    breakdown?.effectiveStrengthClass ?? bazi.strengthClass;
  const rawStrengthClass: BaziStrengthClass = bazi.strengthClass;
  const effectiveDayMasterScoreBps =
    typeof breakdown?.effectiveDayMasterScoreBps === 'number'
      ? breakdown.effectiveDayMasterScoreBps
      : bazi.dayMasterScoreBps;
  const isBorderline =
    effectiveStrengthClass === 'CAN_BANG' ||
    Math.abs(effectiveDayMasterScoreBps - 5000) <= BORDERLINE_HALF_BAND_BPS ||
    effectiveStrengthClass !== rawStrengthClass;

  const strengthLabelVi = formatBaziStrengthLabelVi(effectiveStrengthClass);
  const borderlineNoteVi = isBorderline
    ? 'sát ngưỡng cân bằng nên đại vận và lưu niên có thể xoay nhẹ thế vượng suy'
    : null;

  const synth = bazi.dungThanSynthesis;
  const dungThanElementVi =
    synth?.dungThanElementVi || bazi.phuUcDungThan?.dungThanElementVi || 'hành cân bằng';
  const hyThanElementVi =
    synth?.hyThanElementVi || bazi.phuUcDungThan?.hyThanElementVi || dungThanElementVi;
  const kyThanElementsVi =
    synth?.kyThanElementsVi?.length
      ? [...synth.kyThanElementsVi]
      : [...(bazi.phuUcDungThan?.kyThanElementsVi ?? [])];
  const dieuHauPrimaryStemsVi =
    synth?.dieuHauPrimaryStemsVi?.length
      ? [...synth.dieuHauPrimaryStemsVi]
      : [...(bazi.dieuHau?.primaryGodStemsVi ?? [])];

  return {
    effectiveStrengthClass,
    rawStrengthClass,
    effectiveDayMasterScoreBps,
    isBorderline,
    strengthLabelVi,
    borderlineNoteVi,
    specialPattern: breakdown?.specialPattern ?? synth?.specialPattern ?? 'NONE',
    specialPatternLabelVi: breakdown?.specialPatternLabelVi ?? '',
    priorityMode: synth?.priorityMode ?? 'PHU_UC_PRIMARY',
    dungThanElementVi,
    hyThanElementVi,
    kyThanElementsVi,
    dieuHauPrimaryStemsVi,
    benhDuocSummaryVi: synth?.benhDuocSummaryVi || bazi.phuUcDungThan?.summaryVi || '',
    dieuHauSummaryVi: bazi.dieuHau?.summaryVi || '',
  };
}

const STRONG_CLAIM_RE = /thân\s*(vượng|cường)/i;
const WEAK_CLAIM_RE = /thân\s*(nhược|yếu)/i;

function extractAstStrengthValue(node: unknown): BaziStrengthClass | null {
  if (!node || typeof node !== 'object') return null;
  const rec = node as Record<string, unknown>;
  if (rec.op === 'bazi_strength_is' && typeof rec.value === 'string') {
    if (rec.value === 'THAN_VUONG' || rec.value === 'THAN_NHUOC' || rec.value === 'CAN_BANG') {
      return rec.value;
    }
  }
  if (rec.op === 'and' && Array.isArray(rec.args)) {
    for (const child of rec.args) {
      const found = extractAstStrengthValue(child);
      if (found) return found;
    }
  }
  return null;
}

export function isRuleConsistentWithBaziStrength(
  rule: { silo?: string; claimVi?: string; when?: unknown },
  effectiveStrengthClass: BaziStrengthClass,
): boolean {
  const astStrength = extractAstStrengthValue(rule.when);
  if (astStrength && astStrength !== effectiveStrengthClass) {
    return false;
  }
  if (rule.silo !== 'bazi' && rule.silo !== 'cross') {
    return true;
  }
  const claim = rule.claimVi ?? '';
  const claimsStrong = STRONG_CLAIM_RE.test(claim);
  const claimsWeak = WEAK_CLAIM_RE.test(claim);
  if (claimsStrong && !claimsWeak && effectiveStrengthClass === 'THAN_NHUOC') {
    return false;
  }
  if (claimsWeak && !claimsStrong && effectiveStrengthClass === 'THAN_VUONG') {
    return false;
  }
  return true;
}

export interface StructuralPatternPriorityItem {
  nameVi: string;
  hanziOriginal: string;
  effectiveLevel: string;
  isBroken: boolean;
  palaces: string[];
  tuanTrietModifiers: string[];
  satModifiers: string[];
  classicalSource: string;
}

export interface TamPhuongSihuaConvergence {
  focusPalaceName: string;
  focusBranchVi: string;
  oppositePalaceName: string;
  tamHopPalaces: [string, string];
  sihuaHits: string[];
  tuanTrietOnFocus: string[];
  netCatVsSat: number;
}

export interface StructuralHierarchySummary {
  topPatterns: StructuralPatternPriorityItem[];
  brokenPatterns: StructuralPatternPriorityItem[];
  tamPhuongConvergence: TamPhuongSihuaConvergence;
}

const PATTERN_LEVEL_RANK: Record<string, number> = {
  THUONG_CACH: 0,
  PHA_CACH: 1,
  CANH_BAO: 2,
  CAT_CACH: 3,
};

export function rankStructuralHierarchy(
  sheet: ZiweiChartIR,
  scores: readonly ExpertPalaceScore[],
  patterns: readonly ZiweiStructuredPatternIR[],
  focusPalace?: ZiweiPalaceIR,
  multiSihua?: ZiweiMultiLayerSihuaIR,
): StructuralHierarchySummary {
  const scoreByPalaceName = new Map(scores.map((s) => [s.palaceName, s]));
  const rankedPatterns: StructuralPatternPriorityItem[] = [...patterns]
    .sort((a, b) => {
      const ra = PATTERN_LEVEL_RANK[a.effectiveLevel] ?? 9;
      const rb = PATTERN_LEVEL_RANK[b.effectiveLevel] ?? 9;
      if (ra !== rb) return ra - rb;
      return Number(b.isBroken) - Number(a.isBroken);
    })
    .map((p) => {
      const tuanTrietModifiers: string[] = [];
      const satModifiers: string[] = [];
      for (const pn of p.palaces) {
        const sc = scoreByPalaceName.get(pn);
        if (!sc) continue;
        for (const f of sc.tuanTrietFlags) {
          if (!tuanTrietModifiers.includes(f)) tuanTrietModifiers.push(f);
        }
        for (const sat of sc.satStars) {
          if ((STRONG_SAT_STARS.has(sat) || sat === 'Hóa Kỵ') && !satModifiers.includes(sat)) {
            satModifiers.push(sat);
          }
        }
      }
      return {
        nameVi: p.nameVi,
        hanziOriginal: p.hanziOriginal,
        effectiveLevel: p.effectiveLevel,
        isBroken: p.isBroken,
        palaces: [...p.palaces],
        tuanTrietModifiers,
        satModifiers: satModifiers.slice(0, 4),
        classicalSource: p.classicalSource,
      };
    });

  const target = focusPalace ?? sheet.palaces[sheet.menhBranch]!;
  const opp = sheet.palaces[(target.branchIndex + 6) % 12]!;
  const tri1 = sheet.palaces[(target.branchIndex + 4) % 12]!;
  const tri2 = sheet.palaces[(target.branchIndex + 8) % 12]!;
  const tpBranches = new Set([target.branchIndex, opp.branchIndex, tri1.branchIndex, tri2.branchIndex]);
  const tpPalaces = [target, opp, tri1, tri2];

  const sihuaHits: string[] = [];
  for (const p of tpPalaces) {
    for (const s of [...p.majorStars, ...p.minorStars]) {
      if (s.sihuaTransform) {
        sihuaHits.push(`${s.name} ${s.sihuaTransform} (${p.palaceName})`);
      }
    }
  }
  for (const tr of multiSihua?.daiHanSihua?.transforms ?? []) {
    if (tpBranches.has(tr.branchIndex)) {
      sihuaHits.push(`ĐH ${tr.starName} ${tr.transform} (${tr.palaceName})`);
    }
  }
  for (const tr of sheet.luuNien?.luuNienSihua ?? []) {
    if (tpBranches.has(tr.branchIndex)) {
      sihuaHits.push(`LN ${tr.starName} ${tr.transform} (${tr.palaceName})`);
    }
  }

  let catTotal = 0;
  let satTotal = 0;
  for (const p of tpPalaces) {
    const sc = scores.find((s) => s.branchIndex === p.branchIndex);
    if (!sc) continue;
    catTotal += sc.catStars.length;
    satTotal += sc.satStars.filter((s) => STRONG_SAT_STARS.has(s) || s === 'Hóa Kỵ').length;
  }

  const tuanTrietOnFocus: string[] = [];
  if (target.tuanTrung) tuanTrietOnFocus.push('Tuần Trung');
  if (target.trietLo) tuanTrietOnFocus.push('Triệt Lộ');

  return {
    topPatterns: rankedPatterns.filter((p) => !p.isBroken).slice(0, 4),
    brokenPatterns: rankedPatterns.filter((p) => p.isBroken || p.effectiveLevel === 'PHA_CACH').slice(0, 4),
    tamPhuongConvergence: {
      focusPalaceName: target.palaceName,
      focusBranchVi: target.branchVi,
      oppositePalaceName: opp.palaceName,
      tamHopPalaces: [tri1.palaceName, tri2.palaceName],
      sihuaHits: Array.from(new Set(sihuaHits)).slice(0, 8),
      tuanTrietOnFocus,
      netCatVsSat: catTotal - satTotal,
    },
  };
}
