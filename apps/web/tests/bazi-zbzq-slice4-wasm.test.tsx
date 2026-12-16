/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type {
  GroundedReadingTopic,
  ReadingDraft,
  ReadingEvidencePacket,
  SourceExcerpt,
} from '../../../shared/groundedReadingTypes';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { PrintFullDossier } from '../src/components/PrintFullDossier';
import {
  evaluateAnnualCrossCheck,
  evaluateCareerCrossCheck,
  evaluateWealthCrossCheck,
} from '../src/components/plain-reading/baziCrossCheck';
import type { GroundedReadingNote } from '../src/components/plain-reading/groundedNote';
import type { WealthSourceReading } from '../src/components/plain-reading/wealthSourceReadings';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';

interface StubModelRequest {
  readonly topic: GroundedReadingTopic;
  readonly payload: {
    readonly packet: ReadingEvidencePacket;
    readonly supportingExcerpts: readonly SourceExcerpt[];
  };
}

interface StubModelClient {
  readonly adapterName: string;
  generateJson(req: StubModelRequest): Promise<{ readonly ok: true; readonly parsedJson: unknown; readonly modelId?: string }>;
}

let handleChartBundleRequest: (
  req: Request,
  groundedOptions?: { modelClient?: StubModelClient },
) => Promise<Response>;
let buildDeterministicReadingDraft: (
  packet: ReadingEvidencePacket,
  supportingExcerpts: readonly SourceExcerpt[],
) => ReadingDraft;
let ensureServerDataReady: () => Promise<void>;
let resetRateLimitStore: () => void;

beforeAll(async () => {
  const bundleRoutePath = new URL('../../../api/chart/bundle.ts', import.meta.url).pathname;
  const readingAgentPath = new URL('../../../api/_lib/readingAgent.ts', import.meta.url).pathname;
  const dataPath = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  const rateLimitPath = new URL('../../../api/_lib/rateLimit.ts', import.meta.url).pathname;
  ({ handleChartBundleRequest } = await import(/* @vite-ignore */ bundleRoutePath));
  ({ buildDeterministicReadingDraft } = await import(/* @vite-ignore */ readingAgentPath));
  ({ ensureServerDataReady } = await import(/* @vite-ignore */ dataPath));
  ({ resetRateLimitStore } = await import(/* @vite-ignore */ rateLimitPath));
  await ensureServerDataReady();
});

afterEach(() => {
  cleanup();
  resetRateLimitStore();
});

let ipSeq = 1;
function postJson(path: string, body: Record<string, unknown>): Request {
  return new Request(`https://vanmenh.sovana.ai${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh.sovana.ai',
      'X-Forwarded-For': `198.51.100.${(ipSeq++ % 200) + 20}`,
    },
    body: JSON.stringify(body),
  });
}

function makeProfile(params: {
  year: number;
  month: number;
  day: number;
  hour?: number;
  gender?: 'male' | 'female';
  mode?: 'EXACT_TIME' | 'UNKNOWN' | 'TIME_WINDOW';
}): BirthProfileState {
  const mode = params.mode ?? (params.hour !== undefined ? 'EXACT_TIME' : 'UNKNOWN');
  const hasTime = mode === 'EXACT_TIME';
  return {
    ...createBlankBirthProfile(),
    hasBirthDate: true,
    hasBirthTime: hasTime,
    year: params.year,
    month: params.month,
    day: params.day,
    hour: params.hour ?? 12,
    minute: 0,
    gender: params.gender ?? 'female',
    birthLocation: 'Hà Nội',
    hourCertaintyMode: mode,
    hourOrigin: hasTime ? 'entered' : undefined,
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
  };
}

function makeBirthBody(params: {
  year: number;
  month: number;
  day: number;
  hour: number;
  gender?: 'male' | 'female';
  birthTimeMode?: 'EXACT_TIME' | 'UNKNOWN' | 'TIME_WINDOW';
}) {
  const mode = params.birthTimeMode ?? 'EXACT_TIME';
  return {
    birthInput: {
      id: `priv-slice4-dom-${params.year}-${params.month}-${params.day}`,
      fullName: 'Lê Thị Kiểm Thử',
      name: 'Lê Thị Kiểm Thử',
      gender: params.gender ?? 'female',
      year: params.year,
      month: params.month,
      day: params.day,
      hour: params.hour,
      minute: 0,
      calendarMode: 'VN_UTC7',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      timeMode: 'civil',
      birthLocation: 'Huế',
      currentLocation: 'Đà Nẵng',
      activeSilo: 'nam-phai',
      targetYear: 2026,
      birthTimeMode: mode,
      hourCertaintyMode: mode,
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: 'general',
    },
    rectAnswers: [],
    rectStatus: mode !== 'EXACT_TIME' ? 'INVARIANT_INTERSECTION' : null,
    inquiryNowMs: Date.UTC(2026, 4, 15),
  };
}

function validMockClient(): StubModelClient {
  return {
    adapterName: 'dom-slice4-valid',
    async generateJson(req) {
      return {
        ok: true,
        parsedJson: buildDeterministicReadingDraft(req.payload.packet, req.payload.supportingExcerpts),
        modelId: 'mock-slice4',
      };
    },
  };
}

function renderReading(bundle: WebFullBundle, profile: BirthProfileState, isInvariant = false) {
  return render(
    <PlainReadingView
      profile={profile}
      bundle={bundle}
      isInvariantBundle={isInvariant}
      feedbackChartContext={null}
      onOpenBoard={vi.fn()}
      onOpenBaziLiuyao={vi.fn()}
      onOpenRectification={vi.fn()}
    />,
  );
}

describe('Slice 4 Web WASM/DOM: Independent ZBZQ Cross-Checks (ban-than, tai-dien, theo-nam) + 3-Pillar DateReading', () => {
  it('renders deterministic independent ZBZQ cross-check boxes on Bản thân, Tài–Điền, and Theo năm with zero Tân Biên bleed and no duplication with verified agent', async () => {
    // 1. Bản thân cùng hướng: 1990-07-15 00:00 female (deterministic fallback -> self-bazi-crosscheck)
    const selfRes = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 7, day: 15, hour: 0, gender: 'female' })),
    );
    expect(selfRes.status).toBe(200);
    const selfBundle = (await selfRes.json()) as WebFullBundle;
    renderReading(selfBundle, makeProfile({ year: 1990, month: 7, day: 15, hour: 0, gender: 'female' }));

    const selfBox = screen.getByTestId('self-bazi-crosscheck');
    expect(selfBox.textContent).toMatch(/Cùng hướng giữa Tử Vi và Bát Tự/i);
    expect(selfBox.textContent).toMatch(/Tử Bình Chân Thuyên/i);
    expect(selfBox.textContent).not.toMatch(/Tân Biên/i);
    expect(screen.getByTestId('self-bazi-practical-shift').textContent).toMatch(/Tác động tới gợi ý thực hành/i);
    expect(screen.getByTestId('self-bazi-dieu-hau').textContent).toMatch(/Cùng Thông Bảo Giám/i);
    cleanup();

    // 2. Tài–Điền khác hướng: 1990-01-27 16:00 female (deterministic fallback -> wealth-bazi-crosscheck)
    const wealthRes = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 1, day: 27, hour: 16, gender: 'female' })),
    );
    const wealthBundle = (await wealthRes.json()) as WebFullBundle;
    renderReading(wealthBundle, makeProfile({ year: 1990, month: 1, day: 27, hour: 16, gender: 'female' }));

    const wealthBox = screen.getByTestId('wealth-bazi-crosscheck');
    expect(wealthBox.textContent).toMatch(/Khác hướng giữa Tử Vi và Bát Tự/i);
    expect(wealthBox.textContent).toMatch(/Tử Bình Chân Thuyên/i);
    expect(wealthBox.textContent).not.toMatch(/Tân Biên/i);
    expect(screen.getByTestId('wealth-bazi-practical-shift').textContent).toMatch(/Tác động tới gợi ý thực hành/i);
    cleanup();

    // 3. Theo năm cùng hướng: 1990-03-03 08:00 female (deterministic fallback -> annual-bazi-crosscheck)
    const annualRes = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 3, day: 3, hour: 8, gender: 'female' })),
    );
    const annualBundle = (await annualRes.json()) as WebFullBundle;
    renderReading(annualBundle, makeProfile({ year: 1990, month: 3, day: 3, hour: 8, gender: 'female' }));

    const annualBox = screen.getByTestId('annual-bazi-crosscheck');
    expect(annualBox.textContent).toMatch(/Cùng hướng giữa Tử Vi và Bát Tự/i);
    expect(annualBox.textContent).toMatch(/Tử Bình Chân Thuyên/i);
    expect(annualBox.textContent).toMatch(/Lập Xuân/i);
    expect(annualBox.textContent).not.toMatch(/Tân Biên|3\.2\.1[678]/i);
    expect(screen.getByTestId('annual-bazi-dieu-hau').textContent).toMatch(/Cùng Thông Bảo Giám/i);
    cleanup();

    // 4. Verified-agent mode renders verified-agent-crosscheck-* & Điều Hậu cleanly with ZERO duplicate deterministic boxes
    const agentRes = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 3, day: 3, hour: 8, gender: 'female' })),
      { modelClient: validMockClient() },
    );
    const agentBundle = (await agentRes.json()) as WebFullBundle;
    renderReading(agentBundle, makeProfile({ year: 1990, month: 3, day: 3, hour: 8, gender: 'female' }));

    expect(screen.getByTestId('verified-agent-crosscheck-theo-nam').textContent).toMatch(/Cùng hướng giữa Tử Vi và Bát Tự/i);
    expect(screen.getByTestId('verified-agent-dieu-hau-theo-nam').textContent).toMatch(/Cùng Thông Bảo Giám/i);
    // [02]: Verified self agent MUST keep ban-than-tan-bien-birth-context visible!
    expect(screen.getByTestId('ban-than-tan-bien-birth-context')).toBeTruthy();
    expect(screen.queryByTestId('annual-bazi-crosscheck')).toBeNull();
    expect(screen.queryByTestId('self-bazi-crosscheck')).toBeNull();
    expect(screen.queryByTestId('wealth-bazi-crosscheck')).toBeNull();
    cleanup();

    // Verified-agent mode on matched ban-than chart (1990-07-15 00:00 female) renders verified-agent-dieu-hau-ban-than + birth context
    const selfAgentRes = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 7, day: 15, hour: 0, gender: 'female' })),
      { modelClient: validMockClient() },
    );
    const selfAgentBundle = (await selfAgentRes.json()) as WebFullBundle;
    renderReading(selfAgentBundle, makeProfile({ year: 1990, month: 7, day: 15, hour: 0, gender: 'female' }));
    expect(screen.getByTestId('verified-agent-dieu-hau-ban-than').textContent).toMatch(/Cùng Thông Bảo Giám/i);
    expect(screen.getByTestId('ban-than-tan-bien-birth-context')).toBeTruthy();
    cleanup();

    // 5. PrintFullDossier renders Điều Hậu inside printed 6-chapter ban-than & theo-nam (both deterministic and agent_verified)
    render(
      <PrintFullDossier
        profile={makeProfile({ year: 1990, month: 3, day: 3, hour: 8, gender: 'female' })}
        bundle={annualBundle}
      />,
    );
    expect(screen.getByTestId('print-bazi-dieu-hau-theo-nam').textContent).toMatch(/Cùng Thông Bảo Giám/i);
    cleanup();

    render(
      <PrintFullDossier
        profile={makeProfile({ year: 1990, month: 3, day: 3, hour: 8, gender: 'female' })}
        bundle={agentBundle}
      />,
    );
    expect(screen.getByTestId('print-verified-agent-dieu-hau-theo-nam').textContent).toMatch(/Cùng Thông Bảo Giám/i);
    cleanup();

    render(
      <PrintFullDossier
        profile={makeProfile({ year: 1990, month: 7, day: 15, hour: 0, gender: 'female' })}
        bundle={selfAgentBundle}
      />,
    );
    expect(screen.getByTestId('print-verified-agent-dieu-hau-ban-than').textContent).toMatch(/Cùng Thông Bảo Giám/i);
  });

  it('single-condition Bát Tự flip updates ONLY Bát Tự cross-check box & practical shift while Tử Vi chapter prose stays unchanged', async () => {
    // 1990-07-15 00:00 female -> ban-than starts as Cùng hướng (steady + steady)
    const res = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 7, day: 15, hour: 0, gender: 'female' })),
    );
    const baseBundle = (await res.json()) as WebFullBundle;
    const profile = makeProfile({ year: 1990, month: 7, day: 15, hour: 0, gender: 'female' });

    renderReading(baseBundle, profile);
    const baseBoxText = screen.getByTestId('self-bazi-crosscheck').textContent ?? '';
    const baseMenhThan = screen.queryByTestId('menh-than-reading')?.textContent ?? '';
    const baseSelfSource = screen.queryByTestId('self-source-reading')?.textContent ?? '';
    expect(baseBoxText).toMatch(/Cùng hướng/i);
    cleanup();

    // Mutate ONLY Bát Tự month/hour pillar to induce month clash (friction) while Tử Vi palaces stay 100% untouched
    const mutated = structuredClone(baseBundle);
    if (mutated.bazi?.pillars?.[0] && mutated.bazi?.pillars?.[1]) {
      // Force direct clash with month branch without any combining rescue
      const clashMap: Record<string, string> = {
        Tý: 'Ngọ', Sửu: 'Mùi', Dần: 'Thân', Mão: 'Dậu', Thìn: 'Tuất', Tỵ: 'Hợi',
        Ngọ: 'Tý', Mùi: 'Sửu', Thân: 'Dần', Dậu: 'Mão', Tuất: 'Thìn', Hợi: 'Tỵ',
      };
      const moBranch = mutated.bazi.pillars[1].branchVi;
      const clashBranch = clashMap[moBranch] ?? 'Tý';
      mutated.bazi.pillars[0].branchVi = clashBranch;
      mutated.bazi.pillars[2].branchVi = moBranch;
      mutated.bazi.pillars[3].branchVi = moBranch;
    }

    renderReading(mutated, profile);
    const mutBoxText = screen.getByTestId('self-bazi-crosscheck').textContent ?? '';
    expect(mutBoxText).toMatch(/Khác hướng/i);
    expect(mutBoxText).not.toBe(baseBoxText);
    expect(screen.queryByTestId('menh-than-reading')?.textContent ?? '').toBe(baseMenhThan);
    expect(screen.queryByTestId('self-source-reading')?.textContent ?? '').toBe(baseSelfSource);
  });

  it('enriches UNKNOWN and TIME_WINDOW DateReading with 3-pillar ZBZQ observations & 3 caveats while preserving 3 <dt> pillars and zero Thân Vượng/Nhược or 12 palaces', async () => {
    for (const mode of ['UNKNOWN', 'TIME_WINDOW'] as const) {
      const res = await handleChartBundleRequest(
        postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 6, day: 15, hour: 12, gender: 'male', birthTimeMode: mode })),
      );
      expect(res.status, mode).toBe(200);
      const bundle = (await res.json()) as WebFullBundle;

      renderReading(bundle, makeProfile({ year: 1990, month: 6, day: 15, gender: 'male', mode }), true);

      // Existing 3-pillar contract untouched (exact 3 <dt>)
      const threePillars = screen.getByTestId('plain-three-pillars');
      expect(threePillars.querySelectorAll('dt'), mode).toHaveLength(3);

      // New enriched 3-pillar ZBZQ observations & caveats
      const obsSection = screen.getByTestId('date-only-bazi-observations');
      expect(within(obsSection).getByTestId('day-only-obs-ZBZQ-DAY3-NHAT-CHU-KHI-CHAT')).toBeTruthy();
      expect(within(obsSection).getByTestId('day-only-obs-ZBZQ-DAY3-NGUYET-LENH-BAN-KHI')).toBeTruthy();
      expect(within(obsSection).getByTestId('day-only-obs-ZBZQ-DAY3-DAC-LENH-THOI-TIET')).toBeTruthy();
      expect(within(obsSection).getByTestId('day-only-obs-ZBZQ-DAY3-THONG-CAN-BA-TRU')).toBeTruthy();
      expect(within(obsSection).getByTestId('day-only-obs-CTBG-DAY3-DIEU-HAU').textContent).toMatch(/Cùng Thông Bảo Giám/i);

      const caveats = within(obsSection).getByTestId('date-only-bazi-caveats');
      expect(caveats.textContent).toMatch(/23:00–24:00|Dạ Tý/i);
      expect(caveats.textContent).toMatch(/Lập Xuân|12 Tiết Khí/i);
      expect(caveats.textContent).toMatch(/L386|Không suy đoán giờ sinh/i);
      expect(caveats.textContent).toMatch(/Cùng Thông Bảo Giám/i);

      // Strict prohibitions: ZERO Thân Vượng / Thân Nhược, ZERO 12 Tử Vi palaces, ZERO Tân Biên, ZERO PII
      const obsText = obsSection.textContent ?? '';
      expect(obsText, mode).not.toMatch(/Thân\s+Vượng|Thân\s+Nhược|Tân\s+Biên|Tử\s+Vi|cung\s+Mệnh|cung\s+Phu\s+Thê|cung\s+Quan\s+Lộc/i);
      expect(screen.queryByTestId('continuous-chapter-ban-than'), mode).toBeNull();
      expect(screen.queryByTestId('continuous-chapter-tai-dien'), mode).toBeNull();
      expect(screen.queryByTestId('continuous-chapter-theo-nam'), mode).toBeNull();

      // [08]: Updated DateReading copy is consistent with factual 3-pillar contact note
      expect(screen.getByText(/12 cung Tử Vi và phần luận chi tiết công việc, tình cảm hay diễn biến từng năm/)).toBeTruthy();

      // Existing unique text queries still match uniquely
      expect(screen.getByText(/chuyển tiết khí/)).toBeTruthy();
      expect(screen.getByText(/gần 23 giờ/)).toBeTruthy();

      const fullText = screen.getByTestId('plain-reading-view').textContent ?? '';
      expect(fullText, mode).not.toMatch(/Lê Thị Kiểm Thử|Huế|Đà Nẵng|priv-slice4-dom/i);
      cleanup();
    }
  });

  it('QA #38-2 & #38-3 Regression: narrows 12.4 (Vũ–Phá) and 8.4/8.6/8.12 Hãm/mobile/slow-start notes so they NEVER flip to steady', async () => {
    // Repro chart from #36/#38: 1993-10-26 17:15 female Hà Nội (Quan Lộc Tỵ Thiên Lương Hãm)
    const reproBody = makeBirthBody({ year: 1993, month: 10, day: 26, hour: 17, gender: 'female' });
    reproBody.birthInput.minute = 15;
    reproBody.birthInput.birthLocation = 'Hà Nội';
    const res = await handleChartBundleRequest(postJson('/api/chart/bundle', reproBody));
    expect(res.status).toBe(200);
    const bundle = (await res.json()) as WebFullBundle;

    const nonSteadyCareerNotes: GroundedReadingNote[] = [
      {
        palace: 'Quan Lộc',
        section: '8.12',
        term: 'Thiên Lương',
        condition: 'Thiên Lương đơn thủ tại Tỵ (Hãm)',
        placementVi: 'Cung Quan Lộc tại chi Tỵ: Thiên Lương (Hãm).',
        meaning: 'Dễ chóng chán công việc tĩnh tại và ưa dịch chuyển.',
        flipConditionVi: 'Đổi ở chi khác.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.12.',
      },
      {
        palace: 'Quan Lộc',
        section: '8.4',
        term: 'Vũ Khúc – Phá Quân',
        condition: 'Vũ Khúc – Phá Quân đồng cung tại Tỵ (Hãm)',
        placementVi: 'Cung Quan Lộc tại chi Tỵ: Vũ Khúc – Phá Quân (Hãm).',
        meaning: 'Biến động, ưa khai phá.',
        flipConditionVi: 'Đổi khi không đồng cung Phá Quân.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.4.',
      },
      {
        palace: 'Quan Lộc',
        section: '8.6',
        term: 'Thiên Cơ – Thái Âm',
        condition: 'Thiên Cơ – Thái Âm đồng cung tại Dần',
        placementVi: 'Cung Quan Lộc tại chi Dần: Thiên Cơ – Thái Âm.',
        meaning: 'Đổi vai trò hoặc làm việc linh hoạt.',
        flipConditionVi: 'Đổi ở chi khác.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.6.',
      },
      {
        palace: 'Quan Lộc',
        section: '8.6',
        term: 'Thiên Cơ',
        condition: 'Thiên Cơ đơn thủ tại Hợi, độ Hãm',
        placementVi: 'Cung Quan Lộc tại chi Hợi: Thiên Cơ (Hãm).',
        meaning: 'Nhịp tiến thân giai đoạn đầu chậm.',
        flipConditionVi: 'Đổi ở Tỵ/Ngọ/Mùi.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.6.',
      },
    ];

    for (const note of nonSteadyCareerNotes) {
      const cc = evaluateCareerCrossCheck(bundle, undefined, [note], true)!;
      expect(cc, `${note.section}:${note.term}`).toBeDefined();
      expect(cc.tuviDirection, `${note.section}:${note.term}`).toBe('undetermined');
      expect(cc.verdict, `${note.section}:${note.term}`).toBe('thieu_can_cu');
    }

    // Positive steady 8.12 (Sửu/Mùi) and 8.6 (Tỵ/Ngọ/Mùi) still classify as steady
    const steadyLuong: GroundedReadingNote = {
      palace: 'Quan Lộc',
      section: '8.12',
      term: 'Thiên Lương',
      condition: 'Thiên Lương đơn thủ tại Sửu',
      placementVi: 'Cung Quan Lộc tại chi Sửu: Thiên Lương (Vượng).',
      meaning: 'Chuyên môn phục vụ, hướng dẫn.',
      flipConditionVi: 'Đổi ở Tỵ/Hợi.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 8.12.',
    };
    expect(evaluateCareerCrossCheck(bundle, undefined, [steadyLuong], true)!.tuviDirection).toBe('steady');

    // QA #38-2: 12.4 Vũ Khúc – Phá Quân (Tỵ/Hợi Hãm) NEVER classifies as steady, while 12.4 Vũ Khúc (Thìn/Tuất Miếu) stays steady
    const vuPhaWealth: WealthSourceReading = {
      palace: 'Tài Bạch',
      section: '12.4',
      star: 'Vũ Khúc – Phá Quân',
      placementVi: 'Cung Tài Bạch tại chi Tỵ: Vũ Khúc – Phá Quân (Hãm).',
      reading: 'Giai đoạn đầu khó đọng tiền.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.4.',
      flipConditionVi: 'Đổi ở Thìn/Tuất đơn thủ.',
    };
    expect(evaluateWealthCrossCheck(bundle, [vuPhaWealth], true)!.tuviDirection).toBe('undetermined');

    const vuKhucMieuWealth: WealthSourceReading = {
      palace: 'Tài Bạch',
      section: '12.4',
      star: 'Vũ Khúc',
      placementVi: 'Cung Tài Bạch tại chi Thìn: Vũ Khúc (Miếu).',
      reading: 'Nguồn lực tài chính rõ nét.',
      source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 12.4.',
      flipConditionVi: 'Đổi khi đồng cung Phá Quân.',
    };
    expect(evaluateWealthCrossCheck(bundle, [vuKhucMieuWealth], true)!.tuviDirection).toBe('steady');
  });

  it('Wave 3 UI/Silo Regressions [03], [07], [13], [U2]: silo-gated groundedReadings & health copy, empty verified annual positionText, and accurate annual diff copy', async () => {
    // Prepare a real Nam Phái verified-agent bundle first
    const namPhaiRes = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 3, day: 3, hour: 8, gender: 'female' })),
      { modelClient: validMockClient() },
    );
    const namPhaiAgentBundle = (await namPhaiRes.json()) as WebFullBundle;
    const profile = makeProfile({ year: 1990, month: 3, day: 3, hour: 8, gender: 'female' });

    // [U2] & [03]: Switch activeSheet.silo to Toàn Thư even while stale Nam Phái groundedReadings remain attached!
    const toanThuWithStaleGrounded = structuredClone(namPhaiAgentBundle);
    toanThuWithStaleGrounded.activeSheet.silo = 'toan-thu';
    toanThuWithStaleGrounded.activeSheet.siloLabelVi = 'Tử Vi Đẩu Số Toàn Thư';

    renderReading(toanThuWithStaleGrounded, { ...profile, activeSilo: 'toan-thu' });
    // [U2]: ZERO verified-agent-reading-* blocks should render on non-Nam-Phái silo
    expect(screen.queryByTestId('verified-agent-reading-ban-than')).toBeNull();
    expect(screen.queryByTestId('verified-agent-reading-nghe-nghiep')).toBeNull();
    expect(screen.queryByTestId('verified-agent-reading-tai-dien')).toBeNull();
    expect(screen.queryByTestId('verified-agent-reading-phu-the')).toBeNull();
    expect(screen.queryByTestId('verified-agent-reading-theo-nam')).toBeNull();
    // [03]: Health chapter preserves non-medical disclaimer but omits Tân Biên II.11 sentence on non-Nam-Phái
    const healthAbstention = screen.getByTestId('chapter-abstention-suc-khoe').textContent ?? '';
    expect(healthAbstention).toContain('không suy diễn bệnh tật hay lời khuyên y tế');
    expect(healthAbstention).not.toMatch(/Tân Biên|phần II mục 11/i);
    cleanup();

    // [07]: Empty verified annual draft STILL renders factual positionText above abstention
    const emptyAnnualBundle = structuredClone(namPhaiAgentBundle);
    if (emptyAnnualBundle.activeSheet.luuNienSummary) {
      emptyAnnualBundle.activeSheet.luuNienSummary.activeDaiHanPalaceBranch = null;
    }
    if (emptyAnnualBundle.groundedReadings?.['theo-nam']) {
      emptyAnnualBundle.groundedReadings['theo-nam'] = {
        ...emptyAnnualBundle.groundedReadings['theo-nam'],
        mode: 'agent_verified',
        verified: true,
        draft: {
          ...emptyAnnualBundle.groundedReadings['theo-nam'].draft,
          verdict: 'thieu_can_cu',
          claims: [],
          crossCheckSummaryVi: '',
          practicalImplicationVi: '',
          abstentionVi: 'Chưa đủ quy tắc xác định cho năm mục tiêu.',
        },
      };
    }
    renderReading(emptyAnnualBundle, profile);
    const annualChapter = screen.getByTestId('continuous-chapter-theo-nam');
    const posEl = within(annualChapter).getByTestId('verified-annual-position');
    const absEl = within(annualChapter).getByTestId('chapter-abstention-theo-nam');
    expect(posEl.textContent).toMatch(/lưu niên ở cung/i);
    expect(Boolean(posEl.compareDocumentPosition(absEl) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    cleanup();

    // [13]: theo-nam diffTuViSteady covers hợp khứ dụng thần đơn độc accurately
    const boundBundle = structuredClone(namPhaiAgentBundle);
    boundBundle.bazi.dayMasterStemVi = 'Giáp';
    boundBundle.bazi.dayMasterElement = 'Mộc';
    boundBundle.bazi.strengthClass = 'CAN_BANG';
    boundBundle.bazi.pillars = [
      { ...boundBundle.bazi.pillars[0]!, roleVi: 'Năm', stemVi: 'Kỷ', branchVi: 'Sửu', tenGodStemVi: 'Chính Tài', hiddenStems: [{ stemVi: 'Kỷ', elementVi: 'Thổ', tenGodVi: 'Chính Tài', weightPct: 60 }] },
      { ...boundBundle.bazi.pillars[1]!, roleVi: 'Tháng', stemVi: 'Tân', branchVi: 'Dậu', tenGodStemVi: 'Chính Quan', hiddenStems: [{ stemVi: 'Tân', elementVi: 'Kim', tenGodVi: 'Chính Quan', weightPct: 100 }] },
      { ...boundBundle.bazi.pillars[2]!, roleVi: 'Ngày', stemVi: 'Giáp', branchVi: 'Dần', tenGodStemVi: 'Nhật Chủ', hiddenStems: [{ stemVi: 'Giáp', elementVi: 'Mộc', tenGodVi: 'Tỷ Kiên', weightPct: 60 }] },
      { ...boundBundle.bazi.pillars[3]!, roleVi: 'Giờ', stemVi: 'Mậu', branchVi: 'Thìn', tenGodStemVi: 'Thiên Tài', hiddenStems: [{ stemVi: 'Mậu', elementVi: 'Thổ', tenGodVi: 'Thiên Tài', weightPct: 60 }] },
    ];
    boundBundle.bazi.luuNien = {
      ...(boundBundle.bazi.luuNien ?? {}),
      targetYear: 2026,
      stemVi: 'Bính',
      branchVi: 'Ngọ',
      stemTenGod: 'Thực Thần',
    } as any;
    const steadyAnnualNote = [
      {
        targetYear: 2026,
        scopeLabelVi: 'Tiểu hạn',
        palace: 'Quan Lộc',
        section: 'III.3.2.4',
        term: 'Thiên Phủ',
        condition: 'Thiên Phủ nhập hạn',
        placementVi: 'Cung Quan Lộc có Thiên Phủ.',
        meaning: 'Thuận ổn.',
        flipConditionVi: 'Đổi nếu gặp Tuần/Triệt.',
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.4.',
      },
    ];
    const cc13 = evaluateAnnualCrossCheck(boundBundle, steadyAnnualNote, true)!;
    expect(cc13.verdict).toBe('khac_huong');
    expect(cc13.comparisonSummaryVi).toContain('hợp khứ dụng thần đơn độc');
  });
});
