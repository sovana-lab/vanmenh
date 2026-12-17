import { lazy, useEffect, useState, type ComponentType } from 'react';
import { Coins, Columns3 } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import { ensureClassicalCjkFont } from '../lib/loadClassicalCjkFont';
import { useLiuyaoFocusContext } from '../lib/liuyaoFocusContext';
import { sacredAudio } from '../lib/sacredAudio';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import type {
  LiuyaoFocusRelative,
  LiuyaoLineValue,
  WebBaziViewModel,
  WebLiuyaoViewModel,
} from '../types/viewModels';
import type { LiuyaoJournalPanelProps } from './LiuyaoJournalPanel';
import {
  BaziFourPillarsSection,
  BaziMissingPrompt,
} from './bazi-liuyao/BaziFourPillarsSection';
import { LiuyaoDivinationSection } from './bazi-liuyao/LiuyaoDivinationSection';

// ponytail: keep LiuyaoJournalPanel + liuyaoJournal in a separate lazy chunk (~0 B in entry index-*.js),
// while caching the resolved module once preloaded so post-reload rendering has zero Suspense race.
let resolvedJournalComponent: ComponentType<LiuyaoJournalPanelProps> | null = null;
let journalLoaderPromise: Promise<{ default: ComponentType<LiuyaoJournalPanelProps> }> | null = null;

function loadLiuyaoJournalChunk(): Promise<{ default: ComponentType<LiuyaoJournalPanelProps> }> {
  if (!journalLoaderPromise) {
    journalLoaderPromise = import('./LiuyaoJournalPanel')
      .then((mod) => {
        resolvedJournalComponent = mod.LiuyaoJournalPanel;
        return { default: mod.LiuyaoJournalPanel };
      })
      .catch((err) => {
        journalLoaderPromise = null;
        lazyJournalComponent = lazy(loadLiuyaoJournalChunk);
        throw err;
      });
  }
  return journalLoaderPromise;
}

export function preloadLiuyaoJournal(): void {
  void loadLiuyaoJournalChunk().catch(() => {
    // Swallow transient preload failures so no unhandledrejection fires; next retry re-imports cleanly
  });
}

let lazyJournalComponent = lazy(loadLiuyaoJournalChunk);

const NOOP = () => {};

export interface BaziLiuyaoPanelProps {
  bazi: WebBaziViewModel;
  liuyao?: WebLiuyaoViewModel;
  castMode?: 'mai-hoa' | 'coin-cast';
  onCastMaiHoa?: () => void;
  onCastThreeCoins?: () => void;
  onReplayLiuyaoLines?: (
    lines: readonly LiuyaoLineValue[],
    meta?: { createdAtMs?: number; focusRelative?: string },
  ) => void;
  focusRelative?: LiuyaoFocusRelative | null;
  onChangeFocusRelative?: (next: LiuyaoFocusRelative | null) => void;
  showScholarlyXRay?: boolean;
  defaultLiuyaoOpen?: boolean;
  hasBirthDate?: boolean;
  isInvariantOnly?: boolean;
  onOpenCalibration?: () => void;
  /** 'realm5' renders the explicit segmented tab switch (Tứ Trụ Bát Tự | Gieo Quẻ Lục Hào); 'stacked' renders both; 'bazi-only' renders only Bát Tự; 'liuyao-only' renders only Lục Hào. */
  mode?: 'realm5' | 'stacked' | 'bazi-only' | 'liuyao-only';
  activeSection?: 'gieo-que' | 'bat-tu';
  onChangeSection?: (section: 'gieo-que' | 'bat-tu') => void;
  /** Incremented when an external dock button explicitly casts 3 coins so the 6-line table reveals immediately. */
  revealDetailTrigger?: number;
}

export function BaziLiuyaoPanel({
  bazi,
  liuyao,
  castMode = 'mai-hoa',
  onCastMaiHoa = NOOP,
  onCastThreeCoins = NOOP,
  onReplayLiuyaoLines,
  focusRelative,
  onChangeFocusRelative,
  showScholarlyXRay = false,
  defaultLiuyaoOpen = false,
  hasBirthDate = true,
  isInvariantOnly = false,
  onOpenCalibration,
  mode = 'stacked',
  activeSection,
  onChangeSection,
  revealDetailTrigger = 0,
}: BaziLiuyaoPanelProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const focusCtx = useLiuyaoFocusContext();
  const effectiveFocusRelative = focusRelative !== undefined ? focusRelative : (focusCtx?.focusRelative ?? null);
  const effectiveOnChangeFocusRelative = onChangeFocusRelative ?? focusCtx?.onChangeFocusRelative;
  const [internalSection, setInternalSection] = useState<'gieo-que' | 'bat-tu'>(
    defaultLiuyaoOpen ? 'gieo-que' : hasBirthDate ? 'bat-tu' : 'gieo-que',
  );
  // Collapsed by default so users read the plain Vietnamese verdict first
  const [detailTableOpen, setDetailTableOpen] = useState(false);
  const [inquiryTopic, setInquiryTopic] = useState('');
  const [JournalComponent] = useState<ComponentType<LiuyaoJournalPanelProps>>(
    () => resolvedJournalComponent ?? lazyJournalComponent,
  );

  useEffect(() => {
    void ensureClassicalCjkFont();
  }, []);

  const currentSection = activeSection ?? internalSection;
  const effectiveScoreBps =
    bazi.strengthBreakdown?.effectiveDayMasterScoreBps ?? bazi.dayMasterScoreBps;
  const scorePct = (effectiveScoreBps / 100).toFixed(1);
  const strengthRatio = Math.min(1, Math.max(0.04, effectiveScoreBps / 10000));
  const isBorderlineStrength = effectiveScoreBps >= 4600 && effectiveScoreBps <= 5400;

  useEffect(() => {
    if (revealDetailTrigger > 0) {
      setDetailTableOpen(true);
    }
  }, [revealDetailTrigger]);

  const handleSwitchSection = (next: 'gieo-que' | 'bat-tu') => {
    sacredAudio.playWoodblockTap();
    setInternalSection(next);
    onChangeSection?.(next);
  };

  const showBazi =
    mode === 'stacked' ||
    mode === 'bazi-only' ||
    (mode === 'realm5' && currentSection === 'bat-tu');
  const showLiuyao =
    Boolean(liuyao) &&
    mode !== 'bazi-only' &&
    (mode === 'stacked' || mode === 'liuyao-only' || currentSection === 'gieo-que');

  const activeKicker =
    mode === 'liuyao-only' || (mode === 'realm5' && currentSection === 'gieo-que')
      ? 'LỤC HÀO CHU DỊCH · MAI HOA & 3 ĐỒNG XU'
      : 'TỨ TRỤ BÁT TỰ · TỬ BÌNH CHÂN THUYÊN';

  return (
    <div
      data-testid={
        mode === 'bazi-only'
          ? 'bazi-standalone-panel'
          : mode === 'liuyao-only'
            ? 'liuyao-standalone-panel'
            : 'bazi-liuyao-panel'
      }
      style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}
    >
      {/* Realm V Editorial Header + Compact Segmented Switcher (Tứ Trụ Bát Tự | Gieo Quẻ Lục Hào) */}
      {mode === 'realm5' && (
        <header
          data-testid="realm5-editorial-header"
          className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-fine)] pb-3.5"
        >
          <div className="min-w-0">
            <p
              data-testid="realm5-editorial-kicker"
              className="m-0 mb-1 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]"
            >
              {activeKicker}
            </p>
            <h1
              className="vm-section-title m-0"
              style={{ fontSize: 'clamp(1.35rem, 1.15rem + 0.7vw, 1.65rem)', lineHeight: 1.3 }}
            >
              {currentSection === 'gieo-que' ? 'Gieo Quẻ Lục Hào' : 'Tứ Trụ Bát Tự'}
            </h1>
          </div>
          <div
            className="vm-tab-list vm-realm5-tabs rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 p-1"
            role="tablist"
            aria-label="Chuyển đổi Tứ Trụ Bát Tự và Gieo Quẻ Lục Hào"
            style={{ borderBottom: '1px solid var(--border-fine)', paddingBottom: '0.25rem' }}
          >
            <button
              type="button"
              role="tab"
              aria-selected={currentSection === 'bat-tu'}
              tabIndex={currentSection === 'bat-tu' ? 0 : -1}
              className={`vm-tab-btn ${currentSection === 'bat-tu' ? 'active' : ''}`}
              style={{ minHeight: '44px' }}
              onClick={() => handleSwitchSection('bat-tu')}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, 0, 2, (nextIdx) =>
                  handleSwitchSection(nextIdx === 0 ? 'bat-tu' : 'gieo-que'),
                )
              }
            >
              {currentSection === 'bat-tu' && (
                <m.span
                  layoutId="realm5-section-pill"
                  className="vm-tab-pill"
                  transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 30 }}
                />
              )}
              <Columns3 size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Tứ Trụ Bát Tự</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={currentSection === 'gieo-que'}
              tabIndex={currentSection === 'gieo-que' ? 0 : -1}
              className={`vm-tab-btn ${currentSection === 'gieo-que' ? 'active' : ''}`}
              style={{ minHeight: '44px' }}
              onClick={() => handleSwitchSection('gieo-que')}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, 1, 2, (nextIdx) =>
                  handleSwitchSection(nextIdx === 0 ? 'bat-tu' : 'gieo-que'),
                )
              }
            >
              {currentSection === 'gieo-que' && (
                <m.span
                  layoutId="realm5-section-pill"
                  className="vm-tab-pill"
                  transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 30 }}
                />
              )}
              <Coins size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Gieo Quẻ Lục Hào</span>
            </button>
          </div>
        </header>
      )}

      {mode === 'bazi-only' && (
        <header className="flex flex-wrap items-end justify-between gap-2.5 border-b border-[var(--border-fine)] pb-3.5">
          <div className="min-w-0">
            <p className="m-0 mb-1 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]">
              TỨ TRỤ BÁT TỰ · TỬ BÌNH CHÂN THUYÊN
            </p>
            <h1
              className="vm-section-title m-0"
              style={{ fontSize: 'clamp(1.35rem, 1.15rem + 0.7vw, 1.65rem)', lineHeight: 1.3 }}
            >
              Tứ Trụ Bát Tự
            </h1>
          </div>
        </header>
      )}

      {mode === 'liuyao-only' && (
        <header className="flex flex-wrap items-end justify-between gap-2.5 border-b border-[var(--border-fine)] pb-3.5">
          <div className="min-w-0">
            <p className="m-0 mb-1 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]">
              LỤC HÀO CHU DỊCH · MAI HOA &amp; 3 ĐỒNG XU
            </p>
            <h1
              className="vm-section-title m-0"
              style={{ fontSize: 'clamp(1.35rem, 1.15rem + 0.7vw, 1.65rem)', lineHeight: 1.3 }}
            >
              Gieo Quẻ Lục Hào
            </h1>
          </div>
        </header>
      )}

      {/* Never render bogus 1995-01-01 Bát Tự when !hasBirthDate */}
      {showBazi &&
        (hasBirthDate ? (
          <BaziFourPillarsSection
            bazi={bazi}
            isInvariantOnly={isInvariantOnly}
            showScholarlyXRay={showScholarlyXRay}
            effectiveScoreBps={effectiveScoreBps}
            scorePct={scorePct}
            strengthRatio={strengthRatio}
            isBorderlineStrength={isBorderlineStrength}
            shouldReduceMotion={shouldReduceMotion}
          />
        ) : (
          <BaziMissingPrompt
            mode={mode}
            onOpenCalibration={onOpenCalibration}
            onSwitchToLiuyao={() => handleSwitchSection('gieo-que')}
          />
        ))}

      {showLiuyao && liuyao && (
        <LiuyaoDivinationSection
          liuyao={liuyao}
          castMode={castMode}
          mode={mode === 'stacked' ? 'stacked' : 'realm5'}
          hasBirthDate={hasBirthDate}
          inquiryTopic={inquiryTopic}
          onChangeInquiryTopic={setInquiryTopic}
          detailTableOpen={detailTableOpen}
          onToggleDetailTable={() => setDetailTableOpen((open) => !open)}
          onOpenDetailTable={() => setDetailTableOpen(true)}
          onCastMaiHoa={onCastMaiHoa}
          onCastThreeCoins={onCastThreeCoins}
          onReplayLiuyaoLines={onReplayLiuyaoLines}
          focusRelative={effectiveFocusRelative}
          onChangeFocusRelative={effectiveOnChangeFocusRelative}
          JournalComponent={JournalComponent}
        />
      )}
    </div>
  );
}
