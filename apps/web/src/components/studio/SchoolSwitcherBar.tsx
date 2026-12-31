import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  GitBranch,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { ensureClassicalCjkFont } from '../../lib/loadClassicalCjkFont';
import { sacredAudio } from '../../lib/sacredAudio';
import type { WebSchoolLensViewModel, ZiweiSchoolId } from '../../types/viewModels';

export interface SchoolSwitcherBarProps {
  activeSilo: ZiweiSchoolId;
  schoolLens?: WebSchoolLensViewModel | null;
  onChangeSilo: (silo: ZiweiSchoolId) => void;
  onOpenComparison?: () => void;
  compact?: boolean;
  defaultLensOpen?: boolean;
  className?: string;
}

const SCHOOL_BUTTONS: readonly {
  id: ZiweiSchoolId;
  labelVi: string;
  compactLabelVi: string;
  fallbackSummaryVi: string;
}[] = [
  {
    id: 'nam-phai',
    labelVi: 'Nam Phái',
    compactLabelVi: 'Nam Phái',
    fallbackSummaryVi:
      'Nam Phái (Tân Biên): luận tổng hợp Chính–Phụ tinh, 5 bậc độ sáng, Vòng Thái Tuế và Tuần–Triệt.',
  },
  {
    id: 'toan-thu',
    labelVi: 'Toàn Thư',
    compactLabelVi: 'Toàn Thư',
    fallbackSummaryVi:
      'Đẩu Số Toàn Thư (Cổ Điển): định Cổ Cách Cục (kèm điều kiện phá cách), đối chiếu Phú Cổ và Sinh Niên Tứ Hóa.',
  },
  {
    id: 'bac-phai-phi-tinh',
    labelVi: 'Bắc Phái Phi Tinh',
    compactLabelVi: 'Phi Tinh',
    fallbackSummaryVi:
      'Bắc Phái Phi Tinh: thuần 18 tinh diệu, Sinh Niên A/B/C/D, Cung Can Phi Hóa và Tự Hóa → / ←.',
  },
];

function sihuaBadgeStyle(code: 'A' | 'B' | 'C' | 'D') {
  switch (code) {
    case 'A':
      return {
        backgroundColor: 'var(--sihua-loc-bg)',
        borderColor: 'var(--sihua-loc-border)',
        color: 'var(--sihua-loc-ink)',
      };
    case 'B':
      return {
        backgroundColor: 'var(--sihua-quyen-bg)',
        borderColor: 'var(--sihua-quyen-border)',
        color: 'var(--sihua-quyen-ink)',
      };
    case 'C':
      return {
        backgroundColor: 'var(--sihua-khoa-bg)',
        borderColor: 'var(--sihua-khoa-border)',
        color: 'var(--sihua-khoa-ink)',
      };
    case 'D':
    default:
      return {
        backgroundColor: 'var(--sihua-ky-bg)',
        borderColor: 'var(--sihua-ky-border)',
        color: 'var(--sihua-ky-ink)',
      };
  }
}

function renderKeyPointBullet(point: string) {
  const colonIdx = point.indexOf(':');
  if (colonIdx > 0 && colonIdx <= 36) {
    const label = point.slice(0, colonIdx).trim();
    const rest = point.slice(colonIdx + 1).trim();
    return (
      <>
        <strong className="font-semibold text-[var(--ink-deep)]">{label}:</strong> {rest}
      </>
    );
  }
  return point;
}

export function SchoolSwitcherBar({
  activeSilo,
  schoolLens,
  onChangeSilo,
  onOpenComparison,
  compact = false,
  defaultLensOpen = true,
  className,
}: SchoolSwitcherBarProps) {
  const [lensOpen, setLensOpen] = useState<boolean>(defaultLensOpen);

  const matchingLens = schoolLens && schoolLens.school === activeSilo ? schoolLens : null;
  const activeMeta =
    SCHOOL_BUTTONS.find((item) => item.id === activeSilo) ?? SCHOOL_BUTTONS[0]!;

  useEffect(() => {
    if (lensOpen && matchingLens?.quotes?.some((q) => Boolean(q.hanzi))) {
      void ensureClassicalCjkFont();
    }
  }, [lensOpen, matchingLens]);

  return (
    <section
      aria-label="Chọn hệ phái Tử Vi và lăng kính học thuật"
      data-testid="school-switcher-bar"
      data-active-silo={activeSilo}
      className={cn(
        'vm-print-hide rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] text-[var(--ink-deep)] [overflow-wrap:anywhere]',
        compact ? 'p-2.5 sm:p-3 space-y-2.5' : 'p-3 sm:p-4 space-y-3',
        className,
      )}
    >
      {/* Row 1: Segmented School Selector + Opt-In Compare Button */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Chọn trường phái Tử Vi"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-1"
        >
          {SCHOOL_BUTTONS.map((btn) => {
            const isSelected = btn.id === activeSilo;
            return (
              <button
                key={btn.id}
                type="button"
                data-testid={`school-switch-${btn.id}`}
                aria-pressed={isSelected}
                onClick={() => {
                  if (btn.id !== activeSilo) {
                    onChangeSilo(btn.id);
                  }
                }}
                className={cn(
                  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md px-3 text-[13px] font-semibold transition-colors duration-150 motion-reduce:transition-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]',
                  isSelected
                    ? 'border border-[var(--vermilion-border)] bg-[var(--vermilion-anchor)] text-[var(--vermilion-cta-text)]'
                    : 'border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-deep)]',
                )}
              >
                {compact ? btn.compactLabelVi : btn.labelVi}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenComparison && (
            <button
              type="button"
              data-testid="school-compare-trigger-btn"
              onClick={() => {
                sacredAudio.playPaperTurn();
                onOpenComparison();
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-3 text-[13px] font-semibold text-[var(--astral-gold-ink)] transition-colors hover:bg-[var(--bg-elevated)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
            >
              <ArrowLeftRight size={14} aria-hidden="true" />
              <span>Đối chiếu 3 phái</span>
            </button>
          )}

          <button
            type="button"
            data-testid="school-lens-toggle-btn"
            aria-expanded={lensOpen}
            aria-controls="school-lens-panel-content"
            onClick={() => {
              sacredAudio.playPaperTurn();
              setLensOpen((v) => !v);
            }}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
          >
            <span>Lăng kính phái</span>
            {lensOpen ? (
              <ChevronUp size={15} aria-hidden="true" />
            ) : (
              <ChevronDown size={15} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Row 2: Collapsible School Lens Panel */}
      {lensOpen && (
        <div
          id="school-lens-panel-content"
          data-testid="school-lens-panel"
          className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5 sm:p-4 space-y-3.5"
        >
          {!matchingLens ? (
            <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
              {activeMeta.fallbackSummaryVi}
            </p>
          ) : (
            <>
              {/* Header & Core Principle */}
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border-fine)] pb-2.5">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14.5px] font-semibold text-[var(--ink-deep)]">
                      {matchingLens.labelVi}
                    </span>
                    {activeSilo === 'bac-phai-phi-tinh' && (
                      <span
                        data-testid="bac-phai-18-stars-badge"
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-2 py-0.5 text-[12px] font-semibold text-[var(--astral-gold-ink)]"
                      >
                        <GitBranch size={12} aria-hidden="true" />
                        <span>Thuần 18 tinh diệu</span>
                      </span>
                    )}
                  </div>
                  <p className="m-0 text-[12.5px] text-[var(--ink-muted)]">
                    {matchingLens.lineageVi}
                  </p>
                </div>
                {matchingLens.focusTagsVi.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {matchingLens.focusTagsVi.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-[12px] font-medium text-[var(--ink-secondary)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <p className="m-0 text-[14px] leading-[1.68] text-[var(--ink-secondary)]">
                {matchingLens.corePrincipleVi}
              </p>

              {/* NAM PHÁI: Vòng Thái Tuế Group Card (Single Canonical Owner) */}
              {activeSilo === 'nam-phai' && matchingLens.namPhaiThaiTueGroup && (
                <div
                  data-testid="lens-nam-phai-thai-tue"
                  className="rounded-lg border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] p-3 space-y-2 min-w-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-[0.06em] text-[var(--astral-gold-ink)]">
                      <Compass size={13} aria-hidden="true" />
                      <span>Vòng Thái Tuế · {matchingLens.namPhaiThaiTueGroup.groupNameVi}</span>
                    </span>
                    <span className="text-[12.5px] font-semibold text-[var(--ink-deep)]">
                      {matchingLens.namPhaiThaiTueGroup.menhRoleVi}
                    </span>
                  </div>
                  <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                    {matchingLens.namPhaiThaiTueGroup.plainMeaningVi}
                  </p>
                  {matchingLens.namPhaiThaiTueGroup.keyPointsVi &&
                    matchingLens.namPhaiThaiTueGroup.keyPointsVi.length > 0 && (
                      <ul className="m-0 space-y-1 pl-4 list-disc text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                        {matchingLens.namPhaiThaiTueGroup.keyPointsVi.map((kp, i) => (
                          <li key={i} className="min-w-0 [overflow-wrap:anywhere]">
                            {renderKeyPointBullet(kp)}
                          </li>
                        ))}
                      </ul>
                    )}
                </div>
              )}

              {/* BẮC PHÁI: Sinh Niên A/B/C/D Chips */}
              {activeSilo === 'bac-phai-phi-tinh' &&
                matchingLens.bacPhaiSinhNien &&
                matchingLens.bacPhaiSinhNien.length > 0 && (
                  <div data-testid="lens-bac-phai-sinh-nien" className="space-y-2">
                    <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--astral-gold-ink)]">
                      Sinh Niên Tứ Hóa (A · B · C · D)
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {matchingLens.bacPhaiSinhNien.map((item) => (
                        <div
                          key={`${item.code}-${item.starName}`}
                          className="rounded-lg border p-2.5 space-y-1"
                          style={sihuaBadgeStyle(item.code)}
                        >
                          <div className="flex items-center justify-between gap-2 text-[13px] font-semibold">
                            <span>
                              <span className="mono">{item.code}</span> · Hóa {item.transform}
                            </span>
                            <span>
                              {item.starName} · {item.palaceNameVi}
                            </span>
                          </div>
                          <p className="m-0 text-[12.5px] leading-snug text-[var(--ink-deep)]">
                            {item.meaningVi}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* BẮC PHÁI: Cung Can Phi Hóa Arrow Rows */}
              {activeSilo === 'bac-phai-phi-tinh' &&
                matchingLens.bacPhaiFlights &&
                matchingLens.bacPhaiFlights.length > 0 && (
                  <div data-testid="lens-bac-phai-flights" className="space-y-2">
                    <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--astral-gold-ink)]">
                      Đường bay Cung Can Phi Hóa
                    </p>
                    <div className="space-y-1.5">
                      {matchingLens.bacPhaiFlights.slice(0, 6).map((f, idx) => (
                        <div
                          key={`${f.fromPalaceVi}-${f.toPalaceVi}-${f.code}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-2 text-[13px]"
                        >
                          <div className="flex flex-wrap items-center gap-1.5 font-medium text-[var(--ink-deep)]">
                            <span>
                              {f.fromPalaceVi}{' '}
                              <span className="text-[var(--ink-muted)]">({f.fromStemVi})</span>
                            </span>
                            <ArrowRight
                              size={13}
                              aria-hidden="true"
                              className="text-[var(--astral-gold-ink)]"
                            />
                            <span>{f.toPalaceVi}</span>
                            <span
                              className="rounded px-1.5 py-0.5 text-[12px] font-semibold border"
                              style={sihuaBadgeStyle(f.code)}
                            >
                              {f.transform} ({f.code}) · {f.starName}
                            </span>
                          </div>
                          <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                            {f.targetKind === 'nga-cung' ? 'Ngã Cung' : 'Tha Cung'} · {f.relationVi}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* BẮC PHÁI: Tự Hóa (→ Ly tâm / ← Hướng tâm) */}
              {activeSilo === 'bac-phai-phi-tinh' &&
                matchingLens.bacPhaiSelfTransforms &&
                matchingLens.bacPhaiSelfTransforms.length > 0 && (
                  <div data-testid="lens-bac-phai-self-transforms" className="space-y-2">
                    <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--astral-gold-ink)]">
                      Tự Hóa (→ Ly tâm · ← Hướng tâm)
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {matchingLens.bacPhaiSelfTransforms.slice(0, 6).map((st, idx) => (
                        <div
                          key={`${st.palaceNameVi}-${st.direction}-${st.code}-${idx}`}
                          className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-2 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-[var(--ink-deep)]">
                            <span>
                              {st.palaceNameVi}{' '}
                              <span
                                className={cn(
                                  'mono',
                                  st.direction === 'ly-tam'
                                    ? 'text-[var(--vermilion-ink)]'
                                    : 'text-[var(--jade-ink)]',
                                )}
                              >
                                {st.arrow}
                              </span>{' '}
                              {st.transform} ({st.code})
                            </span>
                            <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                              {st.direction === 'ly-tam' ? 'Ly tâm' : 'Hướng tâm'} · {st.starName}
                            </span>
                          </div>
                          <p className="m-0 text-[12.5px] leading-snug text-[var(--ink-secondary)]">
                            {st.meaningVi}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* BẮC PHÁI: Thể–Dụng Tam Tài */}
              {activeSilo === 'bac-phai-phi-tinh' && matchingLens.tamTaiNoteVi && (
                <p
                  data-testid="lens-bac-phai-tam-tai"
                  className="m-0 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 py-2 text-[13px] leading-relaxed text-[var(--ink-secondary)]"
                >
                  <strong className="text-[var(--ink-deep)]">Thể – Dụng Tam Tài:</strong>{' '}
                  {matchingLens.tamTaiNoteVi}
                </p>
              )}

              {/* Highlights (deduplicated against namPhaiThaiTueGroup, enriched with keyPointsVi) */}
              {(() => {
                const visibleHighlights = matchingLens.highlights.filter(
                  (hl) =>
                    !(
                      activeSilo === 'nam-phai' &&
                      matchingLens.namPhaiThaiTueGroup &&
                      /vòng\s+thái\s+tuế/i.test(hl.labelVi)
                    ),
                );
                if (visibleHighlights.length === 0) return null;
                return (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {visibleHighlights.slice(0, 4).map((hl, idx) => (
                      <div
                        key={`${hl.labelVi}-${idx}`}
                        className={cn(
                          'min-w-0 rounded-lg border bg-[var(--bg-surface)] p-2.5 sm:p-3 space-y-1.5',
                          hl.tone === 'caution'
                            ? 'border-[var(--vermilion-border)]'
                            : hl.tone === 'positive'
                              ? 'border-[var(--jade-border)]'
                              : 'border-[var(--border-fine)]',
                        )}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                          <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                            {hl.labelVi}
                          </span>
                          <span className="text-[13px] font-semibold text-[var(--ink-deep)]">
                            {hl.valueVi}
                          </span>
                        </div>
                        <p className="m-0 text-[13px] leading-snug text-[var(--ink-secondary)]">
                          {hl.detailVi}
                        </p>
                        {hl.keyPointsVi && hl.keyPointsVi.length > 0 && (
                          <ul className="m-0 space-y-1 pl-4 list-disc text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                            {hl.keyPointsVi.slice(0, 3).map((kp, kIdx) => (
                              <li key={kIdx} className="min-w-0 [overflow-wrap:anywhere]">
                                {renderKeyPointBullet(kp)}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* TOÀN THƯ: Authentic Classical Quotes */}
              {activeSilo === 'toan-thu' &&
                matchingLens.quotes &&
                matchingLens.quotes.length > 0 && (
                  <div data-testid="lens-toan-thu-quotes" className="space-y-2">
                    <p className="m-0 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--astral-gold-ink)]">
                      <BookOpen size={13} aria-hidden="true" />
                      <span>Phú Cổ Toàn Thư đối chiếu</span>
                    </p>
                    <div className="space-y-2">
                      {matchingLens.quotes.slice(0, 3).map((q, idx) => (
                        <blockquote
                          key={`${q.titleVi}-${idx}`}
                          className="m-0 rounded-lg border-l-2 border-l-[var(--astral-gold)] bg-[var(--bg-surface)] px-3 py-2.5 space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[12.5px]">
                            <strong className="text-[var(--ink-deep)]">{q.titleVi}</strong>
                            <span className="text-[var(--ink-muted)]">{q.sourceVi}</span>
                          </div>
                          {q.hanzi && (
                            <p
                              className="m-0 text-[15.5px] leading-snug text-[var(--ink-deep)]"
                              style={{
                                fontFamily: "'Chiron Sung HK Variable', 'LXGW WenKai TC', serif",
                              }}
                            >
                              {q.hanzi}
                            </p>
                          )}
                          {q.hanViet && (
                            <p className="m-0 text-[12.5px] italic text-[var(--astral-gold-ink)]">
                              {q.hanViet}
                            </p>
                          )}
                          <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                            {q.meaningVi}
                          </p>
                        </blockquote>
                      ))}
                    </div>
                  </div>
                )}

              {/* Tứ Hóa Note & Isolation Boundary */}
              <div className="space-y-1 border-t border-[var(--border-fine)] pt-2.5 text-[12.5px] leading-relaxed text-[var(--ink-muted)]">
                {matchingLens.tuHoaNoteVi && <p className="m-0">{matchingLens.tuHoaNoteVi}</p>}
                {matchingLens.excludedConceptsVi.length > 0 && (
                  <p className="m-0 flex items-start gap-1.5">
                    <ShieldCheck
                      size={14}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-[var(--jade-ink)]"
                    />
                    <span>
                      Cô lập phái — không dùng: {matchingLens.excludedConceptsVi.join(', ')}.
                    </span>
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

export default SchoolSwitcherBar;
