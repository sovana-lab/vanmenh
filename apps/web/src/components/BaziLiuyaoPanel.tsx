import { lazy, useEffect, useState, type ComponentType } from 'react';
import { Coins, Columns3 } from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import { ensureClassicalCjkFont } from '../lib/loadClassicalCjkFont';
import { sacredAudio } from '../lib/sacredAudio';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import type { LiuyaoLineValue, WebBaziViewModel, WebLiuyaoViewModel } from '../types/viewModels';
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

export interface BaziLiuyaoPanelProps {
  bazi: WebBaziViewModel;
  liuyao: WebLiuyaoViewModel;
  castMode: 'mai-hoa' | 'coin-cast';
  onCastMaiHoa: () => void;
  onCastThreeCoins: () => void;
  onReplayLiuyaoLines?: (lines: readonly LiuyaoLineValue[]) => void;
  showScholarlyXRay?: boolean;
  defaultLiuyaoOpen?: boolean;
  hasBirthDate?: boolean;
  isInvariantOnly?: boolean;
  onOpenCalibration?: () => void;
  /** 'realm5' renders the explicit segmented tab switch (Gieo Quẻ | Tứ Trụ); 'stacked' keeps both for Step 3 2D tab. */
  mode?: 'realm5' | 'stacked';
  activeSection?: 'gieo-que' | 'bat-tu';
  onChangeSection?: (section: 'gieo-que' | 'bat-tu') => void;
  /** Incremented when an external dock button explicitly casts 3 coins so the 6-line table reveals immediately. */
  revealDetailTrigger?: number;
}

export function BaziLiuyaoPanel({
  bazi,
  liuyao,
  castMode,
  onCastMaiHoa,
  onCastThreeCoins,
  onReplayLiuyaoLines,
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
  const [internalSection, setInternalSection] = useState<'gieo-que' | 'bat-tu'>(
    defaultLiuyaoOpen ? 'gieo-que' : hasBirthDate ? 'bat-tu' : 'gieo-que',
  );
  // A completed coin cast remounts with the new bundle; retain its open table.
  // The initial, time-based reading still starts with its details collapsed.
  const [detailTableOpen, setDetailTableOpen] = useState(castMode === 'coin-cast');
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
    if (onChangeSection) {
      onChangeSection(next);
    } else {
      setInternalSection(next);
    }
  };

  const showLiuyao = mode === 'stacked' || currentSection === 'gieo-que';
  const showBazi = mode === 'stacked' || currentSection === 'bat-tu';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* Realm V Segmented Mode Switcher (Gieo Quẻ Chu Dịch | Tứ Trụ Bát Tự) */}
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
            {currentSection === 'gieo-que' ? 'Gieo Quẻ Chu Dịch' : 'Tứ Trụ Bát Tự'}
          </h1>
          <div className="vm-tab-list vm-realm5-tabs" role="tablist" aria-label="Chuyển đổi Gieo Quẻ và Tứ Trụ Bát Tự" style={{ borderBottom: 'none', paddingBottom: 0 }}>
            <button
              type="button"
              role="tab"
              aria-selected={currentSection === 'gieo-que'}
              tabIndex={currentSection === 'gieo-que' ? 0 : -1}
              className={`vm-tab-btn ${currentSection === 'gieo-que' ? 'active' : ''}`}
              onClick={() => handleSwitchSection('gieo-que')}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, 0, 2, (nextIdx) =>
                  handleSwitchSection(nextIdx === 0 ? 'gieo-que' : 'bat-tu'),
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
              <span>Gieo Quẻ Chu Dịch</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={currentSection === 'bat-tu'}
              tabIndex={currentSection === 'bat-tu' ? 0 : -1}
              className={`vm-tab-btn ${currentSection === 'bat-tu' ? 'active' : ''}`}
              onClick={() => handleSwitchSection('bat-tu')}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, 1, 2, (nextIdx) =>
                  handleSwitchSection(nextIdx === 0 ? 'gieo-que' : 'bat-tu'),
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
          </div>
        </div>
      )}

      {/* In Realm V: show active tab only; never render bogus 1995-01-01 Bát Tự when !hasBirthDate */}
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
      {showLiuyao && (
        <LiuyaoDivinationSection
          liuyao={liuyao}
          castMode={castMode}
          mode={mode}
          hasBirthDate={hasBirthDate}
          inquiryTopic={inquiryTopic}
          onChangeInquiryTopic={setInquiryTopic}
          detailTableOpen={detailTableOpen}
          onToggleDetailTable={() => setDetailTableOpen((open) => !open)}
          onOpenDetailTable={() => setDetailTableOpen(true)}
          onCastMaiHoa={onCastMaiHoa}
          onCastThreeCoins={onCastThreeCoins}
          onReplayLiuyaoLines={onReplayLiuyaoLines}
          JournalComponent={JournalComponent}
        />
      )}
    </div>
  );
}
