import type { NormalizedBirthTemporal } from '@sovana/geo-time';
import type {
  ZiweiLuuNienSihuaIR,
  ZiweiNguyetHanEntryIR,
  ZiweiThaiTueTuLinhIR,
} from '@sovana/kernel';
import type { BirthTimeCertaintyMode } from '@sovana/solver';
import type { ActiveSiloMode } from '../lib/urlState';

export type FiveElementVi = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';

export interface WebStarViewModel {
  name: string;
  isMajor: boolean;
  elementVi: FiveElementVi;
  brightness: string | null;
  sihuaTransform: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ' | null;
  altSiloBrightness?: string | null;
  altSiloSihua?: string | null;
  isForked?: boolean;
}

export interface WebPalaceViewModel {
  branchIndex: number; // 0 = Tý .. 11 = Hợi
  branchVi: string;
  stemIndex: number;
  stemVi: string;
  palaceName: string;
  isMenh: boolean;
  isThan: boolean;
  tuanTrung: boolean;
  trietLo: boolean;
  daiHanStartAge: number;
  daiHanEndAge: number;
  trangSinhLabel: string;
  thaiTueLabel: string;
  majorStars: WebStarViewModel[];
  minorStars: WebStarViewModel[];
  voChinhDieu: boolean;
  borrowedMajorStars: WebStarViewModel[];
  tamKhongTypes: string[];
  tuLinhPresent: string[];
  luuDongTinh: string[];
}

export interface WebZiweiLuuNienSummary {
  targetYear: number;
  yearCanChiVi: string;
  nominalAge: number;
  luuNienPalaceBranch: number;
  tieuHanPalaceBranch: number;
  activeDaiHanPalaceBranch: number | null;
}

export interface WebZiweiSheetViewModel {
  silo: ActiveSiloMode;
  siloLabelVi: string;
  cucNumber: number;
  cucNameVi: string;
  napAmVi: string;
  menhBranch: number;
  thanBranch: number;
  menhChu: string;
  thanChu: string;
  tuanBranches: [number, number];
  trietBranches: [number, number];
  palacesByBranch: WebPalaceViewModel[]; // length 12 indexed 0..11
  thaiTueTamHopTuLinh?: ZiweiThaiTueTuLinhIR;
  luuNienSihua: ZiweiLuuNienSihuaIR[];
  nguyetHan: ZiweiNguyetHanEntryIR[];
  luuNienSummary?: WebZiweiLuuNienSummary;
}

export interface WebBaziPillarViewModel {
  roleVi: string; // Năm, Tháng, Ngày, Giờ
  stemVi: string;
  branchVi: string;
  stemElement: FiveElementVi;
  branchElement: FiveElementVi;
  tenGodStemVi: string;
  napAmVi: string;
  tuanKhongVi: string;
  hiddenStems: {
    stemVi: string;
    elementVi: FiveElementVi;
    tenGodVi: string;
    weightPct: number;
  }[];
}

export interface WebBaziViewModel {
  dayMasterStemVi: string;
  dayMasterElement: FiveElementVi;
  dayMasterScoreBps: number; // 0..10000
  strengthClass: 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG';
  strengthLabelVi: string;
  pillars: [
    WebBaziPillarViewModel,
    WebBaziPillarViewModel,
    WebBaziPillarViewModel,
    WebBaziPillarViewModel,
  ];
  dieuHauSummaryVi: string;
  dieuHauGodsVi: string[];
  climateAuditNoteVi: string;
  daiVanStartAge: number;
  daiVanList: {
    startAge: number;
    endAge: number;
    labelVi: string;
    tenGodVi: string;
  }[];
}

export interface WebLiuyaoLineViewModel {
  lineNumber: number; // 1..6 bottom to top
  rawVal: 6 | 7 | 8 | 9;
  isYang: boolean;
  isMoving: boolean;
  isThe: boolean;
  isUng: boolean;
  branchVi: string;
  stemVi: string;
  elementVi: FiveElementVi;
  relativeVi: string;
  sixBeastVi: string;
  transformedRelativeVi?: string;
  transformedBranchVi?: string;
  phucThanVi?: string | null;
}

export interface WebLiuyaoViewModel {
  primaryNameVi: string;
  primaryHouseVi: string;
  transformedNameVi: string | null;
  tuanKhongVi: string;
  nguyetPhaBranchVi: string;
  nhatThanBranchVi: string;
  movingLines: number[];
  inquiryTimeLabelVi: string;
  castMethod: 'mai-hoa' | 'manual-lines';
  linesBottomToTop: WebLiuyaoLineViewModel[];
}

export interface WebProvenanceChip {
  nodeId: string;
  domain?: string;
  badgeText: string;
  silo: string;
  stratum: number;
  polarity: 'CAT' | 'HUNG' | 'TRUNG';
  claimVi: string;
  actionableAdviceVi?: string;
  classicalSource: string;
  premisesSummaryVi: string;
  isConflictMember?: boolean;
  hanziOriginal?: string;
  hanViet?: string;
  literalMeaningVi?: string;
  rarityPct?: number;
  frequencyBps?: number;
  classicalStatus?: 'verified' | 'unreachable' | 'disputed';
}

export interface WebParaconsistentConflict {
  conflictId: string;
  domain: string;
  kind: 'CROSS_SILO' | 'INTRA_SILO_PARACONSISTENT';
  positiveNodeIds: string[];
  negativeNodeIds: string[];
  resolutionHintVi: string;
}

export interface WebDomainSection {
  id: string;
  titleVi: string;
  eyebrowVi: string;
  leadSummaryVi: string;
  items: WebProvenanceChip[];
  conflicts: WebParaconsistentConflict[];
}

export interface WebRectificationQuestionOption {
  id: string;
  labelVi: string;
}

export interface WebRectificationQuestion {
  id: string;
  category: 'RETRODICTIVE_TIMELINE' | 'SOMATIC_MEDICAL' | 'KINSHIP_TOPOLOGY';
  categoryLabelVi: string;
  promptVi: string;
  options: WebRectificationQuestionOption[];
}

export interface WebCandidatePosterior {
  branchIndex: number;
  branchVi: string;
  timeRangeLabel: string;
  probPct: number;
  probMicro: number;
  isTop: boolean;
  isBirthInput: boolean;
}

export interface WebRectificationViewModel {
  status: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED';
  hourCertaintyMode?: BirthTimeCertaintyMode;
  entropyBits: number;
  initialEntropyBits: number;
  askedCount: number;
  maxQuestions: number;
  topBranchIndex: number;
  topProbabilityPct: number;
  top1ToTop2Ratio: number;
  posteriors: WebCandidatePosterior[];
  nextQuestion: WebRectificationQuestion | null;
  answeredHistory: {
    questionId: string;
    promptVi: string;
    answerId: string;
    answerLabelVi: string;
  }[];
  invariantSummaryVi: string | null;
}

export interface WebFullBundle {
  temporal: NormalizedBirthTemporal;
  effectiveShichenBranch: number;
  activeSheet: WebZiweiSheetViewModel;
  namPhaiSheet: WebZiweiSheetViewModel;
  toanThuSheet: WebZiweiSheetViewModel;
  consensusMode: boolean;
  hasSihuaFork: boolean;
  forkedStars: string[];
  bazi: WebBaziViewModel;
  liuyao: WebLiuyaoViewModel;
  domainSections: WebDomainSection[];
  allProvenanceChips: WebProvenanceChip[];
  conflicts: WebParaconsistentConflict[];
  chartSha256: string;
  solverSha256: string;
  rawCanonicalChartJson: string;
  totalKbRulesLoaded: number;
  totalQuestionsLoaded: number;
}
