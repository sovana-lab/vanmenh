import { describeBirthHour } from './textDossier';
import { BRANCHES_VI } from './constants';
import { formatCalendarModeVi, type BirthProfileState } from './urlState';
import type {
  SihuaTransform,
  WebDaiHanCycleViewModel,
  WebExpertPalaceScore,
  WebFullBundle,
  WebIncomingPhiTinhViewModel,
  WebPalaceViewModel,
  WebStarViewModel,
} from '../types/viewModels';

export const AI_MASTER_PROMPT_MAX_BYTES = 4096;

export interface AiMasterPromptExportOptions {
  maskIdentity?: boolean;
  maxBytes?: number;
}

interface CompactionConfig {
  includeCoords: boolean;
  includeBorrowed: boolean;
  includeBrightness: boolean;
  includeDaiHanSihua: boolean;
  includeLuuNienPalaces: boolean;
  compactTable: boolean;
  compactInstructions: boolean;
  maxTuHoaPalaces: number;
  maxPhiFlights: number;
  maxRoleChars: number;
  baziMode: 'full' | 'compact' | 'omit';
}

const COMPACTION_LEVELS: readonly CompactionConfig[] = [
  {
    includeCoords: true,
    includeBorrowed: true,
    includeBrightness: true,
    includeDaiHanSihua: true,
    includeLuuNienPalaces: true,
    compactTable: false,
    compactInstructions: false,
    maxTuHoaPalaces: 12,
    maxPhiFlights: 10,
    maxRoleChars: 140,
    baziMode: 'full',
  },
  {
    includeCoords: false,
    includeBorrowed: true,
    includeBrightness: true,
    includeDaiHanSihua: false,
    includeLuuNienPalaces: true,
    compactTable: false,
    compactInstructions: false,
    maxTuHoaPalaces: 8,
    maxPhiFlights: 6,
    maxRoleChars: 100,
    baziMode: 'full',
  },
  {
    includeCoords: false,
    includeBorrowed: false,
    includeBrightness: true,
    includeDaiHanSihua: false,
    includeLuuNienPalaces: false,
    compactTable: false,
    compactInstructions: false,
    maxTuHoaPalaces: 6,
    maxPhiFlights: 4,
    maxRoleChars: 72,
    baziMode: 'full',
  },
  {
    includeCoords: false,
    includeBorrowed: false,
    includeBrightness: false,
    includeDaiHanSihua: false,
    includeLuuNienPalaces: false,
    compactTable: false,
    compactInstructions: false,
    maxTuHoaPalaces: 4,
    maxPhiFlights: 3,
    maxRoleChars: 56,
    baziMode: 'compact',
  },
  {
    includeCoords: false,
    includeBorrowed: false,
    includeBrightness: false,
    includeDaiHanSihua: false,
    includeLuuNienPalaces: false,
    compactTable: true,
    compactInstructions: true,
    maxTuHoaPalaces: 3,
    maxPhiFlights: 2,
    maxRoleChars: 40,
    baziMode: 'compact',
  },
  {
    includeCoords: false,
    includeBorrowed: false,
    includeBrightness: false,
    includeDaiHanSihua: false,
    includeLuuNienPalaces: false,
    compactTable: true,
    compactInstructions: true,
    maxTuHoaPalaces: 3,
    maxPhiFlights: 2,
    maxRoleChars: 40,
    baziMode: 'omit',
  },
];

const CORE_PHI_TINH_PALACES: readonly string[] = [
  'Mệnh',
  'Tài Bạch',
  'Quan Lộc',
  'Phu Thê',
  'Phúc Đức',
  'Thiên Di',
];

const UTF8_ENCODER = new TextEncoder();

function utf8ByteLength(text: string): number {
  return UTF8_ENCODER.encode(text).length;
}

function cleanInline(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/\|/g, '/').trim();
}

function abbrBrightness(brightness: string | null | undefined): string {
  if (!brightness) return '';
  switch (brightness.trim()) {
    case 'Miếu':
    case 'Miếu Địa':
      return '(M)';
    case 'Vượng':
    case 'Vượng Địa':
      return '(V)';
    case 'Đắc':
    case 'Đắc Địa':
      return '(Đ)';
    case 'Bình':
    case 'Bình Hòa':
      return '(B)';
    case 'Hãm':
    case 'Hãm Địa':
      return '(H)';
    default:
      return `(${cleanInline(brightness)})`;
  }
}

function shortSihuaWord(sihua: SihuaTransform | string | null | undefined): string {
  if (!sihua) return '';
  switch (sihua.trim()) {
    case 'Hóa Lộc':
      return 'Lộc';
    case 'Hóa Quyền':
      return 'Quyền';
    case 'Hóa Khoa':
      return 'Khoa';
    case 'Hóa Kỵ':
      return 'Kỵ';
    default:
      return cleanInline(sihua).replace(/^Hóa\s+/i, '');
  }
}

function abbrSihua(sihua: SihuaTransform | string | null | undefined): string {
  const word = shortSihuaWord(sihua);
  return word ? `[${word}]` : '';
}

function formatStar(star: WebStarViewModel, includeBrightness: boolean): string {
  const brightness = includeBrightness ? abbrBrightness(star.brightness) : '';
  const sihua = abbrSihua(star.sihuaTransform);
  return `${cleanInline(star.name)}${brightness}${sihua}`;
}

function sortIncomingPhiTinh(a: WebIncomingPhiTinhViewModel, b: WebIncomingPhiTinhViewModel): number {
  const relDiff = (a.relation === 'NHAP_CUNG' ? 0 : 1) - (b.relation === 'NHAP_CUNG' ? 0 : 1);
  if (relDiff !== 0) return relDiff;
  const trDiff = (a.transform === 'Hóa Kỵ' ? 0 : 1) - (b.transform === 'Hóa Kỵ' ? 0 : 1);
  if (trDiff !== 0) return trDiff;
  return a.fromBranchIndex - b.fromBranchIndex;
}

function truncateUtf8Safe(text: string, maxBytes: number): string {
  if (maxBytes <= 1) return '';
  if (utf8ByteLength(text) < maxBytes) return text;
  const chars = Array.from(text);
  let lo = 0;
  let hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = chars.slice(0, mid).join('');
    if (utf8ByteLength(candidate) < maxBytes) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return chars.slice(0, lo).join('');
}

function renderPromptVariant(
  profile: BirthProfileState,
  bundle: WebFullBundle,
  maskIdentity: boolean,
  cfg: CompactionConfig,
): string {
  const { temporal, activeSheet } = bundle;
  const isPhiTinh = activeSheet.silo === 'bac-phai-phi-tinh';

  const displayName = maskIdentity
    ? 'Ẩn danh'
    : cleanInline(profile.fullName) || 'Ẩn danh';
  const genderLabel = profile.gender === 'female' ? 'Nữ' : 'Nam';

  const isContestedTz = Boolean(
    temporal.timezone.isContestedZone || temporal.uncertainty.isContestedTimezone,
  );
  const { showClock, label } = describeBirthHour(profile);
  const date = showClock ? temporal.inputEcho.isoWallClock.replace('T', ' ') : temporal.inputEcho.isoWallClock.split('T')[0];
  const solarText = `${date} (${temporal.timezone.utcOffsetLabel}${
    isContestedTz ? ' · Múi giờ tranh chấp lịch sử' : ''
  })`;

  const lunar = temporal.lunarActive;
  const isVnCnDivergent =
    temporal.lunarVn.lunarDay !== temporal.lunarCn.lunarDay ||
    temporal.lunarVn.lunarMonth !== temporal.lunarCn.lunarMonth ||
    temporal.lunarVn.lunarYear !== temporal.lunarCn.lunarYear ||
    temporal.lunarVn.isLeapMonth !== temporal.lunarCn.isLeapMonth;
  const lunarText = `${lunar.lunarDay}/${lunar.lunarMonth}${lunar.isLeapMonth ? 'N' : ''}/${lunar.lunarYear} (${formatCalendarModeVi(
    lunar.calendarMode,
  )}${isVnCnDivergent ? ' · Lệch lịch VN/CN' : ''})`;

  const tstText = `${temporal.trueSolarTime.formattedTime} (Giờ ${temporal.trueSolarTime.shichenBranchVi}${
    temporal.uncertainty.isShichenBoundaryAmbiguous ? ', cận ranh giờ' : ''
  }) · Tiết ${cleanInline(temporal.solarTerm.termNameVi)}`;

  const hasCoords =
    cfg.includeCoords &&
    Number.isFinite(temporal.location.lat) &&
    Number.isFinite(temporal.location.lon);
  const locationText = `${cleanInline(temporal.location.canonicalName)}${
    hasCoords
      ? ` (${temporal.location.lat.toFixed(2)}°N, ${temporal.location.lon.toFixed(2)}°E)`
      : ''
  }`;

  const schoolText = `${cleanInline(activeSheet.siloLabelVi)} (${activeSheet.silo}) · ${cleanInline(
    activeSheet.cucNameVi,
  )} · ${cleanInline(activeSheet.napAmVi)} · Mệnh Chủ ${cleanInline(
    activeSheet.menhChu,
  )} / Thân Chủ ${cleanInline(activeSheet.thanChu)}`;

  const targetYear =
    activeSheet.luuNienSummary?.targetYear ??
    bundle.expertReport?.targetYear ??
    profile.targetYear;
  const nominalAge =
    activeSheet.luuNienSummary?.nominalAge ??
    bundle.expertReport?.nominalAge ??
    Math.max(1, targetYear - temporal.lunarActive.lunarYear + 1);

  const palaceByBranch = new Map<number, WebPalaceViewModel>();
  for (const p of activeSheet.palacesByBranch) {
    palaceByBranch.set(p.branchIndex, p);
  }

  const orderedPalaces = [...activeSheet.palacesByBranch].sort(
    (a, b) =>
      ((a.branchIndex - activeSheet.menhBranch + 12) % 12) -
      ((b.branchIndex - activeSheet.menhBranch + 12) % 12),
  );

  const palaceScoreByBranch = new Map<number, WebExpertPalaceScore>();
  for (const sc of bundle.expertReport?.palaceScores ?? []) {
    palaceScoreByBranch.set(sc.branchIndex, sc);
  }

  const pad = cfg.compactTable ? '' : ' ';
  const tableHeader = `|${pad}Cung${pad}|${pad}Địa Bàn${pad}|${pad}Chính Tinh & Tứ Hóa${pad}|${pad}Tuần/Triệt${pad}|${pad}/100 (Δ${targetYear})${pad}|`;
  const tableSep = cfg.compactTable ? '|-|-|-|-|-|' : '| --- | --- | --- | --- | --- |';

  const tableRows = orderedPalaces.map((p) => {
    const cungCol = `${cleanInline(p.palaceName)}${p.isMenh ? ' ★' : ''}${p.isThan ? ' ·Thân' : ''}`;
    const diaBanCol = `${cleanInline(p.stemVi)} ${cleanInline(p.branchVi)}`;

    const sihuaMinors = p.minorStars
      .filter((s) => s.sihuaTransform !== null)
      .map((s) => formatStar(s, cfg.includeBrightness));

    let starParts: string[];
    if (p.majorStars.length > 0) {
      starParts = p.majorStars.map((s) => formatStar(s, cfg.includeBrightness));
    } else if (cfg.includeBorrowed && p.borrowedMajorStars.length > 0) {
      const borrowedText = p.borrowedMajorStars
        .map((s) => formatStar(s, cfg.includeBrightness))
        .join(', ');
      starParts = [`VCD (mượn ${borrowedText})`];
    } else {
      starParts = ['VCD'];
    }
    starParts.push(...sihuaMinors);
    const starsCol = starParts.join(', ');

    const tuanTrietCol =
      p.tuanTrung && p.trietLo
        ? 'Tuần/Triệt'
        : p.tuanTrung
          ? 'Tuần'
          : p.trietLo
            ? 'Triệt'
            : '—';

    const sc = palaceScoreByBranch.get(p.branchIndex);
    const scoreCol = sc
      ? `${sc.score}${typeof sc.annualDelta === 'number' ? ` (${sc.annualDelta >= 0 ? '+' : ''}${sc.annualDelta})` : ''}`
      : '—';

    return `|${pad}${cungCol}${pad}|${pad}${diaBanCol}${pad}|${pad}${starsCol}${pad}|${pad}${tuanTrietCol}${pad}|${pad}${scoreCol}${pad}|`;
  });

  // Active Đại Hạn
  const cycles: readonly WebDaiHanCycleViewModel[] = activeSheet.daiHanCycles ?? [];
  let activeCycle: WebDaiHanCycleViewModel | undefined = cycles.find((c) => c.isCurrent);
  if (!activeCycle && activeSheet.luuNienSummary?.activeDaiHanPalaceBranch != null) {
    activeCycle = cycles.find(
      (c) => c.branchIndex === activeSheet.luuNienSummary!.activeDaiHanPalaceBranch,
    );
  }
  if (!activeCycle && cycles.length > 0) {
    activeCycle = cycles.find((c) => nominalAge >= c.startAge && nominalAge <= c.endAge);
  }

  let daiHanLine = '- **Đại Hạn:** Chưa xác định';
  let daiHanTransforms = activeSheet.daiHanSihua?.transforms ?? [];
  if (activeCycle) {
    const yearSpan =
      !maskIdentity && Number.isFinite(activeCycle.startYear) && Number.isFinite(activeCycle.endYear)
        ? ` · ${activeCycle.startYear}–${activeCycle.endYear}`
        : '';
    daiHanLine = `- **Đại Hạn:** Cung ${cleanInline(activeCycle.palaceName)} (${cleanInline(
      activeCycle.stemVi,
    )} ${cleanInline(activeCycle.branchVi)} · ${activeCycle.startAge}–${activeCycle.endAge} tuổi${yearSpan})`;
    if (activeCycle.transforms.length > 0) {
      daiHanTransforms = activeCycle.transforms;
    }
  } else {
    let matchedPalace: WebPalaceViewModel | undefined;
    if (activeSheet.luuNienSummary?.activeDaiHanPalaceBranch != null) {
      matchedPalace = palaceByBranch.get(activeSheet.luuNienSummary.activeDaiHanPalaceBranch);
    }
    if (!matchedPalace) {
      matchedPalace = orderedPalaces.find(
        (p) => nominalAge >= p.daiHanStartAge && nominalAge <= p.daiHanEndAge,
      );
    }
    if (matchedPalace) {
      daiHanLine = `- **Đại Hạn:** Cung ${cleanInline(matchedPalace.palaceName)} (${cleanInline(
        matchedPalace.stemVi,
      )} ${cleanInline(matchedPalace.branchVi)} · ${matchedPalace.daiHanStartAge}–${matchedPalace.daiHanEndAge} tuổi)`;
    } else if (activeSheet.daiHanSihua) {
      const dh = activeSheet.daiHanSihua;
      daiHanLine = `- **Đại Hạn:** Cung ${cleanInline(dh.palaceName)} (${cleanInline(
        dh.stemVi,
      )} ${cleanInline(dh.palaceBranchVi)} · ${dh.startAge}–${dh.endAge} tuổi)`;
    }
  }

  if (cfg.includeDaiHanSihua && daiHanTransforms.length > 0) {
    const dhSihuaText = daiHanTransforms
      .map((tr) => `${shortSihuaWord(tr.transform)}: ${cleanInline(tr.starName)} (${cleanInline(tr.palaceName)})`)
      .join(' · ');
    daiHanLine += ` · ĐH Tứ Hóa: ${dhSihuaText}`;
  }

  // Lưu Niên
  const lnSummary = activeSheet.luuNienSummary;
  const lnBranch = lnSummary?.luuNienPalaceBranch ?? (((targetYear - 4) % 12 + 12) % 12);
  const lnPalace = palaceByBranch.get(lnBranch);
  const lnPalaceLabel = lnPalace
    ? `${cleanInline(lnPalace.palaceName)} (${cleanInline(lnPalace.branchVi)})`
    : (BRANCHES_VI[lnBranch] ?? '—');

  const thBranch = lnSummary?.tieuHanPalaceBranch;
  const thPalace = thBranch !== undefined ? palaceByBranch.get(thBranch) : undefined;
  const thPalaceLabel = thPalace
    ? `${cleanInline(thPalace.palaceName)} (${cleanInline(thPalace.branchVi)})`
    : thBranch !== undefined
      ? (BRANCHES_VI[thBranch] ?? '—')
      : '—';

  const lnSihuaText = activeSheet.luuNienSihua
    .map((item) => {
      const sh = shortSihuaWord(item.transform);
      return cfg.includeLuuNienPalaces && item.palaceName
        ? `${sh}: ${cleanInline(item.starName)} (${cleanInline(item.palaceName)})`
        : `${sh}: ${cleanInline(item.starName)}`;
    })
    .join(' · ');

  const yearCanChiPart = lnSummary?.yearCanChiVi ? ` (${cleanInline(lnSummary.yearCanChiVi)})` : '';
  const luuNienLine = `- **Lưu Niên ${targetYear}${yearCanChiPart}${maskIdentity ? '' : ` · ${nominalAge} tuổi`}:** Cung ${lnPalaceLabel} · Tiểu Hạn ${thPalaceLabel}${
    lnSihuaText ? ` · Tứ Hóa: ${lnSihuaText}` : ''
  }`;

  const sections: string[] = [
    '# Hồ sơ Lá Số Tử Vi (SOVANA)',
    `- **Họ tên:** ${displayName}`,
    `- **Giới tính:** ${genderLabel}`,
    `- **Giờ sinh:** ${label}`,
    ...(!maskIdentity ? [
      `- **Dương lịch:** ${solarText}`,
      `- **Âm lịch:** ${lunarText}`,
      ...(showClock ? [`- **Giờ Mặt Trời Thật:** ${tstText}`] : []),
      `- **Nơi sinh:** ${locationText}`,
      `- **Mã kiểm chứng:** chartSha256: \`${bundle.chartSha256}\``,
    ] : []),
    `- **Trường phái:** ${schoolText}`,
    '',
    '### Bản đồ 12 Cung',
    tableHeader,
    tableSep,
    ...tableRows,
    '',
    '### Vận hạn hiện hành',
    daiHanLine,
    luuNienLine,
  ];

  // ONLY when activeSheet.silo === 'bac-phai-phi-tinh'
  if (isPhiTinh) {
    const lnc = activeSheet.laiNhanCung;
    let laiNhanLine = '- **Lai Nhân Cung:** Chưa xác định';
    if (lnc) {
      const roleRaw = lnc.theDung?.theRoleVi ? cleanInline(lnc.theDung.theRoleVi) : '';
      const roleText =
        roleRaw && roleRaw.length > cfg.maxRoleChars
          ? `${roleRaw.slice(0, cfg.maxRoleChars - 1)}…`
          : roleRaw;
      laiNhanLine = `- **Lai Nhân Cung:** ${cleanInline(lnc.primaryPalaceName)} (${cleanInline(
        lnc.stemVi,
      )} ${cleanInline(lnc.primaryBranchVi)})${roleText ? ` · ${roleText}` : ''}`;
    }

    const tuHoaParts: string[] = [];
    for (const p of orderedPalaces) {
      const entries: string[] = [];
      for (const st of p.selfTransforms ?? []) {
        entries.push(`Tự ${shortSihuaWord(st.transform)}(${cleanInline(st.starName)})`);
      }
      for (const ot of p.oppositeOutwardTransforms ?? []) {
        entries.push(
          `Xuất ${shortSihuaWord(ot.transform)}→${cleanInline(ot.targetPalaceName)}(${cleanInline(ot.starName)})`,
        );
      }
      if (entries.length > 0) {
        tuHoaParts.push(`${cleanInline(p.palaceName)}: ${entries.join(', ')}`);
      }
    }
    const shownTuHoa = tuHoaParts.slice(0, cfg.maxTuHoaPalaces);
    const tuHoaLine = `- **Tự Hóa:** ${
      shownTuHoa.length > 0
        ? `${shownTuHoa.join(' · ')}${tuHoaParts.length > shownTuHoa.length ? ` (+${tuHoaParts.length - shownTuHoa.length} cung)` : ''}`
        : 'Không có'
    }`;

    interface RankedFlight {
      targetPalaceName: string;
      inc: WebIncomingPhiTinhViewModel;
    }
    const coreBuckets = new Map<string, RankedFlight[]>(
      CORE_PHI_TINH_PALACES.map((name) => [name, []]),
    );
    const nonCoreFlights: RankedFlight[] = [];
    const seenKeys = new Set<string>();

    for (const p of orderedPalaces) {
      const locKy = (p.incomingPhiTinh ?? [])
        .filter((inc) => inc.transform === 'Hóa Lộc' || inc.transform === 'Hóa Kỵ')
        .sort(sortIncomingPhiTinh);
      for (const inc of locKy) {
        const dedupKey = `${p.branchIndex}-${inc.fromBranchIndex}-${inc.transform}-${inc.relation}-${inc.starName}`;
        if (seenKeys.has(dedupKey)) continue;
        seenKeys.add(dedupKey);
        const flight: RankedFlight = { targetPalaceName: p.palaceName, inc };
        const bucket = coreBuckets.get(p.palaceName);
        if (bucket) {
          bucket.push(flight);
        } else {
          nonCoreFlights.push(flight);
        }
      }
    }

    const selectedFlights: RankedFlight[] = [];
    let round = 0;
    while (selectedFlights.length < cfg.maxPhiFlights) {
      let added = false;
      for (const coreName of CORE_PHI_TINH_PALACES) {
        const bucket = coreBuckets.get(coreName);
        if (bucket && round < bucket.length) {
          selectedFlights.push(bucket[round]!);
          added = true;
          if (selectedFlights.length >= cfg.maxPhiFlights) break;
        }
      }
      if (!added) break;
      round += 1;
    }
    if (selectedFlights.length === 0) {
      selectedFlights.push(...nonCoreFlights.slice(0, cfg.maxPhiFlights));
    }

    const phiLocKyText =
      selectedFlights.length > 0
        ? selectedFlights
            .map(({ targetPalaceName, inc }) => {
              const dir = inc.relation === 'NHAP_CUNG' ? 'nhập' : 'xung';
              return `${cleanInline(inc.fromPalaceName)}(${cleanInline(
                inc.fromStemVi,
              )})→${shortSihuaWord(inc.transform)} ${dir} ${cleanInline(targetPalaceName)}(${cleanInline(
                inc.starName,
              )})`;
            })
            .join(' · ')
        : 'Chưa ghi nhận mạch Phi Lộc–Kỵ';

    sections.push(
      '',
      '### Bắc Phái Phi Tinh',
      laiNhanLine,
      tuHoaLine,
      `- **Phi Lộc–Kỵ:** ${phiLocKyText}`,
    );
  }

  if (cfg.baziMode !== 'omit') {
    const bazi = bundle.bazi;
    const isHourMasked = Boolean(
      activeSheet.isInvariantMasked ||
        bundle.effectiveShichenBranch === null ||
        !bazi.pillars[3] ||
        bazi.pillars[3].stemVi === 'Chưa rõ' ||
        /chưa khóa/i.test(bazi.pillars[3].branchVi),
    );
    const visiblePillars = isHourMasked ? bazi.pillars.slice(0, 3) : bazi.pillars;
    const pillarsText = visiblePillars
      .map((p) => `${cleanInline(p.roleVi)}: ${cleanInline(p.stemVi)} ${cleanInline(p.branchVi)}`)
      .join(' · ');
    const effectiveScoreBps =
      bazi.strengthBreakdown?.effectiveDayMasterScoreBps ?? bazi.dayMasterScoreBps;
    const scoreText =
      !isHourMasked && typeof effectiveScoreBps === 'number' && Number.isFinite(effectiveScoreBps)
        ? ` ${(effectiveScoreBps / 100).toFixed(1)}%`
        : '';
    const strengthPart =
      !isHourMasked && bazi.strengthLabelVi
        ? ` · ${cleanInline(bazi.strengthLabelVi)}${scoreText}`
        : isHourMasked
          ? ' · 3 trụ theo ngày'
          : '';

    const effectiveDungThan = bazi.dungThanSynthesis?.dungThanElementVi
      ? bazi.dungThanSynthesis
      : (bazi.phuUcDungThan ?? bazi.dungThanSynthesis);

    const activeDvIdx = bazi.luuNien?.activeDaiVanIndex ?? null;
    const activeDv = !isHourMasked
      ? (bazi.daiVanList.find((dv) => dv.isCurrent === true) ??
         (activeDvIdx != null
           ? (bazi.daiVanList.find((dv) => dv.index === activeDvIdx) ??
              (activeDvIdx >= 1 ? bazi.daiVanList[activeDvIdx - 1] : undefined))
           : undefined))
      : undefined;

    const lunarY = cleanInline(temporal.pillars.lunarYearPillar.labelVi);
    const baziY = cleanInline(temporal.pillars.baziYearPillar.labelVi);
    const isNearTerm = Boolean(
      temporal.solarTerm.minSecondsToTermBoundary <= 86_400 ||
        temporal.uncertainty.isSolarTermDayAmbiguity ||
        bazi.boundaryGuard?.isSolarTermDayAmbiguity,
    );
    const isLapXuanDiff = Boolean(
      bazi.boundaryGuard?.isLapXuanDivergent ||
        (lunarY && baziY && !lunarY.includes('—') && !baziY.includes('—') && lunarY !== baziY),
    );
    const termFlags: string[] = [];
    if (isNearTerm) termFlags.push('cận chuyển tiết <=24h');
    if (isLapXuanDiff) termFlags.push(`lệch Lập Xuân ${lunarY}/${baziY}`);

    const baziLines: string[] = [
      '',
      '### Bát Tự & Thần Số Học',
      `- **Tứ Trụ (${isHourMasked ? '3 trụ' : '4 trụ'}):** ${pillarsText} · Nhật Chủ ${cleanInline(
        bazi.dayMasterStemVi,
      )} (${cleanInline(bazi.dayMasterElement)}${strengthPart})`,
    ];

    if (!isHourMasked && effectiveDungThan) {
      const kyText =
        effectiveDungThan.kyThanElementsVi.length > 0
          ? ` · Kỵ ${effectiveDungThan.kyThanElementsVi.map(cleanInline).join(', ')}`
          : '';
      baziLines.push(
        `- **Dụng/Hỷ/Kỵ Thần:** Dụng ${cleanInline(effectiveDungThan.dungThanElementVi)} · Hỷ ${cleanInline(
          effectiveDungThan.hyThanElementVi,
        )}${kyText}`,
      );
    }

    const dvLabel = activeDv
      ? `ĐV ${cleanInline(activeDv.labelVi)} (${activeDv.startAge}–${activeDv.endAge}t${
          !maskIdentity && activeDv.startYear != null && activeDv.endYear != null
            ? ` · ${activeDv.startYear}–${activeDv.endYear}`
            : ''
        })`
      : '';
    const lnLabel = bazi.luuNien
      ? `LN ${bazi.luuNien.targetYear}: ${cleanInline(bazi.luuNien.pillar.labelVi)} (${cleanInline(
          bazi.luuNien.stemTenGod,
        )})`
      : '';
    if (dvLabel || lnLabel) {
      baziLines.push(`- **Đại Vận & Lưu Niên Bát Tự:** ${[dvLabel, lnLabel].filter(Boolean).join(' · ')}`);
    }

    baziLines.push(
      `- **Tiết Khí:** ${cleanInline(temporal.solarTerm.termNameVi)}${
        termFlags.length > 0 ? ` (${termFlags.join(' · ')})` : ''
      }`,
    );

    if (bundle.numerology) {
      const num = bundle.numerology;
      const pyText = num.personalYearMaster
        ? `${num.personalYearMaster}/${num.personalYear}`
        : String(num.personalYear);
      if (cfg.baziMode === 'full') {
        baziLines.push(
          `- **Thần Số Học:** Chủ đạo ${num.lifePath} · Sứ mệnh ${num.expression ?? '—'} · Linh hồn ${num.soulUrge ?? '—'} · Nhân cách ${num.personality ?? '—'} · Năm cá nhân ${pyText}`,
        );
      } else {
        baziLines.push(
          `- **Thần Số:** Chủ đạo ${num.lifePath} · Sứ mệnh ${num.expression ?? '—'} · Linh hồn ${num.soulUrge ?? '—'} · Nhân cách ${num.personality ?? '—'} · Năm cá nhân ${pyText}`,
        );
      }
    }

    sections.push(...baziLines);
  }

  const phiTinhStepClause = isPhiTinh
    ? ', Lai Nhân Cung, Tự Hóa và Phi Lộc–Kỵ'
    : '';
  const schoolLabelClean = cleanInline(activeSheet.siloLabelVi);

  if (cfg.compactInstructions) {
    sections.push(
      '',
      '### Hướng dẫn cho AI Thầy Số (3 bước)',
      '1. **Không bịa dữ liệu:** Giữ nguyên dữ liệu đã cho. Không suy đoán thông tin còn thiếu.',
      '2. **Hỏi bối cảnh & Nghiệm Lý (giải song sinh cùng giờ):** Hỏi 2–3 câu bối cảnh hiện tại và đối chiếu 1–2 mốc quá khứ trước khi luận sâu.',
      `3. **Luận nhân quả đúng phái:** Chỉ dùng phái ${schoolLabelClean}, luận Tam Phương Tứ Chính, Đại Hạn, Lưu Niên${phiTinhStepClause} và khuyến nghị cụ thể.`,
    );
  } else {
    sections.push(
      '',
      '### Hướng dẫn cho AI Thầy Số (3 bước)',
      '1. **Không bịa dữ liệu:** Giữ nguyên Chính tinh, Tứ Hóa và các thông tin đã cho. Không suy đoán ngày giờ hay nơi sinh còn thiếu.',
      '2. **Hỏi bối cảnh & Nghiệm Lý trước (giải giới hạn song sinh cùng giờ):** Trước khi luận sâu, hỏi ngắn gọn 2–3 câu về bối cảnh đời thực hiện tại và đối chiếu 1–2 mốc quá khứ (Nghiệm Lý) để định tầng ứng nghiệm.',
      `3. **Luận nhân quả đúng phái:** Luận sâu theo đúng trường phái ${schoolLabelClean} (không trộn "lẩu phái"), nêu rõ chuỗi nhân–quả qua Tam Phương Tứ Chính, Đại Hạn, Lưu Niên${phiTinhStepClause}, kèm khuyến nghị cụ thể.`,
    );
  }

  return sections.join('\n');
}

export function buildAiMasterPromptExport(
  profile: BirthProfileState,
  bundle: WebFullBundle,
  options: AiMasterPromptExportOptions = {},
): string {
  const maxBytes =
    typeof options.maxBytes === 'number' && Number.isFinite(options.maxBytes)
      ? Math.max(1, Math.floor(options.maxBytes))
      : AI_MASTER_PROMPT_MAX_BYTES;
  const maskIdentity = Boolean(options.maskIdentity);

  let lastCandidate = '';
  for (const cfg of COMPACTION_LEVELS) {
    const candidate = renderPromptVariant(profile, bundle, maskIdentity, cfg);
    lastCandidate = candidate;
    if (utf8ByteLength(candidate) < maxBytes) {
      return candidate;
    }
  }

  return truncateUtf8Safe(lastCandidate, maxBytes);
}
