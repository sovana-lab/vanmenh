import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import type {
  GroundedReadingTopic,
  GroundedTopicReading,
  ReadingFallbackReason,
} from '../../../../../shared/groundedReadingTypes';
import { requestChapterAiEnhancement } from '../../lib/apiClient';
import type { HydratedReadingEnhancementViewModel } from '../../types/viewModels';

export interface ChapterAiEnhancementPanelProps {
  topic: GroundedReadingTopic;
  chapterLabelVi?: string;
  reading?: GroundedTopicReading;
  enhanceToken?: string;
  aiEnhancementAvailable?: boolean;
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
}: ChapterAiEnhancementPanelProps) {
  const uniqueId = useId().replace(/:/g, '');
  const panelId = `chapter-ai-enhance-panel-${topic}-${uniqueId}`;
  const headingId = `chapter-ai-enhance-heading-${topic}-${uniqueId}`;

  const [isLoading, setIsLoading] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [enhancement, setEnhancement] = useState<HydratedReadingEnhancementViewModel | null>(null);
  const [visibleStatus, setVisibleStatus] = useState<string | null>(null);
  const [srStatus, setSrStatus] = useState<string>('');
  const abortRef = useRef<AbortController | null>(null);

  const packet = reading?.packet;

  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    setIsExpanded(false);
    setEnhancement(null);
    setVisibleStatus(null);
    setSrStatus('');
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [topic, enhanceToken, packet]);

  if (!aiEnhancementAvailable || !enhanceToken || !packet) {
    return null;
  }

  const handleToggleOrRequest = async () => {
    if (isLoading) return;

    if (enhancement) {
      setIsExpanded((prev) => !prev);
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
    : enhancement
      ? isExpanded
        ? 'Thu gọn diễn giải sâu bằng AI'
        : 'Mở lại diễn giải sâu bằng AI'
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
        aria-expanded={Boolean(enhancement && isExpanded)}
        aria-controls={panelId}
        aria-busy={isLoading ? 'true' : undefined}
        aria-disabled={isLoading ? 'true' : undefined}
        onClick={handleToggleOrRequest}
      >
        <Sparkles size={16} aria-hidden="true" className="shrink-0" />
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
        aria-labelledby={enhancement ? headingId : undefined}
        className="vm-ai-enhance-panel"
        hidden={!enhancement || !isExpanded}
      >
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
