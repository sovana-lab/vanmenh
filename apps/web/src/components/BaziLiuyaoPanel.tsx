import { useEffect } from 'react';
import { useReducedMotion } from 'motion/react';
import { ensureClassicalCjkFont } from '../lib/loadClassicalCjkFont';
import type { LiuyaoLineValue, WebBaziViewModel, WebLiuyaoViewModel } from '../types/viewModels';
import {
  BaziFourPillarsSection,
  BaziMissingPrompt,
} from './bazi-liuyao/BaziFourPillarsSection';

export function preloadLiuyaoJournal(): void {
  // No-op in Web v1: Lục Hào UI is decoupled from Web v1 Bát Tự (backend remains available for MCP).
}

export interface BaziLiuyaoPanelProps {
  bazi: WebBaziViewModel;
  liuyao?: WebLiuyaoViewModel;
  castMode?: 'mai-hoa' | 'coin-cast';
  onCastMaiHoa?: () => void;
  onCastThreeCoins?: () => void;
  onReplayLiuyaoLines?: (lines: readonly LiuyaoLineValue[]) => void;
  showScholarlyXRay?: boolean;
  defaultLiuyaoOpen?: boolean;
  hasBirthDate?: boolean;
  isInvariantOnly?: boolean;
  onOpenCalibration?: () => void;
  mode?: 'realm5' | 'stacked' | 'bazi-only';
  activeSection?: 'gieo-que' | 'bat-tu';
  onChangeSection?: (section: 'gieo-que' | 'bat-tu') => void;
  revealDetailTrigger?: number;
}

/**
 * Web v1 Bát Tự Panel (decoupled from Lục Hào divination UI on Web;
 * backend Lục Hào engine remains intact for Remote MCP).
 */
export function BaziLiuyaoPanel({
  bazi,
  showScholarlyXRay = false,
  hasBirthDate = true,
  isInvariantOnly = false,
  onOpenCalibration,
}: BaziLiuyaoPanelProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());

  useEffect(() => {
    void ensureClassicalCjkFont();
  }, []);

  const effectiveScoreBps =
    bazi.strengthBreakdown?.effectiveDayMasterScoreBps ?? bazi.dayMasterScoreBps;
  const scorePct = (effectiveScoreBps / 100).toFixed(1);
  const strengthRatio = Math.min(1, Math.max(0.04, effectiveScoreBps / 10000));
  const isBorderlineStrength = effectiveScoreBps >= 4600 && effectiveScoreBps <= 5400;

  return (
    <div data-testid="bazi-standalone-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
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

      {hasBirthDate ? (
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
          mode="bazi-only"
          onOpenCalibration={onOpenCalibration}
          onSwitchToLiuyao={() => {}}
        />
      )}
    </div>
  );
}
