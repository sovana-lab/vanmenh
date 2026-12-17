import { useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, ChevronUp, Compass, MessageSquareText, Sparkles } from 'lucide-react';
import type { PalaceReadingDetailV2 } from '../../../../../shared/contracts/index.js';
import type { ReadingModeId } from '../../lib/readingPrefs';
import { GlossaryText } from '../ui/GlossaryText';
import { TermHelpPopover } from '../ui/term-help-popover';
import { buildPalaceEverydayCues } from '../../lib/everydaySymbolism';
import { collectDisplayMinorStars, getStarElement, SHA_STAR_NAMES } from '../../lib/starMetadata';
import { isRestrictedMedicalChip } from '../../lib/textDossier';
import type {
  FiveElementVi,
  WebExpertPalaceScore,
  WebPalaceViewModel,
  WebProvenanceChip,
  WebStarViewModel,
  WebZiweiSheetViewModel,
} from '../../types/viewModels';

export interface PalaceDetailContentProps {
  palace: WebPalaceViewModel;
  sheet: WebZiweiSheetViewModel;
  palaceScore?: WebExpertPalaceScore | null;
  palaceReading?: PalaceReadingDetailV2 | null;
  provenanceChips?: WebProvenanceChip[];
  readingMode?: ReadingModeId;
  showScholarlyXRay?: boolean;
  hideHeader?: boolean;
  onSelectBranch?: (branchIndex: number) => void;
  onAskAboutPalace?: (palaceName: string, suggestedQuestion: string) => void;
}

const PALACE_TO_DOMAINS: Record<string, string[]> = {
  'Mệnh': ['menh'],
  'Huynh Đệ': ['huynh_de'],
  'Phu Thê': ['phu_the'],
  'Tử Tức': ['tu_tuc'],
  'Tài Bạch': ['tai'],
  'Tật Ách': ['tat_ach'],
  'Thiên Di': ['thien_di'],
  'Nô Bộc': ['no_boc'],
  'Giao Hữu': ['no_boc'],
  'Quan Lộc': ['quan'],
  'Điền Trạch': ['dien'],
  'Phúc Đức': ['phuc'],
  'Phụ Mẫu': ['phu_mau'],
};

function resolveStarElement(
  starName: string,
  branchIndex: number,
  explicit?: FiveElementVi,
): FiveElementVi {
  if (explicit) return explicit;
  const normalized = starName.replace(/^(Lưu\s+|L\.)/i, '').trim();
  return getStarElement(normalized, branchIndex);
}

function scoreTierColor(tier: WebExpertPalaceScore['tierVi']): string {
  switch (tier) {
    case 'Đại Cát':
      return 'var(--jade-ink)';
    case 'Thuận Lợi':
      return 'var(--elem-thuy)';
    case 'Trung Hòa':
      return 'var(--elem-kim)';
    case 'Cần Lưu Tâm':
      return 'var(--astral-gold-ink)';
    case 'Báo Động':
      return 'var(--vermilion-ink)';
  }
}

function scoreTierBadgeClass(tier: WebExpertPalaceScore['tierVi']): string {
  switch (tier) {
    case 'Đại Cát':
      return 'vm-badge vm-badge-consensus';
    case 'Cần Lưu Tâm':
      return 'vm-badge vm-badge-gold';
    case 'Báo Động':
      return 'vm-badge vm-badge-vermilion';
    default:
      return 'vm-badge';
  }
}

function sihuaBadgeStyle(sihua: string): React.CSSProperties {
  if (sihua === 'Hóa Lộc') {
    return {
      background: 'var(--elem-moc-bg)',
      color: 'var(--elem-moc)',
      border: '1px solid var(--border-strong)',
    };
  }
  if (sihua === 'Hóa Quyền') {
    return {
      background: 'var(--elem-hoa-bg)',
      color: 'var(--elem-hoa)',
      border: '1px solid var(--border-strong)',
    };
  }
  if (sihua === 'Hóa Khoa') {
    return {
      background: 'var(--elem-thuy-bg)',
      color: 'var(--elem-thuy)',
      border: '1px solid var(--border-strong)',
    };
  }
  return {
    background: 'var(--ink-deep)',
    color: 'var(--bg-surface)',
    border: '1px solid var(--ink-deep)',
  };
}

function renderStarPill(star: WebStarViewModel, keyPrefix: string, branchIndex: number) {
  const elem = resolveStarElement(star.name, branchIndex, star.elementVi);
  return (
    <div
      key={`${keyPrefix}-${star.name}`}
      className="flex items-center justify-between gap-2 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 py-1.5 text-sm"
    >
      <span className={`elem-${elem}`} style={{ fontWeight: star.isMajor ? 700 : 600 }}>
        {star.name}
        {star.brightness ? (
          <span className="mono text-xs font-medium ml-1">({star.brightness})</span>
        ) : null}
      </span>
      {star.sihuaTransform && (
        <span
          className="mono text-xs font-bold px-1.5 py-0.5 rounded-xs whitespace-nowrap"
          style={sihuaBadgeStyle(star.sihuaTransform)}
        >
          {star.sihuaTransform}
        </span>
      )}
    </div>
  );
}

export function PalaceDetailContent({
  palace,
  sheet,
  palaceScore = null,
  palaceReading = null,
  provenanceChips = [],
  readingMode = 'plain',
  showScholarlyXRay = false,
  hideHeader = false,
  onSelectBranch,
  onAskAboutPalace,
}: PalaceDetailContentProps) {
  const isPlain = readingMode === 'plain';
  // ponytail: track expanded branch directly so switching palaces auto-collapses without useEffect
  const [expandedMinorBranch, setExpandedMinorBranch] = useState<number | null>(null);
  const showMinorStars = !isPlain || expandedMinorBranch === palace.branchIndex;
  const isPhiTinh = sheet.silo === 'bac-phai-phi-tinh';
  const luuNienSummary = sheet.luuNienSummary;
  const oppositeBranch = (palace.branchIndex + 6) % 12;
  const oppositePalace = sheet.palacesByBranch[oppositeBranch];
  const tamHop1Branch = (palace.branchIndex + 4) % 12;
  const tamHop2Branch = (palace.branchIndex + 8) % 12;

  const isLuuNienHere = Boolean(luuNienSummary?.luuNienPalaceBranch === palace.branchIndex);
  const isTieuHanHere = Boolean(luuNienSummary?.tieuHanPalaceBranch === palace.branchIndex);
  const isActiveDaiHanHere = Boolean(
    luuNienSummary?.activeDaiHanPalaceBranch === palace.branchIndex,
  );

  const luuNienSihuaHere = sheet.luuNienSihua.filter(
    (item) => item.branchIndex === palace.branchIndex,
  );
  const daiHanSihuaHere = sheet.daiHanSihua
    ? sheet.daiHanSihua.transforms.filter((item) => item.branchIndex === palace.branchIndex)
    : [];
  const nguyetHanHere = sheet.nguyetHan.filter((item) => item.branchIndex === palace.branchIndex);
  const isLaiNhanHere = Boolean(
    isPhiTinh && sheet.laiNhanCung?.primaryBranchIndex === palace.branchIndex,
  );
  const isDongHanHere = Boolean(sheet.dongHan?.activeEntry?.branchIndex === palace.branchIndex);
  const selfTransformsHere = isPhiTinh ? (palace.selfTransforms ?? []) : [];
  const outwardOppositeHere = isPhiTinh ? (palace.oppositeOutwardTransforms ?? []) : [];
  const incomingPhiTinhHere = isPhiTinh
    ? (palace.incomingPhiTinh ?? []).filter(
        (inc) => inc.transform === 'Hóa Lộc' || inc.transform === 'Hóa Kỵ',
      )
    : [];

  const filteredMinorStars = collectDisplayMinorStars(palace, isPhiTinh);
  const everydayCues = palace.palaceName === 'Tật Ách' ? null : buildPalaceEverydayCues(palace);
  const majorStarNames = (palace.majorStars.length > 0 ? palace.majorStars : palace.borrowedMajorStars)
    .map((s) => (s.brightness ? `${s.name} (${s.brightness})` : s.name))
    .join(', ');
  const fallbackOverview = palaceReading?.summaryVi
    ? palaceReading.summaryVi
    : isPlain
      ? palace.voChinhDieu
        ? `Mảng ${palace.palaceName} ở lá số này có xu hướng linh hoạt theo hoàn cảnh và ảnh hưởng từ các cung liên quan; chi tiết danh sách sao được trình bày ở phần học thuật.`
        : `Mảng ${palace.palaceName} được thể hiện qua nhóm sao cư tại cung này; chi tiết danh sách sao và độ sáng được trình bày ở phần học thuật.`
      : palace.voChinhDieu
        ? `Cung ${palace.palaceName} tại ${palace.branchVi} Vô Chính Diệu${majorStarNames ? `, tham khảo sao đối cung: ${majorStarNames}` : ''}.`
        : majorStarNames
          ? `Cung ${palace.palaceName} tại ${palace.branchVi} có chính tinh ${majorStarNames}.`
          : `Cung ${palace.palaceName} tại ${palace.branchVi}.`;
  const catMinorStars = filteredMinorStars.filter(
    (s) => !SHA_STAR_NAMES.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ',
  );
  const satMinorStars = filteredMinorStars.filter(
    (s) => SHA_STAR_NAMES.has(s.name) || s.sihuaTransform === 'Hóa Kỵ',
  );

  const excludedSilo = sheet.silo === 'nam-phai' ? 'toan-thu' : 'nam-phai';
  const matchingChips = provenanceChips.filter((chip) => {
    if (isRestrictedMedicalChip(chip)) return false;
    if (chip.silo === excludedSilo) return false;
    const mappedDomains = PALACE_TO_DOMAINS[palace.palaceName];
    if (mappedDomains && chip.domain && mappedDomains.includes(chip.domain)) {
      return true;
    }
    const needle = palace.palaceName.toLowerCase();
    return (
      chip.claimVi.toLowerCase().includes(needle) ||
      chip.badgeText.toLowerCase().includes(needle)
    );
  });

  const everydayCuesBlock = palace.palaceName !== 'Tật Ách' && everydayCues ? (
    <section
      data-testid="palace-everyday-symbolism"
      className={isPlain ? 'rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 p-3' : 'pt-3 border-t border-[var(--border-fine)]'}
    >
      <h4 className="m-0 mb-1.5 text-sm font-bold text-[var(--ink-deep)] flex items-center gap-1.5">
        <Sparkles size={15} aria-hidden="true" className="text-[var(--vermilion-anchor)]" />
        <span>Ứng tượng đời thường ({palace.palaceName})</span>
      </h4>
      <p className="m-0 mb-2 text-xs text-[var(--ink-muted)]">
        Quy chiếu từ các sao thực sự có mặt tại cung này {everydayCues.contextVi}:
      </p>
      <ul className="m-0 pl-4 flex flex-col gap-1.5 text-xs leading-relaxed text-[var(--ink-deep)]">
        {everydayCues.items.map((item) => (
          <li key={item.starName}>
            <strong>
              {item.starName}
              {item.sihua ? ` (${item.sihua})` : ''}:
            </strong>{' '}
            <GlossaryText text={item.cueVi} enabled={isPlain} />
          </li>
        ))}
      </ul>
      {everydayCues.comboNoteVi && (
        <p className="mt-2 mb-0 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-deep)]">
          <GlossaryText text={everydayCues.comboNoteVi} enabled={isPlain} />
        </p>
      )}
    </section>
  ) : null;

  const askPalaceBlock = onAskAboutPalace ? (
    <div>
      <button
        type="button"
        data-testid="palace-ask-ai-btn"
        style={{ minHeight: '44px' }}
        onClick={() =>
          onAskAboutPalace(
            palace.palaceName,
            `Phân tích sâu cung ${palace.palaceName} (${palace.branchVi}) trên lá số này và lời khuyên thực tế cho năm nay?`,
          )
        }
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--vermilion-ink)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
      >
        <MessageSquareText size={15} aria-hidden="true" />
        <span>Hỏi Thầy Số về cung {palace.palaceName}</span>
      </button>
    </div>
  ) : null;

  const fivePalaceGroundedBlock =
    palaceReading && palaceReading.supported ? (
      <section
        data-testid="palace-grounded-tan-bien"
        aria-label={`Đối chiếu Tân Biên cho cung ${palace.palaceName}`}
        className="min-w-0 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 p-3 flex flex-col gap-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <h4 className="m-0 text-sm font-bold text-[var(--ink-deep)] flex items-center gap-1.5">
            <BookOpen size={15} aria-hidden="true" className="shrink-0 text-[var(--vermilion-anchor)]" />
            <span>Đối chiếu Tân Biên ({palace.palaceName})</span>
          </h4>
          <span className="mono text-[11px] text-[var(--ink-muted)]">Nam Phái · 1956</span>
        </div>

        {palaceReading.vcdNoticeVi && (
          <p className="m-0 rounded-xs border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[13px] leading-relaxed text-[var(--ink-secondary)] break-words">
            {palaceReading.vcdNoticeVi}
          </p>
        )}

        {palaceReading.culturalScopeNoteVi && (
          <p className="m-0 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[13px] leading-relaxed text-[var(--ink-secondary)] break-words">
            {palaceReading.culturalScopeNoteVi}
          </p>
        )}

        {palaceReading.notes.length > 0 ? (
          <div className="flex flex-col gap-2.5 min-w-0">
            {palaceReading.notes.map((note) => (
              <article
                key={note.id}
                data-rule-id={note.id}
                className="min-w-0 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] p-2.5 flex flex-col gap-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[13px] font-bold text-[var(--ink-deep)] break-words">
                    {note.term}
                  </span>
                  <span className="mono text-xs font-medium text-[var(--ink-muted)]">
                    {note.section}
                  </span>
                </div>
                <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-deep)] break-words">
                  <GlossaryText text={note.meaningVi} enabled={isPlain} />
                </p>
                {note.practicalCueVi && (
                  <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)] break-words">
                    <strong>Gợi ý thực tế:</strong>{' '}
                    <GlossaryText text={note.practicalCueVi} enabled={isPlain} />
                  </p>
                )}
                <details className="min-w-0 border-t border-dashed border-[var(--border-fine)] pt-1">
                  <summary
                    style={{ minHeight: '44px' }}
                    className="flex cursor-pointer items-center justify-between gap-2 py-2 text-[13px] font-semibold text-[var(--ink-secondary)] select-none"
                  >
                    <span>Căn cứ nguồn &amp; điều kiện làm đổi lời luận</span>
                  </summary>
                  <div className="flex flex-col gap-1.5 pb-1 text-[13px] leading-relaxed text-[var(--ink-secondary)] break-words">
                    <p className="m-0">
                      <strong>Tọa độ:</strong> {note.placementVi}
                    </p>
                    <p className="m-0">{note.flipConditionVi}</p>
                    <p className="m-0 text-[var(--ink-muted)]">
                      <strong>Nguồn:</strong> {note.sourceVi}
                    </p>
                    {note.toanThuNoteVi && (
                      <p className="m-0 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 py-2 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                        {note.toanThuNoteVi}
                      </p>
                    )}
                  </div>
                </details>
              </article>
            ))}
          </div>
        ) : palaceReading.abstentionVi ? (
          <p
            data-testid="palace-grounded-abstention"
            className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)] break-words"
          >
            {palaceReading.abstentionVi}
          </p>
        ) : null}
      </section>
    ) : null;

  return (
    <div className="flex flex-col gap-3.5 text-[var(--ink-deep)]">
      {/* Palace Identity Header */}
      {!hideHeader && (
        <div className="pb-2.5 border-b border-[var(--border-fine)]">
          <h3 className="font-display text-lg font-bold text-[var(--ink-deep)] m-0">
            Cung {palace.palaceName} · {palace.stemVi} {palace.branchVi}
          </h3>
          <p className="mt-1 mb-0 text-xs text-[var(--ink-secondary)]">
            {!isPlain && <>Đại hạn {palace.daiHanStartAge}–{palace.daiHanEndAge} tuổi</>}
            {!isPlain && !isPhiTinh && (
              <>
                {' · '}
                <span className={`elem-${resolveStarElement(palace.trangSinhLabel, palace.branchIndex)}`}>
                  {palace.trangSinhLabel}
                </span>
                {' · '}
                <span className={`elem-${resolveStarElement(palace.thaiTueLabel, palace.branchIndex)}`}>
                  {palace.thaiTueLabel}
                </span>
                {palace.bacSyLabel ? (
                  <>
                    {' · '}
                    <span className={`elem-${resolveStarElement(palace.bacSyLabel, palace.branchIndex)}`}>
                      {palace.bacSyLabel}
                    </span>
                  </>
                ) : null}
              </>
            )}
            {isPhiTinh ? ` · Cung Can ${palace.stemVi}` : ''}
          </p>
        </div>
      )}

      {/* Plain Mode Lead: Server Palace Reading Overview */}
      {isPlain && (
        <>
          <div className="space-y-3 text-base leading-relaxed">
            <p className="m-0">{fallbackOverview}</p>
            {palace.palaceName !== 'Tật Ách' && everydayCuesBlock}
          </div>
          {askPalaceBlock}
        </>
      )}
      {/* Palace Score Strip (Expert Mode Only) */}
      {!isPlain && palaceScore && (
        <section
          aria-label="Chỉ số tổng hợp cung"
          className="flex flex-col gap-1.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 py-2.5"
        >
          <div className="flex items-center justify-between flex-wrap gap-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="mono text-sm font-bold text-[var(--ink-deep)]">
                {palaceScore.score}/100
              </span>
              <span className={scoreTierBadgeClass(palaceScore.tierVi)}>
                {palaceScore.tierVi}
              </span>
            </div>
            {typeof palaceScore.annualDelta === 'number' && (
              <span
                className={`mono vm-badge ${
                  palaceScore.annualDelta > 0
                    ? 'vm-badge-consensus'
                    : palaceScore.annualDelta < 0
                      ? 'vm-badge-vermilion'
                      : ''
                }`}
              >
                {palaceScore.annualDelta > 0 ? '+' : ''}
                {palaceScore.annualDelta} ({palaceScore.annualYear ?? luuNienSummary?.targetYear ?? ''})
              </span>
            )}
          </div>
          <div className="vm-score-track" aria-hidden="true">
            <div
              className="vm-score-fill"
              style={{
                width: `${Math.max(4, Math.min(100, palaceScore.score))}%`,
                background: scoreTierColor(palaceScore.tierVi),
              }}
            />
          </div>
          {palaceScore.summaryVi && (
            <p className="m-0 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {palaceScore.summaryVi}
            </p>
          )}
        </section>
      )}

      {/* Verified Grounded Tân Biên Readings for 5 Non-Default Palaces (Phụ Mẫu, Nô Bộc, Thiên Di, Tử Tức, Huynh Đệ) */}
      {fivePalaceGroundedBlock}

      {/* Structural Tags */}
      <div className="flex flex-wrap gap-1.5">
        {palace.isMenh && <span className="vm-badge vm-badge-vermilion">MỆNH CHỦ CỤC</span>}
        {palace.isThan && <span className="vm-badge vm-badge-gold">THÂN CƯ</span>}
        {isLaiNhanHere && (
          <span className="vm-badge vm-badge-consensus">
            LAI NHÂN CUNG ({sheet.laiNhanCung?.stemVi})
          </span>
        )}
        {isDongHanHere && sheet.dongHan?.activeEntry && (
          <span className="vm-badge vm-badge-gold">
            ĐỒNG HẠN ({sheet.dongHan.activeEntry.nominalAge} TUỔI ÂM)
          </span>
        )}
        {isActiveDaiHanHere && (
          <span className="vm-badge vm-badge-gold">
            ĐANG TRONG ĐẠI HẠN {palace.daiHanStartAge}–{palace.daiHanEndAge}t
          </span>
        )}
        {isLuuNienHere && luuNienSummary && (
          <span className="vm-badge vm-badge-vermilion">
            LƯU NIÊN {luuNienSummary.targetYear} ({luuNienSummary.yearCanChiVi})
          </span>
        )}
        {isTieuHanHere && <span className="vm-badge">TIỂU HẠN NĂM ĐANG XEM</span>}
        {palace.tuanTrung && <span className="tuan-triet-pill">TUẦN TRUNG</span>}
        {palace.trietLo && <span className="tuan-triet-pill triet">TRIỆT LỘ</span>}
        {(palace.tuanTrung || palace.trietLo) && (
          <TermHelpPopover term="Tuần và Triệt">
            Tuần và Triệt có thể làm thay đổi cách luận. Cần xét cùng các sao trong cung và các cung liên quan.
          </TermHelpPopover>
        )}
        {palace.tamKhongTypes
          .filter((tk) => tk !== 'Tuần' && tk !== 'Triệt')
          .map((tk) => (
            <span key={tk} className="vm-badge">
              {tk}
            </span>
          ))}
        {!isPhiTinh &&
          palace.tuLinhPresent.map((tl) => (
            <span key={tl} className="vm-badge vm-badge-consensus">
              Tứ Linh: {tl}
            </span>
          ))}
      </div>

      {/* Palace-Context AI Q&A Shortcut (Expert Mode Position) */}
      {!isPlain && askPalaceBlock}

      {/* Major Stars */}
      <section className="pt-3 border-t border-[var(--border-fine)]">
        <h4 className="m-0 mb-2 text-sm font-bold text-[var(--ink-deep)]">Chính Tinh Tọa Thủ</h4>
        {palace.voChinhDieu ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 self-start">
              <span className="mono rounded-xs border border-dashed border-[var(--border-strong)] bg-[var(--bg-recessed)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-deep)]">
                Vô Chính Diệu — Mượn Chính tinh đối cung ({oppositePalace?.palaceName} · {oppositePalace?.branchVi})
              </span>
              <TermHelpPopover term="Vô Chính Diệu là gì?">
                Cung không có chính tinh tọa thủ nên mượn sức mạnh từ cung đối diện. Không phải cung xấu — người có cung này thường linh hoạt, dễ thích nghi.
              </TermHelpPopover>
            </div>
            {palace.borrowedMajorStars.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {palace.borrowedMajorStars.map((st) => renderStarPill(st, 'borrowed', oppositeBranch))}
              </div>
            ) : (
              <p className="m-0 text-xs text-[var(--ink-secondary)]">
                <GlossaryText
                  text="Đối cung cũng không có Chính tinh tọa thủ; xem xét kỹ Tứ Hóa và Tuần/Triệt, Tam Không đồng hội."
                  enabled={isPlain}
                />
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {palace.majorStars.map((st) => renderStarPill(st, 'major', palace.branchIndex))}
          </div>
        )}
      </section>

      {/* Minor Stars */}
      <section className="pt-3 border-t border-[var(--border-fine)]">
        {isPlain ? (
          <div>
            <button
              type="button"
              aria-expanded={showMinorStars}
              onClick={() =>
                setExpandedMinorBranch((prev) =>
                  prev === palace.branchIndex ? null : palace.branchIndex,
                )
              }
              className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
            >
              <span>
                Xem đủ các sao trong cung ({filteredMinorStars.length} phụ tinh)
              </span>
              {showMinorStars ? (
                <ChevronUp size={15} aria-hidden="true" />
              ) : (
                <ChevronDown size={15} aria-hidden="true" />
              )}
            </button>
          </div>
        ) : (
          <h4 className="m-0 mb-2 text-sm font-bold text-[var(--ink-deep)]">
            {isPhiTinh ? 'Tứ Hóa Phụ Tinh (Tả · Hữu · Xương · Khúc)' : 'Phụ Tinh & Sát Tinh'}
          </h4>
        )}
        {showMinorStars && (
          <div className={`grid grid-cols-1 @md:grid-cols-2 gap-3 ${isPlain ? 'mt-3' : ''}`}>
            <div>
              <div className="mono mb-1.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                VĂN / VÕ / CÁT TINH ({catMinorStars.length})
              </div>
              <div className="flex flex-col gap-1">
                {catMinorStars.length > 0 ? (
                  catMinorStars.map((st) => renderStarPill(st, 'cat', palace.branchIndex))
                ) : (
                  <span className="text-xs text-[var(--ink-muted)]">Không có</span>
                )}
              </div>
            </div>

            {(!isPhiTinh || satMinorStars.length > 0) && (
              <div>
                <div className="mono mb-1.5 text-[11px] font-semibold text-[var(--vermilion-ink)]">
                  SÁT / HÌNH / HAO TINH ({satMinorStars.length})
                </div>
                <div className="flex flex-col gap-1">
                  {satMinorStars.length > 0 ? (
                    satMinorStars.map((st) => renderStarPill(st, 'sat', palace.branchIndex))
                  ) : (
                    <span className="text-xs text-[var(--ink-muted)]">Không có</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Phi Tinh Section */}
      {isPhiTinh &&
        (selfTransformsHere.length > 0 ||
          outwardOppositeHere.length > 0 ||
          incomingPhiTinhHere.length > 0 ||
          (palace.tuHoaClass && palace.tuHoaClass !== 'NONE')) && (
          <section className="pt-3 border-t border-[var(--border-fine)]">
            <h4 className="m-0 mb-2 text-sm font-bold text-[var(--ink-deep)]">
              Phi Tinh &amp; Tự Hóa Cung Can ({palace.stemVi})
            </h4>
            <div className="flex flex-col gap-2 text-xs">
              {palace.tuHoaClass && palace.tuHoaClass !== 'NONE' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong>Phân loại Tự Hóa:</strong>
                  <span className="vm-badge vm-badge-gold">
                    {palace.tuHoaClass === 'SONG_TU_HOA'
                      ? 'Song Tự Hóa'
                      : palace.tuHoaClass === 'HUONG_TAM'
                        ? 'Hướng Tâm ↓'
                        : 'Ly Tâm ↑'}
                  </span>
                </div>
              )}
              {selfTransformsHere.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong>Tự Hóa bản cung:</strong>
                  {selfTransformsHere.map((th) => (
                    <span
                      key={`self-${th.transform}-${th.starName}`}
                      className={`vm-badge ${th.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : 'vm-badge-gold'}`}
                    >
                      Tự {th.transform.replace('Hóa ', '')} ↑ ({th.starName})
                    </span>
                  ))}
                </div>
              )}
              {outwardOppositeHere.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong>Phóng Hóa sang đối cung ({oppositePalace?.palaceName}):</strong>
                  {outwardOppositeHere.map((th) => (
                    <span key={`opp-${th.transform}-${th.starName}`} className="vm-badge">
                      Xuất {th.transform}: {th.starName}
                    </span>
                  ))}
                </div>
              )}
              {incomingPhiTinhHere.length > 0 && (
                <div>
                  <strong>Mạch Lộc–Kỵ Phi Tinh chiếu/nhập từ cung khác:</strong>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {incomingPhiTinhHere.slice(0, 8).map((inc, idx) => (
                      <span
                        key={`inc-${inc.fromBranchIndex}-${inc.transform}-${idx}`}
                        className={`vm-badge ${
                          inc.transform === 'Hóa Kỵ'
                            ? 'vm-badge-vermilion'
                            : inc.relation === 'NHAP_CUNG'
                              ? 'vm-badge-consensus'
                              : ''
                        }`}
                      >
                        {inc.fromPalaceName} ({inc.fromStemVi}) phi {inc.transform.replace('Hóa ', '')} ({inc.starName} ·{' '}
                        {inc.relation === 'NHAP_CUNG' ? 'nhập' : 'xung'})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

      {/* Transits */}
      {(daiHanSihuaHere.length > 0 ||
        palace.luuDongTinh.length > 0 ||
        luuNienSihuaHere.length > 0 ||
        nguyetHanHere.length > 0) && (
        <section className="pt-3 border-t border-[var(--border-fine)]">
          <div className="mb-2 flex items-center gap-1.5">
            <h4 className="m-0 text-sm font-bold text-[var(--ink-deep)]">
              Tứ Hóa Vận Hạn &amp; Lưu Động Tinh Năm {luuNienSummary?.targetYear ?? ''}
            </h4>
            <TermHelpPopover term="Tứ Hóa là gì?">
              4 năng lượng nổi bật: Hóa Lộc (thuận lợi, tài lộc), Hóa Quyền (chủ động, vị thế), Hóa Khoa (học vấn, quý nhân, hóa giải) và Hóa Kỵ (trở ngại cần chú tâm).
            </TermHelpPopover>
          </div>
          <div className="flex flex-col gap-2 text-xs">
            {daiHanSihuaHere.length > 0 && sheet.daiHanSihua && (
              <div className="flex flex-wrap items-center gap-1.5">
                <strong>
                  {sheet.daiHanSihua.sourceKind === 'DONG_HAN' ? 'Đồng Hạn Tứ Hóa' : 'Đại Hạn Tứ Hóa'} (Can {sheet.daiHanSihua.stemVi}):
                </strong>
                {daiHanSihuaHere.map((s) => (
                  <span
                    key={`dh-${s.transform}-${s.starName}`}
                    className={`vm-badge ${s.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : 'vm-badge-consensus'}`}
                  >
                    ĐH {s.transform}: {s.starName}
                  </span>
                ))}
              </div>
            )}
            {palace.luuDongTinh.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <strong>Lưu Động Tinh:</strong>
                {palace.luuDongTinh.map((st, idx) => (
                  <span key={`${st}-${idx}`} className={`vm-badge elem-${resolveStarElement(st, palace.branchIndex)}`}>
                    {st}
                  </span>
                ))}
              </div>
            )}
            {luuNienSihuaHere.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <strong>Lưu Niên Tứ Hóa:</strong>
                {luuNienSihuaHere.map((s) => (
                  <span key={`${s.transform}-${s.starName}`} className="vm-badge vm-badge-vermilion">
                    {s.transform}: {s.starName}
                  </span>
                ))}
              </div>
            )}
            {nguyetHanHere.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <strong>Nguyệt Hạn ghé cung:</strong>
                {nguyetHanHere.map((nh) => (
                  <span key={nh.lunarMonth} className="vm-badge vm-badge-gold">
                    Tháng {nh.lunarMonth} ÂL
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Quick-Jump Tam Hợp & Xung Chiếu */}
      <section className="pt-3 border-t border-[var(--border-fine)]">
        <div className="mb-2 flex items-center gap-1.5">
          <h4 className="m-0 text-sm font-bold text-[var(--ink-deep)] flex items-center gap-1.5">
            <Compass size={15} aria-hidden="true" />
            <span>Các cung liên quan trên Địa Bàn (Tam Hợp &amp; Đối Cung)</span>
          </h4>
          <TermHelpPopover term="Tam Phương Tứ Chính">
            Mỗi cung luôn chịu ảnh hưởng từ 3 cung liên kết: 2 cung Tam Hợp (nền tảng hỗ trợ) và 1 cung Xung Chiếu đối diện (tác động trực tiếp từ bên ngoài).
          </TermHelpPopover>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Tam Hợp (+4)', branch: tamHop1Branch },
            { label: 'Tam Hợp (+8)', branch: tamHop2Branch },
            { label: 'Xung Chiếu (+6)', branch: oppositeBranch },
          ].map(({ label, branch }) => {
            const target = sheet.palacesByBranch[branch];
            if (!target) return null;
            return (
              <button
                key={`${label}-${branch}`}
                type="button"
                onClick={() => onSelectBranch?.(branch)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-xs font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <span>
                  {label}: {target.palaceName} ({target.branchVi})
                </span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Grounded Everyday Symbolic Mapping ("Ứng Tượng Đời Thường") — Expert Mode Position */}
      {!isPlain && palace.palaceName !== 'Tật Ách' && everydayCuesBlock}

      {/* Matching Domain Provenance Chips (Expert Mode Only) */}
      {!isPlain && matchingChips.length > 0 && (
        <section className="pt-3 border-t border-[var(--border-fine)]">
          <h4 className="m-0 mb-2 text-sm font-bold text-[var(--ink-deep)] flex items-center gap-1.5">
            <BookOpen size={15} aria-hidden="true" />
            <span>Luận giải chi tiết cho cung này ({matchingChips.length})</span>
          </h4>
          <div className="flex flex-col gap-2.5">
            {matchingChips.slice(0, 6).map((chip) => (
              <div key={chip.nodeId} className="pt-2 border-t border-dashed border-[var(--border-fine)]">
                <div className="flex items-center gap-1.5 flex-wrap mb-1">
                  <span
                    className={`vm-badge ${
                      chip.polarity === 'CAT'
                        ? 'vm-badge-consensus'
                        : chip.polarity === 'HUNG'
                          ? 'vm-badge-vermilion'
                          : ''
                    }`}
                  >
                    {chip.badgeText}
                  </span>
                  {chip.rarityPct !== undefined && (
                    <span className="mono text-[11px] text-[var(--ink-muted)]">
                      Tỷ lệ gặp: {chip.rarityPct.toFixed(2)}%
                    </span>
                  )}
                </div>
                <p className="m-0 mb-1 text-sm leading-relaxed text-[var(--ink-deep)]">{chip.claimVi}</p>
                {chip.actionableAdviceVi && (
                  <p className="m-0 mb-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                    <strong>Gợi ý:</strong> {chip.actionableAdviceVi}
                  </p>
                )}
                {showScholarlyXRay && (
                  <div className="mono mt-1 text-xs text-[var(--ink-muted)]">
                    {chip.hanziOriginal && <span lang="zh-Hant">{chip.hanziOriginal} </span>}
                    {chip.hanViet && <em>({chip.hanViet}) </em>}
                    {chip.literalMeaningVi ? `— ${chip.literalMeaningVi} · ` : ''}
                    Nguồn: {chip.classicalSource} · Mã: {chip.nodeId}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
