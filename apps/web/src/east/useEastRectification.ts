import { useCallback, useEffect, useRef, useState } from 'react';
import {
  initRectification,
  stepRectification,
  toBirthInputPayload,
  type RectificationAnswerInput,
} from '../lib/apiClient';
import type {
  BirthProfileState,
  OverviewSubView,
  PrimaryTabId,
  ToolSubTabId,
} from '../lib/urlState';
import type {
  RectificationHeadToHeadChoice,
  RectificationLifeEventAnchor,
  WebRectificationViewModel,
} from '../types/viewModels';
import type { InspectorTabId } from '../components/studio/LiveReadingInspector';

export type RectStatusOverride =
  | 'IN_PROGRESS'
  | 'LOCKED'
  | 'INVARIANT_INTERSECTION'
  | 'HOSPITAL_VERIFIED'
  | null;

export interface UseEastRectificationParams {
  profile: BirthProfileState;
  setProfile: React.Dispatch<React.SetStateAction<BirthProfileState>>;
  hasCast: boolean;
  primaryTab: PrimaryTabId;
  toolSubTab: ToolSubTabId;
  setPrimaryTab: React.Dispatch<React.SetStateAction<PrimaryTabId>>;
  setOverviewSubView: React.Dispatch<React.SetStateAction<OverviewSubView>>;
  setInspectorTab: React.Dispatch<React.SetStateAction<InspectorTabId>>;
}

export function useEastRectification({
  profile,
  setProfile,
  hasCast,
  primaryTab,
  toolSubTab,
  setPrimaryTab,
  setOverviewSubView,
  setInspectorTab,
}: UseEastRectificationParams) {
  const [rectification, setRectification] = useState<WebRectificationViewModel | null>(null);
  const [rectAnswers, setRectAnswers] = useState<RectificationAnswerInput[]>([]);
  const [rectLifeEvents, setRectLifeEvents] = useState<RectificationLifeEventAnchor[]>([]);
  const [rectStatusOverride, setRectStatusOverride] = useState<RectStatusOverride>(null);
  const [rectError, setRectError] = useState<string | null>(null);

  const effectiveRectStatus =
    rectStatusOverride ?? (rectification ? rectification.status : null);

  const clearRectificationState = useCallback(() => {
    setRectAnswers([]);
    setRectStatusOverride(null);
    setRectification(null);
  }, []);

  const startRectificationSession = useCallback(
    async (
      targetProfile: BirthProfileState,
      lifeEventsOverride?: readonly RectificationLifeEventAnchor[],
    ) => {
      setRectError(null);
      try {
        const res = await initRectification(
          toBirthInputPayload(targetProfile),
          undefined,
          lifeEventsOverride ?? rectLifeEvents,
        );
        setRectification(res);
        setRectAnswers([]);
        setRectStatusOverride(null);
      } catch (err) {
        setRectError(
          err instanceof Error ? err.message : 'Không thể khởi tạo phiên Khảo giờ sinh.',
        );
      }
    },
    [rectLifeEvents],
  );

  // Auto-init rectification session when landing directly on #step=2 / realm=khao-gio
  const didAutoInitRectRef = useRef(false);
  useEffect(() => {
    if (
      !didAutoInitRectRef.current &&
      hasCast &&
      primaryTab === 'cong-cu' &&
      toolSubTab === 'khao-gio' &&
      !rectification
    ) {
      didAutoInitRectRef.current = true;
      void startRectificationSession(profile);
    }
  }, [hasCast, primaryTab, toolSubTab, rectification, profile, startRectificationSession]);

  const handleAnswerRectQuestion = useCallback(
    async (questionId: string, optionId: string) => {
      const nextAnswers = [
        ...rectAnswers.filter((a) => a.questionId !== questionId),
        { questionId, optionId },
      ];
      setRectAnswers(nextAnswers);
      setRectError(null);
      try {
        const res = await stepRectification(toBirthInputPayload(profile), nextAnswers, undefined, {
          lifeEvents: rectLifeEvents,
        });
        setRectification(res);
        if (res.status === 'LOCKED') {
          setProfile((prev) => ({
            ...prev,
            lockedShichenBranch: res.topBranchIndex,
          }));
          setRectStatusOverride('LOCKED');
        }
      } catch (err) {
        setRectError(err instanceof Error ? err.message : 'Không thể cập nhật câu trả lời.');
      }
    },
    [profile, rectAnswers, rectLifeEvents, setProfile],
  );

  const handleLifeEventsChange = useCallback(
    async (nextLifeEvents: RectificationLifeEventAnchor[]) => {
      setRectLifeEvents(nextLifeEvents);
      setRectError(null);
      try {
        const res =
          rectAnswers.length > 0
            ? await stepRectification(toBirthInputPayload(profile), rectAnswers, undefined, {
                lifeEvents: nextLifeEvents,
              })
            : await initRectification(toBirthInputPayload(profile), undefined, nextLifeEvents);
        setRectification(res);
        if (res.status === 'LOCKED') {
          setProfile((prev) => ({
            ...prev,
            lockedShichenBranch: res.topBranchIndex,
          }));
          setRectStatusOverride('LOCKED');
        }
      } catch (err) {
        setRectError(
          err instanceof Error ? err.message : 'Không thể cập nhật mốc biến cố cuộc đời.',
        );
      }
    },
    [profile, rectAnswers, setProfile],
  );

  const handleHeadToHeadChoice = useCallback(
    async (choice: RectificationHeadToHeadChoice) => {
      setRectError(null);
      try {
        const res = await stepRectification(toBirthInputPayload(profile), rectAnswers, undefined, {
          lifeEvents: rectLifeEvents,
          headToHeadChoice: choice,
        });
        setRectification(res);
        if (res.status === 'LOCKED') {
          setProfile((prev) => ({
            ...prev,
            lockedShichenBranch: res.topBranchIndex,
          }));
          setRectStatusOverride('LOCKED');
        }
      } catch (err) {
        setRectError(
          err instanceof Error ? err.message : 'Không thể cập nhật lựa chọn đối chiếu A/B.',
        );
      }
    },
    [profile, rectAnswers, rectLifeEvents, setProfile],
  );

  const handleConfirmHospitalHour = useCallback(() => {
    setProfile((prev) => ({ ...prev, hospitalVerifiedHour: true }));
    setRectStatusOverride('HOSPITAL_VERIFIED');
    setPrimaryTab('la-so');
    setOverviewSubView('bat-mach');
    setInspectorTab('tong-quan');
  }, [setInspectorTab, setOverviewSubView, setPrimaryTab, setProfile]);

  const handleSelectAndOpenRectificationBranch = useCallback(
    (branchIndex: number) => {
      setProfile((prev) => ({ ...prev, lockedShichenBranch: branchIndex }));
      setRectStatusOverride('LOCKED');
      setPrimaryTab('la-so');
      setOverviewSubView('bat-mach');
      setInspectorTab('tong-quan');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [setInspectorTab, setOverviewSubView, setPrimaryTab, setProfile],
  );

  const handleResetRectification = useCallback(() => {
    setRectAnswers([]);
    setRectStatusOverride(null);
    const nextProfile: BirthProfileState = { ...profile, lockedShichenBranch: null };
    setProfile(nextProfile);
    void startRectificationSession(nextProfile);
  }, [profile, setProfile, startRectificationSession]);

  return {
    rectification,
    rectAnswers,
    rectLifeEvents,
    rectStatusOverride,
    rectError,
    effectiveRectStatus,
    setRectification,
    setRectAnswers,
    setRectStatusOverride,
    clearRectificationState,
    startRectificationSession,
    handleAnswerRectQuestion,
    handleLifeEventsChange,
    handleHeadToHeadChoice,
    handleConfirmHospitalHour,
    handleSelectAndOpenRectificationBranch,
    handleResetRectification,
  };
}
