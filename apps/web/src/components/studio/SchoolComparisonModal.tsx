import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Check, ShieldCheck, X } from 'lucide-react';
import { fetchChartBundle, toBirthInputPayload } from '../../lib/apiClient';
import { cn } from '../../lib/cn';
import { sacredAudio } from '../../lib/sacredAudio';
import type { BirthProfileState } from '../../lib/urlState';
import { useDialogA11y } from '../../lib/useDialogA11y';
import type {
  WebFullBundle,
  WebZiweiSheetViewModel,
  ZiweiSchoolId,
} from '../../types/viewModels';

export interface SchoolComparisonModalProps {
  open: boolean;
  onClose: () => void;
  profile: BirthProfileState;
  activeSilo: ZiweiSchoolId;
  onSelectSilo?: (silo: ZiweiSchoolId) => void;
}

interface SchoolColumnMeta {
  readonly id: ZiweiSchoolId;
  readonly titleVi: string;
  readonly shortVi: string;
  readonly lineageVi: string;
  readonly methodologyFocusVi: string;
  readonly sihuaBasisVi: string;
}

const SCHOOL_COLUMNS: readonly SchoolColumnMeta[] = [
  {
    id: 'nam-phai',
    titleVi: 'Nam Phái (Tân Biên)',
    shortVi: 'Nam Phái',
    lineageVi: 'Vân Đằng Thái Thứ Lang',
    methodologyFocusVi: 'Vòng Thái Tuế (4 thế cục), Tuần–Triệt, 5 bậc độ sáng & ~100 phụ tinh.',
    sihuaBasisVi: 'Sinh Niên + Lưu Tứ Hóa (Canh: Nhật–Vũ–Âm–Đồng; Nhâm: Lương–Tử–Tả–Vũ).',
  },
  {
    id: 'toan-thu',
    titleVi: 'Toàn Thư (Cổ Điển)',
    shortVi: 'Toàn Thư',
    lineageVi: 'Trần Đoàn · La Hồng Tiên',
    methodologyFocusVi: 'Định Cổ Cách Cục (kèm phá cách), Phú Cổ Hán–Việt & độ sáng cổ điển.',
    sihuaBasisVi: 'Sinh Niên Tứ Hóa Toàn Thư (Can Nhâm: Thiên Phủ Hóa Khoa; minh bạch dị bản Canh).',
  },
  {
    id: 'bac-phai-phi-tinh',
    titleVi: 'Bắc Phái Phi Tinh',
    shortVi: 'Bắc Phái',
    lineageVi: 'Khâm Thiên · Lương Nhược Du',
    methodologyFocusVi: 'Thuần 18 tinh diệu, Sinh Niên A/B/C/D, Phi Hóa cung can & Tự Hóa → / ←.',
    sihuaBasisVi: 'Chỉ 18 sao (14 chính + Tả/Hữu/Xương/Khúc); bỏ Miếu–Hãm, Tuần–Triệt & tạp tinh.',
  },
];

function extractMenhThanSummary(sheet?: WebZiweiSheetViewModel): {
  menhText: string;
  thanText: string;
  sihuaList: string[];
  focusDetail: string;
} {
  if (!sheet || sheet.palacesByBranch.length === 0) {
    return {
      menhText: 'Đang đối chiếu…',
      thanText: '—',
      sihuaList: [],
      focusDetail: 'Chưa có dữ liệu bảng cung cho hệ phái này.',
    };
  }

  const menhPalace =
    sheet.palacesByBranch.find((p) => p.isMenh) ?? sheet.palacesByBranch[sheet.menhBranch];
  const thanPalace =
    sheet.palacesByBranch.find((p) => p.isThan) ?? sheet.palacesByBranch[sheet.thanBranch];

  const isBacPhai = sheet.silo === 'bac-phai-phi-tinh';

  const formatStars = (p?: WebZiweiSheetViewModel['palacesByBranch'][number]) => {
    if (!p) return '—';
    if (p.majorStars.length === 0) {
      const borrowed = p.borrowedMajorStars.map((s) => s.name).join(', ');
      return borrowed ? `Vô Chính Diệu (chiếu ${borrowed})` : 'Vô Chính Diệu';
    }
    return p.majorStars
      .map((s) => {
        const bright = !isBacPhai && s.brightness ? ` (${s.brightness})` : '';
        const sh = s.sihuaTransform ? ` [${s.sihuaTransform.replace('Hóa ', '')}]` : '';
        return `${s.name}${bright}${sh}`;
      })
      .join(' · ');
  };

  const sihuaEntries: string[] = [];
  for (const p of sheet.palacesByBranch) {
    for (const s of [...p.majorStars, ...p.minorStars]) {
      if (s.sihuaTransform) {
        sihuaEntries.push(`${s.sihuaTransform.replace('Hóa ', '')}: ${s.name} (${p.palaceName})`);
      }
    }
  }

  let focusDetail = '';
  if (sheet.silo === 'nam-phai') {
    const tuanTriet = menhPalace
      ? [menhPalace.tuanTrung ? 'Tuần' : null, menhPalace.trietLo ? 'Triệt' : null]
          .filter(Boolean)
          .join(' · ')
      : '';
    focusDetail = [
      menhPalace?.thaiTueLabel ? `Thái Tuế Mệnh: ${menhPalace.thaiTueLabel}` : null,
      tuanTriet ? `Không vong tại Mệnh: ${tuanTriet}` : 'Mệnh không đóng Tuần–Triệt trực tiếp',
      sheet.cucNameVi,
    ]
      .filter(Boolean)
      .join(' · ');
  } else if (sheet.silo === 'toan-thu') {
    const patterns = (sheet.structuredPatterns ?? [])
      .slice(0, 3)
      .map((pat) => pat.nameVi)
      .join(', ');
    focusDetail = patterns
      ? `Cách cục ghi nhận: ${patterns}`
      : `Khung cổ điển: ${sheet.cucNameVi} · ${sheet.napAmVi}`;
  } else {
    const laiNhan = sheet.laiNhanCung
      ? `Lai Nhân Cung: ${sheet.laiNhanCung.primaryPalaceName} (${sheet.laiNhanCung.stemVi} ${sheet.laiNhanCung.primaryBranchVi})`
      : 'Soi đường bay A/B/C/D giữa Ngã Cung và Tha Cung';
    const selfCount = sheet.palacesByBranch.reduce(
      (sum, p) =>
        sum + (p.selfTransforms?.length ?? 0) + (p.centripetalTransforms?.length ?? 0),
      0,
    );
    focusDetail = `${laiNhan}${selfCount > 0 ? ` · ${selfCount} điểm Tự Hóa (→/←)` : ''}`;
  }

  return {
    menhText: menhPalace
      ? `${menhPalace.branchVi} — ${formatStars(menhPalace)}`
      : '—',
    thanText: thanPalace
      ? `Cư ${thanPalace.palaceName} (${thanPalace.branchVi}) — ${formatStars(thanPalace)}`
      : '—',
    sihuaList: Array.from(new Set(sihuaEntries)).slice(0, 4),
    focusDetail,
  };
}

export function SchoolComparisonModal({
  open,
  onClose,
  profile,
  activeSilo,
  onSelectSilo,
}: SchoolComparisonModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compareBundle, setCompareBundle] = useState<WebFullBundle | null>(null);
  const [mobileTab, setMobileTab] = useState<ZiweiSchoolId>(activeSilo);

  useDialogA11y(open, onClose, dialogRef);

  useEffect(() => {
    if (open) {
      setMobileTab(activeSilo);
    }
  }, [open, activeSilo]);

  // STRICT OPT-IN: only fetch includeAltSilos: true when the user explicitly opens this modal
  useEffect(() => {
    if (!open) return undefined;
    const ctrl = new AbortController();
    setLoading(true);
    setError(null);

    fetchChartBundle(
      {
        birthInput: toBirthInputPayload(profile),
        includeAltSilos: true,
      },
      ctrl.signal,
    )
      .then((res) => {
        if (!ctrl.signal.aborted) {
          setCompareBundle(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) {
          setError(
            err instanceof Error && err.message.trim()
              ? err.message
              : 'Chưa thể tải bảng đối chiếu 3 hệ phái lúc này.',
          );
          setLoading(false);
        }
      });

    return () => {
      ctrl.abort();
    };
  }, [open, profile]);

  const sheetBySchool = useMemo<Record<ZiweiSchoolId, WebZiweiSheetViewModel | undefined>>(() => {
    if (!compareBundle) {
      return {
        'nam-phai': undefined,
        'toan-thu': undefined,
        'bac-phai-phi-tinh': undefined,
      };
    }
    const active = compareBundle.activeSheet;
    return {
      'nam-phai': compareBundle.namPhaiSheet ?? (active.silo === 'nam-phai' ? active : undefined),
      'toan-thu': compareBundle.toanThuSheet ?? (active.silo === 'toan-thu' ? active : undefined),
      'bac-phai-phi-tinh':
        compareBundle.bacPhaiSheet ?? (active.silo === 'bac-phai-phi-tinh' ? active : undefined),
    };
  }, [compareBundle]);

  if (!open) return null;

  const renderColumnCard = (col: SchoolColumnMeta) => {
    const sheet = sheetBySchool[col.id];
    const summary = extractMenhThanSummary(sheet);
    const isCurrent = col.id === activeSilo;

    return (
      <div
        key={col.id}
        data-testid={`school-compare-col-${col.id}`}
        className={cn(
          'flex flex-col justify-between rounded-xl border bg-[var(--bg-canvas)] p-3.5 sm:p-4 space-y-3.5',
          isCurrent ? 'border-[var(--vermilion-border)]' : 'border-[var(--border-fine)]',
        )}
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--border-fine)] pb-2.5">
            <div className="min-w-0">
              <h3 className="m-0 text-[15px] font-bold text-[var(--ink-deep)]">{col.titleVi}</h3>
              <p className="m-0 text-[12px] text-[var(--ink-muted)]">{col.lineageVi}</p>
            </div>
            {isCurrent && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--vermilion-ink)]">
                <Check size={12} aria-hidden="true" />
                <span>Đang xem</span>
              </span>
            )}
          </div>

          <div className="space-y-1">
            <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--astral-gold-ink)]">
              Cung Mệnh &amp; Thân
            </p>
            <p className="m-0 text-[13.5px] leading-snug text-[var(--ink-deep)]">
              <strong className="font-semibold">Mệnh:</strong> {summary.menhText}
            </p>
            <p className="m-0 text-[13px] leading-snug text-[var(--ink-secondary)]">
              <strong className="font-semibold text-[var(--ink-deep)]">Thân:</strong>{' '}
              {summary.thanText}
            </p>
          </div>

          <div className="space-y-1">
            <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--astral-gold-ink)]">
              Tứ Hóa theo phái
            </p>
            {summary.sihuaList.length > 0 ? (
              <ul className="m-0 list-none p-0 space-y-1 text-[13px] text-[var(--ink-deep)]">
                {summary.sihuaList.map((entry) => (
                  <li
                    key={entry}
                    className="rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-1"
                  >
                    {entry}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-[13px] text-[var(--ink-secondary)]">{col.sihuaBasisVi}</p>
            )}
          </div>

          <div className="space-y-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-2.5">
            <p className="m-0 text-[12px] font-semibold text-[var(--ink-deep)]">
              Trọng tâm phương pháp
            </p>
            <p className="m-0 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
              {col.methodologyFocusVi}
            </p>
            <p className="m-0 pt-1 text-[12.5px] font-medium text-[var(--astral-gold-ink)]">
              {summary.focusDetail}
            </p>
          </div>
        </div>

        {onSelectSilo && !isCurrent && (
          <button
            type="button"
            onClick={() => {
              sacredAudio.playPaperTurn();
              onSelectSilo(col.id);
              onClose();
            }}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[13px] font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-elevated)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
          >
            Chuyển sang xem {col.shortVi}
          </button>
        )}
      </div>
    );
  };

  return (
    <div
      className="vm-print-hide fixed inset-0 z-[70] flex items-center justify-center bg-[var(--backdrop-scrim)] p-3 sm:p-5"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="school-comparison-modal-title"
        tabIndex={-1}
        data-testid="school-comparison-modal"
        className="flex max-h-[90dvh] w-full max-w-[1040px] flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-deep)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-fine)] px-4 py-3.5 sm:px-6">
          <div className="min-w-0 space-y-0.5">
            <p className="m-0 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-[var(--astral-gold-ink)]">
              <ArrowLeftRight size={13} aria-hidden="true" />
              <span>ĐỐI CHIẾU CHỦ ĐỘNG 3 HỆ PHÁI</span>
            </p>
            <h2
              id="school-comparison-modal-title"
              className="m-0 font-display text-[20px] sm:text-[22px] font-bold leading-snug text-[var(--ink-deep)]"
            >
              So sánh Nam Phái · Toàn Thư · Bắc Phái Phi Tinh
            </h2>
          </div>
          <button
            type="button"
            aria-label="Đóng bảng đối chiếu 3 phái"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-4">
          {loading ? (
            <div
              role="status"
              aria-live="polite"
              data-testid="school-comparison-loading"
              className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-8 text-center text-[14.5px] text-[var(--ink-secondary)]"
            >
              Đang an sao độc lập trên cả 3 hệ phái để đối chiếu…
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-xl border border-[var(--vermilion-border)] bg-[var(--bg-canvas)] p-5 space-y-2 text-[14px] text-[var(--ink-secondary)]"
            >
              <p className="m-0 font-semibold text-[var(--ink-deep)]">
                Không thể tải đối chiếu lúc này
              </p>
              <p className="m-0">{error}</p>
            </div>
          ) : (
            <>
              {compareBundle?.hasSihuaFork && compareBundle.forkedStars.length > 0 && (
                <div className="rounded-xl border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[var(--ink-deep)]">
                  <strong>Điểm khác biệt Tứ Hóa giữa các hệ phái:</strong>{' '}
                  {compareBundle.forkedStars.join(', ')}. Đây là khác biệt lịch sử về bảng Tứ Hóa
                  giữa các cổ bản (nhất là Can Canh và Can Nhâm), không phải lỗi an sao.
                </div>
              )}

              {/* Mobile Tabs (< lg) */}
              <div
                role="tablist"
                aria-label="Chọn hệ phái cần xem trên di động"
                className="grid grid-cols-3 gap-1.5 lg:hidden"
              >
                {SCHOOL_COLUMNS.map((col) => {
                  const selected = col.id === mobileTab;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setMobileTab(col.id)}
                      className={cn(
                        'min-h-[44px] rounded-lg border px-2 text-[12.5px] font-semibold cursor-pointer',
                        selected
                          ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-anchor)] text-[var(--vermilion-cta-text)]'
                          : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                      )}
                    >
                      {col.shortVi}
                    </button>
                  );
                })}
              </div>

              <div className="lg:hidden">
                {renderColumnCard(
                  SCHOOL_COLUMNS.find((c) => c.id === mobileTab) ?? SCHOOL_COLUMNS[0]!,
                )}
              </div>

              {/* Desktop 3-Column Side-by-Side (>= lg) */}
              <div className="hidden lg:grid lg:grid-cols-3 lg:gap-4">
                {SCHOOL_COLUMNS.map((col) => renderColumnCard(col))}
              </div>
            </>
          )}
        </div>

        {/* Anti-Blending Footnote */}
        <footer className="border-t border-[var(--border-fine)] bg-[var(--bg-recessed)] px-4 py-3 sm:px-6">
          <p className="m-0 flex items-start gap-2 text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
            <ShieldCheck
              size={15}
              aria-hidden="true"
              className="mt-0.5 shrink-0 text-[var(--jade-ink)]"
            />
            <span>
              Bảng đối chiếu chỉ tải khi bạn chủ động mở. Khi đọc bài luận và hỏi AI, hệ thống luôn
              giữ cô lập tuyệt đối theo đúng 1 hệ phái bạn đang chọn để không trộn lẫn quy tắc.
            </span>
          </p>
        </footer>
      </div>
    </div>
  );
}

export default SchoolComparisonModal;
