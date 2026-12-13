import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchChartBundle,
  toBirthInputPayload,
  type RectificationAnswerInput,
} from '../lib/apiClient';
import { buildAiMasterPromptExport } from '../lib/aiMasterPromptExport';
import { copyTextWithFallback } from '../lib/clipboard';
import { EAST_STUDIO_PATH, resolveRoute } from '../lib/router';
import { buildPlainTextDossier } from '../lib/textDossier';
import {
  mapPrimaryTabToRealm,
  parsePrimaryTabAndSubView,
  parseProfileFromUrl,
  parseTabOverrideFromUrl,
  serializeProfileToUrl,
  type BirthProfileState,
  type OverviewSubView,
  type PrimaryTabId,
  type ToolSubTabId,
} from '../lib/urlState';
import type {
  LiuyaoLineValue,
  WebFullBundle,
  WebRectificationViewModel,
} from '../types/viewModels';
import type { RectStatusOverride } from './useEastRectification';

export interface UseEastBundleAndSyncParams {
  route: 'landing' | 'studio' | 'agents';
  profile: BirthProfileState;
  profileRef: React.MutableRefObject<BirthProfileState>;
  setProfile: React.Dispatch<React.SetStateAction<BirthProfileState>>;
  hasCast: boolean;
  setHasCast: React.Dispatch<React.SetStateAction<boolean>>;
  hasRealBirthDate: boolean;
  isStandaloneToolView: boolean;
  isLandingRoute: boolean;
  primaryTab: PrimaryTabId;
  setPrimaryTab: React.Dispatch<React.SetStateAction<PrimaryTabId>>;
  setOverviewSubView: React.Dispatch<React.SetStateAction<OverviewSubView>>;
  toolSubTab: ToolSubTabId;
  setToolSubTab: React.Dispatch<React.SetStateAction<ToolSubTabId>>;
  inquiryNowMs: number;
  customCoinLines: readonly LiuyaoLineValue[] | null;
  rectification: WebRectificationViewModel | null;
  rectAnswers: RectificationAnswerInput[];
  effectiveRectStatus: RectStatusOverride;
  shareMaskName: boolean;
  clearRectificationState: () => void;
  setSelectedBranch: React.Dispatch<React.SetStateAction<number | null>>;
}

export function useEastBundleAndSync({
  route,
  profile,
  profileRef,
  setProfile,
  hasCast,
  setHasCast,
  hasRealBirthDate,
  isStandaloneToolView,
  isLandingRoute,
  primaryTab,
  setPrimaryTab,
  setOverviewSubView,
  toolSubTab,
  setToolSubTab,
  inquiryNowMs,
  customCoinLines,
  rectification,
  effectiveRectStatus,
  shareMaskName,
  clearRectificationState,
  setSelectedBranch,
}: UseEastBundleAndSyncParams) {
  const [bundle, setBundle] = useState<WebFullBundle | null>(null);
  const [bundleIdentityKey, setBundleIdentityKey] = useState<string | null>(null);
  const [bundleLoading, setBundleLoading] = useState<boolean>(false);
  const [bundleError, setBundleError] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState<number>(0);

  const currentIdentityKey = JSON.stringify({
    ...toBirthInputPayload(profile), inquiryNowMs, customCoinLines, effectiveRectStatus,
    hasBirthDate: hasRealBirthDate, hasBirthTime: profile.hasBirthTime,
  });
  const shouldFetchBundle = route === 'studio' && hasCast &&
    !(primaryTab === 'cong-cu' && (toolSubTab === 'chon-ngay' || toolSubTab === 'khao-gio')) &&
    (hasRealBirthDate || (isStandaloneToolView && toolSubTab === 'bazi-liuyao'));

  const [copiedUrlToast, setCopiedUrlToast] = useState(false);
  const [copiedDossierToast, setCopiedDossierToast] = useState(false);
  const [copiedAiPromptToast, setCopiedAiPromptToast] = useState(false);
  const aiPromptToastTimerRef = useRef<number | null>(null);
  const prevFetchedTargetYearRef = useRef<number>(profile.targetYear);

  useEffect(() => {
    return () => {
      if (aiPromptToastTimerRef.current !== null) {
        window.clearTimeout(aiPromptToastTimerRef.current);
      }
    };
  }, []);

  // The chart is independent of pending questionnaire answers.
  useEffect(() => {
    if (!shouldFetchBundle) return;
    const requestIdentityKey = currentIdentityKey;
    const ctrl = new AbortController();
    const isTargetYearStep = prevFetchedTargetYearRef.current !== profile.targetYear;
    prevFetchedTargetYearRef.current = profile.targetYear;
    const delayMs = isLandingRoute ? 350 : isTargetYearStep ? 160 : 0;

    const timer = window.setTimeout(() => {
      setBundleLoading(true);
      setBundleError(null);

      fetchChartBundle(
        {
          birthInput: toBirthInputPayload(profile),
          inquiryNowMs,
          ...(customCoinLines ? { customCoinLines } : {}),
          rectStatus: effectiveRectStatus,
        },
        ctrl.signal,
      )
        .then((res) => {
          if (!ctrl.signal.aborted) {
            setBundle(res);
            setBundleIdentityKey(requestIdentityKey);
            setBundleLoading(false);
          }
        })
        .catch((err) => {
          if (!ctrl.signal.aborted) {
            setBundleError(err instanceof Error ? err.message : 'Không thể lập lá số lúc này.');
            setBundleLoading(false);
          }
        });
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [
    hasCast,
    isLandingRoute,
    profile,
    currentIdentityKey,
    shouldFetchBundle,
    inquiryNowMs,
    customCoinLines,
    effectiveRectStatus,
    retrySeed,
    hasRealBirthDate,
    isStandaloneToolView,
  ]);

  // Sync Studio profile & realm state when browser Back/Forward lands on a /vi/east URL
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromPopState = () => {
      const resolvedRoute = resolveRoute(
        window.location.pathname,
        window.location.search,
        window.location.hash,
      );
      if (resolvedRoute.route !== 'studio') return;
      const search = window.location.search;
      const hash = window.location.hash;
      if (!search && !hash) return;

      const tabOverride = parseTabOverrideFromUrl(search, hash);
      const tabResolved = parsePrimaryTabAndSubView(search, hash);
      const combinedUrl = search && hash ? `${search}${hash}` : hash || search;
      const parsed = parseProfileFromUrl(combinedUrl);

      if (parsed) {
        const prev = profileRef.current;
        const sameBirth =
          prev.fullName === parsed.profile.fullName &&
          prev.gender === parsed.profile.gender &&
          prev.year === parsed.profile.year &&
          prev.month === parsed.profile.month &&
          prev.day === parsed.profile.day &&
          prev.hour === parsed.profile.hour &&
          prev.minute === parsed.profile.minute &&
          prev.birthLocation === parsed.profile.birthLocation &&
          prev.currentLocation === parsed.profile.currentLocation &&
          prev.activeSilo === parsed.profile.activeSilo &&
          prev.targetYear === parsed.profile.targetYear &&
          prev.calendarMode === parsed.profile.calendarMode &&
          prev.leapMonthPolicy === parsed.profile.leapMonthPolicy &&
          (prev.timeMode ?? 'civil') === (parsed.profile.timeMode ?? 'civil') &&
          prev.hourCertaintyMode === parsed.profile.hourCertaintyMode &&
          prev.lockedShichenBranch === parsed.profile.lockedShichenBranch &&
          prev.hasBirthDate === true;
        if (!sameBirth) {
          setProfile(parsed.profile);
          clearRectificationState();
          setSelectedBranch(null);
        }
        setHasCast(parsed.step >= 2 || parsed.realm !== 'thien-thoi' || tabOverride !== null);
        setPrimaryTab(tabResolved.primaryTab);
        setOverviewSubView(tabResolved.overviewSubView ?? 'bat-mach');
        setToolSubTab(tabResolved.toolSubTab ?? 'hoi-chuyen-gia');
      } else {
        const isStandaloneTarget =
          tabResolved.primaryTab === 'cong-cu' &&
          (tabResolved.toolSubTab === 'bazi-liuyao' || tabResolved.toolSubTab === 'chon-ngay');
        if (tabOverride || isStandaloneTarget) {
          setHasCast(true);
          setPrimaryTab(tabResolved.primaryTab);
          setOverviewSubView(tabResolved.overviewSubView ?? 'bat-mach');
          setToolSubTab(tabResolved.toolSubTab ?? 'hoi-chuyen-gia');
        }
      }
    };
    window.addEventListener('popstate', syncFromPopState);
    return () => window.removeEventListener('popstate', syncFromPopState);
  }, [clearRectificationState, profileRef, setHasCast, setOverviewSubView, setPrimaryTab, setProfile, setSelectedBranch, setToolSubTab]);

  // Sync URL hash strictly when inside East Studio (/vi/east) so / and /agents remain untouched
  useEffect(() => {
    if (route !== 'studio' || !hasCast || typeof window === 'undefined') return;
    if (!hasRealBirthDate) {
      if (isStandaloneToolView) {
        const realm = mapPrimaryTabToRealm(primaryTab, toolSubTab);
        window.history.replaceState(
          null,
          '',
          `${EAST_STUDIO_PATH}#step=3&realm=${encodeURIComponent(realm)}`,
        );
      }
      return;
    }
    const nextUrl = serializeProfileToUrl(profile, 3, {
      realm: mapPrimaryTabToRealm(primaryTab, toolSubTab),
    });
    const hashIdx = nextUrl.indexOf('#');
    if (hashIdx >= 0) {
      const nextRelative = `${EAST_STUDIO_PATH}${nextUrl.slice(hashIdx)}`;
      window.history.replaceState(null, '', nextRelative);
    }
  }, [route, hasCast, hasRealBirthDate, isStandaloneToolView, profile, primaryTab, toolSubTab]);

  const handleCopyShareUrl = useCallback(async () => {
    const url = serializeProfileToUrl(profile, 3, {
      maskName: shareMaskName,
      realm: mapPrimaryTabToRealm(primaryTab, toolSubTab),
    });
    const ok = await copyTextWithFallback(url);
    if (ok) {
      setCopiedUrlToast(true);
      window.setTimeout(() => setCopiedUrlToast(false), 2200);
    }
  }, [profile, shareMaskName, primaryTab, toolSubTab]);

  const handleCopyTextDossier = useCallback(async () => {
    if (!bundle || bundleIdentityKey !== currentIdentityKey || !shouldFetchBundle) return;
    const fallbackRect: WebRectificationViewModel = rectification ?? {
      status: 'HOSPITAL_VERIFIED',
      entropyBits: 0,
      initialEntropyBits: 0,
      askedCount: 0,
      maxQuestions: 0,
      topBranchIndex: bundle.effectiveShichenBranch ?? bundle.temporal.trueSolarTime.shichenBranch,
      topProbabilityPct: 100,
      top1ToTop2Ratio: 99,
      posteriors: [],
      nextQuestion: null,
      answeredHistory: [],
      invariantSummaryVi: null,
    };
    const text = buildPlainTextDossier(profile, bundle, fallbackRect);
    const ok = await copyTextWithFallback(text);
    if (ok) {
      setCopiedDossierToast(true);
      window.setTimeout(() => setCopiedDossierToast(false), 2200);
    }
  }, [bundle, profile, rectification, bundleIdentityKey, currentIdentityKey, shouldFetchBundle]);

  const handleCopyAiMasterPrompt = useCallback(async () => {
    if (!bundle || bundleIdentityKey !== currentIdentityKey || !shouldFetchBundle) return;
    const text = buildAiMasterPromptExport(profile, bundle, { maskIdentity: shareMaskName });
    const ok = await copyTextWithFallback(text);
    if (ok) {
      setCopiedAiPromptToast(true);
      if (aiPromptToastTimerRef.current !== null) {
        window.clearTimeout(aiPromptToastTimerRef.current);
      }
      aiPromptToastTimerRef.current = window.setTimeout(() => {
        setCopiedAiPromptToast(false);
        aiPromptToastTimerRef.current = null;
      }, 2400);
    }
  }, [bundle, profile, shareMaskName, bundleIdentityKey, currentIdentityKey, shouldFetchBundle]);

  const isBundleMatched = shouldFetchBundle && bundle !== null && bundleIdentityKey === currentIdentityKey;
  const effectiveBundle = isBundleMatched ? bundle : null;
  const effectiveBundleLoading =
    bundleLoading || (shouldFetchBundle && !isBundleMatched && !bundleError);

  return {
    bundle: effectiveBundle,
    setBundle,
    bundleLoading: effectiveBundleLoading,
    bundleError,
    setRetrySeed,
    copiedUrlToast,
    copiedDossierToast,
    copiedAiPromptToast,
    handleCopyShareUrl,
    handleCopyTextDossier,
    handleCopyAiMasterPrompt,
  };
}
