import { useEffect, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Sparkles, X } from 'lucide-react';
import type { PalaceReadingDetailV2 } from '../../../../../shared/contracts/index.js';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { ensureClassicalCjkFont } from '../../lib/loadClassicalCjkFont';
import type {
  WebExpertPalaceScore,
  WebPalaceViewModel,
  WebProvenanceChip,
  WebZiweiSheetViewModel,
} from '../../types/viewModels';
import { PalaceDetailContent } from '../studio/PalaceDetailContent';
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

function buildFallbackOverview(
  palace: WebPalaceViewModel,
  palaceScore?: WebExpertPalaceScore | null,
): string {
  if (palaceScore?.summaryVi) return palaceScore.summaryVi;
  const majors = palace.majorStars.length > 0 ? palace.majorStars : palace.borrowedMajorStars;
  const labels = majors
    .map((s) => (s.brightness ? `${s.name} (${s.brightness})` : s.name))
    .join(', ');
  if (palace.voChinhDieu) {
    return `Cung ${palace.palaceName} tại ${palace.branchVi} là cung Vô Chính Diệu${labels ? `, tham khảo sao đối cung (${labels})` : ''}.`;
  }
  if (labels) {
    return `Cung ${palace.palaceName} tại ${palace.branchVi} có chính tinh ${labels}.`;
  }
  return `Cung ${palace.palaceName} tại ${palace.branchVi}.`;
}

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

  const overviewVi = palaceReading?.summaryVi || buildFallbackOverview(palace, palaceScore);

  return (
    <div className="flex flex-col gap-6 pt-4 pb-3">
      {/* LAYER 1 (TOP): Ý NGHĨA ĐỜI THƯỜNG */}
      <section aria-label="Ý nghĩa đời thường" data-testid="palace-plain-layer" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--astral-gold-ink)]">
            <Sparkles size={13} aria-hidden="true" />
            <span>Tổng quan cung</span>
          </span>
        </div>

        <p className="m-0 text-[17px] leading-[1.78] text-[var(--ink-deep)] max-w-[62ch]">
          {overviewVi}
        </p>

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

        {palaceReading && palaceReading.notes.length > 0 && (
          <ul className="m-0 space-y-2.5 pl-5 text-[15.5px] leading-[1.7] text-[var(--ink-secondary)] max-w-[62ch]">
            {palaceReading.notes.map((note) => (
              <li key={note.id}>
                <strong className="text-[var(--ink-deep)]">{note.term}: </strong>
                {note.meaningVi}
                {note.practicalCueVi ? ` ${note.practicalCueVi}` : ''}
              </li>
            ))}
          </ul>
        )}

        {palaceReading && palaceReading.notes.length === 0 && palaceReading.abstentionVi && (
          <p className="m-0 text-sm leading-relaxed text-[var(--ink-secondary)] max-w-[62ch]">
            {palaceReading.abstentionVi}
          </p>
        )}
      </section>

      {/* LAYER 2 (BOTTOM): CƠ SỞ HỌC THUẬT & CỔ THƯ (Collapsible) */}
      <section
        aria-label="Cơ sở học thuật và cổ thư"
        className="border-t border-[var(--border-fine)] pt-4"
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

export function DualLayerPalaceSheet({
  palace,
  sheet,
  palaceScore = null,
  palaceReading = null,
  provenanceChips = [],
  showScholarlyXRay = false,
  onSelectBranch,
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

  if (isDesktop) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        {palace && (
          <DialogContent
            hideCloseButton
            data-testid="palace-dual-sheet"
            className="left-auto right-0 top-0 bottom-0 translate-x-0 translate-y-0 h-dvh max-h-dvh w-full max-w-[540px] rounded-none rounded-l-2xl border-l border-[var(--border-strong)] bg-[var(--bg-surface)] p-0 flex flex-col overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-fine)] px-6 py-5 shrink-0">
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
            <div className="flex-1 overflow-y-auto px-6 pb-8">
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
          </DialogContent>
        )}
      </Dialog>
    );
  }

  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {palace && (
        <DrawerContent data-testid="mobile-palace-vaul-drawer" className="max-h-[90dvh]">
          <DrawerHeader className="flex-row items-start justify-between gap-3">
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
          <DualLayerBody
            palace={palace}
            sheet={sheet}
            palaceScore={palaceScore}
            palaceReading={palaceReading}
            provenanceChips={provenanceChips}
            showScholarlyXRay={showScholarlyXRay}
            onSelectBranch={onSelectBranch}
          />
        </DrawerContent>
      )}
    </Drawer>
  );
}
