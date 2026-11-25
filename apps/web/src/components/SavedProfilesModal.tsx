import { useEffect } from 'react';
import { BookmarkPlus, FolderOpen, Trash2, X } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import type { BirthProfileState } from '../lib/urlState';

export interface SavedProfilesModalProps {
  isOpen: boolean;
  savedProfiles: BirthProfileState[];
  currentProfile: BirthProfileState;
  onSaveCurrent: () => void;
  onLoadProfile: (profile: BirthProfileState) => void;
  onDeleteProfile: (id: string) => void;
  onClose: () => void;
}

export function SavedProfilesModal({
  isOpen,
  savedProfiles,
  currentProfile,
  onSaveCurrent,
  onLoadProfile,
  onDeleteProfile,
  onClose,
}: SavedProfilesModalProps) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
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
            <div className="vm-card-header">
              <div>
                <h3 id="saved-profiles-title" className="vm-section-title">
                  Hồ sơ đã lưu trên máy
                </h3>
                <p className="vm-subtitle">
                  Chỉ lưu trên trình duyệt của bạn, hoàn toàn riêng tư và không gửi dữ liệu ra ngoài.
                </p>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                style={{ minWidth: '44px', minHeight: '44px' }}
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
                  {currentProfile.fullName.trim() || 'Hồ sơ cá nhân'}
                </div>
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  {currentProfile.day}/{currentProfile.month}/{currentProfile.year} ·{' '}
                  {String(currentProfile.hour).padStart(2, '0')}:{String(currentProfile.minute).padStart(2, '0')} ·{' '}
                  {currentProfile.birthLocation}
                </div>
              </div>
              <button type="button" className="vm-btn vm-btn-primary vm-btn-sm" onClick={onSaveCurrent}>
                <BookmarkPlus size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Lưu hồ sơ hiện tại</span>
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
                Chưa có hồ sơ nào được lưu trên trình duyệt này. Mọi dữ liệu chỉ nằm trên máy của bạn, không gửi về
                bất kỳ máy chủ nào.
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
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                        {p.fullName.trim() || 'Hồ sơ cá nhân'}
                      </div>
                      <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        {p.gender === 'male' ? 'Nam' : 'Nữ'} · {p.day}/{p.month}/{p.year}{' '}
                        {String(p.hour).padStart(2, '0')}:{String(p.minute).padStart(2, '0')} · {p.birthLocation}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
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
