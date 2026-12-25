/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type {
  GroundedReadingTopic,
  ReadingDraft,
  ReadingEvidencePacket,
  SourceExcerpt,
} from '../../../shared/groundedReadingTypes';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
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
  generateJson(req: StubModelRequest): Promise<
    | { readonly ok: true; readonly parsedJson: unknown; readonly modelId?: string }
    | { readonly ok: true; readonly rawText: string; readonly modelId?: string }
    | {
        readonly ok: false;
        readonly reason: 'no_provider' | 'timeout' | 'quota_exceeded' | 'provider_error';
        readonly statusCode?: number;
      }
  >;
}

let handleChartBundleRequest: (
  req: Request,
  groundedOptions?: { modelClient?: StubModelClient },
) => Promise<Response>;
let ensureServerDataReady: () => Promise<void>;
let resetRateLimitStore: () => void;

beforeAll(async () => {
  const bundleRoutePath = new URL('../../../api/chart/bundle.ts', import.meta.url).pathname;
  const dataPath = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  const rateLimitPath = new URL('../../../api/_lib/rateLimit.ts', import.meta.url).pathname;
  ({ handleChartBundleRequest } = await import(/* @vite-ignore */ bundleRoutePath));
  ({ ensureServerDataReady } = await import(/* @vite-ignore */ dataPath));
  ({ resetRateLimitStore } = await import(/* @vite-ignore */ rateLimitPath));
  await ensureServerDataReady();
});

afterEach(() => {
  cleanup();
  resetRateLimitStore();
});

let reqIp = 1;
function postJson(path: string, body: Record<string, unknown>): Request {
  return new Request(`https://vanmenh.sovana.ai${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh.sovana.ai',
      'X-Forwarded-For': `198.51.100.${(reqIp++ % 200) + 20}`,
    },
    body: JSON.stringify(body),
  });
}

function makeProfile(year: number, month: number, day: number, hour?: number): BirthProfileState {
  const hasTime = hour !== undefined;
  return {
    ...createBlankBirthProfile(),
    hasBirthDate: true,
    hasBirthTime: hasTime,
    year,
    month,
    day,
    hour: hour ?? 12,
    minute: 0,
    gender: 'male',
    birthLocation: 'Hà Nội',
    hourCertaintyMode: hasTime ? 'EXACT_TIME' : 'UNKNOWN',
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
  birthTimeMode?: 'EXACT_TIME' | 'UNKNOWN';
}) {
  return {
    birthInput: {
      id: 'priv-6ch-dom-777',
      fullName: 'Vũ Thị Kiểm Thử',
      name: 'Vũ Thị Kiểm Thử',
      gender: 'male',
      year: params.year,
      month: params.month,
      day: params.day,
      hour: params.hour,
      minute: 0,
      calendarMode: 'VN_UTC7',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      timeMode: 'civil',
      birthLocation: 'Nha Trang',
      currentLocation: 'Vinh',
      activeSilo: 'nam-phai',
      targetYear: 2026,
      birthTimeMode: params.birthTimeMode ?? 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: 'general',
    },
    rectAnswers: [],
    rectStatus: params.birthTimeMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
    inquiryNowMs: Date.UTC(2026, 4, 15),
    includeDebugFacts: true,
  };
}

function validMockClient(): StubModelClient {
  return {
    adapterName: 'dom-6ch-valid-writer',
    async generateJson(req: StubModelRequest) {
      const { packet, supportingExcerpts } = req.payload;
      if (!packet.hourKnown || packet.matchedRules.length === 0) {
        const draft: ReadingDraft = {
          topic: packet.topic,
          verdict: 'thieu_can_cu',
          claims: [],
          crossCheckSummaryVi: '',
          practicalImplicationVi: '',
          supportingExcerptIds: [],
          abstentionVi:
            packet.uncertainty.abstentionReasonVi ??
            `Chưa có quy tắc nguồn đã rà cho ${packet.palaceName} ở lá số này.`,
        };
        return { ok: true, parsedJson: draft, modelId: 'mock-6ch' };
      }
      const draft: ReadingDraft = {
        topic: packet.topic,
        verdict: packet.crossCheck?.verdict ?? 'thieu_can_cu',
        claims: packet.matchedRules.map((r, i) => ({
          claimId: `dom-6ch-${packet.topic}-${i + 1}`,
          system: r.system,
          summaryVi: r.placementVi,
          explanationVi: r.practicalCueVi ? `${r.meaningVi} ${r.practicalCueVi}` : r.meaningVi,
          flipConditionVi: r.flipConditionVi,
          citedRuleIds: [r.ruleId],
          citedFactIds: [...r.factIds],
          citedSourceIds: [r.sourceId],
        })),
        crossCheckSummaryVi: packet.crossCheck
          ? `${packet.crossCheck.baziSummaryVi} ${packet.crossCheck.comparisonSummaryVi}`
          : '',
        practicalImplicationVi: packet.crossCheck?.practicalShiftVi ?? '',
        supportingExcerptIds: supportingExcerpts.map((e) => e.excerptId),
      };
      return { ok: true, parsedJson: draft, modelId: 'mock-6ch' };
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

describe('Style A Web WASM/DOM: Seamless 6-Chapter ReadingDocumentV2 via /api/chart/bundle', () => {
  it('(a) renders Style A 6 chapters from /api/chart/bundle with exact 6 provenance drawers, cultural-only Tật Ách, and zero PII', async () => {
    const res = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 5, day: 5, hour: 0 })),
      { modelClient: validMockClient() },
    );
    expect(res.status).toBe(200);
    const bundle = (await res.json()) as WebFullBundle;
    expect(bundle.readingDocument?.mode).toBe('full_6_chapters');
    expect(bundle.groundedReadings?.['ban-than']?.mode).toBe('agent_verified');
    expect(bundle.groundedReadings?.['tai-dien']?.mode).toBe('agent_verified');
    expect(bundle.groundedReadings?.['theo-nam']?.mode).toBe('agent_verified');

    const { container } = renderReading(bundle, makeProfile(1990, 5, 5, 0));
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    // Exact 6 ordered Style A chapters & 6 closed provenance drawers
    expect(screen.getAllByTestId(/^continuous-chapter-/).map((el) => el.getAttribute('data-testid'))).toEqual([
      'continuous-chapter-ban-than',
      'continuous-chapter-nghe',
      'continuous-chapter-tai-dien',
      'continuous-chapter-tinh-cam',
      'continuous-chapter-tat-ach',
      'continuous-chapter-theo-nam',
    ]);
    expect(container.querySelectorAll('[data-testid^="chapter-provenance-"]')).toHaveLength(6);
    const buttons = screen.getAllByRole('button').map((b) => b.textContent ?? '');
    expect(buttons.some((txt) => /đọc sâu/i.test(txt))).toBe(false);

    // Bản thân Bát Tự cross-check & Theo năm zero III.3.2.16-18
    const banThan = screen.getByTestId('continuous-chapter-ban-than');
    expect(within(banThan).getByTestId('chapter-bazi-ban-than').textContent).toMatch(/Bát Tự/i);

    const theoNam = screen.getByTestId('continuous-chapter-theo-nam');
    expect(theoNam.textContent ?? '').not.toMatch(/3\.2\.1[678]/);

    // Tật Ách strictly cultural-only with zero medical claims
    const tatAch = screen.getByTestId('continuous-chapter-tat-ach');
    expect(within(tatAch).getByTestId('chapter-cultural-scope-tat-ach')).toBeTruthy();
    expect(tatAch.textContent ?? '').toMatch(/không mang tính y khoa|không dùng để chẩn đoán|không nhận định thể trạng/i);
    expect(tatAch.textContent ?? '').not.toMatch(/bệnh tim|ung thư|điều trị|kê đơn|nên làm|nên tránh/i);

    // Zero PII anywhere in rendered reading
    const fullText = screen.getByTestId('plain-reading-view').textContent ?? '';
    expect(fullText).not.toMatch(/Vũ Thị Kiểm Thử|Nha Trang|Vinh|priv-6ch-dom-777|\bNên làm\b|\bNên tránh\b/i);
    cleanup();

    // Tài–Điền on 1990-05-25 00:00 (Tài Bạch Dần Đẩu Quân II.12.29)
    const tdRes = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 5, day: 25, hour: 0 })),
      { modelClient: validMockClient() },
    );
    const tdBundle = (await tdRes.json()) as WebFullBundle;
    renderReading(tdBundle, makeProfile(1990, 5, 25, 0));
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);
    const taiDien = screen.getByTestId('continuous-chapter-tai-dien');
    expect(taiDien.textContent ?? '').toMatch(/Đẩu Quân/);
  });

  it('(b) unknown-hour chart renders 3-pillar DateReading with zero 12 palaces and unknown_hour abstention for all 5 topics', async () => {
    const res = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 5, day: 5, hour: 12, birthTimeMode: 'UNKNOWN' })),
      { modelClient: validMockClient() },
    );
    expect(res.status).toBe(200);
    const bundle = (await res.json()) as WebFullBundle;
    expect(bundle.readingDocument?.mode).toBe('date_only');
    for (const topic of ['ban-than', 'nghe-nghiep', 'tai-dien', 'phu-the', 'theo-nam'] as const) {
      expect(bundle.groundedReadings?.[topic]?.fallbackReason, topic).toBe('unknown_hour');
      expect(bundle.groundedReadings?.[topic]?.draft.claims, topic).toEqual([]);
    }

    renderReading(bundle, makeProfile(1990, 5, 5), true);
    expect(screen.getByTestId('plain-three-pillars')).toBeTruthy();
    expect(screen.queryByTestId('continuous-chapter-ban-than')).toBeNull();
    expect(screen.queryByTestId('continuous-chapter-tai-dien')).toBeNull();
    expect(screen.queryByTestId('continuous-chapter-theo-nam')).toBeNull();
  });

  it('(c) broken/rejected agent still delivers complete deterministic ReadingDocumentV2 in DOM', async () => {
    const brokenClient: StubModelClient = {
      adapterName: 'dom-6ch-broken',
      async generateJson() {
        return { ok: false, reason: 'timeout' };
      },
    };
    const res = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 5, day: 25, hour: 0 })),
      { modelClient: brokenClient },
    );
    const bundle = (await res.json()) as WebFullBundle;
    expect(bundle.groundedReadings?.['tai-dien']?.mode).toBe('deterministic_fallback');
    expect(bundle.groundedReadings?.['tai-dien']?.fallbackReason).toBe('timeout');
    expect(bundle.readingDocument?.mode).toBe('full_6_chapters');

    renderReading(bundle, makeProfile(1990, 5, 25, 0));
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);
    expect(screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '').toMatch(/Đẩu Quân/);
    expect(screen.getByTestId('continuous-chapter-theo-nam')).toBeTruthy();
  });

  it('(d) renders single clean h2 per chapter with zero duplicate h3 heading and proper spacing on action strip', async () => {
    const res = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1991, month: 9, day: 27, hour: 12 })),
    );
    const bundle = (await res.json()) as WebFullBundle;
    renderReading(bundle, makeProfile(1991, 9, 27, 12));
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    const loveSection = screen.getByTestId('continuous-chapter-tinh-cam');
    expect(within(loveSection).getByRole('heading', { level: 2 }).textContent).toMatch(/Tình cảm/i);
    expect(within(loveSection).queryByRole('heading', { level: 3, name: 'Tình cảm' })).toBeNull();
    expect(within(loveSection).getByTestId('chapter-provenance-tinh-cam')).toBeTruthy();

    // Quick action links use flex-wrap gap spacing cleanly
    const boardBtn = screen.getByRole('button', { name: /Mở Toàn bàn 12 cung/i });
    expect(boardBtn.parentElement?.className).toContain('flex-wrap');
  });
});
