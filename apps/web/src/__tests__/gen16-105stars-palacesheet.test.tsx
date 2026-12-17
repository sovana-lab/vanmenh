/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PalaceReadingDetailV2 } from '../../../../shared/contracts/index.js';
import { DualLayerPalaceSheet } from '../components/palace-editorial/DualLayerPalaceSheet';
import { ChartCustomizePopover } from '../components/studio/ChartToolbar';
import {
  buildPalaceEverydayCues,
  PALACE_STAR_SPECIFIC_CUES,
  STAR_EVERYDAY_SYMBOLISM,
} from '../lib/everydaySymbolism';
import { STAR_ELEMENT_MAP } from '../lib/starMetadata';
import type {
  WebPalaceViewModel,
  WebStarViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';
import { createMockBundle } from '../../tests/fixtures/mockBundle';

const NON_MEDICAL_PALACES_11 = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
] as const;

const ALL_12_TRANG_SINH = [
  'Tràng Sinh',
  'Mộc Dục',
  'Quan Đới',
  'Lâm Quan',
  'Đế Vượng',
  'Suy',
  'Bệnh',
  'Tử',
  'Mộ',
  'Tuyệt',
  'Thai',
  'Dưỡng',
] as const;

const STANDALONE_SIHUA = new Set(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']);

const MEDICAL_GUARD_RE =
  /(?:chẩn đoán|điều trị|chữa bệnh|kê đơn|uống thuốc|ung thư|tim mạch|huyết áp|phẫu thuật|dạ dày|gan thận|đột quỵ|II\.11)/i;

function makeStar(
  name: string,
  isMajor: boolean,
  brightness: string | null = null,
  sihuaTransform: WebStarViewModel['sihuaTransform'] = null,
): WebStarViewModel {
  return {
    name,
    isMajor,
    elementVi: 'Thủy',
    brightness,
    sihuaTransform,
    altSiloSihua: null,
    isForked: false,
  };
}

function makePalace(overrides: Partial<WebPalaceViewModel>): WebPalaceViewModel {
  return {
    branchIndex: 2,
    branchVi: 'Dần',
    stemIndex: 4,
    stemVi: 'Mậu',
    palaceName: 'Phụ Mẫu',
    isMenh: false,
    isThan: false,
    tuanTrung: false,
    trietLo: false,
    daiHanStartAge: 14,
    daiHanEndAge: 23,
    trangSinhLabel: 'Tràng Sinh',
    thaiTueLabel: 'Thiếu Âm',
    bacSyLabel: 'Lực Sĩ',
    majorStars: [makeStar('Tham Lang', true, 'Đắc')],
    minorStars: [],
    voChinhDieu: false,
    borrowedMajorStars: [],
    tamKhongTypes: [],
    tuLinhPresent: [],
    luuDongTinh: [],
    ...overrides,
  };
}

function buildSheetWith(
  overridePalace: WebPalaceViewModel,
  silo: WebZiweiSheetViewModel['silo'] = 'nam-phai',
): WebZiweiSheetViewModel {
  const base = createMockBundle('saigon-1968').activeSheet;
  return {
    ...base,
    silo,
    palacesByBranch: base.palacesByBranch.map((p) =>
      p.branchIndex === overridePalace.branchIndex ? overridePalace : p,
    ),
  };
}

function stubDesktopMatchMedia(isDesktop = true) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('min-width') ? isDesktop : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Gen-16A — 105/105 Star Coverage, Vòng Tràng Sinh, Zero-Drop Minor Stars & DualLayerPalaceSheet', () => {
  it('verifies 105/105 placed stars exist in BOTH STAR_EVERYDAY_SYMBOLISM and PALACE_STAR_SPECIFIC_CUES across all 11 non-medical palaces', () => {
    const all105Stars = Object.keys(STAR_ELEMENT_MAP).filter((name) => !STANDALONE_SIHUA.has(name));
    expect(all105Stars).toHaveLength(105);

    const missingSymbolism = all105Stars.filter((star) => !STAR_EVERYDAY_SYMBOLISM[star]);
    const missingSpecific = all105Stars.filter((star) => !PALACE_STAR_SPECIFIC_CUES[star]);
    expect(missingSymbolism).toEqual([]);
    expect(missingSpecific).toEqual([]);

    for (const star of all105Stars) {
      const palaceMap = PALACE_STAR_SPECIFIC_CUES[star]!;
      for (const palaceName of NON_MEDICAL_PALACES_11) {
        const cue = palaceMap[palaceName];
        expect(cue, `Missing specific cue for ${star} in ${palaceName}`).toBeTruthy();
        expect(cue, `Medical claim leaked in ${star} @ ${palaceName}`).not.toMatch(MEDICAL_GUARD_RE);
      }
      expect(palaceMap['Tật Ách']).toBeUndefined();
    }
  });

  it('evaluates all 12 Vòng Tràng Sinh from palace.trangSinhLabel and revives the Mộc Dục + Đà La combo', () => {
    for (const stage of ALL_12_TRANG_SINH) {
      const palace = makePalace({
        palaceName: 'Mệnh',
        branchIndex: 1,
        branchVi: 'Sửu',
        trangSinhLabel: stage,
        majorStars: [makeStar('Thái Dương', true, 'Đắc')],
        minorStars: [makeStar('Đà La', false, 'Đắc')],
      });
      const summary = buildPalaceEverydayCues(palace);
      expect(summary).not.toBeNull();
      expect(summary!.trangSinhItem?.starName).toBe(stage);
      expect(summary!.items.some((i) => i.starName === stage)).toBe(true);

      if (stage === 'Mộc Dục') {
        expect(summary!.comboNoteVi).toContain('Mộc Dục + Đà La');
      }
    }
  });

  it('drops ZERO stars on 9–11 minor-star palaces (Phụ Mẫu with Lưu Hà, Điền Trạch with Tử Phù, Quan Lộc with Tuế Phá & Địa Giải)', () => {
    const phuMau = makePalace({
      palaceName: 'Phụ Mẫu',
      branchIndex: 2,
      branchVi: 'Dần',
      trangSinhLabel: 'Tràng Sinh',
      majorStars: [makeStar('Tham Lang', true, 'Đắc')],
      minorStars: [
        makeStar('Tả Phụ', false),
        makeStar('Hữu Bật', false),
        makeStar('Văn Xương', false),
        makeStar('Văn Khúc', false),
        makeStar('Thiên Khôi', false),
        makeStar('Lộc Tồn', false),
        makeStar('Kình Dương', false),
        makeStar('Đà La', false),
        makeStar('Hồng Loan', false),
        makeStar('Lưu Hà', false), // 10th minor star (Tier 3) — MUST NOT BE DROPPED
      ],
    });
    const pmCues = buildPalaceEverydayCues(phuMau)!;
    const pmNames = new Set(pmCues.items.map((i) => i.starName));
    for (const s of phuMau.minorStars) {
      expect(pmNames.has(s.name), `Phụ Mẫu dropped ${s.name}`).toBe(true);
    }
    expect(pmNames.has('Lưu Hà')).toBe(true);
    expect(pmNames.has('Tràng Sinh')).toBe(true);

    const dienTrach = makePalace({
      palaceName: 'Điền Trạch',
      branchIndex: 4,
      branchVi: 'Thìn',
      trangSinhLabel: 'Thai',
      majorStars: [makeStar('Tử Vi', true, 'Vượng', 'Hóa Khoa'), makeStar('Thiên Tướng', true, 'Vượng')],
      minorStars: [
        makeStar('Hỏa Tinh', false),
        makeStar('Hồng Loan', false),
        makeStar('Kình Dương', false),
        makeStar('Nguyệt Đức', false),
        makeStar('Quan Phủ', false),
        makeStar('Thiên La', false),
        makeStar('Thiên Quan', false),
        makeStar('Địa Kiếp', false),
        makeStar('Tử Phù', false), // 9th minor star (Tier 3) — MUST NOT BE DROPPED
      ],
    });
    const dtCues = buildPalaceEverydayCues(dienTrach)!;
    const dtNames = new Set(dtCues.items.map((i) => i.starName));
    for (const s of dienTrach.minorStars) {
      expect(dtNames.has(s.name), `Điền Trạch dropped ${s.name}`).toBe(true);
    }
    expect(dtNames.has('Tử Phù')).toBe(true);
    expect(dtNames.has('Thai')).toBe(true);

    const quanLoc = makePalace({
      palaceName: 'Quan Lộc',
      branchIndex: 5,
      branchVi: 'Tỵ',
      trangSinhLabel: 'Tuyệt',
      majorStars: [makeStar('Thiên Lương', true, 'Hãm', 'Hóa Quyền')],
      minorStars: [
        makeStar('Văn Xương', false),
        makeStar('Thiên Mã', false),
        makeStar('Thiên Quý', false),
        makeStar('Thiên Riêu', false),
        makeStar('Thiên Hư', false),
        makeStar('Phá Toái', false),
        makeStar('Phục Binh', false),
        makeStar('Thiên Y', false),
        makeStar('Tuế Phá', false), // 9th minor star (Tier 3)
        makeStar('Địa Giải', false), // 10th minor star (Tier 3)
      ],
    });
    const qlCues = buildPalaceEverydayCues(quanLoc)!;
    const qlNames = new Set(qlCues.items.map((i) => i.starName));
    for (const s of quanLoc.minorStars) {
      expect(qlNames.has(s.name), `Quan Lộc dropped ${s.name}`).toBe(true);
    }
    expect(qlNames.has('Tuế Phá')).toBe(true);
    expect(qlNames.has('Địa Giải')).toBe(true);
    expect(qlNames.has('Tuyệt')).toBe(true);
  });

  it('surfaces trangSinhLabel in BOTH Layer 1 & Layer 2 of DualLayerPalaceSheet, renders luuDongTinh strip, and hides both for Bắc Phái Phi Tinh', () => {
    stubDesktopMatchMedia(true);

    const noBoc = makePalace({
      palaceName: 'Nô Bộc',
      branchIndex: 6,
      branchVi: 'Ngọ',
      trangSinhLabel: 'Mộc Dục',
      majorStars: [makeStar('Thất Sát', true, 'Miếu')],
      minorStars: [makeStar('Đà La', false, 'Đắc'), makeStar('Hữu Bật', false)],
      luuDongTinh: ['L.Thái Tuế', 'L.Thiên Mã', 'L.Lộc Tồn'],
    });
    const namPhaiSheet = buildSheetWith(noBoc, 'nam-phai');

    const { rerender } = render(
      <DualLayerPalaceSheet
        palace={noBoc}
        sheet={namPhaiSheet}
        onClose={vi.fn()}
      />,
    );

    // Layer 1 checks
    const layer1Badge = screen.getByTestId('dual-sheet-trang-sinh-badge');
    expect(layer1Badge.textContent).toContain('Mộc Dục');

    const luuDongStrip = screen.getByTestId('dual-sheet-luu-dong-tinh');
    expect(luuDongStrip.textContent).toContain('Sao lưu động năm');
    expect(luuDongStrip.textContent).toContain('L.Thái Tuế');
    expect(luuDongStrip.textContent).toContain('L.Thiên Mã');
    expect(luuDongStrip.textContent).toContain('L.Lộc Tồn');

    const cuesBox = screen.getByTestId('dual-sheet-everyday-cues');
    expect(cuesBox.textContent).toContain('Mộc Dục');
    expect(cuesBox.textContent).toContain('Mộc Dục + Đà La');

    // Expand Layer 2 (hideHeader is true inside DualLayerPalaceSheet!) -> trangSinhLabel STILL visible
    fireEvent.click(screen.getByTestId('palace-scholarly-toggle'));
    const layer2 = screen.getByTestId('palace-scholarly-layer');
    const layer2Badge = within(layer2).getByTestId('palace-detail-trang-sinh-badge');
    expect(layer2Badge.textContent).toContain('Mộc Dục');

    // Bắc Phái Phi Tinh silo MUST hide Vòng Tràng Sinh badge & Sao lưu động strip
    const phiTinhSheet = buildSheetWith(noBoc, 'bac-phai-phi-tinh');
    rerender(
      <DualLayerPalaceSheet
        palace={noBoc}
        sheet={phiTinhSheet}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('dual-sheet-trang-sinh-badge')).toBeNull();
    expect(screen.queryByTestId('dual-sheet-luu-dong-tinh')).toBeNull();
    expect(screen.queryByTestId('palace-detail-trang-sinh-badge')).toBeNull();
  });

  it('strictly preserves Tật Ách non-diagnostic medical guardrail (buildPalaceEverydayCues returns null and DualLayerPalaceSheet shows cultural-only reflection)', () => {
    stubDesktopMatchMedia(true);

    const tatAch = makePalace({
      palaceName: 'Tật Ách',
      branchIndex: 8,
      branchVi: 'Thân',
      trangSinhLabel: 'Bệnh',
      majorStars: [makeStar('Liêm Trinh', true, 'Vượng')],
      minorStars: [
        makeStar('Tả Phụ', false),
        makeStar('Thiên Y', false),
        makeStar('Bệnh Phù', false),
        makeStar('Kình Dương', false, 'Đắc', 'Hóa Kỵ'),
      ],
      luuDongTinh: ['L.Tang Môn', 'L.Bạch Hổ'],
    });
    expect(buildPalaceEverydayCues(tatAch)).toBeNull();

    const tatAchReading: PalaceReadingDetailV2 = {
      branchIndex: 8,
      branchVi: 'Thân',
      palaceName: 'Tật Ách',
      isFivePalaceSource: false,
      supported: true,
      summaryVi: '',
      notes: [],
      abstentionVi: null,
      vcdNoticeVi: null,
      culturalScopeNoteVi:
        'Ghi chú phạm vi văn hóa: Phần Tật Ách chỉ phản ánh thói quen sinh hoạt theo cổ thư, không dùng để chẩn đoán.',
    };

    const sheet = buildSheetWith(tatAch, 'nam-phai');
    render(
      <DualLayerPalaceSheet
        palace={tatAch}
        sheet={sheet}
        palaceReading={tatAchReading}
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('dual-sheet-everyday-cues')).toBeNull();
    expect(screen.queryByTestId('dual-sheet-trang-sinh-badge')).toBeNull();
    expect(screen.queryByTestId('dual-sheet-luu-dong-tinh')).toBeNull();

    const plainLayer = screen.getByTestId('palace-plain-layer');
    expect(plainLayer.textContent).toContain('không thay thế tư vấn chuyên môn');
    expect(plainLayer.textContent).toContain('Ghi chú phạm vi văn hóa');
    expect(plainLayer.textContent).not.toContain('Thiên Y');
    expect(plainLayer.textContent).not.toContain('Bệnh Phù');
  });

  it('pins the Tùy chỉnh scroll-fade scrim flush to bottom-0 with edge-to-edge bleed sealing classes', () => {
    render(
      <ChartCustomizePopover
        activeSilo="nam-phai"
        targetYear={2026}
        consensusMode={true}
        showDualDiff={false}
        showDaiVanScrubber={false}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        zoomPct={100}
        mobileBoardMode="overview"
        includeMobileControls={true}
        triggerTestId="gen16-customize-btn"
        onToggleDaiVanScrubber={vi.fn()}
        onToggleDvMenh={vi.fn()}
        onToggleDvSihua={vi.fn()}
        onToggleLnSihua={vi.fn()}
        onChangeZoomPct={vi.fn()}
        onChangeMobileBoardMode={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('gen16-customize-btn'));
    const popover = screen.getByTestId('mobile-customize-popover');

    // Simulate mobile 360x780 overflow so the scroll-fade cue activates
    Object.defineProperty(popover, 'scrollHeight', { value: 640, configurable: true });
    Object.defineProperty(popover, 'clientHeight', { value: 420, configurable: true });
    Object.defineProperty(popover, 'scrollTop', { value: 0, configurable: true });
    fireEvent.scroll(popover);

    const cue = screen.getByTestId('customize-scroll-cue');
    expect(cue.textContent).toContain('Cuộn thêm');
    expect(cue.className).toContain('vm-customize-scroll-cue');
    expect(cue.className).toContain('sticky');
    expect(cue.className).toContain('bottom-0');
    expect(cue.className).toContain('-mx-4');
    expect(cue.className).toContain('w-[calc(100%+2rem)]');
  });
});
