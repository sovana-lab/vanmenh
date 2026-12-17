/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { PalaceReadingDetailV2 } from '../../../shared/contracts/index.js';
import { PalaceDetailContent } from '../src/components/studio/PalaceDetailContent';
import {
  buildPalaceEverydayCues,
  PALACE_STAR_SPECIFIC_CUES,
} from '../src/lib/everydaySymbolism';
import type {
  WebExpertPalaceScore,
  WebPalaceViewModel,
  WebStarViewModel,
  WebZiweiSheetViewModel,
} from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

const MEDICAL_OR_II11_RE =
  /(?:tim mạch|huyết áp|phẫu thuật|dạ dày|gan thận|hô hấp|tiêu hóa|thần kinh|trầm cảm|mất ngủ mãn tính|chẩn đoán|điều trị|II\.11|\b11\.[12]\b)/i;

const CONTAINER_POISONED_MEDICAL_OR_II11_RE =
  /(?:tim mạch|thị lực|sức khỏe mắt|huyết áp|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đột quỵ|tai biến|ung thư|tiểu đường|viêm loét|xương khớp|hô hấp|tiêu hóa|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể|đường huyết|dạ dày|thận thủy|gan thận|gan mật|phòng bệnh sớm|phổi|II\.11|\b11\.[12]\b)/i;

const ROBOTIC_ABSTENTION_RE =
  /bị chặn không áp dụng|các quy tắc đơn thủ\/đồng cung yêu cầu|tạm dừng quy tắc nguồn|chưa nằm trong tập quy tắc nguồn|điều kiện sạch sao cho quy tắc chính tinh bị chặn/i;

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

function makeSyntheticPalace(overrides: Partial<WebPalaceViewModel>): WebPalaceViewModel {
  return {
    branchIndex: 5,
    branchVi: 'Tỵ',
    stemIndex: 9,
    stemVi: 'Quý',
    palaceName: 'Phu Thê',
    isMenh: false,
    isThan: false,
    tuanTrung: false,
    trietLo: false,
    daiHanStartAge: 24,
    daiHanEndAge: 33,
    trangSinhLabel: 'Lâm Quan',
    thaiTueLabel: 'Thiếu Dương',
    bacSyLabel: 'Thanh Long',
    majorStars: [],
    minorStars: [],
    voChinhDieu: false,
    borrowedMajorStars: [],
    tamKhongTypes: [],
    tuLinhPresent: [],
    luuDongTinh: [],
    ...overrides,
  };
}

function buildSyntheticSheet(overridePalace: WebPalaceViewModel): WebZiweiSheetViewModel {
  const base = createMockBundle('saigon-1968').activeSheet;
  const palacesByBranch = base.palacesByBranch.map((p) =>
    p.branchIndex === overridePalace.branchIndex ? overridePalace : p,
  );
  return {
    ...base,
    palacesByBranch,
  };
}

afterEach(() => {
  cleanup();
});

describe('Gen-13 Mission B — Master Astrologer Palace Drawer & Everyday Symbolism', () => {
  it('replaces robotic abstention wall on Phu Thê · Quý Tỵ with natural Master Overview, Compass icon, 0 Sparkles, and collapsed scholarly abstention', () => {
    const phuThePalace = makeSyntheticPalace({
      branchIndex: 5,
      branchVi: 'Tỵ',
      stemIndex: 9,
      stemVi: 'Quý',
      palaceName: 'Phu Thê',
      trietLo: true,
      majorStars: [makeStar('Thiên Tướng', true, 'Đắc')],
      minorStars: [
        makeStar('Hồng Loan', false, null),
        makeStar('Lộc Tồn', false, null),
        makeStar('Văn Khúc', false, 'Đắc'),
        makeStar('Đẩu Quân', false, null),
      ],
    });
    const sheet = buildSyntheticSheet(phuThePalace);
    const roboticReading: PalaceReadingDetailV2 = {
      branchIndex: 5,
      branchVi: 'Tỵ',
      palaceName: 'Phu Thê',
      isFivePalaceSource: false,
      supported: true,
      summaryVi:
        'Cung Phu Thê tại Tỵ đang có Triệt Lộ án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Triệt bị chặn không áp dụng.',
      notes: [],
      abstentionVi:
        'Tạm dừng quy tắc nguồn Tân Biên cho cung Phu Thê: đang có Triệt Lộ án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Triệt bị chặn không áp dụng.',
      vcdNoticeVi: null,
    };

    for (const readingMode of ['plain', 'expert'] as const) {
      const { container } = render(
        <PalaceDetailContent
          palace={phuThePalace}
          sheet={sheet}
          palaceReading={roboticReading}
          readingMode={readingMode}
        />,
      );

      expect(container.querySelectorAll('.lucide-sparkles')).toHaveLength(0);
      expect(container.querySelectorAll('.lucide-compass').length).toBeGreaterThanOrEqual(1);

      const overview = screen.getByTestId('palace-master-overview');
      const overviewText = overview.textContent ?? '';
      expect(overviewText).not.toMatch(ROBOTIC_ABSTENTION_RE);
      expect(overviewText).toContain('Phu Thê');
      expect(overviewText).toContain('Tỵ');
      expect(overviewText).toContain('Thiên Tướng');
      expect(overviewText).toContain('Triệt Lộ');
      expect(overviewText).toMatch(/trước tuổi 30|trung vận/);
      expect(overviewText).toContain('Hồng Loan');
      expect(overviewText).toContain('Lộc Tồn');
      expect(overviewText).toContain('Văn Khúc');
      expect(overviewText).toContain('Đẩu Quân');

      const abstentionDetails = screen.getByTestId('palace-scholarly-abstention') as HTMLDetailsElement;
      expect(abstentionDetails.open).toBe(false);
      expect(abstentionDetails.textContent).toContain('bị chặn không áp dụng');

      cleanup();
    }
  });

  it('handles Vô Chính Diệu + Tuần Trung & Triệt Lộ + Tứ Hóa smoothly across palaces without robotic fallback', () => {
    const dienTrachVcd = makeSyntheticPalace({
      branchIndex: 4,
      branchVi: 'Thìn',
      stemIndex: 8,
      stemVi: 'Nhâm',
      palaceName: 'Điền Trạch',
      voChinhDieu: true,
      tuanTrung: true,
      trietLo: true,
      majorStars: [],
      borrowedMajorStars: [makeStar('Thiên Phủ', true, 'Miếu', 'Hóa Khoa')],
      minorStars: [makeStar('Tả Phụ', false, 'Đắc'), makeStar('Kình Dương', false, 'Hãm')],
    });
    const sheet = buildSyntheticSheet(dienTrachVcd);

    render(
      <PalaceDetailContent
        palace={dienTrachVcd}
        sheet={sheet}
        palaceReading={null}
        readingMode="expert"
      />,
    );

    const overview = screen.getByTestId('palace-master-overview').textContent ?? '';
    expect(overview).toContain('Điền Trạch');
    expect(overview).toContain('Thìn');
    expect(overview).toContain('Vô Chính Diệu');
    expect(overview).toContain('Thiên Phủ');
    expect(overview).toContain('Hóa Khoa');
    expect(overview).toContain('Tuần Trung');
    expect(overview).toContain('Triệt Lộ');
    expect(overview).toContain('Tả Phụ');
    expect(overview).toContain('Kình Dương');
    expect(overview).not.toMatch(ROBOTIC_ABSTENTION_RE);
  });

  it('renders ALL Chính tinh and ALL active minor stars + Vòng Tràng Sinh in tiered order under cat and sat groups without silent dropping', () => {
    const quanLocPalace = makeSyntheticPalace({
      branchIndex: 6,
      branchVi: 'Ngọ',
      stemIndex: 0,
      stemVi: 'Giáp',
      palaceName: 'Quan Lộc',
      majorStars: [
        makeStar('Tử Vi', true, 'Miếu', 'Hóa Quyền'),
        makeStar('Thiên Phủ', true, 'Vượng'),
      ],
      minorStars: [
        makeStar('Hóa Quyền', false, null), // standalone duplicate Tứ Hóa — must be ignored
        makeStar('Lực Sĩ', false, null), // Tier 3 (40) — preserved in Gen-16A
        makeStar('Văn Xương', false, 'Đắc'), // Tier 1 (100)
        makeStar('Thiên Khôi', false, null), // Tier 1 (100)
        makeStar('Lộc Tồn', false, null), // Tier 1 (100)
        makeStar('Kình Dương', false, 'Hãm'), // Tier 1 (100)
        makeStar('Đà La', false, 'Đắc'), // Tier 1 (100)
        makeStar('Thiên Hình', false, 'Đắc'), // Tier 2 (80)
        makeStar('Long Trì', false, null), // Tier 2 (80)
        makeStar('Phượng Các', false, null), // Tier 2 (80)
        makeStar('Đẩu Quân', false, null), // Tier 2 (80) -> 9th minor, preserved in Gen-16A
      ],
    });
    const sheet = buildSyntheticSheet(quanLocPalace);

    const summary = buildPalaceEverydayCues(quanLocPalace);
    expect(summary).not.toBeNull();
    expect(summary!.majorItems).toHaveLength(2);
    // 10 distinct minorStars + 1 trangSinhLabel ('Lâm Quan') = 11 aux items, ZERO dropped
    expect(summary!.catAuxItems.length + summary!.satAuxItems.length).toBe(11);
    expect(summary!.items).toHaveLength(13);
    expect(summary!.items.some((i) => i.starName === 'Hóa Quyền')).toBe(false);
    expect(summary!.items.some((i) => i.starName === 'Lực Sĩ')).toBe(true);
    expect(summary!.items.some((i) => i.starName === 'Đẩu Quân')).toBe(true);
    expect(summary!.trangSinhItem?.starName).toBe('Lâm Quan');
    expect(summary!.items.every((i) => i.cueVi.startsWith('Đóng tại chi Ngọ,'))).toBe(true);
    expect(summary!.comboNoteVi).toContain('Long – Phượng');
    expect(summary!.comboNoteVi).toContain('Kình – Đà');

    render(
      <PalaceDetailContent
        palace={quanLocPalace}
        sheet={sheet}
        readingMode="expert"
      />,
    );

    const symbolism = screen.getByTestId('palace-everyday-symbolism');
    const majorGroup = within(symbolism).getByTestId('palace-cues-major-group');
    const catGroup = within(symbolism).getByTestId('palace-cues-cat-group');
    const satGroup = within(symbolism).getByTestId('palace-cues-sat-group');

    expect(majorGroup.textContent).toContain('Tử Vi');
    expect(majorGroup.textContent).toContain('Thiên Phủ');
    expect(catGroup.textContent).toContain('Văn Xương');
    expect(catGroup.textContent).toContain('Thiên Khôi');
    expect(catGroup.textContent).toContain('Lộc Tồn');
    expect(satGroup.textContent).toContain('Kình Dương');
    expect(satGroup.textContent).toContain('Đà La');
    expect(satGroup.textContent).toContain('Thiên Hình');
  });

  it('covers all spec stars in PALACE_STAR_SPECIFIC_CUES and detects classic star combos cleanly', () => {
    const requiredStars = [
      'Đẩu Quân', 'Hồng Loan', 'Lộc Tồn', 'Văn Xương', 'Văn Khúc',
      'Tả Phụ', 'Hữu Bật', 'Thiên Khôi', 'Thiên Việt', 'Thiên Mã',
      'Long Trì', 'Phượng Các', 'Đào Hoa', 'Thiên Hỷ', 'Cô Thần',
      'Quả Tú', 'Thiên Hình', 'Thiên Riêu', 'Hoa Cái', 'Phá Toái',
      'Tang Môn', 'Bạch Hổ', 'Thiên Khốc', 'Thiên Hư', 'Đại Hao',
      'Tiểu Hao', 'Ân Quang', 'Thiên Quý', 'Tam Thai', 'Bát Tọa',
      'Thiên Đức', 'Nguyệt Đức', 'Kình Dương', 'Đà La', 'Hỏa Tinh',
      'Linh Tinh', 'Địa Không', 'Địa Kiếp', 'Thiên Tướng',
    ];
    for (const star of requiredStars) {
      expect(PALACE_STAR_SPECIFIC_CUES[star], `Missing specific cue map for ${star}`).toBeDefined();
      expect(PALACE_STAR_SPECIFIC_CUES[star]!['Phu Thê']).toBeTruthy();
      expect(PALACE_STAR_SPECIFIC_CUES[star]!['Quan Lộc']).toBeTruthy();
      expect(PALACE_STAR_SPECIFIC_CUES[star]!['Tài Bạch']).toBeTruthy();
      expect(PALACE_STAR_SPECIFIC_CUES[star]!['Mệnh']).toBeTruthy();
    }

    const comboPalace = makeSyntheticPalace({
      palaceName: 'Tài Bạch',
      branchIndex: 8,
      branchVi: 'Thân',
      majorStars: [makeStar('Vũ Khúc', true, 'Miếu', 'Hóa Lộc')],
      minorStars: [
        makeStar('Lộc Tồn', false),
        makeStar('Hồng Loan', false),
        makeStar('Thiên Hỷ', false),
        makeStar('Văn Xương', false),
        makeStar('Văn Khúc', false),
        makeStar('Tả Phụ', false),
        makeStar('Hữu Bật', false),
        makeStar('Thiên Khôi', false),
        makeStar('Thiên Việt', false),
        makeStar('Cô Thần', false),
        makeStar('Quả Tú', false),
        makeStar('Địa Không', false),
        makeStar('Địa Kiếp', false),
      ],
    });
    const comboSummary = buildPalaceEverydayCues(comboPalace)!;
    expect(comboSummary.comboNoteVi).toContain('Song Lộc');
    expect(comboSummary.comboNoteVi).toContain('Hồng Loan + Thiên Hỷ');
    expect(comboSummary.comboNoteVi).toContain('Xương – Khúc');
    expect(comboSummary.comboNoteVi).toContain('Tả – Hữu');
    expect(comboSummary.comboNoteVi).toContain('Khôi – Việt');
    expect(comboSummary.comboNoteVi).toContain('Cô – Quả');
    expect(comboSummary.comboNoteVi).toContain('Không – Kiếp');
  });

  it('renders Classical 2-Axis assessment card (Bậc tổng quan, Nội lực/Áp lực star lists without .vm-badge, separated Nhịp năm pulse, and annual triggers) with zero /100', () => {
    const taiBach = makeSyntheticPalace({
      branchIndex: 10,
      branchVi: 'Tuất',
      stemIndex: 4,
      stemVi: 'Mậu',
      palaceName: 'Tài Bạch',
      majorStars: [makeStar('Vũ Khúc', true, 'Miếu')],
      tuanTrung: true,
    });
    const sheet = buildSyntheticSheet(taiBach);

    const baseScore: WebExpertPalaceScore = {
      branchIndex: 10,
      branchVi: 'Tuất',
      palaceName: 'Tài Bạch',
      score: 78,
      tierVi: 'Thuận Lợi',
      annualYear: 2026,
      annualDelta: 5,
      annualScore: 83,
      isVoChinhDieu: false,
      effectiveMajorStars: ['Vũ Khúc (Miếu)'],
      catStars: ['Lộc Tồn'],
      satStars: [],
      externalSupports: [],
      externalPressures: [],
      tuanTrietFlags: ['Tuần Trung'],
      summaryVi: 'Tài tinh Miếu địa giữ nguồn thu vững.',
      breakdown: {
        majorBase: 72,
        catBonus: 8,
        satPenalty: 0,
        tuanTrietAdj: -2,
        tamPhuongGiapAdj: 0,
        factorsVi: ['Chính tinh +72', 'Cát tinh +8', 'Tuần Trung -2'],
      },
      annualBreakdown: {
        lnSihua: 3,
        dhSihua: 2,
        luuDongTinh: 0,
        hanPalaceHit: 0,
        labelVi: '+5 · Năm 2026 Thuận khí',
        triggersVi: ['L.Hóa Lộc nhập cung', 'ĐH Hóa Khoa tam hợp'],
      },
    };

    const { container, rerender } = render(
      <PalaceDetailContent
        palace={taiBach}
        sheet={sheet}
        palaceScore={baseScore}
        readingMode="expert"
      />,
    );

    expect(screen.getByTestId('palace-classical-2axis-card')).toBeTruthy();
    expect(screen.getByTestId('palace-annual-badge').textContent).toBe('Vượng khí');
    expect(container.textContent).not.toMatch(/\/100/);
    const breakdownEl = screen.getByTestId('palace-score-breakdown');
    expect(breakdownEl.textContent).toContain('Nội lực');
    expect(breakdownEl.textContent).toContain('Vũ Khúc (Miếu), Lộc Tồn');
    expect(breakdownEl.textContent).toContain('Áp lực');
    expect(breakdownEl.textContent).toContain('Tuần Trung');
    expect(breakdownEl.querySelectorAll('.vm-badge')).toHaveLength(0);

    const triggersEl = screen.getByTestId('palace-annual-triggers');
    expect(triggersEl.textContent).toContain('L.Hóa Lộc nhập cung');
    expect(triggersEl.textContent).toContain('ĐH Hóa Khoa tam hợp');
    expect(screen.getByTestId('palace-stage-note').textContent).toContain('Tuần án ngữ');

    // Negative delta without explicit annualBreakdown fallback
    rerender(
      <PalaceDetailContent
        palace={taiBach}
        sheet={sheet}
        palaceScore={{ ...baseScore, annualDelta: -4, annualBreakdown: undefined }}
        readingMode="expert"
      />,
    );
    expect(screen.getByTestId('palace-annual-badge').textContent).toBe('Chậm lại');
    expect(container.textContent).not.toContain('0 (2026)');
    expect(container.textContent).not.toMatch(/\/100/);

    // Zero delta fallback -> calm classical Bình hòa (NEVER raw "0 (2026)")
    rerender(
      <PalaceDetailContent
        palace={taiBach}
        sheet={sheet}
        palaceScore={{ ...baseScore, annualDelta: 0, annualBreakdown: undefined }}
        readingMode="expert"
      />,
    );
    expect(screen.getByTestId('palace-annual-badge').textContent).toBe('Bình hòa');
    expect(container.textContent).not.toContain('0 (2026)');
    expect(container.textContent).not.toMatch(/\/100/);
  });

  it('maintains Gen-11 Tật Ách security symmetry in BOTH plain and expert modes with 0 symbolism block and 0 medical/II.11 words', () => {
    const tatAchPalace = makeSyntheticPalace({
      branchIndex: 7,
      branchVi: 'Mùi',
      stemIndex: 3,
      stemVi: 'Đinh',
      palaceName: 'Tật Ách',
      trietLo: true,
      majorStars: [makeStar('Thái Dương', true, 'Đắc')],
      minorStars: [
        makeStar('Hồng Loan', false),
        makeStar('Đẩu Quân', false),
        makeStar('Kình Dương', false, 'Đắc', 'Hóa Kỵ'),
      ],
    });
    const sheet = buildSyntheticSheet(tatAchPalace);
    const tatAchReading: PalaceReadingDetailV2 = {
      branchIndex: 7,
      branchVi: 'Mùi',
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

    for (const readingMode of ['plain', 'expert'] as const) {
      const { container } = render(
        <PalaceDetailContent
          palace={tatAchPalace}
          sheet={sheet}
          palaceReading={tatAchReading}
          readingMode={readingMode}
        />,
      );

      expect(screen.queryByTestId('palace-everyday-symbolism')).toBeNull();
      expect(container.textContent).not.toContain('Ứng tượng đời thường');

      const overview = screen.getByTestId('palace-master-overview');
      const overviewText = overview.textContent ?? '';
      expect(overviewText).toContain('Tật Ách');
      expect(overviewText).toContain('Mùi');
      expect(overviewText).not.toContain('Ngoài chính tinh');
      expect(overviewText).not.toContain('Hồng Loan');
      expect(overviewText).not.toContain('Đẩu Quân');
      expect(overviewText).not.toMatch(MEDICAL_OR_II11_RE);
      expect(container.textContent).not.toMatch(CONTAINER_POISONED_MEDICAL_OR_II11_RE);

      cleanup();
    }
  });
});
