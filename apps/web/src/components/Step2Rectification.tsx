import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import type { RectificationAnswerInput } from '../lib/apiClient';
import { sacredAudio } from '../lib/sacredAudio';
import type {
  BirthTimeCertaintyMode,
  BirthTimeMode,
  RectificationHeadToHeadChoice,
  RectificationLifeEventAnchor,
  WebRectificationViewModel,
} from '../types/viewModels';
import { NarrativeMode } from './rectification/NarrativeMode';
import { getQuestionCopy } from './rectification/questionCopy';
import { Refinement } from './rectification/Refinement';
import { Result, hasSuggestion } from './rectification/Result';
import './rectification/wizard.css';

export interface RectificationEvidenceTraceEntry {
  questionId: string;
  answerLabelVi: string;
  favoredBranches: string[];
  disfavoredBranches: string[];
  reasonVi: string;
}

export interface ExtendedRectificationViewModel extends WebRectificationViewModel {
  timeMode?: BirthTimeMode;
  isInconclusive?: boolean;
  evidenceTrace?: RectificationEvidenceTraceEntry[];
  headToHeadChoice?: RectificationHeadToHeadChoice | null;
}

export interface Step2RectificationProps {
  onReadGeneral?: () => void;
  onBack?: () => void;
  busy?: boolean;
  consecutiveSkips?: number;
  rectification: ExtendedRectificationViewModel;
  userAge: number;
  birthDate?: string;
  gender?: 'male' | 'female';
  location?: string;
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
  onSkipQuestion?: (questionId: string) => void;
  onConfirmHospitalHour: () => void;
  onManualLockBranch: (branchIndex: number, origin?: 'manual' | 'estimated') => void;
  onSelectAndOpenBranch?: (branchIndex: number) => void;
  onResetRectification: () => void;
  onProceedStep3: () => void;
}

type Stage = 'questions' | 'refinement' | 'result';
type RectificationInputMode = 'questions' | 'narrative';

export function Step2Rectification(props: Step2RectificationProps) {
  const { rectification: vm, busy, onBack, rectAnswers, onReadGeneral, onProceedStep3 } = props;
  const count = vm.askedCount;
  const mode = props.hourCertaintyMode ?? vm.hourCertaintyMode ?? 'UNKNOWN';
  const skips = props.consecutiveSkips ?? 0;
  const stoppedForSkips = skips >= 3;
  const limit = Math.min(vm.maxQuestions, mode === 'UNKNOWN' ? 6 : 5);
  const [inputMode, setInputMode] = useState<RectificationInputMode>('questions');
  const [stage, setStage] = useState<Stage>('questions');
  const [round, setRound] = useState(count > 3 ? 5 : 3);
  const [events, setEvents] = useState(props.lifeEvents ?? vm.lifeEvents ?? []);
  const verified = vm.status === 'HOSPITAL_VERIFIED';
  const finished = stoppedForSkips || stage === 'result' || !!vm.headToHeadChoice || verified || vm.status === 'LOCKED';
  const refining = !finished && stage === 'refinement';
  const canAsk = vm.status === 'IN_PROGRESS' && count < limit && vm.nextQuestion;
  const checkpoint = count === 3 || count === 5;
  const question = !finished && !refining && canAsk && (!checkpoint || count < round)
    ? getQuestionCopy(canAsk) : null;
  const activeEvents = props.lifeEvents ?? events;
  const allowPortrait = (mode !== 'UNKNOWN' || !props.onSkipQuestion) && activeEvents.length === 0;
  const canRefine = props.onLifeEventsChange || (allowPortrait && props.onHeadToHeadChoice && vm.headToHeadChallenge);
  const reveal = finished || (!refining && !canAsk && (Boolean(props.onSkipQuestion) || !canRefine));
  const showGeneralFirst = reveal && !verified && (mode === 'UNKNOWN' || !hasSuggestion(vm));
  const canUndo = Boolean(onBack && ((rectAnswers ?? vm.answeredHistory).length > 0 || skips > 0));
  const heading = useRef<HTMLHeadingElement>(null);
  const phase = reveal ? 'result' : refining ? 'refinement' : question?.id ?? 'checkpoint';
  useEffect(() => {
    heading.current?.focus();
  }, [phase, count]);

  function reset() {
    setRound(3);
    setStage('questions');
    setEvents([]);
    props.onResetRectification();
  }

  function back() {
    if (refining) {
      setStage('questions');
      return;
    }
    if (question && checkpoint) {
      setRound(count);
      return;
    }
    if (count <= 3) setRound(3);
    onBack?.();
  }

  const hasValidBirthContext = Boolean(props.birthDate && props.gender);
  const resolvedBirthDate = props.birthDate ?? '';
  const resolvedGender = props.gender ?? 'male';
  const resolvedLocation = props.location;

  return (
    <section className="vm-card vm-hour-guide" aria-labelledby="step2-question-heading">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="vm-section-index">Tìm giờ sinh</span>
          {inputMode === 'questions' && (
            <span className="text-sm text-[var(--ink-secondary)]" role="status">
              {busy ? 'Đang đối chiếu…' : reveal ? 'Đã xong' : refining ? 'Tùy chọn'
                : question ? `Câu ${count + 1} / ${Math.min(limit, Math.max(round, count + 1))}`
                  : `Đã trả lời ${count} câu`}
            </span>
          )}
        </div>
        {!verified && (
          <div className="mt-3">
            <div className="vm-rect-mode-tabs" role="tablist" aria-label="Chế độ tìm giờ sinh">
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'questions'}
                className="vm-rect-mode-tab"
                data-testid="rect-mode-tab-questions"
                onClick={() => setInputMode('questions')}
              >
                Hỏi nhanh từng câu
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={inputMode === 'narrative'}
                className="vm-rect-mode-tab"
                data-testid="rect-mode-tab-narrative"
                onClick={() => setInputMode('narrative')}
              >
                Kể chuyện cuộc đời
              </button>
            </div>
          </div>
        )}
        <h2 id="step2-question-heading" tabIndex={-1} ref={heading}>
          {inputMode === 'narrative'
            ? 'Đối chiếu giờ sinh qua câu chuyện cuộc đời'
            : reveal ? verified ? 'Giờ sinh bạn đã xác nhận'
              : stoppedForSkips || !hasSuggestion(vm) ? 'Chưa đủ căn cứ để chọn giờ sinh'
                : mode === 'UNKNOWN' ? 'Kết quả đối chiếu giờ sinh' : 'Khung giờ phù hợp hơn'
              : refining ? 'Đối chiếu thêm'
                : question?.promptVi ?? (canAsk ? 'Bạn muốn dừng ở đây hay trả lời thêm?' : 'Bạn đã trả lời xong')}
        </h2>
      </header>

      {inputMode === 'narrative' ? (
        <NarrativeMode
          birthDate={resolvedBirthDate}
          gender={resolvedGender}
          location={resolvedLocation}
          hasValidBirthContext={hasValidBirthContext}
          busy={busy}
          onLockBranch={(branchIndex) => props.onManualLockBranch(branchIndex, 'estimated')}
        />
      ) : (
        <fieldset disabled={busy} aria-busy={busy} className="grid min-w-0 gap-3">
        {question ? (
          <>
            {count === 0 && props.onLifeEventsChange && props.onSkipQuestion && (
              <button type="button" className="vm-btn" onClick={() => setStage('refinement')}>
                Thêm mốc nhớ rõ
              </button>
            )}
            <p>Chọn điều gần với trải nghiệm của bạn nhất.</p>
            {question.options.map((option) => (
              <button type="button" disabled={busy} key={option.id} className="vm-btn vm-hour-option"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  props.onAnswerQuestion(question.id, option.id);
                }}>
                <span>{option.labelVi}</span>
                <ChevronRight size={18} aria-hidden="true" className="shrink-0" />
              </button>
            ))}
            {props.onSkipQuestion && (
              <button type="button" className="vm-btn" onClick={() => props.onSkipQuestion?.(question.id)}>
                Không nhớ / Bỏ qua
              </button>
            )}
            {skips > 0 && <span className="text-sm text-[var(--ink-secondary)]">Đã bỏ qua liên tiếp {skips}/3 câu.</span>}
          </>
        ) : stoppedForSkips ? (
          <>
            <p data-testid="rectification-inconclusive-notice">Bạn đã bỏ qua ba câu liên tiếp. Bạn có thể tiếp tục với những thông tin đã biết.</p>
            <button type="button" className="vm-btn vm-btn-primary" onClick={onReadGeneral ?? onProceedStep3}>
              {mode === 'UNKNOWN' ? 'Đọc theo ngày sinh' : 'Đọc phần chung'}
            </button>
          </>
        ) : reveal ? (
          <Result {...props} lifeEvents={activeEvents} />
        ) : refining ? (
          <Refinement {...props} lifeEvents={activeEvents}
            onHeadToHeadChoice={allowPortrait ? props.onHeadToHeadChoice : undefined}
            onLifeEventsChange={props.onLifeEventsChange && ((next) => {
              setEvents(next);
              props.onLifeEventsChange?.(next);
            })}
            onFinish={() => setStage('result')} />
        ) : (
          <>
            <p>Bạn có thể xem kết quả mà chưa cần chọn giờ sinh.</p>
            <button type="button" className="vm-btn vm-btn-primary" onClick={() => setStage('result')}>
              Xem kết quả
            </button>
            {canAsk && (
              <button type="button" className="vm-btn" onClick={() => setRound(count === 3 ? 5 : 6)}>
                {count === 3 ? 'Trả lời thêm' : 'Trả lời câu thứ 6'}
              </button>
            )}
            {canRefine && (
              <button type="button" className="vm-btn" onClick={() => setStage('refinement')}>
                Đối chiếu thêm
              </button>
            )}
          </>
        )}
      </fieldset>
      )}

      {inputMode === 'questions' && (
      <footer className="flex flex-wrap items-center gap-2">
        {((!reveal && (canUndo || refining || (question && checkpoint))) || (stoppedForSkips && Boolean(onBack))) && (
          <button type="button" disabled={busy} className="vm-btn" onClick={back}>
            <ArrowLeft size={16} aria-hidden="true" /> Quay lại
          </button>
        )}
        {!showGeneralFirst && !stoppedForSkips && (
          <button type="button" className={skips > 0 ? 'vm-btn vm-btn-primary' : 'vm-btn'} onClick={onReadGeneral ?? onProceedStep3}>
            Đọc phần chung
          </button>
        )}
        {mode === 'EXACT_TIME' && !verified && (
          <button type="button" disabled={busy} className="vm-btn" onClick={props.onConfirmHospitalHour}>
            Xác nhận giờ sinh đã nhập
          </button>
        )}
        {reveal && !finished && props.onSkipQuestion && props.onLifeEventsChange && (
          <button type="button" className="vm-btn" disabled={busy} onClick={() => setStage('refinement')}>Thêm mốc nhớ rõ</button>
        )}
        {reveal && (
          <button type="button" className="vm-btn" disabled={busy} onClick={reset}>Làm lại</button>
        )}
      </footer>
      )}
    </section>
  );
}
