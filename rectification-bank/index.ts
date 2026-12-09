import rawQuestions from './question_bank.json' with { type: 'json' };

export type RectificationCategory =
  | 'RETRODICTIVE_TIMELINE'
  | 'SOMATIC_MEDICAL'
  | 'KINSHIP_TOPOLOGY';

export type RectificationAxis =
  | 'PERSONALITY_SHADOW'
  | 'KINSHIP_ORIGIN'
  | 'SOMATIC_APPEARANCE'
  | 'RETRODICTIVE_EVENTS';

export type AgeCohort = 'U18' | '18_24' | '25_40' | '41_PLUS';

export interface RectificationOption {
  readonly id: string;
  readonly labelVi: string;
}

export type MenhBranchGroup = 'TU_CHINH' | 'TU_MO' | 'TU_SINH';

export type SihuaTransformName = 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';

export type ChartPredicate =
  | { readonly op: 'always' }
  | { readonly op: 'otherwise' }
  | { readonly op: 'menh_vo_chinh_dieu'; readonly expected: boolean }
  | { readonly op: 'menh_branch_parity'; readonly parity: 0 | 1 }
  | { readonly op: 'menh_branch_group'; readonly group: MenhBranchGroup }
  | { readonly op: 'cuc_in'; readonly cucNumbers: readonly number[] }
  | { readonly op: 'than_palace_in'; readonly palaces: readonly string[] }
  | {
      readonly op: 'palace_has_any_star';
      readonly palace: string;
      readonly stars: readonly string[];
    }
  | {
      readonly op: 'palace_has_sihua';
      readonly palace: string;
      readonly transforms: readonly SihuaTransformName[];
    }
  | { readonly op: 'palace_has_tuan_triet'; readonly palace: string }
  | { readonly op: 'and'; readonly args: readonly ChartPredicate[] }
  | { readonly op: 'or'; readonly args: readonly ChartPredicate[] };

export interface VanmenhRectificationQuestion {
  readonly id: string;
  readonly category: RectificationCategory;
  readonly axis: RectificationAxis;
  readonly ageCohort: AgeCohort;
  readonly minAge: number;
  readonly maxAge: number;
  readonly promptVi: string;
  readonly options: readonly RectificationOption[];
  readonly likelihoodMatrixMicro: Readonly<Record<string, readonly number[]>>;
  readonly chartPredicates: Readonly<Record<string, ChartPredicate>>;
}

export const RECTIFICATION_AXIS_LABELS_VI: Readonly<Record<RectificationAxis, string>> = {
  PERSONALITY_SHADOW: 'Tính cách & Điểm yếu cốt lõi',
  KINSHIP_ORIGIN: 'Gia cảnh & Lục thân',
  SOMATIC_APPEARANCE: 'Hình tướng & Thể chất',
  RETRODICTIVE_EVENTS: 'Tiền nghiệm biến cố',
};

export const RECTIFICATION_QUESTIONS: readonly VanmenhRectificationQuestion[] =
  rawQuestions as unknown as VanmenhRectificationQuestion[];

export function resolveAgeCohort(age: number): AgeCohort {
  if (age < 18) return 'U18';
  if (age <= 24) return '18_24';
  if (age <= 40) return '25_40';
  return '41_PLUS';
}

export function getQuestionsByCohort(cohort: AgeCohort): VanmenhRectificationQuestion[] {
  return RECTIFICATION_QUESTIONS.filter((q) => q.ageCohort === cohort);
}

export function getQuestionsForAge(age?: number | null): VanmenhRectificationQuestion[] {
  if (age === null || age === undefined || !Number.isFinite(age)) {
    return [...RECTIFICATION_QUESTIONS];
  }
  const clamped = Math.max(0, Math.min(120, Math.floor(age)));
  return RECTIFICATION_QUESTIONS.filter((q) => clamped >= q.minAge && clamped <= q.maxAge);
}

export const RECTIFICATION_BANK_STATS = {
  totalQuestions: RECTIFICATION_QUESTIONS.length,
  byCohort: {
    U18: RECTIFICATION_QUESTIONS.filter((q) => q.ageCohort === 'U18').length,
    '18_24': RECTIFICATION_QUESTIONS.filter((q) => q.ageCohort === '18_24').length,
    '25_40': RECTIFICATION_QUESTIONS.filter((q) => q.ageCohort === '25_40').length,
    '41_PLUS': RECTIFICATION_QUESTIONS.filter((q) => q.ageCohort === '41_PLUS').length,
  },
  byAxis: {
    PERSONALITY_SHADOW: RECTIFICATION_QUESTIONS.filter((q) => q.axis === 'PERSONALITY_SHADOW')
      .length,
    KINSHIP_ORIGIN: RECTIFICATION_QUESTIONS.filter((q) => q.axis === 'KINSHIP_ORIGIN').length,
    SOMATIC_APPEARANCE: RECTIFICATION_QUESTIONS.filter((q) => q.axis === 'SOMATIC_APPEARANCE')
      .length,
    RETRODICTIVE_EVENTS: RECTIFICATION_QUESTIONS.filter((q) => q.axis === 'RETRODICTIVE_EVENTS')
      .length,
  },
  byCategory: {
    RETRODICTIVE_TIMELINE: RECTIFICATION_QUESTIONS.filter(
      (q) => q.category === 'RETRODICTIVE_TIMELINE',
    ).length,
    SOMATIC_MEDICAL: RECTIFICATION_QUESTIONS.filter((q) => q.category === 'SOMATIC_MEDICAL')
      .length,
    KINSHIP_TOPOLOGY: RECTIFICATION_QUESTIONS.filter((q) => q.category === 'KINSHIP_TOPOLOGY')
      .length,
  },
} as const;

export default RECTIFICATION_QUESTIONS;
