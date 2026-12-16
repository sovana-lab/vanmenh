/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  buildTanBienBirthContext,
  lookupTanBienNapAm,
} from '../../../shared/tanBienExpandedRules';
import { PrintFullDossier } from '../src/components/PrintFullDossier';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { BRANCHES_VI } from '../src/lib/constants';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

afterEach(cleanup);

function buildWasmBundle(
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh',
  hourCertaintyMode: 'EXACT_TIME' | 'UNKNOWN' = 'EXACT_TIME',
): WebFullBundle {
  const birthInput = {
    id: 'synthetic-print-silo',
    fullName: 'Hồ Sơ Kiểm Thử',
    gender: 'male' as const,
    year: 1995,
    month: 3,
    day: 15,
    hour: hourCertaintyMode === 'EXACT_TIME' ? 12 : 12,
    minute: 0,
    birthLocation: 'Hà Nội',
    currentLocation: '',
    calendarMode: 'VN_UTC7' as const,
    leapMonthPolicy: 'keep' as const,
    lateZiPolicy: 'next-day' as const,
    timeMode: 'civil' as const,
    activeSilo: silo,
    targetYear: 2026,
    hourCertaintyMode,
    birthTimeWindow: 'SANG' as const,
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory: 'engineering_tech' as const,
  };
  const result = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 0, 1),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!result.ok) throw new Error(result.message);
  return result.bundle as WebFullBundle;
}

describe('v1 production surface parity: PrintFullDossier 6-chapter & unknown-hour, non-Nam-Phái silo note, OG & SW', () => {
  it('prints all 6 grounded continuous chapters + BaZi cross-check for exact-hour Nam Phái without medical diagnosis', () => {
    const bundle = buildWasmBundle('nam-phai', 'EXACT_TIME');
    const profile = {
      ...createBlankBirthProfile(),
      fullName: 'Hồ Sơ Kiểm Thử',
      hasBirthDate: true,
      hasBirthTime: true,
      hourCertaintyMode: 'EXACT_TIME' as const,
      hourOrigin: 'entered' as const,
      year: 1995,
      month: 3,
      day: 15,
      hour: 12,
      minute: 0,
      activeSilo: 'nam-phai' as const,
    };

    const { container } = render(<PrintFullDossier profile={profile} bundle={bundle} />);
    const section = screen.getByTestId('print-six-chapters-grounded');
    const chapterHeadings = within(section)
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);

    expect(chapterHeadings).toEqual([
      'Chương 1 · Bản thân',
      'Chương 2 · Nghề',
      'Chương 3 · Tài–Điền',
      'Chương 4 · Tình cảm',
      'Chương 5 · Sức khỏe/Tật Ách',
      'Chương 6 · Theo năm',
    ]);
    expect(container.querySelector('.laso-grid.vm-print-chart-grid')).toBeTruthy();
    expect(section.textContent).toContain('Tử Bình Chân Thuyên');
    const healthArticle = container.querySelector('#chapter-print-suc-khoe');
    expect(healthArticle?.textContent).toContain('không suy diễn bệnh tật hay lời khuyên y tế');
    expect(healthArticle?.textContent).not.toMatch(/chẩn đoán|ung thư|kê đơn|uống thuốc/i);
  });

  it('prints 3-pillar ZBZQ observations & II.16.1/II.22 context for unknown-hour while blocking 12-palace & shichen leaks', () => {
    const bundle = buildWasmBundle('nam-phai', 'UNKNOWN');
    const profile = {
      ...createBlankBirthProfile(),
      fullName: 'Hồ Sơ Thiếu Giờ',
      hasBirthDate: true,
      hasBirthTime: false,
      hourCertaintyMode: 'UNKNOWN' as const,
      year: 1995,
      month: 3,
      day: 15,
      activeSilo: 'nam-phai' as const,
    };

    const { container } = render(<PrintFullDossier profile={profile} bundle={bundle} />);
    expect(container.querySelector('.laso-grid')).toBeNull();
    expect(screen.getByTestId('print-invariant-cover')).toBeTruthy();
    expect(screen.getByTestId('print-day-only-bazi').textContent).toContain('Tử Bình Chân Thuyên');
    expect(screen.getByTestId('print-day-only-tan-bien').textContent).toContain('Tử Vi Đẩu Số Tân Biên');
    expect(container.textContent).toContain('Bát Tự 3 Trụ Theo Ngày');
    expect(container.textContent).not.toContain('3 Trụ Bất Biến');
    for (const branch of BRANCHES_VI) {
      expect(screen.getByTestId('print-invariant-cover').textContent).not.toContain(`Giờ ${branch}`);
    }
  });

  it('shows transparent silo scope note on PlainReadingView for Toàn Thư & Bắc Phái and keeps Tân Biên out of non-Nam-Phái print', () => {
    for (const silo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
      const bundle = buildWasmBundle(silo, 'EXACT_TIME');
      const profile = {
        ...createBlankBirthProfile(),
        hasBirthDate: true,
        hasBirthTime: true,
        hourCertaintyMode: 'EXACT_TIME' as const,
        activeSilo: silo,
      };
      const onOpenBoard = vi.fn();
      const onOpenBaziLiuyao = vi.fn();

      const { unmount } = render(
        <PlainReadingView
          profile={profile}
          bundle={bundle}
          isInvariantBundle={false}
          feedbackChartContext={null}
          onOpenBoard={onOpenBoard}
          onOpenBaziLiuyao={onOpenBaziLiuyao}
          onOpenRectification={vi.fn()}
        />,
      );

      const note = screen.getByTestId('plain-silo-scope-note');
      expect(note.textContent).toContain(bundle.activeSheet.siloLabelVi);
      expect(note.textContent).toContain('không trộn quy tắc chéo');
      unmount();

      const printRender = render(<PrintFullDossier profile={profile} bundle={bundle} />);
      expect(screen.queryByTestId('print-six-chapters-grounded')).toBeNull();
      expect(printRender.container.textContent).not.toContain('Tử Vi Đẩu Số Tân Biên');
      printRender.unmount();
    }
  });

  it('keeps Nam Phái PlainReadingView free of the non-Nam-Phái silo notice and ships updated OG meta & v0.8.0 SW cache', () => {
    const bundle = createMockBundle('saigon-1968');
    const profile = {
      ...createBlankBirthProfile(),
      hasBirthDate: true,
      hasBirthTime: true,
      hourCertaintyMode: 'EXACT_TIME' as const,
      activeSilo: 'nam-phai' as const,
    };

    render(
      <PlainReadingView
        profile={profile}
        bundle={bundle}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('plain-silo-scope-note')).toBeNull();

    const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    expect(indexHtml).toContain('Luận Giải 6 Chương Có Căn Cứ');
    expect(indexHtml).toContain('khi chưa rõ giờ sinh');
    expect(indexHtml).not.toMatch(/Bắt mạch đời người|Bắt mạch 3 năm quá khứ|Sóng vận hạn 12 tháng|Hỏi Chuyên Gia/);

    const swText = readFileSync(resolve(process.cwd(), 'public/sw.js'), 'utf8');
    expect(swText).toContain("const CACHE_NAME = 'vanmenh-shell-v0.8.0';");
  });

  it('prints agent_verified groundedReading claims & sources when present on exact-hour Nam Phái bundle (screen↔print parity)', () => {
    const base = buildWasmBundle('nam-phai', 'EXACT_TIME');
    const verifiedCareer = {
      schemaVersion: '1.0.0' as const,
      topic: 'nghe-nghiep' as const,
      mode: 'agent_verified' as const,
      verified: true,
      retrieverAdapter: 'repo-verified',
      modelAdapter: 'mock-verified',
      packet: {
        schemaVersion: '1.0.0' as const,
        topic: 'nghe-nghiep' as const,
        silo: 'nam-phai' as const,
        hourKnown: true,
        hourCertaintyMode: 'EXACT_TIME' as const,
        palaceEvidence: [],
        matchedRules: [
          {
            ruleId: 'TB-II.8.11',
            section: '8.11',
            palace: 'Quan Lộc',
            term: 'Thiên Tướng',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên · II.8.11',
            conditionVi: 'Thiên Tướng Đắc tại Quan Lộc',
            meaningVi: 'Thiên về vai trò điều phối có chuẩn mực.',
            flipConditionVi: 'Đổi chiều khi gặp Tuần/Triệt hoặc Kình/Kỵ.',
            isBorrowed: false,
            polarity: 'positive' as const,
          },
        ],
        allowedSourceIds: ['TB-II.8.11'],
        allowedStarNames: ['Thiên Tướng'],
        allowedBranchNames: ['Sửu'],
        crossCheck: {
          verdict: 'cung_huong' as const,
          verdictLabelVi: 'Hai hệ cùng hướng',
          baziSourceVi: 'Tử Bình Chân Thuyên · Luận Dụng Thần',
          baziSummaryVi: 'Nguyệt lệnh Chính Quan thành cách.',
          comparisonSummaryVi: 'Cả hai hệ nghiêng về vai trò có trật tự.',
          practicalShiftVi: 'Ưu tiên vị trí có khung trách nhiệm rõ.',
          flipConditionVi: 'Đổi chiều nếu chi tháng bị xung phá.',
        },
        abstentionReasonVi: null,
      },
      draft: {
        claims: [
          {
            claimId: 'c1',
            summaryVi: 'Tóm tắt đã kiểm chứng (Quan Lộc)',
            explanationVi: 'Diễn giải xác minh cho bản in khớp màn hình.',
            citedRuleIds: ['TB-II.8.11'],
            flipConditionVi: 'Đổi chiều khi gặp Tuần/Triệt hoặc Kình/Kỵ.',
          },
        ],
        crossCheckSummaryVi: 'Hai hệ cùng hướng trong bài luận đã kiểm chứng.',
        practicalImplicationVi: 'Ưu tiên công việc có chuẩn mực rõ ràng.',
        supportingExcerptIds: ['ex-1'],
        abstentionVi: null,
      },
      supportingExcerpts: [
        {
          excerptId: 'ex-1',
          sourceId: 'TB-II.8.11',
          sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
          locatorVi: 'II.8.11',
          excerptVi: 'Trích đoạn tham khảo cổ điển.',
        },
      ],
    };

    const bundleWithVerified: WebFullBundle = {
      ...base,
      groundedReadings: {
        ...(base.groundedReadings ?? {}),
        'nghe-nghiep': verifiedCareer as any,
      },
    };
    const profile = {
      ...createBlankBirthProfile(),
      hasBirthDate: true,
      hasBirthTime: true,
      hourCertaintyMode: 'EXACT_TIME' as const,
      hourOrigin: 'entered' as const,
      year: 1995,
      month: 3,
      day: 15,
      hour: 12,
      minute: 0,
      activeSilo: 'nam-phai' as const,
    };

    render(<PrintFullDossier profile={profile} bundle={bundleWithVerified} />);
    const verifiedBlock = screen.getByTestId('print-verified-agent-nghe-nghiep');
    expect(verifiedBlock.textContent).toContain('Tóm tắt đã kiểm chứng (Quan Lộc)');
    expect(verifiedBlock.textContent).toContain('Diễn giải xác minh cho bản in khớp màn hình.');
    expect(verifiedBlock.textContent).toContain('Tử Vi Đẩu Số Tân Biên · II.8.11');
    expect(verifiedBlock.textContent).toContain('Hai hệ cùng hướng trong bài luận đã kiểm chứng.');
    expect(verifiedBlock.textContent).toContain('Tử Bình Chân Thuyên · Luận Dụng Thần');
    expect(screen.getByTestId('print-verified-agent-excerpts-nghe-nghiep').textContent).toContain(
      'Trích đoạn tham khảo cổ điển.',
    );
  });

  it('guards lookupTanBienNapAm against Object.prototype keys and preserves calendar leap month in II.16.1 labels', () => {
    expect(lookupTanBienNapAm('constructor')).toBeUndefined();
    expect(lookupTanBienNapAm('toString')).toBeUndefined();
    expect(lookupTanBienNapAm('__proto__')).toBeUndefined();

    const leapShift = buildTanBienBirthContext({
      napAmVi: 'Sơn Đầu Hỏa',
      lunarMonth: 7,
      calendarLunarMonth: 6,
      isLeapMonth: true,
      lunarYearCanChiVi: 'Ất Hợi',
      silo: 'nam-phai',
    });
    expect(leapShift?.seasonNote?.summaryVi).toContain('tháng 6 nhuận Âm lịch');
    expect(leapShift?.seasonNote?.summaryVi).toContain('tính mùa theo tháng 7');
    expect(leapShift?.seasonNote?.summaryVi).not.toContain('tháng 7 nhuận');
  });
});
