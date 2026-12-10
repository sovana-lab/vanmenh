import { lazy, Suspense, useState } from 'react';
import { BookMarked, BookOpen, Compass, Maximize2, MessageSquareText, Minimize2, Sparkles } from 'lucide-react';
import type { RectificationAnswerInput } from '../../lib/apiClient';
import { cn } from '../../lib/cn';
import type { ReadingModeId } from '../../lib/readingPrefs';
import type { BirthProfileState } from '../../lib/urlState';
import type { WebFullBundle } from '../../types/viewModels';
import { AiExternalQuestionContext, type ExternalAiQuestion } from '../expert/AiThaySoCard';
import { ExpertOverviewTab } from '../expert/ExpertOverviewTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { PalaceDetailContent } from './PalaceDetailContent';

const ExpertHandbookTab = lazy(() =>
  import('../expert/ExpertHandbookTab').then((m) => ({ default: m.ExpertHandbookTab })),
);
const ExpertQaTab = lazy(() =>
  import('../expert/ExpertQaTab').then((m) => ({ default: m.ExpertQaTab })),
);

export type InspectorTabId = 'tong-quan' | 'cung' | 'sau-chuong' | 'hoi-chuyen-gia';

export interface LiveReadingInspectorProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
  selectedBranch: number | null;
  activeTab: InspectorTabId;
  isFocused: boolean;
  showFocusToggle?: boolean;
  readingMode?: ReadingModeId;
  onChangeReadingMode?: (mode: ReadingModeId) => void;
  onOpenGlossary?: () => void;
  rectAnswers?: readonly RectificationAnswerInput[];
  rectStatus?: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
  copiedDossierToast?: boolean;
  onChangeTab: (tab: InspectorTabId) => void;
  onToggleFocus: () => void;
  onSelectBranch: (branchIndex: number) => void;
  onCopyDossier: () => void;
  onGoToRectification: () => void;
  onOpenXRay: () => void;
  onChangeTargetYear?: (year: number) => void;
}

export function LiveReadingInspector({
  profile,
  bundle,
  selectedBranch,
  activeTab,
  isFocused,
  showFocusToggle = true,
  readingMode = 'plain',
  onChangeReadingMode,
  onOpenGlossary,
  rectAnswers = [],
  rectStatus = null,
  copiedDossierToast = false,
  onChangeTab,
  onToggleFocus,
  onSelectBranch,
  onCopyDossier,
  onGoToRectification,
  onOpenXRay,
  onChangeTargetYear,
}: LiveReadingInspectorProps) {
  const sheet = bundle.activeSheet;
  const resolvedBranch = selectedBranch ?? (sheet.menhBranch >= 0 ? sheet.menhBranch : 0);
  const activePalace =
    sheet.palacesByBranch.find((p) => p.branchIndex === resolvedBranch) ??
    sheet.palacesByBranch[0] ??
    null;
  const activePalaceScore =
    activePalace && bundle.expertReport?.palaceScores
      ? bundle.expertReport.palaceScores.find((s) => s.branchIndex === activePalace.branchIndex) ?? null
      : null;

  const [externalAiQuestion, setExternalAiQuestion] = useState<ExternalAiQuestion | null>(null);

  const handleInspectFromReport = (branchIndex: number) => {
    onSelectBranch(branchIndex);
    onChangeTab('cung');
  };

  const handleAskAboutPalace = (_palaceName: string, suggestedQuestion: string) => {
    setExternalAiQuestion((prev) => ({
      text: suggestedQuestion,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    onChangeTab('hoi-chuyen-gia');
  };

  return (
    <section
      data-testid="reading-inspector"
      aria-label="Ngăn Luận Giải Đồng Bộ"
      className={cn(
        'vm-print-hide @container overflow-x-clip min-w-0 flex flex-col bg-[var(--bg-surface)] text-[var(--ink-deep)] sm:rounded-xl sm:border sm:border-[var(--border-fine)] sm:shadow-[var(--shadow-card)]',
        isFocused
          ? 'is-inspector-focused mx-auto w-full max-w-4xl'
          : 'is-inspector-split lg:sticky lg:top-2.5 lg:max-h-[calc(100dvh-1.25rem)]',
      )}
    >
      <Tabs
        value={activeTab}
        onValueChange={(v) => onChangeTab(v as InspectorTabId)}
        className="flex flex-col min-h-0 h-full"
      >
        <TooltipProvider delayDuration={250}>
          <div
            className={cn(
              'flex flex-col border-b border-[var(--border-fine)] px-2 sm:px-2.5 py-1 shrink-0 bg-[var(--bg-surface)] sm:rounded-t-xl',
              isFocused
                ? 'md:flex-row md:items-center md:justify-between gap-1.5 md:gap-2 min-h-[40px]'
                : 'gap-1',
            )}
          >
            <TabsList
              className={cn(
                'flex flex-wrap lg:flex-nowrap min-w-0 justify-start border-0 bg-transparent p-0 gap-0.5 rounded-none',
                isFocused ? 'flex-1' : 'w-full justify-between overflow-hidden',
              )}
            >
              <TabsTrigger
                value="tong-quan"
                className={cn(
                  'gap-1 rounded-none border-0 border-b-2 border-transparent bg-transparent py-1 font-medium text-[var(--ink-secondary)] shadow-none hover:text-[var(--ink-deep)] data-[state=active]:border-0 data-[state=active]:border-b-2 data-[state=active]:border-[var(--vermilion-anchor)] data-[state=active]:bg-transparent data-[state=active]:text-[var(--vermilion-ink)] data-[state=active]:shadow-none data-[state=active]:font-semibold whitespace-nowrap min-w-0 min-h-[44px]',
                  isFocused
                    ? 'px-2 text-[12px] shrink-0 lg:min-h-[34px]'
                    : 'px-1 text-[11.5px] shrink lg:min-h-[30px]',
                )}
              >
                <Sparkles size={13} aria-hidden="true" className="hidden 2xl:inline shrink-0" />
                <span className="truncate">Bắt Mạch</span>
              </TabsTrigger>
              <TabsTrigger
                value="cung"
                className={cn(
                  'gap-1 rounded-none border-0 border-b-2 border-transparent bg-transparent py-1 font-medium text-[var(--ink-secondary)] shadow-none hover:text-[var(--ink-deep)] data-[state=active]:border-0 data-[state=active]:border-b-2 data-[state=active]:border-[var(--vermilion-anchor)] data-[state=active]:bg-transparent data-[state=active]:text-[var(--vermilion-ink)] data-[state=active]:shadow-none data-[state=active]:font-semibold whitespace-nowrap min-w-0 min-h-[44px]',
                  isFocused
                    ? 'px-2 text-[12px] shrink-0 lg:min-h-[34px]'
                    : 'px-1 text-[11.5px] shrink lg:min-h-[30px]',
                )}
              >
                <Compass size={13} aria-hidden="true" className="hidden 2xl:inline shrink-0" />
                <span
                  className={cn('truncate', isFocused ? 'max-w-[110px]' : 'max-w-[72px]')}
                  title={activePalace ? `Cung ${activePalace.palaceName}` : 'Cung Đang Chọn'}
                >
                  {activePalace ? `Cung ${activePalace.palaceName}` : 'Cung Đang Chọn'}
                </span>
              </TabsTrigger>
              <TabsTrigger
                value="sau-chuong"
                aria-label="6 Chương Sâu"
                title="6 Chương Sâu"
                className={cn(
                  'gap-1 rounded-none border-0 border-b-2 border-transparent bg-transparent py-1 font-medium text-[var(--ink-secondary)] shadow-none hover:text-[var(--ink-deep)] data-[state=active]:border-0 data-[state=active]:border-b-2 data-[state=active]:border-[var(--vermilion-anchor)] data-[state=active]:bg-transparent data-[state=active]:text-[var(--vermilion-ink)] data-[state=active]:shadow-none data-[state=active]:font-semibold whitespace-nowrap min-w-0 min-h-[44px]',
                  isFocused
                    ? 'px-2 text-[12px] shrink-0 lg:min-h-[34px]'
                    : 'px-1 text-[11.5px] shrink lg:min-h-[30px]',
                )}
              >
                <BookOpen size={13} aria-hidden="true" className="hidden 2xl:inline shrink-0" />
                <span className="truncate">6 Chương</span>
              </TabsTrigger>
              <TabsTrigger
                value="hoi-chuyen-gia"
                aria-label="Hỏi Chuyên Gia"
                title="Hỏi Chuyên Gia"
                className={cn(
                  'gap-1 rounded-none border-0 border-b-2 border-transparent bg-transparent py-1 font-medium text-[var(--ink-secondary)] shadow-none hover:text-[var(--ink-deep)] data-[state=active]:border-0 data-[state=active]:border-b-2 data-[state=active]:border-[var(--vermilion-anchor)] data-[state=active]:bg-transparent data-[state=active]:text-[var(--vermilion-ink)] data-[state=active]:shadow-none data-[state=active]:font-semibold whitespace-nowrap min-w-0 min-h-[44px]',
                  isFocused
                    ? 'px-2 text-[12px] shrink-0 lg:min-h-[34px]'
                    : 'px-1 text-[11.5px] shrink lg:min-h-[30px]',
                )}
              >
                <MessageSquareText size={13} aria-hidden="true" className="hidden 2xl:inline shrink-0" />
                <span className="truncate">Chuyên Gia</span>
              </TabsTrigger>
            </TabsList>

            <div
              className={cn(
                'flex items-center justify-between gap-1 shrink-0',
                isFocused
                  ? 'md:justify-end'
                  : 'pt-1 border-t border-[var(--border-fine)]/60',
              )}
            >
              <div
                role="radiogroup"
                aria-label="Chế độ đọc luận giải"
                data-testid="inspector-reading-mode-toggle"
                className="inline-flex items-center rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-0.5 gap-0.5 min-w-0"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={readingMode === 'plain'}
                  data-testid="reading-mode-plain-btn"
                  onClick={() => onChangeReadingMode?.('plain')}
                  className={cn(
                    'inline-flex min-h-[44px] lg:min-h-[26px] lg:h-[26px] items-center justify-center rounded-[4px] px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer',
                    readingMode === 'plain'
                      ? 'bg-[var(--bg-surface)] text-[var(--vermilion-ink)] shadow-2xs ring-1 ring-[var(--vermilion-border)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
                  )}
                >
                  Dễ hiểu
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={readingMode === 'expert'}
                  data-testid="reading-mode-expert-btn"
                  onClick={() => onChangeReadingMode?.('expert')}
                  className={cn(
                    'inline-flex min-h-[44px] lg:min-h-[26px] lg:h-[26px] items-center justify-center rounded-[4px] px-2 py-0.5 text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer',
                    readingMode === 'expert'
                      ? 'bg-[var(--bg-surface)] text-[var(--ink-deep)] shadow-2xs ring-1 ring-[var(--border-strong)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
                  )}
                >
                  Chuyên sâu
                </button>
              </div>

              <div className="inline-flex items-center gap-0.5 shrink-0">
                {onOpenGlossary && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        data-testid="inspector-glossary-btn"
                        onClick={onOpenGlossary}
                        aria-label="Mở Từ điển Hán-Việt"
                        title="Tra cứu thuật ngữ Hán-Việt"
                        className={cn(
                          'inline-flex min-h-[44px] min-w-[44px] lg:min-h-[28px] lg:min-w-[28px] lg:h-7 shrink-0 items-center justify-center gap-1 rounded-md border border-transparent bg-transparent px-1.5 text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] whitespace-nowrap cursor-pointer',
                          isFocused && 'lg:w-7 2xl:w-auto 2xl:px-2',
                        )}
                      >
                        <BookMarked size={13} aria-hidden="true" className="shrink-0 text-[var(--vermilion-ink)]" />
                        <span className={cn(isFocused ? 'hidden 2xl:inline' : 'inline')}>Từ điển</span>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Tra cứu thuật ngữ Hán-Việt</TooltipContent>
                  </Tooltip>
                )}

                {showFocusToggle && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        data-testid="inspector-focus-toggle"
                        aria-pressed={isFocused}
                        aria-label={isFocused ? 'Thu gọn về chế độ Chia đôi' : 'Mở rộng trình đọc tập trung'}
                        title={isFocused ? 'Thu gọn về chế độ Chia đôi' : 'Mở rộng trình đọc tập trung'}
                        onClick={onToggleFocus}
                        className={cn(
                          'inline-flex min-h-[44px] min-w-[44px] lg:min-h-[28px] lg:min-w-[28px] lg:h-7 shrink-0 items-center justify-center gap-1 rounded-md border border-transparent bg-transparent px-1.5 text-[11.5px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer',
                          !isFocused && 'lg:w-7',
                        )}
                      >
                        {isFocused ? (
                          <>
                            <Minimize2 size={13} aria-hidden="true" />
                            <span className="hidden sm:inline">Chia đôi</span>
                          </>
                        ) : (
                          <Maximize2 size={13} aria-hidden="true" />
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {isFocused ? 'Thu gọn về chế độ Chia đôi' : 'Mở rộng trình đọc tập trung'}
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>
            </div>
          </div>
        </TooltipProvider>

        <AiExternalQuestionContext.Provider value={externalAiQuestion}>
        <div className={cn('px-4 py-4 sm:p-5 pb-16 lg:pb-14', !isFocused && 'lg:overflow-y-auto lg:flex-1')}>
          <TabsContent value="tong-quan" className="m-0">
            {bundle.expertReport && (
              <ExpertOverviewTab
                bundle={bundle}
                report={bundle.expertReport}
                readingMode={readingMode}
                onSwitchToExpert={() => onChangeReadingMode?.('expert')}
                onInspectPalace={handleInspectFromReport}
                onGoToHandbook={() => onChangeTab('sau-chuong')}
                onGoToQa={() => onChangeTab('hoi-chuyen-gia')}
                onGoToRectification={onGoToRectification}
                onChangeTargetYear={onChangeTargetYear}
              />
            )}
          </TabsContent>

          <TabsContent value="cung" className="m-0">
            {activePalace ? (
              <PalaceDetailContent
                palace={activePalace}
                sheet={sheet}
                palaceScore={activePalaceScore}
                provenanceChips={bundle.allProvenanceChips}
                readingMode={readingMode}
                onSelectBranch={(b) => {
                  onSelectBranch(b);
                  onChangeTab('cung');
                }}
                onAskAboutPalace={handleAskAboutPalace}
              />
            ) : (
              <div className="rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-4 text-sm text-[var(--ink-secondary)]">
                Chưa khóa giờ sinh nên tạm ẩn chi tiết 12 cung. Hãy dùng Bắt Mạch hoặc Khảo Giờ Sinh.
              </div>
            )}
          </TabsContent>

          <TabsContent value="sau-chuong" className="m-0">
            {bundle.expertReport && (
              <Suspense
                fallback={
                  <div className="p-4 text-sm text-[var(--ink-muted)]">
                    Đang mở Luận Giải Sâu (6 Chương)...
                  </div>
                }
              >
                <ExpertHandbookTab
                  bundle={bundle}
                  report={bundle.expertReport}
                  readingMode={readingMode}
                  onSwitchToExpert={() => onChangeReadingMode?.('expert')}
                  onInspectPalace={handleInspectFromReport}
                  onCopyDossier={onCopyDossier}
                  copiedToast={copiedDossierToast}
                  onGoToRectification={onGoToRectification}
                  onOpenXRay={onOpenXRay}
                />
              </Suspense>
            )}
          </TabsContent>

          <TabsContent value="hoi-chuyen-gia" className="m-0">
            {bundle.expertReport && (
              <Suspense
                fallback={
                  <div className="p-4 text-sm text-[var(--ink-muted)]">
                    Đang mở Hỏi Chuyên Gia...
                  </div>
                }
              >
                <ExpertQaTab
                  profile={profile}
                  bundle={bundle}
                  report={bundle.expertReport}
                  readingMode={readingMode}
                  rectAnswers={rectAnswers}
                  rectStatus={rectStatus}
                  onInspectPalace={handleInspectFromReport}
                />
              </Suspense>
            )}
          </TabsContent>
        </div>
        </AiExternalQuestionContext.Provider>
      </Tabs>
    </section>
  );
}

export default LiveReadingInspector;
