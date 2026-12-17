import { readDestination, type Destination } from './studioDestination';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchChartBundle,
  isXrayQueryEnabled,
  toBirthInputPayload,
  type RectificationAnswerInput,
} from '../lib/apiClient';
import { copyTextWithFallback } from '../lib/clipboard';
import { EAST_STUDIO_PATH, resolveRoute } from '../lib/router';
import {
  createBlankBirthProfile,
  mapPrimaryTabToRealm,
  parseProfileFromUrl,
  parseTabOverrideFromUrl,
  serializeProfileToUrl,
  type BirthProfileState,
  type PrimaryTabId,
  type ToolSubTabId,
} from '../lib/urlState';
import type {
  LiuyaoFocusRelative,
  LiuyaoLineValue,
  WebFullBundle,
  WebRectificationViewModel,
} from '../types/viewModels';
import type { RectStatusOverride } from './useEastRectification';

const KNOWN_IN_PAGE_ANCHOR_RE = /^#(chapter-|top$|plain-|section-)/i;

function isInPageFragmentAnchor(hash: string): boolean {
  return hash.startsWith('#') && !hash.includes('=');
}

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
  destination?: Destination;
  setDestination?: (next: Destination) => void;
  toolSubTab: ToolSubTabId;
  inquiryNowMs: number;
  customCoinLines: readonly LiuyaoLineValue[] | null;
  focusRelative?: LiuyaoFocusRelative | null;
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
  destination = 'plain', setDestination,
  toolSubTab,
  inquiryNowMs,
  customCoinLines,
  focusRelative = null,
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
    ...toBirthInputPayload(profile), inquiryNowMs, customCoinLines, focusRelative: focusRelative ?? null, effectiveRectStatus,
    hasBirthDate: hasRealBirthDate, hasBirthTime: profile.hasBirthTime,
  });
  const shouldFetchBundle = route === 'studio' && hasCast &&
    !(primaryTab === 'cong-cu' && (toolSubTab === 'chon-ngay' || toolSubTab === 'ky-mon' || toolSubTab === 'khao-gio')) &&
    (hasRealBirthDate || (isStandaloneToolView && toolSubTab === 'bazi-liuyao'));

  const [copiedUrlToast, setCopiedUrlToast] = useState(false);
  const [copiedDossierToast, setCopiedDossierToast] = useState(false);
  const [copiedAiPromptToast, setCopiedAiPromptToast] = useState(false);
  const urlToastTimerRef = useRef<number | null>(null);
  const dossierToastTimerRef = useRef<number | null>(null);
  const aiPromptToastTimerRef = useRef<number | null>(null);
  const prevFetchedTargetYearRef = useRef<number>(profile.targetYear);
  const bundleRequestSeqRef = useRef<number>(0);
  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (urlToastTimerRef.current !== null) {
        window.clearTimeout(urlToastTimerRef.current);
        urlToastTimerRef.current = null;
      }
      if (dossierToastTimerRef.current !== null) {
        window.clearTimeout(dossierToastTimerRef.current);
        dossierToastTimerRef.current = null;
      }
      if (aiPromptToastTimerRef.current !== null) {
        window.clearTimeout(aiPromptToastTimerRef.current);
        aiPromptToastTimerRef.current = null;
      }
    };
  }, []);

  // The chart is independent of pending questionnaire answers.
  useEffect(() => {
    if (!shouldFetchBundle) {
      bundleRequestSeqRef.current += 1;
      setBundleLoading(false);
      setBundleError(null);
      return;
    }
    const requestSeq = ++bundleRequestSeqRef.current;
    const requestIdentityKey = currentIdentityKey;
    const ctrl = new AbortController();
    const isTargetYearStep = prevFetchedTargetYearRef.current !== profile.targetYear;
    prevFetchedTargetYearRef.current = profile.targetYear;
    const delayMs = isLandingRoute ? 350 : isTargetYearStep ? 160 : 0;

    setBundleError(null);

    const timer = window.setTimeout(() => {
      if (ctrl.signal.aborted || bundleRequestSeqRef.current !== requestSeq) return;
      setBundleLoading(true);
      setBundleError(null);

      fetchChartBundle(
        {
          birthInput: toBirthInputPayload(profile),
          inquiryNowMs,
          ...(customCoinLines ? { customCoinLines } : {}),
          ...(focusRelative ? { focusRelative } : {}),
          rectStatus: effectiveRectStatus,
        },
        ctrl.signal,
      )
        .then((res) => {
          if (!ctrl.signal.aborted && bundleRequestSeqRef.current === requestSeq) {
            setBundle(res);
            setBundleIdentityKey(requestIdentityKey);
            setBundleLoading(false);
          }
        })
        .catch((err) => {
          if (!ctrl.signal.aborted && bundleRequestSeqRef.current === requestSeq) {
            setBundleError(err instanceof Error ? err.message : 'Không thể lập lá số lúc này.');
            setBundleLoading(false);
          }
        });
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
      if (bundleRequestSeqRef.current === requestSeq) {
        bundleRequestSeqRef.current += 1;
      }
      if (isMountedRef.current) {
        setBundleLoading(false);
        setBundleError(null);
      }
    };
  }, [
    hasCast,
    isLandingRoute,
    profile,
    currentIdentityKey,
    shouldFetchBundle,
    inquiryNowMs,
    customCoinLines,
    focusRelative,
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
      if (!search && !hash) {
        setHasCast(false);
        return;
      }

      const combinedUrl = search && hash ? `${search}${hash}` : hash || search;
      const parsed = parseProfileFromUrl(combinedUrl);
      const searchParams = new URLSearchParams(search);
      const searchView = searchParams.get('view')?.trim() || '';
      const hasExplicitSearchNav = Boolean(
        searchParams.get('tab')?.trim() || searchParams.get('realm')?.trim() || searchView,
      );
      if (!parsed && !hasExplicitSearchNav && isInPageFragmentAnchor(hash)) {
        if (KNOWN_IN_PAGE_ANCHOR_RE.test(hash) || profileRef.current.hasBirthDate !== false) {
          return;
        }
      }

      const tabOverride = parseTabOverrideFromUrl(search, hash);
      const hashParams = hash.includes('=') ? new URLSearchParams(hash.replace(/^#/, '')) : null;
      const hashHasView = Boolean(hashParams?.has('view'));
      const destinationHash =
        searchView && !hashHasView
          ? hash && hash.includes('=')
            ? `${hash}&view=${encodeURIComponent(searchView)}`
            : `#view=${encodeURIComponent(searchView)}`
          : hash;
      const view = readDestination(search, destinationHash);
      setDestination?.(view);

      if (parsed) {
        const prev = profileRef.current;
        const sameBirth = serializeProfileToUrl(prev, 3) === serializeProfileToUrl(parsed.profile, 3);
        if (!sameBirth) {
          setProfile(parsed.profile);
          clearRectificationState();
          setSelectedBranch(null);
        }
        setHasCast(parsed.step >= 2 || parsed.realm !== 'thien-thoi' || tabOverride !== null);
      } else {
        const hasLoadedProfile = profileRef.current.hasBirthDate !== false;
        const isStandaloneToolDest =
          view === 'bat-tu' ||
          view === 'chon-ngay' ||
          view === 'ky-mon' ||
          view === 'gieo-que' ||
          view === 'hop-ban';
        const hashHasStep = Boolean(hashParams?.has('step'));
        const shouldResetToBlank =
          !hasLoadedProfile || (!hasExplicitSearchNav && hashHasStep && !isStandaloneToolDest);

        if (shouldResetToBlank) {
          setProfile(createBlankBirthProfile());
          clearRectificationState();
          setSelectedBranch(null);
          setHasCast(
            view === 'bat-tu' ||
              view === 'gieo-que' ||
              view === 'chon-ngay' ||
              view === 'ky-mon' ||
              view === 'hop-ban',
          );
        } else {
          setHasCast(true);
        }
      }
    };
    window.addEventListener('popstate', syncFromPopState);
    return () => window.removeEventListener('popstate', syncFromPopState);
  }, [clearRectificationState, profileRef, setHasCast, setDestination, setProfile, setSelectedBranch]);

  const realm = destination === 'gieo-que' ? 'gieo-que' : mapPrimaryTabToRealm(primaryTab, toolSubTab);
  useEffect(() => {
    if (route !== 'studio' || !hasCast || (!hasRealBirthDate && !isStandaloneToolView)) return;
    const fragment = hasRealBirthDate ? serializeProfileToUrl(profile, 3, { realm }).split('#')[1]
      : 'step=3&realm=' + realm;
    const xrayQuery = isXrayQueryEnabled() ? '?xray=1' : '';
    const next = EAST_STUDIO_PATH + xrayQuery + '#' + fragment + '&view=' + destination;
    const existing = new URLSearchParams(location.hash.slice(1)).get('view');
    if (existing && existing !== destination) window.history.pushState(null, '', next);
    else window.history.replaceState(null, '', next);
  }, [route, hasCast, hasRealBirthDate, isStandaloneToolView, profile, destination, realm]);

  const handleCopyShareUrl = useCallback(async () => {
    const url = serializeProfileToUrl(profile, 3, { maskName: shareMaskName, realm }) + '&view=' + destination;
    const ok = await copyTextWithFallback(url);
    if (ok && isMountedRef.current) {
      setCopiedUrlToast(true);
      if (urlToastTimerRef.current !== null) {
        window.clearTimeout(urlToastTimerRef.current);
      }
      urlToastTimerRef.current = window.setTimeout(() => {
        setCopiedUrlToast(false);
        urlToastTimerRef.current = null;
      }, 2200);
    }
  }, [profile, shareMaskName, realm, destination]);

  const handleCopyTextDossier = useCallback(async () => {
    if (!bundle || bundleIdentityKey !== currentIdentityKey || !shouldFetchBundle) return;
    let buildPlainTextDossier: typeof import('../lib/textDossier').buildPlainTextDossier;
    try {
      ({ buildPlainTextDossier } = await import('../lib/textDossier'));
    } catch {
      return;
    }
    if (!isMountedRef.current) return;
    const text = buildPlainTextDossier(profile, bundle, rectification, { maskIdentity: shareMaskName });
    const ok = await copyTextWithFallback(text);
    if (ok && isMountedRef.current) {
      setCopiedDossierToast(true);
      if (dossierToastTimerRef.current !== null) {
        window.clearTimeout(dossierToastTimerRef.current);
      }
      dossierToastTimerRef.current = window.setTimeout(() => {
        setCopiedDossierToast(false);
        dossierToastTimerRef.current = null;
      }, 2200);
    }
  }, [bundle, profile, rectification, shareMaskName, bundleIdentityKey, currentIdentityKey, shouldFetchBundle]);

  const handleCopyAiMasterPrompt = useCallback(async () => {
    if (!bundle || bundleIdentityKey !== currentIdentityKey || !shouldFetchBundle) return;
    let buildAiMasterPromptExport: typeof import('../lib/aiMasterPromptExport').buildAiMasterPromptExport;
    try {
      ({ buildAiMasterPromptExport } = await import('../lib/aiMasterPromptExport'));
    } catch {
      return;
    }
    if (!isMountedRef.current) return;
    const text = buildAiMasterPromptExport(profile, bundle, { maskIdentity: shareMaskName });
    const ok = await copyTextWithFallback(text);
    if (ok && isMountedRef.current) {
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

  const canPreserveMatchedBundle =
    route === 'studio' &&
    hasCast &&
    hasRealBirthDate &&
    primaryTab === 'cong-cu' &&
    (toolSubTab === 'ky-mon' || toolSubTab === 'chon-ngay' || toolSubTab === 'khao-gio');
  const isBundleMatched =
    (shouldFetchBundle || canPreserveMatchedBundle) &&
    bundle !== null &&
    bundleIdentityKey === currentIdentityKey;
  const effectiveBundle = isBundleMatched ? bundle : null;
  const effectiveBundleLoading =
    shouldFetchBundle && (bundleLoading || (!isBundleMatched && !bundleError));
  const effectiveBundleError = shouldFetchBundle ? bundleError : null;

  return {
    bundle: effectiveBundle,
    setBundle,
    bundleLoading: effectiveBundleLoading,
    bundleError: effectiveBundleError,
    setRetrySeed,
    copiedUrlToast,
    copiedDossierToast,
    copiedAiPromptToast,
    handleCopyShareUrl,
    handleCopyTextDossier,
    handleCopyAiMasterPrompt,
  };
}
