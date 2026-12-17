/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeWestNatal,
  computeWestSynastry,
  computeWestTransits,
  computeWestVedic,
} from '../../../api/_lib/westEngine';
import { HopBanModal } from '../src/components/HopBanModal';
import { PrintFullDossier } from '../src/components/PrintFullDossier';
import { TrachNhatTab } from '../src/components/TrachNhatTab';
import { createBlankBirthProfile, DEMO_PRESETS, type BirthProfileState } from '../src/lib/urlState';
import type {
  WebExpertChapter,
  WebExpertReportViewModel,
  WebFullBundle,
  WebHopBanReport,
  WebProvenanceChip,
  WebTrachNhatDayResult,
  WebTrachNhatReport,
} from '../src/types/viewModels';
import { WestApp } from '../src/west/WestApp';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function makeExactProfile(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    fullName: 'Nguyễn Kiểm Thử Gen12',
    gender: 'male',
    hasBirthDate: true,
    hasBirthTime: true,
    hourCertaintyMode: 'EXACT_TIME',
    hourOrigin: 'entered',
    year: 1968,
    month: 5,
    day: 15,
    hour: 1,
    minute: 15,
    birthLocation: 'Sài Gòn',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    ...overrides,
  };
}

function makeProvenanceChip(overrides: Partial<WebProvenanceChip>): WebProvenanceChip {
  return {
    nodeId: 'GEN12-CHIP',
    domain: 'menh',
    badgeText: 'Nam Phái · Mệnh',
    silo: 'nam-phai',
    stratum: 1,
    polarity: 'TRUNG',
    claimVi: 'Nhận định học thuật trung tính về nhịp sinh hoạt.',
    classicalSource: 'Tử Vi Đẩu Số Tân Biên · II.1.1',
    premisesSummaryVi: 'domain=menh',
    ...overrides,
  };
}

function makeLegacyChapter(
  id: WebExpertChapter['id'],
  number: number,
  titleVi: string,
  citations: WebExpertChapter['layer2Evidence']['classicalCitations'],
): WebExpertChapter {
  return {
    id,
    number,
    shortTitleVi: titleVi,
    titleVi,
    hanSeal: '命',
    palacesLabelVi: 'Cung Mệnh',
    layer1Practical: {
      bottomLineVi: `Tóm tắt ${titleVi}`,
      paragraphsVi: [`Đoạn luận giải an toàn cho chương ${titleVi}.`],
      highlightsVi: ['Điểm nhấn ổn định'],
      doListVi: ['Giữ nhịp chủ động'],
      dontListVi: ['Tránh nóng vội'],
    },
    layer2Evidence: {
      focusPalaces: [],
      matchedPatterns: [],
      classicalCitations: citations,
    },
  };
}

function expectAutoBreakInside(el: HTMLElement | null) {
  expect(el).toBeTruthy();
  const styleAttr = el!.getAttribute('style') ?? '';
  expect(styleAttr).toMatch(/page-break-inside:\s*auto/i);
}

function expectAvoidBreakAfter(el: HTMLElement | null) {
  expect(el).toBeTruthy();
  const styleAttr = el!.getAttribute('style') ?? '';
  expect(styleAttr).toMatch(/page-break-after:\s*avoid/i);
}

function extractBraceBlock(source: string, openBraceIndex: number): string {
  let depth = 0;
  for (let i = openBraceIndex; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(openBraceIndex + 1, i);
      }
    }
  }
  return '';
}

function findCssRuleBlocksForSelector(css: string, selectorToken: string): string[] {
  const blocks: string[] = [];
  const ruleRe = /([^{}@]+)\{([^{}]*)\}/g;
  let match: RegExpExecArray | null;
  while ((match = ruleRe.exec(css)) !== null) {
    const selectors = match[1]!
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (selectors.some((sel) => sel === selectorToken || sel.endsWith(` ${selectorToken}`))) {
      blocks.push(match[2]!);
    }
  }
  return blocks;
}

function makeHopBanReport(): WebHopBanReport {
  return {
    schemaVersion: '1.0.0',
    silo: 'nam-phai',
    targetYear: 2026,
    personA: {
      label: 'Minh Quân',
      gender: 'male',
      lunarYearCanChiVi: 'Giáp Tuất',
      cucNameVi: 'Hỏa lục cục',
      napAmVi: 'Sơn Đầu Hỏa',
      archetypeId: 'TU_PHU_VU_TUONG',
      archetypeLabelVi: 'Tử Phủ Vũ Tướng',
      menhBranchVi: 'Dần',
      menhMajorStars: ['Tử Vi', 'Thiên Phủ'],
      phuTheMajorStars: ['Thất Sát'],
      phucDucMajorStars: ['Vũ Khúc'],
      quanLocMajorStars: ['Liêm Trinh'],
      taiBachMajorStars: ['Vũ Khúc'],
      phuMauMajorStars: ['Thái Dương'],
      tuTucMajorStars: ['Thiên Cơ'],
      dayMasterVi: 'Giáp',
      dayMasterElementVi: 'Mộc',
      dungThanElementVi: 'Thủy',
      hyThanElementVi: 'Mộc',
      activeDaiHanRange: '26–35 tuổi',
      activeDaiHanPalaceName: 'Phúc Đức',
    },
    personB: {
      label: 'Người thứ hai (B)',
      gender: 'female',
      lunarYearCanChiVi: 'Bính Tý',
      cucNameVi: 'Thủy nhị cục',
      napAmVi: 'Giản Hạ Thủy',
      archetypeId: 'CO_NGUYET_DONG_LUONG',
      archetypeLabelVi: 'Cơ Nguyệt Đồng Lương',
      menhBranchVi: 'Mùi',
      menhMajorStars: ['Thiên Cơ', 'Thiên Lương'],
      phuTheMajorStars: ['Thái Dương'],
      phucDucMajorStars: ['Thiên Đồng'],
      quanLocMajorStars: ['Thái Âm'],
      taiBachMajorStars: ['Thiên Đồng'],
      phuMauMajorStars: ['Tử Vi'],
      tuTucMajorStars: ['Thiên Phủ'],
      dayMasterVi: 'Bính',
      dayMasterElementVi: 'Hỏa',
      dungThanElementVi: 'Thủy',
      hyThanElementVi: 'Kim',
      activeDaiHanRange: '22–31 tuổi',
      activeDaiHanPalaceName: 'Phu Thê',
    },
    crossPhiHoaFlights: [
      {
        direction: 'A_TO_B',
        fromPersonLabel: 'Minh Quân',
        toPersonLabel: 'Người thứ hai (B)',
        stemIndex: 0,
        stemVi: 'Giáp',
        transform: 'Hóa Lộc',
        starName: 'Liêm Trinh',
        targetBranchIndex: 6,
        targetBranchVi: 'Ngọ',
        targetPalaceName: 'Phúc Đức',
        impact: 'CAT',
        noteVi: 'Minh Quân phi Hóa Lộc nhập Phúc Đức của B.',
      },
    ],
    honNhan: {
      mode: 'HON_NHAN',
      modeLabelVi: 'Hợp Hôn & Gia Đạo',
      totalScore: 86,
      starRating: 5,
      ratingLabelVi: 'Rất Tương Hợp',
      bondType: 'SONG_LOC',
      bondTypeLabelVi: 'Song Lộc Tương Sinh',
      headlineVi: 'Đánh giá Hôn nhân đạt 86/100 điểm.',
      pillars: [
        {
          id: 'p1',
          titleVi: 'Mệnh – Phúc Đức',
          score: 18,
          maxScore: 20,
          verdictVi: 'Đồng điệu',
          highlightsVi: ['Bổ trợ ổn định'],
          cautionsVi: [],
        },
      ],
      strengthsVi: ['Bổ trợ ổn định'],
      frictionPointsVi: [],
      actionableAdviceVi: ['Duy trì đối thoại định kỳ.'],
      bestTimingHintVi: 'Thuận lợi 2026–2028.',
    },
    hopTac: {
      mode: 'HOP_TAC',
      modeLabelVi: 'Hợp Tác Kinh Doanh',
      totalScore: 79,
      starRating: 4,
      ratingLabelVi: 'Khá Tốt',
      bondType: 'KHOA_LOC',
      bondTypeLabelVi: 'Khoa Lộc Trợ Lực',
      headlineVi: 'Đánh giá Hợp tác đạt 79/100 điểm.',
      pillars: [
        {
          id: 'p2',
          titleVi: 'Quan Lộc – Tài Bạch',
          score: 20,
          maxScore: 25,
          verdictVi: 'Khớp nhịp',
          highlightsVi: ['Phân công rõ vai trò'],
          cautionsVi: [],
        },
      ],
      strengthsVi: ['Phân công rõ vai trò'],
      frictionPointsVi: [],
      actionableAdviceVi: ['Ký kết điều khoản minh bạch.'],
      bestTimingHintVi: 'Thuận vào quý III năm 2026.',
    },
    chaMeConCai: {
      mode: 'CHA_ME_CON_CAI',
      modeLabelVi: 'Cha Mẹ – Con Cái',
      totalScore: 82,
      starRating: 4,
      ratingLabelVi: 'Gắn Kết',
      bondType: 'PHU_TU_UNG',
      bondTypeLabelVi: 'Phụ Mẫu – Tử Tức Ứng Hợp',
      headlineVi: 'Đánh giá Cha mẹ – Con cái đạt 82/100 điểm.',
      pillars: [
        {
          id: 'p3',
          titleVi: 'Phụ Mẫu – Tử Tức',
          score: 21,
          maxScore: 25,
          verdictVi: 'Hòa khí',
          highlightsVi: ['Lắng nghe tôn trọng lẫn nhau'],
          cautionsVi: [],
        },
      ],
      strengthsVi: ['Lắng nghe tôn trọng lẫn nhau'],
      frictionPointsVi: [],
      actionableAdviceVi: ['Ưu tiên lắng nghe trước khi góp ý.'],
      bestTimingHintVi: 'Ổn định xuyên suốt 2026.',
    },
  };
}

function makeTrachNhatDay(date: string, score: number, tierVi: WebTrachNhatDayResult['tierVi']): WebTrachNhatDayResult {
  return {
    date,
    epochDay: 20605,
    jdn: 2461193,
    lunarDate: { year: 2026, month: 4, day: 16, isLeapMonth: false, labelVi: '16/04/2026 ÂL' },
    solarTermVi: 'Tiểu Mãn',
    canChiYear: 'Bính Ngọ',
    canChiMonth: 'Quý Tỵ',
    canChiDay: 'Mậu Thân',
    dayStemIndex: 4,
    dayBranchIndex: 8,
    baziMonthBranchIndex: 5,
    truc12: {
      index: 1,
      id: 'khai',
      nameVi: 'Khai',
      hanZi: '開',
      rating: 'CAT',
      isNguyetPha: false,
      summaryVi: 'Thuận khởi sự và giao dịch.',
    },
    tu28: {
      index: 3,
      nameVi: 'Phòng',
      hanZi: '房',
      fullNameVi: 'Phòng Nhật Thố',
      elementVi: 'Nhật',
      quadrantVi: 'Đông Phương Thanh Long',
      rating: 'CAT',
      summaryVi: 'Cát tú chủ hanh thông.',
    },
    hoangDaoDay: true,
    hoangDaoGodIndex: 0,
    hoangDaoGodVi: 'Thanh Long',
    hoangDaoHours: [
      {
        branchIndex: 0,
        branchVi: 'Tý',
        canChiVi: 'Nhâm Tý',
        timeRange: '23:00–01:00',
        godVi: 'Kim Quỹ',
        isPersonalClash: false,
      },
      {
        branchIndex: 4,
        branchVi: 'Thìn',
        canChiVi: 'Bính Thìn',
        timeRange: '07:00–09:00',
        godVi: 'Ngọc Đường',
        isPersonalClash: true,
      },
    ],
    taboos: [],
    score,
    tierVi,
    clashReasons: ['Lưu ý chọn khung giờ tránh xung'],
    auspiciousReasons: ['Ngày Hoàng Đạo Thanh Long', 'Trực Khai cát lợi'],
  };
}

function makeTrachNhatReport(shaChar = 'a'): WebTrachNhatReport {
  const days: WebTrachNhatDayResult[] = [
    makeTrachNhatDay('2026-06-01', 90, 'Đại Cát'),
    makeTrachNhatDay('2026-06-02', 82, 'Thuận Lợi'),
    makeTrachNhatDay('2026-06-03', 75, 'Thuận Lợi'),
  ];
  return {
    sha256: shaChar.repeat(64),
    basis: 'SOLAR_TERM_MONTH',
    calendarMode: 'VN_HISTORICAL',
    location: 'Thành phố Hà Nội',
    startDate: '2026-06-01',
    endDate: '2026-06-14',
    activity: 'tong-quat',
    personalized: true,
    totalDaysEvaluated: 14,
    personalProfile: {
      natalYearCanChi: 'Mậu Thân',
      natalDayCanChi: 'Giáp Tý',
      dayMasterVi: 'Giáp (Mộc)',
      dungThanElementVi: 'Thủy',
      hyThanElementVi: 'Mộc',
      kyThanElementsVi: ['Kim'],
      menhBranchVi: 'Dần',
    },
    days,
    topDays: days,
  };
}

describe('Gen-12 Regression Suite: Print, Hợp Bàn, WestApp, Trạch Nhật', () => {
  describe('Target 1: PrintFullDossier + print.css', () => {
    it('filters clinical/organ claims and II.11.*/11.1.* from ReadingDocumentV2 provenance while keeping safe rules & disclaimers', () => {
      const base = createMockBundle('saigon-1968');
      const doc = base.readingDocument!;
      const chapters = doc.chapters.map((ch, idx) => {
        if (idx === 0) {
          return {
            ...ch,
            provenance: {
              ...ch.provenance,
              ruleCount: 4,
              rules: [
                {
                  ruleId: 'safe-1',
                  section: 'II.1.1',
                  sourceId: 'TB-II.1.1',
                  sourceLabelVi: 'Tân Biên II.1.1',
                  palace: 'Mệnh',
                  term: 'Tử Vi Hóa Khoa',
                  placementVi: 'Mệnh tại Dần',
                  meaningVi: 'Chủ phong thái tự trọng, giữ uy tín điều phối.',
                  practicalCueVi: 'Giữ chuẩn mực minh bạch.',
                  flipConditionVi: 'Giảm thuận lợi nếu gặp Hóa Kỵ.',
                  direction: 'steady' as const,
                },
                {
                  ruleId: 'clin-1',
                  section: 'II.3.2',
                  sourceId: 'TB-CLIN',
                  sourceLabelVi: 'Tân Biên II.3.2',
                  palace: 'Mệnh',
                  term: 'Cảnh báo tim mạch',
                  placementVi: 'Mệnh tại Dần',
                  meaningVi: 'Dễ gặp vấn đề huyết áp và thị lực suy giảm.',
                  flipConditionVi: 'Không áp dụng.',
                  direction: 'friction' as const,
                },
                {
                  ruleId: 'ii11-1',
                  section: 'II.11',
                  sourceId: 'TB-II.11',
                  sourceLabelVi: 'Tân Biên II.11',
                  palace: 'Tật Ách',
                  term: 'Mục II.11 cổ thư',
                  placementVi: 'Tật Ách tại Dậu',
                  meaningVi: 'Quy tắc trích từ mục II.11.',
                  flipConditionVi: 'Không áp dụng.',
                  direction: 'steady' as const,
                },
                {
                  ruleId: 'sec11-1',
                  section: '11.1.3',
                  sourceId: 'TT-11.1.3',
                  sourceLabelVi: 'Toàn Thư 11.1.3',
                  palace: 'Tật Ách',
                  term: 'Mục 11.1.3',
                  placementVi: 'Tật Ách tại Dậu',
                  meaningVi: 'Luận giải theo 11.1.3.',
                  flipConditionVi: 'Không áp dụng.',
                  direction: 'steady' as const,
                },
              ],
            },
          };
        }
        if (idx === 1) {
          return {
            ...ch,
            provenance: {
              ...ch.provenance,
              rules: [],
              ruleCount: 0,
              baziBasis: {
                sourceId: 'CLIN-BAZI',
                sourceVi: 'Tài liệu chẩn đoán y khoa tim mạch II.11',
                summaryVi: 'Ẩn nguồn y khoa.',
                flipConditionVi: 'Không áp dụng.',
              },
            },
          };
        }
        if (idx === 4) {
          return {
            ...ch,
            culturalScopeNoteVi:
              'Ghi chú phạm vi văn hóa: Mục Tật Ách chỉ ghi nhận nhịp sinh hoạt theo cổ thư, tuyệt đối không dùng để chẩn đoán bệnh hay thay thế tư vấn y khoa.',
            provenance: {
              ...ch.provenance,
              ruleCount: 1,
              rules: [
                {
                  ruleId: 'tat-ii11',
                  section: 'II.11',
                  sourceId: 'TB-II.11-TAT',
                  sourceLabelVi: 'Tân Biên II.11',
                  palace: 'Tật Ách',
                  term: 'Quy tắc II.11 Tật Ách',
                  placementVi: 'Tật Ách tại Dậu',
                  meaningVi: 'Cần phòng ngừa tiểu đường và dạ dày.',
                  flipConditionVi: 'Không áp dụng.',
                  direction: 'friction' as const,
                },
              ],
            },
          };
        }
        return ch;
      });

      const bundle: WebFullBundle = {
        ...base,
        readingDocument: {
          ...doc,
          chapters,
        },
      };

      const { container } = render(<PrintFullDossier profile={makeExactProfile()} bundle={bundle} />);

      const ch1 = container.querySelector('#chapter-print-ban-than')!;
      expect(ch1.textContent).toContain('Cơ sở & Nguồn (1 quy tắc):');
      expect(ch1.textContent).toContain('Tử Vi Hóa Khoa (II.1.1, Tân Biên II.1.1)');
      expect(ch1.textContent).not.toContain('tim mạch');
      expect(ch1.textContent).not.toContain('huyết áp');
      expect(ch1.textContent).not.toContain('II.11');
      expect(ch1.textContent).not.toContain('11.1.');

      const ch2 = container.querySelector('#chapter-print-nghe')!;
      expect(ch2.querySelector('.vm-print-citations')).toBeNull();
      expect(ch2.textContent).not.toContain('Tài liệu chẩn đoán y khoa tim mạch II.11');

      const ch5 = container.querySelector('#chapter-print-tat-ach')!;
      // Required safety disclaimer ("không dùng để chẩn đoán") must stay intact
      expect(ch5.textContent).toContain('không dùng để chẩn đoán bệnh hay thay thế tư vấn y khoa');
      // All rules filtered, baziBasis intact -> "Cơ sở & Nguồn:" without count
      expect(ch5.textContent).toContain('Cơ sở & Nguồn:');
      expect(ch5.textContent).not.toContain('quy tắc):');
      expect(ch5.textContent).toContain('Cùng Thông Bảo Giám');
      expect(ch5.textContent).not.toContain('II.11');
      expect(ch5.textContent).not.toContain('tiểu đường');
      expect(screen.getByTestId('print-methodology-footer').textContent).toContain(
        'không thay thế quyết định cá nhân hay tư vấn y khoa',
      );
      expectAutoBreakInside(screen.getByTestId('print-hero-summary'));
      expectAvoidBreakAfter(screen.getByTestId('print-hero-summary').querySelector('h3'));
    });

    it('filters clinical/II.11 citations in legacy expertReport.chapters and legacy domainSections before slicing, with auto break-inside', () => {
      const base = createMockBundle('saigon-1968');
      const legacyChapters: WebExpertChapter[] = [
        makeLegacyChapter('ban-menh', 1, 'Bản Mệnh', [
          {
            kind: 'classical_axiom',
            sourceVi: 'Tân Biên II.11',
            quoteVi: 'Trích dẫn II.11 bị loại bỏ.',
          },
          {
            kind: 'kb_rule',
            sourceVi: 'Toàn Thư 11.1. Tật Ách',
            quoteVi: 'Trích dẫn 11.1. bị loại bỏ.',
          },
          {
            kind: 'kb_rule',
            sourceVi: 'Tử Vi Đẩu Số Tân Biên',
            quoteVi: 'Có nguy cơ đột quỵ và ung thư.',
          },
          {
            kind: 'classical_axiom',
            sourceVi: 'Tử Vi Đẩu Số Toàn Thư · II.1.1',
            quoteVi: 'Tử Vi miếu địa chủ phong thái vững vàng.',
          },
        ]),
        makeLegacyChapter('su-nghiep', 2, 'Sự Nghiệp', [
          {
            kind: 'kb_rule',
            sourceVi: 'Tân Biên II.11',
            quoteVi: 'Cần theo dõi thị lực và khám mắt.',
          },
        ]),
        makeLegacyChapter('tai-san', 3, 'Tài Sản', []),
        makeLegacyChapter('tinh-duyen', 4, 'Tình Duyên', []),
        makeLegacyChapter('suc-khoe', 5, 'Nhịp Sống', []),
        makeLegacyChapter('van-han', 6, 'Vận Hạn', []),
      ];

      const expertReport: WebExpertReportViewModel = {
        schemaVersion: '1.0.0',
        mode: 'FULL',
        targetYear: 2026,
        nominalAge: 59,
        headline: {
          archetypeTitleVi: 'Tử Vi Tại Dần',
          oneMinuteVerdictVi: 'Ổn định.',
          cucMenhPlainVi: 'Thổ Ngũ Cục',
          activeDaiHanSummaryVi: 'Đại hạn ổn định.',
          tuHuyetAlert: {
            palaceName: 'Thiên Di',
            branchVi: 'Thân',
            branchIndex: 8,
            score: 70,
            riskPercent: 20,
            headlineVi: 'Lưu ý di chuyển',
            plainReasonVi: 'Triệt Lộ tại Thiên Di.',
            remedyVi: 'Giữ tốc độ vừa phải.',
            sourceVi: 'Tân Biên',
          },
        },
        sixAspects: [],
        pastYears: [],
        palaceScores: [],
        monthlyWave: [],
        chapters: legacyChapters,
        daiHanRoadmap: [],
        qaPresets: { topics: [], suggestedQuestions: [] },
      };

      const legacyReportBundle: WebFullBundle = {
        ...base,
        readingDocument: undefined,
        expertReport,
      };

      const firstRender = render(
        <PrintFullDossier profile={makeExactProfile()} bundle={legacyReportBundle} />,
      );

      const legacyArt1 = firstRender.container.querySelector('#chapter-print-ban-menh') as HTMLElement;
      expectAutoBreakInside(legacyArt1);
      expectAvoidBreakAfter(legacyArt1.querySelector('h3'));
      expect(legacyArt1.textContent).toContain('Tử Vi miếu địa chủ phong thái vững vàng.');
      expect(legacyArt1.textContent).not.toContain('II.11');
      expect(legacyArt1.textContent).not.toContain('11.1.');
      expect(legacyArt1.textContent).not.toContain('đột quỵ');
      expect(legacyArt1.textContent).not.toContain('ung thư');

      const legacyArt2 = firstRender.container.querySelector('#chapter-print-su-nghiep') as HTMLElement;
      expectAutoBreakInside(legacyArt2);
      expect(legacyArt2.querySelector('.vm-print-citations')).toBeNull();
      expect(legacyArt2.textContent).not.toContain('thị lực');
      firstRender.unmount();

      // Now verify legacy domainSections fallback (readingDocument undefined, expertReport undefined)
      const domainBundle: WebFullBundle = {
        ...base,
        readingDocument: undefined,
        expertReport: undefined,
        domainSections: [
          {
            id: 'safe-with-filtered-head',
            eyebrowVi: 'CHUYÊN ĐỀ 01',
            titleVi: 'Chuyên đề có mục an toàn',
            leadSummaryVi: 'Tóm tắt an toàn cho chuyên đề 1.',
            conflicts: [],
            items: [
              makeProvenanceChip({
                nodeId: 'CLI-1',
                claimVi: 'Cần theo dõi tim mạch và khám mắt sớm.',
              }),
              makeProvenanceChip({
                nodeId: 'II11-1',
                claimVi: 'Mục II.11 cần loại bỏ trước khi cắt 4 dòng.',
                classicalSource: 'Tân Biên II.11',
              }),
              makeProvenanceChip({
                nodeId: 'TAT-ZW',
                domain: 'tat_ach',
                silo: 'nam-phai',
                claimVi: 'Cung Tật Ách Tử Vi bị chặn.',
              }),
              makeProvenanceChip({ nodeId: 'SAFE-1', claimVi: 'Nhận định an toàn số 1.' }),
              makeProvenanceChip({ nodeId: 'SAFE-2', claimVi: 'Nhận định an toàn số 2.' }),
              makeProvenanceChip({ nodeId: 'SAFE-3', claimVi: 'Nhận định an toàn số 3.' }),
              makeProvenanceChip({ nodeId: 'SAFE-4', claimVi: 'Nhận định an toàn số 4.' }),
            ],
          },
          {
            id: 'fully-restricted-section',
            eyebrowVi: 'CHUYÊN ĐỀ 02',
            titleVi: 'Chuyên đề bị lọc hoàn toàn',
            leadSummaryVi: 'Cảnh báo huyết áp và tiểu đường (II.11).',
            conflicts: [],
            items: [
              makeProvenanceChip({
                nodeId: 'ONLY-CLIN',
                claimVi: 'Chẩn đoán bệnh lý xương khớp 11.1.',
              }),
            ],
          },
          {
            id: 'restricted-lead-safe-item',
            eyebrowVi: 'CHUYÊN ĐỀ 03',
            titleVi: 'Chuyên đề lead bị lọc nhưng item còn',
            leadSummaryVi: 'Đoạn dẫn có đề cập dạ dày và tiêu hóa.',
            conflicts: [],
            items: [
              makeProvenanceChip({
                nodeId: 'SAFE-SURVIVED',
                claimVi: 'Item an toàn vẫn được giữ lại.',
              }),
            ],
          },
        ],
      };

      const secondRender = render(
        <PrintFullDossier profile={makeExactProfile()} bundle={domainBundle} />,
      );

      const safeDomainArticle = secondRender.container.querySelector(
        '#chapter-print-safe-with-filtered-head',
      ) as HTMLElement;
      expectAutoBreakInside(safeDomainArticle);
      expectAvoidBreakAfter(safeDomainArticle.querySelector('h3'));
      expect(safeDomainArticle.textContent).toContain('Tóm tắt an toàn cho chuyên đề 1.');
      expect(safeDomainArticle.textContent).toContain('Nhận định an toàn số 1.');
      expect(safeDomainArticle.textContent).toContain('Nhận định an toàn số 4.');
      expect(safeDomainArticle.textContent).not.toContain('tim mạch');
      expect(safeDomainArticle.textContent).not.toContain('II.11');
      expect(safeDomainArticle.textContent).not.toContain('Cung Tật Ách Tử Vi bị chặn');

      // Fully restricted section article must be skipped completely
      expect(
        secondRender.container.querySelector('#chapter-print-fully-restricted-section'),
      ).toBeNull();

      // Restricted leadSummaryVi must be hidden while surviving safe item renders
      const partialArticle = secondRender.container.querySelector(
        '#chapter-print-restricted-lead-safe-item',
      ) as HTMLElement;
      expectAutoBreakInside(partialArticle);
      expect(partialArticle.textContent).not.toContain('dạ dày');
      expect(partialArticle.textContent).toContain('Item an toàn vẫn được giữ lại.');
    });

    it('omits Lưu Niên from isInvariantOnly header, prefers dateReading.dieuHauNoteVi, sets auto break-inside, and enforces print.css rules', () => {
      const base = createMockBundle('saigon-1968', { invariantIntersection: true });
      const invBundle: WebFullBundle = {
        ...base,
        effectiveShichenBranch: null,
        activeSheet: {
          ...base.activeSheet,
          isInvariantMasked: true,
          palacesByBranch: [],
        },
        bazi: {
          ...base.bazi,
          dieuHauSummaryVi: 'FOUR_PILLAR_DIEU_HAU_SHOULD_NOT_WIN',
        },
        readingDocument: {
          ...base.readingDocument!,
          mode: 'date_only',
          chapters: [],
          dateReading: {
            ...base.readingDocument!.dateReading!,
            dieuHauNoteVi: 'THREE_PILLAR_DIEU_HAU_PREFERRED',
          },
        },
      };
      const invProfile = makeExactProfile({
        hasBirthTime: false,
        hourCertaintyMode: 'UNKNOWN',
        targetYear: 2026,
      });

      const { container } = render(<PrintFullDossier profile={invProfile} bundle={invBundle} />);

      const header = container.querySelector('.vm-print-header')!;
      expect(header.textContent).not.toContain('Lưu Niên 2026');
      expect(header.textContent).not.toContain('Lưu Niên');
      expect(header.textContent).toContain('Mã kiểm chứng');

      const dieuHauSummary = screen.getByTestId('print-bazi-dieu-hau-summary');
      expect(dieuHauSummary.textContent).toContain('THREE_PILLAR_DIEU_HAU_PREFERRED');
      expect(dieuHauSummary.textContent).not.toContain('FOUR_PILLAR_DIEU_HAU_SHOULD_NOT_WIN');

      expectAutoBreakInside(screen.getByTestId('print-invariant-summary'));
      expectAvoidBreakAfter(screen.getByTestId('print-invariant-summary').querySelector('h3'));

      const printCss = readFileSync(resolve(__dirname, '../src/styles/print.css'), 'utf8');
      expect(printCss).not.toMatch(/margin-top:\s*108pt/i);

      const chartGridBlock = findCssRuleBlocksForSelector(printCss, '.vm-print-chart-grid').join('\n');
      expect(chartGridBlock).toMatch(/minmax\(158pt,\s*1fr\)/);
      expect(chartGridBlock).toMatch(/break-inside:\s*avoid/);
      expect(chartGridBlock).toMatch(/page-break-inside:\s*avoid/);

      const palaceBlock = findCssRuleBlocksForSelector(printCss, '.laso-palace').join('\n');
      expect(palaceBlock).toMatch(/min-height:\s*158pt/);

      const legendBlock = findCssRuleBlocksForSelector(printCss, '.vm-print-legend').join('\n');
      expect(legendBlock).toMatch(/break-inside:\s*avoid/);

      const h2Block = findCssRuleBlocksForSelector(printCss, '.vm-print-h2').join('\n');
      expect(h2Block).toMatch(/break-after:\s*avoid/);

      const fontSizes = Array.from(printCss.matchAll(/font-size:\s*([\d.]+)pt/gi)).map((m) =>
        Number(m[1]),
      );
      expect(fontSizes.length).toBeGreaterThan(10);
      for (const sizePt of fontSizes) {
        expect(sizePt).toBeGreaterThanOrEqual(6.5);
      }
    });
  });

  describe('Target 2: HopBanModal', () => {
    it('syncs controlled Partner B <select> with quick-chips including unnamed profile fallback, pre-compute cue, tablist/tabpanel a11y & roving focus, and 360px layout hygiene', async () => {
      const personA = makeExactProfile({ id: 'person-a', fullName: 'Minh Quân' });
      const unnamedPartnerB = makeExactProfile({
        id: 'unnamed-b',
        fullName: '',
        gender: 'female',
        year: 1996,
        month: 4,
        day: 12,
        hour: 8,
        minute: 30,
        birthLocation: 'Huế',
      });
      const namedPartnerB = makeExactProfile({
        id: 'named-b',
        fullName: 'Thu Hà',
        gender: 'female',
        year: 1997,
        month: 10,
        day: 20,
        hour: 14,
        minute: 15,
        birthLocation: 'Đà Nẵng',
      });

      let resolveReport!: (res: Response) => void;
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => {
          return await new Promise<Response>((resolve) => {
            resolveReport = resolve;
          });
        }),
      );

      render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <HopBanModal
              isOpen={true}
              currentProfile={personA}
              savedProfiles={[unnamedPartnerB, namedPartnerB]}
              initialPartnerProfile={null}
              onClose={vi.fn()}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      // 360px modal backdrop and sheet hygiene
      const dialog = screen.getByRole('dialog');
      expect(dialog.className).toContain('p-2');
      expect(dialog.className).toContain('sm:p-4');
      expect(dialog.className).toContain('overflow-hidden');
      const sheet = dialog.querySelector('.vm-modal-sheet') as HTMLElement;
      expect(sheet).toBeTruthy();
      expect(sheet.className).toContain('w-full');
      expect(sheet.className).toContain('max-w-full');
      expect(sheet.className).toContain('overflow-y-auto');

      // Pre-compute preview cue visible before compute
      const precomputeCue = screen.getByTestId('hopban-precompute-cue');
      expect(precomputeCue).toBeTruthy();
      expect(precomputeCue.textContent).toContain('Sẵn sàng đối chiếu song bàn');
      expect(precomputeCue.textContent).not.toMatch(/chưa được xác nhận/i);
      expect(screen.queryByTestId('hopban-report-view')).toBeNull();

      const selectB = screen.getByLabelText(
        'Chọn nhanh hồ sơ đã lưu cho Lá số Người thứ hai (B)',
      ) as HTMLSelectElement;
      const chipUnnamed = screen.getByTestId('hopban-quick-chip-unnamed-b');
      const chipNamed = screen.getByTestId('hopban-quick-chip-named-b');

      expect(selectB.value).toBe('');
      expect(chipUnnamed.getAttribute('aria-pressed')).toBe('false');
      expect(chipNamed.getAttribute('aria-pressed')).toBe('false');

      // Clicking unnamed quick-chip highlights via 'Người thứ hai (B)' fallback and syncs <select>
      fireEvent.click(chipUnnamed);
      expect(chipUnnamed.getAttribute('aria-pressed')).toBe('true');
      expect(chipNamed.getAttribute('aria-pressed')).toBe('false');
      expect(selectB.value).toBe('unnamed-b');
      expect((document.getElementById('hopban-b-name') as HTMLInputElement).value).toBe(
        'Người thứ hai (B)',
      );

      // Changing <select> to named profile highlights named quick-chip
      fireEvent.change(selectB, { target: { value: 'named-b' } });
      expect(selectB.value).toBe('named-b');
      expect(chipNamed.getAttribute('aria-pressed')).toBe('true');
      expect(chipUnnamed.getAttribute('aria-pressed')).toBe('false');

      // Changing <select> back to unnamed profile highlights unnamed quick-chip again
      fireEvent.change(selectB, { target: { value: 'unnamed-b' } });
      expect(selectB.value).toBe('unnamed-b');
      expect(chipUnnamed.getAttribute('aria-pressed')).toBe('true');
      expect(chipNamed.getAttribute('aria-pressed')).toBe('false');

      // Submit analyze -> pre-compute cue disappears, loading cue shows while pending, then report loads
      fireEvent.click(screen.getByTestId('run-hopban-btn'));
      expect(screen.queryByTestId('hopban-precompute-cue')).toBeNull();
      const loadingCue = screen.getByTestId('hopban-loading-cue');
      expect(loadingCue.getAttribute('aria-live')).toBe('polite');

      resolveReport(
        new Response(JSON.stringify(makeHopBanReport()), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      await screen.findByTestId('hopban-report-view');
      expect(screen.queryByTestId('hopban-precompute-cue')).toBeNull();
      expect(screen.queryByTestId('hopban-loading-cue')).toBeNull();

      // Mode tabs wire id, aria-controls="hopban-mode-tabpanel", matching tabpanel id & aria-labelledby, and roving ArrowRight/ArrowLeft
      const tablist = screen.getByRole('tablist', { name: 'Chọn góc nhìn Hợp bàn' });
      const tabs = within(tablist).getAllByRole('tab');
      expect(tabs).toHaveLength(3);
      for (const tab of tabs) {
        expect(tab.id).toMatch(/^hopban-tab-/);
        expect(tab.getAttribute('aria-controls')).toBe('hopban-mode-tabpanel');
      }

      const panel = screen.getByRole('tabpanel');
      expect(panel.id).toBe('hopban-mode-tabpanel');
      expect(panel.getAttribute('aria-labelledby')).toBe('hopban-tab-HON_NHAN');
      expect(tabs[0]!.id).toBe('hopban-tab-HON_NHAN');

      tabs[0]!.focus();
      fireEvent.keyDown(tabs[0]!, { key: 'ArrowRight' });
      expect(tabs[1]!.getAttribute('aria-selected')).toBe('true');
      expect(document.activeElement).toBe(tabs[1]);
      expect(panel.getAttribute('aria-labelledby')).toBe('hopban-tab-HOP_TAC');
      expect(panel.textContent).toContain('Đánh giá Hợp tác đạt 79/100 điểm.');

      fireEvent.keyDown(tabs[1]!, { key: 'ArrowRight' });
      expect(tabs[2]!.getAttribute('aria-selected')).toBe('true');
      expect(document.activeElement).toBe(tabs[2]);
      expect(panel.getAttribute('aria-labelledby')).toBe('hopban-tab-CHA_ME_CON_CAI');

      fireEvent.keyDown(tabs[2]!, { key: 'ArrowLeft' });
      expect(tabs[1]!.getAttribute('aria-selected')).toBe('true');
      expect(document.activeElement).toBe(tabs[1]);
      expect(panel.getAttribute('aria-labelledby')).toBe('hopban-tab-HOP_TAC');
    });
  });

  describe('Target 3: WestApp + west.css', () => {
    it('removes --west-ink-primary, enforces 44px touch targets & <640px compact header in west.css', () => {
      const westTsx = readFileSync(resolve(__dirname, '../src/west/WestApp.tsx'), 'utf8');
      const westCss = readFileSync(resolve(__dirname, '../src/west/west.css'), 'utf8');

      expect(westTsx).not.toContain('--west-ink-primary');
      expect(westCss).not.toContain('--west-ink-primary');

      for (const selector of [
        '.west-chip',
        '.west-world-link',
        '.west-btn',
        '.west-tab',
        '.west-input',
      ]) {
        const blocks = findCssRuleBlocksForSelector(westCss, selector);
        expect(blocks.some((b) => /min-height:\s*44px/.test(b))).toBe(true);
      }

      const compactHeaderIdx = westCss.indexOf('@media (max-width: 639px)');
      expect(compactHeaderIdx).toBeGreaterThan(-1);
      const compactMediaBlock = extractBraceBlock(
        westCss,
        westCss.indexOf('{', compactHeaderIdx),
      );
      expect(compactMediaBlock).toContain('.west-header-inner');
      expect(compactMediaBlock).toContain('.west-brand-sub');
      expect(compactMediaBlock).toContain('.west-brand-title');
    });

    it('supports ArrowRight/ArrowLeft roving focus + tabpanel wiring on both tablists, Enter/Space planet rows, stable Vedic targetUtcIso, Vedic footer engine, and loading/empty cues', async () => {
      const vedicRequests: Array<{ ayanamsa?: string; targetUtcIso?: string }> = [];
      let resolveFirstNatal!: (res: Response) => void;
      let natalCallCount = 0;

      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          const body = JSON.parse(String(init?.body ?? '{}'));
          if (url === '/api/west/natal') {
            natalCallCount += 1;
            if (natalCallCount === 1) {
              return await new Promise<Response>((resolve) => {
                resolveFirstNatal = resolve;
              });
            }
            return new Response(JSON.stringify(computeWestNatal(body)), { status: 200 });
          }
          if (url === '/api/west/transits') {
            return new Response(JSON.stringify(computeWestTransits(body)), { status: 200 });
          }
          if (url === '/api/west/synastry') {
            return new Response(JSON.stringify(computeWestSynastry(body)), { status: 200 });
          }
          if (url === '/api/west/vedic') {
            vedicRequests.push(body as { ayanamsa?: string; targetUtcIso?: string });
            const vedicPayload = {
              ...computeWestVedic(body),
              engine: 'sovana-jyotish/0.7.0',
            };
            return new Response(JSON.stringify(vedicPayload), { status: 200 });
          }
          return new Response('{}', { status: 200 });
        }),
      );

      render(<WestApp onSwitchToEast={vi.fn()} />);

      // Initial loading state renders cleanly before first natal response
      const chartState = await screen.findByTestId('west-chart-state');
      await waitFor(() => {
        expect(chartState.getAttribute('aria-busy')).toBe('true');
      });

      resolveFirstNatal(
        new Response(
          JSON.stringify({
            ...computeWestNatal({
              name: 'London Observatory Reference',
              date: '1990-06-15',
              time: '14:30',
              tzOffsetMinutes: 0,
              latitudeDeg: 51.5074,
              longitudeDeg: -0.1278,
              houseSystem: 'placidus',
              zodiac: 'tropical',
              profectionYear: 2026,
            }),
            aspects: [],
          }),
          { status: 200 },
        ),
      );

      await screen.findByTestId('west-natal-wheel-svg', {}, { timeout: 5000 });
      expect(screen.getByTestId('west-footer-engine').textContent).toContain('sovana-west');

      // Natal table tablist roving focus & aria-controls/tabpanel
      const natalTablist = screen.getByRole('tablist', { name: 'Natal analysis panels' });
      const natalTabs = within(natalTablist).getAllByRole('tab');
      expect(natalTabs).toHaveLength(5);
      for (const t of natalTabs) {
        expect(t.getAttribute('aria-controls')).toBe('west-natal-tabpanel');
      }
      const natalPanel = document.getElementById('west-natal-tabpanel') as HTMLElement;
      expect(natalPanel).toBeTruthy();
      expect(natalPanel.getAttribute('role')).toBe('tabpanel');
      expect(natalPanel.getAttribute('aria-labelledby')).toBe('west-natal-tab-planets');

      // Planet table rows have tabIndex={0} and toggle on Enter & Space
      const planetsTable = screen.getByTestId('west-planets-table');
      const firstRow = planetsTable.querySelector('tbody tr') as HTMLTableRowElement;
      expect(firstRow).toBeTruthy();
      expect(firstRow.tabIndex).toBe(0);
      expect(firstRow.hasAttribute('aria-selected')).toBe(false);

      fireEvent.keyDown(firstRow, { key: 'Enter' });
      expect(firstRow.getAttribute('data-selected')).toBe('true');
      expect(screen.getByRole('button', { name: /Clear .* filter/i })).toBeTruthy();

      fireEvent.keyDown(firstRow, { key: ' ' });
      expect(firstRow.getAttribute('data-selected')).toBe('false');
      expect(screen.queryByRole('button', { name: /Clear .* filter/i })).toBeNull();

      // Roving focus across Natal tabs to Aspects -> empty aspects cue renders
      natalTabs[0]!.focus();
      fireEvent.keyDown(natalTabs[0]!, { key: 'ArrowRight' });
      expect(document.activeElement).toBe(natalTabs[1]);
      expect(natalPanel.getAttribute('aria-labelledby')).toBe('west-natal-tab-houses');

      fireEvent.keyDown(natalTabs[1]!, { key: 'ArrowRight' });
      expect(document.activeElement).toBe(natalTabs[2]);
      expect(natalPanel.getAttribute('aria-labelledby')).toBe('west-natal-tab-aspects');
      expect(screen.getByTestId('west-aspects-empty')).toBeTruthy();

      fireEvent.keyDown(natalTabs[2]!, { key: 'ArrowLeft' });
      expect(document.activeElement).toBe(natalTabs[1]);
      expect(natalPanel.getAttribute('aria-labelledby')).toBe('west-natal-tab-houses');

      // Mode tablist roving focus & aria-controls/tabpanel
      const modeTablist = screen.getByRole('tablist', { name: 'Western astrology modes' });
      const modeTabs = within(modeTablist).getAllByRole('tab');
      expect(modeTabs).toHaveLength(4);
      for (const t of modeTabs) {
        expect(t.getAttribute('aria-controls')).toBe('west-mode-tabpanel');
      }
      const modePanel = document.getElementById('west-mode-tabpanel') as HTMLElement;
      expect(modePanel).toBeTruthy();
      expect(modePanel.getAttribute('role')).toBe('tabpanel');
      expect(modePanel.getAttribute('aria-labelledby')).toBe('west-mode-tab-natal');

      modeTabs[0]!.focus();
      fireEvent.keyDown(modeTabs[0]!, { key: 'ArrowRight' });
      expect(document.activeElement).toBe(modeTabs[1]);
      expect(modePanel.getAttribute('aria-labelledby')).toBe('west-mode-tab-transits');
      await screen.findByTestId('west-transits-panel', {}, { timeout: 5000 });

      fireEvent.keyDown(modeTabs[1]!, { key: 'ArrowLeft' });
      expect(document.activeElement).toBe(modeTabs[0]);
      expect(modePanel.getAttribute('aria-labelledby')).toBe('west-mode-tab-natal');

      // Wrapping ArrowLeft from Natal -> Vedic
      fireEvent.keyDown(modeTabs[0]!, { key: 'ArrowLeft' });
      expect(document.activeElement).toBe(modeTabs[3]);
      expect(modePanel.getAttribute('aria-labelledby')).toBe('west-mode-tab-vedic');

      await waitFor(() => {
        expect(vedicRequests.length).toBeGreaterThanOrEqual(1);
        expect(screen.getByTestId('west-vedic-panel').textContent).toContain('Active Vimshottari Dasha');
      });

      // Footer shows Vedic engine in Vedic mode
      expect(screen.getByTestId('west-footer-engine').textContent).toBe('sovana-jyotish/0.7.0');

      const initialVedicTimestamp = vedicRequests[0]!.targetUtcIso;
      expect(initialVedicTimestamp).toBeTruthy();

      // Ayanamsa change keeps targetUtcIso stable
      await new Promise((r) => setTimeout(r, 15));
      const countBeforeAyanamsa = vedicRequests.length;
      fireEvent.change(screen.getByTestId('west-vedic-ayanamsa'), {
        target: { value: 'sidereal_raman' },
      });

      await waitFor(() => {
        expect(vedicRequests.length).toBeGreaterThan(countBeforeAyanamsa);
      });
      const afterAyanamsaReq = vedicRequests[vedicRequests.length - 1]!;
      expect(afterAyanamsaReq.ayanamsa).toBe('sidereal_raman');
      expect(afterAyanamsaReq.targetUtcIso).toBe(initialVedicTimestamp);

      // Explicit Recalculate Chart click updates targetUtcIso
      await new Promise((r) => setTimeout(r, 15));
      const countBeforeRecalc = vedicRequests.length;
      fireEvent.click(screen.getByTestId('west-recompute-btn'));

      await waitFor(() => {
        expect(vedicRequests.length).toBeGreaterThan(countBeforeRecalc);
      });
      const afterRecalcReq = vedicRequests[vedicRequests.length - 1]!;
      expect(afterRecalcReq.targetUtcIso).not.toBe(initialVedicTimestamp);
    });

    it('renders Vedic loading/empty-state cues cleanly and falls back footer engine to sovana-jyotish/v1 when omitted', async () => {
      let rejectVedic!: (err: Error) => void;
      let vedicCallCount = 0;

      vi.stubGlobal(
        'fetch',
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          const body = JSON.parse(String(init?.body ?? '{}'));
          if (url === '/api/west/natal') {
            return new Response(JSON.stringify(computeWestNatal(body)), { status: 200 });
          }
          if (url === '/api/west/vedic') {
            vedicCallCount += 1;
            if (vedicCallCount === 1) {
              return await new Promise<Response>((_resolve, reject) => {
                rejectVedic = reject;
              });
            }
            return new Response(JSON.stringify(computeWestVedic(body)), { status: 200 });
          }
          return new Response('{}', { status: 200 });
        }),
      );

      render(<WestApp onSwitchToEast={vi.fn()} />);
      await screen.findByTestId('west-natal-wheel-svg', {}, { timeout: 5000 });

      fireEvent.click(screen.getByTestId('west-mode-vedic'));
      const vedicLoadingState = await screen.findByTestId('west-vedic-state');
      await waitFor(() => {
        expect(vedicLoadingState.getAttribute('aria-busy')).toBe('true');
      });
      expect(screen.getByTestId('west-footer-engine').textContent).toBe('sovana-jyotish/v1');

      rejectVedic(new Error('Simulated Jyotish failure'));
      await screen.findByTestId('west-error-banner');
      expect(screen.getByTestId('west-vedic-state').getAttribute('aria-busy')).toBe('false');
      expect(screen.getByTestId('west-vedic-state').textContent).toContain(
        'Sidereal Jyotish chart not yet computed',
      );

      fireEvent.click(screen.getByTestId('west-recompute-btn'));
      await waitFor(() => {
        expect(screen.getByTestId('west-vedic-panel').textContent).toContain('Active Vimshottari Dasha');
      });
      expect(screen.getByTestId('west-footer-engine').textContent).toBe('sovana-jyotish/v1');
    });
  });

  describe('Target 4: TrachNhatTab', () => {
    it('enforces mobile CTA/flex-wrap/span-summary/section-root invariants and aria-busy stale-opacity during re-fetch', async () => {
      let callCount = 0;
      let resolveSecondFetch!: (res: Response) => void;
      const fetchMock = vi.fn().mockImplementation(async () => {
        callCount += 1;
        if (callCount === 1) {
          return new Response(JSON.stringify(makeTrachNhatReport('a')), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return await new Promise<Response>((resolve) => {
          resolveSecondFetch = resolve;
        });
      });
      vi.stubGlobal('fetch', fetchMock);

      const { container } = render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);

      await waitFor(() => {
        expect(screen.getByTestId('trach-nhat-day-2026-06-01')).toBeTruthy();
      });

      // Root wrapper is <section> with accessible name and NO role="tabpanel" anywhere
      const rootEl = container.firstElementChild as HTMLElement;
      expect(rootEl.tagName).toBe('SECTION');
      expect(screen.getByRole('region', { name: 'Chọn Ngày Tốt Theo Bản Mệnh' })).toBe(rootEl);
      expect(container.querySelector('[role="tabpanel"]')).toBeNull();
      expect(container.innerHTML).not.toContain('tabpanel');

      // Submit CTA has w-full md:w-auto and NO inline style="width: auto"
      const submitBtn = container.querySelector('button[type="submit"].vm-tn-submit-btn') as HTMLButtonElement;
      expect(submitBtn).toBeTruthy();
      expect(submitBtn.className).toContain('w-full');
      expect(submitBtn.className).toContain('md:w-auto');
      expect(submitBtn.style.width).toBe('');
      expect(submitBtn.getAttribute('style') ?? '').not.toMatch(/width:\s*auto/i);

      // Day-span summary is inline-flex and NOT hidden
      const spanSummary = screen.getByTestId('trach-nhat-span-summary');
      const spanTokens = spanSummary.className.split(/\s+/);
      expect(spanTokens).toContain('inline-flex');
      expect(spanTokens).not.toContain('hidden');

      // Score/hour headers include flex-wrap
      for (const selector of [
        '.vm-tn-score-col',
        '.vm-tn-hours-label',
        '.vm-tn-hour-top',
        '.vm-tn-top-card-head',
      ]) {
        const nodes = Array.from(container.querySelectorAll(selector));
        expect(nodes.length).toBeGreaterThan(0);
        for (const node of nodes) {
          expect(node.className.split(/\s+/)).toContain('flex-wrap');
        }
      }

      // Before re-fetch: aria-busy="false" and opacity-100
      const daysList = screen.getByTestId('trach-nhat-days-list');
      const topSection = screen.getByTestId('trach-nhat-top-section');
      expect(daysList.getAttribute('aria-busy')).toBe('false');
      expect(daysList.className).toContain('opacity-100');

      // Trigger re-fetch -> previous results remain mounted while aria-busy="true" & stale opacity active
      fireEvent.click(screen.getByRole('button', { name: 'Khai trương' }));
      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledTimes(2);
      });

      expect(screen.getByTestId('trach-nhat-day-2026-06-01')).toBeTruthy();
      expect(daysList.getAttribute('aria-busy')).toBe('true');
      expect(daysList.className).toContain('opacity-60');
      expect(topSection.getAttribute('aria-busy')).toBe('true');
      expect(topSection.className).toContain('opacity-65');

      resolveSecondFetch(
        new Response(JSON.stringify(makeTrachNhatReport('b')), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      await waitFor(() => {
        expect(daysList.getAttribute('aria-busy')).toBe('false');
      });
      expect(daysList.className).toContain('opacity-100');
      expect(topSection.getAttribute('aria-busy')).toBe('false');
      expect(topSection.className).toContain('opacity-100');
      expect(screen.getByTestId('trach-nhat-digest').textContent).toContain('bbbbbbbbbbbbbbbb');
    });
  });
});
