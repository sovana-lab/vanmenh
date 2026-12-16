/**
 * Wave 3: 42 clean 6-chapter Tân Biên (1956) Nam Phái rules (<20 KB minified).
 * Single table-driven, zero-PII, zero-external-dep source of truth for Web & Server.
 */
import type { EvidenceFact, EvidenceFactKind, EvidenceMatchedRule, IndependentDirection } from './groundedReadingTypes.js';
import type { ExpandedExtractorOutput } from './tanBienExpandedRules.js';
import type { TopicAnnualInput, TopicPalaceInput, TopicStarInput } from './topicEvidenceCore.js';
import type { ExpandedTopicHelperKit, PalaceFactsBundle } from './topicEvidenceExpandedTopics.js';

export type FiveElementVi = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';
export type LunarSeasonVi = 'Xuân' | 'Hạ' | 'Thu' | 'Đông';
type Blk = 'Tuần' | 'Triệt' | 'Kình Dương' | 'Hóa Kỵ';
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
// Packed tables & bitmask helpers
// ---------------------------------------------------------------------------
const sp = (s: string) => s.split('|');
const ST = sp(
  'Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|' +
  'Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Hóa Kỵ|Tả Phụ|Hữu Bật|Văn Xương|Văn Khúc|Thiên Khôi|Thiên Việt|Long Trì|Phượng Các|' +
  'Thiên Khốc|Thiên Hư|Thái Tuế|Lộc Tồn|Hóa Lộc|Hóa Quyền|Hóa Khoa|Thiên Mã|Đào Hoa|Hồng Loan|Tam Thai|Bát Tọa|Tấu Thư|Thiên Riêu|Thiên Hình|' +
  'Thiên Không|Tang Môn|Phá Toái|Tướng Quân|Quốc Ấn|Đại Hao|Tiểu Hao|Thiếu Dương|Thiếu Âm|Mộ',
);
const BR = sp('Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi');
const FE = sp('Mộc|Hỏa|Thổ|Kim|Thủy') as FiveElementVi[];
const BR_E = '420021123324', MJ_E = '20134124444034';
const STEMS = sp('Giáp|Ất|Bính|Đinh|Mậu|Kỷ|Canh|Tân|Nhâm|Quý');
const SVBT = sp('b308|263b|8095|5962|8095');
const SVBT_N = sp('Sinh địa|Vượng địa|Bại địa|Tuyệt địa');
const SVBT_M = sp('thuận phát triển bền.|dồi dào sức bật.|cần kỷ luật.|cần bồi nội lực.');
const SEAS = sp('Xuân|Hạ|Thu|Đông') as LunarSeasonVi[];
const TGIO = [560, 2184, 324, 1027];
const DIRS = sp('steady|friction|undetermined') as IndependentDirection[];
const B4 = sp('Tuần|Triệt|Kình Dương|Hóa Kỵ') as Blk[];
const BLKS: readonly (readonly Blk[] | undefined)[] = [undefined, B4, B4.slice(2), [B4[2]!]];
const BR_N = sp('Miếu|Vượng|Đắc|Bình|Hãm');
const SAT5 = [15, 16, 17, 18, 19], HAO_KK = [49, 50, 18, 19];
const SYS = 'tuvi-nam-phai' as const;
const PM = 'Mệnh', PQ = 'Quan Lộc', PT = 'Tài Bạch', PD = 'Điền Trạch';
const TL = 'thuận lý', NL = 'nghịch lý', ND = '(không tính như sao cư trực tiếp)', HTP = '; hội tam phương.';

const nm = (i: number) => ST[i]!;
const bi = (p: P) => p.branchIndex, bv = (p: P) => p.branchVi, pn = (p: P) => p.palaceName, ma = (p: P) => p.majorStars;
const sh = (s: TopicStarInput) => s.sihuaTransform, pfId = (pf: PalaceFactsBundle) => pf.palaceFactId;
const bp = (p: P) => ({ palace: pn(p), branchVi: bv(p) });
const inM = (m: number, p: P) => ((m >> bi(p)) & 1) !== 0;
const fb = (r?: string | null) => {
  const k = r?.trim();
  return !k ? undefined : 'MVDBH'.includes(k) ? BR_N['MVDBH'.indexOf(k)] : k.replace(/ (?:địa|hòa)$/, '');
};
const isBr = (r?: string | null) => /^[MVĐ]/.test(fb(r) ?? '');
const sl = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x';
const dot = (s: string) => s.replace(/\.$/, '');
const allS = (p: P) => [...ma(p), ...p.minorStars];
const tt = (p: P) => p.tuanTrung || p.trietLo;
const rs = (p: P, i: number) => { const k = ST[i]!; return p.trangSinhLabel === k || p.thaiTueLabel === k || allS(p).some((s) => s.name === k || sh(s) === k); };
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

function dDesc(p: P, f: readonly string[]): string {
  const al = allS(p), m = ma(p), o = m.filter((s) => !f.includes(s.name)).map((s) => s.name);
  const lb = f.map((k) => { const h = k.startsWith('Hóa ') ? (al.find((s) => sh(s) === k) ?? al.find((s) => s.name === k)) : al.find((s) => s.name === k || sh(s) === k), b = fb(h?.brightness); return !h ? k : k.startsWith('Hóa ') && h.name !== k ? `${k} (${h.name})` : `${h.name}${b ? ` (${b})` : ''}`; });
  return `Cung ${pn(p)} (${bv(p)}): ${lb.join(', ')} cư trực tiếp (${o.length ? `đồng cung ${o.join(', ')}` : m.length ? 'đơn thủ' : 'VCD'}).`;
}
const dFlip = (spF?: string, ex?: readonly Blk[]) => {
  const a = B4.filter((b) => !(ex ?? []).includes(b));
  return `Đổi luận: ${spF ? `${spF}; ` : ''}${a.length ? `gặp ${a.join('/')}, ` : ''}sao mượn, đổi chi/sáng/giờ/phái.`;
};
function dCollect(p: P): PalaceFactsBundle {
  const ps = sl(pn(p)), pid = `tuvi:palace:${ps}`, map = new Map<string, string>(), m = bp(p);
  const facts: EvidenceFact[] = [mkFct(pid, 'palace_placement', pn(p), m)];
  let hk: string | undefined;
  const add = (s: TopicStarInput, k: string, sk?: boolean) => {
    const nmS = s.name, tf = sh(s);
    if (sk && map.has(nmS)) return;
    const id = `tuvi:${k}:${ps}:${sl(nmS)}`;
    if (!map.has(nmS)) map.set(nmS, id);
    if (nmS === ST[20] || tf === ST[20]) hk = id;
    facts.push(stFct(id, p, nmS, nmS, fb(s.brightness), tf));
  };
  ma(p).forEach((s) => add(s, 'major'));
  p.minorStars.forEach((s) => add(s, 'minor'));
  if (p.trangSinhLabel) add({ name: p.trangSinhLabel }, 'ring', true);
  if (p.thaiTueLabel) add({ name: p.thaiTueLabel }, 'tue', true);
  if (p.tuanTrung) facts.push(mkFct(`tuvi:mark:${ps}:tuan-trung`, 'palace_mark', B4[0]!, m));
  if (p.trietLo) facts.push(mkFct(`tuvi:mark:${ps}:triet-lo`, 'palace_mark', B4[1]!, m));
  return { facts, palaceFactId: pid, factIdByStarName: map, ...(hk ? { hoaKyFactId: hk } : {}) };
}
export const WAVE3_DEFAULT_HELPER_KIT: ExpandedTopicHelperKit = {
  slugifyId: sl, formatBrightnessVi: fb, describePalacePlacement: dDesc, buildFlipCondition: dFlip,
  collectPalaceFacts: dCollect, buildPalaceBlockers: () => ({ blockers: [], abstentionReasonVi: '' }),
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
  for (const s of stars) { const r = s === ST[20] ? s : host(p, s), id = (r === ST[20] ? pf?.hoaKyFactId : pf?.factIdByStarName.get(r)) ?? illF(g, p, s); if (!out.includes(id)) out.push(id); }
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
  g: Bag, sec: string, suf: string, pal: string, term: string, place: string, mean: string, fids: readonly string[],
  dirI: DirI = 0, exI: ExI = 0, fl = '', cond?: string, sid?: Wave3SourceId,
): void {
  const i3 = sec.startsWith('3.'), num = i3 ? sec.slice(2) : sec, full = `${i3 ? 'III' : 'II'}.${num}`;
  g.r.push({
    ruleId: `TB-${num}-${suf}`, system: SYS, section: full, sourceId: sid ?? (`TB-${full}` as Wave3SourceId),
    sourceLabelVi: `Tử Vi Đẩu Số Tân Biên, phần ${i3 ? 'III' : 'II'} mục ${num}`, palace: pal, term,
    conditionVi: cond ?? `${term} tại ${pal}`, placementVi: place, flipConditionVi: g.k.buildFlipCondition(fl || undefined, BLKS[exI]),
    meaningVi: `${mean} Tham khảo.`, direction: DIRS[dirI]!, status: 'matched', factIds: fids,
  });
}

// Direct-palace table: [sec, stI[], mjI[]|0, brMask(0=any), mc(0:any+clr 1:any+nt 2:all+clr 3:all+nt 4:any+loc 5:all+nk), dirI, mean, fl?]
type DRow = readonly [string, readonly number[], readonly number[] | 0, number, 0 | 1 | 2 | 3 | 4 | 5, DirI, string, string?];
const PD_R: readonly DRow[] = [
  ['6.1.17', [18, 19], 0, 2340, 0, 2, 'Đầu trắc trở sau hanh thông; họ hàng xa.', 'chặn Hãm'],
  ['6.1.28', [29, 30], 0, 0, 1, 1, 'Dễ nặng nề, trách móc trong họ hàng.'],
  ['6.1.30', [31], 0, 0, 2, 1, 'Họ hàng dễ thiếu hòa khí, tranh luận.'],
  ['6.1.31', [27, 28], 0, 0, 0, 0, 'Thuận nề nếp tinh thần, hòa khí.'],
  ['6.1.45', [16, 17], [3, 8], 130, 0, 0, 'Nền tinh thần thuận, dễ gặp cơ hội.'],
];
const DT_R: readonly DRow[] = [
  ['7.16', [15], 0, 0, 3, 1, 'Khó thừa hưởng sẵn, tự lo chỗ ở.', '7.32 đảo cực'],
  ['7.20', [25, 26], 0, 0, 0, 0, 'Thuận không gian sống khang trang.'],
  ['7.28', [27, 28], 0, 0, 0, 0, 'Nhà cửa thoáng rộng, chỉn chu.'],
];
const TB_R: readonly DRow[] = [
  ['12.20', [21, 22], 0, 0, 0, 0, 'Dễ có người phối hợp, hỗ trợ thu nhập.'],
  ['12.21', [32, 33], 0, 0, 4, 0, 'Thuận thu nhập và tích lũy.', 'chặn Hao/Không–Kiếp'],
  ['12.42', [33, 45, 15], 0, 0, 3, 0, 'Tín hiệu thừa hưởng từ gia tộc.', 'chỉ Hóa Lộc'],
  ['12.48', [27, 28, 53], 0, 0, 2, 0, 'Thuận kế thừa từ thế hệ trước.'],
  ['12.51', [43, 31], [1], 0, 2, 0, 'Khéo kỹ thuật/thủ công, thuận thu.'],
  ['12.55', [44, 19], 0, 0, 3, 1, 'Rủi ro hao hụt, cần quỹ dự phòng.', 'Thiên Không+Kiếp'],
];
const QL_R: readonly DRow[] = [
  ['8.25', [14], [4, 7], 64, 5, 0, 'Bản lĩnh vững, xử lý việc khó, tạo uy tín.'],
  ['8.44', [46], [11], 546, 2, 0, 'Quyết đoán, gánh việc khó, tạo uy tín.', 'chỉ Phá Toái (không Phá Quân)'],
];
function runD(p: P, pf: PalaceFactsBundle, rows: readonly DRow[], g: Bag): void {
  const ps = sb(g, p);
  for (const [sec, stI, mjI, brM, mc, dirI, mean, fl] of rows) {
    if (brM && !inM(brM, p)) continue;
    const nt = mc === 1 || mc === 3, nk = mc === 5, all = mc === 2 || mc === 3 || mc === 5;
    if (nt ? tt(p) : nk ? (tt(p) || rs(p, 20)) : mc === 4 ? !clr(p, HAO_KK) : !clr(p)) continue;
    if (mjI && !mjI.every((i) => mj(p, i))) continue;
    const hit = hf(p, stI);
    if (all ? hit.length !== stI.length : !hit.length) continue;
    const f = [...(mjI ? mjI.map(nm) : []), ...hit];
    emit(g, sec, ps, pn(p), f.join('–'), dp(g, p, f), mean, cite(g, p, pf, f), dirI, nt ? 2 : nk ? 3 : 0, fl);
  }
}
const pol = (p: P, pf: PalaceFactsBundle, g: Bag, sec: string, stI: number[], brM: number, mD: string, mH: string) => {
  if (tt(p)) return;
  const hit = hf(p, stI);
  if (!hit.length) return;
  const d = inM(brM, p);
  emit(g, sec, `${d ? 'd' : 'h'}-${sb(g, p)}`, pn(p), hit.join('–'), dp(g, p, hit), d ? mD : mH, cite(g, p, pf, hit), d ? 2 : 1, 2, '', `${hit.join('–')} (${d ? 'Đắc' : 'Hãm'}) tại ${pn(p)}`);
};

// ===========================================================================
// A. BẢN THÂN (13)
// ===========================================================================
export function extractWave3BanThanRules(ctx: Wave3BanThanContext, kit = WAVE3_DEFAULT_HELPER_KIT): ExpandedExtractorOutput {
  const g = mkBag(kit);
  if (!ctx.hourKnown) return ret(g);
  const { palacesByBranch: ps, menh: m, phucDuc: pd, lunarYearStemVi: ly, lunarSeasonVi: ls, lunarMonth: lm, shichenBranchVi: sbV, shichenBranch: sbN, napAmElementVi: naE, napAmVi: naV, thanFactId: tFid, lunarStemFactId: lFid } = ctx;
  const mPf = m ? cf(g, m, ctx.menhPf) : undefined, pdPf = pd ? cf(g, pd, ctx.phucDucPf) : undefined, than = fT(ps, ctx.than);

  if (m && mPf) {
    const ms = sb(g, m), mY = bi(m) % 2 === 0, mB = bv(m), pid = pfId(mPf);
    const emM = (sec: string, suf: string, tm: string, pl: string, mn: string, fi: readonly string[], dr: DirI = 2, ex: ExI = 1, fl = '', cd?: string) =>
      emit(g, sec, suf, PM, tm, pl, mn, fi, dr, ex, fl, cd);
    const si = ly ? STEMS.indexOf(ly) : -1;
    if (si >= 0) {
      const sY = si % 2 === 0, th = sY === mY, lb = th ? TL : NL, pfx = `Can ${ly}, Mệnh ${mB}`;
      const sf = lFid ?? mFct(g, 'lunar-year-stem', `Can ${ly}`, { stemVi: ly! });
      emM('4.1.2', `${th ? 't' : 'n'}-${ms}`, 'Âm Dương thuận–nghịch', `${pfx}.`, `${sY ? 'Dương' : 'Âm'} cư ${mY ? 'Dương' : 'Âm'} vị (${lb}): ${th ? 'bổ trợ nền.' : 'cần thích nghi đầu.'}`, [pid, sf], 2, 1, 'L2582 sót chữ', `${pfx}: ${lb}`);
    }
    const ni = napI(naE, naV);
    if (ni >= 0) {
      const ne = FE[ni]!, bmL = `Bản Mệnh ${ne}`, nf = mFct(g, 'nap-am-element', bmL), ix = SVBT[ni]!.indexOf(bi(m).toString(16));
      if (ix >= 0) {
        const st = SVBT_N[ix]!, rS = ix === 3 && !m.voChinhDieu ? ma(m).find((s) => { const j = mIdx(s); return j >= 0 && isBr(s.brightness) && (+MJ_E[j]! + 1) % 5 === ni; }) : undefined;
        const msg = rS ? `${rS.name} sáng sinh Bản Mệnh (Tuyệt xứ phùng sinh).` : SVBT_M[ix]!;
        emM('4.1.3', `svbt-${ix}-${ms}`, 'Tứ thế cung Mệnh', rS ? `${dot(dp(g, m, [rS.name]))}; ${bmL}.` : `Mệnh ${mB}, ${bmL}.`, `${ne} tại ${mB} (${st}): ${msg}`, rS ? cite(g, m, mPf, [rS.name], [nf]) : [pid, nf], 2, 1, '', `Mệnh ${st} (${mB})`);
      }
      if (!m.voChinhDieu && ma(m).length) {
        const pi = +BR_E[bi(m)]!, pe = FE[pi]!;
        const pk = (fn: (e: number) => boolean) => ma(m).find((s) => { const j = mIdx(s); return j >= 0 && fn(+MJ_E[j]!); });
        const c1 = pk((e) => (pi + 1) % 5 === e && (e + 1) % 5 === ni), c2 = !c1 ? pk((e) => (pi + 2) % 5 === e || (e + 2) % 5 === ni) : undefined;
        const ch = c1 ?? c2 ?? pk((e) => (e + 1) % 5 === pi || (ni + 1) % 5 === e);
        if (ch) {
          const rel = `(${pe}–${FE[+MJ_E[mIdx(ch)]!]}–${ne})`;
          emM('4.1.3', `nh-${c1 ? 'thuan' : c2 ? 'khac' : 'sn'}-${ms}`, 'Ngũ hành Mệnh–Chính diệu', `${dot(dp(g, m, [ch.name]))}; ${bmL}.`, c1 ? `Tương sinh liên hoàn ${rel}: ${TL}.` : `${rel} ${c2 ? 'tương khắc' : 'sinh ngược'} (${NL}).`, cite(g, m, mPf, [ch.name], [nf]));
        }
      }
    }
    const sIdx = ls ? SEAS.indexOf(ls) : lm != null && lm >= 1 && lm <= 12 ? ((lm - 1) / 3) | 0 : -1;
    const shI = sbV ? BR.indexOf(sbV) : sbN != null && sbN >= 0 && sbN < 12 ? sbN : -1;
    if (shI >= 0) {
      const shV = BR[shI]!, gP = `Giờ ${shV}, Mệnh ${mB}`;
      if (sIdx >= 0 && ((TGIO[sIdx]! >> shI) & 1)) {
        const sea = SEAS[sIdx]!, mG = `Mùa ${sea}, giờ ${shV}`;
        emM('16.2', `${sg(g, sea)}-${sg(g, shV)}`, 'Thuận giờ sinh', `${mG}, Mệnh ${mB}.`, 'Thuận giờ sinh (Mệnh Vượng).', [pid, mFct(g, 'season-hour', mG, { branchVi: shV })]);
      }
      const th = (shI % 2 === 0) === mY, lb = th ? TL : NL;
      emM('16.3.1', `${th ? 't' : 'n'}-${ms}`, 'Giờ sinh–cung Mệnh', `${gP}.`, `${th ? 'Cùng' : 'Khác'} cực (${lb}).`, [pid, mFct(g, 'shichen-branch', `Giờ ${shV}`, { branchVi: shV })], 2, 1, '', `${gP}: ${lb}`);
    }
    if (mj(m, 0, true) && pClr(m)) {
      const zv = ST[0]!, zD = dot(dp(g, m, [zv]));
      if (inM(130, m)) {
        const pv = byB(ps, bi(m) - 1), nx = byB(ps, bi(m) + 1);
        const flk = (i: number, j: number) => (pv && nx ? (rs(pv, i) && rs(nx, j) ? [pv, nx] as const : rs(nx, i) && rs(pv, j) ? [nx, pv] as const : 0) : 0);
        const tp = flk(21, 22), df = flk(51, 52);
        if (tp && df) emM('19.2.1', `kdp-${ms}`, 'Kim Dư Phù Giá', `${zD}; giáp Tả–Hữu, Thiếu Dương–Âm.`, 'Thế bao bọc hài hòa, có trợ lực.', cite(g, m, mPf, [zv], [21, 22, 51, 52].map((i, k) => illF(g, k < 2 ? tp[k]! : df[k - 2]!, ST[i]!))), 0, 0, 'sạch sát');
      }
      const qk = cSet(g, ps, m, tpI(bi(m)), [21, 22, 23, 24, 25, 26, 27, 28]);
      if (qk) emM('19.2.4', `qtkh-${ms}`, 'Quân Thần Khánh Hội', `${zD}; hội 8 cát tinh.`, 'Hội tụ dẫn dắt, tri thức, trợ lực.', cite(g, m, mPf, [zv, ...qk.loc], qk.ext), 0, 0, 'sạch sát');
    }
    if (!tt(m)) {
      const dm = (p: P | undefined, i: number, mask: number) =>
        Boolean(p && !tt(p) && inM(mask, p) && !p.voChinhDieu && ma(p).some((s) => s.name === ST[i] && fv(g, s.brightness) === 'Hãm'));
      const tpp = tpI(bi(m)).map((i) => byB(ps, i)), pv = byB(ps, bi(m) - 1), nx = byB(ps, bi(m) + 1);
      const tS = tpp.find((p) => dm(p, 2, 3841)), tM = tpp.find((p) => dm(p, 7, 124));
      const pr = tS && tM ? [tS, tM, 'thủ/chiếu'] as const : dm(pv, 2, 3841) && dm(nx, 7, 124) ? [pv!, nx!, 'giáp'] as const : dm(nx, 2, 3841) && dm(pv, 7, 124) ? [nx!, pv!, 'giáp'] as const : 0;
      if (pr) {
        const loc: string[] = [], ext: string[] = [];
        const pos = (p: P, i: number) => (bi(p) === bi(m) ? (loc.push(ST[i]!), `${ST[i]} Hãm trực tiếp`) : (ext.push(illF(g, p, ST[i]!)), `${ST[i]} Hãm ${pn(p)} (${bv(p)}) ${pr[2]} ${ND}`));
        emM('19.3.4', `nnth-${ms}`, 'Nhật Nguyệt Tàng Hung', `Mệnh (${mB}): ${pos(pr[0], 2)}; ${pos(pr[1], 7)}.`, 'Đầu đời cần tự xoay xở, kiên trì xây nền.', cite(g, m, mPf, loc, ext), 1, 2, 'loại Sửu/Mùi sáng; Tuần/Triệt đảo');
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
        emit(g, '20.14', `${zt ? 'tt' : 'pk'}-${sg(g, pn(t))}-${sb(g, t)}`, bi(t) === bi(m) ? PM : pn(t), 'Tinh thần ưa thanh tịnh', dp(g, t, st), 'Hướng nội, ưa thanh tịnh; không dự báo tôn giáo.', cite(g, t, tPf, st, ext), 2, 1);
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
export function extractWave3TaiDienRules(ctx: Wave3TaiDienContext, kit = WAVE3_DEFAULT_HELPER_KIT): ExpandedExtractorOutput {
  const g = mkBag(kit), { palacesByBranch: ps, dienTrach: dt, taiBach: tb } = ctx;
  const dtPf = dt ? cf(g, dt, ctx.dienTrachPf) : undefined, tbPf = tb ? cf(g, tb, ctx.taiBachPf) : undefined;

  if (dt && dtPf) {
    const ds = sb(g, dt);
    runD(dt, dtPf, DT_R, g);
    if (!tt(dt)) {
      const kk = hf(dt, [18, 19]), hl = hf(dt, [16, 17]);
      if (rs(dt, 14)) {
        const k = kk.length > 0, d = inM(1170, dt), f = k ? [ST[14]!, ...kk] : [ST[14]!];
        emit(g, '7.14', `k-${k ? 'kk' : d ? 'd' : 'h'}-${ds}`, PD, f.join('–'), dp(g, dt, f), k ? 'Nhà đất dễ biến động.' : d ? 'Trước biến động sau tự dựng.' : 'Khó giữ nhà đất bền.', cite(g, dt, dtPf, f), d && !k ? 2 : 1, 2, '', undefined, 'TB-II.7.14-KINH');
      }
      if (hl.length) {
        const tv = inM(130, dt) && mj(dt, 3) && mj(dt, 8), k = !tv && kk.length > 0, f = tv ? [ST[3]!, ST[8]!, ...hl] : k ? [...hl, ...kk] : hl;
        emit(g, '7.17', `${tv ? 'tv' : k ? 'kk' : 's'}-${ds}`, PD, f.join('–'), dp(g, dt, f), tv ? 'Thuận tự dựng nhà đất.' : k ? 'Dễ hao nếu vội.' : 'Rời nền cũ tự lập.', cite(g, dt, dtPf, f), tv ? 0 : k ? 1 : 2, 2);
      }
      pol(dt, dtPf, g, '7.18', [18, 19], 2340, 'Mua bán nhanh, cần giữ bền.', 'Khó tích lũy sớm, cần dự phòng.');
    }
  }

  if (tb && tbPf) {
    const ts = sb(g, tb), lI = (p: P) => (rs(p, 32) ? 32 : rs(p, 33) ? 33 : 0);
    runD(tb, tbPf, TB_R, g);
    pol(tb, tbPf, g, '12.16', [16, 17], 124, 'Kiếm nhanh chi nhanh, cần tách quỹ.', 'Dòng tiền căng, cần kỷ luật chi.');
    pol(tb, tbPf, g, '12.17', [18, 19], 2340, 'Thu nhanh, biến động, cần quản trị rủi ro.', 'Dòng tiền dễ hụt, cần dự phòng.');
    const hM = rs(tb, 36), lT = lI(tb);
    if (clr(tb, HAO_KK) && hM !== Boolean(lT)) {
      const aP = [4, 8, 6].map((d) => byB(ps, bi(tb) + d)).find((p) => p && (hM ? lI(p) : rs(p, 36)));
      if (aP) {
        const lS = nm(hM ? 36 : lT), aS = nm(hM ? lI(aP) : 36);
        emit(g, '12.44', `lm-${ts}`, PT, 'Lộc–Mã hội chiếu', `${dot(dp(g, tb, [lS]))}; ${aS} hội chiếu từ ${pn(aP)} (${bv(aP)}) ${ND}.`, 'Thuận giao thương, mở rộng xa.', cite(g, tb, tbPf, [lS], [illF(g, aP, aS)]), 0, 0, 'tách 12.39; chặn Hao/Kiếp');
      }
    }
    const ok = (p?: P) => !p || pClr(p, [49, 50]);
    if (dt && dtPf && !tt(dt) && inM(1170, tb) && !tb.voChinhDieu && ma(tb).some((s) => s.name === ST[3] && fv(g, s.brightness) === 'Miếu') && [tb, fP(ps, PM, ctx.menh), fT(ps, ctx.than)].every(ok)) {
      const opp = byB(ps, bi(dt) + 6), src = mj(dt, 7, true) ? dt : opp && mj(opp, 7, true) ? opp : 0;
      if (src) {
        const isD = src === dt, mFid = isD ? (dtPf.factIdByStarName.get(ST[7]!) ?? illF(g, dt, ST[7]!)) : illF(g, src, ST[7]!);
        emit(g, '20.3', `vn-${ts}`, PT, 'Tích lũy (Vũ–Nguyệt)', `${dot(dp(g, tb, [ST[3]!]))}; Thái Âm sáng ${pn(src)} (${bv(src)})${isD ? '' : ` chiếu Điền Trạch ${ND}`}.`, 'Thuận tích lũy bền; không khẳng định giàu.', cite(g, tb, tbPf, [ST[3]!], [pfId(dtPf), mFid]), 0, 0, 'sạch Hao/sát');
      }
    }
  }
  return ret(g);
}

// ===========================================================================
// C. QUAN LỘC (11)
// ===========================================================================
export function extractWave3QuanLocRules(ctx: Wave3QuanLocContext, kit = WAVE3_DEFAULT_HELPER_KIT): ExpandedExtractorOutput {
  const g = mkBag(kit), { palacesByBranch: ps, quanLoc: ql } = ctx;
  const qPf = cf(g, ql, ctx.quanLocPf), qs = sb(g, ql), qTp = tpI(bi(ql));
  const menh = fP(ps, PM, ctx.menh), than = fT(ps, ctx.than), td = fP(ps, 'Thiên Di'), tb = fP(ps, PT);
  const emQ = (sec: string, suf: string, tm: string, pl: string, mn: string, fi: readonly string[], dr: DirI = 0, ex: ExI = 0) =>
    emit(g, sec, suf, PQ, tm, pl, mn, fi, dr, ex);

  runD(ql, qPf, QL_R, g); // 8.25, 8.44

  if (clr(ql)) {
    const pK = fIn(ps, qTp, 29), pH = fIn(ps, qTp, 30);
    if ((rs(ql, 29) || rs(ql, 30)) && pK && pH) {
      const d = inM(585, pK) && inM(585, pH);
      if (d || (inM(1300, pK) && inM(1300, pH))) {
        const z = cSet(g, ps, ql, qTp, [29, 30])!;
        emQ('8.21', `${d ? 'd' : 'h'}-${qs}`, 'Thiên Khốc–Thiên Hư', `${dot(dp(g, ql, z.loc))}${z.ext.length ? HTP : '.'}`, d ? 'Mạnh lập luận (pháp lý/tư vấn), vững trung vận.' : 'Dễ phiền lòng, trở ngại.', cite(g, ql, qPf, z.loc, z.ext), d ? 0 : 1);
      }
    }
    if (inM(130, ql) && mj(ql, 9) && mj(ql, 4)) {
      const z = cSet(g, ps, ql, qTp, [43]);
      if (z) {
        const loc = [ST[9]!, ST[4]!, ...z.loc];
        emQ('8.24', `cdh-${qs}`, 'Cự–Đồng–Hình', `${dot(dp(g, ql, loc))}${z.ext.length ? HTP : '.'}`, 'Nhấn vai trò cố vấn, dìu dắt, quy chuẩn.', cite(g, ql, qPf, loc, z.ext), 2);
      }
    }
    for (const [sec, suf, brM, mjReq, req, nL, tm, mn] of [
      ['8.27', `cndl-${qs}`, 1300, [1, 7, 4, 11], [23, 24, 21, 22], 0, 'Cơ–Nguyệt–Đồng–Lương', 'Gợi nghề chuyên môn: y khoa, giảng dạy.'],
      ['8.35', qs, 0, 0, [23, 24, 41, 27, 28], [23, 24, 41, 27, 28], 'Xương–Khúc–Tấu–Long–Phượng', 'Thiên hướng thẩm mỹ, âm nhạc, nghệ thuật.'],
      ['8.42', qs, 0, 0, [39, 40, 37, 38], [37, 38], 'Thai–Tọa–Đào–Hồng', 'Sớm có cơ hội thể hiện, đón nhận.'],
    ] as const) {
      if ((brM && !inM(brM, ql)) || (mjReq && !mjReq.some((i) => mj(ql, i))) || (nL && !nL.some((i) => rs(ql, i)))) continue;
      const mZ = mjReq ? cSet(g, ps, ql, qTp, mjReq, true) : { loc: [], ext: [] };
      const z = mZ ? cSet(g, ps, ql, qTp, req) : null;
      if (mZ && z) {
        const loc = [...new Set([...mZ.loc, ...z.loc])];
        emQ(sec, suf, tm, `${dot(dp(g, ql, loc))}${HTP}`, mn, cite(g, ql, qPf, loc, [...mZ.ext, ...z.ext]));
      }
    }
  }
  const seeds = [ql, menh, than].filter((p): p is P => Boolean(p));
  if (seeds.every((p) => !tt(p) && !rs(p, 20))) {
    const cIx = [...new Set(seeds.flatMap((p) => tpI(bi(p))))], qh = `${PQ} (${bv(ql)}) hội`;
    const vc = cSet(g, ps, ql, cIx, [21, 22, 23, 24, 25, 26, 35, 34, 33]);
    if (vc) emQ('20.8', `vc-${qs}`, 'Hướng Văn chức', `${qh} đủ 9 cát tinh.`, 'Thuận vai trò tri thức/quản trị; không bảo đảm chức.', cite(g, ql, qPf, vc.loc, vc.ext), 0, 3);
    const mLb: string[] = [], aL: string[] = [], aE: string[] = [];
    for (const [lb, st] of [['viết lách', [21, 22, 23, 24]], ['mỹ thuật', [21, 22, 27, 28, 37, 38, 39, 40]], ['âm nhạc/biểu diễn', [27, 28, 23, 24, 41, 42, 37, 38]]] as const) {
      const z = cSet(g, ps, ql, cIx, st); if (!z) continue; mLb.push(lb); aL.push(...z.loc); aE.push(...z.ext);
    }
    if (mLb.length) emQ('20.9', `vn-${qs}`, 'Biệt tài văn nghệ', `${qh} cụm sao văn nghệ.`, `Gợi năng khiếu: ${mLb.join(' và ')}.`, cite(g, ql, qPf, aL, aE), 2, 3);
  }
  const emO = (sec: string, suf: string, tm: string, t: P, st: readonly string[], ex: 0 | 3, mn: string) =>
    emQ(sec, suf, tm, dp(g, t, st), mn, cite(g, t, bi(t) === bi(ql) ? qPf : undefined, st, [pfId(qPf)]), 2, ex);
  if (td && inM(1170, td) && mj(td, 3) && !tt(td) && !rs(td, 20)) emO('20.12', `vu-di-${sb(g, td)}`, 'Buôn bán (Vũ Thiên Di)', td, [ST[3]!], 3, 'Thế mạnh thương mại, mở rộng thu.');
  const kkH = [menh, than, td, tb].find((p): p is P => Boolean(p && inM(2340, p) && !tt(p) && !rs(p, 20) && (rs(p, 18) || rs(p, 19))));
  if (kkH) emO('20.12', `kk-${sg(g, pn(kkH))}-${sb(g, kkH)}`, 'Buôn bán (Không/Kiếp Tứ Sinh)', kkH, hf(kkH, [18, 19]), 3, 'Nhạy buôn bán, cần giữ dòng tiền.');
  for (const t of than && (!menh || bi(than) !== bi(menh)) ? [menh, than] : [menh]) {
    if (!t || !clr(t)) continue;
    const vp = inM(2080, t) && mj(t, 3) && mj(t, 13), lp = inM(8, t) && mj(t, 5) && mj(t, 13);
    if (vp || lp) {
      const pr = vp ? [ST[3]!, ST[13]!] : [ST[5]!, ST[13]!];
      emO('20.13', `${vp ? 'vp' : 'lp'}-${sg(g, pn(t))}-${sb(g, t)}`, `Kỹ nghệ (${pr.join('–')})`, t, pr, 0, 'Thế mạnh kỹ thuật, chế tác, công nghệ.');
      break;
    }
  }
  return ret(g);
}

// ===========================================================================
// D. THEO NĂM (2: III.2.2, III.3.2.39)
// ===========================================================================
export function extractWave3AnnualRules(ctx: Wave3AnnualContext, kit = WAVE3_DEFAULT_HELPER_KIT): ExpandedExtractorOutput {
  const g = mkBag(kit), extra: string[] = [], { annual: a, scopeFactId: sf, minorPalace: mp, targets } = ctx;
  if (Number.isInteger(a.targetYear) && a.tieuHanPalaceBranch != null && mp) {
    emit(g, '3.2.2', `tieu-han-${a.targetYear}-${sb(g, mp)}`, pn(mp), 'Phân tầng Tiểu–Lưu Nguyệt hạn', `Tiểu hạn năm ${a.targetYear} — Cung ${pn(mp)} (${bv(mp)}) làm nền 12 tháng.`, 'Tiểu hạn thuận dịu tháng khó; nền áp lực tiết giảm tháng đẹp.', [sf, pfId(cf(g, mp, ctx.minorPf))], 2, 1);
  }
  for (const { scopeLabelVi: slv, scopeSlug: ssg, palace: p, pf: rPf } of targets) {
    if (!rs(p, 47) || !pClr(p)) continue;
    const pf = cf(g, p, rPf), hTT = mj(p, 10), hHA = rs(p, 43) && rs(p, 48);
    const f = [47, ...(hTT ? [10] : []), ...(hHA ? [43, 48] : [])].map(nm);
    const bn = [hTT ? 'Thiên Tướng tăng uy tín' : '', hHA ? 'Hình–Quốc Ấn thuận vị thế' : ''].filter(Boolean).join('; ');
    if (!extra.length) extra.push('TB-III.2.1', 'TB-III.3.1');
    emit(g, '3.3.2.39', `${ssg}-${sb(g, p)}`, pn(p), 'Tướng Quân nhập hạn', `${slv} — ${dp(g, p, f)}`, `Chủ động, uy tín điều hành${bn ? ` (${bn})` : ''}.`, cite(g, p, pf, f, [sf]), 0, 0, 'chặn Tuần/Triệt & 7 sát; Toàn Thư khác');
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
