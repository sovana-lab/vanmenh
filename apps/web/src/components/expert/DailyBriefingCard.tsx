import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Compass, Loader2, Pause, Play, Square, Sun, Volume2 } from 'lucide-react';
import { buildDailyPersonalBriefing } from '../../lib/dailyBriefing';
import { sacredAudio } from '../../lib/sacredAudio';
import {
  ChunkedSpeechPlayer,
  type SpeechPlayerState,
  type SpeechProgress,
  type VoiceAvailabilityStatus,
} from '../../lib/voiceTts';
import type { ReadingModeId } from '../../lib/readingPrefs';
import type { WebFullBundle } from '../../types/viewModels';
import { TermHelpPopover } from '../ui/term-help-popover';

export interface DailyBriefingCardProps {
  bundle: WebFullBundle;
  readingMode?: ReadingModeId;
  onInspectPalace: (branchIndex: number) => void;
  profileName?: string;
}

const DEFAULT_AI_WORKER_URL = 'https://vanmenh-ai.toanhinh1977.workers.dev';

function getWorkerBaseUrl(): string {
  const fromEnv = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_AI_WORKER_URL;
  return (fromEnv && fromEnv.trim()) || DEFAULT_AI_WORKER_URL;
}

export function DailyBriefingCard({
  bundle,
  readingMode = 'plain',
  onInspectPalace,
}: DailyBriefingCardProps) {
  const isPlain = readingMode === 'plain';
  const briefing = useMemo(() => buildDailyPersonalBriefing(bundle), [bundle]);
  const [speechState, setSpeechState] = useState<SpeechPlayerState>('idle');
  const [speechMode, setSpeechMode] = useState<'cloud' | 'browser' | null>(null);
  const [speechProgress, setSpeechProgress] = useState<SpeechProgress>({ current: 0, total: 0, percent: 0 });
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [allowCloudVoice, setAllowCloudVoice] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceAvailabilityStatus | null>(null);
  const [showVoicePrivacyBanner, setShowVoicePrivacyBanner] = useState(false);
  const [speechUnsupported, setSpeechUnsupported] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const allowCloudVoiceRef = useRef(false);
  const activeChartShaRef = useRef(bundle.chartSha256);
  const isMountedRef = useRef(true);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const speechPlayerRef = useRef<ChunkedSpeechPlayer | null>(null);
  const playbackSeqRef = useRef(0);
  const isResumingRef = useRef(false);

  const abortTts = () => {
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
  };

  const releaseCloudAudio = (revokeUrl: boolean) => {
    isResumingRef.current = false;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.onpause = null;
      audioRef.current.onplay = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      if (revokeUrl) {
        audioRef.current.src = '';
      }
    }
    if (revokeUrl && audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  };

  const ensureSpeechPlayer = () => {
    if (!speechPlayerRef.current) {
      speechPlayerRef.current = new ChunkedSpeechPlayer({
        duckSourceId: 'daily-briefing-browser',
        onStateChange: (nextState) => {
          setSpeechState(nextState);
          if (nextState === 'idle') {
            setSpeechMode(null);
          }
        },
        onProgress: (progress) => setSpeechProgress(progress),
        onEnd: () => {
          setSpeechState('idle');
          setSpeechMode(null);
          setSpeechProgress({ current: 0, total: 0, percent: 0 });
        },
        onError: (msg) => {
          setSpeechState('idle');
          setSpeechMode(null);
          setSpeechProgress({ current: 0, total: 0, percent: 0 });
          if (msg) {
            setVoiceError(msg);
          }
        },
        onVoiceStatusChange: (status) => {
          setVoiceStatus(status);
          if (status === 'local-available' || status === 'remote-allowed') {
            setShowVoicePrivacyBanner(false);
            setSpeechUnsupported(false);
          } else if (status === 'remote-opt-in-required') {
            setShowVoicePrivacyBanner(true);
            setSpeechUnsupported(false);
            setSpeechState('idle');
            setSpeechMode(null);
            setSpeechProgress({ current: 0, total: 0, percent: 0 });
          }
        },
      });
    }
    return speechPlayerRef.current;
  };

  const stopSpeech = () => {
    playbackSeqRef.current += 1;
    isResumingRef.current = false;
    abortTts();
    setLoadingAudio(false);
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.onpause = null;
      audioRef.current.onplay = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    speechPlayerRef.current?.stop();
    sacredAudio.setDucked(false, 'daily-briefing');
    setSpeechState('idle');
    setSpeechMode(null);
    setSpeechProgress({ current: 0, total: 0, percent: 0 });
  };

  useEffect(() => {
    sacredAudio.setDucked(speechState === 'playing', 'daily-briefing');
  }, [speechState]);

  useEffect(() => {
    activeChartShaRef.current = bundle.chartSha256;
    abortTts();
    setLoadingAudio(false);
    stopSpeech();
    releaseCloudAudio(true);
    setShowVoicePrivacyBanner(false);
    setSpeechUnsupported(false);
    setVoiceError(null);
  }, [bundle.chartSha256]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      playbackSeqRef.current += 1;
      abortTts();
      sacredAudio.setDucked(false, 'daily-briefing');
      speechPlayerRef.current?.dispose();
      releaseCloudAudio(true);
    };
  }, []);

  const speakBrowser = (allowRemote: boolean): boolean => {
    const player = ensureSpeechPlayer();
    const started = player.speak(briefing.speechScriptVi, {
      voice: 'nam-minh',
      rate: 1,
      allowRemoteVoice: allowRemote,
    });
    if (started) {
      setSpeechMode('browser');
      setSpeechState('playing');
      setShowVoicePrivacyBanner(false);
      setSpeechUnsupported(false);
    } else if (player.getVoiceStatus() === 'remote-opt-in-required') {
      setShowVoicePrivacyBanner(true);
      setSpeechUnsupported(false);
    } else if (player.getVoiceStatus() === null) {
      setSpeechUnsupported(true);
      setShowVoicePrivacyBanner(true);
    }
    return started;
  };

  const handleToggleCloudVoice = () => {
    const nextAllowed = !allowCloudVoiceRef.current;
    allowCloudVoiceRef.current = nextAllowed;
    setAllowCloudVoice(nextAllowed);
    if (!nextAllowed) {
      abortTts();
      setLoadingAudio(false);
      setVoiceError(null);
      if (
        speechState !== 'idle' &&
        (speechMode === 'cloud' || voiceStatus !== 'local-available')
      ) {
        stopSpeech();
        releaseCloudAudio(true);
      } else if (audioUrlRef.current) {
        releaseCloudAudio(true);
      }
    }
  };

  const handleToggleVoice = async () => {
    setVoiceError(null);
    if (speechState === 'playing') {
      if (speechMode === 'cloud' && audioRef.current) {
        playbackSeqRef.current += 1;
        if (!audioRef.current.paused) {
          audioRef.current.pause();
        }
        sacredAudio.setDucked(false, 'daily-briefing');
        setSpeechState('paused');
        return;
      }
      if (speechMode === 'browser' && speechPlayerRef.current) {
        speechPlayerRef.current.pause();
        return;
      }
      stopSpeech();
      return;
    }

    if (speechState === 'paused') {
      if (speechMode === 'cloud' && audioRef.current) {
        if (isResumingRef.current) return;
        isResumingRef.current = true;
        const resumeChartSha = activeChartShaRef.current;
        const resumeSeq = ++playbackSeqRef.current;
        const audio = audioRef.current;
        try {
          await audio.play();
          if (
            playbackSeqRef.current !== resumeSeq ||
            !isMountedRef.current ||
            !allowCloudVoiceRef.current ||
            activeChartShaRef.current !== resumeChartSha
          ) {
            audio.pause();
            sacredAudio.setDucked(false, 'daily-briefing');
            return;
          }
          setSpeechState('playing');
        } catch {
          if (
            playbackSeqRef.current !== resumeSeq ||
            !isMountedRef.current ||
            activeChartShaRef.current !== resumeChartSha
          ) {
            return;
          }
          sacredAudio.setDucked(false, 'daily-briefing');
          setSpeechState('idle');
          setSpeechMode(null);
          setSpeechProgress({ current: 0, total: 0, percent: 0 });
        } finally {
          if (playbackSeqRef.current === resumeSeq) {
            isResumingRef.current = false;
          }
        }
        return;
      }
      if (speechMode === 'browser' && speechPlayerRef.current) {
        speechPlayerRef.current.resume();
        return;
      }
    }

    // CWE-359 privacy guard: default to local-only Web Speech synthesis.
    // Never POST personalized briefing text to remote /ai/tts without explicit opt-in.
    if (!allowCloudVoiceRef.current) {
      speakBrowser(false);
      return;
    }

    const requestChartSha = bundle.chartSha256;
    const playSeq = ++playbackSeqRef.current;
    abortTts();
    const controller = new AbortController();
    ttsAbortRef.current = controller;
    const { signal } = controller;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15_000);
    const clearAbortTimer = () => clearTimeout(timeoutId);
    signal.addEventListener('abort', clearAbortTimer, { once: true });

    setLoadingAudio(true);
    try {
      const resp = await fetch(`${getWorkerBaseUrl()}/ai/tts`, {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: briefing.speechScriptVi, voice: 'nam-minh' }),
      });
      if (
        signal.aborted ||
        playbackSeqRef.current !== playSeq ||
        !isMountedRef.current ||
        !allowCloudVoiceRef.current ||
        activeChartShaRef.current !== requestChartSha
      ) {
        return;
      }
      if (!resp.ok || !(resp.headers.get('Content-Type') || '').includes('audio')) {
        if (!speakBrowser(true)) {
          setShowVoicePrivacyBanner(false);
          setVoiceError('Giọng đọc đám mây tạm thời không phản hồi và trình duyệt chưa hỗ trợ giọng ngoại tuyến.');
        }
        return;
      }
      const blob = await new Promise<Blob>((resolve, reject) => {
        if (signal.aborted) {
          reject(new DOMException('Aborted', 'AbortError'));
          return;
        }
        const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
        signal.addEventListener('abort', onAbort, { once: true });
        resp
          .blob()
          .then((b) => {
            signal.removeEventListener('abort', onAbort);
            resolve(b);
          })
          .catch((e) => {
            signal.removeEventListener('abort', onAbort);
            reject(e);
          });
      });
      if (
        signal.aborted ||
        playbackSeqRef.current !== playSeq ||
        !isMountedRef.current ||
        !allowCloudVoiceRef.current ||
        activeChartShaRef.current !== requestChartSha
      ) {
        return;
      }
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      audio.onended = null;
      audio.onerror = null;
      audio.onpause = null;
      audio.onplay = null;
      audio.src = url;
      audio.onpause = () => {
        if (audio.ended || !isMountedRef.current) return;
        if (audioRef.current !== audio || audioUrlRef.current !== url) return;
        sacredAudio.setDucked(false, 'daily-briefing');
        setSpeechState('paused');
      };
      audio.onplay = () => {
        if (!isMountedRef.current || !allowCloudVoiceRef.current) return;
        if (audioRef.current !== audio || audioUrlRef.current !== url) return;
        sacredAudio.setDucked(true, 'daily-briefing');
        setSpeechMode('cloud');
        setSpeechState('playing');
      };
      audio.onended = () => {
        if (audioRef.current !== audio || audioUrlRef.current !== url) return;
        playbackSeqRef.current += 1;
        releaseCloudAudio(true);
        sacredAudio.setDucked(false, 'daily-briefing');
        if (!isMountedRef.current) return;
        setSpeechState('idle');
        setSpeechMode(null);
        setSpeechProgress({ current: 0, total: 0, percent: 0 });
      };
      audio.onerror = () => {
        if (audioRef.current !== audio || audioUrlRef.current !== url) return;
        playbackSeqRef.current += 1;
        sacredAudio.setDucked(false, 'daily-briefing');
        if (audioUrlRef.current === url) {
          URL.revokeObjectURL(url);
          audioUrlRef.current = null;
        }
        if (audioRef.current === audio) {
          audio.onended = null;
          audio.onerror = null;
          audio.onpause = null;
          audio.onplay = null;
          audio.src = '';
        }
        if (!isMountedRef.current) return;
        setSpeechState('idle');
        setSpeechMode(null);
        setSpeechProgress({ current: 0, total: 0, percent: 0 });
        if (allowCloudVoiceRef.current && activeChartShaRef.current === requestChartSha) {
          if (!speakBrowser(true)) {
            setShowVoicePrivacyBanner(false);
            setVoiceError('Không phát được tệp giọng đọc đám mây và thiết bị chưa có giọng ngoại tuyến.');
          }
        }
      };
      await audio.play();
      if (
        signal.aborted ||
        playbackSeqRef.current !== playSeq ||
        !isMountedRef.current ||
        !allowCloudVoiceRef.current ||
        activeChartShaRef.current !== requestChartSha
      ) {
        audio.pause();
        sacredAudio.setDucked(false, 'daily-briefing');
        return;
      }
      setShowVoicePrivacyBanner(false);
      setSpeechMode('cloud');
      setSpeechState('playing');
    } catch (err) {
      if (
        !isMountedRef.current ||
        playbackSeqRef.current !== playSeq ||
        (!timedOut && (signal.aborted || (err instanceof Error && err.name === 'AbortError')))
      ) {
        return;
      }
      // Disarm cloud audio handlers & revoke ObjectURL before browser fallback so delayed onerror never clobbers speech.
      releaseCloudAudio(true);
      if (allowCloudVoiceRef.current && activeChartShaRef.current === requestChartSha) {
        if (!speakBrowser(true)) {
          setShowVoicePrivacyBanner(false);
          setVoiceError(
            timedOut
              ? 'Giọng đọc đám mây quá thời gian chờ (15 giây) và trình duyệt chưa hỗ trợ giọng ngoại tuyến.'
              : 'Giọng đọc đám mây tạm thời không khả dụng và trình duyệt chưa hỗ trợ giọng ngoại tuyến.',
          );
        }
      }
    } finally {
      clearAbortTimer();
      signal.removeEventListener('abort', clearAbortTimer);
      const isLatest = ttsAbortRef.current === controller;
      if (isLatest) {
        ttsAbortRef.current = null;
      }
      if (isMountedRef.current && (isLatest || !signal.aborted)) {
        setLoadingAudio(false);
      }
    }
  };

  const toneBadgeClass =
    briefing.energyToneVi === 'Thuận khí'
      ? 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]'
      : briefing.energyToneVi === 'Cần điềm tĩnh'
        ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
        : 'border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]';

  return (
    <section
      data-testid="daily-briefing-card"
      data-voice-status={voiceStatus ?? (allowCloudVoice ? 'remote-allowed' : 'idle')}
      aria-label="Hôm Nay Của Bạn"
      className="overflow-hidden min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 mb-5"
    >
      <div className="flex flex-col gap-2 pb-2.5 border-b border-[var(--border-fine)]">
        <div className="min-w-0 w-full">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--vermilion-ink)]">
                <Sun size={13} aria-hidden="true" />
                Hôm Nay Của Bạn
              </span>
              <span className="mono text-[11px] text-[var(--ink-muted)]">
                · {briefing.weekdayVi}, {briefing.solarDateVi} ({briefing.dayCanChiVi})
              </span>
            </div>
            <span className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${toneBadgeClass}`}>
              {briefing.energyToneVi}
            </span>
          </div>
          <p className="m-0 text-[13.5px] font-semibold text-[var(--ink-deep)] leading-snug">
            {briefing.headlineVi}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full pt-1">
          <button
            type="button"
            data-testid="daily-briefing-voice-btn"
            disabled={loadingAudio}
            onClick={() => void handleToggleVoice()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-3 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap"
          >
            {loadingAudio ? (
              <Loader2 size={13} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : speechState === 'playing' ? (
              <Pause size={12} aria-hidden="true" />
            ) : speechState === 'paused' ? (
              <Play size={12} aria-hidden="true" />
            ) : (
              <Volume2 size={13} aria-hidden="true" />
            )}
            <span>
              {speechState === 'playing'
                ? speechProgress.total > 1
                  ? `Tạm dừng (${speechProgress.current}/${speechProgress.total})`
                  : 'Tạm dừng'
                : speechState === 'paused'
                  ? 'Tiếp tục'
                  : 'Nghe bản tin'}
            </span>
          </button>
          {speechState !== 'idle' && (
            <button
              type="button"
              data-testid="daily-briefing-stop-btn"
              onClick={stopSpeech}
              aria-label="Dừng đọc bản tin"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <Square size={12} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={allowCloudVoice}
            data-testid="daily-briefing-cloud-voice-toggle"
            onClick={handleToggleCloudVoice}
            className={`inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-md border px-3 py-1.5 text-left text-xs font-medium leading-snug transition-colors cursor-pointer ${
              allowCloudVoice
                ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-flex h-4 w-7 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
                allowCloudVoice
                  ? 'justify-end border-[var(--vermilion-border)] bg-[var(--vermilion-anchor)]'
                  : 'justify-start border-[var(--border-strong)] bg-[var(--bg-surface)]'
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  allowCloudVoice ? 'bg-[var(--vermilion-cta-text)]' : 'bg-[var(--ink-secondary)]'
                }`}
              />
            </span>
            <span className="min-w-0">
              Dùng giọng đọc đám mây (gửi kịch bản tóm tắt)
            </span>
          </button>
        </div>

        {voiceError && (
          <div
            role="alert"
            data-testid="daily-briefing-voice-error"
            className="mt-1 w-full rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--vermilion-ink)]"
          >
            {voiceError}
          </div>
        )}

        {showVoicePrivacyBanner && (
          <div
            role="status"
            data-testid="daily-briefing-voice-privacy-banner"
            className="mt-1 flex w-full flex-col gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-3 py-2.5 text-xs leading-relaxed text-[var(--ink-deep)]"
          >
            <p className="m-0">
              {speechUnsupported
                ? 'Trình duyệt hiện chưa hỗ trợ giọng đọc ngoại tuyến. Bản tin không tự gửi ra ngoài — bạn chỉ nghe bằng giọng đọc đám mây khi chủ động bật tùy chọn ở trên.'
                : 'Thiết bị chưa có giọng tiếng Việt ngoại tuyến. Bản tin không tự gửi ra ngoài — hãy bật “Dùng giọng đọc đám mây (gửi kịch bản tóm tắt)” ở trên nếu bạn đồng ý phát qua giọng đọc ngoài máy.'}
            </p>
            {allowCloudVoice && (
              <p className="m-0 font-semibold text-[var(--jade-ink)]">
                Đã bật giọng đọc đám mây. Nhấn “Nghe bản tin” để phát.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Lưu Nhật Palace + Giờ Hoàng Đạo */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
        <div className="inline-flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="daily-briefing-palace-btn"
            onClick={() => onInspectPalace(briefing.dayBranchIndex)}
            className="inline-flex min-h-[44px] max-w-full items-center gap-1 rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2.5 py-1.5 text-left leading-snug font-semibold text-[var(--vermilion-ink)] hover:opacity-90 cursor-pointer"
          >
            <Compass size={13} aria-hidden="true" className="shrink-0" />
            <span>
              {isPlain
                ? `Trọng tâm hôm nay: Cung ${briefing.luuNhatPalaceName}`
                : `Lưu Nhật: ${briefing.luuNhatPalaceName} (${briefing.luuNhatBranchVi}) · ${briefing.luuNhatMajorStarsVi}`}
            </span>
          </button>
          <TermHelpPopover term="Lưu Nhật là gì?">
            Cung trên lá số đang được kích hoạt mạnh nhất trong hôm nay. Chạm vào nút này để xem chi tiết các sao đang ảnh hưởng trong ngày.
          </TermHelpPopover>
        </div>

        <div className="inline-flex min-w-0 max-w-full flex-wrap items-center gap-1.5 text-[13px] text-[var(--ink-secondary)]">
          <Clock size={13} className="text-[var(--jade-ink)] shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[var(--ink-deep)]">Giờ tốt:</span>
          {briefing.hoangDaoHoursVi.map((h) => (
            <span
              key={h.branchVi}
              data-testid="daily-briefing-good-hour-chip"
              className="mono rounded border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2 py-0.5 text-[13px] leading-snug text-[var(--ink-deep)]"
            >
              {h.branchVi} {h.rangeVi}
            </span>
          ))}
        </div>
      </div>

    </section>
  );
}
