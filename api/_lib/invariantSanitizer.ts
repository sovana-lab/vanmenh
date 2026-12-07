import {
  BRANCHES_VI,
  STEMS_VI,
  floorMod,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import {
  ELEMENTS_VI,
  loadBaziAxiom,
  type BaziAxiomSpec,
  type BaziBranchInteractionIR,
  type BaziChartIR,
  type BaziDungThanSynthesisIR,
  type BaziInteractionsIR,
  type BaziLuuNienIR,
  type BaziLuuNguyetIR,
  type BaziPhuUcDungThanIR,
  type BaziPillarDetailIR,
  type BaziPillarPosition,
  type BaziSpecialPattern,
  type BaziStemInteractionIR,
  type BaziStrengthBreakdownIR,
  type BaziStrengthClass,
  type BaziThanSatEntryIR,
  type GengSihuaVariant,
  type ZiweiDongHanIR,
  type ZiweiLuuNienSihuaIR,
  type ZiweiNguyetHanEntryIR,
  type ZiweiThaiTueTuLinhIR,
} from 'sovana-kernel';
import type { ValidatedBirthInput } from './validation.js';

export const CANONICAL_INVARIANT_HOUR = 12;
export const CANONICAL_INVARIANT_MINUTE = 0;

/**
 * True when client-supplied hour/minute is an arbitrary placeholder
 * (user chose UNKNOWN or TIME_WINDOW and has not locked a Shichen branch).
 */
export function isUnconfirmedHourMode(input: ValidatedBirthInput): boolean {
  return (
    input.lockedShichenBranch === null &&
    (input.hourCertaintyMode === 'UNKNOWN' || input.hourCertaintyMode === 'TIME_WINDOW')
  );
}

/**
 * True when client-supplied hour/minute is an arbitrary placeholder
 * regardless of whether a Shichen branch has subsequently been locked.
 */
export function hasPlaceholderClockTime(input: ValidatedBirthInput): boolean {
  return input.hourCertaintyMode === 'UNKNOWN' || input.hourCertaintyMode === 'TIME_WINDOW';
}

/**
 * Canonicalize arbitrary dummy hour/minute to local 12:00 BEFORE any
 * ephemeris/solar-time/rectification computation.
 * Applies to all UNKNOWN/TIME_WINDOW profiles (even when lockedShichenBranch !== null)
 * so dummy clock values (e.g. 23:30 Late-Tý) can never shift the Day Pillar or bypass
 * target-Shichen adjustment, while preserving EXACT_TIME Late-Tý semantics 100%.
 */
export function canonicalizeBirthInputForInvariant(
  input: ValidatedBirthInput,
  forceCanonical = false,
): ValidatedBirthInput {
  if (!forceCanonical && !hasPlaceholderClockTime(input)) {
    return input;
  }
  return {
    ...input,
    hour: CANONICAL_INVARIANT_HOUR,
    minute: CANONICAL_INVARIANT_MINUTE,
  };
}

/**
 * Unified INVARIANT_ONLY gate shared identically by bundle.ts and expertQa.ts.
 */
export function shouldEnforceInvariantOnly(params: {
  input: ValidatedBirthInput;
  reqRectStatus: string | null;
  resolvedRectStatus: string | null;
  lockedBranch: number | null;
}): boolean {
  const { input, reqRectStatus, resolvedRectStatus, lockedBranch } = params;
  const hasUnconfirmedHour =
    lockedBranch === null &&
    (input.hourCertaintyMode === 'UNKNOWN' || input.hourCertaintyMode === 'TIME_WINDOW');
  return (
    hasUnconfirmedHour ||
    reqRectStatus === 'INVARIANT_INTERSECTION' ||
    resolvedRectStatus === 'INVARIANT_INTERSECTION'
  );
}

const E = ELEMENTS_VI;
const PHASE_BY_DIFF = [0, 2, 3, 4, 1] as const;
const TV: BaziStrengthClass = 'THAN_VUONG';
const TN: BaziStrengthClass = 'THAN_NHUOC';
const CB: BaziStrengthClass = 'CAN_BANG';
const HH = 'HOP_HOA';
const HB = 'HOP_BAN';
const TH = 'TAM_HOP';
const THO = 'TAM_HOI';
const LX = 'LUC_XUNG';
const LH = 'LUC_HOP';
const LH_MAP = [0, 0, 1, 2, 3, 4, 5, 5, 4, 3, 2, 1] as const;

const fmt = (tpl: string, ...a: string[]) => tpl.replace(/\{(\d)\}/g, (_, k) => a[+k] ?? '');
const strOf = (v: number): BaziStrengthClass => (v >= 5200 ? TV : v <= 4400 ? TN : CB);
const thGrp = (b: number) => [1, 2, 0, 3][b % 4]!;

interface Slot {
  pos: string;
  stem: number;
  branch: number;
}

function computePhuUc3(
  dmE: number,
  cls: BaziStrengthClass,
  sArr: readonly number[],
  tpls: Record<string, string>,
): BaziPhuUcDungThanIR {
  const sI = dmE;
  const rI = (dmE + 4) % 5;
  const oI = (dmE + 1) % 5;
  const wI = (dmE + 2) % 5;
  const fI = (dmE + 3) % 5;
  const thIdx: number[] = [];
  for (let i = 0; i < 5; i++) if (sArr[i]! < 800) thIdx.push(i);
  thIdx.sort((a, b) => sArr[a]! - sArr[b]!);
  const fav = (m: number) =>
    cls === TV ? m === oI || m === wI || m === fI : cls === TN ? m === rI || m === sI : true;
  let bS = -1;
  let bM = -1;
  let bT = -1;
  let bC = -1;
  for (let a = 0; a < 5; a++) {
    const b = (a + 2) % 5;
    const m = (a + 1) % 5;
    const c = sArr[a]! + sArr[b]! - sArr[m]!;
    if (sArr[a]! >= 2000 && sArr[b]! >= 2000 && sArr[m]! < 1200 && fav(m) && c > bC) {
      bS = a;
      bM = m;
      bT = b;
      bC = c;
    }
  }
  const desc = (xs: number[]) => xs.sort((a, b) => sArr[b]! - sArr[a]!);
  const a5 = [0, 1, 2, 3, 4];
  let method: BaziPhuUcDungThanIR['method'];
  let d: number;
  let h: number;
  let ks: number[];
  let tKey: string;
  if (bM >= 0) {
    method = 'THONG_QUAN';
    d = bM;
    tKey = 'thongQuan';
    if (cls === TV) {
      h = [bT, bS, oI, wI, fI].find((i) => i !== d && i !== rI && i !== sI)!;
      ks = [rI, sI];
    } else if (cls === TN) {
      h = [bT, bS, rI, sI].find((i) => i !== d && i !== fI && i !== wI && i !== oI)!;
      ks = desc([fI, wI, oI]).slice(0, 2);
    } else {
      const st = sArr[bS]! >= sArr[bT]! ? bS : bT;
      h = st === bS ? bT : bS;
      const rem = desc(a5.filter((i) => i !== d && i !== h && i !== st));
      ks = rem.length && sArr[rem[0]!]! >= 2000 ? [st, rem[0]!] : [st];
    }
  } else if (cls === TV) {
    method = 'PHU_UC';
    tKey = 'vuong';
    d = (sArr[rI]! >= 2500 && sArr[oI]! < 1200) || sArr[oI]! < 800 ? oI : desc([oI, wI, fI])[0]!;
    h = d === oI ? wI : d === wI ? oI : wI;
    ks = [rI, sI];
  } else if (cls === TN) {
    method = 'PHU_UC';
    tKey = 'nhuoc';
    d = sArr[wI]! >= 2600 && sArr[sI]! <= sArr[rI]! ? sI : rI;
    h = d === rI ? sI : rI;
    ks = desc([fI, wI, oI]).slice(0, 2);
  } else {
    method = 'CAN_BANG_DIEU_TIET';
    tKey = 'canBang';
    const rk = [oI, wI, rI, fI].sort((a, b) => sArr[a]! - sArr[b]!);
    d = rk[0]!;
    h = rk[1]!;
    ks = [desc(a5.filter((i) => i !== d && i !== h))[0]!];
  }
  const du = E[d]!;
  const hy = E[h]!;
  const ky = ks.map((i) => E[i]!);
  return {
    method,
    dungThanElementVi: du,
    hyThanElementVi: hy,
    kyThanElementsVi: ky,
    thieuHanhElementsVi: thIdx.map((i) => E[i]!),
    summaryVi: fmt(tpls[tKey] ?? '', du, hy, ky.join(', ')),
  };
}

function computeThanSat3(
  fps3: readonly BaziPillarDetailIR[],
  dm: number,
  yb: number,
  mb: number,
  db: number,
  ax: BaziAxiomSpec,
): BaziThanSatEntryIR[] {
  const cat = ax.thanSatCatalog;
  if (!cat) return [];
  const out: BaziThanSatEntryIR[] = [];
  let bm = 0;
  for (const p of fps3) bm |= 1 << p.pillar.branchIndex;
  const add = (
    nameVi: string,
    t0: number,
    t1: number,
    category: 'cat' | 'hung' | 'trung',
    meaningVi: string,
  ) => {
    if ((bm & ((1 << t0) | (t1 >= 0 ? 1 << t1 : 0))) === 0) return;
    const pos: BaziPillarPosition[] = [];
    const brVi: string[] = [];
    for (const p of fps3) {
      const b = p.pillar.branchIndex;
      if (b === t0 || b === t1) {
        pos.push(p.position);
        if (!brVi.includes(p.pillar.branchVi)) brVi.push(p.pillar.branchVi);
      }
    }
    out.push({ nameVi, pillarPositions: pos, branchesVi: brVi, category, meaningVi });
  };
  const dp = fps3[2]!;
  if (cat.khoiCuongLabels.includes(dp.pillar.labelVi)) {
    out.push({
      nameVi: 'Khôi Cương',
      pillarPositions: ['day'],
      branchesVi: [dp.pillar.branchVi],
      category: 'trung',
      meaningVi: cat.khoiCuongMeaningVi,
    });
  }
  for (let i = 0; i < cat.byStem.length; i++) {
    const [nm, ctg, rows, mng] = cat.byStem[i]!;
    const r = rows[dm]!;
    add(nm, r[0]!, r[1] ?? -1, ctg, mng);
    if (i === 6) add('Thiên Y', floorMod(mb - 1, 12), -1, 'cat', cat.thienYMeaningVi);
  }
  const yg = thGrp(yb);
  const dg = thGrp(db);
  for (const [nm, ctg, row, mng] of cat.byTamHop) add(nm, row[yg]!, row[dg]!, ctg, mng);
  return out;
}

function detectInter3(
  slots: readonly Slot[],
  mb: number,
  ax: BaziAxiomSpec,
  focus?: string,
): BaziInteractionsIR {
  const ic = ax.interactionsCatalog;
  const bEls = ax.branchElementsVi ?? [];
  if (!ic) return { stemInteractions: [], branchInteractions: [], summaryTags: [] };
  const sCnt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  let brMask = 0;
  for (const s of slots) {
    sCnt[s.stem] = sCnt[s.stem]! + 1;
    brMask |= 1 << s.branch;
  }
  const stemInteractions: BaziStemInteractionIR[] = [];
  const branchInteractions: BaziBranchInteractionIR[] = [];
  let thMask = 0;
  const tri = (
    b0: number,
    b1: number,
    b2: number,
    el: string,
    kind: 'TAM_HOP' | 'TAM_HOI',
    subtype: string | null,
    elIdx: number,
  ) => {
    const m = (1 << b0) | (1 << b1) | (1 << b2);
    if ((brMask & m) !== m) return;
    const f0 = slots.find((s) => s.branch === b0)!;
    const f1 = slots.find((s) => s.branch === b1)!;
    const f2 = slots.find((s) => s.branch === b2)!;
    if (focus && f0.pos !== focus && f1.pos !== focus && f2.pos !== focus) return;
    if (kind === TH) thMask |= 1 << elIdx;
    branchInteractions.push({
      kind,
      positions: [f0.pos, f1.pos, f2.pos],
      branchesVi: [BRANCHES_VI[b0]!, BRANCHES_VI[b1]!, BRANCHES_VI[b2]!],
      resultElementVi: el,
      altElementVi: null,
      hoaStatus: mb === b0 || mb === b1 || mb === b2 || bEls[mb] === el ? HH : HB,
      subtype,
      overriddenByLucHop: false,
    });
  };
  for (let ti = 0; ti < 4; ti++) {
    const [b0, b1, b2, el] = ic.tamHop[ti]!;
    tri(b0, b1, b2, el, TH, null, ti);
  }
  for (const [b0, b1, b2, el, sub] of ic.tamHoi) tri(b0, b1, b2, el, THO, sub, -1);

  const mEl = bEls[mb]!;
  const tagSet = new Set<string>();
  for (const bi of branchInteractions) tagSet.add(bi.kind);
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i]!;
      const b = slots[j]!;
      if (focus && a.pos !== focus && b.pos !== focus) continue;
      const isAdjacent = Boolean(focus) || j === i + 1;
      const pos = [a.pos, b.pos];
      const s1 = a.stem;
      const s2 = b.stem;
      const b1 = a.branch;
      const b2 = b.branch;
      const br = [BRANCHES_VI[b1]!, BRANCHES_VI[b2]!];
      if (Math.abs(s1 - s2) === 5) {
        const h = ic.nguHop[s1 < s2 ? s1 : s2]!;
        tagSet.add('NGU_HOP');
        stemInteractions.push({
          kind: 'NGU_HOP',
          positions: pos,
          stemsVi: [STEMS_VI[s1]!, STEMS_VI[s2]!],
          classicalNameVi: h[3],
          resultElementVi: h[2],
          hoaStatus:
            sCnt[h[0]]! + sCnt[h[1]]! >= 3
              ? 'TRANH_HOP'
              : isAdjacent && h[4].includes(mb)
                ? HH
                : HB,
          isAdjacent,
        });
      } else if (Math.abs(s1 - s2) === 6) {
        tagSet.add('THIEN_CAN_XUNG');
        stemInteractions.push({
          kind: 'THIEN_CAN_XUNG',
          positions: pos,
          stemsVi: [STEMS_VI[s1]!, STEMS_VI[s2]!],
          classicalNameVi: 'Thiên Can Tương Xung',
          resultElementVi: null,
          hoaStatus: null,
          isAdjacent,
        });
      }
      const pushB = (
        kind: BaziBranchInteractionIR['kind'],
        res: string | null = null,
        alt: string | null = null,
        hoa: 'HOP_HOA' | 'HOP_BAN' | null = null,
        sub: string | null = null,
        over = false,
      ) => {
        tagSet.add(kind);
        branchInteractions.push({
          kind,
          positions: pos,
          branchesVi: br,
          resultElementVi: res,
          altElementVi: alt,
          hoaStatus: hoa,
          subtype: sub,
          overriddenByLucHop: over,
        });
      };
      if ((b1 + b2) % 12 === 1) {
        const lh = ic.lucHop[LH_MAP[b1]!]!;
        pushB(LH, lh[2], lh[3], mEl === lh[2] || (lh[3] !== null && mEl === lh[3]) ? HH : HB);
      }
      if ((b1 + 6) % 12 === b2) pushB(LX, null, null, null, ic.lucXungSubs![b1 % 3]!);
      if (b1 !== b2 && (b1 & 3) === (b2 & 3)) {
        const thI = (4 - (b1 & 3)) & 3;
        const th = ic.tamHop[thI]!;
        const hasB = (x: number) => b1 === x || b2 === x;
        if ((thMask & (1 << thI)) === 0) {
          pushB(
            'BAN_TAM_HOP',
            th[3],
            null,
            null,
            ic.banTamHopSubs![hasB(th[0]) && hasB(th[1]) ? 0 : hasB(th[1]) ? 1 : 2]!,
          );
        }
      }
      const hinh =
        b1 === b2
          ? b1 === 4 || b1 === 6 || b1 === 9 || b1 === 11
            ? 'TU_HINH'
            : null
          : b1 + b2 === 3 && (b1 === 0 || b2 === 0)
            ? 'VO_LE'
            : b1 % 3 === 2 && b2 % 3 === 2 && b1 !== 11 && b2 !== 11
              ? 'VO_AN'
              : b1 % 3 === 1 && b2 % 3 === 1 && b1 !== 4 && b2 !== 4
                ? 'THI_THE'
                : null;
      if (hinh) pushB('TAM_HINH', null, null, null, hinh);
      if ((b1 + b2) % 12 === 7) pushB('LUC_HAI');
      if (b2 === (b1 + (b1 % 2 ? 3 : 9)) % 12) {
        pushB('TUONG_PHA', null, null, null, null, (b1 + b2) % 12 === 1);
      }
    }
  }
  return { stemInteractions, branchInteractions, summaryTags: Array.from(tagSet).sort() };
}

/**
 * Algebraically projects a canonicalized BaziChartIR strictly to its 3 date-invariant pillars
 * [yearPillar, monthPillar, dayPillar] using the exact sovana-kernel formulas, with ZERO
 * contribution from the 4th (hour) pillar.
 */
export function projectInvariantThreePillarBazi(b: BaziChartIR): BaziChartIR {
  const ax = loadBaziAxiom();
  const bEls = ax.branchElementsVi ?? [];
  const fps3 = [b.yearPillar, b.monthPillar, b.dayPillar] as const;
  const dmStem = b.dayMasterStemIndex;
  const dmE = dmStem >> 1;
  const dmElVi = E[dmE]!;
  const mBr = b.monthPillar.pillar.branchIndex;

  const rawE = [0, 0, 0, 0, 0];
  for (const p of fps3) {
    const se = p.pillar.stemIndex >> 1;
    rawE[se] = rawE[se]! + 1_000_000;
    for (const h of p.hiddenStems) {
      const he = h.stemIndex >> 1;
      rawE[he] = rawE[he]! + h.weightBps * ax.seasonalMultiplierBps[E[he]!]![mBr]!;
    }
  }
  const tot = rawE[0]! + rawE[1]! + rawE[2]! + rawE[3]! + rawE[4]!;
  const rI = (dmE + 4) % 5;
  const oI = (dmE + 1) % 5;
  const wI = (dmE + 2) % 5;
  const fI = (dmE + 3) % 5;
  const dayMasterScoreBps = Math.round(((rawE[dmE]! + rawE[rI]!) * 10_000) / tot);
  const strengthClass = strOf(dayMasterScoreBps);
  const sArr: number[] = [];
  const elementScoresBps: Record<string, number> = {};
  for (let i = 0; i < 5; i++) {
    const v = Math.round((rawE[i]! * 10_000) / tot);
    sArr.push(v);
    elementScoresBps[E[i]!] = v;
  }

  const phuUcDungThan = computePhuUc3(dmE, strengthClass, sArr, ax.phuUcTemplatesVi ?? {});
  const thanSat = computeThanSat3(
    fps3,
    dmStem,
    b.yearPillar.pillar.branchIndex,
    mBr,
    b.dayPillar.pillar.branchIndex,
    ax,
  );

  const nSlots3: Slot[] = fps3.map((p) => ({
    pos: p.position,
    stem: p.pillar.stemIndex,
    branch: p.pillar.branchIndex,
  }));
  const interactions = detectInter3(nSlots3, mBr, ax);

  const mEi = E.indexOf(bEls[mBr]! as (typeof E)[number]);
  const phaseIdx = PHASE_BY_DIFF[floorMod((mEi >= 0 ? mEi : 0) - dmE, 5)]!;
  const dacLenh = phaseIdx <= 1;
  const stg = ax.trangSinhStagesVi!;
  const rootedPositions: string[] = [];
  let expSup = 0;
  for (let i = 0; i < 3; i++) {
    const p = fps3[i]!;
    const pe = p.pillar.stemIndex >> 1;
    if (i !== 2 && (pe === dmE || pe === rI)) expSup++;
    if (
      p.hiddenStems.some((h) => h.stemIndex >> 1 === dmE && h.weightBps >= 300) ||
      p.trangSinhVi === stg[0] ||
      p.trangSinhVi === stg[3] ||
      p.trangSinhVi === stg[4]
    ) {
      rootedPositions.push(p.position);
    }
  }
  const dacDia = rootedPositions.length > 0;
  const supportScoreBps = sArr[dmE]! + sArr[rI]!;
  const scOut = sArr[oI]!;
  const scWlt = sArr[wI]!;
  const scOff = sArr[fI]!;
  const tietHaoKhacScoreBps = scOut + scWlt + scOff;
  const dacTro = expSup >= 1 || supportScoreBps >= 4500;

  let adj = 0;
  const isSup = (el: string | null) => el === dmElVi || el === E[rI];
  for (const si of interactions.stemInteractions) {
    if (si.hoaStatus === HH) adj += isSup(si.resultElementVi) ? 300 : -200;
  }
  for (const bi of interactions.branchInteractions) {
    if (bi.kind === TH || bi.kind === THO) adj += isSup(bi.resultElementVi) ? 400 : -250;
    else if (bi.kind === LH && bi.hoaStatus === HH) adj += isSup(bi.resultElementVi) ? 250 : -150;
    else if (bi.kind === LX && bi.positions.some((p) => rootedPositions.includes(p))) adj -= 100;
  }
  adj = Math.max(-1200, Math.min(1200, adj));
  const effBps = Math.max(0, Math.min(10_000, dayMasterScoreBps + adj));
  let sp: BaziSpecialPattern = 'NONE';
  if (!dacLenh && !dacDia && !expSup && effBps <= 2200) {
    if (scWlt >= scOff && scWlt >= scOut && scWlt >= 4200) sp = 'TONG_TAI';
    else if (scOff >= scWlt && scOff >= scOut && scOff >= 4200) sp = 'TONG_SAT';
    else if (scOut >= 4200) sp = 'TONG_NHI';
  } else if (effBps >= 8500 && scOff <= 400) {
    sp = 'TONG_VUONG';
  } else if (dacLenh && effBps >= 7800 && scOff <= 800) {
    sp = 'CHUYEN_VUONG';
  }

  const strengthBreakdown: BaziStrengthBreakdownIR = {
    dacLenh,
    monthPhaseVi: ax.monthPhaseByDiff![phaseIdx] ?? '',
    dacDia,
    rootedPositions,
    dacTro,
    supportScoreBps,
    tietHaoKhacScoreBps,
    interactionAdjustmentBps: adj,
    effectiveDayMasterScoreBps: effBps,
    effectiveStrengthClass: strOf(effBps),
    specialPattern: sp,
    specialPatternLabelVi: ax.specialPatternLabelsVi?.[sp] ?? sp,
  };

  const dhElVis: string[] = [];
  for (const i of b.dieuHau.primaryGodStemIndices) {
    const el = E[i >> 1]!;
    if (!dhElVis.includes(el)) dhElVis.push(el);
  }
  const syn = ax.synthesisTemplatesVi ?? {};
  let pMode: BaziDungThanSynthesisIR['priorityMode'] = 'PHU_UC_PRIMARY';
  let sD = phuUcDungThan.dungThanElementVi;
  let sH = phuUcDungThan.hyThanElementVi;
  let sK = [...phuUcDungThan.kyThanElementsVi];
  let sum = '';
  if (sp !== 'NONE') {
    pMode = 'TONG_CACH';
    const [di, hi, k1, k2] = ax.interactionsCatalog!.tongSpec![sp]!;
    sD = E[(dmE + di) % 5]!;
    sH = E[(dmE + hi) % 5]!;
    sK = [E[(dmE + k1) % 5]!, E[(dmE + k2) % 5]!];
    sum = fmt(syn.tongCach ?? '', strengthBreakdown.specialPatternLabelVi, sD, sH, sK.join(', '));
  } else if (dhElVis.includes(sD)) {
    pMode = 'CONVERGENT';
    if (dhElVis.length > 1 && !sK.includes(dhElVis[1]!) && dhElVis[1] !== sD) sH = dhElVis[1]!;
    sum = fmt(syn.convergent ?? '', sD, phuUcDungThan.method, sH);
  } else if ([11, 0, 1, 5, 6, 7].includes(mBr) && dhElVis.length && phuUcDungThan.method !== 'THONG_QUAN') {
    pMode = 'DIEU_HAU_PRIMARY';
    sD = dhElVis[0]!;
    sH = phuUcDungThan.dungThanElementVi;
    sK = sK.filter((e) => e !== sD);
    sum = fmt(syn.dieuHauPrimary ?? '', sD, sH);
  } else {
    if (dhElVis.length && dhElVis[0] !== sD && !sK.includes(dhElVis[0]!)) sH = dhElVis[0]!;
    sum = fmt(syn.phuUcPrimary ?? '', sD, dhElVis[0] ?? sH);
  }
  const dungThanSynthesis: BaziDungThanSynthesisIR = {
    priorityMode: pMode,
    dungThanElementVi: sD,
    hyThanElementVi: sH,
    nhanThanElementVi:
      E.find((e) => e !== sD && e !== sH && !sK.includes(e)) ?? E.find((e) => e !== sD) ?? dmElVi,
    kyThanElementsVi: sK,
    dieuHauPrimaryStemsVi: b.dieuHau.primaryGodStemsVi,
    thongQuanElementVi: phuUcDungThan.method === 'THONG_QUAN' ? phuUcDungThan.dungThanElementVi : null,
    specialPattern: sp,
    benhDuocSummaryVi: sum,
  };

  let luuNien: BaziLuuNienIR | null = b.luuNien;
  let luuNguyet: BaziLuuNguyetIR[] = b.luuNguyet;
  if (b.luuNien) {
    const dvPillar = b.luuNien.activeDaiVanPillar;
    const lnSlots3: Slot[] = [
      ...nSlots3,
      ...(dvPillar
        ? [{ pos: 'dai_van', stem: dvPillar.stemIndex, branch: dvPillar.branchIndex }]
        : []),
      {
        pos: 'luu_nien',
        stem: b.luuNien.pillar.stemIndex,
        branch: b.luuNien.pillar.branchIndex,
      },
    ];
    luuNien = {
      ...b.luuNien,
      interactions: detectInter3(lnSlots3, mBr, ax, 'luu_nien'),
    };
    luuNguyet = b.luuNguyet.map((m) => ({
      ...m,
      interactions: detectInter3(
        [...lnSlots3, { pos: 'luu_nguyet', stem: m.pillar.stemIndex, branch: m.pillar.branchIndex }],
        mBr,
        ax,
        'luu_nguyet',
      ),
    }));
  }

  // Neutralize hourPillar completely so sovana-solver baziHasTenGod NEVER matches hour
  const maskedHourPillar: BaziPillarDetailIR = {
    position: 'hour',
    pillar: {
      stemIndex: -1,
      branchIndex: -1,
      stemVi: 'Chưa rõ',
      branchVi: 'Chưa khóa giờ',
      labelVi: 'Chưa khóa giờ',
    },
    stemElementVi: '—',
    branchElementVi: '—',
    stemTenGod: '',
    hiddenStems: [],
    napAmVi: 'Chờ khóa giờ sinh',
    napAmElementVi: '—',
    trangSinhVi: '',
    tuanKhongBranches: [-1, -1],
    tuanKhongVi: ['—', '—'],
  };

  return {
    ...b,
    hourPillar: maskedHourPillar,
    dayMasterScoreBps,
    strengthClass,
    elementScoresBps,
    phuUcDungThan,
    thanSat,
    interactions,
    strengthBreakdown,
    dungThanSynthesis,
    luuNien,
    luuNguyet,
  };
}

/**
 * Strips all hour/minute/shichen fields from temporal on the wire while retaining
 * canonical numeric longitudeCorrectionMs / eotMs / totalCorrectionMs so telemetry
 * consumers calling .toFixed() never NaN or throw.
 */
export function maskTemporalForInvariant(
  temporal: NormalizedBirthTemporal,
  input: ValidatedBirthInput,
): NormalizedBirthTemporal {
  const dateOnlyIso = `${String(input.year).padStart(4, '0')}-${String(input.month).padStart(2, '0')}-${String(input.day).padStart(2, '0')}`;
  return {
    ...temporal,
    inputEcho: {
      ...temporal.inputEcho,
      isoWallClock: dateOnlyIso,
    },
    trueSolarTime: {
      ...temporal.trueSolarTime,
      hour: -1,
      minute: -1,
      second: -1,
      formattedTime: 'Chưa khóa giờ',
      shichenBranch: -1,
      shichenBranchVi: 'Chưa khóa giờ',
      isLateZi: false,
      secondsToShichenBoundary: 0,
      secondsToMidnightBoundary: 0,
    },
    pillars: {
      ...temporal.pillars,
      hourPillar: {
        stemIndex: -1,
        branchIndex: -1,
        stemVi: 'Chưa rõ',
        branchVi: 'Chưa khóa giờ',
        labelVi: 'Chưa khóa giờ',
      },
    },
    uncertainty: {
      ...temporal.uncertainty,
      isShichenBoundaryAmbiguous: false,
      secondsToShichenBoundary: 0,
      candidateShichenBranches: [],
    },
  };
}

export function buildMaskedZiweiSheet(params: {
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  siloLabelVi: string;
  gengSihuaVariant: GengSihuaVariant;
  yinYangLabelVi: string;
  napAmVi: string;
  targetYear: number;
  yearCanChiVi: string;
  nominalAge: number;
}) {
  return {
    silo: params.silo,
    siloLabelVi: params.siloLabelVi,
    gengSihuaVariant: params.gengSihuaVariant,
    isInvariantMasked: true as const,
    yinYangLabelVi: params.yinYangLabelVi,
    amDuongLyVi: 'Chưa khóa giờ sinh',
    menhCucRelationVi: '',
    cucNumber: 0,
    cucNameVi: 'Chưa khóa giờ sinh',
    napAmVi: params.napAmVi,
    menhBranch: -1,
    thanBranch: -1,
    menhChu: 'Chưa khóa giờ',
    thanChu: 'Chưa khóa giờ',
    tuanBranches: [-1, -1] as [number, number],
    trietBranches: [-1, -1] as [number, number],
    palacesByBranch: [] as never[],
    thaiTueTamHopTuLinh: {
      menhInThaiTueTamHop: false,
      thanInThaiTueTamHop: false,
      menhTamHopTuLinhStars: [],
      menhTamPhuongTuLinhStars: [],
      hasFullTuLinhInMenhTamHop: false,
      hasFullTuLinhInMenhTamPhuong: false,
      isThaiTueTuLinhWay: false,
    } satisfies ZiweiThaiTueTuLinhIR,
    luuNienSihua: [] as ZiweiLuuNienSihuaIR[],
    nguyetHan: [] as ZiweiNguyetHanEntryIR[],
    laiNhanCung: null,
    dongHan: {
      hasDongHan: false,
      startAge: 0,
      endAge: 0,
      entries: [],
      isTargetYearInDongHan: false,
      activeEntry: null,
    } satisfies ZiweiDongHanIR,
    daiHanSihua: null,
    daiHanCycles: [] as never[],
    luuNguyetSihua: [] as never[],
    structuredPatterns: [] as never[],
    dinhTapReport: {
      targetYear: params.targetYear,
      targetAge: params.nominalAge,
      allHits: [] as never[],
      activeHits: [] as never[],
    },
    luuNienSummary: {
      targetYear: params.targetYear,
      yearCanChiVi: params.yearCanChiVi,
      nominalAge: params.nominalAge,
      luuNienPalaceBranch: -1,
      tieuHanPalaceBranch: -1,
      activeDaiHanPalaceBranch: null,
    },
  };
}
