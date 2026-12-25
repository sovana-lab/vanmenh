/** @vitest-environment jsdom */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';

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

function chart(year: number, month: number, day: number, hour: number): WebFullBundle {
  const birthInput = { id: 'synthetic', fullName: '', gender: 'male' as const, year, month, day, hour, minute: 0,
    birthLocation: 'Hà Nội', currentLocation: '', calendarMode: 'VN_UTC7' as const, leapMonthPolicy: 'keep' as const,
    lateZiPolicy: 'next-day' as const, timeMode: 'civil' as const, activeSilo: 'nam-phai' as const, targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME' as const, birthTimeWindow: 'SANG' as const, hospitalVerifiedHour: true,
    lockedShichenBranch: null, careerCategory: 'engineering_tech' as const };
  const result = computeServerChartBundle({ birthInput, customCoinLines: null, inquiryNowMs: Date.UTC(2026, 0, 1), rectAnswers: [], rectStatus: null });
  if (!result.ok) throw new Error(result.message);
  const readingDocument = buildReadingDocumentForBundle(result.bundle, undefined, {
    hourCertaintyMode: birthInput.hourCertaintyMode,
    targetYear: birthInput.targetYear,
  });
  return { ...result.bundle, readingDocument } as WebFullBundle;
}

function show(bundle: WebFullBundle) {
  render(createElement(PlainReadingView, {
    profile: { ...createBlankBirthProfile(), hasBirthDate: true, hasBirthTime: true },
    bundle, isInvariantBundle: false, feedbackChartContext: null,
    onOpenBoard: vi.fn(), onOpenBaziLiuyao: vi.fn(), onOpenRectification: vi.fn(),
  }));
}

describe('continuous Style A six-chapter reading from synthetic WASM charts', () => {
  afterEach(cleanup);

  it('renders Style A Hero + 6 ordered chapters + exact 6 provenance drawers + cultural-only Tật Ách from WASM bundle', () => {
    const bundle = chart(1995, 3, 15, 12);
    expect(bundle.readingDocument?.mode).toBe('full_6_chapters');
    const { container } = render(
      createElement(PlainReadingView, {
        profile: { ...createBlankBirthProfile(), hasBirthDate: true, hasBirthTime: true },
        bundle,
        isInvariantBundle: false,
        feedbackChartContext: null,
        onOpenBoard: vi.fn(),
        onOpenBaziLiuyao: vi.fn(),
        onOpenRectification: vi.fn(),
      }),
    );

    expect(screen.getByTestId('plain-hero-verdict')).toBeTruthy();
    expect(screen.getByTestId('plain-chapter-nav')).toBeTruthy();
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);
    expect(screen.getAllByTestId(/^continuous-chapter-/).map((el) => el.getAttribute('data-testid'))).toEqual([
      'continuous-chapter-ban-than',
      'continuous-chapter-nghe',
      'continuous-chapter-tai-dien',
      'continuous-chapter-tinh-cam',
      'continuous-chapter-tat-ach',
      'continuous-chapter-theo-nam',
    ]);
    // Style A progressive disclosure: exact 1 closed <details> per chapter
    const drawers = Array.from(container.querySelectorAll('[data-testid^="chapter-provenance-"]'));
    expect(drawers).toHaveLength(6);
    for (const d of drawers) {
      expect((d as HTMLDetailsElement).open).toBe(false);
    }
    expect(screen.queryByText('Đọc theo chủ đề')).toBeNull();

    // Grounded provenance rules from 1995-03-15 12:00 (6.1.10 Cự Môn, 8.12 y dược, 12.24 phương xa)
    const banThan = screen.getByTestId('continuous-chapter-ban-than');
    expect(within(banThan).getByTestId('chapter-provenance-ban-than').textContent).toContain('Cự Môn');
    expect(within(banThan).getByTestId('chapter-provenance-ban-than').textContent).toContain('6.1.10');
    expect(within(banThan).getByTestId('ban-than-tan-bien-birth-context')).toBeTruthy();

    const career = screen.getByTestId('continuous-chapter-nghe');
    expect(career.textContent).toContain('Tân Biên');
    expect(career.textContent).toContain('Bát Tự');

    const wealth = screen.getByTestId('continuous-chapter-tai-dien');
    expect(within(wealth).getByTestId('chapter-provenance-tai-dien').textContent).toContain('12.24');

    const health = screen.getByTestId('continuous-chapter-tat-ach');
    const healthPalace = bundle.activeSheet.palacesByBranch.find((palace) => palace.palaceName === 'Tật Ách')!;
    expect(health.textContent).toMatch(new RegExp(`Tật Ách.*${healthPalace.branchVi}`));
    expect(within(health).getByTestId('chapter-cultural-scope-tat-ach').textContent).toMatch(
      /không mang tính y khoa|không dùng để chẩn đoán|không nhận định thể trạng/i,
    );
    expect(health.textContent).not.toMatch(/bệnh tim|ung thư|điều trị|kê đơn|uống thuốc/i);

    expect(screen.getAllByTestId('plain-methodology-footer')).toHaveLength(1);
    cleanup();
  });

  it('renders independent Bát Tự cross-checks and grounded rules for 1995-06-15 02:00 WASM chart', () => {
    const bundle = chart(1995, 6, 15, 2);
    expect(bundle.readingDocument?.mode).toBe('full_6_chapters');
    show(bundle);
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    const relationship = screen.getByTestId('continuous-chapter-tinh-cam');
    expect(within(relationship).getByTestId('chapter-provenance-tinh-cam').textContent).toContain('14.3');
    expect(relationship.textContent).toContain('Bát Tự');

    const selfSection = screen.getByTestId('continuous-chapter-ban-than');
    expect(within(selfSection).getByTestId('chapter-provenance-ban-than').textContent).toContain('Thái Dương');

    const wealthSection = screen.getByTestId('continuous-chapter-tai-dien');
    expect(within(wealthSection).getByTestId('chapter-provenance-tai-dien').textContent).toContain('Thiên Lương');
    cleanup();
  });

  it('renders explicit abstention block cleanly when server chapter includes abstentionVi', () => {
    const bundle = chart(1995, 3, 15, 12);
    const doc = bundle.readingDocument!;
    const mutated = {
      ...bundle,
      readingDocument: {
        ...doc,
        chapters: doc.chapters.map((c) =>
          c.id === 'theo-nam'
            ? { ...c, abstentionVi: 'Chưa có quy tắc nguồn hoặc dữ liệu lưu niên cho năm này.' }
            : c,
        ),
      },
    };
    show(mutated);
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    const annual = screen.getByTestId('continuous-chapter-theo-nam');
    expect(within(annual).getByTestId('chapter-abstention-theo-nam').textContent).toMatch(
      /Chưa có quy tắc nguồn hoặc dữ liệu lưu niên/i,
    );
    cleanup();
  });
});
