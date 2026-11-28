import { formatCalendarModeVi, type BirthProfileState } from './urlState';
import type { WebFullBundle, WebRectificationViewModel } from '../types/viewModels';

export interface TextDossierOptions {
  maskIdentity?: boolean;
}

export function formatRectificationStatusVi(
  status: WebRectificationViewModel['status'],
): string {
  switch (status) {
    case 'HOSPITAL_VERIFIED':
      return 'Giờ sinh xác thực (độ tin cậy cao)';
    case 'LOCKED':
      return 'Đã hội tụ khung giờ sinh';
    case 'INVARIANT_INTERSECTION':
      return 'Tổng hợp điểm chung chắc chắn (chưa rõ giờ sinh)';
    case 'IN_PROGRESS':
      return 'Đang đối chiếu khảo giờ sinh';
    default:
      return 'Đang đối chiếu giờ sinh';
  }
}

export function buildPlainTextDossier(
  profile: BirthProfileState,
  bundle: WebFullBundle,
  rectification: WebRectificationViewModel,
  options: TextDossierOptions = {},
): string {
  const { temporal, activeSheet, bazi, liuyao, allProvenanceChips, conflicts, chartSha256 } = bundle;
  const displayName = options.maskIdentity
    ? 'Hồ Sơ Ẩn Danh'
    : (profile.fullName.trim() || 'Lá Số Cá Nhân');

  const palaceLines = activeSheet.palacesByBranch.map((p) => {
    const borrowedDesc = p.borrowedMajorStars
      .map(
        (s) =>
          `${s.name}${s.brightness ? ` (${s.brightness})` : ''}${s.sihuaTransform ? ` [${s.sihuaTransform}]` : ''}`,
      )
      .join(', ');
    const majors =
      p.majorStars.length > 0
        ? p.majorStars
            .map(
              (s) =>
                `${s.name}${s.brightness ? ` (${s.brightness})` : ''}${s.sihuaTransform ? ` [${s.sihuaTransform}]` : ''}`,
            )
            .join(', ')
        : `Vô Chính Diệu${borrowedDesc ? ` (Mượn đối cung: ${borrowedDesc})` : ''}${
            p.tamKhongTypes.length > 0 ? ` [${p.tamKhongTypes.join(', ')}]` : ''
          }`;
    const minors = p.minorStars
      .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}${s.sihuaTransform ? ` [${s.sihuaTransform}]` : ''}`)
      .join(', ');
    const flags = [
      p.isMenh ? 'MỆNH' : '',
      p.isThan ? 'THÂN' : '',
      p.tuanTrung ? 'TUẦN' : '',
      p.trietLo ? 'TRIỆT' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return `- Cung ${p.palaceName} (${p.stemVi} ${p.branchVi}${flags ? ` | ${flags}` : ''} | ĐH ${p.daiHanStartAge}–${p.daiHanEndAge}): Chính tinh [${majors}] | Phụ tinh [${minors}]`;
  });

  const baziLines = bazi.pillars.map(
    (p) =>
      `- Trụ ${p.roleVi}: ${p.stemVi} ${p.branchVi} (${p.tenGodStemVi} · ${p.napAmVi} · Tàng can: ${p.hiddenStems
        .map((h) => `${h.stemVi} ${h.weightPct}%`)
        .join(', ')})`,
  );

  const ruleLines = allProvenanceChips.slice(0, 28).map(
    (c) =>
      `- [${c.classicalSource}]: ${c.claimVi}${
        c.actionableAdviceVi ? ` -> Gợi ý: ${c.actionableAdviceVi}` : ''
      }`,
  );

  const conflictLines =
    conflicts.length > 0
      ? conflicts.map((cf) => `- ${cf.resolutionHintVi}`)
      : ['- Không ghi nhận dị biệt trọng yếu giữa các trường phái trên lá số này.'];

  const migNote =
    temporal.migration && temporal.migration.isSignificantMigration
      ? `${(temporal.migration.distanceMeters / 1000).toFixed(1)} km, phương vị ${temporal.migration.forwardAzimuthDeg.toFixed(1)}° -> Cung ${temporal.migration.palaceBranchVi}`
      : 'Lập nghiệp tại bản quán hoặc bán kính < 30 km';

  const identityLines = options.maskIdentity
    ? [
        `- Danh xưng: ${displayName} (${profile.gender === 'male' ? 'Nam mạng' : 'Nữ mạng'})`,
        `- Tứ Trụ Can Chi: Năm ${temporal.pillars.baziYearPillar.labelVi} · Tháng ${temporal.pillars.baziMonthPillar.labelVi} · Ngày ${temporal.pillars.dayPillar.labelVi} · Giờ ${temporal.pillars.hourPillar.labelVi}`,
        `- Múi giờ lịch sử áp dụng: ${temporal.timezone.utcOffsetLabel}`,
      ]
    : [
        `- Hồ sơ: ${displayName} (${profile.gender === 'male' ? 'Nam mạng' : 'Nữ mạng'})`,
        `- Dương lịch khai sinh: ${temporal.inputEcho.isoWallClock.replace('T', ' ')} (${temporal.timezone.utcOffsetLabel})`,
        `- Nơi sinh: ${temporal.location.canonicalName} (${temporal.location.lat.toFixed(4)}°N, ${temporal.location.lon.toFixed(4)}°E)`,
        `- Giờ Mặt Trời Thật: ${temporal.trueSolarTime.formattedTime} (Giờ ${temporal.trueSolarTime.shichenBranchVi})`,
        `- Âm lịch (${formatCalendarModeVi(temporal.lunarActive.calendarMode)}): Ngày ${temporal.lunarActive.lunarDay}/${temporal.lunarActive.lunarMonth}${temporal.lunarActive.isLeapMonth ? ' Nhuận' : ''}/${temporal.lunarActive.lunarYear}`,
      ];

  return [
    '========================================================================',
    'VẬN MỆNH — BẢN GHI HỒ SƠ LÁ SỐ TỬ VI · TỨ TRỤ BÁT TỰ · CHU DỊCH',
    '========================================================================',
    '',
    '1. THÔNG TIN HIỆU CHUẨN THỜI GIAN & ĐỊA LÝ',
    ...identityLines,
    `- Trạng thái tìm giờ sinh: ${formatRectificationStatusVi(rectification.status)} (mức độ phù hợp ${rectification.topProbabilityPct.toFixed(1)}%)`,
    `- Hướng lập nghiệp: ${migNote}`,
    `- Năm Lưu Niên khảo sát: ${profile.targetYear}`,
    '',
    `2. BẢN ĐỒ 12 CUNG (${activeSheet.siloLabelVi} · ${activeSheet.yinYangLabelVi ?? ''}${activeSheet.amDuongLyVi ? ` · ${activeSheet.amDuongLyVi}` : ''} · ${activeSheet.cucNameVi}${activeSheet.menhCucRelationVi ? ` (${activeSheet.menhCucRelationVi})` : ''} · Bản mệnh ${activeSheet.napAmVi}${activeSheet.laiNhanCung ? ` · Lai Nhân Cung: ${activeSheet.laiNhanCung.primaryPalaceName}` : ''})`,
    ...palaceLines,
    '',
    '3. TỨ TRỤ BÁT TỰ & ĐIỀU HẬU CÙNG THÔNG BẢO GIÁM',
    `- Nhật Chủ: ${bazi.dayMasterStemVi} (${bazi.dayMasterElement}) · Tỷ trọng sinh trợ: ${(bazi.dayMasterScoreBps / 100).toFixed(1)}% (${bazi.strengthLabelVi})`,
    ...baziLines,
    `- Điều Hậu Dụng Thần: ${bazi.dieuHauGodsVi.join(', ') || 'Cân bằng theo mùa'} — ${bazi.dieuHauSummaryVi}`,
    '',
    '4. QUẺ CHU DỊCH HỎI VIỆC THỜI KHẮC HIỆN TẠI',
    `- Thời điểm gieo quẻ: ${liuyao.inquiryTimeLabelVi}`,
    `- Quẻ chủ: ${liuyao.primaryNameVi} (${liuyao.primaryHouseVi})${liuyao.transformedNameVi ? ` -> Quẻ biến: ${liuyao.transformedNameVi}` : ' (Quẻ Tĩnh)'}`,
    `- Hào động: ${liuyao.movingLines.length > 0 ? liuyao.movingLines.join(', ') : 'Không có'} | Tuần không: ${liuyao.tuanKhongVi} | Nguyệt phá: ${liuyao.nguyetPhaBranchVi}`,
    '',
    '5. CÁC NHẬN ĐỊNH & CÁCH CỤC CỔ THƯ TIÊU BIỂU',
    ...ruleLines,
    ...(bundle.expertReport && bundle.expertReport.mode === 'FULL'
      ? [
          '',
          '6. LUẬN GIẢI CHUYÊN GIA 6 CHƯƠNG (TÓM LƯỢC)',
          `- Tâm điểm: ${bundle.expertReport.headline.archetypeTitleVi}`,
          `- Kết luận 30 giây: ${bundle.expertReport.headline.oneMinuteVerdictVi}`,
          ...bundle.expertReport.chapters.map(
            (ch) => `- ${ch.titleVi}: ${ch.layer1Practical.bottomLineVi}`,
          ),
        ]
      : []),
    '',
    '7. ĐỐI CHIẾU DỊ BIỆT TRƯỜNG PHÁI',
    ...conflictLines,
    '',
    `Mã kiểm chứng toàn vẹn (SHA-256): ${chartSha256}`,
  ].join('\n');
}
