import rawRules from './vanmenh_rules.json' with { type: 'json' };

export type RuleSilo = 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | 'bazi' | 'liuyao' | 'cross';
export type RuleSubTradition =
  | 'tan-bien'
  | 'thien-luong'
  | 'nguyen-phat-loc'
  | 'zhongzhou-tam-hop'
  | 'zhongzhou-tu-hoa'
  | 'ao-bi-1992'
  | 'kham-thien-phi-tinh'
  | 'hi-di-hoc'
  | 'mai-hoa-van-su';
export type RuleDomain =
  | 'menh'
  | 'quan'
  | 'tai'
  | 'phu_the'
  | 'tat_ach'
  | 'phuc'
  | 'dien'
  | 'thien_di'
  | 'huynh_de'
  | 'tu_tuc'
  | 'no_boc'
  | 'phu_mau';
export type RulePolarity = 'CAT' | 'HUNG' | 'TRUNG';

export type LiuyaoTheUngRelation =
  | 'UNG_SINH_THE'
  | 'THE_SINH_UNG'
  | 'UNG_KHAC_THE'
  | 'THE_KHAC_UNG'
  | 'TY_HOA';

export type LiuyaoStateFlag =
  | 'theTuanKhong'
  | 'theNguyetPha'
  | 'ungTuanKhong'
  | 'ungNguyetPha'
  | 'theDong'
  | 'ungDong'
  | 'hoaTienThan'
  | 'hoaThoaiThan'
  | 'hoaHoiDauSinh'
  | 'hoaHoiDauKhac'
  | 'theVuongTuong'
  | 'theHuuTu'
  | 'hasPhucThan'
  | 'phiSinhPhuc'
  | 'phiKhacPhuc'
  | 'phiLamKhongPha'
  | 'theAmDong';

export type ZiweiRelativePalaceRelation = 'opposite' | 'prev' | 'next' | 'nhi_hop';
export type ClassicalRuleStatus = 'verified' | 'unreachable' | 'disputed' | 'editorial_synthesis';
export type ZiweiASTSilo = 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';

export type ConditionAST =
  | { op: 'star_in_palace'; star: string; palace: string; silo?: ZiweiASTSilo }
  | { op: 'star_in_tam_phuong'; star: string; palace: string; silo?: ZiweiASTSilo }
  | { op: 'star_brightness_in'; star: string; palace?: string; levels: string[]; silo?: ZiweiASTSilo }
  | {
      op: 'sihua_in_palace';
      transform: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';
      palace: string;
      silo?: ZiweiASTSilo;
    }
  | { op: 'palace_has_flag'; palace: string; flag: 'tuanTrung' | 'trietLo'; silo?: ZiweiASTSilo }
  | { op: 'palace_branch_in'; palace: string; branches: number[]; silo?: ZiweiASTSilo }
  | {
      op: 'star_in_relative_palace';
      star: string;
      palace: string;
      relation: ZiweiRelativePalaceRelation;
      silo?: ZiweiASTSilo;
    }
  | {
      op: 'palace_major_count';
      palace: string;
      min?: number;
      max?: number;
      exact?: number;
      silo?: ZiweiASTSilo;
    }
  | {
      op: 'palace_star_count_in';
      palace: string;
      stars: string[];
      min: number;
      max?: number;
      silo?: ZiweiASTSilo;
    }
  | { op: 'star_co_located'; stars: string[]; palace?: string; silo?: ZiweiASTSilo }
  | { op: 'vo_chinh_dieu'; palace: string; value: boolean; silo?: ZiweiASTSilo }
  | { op: 'tam_khong_in_tam_phuong'; palace: string; minCount: number; silo?: ZiweiASTSilo }
  | { op: 'thai_tue_tu_linh'; scope: 'tam_hop' | 'tam_phuong'; silo?: ZiweiASTSilo }
  | {
      op: 'palace_flies_sihua_to';
      fromPalace: string;
      toPalace: string;
      transform: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';
      mode?: 'NHAP_CUNG' | 'XUNG_CHIEU' | 'ANY';
      silo?: ZiweiASTSilo;
    }
  | {
      op: 'palace_has_tu_hoa';
      palace: string;
      direction?: 'LY_TAM' | 'HUONG_TAM' | 'SONG_TU_HOA' | 'ANY';
      transform?: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';
      silo?: ZiweiASTSilo;
    }
  | {
      op: 'lai_nhan_cung_in';
      palaces?: string[];
      palaceGroup?: 'LUC_NOI_CUNG' | 'LUC_NGOAI_CUNG';
      silo?: ZiweiASTSilo;
    }
  | {
      op: 'liuyao_line_diagnostic';
      target: 'THE' | 'UNG' | 'DUNG_THAN' | 'MOVING' | 'ANY';
      diagnostic:
        | 'TUAN_KHONG_CHAN'
        | 'TUAN_KHONG_GIA'
        | 'NGUYET_PHA_BROKEN'
        | 'NGUYET_PHA_RESCUED'
        | 'AM_DONG'
        | 'NHAT_PHA'
        | 'DONG_TAN'
        | 'HOA_TIEN_THAN'
        | 'HOA_THOAI_THAN'
        | 'HOA_HOI_DAU_SINH'
        | 'HOA_HOI_DAU_KHAC'
        | 'HOA_MO'
        | 'HOA_TUYET';
    }
  | {
      op: 'liuyao_dung_than_status';
      source?: 'HEXAGRAM_LINE' | 'NHAT_NGUYET' | 'PHUC_THAN';
      isLuongHien?: boolean;
      phucStatus?: 'HUU_DUNG' | 'VO_DUNG';
    }
  | {
      op: 'liuyao_hexagram_flag';
      flag:
        | 'QUE_LUC_HOP'
        | 'QUE_LUC_XUNG'
        | 'HOA_LUC_HOP'
        | 'HOA_LUC_XUNG'
        | 'XUNG_HOA_HOP'
        | 'HOP_HOA_XUNG'
        | 'PHAN_NGAM'
        | 'PHUC_NGAM'
        | 'DU_HON'
        | 'QUY_HON'
        | 'TINH_QUAI';
    }
  | { op: 'year_stem_in'; stems: number[] }
  | { op: 'day_stem_in'; stems: number[] }
  | { op: 'month_branch_in'; branches: number[] }
  | { op: 'bazi_strength_is'; value: 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG' }
  | { op: 'bazi_has_ten_god'; tenGod: string }
  | { op: 'liuyao_has_moving'; value: boolean }
  | { op: 'liuyao_the_ung_relation'; relation: LiuyaoTheUngRelation }
  | { op: 'liuyao_state_flag'; flag: LiuyaoStateFlag }
  | { op: 'derived_node'; nodeId: string }
  | { op: 'and'; args: ConditionAST[] }
  | { op: 'or'; args: ConditionAST[] }
  | { op: 'not'; arg: ConditionAST };

export interface DefeaterEdge {
  targetRuleId: string;
  condition?: ConditionAST;
  priority: number;
  reasonVi: string;
}

export interface VanmenhRuleIR {
  id: string;
  silo: RuleSilo;
  subTradition?: RuleSubTradition;
  stratum: number;
  domain: RuleDomain;
  polarity: RulePolarity;
  when: ConditionAST;
  claimVi: string;
  actionableAdviceVi: string;
  classicalSource: string;
  hanziOriginal?: string;
  hanViet?: string;
  literalMeaningVi?: string;
  rarityPct?: number;
  frequencyBps?: number;
  classicalStatus?: ClassicalRuleStatus;
  defeaters?: DefeaterEdge[];
}

export const VANMENH_RULES: readonly VanmenhRuleIR[] = rawRules as unknown as VanmenhRuleIR[];

const RULE_BY_ID = new Map<string, VanmenhRuleIR>(VANMENH_RULES.map((r) => [r.id, r]));

export function getRuleById(id: string): VanmenhRuleIR | undefined {
  return RULE_BY_ID.get(id);
}

export function getRulesBySilo(silo: RuleSilo): VanmenhRuleIR[] {
  return VANMENH_RULES.filter((r) => r.silo === silo);
}

export function getRulesByDomain(domain: RuleDomain): VanmenhRuleIR[] {
  return VANMENH_RULES.filter((r) => r.domain === domain);
}

export function getRulesForActiveSilo(
  primaryZiweiSilo: 'nam-phai' | 'toan-thu' | 'both' = 'both'
): VanmenhRuleIR[] {
  if (primaryZiweiSilo === 'both') {
    return [...VANMENH_RULES];
  }
  const excluded = primaryZiweiSilo === 'nam-phai' ? 'toan-thu' : 'nam-phai';
  return VANMENH_RULES.filter((r) => r.silo !== excluded);
}

export const VANMENH_KB_STATS = {
  totalRules: VANMENH_RULES.length,
  bySilo: {
    'nam-phai': VANMENH_RULES.filter((r) => r.silo === 'nam-phai').length,
    'toan-thu': VANMENH_RULES.filter((r) => r.silo === 'toan-thu').length,
    'bac-phai-phi-tinh': VANMENH_RULES.filter((r) => r.silo === 'bac-phai-phi-tinh').length,
    bazi: VANMENH_RULES.filter((r) => r.silo === 'bazi').length,
    cross: VANMENH_RULES.filter((r) => r.silo === 'cross').length,
    liuyao: VANMENH_RULES.filter((r) => r.silo === 'liuyao').length,
  },
} as const;

export default VANMENH_RULES;
