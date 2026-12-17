import { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Compass, X } from 'lucide-react';
import type { PalaceReadingDetailV2 } from '../../../../../shared/contracts/index.js';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { buildPalaceEverydayCues } from '../../lib/everydaySymbolism';
import { ensureClassicalCjkFont } from '../../lib/loadClassicalCjkFont';
import { getStarElement } from '../../lib/starMetadata';
import type {
  WebExpertPalaceScore,
  WebPalaceViewModel,
  WebProvenanceChip,
  WebZiweiSheetViewModel,
} from '../../types/viewModels';
import {
  PalaceDetailContent,
  buildMasterPalaceOverview,
  formatCueStarLabel,
  formatHumanAnnualLabel,
  scoreTierBadgeClass,
  scoreTierColor,
} from '../studio/PalaceDetailContent';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '../ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '../ui/drawer';

export interface DualLayerPalaceSheetProps {
  palace: WebPalaceViewModel | null;
  sheet: WebZiweiSheetViewModel;
  palaceScore?: WebExpertPalaceScore | null;
  palaceReading?: PalaceReadingDetailV2 | null;
  provenanceChips?: WebProvenanceChip[];
  showScholarlyXRay?: boolean;
  onSelectBranch?: (branchIndex: number) => void;
  onPrevPalace?: () => void;
  onNextPalace?: () => void;
  onClose: () => void;
}

const PALACE_PLAIN_TITLES: Readonly<Record<string, string>> = {
  Mệnh: 'Bản thân & Khí chất',
  'Phụ Mẫu': 'Cha mẹ & Bậc tiền bối',
  'Phúc Đức': 'Tinh thần & Nếp nhà',
  'Điền Trạch': 'Nhà cửa & Tài sản tích lũy',
  'Quan Lộc': 'Công việc & Đường nghề',
  'Nô Bộc': 'Bạn bè & Cộng sự',
  'Giao Hữu': 'Bạn bè & Cộng sự',
  'Thiên Di': 'Ra ngoài & Môi trường xã hội',
  'Tật Ách': 'Nhịp sinh hoạt & Sức khỏe',
  'Tài Bạch': 'Tiền bạc & Cách chi tiêu',
  'Tử Tức': 'Con cái & Thế hệ sau',
  'Phu Thê': 'Tình cảm & Bạn đời',
  'Huynh Đệ': 'Anh chị em & Đồng trang lứa',
};

function DualLayerBody({
  palace,
  sheet,
  palaceScore,
  palaceReading,
  provenanceChips,
  showScholarlyXRay,
  onSelectBranch,
}: {
  palace: WebPalaceViewModel;
  sheet: WebZiweiSheetViewModel;
  palaceScore?: WebExpertPalaceScore | null;
  palaceReading?: PalaceReadingDetailV2 | null;
  provenanceChips?: WebProvenanceChip[];
  showScholarlyXRay?: boolean;
  onSelectBranch?: (branchIndex: number) => void;
}) {
  const [showScholarly, setShowScholarly] = useState(false);

  useEffect(() => {
    setShowScholarly(false);
  }, [palace.branchIndex]);

  useEffect(() => {
    if (showScholarly) {
      void ensureClassicalCjkFont();
    }
  }, [showScholarly]);

  const isPhiTinh = sheet.silo === 'bac-phai-phi-tinh';
  const isTatAch = palace.palaceName === 'Tật Ách';
  const oppositePalace = sheet.palacesByBranch[(palace.branchIndex + 6) % 12];
  const everydayCues = isTatAch ? null : buildPalaceEverydayCues(palace, { isPhiTinh });
  const masterOverview = buildMasterPalaceOverview(
    palace,
    everydayCues,
    oppositePalace,
    palaceReading ?? null,
  );
  const stripRedundantDisclaimer = (text: string): string =>
    text
      .replace(/\s*Không bảo đảm mức tài sản\.?/gi, '')
      .replace(/\s*Kết quả chỉ mang tính tham khảo\.?/gi, '')
      .trim();
  const cleanLeadVi = stripRedundantDisclaimer(masterOverview.leadVi);
  const normText = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const leadNorm = normText(cleanLeadVi);
  const distinctNotes = (palaceReading?.notes ?? []).filter((note) => {
    const mNorm = normText(stripRedundantDisclaimer(note.meaningVi));
    if (!mNorm) return false;
    return !leadNorm.includes(mNorm.slice(0, Math.min(48, mNorm.length)));
  });
  const hasAuxWeave =
    palace.palaceName !== 'Tật Ách' &&
    (masterOverview.catItems.length > 0 || masterOverview.satItems.length > 0);
  const targetYear = sheet.luuNienSummary?.targetYear;

  return (
    <div className="flex flex-col gap-5 pt-3 pb-4">
      {/* CALIBRATED CLASSICAL SCORE + BREAKDOWN + HUMAN 2026 BADGE (Visible Immediately!) */}
      {palaceScore && (
        <section
          aria-label="Chỉ số tổng hợp cung"
          data-testid="dual-sheet-score-card"
          className="flex flex-col gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/80 px-3.5 py-2.5"
        >
          <div className="flex items-center justify-between flex-wrap gap-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="mono text-sm font-bold text-[var(--ink-deep)]">
                {palaceScore.score}/100
              </span>
              <span className={scoreTierBadgeClass(palaceScore.tierVi)}>
                {palaceScore.tierVi}
              </span>
            </div>
            {(typeof palaceScore.annualDelta === 'number' ||
              Boolean(palaceScore.annualBreakdown?.labelVi)) && (
              <span
                data-testid="palace-annual-badge"
                className={`mono vm-badge ${
                  (palaceScore.annualDelta ?? 0) > 0
                    ? 'vm-badge-consensus'
                    : (palaceScore.annualDelta ?? 0) < 0
                      ? 'vm-badge-vermilion'
                      : ''
                }`}
              >
                {formatHumanAnnualLabel(palaceScore, targetYear)}
              </span>
            )}
          </div>
          <div className="vm-score-track" aria-hidden="true">
            <div
              className="vm-score-fill"
              style={{
                width: `${Math.max(4, Math.min(100, palaceScore.score))}%`,
                background: scoreTierColor(palaceScore.tierVi),
              }}
            />
          </div>
          {palaceScore.breakdown && palaceScore.breakdown.factorsVi.length > 0 && (
            <div
              data-testid="palace-score-breakdown"
              className="flex flex-wrap gap-1.5 pt-1"
              aria-label="Cấu phần điểm cung"
            >
              {palaceScore.breakdown.factorsVi.map((factor, idx) => (
                <span
                  key={`${idx}-${factor}`}
                  className="inline-flex items-center rounded-full border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {factor}
                </span>
              ))}
            </div>
          )}
          {palaceScore.annualBreakdown && palaceScore.annualBreakdown.triggersVi.length > 0 && (
            <div
              data-testid="palace-annual-triggers"
              className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-[var(--ink-secondary)]"
            >
              <span className="font-semibold text-[var(--ink-deep)]">
                Kích hoạt năm {palaceScore.annualYear ?? targetYear ?? ''}:
              </span>
              {palaceScore.annualBreakdown.triggersVi.map((trig, idx) => (
                <span
                  key={`${idx}-${trig}`}
                  className="inline-flex items-center rounded-full border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {trig}
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {/* LAYER 1 (TOP): Ý NGHĨA ĐỜI THƯỜNG — THẦY BÓI ĐỌC VANH VÁCH */}
      <section aria-label="Ý nghĩa đời thường" data-testid="palace-plain-layer" className="space-y-3.5">
        <div
          data-testid="palace-master-overview"
          className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/55 p-3.5 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]">
              <Compass size={14} aria-hidden="true" />
              <span>Tổng quan cung</span>
            </span>
            {!isTatAch && !isPhiTinh && palace.trangSinhLabel?.trim() && (
              <span
                data-testid="dual-sheet-trang-sinh-badge"
                className={`vm-badge elem-${getStarElement(palace.trangSinhLabel.trim(), palace.branchIndex)}`}
                title="Vòng Tràng Sinh tại bản cung"
              >
                Vòng Tràng Sinh · {palace.trangSinhLabel.trim()}
              </span>
            )}
          </div>

          <p className="m-0 text-[15.5px] leading-[1.72] text-[var(--ink-deep)] max-w-[62ch]">
            {cleanLeadVi}
          </p>

          {hasAuxWeave && (
            <p className="m-0 text-[14px] leading-[1.68] text-[var(--ink-secondary)] max-w-[62ch]">
              Ngoài chính tinh, tại chi {palace.branchVi}{' '}
              {masterOverview.catItems.length > 0 && (
                <>
                  có Cát/Phụ tinh{' '}
                  {masterOverview.catItems.map((item, idx) => (
                    <span key={`dual-weave-cat-${item.starName}`}>
                      {idx > 0 ? ', ' : ''}
                      <strong className="text-[var(--ink-deep)]">{formatCueStarLabel(item)}</strong>
                    </span>
                  ))}{' '}
                  trợ lực
                </>
              )}
              {masterOverview.catItems.length > 0 && masterOverview.satItems.length > 0
                ? '; đồng thời cần lưu ý '
                : masterOverview.satItems.length > 0
                  ? 'có các sao cần lưu ý gồm '
                  : ''}
              {masterOverview.satItems.map((item, idx) => (
                <span key={`dual-weave-sat-${item.starName}`}>
                  {idx > 0 ? ', ' : ''}
                  <strong className="text-[var(--ink-deep)]">{formatCueStarLabel(item)}</strong>
                </span>
              ))}
              {masterOverview.satItems.length > 0 ? ' — xem chi tiết từng sao bên dưới.' : ' — xem luận từng sao bên dưới.'}
            </p>
          )}
        </div>

        {/* Sao lưu động năm đang xem */}
        {!isTatAch && !isPhiTinh && palace.luuDongTinh.length > 0 && (
          <div
            data-testid="dual-sheet-luu-dong-tinh"
            className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/65 px-3.5 py-2.5 flex flex-wrap items-center gap-1.5"
          >
            <span className="text-xs font-semibold text-[var(--ink-deep)] mr-1">
              {targetYear ? `Sao lưu động năm ${targetYear}:` : 'Sao lưu động:'}
            </span>
            {palace.luuDongTinh.map((st, idx) => (
              <span
                key={`dual-ldt-${st}-${idx}`}
                className={`vm-badge elem-${getStarElement(st.replace(/^(Lưu\s+|L\.)/i, '').trim(), palace.branchIndex)}`}
              >
                {st}
              </span>
            ))}
          </div>
        )}

        {/* Cát tinh, Phụ tinh & Sát tinh — Ứng tượng đời thường */}
        {!isTatAch &&
          everydayCues &&
          (everydayCues.catAuxItems.length > 0 ||
            everydayCues.satAuxItems.length > 0 ||
            Boolean(everydayCues.comboNoteVi)) && (
          <div
            data-testid="dual-sheet-everyday-cues"
            className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2.5"
          >
            <h3 className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-deep)] flex items-center gap-1.5">
              <BookOpen size={14} aria-hidden="true" className="text-[var(--vermilion-ink)]" />
              <span>Cát tinh · Phụ tinh · Sát tinh đời thực</span>
            </h3>
            {everydayCues.catAuxItems.length > 0 && (
              <div>
                <div className="mono mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--jade-ink)]">
                  Cát &amp; Phụ tinh trợ lực ({everydayCues.catAuxItems.length})
                </div>
                <ul className="m-0 pl-4 space-y-1.5 text-[13.5px] leading-relaxed text-[var(--ink-deep)]">
                  {everydayCues.catAuxItems.map((item) => (
                    <li key={`cat-${item.starName}`}>
                      <strong>{formatCueStarLabel(item)}:</strong> {item.cueVi}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {everydayCues.satAuxItems.length > 0 && (
              <div>
                <div className="mono mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--vermilion-ink)]">
                  Sát tinh &amp; Điểm cần hóa giải ({everydayCues.satAuxItems.length})
                </div>
                <ul className="m-0 pl-4 space-y-1.5 text-[13.5px] leading-relaxed text-[var(--ink-deep)]">
                  {everydayCues.satAuxItems.map((item) => (
                    <li key={`sat-${item.starName}`}>
                      <strong>{formatCueStarLabel(item)}:</strong> {item.cueVi}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {everydayCues.comboNoteVi && (
              <p className="m-0 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-deep)]">
                {everydayCues.comboNoteVi}
              </p>
            )}
          </div>
        )}

        {palaceReading?.vcdNoticeVi && (
          <p className="m-0 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-recessed)]/70 px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {palaceReading.vcdNoticeVi}
          </p>
        )}

        {palaceReading?.culturalScopeNoteVi && (
          <p className="m-0 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {palaceReading.culturalScopeNoteVi}
          </p>
        )}

        {distinctNotes.length > 0 && (
          <ul className="m-0 space-y-2.5 pl-5 text-[14.5px] leading-[1.68] text-[var(--ink-secondary)] max-w-[62ch]">
            {distinctNotes.map((note) => (
              <li key={note.id}>
                <strong className="text-[var(--ink-deep)]">{note.term}: </strong>
                {stripRedundantDisclaimer(note.meaningVi)}
                {note.practicalCueVi ? ` ${stripRedundantDisclaimer(note.practicalCueVi)}` : ''}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* LAYER 2 (BOTTOM): CƠ SỞ HỌC THUẬT & CỔ THƯ (Collapsible) */}
      <section
        aria-label="Cơ sở học thuật và cổ thư"
        className="border-t border-[var(--hairline-subtle,var(--border-fine))] pt-4"
      >
        <button
          type="button"
          data-testid="palace-scholarly-toggle"
          aria-expanded={showScholarly}
          onClick={() => setShowScholarly((v) => !v)}
          className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <BookOpen size={15} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
            <span>Cơ sở học thuật &amp; Cổ thư</span>
          </span>
          {showScholarly ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>

        {showScholarly && (
          <div data-testid="palace-scholarly-layer" className="mt-4">
            <PalaceDetailContent
              palace={palace}
              sheet={sheet}
              palaceScore={palaceScore}
              palaceReading={palaceReading}
              provenanceChips={provenanceChips}
              showScholarlyXRay={showScholarlyXRay || showScholarly}
              readingMode="expert"
              hideHeader
              onSelectBranch={onSelectBranch}
            />
          </div>
        )}
      </section>
    </div>
  );
}

function DualLayerStepper({
  palace,
  sheet,
  onPrev,
  onNext,
  isMobile,
}: {
  palace: WebPalaceViewModel;
  sheet: WebZiweiSheetViewModel;
  onPrev: () => void;
  onNext: () => void;
  isMobile: boolean;
}) {
  const totalPalaces = sheet.palacesByBranch.length || 12;
  const prevBranch = (palace.branchIndex + totalPalaces - 1) % totalPalaces;
  const nextBranch = (palace.branchIndex + 1) % totalPalaces;
  const prevPalace = sheet.palacesByBranch[prevBranch] ?? null;
  const nextPalace = sheet.palacesByBranch[nextBranch] ?? null;

  return (
    <nav
      data-testid="dual-layer-stepper"
      aria-label="Chuyển giữa 12 cung"
      className={`dual-layer-stepper${
        isMobile
          ? ' shrink-0 bg-[var(--bg-surface)] px-4 pt-2.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] border-t border-[var(--border-fine)]'
          : ''
      }`}
    >
      <button
        type="button"
        data-testid="palace-stepper-prev"
        className="dual-layer-stepper-btn"
        style={{ minHeight: '44px' }}
        title={prevPalace ? `Cung trước: Cung ${prevPalace.palaceName} (${prevPalace.branchVi})` : 'Cung trước'}
        onClick={onPrev}
      >
        <span aria-hidden="true">←</span>
        <span>Cung trước</span>
        {prevPalace && (
          <span className="sr-only">
            {`: Cung ${prevPalace.palaceName} (${prevPalace.branchVi})`}
          </span>
        )}
      </button>

      <span
        data-testid="palace-stepper-position"
        className="dual-layer-stepper-pos"
        aria-live="polite"
      >
        {palace.branchVi} · {palace.branchIndex + 1}/{totalPalaces}
      </span>

      <button
        type="button"
        data-testid="palace-stepper-next"
        className="dual-layer-stepper-btn"
        style={{ minHeight: '44px' }}
        title={nextPalace ? `Cung tiếp: Cung ${nextPalace.palaceName} (${nextPalace.branchVi})` : 'Cung tiếp'}
        onClick={onNext}
      >
        <span>Cung tiếp</span>
        <span aria-hidden="true">→</span>
        {nextPalace && (
          <span className="sr-only">
            {`: Cung ${nextPalace.palaceName} (${nextPalace.branchVi})`}
          </span>
        )}
      </button>
    </nav>
  );
}

export function DualLayerPalaceSheet({
  palace,
  sheet,
  palaceScore = null,
  palaceReading = null,
  provenanceChips = [],
  showScholarlyXRay = false,
  onSelectBranch,
  onPrevPalace,
  onNextPalace,
  onClose,
}: DualLayerPalaceSheetProps) {
  const isDesktop = useIsDesktop();
  const isOpen = palace !== null;

  const titleText = palace
    ? PALACE_PLAIN_TITLES[palace.palaceName] ?? `Cung ${palace.palaceName}`
    : '';
  const subtitleText = palace
    ? `Cung ${palace.palaceName} · ${palace.stemVi} ${palace.branchVi}`
    : '';

  const totalPalaces = sheet.palacesByBranch.length || 12;
  const canStep = Boolean(palace && (onPrevPalace || onNextPalace || onSelectBranch));
  const handlePrev = () => {
    if (!palace) return;
    if (onPrevPalace) {
      onPrevPalace();
    } else if (onSelectBranch) {
      onSelectBranch((palace.branchIndex + totalPalaces - 1) % totalPalaces);
    }
  };
  const handleNext = () => {
    if (!palace) return;
    if (onNextPalace) {
      onNextPalace();
    } else if (onSelectBranch) {
      onSelectBranch((palace.branchIndex + 1) % totalPalaces);
    }
  };

  if (isDesktop) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        {palace && (
          <DialogContent
            hideCloseButton
            data-testid="palace-dual-sheet"
            className="left-auto right-0 top-0 bottom-0 translate-x-0 translate-y-0 h-dvh max-h-dvh w-full max-w-[540px] rounded-none rounded-l-2xl border-l border-[var(--border-strong)] bg-[var(--bg-surface)] p-0 flex flex-col overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--hairline-subtle,var(--border-fine))] px-6 py-5 shrink-0">
              <div className="min-w-0">
                <DialogTitle className="font-display text-2xl font-bold text-[var(--ink-deep)]">
                  {titleText}
                </DialogTitle>
                <DialogDescription className="mt-1 text-sm text-[var(--ink-muted)]">
                  {subtitleText}
                </DialogDescription>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng ngăn giải nghĩa cung"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="relative flex-1 min-h-0 flex flex-col">
              <div
                aria-hidden="true"
                data-testid="palace-sheet-scroll-fade"
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-3 bg-gradient-to-b from-[var(--bg-surface,var(--bg-elevated,var(--bg-canvas)))] to-transparent"
              />
              <div className="flex-1 min-h-0 overflow-y-auto px-6 pb-8">
                <DualLayerBody
                  palace={palace}
                  sheet={sheet}
                  palaceScore={palaceScore}
                  palaceReading={palaceReading}
                  provenanceChips={provenanceChips}
                  showScholarlyXRay={showScholarlyXRay}
                  onSelectBranch={onSelectBranch}
                />
              </div>
            </div>
            {canStep && (
              <DualLayerStepper
                palace={palace}
                sheet={sheet}
                onPrev={handlePrev}
                onNext={handleNext}
                isMobile={false}
              />
            )}
          </DialogContent>
        )}
      </Dialog>
    );
  }

  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {palace && (
        <DrawerContent
          flexLayout
          data-testid="mobile-palace-vaul-drawer"
          className="max-h-[90dvh]"
        >
          <DrawerHeader className="shrink-0 flex-row items-start justify-between gap-3 px-4 pt-0.5 pb-3">
            <div className="min-w-0">
              <DrawerTitle className="text-xl">{titleText}</DrawerTitle>
              <DrawerDescription>{subtitleText}</DrawerDescription>
            </div>
            <button
              type="button"
              aria-label="Đóng ngăn giải nghĩa cung"
              onClick={onClose}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] cursor-pointer"
            >
              <X size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </DrawerHeader>
          <div className="relative flex-1 min-h-0 flex flex-col">
            <div
              aria-hidden="true"
              data-testid="mobile-palace-scroll-fade"
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-3 bg-gradient-to-b from-[var(--bg-surface,var(--bg-elevated,var(--bg-canvas)))] to-transparent"
            />
            <div
              data-testid="mobile-palace-scroll-body"
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-5"
            >
              <DualLayerBody
                palace={palace}
                sheet={sheet}
                palaceScore={palaceScore}
                palaceReading={palaceReading}
                provenanceChips={provenanceChips}
                showScholarlyXRay={showScholarlyXRay}
                onSelectBranch={onSelectBranch}
              />
            </div>
          </div>
          {canStep && (
            <DualLayerStepper
              palace={palace}
              sheet={sheet}
              onPrev={handlePrev}
              onNext={handleNext}
              isMobile={true}
            />
          )}
        </DrawerContent>
      )}
    </Drawer>
  );
}
