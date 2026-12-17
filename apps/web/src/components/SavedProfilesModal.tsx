import { useEffect, useRef, useState } from 'react';
import { BookmarkPlus, Check, FolderOpen, Trash2, Users, X } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import type { BirthProfileState } from '../lib/urlState';
import { useDialogA11y } from '../lib/useDialogA11y';

export function formatSavedProfileDates(p: BirthProfileState): string {
  const solar = `DL ${p.day}/${p.month}/${p.year}`;
  if (
    p.inputCalendarType === 'lunar' &&
    Number.isInteger(p.lunarDay) &&
    p.lunarDay > 0 &&
    Number.isInteger(p.lunarMonth) &&
    p.lunarMonth > 0 &&
    Number.isInteger(p.lunarYear) &&
    p.lunarYear >= 1900
  ) {
    return `${solar} · ÂL ${p.lunarDay}/${p.lunarMonth}${p.lunarIsLeapMonth ? 'N' : ''}/${p.lunarYear}`;
  }
  return solar;
}

export interface SavedProfilesModalProps {
  isOpen: boolean;
  savedProfiles: BirthProfileState[];
  currentProfile: BirthProfileState;
  onSaveCurrent: () => void;
  onLoadProfile: (profile: BirthProfileState) => void;
  onCompareHopBan?: (profile: BirthProfileState) => void;
  onCompareWithCurrent?: (partnerProfile: BirthProfileState) => void;
  onDeleteProfile: (id: string) => void;
  onClose: () => void;
}

export function SavedProfilesModal({
  isOpen,
  savedProfiles,
  currentProfile,
  onSaveCurrent,
  onLoadProfile,
  onCompareHopBan,
  onCompareWithCurrent,
  onDeleteProfile,
  onClose,
}: SavedProfilesModalProps) {
  const compareHandler = onCompareHopBan ?? onCompareWithCurrent;
  const shouldReduceMotion = useReducedMotion();
  const canSaveCurrent = currentProfile.hasBirthDate !== false && currentProfile.id !== 'blank';
  const [justSaved, setJustSaved] = useState(false);
  const savedTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setJustSaved(false);
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
        savedTimerRef.current = null;
      }
    }
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
        savedTimerRef.current = null;
      }
    };
  }, [isOpen]);

  function handleSaveClick() {
    onSaveCurrent();
    setJustSaved(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => {
      setJustSaved(false);
      savedTimerRef.current = null;
    }, 2200);
  }

  useDialogA11y(isOpen, onClose, dialogRef);

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="saved-profiles-title"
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
            style={{ maxWidth: '640px', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vm-card-header" style={{ flexWrap: 'nowrap' }}>
              <div style={{ flex: '1 1 0', minWidth: 0 }}>
                <h3 id="saved-profiles-title" className="vm-section-title">
                  Hồ sơ đã lưu trên máy
                </h3>
                <p className="vm-subtitle">
                  Danh sách hồ sơ chỉ lưu cục bộ trên trình duyệt của bạn; máy chủ chỉ tính toán tức thời khi lập lá số và không lưu trữ dữ liệu cá nhân.
                </p>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                style={{ minWidth: '44px', minHeight: '44px', flexShrink: 0 }}
                aria-label="Đóng sổ lưu hồ sơ"
                onClick={onClose}
              >
                <X size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Đóng</span>
              </button>
            </div>

            <div
              style={{
                padding: '0.85rem 1rem',
                background: 'var(--bg-recessed)',
                border: '1px solid var(--border-fine)',
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                marginBottom: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                  {canSaveCurrent
                    ? currentProfile.fullName.trim() || 'Hồ sơ cá nhân'
                    : 'Chưa có hồ sơ ngày sinh đang mở'}
                </div>
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  {canSaveCurrent ? (
                    <>
                      {formatSavedProfileDates(currentProfile)} ·{' '}
                      {String(currentProfile.hour).padStart(2, '0')}:{String(currentProfile.minute).padStart(2, '0')}
                      {currentProfile.birthLocation.trim() ? ` · ${currentProfile.birthLocation.trim()}` : ''}
                    </>
                  ) : (
                    'Vui lòng nhập ngày, tháng, năm sinh ở Bước 1 trước khi lưu.'
                  )}
                </div>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-primary vm-btn-sm"
                disabled={!canSaveCurrent}
                title={!canSaveCurrent ? 'Vui lòng nhập ngày sinh trước khi lưu hồ sơ' : undefined}
                onClick={handleSaveClick}
              >
                {justSaved ? (
                  <Check size={16} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <BookmarkPlus size={16} strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>{justSaved ? 'Đã lưu hồ sơ!' : 'Lưu hồ sơ hiện tại'}</span>
              </button>
            </div>

            {savedProfiles.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '1.5rem 1rem',
                  color: 'var(--ink-secondary)',
                  fontSize: '0.9375rem',
                  lineHeight: 1.6,
                }}
              >
                Chưa có hồ sơ nào được lưu trên trình duyệt này. Hồ sơ bạn lưu chỉ nằm cục bộ trên thiết bị; máy chủ
                chỉ xử lý tính toán tức thời và không lưu trữ thông tin cá nhân.
              </div>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column' }}>
                {savedProfiles.map((p, idx) => (
                  <li
                    key={p.id}
                    style={{
                      padding: '0.75rem 0.25rem',
                      borderTop: idx === 0 ? 'none' : '1px solid var(--border-fine)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ minWidth: 0, flex: '1 1 180px' }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                        {p.fullName.trim() || 'Hồ sơ cá nhân'}
                      </div>
                      <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        {p.gender === 'male' ? 'Nam' : 'Nữ'} · {formatSavedProfileDates(p)} ·{' '}
                        {String(p.hour).padStart(2, '0')}:{String(p.minute).padStart(2, '0')}
                        {p.birthLocation.trim() ? ` · ${p.birthLocation.trim()}` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {compareHandler && (
                        <button
                          type="button"
                          data-testid="saved-profile-hopban-btn"
                          aria-label={`Hợp Bàn với ${p.fullName.trim() || 'hồ sơ cá nhân'}`}
                          className="vm-btn vm-btn-sm"
                          onClick={() => {
                            compareHandler(p);
                            onClose();
                          }}
                        >
                          <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                          <span>Hợp Bàn</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="vm-btn vm-btn-sm"
                        onClick={() => {
                          onLoadProfile(p);
                          onClose();
                        }}
                      >
                        <FolderOpen size={15} strokeWidth={1.5} aria-hidden="true" />
                        <span>Mở</span>
                      </button>
                      <button
                        type="button"
                        className="vm-btn vm-btn-sm"
                        aria-label={`Xóa hồ sơ ${p.fullName.trim() || 'cá nhân'}`}
                        onClick={() => onDeleteProfile(p.id)}
                      >
                        <Trash2 size={15} strokeWidth={1.5} aria-hidden="true" />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
