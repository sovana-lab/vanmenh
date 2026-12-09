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
        ? `Cát trung tàng Sát: dù có chính tinh/cát tinh trợ lực, cung ${entry.palaceName} (${entry.branchVi}) vẫn đồng cung ${maleficLabel} — dễ phát sinh điểm gãy đột ngột hoặc áp lực ngầm nếu chủ quan.`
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
  Mệnh: 'Giữ nhịp quyết định điềm tĩnh, tránh nóng vội khi gặp áp lực và luôn có người phản biện đáng tin trước quyết định lớn.',
  'Phụ Mẫu': 'Chủ động quan tâm sức khỏe cha mẹ và giữ giao tiếp mềm mỏng với cấp trên để tránh hiểu lầm không đáng có.',
  'Phúc Đức': 'Ưu tiên ngủ đủ, giải tỏa căng thẳng tinh thần định kỳ và hạn chế dính vào chuyện thị phi dòng họ.',
  'Điền Trạch': 'Kiểm tra kỹ giấy tờ pháp lý trước khi mua bán nhà đất, giữ không gian sống gọn gàng thoáng sáng.',
  'Quan Lộc': 'Làm việc theo quy trình rõ ràng, lưu bằng chứng bằng văn bản và tránh ôm đồm nhiều đầu việc một lúc.',
  'Nô Bộc': 'Thận trọng khi cho vay mượn, đứng tên bảo lãnh hoặc hùn hạp làm ăn với bạn bè/đối tác chưa kiểm chứng kỹ.',
  'Thiên Di': 'Đi xa hoặc đổi môi trường cần chuẩn bị kế hoạch dự phòng rõ ràng, giữ lời nói chuẩn mực khi giao tiếp xã hội.',
  'Tật Ách': 'Khám sức khỏe định kỳ 6 tháng/lần, điều chỉnh giờ ngủ và ăn uống điều độ thay vì đợi cơ thể lên tiếng.',
  'Tài Bạch': 'Tách riêng một khoản tiền dự phòng (tối thiểu 6 tháng chi tiêu), tránh đầu tư lướt sóng hoặc vay nợ quá sức.',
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
    do1: 'Hoàn tất mục tiêu cốt lõi.',
    do2: 'Rà soát lịch quý tới.',
    dont1: 'Tránh cầu toàn quá sức.',
    dont2: 'Tránh quyết định nóng vội.',
  },
  'Phụ Mẫu': {
    do1: 'Hoàn thiện giấy tờ, trao đổi rõ cấp trên.',
    do2: 'Quan tâm sức khỏe cha mẹ.',
    dont1: 'Tránh tranh cãi cấp trên hay ký vội.',
    dont2: 'Không để giấy tờ tồn sát hạn.',
  },
  'Phúc Đức': {
    do1: 'Nghỉ ngơi chất lượng, gắn kết gia đình.',
    do2: 'Lập kế hoạch dài hạn thay việc gấp.',
    dont1: 'Tránh thức khuya, lo nghĩ luẩn quẩn.',
    dont2: 'Không xen vào mâu thuẫn ngoài việc.',
  },
  'Điền Trạch': {
    do1: 'Dọn dẹp chỗ ở, khảo sát kỹ nhà đất.',
    do2: 'Rà soát chi phí cố định gia đình.',
    dont1: 'Tránh cọc nhà đất thiếu pháp lý.',
    dont2: 'Không sửa nhà thiếu dự trù vốn.',
  },
  'Quan Lộc': {
    do1: 'Bàn giao kết quả đo đếm rõ ràng.',
    do2: 'Rèn thêm kỹ năng lõi cho vị trí.',
    dont1: 'Tránh ôm việc ngoài thỏa thuận.',
    dont2: 'Không nhảy việc thiếu bến đỗ.',
  },
  'Nô Bộc': {
    do1: 'Kết nối người có chuyên môn thật.',
    do2: 'Chốt rõ trách nhiệm từng thành viên.',
    dont1: 'Tránh cho vay lớn hay bảo lãnh nể.',
    dont2: 'Không lộ kế hoạch tiền với người mới.',
  },
  'Thiên Di': {
    do1: 'Tận dụng chuyến đi, gặp đối tác mới.',
    do2: 'Giữ tác phong chuẩn khi giao tiếp.',
    dont1: 'Tránh đi vội, giữ an toàn di chuyển.',
    dont2: 'Không tin lời hứa chưa kiểm chứng.',
  },
  'Tật Ách': {
    do1: 'Ưu tiên giấc ngủ, vận động, khám sớm.',
    do2: 'Giảm xã giao thừa để giữ sức bền.',
    dont1: 'Tránh thức đêm hay bỏ bữa kéo dài.',
    dont2: 'Không chủ quan khi mệt lặp lại.',
  },
  'Tài Bạch': {
    do1: 'Rà soát thu chi, chốt công nợ, trích tiền để dành.',
    do2: 'Đàm phán giá trị theo kết quả thực.',
    dont1: 'Tránh đầu tư đám đông, vay tiêu dùng.',
    dont2: 'Không dồn vốn vào một kênh rủi ro.',
  },
  'Tử Tức': {
    do1: 'Dành thời gian cho con hoặc sáng tạo.',
    do2: 'Lắng nghe và giữ không khí ấm áp.',
    dont1: 'Tránh nóng nảy áp đặt, so sánh.',
    dont2: 'Không chi quá tay giải trí ngắn hạn.',
  },
  'Phu Thê': {
    do1: 'Trò chuyện thẳng thắn, lắng nghe nhau.',
    do2: 'Thống nhất việc chung, tránh đoán ý.',
    dont1: 'Tránh lôi chuyện cũ lúc nóng giận.',
    dont2: 'Không mang áp lực việc về tổ ấm.',
  },
  'Huynh Đệ': {
    do1: 'Giữ hòa nhã với anh em, bạn thân.',
    do2: 'Tách bạch tình cảm với tiền bạc.',
    dont1: 'Tránh hùn vốn mập mờ không sổ sách.',
    dont2: 'Hạn chế tranh đúng sai chuyện nhỏ.',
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
        hasLoc ? `Tận dụng Lưu Nguyệt Hóa Lộc tại ${palace.palaceName} để chốt việc.` : acts.do2,
      ],
      canTranhVi: [
        acts.dont1,
        hasKy ? `Lưu Nguyệt Hóa Kỵ tại ${palace.palaceName}: kiểm kỹ, tránh vội.` : acts.dont2,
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
