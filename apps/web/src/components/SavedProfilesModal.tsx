import { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Clock,
  FolderOpen,
  MapPin,
  Shield,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { describeBirthHour } from '../lib/textDossier';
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

export function formatSavedProfileHourStatus(p: BirthProfileState): string {
  const hourInfo = describeBirthHour(p);
  if (hourInfo.showClock) {
    const hh = String(Number.isFinite(p.hour) ? p.hour : 0).padStart(2, '0');
    const mm = String(Number.isFinite(p.minute) ? p.minute : 0).padStart(2, '0');
    return `${hh}:${mm} (${hourInfo.label})`;
  }
  return hourInfo.label;
}

export interface SavedProfilesModalProps {
  isOpen: boolean;
  savedProfiles: BirthProfileState[];
  currentProfile: BirthProfileState;
  onSaveCurrent: () => void;
  onLoadProfile: (profile: BirthProfileState) => void;
  onCompareHopBan?: (profile: BirthProfileState) => void;
  onCompareWith?: (profile: BirthProfileState) => void;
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
  onCompareWith,
  onCompareWithCurrent,
  onDeleteProfile,
  onClose,
}: SavedProfilesModalProps) {
  const compareHandler = onCompareHopBan ?? onCompareWith ?? onCompareWithCurrent;
  const shouldReduceMotion = useReducedMotion();
  const canSaveCurrent = currentProfile.hasBirthDate !== false && currentProfile.id !== 'blank';
  const [justSaved, setJustSaved] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const savedTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setJustSaved(false);
      setPendingDeleteId(null);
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

  const currentDisplayName = currentProfile.fullName.trim() || 'Hồ sơ cá nhân';
  const currentLocation = currentProfile.birthLocation.trim();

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
            style={{ maxWidth: '680px', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vm-card-header" style={{ flexWrap: 'nowrap' }}>
              <div style={{ flex: '1 1 0', minWidth: 0 }}>
                <h3 id="saved-profiles-title" className="vm-section-title">
                  Hồ sơ đã lưu trên máy
                </h3>
                <p className="vm-subtitle" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem' }}>
                  <Shield
                    size={14}
                    strokeWidth={1.6}
                    aria-hidden="true"
                    style={{ color: 'var(--astral-gold-ink)', flexShrink: 0, marginTop: '3px' }}
                  />
                  <span>
                    Danh sách hồ sơ chỉ lưu cục bộ trên trình duyệt của bạn; máy chủ chỉ tính toán tức thời khi lập lá số và không lưu trữ dữ liệu cá nhân.
                  </span>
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
              data-testid="saved-profiles-current-banner"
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
              <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                    {canSaveCurrent ? currentDisplayName : 'Chưa có hồ sơ ngày sinh đang mở'}
                  </span>
                  {canSaveCurrent && (
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        padding: '0.1rem 0.45rem',
                        borderRadius: '999px',
                        border: '1px solid var(--border-fine)',
                        background: 'var(--bg-surface)',
                        color: 'var(--ink-secondary)',
                      }}
                    >
                      {currentProfile.gender === 'male' ? 'Nam' : 'Nữ'}
                    </span>
                  )}
                </div>
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }}>
                  {canSaveCurrent ? (
                    <>
                      {formatSavedProfileDates(currentProfile)} · {formatSavedProfileHourStatus(currentProfile)}
                      {currentLocation ? ` · ${currentLocation}` : ''}
                    </>
                  ) : (
                    'Vui lòng nhập ngày, tháng, năm sinh ở Bước 1 trước khi lưu.'
                  )}
                </div>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-primary vm-btn-sm"
                style={{ minWidth: '44px', minHeight: '44px' }}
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
              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  maxHeight: '52vh',
                  overflowY: 'auto',
                }}
              >
                {savedProfiles.map((p, idx) => {
                  const displayName = p.fullName.trim() || 'Hồ sơ cá nhân';
                  const location = p.birthLocation.trim();
                  const hourStatus = formatSavedProfileHourStatus(p);
                  const isConfirmingDelete = pendingDeleteId === p.id;
                  return (
                    <li
                      key={p.id}
                      data-testid={`saved-profile-row-${p.id}`}
                      style={{
                        padding: '0.85rem 0.25rem',
                        borderTop: idx === 0 ? 'none' : '1px solid var(--border-fine)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.75rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ minWidth: 0, flex: '1 1 220px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.45rem',
                            flexWrap: 'wrap',
                          }}
                        >
                          <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                            {displayName}
                          </span>
                          <span
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 600,
                              padding: '0.08rem 0.45rem',
                              borderRadius: '999px',
                              border: '1px solid var(--border-fine)',
                              background: 'var(--bg-recessed)',
                              color: 'var(--ink-secondary)',
                            }}
                          >
                            {p.gender === 'male' ? 'Nam' : 'Nữ'}
                          </span>
                        </div>
                        <div
                          className="mono"
                          style={{
                            fontSize: '0.75rem',
                            color: 'var(--ink-secondary)',
                            marginTop: '0.2rem',
                            lineHeight: 1.45,
                          }}
                        >
                          {formatSavedProfileDates(p)}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.65rem',
                            flexWrap: 'wrap',
                            marginTop: '0.2rem',
                            fontSize: '0.75rem',
                            color: 'var(--ink-muted)',
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Clock size={12} strokeWidth={1.6} aria-hidden="true" />
                            <span>{hourStatus}</span>
                          </span>
                          {location && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                              <MapPin size={12} strokeWidth={1.6} aria-hidden="true" />
                              <span>{location}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        {isConfirmingDelete ? (
                          <div
                            role="group"
                            aria-label={`Xác nhận xóa hồ sơ ${displayName}`}
                            data-testid={`saved-profile-delete-confirm-${p.id}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.4rem',
                              flexWrap: 'wrap',
                              padding: '0.25rem 0.45rem',
                              borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--vermilion-border, var(--vermilion-anchor))',
                              background: 'var(--vermilion-soft)',
                            }}
                          >
                            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ink-deep)', paddingInline: '0.2rem' }}>
                              Xóa khỏi máy?
                            </span>
                            <button
                              type="button"
                              data-testid={`saved-profile-confirm-delete-btn-${p.id}`}
                              className="vm-btn vm-btn-primary vm-btn-sm"
                              style={{ minWidth: '44px', minHeight: '44px' }}
                              aria-label={`Xác nhận xóa hồ sơ ${displayName}`}
                              onClick={() => {
                                setPendingDeleteId(null);
                                onDeleteProfile(p.id);
                              }}
                            >
                              <Trash2 size={14} strokeWidth={1.6} aria-hidden="true" />
                              <span>Xác nhận xóa</span>
                            </button>
                            <button
                              type="button"
                              data-testid={`saved-profile-cancel-delete-btn-${p.id}`}
                              className="vm-btn vm-btn-sm"
                              style={{ minWidth: '44px', minHeight: '44px' }}
                              aria-label={`Hủy xóa hồ sơ ${displayName}`}
                              onClick={() => setPendingDeleteId(null)}
                            >
                              <span>Hủy</span>
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              data-testid="saved-profile-load-btn"
                              className="vm-btn vm-btn-sm"
                              style={{ minWidth: '44px', minHeight: '44px' }}
                              aria-label={`Mở lá số ${displayName}`}
                              onClick={() => {
                                onLoadProfile(p);
                                onClose();
                              }}
                            >
                              <FolderOpen size={15} strokeWidth={1.5} aria-hidden="true" />
                              <span>Mở lá số</span>
                            </button>
                            {compareHandler && (
                              <button
                                type="button"
                                data-testid="saved-profile-hopban-btn"
                                aria-label={`Hợp bàn với hồ sơ ${displayName}`}
                                title="Hợp bàn với hồ sơ này"
                                className="vm-btn vm-btn-sm"
                                style={{ minWidth: '44px', minHeight: '44px' }}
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
                              data-testid={`saved-profile-delete-btn-${p.id}`}
                              className="vm-btn vm-btn-sm"
                              style={{ minWidth: '44px', minHeight: '44px' }}
                              aria-label={`Xóa hồ sơ ${displayName}`}
                              onClick={() => setPendingDeleteId(p.id)}
                            >
                              <Trash2 size={15} strokeWidth={1.5} aria-hidden="true" />
                              <span>Xóa</span>
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
