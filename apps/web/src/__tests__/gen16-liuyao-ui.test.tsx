/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BaziLiuyaoPanel } from '../components/BaziLiuyaoPanel';
import { LiuyaoJournalPanel, type LiuyaoJournalPanelProps } from '../components/LiuyaoJournalPanel';
import {
  buildPlainLiuyaoVerdict,
  classifyMovingLineTaxonomy,
} from '../components/bazi-liuyao/baziLiuyaoLabels';
import { LiuyaoDivinationSection } from '../components/bazi-liuyao/LiuyaoDivinationSection';
import { LiuyaoScholarlyLinesTable } from '../components/bazi-liuyao/LiuyaoScholarlyLinesTable';
import { EastApp } from '../east/EastApp';
import { saveLiuyaoJournal, type LiuyaoJournalEntry } from '../lib/liuyaoJournal';
import type { WebLiuyaoLineViewModel, WebLiuyaoViewModel } from '../types/viewModels';
import { createMockBundle } from '../../tests/fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function StubJournalPanel(_props: LiuyaoJournalPanelProps) {
  return <div data-testid="stub-gen16-journal">Journal Stub</div>;
}

function makeLine(
  lineNumber: number,
  rawVal: 6 | 7 | 8 | 9,
  overrides: Partial<WebLiuyaoLineViewModel> = {},
): WebLiuyaoLineViewModel {
  const isYang = rawVal === 7 || rawVal === 9;
  const isMoving = rawVal === 6 || rawVal === 9;
  return {
    lineNumber,
    rawVal,
    isYang,
    isMoving,
    isThe: lineNumber === 2,
    isUng: lineNumber === 5,
    branchVi: ['Tý', 'Dần', 'Thìn', 'Thân', 'Tuất', 'Tý'][lineNumber - 1]!,
    stemVi: 'Canh',
    elementVi: (['Thủy', 'Mộc', 'Thổ', 'Kim', 'Thổ', 'Thủy'] as const)[lineNumber - 1]!,
    relativeVi: ['Huynh Đệ', 'Tử Tôn', 'Quan Quỷ', 'Phụ Mẫu', 'Quan Quỷ', 'Huynh Đệ'][lineNumber - 1]!,
    sixBeastVi: ['Thanh Long', 'Chu Tước', 'Câu Trần', 'Đằng Xà', 'Bạch Hổ', 'Huyền Vũ'][lineNumber - 1]!,
    seasonStrength: 'Tướng',
    tuanKhongKind: 'NONE',
    nguyetPhaStatus: 'NONE',
    isAmDong: false,
    isNhatPha: false,
    isDongTan: false,
    transformationTags: [],
    phucThanVi: null,
    ...overrides,
  };
}

function makeRichGen16Liuyao(overrides: Partial<WebLiuyaoViewModel> = {}): WebLiuyaoViewModel {
  const linesBottomToTop: WebLiuyaoLineViewModel[] = [
    makeLine(1, 9, {
      branchVi: 'Tý',
      elementVi: 'Thủy',
      relativeVi: 'Huynh Đệ',
      seasonStrength: 'Tù',
      tuanKhongKind: 'GIA_KHONG',
      nguyetPhaStatus: 'NGUYET_PHA_RESCUED',
      transformedRelativeVi: 'Quan Quỷ',
      transformedBranchVi: 'Thìn',
      transformationTags: ['Hồi Đầu Khắc', 'Hóa Mộ'],
      phucThanVi: 'Tử Tôn (Giáp Tý)',
      phucThanDetails: {
        missingRelativeVi: 'Tử Tôn',
        stemVi: 'Giáp',
        branchVi: 'Tý',
        elementVi: 'Thủy',
        status: 'VO_DUNG',
        phiSinhPhuc: false,
        phiKhacPhuc: true,
        phucKhacPhi: false,
        phiBlocksPhuc: true,
        reasonsVi: ['Phi Thần khắc chế Phục Thần', 'Phục bị Nhật/Nguyệt xung khắc suy tổn'],
        phiThanBranchVi: 'Mùi',
        phiThanRelativeVi: 'Phụ Mẫu',
      },
    }),
    makeLine(2, 8, {
      branchVi: 'Dần',
      elementVi: 'Mộc',
      relativeVi: 'Tử Tôn',
      isThe: true,
      seasonStrength: 'Hưu',
      isAmDong: true,
    }),
    makeLine(3, 6, {
      branchVi: 'Thìn',
      elementVi: 'Thổ',
      relativeVi: 'Quan Quỷ',
      seasonStrength: 'Tướng',
      transformedRelativeVi: 'Phụ Mẫu',
      transformedBranchVi: 'Thân',
      phucThanVi: 'Thê Tài (Mậu Ngọ)',
      phucThanDetails: {
        missingRelativeVi: 'Thê Tài',
        stemVi: 'Mậu',
        branchVi: 'Ngọ',
        elementVi: 'Hỏa',
        status: 'HUU_DUNG',
        phiSinhPhuc: true,
        phiKhacPhuc: false,
        phucKhacPhi: false,
        phiBlocksPhuc: false,
        reasonsVi: ['Phục đắc Nguyệt kiến sinh phù / vượng tướng'],
        phiThanBranchVi: 'Thìn',
        phiThanRelativeVi: 'Quan Quỷ',
      },
    }),
    makeLine(4, 6, {
      branchVi: 'Thân',
      elementVi: 'Kim',
      relativeVi: 'Phụ Mẫu',
      seasonStrength: 'Tử',
      transformedRelativeVi: 'Huynh Đệ',
      transformedBranchVi: 'Hợi',
    }),
    makeLine(5, 7, {
      branchVi: 'Tuất',
      elementVi: 'Thổ',
      relativeVi: 'Quan Quỷ',
      isUng: true,
      seasonStrength: 'Tướng',
    }),
    makeLine(6, 8, {
      branchVi: 'Tý',
      elementVi: 'Thủy',
      relativeVi: 'Huynh Đệ',
      seasonStrength: 'Tù',
    }),
  ];

  return {
    primaryNameVi: 'Thủy Lôi Truân',
    primaryHouseVi: 'Khảm (Thủy)',
    transformedNameVi: 'Trạch Sơn Hàm',
    tuanKhongVi: 'Tý · Sửu',
    nguyetPhaBranchVi: 'Tý',
    nhatThanBranchVi: 'Thân',
    movingLines: [1, 3, 4],
    inquiryTimeLabelVi: '10:30 · 15/06/2026 (Giờ Tỵ)',
    castMethod: 'manual-lines',
    dungThan: {
      relativeVi: 'Tử Tôn',
      elementVi: 'Mộc',
      effectiveTargetVi: 'Thế',
      source: 'HEXAGRAM_LINE',
      primaryLine: 2,
      lineNumbers: [2],
      isLuongHien: false,
    },
    nguyenThan: { relativeVi: 'Huynh Đệ', elementVi: 'Thủy' },
    kyThan: { relativeVi: 'Phụ Mẫu', elementVi: 'Kim' },
    cuuThan: { relativeVi: 'Quan Quỷ', elementVi: 'Thổ' },
    dungThanAnalysis: {
      focusRelative: null,
      effectiveTargetVi: 'Thế',
      dungThanSource: 'HEXAGRAM_LINE',
      primaryDungThanLine: 2,
      dungThanLineNumbers: [2],
      isLuongHien: false,
      dungThanElementVi: 'Mộc',
      nguyenThanElementVi: 'Thủy',
      kyThanElementVi: 'Kim',
      cuuThanElementVi: 'Thổ',
      dungThanRelativeVi: 'Tử Tôn',
      nguyenThanRelativeVi: 'Huynh Đệ',
      kyThanRelativeVi: 'Phụ Mẫu',
      cuuThanRelativeVi: 'Quan Quỷ',
    },
    hexagramDiagnostics: {
      primaryStructuralMode: 'THUONG',
      transformedStructuralMode: 'LUC_XUNG',
      isPhanNgam: false,
      isPhucNgam: false,
      isDuHon: false,
      isQuyHon: false,
      summaryTags: ['HOA_LUC_XUNG'],
    },
    tamHopCuc: {
      hasTamHop: true,
      primary: {
        code: 'THUY_CUC',
        trioLabelVi: 'Thân–Tý–Thìn',
        bureauNameVi: 'Thủy Cục',
        elementVi: 'Thủy',
        status: 'COMPLETE',
        formationType: 'FULL_THREE_MOVING',
        labelVi: 'Tam Hợp Thành Cục (3 hào động)',
        members: [
          { lineNumber: 4, branchVi: 'Thân', role: 'MOVING' },
          { lineNumber: 1, branchVi: 'Tý', role: 'MOVING' },
          { lineNumber: 3, branchVi: 'Thìn', role: 'MOVING' },
        ],
        missingBranchVi: null,
        staticTriggerBranchVi: null,
        summaryVi: 'Thân–Tý–Thìn hội đủ 3 hào động thành Thủy Cục.',
      },
      bureaus: [],
    },
    dungThanDynamics: {
      dungThan: {
        role: 'DUNG_THAN',
        roleLabelVi: 'Dụng Thần',
        relativeVi: 'Tử Tôn',
        elementVi: 'Mộc',
        source: 'HEXAGRAM_LINE',
        lines: [
          {
            lineNumber: 2,
            branchVi: 'Dần',
            elementVi: 'Mộc',
            relativeVi: 'Tử Tôn',
            seasonStrength: 'Hưu',
            stateVi: 'Ám Động',
            isMoving: false,
            isAmDong: true,
          },
        ],
        summaryVi: 'Dụng Thần Tử Tôn (Mộc): Hào 2 (Dần) · Hưu · Ám Động.',
      },
      nguyenThan: {
        role: 'NGUYEN_THAN',
        roleLabelVi: 'Nguyên Thần',
        relativeVi: 'Huynh Đệ',
        elementVi: 'Thủy',
        source: 'HEXAGRAM_LINE',
        lines: [
          {
            lineNumber: 1,
            branchVi: 'Tý',
            elementVi: 'Thủy',
            relativeVi: 'Huynh Đệ',
            seasonStrength: 'Tù',
            stateVi: 'Động',
            isMoving: true,
            isAmDong: false,
          },
        ],
        summaryVi: 'Nguyên Thần Huynh Đệ (Thủy): Hào 1 (Tý) · Tù · Động.',
      },
      kyThan: {
        role: 'KY_THAN',
        roleLabelVi: 'Kỵ Thần',
        relativeVi: 'Phụ Mẫu',
        elementVi: 'Kim',
        source: 'HEXAGRAM_LINE',
        lines: [
          {
            lineNumber: 4,
            branchVi: 'Thân',
            elementVi: 'Kim',
            relativeVi: 'Phụ Mẫu',
            seasonStrength: 'Tử',
            stateVi: 'Động',
            isMoving: true,
            isAmDong: false,
          },
        ],
        summaryVi: 'Kỵ Thần Phụ Mẫu (Kim): Hào 4 (Thân) · Tử · Động.',
      },
      cuuThan: {
        role: 'CUU_THAN',
        roleLabelVi: 'Cừu Thần',
        relativeVi: 'Quan Quỷ',
        elementVi: 'Thổ',
        source: 'HEXAGRAM_LINE',
        lines: [
          {
            lineNumber: 3,
            branchVi: 'Thìn',
            elementVi: 'Thổ',
            relativeVi: 'Quan Quỷ',
            seasonStrength: 'Tướng',
            stateVi: 'Động',
            isMoving: true,
            isAmDong: false,
          },
        ],
        summaryVi: 'Cừu Thần Quan Quỷ (Thổ): Hào 3 (Thìn) · Tướng · Động.',
      },
      interactions: [
        {
          code: 'THAM_SINH_VONG_KHAC',
          labelVi: 'Nguyên Thần động cứu (Tham Sinh Vong Khắc)',
          polarity: 'CAT',
          detailVi: 'Kỵ Thần Phụ Mẫu động tại Hào 4, nhưng Nguyên Thần đồng động hóa giải.',
        },
        {
          code: 'TAM_HOP_SINH_DUNG',
          labelVi: 'Tam Hợp Thủy Cục sinh Dụng Thần',
          polarity: 'CAT',
          detailVi: 'Thân–Tý–Thìn kết Thủy Cục sinh trợ mạnh cho Dụng Thần Tử Tôn (Mộc).',
        },
      ],
      hoaTienLines: [],
      hoaThoaiLines: [],
      phucThanSummary: {
        total: 2,
        huuDungCount: 1,
        voDungCount: 1,
        dungThanPhucStatus: null,
        relationVi: null,
      },
      summaryVi: 'Dụng Thần Tử Tôn (Mộc) được Thủy Cục sinh trợ.',
    },
    ungKy: {
      cues: [
        {
          mechanism: 'TAM_HOP_THANH_CUC',
          conditionLabelVi: 'Tam Hợp Thành Cục (Thân–Tý–Thìn · Thủy Cục)',
          triggerBranchesVi: ['Tý', 'Thìn'],
          explanationVi: 'Ba chi đã hội thành Thủy Cục; nhịp rõ kết quả đối chiếu quanh chi Tý hoặc Thìn.',
          lineNumber: null,
        },
        {
          mechanism: 'TUAN_KHONG',
          conditionLabelVi: 'Tuần Không (Giả Không) — Xuất Không / Trị Nhật Tý / Xung Thực Ngọ',
          triggerBranchesVi: ['Tý', 'Ngọ'],
          explanationVi: 'Hào 1 gặp Giả Không; nhịp thực thi sáng rõ khi Xuất Không gặp chi Tý hoặc Ngọ.',
          lineNumber: 1,
        },
      ],
      keyBranchesVi: ['Tý', 'Thìn', 'Ngọ'],
      methodologyNoteVi:
        'Ứng Kỳ là khung tham chiếu nhịp thời gian theo cơ chế quẻ, phụ thuộc bối cảnh thực tế — không mang tính định mệnh tuyệt đối.',
    },
    linesBottomToTop,
    ...overrides,
  };
}

describe('Gen-16C Lục Hào Full UI, focusRelative Propagation & Moving-Line Taxonomy', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('separates 0 (Tĩnh Quái), 1 (Độc Phát), 2 (Lưỡng Hào Động), 3 (Tam Hào Động), 4–5 (Loạn Động), and 6 (Toàn Động) moving-line taxonomy labels', () => {
    expect(classifyMovingLineTaxonomy(0)).toMatchObject({ code: 'TINH_QUAI', labelVi: 'Tĩnh Quái' });
    expect(classifyMovingLineTaxonomy(1)).toMatchObject({ code: 'DOC_PHAT', labelVi: 'Độc Phát' });
    expect(classifyMovingLineTaxonomy(2)).toMatchObject({ code: 'LUONG_HAO_DONG', labelVi: 'Lưỡng Hào Động' });
    expect(classifyMovingLineTaxonomy(3)).toMatchObject({ code: 'TAM_HAO_DONG', labelVi: 'Tam Hào Động' });
    expect(classifyMovingLineTaxonomy(4)).toMatchObject({ code: 'LOAN_DONG', labelVi: 'Loạn Động' });
    expect(classifyMovingLineTaxonomy(5)).toMatchObject({ code: 'LOAN_DONG', labelVi: 'Loạn Động' });
    expect(classifyMovingLineTaxonomy(6)).toMatchObject({ code: 'TOAN_DONG', labelVi: 'Toàn Động' });

    const cases: Array<[number, RegExp]> = [
      [0, /Tĩnh Quái/],
      [1, /Độc Phát/],
      [2, /Lưỡng Hào Động/],
      [3, /Tam Hào Động/],
      [4, /Loạn Động/],
      [5, /Loạn Động/],
      [6, /Toàn Động/],
    ];
    for (const [movingCount, regex] of cases) {
      const lines = Array.from({ length: 6 }, (_, i) =>
        makeLine(i + 1, i < movingCount ? 9 : 7),
      );
      const ly = makeRichGen16Liuyao({
        linesBottomToTop: lines,
        movingLines: lines.filter((l) => l.isMoving).map((l) => l.lineNumber),
        transformedNameVi: movingCount > 0 ? 'Trạch Sơn Hàm' : null,
      });
      const verdict = buildPlainLiuyaoVerdict(ly, 'Khởi sự dự án');
      expect(verdict.movingTaxonomy.labelVi).toMatch(regex);
      expect(verdict.natureLine).toMatch(regex);
    }
  });

  it('renders focusRelative selector, hexagramDiagnostics, Tam Hợp Cục, Dụng/Nguyên/Kỵ/Cừu Thần dynamics, structured Phục Thần, and Ứng Kỳ card with accessible labels', () => {
    const liuyao = makeRichGen16Liuyao();
    const onChangeFocusRelative = vi.fn();

    render(
      <LiuyaoDivinationSection
        liuyao={liuyao}
        castMode="coin-cast"
        mode="realm5"
        hasBirthDate={true}
        inquiryTopic="Đánh giá hợp tác mới"
        onChangeInquiryTopic={vi.fn()}
        detailTableOpen={true}
        onToggleDetailTable={vi.fn()}
        onOpenDetailTable={vi.fn()}
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        focusRelative={null}
        onChangeFocusRelative={onChangeFocusRelative}
        JournalComponent={StubJournalPanel}
      />,
    );

    // 1. Accessible focusRelative selector with all 8 classical options (Auto + 5 Relatives + Thế/Ứng)
    const select = screen.getByLabelText(/Chọn Dụng Thần/i) as HTMLSelectElement;
    expect(select.getAttribute('data-testid')).toBe('liuyao-focus-relative-select');
    expect(select.className).toContain('min-h-[44px]');
    const optionValues = Array.from(select.options).map((o) => o.value);
    expect(optionValues).toEqual([
      '',
      'Thê Tài',
      'Quan Quỷ',
      'Phụ Mẫu',
      'Tử Tôn',
      'Huynh Đệ',
      'Thế',
      'Ứng',
    ]);

    fireEvent.change(select, { target: { value: 'Tử Tôn' } });
    expect(onChangeFocusRelative).toHaveBeenCalledWith('Tử Tôn');
    fireEvent.change(select, { target: { value: '' } });
    expect(onChangeFocusRelative).toHaveBeenCalledWith(null);

    // 2. Moving-line taxonomy badge
    expect(screen.getByTestId('liuyao-moving-taxonomy-badge').textContent).toContain('Tam Hào Động');

    // 3. hexagramDiagnostics summaryTags rendered
    expect(screen.getByTestId('liuyao-diag-tag-HOA_LUC_XUNG').textContent).toContain('Quẻ Biến Lục Xung');

    // 4. Tam Hợp Cục card rendered
    const tamHop = screen.getByTestId('liuyao-tam-hop-cuc');
    expect(tamHop.textContent).toContain('Thân–Tý–Thìn');
    expect(tamHop.textContent).toContain('Thủy Cục');

    // 5. Enriched Dụng / Nguyên / Kỵ / Cừu Thần line-level diagnostics + Tham Sinh Vong Khắc
    const dyn = screen.getByTestId('liuyao-dungthan-dynamics');
    expect(dyn.textContent).toContain('Hào 2 (Dần) · Hưu · Ám Động');
    expect(dyn.textContent).toContain('Hào 1 (Tý) · Tù · Động');
    expect(dyn.textContent).toContain('Hào 4 (Thân) · Tử · Động');
    expect(screen.getByTestId('liuyao-classical-interactions').textContent).toContain('Tham Sinh Vong Khắc');

    // 6. Structured Phục Thần panel (Hữu Dụng & Vô Dụng + Phi–Phục reasons)
    const phucPanel = screen.getByTestId('liuyao-phuc-than-details');
    expect(phucPanel.textContent).toContain('Vô Dụng');
    expect(phucPanel.textContent).toContain('Phi khắc Phục');
    expect(phucPanel.textContent).toContain('Phi đè Phục');
    expect(phucPanel.textContent).toContain('Phi Thần khắc chế Phục Thần');
    expect(phucPanel.textContent).toContain('Hữu Dụng');
    expect(phucPanel.textContent).toContain('Phi sinh Phục');

    // 7. Ứng Kỳ timing card
    const ungKyCard = screen.getByTestId('liuyao-ung-ky-card');
    expect(ungKyCard.textContent).toContain('Ứng Kỳ tham chiếu');
    expect(ungKyCard.textContent).toContain('Chi Tý');
    expect(ungKyCard.textContent).toContain('Chi Ngọ');
    expect(ungKyCard.textContent).toContain('không mang tính định mệnh');

    // 8. Scholarly lines table shows Hữu Dụng / Vô Dụng badges alongside Phục Thần
    const { container: tableContainer } = render(
      <LiuyaoScholarlyLinesTable liuyao={liuyao} castMode="coin-cast" />,
    );
    expect(tableContainer.textContent).toContain('Vô Dụng');
    expect(tableContainer.textContent).toContain('Hữu Dụng');
  });

  it('threads focusRelative through BaziLiuyaoPanel and EastApp into /api/chart/bundle and honors journal replay focusRelative', async () => {
    const bundle = createMockBundle('saigon-1968');
    const richBundle = { ...bundle, liuyao: makeRichGen16Liuyao() };

    // Unit test BaziLiuyaoPanel prop forwarding
    const onPanelFocus = vi.fn();
    const { unmount } = render(
      <BaziLiuyaoPanel
        bazi={richBundle.bazi}
        liuyao={richBundle.liuyao}
        castMode="coin-cast"
        mode="realm5"
        activeSection="gieo-que"
        focusRelative="Thê Tài"
        onChangeFocusRelative={onPanelFocus}
      />,
    );
    const panelSelect = screen.getByTestId('liuyao-focus-relative-select') as HTMLSelectElement;
    expect(panelSelect.value).toBe('Thê Tài');
    fireEvent.change(panelSelect, { target: { value: 'Quan Quỷ' } });
    expect(onPanelFocus).toHaveBeenCalledWith('Quan Quỷ');
    unmount();

    // Pre-seed a saved journal entry with explicit focusRelative: 'Quan Quỷ' & createdAtMs
    const fixedReplayMs = Date.UTC(2026, 5, 15, 3, 30, 0);
    const savedEntry: LiuyaoJournalEntry = {
      id: 'ly-gen16-replay-test',
      createdAt: new Date(fixedReplayMs).toISOString(),
      createdAtMs: fixedReplayMs,
      updatedAt: new Date(fixedReplayMs).toISOString(),
      question: 'Nghiệm lý quẻ Quan Quỷ',
      castMethod: 'manual-lines',
      lines: [8, 8, 8, 7, 7, 7],
      primaryNameVi: 'Thiên Địa Bĩ',
      transformedNameVi: null,
      primaryHouseVi: 'Càn (Kim)',
      inquiryTimeLabelVi: '10:30 · 15/06/2026',
      focusRelative: 'Quan Quỷ',
      movingLines: [],
      outcomeStatus: 'PENDING',
      outcomeNote: '',
    };
    saveLiuyaoJournal([savedEntry]);

    const capturedPayloads: Array<Record<string, unknown>> = [];
    globalThis.fetch = vi.fn().mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/chart/bundle')) {
        const parsed = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
        capturedPayloads.push(parsed);
        return new Response(JSON.stringify(richBundle), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as typeof fetch;

    window.history.replaceState(null, '', '/vi/east#step=3&realm=gieo-que&view=gieo-que');

    render(
      <EastApp
        route="studio"
        onNavigatePath={vi.fn()}
        onOpenWest={vi.fn()}
      />,
    );

    const eastSelect = (await screen.findByTestId(
      'liuyao-focus-relative-select',
      {},
      { timeout: 6000 },
    )) as HTMLSelectElement;
    expect(eastSelect.value).toBe('');

    // Selecting 'Tử Tôn' sends focusRelative: 'Tử Tôn' to /api/chart/bundle
    await act(async () => {
      fireEvent.change(eastSelect, { target: { value: 'Tử Tôn' } });
    });

    await waitFor(() => {
      expect(capturedPayloads.some((p) => p.focusRelative === 'Tử Tôn')).toBe(true);
    });
    const afterSelect = (await screen.findByTestId(
      'liuyao-focus-relative-select',
      {},
      { timeout: 6000 },
    )) as HTMLSelectElement;
    expect(afterSelect.value).toBe('Tử Tôn');

    // Replaying the saved journal entry propagates focusRelative: 'Quan Quỷ', customCoinLines, and inquiryNowMs
    const replayBtn = await screen.findByRole('button', { name: /Xem lại quẻ/i }, { timeout: 6000 });
    await act(async () => {
      fireEvent.click(replayBtn);
    });

    await waitFor(() => {
      expect(
        capturedPayloads.some(
          (p) =>
            p.focusRelative === 'Quan Quỷ' &&
            p.inquiryNowMs === fixedReplayMs &&
            Array.isArray(p.customCoinLines) &&
            p.customCoinLines.join(',') === '8,8,8,7,7,7',
        ),
      ).toBe(true);
    });
    const afterReplay = (await screen.findByTestId(
      'liuyao-focus-relative-select',
      {},
      { timeout: 6000 },
    )) as HTMLSelectElement;
    expect(afterReplay.value).toBe('Quan Quỷ');
  });

  it('guards against importing shared/engine/ inside apps/web/src/ and keeps LiuyaoJournalPanel focusRelative compatible', () => {
    const ownedWebFiles = [
      '../components/bazi-liuyao/LiuyaoDivinationSection.tsx',
      '../components/bazi-liuyao/baziLiuyaoLabels.ts',
      '../components/bazi-liuyao/LiuyaoScholarlyLinesTable.tsx',
      '../components/BaziLiuyaoPanel.tsx',
      '../lib/liuyaoFocusContext.ts',
      '../types/viewModels.ts',
    ];
    for (const rel of ownedWebFiles) {
      const src = readFileSync(resolve(__dirname, rel), 'utf8');
      expect(src, `${rel} must never import shared/engine/`).not.toMatch(/shared\/engine\//);
    }

    // Verify LiuyaoJournalPanel renders cleanly with explicit focusRelative prop
    const liuyao = makeRichGen16Liuyao();
    render(
      <LiuyaoJournalPanel
        liuyao={liuyao}
        castMode="coin-cast"
        inquiryTopic="Kiểm thử lưu nhật ký"
        focusRelative="Tử Tôn"
        onReplayEntry={vi.fn()}
      />,
    );
    expect(screen.getByText(/Nhật Ký Gieo Quẻ Nghiệm Lý/i)).toBeTruthy();
  });
});
