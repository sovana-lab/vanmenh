import { useEffect, useState } from 'react';
import { m, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  CircleDot,
  FileSearch,
  Plus,
  RotateCcw,
  Scale,
  Stamp,
  Trash2,
} from 'lucide-react';
import { BRANCHES_VI } from '../lib/constants';
import {
  submitRectificationCalibration,
  type RectificationAnswerInput,
} from '../lib/apiClient';
import { sacredAudio } from '../lib/sacredAudio';
import { SHICHEN_TIME_RANGES } from '../lib/starMetadata';
import type {
  BirthTimeCertaintyMode,
  BirthTimeMode,
  RectificationHeadToHeadChoice,
  RectificationLifeEventAnchor,
  RectificationLifeEventCategory,
  WebRectificationViewModel,
} from '../types/viewModels';
import { TermHelpPopover } from './ui/term-help-popover';

const ROMAN_TWELVE = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'] as const;

export interface RectificationEvidenceTraceEntry {
  questionId: string;
  answerLabelVi: string;
  favoredBranches: string[];
  disfavoredBranches: string[];
  reasonVi: string;
}

export type ExtendedRectificationViewModel = Omit<WebRectificationViewModel, 'nextQuestion'> & {
  timeMode?: BirthTimeMode;
  isInconclusive?: boolean;
  evidenceTrace?: RectificationEvidenceTraceEntry[];
  nextQuestion:
    | (Omit<NonNullable<WebRectificationViewModel['nextQuestion']>, 'category'> & {
        category: string;
      })
    | null;
};

interface CategoryBadgeStyle {
  labelVi: string;
  badgeClassName: string;
}

const RECTIFICATION_CATEGORY_META: Record<string, CategoryBadgeStyle> = {
  PERSONALITY_SHADOW: {
    labelVi: 'Tính cách & Điểm yếu cốt lõi',
    badgeClassName: 'vm-badge vm-badge-vermilion',
  },
  KINSHIP_ORIGIN: {
    labelVi: 'Gia cảnh & Lục thân',
    badgeClassName: 'vm-badge vm-badge-gold',
  },
  SOMATIC_APPEARANCE: {
    labelVi: 'Hình tướng & Thể chất',
    badgeClassName: 'vm-badge',
  },
  RETRODICTIVE_EVENTS: {
    labelVi: 'Tiền nghiệm biến cố',
    badgeClassName: 'vm-badge vm-badge-vermilion',
  },
  // Legacy category fallbacks
  KINSHIP_TOPOLOGY: {
    labelVi: 'Gia cảnh & Lục thân',
    badgeClassName: 'vm-badge vm-badge-gold',
  },
  SOMATIC_MEDICAL: {
    labelVi: 'Hình tướng & Thể chất',
    badgeClassName: 'vm-badge',
  },
  RETRODICTIVE_TIMELINE: {
    labelVi: 'Tiền nghiệm biến cố',
    badgeClassName: 'vm-badge vm-badge-vermilion',
  },
};

function resolveCategoryBadge(category: string, categoryLabelVi?: string): CategoryBadgeStyle {
  const mapped = RECTIFICATION_CATEGORY_META[category];
  if (mapped) {
    return {
      labelVi: categoryLabelVi?.trim() || mapped.labelVi,
      badgeClassName: mapped.badgeClassName,
    };
  }
  return {
    labelVi: categoryLabelVi?.trim() || category,
    badgeClassName: 'vm-badge vm-badge-vermilion',
  };
}

const LIFE_EVENT_CATEGORY_OPTIONS: ReadonlyArray<{
  value: RectificationLifeEventCategory;
  labelVi: string;
}> = [
  { value: 'RELOCATION', labelVi: 'Chuyển nhà / Xa quê' },
  { value: 'CAREER_EXAM', labelVi: 'Thi cử / Công danh' },
  { value: 'FINANCE_LOSS', labelVi: 'Tài chính / Hao tài' },
  { value: 'RELATIONSHIP', labelVi: 'Tình cảm / Hôn nhân' },
  { value: 'HEALTH_ACCIDENT', labelVi: 'Sức khỏe / Phẫu thuật' },
];

const LIFE_EVENT_CATEGORY_LABELS: Record<RectificationLifeEventCategory, string> = {
  RELOCATION: 'Chuyển nhà / Xa quê',
  CAREER_EXAM: 'Thi cử / Công danh',
  FINANCE_LOSS: 'Tài chính / Hao tài',
  RELATIONSHIP: 'Tình cảm / Hôn nhân',
  HEALTH_ACCIDENT: 'Sức khỏe / Phẫu thuật',
};

const MAX_LIFE_EVENT_ANCHORS = 3;

function toBulletList(value: string[] | string | undefined): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => item.trim()).filter(Boolean);
  }
  const trimmed = value.trim();
  return trimmed ? [trimmed] : [];
}

interface Step2RectificationProps {
  rectification: ExtendedRectificationViewModel;
  userAge: number;
  birthInputBranch: number;
  hourCertaintyMode?: BirthTimeCertaintyMode;
  timeMode?: BirthTimeMode;
  showScholarlyXRay?: boolean;
  chartSha256?: string | null;
  rectAnswers?: readonly RectificationAnswerInput[];
  lifeEvents?: RectificationLifeEventAnchor[];
  onLifeEventsChange?: (lifeEvents: RectificationLifeEventAnchor[]) => void;
  onHeadToHeadChoice?: (choice: RectificationHeadToHeadChoice, challengeId?: string) => void;
  onAnswerQuestion: (questionId: string, optionId: string) => void;
  onConfirmHospitalHour: () => void;
  onManualLockBranch: (branchIndex: number) => void;
  onResetRectification: () => void;
  onProceedStep3: () => void;
}

export function Step2Rectification({
  rectification,
  userAge,
  birthInputBranch,
  hourCertaintyMode,
  timeMode,
  showScholarlyXRay = false,
  chartSha256 = null,
  rectAnswers,
  lifeEvents,
  onLifeEventsChange,
  onHeadToHeadChoice,
  onAnswerQuestion,
  onConfirmHospitalHour,
  onManualLockBranch,
  onResetRectification,
  onProceedStep3,
}: Step2RectificationProps) {
  const shouldReduceMotion = useReducedMotion();
  const currentYear = new Date().getFullYear();
  const [internalLifeEvents, setInternalLifeEvents] = useState<RectificationLifeEventAnchor[]>(
    () => lifeEvents ?? rectification.lifeEvents ?? [],
  );
  const [draftEventYear, setDraftEventYear] = useState<string>(String(currentYear - 1));
  const [draftEventCategory, setDraftEventCategory] =
    useState<RectificationLifeEventCategory>('CAREER_EXAM');
  const [calSelectedBranch, setCalSelectedBranch] = useState<number>(rectification.topBranchIndex);
  const [calBranchTouched, setCalBranchTouched] = useState<boolean>(false);
  const [calState, setCalState] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [lastHeadToHeadChoice, setLastHeadToHeadChoice] = useState<'A' | 'B' | 'NEITHER' | null>(null);

  useEffect(() => {
    if (!calBranchTouched) {
      setCalSelectedBranch(rectification.topBranchIndex);
    }
  }, [rectification.topBranchIndex, calBranchTouched]);

  useEffect(() => {
    if (rectification.answeredHistory.length === 0) {
      setCalState('idle');
      setCalBranchTouched(false);
      setLastHeadToHeadChoice(null);
      setCalSelectedBranch(rectification.topBranchIndex);
    }
  }, [chartSha256, rectification.answeredHistory.length, rectification.topBranchIndex]);

  useEffect(() => {
    setCalState('idle');
    setCalBranchTouched(false);
    setLastHeadToHeadChoice(null);
  }, [chartSha256]);

  const handleSubmitCalibration = async (trueBranch: number) => {
    if (calState === 'submitting' || calState === 'sent') return;
    setCalState('submitting');
    try {
      const answersPayload = (rectAnswers ?? []).map((a) => ({
        questionId: a.questionId,
        answerId: a.optionId,
      }));
      await submitRectificationCalibration({
        predictedBranch: rectification.topBranchIndex,
        trueBranch,
        top1ProbPct: Number(rectification.topProbabilityPct.toFixed(2)),
        askedCount: rectification.answeredHistory.length,
        answers: answersPayload,
        lifeEventCategories: activeLifeEvents.map((e) => e.category),
        headToHeadChoice: lastHeadToHeadChoice,
        isMatch: rectification.topBranchIndex === trueBranch,
        chartSha256,
      });
      setCalState('sent');
    } catch {
      setCalState('error');
    }
  };

  useEffect(() => {
    if (lifeEvents !== undefined) {
      setInternalLifeEvents(lifeEvents);
    }
  }, [lifeEvents]);

  const activeLifeEvents = lifeEvents ?? internalLifeEvents;
  const parsedDraftYear = Number.parseInt(draftEventYear, 10);
  const isDraftYearValid =
    Number.isInteger(parsedDraftYear) && parsedDraftYear >= 1900 && parsedDraftYear <= currentYear;
  const canAddLifeEvent = activeLifeEvents.length < MAX_LIFE_EVENT_ANCHORS && isDraftYearValid;

  const handleAddLifeEvent = () => {
    if (!canAddLifeEvent) return;
    const isDuplicate = activeLifeEvents.some(
      (ev) => ev.year === parsedDraftYear && ev.category === draftEventCategory,
    );
    if (isDuplicate) return;
    const nextEvents: RectificationLifeEventAnchor[] = [
      ...activeLifeEvents,
      { year: parsedDraftYear, category: draftEventCategory },
    ];
    setInternalLifeEvents(nextEvents);
    onLifeEventsChange?.(nextEvents);
  };

  const handleRemoveLifeEvent = (indexToRemove: number) => {
    const nextEvents = activeLifeEvents.filter((_, idx) => idx !== indexToRemove);
    setInternalLifeEvents(nextEvents);
    onLifeEventsChange?.(nextEvents);
  };
  const effectiveMode = hourCertaintyMode ?? rectification.hourCertaintyMode ?? 'EXACT_TIME';
  const effectiveTimeMode: BirthTimeMode = timeMode ?? rectification.timeMode ?? 'civil';
  const evidenceTrace = rectification.evidenceTrace ?? [];
  const hasEvidenceForInconclusiveCheck =
    rectification.askedCount > 0 ||
    rectification.answeredHistory.length > 0 ||
    rectification.status === 'INVARIANT_INTERSECTION';
  const showInconclusiveNotice =
    rectification.isInconclusive === true ||
    (rectification.status !== 'HOSPITAL_VERIFIED' &&
      hasEvidenceForInconclusiveCheck &&
      rectification.top1ToTop2Ratio < 1.5);

  const entropyReductionPct =
    rectification.initialEntropyBits > 0
      ? Math.max(
          0,
          Math.min(
            100,
            ((rectification.initialEntropyBits - rectification.entropyBits) /
              rectification.initialEntropyBits) *
              100,
          ),
        )
      : 100;

  const modeSubtitle =
    effectiveMode === 'UNKNOWN'
      ? `Đối chiếu các dấu ấn cuộc đời ở độ tuổi ${userAge} để ánh đèn sinh thần tự hội tụ về đúng 1 trong 12 khung giờ của ngày sinh.`
      : effectiveMode === 'TIME_WINDOW'
        ? `Thu hẹp từ khoảng buổi gia đình còn nhớ về đúng khung giờ sinh chuẩn xác qua các mốc thực tế ở tuổi ${userAge}.`
        : `Kiểm chứng lại giờ sinh đã khắc với trải nghiệm đời sống thực tế ở tuổi ${userAge} để đảm bảo tinh bàn không lệch cung.`;

  const isSealLocked =
    rectification.status === 'LOCKED' || rectification.status === 'HOSPITAL_VERIFIED';
  const isBlindInProgress = rectification.status === 'IN_PROGRESS' && !showScholarlyXRay;

  const topBlindCandidates = [...rectification.posteriors]
    .sort((a, b) => b.probPct - a.probPct)
    .slice(0, 4);

  const renderFullPosteriorRows = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
      {rectification.posteriors.map((cand) => {
        const isLockedWinner = isSealLocked && cand.isTop;
        return (
          <div
            key={cand.branchIndex}
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(84px, auto) minmax(36px, 1fr) 48px auto',
              alignItems: 'center',
              gap: '0.4rem',
              minWidth: 0,
              fontSize: '0.875rem',
              padding: '0.28rem 0.45rem',
              borderRadius: 'var(--radius-xs)',
              background: isLockedWinner
                ? 'var(--elem-moc-bg)'
                : cand.isTop
                  ? 'var(--vermilion-soft)'
                  : 'transparent',
            }}
          >
            <span className="mono" style={{ fontSize: '0.75rem', fontWeight: cand.isTop ? 700 : 500 }}>
              {cand.branchVi} ({cand.timeRangeLabel.slice(0, 5)})
            </span>

            <div
              style={{
                height: '8px',
                background: 'var(--bg-recessed)',
                borderRadius: 'var(--radius-xs)',
                overflow: 'hidden',
              }}
            >
              <m.div
                style={{
                  width: '100%',
                  height: '100%',
                  transformOrigin: 'left center',
                  background: isLockedWinner
                    ? 'var(--elem-moc)'
                    : cand.isTop
                      ? 'var(--vermilion-anchor)'
                      : 'var(--ink-muted)',
                }}
                initial={false}
                animate={{ scaleX: Math.max(0.02, Math.min(1, cand.probPct / 100)) }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>

            <span className="mono" style={{ fontSize: '0.75rem', textAlign: 'right', fontWeight: cand.isTop ? 700 : 500 }}>
              {cand.probPct.toFixed(1)}%
            </span>

            <button
              type="button"
              className="vm-btn vm-btn-sm"
              style={{
                minHeight: '44px',
                minWidth: '58px',
                padding: '0.35rem 0.65rem',
                fontSize: '0.75rem',
              }}
              title={`Chọn trực tiếp Giờ ${cand.branchVi}`}
              onClick={() => {
                sacredAudio.playSealImpact();
                onManualLockBranch(cand.branchIndex);
              }}
            >
              Chọn
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Primary Card: Active Blind Rectification Question or Final Result */}
      <section className="vm-card" aria-labelledby="step2-question-heading">
        <div className="vm-card-header">
          <div>
            <div className="inline-flex items-center gap-1.5">
              <span className="vm-section-index">Khảo giờ sinh thần · Đối chiếu thực nghiệm</span>
              <TermHelpPopover term="Khảo giờ sinh thần">
                Vì 24 tiếng chia thành 12 khung giờ sinh, hệ thống hỏi vài mốc cuộc đời bạn đã trải qua để khoanh vùng khung giờ khớp nhất.
              </TermHelpPopover>
            </div>
            <h2 id="step2-question-heading" className="vm-section-title" style={{ marginTop: '0.2rem' }}>
              {effectiveMode === 'UNKNOWN'
                ? 'Tìm Lại Giờ Sinh Qua Các Mốc Cuộc Đời'
                : effectiveMode === 'TIME_WINDOW'
                  ? 'Chọn Khung Giờ Đúng Trong Buổi Sinh'
                  : 'Kiểm Tra Lại Giờ Sinh Đã Nhập'}
            </h2>
            <p className="vm-subtitle">{modeSubtitle}</p>
          </div>
          <span className="vm-badge">
            {rectification.status === 'IN_PROGRESS'
              ? `Câu ${Math.min(rectification.askedCount + 1, rectification.maxQuestions)} / ${rectification.maxQuestions}`
              : `Đã xong ${rectification.answeredHistory.length} / ${rectification.maxQuestions} câu`}
          </span>
        </div>

        {/* Status Callout when LOCKED / HOSPITAL_VERIFIED / INVARIANT_INTERSECTION */}
        {rectification.status === 'LOCKED' && (
          <div className="vm-callout" role="status" aria-live="polite" style={{ marginBottom: '1rem', background: 'var(--elem-moc-bg)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontWeight: 700,
                  color: 'var(--elem-moc)',
                  fontSize: '0.9375rem',
                }}
              >
                <Check size={16} strokeWidth={1.5} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>
                  Đã chốt giờ sinh phù hợp nhất: Giờ {BRANCHES_VI[rectification.topBranchIndex]} (
                  {SHICHEN_TIME_RANGES[rectification.topBranchIndex]})
                </span>
              </div>
              <m.div
                className="vm-seal-stamp"
                initial={shouldReduceMotion ? false : { scale: 1.08, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <Stamp size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>ĐÃ CHỐT GIỜ SINH</span>
              </m.div>
            </div>
            <p style={{ margin: '0.45rem 0 0.75rem', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
              Độ phù hợp đạt <strong>{rectification.topProbabilityPct.toFixed(1)}%</strong> — cao hơn rõ rệt (gấp{' '}
              <strong>{rectification.top1ToTop2Ratio.toFixed(1)} lần</strong>) so với các khung giờ còn lại.
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="vm-btn vm-btn-primary" onClick={onProceedStep3}>
                <span>Xem lá số &amp; luận giải ngay</span>
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button type="button" className="vm-btn vm-btn-sm" onClick={onResetRectification}>
                <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Trả lời lại từ đầu</span>
              </button>
            </div>
          </div>
        )}

        {rectification.status === 'HOSPITAL_VERIFIED' && (
          <div className="vm-callout" role="status" aria-live="polite" style={{ marginBottom: '1rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontWeight: 700,
                  color: 'var(--ink-deep)',
                  fontSize: '0.9375rem',
                }}
              >
                <Check size={16} strokeWidth={1.5} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>
                  Đã xác nhận giờ sinh: Giờ {BRANCHES_VI[rectification.topBranchIndex]}
                </span>
              </div>
              <m.div
                className="vm-seal-stamp"
                initial={shouldReduceMotion ? false : { scale: 1.08, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <Stamp size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>ĐÃ CHỐT GIỜ SINH</span>
              </m.div>
            </div>
            <p style={{ margin: '0.45rem 0 0.75rem', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
              {effectiveTimeMode === 'true-solar' ? (
                <>
                  Giữ nguyên giờ sinh bạn đã nhập (đã quy đổi theo <strong>Giờ Mặt Trời thật</strong> tại nơi sinh).
                </>
              ) : (
                <>
                  Giữ nguyên giờ sinh bạn đã nhập (đang dùng <strong>Giờ Đồng Hồ</strong> theo múi giờ chuẩn tại nơi sinh).
                </>
              )}
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="vm-btn vm-btn-primary" onClick={onProceedStep3}>
                <span>Xem lá số &amp; luận giải ngay</span>
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button type="button" className="vm-btn vm-btn-sm" onClick={onResetRectification}>
                <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Thử kiểm tra lại bằng câu hỏi</span>
              </button>
            </div>
          </div>
        )}

        {rectification.status === 'INVARIANT_INTERSECTION' && (
          <div className="vm-callout vm-callout-gold" role="status" aria-live="polite" style={{ marginBottom: '1rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontWeight: 700,
                color: 'var(--astral-gold-ink)',
                fontSize: '0.9375rem',
              }}
            >
              <Scale size={16} strokeWidth={1.5} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>Tổng hợp những điểm chung chắc chắn</span>
            </div>
            <p style={{ margin: '0.4rem 0 0.75rem', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
              {rectification.invariantSummaryVi ??
                'Dù còn vài khung giờ có thể đúng, những nhận định dưới đây đều đúng chung trên tất cả các khung giờ đó.'}
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="vm-btn vm-btn-primary" onClick={onProceedStep3}>
                <span>Xem phần luận giải chung</span>
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button type="button" className="vm-btn vm-btn-sm" onClick={onResetRectification}>
                <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Trả lời lại từ đầu</span>
              </button>
            </div>
          </div>
        )}

        {showInconclusiveNotice && (
          <div
            className="vm-callout vm-callout-gold"
            role="status"
            aria-live="polite"
            data-testid="rectification-inconclusive-notice"
            style={{ marginBottom: '1rem' }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontWeight: 700,
                color: 'var(--astral-gold-ink)',
                fontSize: '0.9375rem',
              }}
            >
              <AlertTriangle size={16} strokeWidth={1.6} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>Chưa đủ dữ liệu tách bạch tuyệt đối</span>
            </div>
            <p style={{ margin: '0.4rem 0 0', fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
              Tỉ lệ vượt trội giữa 2 khung giờ dẫn đầu hiện mới đạt{' '}
              <strong className="mono">{rectification.top1ToTop2Ratio.toFixed(2)}x</strong> (dưới ngưỡng tách bạch 1.50x).
              Hệ thống không kết luận gượng ép — hãy trả lời thêm câu hỏi phân tách hoặc đối chiếu trực tiếp hai lá số ứng viên.
            </p>
          </div>
        )}

        {/* Collapsible Life-Event Anchors Section (up to 3 { year, category } anchors) */}
        <details
          className="vm-manual-shichen-details"
          data-testid="rectification-life-events-details"
          style={{ marginBottom: '1rem' }}
        >
          <summary className="vm-manual-shichen-summary">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <CalendarClock size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>
                Neo 2–3 năm biến cố lớn trong đời (tăng độ chính xác thực chiến lên ~99%)
                {activeLifeEvents.length > 0 ? ` · ${activeLifeEvents.length}/${MAX_LIFE_EVENT_ANCHORS}` : ''}
              </span>
            </span>
            <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
          </summary>

          <div style={{ marginTop: '0.7rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
              Nhập tối đa 3 năm có biến cố rõ rệt để hệ thống đối chiếu Lưu Niên / Đại Hạn giữa 12 lá số ứng viên.
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.5rem',
                alignItems: 'center',
              }}
            >
              <input
                type="number"
                min={1900}
                max={currentYear}
                value={draftEventYear}
                onChange={(e) => setDraftEventYear(e.target.value)}
                aria-label="Năm xảy ra biến cố"
                placeholder="VD: 2022"
                data-testid="life-event-year-input"
                style={{
                  width: '96px',
                  minHeight: '40px',
                  padding: '0.4rem 0.6rem',
                  borderRadius: 'var(--radius-xs)',
                  border: '1px solid var(--border-fine)',
                  background: 'var(--bg-surface)',
                  color: 'var(--ink-deep)',
                  fontSize: '0.875rem',
                }}
              />

              <select
                value={draftEventCategory}
                onChange={(e) => setDraftEventCategory(e.target.value as RectificationLifeEventCategory)}
                aria-label="Nhóm biến cố"
                data-testid="life-event-category-select"
                style={{
                  flex: '1 1 200px',
                  minHeight: '40px',
                  padding: '0.4rem 0.65rem',
                  borderRadius: 'var(--radius-xs)',
                  border: '1px solid var(--border-fine)',
                  background: 'var(--bg-surface)',
                  color: 'var(--ink-deep)',
                  fontSize: '0.875rem',
                }}
              >
                {LIFE_EVENT_CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.labelVi}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="vm-btn vm-btn-sm"
                data-testid="life-event-add-btn"
                disabled={!canAddLifeEvent}
                onClick={handleAddLifeEvent}
                style={{ minHeight: '40px' }}
              >
                <Plus size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>Thêm mốc ({activeLifeEvents.length}/{MAX_LIFE_EVENT_ANCHORS})</span>
              </button>
            </div>

            {activeLifeEvents.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                {activeLifeEvents.map((ev, idx) => (
                  <span
                    key={`${ev.year}-${ev.category}-${idx}`}
                    className="vm-badge"
                    data-testid="life-event-item"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.32rem 0.55rem',
                    }}
                  >
                    <strong className="mono">{ev.year}</strong>
                    <span>· {LIFE_EVENT_CATEGORY_LABELS[ev.category]}</span>
                    <button
                      type="button"
                      aria-label={`Xóa mốc ${ev.year} ${LIFE_EVENT_CATEGORY_LABELS[ev.category]}`}
                      data-testid="life-event-remove-btn"
                      onClick={() => handleRemoveLifeEvent(idx)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--ink-muted)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        padding: '0.1rem',
                      }}
                    >
                      <Trash2 size={13} strokeWidth={1.6} aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </details>

        {/* Blind Head-to-Head A vs B Comparison Cards (zero branch/hour leakage) */}
        {rectification.headToHeadChallenge && (
          <div
            data-testid="rectification-head-to-head"
            style={{
              marginBottom: '1rem',
              padding: '0.9rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-fine)',
              background: 'var(--bg-recessed)',
            }}
          >
            <div style={{ marginBottom: '0.75rem' }}>
              <span className="vm-badge vm-badge-vermilion">Đối chiếu mù A vs B · Chống hiệu ứng Barnum</span>
              <h3 style={{ margin: '0.4rem 0 0.2rem', fontSize: '1.02rem', color: 'var(--ink-deep)' }}>
                {rectification.headToHeadChallenge.promptVi ??
                  'Hai chân dung dưới đây tương ứng 2 khung giờ dẫn đầu. Chân dung nào giống trải nghiệm thật của bạn hơn?'}
              </h3>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '0.75rem',
              }}
            >
              {(() => {
                // ponytail: server sends optionA/optionB while legacy/mock shapes may use profileA/profileB
                const h2h = rectification.headToHeadChallenge as unknown as {
                  optionA?: { strengthsVi?: string | string[]; shadowWeaknessesVi?: string | string[]; lifeContextVi?: string | string[] };
                  optionB?: { strengthsVi?: string | string[]; shadowWeaknessesVi?: string | string[]; lifeContextVi?: string | string[] };
                  profileA?: { strengthsVi?: string | string[]; shadowWeaknessesVi?: string | string[]; lifeContextVi?: string | string[] };
                  profileB?: { strengthsVi?: string | string[]; shadowWeaknessesVi?: string | string[]; lifeContextVi?: string | string[] };
                };
                return (
                  [
                    { key: 'A' as const, title: 'Chân dung A', profile: h2h.optionA ?? h2h.profileA },
                    { key: 'B' as const, title: 'Chân dung B', profile: h2h.optionB ?? h2h.profileB },
                  ] as const
                ).map(({ key, title, profile }) => {
                  if (!profile) return null;
                  const strengths = toBulletList(profile.strengthsVi);
                  const shadows = toBulletList(profile.shadowWeaknessesVi);
                  const lifeContexts = toBulletList(profile.lifeContextVi);

                return (
                  <div
                    key={key}
                    data-testid={`head-to-head-card-${key}`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.55rem',
                      padding: '0.8rem',
                      borderRadius: 'var(--radius-xs)',
                      border: '1px solid var(--border-fine)',
                      background: 'var(--bg-surface)',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--ink-deep)' }}>
                      {title}
                    </div>

                    {strengths.length > 0 && (
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--elem-moc)' }}>
                          Điểm mạnh thật
                        </div>
                        <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.1rem', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                          {strengths.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {shadows.length > 0 && (
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--vermilion-ink)' }}>
                          Điểm gãy chí mạng
                        </div>
                        <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.1rem', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                          {shadows.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {lifeContexts.length > 0 && (
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--astral-gold-ink)' }}>
                          Gia cảnh &amp; Thể chất
                        </div>
                        <ul style={{ margin: '0.25rem 0 0', paddingLeft: '1.1rem', fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                          {lifeContexts.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              });
              })()}
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.5rem',
                marginTop: '0.8rem',
              }}
            >
              <button
                type="button"
                className="vm-btn vm-btn-primary"
                data-testid="head-to-head-choose-A"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setLastHeadToHeadChoice('A');
                  onHeadToHeadChoice?.('A', rectification.headToHeadChallenge?.id);
                }}
              >
                Khớp tôi hơn — Chọn A
              </button>
              <button
                type="button"
                className="vm-btn vm-btn-primary"
                data-testid="head-to-head-choose-B"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setLastHeadToHeadChoice('B');
                  onHeadToHeadChoice?.('B', rectification.headToHeadChallenge?.id);
                }}
              >
                Khớp tôi hơn — Chọn B
              </button>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                data-testid="head-to-head-choose-UNSURE"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setLastHeadToHeadChoice('NEITHER');
                  onHeadToHeadChoice?.('UNSURE', rectification.headToHeadChallenge?.id);
                }}
              >
                Chưa rõ
              </button>
            </div>
          </div>
        )}

        {/* Active Question Block */}
        {rectification.status === 'IN_PROGRESS' && rectification.nextQuestion && (() => {
          const categoryBadge = resolveCategoryBadge(
            rectification.nextQuestion.category,
            rectification.nextQuestion.categoryLabelVi,
          );
          return (
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                marginBottom: '0.45rem',
                flexWrap: 'wrap',
              }}
            >
              <span
                className={categoryBadge.badgeClassName}
                data-testid="rectification-category-badge"
                data-category={rectification.nextQuestion.category}
              >
                {categoryBadge.labelVi}
              </span>
              {showScholarlyXRay && (
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  Mã câu hỏi: {rectification.nextQuestion.id}
                </span>
              )}
            </div>

            <h3 style={{ margin: '0.35rem 0 0.85rem', fontSize: '1.0625rem', lineHeight: 1.5, color: 'var(--ink-deep)' }}>
              {rectification.nextQuestion.promptVi}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {rectification.nextQuestion.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="vm-btn"
                  style={{
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    padding: '0.72rem 0.9rem',
                    fontWeight: 500,
                    background: 'var(--bg-surface)',
                  }}
                  onClick={() => {
                    sacredAudio.playWoodblockTap();
                    onAnswerQuestion(rectification.nextQuestion!.id, opt.id);
                  }}
                >
                  <CircleDot
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    style={{ flexShrink: 0, color: 'var(--vermilion-anchor)' }}
                  />
                  <span>{opt.labelVi}</span>
                </button>
              ))}
            </div>
          </div>
          );
        })()}

        {/* Quick Skip (EXACT_TIME & IN_PROGRESS only) & Reset Action (IN_PROGRESS only) */}
        {rectification.status === 'IN_PROGRESS' &&
          (effectiveMode === 'EXACT_TIME' || rectification.answeredHistory.length > 0) && (
            <div
              style={{
                marginTop: '0.9rem',
                paddingTop: '0.8rem',
                borderTop: '1px dashed var(--border-fine)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              {effectiveMode === 'EXACT_TIME' && (
                <button type="button" className="vm-btn vm-btn-sm min-h-[44px]" onClick={onConfirmHospitalHour}>
                  Bỏ qua, tôi đã chắc chắn giờ sinh (Giờ {BRANCHES_VI[birthInputBranch]})
                </button>
              )}

              {rectification.answeredHistory.length > 0 && (
                <button type="button" className="vm-btn vm-btn-sm min-h-[44px]" onClick={onResetRectification}>
                  <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Đặt lại câu trả lời ({rectification.answeredHistory.length})</span>
                </button>
              )}
            </div>
          )}

        {/* Answered History Log */}
        {rectification.answeredHistory.length > 0 && (
          <div style={{ marginTop: '0.85rem', fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
            <strong>Các câu bạn đã trả lời:</strong>
            <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.15rem' }}>
              {rectification.answeredHistory.map((h) => (
                <li key={h.questionId} style={{ marginBottom: '0.25rem' }}>
                  <span>{h.promptVi}</span>
                  <ArrowRight
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    style={{ display: 'inline', verticalAlign: 'text-bottom', marginInline: '0.3rem' }}
                  />
                  <strong style={{ color: 'var(--ink-deep)' }}>{h.answerLabelVi}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Expandable Evidence Trace */}
        {evidenceTrace.length > 0 && (
          <details
            className="vm-manual-shichen-details"
            data-testid="rectification-evidence-trace"
            style={{ marginTop: '0.85rem' }}
          >
            <summary className="vm-manual-shichen-summary">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <FileSearch size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Giải trình đối chứng từng câu hỏi ({evidenceTrace.length})</span>
              </span>
              <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
            </summary>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.6rem' }}>
              {evidenceTrace.map((entry, idx) => (
                <div
                  key={`${entry.questionId}-${idx}`}
                  style={{
                    padding: '0.65rem 0.75rem',
                    borderRadius: 'var(--radius-xs)',
                    border: '1px solid var(--border-fine)',
                    background: 'var(--bg-surface)',
                    fontSize: '0.84rem',
                    lineHeight: 1.55,
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                    <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                      #{idx + 1} · {entry.questionId}
                    </span>
                    <strong style={{ color: 'var(--ink-deep)' }}>{entry.answerLabelVi}</strong>
                  </div>
                  <p style={{ margin: '0 0 0.4rem', color: 'var(--ink-secondary)' }}>
                    {entry.reasonVi}
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', fontSize: '0.75rem' }}>
                    {entry.favoredBranches.length > 0 && (
                      <span className="vm-badge" style={{ background: 'var(--elem-moc-bg)', color: 'var(--elem-moc)' }}>
                        Tăng điểm: {entry.favoredBranches.join(', ')}
                      </span>
                    )}
                    {entry.disfavoredBranches.length > 0 && (
                      <span className="vm-badge" style={{ background: 'var(--vermilion-soft)', color: 'var(--vermilion-ink)' }}>
                        Giảm điểm: {entry.disfavoredBranches.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </details>
        )}
        {/* Anonymous Real-World Rectification Calibration (when >= 1 question answered) */}
        {rectification.answeredHistory.length >= 1 && (
          <div
            data-testid="rectification-calibration-box"
            style={{
              marginTop: '0.9rem',
              padding: '0.75rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px dashed var(--border-strong)',
              background: 'var(--bg-recessed)',
              fontSize: '0.84rem',
            }}
          >
            <div style={{ fontWeight: 600, color: 'var(--ink-deep)', marginBottom: '0.35rem' }}>
              Bạn đã biết giờ sinh thật? Giúp hiệu chuẩn thuật toán (100% ẩn danh)
            </div>
            {calState === 'sent' ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  color: 'var(--elem-moc)',
                  fontWeight: 600,
                }}
              >
                <Check size={15} aria-hidden="true" />
                <span>Đã ghi nhận ẩn danh — cảm ơn bạn đã giúp tăng độ chính xác cho cộng đồng!</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="vm-btn vm-btn-sm min-h-[38px]"
                  disabled={calState === 'submitting'}
                  onClick={() => void handleSubmitCalibration(rectification.topBranchIndex)}
                >
                  Đúng giờ của tôi (Giờ {BRANCHES_VI[rectification.topBranchIndex]})
                </button>
                <span style={{ color: 'var(--ink-muted)' }}>hoặc</span>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>Giờ thật là:</span>
                  <select
                    aria-label="Chọn giờ sinh thật để hiệu chuẩn ẩn danh"
                    value={calSelectedBranch}
                    onChange={(e) => {
                      setCalBranchTouched(true);
                      setCalSelectedBranch(Number(e.target.value));
                    }}
                    className="vm-input"
                    style={{ padding: '0.25rem 0.5rem', minHeight: '36px', width: 'auto' }}
                  >
                    {BRANCHES_VI.map((b, idx) => (
                      <option key={b} value={idx}>
                        Giờ {b} ({SHICHEN_TIME_RANGES[idx] ?? ''})
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="vm-btn vm-btn-sm min-h-[38px]"
                  disabled={calState === 'submitting'}
                  onClick={() => void handleSubmitCalibration(calSelectedBranch)}
                >
                  {calState === 'submitting' ? 'Đang gửi...' : 'Gửi ẩn danh'}
                </button>
                {calState === 'error' && (
                  <span style={{ color: 'var(--vermilion-ink)', fontSize: '0.78rem' }}>
                    Chưa gửi được, bạn có thể thử lại sau.
                  </span>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Secondary Card: Live Convergence Meter & Manual Override Disclosure */}
      <section className="vm-card" aria-labelledby="step2-bayes-heading">
        <div className="vm-card-header">
          <div>
            <span className="vm-section-index">Hội tụ 12 Đèn Dầu Sinh Thần</span>
            <h2 id="step2-bayes-heading" className="vm-section-title" style={{ marginTop: '0.2rem' }} aria-live="polite">
              Khả năng đúng cao nhất:{' '}
              <span className="mono" style={{ color: 'var(--vermilion-ink)' }}>
                {rectification.topProbabilityPct.toFixed(1)}%
              </span>
            </h2>
            <p className="vm-subtitle">
              Hệ thống tự chốt khi một khung giờ đạt &ge; 80.0% và vượt trội so với các khung giờ khác.
            </p>
          </div>
          {showScholarlyXRay && (
            isSealLocked ? (
              <m.div
                className="vm-seal-stamp"
                initial={shouldReduceMotion ? false : { scale: 1.08, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <Stamp size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>ĐÃ RÕ {entropyReductionPct.toFixed(0)}%</span>
              </m.div>
            ) : (
              <span className="vm-badge vm-badge-vermilion">
                <Scale size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>ĐÃ RÕ {entropyReductionPct.toFixed(0)}%</span>
              </span>
            )
          )}
        </div>

        {/* Blind Progress Mode: Show Top 4 Masked Lamps + Collapsible Manual Shichen Override */}
        {isBlindInProgress ? (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {topBlindCandidates.map((cand) => (
                <div
                  key={cand.branchIndex}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '76px minmax(40px, 1fr) 52px',
                    alignItems: 'center',
                    gap: '0.5rem',
                    minWidth: 0,
                    fontSize: '0.875rem',
                    padding: '0.28rem 0.45rem',
                    borderRadius: 'var(--radius-xs)',
                    background: cand.isTop ? 'var(--vermilion-soft)' : 'transparent',
                  }}
                >
                  <span className="mono" style={{ fontSize: '0.75rem', fontWeight: cand.isTop ? 700 : 500 }}>
                    Khắc {ROMAN_TWELVE[cand.branchIndex]}
                  </span>
                  <div
                    style={{
                      height: '8px',
                      background: 'var(--bg-recessed)',
                      borderRadius: 'var(--radius-xs)',
                      overflow: 'hidden',
                    }}
                  >
                    <m.div
                      style={{
                        width: '100%',
                        height: '100%',
                        transformOrigin: 'left center',
                        background: cand.isTop ? 'var(--vermilion-anchor)' : 'var(--ink-muted)',
                      }}
                      initial={false}
                      animate={{ scaleX: Math.max(0.02, Math.min(1, cand.probPct / 100)) }}
                      transition={{ duration: shouldReduceMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                  <span className="mono" style={{ fontSize: '0.75rem', textAlign: 'right', fontWeight: cand.isTop ? 700 : 500 }}>
                    {cand.probPct.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>

            <details className="vm-manual-shichen-details">
              <summary className="vm-manual-shichen-summary">
                <span>Tôi đã biết giờ sinh — chọn thủ công</span>
                <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" />
              </summary>
              {renderFullPosteriorRows()}
            </details>
          </>
        ) : (
          renderFullPosteriorRows()
        )}
      </section>
    </div>
  );
}
