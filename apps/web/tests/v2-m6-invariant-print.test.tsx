import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { BaziLiuyaoPanel } from '../src/components/BaziLiuyaoPanel';
import { PrintFullDossier } from '../src/components/PrintFullDossier';
import { RetinaPosterModal } from '../src/components/RetinaPosterModal';
import { DEMO_PRESETS, serializeProfileToUrl } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';
import { createMockBundle, createMockRectification } from './fixtures/mockBundle';

afterEach(() => {
  cleanup();
  window.location.hash = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function makeMaskedInvariantBundle(): WebFullBundle {
  const base = createMockBundle();
  return {
    ...base,
    effectiveShichenBranch: null,
    temporal: {
      ...base.temporal,
      inputEcho: { ...base.temporal.inputEcho, isoWallClock: '1991-05-29' },
      trueSolarTime: {
        ...base.temporal.trueSolarTime,
        hour: -1,
        minute: -1,
        second: -1,
        formattedTime: 'Chưa khóa giờ',
        shichenBranch: -1,
        shichenBranchVi: 'Chưa khóa giờ',
      },
      pillars: {
        ...base.temporal.pillars,
        hourPillar: {
          stemIndex: -1,
          branchIndex: -1,
          stemVi: 'Chưa rõ',
          branchVi: 'Chưa khóa giờ',
          labelVi: 'Chưa khóa giờ',
        },
      },
    },
    activeSheet: {
      ...base.activeSheet,
      isInvariantMasked: true,
      cucNameVi: 'Chưa khóa giờ sinh',
      amDuongLyVi: 'Chưa khóa giờ sinh',
      menhBranch: -1,
      thanBranch: -1,
      menhChu: 'Chưa khóa giờ',
      thanChu: 'Chưa khóa giờ',
      palacesByBranch: [],
      daiHanCycles: [],
    },
    bazi: {
      ...base.bazi,
      mingGong: {
        stemIndex: 8,
        branchIndex: 8,
        stemVi: 'Nhâm',
        branchVi: 'Thân',
        labelVi: 'Nhâm Thân',
      },
      interactions: {
        stemInteractions: [
          {
            kind: 'NGU_HOP',
            positions: ['day', 'hour'],
            stemsVi: ['Giáp', 'Kỷ'],
            classicalNameVi: 'Giáp Kỷ Hợp Thổ',
            resultElementVi: 'Thổ',
            hoaStatus: 'HOP_BAN',
          },
          {
            kind: 'THIEN_CAN_XUNG',
            positions: ['year', 'month'],
            stemsVi: ['Canh', 'Giáp'],
            classicalNameVi: 'Thiên Can Tương Xung',
            resultElementVi: null,
            hoaStatus: null,
          },
        ],
        branchInteractions: [
          {
            kind: 'LUC_XUNG',
            positions: ['day', 'hour'],
            branchesVi: ['Dần', 'Thân'],
            resultElementVi: null,
            hoaStatus: null,
            subtype: null,
            overriddenByLucHop: false,
          },
        ],
        summaryTags: ['NGU_HOP', 'LUC_XUNG'],
      },
      thanSat: [
        {
          nameVi: 'Đào Hoa',
          pillarPositions: ['year', 'hour'],
          branchesVi: [base.bazi.pillars[0].branchVi, 'Hợi'],
          category: 'trung',
          meaningVi: 'Tín hiệu nhân duyên.',
        },
        {
          nameVi: 'Dịch Mã',
          pillarPositions: ['hour'],
          branchesVi: ['Hợi'],
          category: 'cat',
          meaningVi: 'Chỉ xuất hiện ở trụ giờ.',
        },
      ],
    },
    expertReport: {
      schemaVersion: 'vanmenh.expert.v1',
      mode: 'INVARIANT_ONLY',
      targetYear: 2026,
      nominalAge: 36,
      headline: {
        archetypeTitleVi: 'Chế độ bảo toàn',
        oneMinuteVerdictVi: 'Tạm ẩn 12 cung vì chưa khóa giờ.',
        cucMenhPlainVi: 'Chỉ giữ 3 trụ bất biến.',
        activeDaiHanSummaryVi: 'Đang chờ khóa giờ.',
        tuHuyetAlert: {
          palaceName: 'Chưa khóa giờ',
          branchVi: '—',
          branchIndex: -1,
          score: 0,
          riskPercent: 0,
          headlineVi: 'Chưa khóa giờ',
          plainReasonVi: 'Chưa khóa giờ',
          remedyVi: 'Khảo giờ sinh',
          sourceVi: 'Định Bàn',
        },
      },
      sixAspects: [],
      pastYears: [],
      palaceScores: [],
      monthlyWave: [],
      chapters: [],
      daiHanRoadmap: [],
      qaPresets: { topics: [], suggestedQuestions: [] },
      invariantFallback: {
        headlineVi: 'Đang ở chế độ Bất Biến (chưa rõ giờ sinh)',
        explanationVi: 'Tạm ẩn 12 cung Tử Vi và sóng 12 tháng cho tới khi khóa giờ sinh.',
        baziHighlightsVi: ['Ba trụ Năm – Tháng – Ngày bất biến.'],
        ctaLabelVi: 'Khảo Giờ Sinh (2 phút)',
      },
    },
  };
}

describe('V2-M6b PrintFullDossier, BaziLiuyaoPanel & RetinaPosterModal INVARIANT_ONLY guards', () => {
  const baseProfile = {
    ...DEMO_PRESETS[0]!.profile,
    hasBirthDate: true,
    hourCertaintyMode: 'UNKNOWN' as const,
  };

  it('PrintFullDossier suppresses 12-palace grid, Cục, Mệnh Chủ/Thân Chủ, True Solar Time, hourPillar, and Đại Vận in INVARIANT_ONLY mode', () => {
    const invBundle = makeMaskedInvariantBundle();
    const { container } = render(<PrintFullDossier profile={baseProfile} bundle={invBundle} />);

    expect(container.querySelector('.laso-grid')).toBeNull();
    expect(container.querySelectorAll('.laso-palace')).toHaveLength(0);
    expect(screen.getByTestId('print-invariant-cover')).toBeTruthy();
    expect(screen.getByTestId('print-invariant-summary')).toBeTruthy();
    const exactRef = createMockBundle();
    expect(container.textContent).toContain('CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH');
    expect(container.textContent).toContain('Chưa rõ · Chưa khóa giờ');
    expect(container.textContent).not.toContain(exactRef.activeSheet.cucNameVi);
    expect(container.textContent).not.toContain(exactRef.temporal.trueSolarTime.formattedTime);
    expect(container.textContent).not.toContain(exactRef.temporal.pillars.hourPillar.labelVi);
    expect(container.textContent).not.toContain('Chu kỳ Đại Vận 100 năm');
    expect(container.textContent).not.toContain('Cẩm Nang Luận Giải Chuyên Gia (6 Chương)');
  });

  it('PrintFullDossier preserves full 12-palace grid and BaZi table for exact-hour profiles', () => {
    const exactBundle = createMockBundle();
    const exactProfile = {
      ...DEMO_PRESETS[0]!.profile,
      hasBirthDate: true,
      hourCertaintyMode: 'EXACT_TIME' as const,
    };
    const { container } = render(<PrintFullDossier profile={exactProfile} bundle={exactBundle} />);

    expect(container.querySelector('.laso-grid')).not.toBeNull();
    expect(container.querySelectorAll('.laso-palace')).toHaveLength(12);
    expect(container.querySelector('table[aria-label="Bảng Tứ Trụ Bát Tự"]')).not.toBeNull();
  });

  it('BaziLiuyaoPanel defense-in-depth blocks hour interactions, mingGong, daiVanList, 4-pillar Dụng Thần, and hour-branch thanSat in INVARIANT_ONLY mode', () => {
    const invBundle = makeMaskedInvariantBundle();
    const { container } = render(
      <BaziLiuyaoPanel
        bazi={invBundle.bazi}
        liuyao={invBundle.liuyao}
        castMode="mai-hoa"
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        hasBirthDate={true}
        isInvariantOnly={true}
        mode="stacked"
      />,
    );

    const text = container.textContent ?? '';
    expect(text).toContain('Chế độ bảo toàn · 3 trụ bất biến');
    expect(text).toContain('Trụ Giờ');
    expect(text).toContain('Chưa rõ · Chưa khóa giờ');
    expect(text).not.toContain('Mệnh Cung (Tử Bình)');
    expect(text).not.toContain('Nhâm Thân');
    expect(text).not.toContain('Khởi Đại Vận');
    expect(text).not.toContain('Chu kỳ Đại Vận 10 năm');
    expect(text).not.toContain('Dụng Thần & Hỷ Kỵ Thần');
    expect(text).not.toContain('Dịch Mã');
    expect(text).not.toContain('Giáp–Kỷ');
    expect(text).not.toContain('Dần–Thân');
    // Đào Hoa keeps only 'year' branch, stripping dummy 'hour' branch 'Hợi'
    expect(text).toContain('Đào Hoa');
    expect(text).toContain('Thần Sát trong 3 Trụ Bất Biến');
    expect(text).toContain(`Trụ Năm (${invBundle.bazi.pillars[0].branchVi})`);
    expect(text).not.toContain('Năm, Giờ');
    expect(text).not.toContain('Hợi');
    expect(container.querySelector('.elem-—')).toBeNull();
  });

  it('RetinaPosterModal safely renders invariant notice dialog instead of crashing when palacesByBranch is empty', () => {
    const invBundle = makeMaskedInvariantBundle();
    render(
      <RetinaPosterModal
        isOpen={true}
        profile={baseProfile}
        bundle={invBundle}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Chưa thể xuất ảnh lá số 12 cung')).toBeTruthy();
  });

  it('handleResetRectification clears lockedShichenBranch to null before calling /api/rectification/init (no stale closure)', async () => {
    const lockedProfile = {
      ...DEMO_PRESETS[0]!.profile,
      hasBirthDate: true,
      hasBirthTime: true,
      hourCertaintyMode: 'UNKNOWN' as const,
      hospitalVerifiedHour: false,
      lockedShichenBranch: 3,
    };
    const serialized = serializeProfileToUrl(lockedProfile, 2);
    window.location.hash = new URL(serialized).hash;

    const initBodies: Array<{ birthInput?: { lockedShichenBranch?: number | null } }> = [];
    const mockBundle = createMockBundle();
    const lockedRect = createMockRectification('LOCKED', 'UNKNOWN');
    const resetRect = createMockRectification('IN_PROGRESS', 'UNKNOWN');

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/api/rectification/init') {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as {
          birthInput?: { lockedShichenBranch?: number | null };
        };
        initBodies.push(parsed);
        const payload = parsed.birthInput?.lockedShichenBranch === null ? resetRect : lockedRect;
        return new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url === '/api/chart/bundle') {
        return new Response(JSON.stringify(mockBundle), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (url === '/api/thien-thoi') {
        return new Response(JSON.stringify({ solarDate: '2026-12-07', shichenBranch: 5 }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ items: [], resolved: null }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    const resetBtn = await screen.findByRole(
      'button',
      { name: /Trả lời lại từ đầu/i },
      { timeout: 5000 },
    );
    expect(initBodies.length).toBeGreaterThanOrEqual(1);
    expect(initBodies[0]?.birthInput?.lockedShichenBranch).toBe(3);

    fireEvent.click(resetBtn);

    await waitFor(() => {
      expect(initBodies.length).toBeGreaterThanOrEqual(2);
    });
    expect(initBodies[initBodies.length - 1]?.birthInput?.lockedShichenBranch).toBeNull();
  });
});
