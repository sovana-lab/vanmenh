import { Eye, EyeOff, RotateCcw, Sparkles } from 'lucide-react';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import type { WebDaiHanCycleViewModel, WebSihuaPlacementViewModel } from '../types/viewModels';

export interface DaiVanTimelineScrubberProps {
  cycles: readonly WebDaiHanCycleViewModel[];
  selectedBranch: number | null;
  currentBranch: number | null;
  showDvMenhOverlay: boolean;
  showDvSihuaOverlay: boolean;
  activeTransforms: readonly WebSihuaPlacementViewModel[];
  onSelectBranch: (branchIndex: number) => void;
  onResetToCurrent: () => void;
  onToggleDvMenh: () => void;
  onToggleDvSihua: () => void;
}

const SIHUA_SHORT: Readonly<Record<WebSihuaPlacementViewModel['transform'], string>> = {
  'Hóa Lộc': 'ĐV.Lộc',
  'Hóa Quyền': 'ĐV.Quyền',
  'Hóa Khoa': 'ĐV.Khoa',
  'Hóa Kỵ': 'ĐV.Kỵ',
};

const SIHUA_CLASS: Readonly<Record<WebSihuaPlacementViewModel['transform'], string>> = {
  'Hóa Lộc': 'is-loc',
  'Hóa Quyền': 'is-quyen',
  'Hóa Khoa': 'is-khoa',
  'Hóa Kỵ': 'is-ky',
};

export function DaiVanTimelineScrubber({
  cycles,
  selectedBranch,
  currentBranch,
  showDvMenhOverlay,
  showDvSihuaOverlay,
  activeTransforms,
  onSelectBranch,
  onResetToCurrent,
  onToggleDvMenh,
  onToggleDvSihua,
}: DaiVanTimelineScrubberProps) {
  if (cycles.length === 0) return null;

  const activeIdx = cycles.findIndex((c) => c.branchIndex === selectedBranch);
  const activeCycle = activeIdx >= 0 ? cycles[activeIdx]! : null;
  const prevCycle = activeIdx > 0 ? cycles[activeIdx - 1] ?? null : null;
  const isCustomSelected =
    currentBranch !== null && selectedBranch !== null && selectedBranch !== currentBranch;

  return (
    <section className="vm-daivan-scrubber" aria-label="Thanh chọn giai đoạn 100 năm">
      <div className="vm-daivan-head">
        <div className="vm-daivan-title-wrap">
          <span className="vm-daivan-kicker">LỘ TRÌNH 100 NĂM · 10 ĐẠI VẬN</span>
          <h3 className="vm-daivan-title">
            {activeCycle ? (
              <>
                Đang chiếu: ĐV {activeCycle.index} ({activeCycle.startAge}–{activeCycle.endAge}t ·{' '}
                {activeCycle.startYear}–{activeCycle.endYear}) · Cung {activeCycle.palaceName} (
                {activeCycle.stemVi} {activeCycle.branchVi})
              </>
            ) : (
              'Ngoài khung 10 Đại Vận (đang chiếu Đại Hạn hiện tại)'
            )}
          </h3>
        </div>

        {/* Auxiliary controls strictly outside any [aria-label*="Đại Vận"] container */}
        <div className="vm-daivan-controls" role="group" aria-label="Tùy chọn lớp phủ 100 năm">
          <button
            type="button"
            className={`vm-btn vm-btn-sm vm-daivan-toggle ${showDvMenhOverlay ? 'vm-btn-ink' : ''}`}
            aria-pressed={showDvMenhOverlay}
            onClick={onToggleDvMenh}
          >
            {showDvMenhOverlay ? (
              <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <EyeOff size={14} strokeWidth={1.5} aria-hidden="true" />
            )}
            <span>{showDvMenhOverlay ? 'Ẩn ĐV.Mệnh' : 'Hiện ĐV.Mệnh'}</span>
          </button>

          <button
            type="button"
            className={`vm-btn vm-btn-sm vm-daivan-toggle ${showDvSihuaOverlay ? 'vm-btn-ink' : ''}`}
            aria-pressed={showDvSihuaOverlay}
            onClick={onToggleDvSihua}
          >
            <Sparkles size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>{showDvSihuaOverlay ? 'Ẩn ĐV.Tứ Hóa' : 'Hiện ĐV.Tứ Hóa'}</span>
          </button>

          {isCustomSelected && (
            <button
              type="button"
              className="vm-btn vm-btn-sm vm-daivan-toggle"
              onClick={onResetToCurrent}
            >
              <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Về hiện tại</span>
            </button>
          )}
        </div>
      </div>

      {/* Strictly ONLY the 10 Đại Vận role="tab" buttons live inside this tablist */}
      <div
        className="vm-daivan-strip"
        role="tablist"
        aria-label="Dòng thời gian 10 Đại Vận 100 năm"
      >
        {cycles.map((cycle, idx) => {
          const isSelected = activeCycle !== null && cycle.branchIndex === activeCycle.branchIndex;
          const tabIndex = isSelected || (activeCycle === null && idx === 0) ? 0 : -1;
          return (
            <button
              key={`${cycle.index}-${cycle.branchIndex}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={tabIndex}
              className={`vm-daivan-pill ${isSelected ? 'is-selected' : ''} ${cycle.isCurrent ? 'is-current' : ''}`}
              onClick={() => onSelectBranch(cycle.branchIndex)}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, idx, cycles.length, (nextIdx) => {
                  const target = cycles[nextIdx];
                  if (target) onSelectBranch(target.branchIndex);
                })
              }
            >
              <span className="vm-daivan-pill-top">
                <span className="mono vm-daivan-age">
                  {cycle.startAge}–{cycle.endAge}t
                </span>
                {cycle.isCurrent ? (
                  <span className="vm-daivan-tag is-now">Đang đi qua</span>
                ) : (
                  <span className="vm-daivan-tag">
                    {idx === 0 ? 'Khởi vận' : 'Giao vận'}
                  </span>
                )}
              </span>
              <span className="vm-daivan-palace">{cycle.palaceName}</span>
              <span className="mono vm-daivan-meta">
                {cycle.startYear}–{cycle.endYear} · {cycle.stemVi[0]}.{cycle.branchVi}
              </span>
            </button>
          );
        })}
      </div>

      {/* Transition Marker & Compact 4-Transform Summary Bar */}
      <div className="vm-daivan-summary">
        <div className="vm-daivan-transition">
          {activeCycle ? (
            prevCycle ? (
              <span>
                <strong>Giao vận:</strong> chuyển từ cung {prevCycle.palaceName} ({prevCycle.branchVi}) →{' '}
                <strong>{activeCycle.palaceName}</strong> ({activeCycle.branchVi}) từ tuổi{' '}
                {activeCycle.startAge} (năm {activeCycle.startYear})
              </span>
            ) : (
              <span>
                <strong>Khởi vận đầu đời:</strong> lập cung {activeCycle.palaceName} (
                {activeCycle.stemVi} {activeCycle.branchVi}) từ tuổi {activeCycle.startAge} (năm{' '}
                {activeCycle.startYear})
              </span>
            )
          ) : (
            <span>
              <strong>Hậu vận trên 100 tuổi:</strong> đang chiếu Đại Hạn hiện tại ngoài khung 10 Đại Vận — chọn bất kỳ giai đoạn nào phía trên để đối chiếu.
            </span>
          )}
        </div>

        {activeTransforms.length > 0 && (
          <div className="vm-daivan-sihua-bar" aria-label="Tứ Hóa của giai đoạn đang chọn">
            {activeTransforms.map((tr) => (
              <span
                key={`${tr.transform}-${tr.starName}`}
                className={`vm-daivan-sihua-chip ${SIHUA_CLASS[tr.transform]}`}
              >
                <strong className="mono">{SIHUA_SHORT[tr.transform]}</strong>
                <span>
                  {tr.starName} → {tr.palaceName} ({tr.branchVi})
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
