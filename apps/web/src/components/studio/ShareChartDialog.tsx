import { Check, Copy, FileText, Link2, Shield, X } from 'lucide-react';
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
  onToggleShareMask: (masked: boolean) => void;
  onCopyShareUrl: () => void;
  onCopyTextDossier: () => void;
}

function ShareChartBody({
  shareUrl,
  shareMaskName,
  copiedUrlToast,
  copiedDossierToast,
  onToggleShareMask,
  onCopyShareUrl,
  onCopyTextDossier,
}: Omit<ShareChartDialogProps, 'open' | 'onOpenChange'>) {
  return (
    <div className="flex flex-col gap-3.5 pt-2 text-[var(--ink-deep)]">
      <label className="inline-flex min-h-[44px] items-center gap-2.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 py-2 text-sm text-[var(--ink-deep)] cursor-pointer select-none">
        <input
          type="checkbox"
          data-testid="share-mask-name-checkbox"
          checked={shareMaskName}
          onChange={(e) => onToggleShareMask(e.target.checked)}
          className="h-4 w-4 accent-[var(--vermilion-anchor)]"
        />
        <Shield size={15} aria-hidden="true" className="text-[var(--astral-gold-ink)] shrink-0" />
        <span>Ẩn họ tên thật trong liên kết chia sẻ</span>
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          Liên kết chia sẻ riêng tư (Không gửi máy chủ)
        </span>
        <div
          data-testid="share-url-preview"
          className="mono max-h-24 overflow-y-auto break-all rounded-sm border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--ink-secondary)]"
        >
          {shareUrl}
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          data-testid="share-copy-url-btn"
          onClick={onCopyShareUrl}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-sm border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-4 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] cursor-pointer"
        >
          {copiedUrlToast ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
          <span>{copiedUrlToast ? 'Đã sao chép liên kết' : 'Sao chép liên kết lá số'}</span>
        </button>

        <button
          type="button"
          data-testid="share-copy-txt-btn"
          onClick={onCopyTextDossier}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-4 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-elevated)] cursor-pointer"
        >
          {copiedDossierToast ? <Check size={16} aria-hidden="true" /> : <FileText size={16} aria-hidden="true" />}
          <span>
            {copiedDossierToast ? 'Đã sao chép toàn văn (.TXT)' : 'Sao chép toàn văn (.TXT)'}
          </span>
        </button>
      </div>

      <p className="m-0 flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
        <Copy size={13} aria-hidden="true" className="shrink-0" />
        <span>Toàn bộ thông số được giữ trực tiếp trên trình duyệt để bảo vệ quyền riêng tư.</span>
      </p>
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
            <DialogTitle>Chia sẻ &amp; Xuất Hồ Sơ Lá Số</DialogTitle>
            <DialogDescription>
              Gửi liên kết lá số hoặc sao chép bản tóm tắt toàn văn thuần chữ.
            </DialogDescription>
          </DialogHeader>
          <ShareChartBody {...bodyProps} />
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
              <DrawerTitle>Chia sẻ &amp; Xuất Hồ Sơ Lá Số</DrawerTitle>
              <DrawerDescription>
                Gửi liên kết lá số hoặc sao chép bản tóm tắt toàn văn thuần chữ.
              </DrawerDescription>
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
          <ShareChartBody {...bodyProps} />
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export default ShareChartDialog;
