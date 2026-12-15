import { useCallback, useEffect, useRef, useState } from 'react';
import { initRectification, stepRectification, toBirthInputPayload, type RectificationAnswerInput } from '../lib/apiClient';
import { hasExactClock, hasResolvedHour, type BirthProfileState } from '../lib/urlState';
import type {
  RectificationHeadToHeadChoice,
  RectificationLifeEventAnchor,
  WebRectificationViewModel,
} from '../types/viewModels';

export type RectStatusOverride = WebRectificationViewModel['status'] | null;

interface Evidence {
  answers: RectificationAnswerInput[];
  skippedQuestionIds: string[];
  consecutiveSkips: number;
  events: RectificationLifeEventAnchor[];
  choice?: RectificationHeadToHeadChoice;
}

interface Session {
  key: string;
  evidence: Evidence;
  result: WebRectificationViewModel | null;
  error: string | null;
  pending: boolean;
}

interface Params {
  profile: BirthProfileState;
  setProfile: React.Dispatch<React.SetStateAction<BirthProfileState>>;
  active: boolean;
  onRead: () => void;
}

const emptyEvidence: Evidence = { answers: [], skippedQuestionIds: [], consecutiveSkips: 0, events: [] };

export function useEastRectification({ profile, setProfile, active, onRead }: Params) {
  // The server chooses age cohorts from today's date, not the forecast year.
  const key = JSON.stringify({ ...toBirthInputPayload(profile), targetYear: undefined });
  const [session, setSession] = useState<Session | null>(null);
  const controller = useRef<AbortController | null>(null);
  const current = session?.key === key ? session : null;
  const evidence = current?.evidence ?? emptyEvidence;
  const rectification = current?.result ?? null;

  const clearRectificationState = useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setSession(null);
  }, []);

  const run = useCallback(async (next: Evidence) => {
    if (controller.current) return;
    const ctrl = new AbortController();
    controller.current = ctrl;
    const input = toBirthInputPayload(profile);
    setSession(prev => ({
      key, evidence: next, result: prev?.key === key ? prev.result : null, pending: true, error: null,
    }));
    try {
      const result = next.answers.length || next.choice || next.skippedQuestionIds.length
        ? await stepRectification(input, next.answers, ctrl.signal, {
            lifeEvents: next.events, skippedQuestionIds: next.skippedQuestionIds,
            ...(next.choice ? { headToHeadChoice: next.choice } : {}),
          })
        : await initRectification(input, ctrl.signal, next.events);
      if (ctrl.signal.aborted) return;
      setSession({
        key, evidence: next, pending: false, error: null,
        result: next.choice ? { ...result, headToHeadChoice: next.choice, headToHeadChallenge: null } : result,
      });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setSession({
        key, evidence: next, pending: false, result: null,
        error: err instanceof Error ? err.message : 'Không thể cập nhật câu trả lời.',
      });
    } finally {
      if (controller.current === ctrl) controller.current = null;
    }
  }, [key, profile]);

  useEffect(() => {
    setSession(prev => prev?.key === key ? prev : null);
    return () => {
      controller.current?.abort();
      controller.current = null;
    };
  }, [key]);

  useEffect(() => {
    if (!active || current) return;
    // Cancel the first development StrictMode mount before sending any data.
    const timer = window.setTimeout(() => void run(emptyEvidence), 0);
    return () => window.clearTimeout(timer);
  }, [active, current, run]);

  function handleAnswerRectQuestion(questionId: string, optionId: string) {
    const index = evidence.answers.findIndex(answer => answer.questionId === questionId);
    const prefix = index === -1 ? evidence.answers : evidence.answers.slice(0, index);
    return run({ ...evidence, consecutiveSkips: 0, choice: undefined, answers: [...prefix, { questionId, optionId }] });
  }

  function handleSelectAndOpenRectificationBranch(branch: number, origin: 'manual' | 'estimated' = 'manual') {
    if (current?.pending || !Number.isInteger(branch) || branch < 0 || branch > 11) return;
    setProfile(prev => ({
      ...prev, lockedShichenBranch: branch, hospitalVerifiedHour: false,
      hourOrigin: origin,
    }));
    clearRectificationState();
    onRead();
  }

  function handleConfirmHospitalHour() {
    if (!hasExactClock(profile) || profile.hourOrigin === 'estimated') return;
    setProfile(prev => ({ ...prev, hospitalVerifiedHour: false, lockedShichenBranch: null, hourOrigin: 'entered' }));
    clearRectificationState();
    onRead();
  }

  function handleResetRectification() {
    clearRectificationState();
    setProfile(prev => ({ ...prev, lockedShichenBranch: null, hospitalVerifiedHour: false }));
  }

  // A proposed hour only becomes a chart input when the reader accepts it.
  const effectiveRectStatus: RectStatusOverride = !hasResolvedHour(profile) ? 'INVARIANT_INTERSECTION'
    : profile.lockedShichenBranch !== null ? 'LOCKED'
    : profile.hospitalVerifiedHour ? 'HOSPITAL_VERIFIED' : null;

  return {
    rectification, rectAnswers: evidence.answers, rectLifeEvents: evidence.events,
    consecutiveSkips: evidence.consecutiveSkips,
    rectBusy: Boolean(current?.pending), rectError: current?.error ?? null, effectiveRectStatus,
    clearRectificationState, handleAnswerRectQuestion, handleConfirmHospitalHour,
    handleSelectAndOpenRectificationBranch, handleResetRectification,
    handleSkipRectQuestion: (questionId: string) => {
      if (current?.pending || evidence.consecutiveSkips >= 3 || rectification?.nextQuestion?.id !== questionId ||
        evidence.skippedQuestionIds.includes(questionId)) return;
      const nextEvidence: Evidence = {
        ...evidence, choice: undefined, consecutiveSkips: evidence.consecutiveSkips + 1,
        skippedQuestionIds: [...evidence.skippedQuestionIds, questionId],
      };
      if (nextEvidence.consecutiveSkips >= 3) {
        controller.current?.abort();
        controller.current = null;
        setSession(prev => ({
          key,
          evidence: nextEvidence,
          result: prev?.key === key ? prev.result : rectification,
          pending: false,
          error: null,
        }));
        return;
      }
      return run(nextEvidence);
    },
    retryRectification: () => run(evidence),
    handleBackRectification: () =>
      run({ ...evidence, consecutiveSkips: 0, choice: undefined, answers: evidence.answers.slice(0, -1) }),
    handleLifeEventsChange: (events: RectificationLifeEventAnchor[]) =>
      run({ ...evidence, consecutiveSkips: 0, choice: undefined, events: events.slice(0, 3) }),
    handleHeadToHeadChoice: (choice: RectificationHeadToHeadChoice) => run({ ...evidence, choice }),
  };
}
