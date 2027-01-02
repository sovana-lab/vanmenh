import type {
  ReadingSihuaTransformInput,
  ReadingTimingContextInput,
} from '../../../shared/contracts/readingDocument.js';
import type {
  BacPhaiPhiTinhFlightInput,
  BacPhaiSelfTransformInput,
} from '../../../shared/engine/composer/readingDocumentBuilder.js';
import {
  BAC_PHAI_LUC_NOI_CUNG,
  BAC_PHAI_TU_MO_BRANCHES,
  computeBacPhaiSihuaForStem,
  extractBanMenhSihua,
  getBacPhaiSihuaTuple,
  isValidAge,
  isValidBranchIndex,
  normalizeBacPhaiStarName,
  normalizeSihuaList,
  normalizeSihuaTransformName,
  SHICHEN_BRANCHES,
  SIHUA_ORDER,
} from './evidenceExtractors.js';
import type {
  BacPhaiContextExtendedInput,
  BacPhaiDaiHanSihuaContextInput,
  BacPhaiLaiNhanDungTargetInput,
  BacPhaiLaiNhanExtendedInput,
  BacPhaiLaiNhanTheDungInput,
  BacPhaiPalaceTuHoaEntryInput,
  BacPhaiPhiCungPalaceEntryInput,
  BacPhaiTuHoaItemInput,
  BundleForEvidenceInput,
  BundlePalaceForEvidence,
  RawPhiTinhFlight,
  RawTuHoaEntry,
} from './evidenceTypes.js';



function cleanNonEmptyString(val: unknown): string | undefined {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : undefined;
}

function getBacPhaiPalaceGroupVi(palaceName: string): 'LUC_NOI_CUNG' | 'LUC_NGOAI_CUNG' {
  return BAC_PHAI_LUC_NOI_CUNG.has(palaceName.trim()) ? 'LUC_NOI_CUNG' : 'LUC_NGOAI_CUNG';
}

function getBacPhaiTheRoleVi(group: string): string {
  return group === 'LUC_NOI_CUNG'
    ? 'Tự lập nội lực (Lục Nội / Ngã Cung)'
    : 'Nhân duyên ngoại cảnh (Lục Ngoại / Tha Cung)';
}

function sortBacPhaiFlights(flights: readonly BacPhaiPhiTinhFlightInput[]): BacPhaiPhiTinhFlightInput[] {
  const rank = (t: string) => {
    const idx = SIHUA_ORDER.indexOf(t as (typeof SIHUA_ORDER)[number]);
    return idx === -1 ? 99 : idx;
  };
  return [...flights].sort((a, b) => rank(a.transform) - rank(b.transform));
}

function buildBacPhaiDungTargetFromFlight(
  f: BacPhaiPhiTinhFlightInput,
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
): BacPhaiLaiNhanDungTargetInput {
  const oppIdx = (f.targetBranchIndex + 6) % 12;
  const oppName = f.oppositePalaceName ?? palaceByBranch.get(oppIdx)?.palaceName ?? '';
  return {
    transform: f.transform,
    starName: f.starName,
    targetBranchIndex: f.targetBranchIndex,
    targetBranchVi: f.targetBranchVi,
    targetPalaceName: f.targetPalaceName,
    targetPalaceGroup: getBacPhaiPalaceGroupVi(f.targetPalaceName),
    oppositeBranchIndex: oppIdx,
    oppositePalaceName: oppName,
    isSelfTransform: f.isSelfTransform,
    isXungMenh: Boolean(f.isXungMenh),
    isXungDoiCung: Boolean(f.isXungDoiCung),
    isNhapKho: Boolean(f.isNhapKho),
  };
}

function normalizeRawPhiTinhFlight(
  f: RawPhiTinhFlight,
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
  fallbackFromBranch?: number,
): BacPhaiPhiTinhFlightInput | undefined {
  const normTransform = normalizeSihuaTransformName(f.transform);
  const fromBranchIndex = isValidBranchIndex(f.fromBranchIndex)
    ? f.fromBranchIndex
    : isValidBranchIndex(fallbackFromBranch)
      ? fallbackFromBranch
      : undefined;
  const targetBranchIndex = isValidBranchIndex(f.targetBranchIndex) ? f.targetBranchIndex : undefined;
  const starName = cleanNonEmptyString(f.starName);
  if (fromBranchIndex === undefined || targetBranchIndex === undefined || !normTransform || !starName) {
    return undefined;
  }
  const fromPalace = palaceByBranch.get(fromBranchIndex);
  const targetPalace = palaceByBranch.get(targetBranchIndex);
  const fromPalaceName = cleanNonEmptyString(f.fromPalaceName) ?? fromPalace?.palaceName;
  const targetBranchVi =
    cleanNonEmptyString(f.targetBranchVi) ?? targetPalace?.branchVi ?? SHICHEN_BRANCHES[targetBranchIndex];
  const targetPalaceName = cleanNonEmptyString(f.targetPalaceName) ?? targetPalace?.palaceName;
  if (!fromPalaceName || !targetBranchVi || !targetPalaceName) {
    return undefined;
  }
  const fromStemVi = cleanNonEmptyString(f.fromStemVi) ?? cleanNonEmptyString(fromPalace?.stemVi);
  const oppositePalaceName =
    cleanNonEmptyString(f.oppositePalaceName) ?? palaceByBranch.get((targetBranchIndex + 6) % 12)?.palaceName;
  return {
    fromBranchIndex,
    fromPalaceName,
    ...(fromStemVi ? { fromStemVi } : {}),
    transform: normTransform,
    starName: normalizeBacPhaiStarName(starName),
    targetBranchIndex,
    targetBranchVi,
    targetPalaceName,
    ...(oppositePalaceName ? { oppositePalaceName } : {}),
    isSelfTransform: Boolean(f.isSelfTransform),
    ...(f.isXungMenh ? { isXungMenh: true } : {}),
    ...(f.isXungDoiCung ? { isXungDoiCung: true } : {}),
    ...(f.isNhapKho ? { isNhapKho: true } : {}),
    ...(f.isKhoLeaking ? { isKhoLeaking: true } : {}),
  };
}

function buildBacPhaiPhiCungMatrixAndFlights(
  sheet: NonNullable<BundleForEvidenceInput['activeSheet']>,
  sortedPalaces: readonly BundlePalaceForEvidence[],
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
  cycleStemByBranch: ReadonlyMap<number, string>,
  gengVariant: string | undefined,
): {
  readonly flightsByBranch: ReadonlyMap<number, readonly BacPhaiPhiTinhFlightInput[]>;
  readonly phiCungMatrix: readonly BacPhaiPhiCungPalaceEntryInput[];
  readonly outboundFlights: readonly BacPhaiPhiTinhFlightInput[];
} {
  const menhBranch = isValidBranchIndex(sheet.menhBranch)
    ? sheet.menhBranch
    : (sortedPalaces.find((p) => p.isMenh && p.palaceName === 'Mệnh')?.branchIndex ??
      sortedPalaces.find((p) => p.isMenh)?.branchIndex ??
      sortedPalaces.find((p) => p.palaceName === 'Mệnh')?.branchIndex);

  const flightsByBranch = new Map<number, BacPhaiPhiTinhFlightInput[]>();
  const addFlight = (flight: BacPhaiPhiTinhFlightInput) => {
    const list = flightsByBranch.get(flight.fromBranchIndex) ?? [];
    if (!list.some((x) => x.transform === flight.transform && x.starName === flight.starName)) {
      list.push(flight);
      flightsByBranch.set(flight.fromBranchIndex, list);
    }
  };

  if (Array.isArray(sheet.outboundPhiTinhByBranch)) {
    sheet.outboundPhiTinhByBranch.forEach((branchFlights, idx) => {
      if (!Array.isArray(branchFlights)) return;
      for (const f of branchFlights) {
        const norm = normalizeRawPhiTinhFlight(f, palaceByBranch, idx);
        if (norm) addFlight(norm);
      }
    });
  }

  if (flightsByBranch.size === 0 && Array.isArray(sheet.phiCungMatrix)) {
    sheet.phiCungMatrix.forEach((entry, idx) => {
      if (!entry) return;
      if (!Array.isArray(entry) && typeof entry === 'object' && Array.isArray(entry.flights)) {
        const fallbackIdx = isValidBranchIndex(entry.fromBranchIndex) ? entry.fromBranchIndex : idx;
        for (const f of entry.flights) {
          const norm = normalizeRawPhiTinhFlight(f, palaceByBranch, fallbackIdx);
          if (norm) addFlight(norm);
        }
        return;
      }
      if (Array.isArray(entry)) {
        for (const sub of entry) {
          const items = Array.isArray(sub) ? sub : [sub];
          for (const raw of items) {
            if (raw && typeof raw === 'object') {
              const norm = normalizeRawPhiTinhFlight(raw as RawPhiTinhFlight, palaceByBranch, idx);
              if (norm) addFlight(norm);
            }
          }
        }
      }
    });
  }

  const locateStarPalace = (starName: string): BundlePalaceForEvidence | undefined => {
    const normTarget = normalizeBacPhaiStarName(starName);
    return sortedPalaces.find(
      (p) =>
        p.majorStars.some((s) => normalizeBacPhaiStarName(s.name) === normTarget) ||
        p.minorStars.some((s) => normalizeBacPhaiStarName(s.name) === normTarget),
    );
  };

  const resolvePalaceStem = (p: BundlePalaceForEvidence): string | undefined =>
    cleanNonEmptyString(p.stemVi) ??
    cycleStemByBranch.get(p.branchIndex) ??
    (sheet.laiNhanCung && sheet.laiNhanCung.primaryBranchIndex === p.branchIndex
      ? cleanNonEmptyString(sheet.laiNhanCung.stemVi)
      : undefined);

  const lyTamSelfByBranch = new Map<number, Array<{ readonly transform: string; readonly starName: string }>>();
  for (const p of sortedPalaces) {
    const entries: Array<{ readonly transform: string; readonly starName: string }> = [];
    for (const st of p.selfTransforms ?? []) {
      const normTransform = normalizeSihuaTransformName(st.transform);
      const rawStar = cleanNonEmptyString(st.starName);
      if (normTransform && rawStar) {
        entries.push({ transform: normTransform, starName: normalizeBacPhaiStarName(rawStar) });
      }
    }
    const pTuple = getBacPhaiSihuaTuple(resolvePalaceStem(p), gengVariant);
    if (pTuple) {
      pTuple.forEach((rawStar, idx) => {
        const starName = normalizeBacPhaiStarName(rawStar);
        const hasStar =
          p.majorStars.some((s) => normalizeBacPhaiStarName(s.name) === starName) ||
          p.minorStars.some((s) => normalizeBacPhaiStarName(s.name) === starName);
        if (hasStar) {
          const transform = SIHUA_ORDER[idx]!;
          if (!entries.some((e) => e.transform === transform && e.starName === starName)) {
            entries.push({ transform, starName });
          }
        }
      });
    }
    lyTamSelfByBranch.set(p.branchIndex, entries);
  }

  for (const p of sortedPalaces) {
    const existing = flightsByBranch.get(p.branchIndex);
    if (existing && existing.length > 0) {
      flightsByBranch.set(p.branchIndex, sortBacPhaiFlights(existing));
      continue;
    }
    const stemVi = resolvePalaceStem(p);
    const tuple = getBacPhaiSihuaTuple(stemVi, gengVariant);
    if (!tuple) continue;
    const reconstructed: BacPhaiPhiTinhFlightInput[] = [];
    tuple.forEach((rawStarName, idx) => {
      const transform = SIHUA_ORDER[idx]!;
      const starName = normalizeBacPhaiStarName(rawStarName);
      const targetPalace = locateStarPalace(starName);
      if (!targetPalace) return;
      const oppIdx = (targetPalace.branchIndex + 6) % 12;
      const oppPalace = palaceByBranch.get(oppIdx);
      const isSelfTransform = p.branchIndex === targetPalace.branchIndex;
      const isXungMenh =
        transform === 'Hóa Kỵ' && menhBranch !== undefined && oppIdx === menhBranch;
      const isXungDoiCung =
        transform === 'Hóa Kỵ' && targetPalace.branchIndex === (p.branchIndex + 6) % 12;
      const isNhapKho =
        BAC_PHAI_TU_MO_BRANCHES.has(targetPalace.branchIndex) ||
        targetPalace.palaceName === 'Điền Trạch';
      const targetSelfs = lyTamSelfByBranch.get(targetPalace.branchIndex) ?? [];
      const isKhoLeaking =
        isNhapKho &&
        targetSelfs.some((st) => st.starName === starName || st.transform === transform);
      reconstructed.push({
        fromBranchIndex: p.branchIndex,
        fromPalaceName: p.palaceName,
        ...(stemVi ? { fromStemVi: stemVi } : {}),
        transform,
        starName,
        targetBranchIndex: targetPalace.branchIndex,
        targetBranchVi: targetPalace.branchVi,
        targetPalaceName: targetPalace.palaceName,
        ...(oppPalace?.palaceName ? { oppositePalaceName: oppPalace.palaceName } : {}),
        isSelfTransform,
        ...(isXungMenh ? { isXungMenh: true } : {}),
        ...(isXungDoiCung ? { isXungDoiCung: true } : {}),
        ...(isNhapKho ? { isNhapKho: true } : {}),
        ...(isKhoLeaking ? { isKhoLeaking: true } : {}),
      });
    });
    if (reconstructed.length > 0) {
      flightsByBranch.set(p.branchIndex, reconstructed);
    }
  }

  const phiCungMatrix: BacPhaiPhiCungPalaceEntryInput[] = [];
  const outboundFlights: BacPhaiPhiTinhFlightInput[] = [];
  const matrixBranches =
    sortedPalaces.length > 0
      ? sortedPalaces.map((p) => p.branchIndex)
      : [...flightsByBranch.keys()].sort((a, b) => a - b);

  for (const bIdx of matrixBranches) {
    const p = palaceByBranch.get(bIdx);
    const branchFlights = sortBacPhaiFlights(flightsByBranch.get(bIdx) ?? []);
    if (sortedPalaces.length === 0 && branchFlights.length === 0) continue;
    const firstFlight = branchFlights[0];
    const fromBranchVi = p?.branchVi ?? SHICHEN_BRANCHES[bIdx] ?? '';
    const fromPalaceName = p?.palaceName ?? firstFlight?.fromPalaceName ?? '';
    const fromStemVi =
      cleanNonEmptyString(p?.stemVi) ??
      cleanNonEmptyString(firstFlight?.fromStemVi) ??
      cycleStemByBranch.get(bIdx);
    if (fromPalaceName || branchFlights.length > 0) {
      phiCungMatrix.push({
        fromBranchIndex: bIdx,
        fromBranchVi,
        fromPalaceName,
        ...(fromStemVi ? { fromStemVi } : {}),
        flights: branchFlights,
      });
      outboundFlights.push(...branchFlights);
    }
  }

  return { flightsByBranch, phiCungMatrix, outboundFlights };
}

function buildBacPhaiLaiNhanContext(
  rawLn: NonNullable<BundleForEvidenceInput['activeSheet']>['laiNhanCung'],
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
  flightsByBranch: ReadonlyMap<number, readonly BacPhaiPhiTinhFlightInput[]>,
): BacPhaiLaiNhanExtendedInput | undefined {
  if (
    !rawLn ||
    !isValidBranchIndex(rawLn.primaryBranchIndex) ||
    typeof rawLn.primaryPalaceName !== 'string' ||
    typeof rawLn.primaryBranchVi !== 'string'
  ) {
    return undefined;
  }

  const lnStemVi =
    cleanNonEmptyString(rawLn.stemVi) ??
    cleanNonEmptyString(palaceByBranch.get(rawLn.primaryBranchIndex)?.stemVi);
  const palaceGroup =
    cleanNonEmptyString(rawLn.palaceGroup) ??
    getBacPhaiPalaceGroupVi(rawLn.primaryPalaceName);
  const rawTheDung = rawLn.theDung;

  let dungTargets: BacPhaiLaiNhanDungTargetInput[] = [];
  if (Array.isArray(rawTheDung?.dungTargets) && rawTheDung.dungTargets.length > 0) {
    for (const dt of rawTheDung.dungTargets) {
      const normTransform = normalizeSihuaTransformName(dt.transform);
      const starName = cleanNonEmptyString(dt.starName);
      const targetBranchIndex = isValidBranchIndex(dt.targetBranchIndex)
        ? dt.targetBranchIndex
        : undefined;
      if (!normTransform || !starName || targetBranchIndex === undefined) continue;
      const targetPalace = palaceByBranch.get(targetBranchIndex);
      const targetBranchVi =
        cleanNonEmptyString(dt.targetBranchVi) ??
        targetPalace?.branchVi ??
        SHICHEN_BRANCHES[targetBranchIndex]!;
      const targetPalaceName =
        cleanNonEmptyString(dt.targetPalaceName) ?? targetPalace?.palaceName ?? '';
      const targetPalaceGroup =
        cleanNonEmptyString(dt.targetPalaceGroup) ?? getBacPhaiPalaceGroupVi(targetPalaceName);
      const oppositeBranchIndex = isValidBranchIndex(dt.oppositeBranchIndex)
        ? dt.oppositeBranchIndex
        : (targetBranchIndex + 6) % 12;
      const oppositePalaceName =
        cleanNonEmptyString(dt.oppositePalaceName) ??
        palaceByBranch.get(oppositeBranchIndex)?.palaceName ??
        '';
      dungTargets.push({
        transform: normTransform,
        starName: normalizeBacPhaiStarName(starName),
        targetBranchIndex,
        targetBranchVi,
        targetPalaceName,
        targetPalaceGroup,
        oppositeBranchIndex,
        oppositePalaceName,
        isSelfTransform: Boolean(dt.isSelfTransform),
        isXungMenh: Boolean(dt.isXungMenh),
        isXungDoiCung: Boolean(dt.isXungDoiCung),
        isNhapKho: Boolean(dt.isNhapKho),
      });
    }
  }

  if (dungTargets.length === 0) {
    const rawLnFlights = Array.isArray(rawLn.flights)
      ? rawLn.flights
          .map((f) => normalizeRawPhiTinhFlight(f, palaceByBranch, rawLn.primaryBranchIndex ?? undefined))
          .filter((f): f is BacPhaiPhiTinhFlightInput => Boolean(f))
      : [];
    const sourceFlights =
      rawLnFlights.length > 0
        ? sortBacPhaiFlights(rawLnFlights)
        : (flightsByBranch.get(rawLn.primaryBranchIndex) ?? []);
    dungTargets = sourceFlights.map((f) => buildBacPhaiDungTargetFromFlight(f, palaceByBranch));
  }

  const noiCungFlightCount =
    typeof rawTheDung?.noiCungFlightCount === 'number'
      ? rawTheDung.noiCungFlightCount
      : dungTargets.filter((t) => t.targetPalaceGroup === 'LUC_NOI_CUNG').length;
  const ngoaiCungFlightCount =
    typeof rawTheDung?.ngoaiCungFlightCount === 'number'
      ? rawTheDung.ngoaiCungFlightCount
      : dungTargets.filter((t) => t.targetPalaceGroup !== 'LUC_NOI_CUNG').length;
  const thePalaceName = cleanNonEmptyString(rawTheDung?.thePalaceName) ?? rawLn.primaryPalaceName;
  const thePalaceGroup = cleanNonEmptyString(rawTheDung?.thePalaceGroup) ?? palaceGroup;
  const theRoleVi =
    cleanNonEmptyString(rawTheDung?.theRoleVi) ?? getBacPhaiTheRoleVi(thePalaceGroup);
  const isTuHoaOnLaiNhan = Boolean(rawLn.isTuHoaOnLaiNhan);
  const summaryVi =
    cleanNonEmptyString(rawTheDung?.summaryVi) ??
    `Lai Nhân Cung tại ${thePalaceName} (${
      thePalaceGroup === 'LUC_NOI_CUNG' ? 'Lục Nội / Ngã Cung' : 'Lục Ngoại / Tha Cung'
    }): ${noiCungFlightCount} hóa nhập Lục Nội, ${ngoaiCungFlightCount} hóa nhập Lục Ngoại${
      isTuHoaOnLaiNhan ? ' (có Tự Hóa trên trục Thể)' : ''
    }.`;

  return {
    primaryBranchIndex: rawLn.primaryBranchIndex,
    primaryBranchVi: rawLn.primaryBranchVi,
    primaryPalaceName: rawLn.primaryPalaceName,
    ...(lnStemVi ? { stemVi: lnStemVi } : {}),
    palaceGroup,
    noiCungFlightCount,
    ngoaiCungFlightCount,
    isTuHoaOnLaiNhan,
    theDung: {
      thePalaceName,
      thePalaceGroup,
      theRoleVi,
      dungTargets,
      noiCungFlightCount,
      ngoaiCungFlightCount,
      summaryVi,
    },
  };
}

function buildBacPhaiDaiHanSihua(
  sheet: NonNullable<BundleForEvidenceInput['activeSheet']>,
  sortedPalaces: readonly BundlePalaceForEvidence[],
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
  resolvedTiming: ReadingTimingContextInput | undefined,
  gengVariant: string | undefined,
): BacPhaiDaiHanSihuaContextInput | undefined {
  const rawDh = sheet.daiHanSihua;
  const currentCycle = Array.isArray(sheet.daiHanCycles)
    ? sheet.daiHanCycles.find((c) => c.isCurrent)
    : undefined;
  const palaceBranchIndex = isValidBranchIndex(resolvedTiming?.daiHanPalaceBranch)
    ? resolvedTiming.daiHanPalaceBranch
    : isValidBranchIndex(rawDh?.palaceBranchIndex)
      ? rawDh.palaceBranchIndex
      : isValidBranchIndex(sheet.luuNienSummary?.activeDaiHanPalaceBranch)
        ? sheet.luuNienSummary.activeDaiHanPalaceBranch
        : isValidBranchIndex(currentCycle?.branchIndex)
          ? currentCycle.branchIndex
          : undefined;
  const dhPalace =
    palaceBranchIndex !== undefined ? palaceByBranch.get(palaceBranchIndex) : undefined;
  const matchingCycle =
    palaceBranchIndex !== undefined && Array.isArray(sheet.daiHanCycles)
      ? sheet.daiHanCycles.find((c) => c.branchIndex === palaceBranchIndex)
      : currentCycle;
  const palaceBranchVi =
    cleanNonEmptyString(resolvedTiming?.daiHanBranchVi) ??
    cleanNonEmptyString(rawDh?.palaceBranchVi) ??
    dhPalace?.branchVi ??
    (palaceBranchIndex !== undefined ? SHICHEN_BRANCHES[palaceBranchIndex] : undefined);
  const palaceName =
    cleanNonEmptyString(resolvedTiming?.daiHanPalaceName) ??
    cleanNonEmptyString(rawDh?.palaceName) ??
    dhPalace?.palaceName ??
    cleanNonEmptyString(matchingCycle?.palaceName);
  const stemVi =
    cleanNonEmptyString(resolvedTiming?.daiHanStemVi) ??
    cleanNonEmptyString(rawDh?.stemVi) ??
    cleanNonEmptyString(dhPalace?.stemVi) ??
    cleanNonEmptyString(matchingCycle?.stemVi);
  const startAge =
    resolvedTiming?.daiHanStartAge ??
    (isValidAge(rawDh?.startAge)
      ? rawDh.startAge
      : isValidAge(dhPalace?.daiHanStartAge)
        ? dhPalace.daiHanStartAge
        : isValidAge(matchingCycle?.startAge)
          ? matchingCycle.startAge
          : undefined);
  const endAge =
    resolvedTiming?.daiHanEndAge ??
    (isValidAge(rawDh?.endAge)
      ? rawDh.endAge
      : isValidAge(dhPalace?.daiHanEndAge)
        ? dhPalace.daiHanEndAge
        : isValidAge(matchingCycle?.endAge)
          ? matchingCycle.endAge
          : undefined);

  const fromTiming =
    resolvedTiming?.daiHanSihua && resolvedTiming.daiHanSihua.length > 0
      ? normalizeSihuaList(resolvedTiming.daiHanSihua, sortedPalaces, true)
      : [];
  const fromSheet =
    fromTiming.length > 0
      ? fromTiming
      : normalizeSihuaList(rawDh?.transforms ?? matchingCycle?.transforms, sortedPalaces, true);
  const transforms =
    fromSheet.length > 0
      ? fromSheet
      : stemVi && sortedPalaces.length > 0
        ? computeBacPhaiSihuaForStem(stemVi, sortedPalaces, gengVariant)
        : [];

  if (transforms.length === 0 && (palaceBranchIndex === undefined || !stemVi)) {
    return undefined;
  }
  return {
    ...(palaceBranchIndex !== undefined ? { palaceBranchIndex } : {}),
    ...(palaceBranchVi ? { palaceBranchVi } : {}),
    ...(palaceName ? { palaceName } : {}),
    ...(stemVi ? { stemVi } : {}),
    ...(startAge !== undefined ? { startAge } : {}),
    ...(endAge !== undefined ? { endAge } : {}),
    transforms,
  };
}

function buildBacPhaiTuHoaContext(
  sortedPalaces: readonly BundlePalaceForEvidence[],
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
  flightsByBranch: ReadonlyMap<number, readonly BacPhaiPhiTinhFlightInput[]>,
  outboundFlights: readonly BacPhaiPhiTinhFlightInput[],
  cycleStemByBranch: ReadonlyMap<number, string>,
  gengVariant: string | undefined,
): {
  readonly tuHoaByBranch: readonly BacPhaiPalaceTuHoaEntryInput[];
  readonly selfTransforms: readonly BacPhaiSelfTransformInput[];
} {
  const resolveStar = (
    palace: BundlePalaceForEvidence,
    kind: 'ly_tam' | 'huong_tam' | 'opposite_outward',
    normTransform: string,
    explicitStar?: string | null,
  ): string | undefined => {
    if (typeof explicitStar === 'string' && explicitStar.trim()) {
      return normalizeBacPhaiStarName(explicitStar);
    }
    const oppIdx = (palace.branchIndex + 6) % 12;
    const searchBranch = kind === 'huong_tam' ? oppIdx : palace.branchIndex;
    const viaFlight = (flightsByBranch.get(searchBranch) ?? []).find((f) => {
      if (f.transform !== normTransform) return false;
      if (kind === 'ly_tam') return f.isSelfTransform;
      if (kind === 'huong_tam') return f.targetBranchIndex === palace.branchIndex;
      return f.targetBranchIndex === oppIdx;
    });
    if (viaFlight?.starName) return normalizeBacPhaiStarName(viaFlight.starName);

    const sourcePalace = kind === 'huong_tam' ? palaceByBranch.get(oppIdx) : palace;
    const tuple = getBacPhaiSihuaTuple(cleanNonEmptyString(sourcePalace?.stemVi), gengVariant);
    const tIdx = SIHUA_ORDER.indexOf(normTransform as (typeof SIHUA_ORDER)[number]);
    if (tuple && tIdx >= 0) {
      const candidate = normalizeBacPhaiStarName(tuple[tIdx]!);
      const hostPalace = kind === 'opposite_outward' ? palaceByBranch.get(oppIdx) : palace;
      if (
        hostPalace &&
        (hostPalace.majorStars.some((s) => normalizeBacPhaiStarName(s.name) === candidate) ||
          hostPalace.minorStars.some((s) => normalizeBacPhaiStarName(s.name) === candidate))
      ) {
        return candidate;
      }
    }
    return undefined;
  };

  const selfTransforms: BacPhaiSelfTransformInput[] = [];
  const seenSelf = new Set<string>();
  const pushSelf = (entry: BacPhaiSelfTransformInput) => {
    const key = `${entry.branchIndex}|${entry.kind}|${entry.transform}|${entry.starName ?? ''}`;
    if (seenSelf.has(key)) return;
    seenSelf.add(key);
    selfTransforms.push(entry);
  };

  const tuHoaByBranch: BacPhaiPalaceTuHoaEntryInput[] = [];

  for (const p of sortedPalaces) {
    const oppIdx = (p.branchIndex + 6) % 12;
    const oppPalace = palaceByBranch.get(oppIdx);

    const selfItems: BacPhaiTuHoaItemInput[] = Array.isArray(p.selfTransforms)
      ? p.selfTransforms
          .map((st): BacPhaiTuHoaItemInput | undefined => {
            const normTransform = normalizeSihuaTransformName(st.transform);
            if (!normTransform) return undefined;
            const starName = resolveStar(p, 'ly_tam', normTransform, st.starName);
            return {
              transform: normTransform,
              ...(starName ? { starName } : {}),
              kind: cleanNonEmptyString(st.kind) ?? 'TU_HOA_BAN_CUNG',
              targetBranchIndex: isValidBranchIndex(st.targetBranchIndex)
                ? st.targetBranchIndex
                : p.branchIndex,
              targetBranchVi: cleanNonEmptyString(st.targetBranchVi) ?? p.branchVi,
              targetPalaceName: cleanNonEmptyString(st.targetPalaceName) ?? p.palaceName,
            };
          })
          .filter((x): x is BacPhaiTuHoaItemInput => Boolean(x))
      : (flightsByBranch.get(p.branchIndex) ?? [])
          .filter((f) => f.isSelfTransform)
          .map((f) => ({
            transform: f.transform,
            starName: f.starName,
            kind: 'TU_HOA_BAN_CUNG',
            targetBranchIndex: p.branchIndex,
            targetBranchVi: p.branchVi,
            targetPalaceName: p.palaceName,
          }));

    const centripetalItems: BacPhaiTuHoaItemInput[] = Array.isArray(p.centripetalTransforms)
      ? p.centripetalTransforms
          .map((ct): BacPhaiTuHoaItemInput | undefined => {
            const normTransform = normalizeSihuaTransformName(ct.transform);
            if (!normTransform) return undefined;
            const starName = resolveStar(p, 'huong_tam', normTransform, ct.starName);
            const sourceBranchIndex = isValidBranchIndex(ct.sourceBranchIndex)
              ? ct.sourceBranchIndex
              : oppIdx;
            const sourceBranchVi =
              cleanNonEmptyString(ct.sourceBranchVi) ??
              oppPalace?.branchVi ??
              SHICHEN_BRANCHES[sourceBranchIndex];
            const sourcePalaceName =
              cleanNonEmptyString(ct.sourcePalaceName) ?? oppPalace?.palaceName;
            return {
              transform: normTransform,
              ...(starName ? { starName } : {}),
              kind: cleanNonEmptyString(ct.kind) ?? 'TU_HOA_HUONG_TAM',
              sourceBranchIndex,
              ...(sourceBranchVi ? { sourceBranchVi } : {}),
              ...(sourcePalaceName ? { sourcePalaceName } : {}),
              targetBranchIndex: isValidBranchIndex(ct.targetBranchIndex)
                ? ct.targetBranchIndex
                : p.branchIndex,
              targetBranchVi: cleanNonEmptyString(ct.targetBranchVi) ?? p.branchVi,
              targetPalaceName: cleanNonEmptyString(ct.targetPalaceName) ?? p.palaceName,
            };
          })
          .filter((x): x is BacPhaiTuHoaItemInput => Boolean(x))
      : (flightsByBranch.get(oppIdx) ?? [])
          .filter((f) => f.targetBranchIndex === p.branchIndex)
          .map((f) => ({
            transform: f.transform,
            starName: f.starName,
            kind: 'TU_HOA_HUONG_TAM',
            sourceBranchIndex: oppIdx,
            ...(oppPalace?.branchVi ? { sourceBranchVi: oppPalace.branchVi } : {}),
            ...(oppPalace?.palaceName ? { sourcePalaceName: oppPalace.palaceName } : {}),
            targetBranchIndex: p.branchIndex,
            targetBranchVi: p.branchVi,
            targetPalaceName: p.palaceName,
          }));

    const oppositeOutwardItems: BacPhaiTuHoaItemInput[] = Array.isArray(p.oppositeOutwardTransforms)
      ? p.oppositeOutwardTransforms
          .map((ot): BacPhaiTuHoaItemInput | undefined => {
            const normTransform = normalizeSihuaTransformName(ot.transform);
            if (!normTransform) return undefined;
            const starName = resolveStar(p, 'opposite_outward', normTransform, ot.starName);
            const targetBranchIndex = isValidBranchIndex(ot.targetBranchIndex)
              ? ot.targetBranchIndex
              : oppIdx;
            const targetBranchVi =
              cleanNonEmptyString(ot.targetBranchVi) ??
              oppPalace?.branchVi ??
              SHICHEN_BRANCHES[targetBranchIndex];
            const targetPalaceName =
              cleanNonEmptyString(ot.targetPalaceName) ?? oppPalace?.palaceName;
            return {
              transform: normTransform,
              ...(starName ? { starName } : {}),
              kind: cleanNonEmptyString(ot.kind) ?? 'HOA_XUAT_DOI_CUNG',
              targetBranchIndex,
              ...(targetBranchVi ? { targetBranchVi } : {}),
              ...(targetPalaceName ? { targetPalaceName } : {}),
            };
          })
          .filter((x): x is BacPhaiTuHoaItemInput => Boolean(x))
      : (flightsByBranch.get(p.branchIndex) ?? [])
          .filter((f) => f.targetBranchIndex === oppIdx)
          .map((f) => ({
            transform: f.transform,
            starName: f.starName,
            kind: 'HOA_XUAT_DOI_CUNG',
            targetBranchIndex: f.targetBranchIndex,
            targetBranchVi: f.targetBranchVi,
            targetPalaceName: f.targetPalaceName,
          }));

    const hasLy = selfItems.length > 0;
    const hasHuong = centripetalItems.length > 0;
    const hasSongTuHoa =
      typeof p.hasSongTuHoa === 'boolean'
        ? p.hasSongTuHoa
        : (hasLy && hasHuong) || selfItems.length >= 2 || centripetalItems.length >= 2;
    const songTuHoaKind =
      cleanNonEmptyString(p.songTuHoaKind) ??
      (hasLy && hasHuong
        ? 'LY_TAM_VA_HUONG_TAM'
        : selfItems.length >= 2
          ? 'SONG_LY_TAM'
          : centripetalItems.length >= 2
            ? 'SONG_HUONG_TAM'
            : 'NONE');
    const tuHoaClass =
      cleanNonEmptyString(p.tuHoaClass) ??
      (hasSongTuHoa ? 'SONG_TU_HOA' : hasLy ? 'LY_TAM' : hasHuong ? 'HUONG_TAM' : 'NONE');
    const pStem = cleanNonEmptyString(p.stemVi) ?? cycleStemByBranch.get(p.branchIndex);

    tuHoaByBranch.push({
      branchIndex: p.branchIndex,
      branchVi: p.branchVi,
      palaceName: p.palaceName,
      ...(pStem ? { stemVi: pStem } : {}),
      selfTransforms: selfItems,
      centripetalTransforms: centripetalItems,
      oppositeOutwardTransforms: oppositeOutwardItems,
      hasSongTuHoa,
      songTuHoaKind,
      tuHoaClass,
    });

    if (p.palaceName === 'Tật Ách') continue;
    for (const st of selfItems) {
      pushSelf({
        branchIndex: p.branchIndex,
        branchVi: p.branchVi,
        palaceName: p.palaceName,
        kind: 'ly_tam',
        transform: st.transform,
        ...(st.starName ? { starName: st.starName } : {}),
      });
    }
    for (const ct of centripetalItems) {
      pushSelf({
        branchIndex: p.branchIndex,
        branchVi: p.branchVi,
        palaceName: p.palaceName,
        kind: 'huong_tam',
        transform: ct.transform,
        ...(ct.starName ? { starName: ct.starName } : {}),
        ...(ct.sourcePalaceName ? { sourcePalaceName: ct.sourcePalaceName } : {}),
      });
    }
  }

  for (const f of outboundFlights) {
    if (!f.isSelfTransform || f.fromPalaceName === 'Tật Ách') continue;
    const p = palaceByBranch.get(f.fromBranchIndex);
    if (!p) continue;
    pushSelf({
      branchIndex: p.branchIndex,
      branchVi: p.branchVi,
      palaceName: p.palaceName,
      kind: 'ly_tam',
      transform: f.transform,
      starName: f.starName,
    });
  }

  return { tuHoaByBranch, selfTransforms };
}

export function extractBacPhaiContext(
  sheet: BundleForEvidenceInput['activeSheet'],
  palaces: readonly BundlePalaceForEvidence[],
  hourKnown: boolean,
  resolvedTiming?: ReadingTimingContextInput | undefined,
  natalSihua?: readonly ReadingSihuaTransformInput[] | undefined,
): BacPhaiContextExtendedInput | undefined {
  if (!hourKnown || !sheet) return undefined;

  const sortedPalaces = [...palaces]
    .filter((p) => isValidBranchIndex(p.branchIndex))
    .sort((a, b) => a.branchIndex - b.branchIndex);
  const palaceByBranch = new Map<number, BundlePalaceForEvidence>();
  for (const p of sortedPalaces) palaceByBranch.set(p.branchIndex, p);

  const gengVariant = cleanNonEmptyString(sheet.gengSihuaVariant);
  const cycleStemByBranch = new Map<number, string>();
  if (Array.isArray(sheet.daiHanCycles)) {
    for (const c of sheet.daiHanCycles) {
      const s = cleanNonEmptyString(c.stemVi);
      if (isValidBranchIndex(c.branchIndex) && s) cycleStemByBranch.set(c.branchIndex, s);
    }
  }

  const { flightsByBranch, phiCungMatrix, outboundFlights } =
    buildBacPhaiPhiCungMatrixAndFlights(sheet, sortedPalaces, palaceByBranch, cycleStemByBranch, gengVariant);
  const laiNhanCung = buildBacPhaiLaiNhanContext(sheet.laiNhanCung, palaceByBranch, flightsByBranch);
  const banMenhSihua =
    natalSihua && natalSihua.length > 0
      ? normalizeSihuaList(natalSihua, sortedPalaces, true)
      : resolvedTiming?.banMenhSihua && resolvedTiming.banMenhSihua.length > 0
        ? normalizeSihuaList(resolvedTiming.banMenhSihua, sortedPalaces, true)
        : extractBanMenhSihua(sortedPalaces, true);
  const daiHanSihua = buildBacPhaiDaiHanSihua(
    sheet,
    sortedPalaces,
    palaceByBranch,
    resolvedTiming,
    gengVariant,
  );
  const luuNienSihua =
    resolvedTiming?.luuNienSihua && resolvedTiming.luuNienSihua.length > 0
      ? normalizeSihuaList(resolvedTiming.luuNienSihua, sortedPalaces, true)
      : normalizeSihuaList(sheet.luuNienSihua, sortedPalaces, true);
  const { tuHoaByBranch, selfTransforms } = buildBacPhaiTuHoaContext(
    sortedPalaces,
    palaceByBranch,
    flightsByBranch,
    outboundFlights,
    cycleStemByBranch,
    gengVariant,
  );

  if (
    !laiNhanCung &&
    outboundFlights.length === 0 &&
    phiCungMatrix.length === 0 &&
    selfTransforms.length === 0 &&
    tuHoaByBranch.length === 0 &&
    !daiHanSihua &&
    luuNienSihua.length === 0 &&
    banMenhSihua.length === 0
  ) {
    return undefined;
  }

  return {
    ...(laiNhanCung ? { laiNhanCung } : {}),
    ...(outboundFlights.length > 0 ? { outboundFlights } : {}),
    ...(phiCungMatrix.length > 0 ? { phiCungMatrix } : {}),
    ...(selfTransforms.length > 0 ? { selfTransforms } : {}),
    ...(tuHoaByBranch.length > 0 ? { tuHoaByBranch } : {}),
    ...(daiHanSihua ? { daiHanSihua } : {}),
    ...(luuNienSihua.length > 0 ? { luuNienSihua } : {}),
    ...(banMenhSihua.length > 0 ? { banMenhSihua } : {}),
  };
}


