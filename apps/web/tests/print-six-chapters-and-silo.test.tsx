/** @vitest-environment jsdom */
import { cleanup, render, screen } from '@testing-library/react';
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
let buildReadingDocumentForBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const readingModule = new URL('../../../api/_lib/readingEvidenceBuilder.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  ({ buildReadingDocumentForBundle } = await import(/* @vite-ignore */ readingModule));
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
  const readingDocument = buildReadingDocumentForBundle(result.bundle, undefined, {
    hourCertaintyMode: birthInput.hourCertaintyMode,
    targetYear: birthInput.targetYear,
  });
  return { ...result.bundle, readingDocument } as WebFullBundle;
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
    const chapterHeadings = Array.from(section.querySelectorAll('article > h3')).map(
      (h) => h.textContent,
    );

    expect(chapterHeadings).toHaveLength(6);
    expect(chapterHeadings[0]).toMatch(/^Chương 1 · Bản thân/i);
    expect(chapterHeadings[1]).toMatch(/^Chương 2 · Nghề/i);
    expect(chapterHeadings[2]).toMatch(/^Chương 3 · Tài/i);
    expect(chapterHeadings[3]).toMatch(/^Chương 4 · Tình cảm/i);
    expect(chapterHeadings[4]).toMatch(/^Chương 5 · .*Tật Ách/i);
    expect(chapterHeadings[5]).toMatch(/^Chương 6 · (Vận trình năm|Theo năm)/i);
    expect(container.querySelector('.laso-grid.vm-print-chart-grid')).toBeTruthy();
    expect(section.textContent).toContain('Tử Bình Chân Thuyên');
    const healthArticle = container.querySelector('#chapter-print-tat-ach');
    expect(healthArticle?.textContent).toMatch(/không mang tính y khoa|không dùng để chẩn đoán|không nhận định thể trạng/i);
    expect(healthArticle?.textContent).not.toMatch(/ung thư|kê đơn|uống thuốc/i);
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
      expect(note.textContent).toMatch(/tách biệt hoàn toàn với hệ Nam Phái/i);
      unmount();

      const printRender = render(<PrintFullDossier profile={profile} bundle={bundle} />);
      const printSix = screen.getByTestId('print-six-chapters-grounded');
      const nonNamPhaiHeadings = Array.from(printSix.querySelectorAll('article > h3'));
      expect(nonNamPhaiHeadings).toHaveLength(6);
      expect(printSix.textContent).toMatch(/tách biệt hoàn toàn với hệ Nam Phái/i);
      expect(screen.queryByTestId('print-verified-ban-than-birth-context')).toBeNull();
      expect(printSix.textContent).not.toContain('Cơ sở & Nguồn (1 quy tắc)');
      printRender.unmount();
    }
  });

  it('keeps Nam Phái PlainReadingView free of the non-Nam-Phái silo notice and ships updated OG meta & v0.9.0 SW cache', () => {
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
    expect(swText).toMatch(/const CACHE_NAME = 'vanmenh-shell-v0\.9\.\d+';/);
  });

  it('prints Style A ReadingDocumentV2 Hero, 6 chapters, provenance & single footer (screen↔print parity)', () => {
    const bundle = createMockBundle('saigon-1968');
    const profile = {
      ...createBlankBirthProfile(),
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

    render(<PrintFullDossier profile={profile} bundle={bundle} />);
    const section = screen.getByTestId('print-six-chapters-grounded');
    expect(screen.getByTestId('print-hero-summary').textContent).toContain(
      bundle.readingDocument!.hero.headlineVi,
    );
    expect(section.textContent).toContain('Cơ sở & Nguồn');
    expect(screen.getByTestId('print-methodology-footer').textContent).toContain(
      bundle.readingDocument!.methodologyFooterVi,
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
