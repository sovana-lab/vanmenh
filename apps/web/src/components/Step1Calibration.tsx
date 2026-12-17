import { type BirthProfileState } from '../lib/urlState';
import type { WebTemporalViewModel } from '../types/viewModels';
import { LazyBirthProfileForm } from './studio/LazyBirthProfileForm';

interface Step1CalibrationProps {
  profile: BirthProfileState;
  temporal: WebTemporalViewModel | null;
  isLunarDivergentVnCn: boolean;
  showScholarlyXRay?: boolean;
  showChartPreview?: boolean;
  inlineNotice?: string | null;
  onToggleChartPreview?: () => void;
  onCloseTray?: () => void;
  onSealChargeChange?: (progress: number) => void;
  onUpdateProfile: (patch: Partial<BirthProfileState>) => void;
  onSelectPreset: (presetProfile: BirthProfileState) => void;
  onResetBlank?: () => void;
  onProceedStep2: () => void;
  onSkipToStep3: () => void;
}

export function Step1Calibration({
  profile,
  temporal,
  isLunarDivergentVnCn,
  showScholarlyXRay = false,
  showChartPreview = false,
  inlineNotice = null,
  onToggleChartPreview,
  onCloseTray,
  onSealChargeChange,
  onUpdateProfile,
  onSelectPreset,
  onResetBlank,
  onProceedStep2,
  onSkipToStep3,
}: Step1CalibrationProps) {
  return (
    <LazyBirthProfileForm
      variant="onboarding"
      profile={profile}
      temporal={temporal}
      isLunarDivergentVnCn={isLunarDivergentVnCn}
      showScholarlyXRay={showScholarlyXRay}
      showChartPreview={showChartPreview}
      inlineNotice={inlineNotice}
      onToggleChartPreview={onToggleChartPreview}
      onCloseTray={onCloseTray}
      onSealChargeChange={onSealChargeChange}
      onUpdateProfile={onUpdateProfile}
      onSelectPreset={onSelectPreset}
      onResetBlank={onResetBlank}
      onProceedStep2={onProceedStep2}
      onSkipToStep3={onSkipToStep3}
    />
  );
}
