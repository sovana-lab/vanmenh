/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { READING_CHAPTER_IDS } from '../../../shared/contracts/index.js';
import { DualLayerPalaceSheet } from '../src/components/palace-editorial/DualLayerPalaceSheet';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { PrintFullDossier } from '../src/components/PrintFullDossier';
import { PalaceDetailContent } from '../src/components/studio/PalaceDetailContent';
import { fetchChartBundle, isXrayQueryEnabled, toBirthInputPayload } from '../src/lib/apiClient';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

const DEFAULT_BIRTH_PROFILE: BirthProfileState = {
  ...createBlankBirthProfile(),
  fullName: 'Nguyễn Minh',
  hasBirthDate: true,
  hasBirthTime: true,
  hourCertaintyMode: 'EXACT_TIME',
  year: 1968,
  month: 5,
  day: 15,
  hour: 1,
  minute: 15,
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Web Reading v2 — Style A Thin Renderer & Consumer Parity', () => {
  it('renders chart-grounded Hero, 2-3 takeaways, 6-chapter nav, 6 chapters, exact 1 provenance drawer per chapter (<=6), Tat Ach cultural note, independent Bazi on Tinh cam, and single footer', () => {
    const bundle = createMockBundle('saigon-1968');
    const doc = bundle.readingDocument!;
    const { container } = render(
      <PlainReadingView
        profile={DEFAULT_BIRTH_PROFILE}
        bundle={bundle}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    // Chart-grounded Hero + basis meta + 2-3 synced takeaways
    const hero = screen.getByTestId('plain-hero-verdict');
    expect(hero.textContent).toContain(doc.hero.verdictHeadlineVi ?? doc.hero.headlineVi);
    expect(hero.textContent).toContain(doc.hero.subtitleVi);
    expect(screen.getByTestId('plain-hero-basis-meta').textContent).toContain(doc.hero.chartBasisMetaVi);
    const takeaways = screen.getByTestId('plain-hero-takeaways').textContent?.split(' · ') ?? [];
    expect(takeaways.length).toBeGreaterThanOrEqual(2);
    expect(takeaways.length).toBeLessThanOrEqual(4);

    // 6-chapter quick jump nav
    const navButtons = within(screen.getByTestId('plain-chapter-nav')).getAllByRole('button');
    expect(navButtons).toHaveLength(6);

    // 6 continuous chapters & EXACTLY 1 <details> per chapter (<= 6 total across page)
    const provenanceDrawers = container.querySelectorAll('[data-testid^="chapter-provenance-"]');
    expect(provenanceDrawers.length).toBe(6);

    for (const id of READING_CHAPTER_IDS) {
      const section = screen.getByTestId(`continuous-chapter-${id}`);
      const provenance = section.querySelector('[data-testid^="chapter-provenance-"]');
      expect(provenance).not.toBeNull();
      expect((provenance as HTMLDetailsElement).open).toBe(false);
      expect(provenance?.querySelector('summary')?.textContent).toMatch(
        /Cơ sở & Nguồn( \(\d+ quy tắc\))?/,
      );
    }

    // Cultural-only non-diagnostic note on Tật Ách
    expect(screen.getByTestId('chapter-cultural-scope-tat-ach').textContent).toMatch(/không dùng để chẩn đoán/i);

    // Independent Bát Tự rendered on Tình cảm even with 0 Tân Biên rules
    const tinhCam = screen.getByTestId('continuous-chapter-tinh-cam');
    expect(within(tinhCam).getByTestId('chapter-bazi-tinh-cam').textContent).toContain(
      'Thiếu căn cứ đối chiếu hai hệ',
    );
    expect(within(tinhCam).queryByTestId('chapter-abstention-tinh-cam')).toBeNull();

    // Single methodology footer
    expect(screen.getAllByTestId('plain-methodology-footer')).toHaveLength(1);
  });

  it('displays siloBoundaryNoteVi clearly for non-Nam-Phai silos', () => {
    const bundle = createMockBundle('saigon-1968');
    const nonNamPhai = {
      ...bundle,
      activeSheet: { ...bundle.activeSheet, silo: 'toan-thu' as const, siloLabelVi: 'Đẩu Số Toàn Thư' },
      readingDocument: {
        ...bundle.readingDocument!,
        silo: 'toan-thu' as const,
        siloBoundaryNoteVi: 'Đang xem Đẩu Số Toàn Thư — không trộn quy tắc Tân Biên Nam Phái.',
      },
    };
    render(
      <PlainReadingView
        profile={{ ...DEFAULT_BIRTH_PROFILE, activeSilo: 'toan-thu' }}
        bundle={nonNamPhai}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );

    const note = screen.getByTestId('plain-silo-scope-note');
    expect(note.textContent).toContain('không trộn quy tắc Tân Biên Nam Phái');
  });

  it('renders DateReading with 3 pillars, day-only Bazi notes, Tan Bien context, and 0 inferred 12-palace chapters when mode is date_only', () => {
    const bundle = createMockBundle('saigon-1968', { invariantIntersection: true });
    render(
      <PlainReadingView
        profile={{ ...DEFAULT_BIRTH_PROFILE, hasBirthTime: false, hourCertaintyMode: 'UNKNOWN' }}
        bundle={bundle}
        isInvariantBundle={true}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );

    expect(screen.getByTestId('plain-three-pillars').textContent).toContain('Mậu Thân');
    expect(screen.getByTestId('date-only-bazi-observations').textContent).toContain('Nhật Chủ Bính');
    expect(screen.getByTestId('date-only-tan-bien-context').textContent).toContain('Mùa sinh');
    for (const id of READING_CHAPTER_IDS) {
      expect(screen.queryByTestId(`continuous-chapter-${id}`)).toBeNull();
    }
  });

  it('renders server palaceDetailsByBranch cleanly in PalaceDetailContent and DualLayerPalaceSheet (including 5 non-default palaces)', () => {
    const bundle = createMockBundle('saigon-1968');
    const phuMau = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Phụ Mẫu')!;
    const detail = bundle.readingDocument!.palaceDetailsByBranch[phuMau.branchIndex]!;

    render(
      <PalaceDetailContent
        palace={phuMau}
        sheet={bundle.activeSheet}
        palaceReading={detail}
        readingMode="expert"
      />,
    );
    expect(screen.getByTestId('palace-grounded-tan-bien').textContent).toContain('Phụ Mẫu');
    cleanup();

    render(
      <DualLayerPalaceSheet
        palace={phuMau}
        sheet={bundle.activeSheet}
        palaceReading={detail}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId('palace-plain-layer').textContent).toContain(detail.summaryVi);
    fireEvent.click(screen.getByTestId('palace-scholarly-toggle'));
    expect(screen.getByTestId('palace-scholarly-layer').textContent).toContain('Đối chiếu Tân Biên');
  });

  it('renders clean Style A 6 chapters and single methodology footer in PrintFullDossier', () => {
    const bundle = createMockBundle('saigon-1968');
    render(<PrintFullDossier profile={DEFAULT_BIRTH_PROFILE} bundle={bundle} />);

    const printGrounded = screen.getByTestId('print-six-chapters-grounded');
    expect(printGrounded.textContent).toContain(bundle.readingDocument!.hero.headlineVi);
    expect(within(printGrounded).getAllByRole('article')).toHaveLength(6);
    expect(screen.getAllByTestId('print-methodology-footer')).toHaveLength(1);
  });

  it('only sends includeXray: true from fetchChartBundle when ?xray=1 is present', async () => {
    expect(isXrayQueryEnabled('')).toBe(false);
    expect(isXrayQueryEnabled('?tab=la-so')).toBe(false);
    expect(isXrayQueryEnabled('?xray=1')).toBe(true);

    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) =>
      new Response(JSON.stringify(createMockBundle()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    window.history.replaceState(null, '', '/vi/east');
    await fetchChartBundle({ birthInput: toBirthInputPayload(DEFAULT_BIRTH_PROFILE) });
    const bodyDefault = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body ?? '{}'));
    expect(bodyDefault.includeXray).toBeUndefined();

    window.history.replaceState(null, '', '/vi/east?xray=1');
    await fetchChartBundle({ birthInput: toBirthInputPayload(DEFAULT_BIRTH_PROFILE) });
    const bodyXray = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body ?? '{}'));
    expect(bodyXray.includeXray).toBe(true);
    window.history.replaceState(null, '', '/');
  });
});
