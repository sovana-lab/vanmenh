import { Component, type ReactNode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BaziLiuyaoPanel } from '../src/components/BaziLiuyaoPanel';
import { LiuyaoJournalPanel } from '../src/components/LiuyaoJournalPanel';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import {
  LIUYAO_JOURNAL_STORAGE_KEY,
  MAX_JOURNAL_BYTES,
  buildJournalExportEnvelope,
  createJournalEntryFromCast,
  hasUnsafeJournalText,
  loadLiuyaoJournal,
  mergeJournalEntries,
  parseAndValidateJournalImport,
  sanitizeLocalTextInput,
  saveLiuyaoJournal,
  serializeJournalExport,
  utf8ByteLength,
} from '../src/lib/liuyaoJournal';
import type {
  WebBaziViewModel,
  WebDaiHanCycleViewModel,
  WebLiuyaoViewModel,
  WebPalaceViewModel,
  WebZiweiSheetViewModel,
} from '../src/types/viewModels';

const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const PALACE_NAMES = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
];

function makeMockSheet(): WebZiweiSheetViewModel {
  const palacesByBranch: WebPalaceViewModel[] = Array.from({ length: 12 }, (_, b) => ({
    branchIndex: b,
    branchVi: BRANCHES[b]!,
    stemIndex: b % 10,
    stemVi: STEMS[b % 10]!,
    palaceName: PALACE_NAMES[b]!,
    isMenh: b === 0,
    isThan: b === 4,
    tuanTrung: b === 2 || b === 3,
    trietLo: b === 8 || b === 9,
    daiHanStartAge: 4 + b * 10,
    daiHanEndAge: 13 + b * 10,
    trangSinhLabel: 'Tràng Sinh',
    thaiTueLabel: 'Thái Tuế',
    majorStars: [
      {
        name: b === 0 ? 'Tử Vi' : `Chính Tinh ${b}`,
        isMajor: true,
        elementVi: 'Thổ',
        brightness: 'Miếu',
        sihuaTransform: null,
        isForked: false,
      },
    ],
    minorStars: [],
    voChinhDieu: false,
    borrowedMajorStars: [],
    tamKhongTypes: [],
    tuLinhPresent: [],
    luuDongTinh: [],
  }));

  const daiHanCycles: WebDaiHanCycleViewModel[] = palacesByBranch.slice(0, 10).map((p, idx) => ({
    index: idx + 1,
    branchIndex: p.branchIndex,
    branchVi: p.branchVi,
    stemIndex: p.stemIndex,
    stemVi: p.stemVi,
    palaceName: p.palaceName,
    startAge: p.daiHanStartAge,
    endAge: p.daiHanEndAge,
    startYear: 2005 + p.daiHanStartAge - 1,
    endYear: 2005 + p.daiHanEndAge - 1,
    isCurrent: idx === 1, // Active Đại Hạn at branch 1 (Phụ Mẫu, 14–23t)
    transforms: [
      {
        transform: 'Hóa Lộc',
        starName: `Lộc-${idx + 1}`,
        branchIndex: (p.branchIndex + 2) % 12,
        branchVi: BRANCHES[(p.branchIndex + 2) % 12]!,
        palaceName: PALACE_NAMES[(p.branchIndex + 2) % 12]!,
      },
      {
        transform: 'Hóa Quyền',
        starName: `Quyền-${idx + 1}`,
        branchIndex: (p.branchIndex + 4) % 12,
        branchVi: BRANCHES[(p.branchIndex + 4) % 12]!,
        palaceName: PALACE_NAMES[(p.branchIndex + 4) % 12]!,
      },
      {
        transform: 'Hóa Khoa',
        starName: `Khoa-${idx + 1}`,
        branchIndex: (p.branchIndex + 6) % 12,
        branchVi: BRANCHES[(p.branchIndex + 6) % 12]!,
        palaceName: PALACE_NAMES[(p.branchIndex + 6) % 12]!,
      },
      {
        transform: 'Hóa Kỵ',
        starName: `Kỵ-${idx + 1}`,
        branchIndex: (p.branchIndex + 8) % 12,
        branchVi: BRANCHES[(p.branchIndex + 8) % 12]!,
        palaceName: PALACE_NAMES[(p.branchIndex + 8) % 12]!,
      },
    ],
  }));

  return {
    silo: 'nam-phai',
    siloLabelVi: 'Tử Vi Nam Phái',
    cucNumber: 4,
    cucNameVi: 'Kim tứ cục',
    napAmVi: 'Hải Trung Kim',
    menhBranch: 0,
    thanBranch: 4,
    menhChu: 'Tham Lang',
    thanChu: 'Hỏa Tinh',
    tuanBranches: [2, 3],
    trietBranches: [8, 9],
    palacesByBranch,
    luuNienSihua: [],
    nguyetHan: [],
    daiHanSihua: {
      sourceKind: 'DAI_HAN',
      palaceBranchIndex: 1,
      palaceBranchVi: 'Sửu',
      palaceName: 'Phụ Mẫu',
      stemIndex: 1,
      stemVi: 'Ất',
      startAge: 14,
      endAge: 23,
      transforms: daiHanCycles[1]!.transforms,
    },
    daiHanCycles,
    luuNienSummary: {
      targetYear: 2026,
      yearCanChiVi: 'Bính Ngọ',
      nominalAge: 21,
      luuNienPalaceBranch: 6,
      tieuHanPalaceBranch: 2,
      activeDaiHanPalaceBranch: 1,
    },
  };
}

function makeMockLiuyao(): WebLiuyaoViewModel {
  return {
    primaryNameVi: 'Địa Thiên Thái',
    primaryHouseVi: 'Khôn (Thổ)',
    transformedNameVi: 'Lôi Thiên Đại Tráng',
    tuanKhongVi: 'Tuất · Hợi',
    nguyetPhaBranchVi: 'Thân',
    nhatThanBranchVi: 'Dần',
    movingLines: [4],
    inquiryTimeLabelVi: '10:30 · 07/12/2026 (Giờ Tỵ)',
    castMethod: 'manual-lines',
    linesBottomToTop: [
      { lineNumber: 1, rawVal: 7, isYang: true, isMoving: false, isThe: false, isUng: false, branchVi: 'Tý', stemVi: 'Giáp', elementVi: 'Thủy', relativeVi: 'Thê Tài', sixBeastVi: 'Thanh Long' },
      { lineNumber: 2, rawVal: 7, isYang: true, isMoving: false, isThe: false, isUng: false, branchVi: 'Dần', stemVi: 'Giáp', elementVi: 'Mộc', relativeVi: 'Quan Quỷ', sixBeastVi: 'Chu Tước' },
      { lineNumber: 3, rawVal: 7, isYang: true, isMoving: false, isThe: true, isUng: false, branchVi: 'Thìn', stemVi: 'Giáp', elementVi: 'Thổ', relativeVi: 'Huynh Đệ', sixBeastVi: 'Câu Trần' },
      { lineNumber: 4, rawVal: 6, isYang: false, isMoving: true, isThe: false, isUng: false, branchVi: 'Sửu', stemVi: 'Quý', elementVi: 'Thổ', relativeVi: 'Huynh Đệ', sixBeastVi: 'Đằng Xà', transformedRelativeVi: 'Tử Tôn', transformedBranchVi: 'Ngọ' },
      { lineNumber: 5, rawVal: 8, isYang: false, isMoving: false, isThe: false, isUng: false, branchVi: 'Hợi', stemVi: 'Quý', elementVi: 'Thủy', relativeVi: 'Thê Tài', sixBeastVi: 'Bạch Hổ' },
      { lineNumber: 6, rawVal: 8, isYang: false, isMoving: false, isThe: false, isUng: true, branchVi: 'Dậu', stemVi: 'Quý', elementVi: 'Kim', relativeVi: 'Tử Tôn', sixBeastVi: 'Huyền Vũ' },
    ],
  };
}

function makeMockBazi(): WebBaziViewModel {
  const pillar = (roleVi: string, stemVi: string, branchVi: string) => ({
    roleVi,
    stemVi,
    branchVi,
    stemElement: 'Mộc' as const,
    branchElement: 'Hỏa' as const,
    tenGodStemVi: 'Tỷ Kiên',
    napAmVi: 'Lư Trung Hỏa',
    tuanKhongVi: 'Tuất · Hợi',
    hiddenStems: [{ stemVi: 'Giáp', elementVi: 'Mộc' as const, tenGodVi: 'Tỷ Kiên', weightPct: 100 }],
  });
  return {
    dayMasterStemVi: 'Giáp',
    dayMasterElement: 'Mộc',
    dayMasterScoreBps: 5200,
    strengthClass: 'CAN_BANG',
    strengthLabelVi: 'Cân Bằng',
    pillars: [
      pillar('Năm', 'Bính', 'Ngọ'),
      pillar('Tháng', 'Canh', 'Dần'),
      pillar('Ngày', 'Giáp', 'Tý'),
      pillar('Giờ', 'Ất', 'Hợi'),
    ],
    dieuHauSummaryVi: 'Cân bằng điều hòa bốn mùa.',
    dieuHauGodsVi: ['Thủy'],
    climateAuditNoteVi: 'Khí hậu ôn hòa.',
    daiVanStartAge: 4,
    daiVanList: [],
  };
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('V2-M5 Feature 1: Interactive 100-Year 10-Đại-Vận Scrubber', () => {
  it('renders 10 Đại Vận tabs, shifts ĐV.Mệnh & ĐV.Tứ Hóa on click, toggles overlays, and resets to current', () => {
    const sheet = makeMockSheet();
    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet sheet={sheet} targetYear={2026} />
        </MotionConfig>
      </LazyMotion>,
    );

    // Pure natal default: 10 Đại Vận scrubber and ĐV.* overlays start opt-in hidden
    expect(
      container.querySelectorAll('[aria-label*="Đại Vận" i] button, [aria-label*="Đại Vận" i] [role="tab"]'),
    ).toHaveLength(0);
    expect(container.querySelector('.laso-grid')?.textContent ?? '').not.toContain('ĐV.Mệnh');

    // Open Tùy chỉnh ▾ and enable 10 Đại Vận scrubber + ĐV.Mệnh + ĐV.Tứ Hóa overlays
    fireEvent.click(screen.getByTestId('chart-customize-trigger'));
    const customizeDialog = within(screen.getByRole('dialog'));
    fireEvent.click(customizeDialog.getByRole('button', { name: /Thanh 10 Đại Vận \(100 năm\)/i }));
    fireEvent.click(customizeDialog.getByRole('button', { name: /Hiện ĐV\.Mệnh/i }));
    fireEvent.click(customizeDialog.getByRole('button', { name: /Hiện ĐV\.Tứ Hóa/i }));
    fireEvent.click(customizeDialog.getByRole('button', { name: /Đóng bảng tùy chỉnh/i }));

    // Strictly 10 buttons inside [aria-label*="Đại Vận" i] (auxiliary buttons sit outside)
    const scrubberBtns = container.querySelectorAll(
      '[aria-label*="Đại Vận" i] button, [aria-label*="Đại Vận" i] [role="tab"]',
    );
    expect(scrubberBtns).toHaveLength(10);

    const getDvMenhCellText = () => {
      const cells = Array.from(container.querySelectorAll('.laso-grid .laso-palace'));
      return cells.find((c) => (c.textContent ?? '').includes('ĐV.Mệnh'))?.textContent ?? '';
    };

    const initialCell = getDvMenhCellText();
    expect(initialCell).toContain('Phụ Mẫu');
    expect(initialCell).toContain('ĐV.Mệnh');
    expect(screen.getByText(/Lộc-2/)).toBeTruthy();

    // Click 5th Đại Vận (index 4 -> Quan Lộc, 44-53t)
    fireEvent.click(scrubberBtns[4]!);
    const shiftedCell = getDvMenhCellText();
    expect(shiftedCell).toContain('Quan Lộc');
    expect(shiftedCell).not.toEqual(initialCell);
    expect(screen.getByText(/Lộc-5/)).toBeTruthy();

    // Toggle ĐV.Mệnh off -> ĐV.Mệnh tag disappears on 4x4 grid
    fireEvent.click(screen.getByRole('button', { name: /Ẩn ĐV\.Mệnh/i }));
    expect(getDvMenhCellText()).toBe('');

    // Toggle ĐV.Mệnh back on
    fireEvent.click(screen.getByRole('button', { name: /Hiện ĐV\.Mệnh/i }));
    expect(getDvMenhCellText()).toContain('Quan Lộc');

    // Toggle ĐV.Tứ Hóa off -> ĐV.Lộc tags disappear on grid cells
    fireEvent.click(screen.getByRole('button', { name: /Ẩn ĐV\.Tứ Hóa/i }));
    const gridText = container.querySelector('.laso-grid')?.textContent ?? '';
    expect(gridText).not.toContain('ĐV.Lộc');

    // Reset back to current server Đại Hạn (Phụ Mẫu)
    fireEvent.click(screen.getByRole('button', { name: /Về hiện tại/i }));
    expect(getDvMenhCellText()).toContain('Phụ Mẫu');
  });

  it('keeps centenarian (>10th Đại Vận) grid ĐV.Mệnh, ĐV.Tứ Hóa, and scrubber header consistent without falling back to ĐV 1', () => {
    const sheet = makeMockSheet();
    // Centenarian age 112: active Dai Han at branch 10 (Phu Thê, 11th Đại Vận outside daiHanCycles[0..9])
    sheet.luuNienSummary = {
      ...sheet.luuNienSummary!,
      nominalAge: 112,
      activeDaiHanPalaceBranch: 10,
    };
    sheet.daiHanCycles = sheet.daiHanCycles!.map((c) => ({ ...c, isCurrent: false }));
    sheet.daiHanSihua = {
      sourceKind: 'DAI_HAN',
      palaceBranchIndex: 10,
      palaceBranchVi: 'Tuất',
      palaceName: 'Phu Thê',
      stemIndex: 0,
      stemVi: 'Giáp',
      startAge: 104,
      endAge: 113,
      transforms: [
        { transform: 'Hóa Lộc', starName: 'Lộc-11', branchIndex: 10, branchVi: 'Tuất', palaceName: 'Phu Thê' },
        { transform: 'Hóa Quyền', starName: 'Quyền-11', branchIndex: 0, branchVi: 'Tý', palaceName: 'Mệnh' },
        { transform: 'Hóa Khoa', starName: 'Khoa-11', branchIndex: 2, branchVi: 'Dần', palaceName: 'Phúc Đức' },
        { transform: 'Hóa Kỵ', starName: 'Kỵ-11', branchIndex: 4, branchVi: 'Thìn', palaceName: 'Quan Lộc' },
      ],
    };

    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            sheet={sheet}
            targetYear={2026}
            defaultShowDaiVanScrubber={true}
            defaultShowDvOverlay={true}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Header must truthfully reflect outside-10-Dai-Van state, NOT falsely display ĐV 1
    expect(screen.getByRole('heading', { name: /Ngoài khung 10 Đại Vận/i })).toBeTruthy();
    expect(screen.queryByText(/Đang chiếu: ĐV 1/i)).toBeNull();

    // All 10 tabs must be aria-selected="false", with tab 0 reachable via tabIndex=0
    const tabs = Array.from(container.querySelectorAll('[aria-label*="Đại Vận" i] [role="tab"]'));
    expect(tabs).toHaveLength(10);
    for (const t of tabs) {
      expect(t.getAttribute('aria-selected')).toBe('false');
    }
    expect(tabs[0]!.getAttribute('tabindex')).toBe('0');

    // Grid ĐV.Mệnh sits on Phu Thê (branch 10) and renders 11th Đại Vận's Tứ Hóa (Lộc-11), NOT Lộc-1
    const cells = Array.from(container.querySelectorAll('.laso-grid .laso-palace'));
    const dvMenhCell = cells.find((c) => (c.textContent ?? '').includes('ĐV.Mệnh'));
    expect(dvMenhCell?.textContent).toContain('Phu Thê');
    expect(screen.getByText(/Lộc-11/)).toBeTruthy();
    expect(screen.queryByText(/Lộc-1\b/)).toBeNull();

    // Clicking ĐV 3 switches to ĐV 3; clicking "Về hiện tại" returns cleanly to centenarian state
    fireEvent.click(tabs[2]!);
    expect(tabs[2]!.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText(/Lộc-3/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Về hiện tại/i }));
    expect(screen.getByRole('heading', { name: /Ngoài khung 10 Đại Vận/i })).toBeTruthy();
    expect(screen.getByText(/Lộc-11/)).toBeTruthy();
  });
});

describe('V2-M5 Feature 3: Lục Hào Journal Storage, Validation & Security', () => {
  it('persists entries + notes in localStorage, exports envelope v1.0.0, and imports both envelope and bare array', () => {
    const entry = createJournalEntryFromCast(makeMockLiuyao(), 'coin-cast', 'Hỏi mở chi nhánh Q3');
    entry.outcomeNote = 'Sau 2 tháng doanh thu tăng ổn định.';
    entry.outcomeStatus = 'MATCHED';
    expect(saveLiuyaoJournal([entry])).toBe(true);

    const reloaded = loadLiuyaoJournal();
    expect(reloaded).toHaveLength(1);
    expect(reloaded[0]!.question).toBe('Hỏi mở chi nhánh Q3');
    expect(reloaded[0]!.outcomeNote).toBe('Sau 2 tháng doanh thu tăng ổn định.');
    expect(reloaded[0]!.outcomeStatus).toBe('MATCHED');

    const envelope = buildJournalExportEnvelope(reloaded);
    expect(envelope.schemaVersion).toBe('1.0.0');
    const parsedEnvelope = parseAndValidateJournalImport(JSON.stringify(envelope));
    expect(parsedEnvelope.ok).toBe(true);
    if (parsedEnvelope.ok) {
      expect(parsedEnvelope.entries).toHaveLength(1);
      expect(parsedEnvelope.entries[0]!.id).toBe(entry.id);
    }

    // Bare array with `note` alias
    const bareRes = parseAndValidateJournalImport(
      JSON.stringify([
        {
          id: 'bare-1',
          question: 'Kiểm tra nhập mảng trần',
          note: 'Ứng nghiệm sau 1 tháng.',
          lines: [7, 8, 9, 7, 8, 7],
          createdAt: '2026-06-01T00:00:00Z',
        },
      ]),
    );
    expect(bareRes.ok).toBe(true);
    if (bareRes.ok) {
      expect(bareRes.entries[0]!.outcomeNote).toBe('Ứng nghiệm sau 1 tháng.');
      expect(bareRes.entries[0]!.movingLines).toEqual([3]);
    }
  });

  it('strictly rejects prototype pollution, XSS payloads, oversized files, >100 entries, and recovers from corrupt localStorage', () => {
    // Seed valid entry in localStorage to ensure rejected imports NEVER mutate storage
    const clean = createJournalEntryFromCast(makeMockLiuyao(), 'coin-cast', 'Quẻ gốc an toàn');
    saveLiuyaoJournal([clean]);
    const snapshotBefore = window.localStorage.getItem(LIUYAO_JOURNAL_STORAGE_KEY);

    // Prototype pollution (__proto__, constructor, prototype)
    const proto1 = parseAndValidateJournalImport(
      '[{"__proto__":{"polluted":true},"id":"p1","question":"ok","lines":[7,7,7,7,7,7],"createdAt":"2026-06-01T00:00:00Z"}]',
    );
    expect(proto1.ok).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();

    const proto2 = parseAndValidateJournalImport(
      '{"entries":[{"constructor":{"prototype":{"pwn":1}},"id":"p2","question":"ok","lines":[7,7,7,7,7,7]}]}',
    );
    expect(proto2.ok).toBe(false);

    // XSS payloads: <img onerror>, <script>, javascript:, data:text/html
    for (const badPayload of [
      [{ id: 'x1', question: '<img src=x onerror="window.__xss=true">', note: 'ok', lines: [7, 8, 9, 7, 8, 7], createdAt: '2026-06-01T00:00:00Z' }],
      [{ id: 'x2', question: 'ok', note: '<script>alert(1)</script>', lines: [7, 8, 9, 7, 8, 7], createdAt: '2026-06-01T00:00:00Z' }],
      [{ id: 'x3', question: 'javascript:alert(1)', note: 'ok', lines: [7, 8, 9, 7, 8, 7], createdAt: '2026-06-01T00:00:00Z' }],
      [{ id: 'x4', question: 'ok', outcomeNote: 'data:text/html;base64,PHNjcmlwdD4=', lines: [7, 8, 9, 7, 8, 7], createdAt: '2026-06-01T00:00:00Z' }],
    ]) {
      const res = parseAndValidateJournalImport(JSON.stringify(badPayload));
      expect(res.ok).toBe(false);
    }

    // Oversized > 512 KB
    const overSize = parseAndValidateJournalImport('[]', MAX_JOURNAL_BYTES + 1);
    expect(overSize.ok).toBe(false);

    // > 100 entries
    const tooMany = Array.from({ length: 101 }, (_, i) => ({
      id: `m-${i}`,
      question: `Q${i}`,
      lines: [7, 7, 7, 7, 7, 7],
      createdAt: '2026-06-01T00:00:00Z',
    }));
    expect(parseAndValidateJournalImport(JSON.stringify(tooMany)).ok).toBe(false);

    // Storage remains untouched after all rejections
    expect(window.localStorage.getItem(LIUYAO_JOURNAL_STORAGE_KEY)).toBe(snapshotBefore);

    // Corrupt localStorage recovery
    window.localStorage.setItem(LIUYAO_JOURNAL_STORAGE_KEY, '{not-valid-json');
    expect(loadLiuyaoJournal()).toEqual([]);
  });

  it('saves, persists notes across remount, and displays [role="alert"] on XSS & malformed JSON file imports', async () => {
    const liuyao = makeMockLiuyao();
    const { unmount } = render(
      <LiuyaoJournalPanel
        liuyao={liuyao}
        castMode="coin-cast"
        inquiryTopic="Kiểm thử lưu nhật ký"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Lưu quẻ vào nhật ký/i }));
    const noteArea = screen.getByLabelText(/Ghi chú kết quả nghiệm lý/i);
    fireEvent.change(noteArea, { target: { value: 'Ứng nghiệm rõ sau 3 tuần.' } });
    fireEvent.click(screen.getByRole('button', { name: /Lưu ghi chú/i }));

    unmount();

    // Remount simulates page reload
    const { container } = render(
      <LiuyaoJournalPanel liuyao={liuyao} castMode="coin-cast" inquiryTopic="" />,
    );
    expect(screen.getByText('Kiểm thử lưu nhật ký')).toBeTruthy();
    expect(container.querySelector('.vm-journal-saved-note')?.textContent).toContain(
      'Ứng nghiệm rõ sau 3 tuần.',
    );
    expect(screen.getAllByText(/Ứng nghiệm rõ sau 3 tuần\./).length).toBeGreaterThanOrEqual(2);

    // Upload XSS JSON -> alert shown, original entry preserved, 0 script/img nodes
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();
    expect(fileInput.style.display).toBe('none');

    const xssFile = new File(
      [
        JSON.stringify([
          {
            id: 'xss-1',
            question: '<img src=x onerror="window.__xss=1">',
            note: '<script>window.__xss=1</script>',
            lines: [7, 8, 9, 7, 8, 7],
            createdAt: '2026-06-01T00:00:00Z',
          },
        ]),
      ],
      'xss.json',
      { type: 'application/json' },
    );
    fireEvent.change(fileInput, { target: { files: [xssFile] } });
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('mã HTML/script không an toàn');
    });
    expect(container.querySelectorAll('script, img[onerror]')).toHaveLength(0);
    expect(screen.getByText('Kiểm thử lưu nhật ký')).toBeTruthy();

    // Upload malformed JSON -> alert shown via real FileReader fallback
    const badFile = new File(['{bad-json'], 'bad.json', { type: 'application/json' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Định dạng JSON không hợp lệ');
    });
  });

  it('rejects forbidden prototype IDs, enforces symmetric 512 KB cap & byteLength Math.max, and preserves prior storage on overflow or QuotaExceededError', () => {
    // Forbidden prototype property names as `id`
    for (const badId of ['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']) {
      const res = parseAndValidateJournalImport(
        JSON.stringify([
          {
            id: badId,
            question: 'Quẻ kiểm thử id cấm',
            lines: [7, 8, 9, 7, 8, 7],
            outcomeNote: 'Ghi chú',
            createdAt: '2026-06-01T10:00:00Z',
          },
        ]),
      );
      expect(res.ok, `Expected id="${badId}" to be rejected`).toBe(false);
    }

    // Strict schema: empty createdAt/updatedAt and unknown castMethod must be rejected
    expect(
      parseAndValidateJournalImport(
        JSON.stringify([{ id: 'ts-1', question: 'ok', lines: [7, 7, 7, 7, 7, 7], createdAt: '' }]),
      ).ok,
    ).toBe(false);
    expect(
      parseAndValidateJournalImport(
        JSON.stringify([
          {
            id: 'ts-2',
            question: 'ok',
            lines: [7, 7, 7, 7, 7, 7],
            createdAt: '2026-06-01T00:00:00Z',
            updatedAt: '',
          },
        ]),
      ).ok,
    ).toBe(false);
    expect(
      parseAndValidateJournalImport(
        JSON.stringify([
          {
            id: 'cm-1',
            question: 'ok',
            lines: [7, 7, 7, 7, 7, 7],
            castMethod: '<script>alert(1)</script>',
          },
        ]),
      ).ok,
    ).toBe(false);

    // Byte-length spoofing (caller passes smaller byteLength than decoded UTF-8 payload, e.g. 0xFF -> U+FFFD expansion)
    const expandedStr = JSON.stringify([
      {
        id: 'ff-1',
        question: 'ok',
        outcomeNote: '\uFFFD'.repeat(180_000), // 540,000 B UTF-8 > 524,288 B
        lines: [7, 7, 7, 7, 7, 7],
      },
    ]);
    expect(parseAndValidateJournalImport(expandedStr, 196_000).ok).toBe(false);

    // Symmetric 512 KB cap: merging 2 valid ~309 KB batches (619 KB combined) refuses save cleanly WITHOUT wiping prior 50 entries
    const mkEntry = (i: number) => ({
      id: `han-${i}`,
      createdAt: new Date(Date.UTC(2026, 0, 1) + i * 86_400_000).toISOString(),
      updatedAt: new Date(Date.UTC(2026, 0, 1) + i * 86_400_000).toISOString(),
      question: `Quẻ ${i}`,
      castMethod: 'manual-lines' as const,
      lines: [7, 8, 9, 7, 8, 7] as const,
      primaryNameVi: 'Thái',
      transformedNameVi: null,
      primaryHouseVi: 'Khôn',
      inquiryTimeLabelVi: '10:00',
      movingLines: [3],
      outcomeStatus: 'MATCHED' as const,
      outcomeNote: 'ữệộửếễồậ'.repeat(240), // ~6.1 KB UTF-8 each
    });
    const batch1 = Array.from({ length: 50 }, (_, i) => mkEntry(i));
    const batch2 = Array.from({ length: 50 }, (_, i) => mkEntry(50 + i));
    expect(saveLiuyaoJournal(batch1)).toBe(true);
    const merged = mergeJournalEntries(batch1, batch2);
    expect(saveLiuyaoJournal(merged)).toBe(false);
    // Reload still returns all 50 original entries intact!
    expect(loadLiuyaoJournal()).toHaveLength(50);

    // serializeJournalExport compacts automatically when pretty JSON > 512 KB so export -> re-import stays 100% lossless
    const nearCap = Array.from({ length: 75 }, (_, i) => mkEntry(i)); // ~465 KB compact, >512 KB pretty if indented heavily
    if (saveLiuyaoJournal(nearCap)) {
      const exported = serializeJournalExport(nearCap);
      expect(utf8ByteLength(exported)).toBeLessThanOrEqual(MAX_JOURNAL_BYTES);
      expect(parseAndValidateJournalImport(exported).ok).toBe(true);
    }

    // QuotaExceededError preserves prior UI entries and surfaces [role="alert"]
    window.localStorage.clear();
    const initial = createJournalEntryFromCast(makeMockLiuyao(), 'coin-cast', 'Quẻ trước khi đầy');
    expect(saveLiuyaoJournal([initial])).toBe(true);
    render(
      <LiuyaoJournalPanel
        liuyao={makeMockLiuyao()}
        castMode="coin-cast"
        inquiryTopic="Quẻ khi đầy bộ nhớ"
      />,
    );
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError', 'QuotaExceededError');
    });
    fireEvent.click(screen.getByRole('button', { name: /Lưu quẻ vào nhật ký/i }));
    expect(screen.getByRole('alert').textContent).toContain('512 KB');
    expect(screen.getByText('Quẻ trước khi đầy')).toBeTruthy();
    expect(screen.queryByText('Quẻ khi đầy bộ nhớ')).toBeNull();
    setItemSpy.mockRestore();
  });

  it('strips ALL C0/DEL control chars globally, blocks obfuscated XSS without false positives on benign prose, and keeps local save consistent with reload', () => {
    // Global control-char stripping
    const stripped = sanitizeLocalTextInput('\u0000\u0007hello\u001Bworld\u007F', 2000);
    expect(stripped).toBe('helloworld');
    expect(hasUnsafeJournalText(stripped)).toBe(false);

    // All 8 obfuscated XSS vectors + HTML markup + real DOM events MUST be rejected
    const hostileVectors = [
      'java\tscript:alert(1)',
      'java\nscript:alert(1)',
      'java\rscript:alert(1)',
      'vb\tscript:msgbox(1)',
      '<script src=//evil.com',
      '<iframe src=//evil.com',
      '<img src=x',
      'data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+',
      'data:application/xhtml+xml;base64,PHNjcmlwdD4=',
      'data:text/xml;base64,PHNjcmlwdD4=',
      'data:text/javascript,alert(1)',
      'data:\ttext/javascript,alert(1)',
      'data\n:application/xhtml+xml;base64,PHNjcmlwdD4=',
      '<a href=x>',
      '<b>Quan trọng</b>',
      '<svg/onload=1>',
      'onclick=alert(1)',
      'onerror=1',
      'onload=1',
      'onmouseover = 1',
      'ononline=1',
    ];
    for (const vec of hostileVectors) {
      expect(hasUnsafeJournalText(vec), `Expected hostile vector rejected: ${JSON.stringify(vec)}`).toBe(true);
      const res = parseAndValidateJournalImport(
        JSON.stringify([{ id: 'v1', question: vec, lines: [7, 7, 7, 7, 7, 7] }]),
      );
      expect(res.ok, `Expected import rejected for: ${JSON.stringify(vec)}`).toBe(false);
    }

    // Benign Vietnamese math/KPI/comparison prose MUST be accepted & survive local save -> reload
    const benignVectors = [
      'So sánh x<y và y>z',
      'Chi nhánh A <B, C> D',
      'Lãi suất <a và >b',
      'Hỏi ký hợp đồng <công ty A> tháng sau',
      'KPI online=50%, onboarding=done, one=1',
      'Dự án action=ok, ton=5 tấn, chi phí < 10 triệu, lãi > 15%',
      '100 < 200',
      'giá <300k >150k',
      'mục tiêu <5% tăng trưởng',
      'P/E <12 và ROE >18%',
      'on-site=3, only=1, once=true, ongoing=2',
    ];
    for (const okText of benignVectors) {
      expect(hasUnsafeJournalText(okText), `Unexpected false positive on: ${okText}`).toBe(false);
      const res = parseAndValidateJournalImport(
        JSON.stringify([{ id: 'b1', question: okText, outcomeNote: okText, lines: [7, 7, 7, 7, 7, 7] }]),
      );
      expect(res.ok, `Expected benign import accepted: ${okText}`).toBe(true);
    }

    // Unsafe local save in UI is rejected cleanly via [role="alert"] instead of silently disappearing on reload
    const liuyao = makeMockLiuyao();
    const { unmount } = render(
      <LiuyaoJournalPanel
        liuyao={liuyao}
        castMode="coin-cast"
        inquiryTopic="<b>Tiêu đề HTML</b>"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Lưu quẻ vào nhật ký/i }));
    expect(screen.getByRole('alert').textContent).toContain('mã HTML/script không an toàn');
    expect(loadLiuyaoJournal()).toHaveLength(0);
    unmount();

    // Benign prose + multiple control chars in local UI save -> reload preserves 100%
    const { unmount: unmount2 } = render(
      <LiuyaoJournalPanel
        liuyao={liuyao}
        castMode="coin-cast"
        inquiryTopic={'\u0000\u0007So sánh x<y và y>z\u001B'}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Lưu quẻ vào nhật ký/i }));
    const noteBox = screen.getByLabelText(/Ghi chú kết quả nghiệm lý/i);
    fireEvent.change(noteBox, {
      target: { value: '\u0000KPI online=50%, Chi nhánh A <B, C> D\u0007' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Lưu ghi chú/i }));
    unmount2();

    const persisted = loadLiuyaoJournal();
    expect(persisted).toHaveLength(1);
    expect(persisted[0]!.question).toBe('So sánh x<y và y>z');
    expect(persisted[0]!.outcomeNote).toBe('KPI online=50%, Chi nhánh A <B, C> D');
  });

  it('pins lazy LiuyaoJournalPanel component identity inside BaziLiuyaoPanel so parent re-renders never wipe unsaved note drafts', async () => {
    const liuyao = makeMockLiuyao();
    const bazi = makeMockBazi();
    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <BaziLiuyaoPanel
            bazi={bazi}
            liuyao={liuyao}
            castMode="coin-cast"
            onCastMaiHoa={() => {}}
            onCastThreeCoins={() => {}}
            mode="stacked"
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Wait for lazy chunk to resolve and save an entry
    const saveBtn = await screen.findByRole('button', { name: /Lưu quẻ vào nhật ký/i });
    fireEvent.click(saveBtn);

    // Type an unsaved note draft inside LiuyaoJournalPanel
    const noteArea = screen.getByLabelText(/Ghi chú kết quả nghiệm lý/i) as HTMLTextAreaElement;
    fireEvent.change(noteArea, { target: { value: 'Bản nháp chưa lưu phải giữ nguyên' } });
    expect(noteArea.value).toBe('Bản nháp chưa lưu phải giữ nguyên');

    // Trigger parent BaziLiuyaoPanel re-render (changing #liuyao-question-input state)
    const topicInput = document.getElementById('liuyao-question-input') as HTMLInputElement;
    expect(topicInput).toBeTruthy();
    fireEvent.change(topicInput, { target: { value: 'Cập nhật câu hỏi làm cha re-render' } });

    // Unsaved draft inside LiuyaoJournalPanel MUST survive (no unmount/remount element-type flip!)
    const noteAreaAfter = screen.getByLabelText(/Ghi chú kết quả nghiệm lý/i) as HTMLTextAreaElement;
    expect(noteAreaAfter.value).toBe('Bản nháp chưa lưu phải giữ nguyên');
  });

  it('guards against cubic/quadratic ReDoS (< 100 ms across 10 KB, 4 KB, 100-entry 200 KB, 100 KB, and 250 KB stress vectors)', () => {
    const measureMs = <T,>(fn: () => T): { ms: number; result: T } => {
      const start = performance.now();
      const result = fn();
      return { ms: performance.now() - start, result };
    };

    // 1. Oversized question with repeated "<a =" (10 KB)
    const pQuestion = JSON.stringify([
      {
        id: 'redos-q',
        question: '<a ='.repeat(2500),
        lines: [7, 7, 7, 7, 7, 7],
        createdAt: '2026-06-01T00:00:00Z',
      },
    ]);
    const r1 = measureMs(() => parseAndValidateJournalImport(pQuestion));
    expect(r1.result.ok).toBe(false);
    expect(r1.ms).toBeLessThan(100);

    // 2. Oversized createdAt with repeated "<a =" (4 KB)
    const pCreatedAt = JSON.stringify([
      {
        id: 'redos-ts',
        question: 'ok',
        lines: [7, 7, 7, 7, 7, 7],
        createdAt: '<a ='.repeat(1000),
      },
    ]);
    const r2 = measureMs(() => parseAndValidateJournalImport(pCreatedAt));
    expect(r2.result.ok).toBe(false);
    expect(r2.ms).toBeLessThan(100);

    // 3. 100 valid-length entries each having outcomeNote "<a =".repeat(500) (2,000 chars each, ~210 KB total)
    const pHundred = JSON.stringify(
      Array.from({ length: 100 }, (_, i) => ({
        id: `redos-n-${i}`,
        question: 'ok',
        outcomeNote: '<a ='.repeat(500),
        lines: [7, 7, 7, 7, 7, 7],
        createdAt: '2026-06-01T00:00:00Z',
      })),
    );
    const r3 = measureMs(() => parseAndValidateJournalImport(pHundred));
    expect(r3.result.ok).toBe(true);
    if (r3.result.ok) {
      expect(r3.result.entries).toHaveLength(100);
    }
    expect(r3.ms).toBeLessThan(100);

    // 4. Oversized question with repeated "<div " (100 KB)
    const pDiv = JSON.stringify([
      {
        id: 'redos-div',
        question: '<div '.repeat(20000),
        lines: [7, 7, 7, 7, 7, 7],
        createdAt: '2026-06-01T00:00:00Z',
      },
    ]);
    const r4 = measureMs(() => parseAndValidateJournalImport(pDiv));
    expect(r4.result.ok).toBe(false);
    expect(r4.ms).toBeLessThan(100);

    // 5. Direct regex O(N) guarantees on 200 KB / 250 KB unclosed tag + whitespace runs
    for (const stress of [
      '<a ='.repeat(50000),
      '<div '.repeat(50000),
      '<' + ' '.repeat(50000) + 'x',
      '<a' + ' '.repeat(50000) + 'x',
    ]) {
      const rStress = measureMs(() => hasUnsafeJournalText(stress));
      expect(rStress.result).toBe(false);
      expect(rStress.ms).toBeLessThan(100);
    }
  });

  it('recovers cleanly from a render-time React.lazy chunk failure on ErrorBoundary reset without hard page reload', async () => {
    class RecoverableErrorBoundary extends Component<
      { children: ReactNode },
      { hasError: boolean }
    > {
      constructor(props: { children: ReactNode }) {
        super(props);
        this.state = { hasError: false };
      }

      static getDerivedStateFromError(): { hasError: boolean } {
        return { hasError: true };
      }

      override render() {
        if (this.state.hasError) {
          return (
            <div role="alert">
              <span>Chunk failed</span>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
              >
                Thử tải lại nhật ký
              </button>
            </div>
          );
        }
        return this.props.children;
      }
    }

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let importAttempts = 0;

    try {
      const actualJournalMod = await vi.importActual<
        typeof import('../src/components/LiuyaoJournalPanel')
      >('../src/components/LiuyaoJournalPanel');

      vi.resetModules();
      vi.doMock('../src/components/LiuyaoJournalPanel', () => {
        importAttempts += 1;
        if (importAttempts === 1) {
          throw new Error('Simulated transient chunk failure');
        }
        return actualJournalMod;
      });

      const { BaziLiuyaoPanel: FreshBaziLiuyaoPanel } = await import(
        '../src/components/BaziLiuyaoPanel'
      );

      const liuyao = makeMockLiuyao();
      const bazi = makeMockBazi();

      render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <RecoverableErrorBoundary>
              <FreshBaziLiuyaoPanel
                bazi={bazi}
                liuyao={liuyao}
                castMode="coin-cast"
                onCastMaiHoa={() => {}}
                onCastThreeCoins={() => {}}
                mode="stacked"
              />
            </RecoverableErrorBoundary>
          </MotionConfig>
        </LazyMotion>,
      );

      // First render hits simulated chunk failure -> caught by ErrorBoundary
      const retryBtn = await screen.findByRole('button', { name: /Thử tải lại nhật ký/i });
      expect(importAttempts).toBe(1);

      // Clicking Recover resets ErrorBoundary and remounts BaziLiuyaoPanel -> fresh lazyJournalComponent retries & succeeds!
      fireEvent.click(retryBtn);

      await waitFor(() => {
        expect(screen.getByText(/Nhật Ký Gieo Quẻ Nghiệm Lý/i)).toBeTruthy();
      });
      expect(importAttempts).toBe(2);
      expect(screen.queryByRole('button', { name: /Thử tải lại nhật ký/i })).toBeNull();
    } finally {
      vi.doUnmock('../src/components/LiuyaoJournalPanel');
      vi.resetModules();
      consoleErrorSpy.mockRestore();
    }
  });
});
