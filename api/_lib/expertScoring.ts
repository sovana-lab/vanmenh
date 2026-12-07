import type { NormalizedBirthTemporal } from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  castZiweiChart,
  detectDinhTapCuc,
  detectStructuredPatterns,
  type Gender,
  type ZiweiChartIR,
  type ZiweiSilo,
} from 'sovana-kernel';
import {
  CAT_AUX_STARS,
  SAT_AUX_STARS,
  STRONG_SAT_STARS,
  computeExpertPalaceScores as sovanaComputeExpertPalaceScores,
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

/**
 * Separated 2-layer palace scoring:
 * - `score` & `tierVi`: strictly NATAL INVARIANT (independent of targetYear / luuNien)
 * - `annualYear`, `annualDelta`, `annualScore`: dynamic Lưu Niên Tứ Hóa shift for sheet.luuNien
 */
export function computeExpertPalaceScores(sheet: ZiweiChartIR): ExpertPalaceScore[] {
  const natalScores = sovanaComputeExpertPalaceScores(
    sheet.luuNien ? { ...sheet, luuNien: null } : sheet,
  );
  const annualYear = sheet.luuNien ? sheet.luuNien.targetYear : null;
  const transitByBranch = new Array<number>(12).fill(0);
  for (const sh of sheet.luuNien?.luuNienSihua ?? []) {
    if (sh.transform === 'Hóa Lộc') transitByBranch[sh.branchIndex]! += 4;
    else if (sh.transform === 'Hóa Khoa') transitByBranch[sh.branchIndex]! += 3;
    else if (sh.transform === 'Hóa Quyền') transitByBranch[sh.branchIndex]! += 2;
    else if (sh.transform === 'Hóa Kỵ') transitByBranch[sh.branchIndex]! -= 6;
  }

  return natalScores.map((natal, idx) => {
    const oppIdx = (idx + 6) % 12;
    const tri1Idx = (idx + 4) % 12;
    const tri2Idx = (idx + 8) % 12;
    const rawDelta = sheet.luuNien
      ? Math.round(
          transitByBranch[idx]! +
            transitByBranch[oppIdx]! * 0.25 +
            ((transitByBranch[tri1Idx]! + transitByBranch[tri2Idx]!) / 2) * 0.18,
        )
      : 0;
    const annualDelta = rawDelta === 0 ? 0 : rawDelta;
    const annualScore = clamp(natal.score + annualDelta, 25, 98);
    return {
      ...natal,
      annualYear,
      annualDelta,
      annualScore,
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
    do1: 'Rà soát thu chi, chốt công nợ, tích sản.',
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
