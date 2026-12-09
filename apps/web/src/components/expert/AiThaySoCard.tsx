import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Sparkles, Square, Volume2 } from 'lucide-react';
import type { WebExpertReportViewModel, WebFullBundle } from '../../types/viewModels';

export interface AiThaySoCardProps {
  bundle: WebFullBundle;
  report: WebExpertReportViewModel;
}

const DEFAULT_AI_WORKER_URL = 'https://vanmenh-ai.toanhinh1977.workers.dev';

const QUICK_TOPICS = [
  { id: 'overview', label: 'Tổng quan cốt cách' },
  { id: 'career', label: 'Sự nghiệp & Tài lộc' },
  { id: 'love', label: 'Tình duyên & Gia đạo' },
  { id: 'caution', label: 'Sao hung & cách hóa giải' },
] as const;

function getWorkerBaseUrl(): string {
  const fromEnv = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_AI_WORKER_URL;
  return (fromEnv && fromEnv.trim()) || DEFAULT_AI_WORKER_URL;
}

function buildCompactChartSummary(bundle: WebFullBundle, report: WebExpertReportViewModel): string {
  const sheet = bundle.activeSheet;
  const lunar = bundle.temporal.lunarActive;
  const lines: string[] = [
    `Phái: ${sheet.siloLabelVi} | ${sheet.yinYangLabelVi ?? ''} | ${sheet.napAmVi} | ${sheet.cucNameVi}`,
    `Âm lịch: ${lunar.lunarDay}/${lunar.lunarMonth}/${lunar.lunarYear} | Giờ ${bundle.temporal.trueSolarTime.shichenBranchVi}`,
  ];
  if (sheet.luuNienSummary) {
    lines.push(
      `Lưu Niên ${sheet.luuNienSummary.targetYear} (${sheet.luuNienSummary.yearCanChiVi}, ${sheet.luuNienSummary.nominalAge} tuổi Âm).`,
    );
  }
  const keyPalaces = ['Mệnh', 'Quan Lộc', 'Tài Bạch', 'Phu Thê', 'Phúc Đức', 'Thiên Di', 'Điền Trạch', 'Tật Ách'];
  for (const p of sheet.palacesByBranch) {
    if (!keyPalaces.includes(p.palaceName) && !p.isMenh && !p.isThan) continue;
    const majors =
      p.majorStars.length > 0
        ? p.majorStars
            .map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}${s.sihuaTransform ? `[${s.sihuaTransform}]` : ''}`)
            .join(', ')
        : `Vô Chính Diệu (mượn ${p.borrowedMajorStars.map((s) => s.name).join(', ')})`;
    const minors = p.minorStars
      .map((s) => `${s.name}${s.sihuaTransform ? `[${s.sihuaTransform}]` : ''}`)
      .slice(0, 12)
      .join(', ');
    lines.push(
      `Cung ${p.palaceName}${p.isThan ? ' (Thân)' : ''} [${p.stemVi} ${p.branchVi}, ĐH ${p.daiHanStartAge}-${p.daiHanEndAge}]: Chính=${majors}; Phụ=${minors}; Vòng=${p.thaiTueLabel}/${p.trangSinhLabel}${p.tuanTrung ? '/Tuần' : ''}${p.trietLo ? '/Triệt' : ''}.`,
    );
  }
  if (report.headline?.oneMinuteVerdictVi) {
    lines.push(`Nhận định tất định: ${report.headline.oneMinuteVerdictVi}`);
  }
  return lines.join('\n').slice(0, 5800);
}

function renderFormattedReading(markdown: string) {
  const paragraphs = markdown
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="flex flex-col gap-2.5 text-[14.5px] leading-relaxed text-[var(--ink-deep)]">
      {paragraphs.map((block, idx) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const isBulletList = lines.every((l) => /^[-•*]\s+/.test(l));
        if (isBulletList) {
          return (
            <ul key={idx} className="vm-bullet-list my-0">
              {lines.map((l, li) => (
                <li key={li}>{renderInlineBold(l.replace(/^[-•*]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="m-0">
            {renderInlineBold(block.replace(/\n/g, ' '))}
          </p>
        );
      })}
    </div>
  );
}

function renderInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="text-[var(--ink-deep)] font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function AiThaySoCard({ bundle, report }: AiThaySoCardProps) {
  const [selectedTopic, setSelectedTopic] = useState<string>(QUICK_TOPICS[0].label);
  const [question, setQuestion] = useState('');
  const [tone, setTone] = useState<'thay-so' | 'chuyen-gia'>('thay-so');
  const [voice, setVoice] = useState<'nam-minh' | 'hoai-my'>('nam-minh');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiReading, setAiReading] = useState<string | null>(null);
  const [aiSpeechText, setAiSpeechText] = useState<string | null>(null);
  const [aiModel, setAiModel] = useState<string | null>(null);

  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [ttsRate, setTtsRate] = useState<1 | 1.2>(1);
  const [ttsEngineLabel, setTtsEngineLabel] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    setTtsPlaying(false);
  };

  useEffect(() => {
    stopAudio();
    setAiReading(null);
    setAiSpeechText(null);
    setAiError(null);
    setAiModel(null);
  }, [bundle.chartSha256]);

  useEffect(() => {
    return () => {
      stopAudio();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  const handleSynthesize = async () => {
    stopAudio();
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch(`${getWorkerBaseUrl()}/ai/synthesize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chartSummary: buildCompactChartSummary(bundle, report),
          focusTopic: selectedTopic,
          question: question.trim() || undefined,
          tone,
        }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        readingMarkdown?: string;
        speechText?: string;
        model?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.readingMarkdown) {
        throw new Error(data.error || 'Không thể kết nối Thầy Số AI lúc này.');
      }
      setAiReading(data.readingMarkdown);
      setAiSpeechText(data.speechText || data.readingMarkdown);
      setAiModel(data.model || 'Cloudflare Workers AI');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi kết nối Thầy Số AI.');
    } finally {
      setAiLoading(false);
    }
  };

  const playBrowserFallback = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setAiError('Trình duyệt không hỗ trợ giọng đọc dự phòng.');
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'vi-VN';
    utter.rate = ttsRate === 1.2 ? 1.12 : 0.92;
    utter.pitch = voice === 'nam-minh' ? 0.88 : 1.02;
    utter.onend = () => setTtsPlaying(false);
    utter.onerror = () => setTtsPlaying(false);
    setTtsEngineLabel('Giọng trình duyệt (vi-VN)');
    setTtsPlaying(true);
    window.speechSynthesis.speak(utter);
  };

  const handlePlayVoice = async () => {
    if (ttsPlaying) {
      if (audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setTtsPlaying(false);
        return;
      }
      stopAudio();
      return;
    }

    const fallbackDeterministicText = report.headline
      ? `${report.headline.archetypeTitleVi}. ${report.headline.oneMinuteVerdictVi} ${report.headline.cucMenhPlainVi}`
      : '';
    const textToSpeak = (aiSpeechText || fallbackDeterministicText).trim();
    if (!textToSpeak) return;

    setTtsLoading(true);
    setAiError(null);
    try {
      const resp = await fetch(`${getWorkerBaseUrl()}/ai/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSpeak,
          voice,
        }),
      });
      if (!resp.ok || !(resp.headers.get('Content-Type') || '').includes('audio')) {
        throw new Error('TTS worker fallback');
      }
      const engine = resp.headers.get('X-VanMenh-Tts-Engine') || 'edge-vi';
      const blob = await resp.blob();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;

      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      audio.src = url;
      audio.playbackRate = ttsRate;
      audio.onended = () => setTtsPlaying(false);
      audio.onerror = () => {
        setTtsPlaying(false);
        playBrowserFallback(textToSpeak);
      };
      setTtsEngineLabel(engine.startsWith('edge') ? 'Giọng Neural Thầy Số' : 'Giọng đọc tiếng Việt');
      await audio.play();
      setTtsPlaying(true);
    } catch {
      playBrowserFallback(textToSpeak);
    } finally {
      setTtsLoading(false);
    }
  };

  const toggleRate = () => {
    const next: 1 | 1.2 = ttsRate === 1 ? 1.2 : 1;
    setTtsRate(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  return (
    <section
      aria-labelledby="ai-thay-so-heading"
      data-testid="ai-thay-so-card"
      className="vm-print-hide rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--vermilion-ink)]">
            THẦY SỐ AI · CLOUDFLARE WORKERS AI &amp; GIỌNG NÓI
          </p>
          <h3 id="ai-thay-so-heading" className="m-0 font-display text-lg font-bold text-[var(--ink-deep)]">
            Luận Giải Chuyên Sâu &amp; Nghe Giọng Thầy Số
          </h3>
          <p className="mt-1 mb-0 text-[13px] text-[var(--ink-secondary)]">
            AI chỉ đọc đúng dữ liệu sao đã an tất định (0 bịa sao), kèm giọng đọc tiếng Việt trầm ấm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Văn phong luận giải"
            value={tone}
            onChange={(e) => setTone(e.target.value === 'chuyen-gia' ? 'chuyen-gia' : 'thay-so')}
            className="h-[36px] rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2 text-xs font-medium text-[var(--ink-deep)]"
          >
            <option value="thay-so">Văn phong Thầy Số</option>
            <option value="chuyen-gia">Văn phong Chuyên gia</option>
          </select>
          <select
            aria-label="Giọng đọc Thầy Số"
            value={voice}
            onChange={(e) => setVoice(e.target.value === 'hoai-my' ? 'hoai-my' : 'nam-minh')}
            className="h-[36px] rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2 text-xs font-medium text-[var(--ink-deep)]"
          >
            <option value="nam-minh">Giọng Nam trầm</option>
            <option value="hoai-my">Giọng Nữ dịu</option>
          </select>
        </div>
      </div>

      {/* Quick topic chips */}
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Chủ đề luận giải nhanh">
        {QUICK_TOPICS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={selectedTopic === t.label}
            onClick={() => setSelectedTopic(t.label)}
            className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer ${
              selectedTopic === t.label
                ? 'border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                : 'border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Optional custom question + action buttons */}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Câu hỏi riêng (tuỳ chọn), vd: Năm nay có nên đổi việc không?"
          className="h-[44px] flex-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)]"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleSynthesize}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[var(--vermilion-anchor)] px-4 py-2 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {aiLoading ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
            <span>{aiLoading ? 'Đang luận giải…' : 'Luận giải AI'}</span>
          </button>

          <button
            type="button"
            disabled={ttsLoading}
            onClick={handlePlayVoice}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {ttsLoading ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : ttsPlaying ? (
              <Pause size={15} aria-hidden="true" />
            ) : (
              <Volume2 size={15} aria-hidden="true" />
            )}
            <span>{ttsLoading ? 'Đang tạo giọng…' : ttsPlaying ? 'Tạm dừng' : 'Nghe Thầy luận'}</span>
          </button>

          {ttsPlaying && (
            <>
              <button
                type="button"
                onClick={toggleRate}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-xs font-semibold text-[var(--ink-deep)] cursor-pointer"
                title="Đổi tốc độ đọc"
              >
                {ttsRate}×
              </button>
              <button
                type="button"
                onClick={stopAudio}
                aria-label="Dừng đọc"
                className="inline-flex min-h-[44px] w-[44px] items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] cursor-pointer"
              >
                <Square size={14} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>

      {aiError && (
        <p className="mt-2.5 mb-0 rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-3 py-2 text-xs text-[var(--vermilion-ink)]">
          {aiError}
        </p>
      )}

      {aiReading && (
        <div className="mt-4 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-3.5 sm:p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-fine)] pb-2 text-[11px] text-[var(--ink-muted)]">
            <span className="font-semibold text-[var(--ink-secondary)]">Chủ đề: {selectedTopic}</span>
            <span className="mono">
              {aiModel?.replace('@cf/', '')}
              {ttsEngineLabel ? ` · ${ttsEngineLabel}` : ''}
            </span>
          </div>
          {renderFormattedReading(aiReading)}
        </div>
      )}
    </section>
  );
}
