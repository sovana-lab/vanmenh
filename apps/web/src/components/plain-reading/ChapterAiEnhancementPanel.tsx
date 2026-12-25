import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import type {
  GroundedReadingTopic,
  GroundedTopicReading,
  ReadingFallbackReason,
} from '../../../../../shared/contracts/index.js';
import { requestChapterAiEnhancement } from '../../lib/apiClient';
import { streamChapterDeepReading } from '../../lib/aiChartEvidence';
import type { ReadingModeId } from '../../lib/readingPrefs';
import type {
  HydratedReadingEnhancementViewModel,
  WebExpertReportViewModel,
  WebFullBundle,
} from '../../types/viewModels';
import type { ReadingChapterId } from '../../../../../shared/contracts/index.js';
import { GlossaryText } from '../ui/GlossaryText';

export interface ChapterAiEnhancementPanelProps {
  topic: GroundedReadingTopic;
  chapterLabelVi?: string;
  reading?: GroundedTopicReading;
  enhanceToken?: string;
  aiEnhancementAvailable?: boolean;
  bundle?: WebFullBundle;
  report?: WebExpertReportViewModel;
  chapterId?: ReadingChapterId;
  readingMode?: ReadingModeId;
}

function renderStreamInlineBold(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index}>
          <GlossaryText text={part.slice(2, -2)} enabled />
        </strong>
      );
    }
    return <GlossaryText key={index} text={part.replace(/\*/g, '')} enabled />;
  });
}

function renderStreamMarkdownBlocks(markdown: string): ReactNode {
  const lines = markdown.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (key: string) => {
    if (!bullets.length) return;
    blocks.push(
      <ul key={key} className="my-1.5 list-disc space-y-1 pl-5">
        {bullets.map((b, i) => (
          <li key={i}>{renderStreamInlineBold(b)}</li>
        ))}
      </ul>,
    );
    bullets = [];
  };
  lines.forEach((line, idx) => {
    const bullet = /^[-•*]\s+(.+)$/.exec(line);
    if (bullet?.[1]) {
      bullets.push(bullet[1]);
      return;
    }
    flush(`ul-${idx}`);
    const heading = /^#{1,4}\s+(.+)$/.exec(line);
    if (heading?.[1]) {
      blocks.push(
        <p key={`h-${idx}`} className="font-semibold text-[var(--ink-deep)]">
          {renderStreamInlineBold(heading[1])}
        </p>,
      );
      return;
    }
    blocks.push(<p key={`p-${idx}`}>{renderStreamInlineBold(line)}</p>);
  });
  flush('ul-end');
  return blocks;
}

function describeFallbackStatusVi(reason?: ReadingFallbackReason): string {
  switch (reason) {
    case 'quota_exceeded':
      return 'Hạn mức diễn giải AI trong ngày đã tạm hết. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.';
    case 'timeout':
      return 'Phản hồi AI quá thời gian chờ. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.';
    case 'verification_failed':
    case 'schema_invalid':
      return 'Bản nháp AI chưa đạt đủ điều kiện kiểm chứng nguồn. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.';
    case 'unknown_hour':
      return 'Cần giờ sinh xác định để mở diễn giải AI. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.';
    default:
      return 'Chưa thể mở bản diễn giải AI lúc này. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.';
  }
}

export function ChapterAiEnhancementPanel({
  topic,
  chapterLabelVi,
  reading,
  enhanceToken,
  aiEnhancementAvailable,
  bundle,
  report,
  chapterId,
  readingMode = 'plain',
}: ChapterAiEnhancementPanelProps) {
  const uniqueId = useId().replace(/:/g, '');
  const panelId = `chapter-ai-enhance-panel-${topic}-${uniqueId}`;
  const headingId = `chapter-ai-enhance-heading-${topic}-${uniqueId}`;

  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [enhancement, setEnhancement] = useState<HydratedReadingEnhancementViewModel | null>(null);
  const [visibleStatus, setVisibleStatus] = useState<string | null>(null);
  const [srStatus, setSrStatus] = useState<string>('');
  const [streamedText, setStreamedText] = useState('');
  const [streamFailed, setStreamFailed] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const packet = reading?.packet;
  const chartHash = bundle?.chartSha256 ?? '';

  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    setIsExpanded(false);
    setEnhancement(null);
    setVisibleStatus(null);
    setSrStatus('');
    setStreamedText('');
    setStreamFailed(false);
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [topic, enhanceToken, packet, chartHash, chapterId, readingMode]);

  const hasNewStreamMode = Boolean(bundle && report && chapterId);
  if (!hasNewStreamMode && (!aiEnhancementAvailable || !enhanceToken || !packet)) {
    return null;
  }

  const handleToggleOrRequest = async () => {
    if (isLoading) return;

    if (enhancement) {
      setIsExpanded((prev) => !prev);
      return;
    }
    if (streamedText && !streamFailed) {
      setIsExpanded((prev) => !prev);
      return;
    }

    if (hasNewStreamMode && bundle && report && chapterId) {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsLoading(true);
      setIsExpanded(true);
      setStreamedText('');
      setStreamFailed(false);
      setVisibleStatus('Đang phân tích sâu hơn bằng AI...');
      setSrStatus('Đang phân tích sâu hơn bằng AI...');
      try {
        const result = await streamChapterDeepReading(
          {
            bundle,
            report,
            chapterId,
            readingMode,
            chapterContext: chapterLabelVi ? `Chương ${chapterLabelVi}` : undefined,
          },
          { onDelta: (text) => setStreamedText(text) },
          controller.signal,
        );
        if (controller.signal.aborted) return;
        if (result.ok) {
          setStreamedText(result.replyMarkdown);
          setStreamFailed(false);
          setVisibleStatus(null);
          setSrStatus('Đã hoàn tất phân tích sâu bằng AI.');
        } else {
          setStreamFailed(true);
          const fallback =
            result.status === '403'
              ? 'Xác minh Turnstile chưa được duyệt. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.'
              : result.status === '429'
                ? 'Chương này đang vượt hạn mức diễn giải AI tạm thời. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.'
                : result.status === '503'
                  ? 'Dịch vụ AI đang tạm gián đoạn. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.'
                  : result.status === 'aborted'
                    ? 'Phản hồi AI đã hết thời gian chờ. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.'
                    : 'Không thể kết nối AI lúc này. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.';
          setVisibleStatus(fallback);
          setSrStatus(fallback);
        }
      } catch {
        const fallback =
          'Không thể kết nối AI lúc này. Bản luận giải chuẩn phía trên vẫn được giữ nguyên.';
        setVisibleStatus(fallback);
        setSrStatus(fallback);
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        if (!controller.signal.aborted) setIsLoading(false);
      }
      return;
    }

    if (!enhanceToken || !packet) {
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsLoading(true);
    setVisibleStatus('Đang đối chiếu nguồn và tạo bản diễn giải sâu bằng AI...');
    setSrStatus('Đang đối chiếu nguồn và tạo bản diễn giải sâu bằng AI...');

    try {
      const response = await requestChapterAiEnhancement(
        {
          topic,
          enhanceToken,
          packet,
        },
        controller.signal,
      );

      if (controller.signal.aborted) return;

      if (response.mode === 'verified_model' && response.verified && response.enhancement) {
        setEnhancement(response.enhancement);
        setIsExpanded(true);
        setVisibleStatus(null);
        setSrStatus(
          chapterLabelVi
            ? `Đã mở bản diễn giải AI đã kiểm chứng cho mục ${chapterLabelVi}.`
            : 'Đã mở bản diễn giải AI đã kiểm chứng.',
        );
      } else {
        const fallbackMsg = describeFallbackStatusVi(response.fallbackReason);
        setEnhancement(null);
        setIsExpanded(false);
        setVisibleStatus(fallbackMsg);
        setSrStatus(fallbackMsg);
      }
    } catch {
      if (controller.signal.aborted) return;
      const errMsg = describeFallbackStatusVi();
      setEnhancement(null);
      setIsExpanded(false);
      setVisibleStatus(errMsg);
      setSrStatus(errMsg);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  };

  const buttonLabel = isLoading
    ? 'Đang tạo bản diễn giải AI...'
    : enhancement || streamedText
      ? isExpanded
        ? 'Thu gọn diễn giải sâu bằng AI'
        : 'Mở lại diễn giải sâu bằng AI'
      : hasNewStreamMode
        ? 'Phân tích sâu hơn bằng AI'
        : 'Diễn giải sâu bằng AI';

  return (
    <div
      data-testid={`chapter-ai-enhance-root-${topic}`}
      className="vm-ai-enhance-root"
    >
      <button
        type="button"
        data-testid={`chapter-ai-enhance-btn-${topic}`}
        className="vm-ai-enhance-trigger"
        aria-expanded={Boolean((enhancement || streamedText) && isExpanded)}
        aria-controls={panelId}
        aria-busy={isLoading ? 'true' : undefined}
        aria-disabled={isLoading ? 'true' : undefined}
        onClick={handleToggleOrRequest}
      >
        <BookOpen size={16} aria-hidden="true" className="shrink-0" />
        <span>{buttonLabel}</span>
        {enhancement && (
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={isExpanded ? 'shrink-0 rotate-180' : 'shrink-0'}
          />
        )}
      </button>

      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid={`chapter-ai-enhance-status-${topic}`}
        className={visibleStatus ? 'vm-ai-enhance-status' : 'sr-only'}
      >
        {visibleStatus ?? srStatus}
      </div>

      <section
        id={panelId}
        data-testid={`chapter-ai-enhance-panel-${topic}`}
        aria-labelledby={enhancement || streamedText ? headingId : undefined}
        className="vm-ai-enhance-panel"
        hidden={(!enhancement && !streamedText) || !isExpanded}
      >
        {streamedText && !enhancement && (
          <>
            <h3 id={headingId} className="vm-ai-enhance-heading">
              Phân tích sâu hơn bằng AI
            </h3>
            <div className="vm-plain-prose vm-ai-enhance-body">
              {renderStreamMarkdownBlocks(streamedText)}
            </div>
          </>
        )}
        {enhancement && (
          <>
            <h3 id={headingId} className="vm-ai-enhance-heading">
              Bản diễn giải AI (đã kiểm chứng)
            </h3>
            <p className="vm-plain-prose vm-ai-enhance-body">
              {enhancement.narrativeParagraphVi}
            </p>
            <p className="vm-plain-prose vm-ai-enhance-practical">
              {enhancement.practicalImplicationVi}
            </p>
            {enhancement.crossCheckBridgeVi && (
              <p className="vm-plain-prose vm-ai-enhance-bridge">
                {enhancement.crossCheckBridgeVi}
              </p>
            )}
            {(enhancement.placementVi ||
              enhancement.flipConditionVi ||
              enhancement.citedSourceIds.length > 0) && (
              <details className="pr-ai-basis-details">
                <summary className="vm-plain-link">Cơ sở kiểm chứng</summary>
                <div className="vm-ai-enhance-meta">
                  {enhancement.placementVi && (
                    <p className="vm-ai-enhance-meta-line">{enhancement.placementVi}</p>
                  )}
                  {enhancement.flipConditionVi && (
                    <p className="vm-ai-enhance-meta-line">{enhancement.flipConditionVi}</p>
                  )}
                  {enhancement.citedSourceIds.length > 0 && (
                    <p className="vm-ai-enhance-meta-sources">
                      Nguồn kiểm chứng: {enhancement.citedSourceIds.join(', ')}
                    </p>
                  )}
                </div>
              </details>
            )}
          </>
        )}
      </section>
    </div>
  );
}
