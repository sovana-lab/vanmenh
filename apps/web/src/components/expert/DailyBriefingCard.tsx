import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, Compass, Loader2, Share2, ShieldAlert, Square, Sun, Volume2 } from 'lucide-react';
import { buildDailyPersonalBriefing } from '../../lib/dailyBriefing';
import type { WebFullBundle } from '../../types/viewModels';
import { StoryInsightCardModal } from '../StoryInsightCardModal';
import { TermHelpPopover } from '../ui/term-help-popover';

export interface DailyBriefingCardProps {
  bundle: WebFullBundle;
  onInspectPalace: (branchIndex: number) => void;
  profileName?: string;
}

const DEFAULT_AI_WORKER_URL = 'https://vanmenh-ai.toanhinh1977.workers.dev';

function getWorkerBaseUrl(): string {
  const fromEnv = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_AI_WORKER_URL;
  return (fromEnv && fromEnv.trim()) || DEFAULT_AI_WORKER_URL;
}

export function DailyBriefingCard({ bundle, onInspectPalace, profileName }: DailyBriefingCardProps) {
  const briefing = useMemo(() => buildDailyPersonalBriefing(bundle), [bundle]);
  const [speaking, setSpeaking] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const stopSpeech = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore restricted browser environments
      }
    }
    setSpeaking(false);
  };

  useEffect(() => {
    return () => {
      stopSpeech();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  const speakBrowserFallback = () => {
    if (
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      typeof SpeechSynthesisUtterance === 'undefined'
    ) {
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(briefing.speechScriptVi);
    u.lang = 'vi-VN';
    u.rate = 1;
    u.pitch = 0.92;
    const vi = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (vi) u.voice = vi;
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.speak(u);
    setSpeaking(true);
  };

  const handleToggleVoice = async () => {
    if (speaking) {
      stopSpeech();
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
      audio.onended = () => setSpeaking(false);
      audio.onerror = () => speakBrowserFallback();
      await audio.play();
      setSpeaking(true);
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
      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 mb-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 pb-2.5 border-b border-[var(--border-fine)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--vermilion-ink)]">
              <Sun size={13} aria-hidden="true" />
              Hôm Nay Của Bạn
            </span>
            <span className="mono text-[11px] text-[var(--ink-muted)]">
              · {briefing.weekdayVi}, {briefing.solarDateVi} ({briefing.dayCanChiVi})
            </span>
          </div>
          <p className="m-0 text-[13.5px] font-semibold text-[var(--ink-deep)] leading-snug">
            {briefing.headlineVi}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${toneBadgeClass}`}>
            {briefing.energyToneVi}
          </span>
          <button
            type="button"
            data-testid="daily-briefing-story-btn"
            onClick={() => setStoryModalOpen(true)}
            style={{ minHeight: '44px' }}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2.5 text-xs font-semibold text-[var(--vermilion-ink)] hover:opacity-90 cursor-pointer whitespace-nowrap"
          >
            <Share2 size={13} aria-hidden="true" />
            <span>Tạo thẻ Story 9:16</span>
          </button>
          <button
            type="button"
            data-testid="daily-briefing-voice-btn"
            disabled={loadingAudio}
            onClick={() => void handleToggleVoice()}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-2.5 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap"
          >
            {loadingAudio ? (
              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
            ) : speaking ? (
              <Square size={12} aria-hidden="true" />
            ) : (
              <Volume2 size={13} aria-hidden="true" />
            )}
            <span>{speaking ? 'Dừng' : 'Nghe 30s'}</span>
          </button>
        </div>
      </div>

      {/* Lưu Nhật Palace + Giờ Hoàng Đạo */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            data-testid="daily-briefing-palace-btn"
            onClick={() => onInspectPalace(briefing.dayBranchIndex)}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2.5 font-semibold text-[var(--vermilion-ink)] hover:opacity-90 cursor-pointer"
          >
            <Compass size={13} aria-hidden="true" />
            <span>
              Lưu Nhật: {briefing.luuNhatPalaceName} ({briefing.luuNhatBranchVi}) · {briefing.luuNhatMajorStarsVi}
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
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px] leading-relaxed">
        <div className="rounded-lg border border-[var(--jade-border)] bg-[var(--jade-soft)]/50 p-2.5">
          <div className="flex items-center gap-1 font-semibold text-[var(--jade-ink)] mb-1">
            <CheckCircle2 size={13} aria-hidden="true" />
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
            <ShieldAlert size={13} aria-hidden="true" />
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
