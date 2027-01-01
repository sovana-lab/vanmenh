import type React from 'react';
import {
  ArrowLeftRight,
  Bot,
  Check,
  Edit3,
  FileImage,
  Link2,
  SlidersHorizontal,
  X,
  ZoomIn,
} from 'lucide-react';
import { BRANCHES_VI, STEMS_VI } from '../../lib/constants';
import {
  FULL_LUU_NIEN_LAYERS,
  OFF_LUU_NIEN_LAYERS,
} from '../../lib/luuNienHelpers';
import type { ActiveSiloMode } from '../../lib/urlState';
import type { LuuNienLayerPrefs } from '../../types/viewModels';
import { getSchoolShortLabel, type BoardViewMode } from './palaceGeometry';

export interface ChartCustomizeSheetProps {
  effectiveSilo: ActiveSiloMode;
  effectiveTargetYear: number;
  eastAsianAge: number;
  consensusMode: boolean;
  hasSihuaFork: boolean;
  forkedStars: readonly string[];
  showDualDiff: boolean;
  showDaiVanScrubber: boolean;
  showDvMenhOverlay: boolean;
  showDvSihuaOverlay: boolean;
  showLnSihuaOverlay: boolean;
  luuNienLayers?: LuuNienLayerPrefs;
  mobileBoardMode: BoardViewMode;
  zoomPct: 100 | 125 | 150;
  isCustomizeOpen: boolean;
  customizeDialogRef: React.RefObject<HTMLDivElement>;
  shareMaskName: boolean;
  copiedUrlToast: boolean;
  copiedAiPromptToast: boolean;
  onToggleCustomize: () => void;
  onCloseCustomize: () => void;
  onToggleSilo?: (silo: ActiveSiloMode) => void;
  onToggleDualDiff?: () => void;
  onChangeTargetYear?: (year: number) => void;
  onToggleDaiVanScrubber: () => void;
  onToggleDvMenh: () => void;
  onToggleDvSihua: () => void;
  onToggleLnSihua: () => void;
  onChangeLuuNienLayers?: (layers: LuuNienLayerPrefs) => void;
  onChangeMobileBoardMode: (mode: BoardViewMode) => void;
  onChangeZoomPct: (pct: 100 | 125 | 150) => void;
  onEditProfile?: () => void;
  onOpenPoster?: () => void;
  onOpenShare?: () => void;
  onToggleShareMask?: (masked: boolean) => void;
  onCopyShareUrl?: () => void;
  onCopyAiPrompt?: () => void;
}

const SHEET_FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]';

const SILO_DESCRIPTION_VI: Readonly<Record<ActiveSiloMode, string>> = {
  'nam-phai': 'Nam Phái (VN): cân bằng chính–phụ tinh và ngũ hành phổ biến tại Việt Nam.',
  'toan-thu': 'Đẩu Số Toàn Thư: giữ nguyên chuẩn cổ thư Đẩu Số Toàn Thư.',
  'bac-phai-phi-tinh': 'Bắc Phái Phi Tinh: soi dòng chảy Tứ Hóa phi tinh và Lai Nhân Cung.',
};

export function ChartCustomizeSheet({
  effectiveSilo,
  effectiveTargetYear,
  eastAsianAge,
  consensusMode,
  hasSihuaFork,
  forkedStars,
  showDualDiff,
  showDaiVanScrubber,
  showDvMenhOverlay,
  showDvSihuaOverlay,
  showLnSihuaOverlay,
  luuNienLayers,
  mobileBoardMode,
  zoomPct,
  isCustomizeOpen,
  customizeDialogRef,
  shareMaskName,
  copiedUrlToast,
  copiedAiPromptToast,
  onToggleCustomize,
  onCloseCustomize,
  onToggleSilo,
  onToggleDualDiff,
  onChangeTargetYear,
  onToggleDaiVanScrubber,
  onToggleDvMenh,
  onToggleDvSihua,
  onToggleLnSihua,
  onChangeLuuNienLayers,
  onChangeMobileBoardMode,
  onChangeZoomPct,
  onEditProfile,
  onOpenPoster,
  onOpenShare,
  onToggleShareMask,
  onCopyShareUrl,
  onCopyAiPrompt,
}: ChartCustomizeSheetProps) {
  return (
    <>
      {/* Compact 1-Row Chart Bar */}
      <div className="vm-chart-bar" data-active-silo={effectiveSilo}>
        <div className="vm-chart-bar-left">
          <span className="vm-badge vm-badge-gold mono vm-chart-school-pill">
            {`${getSchoolShortLabel(effectiveSilo)} · ${effectiveTargetYear}`}
          </span>
          {!consensusMode && (
            <span
              className="vm-badge vm-badge-vermilion vm-chart-fork-pill"
              title={
                hasSihuaFork && forkedStars.length > 0
                  ? `Khác Tứ Hóa: ${forkedStars.join(', ')}`
                  : 'Có điểm khác giữa 2 phái'
              }
            >
              Khác 2 phái
            </span>
          )}
        </div>

        <div className="vm-chart-bar-right">
          {onEditProfile && (
            <button
              type="button"
              className={`vm-btn vm-btn-sm vm-chart-bar-btn min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING}`}
              aria-label="Sửa thông tin lá số"
              onClick={onEditProfile}
            >
              <Edit3 size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>Sửa</span>
            </button>
          )}
          {onCopyAiPrompt && (
            <button
              type="button"
              data-testid="chart-bar-copy-ai-btn"
              className={`vm-btn vm-btn-sm vm-chart-bar-btn vm-chart-bar-desktop-only min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${copiedAiPromptToast ? 'vm-btn-ink' : ''}`}
              title="Sao chép hồ sơ Markdown (<4KB) để dán vào ChatGPT, Claude, Gemini, Cursor..."
              onClick={onCopyAiPrompt}
            >
              {copiedAiPromptToast ? (
                <Check size={14} strokeWidth={1.6} aria-hidden="true" />
              ) : (
                <Bot size={14} strokeWidth={1.6} aria-hidden="true" />
              )}
              <span>{copiedAiPromptToast ? 'Đã sao chép AI!' : 'Copy cho AI Thầy Số'}</span>
            </button>
          )}
          <button
            type="button"
            data-testid="chart-customize-trigger"
            className={`vm-btn vm-btn-sm vm-chart-bar-btn min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${isCustomizeOpen ? 'vm-btn-ink' : ''}`}
            aria-expanded={isCustomizeOpen}
            aria-haspopup="dialog"
            onClick={onToggleCustomize}
          >
            <SlidersHorizontal size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>Tùy chỉnh ▾</span>
          </button>
        </div>
      </div>

      {/* Customize Popover (Desktop) / Bottom Sheet (Mobile) */}
      {isCustomizeOpen && (
        <div
          className="vm-customize-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onCloseCustomize();
            }
          }}
        >
          <div
            ref={customizeDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="vm-customize-title"
            className="vm-customize-sheet"
          >
            <div className="vm-customize-head">
              <div>
                <h2 id="vm-customize-title" className="vm-customize-title">
                  Tùy chỉnh Địa Bàn &amp; Lớp phủ
                </h2>
                <p className="vm-customize-sub">
                  Chọn trường phái, lớp vận hạn và chế độ hiển thị lá số.
                </p>
              </div>
              <button
                type="button"
                className={`vm-btn vm-btn-sm ${SHEET_FOCUS_RING}`}
                aria-label="Đóng bảng tùy chỉnh"
                style={{ minWidth: '44px', minHeight: '44px', padding: '0.4rem' }}
                onClick={onCloseCustomize}
              >
                <X size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            {/* Section 1: Trường phái Tử Vi */}
            <section className="vm-customize-section">
              <div className="vm-customize-section-label">Trường phái Tử Vi</div>
              {onToggleSilo && (
                <>
                  <div
                    role="group"
                    aria-label="Chọn trường phái Tử Vi"
                    className="vm-customize-btn-row"
                  >
                    <button
                      type="button"
                      aria-pressed={effectiveSilo === 'nam-phai'}
                      className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${effectiveSilo === 'nam-phai' ? 'vm-btn-ink' : ''}`}
                      style={{ minHeight: '44px', minWidth: '44px' }}
                      onClick={() => onToggleSilo('nam-phai')}
                    >
                      Nam Phái (VN)
                    </button>
                    <button
                      type="button"
                      aria-pressed={effectiveSilo === 'toan-thu'}
                      className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${effectiveSilo === 'toan-thu' ? 'vm-btn-ink' : ''}`}
                      style={{ minHeight: '44px', minWidth: '44px' }}
                      onClick={() => onToggleSilo('toan-thu')}
                    >
                      Đẩu Số Toàn Thư
                    </button>
                    <button
                      type="button"
                      aria-pressed={effectiveSilo === 'bac-phai-phi-tinh'}
                      className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${effectiveSilo === 'bac-phai-phi-tinh' ? 'vm-btn-ink' : ''}`}
                      style={{ minHeight: '44px', minWidth: '44px' }}
                      onClick={() => onToggleSilo('bac-phai-phi-tinh')}
                    >
                      Bắc Phái Phi Tinh
                    </button>
                  </div>
                  <p
                    data-testid="customize-sheet-silo-hint"
                    aria-live="polite"
                    style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}
                  >
                    {SILO_DESCRIPTION_VI[effectiveSilo]}
                  </p>
                </>
              )}

              <div className="vm-customize-btn-row" style={{ alignItems: 'center' }}>
                {consensusMode ? (
                  <span className="vm-badge vm-badge-consensus">Hai phái đọc giống nhau</span>
                ) : (
                  <span className="vm-badge vm-badge-vermilion" title={forkedStars.join(', ')}>
                    Có điểm khác giữa 2 phái{hasSihuaFork && forkedStars.length > 0 ? `: ${forkedStars.join(', ')}` : ''}
                  </span>
                )}
                {onToggleDualDiff && (
                  <button
                    type="button"
                    aria-pressed={showDualDiff}
                    className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${showDualDiff ? 'vm-btn-primary' : ''}`}
                    style={{ minHeight: '44px', minWidth: '44px' }}
                    onClick={onToggleDualDiff}
                  >
                    {showDualDiff ? (
                      <Check size={14} strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <ArrowLeftRight size={14} strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span>{showDualDiff ? 'Đang so sánh 2 trường phái' : 'So sánh Nam / Bắc Phái'}</span>
                  </button>
                )}
              </div>
            </section>

            {/* Section 2: Vận hạn & Lớp phủ (all default false) */}
            <section className="vm-customize-section">
              <div className="vm-customize-section-label">Vận hạn &amp; Lớp phủ</div>
              {onChangeTargetYear && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <label htmlFor="vm-target-year" className="mono" style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)' }}>
                    Năm xem hạn (Lưu Niên · {eastAsianAge} tuổi Âm):
                  </label>
                  <select
                    id="vm-target-year"
                    className="vm-select mono h-[44px]"
                    style={{ width: 'auto', minHeight: '44px', height: '44px', padding: '0.35rem 0.65rem' }}
                    value={effectiveTargetYear}
                    onChange={(e) => onChangeTargetYear(Number(e.target.value))}
                  >
                    {(() => {
                      const currentYear = new Date().getFullYear();
                      const years = Array.from({ length: 11 }, (_, idx) => currentYear - 2 + idx);
                      if (!years.includes(effectiveTargetYear)) {
                        years.push(effectiveTargetYear);
                        years.sort((a, b) => a - b);
                      }
                      return years.map((y) => {
                        const stem = STEMS_VI[((y - 4) % 10 + 10) % 10] ?? '';
                        const branch = BRANCHES_VI[((y - 4) % 12 + 12) % 12] ?? '';
                        return (
                          <option key={y} value={y}>
                            {y} · {stem} {branch}
                          </option>
                        );
                      });
                    })()}
                  </select>
                </div>
              )}

              <div className="vm-customize-btn-row">
                <button
                  type="button"
                  aria-pressed={showDaiVanScrubber}
                  className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${showDaiVanScrubber ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px', minWidth: '44px' }}
                  onClick={onToggleDaiVanScrubber}
                >
                  Thanh 10 Đại Vận (100 năm)
                </button>
                <button
                  type="button"
                  aria-pressed={showDvMenhOverlay}
                  className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${showDvMenhOverlay ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px', minWidth: '44px' }}
                  onClick={onToggleDvMenh}
                >
                  Hiện ĐV.Mệnh
                </button>
                <button
                  type="button"
                  aria-pressed={showDvSihuaOverlay}
                  className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${showDvSihuaOverlay ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px', minWidth: '44px' }}
                  onClick={onToggleDvSihua}
                >
                  Hiện ĐV.Tứ Hóa
                </button>
                <button
                  type="button"
                  aria-pressed={showLnSihuaOverlay}
                  className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${showLnSihuaOverlay ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px', minWidth: '44px' }}
                  onClick={onToggleLnSihua}
                >
                  Hiện LN.Tứ Hóa
                </button>
              </div>
              {onChangeLuuNienLayers && luuNienLayers && (
                <div className="mt-2 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-2 space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Lớp Lưu Niên {effectiveTargetYear}
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[var(--ink-deep)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={luuNienLayers.showStars}
                      onChange={() =>
                        onChangeLuuNienLayers({ ...luuNienLayers, showStars: !luuNienLayers.showStars })
                      }
                    />
                    <span>9 Sao Lưu Niên (L.)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-[var(--ink-deep)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={luuNienLayers.showTieuHanNguyet}
                      onChange={() =>
                        onChangeLuuNienLayers({
                          ...luuNienLayers,
                          showTieuHanNguyet: !luuNienLayers.showTieuHanNguyet,
                        })
                      }
                    />
                    <span>Tiểu Hạn &amp; Lưu Nguyệt (Tháng 1–12)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-[var(--ink-deep)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={luuNienLayers.showSihua}
                      onChange={() =>
                        onChangeLuuNienLayers({ ...luuNienLayers, showSihua: !luuNienLayers.showSihua })
                      }
                    />
                    <span>Lưu Tứ Hóa (L. Lộc / Quyền / Khoa / Kỵ)</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      className="vm-btn vm-btn-sm text-[11px]"
                      onClick={() => onChangeLuuNienLayers(OFF_LUU_NIEN_LAYERS)}
                    >
                      Chỉ xem Thiên Bàn
                    </button>
                    <button
                      type="button"
                      className="vm-btn vm-btn-sm text-[11px]"
                      onClick={() => onChangeLuuNienLayers(FULL_LUU_NIEN_LAYERS)}
                    >
                      Xem đủ Vận Hạn
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Section 3: Hiển thị & Thu phóng */}
            <section className="vm-customize-section">
              <div className="vm-customize-section-label">Hiển thị &amp; Thu phóng</div>
              <div className="vm-customize-btn-row" role="group" aria-label="Chế độ hiển thị Địa Bàn">
                <button
                  type="button"
                  aria-pressed={mobileBoardMode === 'overview'}
                  className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${mobileBoardMode === 'overview' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px', minWidth: '44px' }}
                  onClick={() => onChangeMobileBoardMode('overview')}
                >
                  Tổng quan 4×4 (Vừa màn hình)
                </button>
                <button
                  type="button"
                  aria-pressed={mobileBoardMode === 'full-grid'}
                  className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${mobileBoardMode === 'full-grid' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px', minWidth: '44px' }}
                  onClick={() => onChangeMobileBoardMode('full-grid')}
                >
                  Bảng 4×4 đầy đủ (Thu phóng)
                </button>
                <button
                  type="button"
                  aria-pressed={mobileBoardMode === 'cards'}
                  className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${mobileBoardMode === 'cards' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px', minWidth: '44px' }}
                  onClick={() => onChangeMobileBoardMode('cards')}
                >
                  Thẻ đọc dọc
                </button>
              </div>

              <div
                role="group"
                aria-label="Thu phóng bản đồ 12 cung"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}
              >
                <ZoomIn size={16} strokeWidth={1.5} aria-hidden="true" style={{ color: 'var(--ink-muted)' }} />
                {([100, 125, 150] as const).map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    aria-pressed={zoomPct === pct}
                    className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${zoomPct === pct ? 'vm-btn-ink' : ''}`}
                    style={{ minHeight: '44px', minWidth: '44px', padding: '0.35rem 0.65rem' }}
                    onClick={() => onChangeZoomPct(pct)}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </section>

            {/* Section 4: Xuất & Chia sẻ */}
            {(onOpenPoster || onCopyShareUrl || onOpenShare || onCopyAiPrompt) && (
              <section className="vm-customize-section">
                <div className="vm-customize-section-label">Xuất &amp; Chia sẻ</div>
                <div className="vm-customize-btn-row">
                  {onOpenPoster && (
                    <button
                      type="button"
                      className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING}`}
                      style={{ minHeight: '44px', minWidth: '44px' }}
                      onClick={() => {
                        onCloseCustomize();
                        onOpenPoster();
                      }}
                    >
                      <FileImage size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>Lưu ảnh lá số (.PNG / .SVG)</span>
                    </button>
                  )}
                  {(onCopyShareUrl || onOpenShare) && (
                    <button
                      type="button"
                      className={`vm-btn vm-btn-primary vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING}`}
                      style={{ minHeight: '44px', minWidth: '44px' }}
                      onClick={() => {
                        if (onCopyShareUrl) {
                          onCopyShareUrl();
                        } else {
                          onOpenShare?.();
                        }
                      }}
                    >
                      <Link2 size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>{copiedUrlToast ? 'Đã sao chép liên kết!' : 'Chia sẻ liên kết'}</span>
                    </button>
                  )}
                  {onCopyAiPrompt && (
                    <button
                      type="button"
                      data-testid="chart-copy-ai-prompt-btn"
                      className={`vm-btn vm-btn-sm min-h-[44px] min-w-[44px] ${SHEET_FOCUS_RING} ${copiedAiPromptToast ? 'vm-btn-ink' : ''}`}
                      style={{ minHeight: '44px', minWidth: '44px' }}
                      onClick={onCopyAiPrompt}
                    >
                      {copiedAiPromptToast ? (
                        <Check size={15} strokeWidth={1.5} aria-hidden="true" />
                      ) : (
                        <Bot size={15} strokeWidth={1.5} aria-hidden="true" />
                      )}
                      <span>
                        {copiedAiPromptToast ? 'Đã sao chép cho AI Thầy Số!' : 'Copy cho AI Thầy Số'}
                      </span>
                    </button>
                  )}
                </div>
                {onToggleShareMask && (
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      minHeight: '44px',
                      cursor: 'pointer',
                      fontSize: '0.875rem',
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(shareMaskName)}
                      onChange={(e) => onToggleShareMask(e.target.checked)}
                    />
                    <span>Ẩn họ tên thật khi chia sẻ &amp; xuất AI</span>
                  </label>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </>
  );
}
