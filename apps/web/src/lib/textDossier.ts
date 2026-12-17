import { BRANCHES_VI } from './constants';
import { SHICHEN_TIME_RANGES } from './starMetadata';
import { formatCalendarModeVi, hasExactClock, type BirthProfileState } from './urlState';
import type {
  WebFullBundle,
  WebParaconsistentConflict,
  WebProvenanceChip,
  WebRectificationViewModel,
} from '../types/viewModels';

const CLINICAL_MEDICAL_CLAIM_RE =
  /tim mạch|thị lực|sức khỏe mắt|huyết áp|đường huyết|dạ dày|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đột quỵ|tai biến|ung thư|tiểu đường|viêm loét|xương khớp|hô hấp|tiêu hóa|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể|thận thủy|gan thận|gan mật|phòng bệnh sớm|chẩn đoán|điều trị|phổi/i;

const RESTRICTED_MEDICAL_SECTION_RE = /(?:^|[^0-9A-Za-z.])(?:II\.11(?![0-9])|11\.[12](?:\.\d+)?\b)/i;

export function isRestrictedMedicalText(text?: string | null): boolean {
  if (!text) return false;
  return CLINICAL_MEDICAL_CLAIM_RE.test(text) || RESTRICTED_MEDICAL_SECTION_RE.test(text);
}

export function isRestrictedMedicalChip(chip: WebProvenanceChip): boolean {
  if (chip.domain === 'tat_ach' && chip.silo !== 'bazi') return true;
  return (
    isRestrictedMedicalText(chip.claimVi) ||
    isRestrictedMedicalText(chip.actionableAdviceVi) ||
    isRestrictedMedicalText(chip.classicalSource) ||
    isRestrictedMedicalText(chip.literalMeaningVi) ||
    isRestrictedMedicalText(chip.badgeText) ||
    isRestrictedMedicalText(chip.premisesSummaryVi)
  );
}

export function isRestrictedMedicalConflict(conflict: WebParaconsistentConflict): boolean {
  if (conflict.domain === 'tat_ach') return true;
  return isRestrictedMedicalText(conflict.resolutionHintVi);
}

export interface TextDossierOptions {
  maskIdentity?: boolean;
}

export function describeBirthHour(profile: BirthProfileState, result?: WebRectificationViewModel | null) {
  if (profile.lockedShichenBranch != null && BRANCHES_VI[profile.lockedShichenBranch]) {
    const branch = BRANCHES_VI[profile.lockedShichenBranch];
    const source = profile.hourOrigin === 'estimated' ? 'ước tính qua đối chiếu'
      : profile.hourOrigin === 'manual' ? 'tự chọn' : profile.hourOrigin === 'entered' ? 'do bạn nhập' : 'từ hồ sơ cũ';
    return { showClock: false, label: `Khung giờ ${branch} · ${SHICHEN_TIME_RANGES[profile.lockedShichenBranch]} (${source})` };
  }
  if (hasExactClock(profile)) {
    return {
      showClock: true,
      label: profile.hourOrigin === 'entered' ? 'Giờ do bạn nhập'
        : profile.hourOrigin === 'legacy' ? 'Giờ trong hồ sơ cũ' : 'Giờ trong hồ sơ',
    };
  }
  return {
    showClock: false,
    label: result?.status === 'IN_PROGRESS' ? 'Đang đối chiếu giờ sinh'
      : profile.hourCertaintyMode === 'TIME_WINDOW' ? 'Chỉ biết khoảng giờ sinh' : 'Chưa rõ giờ sinh',
  };
}

export type BirthHourDescription = ReturnType<typeof describeBirthHour>;

export function describeTemporalBirth(temporal: WebFullBundle['temporal'], hour: BirthHourDescription) {
  const iso = temporal.inputEcho.isoWallClock;
  return {
    solarDate: hour.showClock ? `${iso.replace('T', ' ')} (${temporal.timezone.utcOffsetLabel})` : iso.split('T')[0],
    solarClock: hour.showClock
      ? `${temporal.trueSolarTime.formattedTime} (Giờ ${temporal.trueSolarTime.shichenBranchVi})` : null,
  };
}

export function buildPlainTextDossier(
  profile: BirthProfileState,
  bundle: WebFullBundle,
  rectification: WebRectificationViewModel | null,
  options: TextDossierOptions = {},
): string {
  const { temporal, activeSheet, bazi, liuyao, allProvenanceChips, conflicts, chartSha256 } = bundle;
  const { showClock, label } = describeBirthHour(profile, rectification);
  const displayName = profile.fullName.trim() || 'Lá Số Cá Nhân';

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

  // Use an allowlist: narrative sections may repeat birth details or precise locations.
  if (options.maskIdentity) {
    return [
      'VẬN MỆNH — Hồ sơ ẩn danh',
      `- Giờ sinh: ${label}`,
      `- Năm xem: ${profile.targetYear}`,
      `Bản đồ 12 cung · ${activeSheet.siloLabelVi}`,
      ...palaceLines,
    ].join('\n');
  }

  const baziLines = bazi.pillars.map(
    (p) =>
      `- Trụ ${p.roleVi}: ${p.stemVi} ${p.branchVi} (${p.tenGodStemVi} · ${p.napAmVi} · Tàng can: ${p.hiddenStems
        .map((h) => `${h.stemVi} ${h.weightPct}%`)
        .join(', ')})`,
  );

  const safeProvenanceChips = allProvenanceChips.filter((c) => !isRestrictedMedicalChip(c));
  const safeConflicts = conflicts.filter((cf) => !isRestrictedMedicalConflict(cf));

  const ruleLines = safeProvenanceChips.slice(0, 28).map(
    (c) =>
      `- [${c.classicalSource}]: ${c.claimVi}${
        c.actionableAdviceVi ? ` -> Gợi ý: ${c.actionableAdviceVi}` : ''
      }`,
  );

  const conflictLines =
    safeConflicts.length > 0
      ? safeConflicts.map((cf) => `- ${cf.resolutionHintVi}`)
      : ['- Không ghi nhận dị biệt trọng yếu giữa các trường phái trên lá số này.'];

  const migNote =
    temporal.migration && temporal.migration.isSignificantMigration
      ? `${(temporal.migration.distanceMeters / 1000).toFixed(1)} km, phương vị ${temporal.migration.forwardAzimuthDeg.toFixed(1)}° -> Cung ${temporal.migration.palaceBranchVi}`
      : null;

  const solarDate = temporal.inputEcho.isoWallClock.split('T')[0];
  const identityLines = [
    `- Hồ sơ: ${displayName} (${profile.gender === 'male' ? 'Nam mạng' : 'Nữ mạng'})`,
    `- Giờ sinh: ${label}`,
    `- Dương lịch: ${showClock ? temporal.inputEcho.isoWallClock.replace('T', ' ') : solarDate} (${temporal.timezone.utcOffsetLabel})`,
    `- Nơi sinh: ${temporal.location.canonicalName} (${temporal.location.lat.toFixed(4)}°N, ${temporal.location.lon.toFixed(4)}°E)`,
    ...(showClock ? [`- Giờ Mặt Trời Thật: ${temporal.trueSolarTime.formattedTime} (Giờ ${temporal.trueSolarTime.shichenBranchVi})`] : []),
    `- Âm lịch (${formatCalendarModeVi(temporal.lunarActive.calendarMode)}): Ngày ${temporal.lunarActive.lunarDay}/${temporal.lunarActive.lunarMonth}${temporal.lunarActive.isLeapMonth ? ' Nhuận' : ''}/${temporal.lunarActive.lunarYear}`,
  ];

  return [
    '========================================================================',
    'VẬN MỆNH — BẢN GHI HỒ SƠ LÁ SỐ TỬ VI · TỨ TRỤ BÁT TỰ · CHU DỊCH',
    '========================================================================',
    '',
    '1. THÔNG TIN HIỆU CHUẨN THỜI GIAN & ĐỊA LÝ',
    ...identityLines,
    ...(migNote ? [`- Hướng lập nghiệp: ${migNote}`] : []),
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
