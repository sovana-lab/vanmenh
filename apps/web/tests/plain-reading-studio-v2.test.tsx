import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildPlainReadingModel,
  PlainReadingView,
  translateToPlainVi,
} from '../src/components/plain-reading';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { StudioShell } from '../src/components/studio/StudioShell';
import { LifeCardSheetBody } from '../src/components/plain-reading/LifeCardSheet';
import { DEMO_PRESETS } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

afterEach(cleanup);

const MOCK_BUNDLE = createMockBundle('saigon-1968');
const createDemoBirthProfile = () => ({ ...DEMO_PRESETS[0]!.profile, hasBirthDate: true, hasBirthTime: true });

describe('Studio v2 — Plain-Vietnamese Translator & 2-Tier Architecture', () => {
  it('translates raw Hán-Việt astrology jargon into everyday Vietnamese', () => {
    const translated = translateToPlainVi(
      'Cách cục Phủ Tướng Triều Viên, Cục (Kim tứ cục) hỗ Bản Mệnh (Tuyền Trung Thủy), lưu ý Hóa Kỵ xung Thiên Di.',
    );
    expect(translated).not.toMatch(/Phủ Tướng Triều Viên/i);
    expect(translated).not.toMatch(/Kim tứ cục/i);
    expect(translated).not.toMatch(/Hóa Kỵ xung Thiên Di/i);
    expect(translated.length).toBeGreaterThan(30);
  });

  it('builds a complete 4-block PlainReadingModel from computed bundle', () => {
    const profile = createDemoBirthProfile();
    const model = buildPlainReadingModel(MOCK_BUNDLE, profile);

    expect(model.heroVerdictVi).toBeTruthy();
    expect(model.keyTakeawaysVi).toHaveLength(2);
    expect(model.primaryFocus.titleVi).toBeTruthy();
    expect(model.lifeCards.map((c) => c.id)).toEqual([
      'su-nghiep',
      'tien-bac',
      'tinh-cam',
      'suc-khoe',
    ]);
    expect(model.overallScholarlyBasis.cucMenhRawVi).toBeTruthy();
  });

  it('renders each topic section once with reviewed content or an explicit abstention', () => {
    const profile = createDemoBirthProfile();
    const model = buildPlainReadingModel(MOCK_BUNDLE, profile);
    render(<PlainReadingView profile={profile} bundle={MOCK_BUNDLE} isInvariantBundle={false}
      feedbackChartContext={null} onOpenBoard={vi.fn()} onOpenBaziLiuyao={vi.fn()} onOpenRectification={vi.fn()} />);
    for (const card of model.lifeCards) {
      const topic = screen.getByTestId(`plain-life-card-${card.id}`);
      expect(topic.tagName).toBe('SECTION');
      if (within(topic).queryByTestId('life-card-basis-toggle')) {
        expect(within(topic).getAllByText(card.oneLineSummaryVi)).toHaveLength(1);
        for (const paragraph of card.deepParagraphsVi) expect(within(topic).getByText(paragraph)).toBeTruthy();
      } else {
        const hasReviewedNote = Boolean(
          topic.querySelector('[data-testid^="career-relationship-source-"], [data-testid^="wealth-source-"]'),
        );
        if (hasReviewedNote) {
          expect(topic.textContent).toContain('Tân Biên');
        } else {
          expect(topic.textContent).toMatch(/Chưa có quy tắc nguồn đã rà/);
        }
        expect(within(topic).queryByText(card.oneLineSummaryVi)).toBeNull();
        for (const paragraph of card.deepParagraphsVi) expect(within(topic).queryByText(paragraph)).toBeNull();
      }
    }
    expect(screen.queryByTestId('life-card-sheet')).toBeNull();
    expect(screen.getByTestId('plain-life-card-suc-khoe').textContent).toMatch(/không dùng để chẩn đoán/);
  });

  it('presents a source-linked app paraphrase as an interpretation rather than a quotation', () => {
    const base = buildPlainReadingModel(MOCK_BUNDLE, createDemoBirthProfile()).lifeCards[0]!;
    const paraphrase = 'Công việc tại Hợi cần xét thêm điều kiện.';
    const locator = 'Tân Biên, phần II mục 8.11';
    const card = { ...base, scholarlyBasis: { ...base.scholarlyBasis, citations: [
      { kind: 'kb_rule' as const, sourceVi: locator, quoteVi: paraphrase },
    ] } };
    render(<LifeCardSheetBody card={card} />);
    fireEvent.click(screen.getByTestId('life-card-basis-toggle'));
    const evidence = screen.getByTestId('life-card-basis-content');
    expect(within(evidence).getByText('Diễn giải và nguồn')).toBeTruthy();
    expect(within(evidence).getByText(/không phải nguyên văn/)).toBeTruthy();
    expect(within(evidence).getByText(paraphrase).textContent).toBe(paraphrase);
    expect(within(evidence).getByText(`Nguồn: ${locator}`)).toBeTruthy();
    expect(evidence.querySelector('blockquote, q')).toBeNull();
    expect(evidence.textContent).not.toContain(`“${paraphrase}”`);
    expect(within(evidence).queryByText('Trích dẫn cổ thư')).toBeNull();
  });

  it('renders StudioShell with single-row Top Bar, 2-mode switch, and zero left sidebar rail', () => {
    const profile = createDemoBirthProfile();
    const onSelectStudioTier = vi.fn();

    render(
      <StudioShell
        theme="son-mai"
        audioPlaying={false}
        studioTier="plain"
        onSelectStudioTier={onSelectStudioTier}
        activeView="la-so"
        mobileActiveTab="luan-giai"
        profile={profile}
        hasCast={true}
        savedProfiles={[]}
        onToggleTheme={vi.fn()}
        onToggleAudio={vi.fn()}
        onNavigateHome={vi.fn()}
        onSelectView={vi.fn()}
        onSelectMobileTab={vi.fn()}
        onNewProfile={vi.fn()}
        onOpenSavedModal={vi.fn()}
        onLoadSavedProfile={vi.fn()}
      >
        <div>Workspace Content</div>
      </StudioShell>,
    );

    expect(screen.queryByTestId('studio-left-rail')).toBeNull();
    expect(screen.getByTestId('studio-topbar')).toBeTruthy();
    expect(screen.getByTestId('studio-tier-switch')).toBeTruthy();
    expect(screen.getByTestId('studio-tier-plain-btn').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('studio-tier-plain-btn').textContent).toContain('Luận giải');

    fireEvent.click(screen.getByTestId('studio-tier-board-btn'));
    expect(onSelectStudioTier).toHaveBeenCalledWith('board');
  });

  it('defaults Tier 2 PalaceEditorialSheet to clean stars (105-star toggle OFF) and opens dual-layer sheet', () => {
    render(
      <PalaceEditorialSheet
        profileName="Nguyễn Văn A"
        gender="male"
        sheet={MOCK_BUNDLE.activeSheet}
        temporal={MOCK_BUNDLE.temporal}
        palaceScores={MOCK_BUNDLE.expertReport?.palaceScores}
        studioMode={true}
        hideInternalDrawer={false}
        useVaulDrawerOnMobile={true}
      />,
    );

    const toggle105 = screen.getByTestId('toggle-all-stars-btn');
    expect(toggle105.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('astrolabe-grid').className).toContain('is-clean-stars');

    fireEvent.click(toggle105);
    expect(toggle105.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('astrolabe-grid').className).not.toContain('is-clean-stars');
  });
});

describe('Đọc nhanh trong 30 giây', () => {
  const props = {
    bundle: MOCK_BUNDLE, profile: createDemoBirthProfile(), isInvariantBundle: false,
    feedbackChartContext: null, onOpenBoard: vi.fn(), onOpenBaziLiuyao: vi.fn(), onOpenRectification: vi.fn(),
  };
  const words = (s: string) => s.trim().split(/\s+/).length;

  it('keeps the brief reading within 80 words and exposes only Bát Tự as a follow-on action', () => {
    render(<PlainReadingView {...props} />);
    const quick = screen.getByTestId('plain-quick-read');
    expect(words(quick.textContent ?? '')).toBeLessThanOrEqual(80);
    expect(screen.queryByTestId('plain-primary-focus')).toBeNull();
    const model = buildPlainReadingModel(props.bundle, props.profile);
    const lines = [model.heroVerdictVi, ...model.keyTakeawaysVi, model.primaryFocus.titleVi,
      ...model.lifeCards.map((card) => card.oneLineSummaryVi)];
    expect(new Set(lines).size).toBe(lines.length);
    for (const card of model.lifeCards) expect(words(card.oneLineSummaryVi)).toBeLessThanOrEqual(18);
    expect(lines.join(' ')).not.toMatch(/\/100|Thiên Cơ|Quan Lộc|Nhật Chủ|Điều hậu|tốt nhất|thể trạng/i);
    expect(screen.queryByRole('button', { name: /Xem theo năm|Chia sẻ|Trạch Nhật|Hợp Bàn|Lục Hào|Đọc 6 Chương/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Đọc Bát Tự' }));
    expect(props.onOpenBaziLiuyao).toHaveBeenCalledOnce();
  });

  it('bounds every major star independently and keeps each takeaway in a distinct context', () => {
    const stars = ['Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh', 'Thiên Phủ',
      'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương', 'Thất Sát', 'Phá Quân'];
    const readings = stars.map((name) => {
      const bundle = structuredClone(MOCK_BUNDLE);
      for (const palace of bundle.activeSheet.palacesByBranch) {
        for (const star of [...palace.majorStars, ...palace.borrowedMajorStars]) star.name = name;
      }
      const model = buildPlainReadingModel(bundle, props.profile);
      // A repeated single star cannot establish a supported Phu Thê pair.
      expect(model.keyTakeawaysVi).toHaveLength(2);
      expect(new Set(model.keyTakeawaysVi.map((line) => line.split(' ')[0])).size).toBe(2);
      for (const card of model.lifeCards) expect(words(card.oneLineSummaryVi)).toBeLessThanOrEqual(18);
      return [model.heroVerdictVi, ...model.keyTakeawaysVi, model.primaryFocus.titleVi];
    });
    // Include the heading, three list numerals and action label, even with mixed stars.
    const worst = readings[0]!.map((_, i) => Math.max(...readings.map((row) => words(row[i]!))));
    expect(worst.reduce((total, n) => total + n, 11)).toBeLessThanOrEqual(80);
  });

  it('never substitutes an annual or invented score for the natal score', () => {
    const bundle = structuredClone(MOCK_BUNDLE);
    const palace = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Quan Lộc')!;
    const score = { branchIndex: palace.branchIndex, palaceName: palace.palaceName,
      score: 42, annualScore: 91, tierVi: 'Cần Lưu Tâm', summaryVi: 'Quan Lộc, Hóa Kỵ' };
    bundle.expertReport = { palaceScores: [score] } as typeof bundle.expertReport;
    const model = buildPlainReadingModel(bundle, props.profile);
    expect(model.lifeCards[0]?.tone).toBe('mindful');
    expect(model.lifeCards[0]?.scholarlyBasis.scoreLabel).toContain('42/100');
    expect(model.lifeCards[1]?.scholarlyBasis.scoreLabel).toBeUndefined();
    expect(model.lifeCards[0]?.deepParagraphsVi.join(' ')).not.toContain('Hóa Kỵ');
    palace.majorStars = [];
    palace.borrowedMajorStars = [];
    const sparse = buildPlainReadingModel(bundle, props.profile);
    expect(sparse.keyTakeawaysVi).toHaveLength(1);
    expect(sparse.lifeCards[0]?.oneLineSummaryVi).toMatch(/\?$/);
  });

  it('shows only date-based symbols for uncertain time, including when the hour is unmasked', () => {
    render(<PlainReadingView {...props} isInvariantBundle />);
    const summary = screen.getByTestId('plain-three-pillars');
    expect(summary.textContent).toContain('đất');
    expect(summary.textContent).toContain('lửa');
    expect(summary.textContent).not.toMatch(/Tích Lịch|Thực Thần|Mậu Tý|Nhật Chủ|Thiên Cơ|\/100/);
    expect(screen.queryByTestId('plain-life-cards-grid')).toBeNull();
    expect(screen.queryByText('Xem theo năm')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /kiểm tra giờ sinh/i }));
    expect(props.onOpenRectification).toHaveBeenCalledOnce();
  });

  it('avoids inferring missing pillars or presenting a masked chart as complete', () => {
    const bundle = structuredClone(MOCK_BUNDLE);
    bundle.activeSheet.isInvariantMasked = true;
    bundle.bazi.pillars.forEach((pillar) => { pillar.stemElement = '—'; pillar.branchElement = '—'; });
    render(<PlainReadingView {...props} bundle={bundle} />);
    expect(screen.queryByTestId('plain-primary-focus')).toBeNull();
    expect(screen.getByText(/Chưa đủ dữ liệu/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /kiểm tra giờ sinh/i })).toBeTruthy();
  });
});

describe('UI-13: Tình cảm đọc đúng luật tại cung Phu Thê', () => {
  function fixture(branchIndex: number, names: string[]) {
    const bundle = structuredClone(MOCK_BUNDLE);
    const palaces = bundle.activeSheet.palacesByBranch;
    const at = palaces[branchIndex]!;
    const original = palaces.find(p => p.palaceName === 'Phu Thê')!;
    [at.palaceName, original.palaceName] = [original.palaceName, at.palaceName];
    const star = original.minorStars[0]!;
    at.majorStars = names.map(name => ({ ...star, name, isMajor: true }));
    at.minorStars = [];
    at.borrowedMajorStars = [];
    at.tuanTrung = false;
    at.trietLo = false;
    return bundle;
  }

  const love = (bundle: ReturnType<typeof fixture>, name = 'Mẫu A') =>
    buildPlainReadingModel(bundle, { ...createDemoBirthProfile(), fullName: name })
      .lifeCards.find(card => card.id === 'tinh-cam')!;

  it('distinguishes sharing decisions at home from understanding differences before commitment', () => {
    const morning = love(fixture(7, ['Phá Quân', 'Tử Vi']));
    const evening = love(fixture(1, ['Tham Lang', 'Vũ Khúc']));
    expect(morning.oneLineSummaryVi).toMatch(/quyết.*việc nhà/i);
    expect(evening.oneLineSummaryVi).toMatch(/khác biệt.*gắn bó/i);
    expect(morning.deepParagraphsVi.join(' ')).toMatch(/sống chung.*quyết định hằng ngày/i);
    expect(evening.deepParagraphsVi.join(' ')).toMatch(/hiểu.*khác biệt.*gắn bó/i);
    expect(morning.doListVi.join(' ')).toMatch(/tự quyết/i);
    expect(evening.doListVi.join(' ')).toMatch(/chưa thống nhất/i);
    expect(morning.scholarlyBasis).toMatchObject({ sourceNoteVi: expect.stringContaining('14.1'), branchVi: 'Mùi' });
    expect(evening.scholarlyBasis).toMatchObject({ sourceNoteVi: expect.stringContaining('14.4'), branchVi: 'Sửu' });
  });

  it('keeps the same reading and source when name, star order, or unrelated chart data changes', () => {
    const bundle = fixture(7, ['Phá Quân', 'Tử Vi']);
    const before = love(bundle);
    bundle.activeSheet.palacesByBranch[7]!.majorStars.reverse();
    bundle.activeSheet.palacesByBranch[1]!.majorStars = [];
    expect(love(bundle, 'Mẫu C')).toEqual(before);
    const left = love(fixture(3, ['Cự Môn', 'Thiên Cơ']));
    const right = love(fixture(9, ['Thiên Cơ', 'Cự Môn']));
    expect(left.oneLineSummaryVi).toEqual(right.oneLineSummaryVi);
    expect(left.deepParagraphsVi[0]).toEqual(right.deepParagraphsVi[0]);
    expect(left.scholarlyBasis).toMatchObject({ sourceNoteVi: expect.stringContaining('14.6') });
  });

  it('does not pad a wrong-branch or borrowed pairing with fixed advice', () => {
    const wrongBranch = love(fixture(7, ['Cự Môn', 'Thiên Cơ']));
    expect(wrongBranch.oneLineSummaryVi).toMatch(/chưa đủ căn cứ/i);
    expect(wrongBranch.takeawayVi).toBeUndefined();
    expect(wrongBranch.doListVi).toEqual([]);
    expect(wrongBranch.dontListVi).toEqual([]);
    const borrowed = fixture(7, ['Phá Quân', 'Tử Vi']);
    const palace = borrowed.activeSheet.palacesByBranch[7]!;
    palace.borrowedMajorStars = palace.majorStars;
    palace.majorStars = [];
    expect(love(borrowed).doListVi).toEqual([]);
    expect(love(borrowed).scholarlyBasis.rawSummaryVi).toBe('');
  });

  it('shows the rule source in the expandable basis and hides the card when hour is unknown', () => {
    const bundle = fixture(7, ['Phá Quân', 'Tử Vi']);
    const props = {
      bundle, profile: createDemoBirthProfile(), isInvariantBundle: false, feedbackChartContext: null,
      onOpenBoard: vi.fn(), onOpenBaziLiuyao: vi.fn(), onOpenRectification: vi.fn(),
    };
    const view = render(<PlainReadingView {...props} />);
    const tile = screen.getByTestId('plain-life-card-tinh-cam');
    expect(tile.textContent).toMatch(/quyết.*việc nhà/i);
    fireEvent.click(within(tile).getByTestId('life-card-basis-toggle'));
    expect(within(tile).getByTestId('life-card-basis-content').textContent).toMatch(/Tân Biên.*14\.1/);
    view.rerender(<PlainReadingView {...props} isInvariantBundle />);
    expect(screen.queryByTestId('plain-life-card-tinh-cam')).toBeNull();
  });
});
