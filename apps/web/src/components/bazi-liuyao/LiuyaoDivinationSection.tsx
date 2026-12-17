import { Suspense, useState, type ComponentType } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Clock } from 'lucide-react';
import { sacredAudio } from '../../lib/sacredAudio';
import type {
  LiuyaoLineValue,
  WebLiuyaoLineViewModel,
  WebLiuyaoViewModel,
} from '../../types/viewModels';
import { LiuyaoCoinRitual3D } from '../LiuyaoCoinRitual3D';
import type { LiuyaoJournalPanelProps } from '../LiuyaoJournalPanel';
import {
  LIUYAO_SUMMARY_TAG_LABEL,
  buildPlainLiuyaoVerdict,
  normalizeLiuyaoPunctuation,
} from './baziLiuyaoLabels';
import { LiuyaoScholarlyLinesTable } from './LiuyaoScholarlyLinesTable';
import { LiuyaoZhouyiClassicCard } from './LiuyaoZhouyiClassicCard';

export interface LiuyaoDivinationSectionProps {
  liuyao: WebLiuyaoViewModel;
  castMode: 'mai-hoa' | 'coin-cast';
  mode: 'realm5' | 'stacked';
  hasBirthDate: boolean;
  inquiryTopic: string;
  onChangeInquiryTopic: (topic: string) => void;
  detailTableOpen: boolean;
  onToggleDetailTable: () => void;
  onOpenDetailTable: () => void;
  onCastMaiHoa: () => void;
  onCastThreeCoins: () => void;
  onReplayLiuyaoLines?: (
    lines: readonly LiuyaoLineValue[],
    meta?: { createdAtMs?: number; focusRelative?: string },
  ) => void;
  JournalComponent: ComponentType<LiuyaoJournalPanelProps>;
}

function formatTuanKhongVi(kind?: string): string | null {
  const tk = (kind ?? '').trim();
  if (!tk || tk === 'NONE') return null;
  if (tk === 'CHAN_KHONG' || /chân không/i.test(tk)) return 'Chân Không';
  if (tk === 'GIA_KHONG' || /giả không/i.test(tk)) return 'Giả Không';
  return null;
}

function formatNguyetPhaVi(status?: string): string | null {
  const np = (status ?? '').trim();
  if (!np || np === 'NONE') return null;
  if (np === 'NGUYET_PHA_BROKEN' || /^nguyệt phá$/i.test(np)) return 'Nguyệt Phá';
  if (np === 'NGUYET_PHA_RESCUED' || /nguyệt phá.*hữu cứu/i.test(np)) return 'Nguyệt Phá hữu cứu';
  return null;
}

function summarizeLineForDungThan(
  ln: WebLiuyaoLineViewModel,
  includePhucThan = true,
): string {
  const details: string[] = [];

  if (ln.isMoving) {
    const transformPart = ln.transformedRelativeVi
      ? `động hóa ${ln.transformedRelativeVi}${ln.transformedBranchVi ? ` (${ln.transformedBranchVi})` : ''}`
      : 'đang động';
    const tagsPart =
      ln.transformationTags && ln.transformationTags.length > 0
        ? ` [${ln.transformationTags.join(', ')}]`
        : '';
    details.push(`${transformPart}${tagsPart}`);
  } else if (ln.isAmDong) {
    details.push('Ám Động');
  } else {
    details.push('tĩnh');
  }

  if (ln.seasonStrength?.trim()) details.push(`vượng suy: ${ln.seasonStrength.trim()}`);
  if (ln.monthStage4Vi?.trim()) details.push(`Nguyệt: ${ln.monthStage4Vi.trim()}`);
  if (ln.dayStage4Vi?.trim()) details.push(`Nhật: ${ln.dayStage4Vi.trim()}`);

  const tuanKhongVi = formatTuanKhongVi(ln.tuanKhongKind);
  if (tuanKhongVi) details.push(tuanKhongVi);

  const nguyetPhaVi = formatNguyetPhaVi(ln.nguyetPhaStatus);
  if (nguyetPhaVi) details.push(nguyetPhaVi);

  if (ln.isNhatPha) details.push('Nhật Phá');
  if (ln.isDongTan) details.push('Động Tán');
  if (includePhucThan && ln.phucThanVi?.trim()) {
    details.push(`ẩn Phục Thần: ${ln.phucThanVi.trim()}`);
  }

  return details.join('; ');
}

/** Synthesizes dynamic Dụng Thần state from line diagnostics for practical Lục Hào interpretation. */
function buildDungThanSynthesisVi(liuyao: WebLiuyaoViewModel): string | null {
  const dt = liuyao.dungThan;
  if (!dt) return null;

  const lineByNum = new Map(liuyao.linesBottomToTop.map((ln) => [ln.lineNumber, ln]));
  const targetNums: number[] = [];
  if (typeof dt.primaryLine === 'number' && lineByNum.has(dt.primaryLine)) {
    targetNums.push(dt.primaryLine);
  }
  if (Array.isArray(dt.lineNumbers)) {
    for (const num of dt.lineNumbers) {
      if (lineByNum.has(num) && !targetNums.includes(num)) {
        targetNums.push(num);
      }
    }
  }

  let matchedLines = targetNums
    .map((num) => lineByNum.get(num))
    .filter((ln): ln is WebLiuyaoLineViewModel => Boolean(ln));

  if (matchedLines.length === 0) {
    if (dt.effectiveTargetVi === 'Thế') {
      matchedLines = liuyao.linesBottomToTop.filter((ln) => ln.isThe);
    } else if (dt.effectiveTargetVi === 'Ứng') {
      matchedLines = liuyao.linesBottomToTop.filter((ln) => ln.isUng);
    }
  }
  if (matchedLines.length === 0 && dt.relativeVi) {
    matchedLines = liuyao.linesBottomToTop.filter((ln) => ln.relativeVi === dt.relativeVi);
  }

  if (matchedLines.length === 0) {
    const phucHostLine = dt.relativeVi
      ? liuyao.linesBottomToTop.find(
          (ln) => typeof ln.phucThanVi === 'string' && ln.phucThanVi.includes(dt.relativeVi),
        )
      : undefined;
    if (phucHostLine) {
      const hostDiag = summarizeLineForDungThan(phucHostLine, false);
      return normalizeLiuyaoPunctuation(
        `${dt.relativeVi} (${dt.elementVi}) ẩn phục (${phucHostLine.phucThanVi ?? ''}) dưới Hào ${phucHostLine.lineNumber} (${phucHostLine.relativeVi} · ${phucHostLine.branchVi}${hostDiag ? `; ${hostDiag}` : ''}).`,
      );
    }
    const sourceNote =
      dt.source === 'NHAT_NGUYET'
        ? ` — xét theo Nhật/Nguyệt (${liuyao.nhatThanBranchVi} / ${liuyao.nguyetPhaBranchVi})`
        : ' — hiện không lên quẻ';
    return normalizeLiuyaoPunctuation(`${dt.relativeVi} (${dt.elementVi})${sourceNote}.`);
  }

  const primary = matchedLines[0]!;
  if (
    dt.source === 'PHUC_THAN' &&
    primary.relativeVi !== dt.relativeVi &&
    typeof primary.phucThanVi === 'string' &&
    primary.phucThanVi.includes(dt.relativeVi)
  ) {
    const hostDiag = summarizeLineForDungThan(primary, false);
    return normalizeLiuyaoPunctuation(
      `${dt.relativeVi} (${dt.elementVi}) ẩn phục (${primary.phucThanVi}) dưới Hào ${primary.lineNumber} (${primary.relativeVi} · ${primary.branchVi}${hostDiag ? `; ${hostDiag}` : ''}).`,
    );
  }

  const posTag = primary.isThe ? ' · Thế' : primary.isUng ? ' · Ứng' : '';
  const luongHienNote =
    matchedLines.length > 1
      ? ` (lưỡng hiện tại Hào ${matchedLines.map((ln) => ln.lineNumber).join(', ')})`
      : '';
  const primarySummary = summarizeLineForDungThan(primary);
  const secondaryNotes = matchedLines
    .slice(1)
    .map((ln) => `Hào ${ln.lineNumber}: ${summarizeLineForDungThan(ln)}`);
  const tail = secondaryNotes.length > 0 ? `; ${secondaryNotes.join('; ')}` : '';

  return normalizeLiuyaoPunctuation(
    `${primary.relativeVi} (${primary.elementVi}) tại Hào ${primary.lineNumber} (${primary.stemVi} ${primary.branchVi}${posTag})${luongHienNote} — ${primarySummary}${tail}.`,
  );
}

export function LiuyaoDivinationSection({
  liuyao,
  castMode,
  mode,
  hasBirthDate,
  inquiryTopic,
  onChangeInquiryTopic,
  detailTableOpen,
  onToggleDetailTable,
  onOpenDetailTable,
  onCastMaiHoa,
  onCastThreeCoins,
  onReplayLiuyaoLines,
  JournalComponent,
}: LiuyaoDivinationSectionProps) {
  const verdict = buildPlainLiuyaoVerdict(liuyao, inquiryTopic.trim());
  const dungThanSynthesis = buildDungThanSynthesisVi(liuyao);
  const zhouyiModern = liuyao.zhouyiClassic?.primary.modernInterpretationVi?.trim();
  const zhouyiAdvice = liuyao.zhouyiClassic?.primary.actionableAdviceVi?.trim();
  const [coinSessionProgress, setCoinSessionProgress] = useState(0);

  const handleReplay = onReplayLiuyaoLines
    ? (
        lines: readonly LiuyaoLineValue[],
        question: string,
        meta?: { createdAtMs?: number; focusRelative?: string },
      ) => {
        setCoinSessionProgress(0);
        onChangeInquiryTopic(question);
        onReplayLiuyaoLines(lines, meta);
        onOpenDetailTable();
      }
    : undefined;

  return (
    <section
      aria-labelledby="liuyao-drawer-heading"
      style={
        mode === 'stacked' && hasBirthDate
          ? { paddingTop: '1.2rem', borderTop: '1px solid var(--border-fine)' }
          : undefined
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div>
          <h3 id="liuyao-drawer-heading" className="vm-section-title">
            <span className="vm-section-index" style={{ marginRight: '0.55rem' }}>
              Chu Dịch
            </span>
            Quẻ {liuyao.primaryNameVi}
            {liuyao.transformedNameVi ? (
              <>
                {' '}
                <ArrowRight
                  size={16}
                  strokeWidth={1.5}
                  style={{ display: 'inline', verticalAlign: 'middle' }}
                  aria-hidden="true"
                />{' '}
                Biến {liuyao.transformedNameVi}
              </>
            ) : (
              ' (Quẻ Tĩnh)'
            )}
          </h3>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '0.5rem',
              marginTop: '0.45rem',
            }}
          >
            <span
              data-testid="liuyao-active-cast-badge"
              className={`vm-badge ${
                castMode === 'mai-hoa' ? 'vm-badge-gold' : 'vm-badge-consensus'
              }`}
              style={{ fontSize: '0.75rem' }}
            >
              {castMode === 'mai-hoa'
                ? 'Quẻ Mai Hoa theo thời khắc hiện tại · 6/6 hào'
                : 'Quẻ gieo 3 đồng xu · 6/6 hào'}
            </span>
          </div>
          <p
            className="mono"
            style={{
              margin: '0.4rem 0 0',
              fontSize: '0.75rem',
              color: 'var(--ink-muted)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.4rem',
              flexWrap: 'nowrap',
            }}
          >
            <Clock
              size={14}
              strokeWidth={1.5}
              color="var(--vermilion-ink)"
              style={{ flexShrink: 0, marginTop: '2px' }}
              aria-hidden="true"
            />
            <span>
              <strong>Gieo quẻ hỏi việc theo thời khắc hiện tại</strong> (không dùng giờ sinh) —{' '}
              {liuyao.inquiryTimeLabelVi}
            </span>
          </p>
        </div>

        {/* Question Context Input aligned full-width with mindfulness strip & ritual tray below */}
        <div data-testid="liuyao-question-wrap" className="w-full min-w-0">
          <label className="vm-label" htmlFor="liuyao-question-input">
            <span>Câu hỏi muốn gieo quẻ (tùy chọn)</span>
          </label>
          <input
            id="liuyao-question-input"
            type="text"
            className="vm-input w-full min-h-[44px]"
            placeholder="Nhập câu hỏi cần gieo quẻ..."
            value={inquiryTopic}
            onChange={(e) => onChangeInquiryTopic(e.target.value)}
            style={{ marginTop: '0.3rem', width: '100%' }}
          />
        </div>

        {/* Interactive 3D Bronze Coin Toss Ritual & Instant Cast */}
        <LiuyaoCoinRitual3D
          castMode={castMode}
          activeLines={liuyao.linesBottomToTop}
          onProgressChange={setCoinSessionProgress}
          onCompleteLines={(lines) => {
            setCoinSessionProgress(0);
            if (onReplayLiuyaoLines) {
              onReplayLiuyaoLines(lines);
            } else {
              onCastThreeCoins();
            }
            onOpenDetailTable();
          }}
          onCastMaiHoa={() => {
            setCoinSessionProgress(0);
            sacredAudio.playBellHarmonic();
            onCastMaiHoa();
          }}
        />

        {/* Dynamic Lục Hào Verdict + Separate Classical Zhouyi Reference */}
        <div className="vm-liuyao-verdict" aria-label="Tóm tắt ý nghĩa quẻ Chu Dịch">
          {coinSessionProgress > 0 && coinSessionProgress < 6 && (
            <p
              data-testid="liuyao-verdict-pending-notice"
              className="m-0 mb-1 rounded-sm border border-[var(--astral-gold-border)] bg-[var(--bg-recessed)] px-3 py-2 text-[13px] text-[var(--ink-secondary)]"
            >
              {castMode === 'mai-hoa'
                ? `Đang hiển thị quẻ Mai Hoa hiện tại (6/6 hào) — phiên tung xu mới đang ở ${coinSessionProgress}/6 hào, hoàn tất 6 hào sẽ thay thế luận giải phía dưới.`
                : `Đang hiển thị quẻ trước đó (6/6 hào) — phiên tung xu mới đang ở ${coinSessionProgress}/6 hào, hoàn tất 6 hào sẽ cập nhật luận giải phía dưới.`}
            </p>
          )}
          {inquiryTopic.trim() && (
            <p className="vm-liuyao-verdict-row">
              <strong>Việc đang hỏi:</strong> {inquiryTopic.trim()}
            </p>
          )}
          <div data-testid="liuyao-dynamic-verdict" className="flex flex-col gap-1.5">
            <p className="vm-liuyao-verdict-row">
              <strong>Tên quẻ:</strong> {verdict.titleLine}
            </p>
            <p className="vm-liuyao-verdict-row">
              <strong>Luận động Lục Hào:</strong> {normalizeLiuyaoPunctuation(verdict.natureLine)}
            </p>
            {dungThanSynthesis && (
              <p data-testid="liuyao-dungthan-synthesis" className="vm-liuyao-verdict-row">
                <strong>Dụng Thần thực chiến:</strong> {dungThanSynthesis}
              </p>
            )}
            <p className="vm-liuyao-verdict-row">
              <strong>Gợi ý hành động (Lục Hào):</strong>{' '}
              {normalizeLiuyaoPunctuation(verdict.actionLine)}
            </p>
          </div>
          {(zhouyiModern || zhouyiAdvice) && (
            <div
              data-testid="liuyao-zhouyi-ref"
              className="mt-1.5 flex flex-col gap-1 border-t border-dashed border-[var(--border-fine)] pt-2"
            >
              <p className="vm-liuyao-verdict-row">
                <strong>Tham chiếu Chu Dịch (Quẻ gốc):</strong>
              </p>
              {zhouyiModern && (
                <p className="vm-liuyao-verdict-row">
                  {normalizeLiuyaoPunctuation(zhouyiModern)}
                </p>
              )}
              {zhouyiAdvice && (
                <p className="vm-liuyao-verdict-row">
                  <strong>Lời khuyên Kinh Dịch:</strong>{' '}
                  {normalizeLiuyaoPunctuation(zhouyiAdvice)}
                </p>
              )}
            </div>
          )}
          {liuyao.dungThan && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.4rem',
                marginTop: '0.45rem',
                paddingTop: '0.45rem',
                borderTop: '1px dashed var(--border-fine)',
              }}
              aria-label="Hệ quy chiếu Dụng Thần Lục Hào"
            >
              <span className={`vm-badge elem-pill-${liuyao.dungThan.elementVi}`}>
                Dụng Thần: {liuyao.dungThan.relativeVi} ({liuyao.dungThan.elementVi})
              </span>
              {liuyao.nguyenThan && (
                <span className="vm-badge vm-badge-consensus">
                  Nguyên Thần: {liuyao.nguyenThan.relativeVi} ({liuyao.nguyenThan.elementVi})
                </span>
              )}
              {liuyao.kyThan && (
                <span className="vm-badge vm-badge-vermilion">
                  Kỵ Thần: {liuyao.kyThan.relativeVi} ({liuyao.kyThan.elementVi})
                </span>
              )}
              {liuyao.cuuThan && (
                <span className="vm-badge vm-badge-gold">
                  Cừu Thần: {liuyao.cuuThan.relativeVi} ({liuyao.cuuThan.elementVi})
                </span>
              )}
              {liuyao.hexagramDiagnostics?.summaryTags?.map((tag) => (
                <span key={`diag-${tag}`} className="vm-badge">
                  {LIUYAO_SUMMARY_TAG_LABEL[tag] ?? tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Classical Zhouyi 64 Hexagrams & 384 Lines Reading Card */}
        <LiuyaoZhouyiClassicCard liuyao={liuyao} />

        {/* Collapsed-by-Default Scholarly 6-Line Table Toggle */}
        <div>
          <button
            type="button"
            className="vm-btn vm-btn-sm min-h-[44px]"
            style={{ minHeight: '44px' }}
            aria-expanded={detailTableOpen}
            onClick={() => {
              sacredAudio.playWoodblockTap();
              onToggleDetailTable();
            }}
          >
            <span>{detailTableOpen ? 'Thu gọn bảng học thuật 6 hào' : 'Xem bảng học thuật 6 hào'}</span>
            {detailTableOpen ? (
              <ChevronUp size={15} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>

        {detailTableOpen && (
          <LiuyaoScholarlyLinesTable liuyao={liuyao} castMode={castMode} />
        )}

        {/* Directly Visible Local-Only I Ching Empirical Outcome Journal (Lazy Chunk) */}
        <Suspense
          fallback={
            <div className="vm-journal-section" aria-busy="true">
              Đang mở nhật ký gieo quẻ nghiệm lý...
            </div>
          }
        >
          <JournalComponent
            liuyao={liuyao}
            castMode={castMode}
            inquiryTopic={inquiryTopic}
            onReplayEntry={handleReplay}
          />
        </Suspense>
      </div>
    </section>
  );
}
