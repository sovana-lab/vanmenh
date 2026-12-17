/**
 * Pure-TS Classical Lục Hào Diagnostics (Tăng San Bốc Dịch · Bốc Phệ Chính Tông).
 *
 * Tier 2 rule module: strictly zero external imports, zero I/O, 100% deterministic.
 * Computes:
 *  1. Tam Hợp Cục (Thân–Tý–Thìn Thủy, Hợi–Mão–Mùi Mộc, Dần–Ngọ–Tuất Hỏa, Tỵ–Dậu–Sửu Kim)
 *     across full 3-moving, inner/outer 1+3/4+6 + transformed, 2-moving + transformed/Ám Động/static,
 *     and Hư Nhất Đãi Dụng (2 active branches awaiting the 3rd branch).
 *  2. Dụng / Nguyên / Kỵ / Cừu Thần line-level dynamics and classical interactions
 *     (Kỵ động khắc Dụng, Tham Sinh Vong Khắc, Hồi Đầu Sinh/Khắc, Hóa Tiến/Hóa Thoái, Phục Thần).
 *  3. Ứng Kỳ deterministic timing cues (Tuần Không, Nguyệt Phá, Nhập Mộ, Phục Thần,
 *     Tam Hợp Hư Nhất Đãi Dụng, Hóa Tiến/Thoái) framed non-fatalistically.
 */

export interface LiuyaoLineDiagnosticInput {
  readonly lineNumber: number;
  readonly rawValue?: number;
  readonly isYang?: boolean;
  readonly isMoving: boolean;
  readonly isThe?: boolean;
  readonly isUng?: boolean;
  readonly stemVi?: string;
  readonly branchIndex?: number;
  readonly branchVi: string;
  readonly elementVi: string;
  readonly relativeVi: string;
  readonly seasonStrength?: string;
  readonly monthStage4Vi?: string | null;
  readonly dayStage4Vi?: string | null;
  readonly tuanKhongKind?: string;
  readonly isTuanKhong?: boolean;
  readonly nguyetPhaStatus?: string;
  readonly isNguyetPha?: boolean;
  readonly isNhatXung?: boolean;
  readonly isAmDong?: boolean;
  readonly isNhatPha?: boolean;
  readonly isDongTan?: boolean;
  readonly transformedBranchIndex?: number | null;
  readonly transformedBranchVi?: string | null;
  readonly transformedElementVi?: string | null;
  readonly transformedRelativeVi?: string | null;
  readonly transformationTags?: readonly string[];
}

export interface LiuyaoPhucThanDiagnosticInput {
  readonly lineNumber: number;
  readonly missingRelativeVi: string;
  readonly stemIndex?: number;
  readonly branchIndex?: number;
  readonly branchVi: string;
  readonly elementVi: string;
  readonly phiThanBranchVi: string;
  readonly phiThanElementVi?: string;
  readonly phiThanRelativeVi: string;
  readonly phiSinhPhuc: boolean;
  readonly phiKhacPhuc: boolean;
  readonly phucKhacPhi: boolean;
  readonly phiBlocksPhuc: boolean;
  readonly status: 'HUU_DUNG' | 'VO_DUNG';
  readonly reasonsVi: readonly string[];
}

export interface LiuyaoDungThanAnalysisInput {
  readonly focusRelative?: string | null;
  readonly effectiveTargetVi: string;
  readonly dungThanSource: 'HEXAGRAM_LINE' | 'PHUC_THAN' | 'NHAT_NGUYET' | string;
  readonly primaryDungThanLine: number | null;
  readonly dungThanLineNumbers: readonly number[];
  readonly isLuongHien: boolean;
  readonly dungThanElementVi: string;
  readonly nguyenThanElementVi: string;
  readonly kyThanElementVi: string;
  readonly cuuThanElementVi: string;
  readonly dungThanRelativeVi: string;
  readonly nguyenThanRelativeVi: string;
  readonly kyThanRelativeVi: string;
  readonly cuuThanRelativeVi: string;
}

export interface LiuyaoDiagnosticsChartInput {
  readonly lines: readonly LiuyaoLineDiagnosticInput[];
  readonly phucThan?: readonly LiuyaoPhucThanDiagnosticInput[];
  readonly dungThanAnalysis?: LiuyaoDungThanAnalysisInput | null;
  readonly hexagramDiagnostics?: {
    readonly primaryStructuralMode?: string;
    readonly transformedStructuralMode?: string | null;
    readonly isPhanNgam?: boolean;
    readonly isPhucNgam?: boolean;
    readonly isDuHon?: boolean;
    readonly isQuyHon?: boolean;
    readonly summaryTags?: readonly string[];
  } | null;
  readonly monthBranchIndex?: number;
  readonly nguyetPhaBranch?: number;
  readonly nhatThanBranch?: number;
  readonly tuanKhongBranches?: readonly number[];
  readonly primaryHexagram?: {
    readonly houseElementVi?: string;
    readonly nameVi?: string;
  };
}

export type TamHopBureauCode = 'THUY_CUC' | 'MOC_CUC' | 'HOA_CUC' | 'KIM_CUC';

export type TamHopFormationType =
  | 'FULL_THREE_MOVING'
  | 'INNER_OUTER_TRANSFORMED'
  | 'TWO_MOVING_PLUS_TRANSFORMED'
  | 'TWO_MOVING_PLUS_AM_DONG'
  | 'TWO_MOVING_ONE_STATIC'
  | 'HU_NHAT_DAI_DUNG';

export interface TamHopMemberDetail {
  readonly lineNumber: number;
  readonly branchVi: string;
  readonly role: 'MOVING' | 'AM_DONG' | 'TRANSFORMED' | 'STATIC';
}

export interface TamHopBureauMatch {
  readonly code: TamHopBureauCode;
  readonly trioLabelVi: string;
  readonly bureauNameVi: string;
  readonly elementVi: string;
  readonly status: 'COMPLETE' | 'SEMI' | 'PENDING_HU_NHAT';
  readonly formationType: TamHopFormationType;
  readonly labelVi: string;
  readonly members: readonly TamHopMemberDetail[];
  readonly missingBranchVi: string | null;
  readonly staticTriggerBranchVi: string | null;
  readonly summaryVi: string;
}

export interface LiuyaoTamHopCucResult {
  readonly hasTamHop: boolean;
  readonly primary: TamHopBureauMatch | null;
  readonly bureaus: readonly TamHopBureauMatch[];
}

export interface LiuyaoRoleLineSlot {
  readonly lineNumber: number;
  readonly branchVi: string;
  readonly seasonStrength: string;
  readonly stateVi: 'Động' | 'Ám Động' | 'Tĩnh' | 'Phục Thần';
  readonly isMoving: boolean;
  readonly isAmDong: boolean;
  readonly isHidden?: boolean;
  readonly transformedBranchVi?: string | null;
  readonly hoaTienThoai?: 'HOA_TIEN' | 'HOA_THOAI' | null;
  readonly hoiDau?: 'HOI_DAU_SINH' | 'HOI_DAU_KHAC' | null;
  readonly tuanKhongKind?: string;
  readonly nguyetPhaStatus?: string;
}

export interface LiuyaoRoleDynamics {
  readonly role: 'DUNG_THAN' | 'NGUYEN_THAN' | 'KY_THAN' | 'CUU_THAN';
  readonly roleLabelVi: string;
  readonly relativeVi: string;
  readonly elementVi: string;
  readonly source: 'HEXAGRAM_LINE' | 'PHUC_THAN' | 'NHAT_NGUYET' | 'ABSENT';
  readonly lines: readonly LiuyaoRoleLineSlot[];
  readonly summaryVi: string;
}

export type LiuyaoInteractionCode =
  | 'KY_THAN_DONG_KHAC_DUNG'
  | 'THAM_SINH_VONG_KHAC'
  | 'NGUYEN_THAN_DONG_SINH_DUNG'
  | 'CUU_THAN_DONG_TRO_KY'
  | 'DUNG_HOI_DAU_SINH'
  | 'DUNG_HOI_DAU_KHAC'
  | 'DUNG_HOA_TIEN'
  | 'DUNG_HOA_THOAI'
  | 'KY_HOI_DAU_KHAC'
  | 'NGUYEN_HOI_DAU_KHAC'
  | 'PHUC_THAN_HUU_DUNG'
  | 'PHUC_THAN_VO_DUNG'
  | 'TAM_HOP_SINH_DUNG'
  | 'TAM_HOP_KHAC_DUNG'
  | 'TAM_HOP_TY_HOA_DUNG';

export interface LiuyaoClassicalInteraction {
  readonly code: LiuyaoInteractionCode;
  readonly labelVi: string;
  readonly polarity: 'CAT' | 'HUNG' | 'TRUNG';
  readonly detailVi: string;
}

export interface LiuyaoHoaTienThoaiLine {
  readonly lineNumber: number;
  readonly fromBranchVi: string;
  readonly toBranchVi: string;
  readonly relativeVi: string;
}

export interface LiuyaoDungThanDynamicsResult {
  readonly dungThan: LiuyaoRoleDynamics;
  readonly nguyenThan: LiuyaoRoleDynamics;
  readonly kyThan: LiuyaoRoleDynamics;
  readonly cuuThan: LiuyaoRoleDynamics;
  readonly interactions: readonly LiuyaoClassicalInteraction[];
  readonly hoaTienLines: readonly LiuyaoHoaTienThoaiLine[];
  readonly hoaThoaiLines: readonly LiuyaoHoaTienThoaiLine[];
  readonly phucThanSummary: {
    readonly total: number;
    readonly huuDungCount: number;
    readonly voDungCount: number;
    readonly dungThanPhucStatus: 'HUU_DUNG' | 'VO_DUNG' | null;
    readonly relationVi: string | null;
  };
  readonly summaryVi: string;
}

export type UngKyMechanism =
  | 'TUAN_KHONG'
  | 'NGUYET_PHA'
  | 'NHAP_MO'
  | 'PHUC_THAN'
  | 'TAM_HOP_HU_NHAT'
  | 'TAM_HOP_THANH_CUC'
  | 'HOA_TIEN'
  | 'HOA_THOAI'
  | 'TINH_DONG_CO_BAN';

export interface LiuyaoUngKyCue {
  readonly mechanism: UngKyMechanism;
  readonly conditionLabelVi: string;
  readonly triggerBranchesVi: readonly string[];
  readonly explanationVi: string;
  readonly lineNumber: number | null;
}

export interface LiuyaoUngKyResult {
  readonly cues: readonly LiuyaoUngKyCue[];
  readonly keyBranchesVi: readonly string[];
  readonly methodologyNoteVi: string;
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

const BRANCH_TO_INDEX: Readonly<Record<string, number>> = {
  Tý: 0,
  Sửu: 1,
  Dần: 2,
  Mão: 3,
  Thìn: 4,
  Tỵ: 5,
  Ngọ: 6,
  Mùi: 7,
  Thân: 8,
  Dậu: 9,
  Tuất: 10,
  Hợi: 11,
};

const BRANCH_ELEMENT: Readonly<Record<string, string>> = {
  Tý: 'Thủy',
  Sửu: 'Thổ',
  Dần: 'Mộc',
  Mão: 'Mộc',
  Thìn: 'Thổ',
  Tỵ: 'Hỏa',
  Ngọ: 'Hỏa',
  Mùi: 'Thổ',
  Thân: 'Kim',
  Dậu: 'Kim',
  Tuất: 'Thổ',
  Hợi: 'Thủy',
};

const LUC_HOP_PARTNER: Readonly<Record<string, string>> = {
  Tý: 'Sửu',
  Sửu: 'Tý',
  Dần: 'Hợi',
  Hợi: 'Dần',
  Mão: 'Tuất',
  Tuất: 'Mão',
  Thìn: 'Dậu',
  Dậu: 'Thìn',
  Tỵ: 'Thân',
  Thân: 'Tỵ',
  Ngọ: 'Mùi',
  Mùi: 'Ngọ',
};

const ELEMENT_PRODUCES: Readonly<Record<string, string>> = {
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
  Kim: 'Thủy',
  Thủy: 'Mộc',
};

const ELEMENT_CONTROLS: Readonly<Record<string, string>> = {
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
  Kim: 'Mộc',
};

const ELEMENT_PRODUCED_BY: Readonly<Record<string, string>> = {
  Hỏa: 'Mộc',
  Thổ: 'Hỏa',
  Kim: 'Thổ',
  Thủy: 'Kim',
  Mộc: 'Thủy',
};

const ELEMENT_CONTROLLED_BY: Readonly<Record<string, string>> = {
  Thổ: 'Mộc',
  Thủy: 'Thổ',
  Hỏa: 'Thủy',
  Kim: 'Hỏa',
  Mộc: 'Kim',
};

const ELEMENT_GRAVE_BRANCH: Readonly<Record<string, string>> = {
  Thủy: 'Thìn',
  Mộc: 'Mùi',
  Hỏa: 'Tuất',
  Kim: 'Sửu',
  Thổ: 'Thìn',
};

export interface TamHopBureauDef {
  readonly code: TamHopBureauCode;
  readonly branches: readonly [string, string, string];
  readonly trioLabelVi: string;
  readonly bureauNameVi: string;
  readonly elementVi: string;
  readonly peakBranchVi: string;
  readonly graveBranchVi: string;
}

export const TAM_HOP_BUREAUS: readonly TamHopBureauDef[] = [
  {
    code: 'THUY_CUC',
    branches: ['Thân', 'Tý', 'Thìn'],
    trioLabelVi: 'Thân–Tý–Thìn',
    bureauNameVi: 'Thủy Cục',
    elementVi: 'Thủy',
    peakBranchVi: 'Tý',
    graveBranchVi: 'Thìn',
  },
  {
    code: 'MOC_CUC',
    branches: ['Hợi', 'Mão', 'Mùi'],
    trioLabelVi: 'Hợi–Mão–Mùi',
    bureauNameVi: 'Mộc Cục',
    elementVi: 'Mộc',
    peakBranchVi: 'Mão',
    graveBranchVi: 'Mùi',
  },
  {
    code: 'HOA_CUC',
    branches: ['Dần', 'Ngọ', 'Tuất'],
    trioLabelVi: 'Dần–Ngọ–Tuất',
    bureauNameVi: 'Hỏa Cục',
    elementVi: 'Hỏa',
    peakBranchVi: 'Ngọ',
    graveBranchVi: 'Tuất',
  },
  {
    code: 'KIM_CUC',
    branches: ['Tỵ', 'Dậu', 'Sửu'],
    trioLabelVi: 'Tỵ–Dậu–Sửu',
    bureauNameVi: 'Kim Cục',
    elementVi: 'Kim',
    peakBranchVi: 'Dậu',
    graveBranchVi: 'Sửu',
  },
] as const;

/** Canonical Tăng San Bốc Dịch Hóa Tiến Thần (化進神) branch pairs. */
export const HOA_TIEN_PAIRS: Readonly<Record<string, string>> = {
  Hợi: 'Tý',
  Dần: 'Mão',
  Tỵ: 'Ngọ',
  Thân: 'Dậu',
  Sửu: 'Thìn',
  Thìn: 'Mùi',
  Mùi: 'Tuất',
};

/** Canonical Tăng San Bốc Dịch Hóa Thoái Thần (化退神) branch pairs. */
export const HOA_THOAI_PAIRS: Readonly<Record<string, string>> = {
  Tý: 'Hợi',
  Mão: 'Dần',
  Ngọ: 'Tỵ',
  Dậu: 'Thân',
  Thìn: 'Sửu',
  Mùi: 'Thìn',
  Tuất: 'Mùi',
};

const FORMATION_RANK: Readonly<Record<TamHopFormationType, number>> = {
  FULL_THREE_MOVING: 6,
  INNER_OUTER_TRANSFORMED: 5,
  TWO_MOVING_PLUS_TRANSFORMED: 4,
  TWO_MOVING_PLUS_AM_DONG: 3,
  TWO_MOVING_ONE_STATIC: 2,
  HU_NHAT_DAI_DUNG: 1,
};

function clashBranch(branchVi: string): string | null {
  const idx = BRANCH_TO_INDEX[branchVi];
  if (idx === undefined) return null;
  return BRANCHES_VI[(idx + 6) % 12] ?? null;
}

function harmonyBranch(branchVi: string): string | null {
  return LUC_HOP_PARTNER[branchVi] ?? null;
}

function branchFromIndex(idx?: number): string | null {
  if (typeof idx !== 'number' || !Number.isInteger(idx)) return null;
  const norm = ((idx % 12) + 12) % 12;
  return BRANCHES_VI[norm] ?? null;
}

export function classifyHoaTienThoai(
  fromBranchVi: string,
  toBranchVi?: string | null,
  transformationTags?: readonly string[],
): 'HOA_TIEN' | 'HOA_THOAI' | null {
  if (toBranchVi) {
    if (HOA_TIEN_PAIRS[fromBranchVi] === toBranchVi) return 'HOA_TIEN';
    if (HOA_THOAI_PAIRS[fromBranchVi] === toBranchVi) return 'HOA_THOAI';
  }
  if (transformationTags && transformationTags.length > 0) {
    for (const tag of transformationTags) {
      if (/hóa\s*tiến/i.test(tag)) return 'HOA_TIEN';
      if (/hóa\s*thoái/i.test(tag)) return 'HOA_THOAI';
    }
  }
  return null;
}

export function classifyHoiDau(
  lineElementVi: string,
  transformedElementVi?: string | null,
  transformationTags?: readonly string[],
  transformedBranchVi?: string | null,
): 'HOI_DAU_SINH' | 'HOI_DAU_KHAC' | null {
  const tEl = transformedElementVi || (transformedBranchVi ? BRANCH_ELEMENT[transformedBranchVi] : null);
  if (tEl && lineElementVi) {
    if (ELEMENT_PRODUCES[tEl] === lineElementVi) return 'HOI_DAU_SINH';
    if (ELEMENT_CONTROLS[tEl] === lineElementVi) return 'HOI_DAU_KHAC';
  }
  if (transformationTags && transformationTags.length > 0) {
    for (const tag of transformationTags) {
      if (/hồi\s*đầu\s*sinh/i.test(tag)) return 'HOI_DAU_SINH';
      if (/hồi\s*đầu\s*khắc/i.test(tag)) return 'HOI_DAU_KHAC';
    }
  }
  return null;
}

function formatMembersVi(members: readonly TamHopMemberDetail[]): string {
  return members
    .map((m) => {
      const roleTag =
        m.role === 'MOVING'
          ? 'động'
          : m.role === 'AM_DONG'
            ? 'Ám Động'
            : m.role === 'TRANSFORMED'
              ? 'hào biến'
              : 'tĩnh';
      return `Hào ${m.lineNumber} ${m.branchVi} (${roleTag})`;
    })
    .join(' · ');
}

/**
 * Detects all classical Tam Hợp Cục formations (Tăng San Bốc Dịch) across 6 lines.
 */
export function computeTamHopCuc(lines: readonly LiuyaoLineDiagnosticInput[]): LiuyaoTamHopCucResult {
  const sortedLines = [...lines].sort((a, b) => a.lineNumber - b.lineNumber);
  const movingLines = sortedLines.filter((ln) => ln.isMoving);
  const amDongLines = sortedLines.filter((ln) => !ln.isMoving && ln.isAmDong === true);
  const staticLines = sortedLines.filter((ln) => !ln.isMoving && !ln.isAmDong);

  const matches: TamHopBureauMatch[] = [];

  for (const bureau of TAM_HOP_BUREAUS) {
    const trioSet = new Set<string>(bureau.branches);

    // Map each branch of this trio to candidate lines by role
    const movingByBranch = new Map<string, LiuyaoLineDiagnosticInput[]>();
    const amDongByBranch = new Map<string, LiuyaoLineDiagnosticInput[]>();
    const staticByBranch = new Map<string, LiuyaoLineDiagnosticInput[]>();
    const transformedByBranch = new Map<string, LiuyaoLineDiagnosticInput[]>();

    for (const ln of movingLines) {
      if (trioSet.has(ln.branchVi)) {
        const arr = movingByBranch.get(ln.branchVi) ?? [];
        arr.push(ln);
        movingByBranch.set(ln.branchVi, arr);
      }
      if (ln.transformedBranchVi && trioSet.has(ln.transformedBranchVi)) {
        const arr = transformedByBranch.get(ln.transformedBranchVi) ?? [];
        arr.push(ln);
        transformedByBranch.set(ln.transformedBranchVi, arr);
      }
    }
    for (const ln of amDongLines) {
      if (trioSet.has(ln.branchVi)) {
        const arr = amDongByBranch.get(ln.branchVi) ?? [];
        arr.push(ln);
        amDongByBranch.set(ln.branchVi, arr);
      }
    }
    for (const ln of staticLines) {
      if (trioSet.has(ln.branchVi)) {
        const arr = staticByBranch.get(ln.branchVi) ?? [];
        arr.push(ln);
        staticByBranch.set(ln.branchVi, arr);
      }
    }

    const movingBranchesPresent = bureau.branches.filter((b) => movingByBranch.has(b));

    // (a) Full 3-moving bureau: all 3 branches present on 3 distinct moving lines
    if (movingBranchesPresent.length === 3) {
      const members: TamHopMemberDetail[] = bureau.branches.map((b) => ({
        lineNumber: movingByBranch.get(b)![0]!.lineNumber,
        branchVi: b,
        role: 'MOVING',
      }));
      matches.push({
        code: bureau.code,
        trioLabelVi: bureau.trioLabelVi,
        bureauNameVi: bureau.bureauNameVi,
        elementVi: bureau.elementVi,
        status: 'COMPLETE',
        formationType: 'FULL_THREE_MOVING',
        labelVi: 'Tam Hợp Thành Cục (3 hào động)',
        members,
        missingBranchVi: null,
        staticTriggerBranchVi: null,
        summaryVi: `${bureau.trioLabelVi} hội đủ 3 hào động thành ${bureau.bureauNameVi}: ${formatMembersVi(members)}.`,
      });
      continue;
    }

    // (b) & (c) 2 moving lines + transformed / Ám Động / static
    if (movingBranchesPresent.length === 2) {
      const missingBranch = bureau.branches.find((b) => !movingByBranch.has(b))!;
      const mLineA = movingByBranch.get(movingBranchesPresent[0]!)!;
      const mLineB = movingByBranch.get(movingBranchesPresent[1]!)!;

      // Check inner (1+3) or outer (4+6) moving pair + transformed branch
      const transformedHolders = transformedByBranch.get(missingBranch) ?? [];
      if (transformedHolders.length > 0) {
        let pairA = mLineA[0]!;
        let pairB = mLineB[0]!;
        let isInnerOuter = false;

        for (const a of mLineA) {
          for (const b of mLineB) {
            const pairKey = [a.lineNumber, b.lineNumber].sort((x, y) => x - y).join('-');
            if (pairKey === '1-3' || pairKey === '4-6') {
              pairA = a;
              pairB = b;
              isInnerOuter = true;
              break;
            }
          }
          if (isInnerOuter) break;
        }

        // Prefer transformed branch coming directly from one of the two moving lines
        const tHolder =
          transformedHolders.find(
            (ln) => ln.lineNumber === pairA.lineNumber || ln.lineNumber === pairB.lineNumber,
          ) ?? transformedHolders[0]!;

        const members: TamHopMemberDetail[] = [
          { lineNumber: pairA.lineNumber, branchVi: pairA.branchVi, role: 'MOVING' },
          { lineNumber: pairB.lineNumber, branchVi: pairB.branchVi, role: 'MOVING' },
          { lineNumber: tHolder.lineNumber, branchVi: missingBranch, role: 'TRANSFORMED' },
        ];

        const formationType: TamHopFormationType = isInnerOuter
          ? 'INNER_OUTER_TRANSFORMED'
          : 'TWO_MOVING_PLUS_TRANSFORMED';
        const labelVi = isInnerOuter
          ? 'Tam Hợp Thành Cục (Hào 1–3 / 4–6 + Hào biến)'
          : 'Tam Hợp Thành Cục (2 hào động + Hào biến)';

        matches.push({
          code: bureau.code,
          trioLabelVi: bureau.trioLabelVi,
          bureauNameVi: bureau.bureauNameVi,
          elementVi: bureau.elementVi,
          status: 'COMPLETE',
          formationType,
          labelVi,
          members,
          missingBranchVi: null,
          staticTriggerBranchVi: null,
          summaryVi: `${bureau.trioLabelVi} kết thành ${bureau.bureauNameVi} qua hào biến: ${formatMembersVi(members)}.`,
        });
        continue;
      }

      // 2 moving + 1 Ám Động
      const amHolders = amDongByBranch.get(missingBranch) ?? [];
      if (amHolders.length > 0) {
        const members: TamHopMemberDetail[] = [
          { lineNumber: mLineA[0]!.lineNumber, branchVi: mLineA[0]!.branchVi, role: 'MOVING' },
          { lineNumber: mLineB[0]!.lineNumber, branchVi: mLineB[0]!.branchVi, role: 'MOVING' },
          { lineNumber: amHolders[0]!.lineNumber, branchVi: missingBranch, role: 'AM_DONG' },
        ];
        matches.push({
          code: bureau.code,
          trioLabelVi: bureau.trioLabelVi,
          bureauNameVi: bureau.bureauNameVi,
          elementVi: bureau.elementVi,
          status: 'COMPLETE',
          formationType: 'TWO_MOVING_PLUS_AM_DONG',
          labelVi: 'Tam Hợp Thành Cục (2 hào động + 1 Ám Động)',
          members,
          missingBranchVi: null,
          staticTriggerBranchVi: null,
          summaryVi: `${bureau.trioLabelVi} hợp ${bureau.bureauNameVi} nhờ 2 hào động cùng hào Ám Động: ${formatMembersVi(members)}.`,
        });
        continue;
      }

      // 2 moving + 1 static (Semi-bureau)
      const staticHolders = staticByBranch.get(missingBranch) ?? [];
      if (staticHolders.length > 0) {
        const members: TamHopMemberDetail[] = [
          { lineNumber: mLineA[0]!.lineNumber, branchVi: mLineA[0]!.branchVi, role: 'MOVING' },
          { lineNumber: mLineB[0]!.lineNumber, branchVi: mLineB[0]!.branchVi, role: 'MOVING' },
          { lineNumber: staticHolders[0]!.lineNumber, branchVi: missingBranch, role: 'STATIC' },
        ];
        matches.push({
          code: bureau.code,
          trioLabelVi: bureau.trioLabelVi,
          bureauNameVi: bureau.bureauNameVi,
          elementVi: bureau.elementVi,
          status: 'SEMI',
          formationType: 'TWO_MOVING_ONE_STATIC',
          labelVi: 'Bán Tam Hợp (2 hào động + 1 hào tĩnh)',
          members,
          missingBranchVi: null,
          staticTriggerBranchVi: missingBranch,
          summaryVi: `${bureau.trioLabelVi} hình thành Bán ${bureau.bureauNameVi} (${formatMembersVi(members)}); cần kích hoạt hào tĩnh ${missingBranch} để tròn cục.`,
        });
        continue;
      }

      // (d) Hư Nhất Đãi Dụng: 2 moving branches present, 3rd branch missing from hexagram
      const members: TamHopMemberDetail[] = [
        { lineNumber: mLineA[0]!.lineNumber, branchVi: mLineA[0]!.branchVi, role: 'MOVING' },
        { lineNumber: mLineB[0]!.lineNumber, branchVi: mLineB[0]!.branchVi, role: 'MOVING' },
      ];
      matches.push({
        code: bureau.code,
        trioLabelVi: bureau.trioLabelVi,
        bureauNameVi: bureau.bureauNameVi,
        elementVi: bureau.elementVi,
        status: 'PENDING_HU_NHAT',
        formationType: 'HU_NHAT_DAI_DUNG',
        labelVi: 'Hư Nhất Đãi Dụng (chờ chi khuyết nhập cục)',
        members,
        missingBranchVi: missingBranch,
        staticTriggerBranchVi: null,
        summaryVi: `${bureau.trioLabelVi} đã động 2 chi (${formatMembersVi(members)}), khuyết chi ${missingBranch} — chờ ngày/tháng ${missingBranch} điền khuyết thành ${bureau.bureauNameVi}.`,
      });
      continue;
    }

    // (d-alt) 1 moving + 1 Ám Động OR 1 moving whose base + transformed branch form 2 branches of bureau
    if (movingBranchesPresent.length === 1) {
      const mBranch = movingBranchesPresent[0]!;
      const mLine = movingByBranch.get(mBranch)![0]!;

      // Check 1 moving + 1 Ám Động (+ optional 3rd transformed/static)
      const amOther = bureau.branches.find((b) => b !== mBranch && amDongByBranch.has(b));
      if (amOther) {
        const thirdBranch = bureau.branches.find((b) => b !== mBranch && b !== amOther)!;
        const amLine = amDongByBranch.get(amOther)![0]!;
        const tThird = transformedByBranch.get(thirdBranch)?.[0];
        if (tThird) {
          const members: TamHopMemberDetail[] = [
            { lineNumber: mLine.lineNumber, branchVi: mBranch, role: 'MOVING' },
            { lineNumber: amLine.lineNumber, branchVi: amOther, role: 'AM_DONG' },
            { lineNumber: tThird.lineNumber, branchVi: thirdBranch, role: 'TRANSFORMED' },
          ];
          matches.push({
            code: bureau.code,
            trioLabelVi: bureau.trioLabelVi,
            bureauNameVi: bureau.bureauNameVi,
            elementVi: bureau.elementVi,
            status: 'COMPLETE',
            formationType: 'TWO_MOVING_PLUS_TRANSFORMED',
            labelVi: 'Tam Hợp Thành Cục (Động + Ám Động + Hào biến)',
            members,
            missingBranchVi: null,
            staticTriggerBranchVi: null,
            summaryVi: `${bureau.trioLabelVi} kết thành ${bureau.bureauNameVi}: ${formatMembersVi(members)}.`,
          });
        } else {
          const members: TamHopMemberDetail[] = [
            { lineNumber: mLine.lineNumber, branchVi: mBranch, role: 'MOVING' },
            { lineNumber: amLine.lineNumber, branchVi: amOther, role: 'AM_DONG' },
          ];
          matches.push({
            code: bureau.code,
            trioLabelVi: bureau.trioLabelVi,
            bureauNameVi: bureau.bureauNameVi,
            elementVi: bureau.elementVi,
            status: 'PENDING_HU_NHAT',
            formationType: 'HU_NHAT_DAI_DUNG',
            labelVi: 'Hư Nhất Đãi Dụng (Động + Ám Động chờ chi khuyết)',
            members,
            missingBranchVi: thirdBranch,
            staticTriggerBranchVi: null,
            summaryVi: `${bureau.trioLabelVi} đã kích hoạt 2 chi (${formatMembersVi(members)}), khuyết chi ${thirdBranch} — chờ mốc ${thirdBranch} nhập ${bureau.bureauNameVi}.`,
          });
        }
        continue;
      }

      // Check 1 moving line whose own base + transformed branch are 2 distinct branches of bureau
      const selfSemiLine = movingByBranch
        .get(mBranch)!
        .find((ln) => ln.transformedBranchVi && ln.transformedBranchVi !== mBranch && trioSet.has(ln.transformedBranchVi));
      if (selfSemiLine && selfSemiLine.transformedBranchVi) {
        const secondBranch = selfSemiLine.transformedBranchVi;
        const missingBranch = bureau.branches.find((b) => b !== mBranch && b !== secondBranch)!;
        const members: TamHopMemberDetail[] = [
          { lineNumber: selfSemiLine.lineNumber, branchVi: mBranch, role: 'MOVING' },
          { lineNumber: selfSemiLine.lineNumber, branchVi: secondBranch, role: 'TRANSFORMED' },
        ];
        matches.push({
          code: bureau.code,
          trioLabelVi: bureau.trioLabelVi,
          bureauNameVi: bureau.bureauNameVi,
          elementVi: bureau.elementVi,
          status: 'PENDING_HU_NHAT',
          formationType: 'HU_NHAT_DAI_DUNG',
          labelVi: 'Hư Nhất Đãi Dụng (Động hóa bán hợp chờ chi khuyết)',
          members,
          missingBranchVi: missingBranch,
          staticTriggerBranchVi: null,
          summaryVi: `Hào ${selfSemiLine.lineNumber} (${mBranch} hóa ${secondBranch}) mở thế bán hợp ${bureau.trioLabelVi}, chờ chi ${missingBranch} nhập ${bureau.bureauNameVi}.`,
        });
      }
    }
  }

  matches.sort((a, b) => FORMATION_RANK[b.formationType] - FORMATION_RANK[a.formationType]);

  return {
    hasTamHop: matches.length > 0,
    primary: matches[0] ?? null,
    bureaus: matches,
  };
}

function buildRoleLineSlot(ln: LiuyaoLineDiagnosticInput): LiuyaoRoleLineSlot {
  const hoaTienThoai = ln.isMoving
    ? classifyHoaTienThoai(ln.branchVi, ln.transformedBranchVi, ln.transformationTags)
    : null;
  const hoiDau = ln.isMoving
    ? classifyHoiDau(ln.elementVi, ln.transformedElementVi, ln.transformationTags, ln.transformedBranchVi)
    : null;
  const stateVi: LiuyaoRoleLineSlot['stateVi'] = ln.isMoving
    ? 'Động'
    : ln.isAmDong
      ? 'Ám Động'
      : 'Tĩnh';

  return {
    lineNumber: ln.lineNumber,
    branchVi: ln.branchVi,
    seasonStrength: ln.seasonStrength ?? '',
    stateVi,
    isMoving: ln.isMoving,
    isAmDong: Boolean(ln.isAmDong),
    ...(ln.isMoving && ln.transformedBranchVi ? { transformedBranchVi: ln.transformedBranchVi } : {}),
    ...(hoaTienThoai ? { hoaTienThoai } : {}),
    ...(hoiDau ? { hoiDau } : {}),
    ...(ln.tuanKhongKind && ln.tuanKhongKind !== 'NONE' ? { tuanKhongKind: ln.tuanKhongKind } : {}),
    ...(ln.nguyetPhaStatus && ln.nguyetPhaStatus !== 'NONE' ? { nguyetPhaStatus: ln.nguyetPhaStatus } : {}),
  };
}

function formatRoleSummary(
  roleLabelVi: string,
  relativeVi: string,
  elementVi: string,
  source: LiuyaoRoleDynamics['source'],
  slots: readonly LiuyaoRoleLineSlot[],
): string {
  if (slots.length === 0) {
    return source === 'NHAT_NGUYET'
      ? `${roleLabelVi} (${relativeVi}): xét Nhật/Nguyệt.`
      : `${roleLabelVi} (${relativeVi}): không lên quẻ.`;
  }
  const slotText = slots
    .map((s) => `H${s.lineNumber} ${s.branchVi} (${s.seasonStrength ? `${s.seasonStrength}·` : ''}${s.stateVi})`)
    .join(', ');
  return `${relativeVi} (${elementVi}): ${slotText}.`;
}

function isLineEffectiveActive(ln: LiuyaoLineDiagnosticInput): boolean {
  if (!ln.isMoving && !ln.isAmDong) return false;
  if (ln.tuanKhongKind === 'CHAN_KHONG') return false;
  if (ln.nguyetPhaStatus === 'NGUYET_PHA_BROKEN') return false;
  if (ln.isDongTan === true) return false;
  const hoiDau = ln.isMoving
    ? classifyHoiDau(ln.elementVi, ln.transformedElementVi, ln.transformationTags, ln.transformedBranchVi)
    : null;
  if (hoiDau === 'HOI_DAU_KHAC') return false;
  return true;
}

function describePhiPhucRelation(pt: LiuyaoPhucThanDiagnosticInput): string {
  if (pt.phiSinhPhuc) return 'Phi sinh Phục (đắc trợ dẫn xuất)';
  if (pt.phiKhacPhuc && pt.phiBlocksPhuc) return 'Phi khắc & chèn ép Phục (khó dẫn xuất)';
  if (pt.phiKhacPhuc) return 'Phi khắc Phục';
  if (pt.phucKhacPhi) return 'Phục khắc Phi (Xuất Bạo)';
  if (pt.phiBlocksPhuc) return 'Phi Thần che lấp Phục Thần';
  return 'Phi – Phục bình hòa';
}

function classifyBranchPressure(
  srcIdx: number | undefined,
  targetIdx: number | undefined,
  targetElementVi: string | undefined,
): { branchVi: string; verbVi: string } | null {
  const srcBranchVi = branchFromIndex(srcIdx);
  if (!srcBranchVi || srcIdx === undefined || targetIdx === undefined) return null;
  const srcEl = BRANCH_ELEMENT[srcBranchVi];
  const isClash = (srcIdx + 6) % 12 === targetIdx;
  const isControl = Boolean(srcEl && targetElementVi && ELEMENT_CONTROLS[srcEl] === targetElementVi);
  if (!isClash && !isControl) return null;
  const verbVi = isClash && isControl ? 'xung khắc' : isClash ? 'xung phá' : 'khắc chế';
  return { branchVi: srcBranchVi, verbVi };
}

function describeDaySupportVerbs(
  dayIdx: number | undefined,
  targetIdx: number | undefined,
  targetBranchVi: string,
  targetElementVi: string,
): string | null {
  const dayBranchVi = branchFromIndex(dayIdx);
  if (!dayBranchVi || dayIdx === undefined || targetIdx === undefined) return null;
  const dayEl = BRANCH_ELEMENT[dayBranchVi];
  const verbs: string[] = [];
  if (dayIdx === targetIdx) verbs.push('lâm trị');
  if (dayEl && ELEMENT_PRODUCES[dayEl] === targetElementVi) verbs.push('sinh trợ');
  if (LUC_HOP_PARTNER[dayBranchVi] === targetBranchVi) verbs.push('lục hợp');
  return verbs.length > 0 ? verbs.join(' & ') : 'lâm / sinh / hợp';
}

/**
 * Disambiguates Nhật thần vs Nguyệt kiến attribution inside Phục Thần `reasonsVi`
 * so a single array never pairs vague `"Nhật/Nguyệt"` pressure with `"Nhật thần"` support.
 * Pure & idempotent.
 */
export function disambiguatePhucThanReasonsVi(
  pt: LiuyaoPhucThanDiagnosticInput,
  monthBranchIndex?: number,
  nhatThanBranch?: number,
): string[] {
  const monthBranchVi = branchFromIndex(monthBranchIndex);
  const dayBranchVi = branchFromIndex(nhatThanBranch);
  const phucIdx = pt.branchIndex ?? BRANCH_TO_INDEX[pt.branchVi];
  const phucEl = pt.elementVi || BRANCH_ELEMENT[pt.branchVi] || '';
  const phiIdx = BRANCH_TO_INDEX[pt.phiThanBranchVi];
  const phiEl = pt.phiThanElementVi ?? BRANCH_ELEMENT[pt.phiThanBranchVi];

  return pt.reasonsVi.map((reason) => {
    if (reason === 'Phục đắc Nhật thần lâm / sinh / hợp' && dayBranchVi) {
      const verb = describeDaySupportVerbs(nhatThanBranch, phucIdx, pt.branchVi, phucEl);
      return `Phục đắc Nhật thần (${dayBranchVi}) ${verb ?? 'lâm / sinh / hợp'}`;
    }

    if (reason === 'Phục đắc Nguyệt kiến sinh phù / vượng tướng' && monthBranchVi) {
      return `Phục đắc Nguyệt kiến (${monthBranchVi}) sinh phù / vượng tướng`;
    }

    if (reason === 'Phục bị Nhật/Nguyệt xung khắc suy tổn') {
      const dayHit = classifyBranchPressure(nhatThanBranch, phucIdx, phucEl);
      const monthHit = classifyBranchPressure(monthBranchIndex, phucIdx, phucEl);
      if (dayHit && monthHit) {
        return `Phục bị Nhật thần (${dayHit.branchVi}) và Nguyệt kiến (${monthHit.branchVi}) xung khắc suy tổn`;
      }
      if (monthHit) {
        return `Phục bị Nguyệt kiến (${monthHit.branchVi}) ${monthHit.verbVi} suy tổn`;
      }
      if (dayHit) {
        return `Phục bị Nhật thần (${dayHit.branchVi}) ${dayHit.verbVi} suy tổn`;
      }
      return reason;
    }

    if (reason === 'Phi Thần bị Nhật/Nguyệt xung khắc mở đường') {
      const dayHit = classifyBranchPressure(nhatThanBranch, phiIdx, phiEl);
      const monthHit = classifyBranchPressure(monthBranchIndex, phiIdx, phiEl);
      if (dayHit && monthHit) {
        return `Phi Thần (${pt.phiThanBranchVi}) bị Nhật thần (${dayHit.branchVi}) và Nguyệt kiến (${monthHit.branchVi}) xung khắc mở đường`;
      }
      if (monthHit) {
        return `Phi Thần (${pt.phiThanBranchVi}) bị Nguyệt kiến (${monthHit.branchVi}) ${monthHit.verbVi} mở đường`;
      }
      if (dayHit) {
        return `Phi Thần (${pt.phiThanBranchVi}) bị Nhật thần (${dayHit.branchVi}) ${dayHit.verbVi} mở đường`;
      }
      return reason;
    }

    return reason;
  });
}

function resolveFallbackAnalysis(liuyao: LiuyaoDiagnosticsChartInput): LiuyaoDungThanAnalysisInput {
  const theLine = liuyao.lines.find((ln) => ln.isThe) ?? liuyao.lines[0];
  const dtEl = theLine?.elementVi || 'Thổ';
  const dtRel = theLine?.relativeVi || 'Thế';
  const ngEl = ELEMENT_PRODUCED_BY[dtEl] ?? 'Hỏa';
  const kyEl = ELEMENT_CONTROLLED_BY[dtEl] ?? 'Mộc';
  const cuuEl = ELEMENT_CONTROLS[ngEl] ?? 'Thủy';
  const relByEl = (el: string, fallback: string) =>
    liuyao.lines.find((ln) => ln.elementVi === el)?.relativeVi ?? fallback;

  return {
    focusRelative: null,
    effectiveTargetVi: 'Thế',
    dungThanSource: theLine ? 'HEXAGRAM_LINE' : 'NHAT_NGUYET',
    primaryDungThanLine: theLine?.lineNumber ?? null,
    dungThanLineNumbers: theLine ? [theLine.lineNumber] : [],
    isLuongHien: false,
    dungThanElementVi: dtEl,
    nguyenThanElementVi: ngEl,
    kyThanElementVi: kyEl,
    cuuThanElementVi: cuuEl,
    dungThanRelativeVi: dtRel,
    nguyenThanRelativeVi: relByEl(ngEl, 'Nguyên Thần'),
    kyThanRelativeVi: relByEl(kyEl, 'Kỵ Thần'),
    cuuThanRelativeVi: relByEl(cuuEl, 'Cừu Thần'),
  };
}

/**
 * Computes line-level Dụng/Nguyên/Kỵ/Cừu Thần positions, strengths, and classical interactions.
 */
export function computeDungThanDynamics(
  liuyao: LiuyaoDiagnosticsChartInput,
  tamHop?: LiuyaoTamHopCucResult,
): LiuyaoDungThanDynamicsResult {
  const dta = liuyao.dungThanAnalysis ?? resolveFallbackAnalysis(liuyao);
  const lines = [...liuyao.lines].sort((a, b) => a.lineNumber - b.lineNumber);
  const lineByNum = new Map(lines.map((ln) => [ln.lineNumber, ln]));
  const phucList = liuyao.phucThan ?? [];
  for (const pt of phucList) {
    if (Array.isArray(pt.reasonsVi) && !Object.isFrozen(pt.reasonsVi)) {
      const refined = disambiguatePhucThanReasonsVi(
        pt,
        liuyao.monthBranchIndex,
        liuyao.nhatThanBranch,
      );
      const changed =
        refined.length !== pt.reasonsVi.length ||
        refined.some((r, idx) => r !== pt.reasonsVi[idx]);
      if (changed) {
        (pt.reasonsVi as string[]).splice(0, pt.reasonsVi.length, ...refined);
      }
    }
  }
  const effectiveTamHop = tamHop ?? computeTamHopCuc(lines);

  const buildRole = (
    role: LiuyaoRoleDynamics['role'],
    roleLabelVi: string,
    relativeVi: string,
    elementVi: string,
    explicitLineNums?: readonly number[],
    explicitSource?: string,
  ): { dynamics: LiuyaoRoleDynamics; rawLines: LiuyaoLineDiagnosticInput[]; hidden?: LiuyaoPhucThanDiagnosticInput } => {
    let matchedRaw: LiuyaoLineDiagnosticInput[] = [];
    if (explicitLineNums && explicitLineNums.length > 0) {
      matchedRaw = explicitLineNums
        .map((n) => lineByNum.get(n))
        .filter((ln): ln is LiuyaoLineDiagnosticInput => Boolean(ln));
    } else if (explicitSource !== 'PHUC_THAN' && explicitSource !== 'NHAT_NGUYET') {
      matchedRaw = lines.filter((ln) => ln.relativeVi === relativeVi);
    }

    if (matchedRaw.length > 0) {
      const slots = matchedRaw.map(buildRoleLineSlot);
      return {
        dynamics: {
          role,
          roleLabelVi,
          relativeVi,
          elementVi,
          source: 'HEXAGRAM_LINE',
          lines: slots,
          summaryVi: formatRoleSummary(roleLabelVi, relativeVi, elementVi, 'HEXAGRAM_LINE', slots),
        },
        rawLines: matchedRaw,
      };
    }

    const hiddenMatch =
      phucList.find((pt) => pt.missingRelativeVi === relativeVi) ??
      (role === 'DUNG_THAN' && typeof dta.primaryDungThanLine === 'number'
        ? phucList.find((pt) => pt.lineNumber === dta.primaryDungThanLine)
        : undefined);

    if (hiddenMatch) {
      const hiddenSlot: LiuyaoRoleLineSlot = {
        lineNumber: hiddenMatch.lineNumber,
        branchVi: hiddenMatch.branchVi,
        seasonStrength: hiddenMatch.status === 'HUU_DUNG' ? 'Hữu Dụng' : 'Vô Dụng',
        stateVi: 'Phục Thần',
        isMoving: false,
        isAmDong: false,
        isHidden: true,
      };
      return {
        dynamics: {
          role,
          roleLabelVi,
          relativeVi,
          elementVi,
          source: 'PHUC_THAN',
          lines: [hiddenSlot],
          summaryVi: `${relativeVi} (${hiddenMatch.branchVi}) ẩn dưới H${hiddenMatch.lineNumber} (${hiddenMatch.phiThanBranchVi}) — ${hiddenMatch.status === 'HUU_DUNG' ? 'Hữu Dụng' : 'Vô Dụng'}.`,
        },
        rawLines: [],
        hidden: hiddenMatch,
      };
    }

    const src: LiuyaoRoleDynamics['source'] =
      explicitSource === 'NHAT_NGUYET' ? 'NHAT_NGUYET' : 'ABSENT';
    return {
      dynamics: {
        role,
        roleLabelVi,
        relativeVi,
        elementVi,
        source: src,
        lines: [],
        summaryVi: formatRoleSummary(roleLabelVi, relativeVi, elementVi, src, []),
      },
      rawLines: [],
    };
  };

  const dungRes = buildRole(
    'DUNG_THAN',
    'Dụng Thần',
    dta.dungThanRelativeVi,
    dta.dungThanElementVi,
    dta.dungThanSource === 'HEXAGRAM_LINE' ? dta.dungThanLineNumbers : undefined,
    dta.dungThanSource,
  );
  const nguyenRes = buildRole(
    'NGUYEN_THAN',
    'Nguyên Thần',
    dta.nguyenThanRelativeVi,
    dta.nguyenThanElementVi,
  );
  const kyRes = buildRole('KY_THAN', 'Kỵ Thần', dta.kyThanRelativeVi, dta.kyThanElementVi);
  const cuuRes = buildRole('CUU_THAN', 'Cừu Thần', dta.cuuThanRelativeVi, dta.cuuThanElementVi);

  const interactions: LiuyaoClassicalInteraction[] = [];
  const hoaTienLines: LiuyaoHoaTienThoaiLine[] = [];
  const hoaThoaiLines: LiuyaoHoaTienThoaiLine[] = [];

  for (const ln of lines) {
    if (!ln.isMoving || !ln.transformedBranchVi) continue;
    const cls = classifyHoaTienThoai(ln.branchVi, ln.transformedBranchVi, ln.transformationTags);
    if (cls === 'HOA_TIEN') {
      hoaTienLines.push({
        lineNumber: ln.lineNumber,
        fromBranchVi: ln.branchVi,
        toBranchVi: ln.transformedBranchVi,
        relativeVi: ln.relativeVi,
      });
    } else if (cls === 'HOA_THOAI') {
      hoaThoaiLines.push({
        lineNumber: ln.lineNumber,
        fromBranchVi: ln.branchVi,
        toBranchVi: ln.transformedBranchVi,
        relativeVi: ln.relativeVi,
      });
    }
  }

  // 1. Kỵ Thần vs Nguyên Thần interactions (Tham Sinh Vong Khắc vs Kỵ động khắc Dụng)
  const kyMovingLines = kyRes.rawLines.filter((ln) => ln.isMoving || ln.isAmDong);
  const kyEffectiveLines = kyMovingLines.filter(isLineEffectiveActive);
  const nguyenMovingLines = nguyenRes.rawLines.filter((ln) => ln.isMoving || ln.isAmDong);
  const nguyenEffectiveLines = nguyenMovingLines.filter(isLineEffectiveActive);
  const cuuEffectiveLines = cuuRes.rawLines.filter(isLineEffectiveActive);

  if (kyMovingLines.length > 0 && nguyenEffectiveLines.length > 0) {
    const kyNums = kyMovingLines.map((l) => `H${l.lineNumber} ${l.branchVi}`).join(', ');
    const ngNums = nguyenEffectiveLines.map((l) => `H${l.lineNumber} ${l.branchVi}`).join(', ');
    interactions.push({
      code: 'THAM_SINH_VONG_KHAC',
      labelVi: 'Nguyên Thần động cứu (Tham Sinh Vong Khắc)',
      polarity: 'CAT',
      detailVi: `Kỵ (${kyNums}) và Nguyên (${ngNums}) đồng động, hóa khắc thành liên hoàn sinh Dụng.`,
    });
  } else if (kyEffectiveLines.length > 0) {
    const kyNums = kyEffectiveLines.map((l) => `H${l.lineNumber} ${l.branchVi}`).join(', ');
    interactions.push({
      code: 'KY_THAN_DONG_KHAC_DUNG',
      labelVi: 'Kỵ Thần động khắc Dụng Thần',
      polarity: 'HUNG',
      detailVi: `Kỵ Thần ${dta.kyThanRelativeVi} (${kyNums}) trực tiếp khắc Dụng Thần ${dta.dungThanRelativeVi}.`,
    });
  } else if (nguyenEffectiveLines.length > 0) {
    const ngNums = nguyenEffectiveLines.map((l) => `H${l.lineNumber} ${l.branchVi}`).join(', ');
    interactions.push({
      code: 'NGUYEN_THAN_DONG_SINH_DUNG',
      labelVi: 'Nguyên Thần động sinh Dụng Thần',
      polarity: 'CAT',
      detailVi: `Nguyên Thần ${dta.nguyenThanRelativeVi} (${ngNums}) sinh trợ Dụng Thần ${dta.dungThanRelativeVi}.`,
    });
  }

  // Kỵ Thần Hồi Đầu Khắc (self-neutralizing obstacle)
  for (const ln of kyMovingLines) {
    if (
      ln.isMoving &&
      classifyHoiDau(ln.elementVi, ln.transformedElementVi, ln.transformationTags, ln.transformedBranchVi) ===
        'HOI_DAU_KHAC'
    ) {
      interactions.push({
        code: 'KY_HOI_DAU_KHAC',
        labelVi: 'Kỵ Thần hóa Hồi Đầu Khắc',
        polarity: 'CAT',
        detailVi: `Kỵ H${ln.lineNumber} (${ln.branchVi}→${ln.transformedBranchVi ?? ''}) tự gặp Hồi Đầu Khắc, lực cản giảm.`,
      });
    }
  }

  // Nguyên Thần Hồi Đầu Khắc
  for (const ln of nguyenMovingLines) {
    if (
      ln.isMoving &&
      classifyHoiDau(ln.elementVi, ln.transformedElementVi, ln.transformationTags, ln.transformedBranchVi) ===
        'HOI_DAU_KHAC'
    ) {
      interactions.push({
        code: 'NGUYEN_HOI_DAU_KHAC',
        labelVi: 'Nguyên Thần hóa Hồi Đầu Khắc',
        polarity: 'HUNG',
        detailVi: `Nguyên H${ln.lineNumber} (${ln.branchVi}→${ln.transformedBranchVi ?? ''}) gặp Hồi Đầu Khắc, trợ lực suy.`,
      });
    }
  }

  // Cừu Thần moving supporting Kỵ / controlling Nguyên
  if (cuuEffectiveLines.length > 0) {
    const cuuNums = cuuEffectiveLines.map((l) => `H${l.lineNumber} ${l.branchVi}`).join(', ');
    interactions.push({
      code: 'CUU_THAN_DONG_TRO_KY',
      labelVi: 'Cừu Thần phát động (khắc Nguyên · trợ Kỵ)',
      polarity: 'HUNG',
      detailVi: `Cừu Thần ${dta.cuuThanRelativeVi} (${cuuNums}) khắc Nguyên Thần và tiếp lực cho Kỵ Thần.`,
    });
  }

  // 2. Dụng Thần Hồi Đầu Sinh / Hồi Đầu Khắc & Hóa Tiến / Hóa Thoái
  for (const slot of dungRes.dynamics.lines) {
    if (slot.hoiDau === 'HOI_DAU_SINH') {
      interactions.push({
        code: 'DUNG_HOI_DAU_SINH',
        labelVi: 'Dụng Thần hóa Hồi Đầu Sinh',
        polarity: 'CAT',
        detailVi: `Dụng H${slot.lineNumber} (${slot.branchVi}→${slot.transformedBranchVi ?? ''}) được hào biến sinh trợ.`,
      });
    } else if (slot.hoiDau === 'HOI_DAU_KHAC') {
      interactions.push({
        code: 'DUNG_HOI_DAU_KHAC',
        labelVi: 'Dụng Thần hóa Hồi Đầu Khắc',
        polarity: 'HUNG',
        detailVi: `Dụng H${slot.lineNumber} (${slot.branchVi}→${slot.transformedBranchVi ?? ''}) gặp Hồi Đầu Khắc, cần phòng phản lực.`,
      });
    }
    if (slot.hoaTienThoai === 'HOA_TIEN') {
      interactions.push({
        code: 'DUNG_HOA_TIEN',
        labelVi: 'Dụng Thần Hóa Tiến Thần',
        polarity: 'CAT',
        detailVi: `Dụng H${slot.lineNumber} (${slot.branchVi}→${slot.transformedBranchVi ?? ''}) Hóa Tiến Thần, thế tiến tăng dần.`,
      });
    } else if (slot.hoaTienThoai === 'HOA_THOAI') {
      interactions.push({
        code: 'DUNG_HOA_THOAI',
        labelVi: 'Dụng Thần Hóa Thoái Thần',
        polarity: 'HUNG',
        detailVi: `Dụng H${slot.lineNumber} (${slot.branchVi}→${slot.transformedBranchVi ?? ''}) Hóa Thoái Thần, đà tiến thu hẹp.`,
      });
    }
  }

  // 3. Phục Thần Hữu Dụng vs Vô Dụng (focus on Dụng Thần Phục Thần first)
  const huuDungCount = phucList.filter((pt) => pt.status === 'HUU_DUNG').length;
  const voDungCount = phucList.filter((pt) => pt.status === 'VO_DUNG').length;
  const dungPhuc = dungRes.hidden ?? null;
  const dungPhucRelation = dungPhuc ? describePhiPhucRelation(dungPhuc) : null;

  if (dungPhuc) {
    const isUseful = dungPhuc.status === 'HUU_DUNG';
    interactions.push({
      code: isUseful ? 'PHUC_THAN_HUU_DUNG' : 'PHUC_THAN_VO_DUNG',
      labelVi: isUseful ? 'Phục Thần Hữu Dụng' : 'Phục Thần Vô Dụng',
      polarity: isUseful ? 'CAT' : 'HUNG',
      detailVi: `${dungPhuc.missingRelativeVi} (${dungPhuc.branchVi}) dưới H${dungPhuc.lineNumber} (${dungPhuc.phiThanBranchVi}): ${dungPhucRelation}.`,
    });
  }

  // 4. Tam Hợp Cục relationship with Dụng Thần
  const primaryBureau = effectiveTamHop.primary;
  if (primaryBureau && (primaryBureau.status === 'COMPLETE' || primaryBureau.status === 'SEMI')) {
    if (ELEMENT_PRODUCES[primaryBureau.elementVi] === dta.dungThanElementVi) {
      interactions.push({
        code: 'TAM_HOP_SINH_DUNG',
        labelVi: `Tam Hợp ${primaryBureau.bureauNameVi} sinh Dụng Thần`,
        polarity: 'CAT',
        detailVi: `${primaryBureau.trioLabelVi} (${primaryBureau.bureauNameVi}) sinh Dụng Thần ${dta.dungThanRelativeVi} (${dta.dungThanElementVi}).`,
      });
    } else if (ELEMENT_CONTROLS[primaryBureau.elementVi] === dta.dungThanElementVi) {
      interactions.push({
        code: 'TAM_HOP_KHAC_DUNG',
        labelVi: `Tam Hợp ${primaryBureau.bureauNameVi} khắc Dụng Thần`,
        polarity: 'HUNG',
        detailVi: `${primaryBureau.trioLabelVi} (${primaryBureau.bureauNameVi}) khắc Dụng Thần ${dta.dungThanRelativeVi} (${dta.dungThanElementVi}).`,
      });
    } else if (primaryBureau.elementVi === dta.dungThanElementVi) {
      interactions.push({
        code: 'TAM_HOP_TY_HOA_DUNG',
        labelVi: `Tam Hợp ${primaryBureau.bureauNameVi} trợ Dụng Thần`,
        polarity: 'CAT',
        detailVi: `${primaryBureau.trioLabelVi} (${primaryBureau.bureauNameVi}) tỷ hòa trợ Dụng Thần ${dta.dungThanRelativeVi}.`,
      });
    }
  }

  const summaryVi =
    interactions.length > 0
      ? `${dungRes.dynamics.summaryVi} ${interactions.slice(0, 2).map((i) => i.labelVi).join(' · ')}.`
      : dungRes.dynamics.summaryVi;

  return {
    dungThan: dungRes.dynamics,
    nguyenThan: nguyenRes.dynamics,
    kyThan: kyRes.dynamics,
    cuuThan: cuuRes.dynamics,
    interactions,
    hoaTienLines,
    hoaThoaiLines,
    phucThanSummary: {
      total: phucList.length,
      huuDungCount,
      voDungCount,
      dungThanPhucStatus: dungPhuc ? dungPhuc.status : null,
      relationVi: dungPhucRelation,
    },
    summaryVi,
  };
}

const UNG_KY_METHODOLOGY_NOTE_VI =
  'Ứng Kỳ tham chiếu nhịp thời gian theo cơ chế quẻ, tùy điều kiện thực tế — không mang tính định mệnh.';

/**
 * Synthesizes grounded, non-fatalistic, condition-labeled Vietnamese Ứng Kỳ timing cues.
 */
export function synthesizeUngKy(
  liuyao: LiuyaoDiagnosticsChartInput,
  tamHop?: LiuyaoTamHopCucResult,
): LiuyaoUngKyResult {
  const dta = liuyao.dungThanAnalysis ?? resolveFallbackAnalysis(liuyao);
  const lines = [...liuyao.lines].sort((a, b) => a.lineNumber - b.lineNumber);
  const phucList = liuyao.phucThan ?? [];
  const effectiveTamHop = tamHop ?? computeTamHopCuc(lines);

  const dungLineSet = new Set<number>(dta.dungThanLineNumbers);
  if (typeof dta.primaryDungThanLine === 'number') {
    dungLineSet.add(dta.primaryDungThanLine);
  }

  // Prioritize lines: Dụng Thần > Thế > Moving/Ám Động > Remaining
  const priorityScore = (ln: LiuyaoLineDiagnosticInput): number => {
    let score = 0;
    if (dungLineSet.has(ln.lineNumber)) score += 100;
    if (ln.isThe) score += 40;
    if (ln.isMoving) score += 25;
    if (ln.isAmDong) score += 15;
    return score;
  };
  const prioritizedLines = [...lines].sort(
    (a, b) => priorityScore(b) - priorityScore(a) || a.lineNumber - b.lineNumber,
  );

  const cues: LiuyaoUngKyCue[] = [];
  const seenKeys = new Set<string>();

  const pushCue = (cue: LiuyaoUngKyCue) => {
    const key = `${cue.mechanism}:${cue.lineNumber ?? 'all'}:${cue.triggerBranchesVi.join(',')}`;
    if (seenKeys.has(key) || cues.length >= 4) return;
    seenKeys.add(key);
    cues.push(cue);
  };

  // 1. Tam Hợp Cục timing cues (Hư Nhất Đãi Dụng / Semi / Complete)
  for (const bureau of effectiveTamHop.bureaus) {
    const bureauDef = TAM_HOP_BUREAUS.find((b) => b.code === bureau.code);
    if (bureau.formationType === 'HU_NHAT_DAI_DUNG' && bureau.missingBranchVi) {
      pushCue({
        mechanism: 'TAM_HOP_HU_NHAT',
        conditionLabelVi: `Hư Nhất Đãi Dụng — chờ chi ${bureau.missingBranchVi} nhập ${bureau.bureauNameVi}`,
        triggerBranchesVi: [bureau.missingBranchVi],
        explanationVi: `${bureau.trioLabelVi} đã kích hoạt 2 chi; tròn ${bureau.bureauNameVi} khi gặp chi ${bureau.missingBranchVi}.`,
        lineNumber: null,
      });
    } else if (bureau.formationType === 'TWO_MOVING_ONE_STATIC' && bureau.staticTriggerBranchVi) {
      const clashStatic = clashBranch(bureau.staticTriggerBranchVi);
      const triggers = clashStatic
        ? [bureau.staticTriggerBranchVi, clashStatic]
        : [bureau.staticTriggerBranchVi];
      pushCue({
        mechanism: 'TAM_HOP_HU_NHAT',
        conditionLabelVi: `Bán Tam Hợp — kích hoạt chi ${bureau.staticTriggerBranchVi}`,
        triggerBranchesVi: triggers,
        explanationVi: `Hào tĩnh ${bureau.staticTriggerBranchVi} giữ chân thứ 3; mở ${bureau.bureauNameVi} khi gặp chi ${triggers.join('/')}.`,
        lineNumber: null,
      });
    } else if (bureau.status === 'COMPLETE' && bureauDef) {
      const triggers = [bureauDef.peakBranchVi, bureauDef.graveBranchVi];
      pushCue({
        mechanism: 'TAM_HOP_THANH_CUC',
        conditionLabelVi: `Tam Hợp Thành Cục (${bureau.trioLabelVi} · ${bureau.bureauNameVi})`,
        triggerBranchesVi: triggers,
        explanationVi: `Hội đủ ${bureau.bureauNameVi}; đối chiếu nhịp rõ việc tại chi vượng ${bureauDef.peakBranchVi} hoặc chi khố ${bureauDef.graveBranchVi}.`,
        lineNumber: null,
      });
    }
  }

  // 2. Phục Thần cues (prioritize Dụng Thần hidden spirit)
  const orderedPhuc = [...phucList].sort((a, b) => {
    const aIsDung = a.missingRelativeVi === dta.dungThanRelativeVi ? 1 : 0;
    const bIsDung = b.missingRelativeVi === dta.dungThanRelativeVi ? 1 : 0;
    return bIsDung - aIsDung || a.lineNumber - b.lineNumber;
  });
  for (const pt of orderedPhuc) {
    if (pt.missingRelativeVi !== dta.dungThanRelativeVi && dta.dungThanSource !== 'PHUC_THAN') {
      continue;
    }
    const clashPhi = clashBranch(pt.phiThanBranchVi);
    const triggers = [pt.branchVi, ...(clashPhi && clashPhi !== pt.branchVi ? [clashPhi] : [])];
    const statusLabel = pt.status === 'HUU_DUNG' ? 'Hữu Dụng' : 'Vô Dụng';
    pushCue({
      mechanism: 'PHUC_THAN',
      conditionLabelVi: `Phục Thần (${statusLabel}) — Trị Nhật ${pt.branchVi}${clashPhi ? ` / Xung Phi ${clashPhi}` : ''}`,
      triggerBranchesVi: triggers,
      explanationVi: `${pt.missingRelativeVi} (${pt.branchVi}) ẩn dưới H${pt.lineNumber} (${pt.phiThanBranchVi}); dẫn xuất khi gặp ${pt.branchVi}${clashPhi ? ` hoặc ${clashPhi} xung Phi` : ''}.`,
      lineNumber: pt.lineNumber,
    });
  }

  // 3. Per-line mechanics: Tuần Không, Nguyệt Phá, Nhập Mộ, Hóa Tiến / Hóa Thoái
  const relevantLines = prioritizedLines.filter(
    (ln) => dungLineSet.has(ln.lineNumber) || ln.isThe || ln.isMoving || ln.isAmDong,
  );
  const scanLines = relevantLines.length > 0 ? relevantLines : prioritizedLines.slice(0, 2);

  for (const ln of scanLines) {
    const clash = clashBranch(ln.branchVi);
    const harmony = harmonyBranch(ln.branchVi);

    // 3a. Tuần Không
    const tk = ln.tuanKhongKind && ln.tuanKhongKind !== 'NONE'
      ? ln.tuanKhongKind
      : ln.isTuanKhong
        ? 'GIA_KHONG'
        : 'NONE';
    if (tk === 'GIA_KHONG' || tk === 'CHAN_KHONG') {
      const triggers = [ln.branchVi, ...(clash ? [clash] : [])];
      const kindLabel = tk === 'CHAN_KHONG' ? 'Chân Không' : 'Giả Không';
      pushCue({
        mechanism: 'TUAN_KHONG',
        conditionLabelVi: `Tuần Không (${kindLabel}) — Xuất Không / ${triggers.join(' · ')}`,
        triggerBranchesVi: triggers,
        explanationVi:
          tk === 'CHAN_KHONG'
            ? `H${ln.lineNumber} (${ln.branchVi}) Chân Không; chỉ rõ việc khi Xuất Không có sinh phù tại ${triggers.join('/')}.`
            : `H${ln.lineNumber} (${ln.branchVi}) Giả Không; sáng rõ khi Xuất Không, Trị Nhật ${ln.branchVi}${clash ? ` hoặc Xung Thực ${clash}` : ''}.`,
        lineNumber: ln.lineNumber,
      });
    }

    // 3b. Nguyệt Phá
    const np = ln.nguyetPhaStatus && ln.nguyetPhaStatus !== 'NONE'
      ? ln.nguyetPhaStatus
      : ln.isNguyetPha
        ? 'NGUYET_PHA_BROKEN'
        : 'NONE';
    if (np === 'NGUYET_PHA_BROKEN' || np === 'NGUYET_PHA_RESCUED') {
      const triggers = [...(harmony ? [harmony] : []), ln.branchVi];
      const npLabel = np === 'NGUYET_PHA_RESCUED' ? 'Nguyệt Phá hữu cứu' : 'Nguyệt Phá';
      pushCue({
        mechanism: 'NGUYET_PHA',
        conditionLabelVi: `${npLabel} — Xuất Nguyệt / ${triggers.join(' · ')}`,
        triggerBranchesVi: triggers,
        explanationVi: `H${ln.lineNumber} (${ln.branchVi}) ${npLabel}; tháo gỡ khi Xuất Nguyệt${harmony ? `, Phùng Hợp ${harmony}` : ''} hoặc Điền Thực ${ln.branchVi}.`,
        lineNumber: ln.lineNumber,
      });
    }

    // 3c. Nhập Mộ (Hóa Mộ or Nguyệt/Nhật Mộ)
    const hasHoaMo = Boolean(ln.transformationTags?.some((t) => /hóa\s*mộ/i.test(t)));
    const hasMonthMo = Boolean(ln.monthStage4Vi && /mộ/i.test(ln.monthStage4Vi));
    const hasDayMo = Boolean(ln.dayStage4Vi && /mộ/i.test(ln.dayStage4Vi));
    if (hasHoaMo || hasMonthMo || hasDayMo) {
      const graveBranch =
        (hasHoaMo && ln.transformedBranchVi) ||
        (hasMonthMo && branchFromIndex(liuyao.monthBranchIndex)) ||
        (hasDayMo && branchFromIndex(liuyao.nhatThanBranch)) ||
        ELEMENT_GRAVE_BRANCH[ln.elementVi] ||
        'Thìn';
      const openBranch = clashBranch(graveBranch);
      if (openBranch) {
        pushCue({
          mechanism: 'NHAP_MO',
          conditionLabelVi: `Nhập Mộ (${graveBranch}) — Xung Khai Mộ Khố ${openBranch}`,
          triggerBranchesVi: [openBranch],
          explanationVi: `H${ln.lineNumber} (${ln.branchVi}) Nhập Mộ tại ${graveBranch}; khai thông khi gặp chi ${openBranch} xung mộ.`,
          lineNumber: ln.lineNumber,
        });
      }
    }

    // 3d. Hóa Tiến / Hóa Thoái pacing
    if (ln.isMoving && ln.transformedBranchVi) {
      const tienThoai = classifyHoaTienThoai(ln.branchVi, ln.transformedBranchVi, ln.transformationTags);
      if (tienThoai === 'HOA_TIEN') {
        const tHarmony = harmonyBranch(ln.transformedBranchVi);
        const triggers = [ln.transformedBranchVi, ...(tHarmony ? [tHarmony] : [])];
        pushCue({
          mechanism: 'HOA_TIEN',
          conditionLabelVi: `Hóa Tiến (${ln.branchVi}→${ln.transformedBranchVi}) — nhịp tăng tiến`,
          triggerBranchesVi: triggers,
          explanationVi: `H${ln.lineNumber} tiến sang ${ln.transformedBranchVi}; tiến độ mở dần quanh mốc chi ${triggers.join('/')}.`,
          lineNumber: ln.lineNumber,
        });
      } else if (tienThoai === 'HOA_THOAI') {
        pushCue({
          mechanism: 'HOA_THOAI',
          conditionLabelVi: `Hóa Thoái (${ln.branchVi}→${ln.transformedBranchVi}) — nhịp thu hẹp`,
          triggerBranchesVi: [ln.transformedBranchVi],
          explanationVi: `H${ln.lineNumber} thoái về ${ln.transformedBranchVi}; nhịp chậm lại quanh mốc chi ${ln.transformedBranchVi}.`,
          lineNumber: ln.lineNumber,
        });
      }
    }
  }

  // 4. Grounded static/moving baseline fallback if no special obstruction or transform cue applied
  if (cues.length === 0) {
    const primaryLine =
      (typeof dta.primaryDungThanLine === 'number'
        ? lines.find((l) => l.lineNumber === dta.primaryDungThanLine)
        : undefined) ??
      lines.find((l) => l.isThe) ??
      lines[0];
    if (primaryLine) {
      const clash = clashBranch(primaryLine.branchVi);
      const harmony = harmonyBranch(primaryLine.branchVi);
      if (primaryLine.isMoving) {
        const triggers = [primaryLine.branchVi, ...(harmony ? [harmony] : [])];
        pushCue({
          mechanism: 'TINH_DONG_CO_BAN',
          conditionLabelVi: `Hào động — Trị Nhật ${primaryLine.branchVi}${harmony ? ` / Hợp ${harmony}` : ''}`,
          triggerBranchesVi: triggers,
          explanationVi: `H${primaryLine.lineNumber} (${primaryLine.branchVi}) phát động; đối chiếu nhịp vào mốc chi ${triggers.join('/')}.`,
          lineNumber: primaryLine.lineNumber,
        });
      } else {
        const triggers = [primaryLine.branchVi, ...(clash ? [clash] : [])];
        pushCue({
          mechanism: 'TINH_DONG_CO_BAN',
          conditionLabelVi: `Tĩnh Hào — Trị Nhật ${primaryLine.branchVi}${clash ? ` / Xung ${clash}` : ''}`,
          triggerBranchesVi: triggers,
          explanationVi: `H${primaryLine.lineNumber} (${primaryLine.branchVi}) tĩnh; chuyển nhịp khi gặp chi ${triggers.join('/')}.`,
          lineNumber: primaryLine.lineNumber,
        });
      }
    }
  }

  const keyBranches: string[] = [];
  for (const cue of cues) {
    for (const br of cue.triggerBranchesVi) {
      if (!keyBranches.includes(br)) keyBranches.push(br);
    }
  }

  return {
    cues,
    keyBranchesVi: keyBranches.slice(0, 6),
    methodologyNoteVi: UNG_KY_METHODOLOGY_NOTE_VI,
  };
}
