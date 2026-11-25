import { useEffect, useId, useRef, useState } from 'react';
import { Check, Copy, Heart, X } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';

export interface DonateSectionProps {
  variant?: 'inline' | 'modal';
  open?: boolean;
  onClose?: () => void;
}

const BANK_NAME = 'MB Bank';
const ACCOUNT_NAME = 'NGUYEN THANH THE';
const ACCOUNT_NUMBER = '0834310806';

function fallbackExecCopy(text: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') {
    return false;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    textarea.remove();
  }
  return ok;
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

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (variant !== 'modal' || !open || !onClose) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose?.();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [variant, open, onClose]);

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

  function handleCopyAccount() {
    if (navigator.clipboard?.writeText) {
      triggerCopyFeedback();
      void navigator.clipboard.writeText(ACCOUNT_NUMBER).catch(() => {
        if (!fallbackExecCopy(ACCOUNT_NUMBER)) {
          if (copyTimerRef.current !== null) {
            window.clearTimeout(copyTimerRef.current);
            copyTimerRef.current = null;
          }
          setCopiedAccount(false);
        }
      });
      return;
    }
    if (fallbackExecCopy(ACCOUNT_NUMBER)) {
      triggerCopyFeedback();
    }
  }

  const content = (
    <div className="vm-donate-layout">
      <div className="vm-donate-qr-wrap">
        <img
          src="/donate/mb-vietqr.jpg"
          alt="Mã VietQR MB Bank ủng hộ Vận Mệnh — NGUYEN THANH THE — 0834310806"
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

        <div className="vm-donate-actions">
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
        </div>
      </div>
    </div>
  );

  if (variant === 'modal') {
    return (
      <AnimatePresence>
        {open && (
          <m.div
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
