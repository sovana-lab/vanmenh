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
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import type { WebFullBundle, WebPalaceViewModel } from '../src/types/viewModels';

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
let synthesizeGroundedTopicReading: (
  bundle: WebFullBundle,
  topic: GroundedReadingTopic,
  options?: { modelClient?: StubModelClient },
) => Promise<NonNullable<NonNullable<WebFullBundle['groundedReadings']>[GroundedReadingTopic]>>;
let ensureServerDataReady: () => Promise<void>;
let resetRateLimitStore: () => void;

beforeAll(async () => {
  const bundleRoutePath = new URL('../../../api/chart/bundle.ts', import.meta.url).pathname;
  const readingAgentPath = new URL('../../../api/_lib/readingAgent.ts', import.meta.url).pathname;
  const dataPath = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  const rateLimitPath = new URL('../../../api/_lib/rateLimit.ts', import.meta.url).pathname;
  ({ handleChartBundleRequest } = await import(/* @vite-ignore */ bundleRoutePath));
  ({ synthesizeGroundedTopicReading } = await import(/* @vite-ignore */ readingAgentPath));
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

function getPalace(bundle: WebFullBundle, palaceName: string): WebPalaceViewModel {
  const found = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === palaceName);
  if (!found) throw new Error(`Palace ${palaceName} not found`);
  return found;
}

describe('Slice 3 Web WASM/DOM: Seamless 6-Chapter Grounded Reading (Bản thân, Tài–Điền, Theo năm)', () => {
  it('(a) renders verified inline grounded readings for Bản thân, Tài–Điền, and Theo năm with zero duplicate text, zero extra toggles, and Tật Ách cultural-only', async () => {
    // 1990-05-05 00:00 -> Mệnh Tỵ Thiên Tướng Đắc (ban-than), Theo năm scope
    const res = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 5, day: 5, hour: 0 })),
      { modelClient: validMockClient() },
    );
    expect(res.status).toBe(200);
    const bundle = (await res.json()) as WebFullBundle;
    expect(bundle.groundedReadings?.['ban-than']?.mode).toBe('agent_verified');
    expect(bundle.groundedReadings?.['tai-dien']?.mode).toBe('agent_verified');
    expect(bundle.groundedReadings?.['theo-nam']?.mode).toBe('agent_verified');

    renderReading(bundle, makeProfile(1990, 5, 5, 0));

    // Exact 6 ordered chapters, no extra toggles, no filler advice, no PII
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(['Bản thân', 'Nghề', 'Tài–Điền', 'Tình cảm', 'Sức khỏe/Tật Ách', 'Theo năm']);
    const buttons = screen.getAllByRole('button').map((b) => b.textContent ?? '');
    expect(buttons.some((txt) => /đọc sâu/i.test(txt))).toBe(false);

    // Bản thân rendered via verified agent cleanly (no duplicate self-focus-source-*) with active Slice 4 ZBZQ cross-check
    const banThan = screen.getByTestId('continuous-chapter-ban-than');
    expect(within(banThan).getByTestId('verified-agent-reading-ban-than')).toBeTruthy();
    expect(within(banThan).queryByTestId('self-focus-source-4.2.11')).toBeNull();
    expect(within(banThan).getByTestId('verified-agent-crosscheck-ban-than').textContent).toMatch(/Khác hướng giữa Tử Vi và Bát Tự/i);
    expect(within(banThan).getByTestId('verified-agent-crosscheck-ban-than').textContent).toMatch(/Tử Bình Chân Thuyên/i);

    // Theo năm rendered via verified agent cleanly (no duplicate annual-scope-reading, zero III.3.2.16-18, honest Thiếu căn cứ when TuVi scope-only)
    const theoNam = screen.getByTestId('continuous-chapter-theo-nam');
    expect(within(theoNam).getByTestId('verified-agent-reading-theo-nam')).toBeTruthy();
    expect(within(theoNam).queryByTestId('annual-scope-reading')).toBeNull();
    expect(within(theoNam).getByTestId('verified-agent-crosscheck-theo-nam').textContent).toMatch(/Thiếu căn cứ/i);
    expect(theoNam.textContent ?? '').not.toMatch(/3\.2\.1[678]/);

    // Tật Ách strictly cultural-only with zero medical claims
    const sucKhoe = screen.getByTestId('continuous-chapter-suc-khoe');
    expect(within(sucKhoe).getByTestId('chapter-abstention-suc-khoe')).toBeTruthy();
    expect(sucKhoe.textContent ?? '').toMatch(/không dùng để chẩn đoán/i);
    expect(sucKhoe.textContent ?? '').not.toMatch(/bệnh tim|ung thư|điều trị|kê đơn|nên làm|nên tránh/i);

    // Zero PII anywhere in rendered reading
    const fullText = screen.getByTestId('plain-reading-view').textContent ?? '';
    expect(fullText).not.toMatch(/Vũ Thị Kiểm Thử|Nha Trang|Vinh|priv-6ch-dom-777|\bNên làm\b|\bNên tránh\b/i);
    cleanup();

    // Tài–Điền verified reading on 1990-05-25 00:00 (Tài Bạch Dần Đẩu Quân II.12.29)
    const tdRes = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 5, day: 25, hour: 0 })),
      { modelClient: validMockClient() },
    );
    const tdBundle = (await tdRes.json()) as WebFullBundle;
    renderReading(tdBundle, makeProfile(1990, 5, 25, 0));
    const taiDien = screen.getByTestId('continuous-chapter-tai-dien');
    expect(within(taiDien).getByTestId('verified-agent-reading-tai-dien')).toBeTruthy();
    expect(within(taiDien).queryByTestId('wealth-source-12.29')).toBeNull();
    expect(taiDien.textContent ?? '').toMatch(/Đẩu Quân/);
    expect(within(taiDien).getByTestId('verified-agent-excerpts-tai-dien')).toBeTruthy();
  });

  it('(b) single-condition counterfactual flips update ONLY the affected chapter DOM while keeping sibling chapters byte-identical', async () => {
    const client = validMockClient();
    const res = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 5, day: 5, hour: 0 })),
      { modelClient: client },
    );
    const baseBundle = (await res.json()) as WebFullBundle;
    const profile = makeProfile(1990, 5, 5, 0);

    renderReading(baseBundle, profile);
    const baseBanThanDom = screen.getByTestId('continuous-chapter-ban-than').textContent ?? '';
    const baseTaiDienDom = screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '';
    const baseTheoNamDom = screen.getByTestId('continuous-chapter-theo-nam').textContent ?? '';
    cleanup();

    // Flip 1: Add Thiên Hình to Mệnh -> Bản thân Thiên Tướng 4.2.11 flips, Tài–Điền & Theo năm stay 100% byte-identical
    const mutSelf = structuredClone(baseBundle);
    getPalace(mutSelf, 'Mệnh').minorStars.push({
      name: 'Thiên Hình',
      isMajor: false,
      elementVi: 'Hỏa',
      brightness: null,
      sihuaTransform: null,
    });
    mutSelf.groundedReadings = {
      ...mutSelf.groundedReadings,
      'ban-than': await synthesizeGroundedTopicReading(mutSelf, 'ban-than', { modelClient: client }),
    };

    renderReading(mutSelf, profile);
    expect(screen.getByTestId('continuous-chapter-ban-than').textContent ?? '').not.toBe(baseBanThanDom);
    expect(screen.getByTestId('continuous-chapter-tai-dien').textContent ?? '').toBe(baseTaiDienDom);
    expect(screen.getByTestId('continuous-chapter-theo-nam').textContent ?? '').toBe(baseTheoNamDom);
    cleanup();
  });

  it('(c) unknown-hour chart renders 3-pillar DateReading with zero 12 palaces and unknown_hour abstention for all 5 topics', async () => {
    const res = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1990, month: 5, day: 5, hour: 12, birthTimeMode: 'UNKNOWN' })),
      { modelClient: validMockClient() },
    );
    expect(res.status).toBe(200);
    const bundle = (await res.json()) as WebFullBundle;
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

  it('(d) & (e) broken/rejected agent falls back cleanly to full usable deterministic Bản thân, Tài–Điền, and Theo năm blocks in DOM', async () => {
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
    expect(bundle.groundedReadings?.['theo-nam']?.mode).toBe('deterministic_fallback');

    renderReading(bundle, makeProfile(1990, 5, 25, 0));
    expect(screen.queryByTestId('verified-agent-reading-tai-dien')).toBeNull();
    expect(screen.queryByTestId('verified-agent-reading-theo-nam')).toBeNull();
    expect(screen.getByTestId('wealth-source-12.29')).toBeTruthy();
    expect(screen.getByTestId('annual-scope-reading')).toBeTruthy();
  });

  it('UI polish (#18): avoids duplicate h2+h3 Tình cảm heading on reviewedCard, exposes reviewed-card-source testid, and spaces bottom actions', async () => {
    // 1991-09-27 12:00 -> Phu Thê Thiên Tướng Đắc (reviewedCard.titleVi === 'Tình cảm')
    const res = await handleChartBundleRequest(
      postJson('/api/chart/bundle', makeBirthBody({ year: 1991, month: 9, day: 27, hour: 12 })),
    );
    const bundle = (await res.json()) as WebFullBundle;
    renderReading(bundle, makeProfile(1991, 9, 27, 12));

    const loveSection = screen.getByTestId('continuous-chapter-tinh-cam');
    expect(within(loveSection).getByRole('heading', { level: 2 }).textContent).toBe('Tình cảm');
    expect(within(loveSection).queryByRole('heading', { level: 3, name: 'Tình cảm' })).toBeNull();
    expect(within(loveSection).getByTestId('reviewed-card-source')).toBeTruthy();

    // Bottom action strip uses flex flex-wrap gap-4 so buttons never sit 0px flush on mobile
    const rectBtn = screen.getByRole('button', { name: /Kiểm tra giờ sinh/i });
    const actionBar = rectBtn.parentElement!;
    expect(actionBar.className).toContain('flex-wrap');
    expect(actionBar.className).toContain('gap-4');
  });
});
