import { sha256Canonical } from 'sovana-geo-time';
import {
  detectStructuredPatterns,
  type BaziChartIR,
  type ChartIR,
  type ZiweiChartIR,
} from 'sovana-kernel';
import { ensureServerDataReady } from './data.js';
import {
  computeServerExpertAsk,
  computeServerExpertAskWithContext,
} from './expertQa.js';
import {
  assessBaziStrengthConsistency,
  computeExpertPalaceScores,
  rankStructuralHierarchy,
} from './expertScoring.js';
import {
  cleanClassicalSource,
  getPalaceMajorProfile,
} from './expertSynthesis.js';
import {
  errorResponse,
  jsonResponse,
} from './http.js';
import { validateExpertAskBody } from './validation.js';

export interface GroundedVerifiedCitation {
  ruleId: string;
  sourceVi: string;
  quoteVi: string;
  hanziOriginal?: string;
  classicalQuoteVi?: string;
  classicalStatus?: string;
}

export interface GroundedDeepReadPrompt {
  systemPrompt: string;
  userPrompt: string;
  promptHash: string;
  citedRuleIds: string[];
}

export interface BuildGroundedPromptOptions {
  baziOverride?: BaziChartIR;
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  focusPalaceName?: string;
}

const EDITORIAL_SOURCE_RE = /tổng hợp kỹ thuật|editorial_synthesis|chưa đối chiếu nguyên văn/i;

function filterVerifiedCitations(
  citations: readonly GroundedVerifiedCitation[],
): GroundedVerifiedCitation[] {
  const out: GroundedVerifiedCitation[] = [];
  const seen = new Set<string>();
  for (const c of citations) {
    if (!c || typeof c.ruleId !== 'string' || !c.ruleId.trim()) continue;
    if (seen.has(c.ruleId)) continue;
    if (c.classicalStatus !== undefined && c.classicalStatus !== 'verified') continue;
    if (EDITORIAL_SOURCE_RE.test(c.sourceVi || '')) continue;
    const hasHanzi = typeof c.hanziOriginal === 'string' && c.hanziOriginal.trim().length > 0;
    const hasClassicalQuote =
      typeof c.classicalQuoteVi === 'string' && c.classicalQuoteVi.trim().length > 0;
    if (!hasHanzi && !hasClassicalQuote) continue;
    seen.add(c.ruleId);
    out.push({
      ...c,
      sourceVi: cleanClassicalSource(c.sourceVi) || c.sourceVi,
      classicalStatus: 'verified',
    });
  }
  return out;
}

function selectActiveZiweiSheet(
  chartIR: ChartIR,
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh',
): ZiweiChartIR {
  if (activeSilo === 'bac-phai-phi-tinh' && chartIR.ziweiBacPhaiPhiTinh) {
    return chartIR.ziweiBacPhaiPhiTinh;
  }
  if (activeSilo === 'toan-thu') {
    return chartIR.ziweiToanThu;
  }
  return chartIR.ziweiNamPhai;
}

function serializeBaziFacts(bazi: BaziChartIR, invariantOnly: boolean): string {
  const evalBazi = assessBaziStrengthConsistency(bazi);
  const pillars = [
    `Năm: ${bazi.yearPillar.pillar.stemVi} ${bazi.yearPillar.pillar.branchVi}`,
    `Tháng: ${bazi.monthPillar.pillar.stemVi} ${bazi.monthPillar.pillar.branchVi}`,
    `Ngày (Nhật Chủ): ${bazi.dayPillar.pillar.stemVi} ${bazi.dayPillar.pillar.branchVi}`,
    ...(invariantOnly
      ? ['Giờ: CHƯA KHÓA GIỜ SINH (chế độ bất biến 3 trụ, cấm suy đoán 12 cung Tử Vi)']
      : [`Giờ: ${bazi.hourPillar.pillar.stemVi} ${bazi.hourPillar.pillar.branchVi}`]),
  ];

  const lines = [
    `[BÁT TỰ — VƯỢNG SUY → BỆNH/DƯỢC → ĐIỀU HẬU → DỤNG THẦN]`,
    `- Tứ Trụ: ${pillars.join(' | ')}`,
    `- Nhật Chủ: ${bazi.dayMasterStemVi} (hành ${bazi.dayMasterElementVi})`,
    `- effectiveStrengthClass: ${evalBazi.effectiveStrengthClass} (${evalBazi.strengthLabelVi}) | effectiveDayMasterScoreBps: ${evalBazi.effectiveDayMasterScoreBps} | isBorderline: ${evalBazi.isBorderline ? 'true' : 'false'}`,
    ...(evalBazi.borderlineNoteVi ? `- Lưu ý ngưỡng cân bằng: ${evalBazi.borderlineNoteVi}` : []),
    ...(evalBazi.specialPattern !== 'NONE' && evalBazi.specialPatternLabelVi
      ? `- Cách cục đặc biệt Bát Tự: ${evalBazi.specialPatternLabelVi} (${evalBazi.specialPattern})`
      : []),
    `- Bệnh/Dược (${evalBazi.priorityMode}): ${evalBazi.benhDuocSummaryVi || 'Theo cân bằng Phù Ức'}`,
    `- Điều Hậu: ${evalBazi.dieuHauSummaryVi || (evalBazi.dieuHauPrimaryStemsVi.length > 0 ? evalBazi.dieuHauPrimaryStemsVi.join(', ') : 'Bình hòa')}`,
    `- Dụng Thần: ${evalBazi.dungThanElementVi} | Hỷ Thần: ${evalBazi.hyThanElementVi}${evalBazi.kyThanElementsVi.length > 0 ? ` | Kỵ Thần: ${evalBazi.kyThanElementsVi.join(', ')}` : ''}`,
  ];
  return lines.join('\n');
}

function serializeZiweiFacts(
  chartIR: ChartIR,
  activeSilo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh',
  focusPalaceName?: string,
): string {
  const sheet = selectActiveZiweiSheet(chartIR, activeSilo);
  const scores = computeExpertPalaceScores(sheet);
  const patterns = detectStructuredPatterns(sheet);
  const focusPalace =
    (focusPalaceName ? sheet.palaces.find((p) => p.palaceName === focusPalaceName) : undefined) ??
    sheet.palaces[sheet.menhBranch]!;
  const hierarchy = rankStructuralHierarchy(sheet, scores, patterns, focusPalace);
  const menh = sheet.palaces[sheet.menhBranch]!;
  const than = sheet.palaces[sheet.thanBranch]!;

  const patternLines = [
    ...hierarchy.topPatterns.map(
      (p) =>
        `  * ${p.nameVi} (${p.hanziOriginal}) [${p.effectiveLevel}] tại ${p.palaces.join(', ')}${
          p.tuanTrietModifiers.length > 0 ? ` | Tuần/Triệt: ${p.tuanTrietModifiers.join('/')}` : ''
        }`,
    ),
    ...hierarchy.brokenPatterns.map(
      (p) =>
        `  * PHÁ CÁCH / CHIẾT GIẢM: ${p.nameVi} (${p.hanziOriginal}) tại ${p.palaces.join(', ')}${
          p.satModifiers.length > 0 ? ` | Sát tinh: ${p.satModifiers.join(', ')}` : ''
        }${p.tuanTrietModifiers.length > 0 ? ` | Tuần/Triệt: ${p.tuanTrietModifiers.join('/')}` : ''}`,
    ),
  ];

  const palaceLines = sheet.palaces.map((p) => {
    const info = getPalaceMajorProfile(p);
    const sc = scores.find((s) => s.branchIndex === p.branchIndex);
    const tt = [p.tuanTrung ? 'Tuần' : '', p.trietLo ? 'Triệt' : ''].filter(Boolean).join('/');
    const sihua = [...p.majorStars, ...p.minorStars]
      .filter((s) => s.sihuaTransform)
      .map((s) => `${s.name} ${s.sihuaTransform}`)
      .join(', ');
    return `  - ${p.palaceName} (${p.branchVi}, ${sc?.score ?? 0}/100): ${info.starPhraseVi}${tt ? ` | ${tt}` : ''}${sihua ? ` | Tứ Hóa: ${sihua}` : ''}`;
  });

  const tp = hierarchy.tamPhuongConvergence;
  return [
    `[TỬ VI ĐẨU SỐ — HỆ PHÁI: ${sheet.silo}]`,
    `- Bản Mệnh: ${sheet.banMenhNapAmVi} | Cục: ${sheet.cucNameVi} | Mệnh tại ${menh.branchVi} | Thân cư ${than.palaceName} (${than.branchVi})`,
    `- (a) Cách cục & Phá cách (Tuần/Triệt/Sát tinh chế hóa):`,
    ...(patternLines.length > 0 ? patternLines : ['  * Không có cách cục đặc biệt nổi trội; luận theo chính tinh bản cung và tam phương.']),
    `- (b) Tam Phương Tứ Chính & Tứ Hóa hội chiếu (trọng tâm ${tp.focusPalaceName} - ${tp.focusBranchVi}):`,
    `  * Đối cung: ${tp.oppositePalaceName} | Tam hợp: ${tp.tamHopPalaces.join(' – ')} | Tứ Hóa hội: ${tp.sihuaHits.length > 0 ? tp.sihuaHits.join('; ') : 'Không có Tứ Hóa trực chiếu'}`,
    `- 12 Cung tất định (ChartIR):`,
    ...palaceLines,
  ].join('\n');
}

export function buildGroundedDeepReadPrompt(
  chartIR: ChartIR | null,
  verifiedCitations: readonly GroundedVerifiedCitation[],
  question: string,
  options?: BuildGroundedPromptOptions,
): GroundedDeepReadPrompt {
  const cleanCitations = filterVerifiedCitations(verifiedCitations);
  const citedRuleIds = cleanCitations.map((c) => c.ruleId);

  const systemPrompt = [
    'Bạn là chuyên gia luận giải Tử Vi Đẩu Số & Tứ Trụ Bát Tự theo nguyên tắc KHÔNG BỊA ĐẶT (Zero-Hallucination Grounded Synthesis).',
    'QUY TẮC KHÓA CỨNG (BẮT BUỘC TUÂN THỦ 100%):',
    '1. CHỈ sử dụng các dữ kiện tất định có trong khối [CHART_IR] được cung cấp. TUYỆT ĐỐI CẤM bịa thêm sao, di chuyển sao sang cung khác, hoặc thêm lưu niên/đại vận không có trong dữ liệu.',
    '2. TUYỆT ĐỐI CẤM tự tính lại hoặc đảo ngược vượng suy Bát Tự (`effectiveStrengthClass`) và Dụng Thần đã chốt trong [CHART_IR]. Không được đưa ra nhận định mâu thuẫn giữa Thân Vượng và Thân Nhược.',
    '3. CHỈ trích dẫn sách cổ hoặc nguyên văn có trong danh sách [VERIFIED_CLASSICAL_CITATIONS]. TUYỆT ĐỐI CẤM bịa tên cổ thư, bịa chữ Hán hoặc gán tổng hợp kỹ thuật thành trích dẫn cổ thư.',
    '4. Trình tự luận giải cấu trúc bắt buộc: (a) Cách cục & Phá cách (xét Tuần/Triệt và Sát tinh chế hóa trước) → (b) Tam Phương Tứ Chính & Tứ Hóa hội chiếu → (c) Bát Tự Vượng Suy (có xét ngưỡng cận cân bằng isBorderline nếu có) → Bệnh/Dược → Điều Hậu → Dụng Thần.',
    'Trả lời câu hỏi trước bằng tiếng Việt đời thường. Nêu một biểu hiện cụ thể và điều kiện có thể làm thay đổi nhận định. Đặt giải thích chuyên môn sau kết luận.',
    'Không tự gán nghề, tình trạng gia đình hay tài sản. Tách dữ kiện người hỏi cung cấp khỏi diễn giải. Phân biệt năm đang luận và đại vận xem trước.',
    'Ghi riêng căn cứ Tân Biên, nguồn bổ sung và ví dụ hiện đại. Không suy ra bệnh, tuổi thọ, khả năng sinh con hoặc quyết định tài chính từ lá số.',
    '5. Khi dẫn chứng quy tắc đã kiểm chứng, ghi kèm mã quy tắc `[ruleId]` tương ứng; nếu không có trích dẫn cổ thư phù hợp, chỉ luận dựa trên cấu trúc [CHART_IR] và không tự chế nguồn.',
  ].join('\n');

  const bazi = chartIR?.bazi ?? options?.baziOverride;
  const chartSections: string[] = [];
  if (chartIR) {
    chartSections.push(serializeZiweiFacts(chartIR, options?.activeSilo, options?.focusPalaceName));
  }
  if (bazi) {
    chartSections.push(serializeBaziFacts(bazi, !chartIR));
  }

  const citationBlock =
    cleanCitations.length > 0
      ? cleanCitations
          .map(
            (c) =>
              `- [${c.ruleId}] (${c.sourceVi}): "${c.quoteVi}"${c.hanziOriginal ? ` | Nguyên văn: ${c.hanziOriginal}` : ''}`,
          )
          .join('\n')
      : '- (Không có trích dẫn cổ thư verified khớp trực tiếp; chỉ bám sát dữ kiện [CHART_IR], tuyệt đối không tự chế trích dẫn cổ thư.)';

  const userPrompt = [
    '[CHART_IR]',
    chartSections.join('\n\n') || '(Không có dữ liệu lá số)',
    '',
    '[VERIFIED_CLASSICAL_CITATIONS]',
    citationBlock,
    '',
    '[CÂU HỎI NGƯỜI DÙNG]',
    question.trim(),
  ].join('\n');

  const promptHash = sha256Canonical({ systemPrompt, userPrompt, citedRuleIds });

  return {
    systemPrompt,
    userPrompt,
    promptHash,
    citedRuleIds,
  };
}

function resolveGeminiApiKey(rawBody: unknown): string | null {
  const envKey = process.env.GEMINI_API_KEY?.trim();
  if (envKey) return envKey;
  if (
    process.env.ALLOW_BYOK_GEMINI === 'true' &&
    rawBody &&
    typeof rawBody === 'object' &&
    !Array.isArray(rawBody)
  ) {
    const candidate = (rawBody as Record<string, unknown>).apiKey;
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }
  return null;
}

async function callGeminiGrounded(
  apiKey: string,
  groundedPrompt: GroundedDeepReadPrompt,
): Promise<string | null> {
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: groundedPrompt.systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: groundedPrompt.userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1400,
      },
    }),
  });

  if (!response.ok) return null;
  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = payload.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();
  return text || null;
}

export async function handleExpertDeepReadBody(rawBody: Record<string, unknown>): Promise<Response> {
  const reqCheck = validateExpertAskBody(rawBody);
  if ('response' in reqCheck) return reqCheck.response;

  try {
    await ensureServerDataReady();
    const ctxResult = computeServerExpertAskWithContext(reqCheck.data);
    if (!ctxResult.ok) {
      return errorResponse(400, 'VALIDATION_ERROR', ctxResult.message);
    }
    const deterministicAnswer =
      ctxResult.answer ??
      (() => {
        const fallback = computeServerExpertAsk(reqCheck.data);
        return fallback.ok ? fallback.answer : null;
      })();
    if (!deterministicAnswer) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Không thể tổng hợp lời luận từ dữ liệu đầu vào.');
    }

    const verifiedCitations: GroundedVerifiedCitation[] =
      ctxResult.combinatorialBrief?.verifiedRuleCitations ?? [];
    const focusPalaceName = deterministicAnswer.evidence.focusPalaces[0]?.palaceName;

    const groundedPrompt = buildGroundedDeepReadPrompt(
      ctxResult.chart,
      verifiedCitations,
      reqCheck.data.questionText,
      {
        baziOverride: ctxResult.bazi,
        activeSilo: reqCheck.data.birthInput.activeSilo,
        ...(focusPalaceName ? { focusPalaceName } : {}),
      },
    );

    const apiKey = resolveGeminiApiKey(rawBody);
    if (!apiKey) {
      return jsonResponse({
        ok: true,
        mode: 'deterministic_fallback',
        answer: deterministicAnswer,
        groundedPrompt,
        citedRuleIds: groundedPrompt.citedRuleIds,
        promptHash: groundedPrompt.promptHash,
      });
    }

    try {
      const llmText = await callGeminiGrounded(apiKey, groundedPrompt);
      if (llmText) {
        return jsonResponse({
          ok: true,
          mode: 'grounded_llm',
          answer: {
            ...deterministicAnswer,
            deepReadVi: llmText,
          },
          citedRuleIds: groundedPrompt.citedRuleIds,
          promptHash: groundedPrompt.promptHash,
        });
      }
    } catch {
      // Fall back safely to deterministic output on upstream timeout/network failure
    }

    return jsonResponse({
      ok: true,
      mode: 'deterministic_fallback',
      answer: deterministicAnswer,
      groundedPrompt,
      citedRuleIds: groundedPrompt.citedRuleIds,
      promptHash: groundedPrompt.promptHash,
    });
  } catch {
    return errorResponse(
      500,
      'INTERNAL_ERROR',
      'Không thể tổng hợp luận giải chuyên sâu từ dữ liệu đầu vào.',
    );
  }
}
