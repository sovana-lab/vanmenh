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
  const requestSeqRef = useRef<number>(0);
  const latestEvidenceRef = useRef<{ key: string; evidence: Evidence } | null>(null);
  const current = session?.key === key ? session : null;
  const evidence = current?.evidence ?? emptyEvidence;
  const rectification = current?.result ?? null;
  const keyRef = useRef(key);
  keyRef.current = key;
  const resetFromKeyRef = useRef<string | null>(null);
  const retryOnKeyChangeRef = useRef(false);

  const getLatestEvidence = useCallback((): Evidence => {
    return latestEvidenceRef.current?.key === key ? latestEvidenceRef.current.evidence : evidence;
  }, [key, evidence]);

  const clearRectificationState = useCallback(() => {
    requestSeqRef.current += 1;
    controller.current?.abort();
    controller.current = null;
    latestEvidenceRef.current = { key: keyRef.current, evidence: emptyEvidence };
    resetFromKeyRef.current = null;
    retryOnKeyChangeRef.current = false;
    setSession(null);
  }, []);

  const run = useCallback(async (next: Evidence) => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    const reqSeq = ++requestSeqRef.current;
    latestEvidenceRef.current = { key, evidence: next };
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
      if (ctrl.signal.aborted || requestSeqRef.current !== reqSeq) return;
      setSession({
        key, evidence: next, pending: false, error: null,
        result: next.choice ? { ...result, headToHeadChoice: next.choice, headToHeadChallenge: null } : result,
      });
    } catch (err) {
      if (ctrl.signal.aborted || requestSeqRef.current !== reqSeq) return;
      setSession({
        key, evidence: next, pending: false, result: null,
        error: err instanceof Error ? err.message : 'Không thể cập nhật câu trả lời.',
      });
    } finally {
      if (controller.current === ctrl) controller.current = null;
    }
  }, [key, profile]);

  const runRef = useRef(run);
  runRef.current = run;

  useEffect(() => {
    setSession(prev => prev?.key === key ? prev : null);
    if (latestEvidenceRef.current?.key !== key) {
      latestEvidenceRef.current = null;
    }
    const shouldReinit = retryOnKeyChangeRef.current && resetFromKeyRef.current !== key;
    retryOnKeyChangeRef.current = false;
    resetFromKeyRef.current = null;
    let retryTimer: number | undefined;
    if (shouldReinit) {
      retryTimer = window.setTimeout(() => void runRef.current(emptyEvidence), 0);
    }
    return () => {
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      requestSeqRef.current += 1;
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
    const base = getLatestEvidence();
    const index = base.answers.findIndex(answer => answer.questionId === questionId);
    const prefix = index === -1 ? base.answers : base.answers.slice(0, index);
    return run({ ...base, consecutiveSkips: 0, choice: undefined, answers: [...prefix, { questionId, optionId }] });
  }

  function handleSelectAndOpenRectificationBranch(branch: number, origin: 'manual' | 'estimated' = 'manual') {
    if (!Number.isInteger(branch) || branch < 0 || branch > 11) return;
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
    if (profile.lockedShichenBranch !== null || profile.hospitalVerifiedHour) {
      resetFromKeyRef.current = key;
    }
    setProfile(prev => ({ ...prev, lockedShichenBranch: null, hospitalVerifiedHour: false, hourOrigin: undefined }));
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
      const base = getLatestEvidence();
      if (current?.pending || base.consecutiveSkips >= 3 || rectification?.nextQuestion?.id !== questionId ||
        base.skippedQuestionIds.includes(questionId)) return;
      const nextEvidence: Evidence = {
        ...base, choice: undefined, consecutiveSkips: base.consecutiveSkips + 1,
        skippedQuestionIds: [...base.skippedQuestionIds, questionId],
      };
      if (nextEvidence.consecutiveSkips >= 3) {
        requestSeqRef.current += 1;
        controller.current?.abort();
        controller.current = null;
        latestEvidenceRef.current = { key, evidence: nextEvidence };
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
    retryRectification: () => {
      if (resetFromKeyRef.current === key) {
        retryOnKeyChangeRef.current = true;
      }
      return run(getLatestEvidence());
    },
    handleBackRectification: () => {
      const base = getLatestEvidence();
      if (base.consecutiveSkips > 0) {
        const trimCount = Math.min(base.skippedQuestionIds.length, base.consecutiveSkips);
        return run({
          ...base,
          consecutiveSkips: 0,
          choice: undefined,
          skippedQuestionIds: base.skippedQuestionIds.slice(0, base.skippedQuestionIds.length - trimCount),
        });
      }
      const nextAnswers = base.answers.slice(0, -1);
      return run({
        ...base,
        consecutiveSkips: 0,
        choice: undefined,
        answers: nextAnswers,
        skippedQuestionIds: nextAnswers.length === 0 ? [] : base.skippedQuestionIds.slice(0, -1),
      });
    },
    handleLifeEventsChange: (events: RectificationLifeEventAnchor[]) => {
      const base = getLatestEvidence();
      return run({ ...base, consecutiveSkips: 0, choice: undefined, events: events.slice(0, 3) });
    },
    handleHeadToHeadChoice: (choice: RectificationHeadToHeadChoice) => run({ ...getLatestEvidence(), choice }),
  };
}
