import { Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronUp, Clock, Copy, Sparkles } from 'lucide-react';
import { copyTextWithFallback } from '../../lib/clipboard';
import {
  LIUYAO_FOCUS_OPTIONS,
  isValidLiuyaoFocusRelative,
  useLiuyaoFocusContext,
} from '../../lib/liuyaoFocusContext';
import { sacredAudio } from '../../lib/sacredAudio';
import type {
  LiuyaoFocusRelative,
  LiuyaoLineValue,
  WebLiuyaoLineViewModel,
  WebLiuyaoPhucThanDetails,
  WebLiuyaoRoleDynamics,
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
  focusRelative?: LiuyaoFocusRelative | null;
  onChangeFocusRelative?: (next: LiuyaoFocusRelative | null) => void;
  JournalComponent: ComponentType<LiuyaoJournalPanelProps>;
}

function formatPhiPhucFlagsVi(pt: WebLiuyaoPhucThanDetails): string[] {
  const tags: string[] = [];
  if (pt.phiSinhPhuc) tags.push('Phi sinh Phục');
  if (pt.phiKhacPhuc) tags.push('Phi khắc Phục');
  if (pt.phucKhacPhi) tags.push('Phục khắc Phi');
  if (pt.phiBlocksPhuc) tags.push('Phi đè Phục');
  return tags;
}

function formatRoleLineText(role: WebLiuyaoRoleDynamics): string {
  if (role.lines.length === 0) {
    return role.source === 'NHAT_NGUYET' ? 'Không lên quẻ · xét Nhật/Nguyệt' : 'Không lên quẻ';
  }
  return role.lines
    .map((slot) => {
      const bits = [`Hào ${slot.lineNumber} (${slot.branchVi})`];
      if (slot.seasonStrength) bits.push(slot.seasonStrength);
      bits.push(slot.stateVi);
      if (slot.hoaTienThoai === 'HOA_TIEN') bits.push('Hóa Tiến');
      if (slot.hoaTienThoai === 'HOA_THOAI') bits.push('Hóa Thoái');
      if (slot.hoiDau === 'HOI_DAU_SINH') bits.push('Hồi Đầu Sinh');
      if (slot.hoiDau === 'HOI_DAU_KHAC') bits.push('Hồi Đầu Khắc');
      return bits.join(' · ');
    })
    .join('; ');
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

/** Synthesizes a crisp 3-sentence beginner-friendly plain-VN overview of the cast hexagram. */
function buildLiuyaoBeginnerSummary(
  liuyao: WebLiuyaoViewModel,
  inquiryTopic: string,
): readonly [string, string, string] {
  const movingLines = liuyao.linesBottomToTop.filter((ln) => ln.isMoving);
  const topicLead = inquiryTopic.trim() ? `Với câu hỏi "${inquiryTopic.trim()}", ` : '';
  const sentence1 = normalizeLiuyaoPunctuation(
    liuyao.transformedNameVi && movingLines.length > 0
      ? `${topicLead}quẻ khởi từ ${liuyao.primaryNameVi} chuyển sang ${liuyao.transformedNameVi} (${movingLines.length} hào động tại ${movingLines.map((ln) => `Hào ${ln.lineNumber}`).join(', ')}), báo hiệu cục diện đang dịch chuyển sang nhịp mới.`
      : `${topicLead}quẻ hiện ${liuyao.primaryNameVi} ở thế Quẻ Tĩnh (0 hào động), cho thấy bối cảnh tương đối ổn định, ít biến cố bất ngờ.`,
  );

  const dynamics = liuyao.dungThanDynamics;
  const dtRole = dynamics?.dungThan;
  const tamHopPrimary = liuyao.tamHopCuc?.hasTamHop ? liuyao.tamHopCuc.primary : null;
  let sentence2Core: string;
  if (dtRole) {
    const firstSlot = dtRole.lines[0];
    const strengthDesc = firstSlot
      ? [
          `tại Hào ${firstSlot.lineNumber} (${firstSlot.branchVi})`,
          firstSlot.seasonStrength ? `khí ${firstSlot.seasonStrength}` : '',
          firstSlot.stateVi,
        ]
          .filter(Boolean)
          .join(', ')
      : dtRole.source === 'NHAT_NGUYET'
        ? 'không lên quẻ, xét lực theo Nhật/Nguyệt'
        : 'ẩn phục hoặc chưa lộ rõ trên quẻ';
    const topInter = dynamics.interactions[0];
    const interNote = topInter ? ` (${topInter.labelVi})` : '';
    sentence2Core = `Dụng Thần ${dtRole.relativeVi} (hành ${dtRole.elementVi}) đang ở thế ${strengthDesc}${interNote}`;
  } else if (liuyao.dungThan) {
    sentence2Core = `Dụng Thần đang lấy ${liuyao.dungThan.relativeVi} (hành ${liuyao.dungThan.elementVi}) làm trục chính để xét thành bại`;
  } else {
    sentence2Core = `Trục chính của quẻ xoay quanh họ ${liuyao.primaryHouseVi} và tương quan Thế – Ứng`;
  }
  const tamHopClause = tamHopPrimary
    ? `; đồng thời kết ${tamHopPrimary.trioLabelVi} (${tamHopPrimary.bureauNameVi} · ${tamHopPrimary.labelVi}) khuếch đại sức mạnh chung`
    : '';
  const sentence2 = normalizeLiuyaoPunctuation(`${sentence2Core}${tamHopClause}.`);

  const ungKy = liuyao.ungKy;
  const topCue = ungKy?.cues[0];
  let sentence3: string;
  if (topCue) {
    const branchTag =
      ungKy && ungKy.keyBranchesVi.length > 0
        ? ` (mốc Chi ${ungKy.keyBranchesVi.slice(0, 3).join(', ')})`
        : '';
    sentence3 = normalizeLiuyaoPunctuation(
      `Nhịp thời gian (Ứng Kỳ) đáng chú ý nhất${branchTag}: ${topCue.conditionLabelVi} — ${topCue.explanationVi}.`,
    );
  } else if (ungKy && ungKy.keyBranchesVi.length > 0) {
    sentence3 = normalizeLiuyaoPunctuation(
      `Nhịp thời gian (Ứng Kỳ) tham chiếu quanh các ngày/tháng Chi ${ungKy.keyBranchesVi.slice(0, 3).join(', ')}; nên theo sát diễn biến thực tế để ra quyết định.`,
    );
  } else {
    sentence3 =
      'Nhịp thời gian (Ứng Kỳ) chưa nổi bật một mốc đơn lẻ; hãy đối chiếu diễn biến thực tế quanh các ngày trùng địa chi của Dụng Thần hoặc hào động.';
  }

  return [sentence1, sentence2, sentence3];
}

/** Formats a clean plain-text export for clipboard sharing. */
export function formatLiuyaoCopyText(
  liuyao: WebLiuyaoViewModel,
  castMode: 'mai-hoa' | 'coin-cast',
  inquiryTopic: string,
  dungThanSynthesis: string | null,
): string {
  const movingLines = liuyao.linesBottomToTop.filter((ln) => ln.isMoving);
  const movingSummary =
    movingLines.length > 0
      ? movingLines
          .map((ln) => {
            const toPart = ln.transformedRelativeVi
              ? ` -> ${ln.transformedRelativeVi}${ln.transformedBranchVi ? ` (${ln.transformedBranchVi})` : ''}`
              : '';
            return `Hào ${ln.lineNumber} (${ln.relativeVi} ${ln.branchVi}${toPart})`;
          })
          .join('; ')
      : 'Không có hào động (Quẻ Tĩnh)';

  const dungThanText = dungThanSynthesis
    ? dungThanSynthesis
    : liuyao.dungThan
      ? `${liuyao.dungThan.relativeVi} (${liuyao.dungThan.elementVi})`
      : 'Theo trục Thế – Ứng';

  const tamHopText =
    liuyao.tamHopCuc?.hasTamHop && liuyao.tamHopCuc.primary
      ? `${liuyao.tamHopCuc.primary.trioLabelVi} · ${liuyao.tamHopCuc.primary.bureauNameVi} (${liuyao.tamHopCuc.primary.labelVi})`
      : null;

  const ungKyParts: string[] = [];
  if (liuyao.ungKy?.keyBranchesVi && liuyao.ungKy.keyBranchesVi.length > 0) {
    ungKyParts.push(`Chi trọng tâm: ${liuyao.ungKy.keyBranchesVi.join(', ')}`);
  }
  if (liuyao.ungKy?.cues && liuyao.ungKy.cues.length > 0) {
    ungKyParts.push(
      ...liuyao.ungKy.cues.slice(0, 2).map((c) => `${c.conditionLabelVi}: ${c.explanationVi}`),
    );
  }

  const lines = [
    'KẾT QUẢ QUẺ LỤC HÀO · VẬN MỆNH',
    `Câu hỏi: ${inquiryTopic.trim() || '(Chưa nhập câu hỏi cụ thể)'}`,
    `Thời khắc: ${liuyao.inquiryTimeLabelVi} (${castMode === 'coin-cast' ? 'Gieo 3 đồng xu' : 'Mai Hoa Thời Khắc'})`,
    `Quẻ: ${liuyao.primaryNameVi}${liuyao.transformedNameVi ? ` → Biến ${liuyao.transformedNameVi}` : ' (Quẻ Tĩnh)'} · Họ ${liuyao.primaryHouseVi}`,
    `Hào động: ${movingSummary}`,
    `Dụng Thần: ${dungThanText}`,
    ...(tamHopText ? [`Tam Hợp Cục: ${tamHopText}`] : []),
    `Ứng Kỳ: ${ungKyParts.length > 0 ? ungKyParts.join(' | ') : 'Theo dõi mốc ngày/tháng trùng địa chi Dụng Thần hoặc hào động.'}`,
  ];
  return lines.join('\n');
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
  focusRelative,
  onChangeFocusRelative,
  JournalComponent,
}: LiuyaoDivinationSectionProps) {
  const focusCtx = useLiuyaoFocusContext();
  const [localFocusRelative, setLocalFocusRelative] = useState<LiuyaoFocusRelative | null>(null);
  const isControlledFocus = focusRelative !== undefined || focusCtx !== null;
  const activeFocusRelative =
    focusRelative !== undefined
      ? focusRelative
      : focusCtx !== null
        ? focusCtx.focusRelative
        : localFocusRelative;
  const handleSelectFocusRelative = (raw: string) => {
    const next: LiuyaoFocusRelative | null = isValidLiuyaoFocusRelative(raw) ? raw : null;
    if (!isControlledFocus) {
      setLocalFocusRelative(next);
    }
    if (onChangeFocusRelative) {
      onChangeFocusRelative(next);
    } else if (focusCtx) {
      focusCtx.onChangeFocusRelative(next);
    }
  };

  const verdict = buildPlainLiuyaoVerdict(liuyao, inquiryTopic.trim());
  const dungThanSynthesis = buildDungThanSynthesisVi(liuyao);
  const beginnerSummary = buildLiuyaoBeginnerSummary(liuyao, inquiryTopic);
  const zhouyiModern = liuyao.zhouyiClassic?.primary.modernInterpretationVi?.trim();
  const zhouyiAdvice = liuyao.zhouyiClassic?.primary.actionableAdviceVi?.trim();
  const [coinSessionProgress, setCoinSessionProgress] = useState(0);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyResult = () => {
    const payload = formatLiuyaoCopyText(liuyao, castMode, inquiryTopic, dungThanSynthesis);
    if (copyTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(copyTimerRef.current);
    }
    void copyTextWithFallback(payload, {
      onOptimisticStart: () => setCopyStatus('copied'),
      onSuccess: () => {
        setCopyStatus('copied');
        if (typeof window !== 'undefined') {
          copyTimerRef.current = window.setTimeout(() => setCopyStatus('idle'), 2400);
        }
      },
      onFailure: () => {
        setCopyStatus('error');
        if (typeof window !== 'undefined') {
          copyTimerRef.current = window.setTimeout(() => setCopyStatus('idle'), 2800);
        }
      },
    });
  };

  const phucLines = liuyao.linesBottomToTop.filter(
    (ln): ln is WebLiuyaoLineViewModel & { phucThanDetails: WebLiuyaoPhucThanDetails } =>
      Boolean(ln.phucThanDetails),
  );
  const dynamics = liuyao.dungThanDynamics;
  const tamHopPrimary = liuyao.tamHopCuc?.hasTamHop ? liuyao.tamHopCuc.primary : null;
  const ungKy = liuyao.ungKy;

  const handleReplay = onReplayLiuyaoLines
    ? (
        lines: readonly LiuyaoLineValue[],
        question: string,
        meta?: { createdAtMs?: number; focusRelative?: string },
      ) => {
        setCoinSessionProgress(0);
        onChangeInquiryTopic(question);
        if (!isControlledFocus) {
          setLocalFocusRelative(
            isValidLiuyaoFocusRelative(meta?.focusRelative) ? meta.focusRelative : null,
          );
        }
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
            <span
              data-testid="liuyao-moving-taxonomy-badge"
              className="vm-badge"
              style={{ fontSize: '0.75rem' }}
            >
              {verdict.movingTaxonomy.badgeVi}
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

        {/* Classical Dụng Thần (focusRelative) Target Selector */}
        <div data-testid="liuyao-focus-relative-wrap" className="w-full min-w-0">
          <label className="vm-label" htmlFor="liuyao-focus-relative-select">
            <span>Chọn Dụng Thần theo mục đích hỏi việc</span>
          </label>
          <select
            id="liuyao-focus-relative-select"
            data-testid="liuyao-focus-relative-select"
            aria-label="Chọn Dụng Thần Lục Hào"
            className="vm-select w-full min-h-[44px] max-w-full"
            style={{ marginTop: '0.3rem', minHeight: '44px' }}
            value={activeFocusRelative ?? ''}
            onChange={(e) => handleSelectFocusRelative(e.target.value)}
          >
            {LIUYAO_FOCUS_OPTIONS.map((opt) => (
              <option key={opt.value || 'auto'} value={opt.value}>
                {opt.labelVi}
              </option>
            ))}
          </select>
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

          {/* Crisp 3-sentence plain-VN summary for beginners + Copy Result button */}
          <div
            data-testid="liuyao-beginner-summary"
            role="region"
            aria-labelledby="liuyao-beginner-summary-heading"
            className="mb-2 rounded-lg border border-[var(--astral-gold-border)] bg-[var(--bg-canvas)] p-3 flex flex-col gap-2 min-w-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong
                id="liuyao-beginner-summary-heading"
                className="text-[13.5px] text-[var(--ink-deep)] inline-flex items-center gap-1.5"
              >
                <Sparkles size={14} strokeWidth={1.75} aria-hidden="true" className="text-[var(--vermilion-ink)] shrink-0" />
                <span>Tóm tắt nhanh cho người mới</span>
              </strong>
              <button
                type="button"
                data-testid="liuyao-copy-result-btn"
                onClick={handleCopyResult}
                className="vm-btn vm-btn-sm min-h-[44px] lg:min-h-[34px] shrink-0"
                aria-label="Sao chép kết quả quẻ Lục Hào"
              >
                {copyStatus === 'copied' ? (
                  <Check size={14} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>
                  {copyStatus === 'copied'
                    ? 'Đã sao chép kết quả quẻ'
                    : copyStatus === 'error'
                      ? 'Không thể sao chép'
                      : 'Sao chép kết quả quẻ'}
                </span>
              </button>
            </div>
            <ol className="m-0 pl-4 flex flex-col gap-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              {beginnerSummary.map((line, sIdx) => (
                <li key={`beginner-s-${sIdx}`}>{line}</li>
              ))}
            </ol>
          </div>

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
          {(liuyao.dungThan || (liuyao.hexagramDiagnostics?.summaryTags?.length ?? 0) > 0) && (
            <div
              data-testid="liuyao-hexagram-diagnostics"
              className="flex flex-wrap gap-1.5 min-w-0"
              style={{
                marginTop: '0.45rem',
                paddingTop: '0.45rem',
                borderTop: '1px dashed var(--border-fine)',
              }}
              aria-label="Hệ quy chiếu Dụng Thần và chẩn đoán cấu trúc quẻ Lục Hào"
            >
              {liuyao.dungThan && (
                <span className={`vm-badge elem-pill-${liuyao.dungThan.elementVi}`}>
                  Dụng Thần: {liuyao.dungThan.relativeVi} ({liuyao.dungThan.elementVi})
                </span>
              )}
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
                <span
                  key={`diag-${tag}`}
                  data-testid={`liuyao-diag-tag-${tag}`}
                  className="vm-badge"
                >
                  {LIUYAO_SUMMARY_TAG_LABEL[tag] ?? tag}
                </span>
              ))}
            </div>
          )}

          {/* Tam Hợp Cục Classical Three-Harmony Bureau */}
          {tamHopPrimary && (
            <div
              data-testid="liuyao-tam-hop-cuc"
              className="mt-2 min-w-0 rounded-md border border-[var(--astral-gold-border)] bg-[var(--bg-recessed)] p-2.5 text-xs text-[var(--ink-secondary)] break-words"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`vm-badge elem-pill-${tamHopPrimary.elementVi}`}>
                  Tam Hợp Cục: {tamHopPrimary.trioLabelVi} · {tamHopPrimary.bureauNameVi}
                </span>
                <span className="vm-badge vm-badge-gold">{tamHopPrimary.labelVi}</span>
              </div>
              <p className="m-0 mt-1.5 leading-relaxed">{tamHopPrimary.summaryVi}</p>
            </div>
          )}

          {/* Enriched Dụng / Nguyên / Kỵ / Cừu Thần Line-Level Diagnostics & Interactions */}
          {dynamics && (
            <div
              data-testid="liuyao-dungthan-dynamics"
              className="mt-2 min-w-0 border-t border-dashed border-[var(--border-fine)] pt-2.5 text-xs"
            >
              <p className="m-0 mb-1.5 font-semibold text-[var(--ink-deep)]">
                Chi tiết vị thế Dụng · Nguyên · Kỵ · Cừu Thần
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 min-w-0">
                {[dynamics.dungThan, dynamics.nguyenThan, dynamics.kyThan, dynamics.cuuThan].map(
                  (role) => (
                    <div
                      key={role.role}
                      data-testid={`liuyao-role-${role.role.toLowerCase()}`}
                      className="min-w-0 rounded border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-2.5 py-1.5 break-words"
                    >
                      <div className="font-semibold text-[var(--ink-deep)]">
                        {role.roleLabelVi}: {role.relativeVi} ({role.elementVi})
                      </div>
                      <div className="mt-0.5 text-[var(--ink-secondary)]">
                        {formatRoleLineText(role)}
                      </div>
                    </div>
                  ),
                )}
              </div>
              {dynamics.interactions.length > 0 && (
                <div
                  data-testid="liuyao-classical-interactions"
                  className="mt-2 flex flex-col gap-1.5 min-w-0"
                >
                  {dynamics.interactions.map((inter) => (
                    <div
                      key={`${inter.code}-${inter.labelVi}`}
                      className="min-w-0 rounded border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 py-1.5 break-words"
                    >
                      <span
                        className={`vm-badge mr-1.5 ${
                          inter.polarity === 'CAT'
                            ? 'vm-badge-consensus'
                            : inter.polarity === 'HUNG'
                              ? 'vm-badge-vermilion'
                              : 'vm-badge-gold'
                        }`}
                      >
                        {inter.labelVi}
                      </span>
                      <span className="text-[var(--ink-secondary)]">{inter.detailVi}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Structured Phục Thần (Hữu Dụng vs Vô Dụng + Phi–Phục reasons) */}
          {phucLines.length > 0 && (
            <div
              data-testid="liuyao-phuc-than-details"
              className="mt-2 min-w-0 border-t border-dashed border-[var(--border-fine)] pt-2.5 text-xs"
            >
              <p className="m-0 mb-1.5 font-semibold text-[var(--ink-deep)]">
                Chẩn đoán Phục Thần &amp; Phi Thần
              </p>
              <div className="flex flex-col gap-1.5 min-w-0">
                {phucLines.map((ln) => {
                  const pt = ln.phucThanDetails;
                  const phiFlags = formatPhiPhucFlagsVi(pt);
                  return (
                    <div
                      key={`phuc-detail-${ln.lineNumber}`}
                      data-testid={`liuyao-phuc-line-${ln.lineNumber}`}
                      className="min-w-0 rounded border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-2 break-words"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="text-[var(--ink-deep)]">
                          Phục Thần {pt.missingRelativeVi} ({pt.stemVi} {pt.branchVi} · {pt.elementVi})
                        </strong>
                        <span className="text-[var(--ink-muted)]">
                          ẩn dưới Hào {ln.lineNumber} ({pt.phiThanRelativeVi} · {pt.phiThanBranchVi})
                        </span>
                        <span
                          className={`vm-badge ${
                            pt.status === 'HUU_DUNG'
                              ? 'vm-badge-consensus'
                              : 'vm-badge-vermilion'
                          }`}
                        >
                          {pt.status === 'HUU_DUNG' ? 'Hữu Dụng' : 'Vô Dụng'}
                        </span>
                        {phiFlags.map((flag) => (
                          <span key={flag} className="vm-badge vm-badge-gold">
                            {flag}
                          </span>
                        ))}
                      </div>
                      {pt.reasonsVi.length > 0 && (
                        <ul className="m-0 mt-1 pl-4 text-[var(--ink-secondary)] leading-relaxed">
                          {pt.reasonsVi.map((reason, rIdx) => (
                            <li key={`${ln.lineNumber}-r-${rIdx}`}>{reason}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Ứng Kỳ Deterministic Timing Cues Card */}
          {ungKy && ungKy.cues.length > 0 && (
            <div
              data-testid="liuyao-ung-ky-card"
              className="mt-2 min-w-0 rounded-md border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-2.5 text-xs break-words"
              aria-label="Ứng Kỳ tham chiếu nhịp thời gian Lục Hào"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <strong className="text-[var(--ink-deep)]">
                  Ứng Kỳ tham chiếu (nhịp thời gian theo cơ chế quẻ)
                </strong>
                {ungKy.keyBranchesVi.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {ungKy.keyBranchesVi.map((br) => (
                      <span key={`ungky-br-${br}`} className="vm-badge vm-badge-gold">
                        Chi {br}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <ul className="m-0 mt-1.5 flex flex-col gap-1.5 pl-4 text-[var(--ink-secondary)] leading-relaxed">
                {ungKy.cues.map((cue, idx) => (
                  <li key={`${cue.mechanism}-${cue.lineNumber ?? 'all'}-${idx}`}>
                    <strong className="text-[var(--ink-deep)]">{cue.conditionLabelVi}:</strong>{' '}
                    {cue.explanationVi}
                  </li>
                ))}
              </ul>
              <p className="m-0 mt-1.5 text-[11px] text-[var(--ink-muted)] leading-relaxed">
                {ungKy.methodologyNoteVi}
              </p>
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
            focusRelative={activeFocusRelative}
            onReplayEntry={handleReplay}
          />
        </Suspense>
      </div>
    </section>
  );
}
