import type { NormalizedBirthTemporal } from '@sovana/geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  castZiweiChart,
  detectDinhTapCuc,
  detectStructuredPatterns,
  type Gender,
  type ZiweiChartIR,
  type ZiweiPalaceIR,
  type ZiweiSilo,
  type ZiweiStarIR,
} from '@sovana/kernel';
import type {
  ExpertMonthlyWaveEntry,
  ExpertPalaceScore,
  ExpertPastYearCheck,
  ExpertScoreTierVi,
  ExpertTuHuyetAlert,
} from './expertTypes.js';

export const CAT_AUX_STARS = new Set([
  'Lộc Tồn',
  'Thiên Mã',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Hồng Loan',
  'Thiên Hỷ',
  'Thiên Quan',
  'Thiên Phúc',
  'Long Trì',
  'Phượng Các',
  'Quốc Ấn',
  'Đường Phù',
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Ân Quang',
  'Thiên Quý',
  'Tam Thai',
  'Bát Tọa',
  'Thai Phụ',
  'Phong Cáo',
  'Thiên Tài',
  'Thiên Thọ',
  'Giải Thần',
  'Thiên Giải',
  'Địa Giải',
]);

export const SAT_AUX_STARS = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Thiên Riêu',
  'Đại Hao',
  'Tiểu Hao',
  'Cô Thần',
  'Quả Tú',
  'Phục Binh',
  'Kiếp Sát',
  'Thiên Không',
  'Bạch Hổ',
  'Tang Môn',
  'Thiên Khốc',
  'Thiên Hư',
  'Quan Phù',
  'Điếu Khách',
  'Phá Toái',
  'Hóa Kỵ',
]);

export const STRONG_SAT_STARS = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Đại Hao',
]);

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

function brightnessWeight(brightness: string | null): number {
  switch (brightness) {
    case 'Miếu':
      return 14;
    case 'Vượng':
      return 10;
    case 'Đắc':
      return 6;
    case 'Hãm':
      return -10;
    default:
      return 0;
  }
}

export function getEffectiveMajorStars(palace: ZiweiPalaceIR): ZiweiStarIR[] {
  return palace.voChinhDieu ? palace.borrowedMajorStars : palace.majorStars;
}

export function scoreTierFromNumber(score: number): ExpertScoreTierVi {
  if (score >= 82) return 'Đại Cát';
  if (score >= 70) return 'Thuận Lợi';
  if (score >= 56) return 'Trung Hòa';
  if (score >= 45) return 'Cần Lưu Tâm';
  return 'Báo Động';
}

function rawPalaceDelta(palace: ZiweiPalaceIR, activeSihuaByBranch: Map<number, string[]>): {
  delta: number;
  catStars: string[];
  satStars: string[];
  hasHamMajor: boolean;
} {
  const effectiveMajors = getEffectiveMajorStars(palace);
  let majorSum = 0;
  let hasHamMajor = false;

  if (effectiveMajors.length > 0) {
    for (const st of effectiveMajors) {
      const bw = brightnessWeight(st.brightness);
      if (st.brightness === 'Hãm') hasHamMajor = true;
      majorSum += bw;
    }
    majorSum = majorSum / effectiveMajors.length;
    if (palace.voChinhDieu) {
      majorSum *= 0.8;
      majorSum += palace.tamKhongTypes.length > 0 ? 3 : -4;
    }
  } else {
    majorSum = -4;
  }

  let auxDelta = 0;
  const catStars: string[] = [];
  const satStars: string[] = [];

  for (const st of [...palace.majorStars, ...palace.minorStars]) {
    if (st.sihuaTransform === 'Hóa Lộc') auxDelta += 9;
    else if (st.sihuaTransform === 'Hóa Khoa') auxDelta += 7;
    else if (st.sihuaTransform === 'Hóa Quyền') auxDelta += 6;
    else if (st.sihuaTransform === 'Hóa Kỵ') auxDelta -= 11;

    if (st.category === 'major') continue;

    if (CAT_AUX_STARS.has(st.name)) {
      catStars.push(st.name);
      if (st.name === 'Lộc Tồn' || st.name === 'Tả Phụ' || st.name === 'Hữu Bật' || st.name === 'Thiên Khôi' || st.name === 'Thiên Việt') {
        auxDelta += 5;
      } else {
        auxDelta += 3;
      }
    } else if (SAT_AUX_STARS.has(st.name)) {
      satStars.push(st.name);
      const mitigated = st.brightness === 'Miếu' || st.brightness === 'Đắc';
      if (STRONG_SAT_STARS.has(st.name)) {
        auxDelta -= mitigated ? 3 : 6.5;
      } else {
        auxDelta -= mitigated ? 1.5 : 3;
      }
    }
  }

  // Cap raw aux swing so one crowded palace doesn't saturate
  auxDelta = Math.max(-22, Math.min(22, auxDelta));

  // Active year Lưu Niên Tứ Hóa
  const lnSihua = activeSihuaByBranch.get(palace.branchIndex) ?? [];
  let transitDelta = 0;
  for (const tr of lnSihua) {
    if (tr === 'Hóa Lộc') transitDelta += 4;
    else if (tr === 'Hóa Khoa') transitDelta += 3;
    else if (tr === 'Hóa Quyền') transitDelta += 2;
    else if (tr === 'Hóa Kỵ') transitDelta -= 6;
  }

  // Tuần / Triệt nuance: rescues Hãm/Sát, delays Miếu/Vượng
  let ttDelta = 0;
  if (palace.tuanTrung || palace.trietLo) {
    if (hasHamMajor || satStars.filter((s) => STRONG_SAT_STARS.has(s)).length >= 2) {
      ttDelta += 4;
    } else if (majorSum >= 8) {
      ttDelta -= 5;
    } else {
      ttDelta -= 2;
    }
  }

  return {
    delta: majorSum + auxDelta + transitDelta + ttDelta,
    catStars: Array.from(new Set(catStars)),
    satStars: Array.from(new Set(satStars)),
    hasHamMajor,
  };
}

function buildPalaceShortSummary(
  palace: ZiweiPalaceIR,
  tierVi: ExpertScoreTierVi,
  effectiveMajors: ZiweiStarIR[],
  catStars: string[],
  satStars: string[],
): string {
  const starText =
    effectiveMajors.length > 0
      ? effectiveMajors
          .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`)
          .join(' – ')
      : 'Vô Chính Diệu';
  const vcdPrefix = palace.voChinhDieu ? `Vô Chính Diệu (mượn ${starText})` : starText;
  const ttNote =
    palace.tuanTrung && palace.trietLo
      ? ', gặp cả Tuần lẫn Triệt nên khởi đầu chậm mà chắc'
      : palace.trietLo
        ? ', có Triệt án ngữ nên cần kiên nhẫn trước tuổi 30'
        : palace.tuanTrung
          ? ', có Tuần điều tiết nên vận tiến từng bước'
          : '';
  const goodNote = catStars.length > 0 ? ` · Cát: ${catStars.slice(0, 2).join(', ')}` : '';
  const riskNote = satStars.length > 0 ? ` · Lưu tâm: ${satStars.slice(0, 2).join(', ')}` : '';

  if (tierVi === 'Đại Cát' || tierVi === 'Thuận Lợi') {
    return `${vcdPrefix}${ttNote}${goodNote}${riskNote} — nền tảng sáng, dễ phát huy.`;
  }
  if (tierVi === 'Báo Động' || tierVi === 'Cần Lưu Tâm') {
    return `${vcdPrefix}${ttNote}${riskNote}${goodNote} — dễ có biến động, cần đi chậm.`;
  }
  return `${vcdPrefix}${ttNote}${goodNote}${riskNote} — vận khí cân bằng.`;
}

export function computeExpertPalaceScores(sheet: ZiweiChartIR): ExpertPalaceScore[] {
  const activeSihuaByBranch = new Map<number, string[]>();
  for (const sh of sheet.luuNien?.luuNienSihua ?? []) {
    const prev = activeSihuaByBranch.get(sh.branchIndex) ?? [];
    prev.push(sh.transform);
    activeSihuaByBranch.set(sh.branchIndex, prev);
  }

  const baseRaw = sheet.palaces.map((p) => rawPalaceDelta(p, activeSihuaByBranch));

  return sheet.palaces.map((palace, idx) => {
    const oppIdx = (idx + 6) % 12;
    const tri1Idx = (idx + 4) % 12;
    const tri2Idx = (idx + 8) % 12;

    const selfDelta = baseRaw[idx]!.delta;
    const oppDelta = baseRaw[oppIdx]!.delta;
    const triDelta = (baseRaw[tri1Idx]!.delta + baseRaw[tri2Idx]!.delta) / 2;

    // 62 base + self + 25% opposite + 18% tam hop
    const score = clamp(64 + selfDelta + oppDelta * 0.25 + triDelta * 0.18, 25, 98);
    const tierVi = scoreTierFromNumber(score);

    const externalSupports: string[] = [];
    const externalPressures: string[] = [];

    const checkNeighbor = (neighborIdx: number, relLabel: string) => {
      const np = sheet.palaces[neighborIdx]!;
      const good = baseRaw[neighborIdx]!.catStars.slice(0, 2);
      const bad = baseRaw[neighborIdx]!.satStars.filter((s) => STRONG_SAT_STARS.has(s) || s === 'Hóa Kỵ').slice(0, 2);
      if (good.length > 0) {
        externalSupports.push(`${relLabel} ${np.branchVi}: ${good.join(', ')}`);
      }
      if (bad.length > 0) {
        externalPressures.push(`${relLabel} ${np.branchVi}: ${bad.join(', ')}`);
      }
    };
    checkNeighbor(oppIdx, 'Xung chiếu');
    checkNeighbor(tri1Idx, 'Tam hợp');
    checkNeighbor(tri2Idx, 'Tam hợp');

    const effectiveMajors = getEffectiveMajorStars(palace);
    const tuanTrietFlags: string[] = [];
    if (palace.tuanTrung) tuanTrietFlags.push('Tuần');
    if (palace.trietLo) tuanTrietFlags.push('Triệt');

    return {
      branchIndex: palace.branchIndex,
      branchVi: palace.branchVi,
      palaceName: palace.palaceName,
      score,
      tierVi,
      isVoChinhDieu: palace.voChinhDieu,
      effectiveMajorStars: effectiveMajors.map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`),
      catStars: baseRaw[idx]!.catStars.slice(0, 4),
      satStars: baseRaw[idx]!.satStars.slice(0, 4),
      externalSupports: externalSupports.slice(0, 2),
      externalPressures: externalPressures.slice(0, 2),
      tuanTrietFlags,
      summaryVi: buildPalaceShortSummary(
        palace,
        tierVi,
        effectiveMajors,
        baseRaw[idx]!.catStars,
        baseRaw[idx]!.satStars,
      ),
    };
  });
}

const PALACE_RISK_REMEDY: Record<string, string> = {
  Mệnh: 'Giữ nhịp quyết định điềm tĩnh, tránh nóng vội khi gặp áp lực và luôn có người phản biện đáng tin trước quyết định lớn.',
  'Phụ Mẫu': 'Chủ động quan tâm sức khỏe cha mẹ và giữ giao tiếp mềm mỏng với cấp trên để tránh hiểu lầm không đáng có.',
  'Phúc Đức': 'Ưu tiên ngủ đủ, giải tỏa căng thẳng tinh thần định kỳ và hạn chế dính vào chuyện thị phi dòng họ.',
  'Điền Trạch': 'Kiểm tra kỹ giấy tờ pháp lý trước khi mua bán nhà đất, giữ không gian sống gọn gàng thoáng sáng.',
  'Quan Lộc': 'Làm việc theo quy trình rõ ràng, lưu bằng chứng bằng văn bản và tránh ôm đồm nhiều đầu việc một lúc.',
  'Nô Bộc': 'Thận trọng khi cho vay mượn, đứng tên bảo lãnh hoặc hùn hạp làm ăn với bạn bè/đối tác chưa kiểm chứng kỹ.',
  'Thiên Di': 'Đi xa hoặc đổi môi trường cần chuẩn bị kế hoạch dự phòng rõ ràng, giữ lời nói chuẩn mực khi giao tiếp xã hội.',
  'Tật Ách': 'Khám sức khỏe định kỳ 6 tháng/lần, điều chỉnh giờ ngủ và ăn uống điều độ thay vì đợi cơ thể lên tiếng.',
  'Tài Bạch': 'Tách riêng quỹ dự phòng an toàn (tối thiểu 6 tháng chi tiêu), tránh đầu tư lướt sóng hoặc dùng đòn bẩy cao.',
  'Tử Tức': 'Kiên nhẫn lắng nghe con cái và chọn cách đồng hành nhẹ nhàng thay vì áp đặt kỳ vọng cứng nhắc.',
  'Phu Thê': 'Chậm lại để tìm hiểu kỹ trước khi cam kết lâu dài, ưu tiên đối thoại thẳng thắn và tránh mang áp lực bên ngoài về nhà.',
  'Huynh Đệ': 'Minh bạch ranh giới tài chính giữa anh em, giúp nhau bằng công sức hoặc định hướng thay vì đứng ra vay hộ.',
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
  Mệnh: 'tự nhìn lại định hướng cá nhân, thay đổi tư duy hoặc bước ngoặt bản thân',
  'Phụ Mẫu': 'gia đình, cha mẹ, chuyện học hành – giấy tờ hoặc mối quan hệ với cấp trên',
  'Phúc Đức': 'đời sống tinh thần, tâm lý, chuyện họ hàng và nhu cầu tìm lại sự cân bằng',
  'Điền Trạch': 'chỗ ở, nhà cửa, chuyển dọn, sửa sang hoặc tài sản tích lũy',
  'Quan Lộc': 'công việc, học tập, áp lực thành tích hoặc đổi hướng nghề nghiệp',
  'Nô Bộc': 'bạn bè, đồng nghiệp, cộng sự và các mối quan hệ hợp tác xung quanh',
  'Thiên Di': 'di chuyển, đi xa, thay đổi môi trường sống/làm việc hoặc giao tiếp bên ngoài',
  'Tật Ách': 'sức khỏe thể chất, giấc ngủ, áp lực tinh thần và nếp sinh hoạt',
  'Tài Bạch': 'dòng tiền, thu nhập, chi tiêu lớn hoặc cách xoay xở tài chính',
  'Tử Tức': 'con cái, chuyện sáng tạo, dự án riêng hoặc lứa tuổi đàn em',
  'Phu Thê': 'tình cảm, người yêu/bạn đời, cam kết gắn bó hoặc khoảng lặng cảm xúc',
  'Huynh Đệ': 'anh chị em, bạn bè thân thiết và chia sẻ tài chính – trách nhiệm gần',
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
        ? `Năm ${y} (${ln.yearCanChiVi}) · Nhịp thử thách & tái sắp xếp ở cung ${lnPalace.palaceName}`
        : tone === 'CAT'
          ? `Năm ${y} (${ln.yearCanChiVi}) · Điểm sáng mở lối ở cung ${lnPalace.palaceName}`
          : `Năm ${y} (${ln.yearCanChiVi}) · Chuyển nhịp & đan xen cơ hội tại cung ${lnPalace.palaceName}`;

    const transitNotes: string[] = [];
    if (hoaLoc) transitNotes.push(`Lưu Hóa Lộc chiếu cung ${hoaLoc.palaceName}`);
    if (hoaKy) transitNotes.push(`Lưu Hóa Kỵ đặt áp lực lên cung ${hoaKy.palaceName}`);
    if (lnStars.length > 0) transitNotes.push(`tụ ${lnStars.slice(0, 3).join(', ')}`);

    const summaryVi = `Tuổi âm ${ln.nominalAge} (ĐH ${dhPalace.palaceName}), trọng tâm năm ${y} xoay quanh ${themeMain}${themeSub}. ${
      transitNotes.length > 0 ? `Nổi bật: ${transitNotes.join('; ')}. ` : ''
    }${
      tone === 'THU_THACH'
        ? 'Năm dễ phải xoay xở việc phát sinh hoặc điều chỉnh kế hoạch.'
        : tone === 'CAT'
          ? 'Năm dễ xuất hiện cơ hội rõ rệt hoặc người hỗ trợ đúng lúc.'
          : 'Năm đan xen cơ hội thuận lợi và vài nhịp chững lại để cân chỉnh ưu tiên.'
    }`;

    const checkPromptVi = `Đối chiếu năm ${y}: mảng ${themeMain} có đúng là điểm đáng nhớ nhất năm đó không?`;

    const transitTags = Array.from(
      new Set([
        `Lưu Niên: ${lnPalace.palaceName}`,
        `Tiểu Hạn: ${tieuHanPalace.palaceName}`,
        ...lnStars.slice(0, 2),
        ...sihuaInLn.slice(0, 2).map((s) => `Lưu ${s.transform}`),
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
    do1: 'Ưu tiên hoàn tất mục tiêu cốt lõi của bản thân.',
    do2: 'Rà soát lịch làm việc và mục tiêu quý tới.',
    dont1: 'Tránh tự ép cầu toàn quá mức gây mệt mỏi.',
    dont2: 'Hạn chế quyết định bốc đồng khi đang căng thẳng.',
  },
  'Phụ Mẫu': {
    do1: 'Hoàn thiện giấy tờ, thủ tục hoặc trao đổi rõ với cấp trên.',
    do2: 'Quan tâm sức khỏe cha mẹ và người lớn tuổi.',
    dont1: 'Tránh tranh cãi gay gắt với cấp trên hoặc ký giấy chưa đọc kỹ.',
    dont2: 'Không để giấy tờ tồn đọng sát hạn.',
  },
  'Phúc Đức': {
    do1: 'Dành thời gian nghỉ ngơi chất lượng và kết nối gia đình.',
    do2: 'Lập kế hoạch dài hạn thay vì chạy việc gấp.',
    dont1: 'Tránh thức khuya kéo dài hoặc lo nghĩ luẩn quẩn.',
    dont2: 'Không xen sâu vào mâu thuẫn không thuộc trách nhiệm.',
  },
  'Điền Trạch': {
    do1: 'Dọn dẹp chỗ ở, góc làm việc hoặc khảo sát kỹ nhà đất.',
    do2: 'Rà soát chi phí cố định trong gia đình.',
    dont1: 'Tránh đặt cọc nhà đất vội khi chưa kiểm pháp lý.',
    dont2: 'Không sửa sang thiếu dự trù ngân sách.',
  },
  'Quan Lộc': {
    do1: 'Tập trung bàn giao kết quả đo đếm được trong công việc.',
    do2: 'Học thêm một kỹ năng thực chiến cho vị trí hiện tại.',
    dont1: 'Tránh ôm nhiều đầu việc ngoài phạm vi thỏa thuận.',
    dont2: 'Không nhảy việc đột ngột khi chưa có bến đỗ chắc.',
  },
  'Nô Bộc': {
    do1: 'Kết nối người có chuyên môn thật và giữ bạn tốt.',
    do2: 'Chốt rõ trách nhiệm từng người khi làm việc nhóm.',
    dont1: 'Tránh cho vay số tiền lớn hoặc bảo lãnh vì cả nể.',
    dont2: 'Không chia sẻ kế hoạch tài chính với người mới quen.',
  },
  'Thiên Di': {
    do1: 'Tận dụng chuyến đi, gặp đối tác mới hoặc đổi góc nhìn.',
    do2: 'Giữ tác phong chuyên nghiệp khi giao tiếp xã hội.',
    dont1: 'Tránh di chuyển vội vàng, chú ý an toàn đi lại.',
    dont2: 'Không tin ngay lời hứa đẹp bên ngoài chưa kiểm chứng.',
  },
  'Tật Ách': {
    do1: 'Ưu tiên giấc ngủ, vận động nhẹ và khám sức khỏe nếu mệt.',
    do2: 'Giảm lịch xã giao không cần thiết để giữ sức bền.',
    dont1: 'Tránh thức đêm quá sức hoặc bỏ bữa kéo dài.',
    dont2: 'Không chủ quan với dấu hiệu mệt mỏi lặp lại.',
  },
  'Tài Bạch': {
    do1: 'Rà soát thu chi, chốt công nợ và ưu tiên tích lũy an toàn.',
    do2: 'Thương lượng giá trị dựa trên kết quả cụ thể.',
    dont1: 'Tránh đầu tư theo đám đông hoặc vay tiêu dùng.',
    dont2: 'Không dồn hết tiền nhàn rỗi vào một kênh rủi ro.',
  },
  'Tử Tức': {
    do1: 'Dành thời gian chất lượng cho con cái hoặc dự án sáng tạo.',
    do2: 'Giữ bầu không khí ấm áp và lắng nghe thế hệ nhỏ.',
    dont1: 'Tránh nóng nảy áp đặt hoặc so sánh tạo áp lực.',
    dont2: 'Không chi tiêu quá tay cho giải trí ngắn hạn.',
  },
  'Phu Thê': {
    do1: 'Trò chuyện thẳng thắn, lắng nghe nhu cầu của người thương.',
    do2: 'Thống nhất rõ việc chung thay vì im lặng đoán ý.',
    dont1: 'Tránh lôi chuyện cũ trách móc lúc nóng giận.',
    dont2: 'Không mang áp lực công việc thành sự lạnh nhạt ở nhà.',
  },
  'Huynh Đệ': {
    do1: 'Giữ gắn kết hòa nhã với anh chị em và bạn thân.',
    do2: 'Tách bạch tình cảm gia đình với thỏa thuận tiền bạc.',
    dont1: 'Tránh hùn hạp tiền bạc mập mờ không ghi chép.',
    dont2: 'Hạn chế tranh luận đúng sai gay gắt chuyện nhỏ.',
  },
};

export function computeMonthlyFortuneWave(
  sheet: ZiweiChartIR,
  temporal: NormalizedBirthTemporal,
  scores: readonly ExpertPalaceScore[],
  targetYear: number,
): ExpertMonthlyWaveEntry[] {
  const ln = sheet.luuNien;
  const multi = analyzeZiweiMultiLayerSihua(sheet, temporal, { targetYear });
  const scoreByBranch = new Map(scores.map((s) => [s.branchIndex, s.score]));

  const entries: ExpertMonthlyWaveEntry[] = [];

  for (let m = 1; m <= 12; m++) {
    const nh = ln?.nguyetHan[m - 1];
    const branchIndex = nh?.branchIndex ?? (m - 1) % 12;
    const palace = sheet.palaces[branchIndex]!;
    const baseScore = scoreByBranch.get(branchIndex) ?? 64;

    const monthSihuaEntry = multi.luuNguyetSihua.find((x) => x.lunarMonth === m);
    const sihuaHere = (monthSihuaEntry?.transforms ?? []).filter(
      (t) => t.branchIndex === branchIndex || t.branchIndex === (branchIndex + 6) % 12,
    );

    let monthDelta = 0;
    const sihuaTags: string[] = [];
    for (const t of monthSihuaEntry?.transforms ?? []) {
      const hitSelf = t.branchIndex === branchIndex;
      const hitOpp = t.branchIndex === (branchIndex + 6) % 12;
      if (hitSelf || hitOpp) {
        sihuaTags.push(`L.Nguyệt ${t.transform} (${t.starName})`);
        if (t.transform === 'Hóa Lộc') monthDelta += hitSelf ? 12 : 7;
        else if (t.transform === 'Hóa Khoa') monthDelta += hitSelf ? 9 : 5;
        else if (t.transform === 'Hóa Quyền') monthDelta += hitSelf ? 8 : 4;
        else if (t.transform === 'Hóa Kỵ') monthDelta -= hitSelf ? 14 : 9;
      }
    }

    const lnStarsHere = ln?.luuDongTinhByBranch[branchIndex] ?? [];
    for (const s of lnStarsHere) {
      if (s === 'Lưu Lộc Tồn' || s === 'Lưu Thiên Mã') monthDelta += 6;
      else if (s === 'Lưu Kình Dương' || s === 'Lưu Đà La' || s === 'Lưu Bạch Hổ') monthDelta -= 7;
      else if (s === 'Lưu Tang Môn' || s === 'Lưu Thiên Khốc' || s === 'Lưu Thiên Hư') monthDelta -= 4;
    }

    if (ln && ln.luuNienPalaceBranch === branchIndex) monthDelta += 3;
    if (ln && ln.tieuHanPalaceBranch === branchIndex) monthDelta += 2;

    const finalScore = clamp(baseScore + monthDelta, 30, 96);
    const acts = MONTH_ACTION_BY_PALACE[palace.palaceName] ?? MONTH_ACTION_BY_PALACE.Mệnh!;

    const hasKy = sihuaHere.some((t) => t.transform === 'Hóa Kỵ');
    const hasLoc = sihuaHere.some((t) => t.transform === 'Hóa Lộc');

    const nenLamVi = [
      acts.do1,
      hasLoc
        ? `Tận dụng luồng Lưu Nguyệt Hóa Lộc đang chiếu cung ${palace.palaceName} để chốt việc thuận lợi.`
        : acts.do2,
    ];
    const canTranhVi = [
      acts.dont1,
      hasKy
        ? `Tháng có Lưu Nguyệt Hóa Kỵ chiếu cung ${palace.palaceName}: kiểm tra kỹ chi tiết và tránh ký kết/quyết định nóng vội.`
        : acts.dont2,
    ];

    entries.push({
      lunarMonth: m,
      branchIndex,
      branchVi: palace.branchVi,
      palaceName: palace.palaceName,
      score: finalScore,
      tag: 'BINH',
      sihuaTags: sihuaTags.slice(0, 3),
      headlineVi: `Tháng ${m} ÂL · Cung ${palace.palaceName} (${palace.branchVi})`,
      nenLamVi: [
        acts.do1,
        hasLoc ? `Tận dụng Lưu Nguyệt Hóa Lộc tại ${palace.palaceName} để chốt việc thuận.` : acts.do2,
      ],
      canTranhVi: [
        acts.dont1,
        hasKy ? `Có Lưu Nguyệt Hóa Kỵ tại ${palace.palaceName}: kiểm kỹ chi tiết, tránh quyết định vội.` : acts.dont2,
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
