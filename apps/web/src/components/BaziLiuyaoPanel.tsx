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
  /** 'realm5' renders the explicit segmented tab switch (Tứ Trụ Bát Tự | Gieo Quẻ Lục Hào); 'stacked' renders both; 'bazi-only' renders only Bát Tự. */
  mode?: 'realm5' | 'stacked' | 'bazi-only';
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

  const showBazi = mode === 'stacked' || mode === 'bazi-only' || currentSection === 'bat-tu';
  const showLiuyao =
    Boolean(liuyao) && mode !== 'bazi-only' && (mode === 'stacked' || currentSection === 'gieo-que');

  return (
    <div
      data-testid={mode === 'bazi-only' ? 'bazi-standalone-panel' : 'bazi-liuyao-panel'}
      style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}
    >
      {/* Realm V Segmented Mode Switcher (Tứ Trụ Bát Tự | Gieo Quẻ Lục Hào) */}
      {mode === 'realm5' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.65rem',
            paddingBottom: '0.65rem',
            borderBottom: '1px solid var(--border-fine)',
          }}
        >
          <h1 className="vm-section-title" style={{ fontSize: '1.25rem' }}>
            {currentSection === 'gieo-que' ? 'Gieo Quẻ Lục Hào' : 'Tứ Trụ Bát Tự'}
          </h1>
          <div
            className="vm-tab-list vm-realm5-tabs"
            role="tablist"
            aria-label="Chuyển đổi Tứ Trụ Bát Tự và Gieo Quẻ Lục Hào"
            style={{ borderBottom: 'none', paddingBottom: 0 }}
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
        </div>
      )}

      {mode === 'bazi-only' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.65rem',
            paddingBottom: '0.65rem',
            borderBottom: '1px solid var(--border-fine)',
          }}
        >
          <h1 className="vm-section-title" style={{ fontSize: '1.25rem' }}>
            Tứ Trụ Bát Tự
          </h1>
        </div>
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
          mode={mode === 'realm5' ? 'realm5' : 'stacked'}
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
