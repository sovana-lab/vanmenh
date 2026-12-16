import { Suspense, useState, type ComponentType } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Clock } from 'lucide-react';
import { sacredAudio } from '../../lib/sacredAudio';
import type { LiuyaoLineValue, WebLiuyaoViewModel } from '../../types/viewModels';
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
  onReplayLiuyaoLines?: (lines: readonly LiuyaoLineValue[]) => void;
  JournalComponent: ComponentType<LiuyaoJournalPanelProps>;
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
  const [coinSessionProgress, setCoinSessionProgress] = useState(0);

  const handleReplay = onReplayLiuyaoLines
    ? (lines: readonly LiuyaoLineValue[], question: string) => {
        setCoinSessionProgress(0);
        onChangeInquiryTopic(question);
        onReplayLiuyaoLines(lines);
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

        {/* Clean 3-Line Plain-Vietnamese Hexagram Verdict Summary */}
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
          <p className="vm-liuyao-verdict-row">
            <strong>Tên quẻ:</strong> {verdict.titleLine}
          </p>
          <p className="vm-liuyao-verdict-row">
            <strong>Bản chất thời vận:</strong>{' '}
            {normalizeLiuyaoPunctuation(
              liuyao.zhouyiClassic?.primary.modernInterpretationVi || verdict.natureLine,
            )}
          </p>
          <p className="vm-liuyao-verdict-row">
            <strong>Gợi ý hành động:</strong>{' '}
            {normalizeLiuyaoPunctuation(
              liuyao.zhouyiClassic?.primary.actionableAdviceVi || verdict.actionLine,
            )}
          </p>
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
