import { useEffect, useId, useRef, useState } from 'react';
import { Check, Coffee, Copy, Heart, X } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { copyTextWithFallback } from '../lib/clipboard';
import { useDialogA11y } from '../lib/useDialogA11y';

export interface DonateSectionProps {
  variant?: 'inline' | 'modal';
  open?: boolean;
  onClose?: () => void;
}

const ENV = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const BANK_NAME = ENV.VITE_DONATE_BANK_NAME || 'MB Bank';
const ACCOUNT_NAME = ENV.VITE_DONATE_ACCOUNT_NAME || 'NGUYEN THANH THE';
const ACCOUNT_NUMBER = ENV.VITE_DONATE_ACCOUNT_NUMBER || '0834310806';
const DONATE_QR_URL = ENV.VITE_DONATE_QR_URL || '/donate/mb-vietqr.jpg';
const KOFI_URL = ENV.VITE_KOFI_URL || 'https://ko-fi.com/vanmenhtuvi';
const OFFICIAL_DOMAINS = (ENV.VITE_OFFICIAL_HOSTS || 'vanmenh.vn,vanmenh.vercel.app,localhost,127.0.0.1')
  .split(',')
  .map((h) => h.trim().toLowerCase())
  .filter(Boolean);

function isOfficialHost(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname.toLowerCase();
  return OFFICIAL_DOMAINS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
}

export function DonateSection({
  variant = 'inline',
  open = false,
  onClose,
}: DonateSectionProps) {
  const autoId = useId();
  // ponytail: keep canonical modal heading id for dialog aria-labelledby while isolating inline instances
  const headingId = variant === 'modal' ? 'donate-section-heading' : `donate-inline-${autoId}`;
  const shouldReduceMotion = useReducedMotion();
  const [copiedAccount, setCopiedAccount] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useDialogA11y(variant === 'modal' && open, onClose, dialogRef);

  function triggerCopyFeedback() {
    setCopiedAccount(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedAccount(false);
      copyTimerRef.current = null;
    }, 2400);
  }

  function clearCopyFeedback() {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopiedAccount(false);
  }

  function handleCopyAccount() {
    void copyTextWithFallback(ACCOUNT_NUMBER, {
      onOptimisticStart: triggerCopyFeedback,
      onSuccess: () => {
        if (copyTimerRef.current === null) {
          triggerCopyFeedback();
        }
      },
      onFailure: clearCopyFeedback,
    });
  }

  const content = (
    <div className="vm-donate-layout">
      <div className="vm-donate-qr-wrap">
        <img
          src={DONATE_QR_URL}
          alt={`Mã VietQR ${BANK_NAME} ủng hộ Vận Mệnh — ${ACCOUNT_NAME} — ${ACCOUNT_NUMBER}`}
          width={473}
          height={1024}
          loading="eager"
          className="vm-donate-qr"
        />
      </div>

      <div className="vm-donate-details">
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            color: 'var(--vermilion-ink)',
            fontSize: '0.75rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
          }}
          className="mono"
        >
          <Heart size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>MIỄN PHÍ 100% · KHÔNG KHÓA TÍNH NĂNG</span>
        </div>

        <h3
          id={headingId}
          className="vm-section-title"
          style={{ fontSize: '1.25rem' }}
        >
          Ủng hộ duy trì dự án Vận Mệnh
        </h3>

        <p className="vm-subtitle" style={{ marginTop: 0 }}>
          Mọi tính năng xem lá số, tìm giờ sinh và tải ảnh trên Vận Mệnh đều hoàn toàn miễn phí. Nếu
          bạn thấy hữu ích, bạn có thể mời tác giả một ly cà phê tùy tâm qua VietQR bên cạnh.
        </p>

        {!isOfficialHost() && (
          <p
            role="alert"
            style={{
              margin: '0 0 0.75rem',
              padding: '0.5rem 0.7rem',
              borderRadius: '0.5rem',
              border: '1px solid var(--vermilion-ink)',
              fontSize: '0.8rem',
              color: 'var(--vermilion-ink)',
            }}
          >
            Lưu ý: Tên miền hiện tại không nằm trong danh sách bản triển khai chính thức của Vận
            Mệnh. Hãy kiểm tra kỹ chủ tài khoản trước khi chuyển khoản.
          </p>
        )}

        <div className="vm-donate-meta">
          <div className="vm-donate-meta-row">
            <span style={{ color: 'var(--ink-muted)' }}>Ngân hàng:</span>
            <strong>{BANK_NAME}</strong>
          </div>
          <div className="vm-donate-meta-row">
            <span style={{ color: 'var(--ink-muted)' }}>Chủ tài khoản:</span>
            <strong className="mono">{ACCOUNT_NAME}</strong>
          </div>
          <div className="vm-donate-meta-row">
            <span style={{ color: 'var(--ink-muted)' }}>Số tài khoản:</span>
            <strong className="mono" style={{ color: 'var(--vermilion-ink)' }}>
              {ACCOUNT_NUMBER}
            </strong>
          </div>
        </div>

        <div className="vm-donate-actions" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <button
            type="button"
            className="vm-btn vm-btn-primary vm-btn-sm"
            style={{ minHeight: '44px', minWidth: '44px' }}
            onClick={handleCopyAccount}
          >
            {copiedAccount ? (
              <Check size={15} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Copy size={15} strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{copiedAccount ? 'Đã sao chép STK' : 'Sao chép số tài khoản'}</span>
          </button>

          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="vm-btn vm-btn-sm"
            style={{ minHeight: '44px', textDecoration: 'none' }}
          >
            <Coffee size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Ủng hộ quốc tế (Ko-fi)</span>
          </a>
        </div>
      </div>
    </div>
  );

  if (variant === 'modal') {
    return (
      <AnimatePresence>
        {open && (
          <m.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 100,
              background: 'var(--backdrop-scrim)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
            onClick={onClose}
          >
            <m.div
              className="vm-modal-sheet"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: 8 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              style={{ maxWidth: '680px', width: '100%' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  marginBottom: '0.5rem',
                }}
              >
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minWidth: '44px', minHeight: '44px' }}
                  aria-label="Đóng cửa sổ ủng hộ"
                  onClick={onClose}
                >
                  <X size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>Đóng</span>
                </button>
              </div>
              {content}
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <section className="vm-donate-card" aria-labelledby={headingId}>
      {content}
    </section>
  );
}
