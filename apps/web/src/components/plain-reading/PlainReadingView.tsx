import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Grid2X2, Layers } from 'lucide-react';
import type { ReadingChapterId } from '../../../../../shared/contracts/index.js';
import { describeBirthHour } from '../../lib/textDossier';
import type { ActiveSiloMode, BirthProfileState } from '../../lib/urlState';
import type { ReadingModeId } from '../../lib/readingPrefs';
import type { WebExpertReportViewModel, WebFullBundle } from '../../types/viewModels';
import { emitTienSinhMood } from '../companion/tienSinhBus';
import { InlineStarRatingBar, type FeedbackChartContext } from '../FeedbackWidget';
import { SchoolSwitcherBar } from '../studio/SchoolSwitcherBar';
import {
  ReadingAudioPlayer,
  buildFullReadingSpeechText,
  type DeepChapterDocumentV2,
} from './ReadingAudioPlayer';
import { ChapterSection } from './ChapterSection';
import { DateReadingSection } from './DateReadingSection';
import {
  CHAPTER_COMPANION_HINTS,
  CHAPTER_NAV_SHORT_LABELS,
  COLUMN_CLASS,
  EYEBROW_CLASS,
  computeReadingContentFingerprint,
  estimateChapterMinutes,
  formatCulturalScopeNote,
  formatHeroCalendarBasis,
  normalizeComparableText,
  playPaperTurnSafe,
  renderInlineBold,
} from './plainReadingHelpers';
import './plainReading.css';

export {
  computeReadingContentFingerprint,
  formatCulturalScopeNote,
  formatHeroCalendarBasis,
  renderInlineBold,
};

export interface PlainReadingViewProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
  isInvariantBundle: boolean;
  feedbackChartContext: FeedbackChartContext | null;
  onOpenBoard: (branchIndex?: number) => void;
  onOpenBaziLiuyao: () => void;
  onOpenRectification: () => void;
  report?: WebExpertReportViewModel;
  readingMode?: ReadingModeId;
  onReadingModeChange?: (mode: ReadingModeId) => void;
  onChangeSilo?: (silo: ActiveSiloMode) => void;
  onOpenSchoolCompare?: () => void;
  initialChapterId?: ReadingChapterId | null;
  onConsumeInitialChapter?: () => void;
}

export function PlainReadingView(props: PlainReadingViewProps) {
  const {
    profile,
    bundle,
    isInvariantBundle,
    feedbackChartContext,
    onOpenBoard,
    onOpenBaziLiuyao,
    onOpenRectification,
    report,
    readingMode: readingModeProp,
    onReadingModeChange,
    onChangeSilo,
    onOpenSchoolCompare,
    initialChapterId,
    onConsumeInitialChapter,
  } = props;
  const [readingMode, setReadingMode] = useState<ReadingModeId>(readingModeProp ?? 'plain');
  const [viewMode, setViewMode] = useState<'focused' | 'continuous'>('focused');

  useEffect(() => {
    if (readingModeProp) setReadingMode(readingModeProp);
  }, [readingModeProp]);

  const doc = bundle.readingDocument;
  const activeSchoolLens = report?.schoolLens ?? bundle.schoolLens ?? null;
  const isDateOnly =
    isInvariantBundle ||
    bundle.activeSheet.isInvariantMasked ||
    bundle.effectiveShichenBranch === null ||
    bundle.activeSheet.palacesByBranch.length < 12 ||
    (!profile.hasBirthTime && profile.lockedShichenBranch === null) ||
    (profile.hourCertaintyMode === 'UNKNOWN' && profile.lockedShichenBranch === null) ||
    doc?.mode === 'date_only';

  const contentFingerprint = useMemo(
    () => computeReadingContentFingerprint(doc, bundle, isDateOnly),
    [doc, bundle, isDateOnly],
  );

  const audioResetKey = doc
    ? isDateOnly
      ? `date_only:${doc.silo}:${doc.targetYear}:${doc.dateReading?.headlineVi ?? ''}:${profile.year}-${profile.month}-${profile.day}:${profile.gender}:${contentFingerprint}`
      : `${doc.mode}:${doc.silo}:${doc.targetYear}:${doc.hero.chartBasisMetaVi}:${doc.hero.headlineVi}:${contentFingerprint}`
    : `${isDateOnly ? 'date_only' : 'pending'}:${bundle.activeSheet.silo}:${profile.year}-${profile.month}-${profile.day}:${profile.hour}:${profile.minute}:${profile.gender}:${contentFingerprint}`;

  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);

  useEffect(() => {
    setActiveAudioId(null);
  }, [audioResetKey]);

  const firstChapterId: ReadingChapterId | null =
    !isDateOnly && doc && doc.chapters.length > 0 ? doc.chapters[0]!.id : null;
  const chapterCount = !isDateOnly && doc ? doc.chapters.length : 0;
  const hasChapters = chapterCount > 0;
  const readingArticleRef = useRef<HTMLElement | null>(null);
  const readingProgressRef = useRef<HTMLDivElement | null>(null);
  const syncProgressRef = useRef<
    ((options?: { jumpedChapterIndex?: number; settle?: boolean }) => void) | null
  >(null);
  const [activeChapterId, setActiveChapterId] = useState<ReadingChapterId | null>(firstChapterId);

  useEffect(() => {
    setActiveChapterId(firstChapterId);
  }, [firstChapterId, audioResetKey]);

  useEffect(() => {
    if (!hasChapters || typeof window === 'undefined') return;
    const progressEl = readingProgressRef.current;
    if (!progressEl) return;

    let rafId: number | null = null;
    let scrollRafId: number | null = null;
    const settleTimers = new Set<number>();
    let lastProgress = '';
    let lastOpacity = '';

    const applyProgress = (jumpedChapterIndex?: number) => {
      const docEl = document.documentElement;
      const scrollTop = Math.max(0, window.scrollY || docEl?.scrollTop || 0);
      const viewportHeight = window.innerHeight || docEl?.clientHeight || 0;
      const docScrollHeight = Math.max(docEl?.scrollHeight ?? 0, document.body?.scrollHeight ?? 0);
      const docMaxScroll = Math.max(0, docScrollHeight - viewportHeight);

      const articleEl = readingArticleRef.current;
      const articleRect =
        articleEl && typeof articleEl.getBoundingClientRect === 'function'
          ? articleEl.getBoundingClientRect()
          : null;

      let rawPct = 0;
      if (articleRect && articleRect.height > viewportHeight && viewportHeight > 0) {
        const articleTop = articleRect.top + scrollTop;
        const articleScrollable = articleRect.height - viewportHeight;
        if (articleScrollable > 0) {
          rawPct = ((scrollTop - articleTop) / articleScrollable) * 100;
        }
        if (docMaxScroll > 0 && scrollTop >= docMaxScroll - 2) {
          rawPct = 100;
        }
      } else if (docMaxScroll > 0) {
        rawPct = (scrollTop / docMaxScroll) * 100;
      }

      const clampedRaw = Number.isFinite(rawPct) ? Math.min(100, Math.max(0, rawPct)) : 0;

      const firstChapterEl = firstChapterId
        ? document.getElementById(`chapter-${firstChapterId}`)
        : null;
      const firstChapterRect =
        firstChapterEl && typeof firstChapterEl.getBoundingClientRect === 'function'
          ? firstChapterEl.getBoundingClientRect()
          : null;
      const scrolledIntoFirstChapter = Boolean(
        firstChapterRect &&
          firstChapterRect.height > 0 &&
          scrollTop > 0 &&
          firstChapterRect.top <= 160,
      );

      const isJumped = typeof jumpedChapterIndex === 'number' && jumpedChapterIndex >= 0;
      const visible = scrollTop > 40 || scrolledIntoFirstChapter || isJumped;

      let pct = 0;
      if (visible) {
        pct = Math.min(100, Math.max(clampedRaw, 14));
        if (isJumped && scrollTop <= 40 && chapterCount > 0) {
          const chapterFloor = Math.round(((jumpedChapterIndex + 1) / (chapterCount + 1)) * 100);
          pct = Math.min(100, Math.max(pct, chapterFloor));
        }
        pct = Math.round(pct * 10) / 10;
      }

      const formatted = `${pct}%`;
      const opacity = visible ? '1' : '0';

      if (formatted === lastProgress && opacity === lastOpacity) return;
      lastProgress = formatted;
      lastOpacity = opacity;
      progressEl.style.width = formatted;
      progressEl.style.setProperty('--vm-read-progress', formatted);
      progressEl.style.opacity = opacity;
    };

    const cancelScrollRaf = () => {
      if (scrollRafId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(scrollRafId);
        scrollRafId = null;
      }
    };

    const handleScrollOrResize = () => {
      if (typeof window.requestAnimationFrame !== 'function') {
        applyProgress();
        return;
      }
      if (scrollRafId !== null) return;
      scrollRafId = window.requestAnimationFrame(() => {
        scrollRafId = null;
        applyProgress();
      });
    };

    const clearSettleTimers = () => {
      for (const timerId of settleTimers) {
        window.clearTimeout(timerId);
      }
      settleTimers.clear();
      if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    syncProgressRef.current = (options) => {
      applyProgress(options?.jumpedChapterIndex);
      if (!options?.settle) return;
      clearSettleTimers();
      if (typeof window.requestAnimationFrame === 'function') {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          applyProgress();
        });
      }
      for (const delayMs of [220, 480]) {
        const timerId = window.setTimeout(() => {
          settleTimers.delete(timerId);
          applyProgress();
        }, delayMs);
        settleTimers.add(timerId);
      }
    };

    progressEl.setAttribute('data-progress-driven', 'js');

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const syncReducedMotion = () => {
      if (mediaQuery?.matches) {
        progressEl.setAttribute('data-reduced-motion', 'true');
      } else {
        progressEl.removeAttribute('data-reduced-motion');
      }
    };

    syncReducedMotion();
    applyProgress();

    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    if (mediaQuery && typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', syncReducedMotion);
    }

    return () => {
      syncProgressRef.current = null;
      cancelScrollRaf();
      clearSettleTimers();
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
      if (mediaQuery && typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', syncReducedMotion);
      }
    };
  }, [hasChapters, audioResetKey, firstChapterId, chapterCount]);

  useEffect(() => {
    if (isDateOnly || !doc || doc.chapters.length === 0) return;
    if (viewMode !== 'continuous') return;
    if (typeof IntersectionObserver === 'undefined') return;

    const chapterIds = doc.chapters.map((chapter) => chapter.id);
    const visibleRatios = new Map<ReadingChapterId, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute('data-chapter-id') as ReadingChapterId | null;
          if (!id) continue;
          visibleRatios.set(id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        let bestId: ReadingChapterId | null = null;
        let bestRatio = 0;
        for (const id of chapterIds) {
          const ratio = visibleRatios.get(id) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        if (bestId) {
          setActiveChapterId(bestId);
        }
        syncProgressRef.current?.();
      },
      {
        rootMargin: '-12% 0px -65% 0px',
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      },
    );

    for (const id of chapterIds) {
      const el = document.getElementById(`chapter-${id}`);
      if (el) observer.observe(el);
    }

    return () => {
      observer.disconnect();
    };
  }, [isDateOnly, doc, viewMode]);

  const fullReadingSpeechText = useMemo(
    () => (!isDateOnly && doc ? buildFullReadingSpeechText(doc) : ''),
    [isDateOnly, doc],
  );

  const totalReadingMinutes = useMemo(() => {
    if (isDateOnly || !doc) return 0;
    return doc.chapters.reduce(
      (sum, chapter) => sum + estimateChapterMinutes(chapter as DeepChapterDocumentV2),
      0,
    );
  }, [isDateOnly, doc]);

  useEffect(() => {
    if (!initialChapterId || isDateOnly || !doc || doc.chapters.length === 0) return;
    const exists = doc.chapters.some((c) => c.id === initialChapterId);
    if (exists) {
      setActiveChapterId(initialChapterId);
    }
    onConsumeInitialChapter?.();
  }, [initialChapterId, isDateOnly, doc, onConsumeInitialChapter]);

  const handleJumpToChapter = (chapterId: ReadingChapterId, chapterIndex: number) => {
    setActiveChapterId(chapterId);
    playPaperTurnSafe();
    const hint = CHAPTER_COMPANION_HINTS[chapterId];
    if (hint) {
      emitTienSinhMood(hint.mood, hint.message, 6000);
    }
    const scrollToChapter = () => {
      const sectionEl = document.getElementById(`chapter-${chapterId}`);
      if (!sectionEl) return;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      sectionEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      const headingEl =
        document.getElementById(`continuous-chapter-heading-${chapterId}`) ??
        sectionEl.querySelector<HTMLElement>('h2');
      headingEl?.focus({ preventScroll: true });
    };
    if (typeof globalThis.requestAnimationFrame === 'function') {
      globalThis.requestAnimationFrame(scrollToChapter);
    } else {
      globalThis.setTimeout(scrollToChapter, 0);
    }
    syncProgressRef.current?.({ jumpedChapterIndex: chapterIndex, settle: true });
  };

  if (isDateOnly) {
    return (
      <DateReadingSection
        bundle={bundle}
        doc={doc}
        activeAudioId={activeAudioId}
        onActiveAudioChange={setActiveAudioId}
        audioResetKey={audioResetKey}
        onOpenRectification={onOpenRectification}
        onOpenBaziLiuyao={onOpenBaziLiuyao}
      />
    );
  }

  const birthHour = describeBirthHour(profile);
  const calendarBasis = formatHeroCalendarBasis(bundle.temporal, birthHour.showClock);

  if (!doc) {
    return (
      <article data-testid="plain-reading-view" aria-label="Luận giải" className={COLUMN_CLASS}>
        <header data-testid="plain-hero-verdict" className="space-y-3">
          <p className={EYEBROW_CLASS}>Luận lá số</p>
          {calendarBasis && (
            <p
              data-testid="plain-hero-calendar-basis"
              className="mono m-0 text-[13px] font-medium leading-snug text-[var(--ink-secondary)]"
            >
              {calendarBasis}
            </p>
          )}
          <h1 className="vm-plain-heading">Lá số {bundle.activeSheet.cucNameVi}</h1>
          <p className="vm-plain-prose text-[var(--ink-secondary)]">
            Bài luận giải 6 chương đang chờ dữ liệu từ máy chủ. Bạn vẫn có thể xem Toàn bàn 12 cung
            hoặc bảng Tứ Trụ Bát Tự ngay bên dưới.
          </p>
        </header>
        {bundle.activeSheet.silo !== 'nam-phai' && (
          <section
            data-testid="plain-silo-scope-note"
            aria-label="Phạm vi nguồn theo hệ phái"
            className="vm-silo-scope-note"
          >
            <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">
              Đang xem hệ phái {bundle.activeSheet.siloLabelVi}
            </p>
            <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
              Bài luận 6 chương sâu hiện đối chiếu trực tiếp từ Tử Vi Đẩu Số Tân Biên (Nam Phái) và
              không trộn quy tắc chéo sang hệ phái khác. Bạn có thể xem chi tiết 12 cung trên Toàn
              bàn hoặc mở phần Bát Tự độc lập.
            </p>
          </section>
        )}
        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => {
              playPaperTurnSafe();
              emitTienSinhMood(
                'explaining',
                'Chạm vào từng cung trên bàn 12 cung để xem ý nghĩa đời thường.',
                6000,
              );
              onOpenBoard();
            }}
            className="vm-plain-link"
          >
            <Grid2X2 size={16} aria-hidden="true" />
            <span>Mở Toàn bàn 12 cung</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playPaperTurnSafe();
              emitTienSinhMood(
                'explaining',
                'Đối chiếu thêm bốn trụ Bát Tự để xem ngũ hành cân bằng.',
                6000,
              );
              onOpenBaziLiuyao();
            }}
            className="vm-plain-link"
          >
            <Layers size={16} aria-hidden="true" />
            <span>Xem Bát Tự</span>
          </button>
        </div>
      </article>
    );
  }

  const takeaways = doc.hero.keyTakeawaysVi.slice(0, 3);
  const showBasisMeta =
    Boolean(doc.hero.chartBasisMetaVi?.trim()) &&
    normalizeComparableText(doc.hero.chartBasisMetaVi) !==
      normalizeComparableText(doc.hero.subtitleVi);

  return (
    <article
      id="reading-document"
      ref={readingArticleRef}
      data-testid="plain-reading-view"
      aria-label="Luận giải"
      className={COLUMN_CLASS}
    >
      <div data-testid="plain-quick-read" className="space-y-4">
        <header data-testid="plain-hero-verdict" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`m-0 ${EYEBROW_CLASS}`}>LUẬN LÁ SỐ</p>
            <div
              role="group"
              className="vm-reading-mode-toggle"
              aria-label="Chế độ giọng đọc"
            >
              <button
                type="button"
                aria-pressed={readingMode === 'plain'}
                className={`min-h-[44px] ${readingMode === 'plain' ? 'is-active' : ''}`}
                onClick={() => {
                  playPaperTurnSafe();
                  setReadingMode('plain');
                  onReadingModeChange?.('plain');
                }}
              >
                Dễ hiểu
              </button>
              <button
                type="button"
                aria-pressed={readingMode === 'expert'}
                className={`min-h-[44px] ${readingMode === 'expert' ? 'is-active' : ''}`}
                onClick={() => {
                  playPaperTurnSafe();
                  setReadingMode('expert');
                  onReadingModeChange?.('expert');
                }}
              >
                Chuyên sâu
              </button>
            </div>
            {doc.chapters.length > 0 && (
              <span
                data-testid="plain-reading-time-badge"
                className="vm-reading-time-badge"
              >
                <Clock size={13} aria-hidden="true" className="shrink-0" />
                <span>
                  ~{totalReadingMinutes} phút đọc · {doc.chapters.length} chương sâu
                </span>
              </span>
            )}
          </div>
          {calendarBasis && (
            <p
              data-testid="plain-hero-calendar-basis"
              className="mono m-0 text-[13px] font-medium leading-snug text-[var(--ink-secondary)]"
            >
              {calendarBasis}
            </p>
          )}
          {!birthHour.showClock && (
            <p className="m-0 text-sm text-[var(--ink-secondary)]">{birthHour.label}</p>
          )}
          <h1 className="vm-plain-heading">
            {renderInlineBold(doc.hero.verdictHeadlineVi ?? doc.hero.headlineVi)}
          </h1>
          {doc.hero.subtitleVi &&
            (readingMode === 'expert' ||
              !(doc.hero.quickFacts && doc.hero.quickFacts.length > 0)) && (
              <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
                {doc.hero.subtitleVi}
              </p>
            )}
          {showBasisMeta && (
            <p data-testid="plain-hero-basis-meta" className="vm-hero-basis-meta">
              {doc.hero.chartBasisMetaVi}
            </p>
          )}
        </header>

        <ReadingAudioPlayer
          id="full-reading"
          label="Nghe toàn bộ bài luận"
          text={fullReadingSpeechText}
          variant="bar"
          activeAudioId={activeAudioId}
          onActiveAudioChange={setActiveAudioId}
          resetKey={audioResetKey}
          testId="reading-audio-full"
        />

        <div
          role="group"
          data-testid="reading-view-mode-toggle"
          className="vm-view-mode-toggle"
          aria-label="Chế độ xem chương"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'focused'}
            className={`min-h-[44px] ${viewMode === 'focused' ? 'is-active' : ''}`}
            onClick={() => {
              playPaperTurnSafe();
              setViewMode('focused');
            }}
          >
            Từng chương
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'continuous'}
            className={`min-h-[44px] ${viewMode === 'continuous' ? 'is-active' : ''}`}
            onClick={() => {
              playPaperTurnSafe();
              setViewMode('continuous');
            }}
          >
            Cuộn liền mạch
          </button>
        </div>

        {doc.hero.quickFacts && doc.hero.quickFacts.length > 0 ? (
          <section
            data-testid="plain-summary-card"
            aria-label="Điểm nổi bật"
            className="vm-quick-facts"
          >
            <div data-testid="plain-hero-takeaways" className="contents">
              {doc.hero.quickFacts.slice(0, 4).map((fact) => (
                <div key={`${fact.labelVi}-${fact.valueVi}`} className="vm-quick-fact-chip">
                  <span>{fact.labelVi}</span>
                  <strong>{fact.valueVi}</strong>
                </div>
              ))}
            </div>
          </section>
        ) : takeaways.length > 0 ? (
          <section
            data-testid="plain-summary-card"
            className="vm-summary-card border-l-2 border-l-[var(--vermilion-anchor)]"
          >
            <p data-testid="plain-hero-takeaways" className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              {takeaways.join(' · ')}
            </p>
          </section>
        ) : null}

        <div
          data-testid="plain-summary-actions"
          className="vm-summary-actions mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 pr-16 sm:pr-0"
        >
          <button
            type="button"
            onClick={() => {
              playPaperTurnSafe();
              emitTienSinhMood(
                'explaining',
                'Chạm vào từng cung trên bàn 12 cung để xem ý nghĩa đời thường.',
                6000,
              );
              onOpenBoard();
            }}
            className="vm-plain-link min-h-[44px] min-w-[44px]"
          >
            <Grid2X2 size={16} aria-hidden="true" />
            <span>Mở Toàn bàn 12 cung</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playPaperTurnSafe();
              emitTienSinhMood(
                'explaining',
                'Đối chiếu thêm bốn trụ Bát Tự để xem ngũ hành cân bằng.',
                6000,
              );
              onOpenBaziLiuyao();
            }}
            className="vm-plain-link min-h-[44px] min-w-[44px]"
          >
            <Layers size={16} aria-hidden="true" />
            <span>Xem Bát Tự</span>
          </button>
        </div>

        {onChangeSilo && (
          <SchoolSwitcherBar
            activeSilo={bundle.activeSheet.silo}
            schoolLens={activeSchoolLens}
            onChangeSilo={onChangeSilo}
            onOpenComparison={onOpenSchoolCompare}
            defaultLensOpen={Boolean(activeSchoolLens)}
          />
        )}
      </div>

      {(doc.siloBoundaryNoteVi || doc.silo !== 'nam-phai') && (
        <section
          data-testid="plain-silo-scope-note"
          aria-label="Phạm vi nguồn theo hệ phái"
          className="vm-silo-scope-note"
        >
          <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">
            Đang xem hệ phái {bundle.activeSheet.siloLabelVi}
          </p>
          <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
            {doc.siloBoundaryNoteVi ??
              'Bài luận 6 chương sâu hiện đối chiếu trực tiếp từ Tử Vi Đẩu Số Tân Biên (Nam Phái) và không trộn quy tắc chéo sang hệ phái khác. Bạn có thể xem chi tiết 12 cung trên Toàn bàn hoặc mở phần Bát Tự độc lập.'}
          </p>
        </section>
      )}

      {doc.chapters.length > 0 && (
        <nav
          data-testid="plain-chapter-nav"
          aria-label="Mục lục 6 chương"
          className="vm-chapter-nav"
        >
          <div
            className="vm-chapter-nav-track"
            role={viewMode === 'focused' ? 'tablist' : undefined}
            aria-label={viewMode === 'focused' ? 'Chọn chương luận giải' : undefined}
          >
            {doc.chapters.map((chapter, idx) => {
              const isActive = activeChapterId === chapter.id;
              const shortLabel = CHAPTER_NAV_SHORT_LABELS[chapter.id] ?? chapter.titleVi;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  data-testid={`chapter-jump-${chapter.id}`}
                  aria-current={viewMode === 'continuous' && isActive ? 'location' : undefined}
                  role={viewMode === 'focused' ? 'tab' : undefined}
                  aria-selected={viewMode === 'focused' ? isActive : undefined}
                  aria-controls={viewMode === 'focused' ? `chapter-${chapter.id}` : undefined}
                  tabIndex={viewMode === 'focused' ? (isActive ? 0 : -1) : undefined}
                  title={chapter.titleVi}
                  className={`vm-chapter-jump-btn${isActive ? ' is-active' : ''}`}
                  onClick={() => handleJumpToChapter(chapter.id, idx)}
                  onKeyDown={(e) => {
                    if (viewMode !== 'focused') return;
                    const count = doc.chapters.length;
                    let nextIdx: number | null = null;
                    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % count;
                    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + count) % count;
                    else if (e.key === 'Home') nextIdx = 0;
                    else if (e.key === 'End') nextIdx = count - 1;
                    if (nextIdx !== null) {
                      e.preventDefault();
                      const nextChapter = doc.chapters[nextIdx]!;
                      handleJumpToChapter(nextChapter.id, nextIdx);
                      document
                        .querySelector<HTMLButtonElement>(`[data-testid="chapter-jump-${nextChapter.id}"]`)
                        ?.focus();
                    }
                  }}
                >
                  <span aria-hidden="true" className="vm-chapter-jump-index mono">
                    0{idx + 1}
                  </span>
                  <span className="vm-chapter-jump-title">{shortLabel}</span>
                </button>
              );
            })}
          </div>
          <div
            ref={readingProgressRef}
            aria-hidden="true"
            data-testid="reading-scroll-progress"
            className="vm-reading-progress-bar"
            style={{
              width: '0%',
              opacity: 0,
              visibility: viewMode === 'continuous' ? 'visible' : 'hidden',
            }}
          />
        </nav>
      )}

      <div data-testid="plain-life-cards-grid" className="space-y-9">
        {(viewMode === 'continuous'
          ? doc.chapters
          : doc.chapters.filter((chapter) => chapter.id === (activeChapterId ?? doc.chapters[0]?.id))
        ).map((chapter) => {
          const index = doc.chapters.findIndex((item) => item.id === chapter.id);
          return (
            <ChapterSection
              key={chapter.id}
              chapter={chapter as DeepChapterDocumentV2}
              index={index}
              tanBienBirthContext={chapter.id === 'ban-than' ? doc.tanBienBirthContext : undefined}
              groundedReading={chapter.topic ? bundle.groundedReadings?.[chapter.topic] : undefined}
              enhanceToken={bundle.enhanceToken}
              aiEnhancementAvailable={bundle.aiEnhancementAvailable}
              activeAudioId={activeAudioId}
              onActiveAudioChange={setActiveAudioId}
              audioResetKey={audioResetKey}
              bundle={bundle}
              report={report}
              readingMode={readingMode}
            />
          );
        })}
      </div>

      {viewMode === 'focused' && activeChapterId && (
        <footer className="vm-chapter-footer" aria-label="Điều hướng chương">
          {(() => {
            const index = doc.chapters.findIndex((chapter) => chapter.id === activeChapterId);
            const previous = index > 0 ? doc.chapters[index - 1] : null;
            const next = index >= 0 && index < doc.chapters.length - 1 ? doc.chapters[index + 1] : null;
            return (
              <>
                <button
                  type="button"
                  className="vm-chapter-footer-btn min-h-[44px]"
                  disabled={!previous}
                  onClick={() => previous && handleJumpToChapter(previous.id, index - 1)}
                >
                  ← Chương trước
                </button>
                <button
                  type="button"
                  className="vm-chapter-footer-btn min-h-[44px]"
                  disabled={!next}
                  onClick={() => next && handleJumpToChapter(next.id, index + 1)}
                >
                  Chương tiếp →
                </button>
              </>
            );
          })()}
        </footer>
      )}

      {doc.methodologyFooterVi && (
        <footer
          data-testid="plain-methodology-footer"
          className="border-t border-[var(--border-fine)] pt-5 text-[13px] leading-relaxed text-[var(--ink-muted)]"
        >
          {doc.methodologyFooterVi}
        </footer>
      )}

      <InlineStarRatingBar chartContext={feedbackChartContext} />
    </article>
  );
}
