/** @vitest-environment jsdom */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ChapterDocumentV2 } from '../../../shared/contracts/index.js';
import { PrintFullDossier } from '../src/components/PrintFullDossier';
import { BRANCHES_VI } from '../src/lib/constants';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

interface DeepChapterFixture extends ChapterDocumentV2 {
  readonly sections?: ReadonlyArray<{
    readonly id: string;
    readonly kind: 'core' | 'interactions' | 'timing' | 'guidance';
    readonly headingVi: string;
    readonly bodyVi: string;
    readonly highlightsVi?: readonly string[];
  }>;
  readonly guidanceBulletsVi?: readonly string[];
  readonly readingMinutes?: number;
}

afterEach(cleanup);

function makeExactProfile() {
  return {
    ...createBlankBirthProfile(),
    fullName: 'Nguyễn Kiểm Thử Bản In',
    hasBirthDate: true,
    hasBirthTime: true,
    hourCertaintyMode: 'EXACT_TIME' as const,
    hourOrigin: 'entered' as const,
    year: 1968,
    month: 5,
    day: 15,
    hour: 1,
    minute: 15,
    activeSilo: 'nam-phai' as const,
  };
}

describe('PrintFullDossier deep ReadingDocumentV2 parity & A4 pagination', () => {
  it('renders deep chapter sections, multi-paragraph prose, highlights, guidanceBulletsVi, and readingMinutes with page-break avoidance', () => {
    const base = createMockBundle('saigon-1968');
    const deepChapters: DeepChapterFixture[] = base.readingDocument!.chapters.map((ch, idx) =>
      idx === 0
        ? {
            ...ch,
            readingMinutes: 4,
            sections: [
              {
                id: 'core-palace',
                kind: 'core',
                headingVi: 'Cốt cách Mệnh cung và khí chất chủ đạo',
                bodyVi:
                  'Đoạn phân tích thứ nhất về Tử Vi thủ Mệnh tại Dần.\n\nĐoạn phân tích thứ hai về nhịp làm việc bền bỉ và cách giữ chuẩn mực.',
                highlightsVi: [
                  'Giữ vai trò điều phối rõ ràng thay vì ôm việc vụn vặt.',
                  'Tả Phụ trợ lực giúp tăng sức bền khi phối hợp nhóm.',
                ],
              },
              {
                id: 'timing-window',
                kind: 'timing',
                headingVi: 'Nhịp đại vận và lưu niên trọng tâm',
                bodyVi: 'Một đoạn ngắn về nhịp thời vận không có danh sách điểm nhấn.',
              },
            ],
            guidanceBulletsVi: [
              'Khóa 1 mục tiêu lõi theo quý trước khi mở thêm nhánh mới.',
              'Giữ nguyên tắc rà soát văn bản và mốc giao việc định kỳ.',
              'Dành quỹ thời gian tĩnh cuối tuần để tái tạo sức bền.',
            ],
          }
        : ch,
    );

    const deepBundle: WebFullBundle = {
      ...base,
      readingDocument: {
        ...base.readingDocument!,
        chapters: deepChapters,
      },
    };

    const { container } = render(
      <PrintFullDossier profile={makeExactProfile()} bundle={deepBundle} />,
    );

    const grounded = screen.getByTestId('print-six-chapters-grounded');
    const chapterHeadings = Array.from(grounded.querySelectorAll('article > h3'));
    expect(chapterHeadings).toHaveLength(6);
    expect(chapterHeadings[0]!.className).toContain('break-after-avoid');
    expect(chapterHeadings[0]!.getAttribute('style')).toMatch(/page-break-after:\s*avoid/i);

    const chapterArticle = container.querySelector('#chapter-print-ban-than') as HTMLElement;
    expect(chapterArticle).toBeTruthy();
    expect(chapterArticle.getAttribute('style')).toMatch(/page-break-inside:\s*auto/i);

    const readingTime = screen.getByTestId('print-chapter-reading-time-ban-than');
    expect(readingTime.textContent).toContain('~4 phút');
    expect(readingTime.className).toContain('break-after-avoid');

    const coreSection = screen.getByTestId('print-chapter-subsection-ban-than-core-palace');
    expect(coreSection.className).toContain('break-inside-avoid');
    expect(coreSection.getAttribute('data-section-kind')).toBe('core');
    expect(coreSection.getAttribute('style')).toMatch(/page-break-inside:\s*avoid/i);

    const coreHeading = coreSection.querySelector('h4')!;
    expect(coreHeading.textContent).toBe('Cốt cách Mệnh cung và khí chất chủ đạo');
    expect(coreHeading.className).toContain('break-after-avoid');
    expect(coreHeading.getAttribute('style')).toMatch(/page-break-after:\s*avoid/i);

    const coreParagraphs = Array.from(coreSection.querySelectorAll(':scope > p')).map(
      (p) => p.textContent,
    );
    expect(coreParagraphs).toEqual([
      'Đoạn phân tích thứ nhất về Tử Vi thủ Mệnh tại Dần.',
      'Đoạn phân tích thứ hai về nhịp làm việc bền bỉ và cách giữ chuẩn mực.',
    ]);

    const highlightsList = screen.getByTestId('print-subsection-highlights-ban-than-core-palace');
    expect(highlightsList.className).toContain('break-inside-avoid');
    expect(Array.from(highlightsList.querySelectorAll('li')).map((li) => li.textContent)).toEqual([
      'Giữ vai trò điều phối rõ ràng thay vì ôm việc vụn vặt.',
      'Tả Phụ trợ lực giúp tăng sức bền khi phối hợp nhóm.',
    ]);

    const timingSection = screen.getByTestId('print-chapter-subsection-ban-than-timing-window');
    expect(timingSection.querySelector('ul')).toBeNull();
    expect(timingSection.textContent).toContain(
      'Một đoạn ngắn về nhịp thời vận không có danh sách điểm nhấn.',
    );

    const guidanceBox = screen.getByTestId('print-chapter-guidance-ban-than');
    expect(guidanceBox.className).toContain('break-inside-avoid');
    expect(guidanceBox.getAttribute('style')).toMatch(/page-break-inside:\s*avoid/i);
    expect(guidanceBox.querySelector('h4')?.className).toContain('break-after-avoid');
    expect(Array.from(guidanceBox.querySelectorAll('li')).map((li) => li.textContent)).toEqual([
      'Khóa 1 mục tiêu lõi theo quý trước khi mở thêm nhánh mới.',
      'Giữ nguyên tắc rà soát văn bản và mốc giao việc định kỳ.',
      'Dành quỹ thời gian tĩnh cuối tuần để tái tạo sức bền.',
    ]);
  });

  it('falls back cleanly on legacy chapters without sections, guidanceBulletsVi, or readingMinutes and leaves zero empty elements', () => {
    const base = createMockBundle('saigon-1968');
    const legacyChapters: DeepChapterFixture[] = base.readingDocument!.chapters.map((ch, idx) => {
      const stripped: ChapterDocumentV2 = {
        id: ch.id,
        titleVi: ch.titleVi,
        topic: ch.topic,
        hasTuViRules: ch.hasTuViRules,
        hasBaziCrossCheck: ch.hasBaziCrossCheck,
        leadParagraphVi: ch.leadParagraphVi,
        practicalImplicationVi: ch.practicalImplicationVi,
        culturalScopeNoteVi: ch.culturalScopeNoteVi,
        baziBlock: ch.baziBlock,
        abstentionVi: ch.abstentionVi,
        provenance: ch.provenance,
        packetHash: ch.packetHash,
        wordCount: ch.wordCount,
      };
      if (idx === 1) {
        return {
          ...stripped,
          sections: [],
          guidanceBulletsVi: ['   ', ''],
          readingMinutes: 0,
        };
      }
      return stripped;
    });

    const legacyBundle: WebFullBundle = {
      ...base,
      readingDocument: {
        ...base.readingDocument!,
        chapters: legacyChapters,
      },
    };

    const { container } = render(
      <PrintFullDossier profile={makeExactProfile()} bundle={legacyBundle} />,
    );

    const grounded = screen.getByTestId('print-six-chapters-grounded');
    expect(grounded.querySelectorAll('article > h3')).toHaveLength(6);
    expect(grounded.querySelector('[data-testid^="print-chapter-sections-"]')).toBeNull();
    expect(grounded.querySelector('[data-testid^="print-chapter-guidance-"]')).toBeNull();
    expect(grounded.querySelector('[data-testid^="print-chapter-reading-time-"]')).toBeNull();
    expect(grounded.querySelector('.vm-print-subsection')).toBeNull();

    const chapterLists = Array.from(grounded.querySelectorAll('article ul'));
    expect(chapterLists).toHaveLength(0);
    expect(container.textContent).toContain(legacyChapters[0]!.leadParagraphVi);
    expect(container.textContent).toContain(legacyChapters[0]!.practicalImplicationVi);
  });

  it('preserves strict date_only boundary without fabricating palaces, chapters, or shichen branches', () => {
    const base = createMockBundle('saigon-1968');
    const dateOnlyBundle: WebFullBundle = {
      ...base,
      effectiveShichenBranch: null,
      activeSheet: {
        ...base.activeSheet,
        isInvariantMasked: true,
        palacesByBranch: [],
      },
      readingDocument: {
        ...base.readingDocument!,
        mode: 'date_only',
        chapters: [],
        dateReading: {
          headlineVi: 'Hồ sơ theo ngày sinh (chưa khóa giờ)',
          explanationVi: 'Chỉ trình bày phần suy ra từ ngày – tháng – năm sinh.',
          pillars: [],
          dayOnlyBaziNotesVi: ['Nhật chủ dựa trên trụ ngày đã biết.'],
          hourRectificationHintVi: 'Cần xác nhận giờ sinh để mở đủ 6 chương.',
        },
      },
    };
    const unknownProfile = {
      ...makeExactProfile(),
      hasBirthTime: false,
      hourCertaintyMode: 'UNKNOWN' as const,
    };

    const { container } = render(
      <PrintFullDossier profile={unknownProfile} bundle={dateOnlyBundle} />,
    );

    expect(screen.getByTestId('print-invariant-cover')).toBeTruthy();
    expect(screen.getByTestId('print-invariant-summary')).toBeTruthy();
    expect(screen.queryByTestId('print-six-chapters-grounded')).toBeNull();
    expect(container.querySelector('.laso-grid')).toBeNull();
    expect(container.querySelector('.vm-print-subsection')).toBeNull();
    for (const branch of BRANCHES_VI) {
      expect(screen.getByTestId('print-invariant-cover').textContent).not.toContain(`Giờ ${branch}`);
    }
  });
});
