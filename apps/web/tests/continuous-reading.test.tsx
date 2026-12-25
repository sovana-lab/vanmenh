import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlainReadingView } from '../src/components/plain-reading';
import { createBlankBirthProfile } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

afterEach(cleanup);
const props = () => ({
  profile: { ...createBlankBirthProfile(), hasBirthDate: true, hasBirthTime: true },
  bundle: createMockBundle(),
  isInvariantBundle: false,
  feedbackChartContext: null,
  onOpenBoard: vi.fn(),
  onOpenBaziLiuyao: vi.fn(),
  onOpenRectification: vi.fn(),
});

describe('continuous Style A reading (ReadingDocumentV2)', () => {
  it('renders 6 ordered chapters with Hero, quick-jump nav, single provenance drawer per chapter, and no deep-reading toggle', () => {
    const { container } = render(<PlainReadingView {...props()} />);
    expect(screen.getByTestId('plain-hero-verdict')).toBeTruthy();
    expect(screen.getByTestId('plain-chapter-nav')).toBeTruthy();
    expect(screen.getAllByTestId(/^continuous-chapter-/)).toHaveLength(1);
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);
    expect(screen.getAllByTestId(/^continuous-chapter-/)).toHaveLength(6);
    expect(container.querySelectorAll('[data-testid^="chapter-provenance-"]')).toHaveLength(6);
    expect(screen.queryByText(/6 chương chuyên sâu|đọc 6 chương/i)).toBeNull();
  });

  it('keeps date-only reading when the hour is missing', () => {
    const p = props();
    p.bundle.effectiveShichenBranch = null;
    render(<PlainReadingView {...p} />);
    expect(screen.getByTestId('plain-three-pillars')).toBeTruthy();
    expect(screen.queryByTestId('continuous-chapter-theo-nam')).toBeNull();
  });

  it('keeps the sixth year heading with an explicit abstention when server readingDocument marks abstentionVi', () => {
    const p = props();
    const doc = p.bundle.readingDocument!;
    p.bundle.readingDocument = {
      ...doc,
      chapters: doc.chapters.map((c) =>
        c.id === 'theo-nam'
          ? { ...c, abstentionVi: 'Chưa có quy tắc nguồn hoặc dữ liệu lưu niên cho năm đang xem.' }
          : c,
      ),
    };

    render(<PlainReadingView {...p} />);
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);
    expect(screen.getAllByTestId(/^continuous-chapter-/).map((el) => el.getAttribute('data-testid'))).toEqual([
      'continuous-chapter-ban-than',
      'continuous-chapter-nghe',
      'continuous-chapter-tai-dien',
      'continuous-chapter-tinh-cam',
      'continuous-chapter-tat-ach',
      'continuous-chapter-theo-nam',
    ]);
    const annual = screen.getByTestId('continuous-chapter-theo-nam');
    expect(within(annual).getByTestId('chapter-abstention-theo-nam').textContent).toMatch(
      /Chưa có quy tắc nguồn hoặc dữ liệu lưu niên/i,
    );
  });
});
