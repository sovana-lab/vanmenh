/**
 * Tier 2 Rule Module — Wave 3: 42 clean 6-chapter Tân Biên (1956) Nam Phái rules.
 * Single table-driven, zero-PII, zero-external-dep source of truth for Server Engine.
 * Strict DAG Invariant: imports ONLY Tier 0 (`shared/contracts/`) + Tier 1 (`shared/engine/helpers/`).
 */
import type {
  EvidenceFact,
  EvidenceFactKind,
  EvidenceMatchedRule,
  IndependentDirection,
} from '../../contracts/groundedReadingTypes.js';
import {
  BRANCHES_VI,
  buildFlipCondition,
  collectPalaceFacts,
  describePalacePlacement,
  formatBrightnessVi,
  palaceHasTanBienPhaToai,
  slugifyId,
  stripTrailingPeriod,
  type ExpandedExtractorOutput,
  type ExpandedTopicHelperKit,
  type FiveElementVi,
  type LunarSeasonVi,
  type PalaceFactsBundle,
  type StandardFlipBlocker,
  type TopicAnnualInput,
  type TopicPalaceInput,
  type TopicStarInput,
} from '../helpers/palaceHelpers.js';

export type { FiveElementVi, LunarSeasonVi };

type Blk = StandardFlipBlocker;
type P = TopicPalaceInput;
type ExI = 0 | 1 | 2 | 3;
type DirI = 0 | 1 | 2;

export type Wave3SourceId =
  | 'TB-II.4.1.2' | 'TB-II.4.1.3' | 'TB-II.16.2' | 'TB-II.16.3.1'
  | 'TB-II.6.1.17' | 'TB-II.6.1.28' | 'TB-II.6.1.30' | 'TB-II.6.1.31' | 'TB-II.6.1.45'
  | 'TB-II.19.2.1' | 'TB-II.19.2.4' | 'TB-II.19.3.4' | 'TB-II.20.14'
  | 'TB-II.7.14-KINH' | 'TB-II.7.16' | 'TB-II.7.17' | 'TB-II.7.18' | 'TB-II.7.20' | 'TB-II.7.28'
  | 'TB-II.12.16' | 'TB-II.12.17' | 'TB-II.12.20' | 'TB-II.12.21' | 'TB-II.12.42'
  | 'TB-II.12.44' | 'TB-II.12.48' | 'TB-II.12.51' | 'TB-II.12.55' | 'TB-II.20.3'
  | 'TB-II.8.21' | 'TB-II.8.24' | 'TB-II.8.25' | 'TB-II.8.27' | 'TB-II.8.35' | 'TB-II.8.42' | 'TB-II.8.44'
  | 'TB-II.20.8' | 'TB-II.20.9' | 'TB-II.20.12' | 'TB-II.20.13'
  | 'TB-III.2.2' | 'TB-III.3.2.39';

export const WAVE3_SOURCE_IDS: readonly Wave3SourceId[] = (
  '4.1.2|4.1.3|16.2|16.3.1|6.1.17|6.1.28|6.1.30|6.1.31|6.1.45|19.2.1|19.2.4|19.3.4|20.14|' +
  '7.14-KINH|7.16|7.17|7.18|7.20|7.28|12.16|12.17|12.20|12.21|12.42|12.44|12.48|12.51|12.55|20.3|' +
  '8.21|8.24|8.25|8.27|8.35|8.42|8.44|20.8|20.9|20.12|20.13|3.2.2|3.3.2.39'
).split('|').map((x) => (x.startsWith('3.') ? `TB-III.${x.slice(2)}` : `TB-II.${x}`) as Wave3SourceId);

export interface Wave3BanThanContext {
  readonly palacesByBranch: readonly P[];
  readonly menh: P | undefined;
  readonly menhPf?: PalaceFactsBundle | undefined;
  readonly than?: P | undefined;
  readonly phucDuc?: P | undefined;
  readonly phucDucPf?: PalaceFactsBundle | undefined;
  readonly hourKnown: boolean;
  readonly lunarYearStemVi?: string | undefined;
  readonly lunarStemFactId?: string | undefined;
  readonly napAmElementVi?: FiveElementVi | undefined;
  readonly napAmVi?: string | null | undefined;
  readonly lunarSeasonVi?: LunarSeasonVi | undefined;
  readonly lunarMonth?: number | null | undefined;
  readonly shichenBranchVi?: string | undefined;
  readonly shichenBranch?: number | null | undefined;
  readonly thanFactId?: string | undefined;
}
export interface Wave3TaiDienContext {
  readonly palacesByBranch: readonly P[];
  readonly taiBach?: P | undefined;
  readonly taiBachPf?: PalaceFactsBundle | undefined;
  readonly dienTrach?: P | undefined;
  readonly dienTrachPf?: PalaceFactsBundle | undefined;
  readonly menh?: P | undefined;
  readonly than?: P | undefined;
}
export interface Wave3QuanLocContext {
  readonly palacesByBranch: readonly P[];
  readonly quanLoc: P;
  readonly quanLocPf?: PalaceFactsBundle | undefined;
  readonly menh?: P | undefined;
  readonly than?: P | undefined;
  readonly lunarYearBranchVi?: string | undefined;
  readonly lunarYearBranchIndex?: number | undefined;
}
export interface Wave3AnnualTarget {
  readonly scopeLabelVi: string;
  readonly scopeSlug: string;
  readonly palace: P;
  readonly pf?: PalaceFactsBundle | undefined;
}
export interface Wave3AnnualContext {
  readonly annual: TopicAnnualInput;
  readonly scopeFactId: string;
  readonly minorPalace?: P | undefined;
  readonly minorPf?: PalaceFactsBundle | undefined;
  readonly targets: readonly Wave3AnnualTarget[];
}
export interface Wave3WebGroundedNote {
  term: string; section: string; palace: string; condition: string; placementVi: string;
  flipConditionVi: string; practicalCueVi?: string; meaning: string; source: string; direction?: IndependentDirection;
}
export interface Wave3WebWealthReading {
  palace: string; star: string; section: string; reading: string; source: string;
  placementVi: string; flipConditionVi: string; direction?: IndependentDirection;
}
export interface Wave3WebAnnualFocusNote extends Wave3WebGroundedNote {
  scopeLabelVi: string; targetYear: number;
}

// ---------------------------------------------------------------------------
// Packed star & structural tables (match predicates 100% preserved)
// ---------------------------------------------------------------------------
const sp = (s: string) => s.split('|');
const ST = sp(
  'Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|' +
  'Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Hóa Kỵ|Tả Phụ|Hữu Bật|Văn Xương|Văn Khúc|Thiên Khôi|Thiên Việt|Long Trì|Phượng Các|' +
  'Thiên Khốc|Thiên Hư|Thái Tuế|Lộc Tồn|Hóa Lộc|Hóa Quyền|Hóa Khoa|Thiên Mã|Đào Hoa|Hồng Loan|Tam Thai|Bát Tọa|Tấu Thư|Thiên Riêu|Thiên Hình|' +
  'Thiên Không|Tang Môn|Phá Toái|Tướng Quân|Quốc Ấn|Đại Hao|Tiểu Hao|Thiếu Dương|Thiếu Âm|Mộ',
);
const BR: readonly string[] = BRANCHES_VI;
const FE = sp('Mộc|Hỏa|Thổ|Kim|Thủy') as FiveElementVi[];
const BR_E = '420021123324', MJ_E = '20134124444034';
const STEMS = sp('Giáp|Ất|Bính|Đinh|Mậu|Kỷ|Canh|Tân|Nhâm|Quý');
const SVBT = sp('b308|263b|8095|5962|8095');
const SVBT_N = sp('Sinh địa|Vượng địa|Bại địa|Tuyệt địa');
const SVBT_M = [
  'vị trí này nâng đỡ tốt cho sức bền nội lực, giúp quá trình rèn luyện và tích lũy nền tảng diễn ra thuận đà hơn.',
  'vị trí này mang lại sức bật dồi dào và khả năng xoay xở chủ động khi bước vào giai đoạn mới.',
  'vị trí này nhắc rằng nền tảng dễ phân tán nếu thiếu kỷ luật, cần giữ nhịp ổn định và chọn mục tiêu rõ ràng.',
  'vị trí này gợi ý hành trình tự lập cần kiên trì bồi đắp nội lực từng bước thay vì trông chờ thuận lợi có sẵn.',
] as const;
const SVBT_C = [
  'Phát huy lợi thế nền tảng bằng cách duy trì thói quen học hỏi và tích lũy đều đặn qua từng chặng.',
  'Tận dụng sức bật sẵn có để chủ động nhận việc khó, đi kèm việc phân bổ sức bền hợp lý dài hạn.',
  'Đặt kỷ luật sinh hoạt và mục tiêu trọng tâm rõ ràng giúp tránh hao phí công sức vào nhiều hướng dàn trải.',
  'Xây dựng kỹ năng cốt lõi từng bước nhỏ và chủ động tìm môi trường nâng đỡ sẽ giúp nền tảng vững chắc hơn.',
] as const;
const SEAS = sp('Xuân|Hạ|Thu|Đông') as LunarSeasonVi[];
const TGIO = [560, 2184, 324, 1027];
const DIRS = sp('steady|friction|undetermined') as IndependentDirection[];
const B4: readonly Blk[] = ['Tuần', 'Triệt', 'Kình Dương', 'Hóa Kỵ'];
const BLKS: readonly (readonly Blk[] | undefined)[] = [undefined, B4, B4.slice(2), [B4[2]!]];
const SAT5 = [15, 16, 17, 18, 19], HAO_KK = [49, 50, 18, 19];
const SYS = 'tuvi-nam-phai' as const;
const PM = 'Mệnh', PQ = 'Quan Lộc', PT = 'Tài Bạch', PD = 'Điền Trạch';
const TL = 'thuận lý', NL = 'nghịch lý';
const ND = '(chỉ tính hội chiếu, không tính như sao cư trực tiếp)';
const HTP = '; hội chiếu từ tam phương tứ chính.';

const nm = (i: number) => ST[i]!;
const bi = (p: P) => p.branchIndex, bv = (p: P) => p.branchVi, pn = (p: P) => p.palaceName, ma = (p: P) => p.majorStars;
const sh = (s: TopicStarInput) => s.sihuaTransform, pfId = (pf: PalaceFactsBundle) => pf.palaceFactId;
const bp = (p: P) => ({ palace: pn(p), branchVi: bv(p) });
const inM = (m: number, p: P) => ((m >> bi(p)) & 1) !== 0;
const fb = formatBrightnessVi;
const isBr = (r?: string | null) => /^[MVĐ]/.test(fb(r) ?? '');
const sl = (s: string) => slugifyId(s) || 'x';
const dot = stripTrailingPeriod;
const allS = (p: P) => [...ma(p), ...p.minorStars];
const tt = (p: P) => p.tuanTrung || p.trietLo;
const rs = (p: P, i: number) => {
  const k = ST[i]!;
  return p.trangSinhLabel === k || p.thaiTueLabel === k || allS(p).some((s) => s.name === k || sh(s) === k);
};
const hf = (p: P, ix: readonly number[]) => ix.filter((i) => rs(p, i)).map(nm);
const mj = (p: P, i: number, br = false) => !p.voChinhDieu && ma(p).some((s) => s.name === ST[i] && (!br || isBr(s.brightness)));
const clr = (p: P, ex: readonly number[] = []) => !tt(p) && !rs(p, 14) && !rs(p, 20) && !ex.some((i) => rs(p, i));
const pClr = (p: P, ex: readonly number[] = []) => clr(p, [...SAT5, ...ex]);
const host = (p: P, k: string) => (k.startsWith('Hóa ') ? (allS(p).find((s) => sh(s) === k || s.name === k)?.name ?? k) : k);
const byB = (ps: readonly P[], i: number) => ps.find((p) => bi(p) === ((i % 12) + 12) % 12);
const fP = (ps: readonly P[], k: string, o?: P) => o ?? ps.find((p) => pn(p) === k || (k === PM && p.isMenh));
const fT = (ps: readonly P[], o?: P) => o ?? ps.find((p) => p.isThan);
const tpI = (i: number) => [i, (i + 4) % 12, (i + 8) % 12, (i + 6) % 12];
const mIdx = (s: TopicStarInput) => { const j = ST.indexOf(s.name); return j >= 0 && j < 14 ? j : -1; };
const napI = (e?: FiveElementVi, r?: string | null) => {
  if (e) return FE.indexOf(e);
  const t = r?.replace(/\s*\([^)]*\)\s*/g, ' ').trim().split(/\s+/).pop()?.toLowerCase();
  return t ? FE.findIndex((x) => x.toLowerCase() === t || sl(x) === t) : -1;
};
const mkFct = (factId: string, kind: EvidenceFactKind, summaryVi: string, ex?: Partial<EvidenceFact>): EvidenceFact => ({ factId, system: SYS, kind, summaryVi, ...ex });
const stFct = (id: string, p: P, sum: string, name: string, b?: string, t?: string | null) =>
  mkFct(id, 'direct_star', sum, { ...bp(p), starName: name, ...(b ? { brightnessVi: b } : {}), ...(t ? { sihuaTransform: t } : {}) });

export const WAVE3_DEFAULT_HELPER_KIT: ExpandedTopicHelperKit = {
  slugifyId: sl,
  formatBrightnessVi: fb,
  describePalacePlacement,
  buildFlipCondition,
  collectPalaceFacts,
  buildPalaceBlockers: () => ({ blockers: [], abstentionReasonVi: '' }),
};

interface Bag { e: EvidenceFact[]; u: Set<string>; r: EvidenceMatchedRule[]; k: ExpandedTopicHelperKit }
const mkBag = (k: ExpandedTopicHelperKit): Bag => ({ e: [], u: new Set(), r: [], k });
const sg = (g: Bag, x: string) => g.k.slugifyId(x), sb = (g: Bag, p: P) => sg(g, bv(p));
const dp = (g: Bag, p: P, f: readonly string[]) => g.k.describePalacePlacement(p, f);
const cf = (g: Bag, p: P, pf?: PalaceFactsBundle) => {
  if (pf) return pf;
  const collected = g.k.collectPalaceFacts(p);
  collected.facts.forEach((f) => putF(g, f));
  return collected;
};
const fv = (g: Bag, r?: string | null) => g.k.formatBrightnessVi(r);
const ret = (g: Bag, extraAllowedSourceIds: string[] = []): ExpandedExtractorOutput => {
  const cited = new Set(g.r.flatMap((r) => r.factIds));
  const citedPalaces = new Set(
    g.e.filter((f) => f.kind === 'palace_placement' && cited.has(f.factId) && f.palace).map((f) => f.palace!),
  );
  return {
    rules: g.r,
    extraAllowedSourceIds,
    extraFacts: g.e.filter((f) => cited.has(f.factId) || (f.palace != null && citedPalaces.has(f.palace))),
  };
};
const putF = (g: Bag, x: EvidenceFact) => { if (!g.u.has(x.factId)) { g.u.add(x.factId); g.e.push(x); } return x.factId; };
const mFct = (g: Bag, id: string, s: string, ex?: Partial<EvidenceFact>) => putF(g, mkFct(`tuvi:meta:${id}`, 'palace_mark', s, ex));
const illF = (g: Bag, t: P, sn: string) => {
  const a = host(t, sn), x = allS(t).find((z) => z.name === a);
  return putF(g, stFct(`tuvi:illum:${sg(g, pn(t))}:${sg(g, a)}`, t, `${sn} (${pn(t)})`, a, fv(g, x?.brightness), x ? sh(x) : undefined));
};
function pF(g: Bag, p: P, pf?: PalaceFactsBundle): string {
  if (pf) return pfId(pf);
  const ps = sg(g, pn(p));
  ma(p).forEach((m) => illF(g, p, m.name));
  p.borrowedMajorStars.forEach((bmS) => putF(g, mkFct(`tuvi:borrowed:${ps}:${sg(g, bmS.name)}`, 'borrowed_star', bmS.name, { ...bp(p), starName: bmS.name })));
  return putF(g, mkFct(`tuvi:palace:${ps}`, 'palace_placement', pn(p), bp(p)));
}
function cite(g: Bag, p: P, pf: PalaceFactsBundle | undefined, stars: readonly string[], ext: readonly string[] = []): string[] {
  const out = [pF(g, p, pf)];
  for (const s of stars) {
    const r = s === ST[20] ? s : host(p, s);
    const id = (r === ST[20] ? pf?.hoaKyFactId : pf?.factIdByStarName.get(r)) ?? illF(g, p, s);
    if (!out.includes(id)) out.push(id);
  }
  for (const id of ext) if (id && !out.includes(id)) out.push(id);
  return out;
}
const mkMark = (g: Bag, p: P, k: 'tuan-trung' | 'triet-lo', pf?: PalaceFactsBundle) => {
  const id = `tuvi:mark:${sg(g, pn(p))}:${k}`;
  return pf?.facts.some((x) => x.factId === id) ? id : putF(g, mkFct(id, 'palace_mark', k, bp(p)));
};
const fIn = (ps: readonly P[], ix: readonly number[], i: number, isM = false) => ix.map((j) => byB(ps, j)).find((p) => p && (isM ? mj(p, i) : rs(p, i)));
function cSet(g: Bag, ps: readonly P[], a: P, ix: readonly number[], ids: readonly number[], isM = false) {
  const loc: string[] = [], ext: string[] = [];
  for (const i of ids) {
    const p = fIn(ps, ix, i, isM), s = ST[i]!;
    if (!p) return null;
    if (bi(p) === bi(a)) { if (!loc.includes(s)) loc.push(s); } else { const id = illF(g, p, s); if (!ext.includes(id)) ext.push(id); }
  }
  return { loc, ext };
}

function emit(
  g: Bag,
  sec: string,
  suf: string,
  pal: string,
  term: string,
  place: string,
  mean: string,
  cue: string,
  fids: readonly string[],
  dirI: DirI = 0,
  exI: ExI = 0,
  fl = '',
  cond?: string,
  sid?: Wave3SourceId,
): void {
  const i3 = sec.startsWith('3.'), num = i3 ? sec.slice(2) : sec, full = `${i3 ? 'III' : 'II'}.${num}`;
  g.r.push({
    ruleId: `TB-${num}-${suf}`,
    system: SYS,
    section: full,
    sourceId: sid ?? (`TB-${full}` as Wave3SourceId),
    sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần ${i3 ? 'III' : 'II'} mục ${num}`,
    palace: pal,
    term,
    conditionVi: cond ?? `${term} tại ${pal}`,
    placementVi: place,
    flipConditionVi: g.k.buildFlipCondition(fl || undefined, BLKS[exI]),
    meaningVi: mean,
    practicalCueVi: cue,
    direction: DIRS[dirI]!,
    status: 'matched',
    factIds: fids,
  });
}

// Direct-palace table:
// [sec, stI[], mjI[]|0, brMask(0=any), mc(0:any+clr 1:any+nt 2:all+clr 3:all+nt 4:any+loc 5:all+nk), dirI, meaningVi, practicalCueVi, flipVi?]
type DRow = readonly [
  string,
  readonly number[],
  readonly number[] | 0,
  number,
  0 | 1 | 2 | 3 | 4 | 5,
  DirI,
  string,
  string,
  string?,
];

const PD_R: readonly DRow[] = [
  [
    '6.1.17', [18, 19], 0, 2340, 0, 2,
    'Nguồn ghi nhận mưu sự buổi đầu dễ gặp trắc trở và họ hàng thường ở cách xa nhau, nhưng càng kiên trì về sau nhịp vận càng hanh thông dần.',
    'Giữ nhịp bình tĩnh qua giai đoạn khởi đầu chưa êm xuôi và chủ động duy trì kết nối đều đặn với người thân ở xa.',
    'chỉ áp dụng tại nhóm chi Dần, Thân, Tỵ hoặc Hợi; khi rơi sang các chi khác thì cách đọc đổi hướng rõ rệt',
  ],
  [
    '6.1.28', [29, 30], 0, 0, 1, 1,
    'Nguồn lưu ý tâm trạng dễ nặng nề và trong quan hệ họ hàng có lúc phát sinh hiểu lầm hoặc cảm giác trách móc ngầm nếu thiếu chia sẻ kịp thời.',
    'Chủ động nói rõ kỳ vọng một cách nhẹ nhàng và tránh giữ nỗi bực dọc kéo dài trong các việc chung của gia tộc.',
  ],
  [
    '6.1.30', [31], 0, 0, 2, 1,
    'Nguồn ghi nhận không khí trao đổi trong họ hàng dễ thiếu hòa khí hoặc nảy sinh tranh luận quan điểm khi cùng xử lý việc chung.',
    'Lắng nghe góc nhìn của các thế hệ trước khi góp ý và thống nhất nguyên tắc rõ ràng cho công việc chung trong họ.',
  ],
  [
    '6.1.31', [27, 28], 0, 0, 0, 0,
    'Nguồn đánh giá đây là dấu hiệu thuận về nề nếp tinh thần, không khí gia đình ôn hòa và dễ duy trì sự gắn kết tốt đẹp trong họ hàng.',
    'Tiếp tục vun đắp các sinh hoạt sum họp định kỳ để giữ điểm tựa tinh thần vững vàng cho cả gia đình.',
  ],
  [
    '6.1.45', [16, 17], [3, 8], 130, 0, 0,
    'Nguồn ghi nhận tổ hợp này tạo nền tinh thần khá thuận lợi, điều kiện họ hàng có nét vững vàng và mở ra nhiều cơ hội nâng đỡ khi cần.',
    'Biết trân trọng điểm tựa từ truyền thống gia đình đi đôi với việc chủ động rèn luyện năng lực tự lập của riêng mình.',
  ],
];

const DT_R: readonly DRow[] = [
  [
    '7.16', [15], 0, 0, 3, 1,
    'Nguồn lưu ý khả năng thừa hưởng sẵn nền nhà đất từ gia đình thường không nhiều, hành trình ổn định chỗ ở thiên về tự tay xoay xở và tích góp.',
    'Chủ động lập kế hoạch tiết kiệm dài hạn cho mục tiêu an cư thay vì đặt kỳ vọng vào phần tài sản có sẵn.',
    'cách đọc thay đổi khi cung có Tuần hoặc Triệt án ngữ làm đổi chiều tác động của sao',
  ],
  [
    '7.20', [25, 26], 0, 0, 0, 0,
    'Nguồn đánh giá đây là tín hiệu thuận cho điều kiện không gian sống khang trang, môi trường xung quanh chỉn chu và dễ gặp người hỗ trợ khi tính chuyện nhà cửa.',
    'Chú trọng chọn môi trường sống văn minh và tham khảo ý kiến người giàu kinh nghiệm trước khi chốt quyết định mua hoặc sửa nhà.',
  ],
  [
    '7.28', [27, 28], 0, 0, 0, 0,
    'Nguồn mô tả dấu hiệu thuận về nơi ăn chốn ở thoáng rộng, thẩm mỹ gọn gàng và mang lại cảm giác yên ổn cho đời sống hằng ngày.',
    'Duy trì thói quen chăm chút không gian sống ngăn nắp, thoáng sáng để nâng đỡ tinh thần và nhịp sinh hoạt gia đình.',
  ],
];

const TB_R: readonly DRow[] = [
  [
    '12.20', [21, 22], 0, 0, 0, 0,
    'Nguồn ghi nhận tín hiệu thuận về khả năng có người phối hợp, giới thiệu cơ hội hoặc cùng chia sẻ nguồn lực giúp mở rộng dòng thu nhập.',
    'Xây dựng mạng lưới cộng tác minh bạch về quyền lợi và trách nhiệm để biến sự hỗ trợ thành kết quả tài chính bền vững.',
  ],
  [
    '12.21', [32, 33], 0, 0, 4, 0,
    'Nguồn đánh giá đây là điểm sáng thuận lợi cho khả năng tạo nguồn thu ổn định và giữ lại phần tích lũy sau khi cân đối chi tiêu.',
    'Duy trì kỷ luật trích lập khoản tích lũy định kỳ ngay khi có thu nhập thay vì đợi đến cuối kỳ mới giữ lại.',
    'chỉ giữ nguyên khi cung không gặp các sao hao tán lớn hay Địa Không, Địa Kiếp đi kèm',
  ],
  [
    '12.42', [33, 45, 15], 0, 0, 3, 0,
    'Nguồn nêu tín hiệu có thể nhận phần thừa hưởng hoặc nền tảng tài sản để lại từ gia tộc trong những bối cảnh chuyển giao của gia đình.',
    'Giữ sự minh bạch trong trao đổi chuyện tài sản gia đình và vẫn duy trì nguồn thu độc lập để chủ động cuộc sống.',
    'chỉ áp dụng khi Hóa Lộc đồng cung trực tiếp với Tang Môn và Đà La tại cung',
  ],
  [
    '12.48', [27, 28, 53], 0, 0, 2, 0,
    'Nguồn ghi nhận dấu hiệu thuận cho việc kế thừa nền tảng tài sản hoặc kinh nghiệm tích lũy vững vàng từ các thế hệ đi trước.',
    'Kết hợp việc gìn giữ nền tảng sẵn có với kế hoạch quản trị tài chính cẩn trọng để giá trị bền lâu theo thời gian.',
  ],
  [
    '12.51', [43, 31], [1], 0, 2, 0,
    'Nguồn gợi ý năng lực nổi bật về tay nghề chuyên môn, kỹ thuật hoặc chế tác tinh xảo, rất thuận để tạo dựng thu nhập từ năng lực thực chất.',
    'Đầu tư nâng cao chiều sâu kỹ năng chuyên môn và chuẩn hóa quy trình làm việc để tăng giá trị thù lao bền vững.',
  ],
  [
    '12.55', [44, 19], 0, 0, 3, 1,
    'Nguồn cảnh báo rủi ro hao hụt tài chính khá nhanh nếu quyết định đầu tư vội vàng hoặc đặt cược quá lớn vào các kênh thiếu an toàn.',
    'Ưu tiên duy trì quỹ dự phòng thanh khoản và đặt hạn mức rủi ro rõ ràng trước mọi khoản chi lớn hay hợp tác đầu tư.',
    'chỉ áp dụng khi Thiên Không và Địa Kiếp cùng cư trực tiếp tại cung',
  ],
];

const QL_R: readonly DRow[] = [
  [
    '8.25', [14], [4, 7], 64, 5, 0,
    'Nguồn đánh giá tổ hợp này thể hiện bản lĩnh vững vàng, dám nhận và xử lý trọn vẹn các đầu việc khó trong môi trường áp lực cao để gây dựng uy tín.',
    'Chủ động nhận các bài toán vận hành phức tạp nơi năng lực giải quyết vấn đề được đo bằng kết quả rõ ràng.',
  ],
  [
    '8.44', [46], [11], 546, 2, 0,
    'Nguồn ghi nhận phong cách làm việc quyết đoán, sẵn sàng đảm nhận công việc đòi hỏi sự bản lĩnh và nhờ đó tạo được vị thế đáng tin cậy.',
    'Phát huy tính quyết đoán đúng lúc đi kèm việc trao đổi minh bạch quy trình với đội nhóm để giữ sự đồng thuận lâu dài.',
    'chỉ áp dụng khi Thiên Lương đồng cung trực tiếp với Phá Toái tại Tỵ, Sửu hoặc Dậu',
  ],
];

function runD(
  p: P,
  pf: PalaceFactsBundle,
  rows: readonly DRow[],
  g: Bag,
  ps?: readonly P[],
  yearBranch?: string | number,
): void {
  const psSlug = sb(g, p);
  const chartPalaces = ps ?? [p];
  for (const [sec, stI, mjI, brM, mc, dirI, mean, cue, fl] of rows) {
    if (brM && !inM(brM, p)) continue;
    const nt = mc === 1 || mc === 3, nk = mc === 5, all = mc === 2 || mc === 3 || mc === 5;
    if (nt ? tt(p) : nk ? (tt(p) || rs(p, 20)) : mc === 4 ? !clr(p, HAO_KK) : !clr(p)) continue;
    if (mjI && !mjI.every((i) => mj(p, i))) continue;
    // Tân Biên §8.29 verification for Phá Toái (index 46): verify directly from lunar birth year branch
    const hit = stI
      .filter((i) => (i === 46 ? palaceHasTanBienPhaToai(chartPalaces, p, yearBranch) : rs(p, i)))
      .map(nm);
    if (all ? hit.length !== stI.length : !hit.length) continue;
    const f = [...(mjI ? mjI.map(nm) : []), ...hit];
    const placementPalace =
      hit.includes('Phá Toái') && !rs(p, 46)
        ? { ...p, minorStars: [...p.minorStars, { name: 'Phá Toái' }] }
        : p;
    emit(g, sec, psSlug, pn(p), f.join('–'), dp(g, placementPalace, f), mean, cue, cite(g, p, pf, f), dirI, nt ? 2 : nk ? 3 : 0, fl);
  }
}

const pol = (
  p: P,
  pf: PalaceFactsBundle,
  g: Bag,
  sec: string,
  stI: number[],
  brM: number,
  mD: string,
  cD: string,
  mH: string,
  cH: string,
) => {
  if (tt(p)) return;
  const hit = hf(p, stI);
  if (!hit.length) return;
  const d = inM(brM, p);
  emit(
    g,
    sec,
    `${d ? 'd' : 'h'}-${sb(g, p)}`,
    pn(p),
    hit.join('–'),
    dp(g, p, hit),
    d ? mD : mH,
    d ? cD : cH,
    cite(g, p, pf, hit),
    d ? 2 : 1,
    2,
    '',
    `${hit.join('–')} (${d ? 'Đắc' : 'Hãm'}) tại ${pn(p)}`,
  );
};

// ===========================================================================
// A. BẢN THÂN (13)
// ===========================================================================
export function extractWave3BanThanRules(
  ctx: Wave3BanThanContext,
  kit = WAVE3_DEFAULT_HELPER_KIT,
): ExpandedExtractorOutput {
  const g = mkBag(kit);
  if (!ctx.hourKnown) return ret(g);
  const {
    palacesByBranch: ps, menh: m, phucDuc: pd, lunarYearStemVi: ly,
    lunarSeasonVi: ls, lunarMonth: lm, shichenBranchVi: sbV, shichenBranch: sbN,
    napAmElementVi: naE, napAmVi: naV, thanFactId: tFid, lunarStemFactId: lFid,
  } = ctx;
  const mPf = m ? cf(g, m, ctx.menhPf) : undefined;
  const pdPf = pd ? cf(g, pd, ctx.phucDucPf) : undefined;
  const than = fT(ps, ctx.than);

  if (m && mPf) {
    const ms = sb(g, m), mY = bi(m) % 2 === 0, mB = bv(m), pid = pfId(mPf);
    const emM = (
      sec: string, suf: string, tm: string, pl: string, mn: string, cu: string,
      fi: readonly string[], dr: DirI = 2, ex: ExI = 1, fl = '', cd?: string,
    ) => emit(g, sec, suf, PM, tm, pl, mn, cu, fi, dr, ex, fl, cd);

    const si = ly ? STEMS.indexOf(ly) : -1;
    if (si >= 0) {
      const sY = si % 2 === 0, th = sY === mY, lb = th ? TL : NL, pfx = `Can năm sinh ${ly}, cung Mệnh tại ${mB}`;
      const sf = lFid ?? mFct(g, 'lunar-year-stem', `Can năm sinh ${ly}`, { stemVi: ly! });
      const mean = th
        ? `Cực ${sY ? 'Dương' : 'Âm'} của can năm sinh trùng với vị trí ${mY ? 'Dương' : 'Âm'} của cung Mệnh (${TL}), tạo thêm độ nâng đỡ nền tảng cho tổng thể lá số.`
        : `Cực ${sY ? 'Dương' : 'Âm'} của can năm sinh khác với vị trí ${mY ? 'Dương' : 'Âm'} của cung Mệnh (${NL}), gợi ý giai đoạn khởi đầu thường cần thêm thời gian thích nghi hoàn cảnh.`;
      const cue = th
        ? 'Xem đây là yếu tố hỗ trợ nền khi đối chiếu cùng các chính tinh cư trực tiếp tại cung Mệnh.'
        : 'Chủ động rèn sự linh hoạt trước các thay đổi môi trường để giữ nhịp tiến triển ổn định lâu dài.';
      emM(
        '4.1.2', `${th ? 't' : 'n'}-${ms}`, 'Âm Dương thuận–nghịch', `${pfx}.`, mean, cue,
        [pid, sf], 2, 1, 'chỉ mang tính khung nền Âm Dương theo can năm sinh và chi cung Mệnh, không thay thế bộ sao chính tại cung', `${pfx}: ${lb}`,
      );
    }

    const ni = napI(naE, naV);
    if (ni >= 0) {
      const ne = FE[ni]!, bmL = `Bản Mệnh hành ${ne}`, nf = mFct(g, 'nap-am-element', bmL);
      const ix = SVBT[ni]!.indexOf(bi(m).toString(16));
      if (ix >= 0) {
        const st = SVBT_N[ix]!;
        const rS = ix === 3 && !m.voChinhDieu
          ? ma(m).find((s) => { const j = mIdx(s); return j >= 0 && isBr(s.brightness) && (+MJ_E[j]! + 1) % 5 === ni; })
          : undefined;
        const msg = rS
          ? `Tuy ngũ hành Bản Mệnh ${ne} đóng tại ${mB} (${st}), nhưng có ${rS.name} sáng tương sinh cho Bản Mệnh, hình thành thế Tuyệt xứ phùng sinh giúp chuyển hóa khó khăn thành sức bật.`
          : `Ngũ hành Bản Mệnh ${ne} an tại cung Mệnh ${mB} rơi vào thế ${st}: ${SVBT_M[ix]!}`;
        const cue = rS
          ? `Tận dụng thế chuyển hóa từ ${rS.name} bằng cách giữ sự kiên trì khi gặp bước ngoặt để tìm lối mở mới.`
          : SVBT_C[ix]!;
        emM(
          '4.1.3', `svbt-${ix}-${ms}`, 'Tứ thế cung Mệnh',
          rS ? `${dot(dp(g, m, [rS.name]))}; ${bmL}.` : `Cung Mệnh tại ${mB}, ${bmL}.`,
          msg, cue, rS ? cite(g, m, mPf, [rS.name], [nf]) : [pid, nf], 2, 1, '', `Mệnh ${st} (${mB})`,
        );
      }
      if (!m.voChinhDieu && ma(m).length) {
        const pi = +BR_E[bi(m)]!, pe = FE[pi]!;
        const pk = (fn: (e: number) => boolean) => ma(m).find((s) => { const j = mIdx(s); return j >= 0 && fn(+MJ_E[j]!); });
        const c1 = pk((e) => (pi + 1) % 5 === e && (e + 1) % 5 === ni);
        const c2 = !c1 ? pk((e) => (pi + 2) % 5 === e || (e + 2) % 5 === ni) : undefined;
        const ch = c1 ?? c2 ?? pk((e) => (e + 1) % 5 === pi || (ni + 1) % 5 === e);
        if (ch) {
          const seIdx = +MJ_E[mIdx(ch)]!, se = FE[seIdx]!;
          const khacParts: string[] = [];
          if ((pi + 2) % 5 === seIdx) khacParts.push(`${pe} khắc ${se}`);
          if ((seIdx + 2) % 5 === ni) khacParts.push(`${se} khắc ${ne}`);
          const snParts: string[] = [];
          const hasSinhNhapChi = (seIdx + 1) % 5 === pi;
          const hasBanMenhSinhXuat = (ni + 1) % 5 === seIdx;
          if (hasSinhNhapChi) {
            snParts.push(`chính tinh sinh nhập cho địa chi cung Mệnh (${ch.name} hành ${se} sinh ${mB} hành ${pe})`);
          }
          if (hasBanMenhSinhXuat) {
            snParts.push(`Bản Mệnh Nạp Âm hành ${ne} sinh xuất cho chính tinh ${ch.name} hành ${se}`);
          }
          const napAmTag = naV ? `Nạp Âm ${naV} (hành ${ne})` : `Nạp Âm hành ${ne}`;
          const mean = c1
            ? `Địa chi cung Mệnh ${mB} hành ${pe} sinh chính tinh ${ch.name} hành ${se} và ${ch.name} tiếp tục sinh Bản Mệnh ${napAmTag} theo mạch tương sinh liên hoàn — nội lực dễ bộc lộ tự nhiên và đồng điệu với hoàn cảnh.`
            : c2
              ? `Địa chi cung Mệnh ${mB} hành ${pe} cùng chính tinh ${ch.name} hành ${se} và Bản Mệnh ${napAmTag} tạo thế tương khắc ${khacParts.join(' và ')} — khí chất dễ gặp ma sát ban đầu với hoàn cảnh nên cần rèn độ mềm dẻo để dung hòa.`
              : `Địa chi cung Mệnh ${mB} hành ${pe}, chính tinh ${ch.name} hành ${se} và Bản Mệnh ${napAmTag} vận hành theo thế ${snParts.join(' và ')} — sức bật ít bộc phát vội mà dày lên rõ rệt sau quá trình tích lũy bền bỉ.`;
          const cue = c1
            ? 'Phát huy sự đồng điệu này bằng cách chọn môi trường phù hợp sở trường và kiên trì theo đuổi hướng đã định.'
            : 'Chủ động điều chỉnh cách phản ứng khi gặp ma sát môi trường thay vì ép mọi việc đi theo một khuôn cứng.';
          emM(
            '4.1.3', `nh-${c1 ? 'thuan' : c2 ? 'khac' : 'sn'}-${ms}`, 'Ngũ hành Mệnh–Chính diệu',
            `${dot(dp(g, m, [ch.name]))}; ${bmL}.`, mean, cue, cite(g, m, mPf, [ch.name], [nf]),
          );
        }
      }
    }

    const sIdx = ls ? SEAS.indexOf(ls) : lm != null && lm >= 1 && lm <= 12 ? ((lm - 1) / 3) | 0 : -1;
    const shI = sbV ? BR.indexOf(sbV) : sbN != null && sbN >= 0 && sbN < 12 ? sbN : -1;
    if (shI >= 0) {
      const shV = BR[shI]!, gP = `Giờ sinh ${shV}, cung Mệnh tại ${mB}`;
      if (sIdx >= 0 && ((TGIO[sIdx]! >> shI) & 1)) {
        const sea = SEAS[sIdx]!, mG = `Mùa ${sea}, giờ ${shV}`;
        emM(
          '16.2', `${sg(g, sea)}-${sg(g, shV)}`, 'Thuận giờ sinh', `${mG}, cung Mệnh tại ${mB}.`,
          `Theo bảng phân mùa cổ điển, sinh vào mùa ${sea} gặp giờ ${shV} thuộc nhóm thuận giờ sinh, mang lại điểm cộng nhẹ về nhịp thích nghi và nền tảng sức bền.`,
          'Coi đây là một yếu tố nền bổ trợ khi đánh giá tổng thể lá số, luôn đọc kết hợp cùng hệ sao chính tại cung Mệnh.',
          [pid, mFct(g, 'season-hour', mG, { branchVi: shV })],
        );
      }
      const th = (shI % 2 === 0) === mY, lb = th ? TL : NL;
      const mean = th
        ? `Tương quan giờ sinh ${shV} – cung Mệnh tại ${mB} đồng cực Âm Dương (xét riêng theo chi giờ sinh, độc lập với trục Âm Dương Thuận Lý theo năm sinh), giúp phản xạ tức thời dễ ăn nhịp với xu hướng nền của bản mệnh.`
        : `Tương quan giờ sinh ${shV} – cung Mệnh tại ${mB} trái cực Âm Dương (xét riêng theo chi giờ sinh, khác trục Âm Dương Thuận Lý tính theo năm sinh), tạo độ lệch nhịp giữa phản xạ tức thời và xu hướng nền nên cần thêm trải nghiệm thực tế để ổn định hướng đi.`;
      const cue = th
        ? `Tận dụng độ ăn khớp giữa nhịp phản xạ giờ ${shV} và cung Mệnh ${mB} để giữ tiến độ rõ ràng theo trục chính tinh thủ cung.`
        : `Nhận diện độ lệch nhịp giữa phản xạ tức thời giờ ${shV} và nền cung Mệnh ${mB} để tránh vội chốt quyết định lớn khi tâm thế còn dao động.`;
      emM(
        '16.3.1', `${th ? 't' : 'n'}-${ms}`, 'Tương quan giờ sinh – cung Mệnh', `${gP}.`, mean, cue,
        [pid, mFct(g, 'shichen-branch', `Giờ sinh ${shV}`, { branchVi: shV })], 2, 1,
        'chỉ xét tương quan cực Âm Dương giữa chi giờ sinh và chi cung Mệnh (tầng phụ độc lập với trục Âm Dương theo năm sinh)',
        `${gP}: ${lb}`,
      );
    }

    if (mj(m, 0, true) && pClr(m)) {
      const zv = ST[0]!, zD = dot(dp(g, m, [zv]));
      if (inM(130, m)) {
        const pv = byB(ps, bi(m) - 1), nx = byB(ps, bi(m) + 1);
        const flk = (i: number, j: number) => (pv && nx ? (rs(pv, i) && rs(nx, j) ? [pv, nx] as const : rs(nx, i) && rs(pv, j) ? [nx, pv] as const : 0) : 0);
        const tp = flk(21, 22), df = flk(51, 52);
        if (tp && df) {
          emM(
            '19.2.1', `kdp-${ms}`, 'Kim Dư Phù Giá', `${zD}; hai cung giáp có đủ Tả Phụ, Hữu Bật, Thiếu Dương và Thiếu Âm.`,
            'Nguồn xếp thế Tử Vi thủ Mệnh được Tả Phụ, Hữu Bật cùng Thiếu Dương, Thiếu Âm giáp hai bên vào cách Kim Dư Phù Giá, biểu thị môi trường bao bọc hài hòa và dễ có người nâng đỡ.',
            'Trân trọng sự đồng hành của đội ngũ và giữ thái độ lắng nghe, công tâm để phát huy bền vững nguồn trợ lực xung quanh.',
            cite(g, m, mPf, [zv], [21, 22, 51, 52].map((i, k) => illF(g, k < 2 ? tp[k]! : df[k - 2]!, ST[i]!))),
            0, 0, 'chỉ giữ nguyên khi cung Mệnh không gặp sát tinh xâm phạm và đủ bốn sao giáp hai cung kề',
          );
        }
      }
      const qk = cSet(g, ps, m, tpI(bi(m)), [21, 22, 23, 24, 25, 26, 27, 28]);
      if (qk) {
        emM(
          '19.2.4', `qtkh-${ms}`, 'Quân Thần Khánh Hội', `${zD}; tam phương tứ chính hội đủ 8 cát tinh phò tá.`,
          'Nguồn xếp thế Tử Vi thủ Mệnh hội đủ bộ cát tinh phò tá vào cách Quân Thần Khánh Hội, gợi năng lực dẫn dắt hệ thống tốt đi kèm tri thức và sự đồng hành đắc lực.',
          'Phát huy vai trò điều phối trên nền tảng tôn trọng chuyên môn của cộng sự và chia sẻ thành quả minh bạch.',
          cite(g, m, mPf, [zv, ...qk.loc], qk.ext),
          0, 0, 'chỉ giữ nguyên khi cung Mệnh sạch sát tinh và hội đủ 8 cát tinh trong tam phương tứ chính',
        );
      }
    }

    if (!tt(m)) {
      const dm = (p: P | undefined, i: number, mask: number) =>
        Boolean(p && !tt(p) && inM(mask, p) && !p.voChinhDieu && ma(p).some((s) => s.name === ST[i] && fv(g, s.brightness) === 'Hãm'));
      const tpp = tpI(bi(m)).map((i) => byB(ps, i)), pv = byB(ps, bi(m) - 1), nx = byB(ps, bi(m) + 1);
      const tS = tpp.find((p) => dm(p, 2, 3841)), tM = tpp.find((p) => dm(p, 7, 124));
      const pr = tS && tM ? [tS, tM, 'thủ hoặc chiếu'] as const : dm(pv, 2, 3841) && dm(nx, 7, 124) ? [pv!, nx!, 'giáp cung'] as const : dm(nx, 2, 3841) && dm(pv, 7, 124) ? [nx!, pv!, 'giáp cung'] as const : 0;
      if (pr) {
        const loc: string[] = [], ext: string[] = [];
        const pos = (p: P, i: number) => (bi(p) === bi(m)
          ? (loc.push(ST[i]!), `${ST[i]} cư trực tiếp`)
          : (ext.push(illF(g, p, ST[i]!)), `${ST[i]} tại ${pn(p)} (${bv(p)}) ${pr[2]} ${ND}`));
        emM(
          '19.3.4', `nnth-${ms}`, 'Nhật Nguyệt Tàng Hung', `Cung Mệnh (${mB}): ${pos(pr[0], 2)}; ${pos(pr[1], 7)}.`,
          'Nguồn lưu ý thế Nhật Nguyệt cùng ở vị trí tối quanh cung Mệnh khiến giai đoạn đầu đời thường phải tự xoay xở nhiều và ít có sẵn điểm tựa bên ngoài.',
          'Tập trung rèn năng lực tự lập vững vàng, kiên trì tích lũy kinh nghiệm thực tế để từng bước cải thiện hoàn cảnh về sau.',
          cite(g, m, mPf, loc, ext),
          1, 2, 'không áp dụng khi Nhật Nguyệt ở vị trí sáng hoặc khi Tuần, Triệt làm đổi sắc thái phản sáng',
        );
      }
    }

    for (const t of than && bi(than) !== bi(m) ? [m, than] : [m]) {
      const tPf = bi(t) === bi(m) ? mPf : pd && bi(t) === bi(pd) ? pdPf : undefined;
      const kk = hf(t, [18, 19]), zt = inM(520, t) && mj(t, 0) && mj(t, 8) && kk.length > 0;
      const ptk = !zt && mj(t, 6) && (tt(t) || rs(t, 18) || rs(t, 44) || (t.tamKhongTypes?.length ?? 0) > 0);
      if (zt || ptk) {
        const st = zt ? [ST[0]!, ST[8]!, ...kk] : [ST[6]!, ...hf(t, [18, 44])], ext: string[] = [];
        if (bi(t) !== bi(m) && tFid) ext.push(tFid);
        if (ptk && t.tuanTrung) ext.push(mkMark(g, t, 'tuan-trung', tPf));
        if (ptk && t.trietLo) ext.push(mkMark(g, t, 'triet-lo', tPf));
        emit(
          g, '20.14', `${zt ? 'tt' : 'pk'}-${sg(g, pn(t))}-${sb(g, t)}`, bi(t) === bi(m) ? PM : pn(t),
          'Tinh thần ưa thanh tịnh', dp(g, t, st),
          'Nguồn mô tả nét tâm tính hướng nội, chuộng sự lắng đọng, suy tư sâu và coi trọng đời sống tinh thần yên tĩnh hơn ồn ào bề nổi; không mang hàm ý dự báo tôn giáo.',
          'Dành khoảng thời gian tĩnh lặng định kỳ để tái tạo năng lượng nội tâm và cân bằng áp lực công việc hằng ngày.',
          cite(g, t, tPf, st, ext), 2, 1,
        );
        break;
      }
    }
  }

  if (pd && pdPf) runD(pd, pdPf, PD_R, g);
  return ret(g);
}

// ===========================================================================
// B. TÀI–ĐIỀN (16)
// ===========================================================================
export function extractWave3TaiDienRules(
  ctx: Wave3TaiDienContext,
  kit = WAVE3_DEFAULT_HELPER_KIT,
): ExpandedExtractorOutput {
  const g = mkBag(kit), { palacesByBranch: ps, dienTrach: dt, taiBach: tb } = ctx;
  const dtPf = dt ? cf(g, dt, ctx.dienTrachPf) : undefined;
  const tbPf = tb ? cf(g, tb, ctx.taiBachPf) : undefined;

  if (dt && dtPf) {
    const ds = sb(g, dt);
    runD(dt, dtPf, DT_R, g);
    if (!tt(dt)) {
      const kk = hf(dt, [18, 19]), hl = hf(dt, [16, 17]);
      if (rs(dt, 14)) {
        const k = kk.length > 0, d = inM(1170, dt), f = k ? [ST[14]!, ...kk] : [ST[14]!];
        const mean = k
          ? 'Kình Dương đồng cung Không/Kiếp tại Điền Trạch tạo biên độ xáo trộn mạnh về chỗ ở, dễ phải thay đổi nơi cư trú hoặc phát sinh khoản sửa sang lớn nếu thiếu quỹ đệm.'
          : d
            ? 'Kình Dương tại Điền Trạch khiến chặng đầu tích lũy nhà đất phải tự xoay xở nhiều, song càng về sau càng có cơ sở tự tay gây dựng chỗ ở vững vàng.'
            : 'Kình Dương tại Điền Trạch tạo sức ép lên nền nhà đất, dễ phát sinh thay đổi chỗ ở hoặc khoản chi sửa sang ngoài dự tính trong quá trình tích lũy.';
        const cue = k
          ? 'Kiểm tra kỹ pháp lý, giữ tỷ lệ vay an toàn và ưu tiên phương án linh hoạt trước mọi quyết định mua bán nhà đất.'
          : d
            ? 'Kiên trì tích lũy từng bước cho mục tiêu an cư riêng thay vì kỳ vọng ổn định ngay từ giai đoạn đầu.'
            : 'Ưu tiên kế hoạch tài chính vững vàng, tránh dồn toàn bộ vốn liếng vào một giao dịch bất động sản duy nhất.';
        emit(
          g, '7.14', `k-${k ? 'kk' : d ? 'd' : 'h'}-${ds}`, PD, f.join('–'), dp(g, dt, f),
          mean, cue, cite(g, dt, dtPf, f), d && !k ? 2 : 1, 2, '', undefined, 'TB-II.7.14-KINH',
        );
      }
      if (hl.length) {
        const tv = inM(130, dt) && mj(dt, 3) && mj(dt, 8);
        const k = !tv && kk.length > 0;
        const f = tv ? [ST[3]!, ST[8]!, ...hl] : k ? [...hl, ...kk] : hl;
        const mean = tv
          ? 'Nguồn đánh giá tổ hợp này rất thuận cho khả năng tự tay tạo lập và mở rộng tài sản nhà đất theo thời gian nhờ sự quyết đoán kết hợp kỷ luật.'
          : k
            ? 'Nguồn cảnh báo rủi ro hao hụt nhà đất khá cao nếu giao dịch vội vàng hoặc chạy theo các quyết định thiếu kiểm chứng kỹ lưỡng.'
            : 'Nguồn gợi ý xu hướng rời nền nhà cũ của gia đình để tự lập và từng bước gây dựng không gian sống riêng theo cách của mình.';
        const cue = tv
          ? 'Tận dụng nhịp tích lũy thuận lợi đi kèm việc kiểm soát dòng tiền đều đặn để giữ tài sản bền vững.'
          : k
            ? 'Thẩm định kỹ giấy tờ, dòng tiền và tránh quyết định mua bán nhà đất trong tâm thế gấp gáp.'
            : 'Lập lộ trình tự chủ tài chính cho kế hoạch an cư riêng ngay từ sớm để giảm áp lực khi chuyển đổi chỗ ở.';
        emit(g, '7.17', `${tv ? 'tv' : k ? 'kk' : 's'}-${ds}`, PD, f.join('–'), dp(g, dt, f), mean, cue, cite(g, dt, dtPf, f), tv ? 0 : k ? 1 : 2, 2);
      }
      pol(
        dt, dtPf, g, '7.18', [18, 19], 2340,
        'Nhịp giao dịch nhà đất tại Điền Trạch diễn ra nhanh gọn nhưng biên độ thay đổi lớn, dễ mua nhanh bán nhanh nên cần chú trọng giữ bền.',
        'Xác định rõ mục tiêu ở lâu dài hay đầu tư ngắn hạn để có chiến lược giữ tài sản và quản trị rủi ro phù hợp.',
        'Nền tích lũy nhà đất tại Điền Trạch dễ gặp độ trễ và phát sinh khoản chi bất ngờ làm gián đoạn kế hoạch an cư nếu thiếu quỹ đệm riêng.',
        'Duy trì quỹ dự phòng riêng bên cạnh mục tiêu mua nhà để không bị động khi hoàn cảnh thay đổi bất ngờ.',
      );
    }
  }

  if (tb && tbPf) {
    const ts = sb(g, tb), lI = (p: P) => (rs(p, 32) ? 32 : rs(p, 33) ? 33 : 0);
    runD(tb, tbPf, TB_R, g);
    pol(
      tb, tbPf, g, '12.16', [16, 17], 124,
      'Nguồn mô tả dòng tiền có thể tăng lên khá nhanh trong những đợt thuận lợi nhưng cũng dễ chi ra nhanh nếu không tách riêng phần giữ lại.',
      'Thiết lập quy tắc tách quỹ tiết kiệm ngay khi nhận nguồn thu đột biến để tránh tiêu hao theo cảm hứng.',
      'Nguồn lưu ý dòng tiền dễ rơi vào trạng thái căng thẳng hoặc lên xuống thất thường, đòi hỏi sự thận trọng cao trong cân đối thu chi.',
      'Theo dõi sát các khoản chi định kỳ và giữ ngân sách gọn gàng để bảo vệ biên an toàn tài chính hằng tháng.',
    );
    pol(
      tb, tbPf, g, '12.17', [18, 19], 2340,
      'Nguồn ghi nhận khả năng nắm bắt cơ hội tạo thu nhập nhanh nhưng đi kèm biên độ biến động lớn, dễ tăng giảm mạnh giữa các giai đoạn.',
      'Áp dụng kỷ luật quản trị rủi ro chặt chẽ và đa dạng hóa phần tích lũy thay vì dồn hết vào một kênh biến động cao.',
      'Nguồn lưu ý dòng tiền dễ bị hụt bất ngờ do những khoản chi ngoài kế hoạch, khiến việc tích lũy đều đặn cần nhiều kỷ luật hơn.',
      'Duy trì quỹ dự phòng tối thiểu nhiều tháng chi phí và rà soát kỹ trước khi cam kết các khoản chi lớn.',
    );
    const hM = rs(tb, 36), lT = lI(tb);
    if (clr(tb, HAO_KK) && hM !== Boolean(lT)) {
      const aP = [4, 8, 6].map((d) => byB(ps, bi(tb) + d)).find((p) => p && (hM ? lI(p) : rs(p, 36)));
      if (aP) {
        const lS = nm(hM ? 36 : lT), aS = nm(hM ? lI(aP) : 36);
        emit(
          g, '12.44', `lm-${ts}`, PT, 'Lộc–Mã hội chiếu',
          `${dot(dp(g, tb, [lS]))}; ${aS} hội chiếu từ ${pn(aP)} (${bv(aP)}) ${ND}.`,
          'Nguồn đánh giá thế hội chiếu giữa tài lộc và dịch chuyển rất thuận cho hoạt động giao thương, mở rộng thị trường hoặc tìm nguồn thu gắn với di chuyển xa.',
          'Chủ động mở rộng kết nối công việc ra ngoài phạm vi quen thuộc và quản lý tốt chi phí đi lại, vận hành.',
          cite(g, tb, tbPf, [lS], [illF(g, aP, aS)]),
          0, 0, 'chỉ áp dụng cho thế hội chiếu khác cung và khi không gặp các sao hao tán hay Không–Kiếp đi kèm',
        );
      }
    }
    const ok = (p?: P) => !p || pClr(p, [49, 50]);
    if (
      dt && dtPf && !tt(dt) && inM(1170, tb) && !tb.voChinhDieu &&
      ma(tb).some((s) => s.name === ST[3] && fv(g, s.brightness) === 'Miếu') &&
      [tb, fP(ps, PM, ctx.menh), fT(ps, ctx.than)].every(ok)
    ) {
      const opp = byB(ps, bi(dt) + 6), src = mj(dt, 7, true) ? dt : opp && mj(opp, 7, true) ? opp : 0;
      if (src) {
        const isD = src === dt;
        const mFid = isD ? (dtPf.factIdByStarName.get(ST[7]!) ?? illF(g, dt, ST[7]!)) : illF(g, src, ST[7]!);
        emit(
          g, '20.3', `vn-${ts}`, PT, 'Tích lũy (Vũ–Nguyệt)',
          `${dot(dp(g, tb, [ST[3]!]))}; Thái Âm sáng tại ${pn(src)} (${bv(src)})${isD ? '' : ` chiếu Điền Trạch ${ND}`}.`,
          'Nguồn ghi nhận sự phối hợp thuận lợi giữa khả năng tạo thu và giữ của, tạo nền tảng tốt cho tích lũy bền bỉ về lâu dài mà không khẳng định mức tài sản cố định.',
          'Kiên trì chiến lược tích lũy đều đặn vào tài sản bền vững và duy trì kỷ luật quản trị tài chính dài hạn.',
          cite(g, tb, tbPf, [ST[3]!], [pfId(dtPf), mFid]),
          0, 0, 'chỉ giữ nguyên khi cụm cung liên quan không bị Song Hao hay sát tinh xâm phạm',
        );
      }
    }
  }
  return ret(g);
}

// ===========================================================================
// C. QUAN LỘC (11)
// ===========================================================================
export function extractWave3QuanLocRules(
  ctx: Wave3QuanLocContext,
  kit = WAVE3_DEFAULT_HELPER_KIT,
): ExpandedExtractorOutput {
  const g = mkBag(kit), { palacesByBranch: ps, quanLoc: ql } = ctx;
  const qPf = cf(g, ql, ctx.quanLocPf), qs = sb(g, ql), qTp = tpI(bi(ql));
  const menh = fP(ps, PM, ctx.menh), than = fT(ps, ctx.than), td = fP(ps, 'Thiên Di'), tb = fP(ps, PT);
  const emQ = (
    sec: string, suf: string, tm: string, pl: string, mn: string, cu: string,
    fi: readonly string[], dr: DirI = 0, ex: ExI = 0, cond?: string,
  ) => emit(g, sec, suf, PQ, tm, pl, mn, cu, fi, dr, ex, '', cond);

  runD(ql, qPf, QL_R, g, ps, ctx.lunarYearBranchIndex ?? ctx.lunarYearBranchVi); // 8.25, 8.44

  if (clr(ql)) {
    const pK = fIn(ps, qTp, 29), pH = fIn(ps, qTp, 30);
    if ((rs(ql, 29) || rs(ql, 30)) && pK && pH) {
      const d = inM(585, pK) && inM(585, pH);
      if (d || (inM(1300, pK) && inM(1300, pH))) {
        const z = cSet(g, ps, ql, qTp, [29, 30])!;
        emQ(
          '8.21', `${d ? 'd' : 'h'}-${qs}`, 'Thiên Khốc–Thiên Hư',
          `${dot(dp(g, ql, z.loc))}${z.ext.length ? HTP : '.'}`,
          d
            ? 'Nguồn ghi nhận khả năng suy xét sắc bén và năng lực lập luận chặt chẽ, rất hữu ích cho công việc tư vấn, pháp lý hoặc phân tích, đặc biệt vững hơn từ trung vận.'
            : 'Nguồn lưu ý công việc có thể gặp những giai đoạn phiền lòng, áp lực tinh thần hoặc trở ngại ngoài mong muốn khiến tiến độ chậm hơn dự tính.',
          d
            ? 'Rèn kỹ năng trình bày ngắn gọn, dựa trên dẫn chứng rõ ràng để biến khả năng lập luận thành uy tín nghề nghiệp.'
            : 'Chia nhỏ mục tiêu công việc và trao đổi sớm khi gặp vướng mắc để giảm áp lực tích tụ kéo dài.',
          cite(g, ql, qPf, z.loc, z.ext), d ? 0 : 1, 0,
          z.ext.length ? `Thiên Khốc–Thiên Hư hội chiếu tam phương tại ${PQ}` : undefined,
        );
      }
    }
    if (inM(130, ql) && mj(ql, 9) && mj(ql, 4)) {
      const z = cSet(g, ps, ql, qTp, [43]);
      if (z) {
        const loc = [ST[9]!, ST[4]!, ...z.loc];
        emQ(
          '8.24', `cdh-${qs}`, 'Cự–Đồng–Hình',
          `${dot(dp(g, ql, loc))}${z.ext.length ? HTP : '.'}`,
          'Nguồn nhấn mạnh vai trò quan trọng của người đi trước dìu dắt cùng sự tôn trọng quy chuẩn tổ chức trong quá trình tiến lên trên đường công việc.',
          'Chủ động tìm người cố vấn giàu kinh nghiệm và giữ kỷ luật tuân thủ quy trình để rút ngắn đường học việc.',
          cite(g, ql, qPf, loc, z.ext), 2, 0,
          z.ext.length ? `Cự Môn–Thiên Đồng tọa thủ ${PQ}, hội chiếu Thiên Hình từ tam phương tứ chính` : undefined,
        );
      }
    }
    for (const [sec, suf, brM, mjReq, req, nL, tm, mn, cu] of [
      [
        '8.27', `cndl-${qs}`, 1300, [1, 7, 4, 11], [23, 24, 21, 22], 0, 'Cơ–Nguyệt–Đồng–Lương',
        'Nguồn liên hệ tổ hợp hội tụ nhiều văn tinh và trợ lực này với các ngành chuyên môn giàu tính sư phạm hoặc chăm sóc chuyên sâu như giảng dạy và y khoa.',
        'Đối chiếu gợi ý này với sở thích học tập, nền tảng đào tạo và năng lực chuyên môn thực tế của chính bạn.',
      ],
      [
        '8.35', qs, 0, 0, [23, 24, 41, 27, 28], [23, 24, 41, 27, 28], 'Xương–Khúc–Tấu–Long–Phượng',
        'Nguồn ghi nhận tổ hợp văn tinh hội tụ gợi thiên hướng cảm thụ thẩm mỹ tinh tế, khả năng biểu đạt giàu sắc thái trong âm nhạc, nghệ thuật hoặc sáng tạo.',
        'Thử nghiệm đưa yếu tố thẩm mỹ, kể chuyện hoặc thiết kế vào công việc thực tế để kiểm chứng mức độ phù hợp.',
      ],
      [
        '8.42', qs, 0, 0, [39, 40, 37, 38], [37, 38], 'Thai–Tọa–Đào–Hồng',
        'Nguồn đánh giá tổ hợp này thuận cho việc sớm có cơ hội thể hiện năng lực trước tập thể và tạo được thiện cảm, sự đón nhận tích cực từ môi trường làm việc.',
        'Chủ động nắm bắt cơ hội trình bày kết quả công việc đi đôi với việc bồi đắp năng lực chuyên môn vững chắc.',
      ],
    ] as const) {
      if ((brM && !inM(brM, ql)) || (mjReq && !mjReq.some((i) => mj(ql, i))) || (nL && !nL.some((i) => rs(ql, i)))) continue;
      const mZ = mjReq ? cSet(g, ps, ql, qTp, mjReq, true) : { loc: [], ext: [] };
      const z = mZ ? cSet(g, ps, ql, qTp, req) : null;
      if (mZ && z) {
        const loc = [...new Set([...mZ.loc, ...z.loc])];
        const allExt = [...mZ.ext, ...z.ext];
        emQ(
          sec, suf, tm, `${dot(dp(g, ql, loc))}${allExt.length ? HTP : '.'}`, mn, cu,
          cite(g, ql, qPf, loc, allExt), 0, 0,
          allExt.length ? `${tm} hội chiếu tam phương tứ chính tại ${PQ}` : undefined,
        );
      }
    }
  }

  const seeds = [ql, menh, than].filter((p): p is P => Boolean(p));
  if (seeds.every((p) => !tt(p) && !rs(p, 20))) {
    const cIx = [...new Set(seeds.flatMap((p) => tpI(bi(p))))], qh = `Cung ${PQ} (${bv(ql)}) hội chiếu`;
    const vc = cSet(g, ps, ql, cIx, [21, 22, 23, 24, 25, 26, 35, 34, 33]);
    if (vc) {
      emQ(
        '20.8', `vc-${qs}`, 'Hướng Văn chức', `${qh} đủ 9 cát tinh phò tá.`,
        'Nguồn ghi nhận sự hội tụ đầy đủ của nhóm cát tinh học thuật và điều hành là dấu hiệu thuận cho các vai trò tri thức, quản trị hệ thống, nhưng không bảo đảm chức vị cố định.',
        'Ưu tiên môi trường coi trọng năng lực quản trị bài bản và chuẩn mực chuyên môn để phát huy thế mạnh tổ chức.',
        cite(g, ql, qPf, vc.loc, vc.ext), 0, 3,
      );
    }
    const mLb: string[] = [], aL: string[] = [], aE: string[] = [];
    for (const [lb, st] of [
      ['viết lách', [21, 22, 23, 24]],
      ['mỹ thuật', [21, 22, 27, 28, 37, 38, 39, 40]],
      ['âm nhạc và biểu diễn', [27, 28, 23, 24, 41, 42, 37, 38]],
    ] as const) {
      const z = cSet(g, ps, ql, cIx, st);
      if (!z) continue;
      mLb.push(lb);
      aL.push(...z.loc);
      aE.push(...z.ext);
    }
    if (mLb.length) {
      emQ(
        '20.9', `vn-${qs}`, 'Biệt tài văn nghệ', `${qh} cụm sao văn nghệ.`,
        `Nguồn gợi ý tiềm năng sáng tạo và cảm thụ nổi trội trong lĩnh vực ${mLb.join(' và ')}, đáng để đối chiếu với sở thích và trải nghiệm thực tế.`,
        `Dành thời gian thực hành đều đặn ở mảng ${mLb[0]!} để kiểm chứng khả năng phát triển thành kỹ năng mũi nhọn.`,
        cite(g, ql, qPf, aL, aE), 2, 3,
      );
    }
  }

  const emO = (sec: string, suf: string, tm: string, t: P, st: readonly string[], ex: 0 | 3, mn: string, cu: string) =>
    emQ(sec, suf, tm, dp(g, t, st), mn, cu, cite(g, t, bi(t) === bi(ql) ? qPf : undefined, st, [pfId(qPf)]), 2, ex);

  if (td && inM(1170, td) && mj(td, 3) && !tt(td) && !rs(td, 20)) {
    emO(
      '20.12', `vu-di-${sb(g, td)}`, 'Buôn bán (Vũ Khúc Thiên Di)', td, [ST[3]!], 3,
      'Nguồn ghi nhận dấu hiệu thuận cho khả năng giao thương, kinh doanh và tạo dựng uy tín thực tế khi bước ra thị trường bên ngoài.',
      'Chủ động mở rộng quan hệ khách hàng, đối tác ngoài môi trường quen thuộc và giữ chữ tín trong từng giao dịch.',
    );
  }
  const kkH = [menh, than, td, tb].find((p): p is P => Boolean(p && inM(2340, p) && !tt(p) && !rs(p, 20) && (rs(p, 18) || rs(p, 19))));
  if (kkH) {
    emO(
      '20.12', `kk-${sg(g, pn(kkH))}-${sb(g, kkH)}`, 'Buôn bán (Không/Kiếp Tứ Sinh)', kkH, hf(kkH, [18, 19]), 3,
      'Nguồn gợi ý sự nhạy bén với cơ hội kinh doanh và khả năng xoay chuyển linh hoạt, nhưng luôn đi kèm yêu cầu quản trị chặt vòng quay dòng tiền.',
      'Kiểm tra kỹ biên lợi nhuận và giới hạn rủi ro trước khi mở rộng quy mô buôn bán hoặc nhập hàng lớn.',
    );
  }
  for (const t of than && (!menh || bi(than) !== bi(menh)) ? [menh, than] : [menh]) {
    if (!t || !clr(t)) continue;
    const vp = inM(2080, t) && mj(t, 3) && mj(t, 13), lp = inM(8, t) && mj(t, 5) && mj(t, 13);
    if (vp || lp) {
      const pr = vp ? [ST[3]!, ST[13]!] : [ST[5]!, ST[13]!];
      emO(
        '20.13', `${vp ? 'vp' : 'lp'}-${sg(g, pn(t))}-${sb(g, t)}`, `Kỹ nghệ (${pr.join('–')})`, t, pr, 0,
        'Nguồn gợi ý thế mạnh rõ nét về kỹ thuật, chế tác, cơ khí hoặc công nghệ nơi sự tỉ mỉ và khả năng giải quyết bài toán thực tế được đề cao.',
        'Tập trung trau dồi tay nghề chuyên sâu và xây dựng sản phẩm cụ thể để khẳng định giá trị nghề nghiệp.',
      );
      break;
    }
  }
  return ret(g);
}

// ===========================================================================
// D. THEO NĂM (2: III.2.2, III.3.2.39)
// ===========================================================================
export function extractWave3AnnualRules(
  ctx: Wave3AnnualContext,
  kit = WAVE3_DEFAULT_HELPER_KIT,
): ExpandedExtractorOutput {
  const g = mkBag(kit), extra: string[] = [], { annual: a, scopeFactId: sf, minorPalace: mp, targets } = ctx;
  if (Number.isInteger(a.targetYear) && a.tieuHanPalaceBranch != null && mp) {
    const mpPf = cf(g, mp, ctx.minorPf);
    const mpMajors = !mp.voChinhDieu ? ma(mp).map((s) => s.name) : [];
    const extraRefIds: string[] = [sf];
    const daiHanTarget = targets.find((t) => t.scopeSlug === 'dai-han');
    const daiHanPalace = daiHanTarget?.palace;
    if (daiHanPalace && bi(daiHanPalace) !== bi(mp)) {
      extraRefIds.push(pfId(cf(g, daiHanPalace, daiHanTarget.pf)));
    }
    const lnBranchVi =
      a.luuNienPalaceBranch != null && a.luuNienPalaceBranch >= 0 && a.luuNienPalaceBranch < 12
        ? BR[a.luuNienPalaceBranch]
        : undefined;
    const lnTargetPalace =
      a.luuNienPalaceBranch != null
        ? targets.find((t) => bi(t.palace) === a.luuNienPalaceBranch)?.palace
        : undefined;
    if (lnBranchVi && a.luuNienPalaceBranch !== bi(mp) && (!daiHanPalace || a.luuNienPalaceBranch !== bi(daiHanPalace))) {
      extraRefIds.push(
        mFct(g, `ln-branch-${a.targetYear}-${sg(g, lnBranchVi)}`, `Lưu Niên năm ${a.targetYear} tại chi ${lnBranchVi}`, {
          branchVi: lnBranchVi,
        }),
      );
    }
    const starAxisVi =
      mpMajors.length > 0
        ? `mang trục ${mpMajors.join(' – ')}`
        : 'ở thế Vô Chính Diệu phải mượn lực đối cung';
    const dhLinkVi = daiHanPalace
      ? bi(daiHanPalace) === bi(mp)
        ? `trùng ngay nền Đại hạn ${pn(daiHanPalace)} (${bv(daiHanPalace)})`
        : (bi(daiHanPalace) - bi(mp) + 12) % 12 === 6
          ? `xung chiếu trực tiếp với nền Đại hạn ${pn(daiHanPalace)} (${bv(daiHanPalace)})`
          : (bi(daiHanPalace) - bi(mp) + 12) % 12 === 4 || (bi(daiHanPalace) - bi(mp) + 12) % 12 === 8
            ? `hội tam hợp cùng nền Đại hạn ${pn(daiHanPalace)} (${bv(daiHanPalace)})`
            : `đặt trên nền Đại hạn ${pn(daiHanPalace)} (${bv(daiHanPalace)})`
      : '';
    const lnLinkVi = lnBranchVi
      ? lnTargetPalace
        ? `phối cùng Lưu Niên tại ${pn(lnTargetPalace)} (${lnBranchVi})`
        : `phối cùng trục Lưu Niên chi ${lnBranchVi}`
      : '';
    const bridgeTail = [dhLinkVi, lnLinkVi].filter(Boolean).join(', ');
    emit(
      g, '3.2.2', `tieu-han-${a.targetYear}-${sb(g, mp)}`, pn(mp),
      `Khung Tiểu hạn ${a.targetYear} tại ${pn(mp)} (${bv(mp)})`,
      `Tiểu hạn năm ${a.targetYear} — Cung ${pn(mp)} (${bv(mp)}) ${starAxisVi}.`,
      `Tiểu hạn năm ${a.targetYear} đóng tại ${pn(mp)} (${bv(mp)}) ${starAxisVi}${bridgeTail ? `, ${bridgeTail}` : ''} — đóng vai trò khung nhịp thực thi xuyên suốt 12 tháng, giúp tiết chế biên độ dao động giữa các tháng thuận và tháng áp lực trên trục hành động của bản mệnh.`,
      `Bám sát trọng tâm cung ${pn(mp)} (${bv(mp)}) trong suốt năm ${a.targetYear} để phân bổ kế hoạch từng quý, không đảo hướng đột ngột chỉ vì biến động đơn lẻ của một tháng.`,
      mpMajors.length > 0 ? cite(g, mp, mpPf, mpMajors, extraRefIds) : [...extraRefIds, pfId(mpPf)],
      2, 1,
    );
  }
  for (const { scopeLabelVi: slv, scopeSlug: ssg, palace: p, pf: rPf } of targets) {
    if (!rs(p, 47) || !pClr(p)) continue;
    const pf = cf(g, p, rPf), hTT = mj(p, 10), hHA = rs(p, 43) && rs(p, 48);
    const palaceMajors = !p.voChinhDieu ? ma(p).map((s) => s.name) : [];
    const baseStars = [47, ...(hTT ? [10] : []), ...(hHA ? [43, 48] : [])].map(nm);
    const f = [...new Set([...palaceMajors, ...baseStars])];
    const bonusClause = [
      hTT ? 'có Thiên Tướng đồng cung càng củng cố thêm uy tín dẫn dắt' : '',
      hHA ? 'có Thiên Hình cùng Quốc Ấn phối hợp càng thuận cho vị thế điều hành' : '',
    ].filter(Boolean).join(', ');
    const tgCue = hTT
      ? `Giữ chuẩn mực công tâm trên trục Thiên Tướng hội Tướng Quân tại ${pn(p)} (${bv(p)}) khi đứng mũi chịu sào, tránh để sự cương quyết biến thành cứng nhắc.`
      : hHA
        ? `Kết hợp kỷ luật Thiên Hình – Quốc Ấn cùng nét chủ động của sao trợ lực Tướng Quân tại ${pn(p)} (${bv(p)}) để chốt ranh giới quyền hạn rõ ràng trước khi mở rộng việc lớn.`
        : `Phát huy nét quyết đoán bổ trợ của sao trợ lực Tướng Quân tại ${pn(p)} (${bv(p)}) theo khung sao chính của cung, đồng thời đặt sẵn cơ chế phản biện để không đi quá đà.`;
    const tgTerm =
      hTT
        ? 'Thiên Tướng hội Tướng Quân nhập hạn'
        : palaceMajors.length > 0
          ? `${palaceMajors.join(' – ')} kèm Tướng Quân nhập hạn`
          : `Sao trợ lực Tướng Quân tại ${pn(p)}`;
    const tgMeaning =
      palaceMajors.length > 0
        ? `Dưới nền chính tinh ${palaceMajors.join(' – ')} tại ${pn(p)} (${bv(p)}), sao trợ lực Tướng Quân góp thêm dấu ấn chủ động, tinh thần quyết đoán và uy tín điều hành trong giai đoạn nhập hạn${bonusClause ? `; đồng thời ${bonusClause}` : ''}.`
        : `Tại cung ${pn(p)} (${bv(p)}), sao trợ lực Tướng Quân góp dấu ấn chủ động, tinh thần quyết đoán và uy tín điều hành trong giai đoạn nhập hạn${bonusClause ? `; đồng thời ${bonusClause}` : ''}.`;
    if (!extra.length) extra.push('TB-III.2.1', 'TB-III.3.1');
    emit(
      g, '3.3.2.39', `${ssg}-${sb(g, p)}`, pn(p),
      tgTerm,
      `${slv} — ${dp(g, p, f)}`,
      tgMeaning,
      tgCue,
      cite(g, p, pf, f, [sf]),
      0, 0, 'chỉ áp dụng khi cung nhập hạn sạch Tuần, Triệt và bảy sát tinh; hệ Toàn Thư có cách luận khác biệt riêng',
    );
  }
  return ret(g, extra);
}

// ===========================================================================
// Web parity adapters
// ===========================================================================
export const toWebGroundedNote = (r: EvidenceMatchedRule): Wave3WebGroundedNote => ({
  term: r.term, section: r.section.replace(/^(?:II|III)\./, ''), palace: r.palace, condition: r.conditionVi,
  placementVi: r.placementVi, flipConditionVi: r.flipConditionVi, ...(r.practicalCueVi ? { practicalCueVi: r.practicalCueVi } : {}),
  meaning: r.meaningVi, source: `${dot(r.sourceLabelVi)}.`, direction: r.direction,
});
export const toWebWealthReading = (r: EvidenceMatchedRule): Wave3WebWealthReading => ({
  palace: r.palace, star: r.term, section: r.section.replace(/^II\./, ''), reading: r.meaningVi,
  source: `${dot(r.sourceLabelVi)}. Đây là diễn ý.`, placementVi: r.placementVi, flipConditionVi: r.flipConditionVi, direction: r.direction,
});
export const toWebAnnualFocusNote = (r: EvidenceMatchedRule, targetYear: number, scopeLabelVi?: string): Wave3WebAnnualFocusNote => ({
  ...toWebGroundedNote(r), section: r.section,
  scopeLabelVi: scopeLabelVi ?? (r.placementVi.includes(' — ') ? r.placementVi.split(' — ')[0]! : `Tiểu hạn năm ${targetYear}`), targetYear,
});
