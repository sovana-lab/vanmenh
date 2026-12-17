import { useEffect } from 'react';
import { ArrowRight, Coins } from 'lucide-react';
import { BRANCHES_VI, STEMS_VI } from '../../lib/constants';
import { ensureClassicalCjkFont } from '../../lib/loadClassicalCjkFont';
import { sacredAudio } from '../../lib/sacredAudio';
import { STEM_ELEMENTS } from '../../lib/starMetadata';
import type {
  WebBaziPillarViewModel,
  WebBaziViewModel,
  WebTemporalViewModel,
} from '../../types/viewModels';
import { TermHelpPopover } from '../ui/term-help-popover';
import {
  BRANCH_HANZI,
  DayMasterStrengthGaugeSvg,
  ELEMENT_VISUAL_META,
  FiveElementsPentagonSvg,
  STEM_HANZI,
} from '../BaziVisualizations';
import {
  BRANCH_INTERACTION_LABEL,
  PHU_UC_METHOD_LABEL,
  PILLAR_POS_LABEL,
  STEM_INTERACTION_LABEL,
  SYNTHESIS_MODE_LABEL,
} from './baziLiuyaoLabels';
import { BaziStrengthSection } from './BaziStrengthSection';

const BAZI_ELEMENTS = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as const;
const LUC_HOP_PAIRS = new Set(['0-1', '2-11', '3-10', '4-9', '5-8', '6-7']);
const HAI_PAIRS = new Set(['0-7', '1-6', '2-5', '3-4', '8-11', '9-10']);
const PHA_PAIRS = new Set(['0-9', '3-6', '2-11', '5-8', '1-4', '7-10']);
const SELF_HINH_BRANCHES = new Set([4, 6, 9, 11]);
const PARTIAL_TAM_HINH_PAIRS = new Set(['2-5', '5-8', '2-8', '1-10', '7-10', '1-7']);
const STEM_HOP_PAIRS = new Set([
  'Giáp-Kỷ', 'Kỷ-Giáp', 'Ất-Canh', 'Canh-Ất', 'Bính-Tân',
  'Tân-Bính', 'Đinh-Nhâm', 'Nhâm-Đinh', 'Mậu-Quý', 'Quý-Mậu',
]);
const YIN_STEMS = new Set(['Ất', 'Đinh', 'Kỷ', 'Tân', 'Quý']);
const TAM_HINH_GROUPS: readonly {
  readonly shortNameVi: string;
  readonly branches: readonly [string, string, string];
}[] = [
  { shortNameVi: 'Vô Ân Chi Hình', branches: ['Dần', 'Tỵ', 'Thân'] },
  { shortNameVi: 'Trì Thế Chi Hình', branches: ['Sửu', 'Tuất', 'Mùi'] },
];
const TAM_HOP_GROUPS: readonly {
  readonly branches: readonly [string, string, string];
  readonly elementVi: string;
  readonly labelVi: string;
}[] = [
  { branches: ['Thân', 'Tý', 'Thìn'], elementVi: 'Thủy', labelVi: 'Thân–Tý–Thìn (Thủy)' },
  { branches: ['Hợi', 'Mão', 'Mùi'], elementVi: 'Mộc', labelVi: 'Hợi–Mão–Mùi (Mộc)' },
  { branches: ['Dần', 'Ngọ', 'Tuất'], elementVi: 'Hỏa', labelVi: 'Dần–Ngọ–Tuất (Hỏa)' },
  { branches: ['Tỵ', 'Dậu', 'Sửu'], elementVi: 'Kim', labelVi: 'Tỵ–Dậu–Sửu (Kim)' },
];
const TAM_HOP_THAN_SAT_RULES: readonly {
  readonly triad: readonly [string, string, string];
  readonly stars: Readonly<Record<string, string>>;
}[] = [
  { triad: ['Dần', 'Ngọ', 'Tuất'], stars: { 'Dịch Mã': 'Thân', 'Đào Hoa': 'Mão', 'Hoa Cái': 'Tuất', 'Tướng Tinh': 'Ngọ' } },
  { triad: ['Thân', 'Tý', 'Thìn'], stars: { 'Dịch Mã': 'Dần', 'Đào Hoa': 'Dậu', 'Hoa Cái': 'Thìn', 'Tướng Tinh': 'Tý' } },
  { triad: ['Tỵ', 'Dậu', 'Sửu'], stars: { 'Dịch Mã': 'Hợi', 'Đào Hoa': 'Ngọ', 'Hoa Cái': 'Sửu', 'Tướng Tinh': 'Dậu' } },
  { triad: ['Hợi', 'Mão', 'Mùi'], stars: { 'Dịch Mã': 'Tỵ', 'Đào Hoa': 'Tý', 'Hoa Cái': 'Mùi', 'Tướng Tinh': 'Mão' } },
];
const STEM_ANCHORED_THAN_SAT = new Set([
  'Thiên Ất Quý Nhân', 'Văn Xương', 'Học Đường', 'Lộc Thần', 'Dương Nhận', 'Quốc Ấn', 'Kim Dư',
]);

const stemIndexOf = (stem: string) => STEMS_VI.indexOf(stem as (typeof STEMS_VI)[number]);
const branchIndexOf = (branch: string) => BRANCHES_VI.indexOf(branch as (typeof BRANCHES_VI)[number]);
const pairKey = (a: number, b: number) => `${Math.min(a, b)}-${Math.max(a, b)}`;

function isBranchClash(b1: string, b2: string): boolean {
  const i1 = branchIndexOf(b1);
  const i2 = branchIndexOf(b2);
  return i1 >= 0 && i2 >= 0 && Math.abs(i1 - i2) === 6;
}

function isStemOvercome(attacker: string, defender: string): boolean {
  const ai = stemIndexOf(attacker);
  const di = stemIndexOf(defender);
  if (ai < 0 || di < 0) return false;
  const aEl = STEM_ELEMENTS[ai];
  const dEl = STEM_ELEMENTS[di];
  if (!aEl || !dEl) return false;
  return (BAZI_ELEMENTS.indexOf(aEl) + 2) % 5 === BAZI_ELEMENTS.indexOf(dEl);
}

export function resolveActiveDaiVanCanChi(
  bazi: WebBaziViewModel,
  activeItem?: WebBaziViewModel['daiVanList'][number],
): { stemVi: string; branchVi: string } | null {
  const raw = activeItem?.labelVi ?? bazi.luuNien?.activeDaiVanPillar?.labelVi;
  if (raw) {
    const parts = raw.trim().split(/\s+/);
    if (parts.length >= 2 && stemIndexOf(parts[0]!) >= 0 && branchIndexOf(parts[1]!) >= 0) {
      return { stemVi: parts[0]!, branchVi: parts[1]! };
    }
  }
  const p = bazi.luuNien?.activeDaiVanPillar;
  if (p && stemIndexOf(p.stemVi) >= 0 && branchIndexOf(p.branchVi) >= 0) {
    return { stemVi: p.stemVi, branchVi: p.branchVi };
  }
  return null;
}

/** Local UI-only Phục Ngâm / Phản Ngâm detector (mirrors Tier-1 baziPolicyGuard per ADR-001). */
export function detectBaziPhucNgamPhanNgamUi(
  pillars: readonly WebBaziPillarViewModel[],
  targetStem: string,
  targetBranch: string,
  activeDaiVan: { stemVi: string; branchVi: string } | null,
): {
  hasPhucNgam: boolean;
  hasPhanNgam: boolean;
  phucNgamHits: Array<{ roleVi: string; canChiVi: string }>;
  phanNgamHits: Array<{ roleVi: string; canChiVi: string }>;
  labelsVi: string[];
} {
  if (stemIndexOf(targetStem) < 0 || branchIndexOf(targetBranch) < 0) {
    return { hasPhucNgam: false, hasPhanNgam: false, phucNgamHits: [], phanNgamHits: [], labelsVi: [] };
  }
  const phucNgamHits: Array<{ roleVi: string; canChiVi: string }> = [];
  const phanNgamHits: Array<{ roleVi: string; canChiVi: string }> = [];
  const labelsVi: string[] = [];

  for (const p of pillars) {
    if (stemIndexOf(p.stemVi) < 0 || branchIndexOf(p.branchVi) < 0) continue;
    const roleVi = `trụ ${p.roleVi.toLowerCase()}`;
    const canChiVi = `${p.stemVi} ${p.branchVi}`;
    if (targetStem === p.stemVi && targetBranch === p.branchVi) {
      phucNgamHits.push({ roleVi, canChiVi });
      labelsVi.push(`Phục Ngâm với ${roleVi} ${canChiVi}`);
    } else if (
      (isStemOvercome(targetStem, p.stemVi) || isStemOvercome(p.stemVi, targetStem)) &&
      isBranchClash(targetBranch, p.branchVi)
    ) {
      phanNgamHits.push({ roleVi, canChiVi });
      labelsVi.push(`Phản Ngâm (Thiên Khắc Địa Xung) với ${roleVi} ${canChiVi}`);
    }
  }

  if (activeDaiVan) {
    const dvCanChi = `${activeDaiVan.stemVi} ${activeDaiVan.branchVi}`;
    if (targetStem === activeDaiVan.stemVi && targetBranch === activeDaiVan.branchVi) {
      phucNgamHits.push({ roleVi: 'đại vận', canChiVi: dvCanChi });
      labelsVi.push(`Phục Ngâm với đại vận ${dvCanChi}`);
    } else if (
      (isStemOvercome(targetStem, activeDaiVan.stemVi) || isStemOvercome(activeDaiVan.stemVi, targetStem)) &&
      isBranchClash(targetBranch, activeDaiVan.branchVi)
    ) {
      phanNgamHits.push({ roleVi: 'đại vận', canChiVi: dvCanChi });
      labelsVi.push(`Phản Ngâm (Thiên Khắc Địa Xung) với đại vận ${dvCanChi}`);
    }
  }

  return {
    hasPhucNgam: phucNgamHits.length > 0,
    hasPhanNgam: phanNgamHits.length > 0,
    phucNgamHits,
    phanNgamHits,
    labelsVi,
  };
}

function analyzeDaiVanNatalUi(
  pillars: readonly WebBaziPillarViewModel[],
  dv: { stemVi: string; branchVi: string } | null,
): { activeDaiVanCanChiVi: string; allLabelsVi: string[] } | null {
  if (!dv || pillars.length < 4) return null;
  const validPillars = pillars.filter((p) => stemIndexOf(p.stemVi) >= 0 && branchIndexOf(p.branchVi) >= 0);
  if (validPillars.length < 4) return null;
  const dvIdx = branchIndexOf(dv.branchVi);
  if (dvIdx < 0) return null;

  const dvCanChi = `${dv.stemVi} ${dv.branchVi}`;
  const roles = ['năm', 'tháng', 'ngày', 'giờ'] as const;
  const natalBranches = validPillars.map((p) => p.branchVi);
  const withDvBranches = new Set([...natalBranches, dv.branchVi]);

  const phucNgam: string[] = [];
  const phanNgam: string[] = [];
  const completedTamHinh: string[] = [];
  const lucXung: string[] = [];
  const tuongHinh: string[] = [];
  const tuHinh: string[] = [];
  const banHinh: string[] = [];
  const lucHop: string[] = [];
  const tamHop: string[] = [];
  const banTamHop: string[] = [];
  const lucHai: string[] = [];
  const lucPha: string[] = [];
  const nguHop: string[] = [];

  const pp = detectBaziPhucNgamPhanNgamUi(validPillars, dv.stemVi, dv.branchVi, null);
  for (const h of pp.phucNgamHits) phucNgam.push(`Đại vận ${dvCanChi} Phục Ngâm với ${h.roleVi} ${h.canChiVi}`);
  for (const h of pp.phanNgamHits) phanNgam.push(`Đại vận ${dvCanChi} Phản Ngâm với ${h.roleVi} ${h.canChiVi}`);

  const completedHinhBranches = new Set<string>();
  for (const grp of TAM_HINH_GROUPS) {
    if (grp.branches.includes(dv.branchVi) && grp.branches.every((b) => withDvBranches.has(b))) {
      completedTamHinh.push(`tam hình đủ bộ ${grp.branches.join('–')} (${grp.shortNameVi})`);
      for (const b of grp.branches) completedHinhBranches.add(b);
    }
  }

  const coveredTamHop = new Set<string>();
  for (const grp of TAM_HOP_GROUPS) {
    if (grp.branches.includes(dv.branchVi) && grp.branches.every((b) => withDvBranches.has(b))) {
      if (grp.branches.filter((b) => natalBranches.includes(b)).length >= 2 && !natalBranches.includes(dv.branchVi)) {
        tamHop.push(`hội đủ tam hợp ${grp.labelVi} với tứ trụ`);
        coveredTamHop.add(grp.elementVi);
      }
    }
  }

  validPillars.forEach((p, i) => {
    const pi = branchIndexOf(p.branchVi);
    const pk = pairKey(dvIdx, pi);
    const desc = `trụ ${roles[i]} ${p.stemVi} ${p.branchVi}`;
    if (isBranchClash(dv.branchVi, p.branchVi)) lucXung.push(`lục xung ${dv.branchVi}–${p.branchVi} với ${desc}`);
    if ((dv.branchVi === 'Tý' && p.branchVi === 'Mão') || (dv.branchVi === 'Mão' && p.branchVi === 'Tý')) {
      tuongHinh.push(`tương hình ${dv.branchVi}–${p.branchVi} với ${desc}`);
    }
    if (dvIdx === pi && SELF_HINH_BRANCHES.has(dvIdx)) tuHinh.push(`tự hình ${dv.branchVi}–${p.branchVi} với ${desc}`);
    if (
      dvIdx !== pi &&
      PARTIAL_TAM_HINH_PAIRS.has(pk) &&
      !(completedHinhBranches.has(dv.branchVi) && completedHinhBranches.has(p.branchVi))
    ) {
      banHinh.push(`bán hình ${dv.branchVi}–${p.branchVi} với ${desc}`);
    }
    if (LUC_HOP_PAIRS.has(pk)) {
      lucHop.push(`lục hợp ${dv.branchVi}–${p.branchVi} với ${desc}`);
    } else if (dvIdx !== pi && dvIdx % 4 === pi % 4) {
      const grp = TAM_HOP_GROUPS.find((g) => g.branches.includes(dv.branchVi) && g.branches.includes(p.branchVi));
      if (grp && !coveredTamHop.has(grp.elementVi)) {
        banTamHop.push(`bán tam hợp ${grp.elementVi} ${dv.branchVi}–${p.branchVi} với ${desc}`);
      }
    }
    if (HAI_PAIRS.has(pk)) lucHai.push(`lục hại ${dv.branchVi}–${p.branchVi} với ${desc}`);
    if (PHA_PAIRS.has(pk)) lucPha.push(`lục phá ${dv.branchVi}–${p.branchVi} với ${desc}`);
    if (STEM_HOP_PAIRS.has(`${dv.stemVi}-${p.stemVi}`)) nguHop.push(`ngũ hợp thiên can ${dv.stemVi}–${p.stemVi} với ${desc}`);
  });

  return {
    activeDaiVanCanChiVi: dvCanChi,
    allLabelsVi: [
      ...phucNgam, ...phanNgam, ...completedTamHinh, ...lucXung,
      ...tuongHinh, ...tuHinh, ...banHinh, ...tamHop,
      ...lucHop, ...banTamHop, ...lucHai, ...lucPha, ...nguHop,
    ],
  };
}

/** Local UI-only Thần Sát anchor & Yin Dương Nhận classifier (mirrors Tier-1 baziPolicyGuard per ADR-001). */
export function classifyThanSatAnchorNotesUi(
  thanSat: NonNullable<WebBaziViewModel['thanSat']>,
  pillars: readonly WebBaziPillarViewModel[],
  dayMasterStemVi: string,
): Array<{ anchorVi: string; isYinYangBlade: boolean; classicalNoteVi: string | null }> {
  const yrBranch = pillars[0]?.branchVi ?? '';
  const dyBranch = pillars[2]?.branchVi ?? '';
  const dmStem = dayMasterStemVi || pillars[2]?.stemVi || '';
  const findTarget = (branch: string, star: string) =>
    TAM_HOP_THAN_SAT_RULES.find((r) => r.triad.includes(branch))?.stars[star] ?? null;

  return thanSat.map((item) => {
    const nameVi = item.nameVi;
    let anchorVi = 'An theo tứ trụ Bát Tự';
    let isYinYangBlade = false;
    let classicalNoteVi: string | null = null;

    if (nameVi === 'Đào Hoa' || nameVi === 'Dịch Mã' || nameVi === 'Hoa Cái' || nameVi === 'Tướng Tinh') {
      const fromYear = yrBranch ? findTarget(yrBranch, nameVi) : null;
      const fromDay = dyBranch ? findTarget(dyBranch, nameVi) : null;
      const hitsYear = Boolean(fromYear && item.branchesVi.includes(fromYear));
      const hitsDay = Boolean(fromDay && item.branchesVi.includes(fromDay));
      if (hitsYear && hitsDay) anchorVi = 'An theo cả Trụ Năm (niên chi) và Trụ Ngày (nhật chi)';
      else if (hitsYear) anchorVi = 'An theo Trụ Năm (niên chi)';
      else if (hitsDay) anchorVi = 'An theo Trụ Ngày (nhật chi)';
      else anchorVi = 'An theo Tam Hợp Niên chi / Nhật chi';
    } else if (nameVi === 'Thiên Y') {
      anchorVi = 'An theo Trụ Tháng (nguyệt chi)';
    } else if (nameVi === 'Khôi Cương') {
      anchorVi = 'An theo Trụ Ngày (nhật trụ)';
    } else if (STEM_ANCHORED_THAN_SAT.has(nameVi)) {
      anchorVi = 'An theo Nhật Chủ (can Ngày)';
      if (nameVi === 'Dương Nhận' && dmStem && YIN_STEMS.has(dmStem)) {
        isYinYangBlade = true;
        classicalNoteVi = `Nhật chủ âm can (${dmStem}): theo Tử Bình Chân Thuyên (Âm can vô Nhận), chi ${item.branchesVi.join(', ') || 'hiện tại'} chỉ mang tính Âm Nhận phụ tham khảo, lực xung sát nhẹ hơn Dương Nhận thuần của dương can.`;
      }
    }

    return { anchorVi, isYinYangBlade, classicalNoteVi };
  });
}

const EXTRA_INTERACTION_LABEL: Readonly<Record<string, string>> = {
  ...BRANCH_INTERACTION_LABEL,
  ...STEM_INTERACTION_LABEL,
  TU_HINH: 'Tự Hình',
  TUONG_HINH: 'Tương Hình',
  BAN_HINH: 'Bán Hình',
  TAM_HINH_DU_BO: 'Tam Hình Đủ Bộ',
  PHUC_NGAM: 'Phục Ngâm',
  PHAN_NGAM: 'Phản Ngâm',
};

const HUNG_INTERACTION_KINDS = new Set([
  'LUC_XUNG',
  'TAM_HINH',
  'TU_HINH',
  'TUONG_HINH',
  'BAN_HINH',
  'TAM_HINH_DU_BO',
  'LUC_HAI',
  'TUONG_PHA',
  'THIEN_CAN_XUNG',
]);

function isValidPillarLabel(val: string | undefined | null): boolean {
  const trimmed = (val ?? '').trim();
  return Boolean(trimmed) && !trimmed.includes('—') && !/chưa rõ|chưa khóa/i.test(trimmed);
}

function resolveActiveDaiVanItem(
  bazi: WebBaziViewModel,
): WebBaziViewModel['daiVanList'][number] | undefined {
  const explicit = bazi.daiVanList.find((dv) => dv.isCurrent === true);
  if (explicit) return explicit;
  const activeIdx = bazi.luuNien?.activeDaiVanIndex;
  if (typeof activeIdx === 'number') {
    return (
      bazi.daiVanList.find((dv) => dv.index === activeIdx) ??
      (activeIdx >= 1 ? bazi.daiVanList[activeIdx - 1] : undefined)
    );
  }
  return undefined;
}

const STELE_PILLAR_HEADER: Readonly<Record<string, string>> = {
  Năm: 'NĂM',
  Tháng: 'THÁNG',
  Ngày: 'NGÀY (NHẬT CHỦ)',
  Giờ: 'GIỜ',
};

export interface BaziMissingPromptProps {
  mode: 'realm5' | 'stacked' | 'bazi-only';
  onOpenCalibration?: () => void;
  onSwitchToLiuyao: () => void;
}

export function BaziMissingPrompt({
  mode,
  onOpenCalibration,
  onSwitchToLiuyao,
}: BaziMissingPromptProps) {
  return (
    <section aria-labelledby="bazi-missing-heading" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div className="vm-card-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="vm-section-index">Tứ Trụ Bát Tự · Cá nhân hóa</span>
          <h2 id="bazi-missing-heading" className="vm-section-title" style={{ marginTop: '0.2rem' }}>
            Khắc ngày giờ sinh để lập chính xác 4 Bia Đá Tứ Trụ cá nhân
          </h2>
          <p className="vm-subtitle">
            Tứ Trụ Tử Bình cần chính xác ngày, tháng, năm và giờ sinh thật của bạn để tính Nhật Chủ,
            Ngũ Hành Dụng Thần và chu kỳ Đại Vận 10 năm.
          </p>
        </div>
      </div>

      {onOpenCalibration && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <button
            type="button"
            className="vm-btn vm-btn-primary"
            style={{ minHeight: '44px' }}
            onClick={() => {
              sacredAudio.playWoodblockTap();
              onOpenCalibration();
            }}
          >
            <span>Khắc ngày giờ sinh</span>
            <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
          </button>

          {mode === 'realm5' && (
            <button
              type="button"
              className="vm-btn"
              style={{ minHeight: '44px' }}
              onClick={onSwitchToLiuyao}
            >
              <Coins size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Quay lại Gieo Quẻ hỏi việc</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export interface BaziFourPillarsSectionProps {
  bazi: WebBaziViewModel;
  temporal?: WebTemporalViewModel;
  isInvariantOnly: boolean;
  showScholarlyXRay: boolean;
  effectiveScoreBps: number;
  scorePct: string;
  strengthRatio: number;
  isBorderlineStrength: boolean;
  shouldReduceMotion: boolean;
}

export function BaziFourPillarsSection({
  bazi,
  temporal,
  isInvariantOnly,
  showScholarlyXRay,
  effectiveScoreBps,
  scorePct,
  strengthRatio,
  isBorderlineStrength,
  shouldReduceMotion,
}: BaziFourPillarsSectionProps) {
  useEffect(() => {
    void ensureClassicalCjkFont();
  }, []);

  const visibleStemInteractions = (bazi.interactions?.stemInteractions ?? []).filter(
    (si) => !isInvariantOnly || !si.positions.includes('hour'),
  );
  const visibleBranchInteractions = (bazi.interactions?.branchInteractions ?? []).filter(
    (bi) => !isInvariantOnly || !bi.positions.includes('hour'),
  );
  const invariantBranchByPos: Record<'year' | 'month' | 'day', string> = {
    year: bazi.pillars[0]?.branchVi ?? '',
    month: bazi.pillars[1]?.branchVi ?? '',
    day: bazi.pillars[2]?.branchVi ?? '',
  };
  const visibleThanSat = (bazi.thanSat ?? []).flatMap((ts) => {
    if (!isInvariantOnly) return [ts];
    const invPositions = ts.pillarPositions.filter(
      (pos): pos is 'year' | 'month' | 'day' => pos !== 'hour',
    );
    if (invPositions.length === 0) return [];
    const invBranches = Array.from(
      new Set(invPositions.map((pos) => invariantBranchByPos[pos]).filter(Boolean)),
    );
    return [{ ...ts, pillarPositions: invPositions, branchesVi: invBranches }];
  });

  const activeDaiVanItem = !isInvariantOnly ? resolveActiveDaiVanItem(bazi) : undefined;
  const activeDaiVanCanChi = !isInvariantOnly
    ? resolveActiveDaiVanCanChi(bazi, activeDaiVanItem)
    : null;
  const guardPillars = isInvariantOnly
    ? bazi.pillars.filter((p) => p.roleVi !== 'Giờ')
    : bazi.pillars;

  const luuNienPhucPhan = bazi.luuNien
    ? detectBaziPhucNgamPhanNgamUi(
        guardPillars,
        bazi.luuNien.pillar.stemVi,
        bazi.luuNien.pillar.branchVi,
        activeDaiVanCanChi,
      )
    : null;
  const lnStemInteractions = (bazi.luuNien?.interactions?.stemInteractions ?? []).filter(
    (si) => !isInvariantOnly || !si.positions.includes('hour'),
  );
  const lnBranchInteractions = (bazi.luuNien?.interactions?.branchInteractions ?? []).filter(
    (bi) => !isInvariantOnly || !bi.positions.includes('hour'),
  );
  const lnSummaryFallbackTags =
    lnStemInteractions.length === 0 && lnBranchInteractions.length === 0
      ? (bazi.luuNien?.interactions?.summaryTags ?? [])
      : [];

  const daiVanNatal =
    !isInvariantOnly && bazi.daiVanList.length > 0
      ? analyzeDaiVanNatalUi(guardPillars, activeDaiVanCanChi)
      : null;

  const thanSatNotes = classifyThanSatAnchorNotesUi(
    visibleThanSat,
    guardPillars,
    bazi.dayMasterStemVi,
  );

  // Tiết Khí / Lập Xuân proximity notice
  const bg = bazi.boundaryGuard;
  const temporalLunarY = temporal?.pillars?.lunarYearPillar?.labelVi?.trim() ?? '';
  const temporalBaziY = temporal?.pillars?.baziYearPillar?.labelVi?.trim() ?? '';
  const yearPillarLabel =
    bazi.pillars[0] && isValidPillarLabel(bazi.pillars[0].stemVi) && isValidPillarLabel(bazi.pillars[0].branchVi)
      ? `${bazi.pillars[0].stemVi.trim()} ${bazi.pillars[0].branchVi.trim()}`
      : '';
  const temporalLapXuanDiff =
    isValidPillarLabel(temporalLunarY) &&
    isValidPillarLabel(temporalBaziY) &&
    temporalLunarY !== temporalBaziY;
  const guardLapXuanDiff = Boolean(
    bg?.isLapXuanDivergent ||
      (isValidPillarLabel(bg?.lunarYearPillarVi) &&
        isValidPillarLabel(bg?.baziYearPillarVi) &&
        bg!.lunarYearPillarVi!.trim() !== bg!.baziYearPillarVi!.trim()),
  );
  const hasLapXuanNotice = guardLapXuanDiff || temporalLapXuanDiff;
  const termGapMin =
    bg?.termGapMin != null
      ? bg.termGapMin
      : temporal?.solarTerm?.minSecondsToTermBoundary != null
        ? Math.round(temporal.solarTerm.minSecondsToTermBoundary / 60)
        : null;
  const hasTermProximityNotice = Boolean(
    bg?.isSolarTermDayAmbiguity ||
      (bg?.termGapMin !== null && bg?.termGapMin !== undefined && bg.termGapMin <= 1440) ||
      temporal?.uncertainty?.isSolarTermDayAmbiguity ||
      (temporal?.solarTerm?.minSecondsToTermBoundary !== undefined &&
        temporal.solarTerm.minSecondsToTermBoundary <= 86_400),
  );
  const showTietKhiNotice = hasLapXuanNotice || hasTermProximityNotice;
  const noticeLunarY =
    (isValidPillarLabel(bg?.lunarYearPillarVi) ? bg?.lunarYearPillarVi : temporalLunarY) || '';
  const noticeBaziY =
    (isValidPillarLabel(bg?.baziYearPillarVi) ? bg?.baziYearPillarVi : temporalBaziY || yearPillarLabel) || '';
  const noticeTermName = bg?.termNameVi || temporal?.solarTerm?.termNameVi || '';
  const noticeNextTermName = bg?.nextTermNameVi || temporal?.solarTerm?.nextTermNameVi || '';

  return (
    <section aria-labelledby="bazi-card-heading">
      <div className="vm-card-header">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 id="bazi-card-heading" className="vm-section-title">
              <span className="vm-section-index" style={{ marginRight: '0.55rem' }}>
                Bát Tự
              </span>
              Tứ Trụ Tử Bình · Nhật Chủ {bazi.dayMasterStemVi} ({bazi.dayMasterElement})
            </h3>
            <TermHelpPopover term="Tứ Trụ Tử Bình · Nhật Chủ">
              Bát Tự quy đổi Năm–Tháng–Ngày–Giờ sinh thành 4 cặp Can Chi (8 chữ). Nhật Chủ là hành của ngày sinh, đại diện cho chính bạn.
            </TermHelpPopover>
          </div>
          <p className="vm-subtitle">
            Đo lường vượng suy nguyên khí bản mệnh, xác định Dụng Thần cân bằng Ngũ Hành và cách ứng dụng vào nhịp sống thường ngày.
          </p>
        </div>
        {isInvariantOnly ? (
          <div className="inline-flex items-center gap-1.5">
            <span className="vm-badge vm-badge-gold">3 trụ theo ngày · chưa khóa giờ</span>
            <TermHelpPopover term="3 trụ theo ngày · chưa khóa giờ">
              Khi chưa rõ giờ sinh, hệ thống tính Năm – Tháng – Ngày tại 12:00 và ẩn Trụ Giờ. Ba trụ này có thể đổi nếu ngày sinh gần ranh giới tiết khí hoặc giờ sinh nằm trong 23:00–23:59.
            </TermHelpPopover>
          </div>
        ) : (
          <span
            className={`vm-badge ${
              bazi.strengthClass === 'THAN_VUONG'
                ? 'vm-badge-vermilion'
                : bazi.strengthClass === 'THAN_NHUOC'
                  ? 'vm-badge-gold'
                  : 'vm-badge-consensus'
            }`}
          >
            {bazi.strengthLabelVi} · {scorePct}%
            {showScholarlyXRay ? ` (${effectiveScoreBps} bps)` : ''}
          </span>
        )}
      </div>

      {isInvariantOnly && (
        <div
          className="vm-callout vm-callout-gold"
          role="status"
          style={{ marginBottom: '0.9rem', fontSize: '0.9rem' }}
        >
          <strong>CHƯA RÕ GIỜ SINH:</strong> Đang hiển thị 3 trụ Năm – Tháng – Ngày tính tại 12:00 và ẩn Trụ Giờ. Năm/Tháng có thể đổi gần ranh giới tiết khí; Trụ Ngày có thể đổi nếu sinh trong 23:00–23:59. Nhập giờ sinh để dùng đúng giờ bạn biết.
        </div>
      )}

      {showTietKhiNotice && (
        <div
          data-testid="bazi-tiet-khi-notice"
          className="vm-callout vm-callout-gold"
          role="note"
          style={{ marginBottom: '0.9rem', fontSize: '0.875rem' }}
        >
          <strong>Lưu ý ranh giới Tiết Khí{hasLapXuanNotice ? ' & Lập Xuân' : ''}:</strong>{' '}
          {hasLapXuanNotice && noticeLunarY && noticeBaziY
            ? `Bát Tự đổi năm theo tiết Lập Xuân (Âm lịch ${noticeLunarY} · Trụ Năm Bát Tự ${noticeBaziY}). `
            : hasLapXuanNotice
              ? 'Ngày sinh nằm quanh giao điểm Lập Xuân nên Trụ Năm Bát Tự có thể khác năm Âm lịch. '
              : ''}
          {hasTermProximityNotice
            ? `Ngày sinh gần hoặc cắt qua mốc chuyển tiết khí${noticeTermName ? ` (${noticeTermName}${noticeNextTermName ? ` → ${noticeNextTermName}` : ''})` : ''}${termGapMin !== null ? ` (cách khoảng ${termGapMin >= 60 ? `${Math.round(termGapMin / 60)} giờ` : `${termGapMin} phút`})` : ''}, nên Trụ Năm/Tháng phụ thuộc thời điểm giao tiết và giờ sinh chính xác.`
            : 'Trụ Năm và Trụ Tháng Bát Tự phân định theo lịch Tiết Khí thay vì ngày mùng 1 Tết Âm lịch.'}
        </div>
      )}

      {/* Strength Bar (GPU scaleX only) — hidden when hour is unconfirmed */}
      {!isInvariantOnly && (
        <BaziStrengthSection
          bazi={bazi}
          effectiveScoreBps={effectiveScoreBps}
          scorePct={scorePct}
          strengthRatio={strengthRatio}
          isBorderlineStrength={isBorderlineStrength}
          shouldReduceMotion={shouldReduceMotion}
        />
      )}

      {/* 4 Pillars Vertical Stele Grid ("Bia Đá Tứ Trụ": 2x2 on < 1024px, 4 cols on >= 1024px — 0px overflow) */}
      <div
        role="region"
        aria-label="Bảng Tứ Trụ Bát Tự"
        tabIndex={0}
        className="vm-bazi-pillars-grid bazi-stele-grid"
      >
        {bazi.pillars.map((p) => {
          const isMaskedHourPillar = isInvariantOnly && p.roleVi === 'Giờ';
          const steleHeader = STELE_PILLAR_HEADER[p.roleVi] ?? p.roleVi.toLocaleUpperCase('vi-VN');

          if (isMaskedHourPillar) {
            return (
              <div
                key={p.roleVi}
                data-testid="bazi-masked-hour-pillar"
                data-stele-pillar={p.roleVi}
                className="bazi-stele-card"
              >
                {/* 1. Top header */}
                <div className="bazi-stele-head" data-stele-stratum="header">
                  <div
                    className="mono"
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      letterSpacing: '0.07em',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    {steleHeader}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', fontWeight: 500 }}>
                    Chưa rõ giờ
                  </div>
                </div>

                {/* 2. Upper stele placeholder (Thiên Can) */}
                <div className="bazi-stele-stratum" data-stele-stratum="upper-stem">
                  <span
                    className="bazi-stele-hanzi"
                    data-stele-hanzi="stem"
                    aria-hidden="true"
                    style={{
                      fontSize: '24px',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--hairline-rule)',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    —
                  </span>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
                    Chưa rõ · Chưa khóa giờ
                  </span>
                </div>

                {/* 3. Hairline divider */}
                <hr
                  className="bazi-stele-divider"
                  data-stele-stratum="divider"
                  aria-hidden="true"
                />

                {/* 4. Lower stele placeholder (Địa Chi) */}
                <div className="bazi-stele-stratum" data-stele-stratum="lower-branch">
                  <span
                    className="bazi-stele-hanzi"
                    data-stele-hanzi="branch"
                    aria-hidden="true"
                    style={{
                      fontSize: '24px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--bg-recessed)',
                      border: '1px solid var(--hairline-rule)',
                      color: 'var(--ink-muted)',
                    }}
                  >
                    —
                  </span>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                    Chờ khóa giờ sinh
                  </span>
                </div>

                {/* 5. Base plinth */}
                <div className="bazi-stele-plinth" data-stele-stratum="plinth">
                  <div style={{ color: 'var(--ink-muted)' }}>
                    Nhập giờ sinh để hiển thị đầy đủ Trụ Giờ
                  </div>
                  {showScholarlyXRay && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      Không vong: —
                    </div>
                  )}
                </div>
              </div>
            );
          }

          const isDayMasterPillar = p.roleVi === 'Ngày';
          const stemMeta = p.stemElement !== '—' ? ELEMENT_VISUAL_META[p.stemElement] : null;
          const branchMeta = p.branchElement !== '—' ? ELEMENT_VISUAL_META[p.branchElement] : null;
          const stemHan = STEM_HANZI[p.stemVi] ?? p.stemVi[0] ?? '';
          const branchHan = BRANCH_HANZI[p.branchVi] ?? p.branchVi[0] ?? '';

          return (
            <div
              key={p.roleVi}
              data-testid={isDayMasterPillar ? 'bazi-day-master-pillar' : `bazi-pillar-${p.roleVi}`}
              data-stele-pillar={p.roleVi}
              className={
                isDayMasterPillar
                  ? 'bazi-stele-card bazi-stele-day-master relative overflow-hidden'
                  : 'bazi-stele-card'
              }
            >
              {isDayMasterPillar && (
                <span
                  aria-hidden="true"
                  data-testid="bazi-day-master-top-cap"
                  className="bazi-stele-day-master-cap pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                />
              )}
              {/* 1. Top header: Pillar role + quiet Thập Thần */}
              <div className="bazi-stele-head" data-stele-stratum="header">
                <div
                  className="mono"
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.07em',
                    color: isDayMasterPillar ? 'var(--astral-gold-ink)' : 'var(--ink-muted)',
                  }}
                >
                  {steleHeader}
                  {isDayMasterPillar && <span className="sr-only"> — TRỤ NGÀY · BẠN</span>}
                </div>
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: isDayMasterPillar ? 600 : 500,
                    color: isDayMasterPillar ? 'var(--vermilion-ink)' : 'var(--ink-secondary)',
                  }}
                >
                  {p.tenGodStemVi}
                </div>
              </div>

              {/* 2. Upper stele: Thiên Can Hanzi (24px) + Vietnamese name + subtle element ring/badge */}
              <div className="bazi-stele-stratum" data-stele-stratum="upper-stem">
                <span
                  className="bazi-stele-hanzi"
                  data-stele-hanzi="stem"
                  aria-hidden="true"
                  style={{
                    fontSize: '24px',
                    background: stemMeta?.softBg ?? 'var(--bg-recessed)',
                    border: `1px solid ${stemMeta?.color ?? 'var(--hairline-rule)'}`,
                    color: stemMeta?.color ?? 'var(--ink-deep)',
                  }}
                >
                  {stemHan}
                </span>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: '0.28rem',
                  }}
                >
                  <span className={`elem-${p.stemElement}`} style={{ fontSize: '0.875rem', fontWeight: 700 }}>
                    {p.stemVi}
                  </span>
                  {p.stemElement !== '—' && (
                    <span
                      className={`elem-pill-${p.stemElement}`}
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        padding: '0.04rem 0.36rem',
                        borderRadius: '999px',
                        lineHeight: 1.3,
                      }}
                    >
                      {p.stemElement}
                    </span>
                  )}
                </div>
              </div>

              {/* 3. Hairline divider separating Thiên Can & Địa Chi */}
              <hr
                className="bazi-stele-divider"
                data-stele-stratum="divider"
                aria-hidden="true"
              />

              {/* 4. Lower stele: Địa Chi Hanzi (24px) + Vietnamese name + subtle element badge */}
              <div className="bazi-stele-stratum" data-stele-stratum="lower-branch">
                <span
                  className="bazi-stele-hanzi"
                  data-stele-hanzi="branch"
                  aria-hidden="true"
                  style={{
                    fontSize: '24px',
                    borderRadius: 'var(--radius-sm)',
                    background: branchMeta?.softBg ?? 'var(--bg-recessed)',
                    border: `1px solid ${branchMeta?.color ?? 'var(--hairline-rule)'}`,
                    color: branchMeta?.color ?? 'var(--ink-deep)',
                  }}
                >
                  {branchHan}
                </span>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    gap: '0.28rem',
                  }}
                >
                  <span className={`elem-${p.branchElement}`} style={{ fontSize: '0.875rem', fontWeight: 700 }}>
                    {p.branchVi}
                  </span>
                  {p.branchElement !== '—' && (
                    <span
                      className={`elem-pill-${p.branchElement}`}
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        padding: '0.04rem 0.36rem',
                        borderRadius: '999px',
                        lineHeight: 1.3,
                      }}
                    >
                      {p.branchElement}
                    </span>
                  )}
                </div>
              </div>

              {/* 5. Base plinth: Tàng Can rows + Trường Sinh / Nạp Âm */}
              <div className="bazi-stele-plinth" data-stele-stratum="plinth">
                {p.hiddenStems.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.18rem',
                      textAlign: 'left',
                    }}
                  >
                    <div
                      className="mono"
                      style={{
                        fontSize: '0.75rem',
                        color: 'var(--ink-muted)',
                        fontWeight: 600,
                        textAlign: 'center',
                      }}
                    >
                      Tàng Can
                    </div>
                    {p.hiddenStems.map((hs) => (
                      <div
                        key={hs.stemVi}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          gap: '0.25rem',
                          minWidth: 0,
                        }}
                      >
                        <span
                          className={`elem-${hs.elementVi}`}
                          style={{ fontWeight: 600, overflowWrap: 'anywhere' }}
                        >
                          {hs.stemVi} ({hs.tenGodVi})
                        </span>
                        <span
                          className="mono"
                          style={{
                            flexShrink: 0,
                            color: isDayMasterPillar ? 'var(--ink-secondary)' : 'var(--ink-muted)',
                          }}
                        >
                          {hs.weightPct}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  style={{
                    borderTop: p.hiddenStems.length > 0 ? '1px dashed var(--hairline-subtle)' : undefined,
                    paddingTop: p.hiddenStems.length > 0 ? '0.35rem' : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.16rem',
                  }}
                >
                  {p.trangSinhVi && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                      Trường Sinh: <strong>{p.trangSinhVi}</strong>
                    </div>
                  )}
                  <div style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                    {p.napAmVi}
                  </div>
                  {isValidPillarLabel(p.tuanKhongVi) && (
                    <div
                      className="mono"
                      style={{
                        fontSize: '0.75rem',
                        color: isDayMasterPillar ? 'var(--ink-secondary)' : 'var(--ink-muted)',
                      }}
                    >
                      Không vong: {p.tuanKhongVi}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Visual Telemetry: Semicircular Strength Gauge + Interactive 5-Elements Sinh/Khắc Pentagon */}
      <div
        style={{
          marginTop: '1rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
          gap: '0.75rem',
        }}
      >
        {!isInvariantOnly && (
          <DayMasterStrengthGaugeSvg
            scoreBps={effectiveScoreBps}
            strengthClass={bazi.strengthClass}
            strengthLabelVi={bazi.strengthLabelVi}
            dayMasterStemVi={bazi.dayMasterStemVi}
            dayMasterElement={bazi.dayMasterElement}
          />
        )}
        <FiveElementsPentagonSvg bazi={bazi} isInvariantOnly={isInvariantOnly} />
      </div>

      {/* Cùng Thông Bảo Giám Điều Hậu */}
      <div
        className="vm-callout vm-callout-gold"
        style={{
          marginTop: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.4rem',
          fontSize: '0.9375rem',
        }}
      >
        <div>
          <span className="inline-flex items-center gap-1.5 mr-1 align-middle">
            <strong>Điều Hậu Dụng Thần (Cùng Thông Bảo Giám):</strong>
            <TermHelpPopover term="Điều Hậu & Dụng Thần">
              Dụng Thần là ngũ hành lá số đang cần nhất để cân bằng (như mùa hè nóng cần Thủy — gọi là Điều Hậu). Hỷ Thần hỗ trợ thêm, còn Kỵ Thần là hành đang dư cần tiết chế.
            </TermHelpPopover>
          </span>{' '}
          {bazi.dieuHauGodsVi.length > 0 && (
            <span className="vm-badge vm-badge-gold" style={{ marginRight: '0.45rem' }}>
              Ưu tiên: {bazi.dieuHauGodsVi.join(' · ')}
            </span>
          )}
          <span>{bazi.dieuHauSummaryVi}</span>
        </div>
        {bazi.climateAuditNoteVi && (
          <div style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
            <strong>Gợi ý theo khí hậu nơi sinh:</strong> {bazi.climateAuditNoteVi}
          </div>
        )}
      </div>

      {/* Phù Ức / Thông Quan / Tổng Hợp Dụng Thần — hidden when hour is unconfirmed */}
      {!isInvariantOnly && (bazi.dungThanSynthesis || bazi.phuUcDungThan) && (
        <div
          className="vm-callout"
          style={{
            marginTop: '0.85rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div className="inline-flex items-center gap-1.5">
              <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
                Dụng Thần &amp; Hỷ Kỵ Thần
              </strong>
              <TermHelpPopover term="Dụng Thần & Hỷ Kỵ Thần">
                Dụng Thần là ngũ hành lá số đang cần nhất để cân bằng (như mùa hè nóng cần Thủy — gọi là Điều Hậu). Hỷ Thần hỗ trợ thêm, còn Kỵ Thần là hành đang dư cần tiết chế.
              </TermHelpPopover>
            </div>
            <span className="vm-badge vm-badge-gold">
              {bazi.dungThanSynthesis
                ? (SYNTHESIS_MODE_LABEL[bazi.dungThanSynthesis.priorityMode] ?? 'Tổng hợp Bát Tự')
                : PHU_UC_METHOD_LABEL[bazi.phuUcDungThan!.method]}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            <span className={`vm-badge elem-pill-${(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.dungThanElementVi}`}>
              Dụng Thần: {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.dungThanElementVi}
            </span>
            <span className={`vm-badge elem-pill-${(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.hyThanElementVi}`}>
              Hỷ Thần: {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.hyThanElementVi}
            </span>
            {bazi.dungThanSynthesis?.nhanThanElementVi && (
              <span className="vm-badge">
                Nhàn Thần: {bazi.dungThanSynthesis.nhanThanElementVi}
              </span>
            )}
            {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.kyThanElementsVi.length > 0 && (
              <span className="vm-badge vm-badge-vermilion">
                Kỵ Thần: {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.kyThanElementsVi.join(', ')}
              </span>
            )}
            {bazi.phuUcDungThan && bazi.phuUcDungThan.thieuHanhElementsVi.length > 0 && (
              <span className="vm-badge">
                Thiếu hành: {bazi.phuUcDungThan.thieuHanhElementsVi.join(', ')}
              </span>
            )}
          </div>

          <p style={{ margin: 0, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
            {bazi.dungThanSynthesis?.benhDuocSummaryVi || bazi.phuUcDungThan?.summaryVi}
          </p>
        </div>
      )}

      {/* Tương tác Can Chi (Hợp – Xung – Hình – Hại – Phá) & Cách Cục Bát Tự */}
      {(bazi.interactions || bazi.strengthBreakdown || bazi.luuNien) && (
        <div
          className="vm-callout"
          style={{
            marginTop: '0.85rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.45rem',
          }}
        >
          {(bazi.interactions || bazi.strengthBreakdown) && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
                  Tương Tác Can Chi &amp; Cách Cục Bát Tự
                </strong>
                {bazi.strengthBreakdown?.monthPhaseVi && (
                  <span className="vm-badge">
                    Nguyệt Lệnh: {bazi.strengthBreakdown.monthPhaseVi}
                    {!isInvariantOnly &&
                    bazi.strengthBreakdown.specialPatternLabelVi &&
                    bazi.strengthBreakdown.specialPattern !== 'NONE'
                      ? ` · ${bazi.strengthBreakdown.specialPatternLabelVi}`
                      : ''}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {visibleStemInteractions.map((si, idx) => (
                  <span key={`si-${idx}`} className="vm-badge">
                    {STEM_INTERACTION_LABEL[si.kind] ?? si.kind}: {si.stemsVi.join('–')}
                    {si.resultElementVi ? ` (${si.resultElementVi})` : ''}
                  </span>
                ))}
                {visibleBranchInteractions.map((bi, idx) => (
                  <span
                    key={`bi-${idx}`}
                    className={`vm-badge ${
                      bi.kind === 'LUC_XUNG' || bi.kind === 'TAM_HINH' || bi.kind === 'LUC_HAI'
                        ? 'vm-badge-vermilion'
                        : 'vm-badge-gold'
                    }`}
                  >
                    {BRANCH_INTERACTION_LABEL[bi.kind] ?? bi.kind}: {bi.branchesVi.join('–')}
                    {bi.resultElementVi ? ` → ${bi.resultElementVi}` : ''}
                  </span>
                ))}
                {visibleStemInteractions.length === 0 && visibleBranchInteractions.length === 0 && (
                  <span className="vm-badge">
                    Cách Cục bình hòa (không xung hình mạnh trong {isInvariantOnly ? '3 trụ theo ngày' : 'nội cục'})
                  </span>
                )}
              </div>
            </>
          )}
          {bazi.luuNien && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                Lưu Niên {bazi.luuNien.targetYear}: <strong>{bazi.luuNien.pillar.labelVi}</strong> (
                {bazi.luuNien.stemTenGod} · {bazi.luuNien.napAmVi} · {bazi.luuNien.truongSinhVi})
                {bazi.luuNguyet && bazi.luuNguyet.length === 12
                  ? ` · Đủ 12 Lưu Nguyệt theo Tiết Khí`
                  : ''}
              </div>
              {(bazi.luuNien.interactions ||
                luuNienPhucPhan?.hasPhucNgam ||
                luuNienPhucPhan?.hasPhanNgam) && (
                <div
                  data-testid="bazi-luunien-interactions"
                  style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}
                >
                  {luuNienPhucPhan?.hasPhucNgam && (
                    <span
                      data-testid="bazi-luunien-phuc-ngam"
                      className="vm-badge vm-badge-vermilion"
                    >
                      Phục Ngâm ({luuNienPhucPhan.phucNgamHits.map((h) => `${h.roleVi} ${h.canChiVi}`).join(', ')})
                    </span>
                  )}
                  {luuNienPhucPhan?.hasPhanNgam && (
                    <span
                      data-testid="bazi-luunien-phan-ngam"
                      className="vm-badge vm-badge-vermilion"
                    >
                      Phản Ngâm ({luuNienPhucPhan.phanNgamHits.map((h) => `${h.roleVi} ${h.canChiVi}`).join(', ')})
                    </span>
                  )}
                  {lnStemInteractions.map((si, idx) => (
                    <span
                      key={`ln-si-${idx}`}
                      className={`vm-badge ${HUNG_INTERACTION_KINDS.has(si.kind) ? 'vm-badge-vermilion' : 'vm-badge-gold'}`}
                    >
                      {EXTRA_INTERACTION_LABEL[si.kind] ?? si.kind}: {si.stemsVi.join('–')}
                      {si.resultElementVi ? ` (${si.resultElementVi})` : ''}
                    </span>
                  ))}
                  {lnBranchInteractions.map((bi, idx) => (
                    <span
                      key={`ln-bi-${idx}`}
                      className={`vm-badge ${HUNG_INTERACTION_KINDS.has(bi.kind) ? 'vm-badge-vermilion' : 'vm-badge-gold'}`}
                    >
                      {EXTRA_INTERACTION_LABEL[bi.kind] ?? bi.kind}: {bi.branchesVi.join('–')}
                      {bi.resultElementVi ? ` → ${bi.resultElementVi}` : ''}
                      {bi.overriddenByLucHop ? ' (Lục Hợp hóa giải một phần)' : ''}
                    </span>
                  ))}
                  {lnSummaryFallbackTags.map((tag, idx) => (
                    <span
                      key={`ln-tag-${idx}`}
                      className={`vm-badge ${HUNG_INTERACTION_KINDS.has(tag) ? 'vm-badge-vermilion' : 'vm-badge-gold'}`}
                    >
                      {EXTRA_INTERACTION_LABEL[tag] ?? tag}
                    </span>
                  ))}
                  {!luuNienPhucPhan?.hasPhucNgam &&
                    !luuNienPhucPhan?.hasPhanNgam &&
                    lnStemInteractions.length === 0 &&
                    lnBranchInteractions.length === 0 &&
                    lnSummaryFallbackTags.length === 0 && (
                      <span className="vm-badge">Tương tác Lưu Niên: bình hòa</span>
                    )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Thai Nguyên, Mệnh Cung & Khởi Đại Vận */}
      {(bazi.taiYuan || (!isInvariantOnly && (bazi.mingGong || bazi.daiVanStartAge > 0 || bazi.daiVanStartDetail))) && (
        <div
          style={{
            marginTop: '0.85rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(170px, 100%), 1fr))',
            gap: '0.6rem',
          }}
        >
          {bazi.taiYuan && (
            <div
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-fine)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.7rem 0.85rem',
              }}
            >
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                Thai Nguyên
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', marginTop: '0.2rem' }}>
                {bazi.taiYuan.labelVi}
              </div>
            </div>
          )}

          {!isInvariantOnly && bazi.mingGong && (
            <div
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-fine)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.7rem 0.85rem',
              }}
            >
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                Mệnh Cung (Tử Bình)
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', marginTop: '0.2rem' }}>
                {bazi.mingGong.labelVi}
              </div>
            </div>
          )}

          {!isInvariantOnly && (
            <div
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-fine)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.7rem 0.85rem',
              }}
            >
              <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                Khởi Đại Vận
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--vermilion-ink)', marginTop: '0.2rem' }}>
                {bazi.daiVanStartDetail?.nominalStartAge ?? bazi.daiVanStartAge} tuổi mụ
              </div>
              {bazi.daiVanStartDetail && (
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)', marginTop: '0.15rem' }}>
                  {bazi.daiVanStartDetail.years} năm {bazi.daiVanStartDetail.months} tháng{' '}
                  {bazi.daiVanStartDetail.days} ngày · từ {bazi.daiVanStartDetail.startSolarIso}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Chu kỳ Đại Vận 10 năm — hidden when hour is unconfirmed */}
      {!isInvariantOnly && bazi.daiVanList.length > 0 && (
        <div style={{ marginTop: '0.95rem' }}>
          <div
            className="mono flex items-center gap-1.5"
            style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.45rem' }}
          >
            <span>Chu kỳ Đại Vận 10 năm</span>
            <TermHelpPopover term="Chu kỳ Đại Vận 10 năm">
              Mỗi thẻ là một chặng 10 năm với bối cảnh năng lượng khác nhau. Gặp Đại Vận mang hành Dụng/Hỷ Thần thường hanh thông hơn.
            </TermHelpPopover>
          </div>
          <div
            role="region"
            aria-label="Chu kỳ Đại Vận Bát Tự"
            tabIndex={0}
            className="vm-timeline-strip"
            style={{ gap: '0.6rem', padding: '0.55rem' }}
          >
            {bazi.daiVanList.map((dv) => {
              const isActive = dv === activeDaiVanItem;
              return (
                <div
                  key={`${dv.startAge}-${dv.labelVi}`}
                  data-active={isActive ? 'true' : 'false'}
                  data-testid={isActive ? 'bazi-active-daivan-card' : undefined}
                  style={{
                    minWidth: '148px',
                    flexShrink: 0,
                    background: isActive ? 'var(--vermilion-soft)' : 'var(--bg-canvas)',
                    border: isActive ? '2px solid var(--vermilion-ink)' : '1px solid var(--border-fine)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.6rem 0.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.2rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.3rem', flexWrap: 'wrap' }}>
                    <div className="mono" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-deep)' }}>
                      {dv.startAge}–{dv.endAge} tuổi
                    </div>
                    {isActive && (
                      <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.6875rem', padding: '0.08rem 0.4rem' }}>
                        Đang hành vận
                      </span>
                    )}
                  </div>
                  {dv.startYear !== undefined && dv.endYear !== undefined && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--astral-gold-ink)' }}>
                      {dv.startYear}–{dv.endYear}
                    </div>
                  )}
                  <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                    {dv.labelVi} · <span style={{ fontWeight: 500, fontSize: '0.8125rem', color: 'var(--ink-secondary)' }}>{dv.tenGodVi}</span>
                  </div>
                  {dv.napAmVi && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                      {dv.napAmVi}
                    </div>
                  )}
                  {isValidPillarLabel(dv.tuanKhongVi) && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      Không vong: {dv.tuanKhongVi}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {daiVanNatal && daiVanNatal.allLabelsVi.length > 0 && (
            <div
              data-testid="bazi-daivan-natal-interactions"
              style={{
                marginTop: '0.55rem',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.4rem',
                alignItems: 'center',
              }}
            >
              <span className="mono" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                Đại Vận ↔ Nguyên Cục ({daiVanNatal.activeDaiVanCanChiVi}):
              </span>
              {daiVanNatal.allLabelsVi.map((label, idx) => (
                <span
                  key={`dv-natal-${idx}`}
                  className={`vm-badge ${
                    /xung|hình|hại|phá|phục ngâm|phản ngâm/i.test(label)
                      ? 'vm-badge-vermilion'
                      : 'vm-badge-gold'
                  }`}
                >
                  {label}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Thần Sát Bát Tự */}
      {visibleThanSat.length > 0 && (
        <div style={{ marginTop: '0.95rem' }}>
          <div className="mono" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.45rem' }}>
            {isInvariantOnly ? 'Thần Sát trong 3 Trụ theo ngày' : 'Thần Sát trong Tứ Trụ'}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
              gap: '0.6rem',
            }}
          >
            {visibleThanSat.map((ts, idx) => {
              const note = thanSatNotes[idx];
              const badgeClass =
                ts.category === 'cat'
                  ? 'vm-badge-consensus'
                  : ts.category === 'hung'
                    ? 'vm-badge-vermilion'
                    : 'vm-badge-gold';
              const pillarText = ts.pillarPositions.map((pos) => PILLAR_POS_LABEL[pos] ?? pos).join(', ');
              return (
                <div
                  key={`${ts.nameVi}-${ts.branchesVi.join('-')}-${idx}`}
                  style={{
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-fine)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.7rem 0.85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <span className={`vm-badge ${badgeClass}`}>{ts.nameVi}</span>
                    <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      Trụ {pillarText} ({ts.branchesVi.join(', ')})
                    </span>
                  </div>
                  {note?.anchorVi && (
                    <div
                      data-testid="bazi-thansat-anchor"
                      className="mono"
                      style={{ fontSize: '0.75rem', color: 'var(--astral-gold-ink)', fontWeight: 600 }}
                    >
                      {note.anchorVi}
                    </div>
                  )}
                  <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                    {ts.meaningVi}
                  </p>
                  {note?.isYinYangBlade && note.classicalNoteVi && (
                    <p
                      data-testid="bazi-yin-duong-nhan-footnote"
                      style={{
                        margin: 0,
                        fontSize: '0.75rem',
                        color: 'var(--vermilion-ink)',
                        lineHeight: 1.45,
                        borderTop: '1px dashed var(--border-fine)',
                        paddingTop: '0.3rem',
                      }}
                    >
                      {note.classicalNoteVi}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
