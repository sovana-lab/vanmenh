import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Compass, Eye, Layers } from 'lucide-react';
import type { ReadingChapterId } from '../../../../../shared/contracts/index.js';
import {
  buildCompactChartSummary,
  requestSharpBrief,
  type SharpBriefResponse,
} from '../../lib/aiChartEvidence';
import { cn } from '../../lib/cn';
import { sacredAudio } from '../../lib/sacredAudio';
import type { WebFullBundle, WebSharpSignal, ZiweiSchoolId } from '../../types/viewModels';
import { TienSinhCompanion } from '../companion/TienSinhCompanion';

export interface SharpBriefCardProps {
  bundle: WebFullBundle;
  activeSilo: ZiweiSchoolId;
  scanVisualCues?: readonly string[];
  onJumpChapter: (chapterId: ReadingChapterId) => void;
  onSkip: () => void;
  className?: string;
}

const FOCUS_JUMP_BUTTONS: readonly {
  readonly id: ReadingChapterId;
  readonly labelVi: string;
}[] = [
  { id: 'nghe', labelVi: 'Sự nghiệp' },
  { id: 'tai-dien', labelVi: 'Tiền bạc' },
  { id: 'tinh-cam', labelVi: 'Tình cảm' },
  { id: 'theo-nam', labelVi: 'Vận năm' },
];

function deriveFallbackSignals(bundle: WebFullBundle): WebSharpSignal[] {
  const sheet = bundle.activeSheet;
  const menh = sheet.palacesByBranch.find((p) => p.isMenh) ?? sheet.palacesByBranch[sheet.menhBranch];
  const than = sheet.palacesByBranch.find((p) => p.isThan) ?? sheet.palacesByBranch[sheet.thanBranch];
  const signals: WebSharpSignal[] = [];

  if (menh) {
    const majors =
      menh.majorStars.length > 0
        ? menh.majorStars.map((s) => s.name).join(' – ')
        : 'Vô Chính Diệu';
    signals.push({
      id: 'fallback-menh',
      titleVi: `Trục Mệnh tại ${menh.branchVi}: ${majors}`,
      evidenceVi: `${sheet.cucNameVi} · ${sheet.napAmVi}`,
      plainHookVi:
        menh.majorStars.length === 0
          ? 'Mệnh không có chính tinh cố định nên bạn rất nhạy với môi trường xung quanh; chọn đúng người đồng hành và bối cảnh sẽ quyết định tốc độ bật lên.'
          : `Khí chất gốc bám trục ${majors}, tạo phong cách ứng xử rõ nét trước biến động.`,
      keyPointsVi: [
        `Tâm thế cốt lõi: Trục Mệnh tại ${menh.branchVi} (${majors}) trong nền ${sheet.cucNameVi}.`,
        'Điểm mạnh thực chiến: Nương đúng sở trường chính tinh giúp phát huy nội lực bền hơn.',
        'Bẫy cần tránh & Hóa giải: Tránh dàn trải ngoài định hướng; hóa giải bằng giữ kỷ luật nền.',
      ],
      anchorTagVi: `Mệnh ${menh.branchVi}`,
      recommendedChapterId: 'ban-than',
      tone: 'neutral',
    });
  }

  if (than) {
    signals.push({
      id: 'fallback-than',
      titleVi: `Hậu vận & trọng tâm hành động: Thân cư ${than.palaceName}`,
      evidenceVi: `Cung ${than.palaceName} (${than.branchVi})`,
      plainHookVi: `Từ trung niên trở đi, quyết định lớn của bạn xoay quanh trục ${than.palaceName} nhiều hơn là vẻ bề ngoài ban đầu.`,
      keyPointsVi: [
        `Tâm thế cốt lõi: Trọng tâm hành động trưởng thành bám sát trục ${than.palaceName}.`,
        `Điểm mạnh thực chiến: Đầu tư bài bản vào mảng ${than.palaceName.toLowerCase()} tạo quả ngọt rõ về hậu vận.`,
        'Bẫy cần tránh & Hóa giải: Tránh bỏ quên hậu phương khi chạy theo việc ngắn hạn.',
      ],
      anchorTagVi: `Thân cư ${than.palaceName}`,
      recommendedChapterId:
        than.palaceName === 'Tài Bạch' || than.palaceName === 'Điền Trạch'
          ? 'tai-dien'
          : than.palaceName === 'Phu Thê'
            ? 'tinh-cam'
            : 'nghe',
      tone: 'positive',
    });
  }

  if (sheet.luuNienSummary) {
    const lnPalace = sheet.palacesByBranch[sheet.luuNienSummary.luuNienPalaceBranch];
    signals.push({
      id: 'fallback-luu-nien',
      titleVi: `Nhịp năm ${sheet.luuNienSummary.targetYear} (${sheet.luuNienSummary.yearCanChiVi})`,
      evidenceVi: lnPalace ? `Lưu Niên tại ${lnPalace.palaceName} (${lnPalace.branchVi})` : '',
      plainHookVi:
        'Năm hiện tại có trọng điểm rõ để chủ động phân bổ sức lực thay vì dàn trải nhiều mặt trận cùng lúc.',
      keyPointsVi: [
        `Tâm thế cốt lõi: Lưu Niên ${sheet.luuNienSummary.targetYear} nhấn mạnh trọng tâm phân bổ nhịp năm.`,
        'Điểm mạnh thực chiến: Chọn đúng một mũi nhọn ưu tiên để tận dụng thời điểm thuận khí.',
        'Bẫy cần tránh & Hóa giải: Tránh ôm đồm nhiều việc cùng lúc vào các tháng áp lực.',
      ],
      anchorTagVi: `Năm ${sheet.luuNienSummary.targetYear}`,
      recommendedChapterId: 'theo-nam',
      tone: 'neutral',
    });
  }

  return signals.slice(0, 4);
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

export function SharpBriefCard({
  bundle,
  activeSilo,
  scanVisualCues,
  onJumpChapter,
  onSkip,
  className,
}: SharpBriefCardProps) {
  const deterministicSignals = useMemo<readonly WebSharpSignal[]>(() => {
    const fromReport = bundle.expertReport?.sharpSignals;
    if (fromReport && fromReport.length > 0) return fromReport.slice(0, 4);
    if (bundle.sharpSignals && bundle.sharpSignals.length > 0) {
      return bundle.sharpSignals.slice(0, 4);
    }
    return deriveFallbackSignals(bundle);
  }, [bundle]);

  const [refined, setRefined] = useState<SharpBriefResponse | null>(null);
  const [isRefining, setIsRefining] = useState(false);

  useEffect(() => {
    setRefined(null);
    if (deterministicSignals.length === 0) return undefined;

    const ctrl = new AbortController();
    setIsRefining(true);
    const chartSummary = bundle.expertReport
      ? buildCompactChartSummary(bundle, bundle.expertReport, 'plain')
      : `Phái: ${bundle.activeSheet.siloLabelVi} | ${bundle.activeSheet.cucNameVi} | ${bundle.activeSheet.napAmVi}`;

    requestSharpBrief(
      {
        activeSilo,
        sharpSignals: deterministicSignals,
        chartSummary,
        scanVisualCues,
      },
      ctrl.signal,
    )
      .then((res) => {
        if (!ctrl.signal.aborted) {
          if (res) setRefined(res);
          setIsRefining(false);
        }
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          setIsRefining(false);
        }
      });

    return () => {
      ctrl.abort();
    };
  }, [bundle, activeSilo, deterministicSignals, scanVisualCues]);

  const displayPoints = useMemo(() => {
    if (refined && refined.points.length > 0) {
      return refined.points.map((pt, idx) => ({
        id: `refined-${idx}`,
        titleVi: pt.titleVi,
        bodyVi: pt.insightVi,
        keyPointsVi: deterministicSignals[idx]?.keyPointsVi,
        anchorTagVi: pt.anchorTagVi,
        recommendedChapterId: pt.recommendedChapterId,
        tone: deterministicSignals[idx]?.tone ?? 'neutral',
      }));
    }
    return deterministicSignals.map((sig) => ({
      id: sig.id,
      titleVi: sig.titleVi,
      bodyVi: sig.plainHookVi,
      keyPointsVi: sig.keyPointsVi,
      anchorTagVi: sig.anchorTagVi,
      recommendedChapterId: sig.recommendedChapterId,
      tone: sig.tone ?? 'neutral',
    }));
  }, [refined, deterministicSignals]);

  const companionMessage = refined
    ? refined.headlineVi
    : isRefining
      ? 'Tiên Sinh đã bắt được các mạch chính nổi bật trên lá số — bạn có thể chọn chủ đề hoặc vào thẳng bài luận.'
      : 'Đây là những tín hiệu nổi bật nhất trên lá số của bạn theo đúng hệ phái đang xem.';

  return (
    <section
      aria-labelledby="sharp-brief-heading"
      data-testid="sharp-brief-card"
      data-active-silo={activeSilo}
      className={cn(
        'vm-print-hide mx-auto w-full max-w-[760px] px-4 pt-3 pb-2 sm:px-6 text-[var(--ink-deep)] [overflow-wrap:anywhere]',
        className,
      )}
    >
      <div className="rounded-2xl border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] p-4 sm:p-6 space-y-4">
        {/* Top Row: Eyebrow + 1-tap Skip Bypass */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="m-0 flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--astral-gold-ink)]">
            <Compass size={14} aria-hidden="true" />
            <span>TIÊN SINH BẮT MẠCH NHANH · {bundle.activeSheet.siloLabelVi}</span>
          </p>
          <button
            type="button"
            data-testid="sharp-brief-skip-btn"
            onClick={() => {
              sacredAudio.playPaperTurn();
              onSkip();
            }}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg bg-[var(--vermilion-anchor)] px-3.5 text-[13.5px] font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
          >
            <span>Vào thẳng bài luận</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        {/* Inline Tiên Sinh Companion */}
        <div className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-3.5">
          <TienSinhCompanion
            mode="inline"
            mood={refined ? 'auspicious' : 'explaining'}
            size="sm"
            message={companionMessage}
            testId="sharp-brief-companion"
          />
        </div>

        <h2
          id="sharp-brief-heading"
          className="m-0 font-display text-[20px] sm:text-[23px] font-bold leading-snug text-[var(--ink-deep)]"
        >
          {refined?.headlineVi ?? 'Những điểm sắc nét nhất cần chú ý trước khi đọc sâu'}
        </h2>

        {/* Optional Scan Visual Cues */}
        {scanVisualCues && scanVisualCues.length > 0 && (
          <div
            data-testid="sharp-brief-scan-cues"
            className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 py-2 text-[12.5px] text-[var(--ink-secondary)]"
          >
            <Eye size={14} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
            <span className="font-semibold text-[var(--ink-deep)]">Ghi nhận từ ảnh quét:</span>
            {scanVisualCues.slice(0, 4).map((cue) => (
              <span
                key={cue}
                className="rounded border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-[12px]"
              >
                {cue}
              </span>
            ))}
          </div>
        )}

        {/* 3–4 Deterministic / Refined Sharp Signal Cards */}
        <div className="space-y-2.5">
          {displayPoints.map((pt) => (
            <button
              key={pt.id}
              type="button"
              onClick={() => {
                sacredAudio.playPaperTurn();
                onJumpChapter(pt.recommendedChapterId);
              }}
              className={cn(
                'w-full min-h-[44px] rounded-xl border bg-[var(--bg-canvas)] p-3.5 text-left transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]',
                pt.tone === 'caution'
                  ? 'border-[var(--vermilion-border)]'
                  : pt.tone === 'positive'
                    ? 'border-[var(--jade-border)]'
                    : 'border-[var(--border-fine)]',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[14.5px] font-semibold text-[var(--ink-deep)]">
                  {pt.titleVi}
                </span>
                {pt.anchorTagVi && (
                  <span className="rounded-md border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-2 py-0.5 text-[12px] font-semibold text-[var(--astral-gold-ink)]">
                    {pt.anchorTagVi}
                  </span>
                )}
              </div>
              <p className="m-0 mt-1.5 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                {pt.bodyVi}
              </p>
              {pt.keyPointsVi && pt.keyPointsVi.length > 0 && (
                <ul className="m-0 mt-2 space-y-1 pl-4 list-disc text-[12.5px] sm:text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                  {pt.keyPointsVi.slice(0, 3).map((kp, kIdx) => (
                    <li key={kIdx} className="min-w-0 [overflow-wrap:anywhere]">
                      {renderKeyPointBullet(kp)}
                    </li>
                  ))}
                </ul>
              )}
            </button>
          ))}
        </div>

        {/* 4 Quick Focus Jump Buttons */}
        <div className="space-y-2 border-t border-[var(--border-fine)] pt-3">
          <p className="m-0 flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--ink-muted)]">
            <Layers size={13} aria-hidden="true" />
            <span>Hoặc mở thẳng chương bạn đang quan tâm nhất:</span>
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {FOCUS_JUMP_BUTTONS.map((btn) => (
              <button
                key={btn.id}
                type="button"
                data-testid={`sharp-brief-jump-${btn.id}`}
                onClick={() => {
                  sacredAudio.playPaperTurn();
                  onJumpChapter(btn.id);
                }}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-3 text-[13.5px] font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-elevated)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
              >
                {btn.labelVi}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default SharpBriefCard;
