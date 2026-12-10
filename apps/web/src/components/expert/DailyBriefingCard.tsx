import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, Compass, Loader2, Pause, Play, Share2, ShieldAlert, Square, Sun, Volume2 } from 'lucide-react';
import { buildDailyPersonalBriefing } from '../../lib/dailyBriefing';
import { sacredAudio } from '../../lib/sacredAudio';
import {
  ChunkedSpeechPlayer,
  type SpeechPlayerState,
  type SpeechProgress,
} from '../../lib/voiceTts';
import type { ReadingModeId } from '../../lib/readingPrefs';
import type { WebFullBundle } from '../../types/viewModels';
import { StoryInsightCardModal } from '../StoryInsightCardModal';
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
  profileName,
}: DailyBriefingCardProps) {
  const isPlain = readingMode === 'plain';
  const briefing = useMemo(() => buildDailyPersonalBriefing(bundle), [bundle]);
  const [speechState, setSpeechState] = useState<SpeechPlayerState>('idle');
  const [speechMode, setSpeechMode] = useState<'cloud' | 'browser' | null>(null);
  const [speechProgress, setSpeechProgress] = useState<SpeechProgress>({ current: 0, total: 0, percent: 0 });
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const speechPlayerRef = useRef<ChunkedSpeechPlayer | null>(null);

  const ensureSpeechPlayer = () => {
    if (!speechPlayerRef.current) {
      speechPlayerRef.current = new ChunkedSpeechPlayer({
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
        onError: () => {
          setSpeechState('idle');
          setSpeechMode(null);
          setSpeechProgress({ current: 0, total: 0, percent: 0 });
        },
      });
    }
    return speechPlayerRef.current;
  };

  const stopSpeech = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    speechPlayerRef.current?.stop();
    setSpeechState('idle');
    setSpeechMode(null);
    setSpeechProgress({ current: 0, total: 0, percent: 0 });
  };

  useEffect(() => {
    sacredAudio.setDucked(speechState === 'playing');
  }, [speechState]);

  useEffect(() => {
    return () => {
      sacredAudio.setDucked(false);
      speechPlayerRef.current?.dispose();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  const speakBrowserFallback = () => {
    const player = ensureSpeechPlayer();
    if (player.speak(briefing.speechScriptVi, { voice: 'nam-minh', rate: 1 })) {
      setSpeechMode('browser');
      setSpeechState('playing');
    }
  };

  const handleToggleVoice = async () => {
    if (speechState === 'playing') {
      if (speechMode === 'cloud' && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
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
        await audioRef.current.play();
        setSpeechState('playing');
        return;
      }
      if (speechMode === 'browser' && speechPlayerRef.current) {
        speechPlayerRef.current.resume();
        return;
      }
    }

    if (briefing.speechScriptVi.length > 450) {
      speakBrowserFallback();
      return;
    }

    setLoadingAudio(true);
    try {
      const resp = await fetch(`${getWorkerBaseUrl()}/ai/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: briefing.speechScriptVi, voice: 'nam-minh' }),
      });
      if (!resp.ok || !(resp.headers.get('Content-Type') || '').includes('audio')) {
        speakBrowserFallback();
        return;
      }
      const blob = await resp.blob();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      audio.src = url;
      audio.onended = () => {
        setSpeechState('idle');
        setSpeechMode(null);
      };
      audio.onerror = () => speakBrowserFallback();
      await audio.play();
      setSpeechMode('cloud');
      setSpeechState('playing');
    } catch {
      speakBrowserFallback();
    } finally {
      setLoadingAudio(false);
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

        <div className="flex flex-wrap items-center gap-1.5 w-full pt-1">
          <button
            type="button"
            data-testid="daily-briefing-story-btn"
            onClick={() => setStoryModalOpen(true)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2.5 text-xs font-semibold text-[var(--vermilion-ink)] hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Share2 size={13} aria-hidden="true" />
            <span>Tạo thẻ Story 9:16</span>
          </button>
          <button
            type="button"
            data-testid="daily-briefing-voice-btn"
            disabled={loadingAudio}
            onClick={() => void handleToggleVoice()}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-2.5 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap"
          >
            {loadingAudio ? (
              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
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
              className="inline-flex min-h-[36px] w-[36px] items-center justify-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <Square size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Lưu Nhật Palace + Giờ Hoàng Đạo */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
        <div className="inline-flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="daily-briefing-palace-btn"
            onClick={() => onInspectPalace(briefing.dayBranchIndex)}
            className="inline-flex min-h-[32px] max-w-full items-center gap-1 rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2.5 py-1 text-left leading-snug font-semibold text-[var(--vermilion-ink)] hover:opacity-90 cursor-pointer"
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

        <div className="inline-flex flex-wrap items-center gap-1 text-[11.5px] text-[var(--ink-secondary)]">
          <Clock size={12} className="text-[var(--jade-ink)] shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[var(--ink-deep)]">Giờ tốt:</span>
          {briefing.hoangDaoHoursVi.map((h) => (
            <span
              key={h.branchVi}
              className="mono rounded border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-1.5 py-0.5 text-[11px]"
            >
              {h.branchVi} {h.rangeVi}
            </span>
          ))}
        </div>
      </div>

      {/* Do / Avoid */}
      <div className="mt-3 grid grid-cols-1 @md:grid-cols-2 gap-2.5 text-[12.5px] leading-relaxed">
        <div className="rounded-lg border border-[var(--jade-border)] bg-[var(--jade-soft)]/50 p-2.5">
          <div className="flex items-center gap-1 font-semibold text-[var(--jade-ink)] mb-1">
            <CheckCircle2 size={13} aria-hidden="true" className="shrink-0" />
            <span>Nên làm hôm nay</span>
          </div>
          <ul className="m-0 pl-4 space-y-1 text-[var(--ink-deep)]">
            {briefing.doListVi.slice(0, 2).map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)]/50 p-2.5">
          <div className="flex items-center gap-1 font-semibold text-[var(--vermilion-ink)] mb-1">
            <ShieldAlert size={13} aria-hidden="true" className="shrink-0" />
            <span>Cần lưu tâm</span>
          </div>
          <ul className="m-0 pl-4 space-y-1 text-[var(--ink-deep)]">
            {briefing.avoidListVi.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
      <StoryInsightCardModal
        isOpen={storyModalOpen}
        bundle={bundle}
        briefing={briefing}
        profileName={profileName}
        onClose={() => setStoryModalOpen(false)}
      />
    </section>
  );
}
