import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  ImageDown,
  Link2,
  Printer,
  Shield,
  Terminal,
  X,
} from 'lucide-react';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '../ui/drawer';

export interface ShareChartDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shareUrl: string;
  shareMaskName: boolean;
  copiedUrlToast: boolean;
  copiedDossierToast: boolean;
  copiedAiPromptToast?: boolean;
  onToggleShareMask: (masked: boolean) => void;
  onCopyShareUrl: () => void;
  onCopyTextDossier: () => void;
  onCopyAiPrompt?: () => void;
  onPrint?: () => void;
  onOpenPoster?: () => void;
}

const SHARE_PRIVACY_DESCRIPTION =
  'Tùy chọn ẩn họ tên chỉ ẩn họ tên trong liên kết. Người có liên kết vẫn xem được ngày sinh, thông tin giờ sinh, nơi sinh và nơi ở nếu bạn đã nhập.';

function ShareChartBody({
  open,
  shareUrl,
  shareMaskName,
  copiedUrlToast,
  copiedDossierToast,
  copiedAiPromptToast = false,
  onToggleShareMask,
  onCopyShareUrl,
  onCopyTextDossier,
  onCopyAiPrompt,
  onPrint,
  onOpenPoster,
}: Omit<ShareChartDialogProps, 'onOpenChange'>) {
  const [copiedAiLocal, setCopiedAiLocal] = useState(false);
  const aiTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setCopiedAiLocal(false);
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    }
    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [open]);

  const isAiCopied = copiedAiPromptToast || copiedAiLocal;

  const handleCopyAi = () => {
    if (!onCopyAiPrompt) return;
    onCopyAiPrompt();
    setCopiedAiLocal(true);
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
    }
    aiTimerRef.current = window.setTimeout(() => {
      setCopiedAiLocal(false);
      aiTimerRef.current = null;
    }, 2200);
  };

  return (
    <div className="flex flex-col gap-4 pt-3 text-[var(--ink-deep)]">
      {/* 1. Privacy Control */}
      <section
        aria-label="Kiểm soát quyền riêng tư"
        className="flex flex-col gap-2 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-3"
      >
        <label className="inline-flex min-h-[44px] items-center gap-2.5 text-sm font-semibold text-[var(--ink-deep)] cursor-pointer select-none">
          <input
            type="checkbox"
            data-testid="share-mask-name-checkbox"
            checked={shareMaskName}
            onChange={(e) => onToggleShareMask(e.target.checked)}
            className="h-4 w-4 shrink-0 accent-[var(--vermilion-anchor)]"
          />
          <Shield size={16} aria-hidden="true" className="text-[var(--astral-gold-ink)] shrink-0" />
          <span>Ẩn họ tên thật khi chia sẻ &amp; xuất AI</span>
        </label>
        <p className="m-0 flex items-start gap-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <Copy size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ink-muted)]" />
          <span>
            {shareMaskName
              ? 'Bản chữ và nội dung cho AI ẩn họ tên, ngày giờ cụ thể và nơi sinh nhưng vẫn giữ cấu trúc lá số. Kiểm tra riêng bản in và ảnh.'
              : 'Liên kết và các bản sao có thể chứa họ tên và thông tin sinh. Chỉ gửi cho người bạn tin cậy.'}
          </span>
        </p>
      </section>

      {/* 2. Private Link Share */}
      <section aria-label="Chia sẻ liên kết riêng tư" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            Liên kết riêng tư
          </span>
          <span className="text-xs text-[var(--ink-muted)]">
            {shareMaskName ? 'Đã ẩn họ tên' : 'Kèm đầy đủ hồ sơ'}
          </span>
        </div>
        <div
          data-testid="share-url-preview"
          className="mono max-h-24 overflow-y-auto break-all rounded-sm border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--ink-secondary)]"
        >
          {shareUrl}
        </div>
        <button
          type="button"
          data-testid="share-copy-url-btn"
          onClick={onCopyShareUrl}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-sm border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-4 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold)] cursor-pointer"
        >
          {copiedUrlToast ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
          <span>{copiedUrlToast ? 'Đã sao chép liên kết' : 'Sao chép liên kết riêng tư'}</span>
        </button>
      </section>

      {/* 3. AI Master Prompt & Full Text Dossier */}
      <section aria-label="Xuất văn bản và nội dung cho AI" className="flex flex-col gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
          Xuất cho AI &amp; Bản chữ hồ sơ
        </span>

        {onCopyAiPrompt && (
          <div className="flex flex-col gap-2 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-deep)]">
                <Terminal size={15} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
                <span>Sao chép cho AI Thầy Số (Markdown &lt; 4KB)</span>
              </div>
              <p className="m-0 mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Định dạng Markdown gọn nhẹ để dán thẳng vào ChatGPT, Claude, Gemini hoặc Cursor.
              </p>
            </div>
            <button
              type="button"
              data-testid="share-copy-ai-btn"
              onClick={handleCopyAi}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-3.5 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold)] cursor-pointer"
            >
              {isAiCopied ? (
                <Check size={15} aria-hidden="true" className="text-[var(--jade-ink)]" />
              ) : (
                <Copy size={15} aria-hidden="true" />
              )}
              <span>{isAiCopied ? 'Đã sao chép cho AI' : 'Sao chép cho AI'}</span>
            </button>
          </div>
        )}

        <div className="flex flex-col gap-2 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-deep)]">
              <FileText size={15} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
              <span>Văn bản hồ sơ đầy đủ</span>
            </div>
            <p className="m-0 mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Toàn bộ 12 cung, Tứ Trụ và căn cứ cổ thư ở dạng văn bản thuần để lưu trữ hoặc đối chiếu.
            </p>
          </div>
          <button
            type="button"
            data-testid="share-copy-txt-btn"
            onClick={onCopyTextDossier}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-3.5 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold)] cursor-pointer"
          >
            {copiedDossierToast ? (
              <Check size={15} aria-hidden="true" className="text-[var(--jade-ink)]" />
            ) : (
              <FileText size={15} aria-hidden="true" />
            )}
            <span>
              {copiedDossierToast ? 'Đã sao chép văn bản' : 'Sao chép văn bản hồ sơ đầy đủ'}
            </span>
          </button>
        </div>
      </section>

      {/* 4. Archival Image & Print Triggers (optional callbacks) */}
      {(onOpenPoster || onPrint) && (
        <section aria-label="Xuất ảnh và bản in lưu trữ" className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
            Lưu ảnh &amp; In ấn bản
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {onOpenPoster && (
              <div className="flex flex-col justify-between gap-2.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-deep)]">
                    <ImageDown size={15} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
                    <span>Lưu Ảnh Lá Số (PNG/SVG)</span>
                  </div>
                  <p className="m-0 mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Ảnh 3200×2400 px sắc nét cho điện thoại hoặc in khổ lớn.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="share-open-poster-btn"
                  onClick={onOpenPoster}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold)] cursor-pointer"
                >
                  <ImageDown size={15} aria-hidden="true" />
                  <span>Tạo ảnh lá số</span>
                </button>
              </div>
            )}

            {onPrint && (
              <div className="flex flex-col justify-between gap-2.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-3">
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-deep)]">
                    <Printer size={15} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
                    <span>In ấn bản đầy đủ</span>
                  </div>
                  <p className="m-0 mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    Bản in A4 / Lưu PDF gồm 12 cung, Tứ Trụ và 6 chương luận giải.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="share-print-btn"
                  onClick={onPrint}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold)] cursor-pointer"
                >
                  <Printer size={15} aria-hidden="true" />
                  <span>In lá số</span>
                </button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export function ShareChartDialog({
  open,
  onOpenChange,
  ...bodyProps
}: ShareChartDialogProps) {
  const isDesktop = useIsDesktop();

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent data-testid="share-chart-dialog">
          <DialogHeader>
            <DialogTitle>Chia sẻ &amp; Xuất ấn bản</DialogTitle>
            <DialogDescription>{SHARE_PRIVACY_DESCRIPTION}</DialogDescription>
          </DialogHeader>
          <ShareChartBody open={open} {...bodyProps} />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent data-testid="share-chart-dialog">
        <DrawerHeader>
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-1 min-w-0">
              <DrawerTitle>Chia sẻ &amp; Xuất ấn bản</DrawerTitle>
              <DrawerDescription>{SHARE_PRIVACY_DESCRIPTION}</DrawerDescription>
            </div>
            <DrawerClose asChild>
              <button
                type="button"
                aria-label="Đóng hộp thoại chia sẻ"
                data-testid="share-drawer-close-btn"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--astral-gold)] cursor-pointer"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </DrawerClose>
          </div>
        </DrawerHeader>
        <div className="pb-4">
          <ShareChartBody open={open} {...bodyProps} />
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export default ShareChartDialog;
