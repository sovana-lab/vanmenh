import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Square } from 'lucide-react';
import type { WebExpertChapter } from '../../types/viewModels';
import { expandChapterToLongForm } from '../../../../../shared/longReading.js';
import { GlossaryText } from '../ui/GlossaryText';

export interface ChapterLongFormProps {
  chapter: WebExpertChapter;
  plain: boolean;
}

/** Pick the best Vietnamese voice available in the current browser (Web Speech API). */
function pickViVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  return (
    voices.find((v) => v.lang?.toLowerCase() === 'vi-vn') ??
    voices.find((v) => v.lang?.toLowerCase().startsWith('vi')) ??
    null
  );
}

/**
 * "Bản luận giải dài" — deterministic long-form prose for one chapter, with an
 * optional read-aloud button (browser TTS, vi-VN voice, zero network / zero cost).
 */
export function ChapterLongForm({ chapter, plain }: ChapterLongFormProps) {
  const paragraphs = useMemo(() => expandChapterToLongForm(chapter), [chapter]);
  const [speaking, setSpeaking] = useState(false);
  const supported =
    typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined';
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    return () => {
      if (utterRef.current && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* ignore */
        }
      }
    };
  }, []);

  const stop = useCallback(() => {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
    utterRef.current = null;
    setSpeaking(false);
  }, []);

  const speak = useCallback(() => {
    if (!supported) return;
    if (speaking) {
      stop();
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const text = [chapter.titleVi, ...paragraphs].join('. ');
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'vi-VN';
      u.rate = 1.0;
      u.pitch = 1.0;
      const voice = pickViVoice();
      if (voice) u.voice = voice;
      u.onend = () => setSpeaking(false);
      u.onerror = () => setSpeaking(false);
      utterRef.current = u;
      setSpeaking(true);
      window.speechSynthesis.speak(u);
    } catch {
      setSpeaking(false);
    }
  }, [chapter.titleVi, paragraphs, speaking, stop, supported]);

  if (paragraphs.length === 0) return null;

  return (
    <section className="mt-4 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          Bản luận giải dài
        </div>
        {supported && (
          <button
            type="button"
            onClick={speak}
            aria-pressed={speaking}
            aria-label={speaking ? 'Dừng đọc' : 'Đọc to chương này'}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
          >
            {speaking ? <Square size={14} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
            <span>{speaking ? 'Dừng đọc' : 'Đọc to'}</span>
          </button>
        )}
      </div>
      {paragraphs.map((para, i) => (
        <p key={i} className="vm-reading-prose">
          {plain ? <GlossaryText text={para} enabled /> : para}
        </p>
      ))}
    </section>
  );
}
