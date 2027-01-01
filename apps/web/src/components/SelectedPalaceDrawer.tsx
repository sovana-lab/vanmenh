import { useRef } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import type { ReadingModeId } from '../lib/readingPrefs';
import { getStarElement } from '../lib/starMetadata';
import { useDialogA11y } from '../lib/useDialogA11y';
import type {
  FiveElementVi,
  WebExpertPalaceScore,
  WebExpertQaTopicId,
  WebPalaceViewModel,
  WebProvenanceChip,
  WebZiweiSheetViewModel,
} from '../types/viewModels';
import { openFloatingAiChat } from './expert/floatingChatBus';
import { PalaceDetailContent } from './studio/PalaceDetailContent';

export interface SelectedPalaceDrawerProps {
  palace: WebPalaceViewModel | null;
  sheet: WebZiweiSheetViewModel;
  palaceScore?: WebExpertPalaceScore | null;
  provenanceChips?: WebProvenanceChip[];
  showScholarlyXRay?: boolean;
  readingMode?: ReadingModeId;
  onSelectBranch?: (branchIndex: number) => void;
  onClose: () => void;
}

function resolveStarElement(
  starName: string,
  branchIndex: number,
  explicit?: FiveElementVi,
): FiveElementVi {
  if (explicit) return explicit;
  const normalized = starName.replace(/^(Lưu\s+|L\.)/i, '').trim();
  return getStarElement(normalized, branchIndex);
}

function mapPalaceToQaTopicId(palaceName: string): WebExpertQaTopicId {
  switch (palaceName) {
    case 'Quan Lộc':
      return 'cong-danh';
    case 'Tài Bạch':
      return 'tien-bac';
    case 'Phu Thê':
      return 'tinh-duyen';
    case 'Điền Trạch':
      return 'nha-dat';
    case 'Tật Ách':
      return 'suc-khoe';
    case 'Tử Tức':
      return 'con-cai';
    default:
      return 'nam-hien-tai';
  }
}

export function SelectedPalaceDrawer({
  palace,
  sheet,
  palaceScore = null,
  provenanceChips = [],
  showScholarlyXRay = false,
  readingMode = 'expert',
  onSelectBranch,
  onClose,
}: SelectedPalaceDrawerProps) {
  const shouldReduceMotion = useReducedMotion();
  const dialogRef = useRef<HTMLElement | null>(null);
  useDialogA11y(Boolean(palace), onClose, dialogRef);

  const isPhiTinh = sheet.silo === 'bac-phai-phi-tinh';

  return (
    <AnimatePresence>
      {palace && (
        <m.div
          className="vm-drawer-backdrop"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onClose();
            }
          }}
        >
          <m.aside
            ref={dialogRef}
            tabIndex={-1}
            className="vm-palace-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vm-palace-drawer-title"
            initial={shouldReduceMotion ? false : { y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { y: 16, opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '0.75rem',
                paddingBottom: '0.9rem',
                borderBottom: '1px solid var(--border-fine)',
              }}
            >
              <div>
                <h2 id="vm-palace-drawer-title" className="vm-section-title">
                  Cung {palace.palaceName} · {palace.stemVi} {palace.branchVi}
                </h2>
                <p className="vm-subtitle" style={{ fontSize: '0.875rem' }}>
                  Đại hạn {palace.daiHanStartAge}–{palace.daiHanEndAge} tuổi
                  {!isPhiTinh && (
                    <>
                      {' · '}
                      <span className={`elem-${resolveStarElement(palace.trangSinhLabel, palace.branchIndex)}`}>
                        {palace.trangSinhLabel}
                      </span>
                      {' · '}
                      <span className={`elem-${resolveStarElement(palace.thaiTueLabel, palace.branchIndex)}`}>
                        {palace.thaiTueLabel}
                      </span>
                      {palace.bacSyLabel ? (
                        <>
                          {' · '}
                          <span className={`elem-${resolveStarElement(palace.bacSyLabel, palace.branchIndex)}`}>
                            {palace.bacSyLabel}
                          </span>
                        </>
                      ) : null}
                    </>
                  )}
                  {isPhiTinh ? ` · Cung Can ${palace.stemVi}` : ''}
                </p>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                aria-label="Đóng ngăn giải nghĩa cung"
                style={{ minWidth: '44px', minHeight: '44px', padding: '0.5rem' }}
                onClick={onClose}
              >
                <X size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <PalaceDetailContent
              palace={palace}
              sheet={sheet}
              palaceScore={palaceScore}
              provenanceChips={provenanceChips}
              showScholarlyXRay={showScholarlyXRay}
              readingMode={readingMode}
              hideHeader
              onSelectBranch={onSelectBranch}
              onAskAboutPalace={(palaceName, suggestedQuestion) => {
                onClose();
                openFloatingAiChat({
                  prefillQuestion: suggestedQuestion,
                  topicId: mapPalaceToQaTopicId(palaceName),
                  chapterTitleVi: `Cung ${palaceName} (${palace.branchVi})`,
                });
              }}
            />
          </m.aside>
        </m.div>
      )}
    </AnimatePresence>
  );
}
