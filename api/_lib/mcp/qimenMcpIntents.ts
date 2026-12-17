import {
  buildQimenClassicalAnalysis,
  parseQimenIntent,
  type QimenClassicalAnalysis,
  type QimenDirectionRecommendation,
  type QimenIntent,
  type QimenPalaceAnalysis,
  type QimenPolarity,
  type QimenWasmChart,
  type QimenWasmPalace,
} from '../qimenAnalysis.js';

export type ExtendedMcpQimenIntent = 'tinh-cam' | 'tim-do' | 'suc-khoe';
export type McpQimenIntent = QimenIntent | ExtendedMcpQimenIntent;

export const ALL_MCP_QIMEN_INTENTS = [
  'tong-quat',
  'tong-quan',
  'xuat-hanh',
  'cau-tai',
  'cong-danh',
  'dam-phan',
  'ky-ket',
  'thi-cu',
  'tinh-cam',
  'tim-do',
  'suc-khoe',
] as const;

export const NON_MEDICAL_QIMEN_DISCLAIMER_VI =
  'Lưu ý phi y khoa: Phân tích Kỳ Môn chỉ mang tính tham khảo truyền thống về phương vị và nhịp nghỉ ngơi – dưỡng sinh, không đưa ra chẩn đoán y khoa, không kê đơn và không thay thế thăm khám bác sĩ hay cơ sở y tế chuyên môn.';

export interface McpQimenClassicalAnalysis extends Omit<QimenClassicalAnalysis, 'intent'> {
  intent: McpQimenIntent;
  nonMedicalDisclaimerVi?: string;
}

const EXTENDED_INTENT_LABELS_VI: Readonly<Record<ExtendedMcpQimenIntent, string>> = {
  'tinh-cam': 'Tình cảm · Hôn nhân · Hòa hợp',
  'tim-do': 'Tìm đồ thất lạc · Truy tìm phương vị',
  'suc-khoe': 'Sức khỏe · Dưỡng sinh · Nghỉ ngơi (Tham khảo phi y khoa)',
};

const EXTENDED_GATE_BONUS: Readonly<Record<ExtendedMcpQimenIntent, Readonly<Record<string, number>>>> = {
  'tinh-cam': {
    'huu-mon': 10,
    'sinh-mon': 6,
    'khai-mon': 4,
    'canh-mon': 2,
    'thuong-mon': -8,
    'kinh-mon': -8,
    'tu-mon': -6,
  },
  'tim-do': {
    'sinh-mon': 8,
    'khai-mon': 8,
    'canh-mon': 6,
    'huu-mon': 4,
    'do-mon': -6,
    'tu-mon': -5,
  },
  'suc-khoe': {
    'huu-mon': 10,
    'sinh-mon': 10,
    'khai-mon': 5,
    'tu-mon': -10,
    'thuong-mon': -8,
    'kinh-mon': -6,
  },
};

function isExtendedMcpQimenIntent(raw: string): raw is ExtendedMcpQimenIntent {
  return raw === 'tinh-cam' || raw === 'tim-do' || raw === 'suc-khoe';
}

function classifyScore(score: number): { polarity: QimenPolarity; tierVi: string } {
  if (score >= 68) {
    return { polarity: 'cat', tierVi: score >= 80 ? 'Đại Cát' : 'Cát' };
  }
  if (score >= 45) {
    return { polarity: 'trung', tierVi: 'Bình Hòa' };
  }
  return { polarity: 'hung', tierVi: score < 30 ? 'Đại Hung' : 'Bất Lợi' };
}

function toRecommendation(
  p: QimenPalaceAnalysis,
  kind: 'best' | 'avoid',
): QimenDirectionRecommendation {
  const parts: string[] = [];
  if (p.gateVi) {
    parts.push(p.gateRelation ? `${p.gateVi} (${p.gateRelation.labelVi})` : p.gateVi);
  }
  if (p.starVi) parts.push(p.starVi);
  if (p.deityVi) parts.push(p.deityVi);
  if (p.cuuDon.length > 0) parts.push(p.cuuDon[0]!.nameVi);
  else if (p.khacUngEntries.length > 0) parts.push(p.khacUngEntries[0]!.nameVi);
  if (p.isLucNghiKichHinh) parts.push('Lục Nghi Kích Hình');
  if (p.isMaXungKhong) parts.push('Mã xung Không');
  else if (p.isTuanKhong) parts.push('Tuần Không');

  const prefix = kind === 'best' ? 'Ưu tiên' : 'Tránh';
  return {
    palace: p.palace,
    directionVi: p.directionVi,
    trigramVi: p.trigramVi,
    score: p.score,
    polarity: p.polarity,
    tierVi: p.tierVi,
    gateVi: p.gateVi,
    starVi: p.starVi,
    deityVi: p.deityVi,
    heavenStemVi: p.heavenStemVi,
    earthStemVi: p.earthStemVi,
    carriedHeavenStemVi: p.carriedHeavenStemVi,
    gateRelation: p.gateRelation,
    khacUngNamesVi: p.khacUngEntries.map((k) => k.nameVi),
    cuuDonNamesVi: p.cuuDon.map((d) => d.nameVi),
    isTuanKhong: p.isTuanKhong,
    isMaXungKhong: p.isMaXungKhong,
    isLucNghiKichHinh: p.isLucNghiKichHinh,
    summaryVi: `${prefix} ${p.directionVi} (${p.trigramVi}): ${parts.join(' · ')}.`,
  };
}

function formatDirectionList(
  palaces: readonly QimenPalaceAnalysis[],
  kind: 'best' | 'avoid',
): string {
  return palaces
    .map((p) => {
      const tag =
        kind === 'best' && p.cuuDon.length > 0
          ? p.cuuDon[0]!.nameVi
          : p.khacUngEntries.length > 0
            ? p.khacUngEntries[0]!.nameVi
            : p.isLucNghiKichHinh
              ? 'Kích Hình'
              : p.isMaXungKhong
                ? 'Mã xung Không'
                : p.isTuanKhong
                  ? 'Tuần Không'
                  : null;
      return `${p.directionVi} (${p.gateVi ?? p.trigramVi}${tag ? `, ${tag}` : ''} · ${p.score}đ)`;
    })
    .join('; ');
}

function ensureNonMedicalFraming(analysis: McpQimenClassicalAnalysis): McpQimenClassicalAnalysis {
  const alreadyHasDisclaimer =
    /phi y khoa|không chẩn đoán|cơ sở y tế|bác sĩ/iu.test(analysis.directionalAdviceVi);
  return {
    ...analysis,
    nonMedicalDisclaimerVi: analysis.nonMedicalDisclaimerVi ?? NON_MEDICAL_QIMEN_DISCLAIMER_VI,
    directionalAdviceVi: alreadyHasDisclaimer
      ? analysis.directionalAdviceVi
      : `${analysis.directionalAdviceVi} ${NON_MEDICAL_QIMEN_DISCLAIMER_VI}`.trim(),
  };
}

function applyExtendedIntentOverlay(
  chart: QimenWasmChart,
  base: QimenClassicalAnalysis,
  intent: ExtendedMcpQimenIntent,
): McpQimenClassicalAnalysis {
  const rawByPalace = new Map<number, QimenWasmPalace>();
  for (const raw of Array.isArray(chart.palaces) ? chart.palaces : []) {
    if (raw && typeof raw.palace === 'number') {
      rawByPalace.set(raw.palace, raw);
    }
  }

  const hourStemVi =
    chart.pillars?.hour?.stemVi === 'Giáp'
      ? (chart.xunHead?.hiddenStemVi ?? 'Giáp')
      : (chart.pillars?.hour?.stemVi ?? null);

  let timeStemPalace: QimenPalaceAnalysis | null = null;

  const adjustedPalaces: QimenPalaceAnalysis[] = base.palaces.map((p) => {
    const raw = rawByPalace.get(p.palace);
    const gateId = raw?.gateId ?? '';
    const deityId = raw?.deityId ?? '';
    const starId = raw?.starId ?? '';
    const reasonsVi = [...p.reasonsVi];
    let delta = EXTENDED_GATE_BONUS[intent][gateId] ?? 0;

    if (intent === 'tinh-cam') {
      if (deityId === 'luc-hop') {
        delta += 10;
        reasonsVi.push('Lục Hợp cát thần chủ nhân duyên hòa hợp');
      } else if (deityId === 'thai-am') {
        delta += 5;
        reasonsVi.push('Thái Âm trợ duyên êm dịu, tinh tế');
      } else if (deityId === 'bach-ho' || deityId === 'dang-xa') {
        delta -= 5;
      }
      if (p.heavenStemVi === 'Ất' || p.carriedHeavenStemVi === 'Ất') {
        delta += 5;
        reasonsVi.push('Ất Kỳ trợ hòa hợp tình cảm');
      }
      if (starId === 'thien-phu' || starId === 'thien-tam') {
        delta += 3;
      }
      if (gateId === 'huu-mon' && p.gateVi) {
        reasonsVi.push('Hưu Môn hợp chuyện gặp gỡ, gắn kết tình cảm');
      }
    } else if (intent === 'tim-do') {
      if (
        hourStemVi &&
        (p.heavenStemVi === hourStemVi || p.carriedHeavenStemVi === hourStemVi)
      ) {
        delta += 6;
        reasonsVi.push(`Thời Can (${hourStemVi}) lâm cung — phương vị trọng tâm khi rà soát vật thất lạc`);
      }
      if (deityId === 'truc-phu') delta += 5;
      else if (deityId === 'thai-am') {
        delta += 4;
        reasonsVi.push('Thái Âm gợi ý vị trí khuất ánh sáng hoặc trong nhà');
      } else if (deityId === 'cuu-dia') {
        delta += 3;
        reasonsVi.push('Cửu Địa gợi ý vị trí thấp, sát nền hoặc hộc chứa');
      } else if (deityId === 'huyen-vu') {
        delta -= 5;
        reasonsVi.push('Huyền Vũ dễ che khuất tầm nhìn, cần kiểm tra kỹ góc khuất');
      }
      if (starId === 'thien-tam' || starId === 'thien-nham') delta += 4;
      if (gateId === 'canh-mon') {
        reasonsVi.push('Cảnh Môn tăng khả năng thấy manh mối rõ ràng');
      }
    } else {
      // suc-khoe: strictly traditional non-medical wellness & restorative timing framing
      if (starId === 'thien-tam') {
        delta += 8;
        reasonsVi.push('Thiên Tâm cát tinh lợi điều dưỡng và sắp xếp nhịp nghỉ ngơi');
      } else if (starId === 'thien-phu') {
        delta += 4;
      } else if (starId === 'thien-nhue') {
        delta -= 6;
        reasonsVi.push('Thiên Nhuế nhắc ưu tiên giảm tải và nghỉ ngơi (tham khảo phi y khoa)');
      }
      if (p.heavenStemVi === 'Ất' || p.carriedHeavenStemVi === 'Ất') {
        delta += 6;
        reasonsVi.push('Ất Kỳ cát tượng cho dưỡng sinh, hồi phục nhẹ nhàng');
      }
      if (deityId === 'truc-phu') delta += 5;
      else if (deityId === 'thai-am') delta += 4;
      else if (deityId === 'bach-ho') delta -= 6;
      if ((gateId === 'huu-mon' || gateId === 'sinh-mon') && p.gateVi) {
        reasonsVi.push(`${p.gateVi} lợi nghỉ ngơi và bồi dưỡng tinh thần`);
      }
    }

    const nextScore = Math.max(0, Math.min(100, p.score + delta));
    const { polarity, tierVi } = classifyScore(nextScore);
    const updated: QimenPalaceAnalysis = {
      ...p,
      score: nextScore,
      polarity,
      tierVi,
      reasonsVi: Array.from(new Set(reasonsVi)),
    };
    if (
      intent === 'tim-do' &&
      hourStemVi &&
      (updated.heavenStemVi === hourStemVi || updated.carriedHeavenStemVi === hourStemVi) &&
      !timeStemPalace
    ) {
      timeStemPalace = updated;
    }
    return updated;
  });

  const sortedDesc = [...adjustedPalaces].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.palace - b.palace;
  });
  const favorableDesc = sortedDesc.filter((p) => p.score >= 45);
  let bestCount = 2;
  if (favorableDesc.length >= 3 && favorableDesc[2]!.score >= 58) {
    bestCount = 3;
  }
  const bestSource =
    favorableDesc.length >= 2 ? favorableDesc.slice(0, bestCount) : sortedDesc.slice(0, 2);
  const bestSet = new Set(bestSource.map((p) => p.palace));
  const bestDirections = bestSource.map((p) => toRecommendation(p, 'best'));

  const remainingAsc = [...adjustedPalaces]
    .filter((p) => !bestSet.has(p.palace))
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      return a.palace - b.palace;
    });
  const negativeAsc = remainingAsc.filter((p) => p.score < 45);
  const avoidSource =
    negativeAsc.length >= 2 ? negativeAsc.slice(0, 4) : remainingAsc.slice(0, 2);
  const avoidDirections = avoidSource.map((p) => toRecommendation(p, 'avoid'));

  const juLabel = typeof chart.juLabelVi === 'string' ? chart.juLabelVi : 'Kỳ Môn Độn Giáp';
  const trucPhuVi = chart.trucPhu?.starVi ? `Trực Phù ${chart.trucPhu.starVi}` : '';
  const trucSuVi = chart.trucSu?.gateVi ? `Trực Sử ${chart.trucSu.gateVi}` : '';
  const coreHeader = [juLabel, trucPhuVi, trucSuVi].filter(Boolean).join(' · ');

  const adviceSegments: string[] = [];
  if (base.structuralPatterns.isNguBatNgoThoi && base.structuralPatterns.nguBatNgoThoi.warningVi) {
    adviceSegments.push(base.structuralPatterns.nguBatNgoThoi.warningVi);
  }
  adviceSegments.push(
    `Xét bàn ${coreHeader} (Ký Khôn 2) cho mục đích ${EXTENDED_INTENT_LABELS_VI[intent]}:`,
  );
  if (intent === 'tim-do' && timeStemPalace) {
    const tsp = timeStemPalace as QimenPalaceAnalysis;
    adviceSegments.push(
      `Thời Can (${hourStemVi}) rơi cung ${tsp.trigramVi} (hướng ${tsp.directionVi}, ${tsp.gateVi ?? '—'} · ${tsp.deityVi ?? '—'}) — nên ưu tiên rà soát theo phương vị này.`,
    );
  }
  if (bestDirections.length > 0) {
    adviceSegments.push(
      base.structuralPatterns.isNguBatNgoThoi
        ? `Phương tương đối khá hơn (chỉ nên dùng nếu bất khả kháng): ${formatDirectionList(bestSource, 'best')}.`
        : `Phương cát nên ưu tiên: ${formatDirectionList(bestSource, 'best')}.`,
    );
  }
  if (avoidDirections.length > 0) {
    adviceSegments.push(`Phương bất lợi nên tránh: ${formatDirectionList(avoidSource, 'avoid')}.`);
  }
  if (base.structuralPatterns.isPhucNgam || base.structuralPatterns.isPhanNgam) {
    adviceSegments.push(base.structuralPatterns.summaryVi);
  }
  if (base.cuuDonHighlights.length > 0) {
    const donList = base.cuuDonHighlights.map((d) => `${d.nameVi} (${d.directionVi})`).join(', ');
    adviceSegments.push(`Cửu Độn cát cách: ${donList}.`);
  }
  if (base.lucNghiKichHinh.length > 0) {
    const kichHinhList = base.lucNghiKichHinh
      .map((k) => `${k.stemVi} tại hướng ${k.directionVi}`)
      .join(', ');
    adviceSegments.push(`Lưu ý Lục Nghi Kích Hình (${kichHinhList}) — hạn chế khởi sự hướng này.`);
  }

  const result: McpQimenClassicalAnalysis = {
    ...base,
    intent,
    intentLabelVi: EXTENDED_INTENT_LABELS_VI[intent],
    palaces: adjustedPalaces,
    bestDirections,
    avoidDirections,
    directionalAdviceVi: adviceSegments.join(' '),
  };

  return intent === 'suc-khoe' ? ensureNonMedicalFraming(result) : result;
}

export function resolveMcpQimenAnalysis(
  chart: QimenWasmChart,
  rawIntent: unknown,
):
  | { ok: true; intent: McpQimenIntent; qimenAnalysis: McpQimenClassicalAnalysis }
  | { ok: false; message: string } {
  if (rawIntent === undefined || rawIntent === null || rawIntent === '') {
    const qimenAnalysis = buildQimenClassicalAnalysis(chart, 'tong-quat');
    return { ok: true, intent: qimenAnalysis.intent, qimenAnalysis };
  }

  if (typeof rawIntent !== 'string') {
    return {
      ok: false,
      message: `Field 'intent' must be one of: ${ALL_MCP_QIMEN_INTENTS.join(', ')}.`,
    };
  }

  const trimmed = rawIntent.trim();
  const nativeIntent = parseQimenIntent(trimmed);
  if (nativeIntent) {
    const nativeAnalysis = buildQimenClassicalAnalysis(chart, nativeIntent) as McpQimenClassicalAnalysis;
    const finalized =
      (nativeIntent as string) === 'suc-khoe'
        ? ensureNonMedicalFraming(nativeAnalysis)
        : nativeAnalysis;
    return { ok: true, intent: finalized.intent, qimenAnalysis: finalized };
  }

  if (isExtendedMcpQimenIntent(trimmed)) {
    const base = buildQimenClassicalAnalysis(chart, 'tong-quat');
    const overlaid = applyExtendedIntentOverlay(chart, base, trimmed);
    return { ok: true, intent: overlaid.intent, qimenAnalysis: overlaid };
  }

  return {
    ok: false,
    message: `Field 'intent' must be one of: ${ALL_MCP_QIMEN_INTENTS.join(', ')}.`,
  };
}
