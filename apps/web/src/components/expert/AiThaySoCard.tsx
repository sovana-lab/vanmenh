import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, Sparkles, Square, Volume2 } from 'lucide-react';
import type { ReadingModeId } from '../../lib/readingPrefs';
import { sacredAudio } from '../../lib/sacredAudio';
import { getTurnstileToken } from '../../lib/turnstile';
import {
  buildFullReportSpeechText,
  ChunkedSpeechPlayer,
  stripMarkdownForSpeech,
  type SpeechPlayerState,
  type SpeechProgress,
  type VoiceAvailabilityStatus,
} from '../../lib/voiceTts';
import type { WebExpertReportViewModel, WebFullBundle } from '../../types/viewModels';
import { GlossaryText } from '../ui/GlossaryText';

export interface ExternalAiQuestion {
  text: string;
  nonce: number;
}

export const AiExternalQuestionContext = createContext<ExternalAiQuestion | null>(null);

export interface AiThaySoCardProps {
  bundle: WebFullBundle;
  report: WebExpertReportViewModel;
  readingMode?: ReadingModeId;
  externalQuestion?: ExternalAiQuestion | null;
}

const DEFAULT_AI_WORKER_URL = 'https://vanmenh-ai.toanhinh1977.workers.dev';

const QUICK_TOPICS = [
  { id: 'overview', label: 'Tổng quan cốt cách' },
  { id: 'annual_monthly', label: 'Hạn năm & Hạn tháng' },
  { id: 'career', label: 'Sự nghiệp & Tài lộc' },
  { id: 'love', label: 'Tình duyên & Gia đạo' },
  { id: 'caution', label: 'Sao hung & cách hóa giải' },
] as const;

function getWorkerBaseUrl(): string {
  const fromEnv = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_AI_WORKER_URL;
  return (fromEnv && fromEnv.trim()) || DEFAULT_AI_WORKER_URL;
}

function isAbortError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    (err as { name?: unknown }).name === 'AbortError'
  );
}

function createAbortError(): DOMException {
  return typeof DOMException !== 'undefined'
    ? new DOMException('The operation was aborted.', 'AbortError')
    : (Object.assign(new Error('The operation was aborted.'), { name: 'AbortError' }) as unknown as DOMException);
}

function raceWithAbort<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    return Promise.reject(createAbortError());
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      reject(createAbortError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      },
    );
  });
}

function buildReadingModeDirective(readingMode: ReadingModeId): string {
  if (readingMode === 'expert') {
    return [
      '[CHẾ ĐỘ ĐỌC: CHUYÊN SÂU — CẤU TRÚC HỌC THUẬT 4 PHẦN]',
      'Trình bày đúng 4 mục rõ ràng:',
      '1. Cách cục & Miếu/Vượng/Đắc/Hãm của Chính tinh/Phụ tinh chủ chốt;',
      '2. Tam Phương Tứ Chính & Tứ Hóa 4 tầng (Bản Mệnh / Đại Hạn / Lưu Niên / Lưu Nguyệt) cùng Tuần-Triệt;',
      '3. Căn cứ cổ thư (Tử Vi Đẩu Số Toàn Thư / Tam Hợp Phái / Đẩu Số Tuyên Vi) — chỉ trích dẫn nguyên lý phù hợp sao đã an;',
      '4. Định hướng hành động & cách hóa giải thực tế.',
    ].join(' ');
  }
  return [
    '[CHẾ ĐỘ ĐỌC: DỄ HIỂU — CHỐNG LAN MAN]',
    'Trả lời tối đa 4 gạch đầu dòng súc tích bằng tiếng Việt đời thường, thẳng vào ý chính và việc nên làm ngay.',
    'TUYỆT ĐỐI KHÔNG liệt kê danh sách sao dài dòng hay dùng thuật ngữ Hán-Việt chưa giải thích (nếu bắt buộc nhắc, dịch ngay sang ý nghĩa thực tế).',
  ].join(' ');
}

function buildCompactChartSummary(
  bundle: WebFullBundle,
  report: WebExpertReportViewModel,
  readingMode: ReadingModeId,
): string {
  const sheet = bundle.activeSheet;
  const lunar = bundle.temporal.lunarActive;
  const yearCanChi = bundle.temporal.pillars?.lunarYearPillar?.labelVi?.trim() ?? '';
  const lines: string[] = [
    buildReadingModeDirective(readingMode),
    `Phái: ${sheet.siloLabelVi} | ${sheet.yinYangLabelVi ?? ''} | ${sheet.napAmVi} | ${sheet.cucNameVi}`,
    yearCanChi ? `Năm Âm lịch: ${lunar.lunarYear} (${yearCanChi})` : `Năm Âm lịch: ${lunar.lunarYear}`,
  ];
  if (report.annualTransitSummary) {
    const ats = report.annualTransitSummary;
    const atsSummary = readingMode === 'plain' ? ats.plainSummaryVi : ats.expertSummaryVi;
    lines.push(
      `Tổng quan Lưu Niên ${ats.targetYear} (${ats.yearCanChiVi}, ${ats.nominalAge} tuổi): Lưu Niên cung ${ats.luuNienPalaceName} (${ats.luuNienBranchVi}), Tiểu Hạn cung ${ats.tieuHanPalaceName} (${ats.tieuHanBranchVi}). ${atsSummary}`,
    );
  } else if (sheet.luuNienSummary) {
    const lnPalace = sheet.palacesByBranch[sheet.luuNienSummary.luuNienPalaceBranch];
    const thPalace = sheet.palacesByBranch[sheet.luuNienSummary.tieuHanPalaceBranch];
    const lnSihua = sheet.luuNienSihua
      .map((sh) => `${sh.transform}: ${sh.starName} (${sh.palaceName})`)
      .join('; ');
    lines.push(
      `Lưu Niên ${sheet.luuNienSummary.targetYear} (${sheet.luuNienSummary.yearCanChiVi}, ${sheet.luuNienSummary.nominalAge} tuổi Âm): cung Lưu Niên ${lnPalace?.palaceName ?? ''} (${lnPalace?.branchVi ?? ''}), Tiểu Hạn ${thPalace?.palaceName ?? ''} (${thPalace?.branchVi ?? ''})${lnSihua ? ` | Lưu Niên Tứ Hóa: ${lnSihua}` : ''}.`,
    );
  }
  if (report.monthlyWave && report.monthlyWave.length > 0) {
    const peaks = report.monthlyWave.filter((m) => m.tag === 'DINH_LOC').map((m) => `T${m.lunarMonth}(${m.palaceName}, ${m.score}đ)`);
    const lows = report.monthlyWave.filter((m) => m.tag === 'DAY_HAN').map((m) => `T${m.lunarMonth}(${m.palaceName}, ${m.score}đ)`);
    const monthDigest = report.monthlyWave
      .map((m) => `T${m.lunarMonth}:${m.palaceName}(${m.score}đ${m.sihuaTags.length ? `,${m.sihuaTags.slice(0, 2).join('/')}` : ''})`)
      .join(' | ');
    lines.push(
      `12 Lưu Nguyệt năm ${report.targetYear}: Đỉnh Lộc=${peaks.join(', ') || '—'}; Đáy Hạn=${lows.join(', ') || '—'}. Nhịp 12 tháng: ${monthDigest}.`,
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
      .slice(0, 14)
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

function renderInlineBold(text: string, enableGlossary: boolean) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="text-[var(--ink-deep)] font-semibold">
          <GlossaryText text={part.slice(2, -2)} enabled={enableGlossary} />
        </strong>
      );
    }
    return (
      <span key={i}>
        <GlossaryText text={part} enabled={enableGlossary} />
      </span>
    );
  });
}

function renderFormattedReading(markdown: string, enableGlossary: boolean) {
  const normalized = markdown
    .replace(/(\*\*[^*]+:\*\*|\*\*[^*]+\*\*:)\s*-\s+/g, '$1\n- ')
    .replace(/\s+-\s+(?=[A-ZÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠƯẠ-Ỹ])/g, '\n- ');

  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="flex flex-col gap-3 text-[14.5px] leading-relaxed text-[var(--ink-deep)]">
      {paragraphs.map((block, idx) => {
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        const bulletStart = lines.findIndex((l) => /^[-•*]\s+/.test(l));
        if (bulletStart >= 0) {
          const intro = lines.slice(0, bulletStart);
          const bullets = lines.slice(bulletStart);
          return (
            <div key={idx} className="flex flex-col gap-1.5">
              {intro.length > 0 && (
                <p className="m-0">{renderInlineBold(intro.join(' '), enableGlossary)}</p>
              )}
              <ul className="vm-bullet-list my-0">
                {bullets.map((l, li) => (
                  <li key={li}>{renderInlineBold(l.replace(/^[-•*]\s+/, ''), enableGlossary)}</li>
                ))}
              </ul>
            </div>
          );
        }
        return (
          <p key={idx} className="m-0">
            {renderInlineBold(block.replace(/\n/g, ' '), enableGlossary)}
          </p>
        );
      })}
    </div>
  );
}

export function AiThaySoCard({
  bundle,
  report,
  readingMode = 'plain',
  externalQuestion = null,
}: AiThaySoCardProps) {
  const isPlain = readingMode === 'plain';
  const ctxExternalQuestion = useContext(AiExternalQuestionContext);
  const activeExternalQuestion = externalQuestion ?? ctxExternalQuestion;
  const lastExternalNonceRef = useRef<number | null>(null);
  const questionInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedTopic, setSelectedTopic] = useState<string>(QUICK_TOPICS[0].label);
  const [question, setQuestion] = useState('');
  const [tone, setTone] = useState<'thay-so' | 'chuyen-gia'>('thay-so');
  const [voice, setVoice] = useState<'nam-minh' | 'hoai-my'>('nam-minh');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiReading, setAiReading] = useState<string | null>(null);
  const [aiSpeechText, setAiSpeechText] = useState<string | null>(null);

  const [ttsLoading, setTtsLoading] = useState(false);
  const [ttsState, setTtsState] = useState<SpeechPlayerState>('idle');
  const [ttsMode, setTtsMode] = useState<'cloud' | 'browser' | null>(null);
  const [ttsRate, setTtsRate] = useState<1 | 1.2>(1);
  const [ttsProgress, setTtsProgress] = useState<SpeechProgress>({ current: 0, total: 0, percent: 0 });
  const [allowCloudVoice, setAllowCloudVoice] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<VoiceAvailabilityStatus | null>(null);
  const [showVoicePrivacyBanner, setShowVoicePrivacyBanner] = useState(false);
  const [speechUnsupported, setSpeechUnsupported] = useState(false);

  const allowCloudVoiceRef = useRef(false);
  const isMountedRef = useRef(true);
  const activeChartShaRef = useRef(bundle.chartSha256);
  const activeVoiceRef = useRef(voice);
  const synthesizeAbortRef = useRef<AbortController | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const speechPlayerRef = useRef<ChunkedSpeechPlayer | null>(null);
  const playbackSeqRef = useRef(0);
  const isResumingRef = useRef(false);

  activeVoiceRef.current = voice;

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
        duckSourceId: 'ai-thay-so-browser',
        onStateChange: (nextState) => {
          setTtsState(nextState);
          if (nextState === 'idle') {
            setTtsMode(null);
          }
        },
        onProgress: (progress) => {
          setTtsProgress(progress);
        },
        onEnd: () => {
          setTtsState('idle');
          setTtsMode(null);
          setTtsProgress({ current: 0, total: 0, percent: 0 });
        },
        onError: (msg) => {
          setTtsState('idle');
          setTtsMode(null);
          setTtsProgress({ current: 0, total: 0, percent: 0 });
          setAiError(msg);
        },
        onVoiceStatusChange: (status) => {
          setVoiceStatus(status);
          if (status === 'local-available' || status === 'remote-allowed') {
            setShowVoicePrivacyBanner(false);
            setSpeechUnsupported(false);
          } else if (status === 'remote-opt-in-required') {
            setShowVoicePrivacyBanner(true);
            setSpeechUnsupported(false);
            setTtsState('idle');
            setTtsMode(null);
            setTtsProgress({ current: 0, total: 0, percent: 0 });
          }
        },
      });
    }
    return speechPlayerRef.current;
  };

  const stopAudio = () => {
    playbackSeqRef.current += 1;
    isResumingRef.current = false;
    abortTts();
    setTtsLoading(false);
    releaseCloudAudio(true);
    speechPlayerRef.current?.stop();
    sacredAudio.setDucked(false, 'ai-thay-so');
    setTtsState('idle');
    setTtsMode(null);
    setTtsProgress({ current: 0, total: 0, percent: 0 });
  };

  const speakWithBrowserFallback = (
    text: string,
    allowRemote: boolean = allowCloudVoiceRef.current,
  ): boolean => {
    const player = ensureSpeechPlayer();
    const started = player.speak(text, {
      voice,
      rate: ttsRate,
      allowRemoteVoice: allowRemote,
    });
    if (started) {
      setTtsMode('browser');
      setTtsState('playing');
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
    setAiError(null);
    if (!nextAllowed) {
      abortTts();
      setTtsLoading(false);
      if (
        ttsState !== 'idle' &&
        (ttsMode === 'cloud' || voiceStatus !== 'local-available')
      ) {
        stopAudio();
        releaseCloudAudio(true);
      } else if (audioUrlRef.current) {
        releaseCloudAudio(true);
      }
    }
  };

  useEffect(() => {
    if (
      activeExternalQuestion &&
      activeExternalQuestion.nonce !== lastExternalNonceRef.current &&
      activeExternalQuestion.text.trim()
    ) {
      lastExternalNonceRef.current = activeExternalQuestion.nonce;
      setQuestion(activeExternalQuestion.text);
      questionInputRef.current?.focus();
    }
  }, [activeExternalQuestion]);

  const abortSynthesize = () => {
    if (synthesizeAbortRef.current) {
      synthesizeAbortRef.current.abort();
      synthesizeAbortRef.current = null;
    }
  };

  useEffect(() => {
    sacredAudio.setDucked(ttsState === 'playing', 'ai-thay-so');
  }, [ttsState]);

  useEffect(() => {
    activeChartShaRef.current = bundle.chartSha256;
    abortSynthesize();
    abortTts();
    setTtsLoading(false);
    stopAudio();
    releaseCloudAudio(true);
    setAiLoading(false);
    setAiReading(null);
    setAiSpeechText(null);
    setAiError(null);
    setShowVoicePrivacyBanner(false);
  }, [bundle.chartSha256]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      playbackSeqRef.current += 1;
      abortSynthesize();
      abortTts();
      sacredAudio.setDucked(false, 'ai-thay-so');
      speechPlayerRef.current?.dispose();
      releaseCloudAudio(true);
    };
  }, []);

  const handleSynthesize = async () => {
    const requestChartSha = bundle.chartSha256;
    abortSynthesize();
    const controller = new AbortController();
    synthesizeAbortRef.current = controller;
    const { signal } = controller;
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15_000);
    const clearAbortTimer = () => clearTimeout(timeoutId);
    signal.addEventListener('abort', clearAbortTimer, { once: true });

    stopAudio();
    setAiLoading(true);
    setAiError(null);
    try {
      const turnstileToken = await getTurnstileToken('ai_synthesize', signal);
      if (signal.aborted || !isMountedRef.current || activeChartShaRef.current !== requestChartSha) {
        return;
      }

      const resp = await fetch(`${getWorkerBaseUrl()}/ai/synthesize`, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/json',
          ...(turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : {}),
        },
        body: JSON.stringify({
          chartSummary: buildCompactChartSummary(bundle, report, readingMode),
          focusTopic: selectedTopic,
          question: question.trim() || undefined,
          tone,
        }),
      });
      if (signal.aborted || !isMountedRef.current || activeChartShaRef.current !== requestChartSha) {
        return;
      }

      const rawData = await raceWithAbort(resp.json(), signal).catch((parseErr: unknown) => {
        if (signal.aborted || isAbortError(parseErr)) {
          throw parseErr;
        }
        return null;
      });
      if (signal.aborted || !isMountedRef.current || activeChartShaRef.current !== requestChartSha) {
        return;
      }

      const data =
        rawData && typeof rawData === 'object' && !Array.isArray(rawData)
          ? (rawData as {
              ok?: boolean;
              readingMarkdown?: string;
              speechText?: string;
              error?: string;
            })
          : null;
      if (!resp.ok || !data || !data.ok || !data.readingMarkdown) {
        throw new Error(
          (typeof data?.error === 'string' && data.error) ||
            'Hệ thống luận giải đang bận, vui lòng thử lại sau.',
        );
      }
      setAiReading(data.readingMarkdown);
      setAiSpeechText(data.speechText || data.readingMarkdown);
    } catch (err) {
      if (
        !isMountedRef.current ||
        activeChartShaRef.current !== requestChartSha ||
        (!timedOut && (signal.aborted || isAbortError(err)))
      ) {
        return;
      }
      setAiError(
        timedOut
          ? 'Kết nối luận giải quá thời gian chờ, vui lòng thử lại sau.'
          : err instanceof Error
            ? err.message
            : 'Không thể kết nối lúc này.',
      );
    } finally {
      clearAbortTimer();
      signal.removeEventListener('abort', clearAbortTimer);
      const isLatest = synthesizeAbortRef.current === controller;
      if (isLatest) {
        synthesizeAbortRef.current = null;
      }
      if (isMountedRef.current && (isLatest || !signal.aborted)) {
        setAiLoading(false);
      }
    }
  };

  const resolveFullSpeechText = (): string => {
    const cleanedAiReading = aiReading ? stripMarkdownForSpeech(aiReading) : '';
    const cleanedAiSpeech = aiSpeechText ? stripMarkdownForSpeech(aiSpeechText) : '';
    if (cleanedAiReading || cleanedAiSpeech) {
      return cleanedAiReading.length >= cleanedAiSpeech.length ? cleanedAiReading : cleanedAiSpeech;
    }
    return buildFullReportSpeechText(report);
  };

  const handlePlayVoice = async () => {
    if (ttsState === 'playing') {
      if (ttsMode === 'cloud' && audioRef.current) {
        playbackSeqRef.current += 1;
        if (!audioRef.current.paused) {
          audioRef.current.pause();
        }
        sacredAudio.setDucked(false, 'ai-thay-so');
        setTtsState('paused');
        return;
      }
      if (ttsMode === 'browser' && speechPlayerRef.current) {
        speechPlayerRef.current.pause();
        return;
      }
      stopAudio();
      return;
    }

    if (ttsState === 'paused') {
      if (ttsMode === 'cloud' && audioRef.current) {
        if (isResumingRef.current) return;
        isResumingRef.current = true;
        const resumeChartSha = activeChartShaRef.current;
        const resumeVoice = activeVoiceRef.current;
        const resumeSeq = ++playbackSeqRef.current;
        const audio = audioRef.current;
        try {
          await audio.play();
          if (
            playbackSeqRef.current !== resumeSeq ||
            !isMountedRef.current ||
            !allowCloudVoiceRef.current ||
            activeChartShaRef.current !== resumeChartSha ||
            activeVoiceRef.current !== resumeVoice
          ) {
            audio.pause();
            sacredAudio.setDucked(false, 'ai-thay-so');
            return;
          }
          sacredAudio.setDucked(true, 'ai-thay-so');
          setTtsState('playing');
        } catch {
          if (
            playbackSeqRef.current !== resumeSeq ||
            !isMountedRef.current ||
            activeChartShaRef.current !== resumeChartSha ||
            activeVoiceRef.current !== resumeVoice
          ) {
            return;
          }
          sacredAudio.setDucked(false, 'ai-thay-so');
          setTtsState('idle');
          setTtsMode(null);
          setTtsProgress({ current: 0, total: 0, percent: 0 });
          setAiError('Không phát được âm thanh trên trình duyệt này.');
        } finally {
          if (playbackSeqRef.current === resumeSeq) {
            isResumingRef.current = false;
          }
        }
        return;
      }
      if (ttsMode === 'browser' && speechPlayerRef.current) {
        speechPlayerRef.current.resume();
        return;
      }
    }

    const textToSpeak = resolveFullSpeechText().trim();
    if (!textToSpeak) return;

    setAiError(null);

    // CWE-359 privacy guard: default to local-only Web Speech synthesis.
    // Never POST reading text to remote /ai/tts without explicit user opt-in.
    if (!allowCloudVoiceRef.current) {
      speakWithBrowserFallback(textToSpeak, false);
      return;
    }

    // For full-passage readings (>450 chars), use chunked Web Speech directly so
    // the entire passage is spoken from start to finish without cloud 30-40s truncation.
    if (textToSpeak.length > 450) {
      if (!speakWithBrowserFallback(textToSpeak, true)) {
        setAiError('Trình duyệt này chưa hỗ trợ đọc giọng nói.');
      }
      return;
    }

    const requestChartSha = bundle.chartSha256;
    const requestVoice = voice;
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

    setTtsLoading(true);
    try {
      const resp = await fetch(`${getWorkerBaseUrl()}/ai/tts`, {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSpeak,
          voice: requestVoice,
        }),
      });
      if (
        signal.aborted ||
        playbackSeqRef.current !== playSeq ||
        !isMountedRef.current ||
        !allowCloudVoiceRef.current ||
        activeChartShaRef.current !== requestChartSha ||
        activeVoiceRef.current !== requestVoice
      ) {
        return;
      }
      if (!resp.ok || !(resp.headers.get('Content-Type') || '').includes('audio')) {
        const rawErr = await raceWithAbort(resp.json(), signal).catch((parseErr: unknown) => {
          if (signal.aborted || isAbortError(parseErr)) {
            throw parseErr;
          }
          return null;
        });
        const errMsg =
          rawErr &&
          typeof rawErr === 'object' &&
          !Array.isArray(rawErr) &&
          typeof (rawErr as { error?: unknown }).error === 'string'
            ? (rawErr as { error: string }).error
            : '';
        throw new Error(errMsg || 'Giọng đọc Thầy Số tạm thời chưa sẵn sàng.');
      }
      const blob = await raceWithAbort(resp.blob(), signal);
      if (
        signal.aborted ||
        playbackSeqRef.current !== playSeq ||
        !isMountedRef.current ||
        !allowCloudVoiceRef.current ||
        activeChartShaRef.current !== requestChartSha ||
        activeVoiceRef.current !== requestVoice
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
      audio.playbackRate = ttsRate;
      audio.onpause = () => {
        if (audio.ended || !isMountedRef.current) return;
        if (audioRef.current !== audio || audioUrlRef.current !== url) return;
        sacredAudio.setDucked(false, 'ai-thay-so');
        setTtsState('paused');
      };
      audio.onplay = () => {
        if (!isMountedRef.current || !allowCloudVoiceRef.current) return;
        if (audioRef.current !== audio || audioUrlRef.current !== url) return;
        sacredAudio.setDucked(true, 'ai-thay-so');
        setTtsMode('cloud');
        setTtsState('playing');
      };
      audio.onended = () => {
        if (audioRef.current !== audio || audioUrlRef.current !== url) return;
        playbackSeqRef.current += 1;
        releaseCloudAudio(true);
        sacredAudio.setDucked(false, 'ai-thay-so');
        if (!isMountedRef.current) return;
        setTtsState('idle');
        setTtsMode(null);
        setTtsProgress({ current: 0, total: 0, percent: 0 });
      };
      audio.onerror = () => {
        if (audioRef.current !== audio || audioUrlRef.current !== url) return;
        playbackSeqRef.current += 1;
        sacredAudio.setDucked(false, 'ai-thay-so');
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
        setTtsState('idle');
        setTtsMode(null);
        setTtsProgress({ current: 0, total: 0, percent: 0 });
        if (
          allowCloudVoiceRef.current &&
          activeChartShaRef.current === requestChartSha &&
          activeVoiceRef.current === requestVoice &&
          !speakWithBrowserFallback(textToSpeak, true)
        ) {
          setAiError('Không phát được âm thanh trên trình duyệt này.');
        }
      };
      await audio.play();
      if (
        signal.aborted ||
        playbackSeqRef.current !== playSeq ||
        !isMountedRef.current ||
        !allowCloudVoiceRef.current ||
        activeChartShaRef.current !== requestChartSha ||
        activeVoiceRef.current !== requestVoice
      ) {
        audio.pause();
        sacredAudio.setDucked(false, 'ai-thay-so');
        return;
      }
      setShowVoicePrivacyBanner(false);
      setTtsMode('cloud');
      setTtsState('playing');
      sacredAudio.setDucked(true, 'ai-thay-so');
    } catch (err) {
      if (
        !isMountedRef.current ||
        playbackSeqRef.current !== playSeq ||
        (!timedOut && (signal.aborted || isAbortError(err)))
      ) {
        return;
      }
      playbackSeqRef.current += 1;
      releaseCloudAudio(true);
      if (
        allowCloudVoiceRef.current &&
        activeChartShaRef.current === requestChartSha &&
        activeVoiceRef.current === requestVoice &&
        !speakWithBrowserFallback(textToSpeak, true)
      ) {
        setAiError(
          timedOut
            ? 'Kết nối giọng đọc quá thời gian chờ, vui lòng thử lại sau.'
            : err instanceof Error
              ? err.message
              : 'Giọng đọc Thầy Số tạm thời chưa sẵn sàng.',
        );
      }
    } finally {
      clearAbortTimer();
      signal.removeEventListener('abort', clearAbortTimer);
      const isLatest = ttsAbortRef.current === controller;
      if (isLatest) {
        ttsAbortRef.current = null;
      }
      if (isMountedRef.current && (isLatest || !signal.aborted)) {
        setTtsLoading(false);
      }
    }
  };

  const toggleRate = () => {
    const next: 1 | 1.2 = ttsRate === 1 ? 1.2 : 1;
    setTtsRate(next);
    speechPlayerRef.current?.setRate(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  return (
    <section
      aria-labelledby="ai-thay-so-heading"
      data-testid="ai-thay-so-card"
      data-voice-status={voiceStatus ?? (allowCloudVoice ? 'remote-allowed' : 'idle')}
      className="vm-print-hide rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="ai-thay-so-heading" className="m-0 font-display text-lg font-bold text-[var(--ink-deep)]">
            {isPlain ? 'Hỏi AI để nhận câu trả lời ngắn gọn' : 'Hỏi AI để đọc phân tích chuyên sâu'}
          </h3>
          <p className="mt-1 mb-0 text-sm text-[var(--ink-secondary)]">
            Khi bạn bấm “Gửi cho AI”, dịch vụ AI chỉ nhận câu hỏi, chủ đề và tóm tắt cấu trúc lá số kèm năm sinh âm lịch Can-Chi (không gửi ngày, tháng sinh).
          </p>
          <p className="mt-1 mb-0 text-sm text-[var(--ink-secondary)]">
            Mặc định phát giọng tiếng Việt ngoại tuyến trên thiết bị; chỉ dùng giọng đọc ngoài máy hoặc đám mây khi bạn chủ động bật tùy chọn bên dưới.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Văn phong luận giải"
            value={tone}
            onChange={(e) => setTone(e.target.value === 'chuyen-gia' ? 'chuyen-gia' : 'thay-so')}
            className="min-h-[44px] rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2 text-xs font-medium text-[var(--ink-deep)]"
          >
            <option value="thay-so">Văn phong Thầy Số</option>
            <option value="chuyen-gia">Văn phong Chuyên gia</option>
          </select>
          <select
            aria-label="Giọng đọc Thầy Số"
            value={voice}
            onChange={(e) => {
              const nextVoice = e.target.value === 'hoai-my' ? 'hoai-my' : 'nam-minh';
              activeVoiceRef.current = nextVoice;
              abortTts();
              setTtsLoading(false);
              stopAudio();
              releaseCloudAudio(true);
              setVoice(nextVoice);
            }}
            className="min-h-[44px] rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2 text-xs font-medium text-[var(--ink-deep)]"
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
            className={`min-h-[44px] rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer ${
              selectedTopic === t.label
                ? 'border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                : 'border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Optional custom question + action buttons (always stacked to fit 28% right pane cleanly) */}
      <div className="mt-3 flex flex-col gap-2">
        <input
          ref={questionInputRef}
          data-testid="ai-custom-question-input"
          aria-label="Câu hỏi dành cho AI"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Câu hỏi riêng (tuỳ chọn), vd: Năm nay có nên đổi việc không?"
          className="min-h-[44px] w-full min-w-0 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)]"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleSynthesize}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[var(--vermilion-anchor)] px-4 py-2 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {aiLoading ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
            <span>
              {aiLoading ? 'Đang gửi…' : 'Gửi cho AI'}
            </span>
          </button>

          <button
            type="button"
            data-testid="ai-tts-play-btn"
            disabled={ttsLoading}
            onClick={handlePlayVoice}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            {ttsLoading ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : ttsState === 'playing' ? (
              <Pause size={15} aria-hidden="true" />
            ) : ttsState === 'paused' ? (
              <Play size={15} aria-hidden="true" />
            ) : (
              <Volume2 size={15} aria-hidden="true" />
            )}
            <span>
              {ttsLoading
                ? 'Đang tạo giọng…'
                : ttsState === 'playing'
                  ? 'Tạm dừng'
                  : ttsState === 'paused'
                    ? 'Tiếp tục đọc'
                    : 'Nghe Thầy luận'}
            </span>
          </button>

          {ttsState !== 'idle' && (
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
                data-testid="ai-tts-stop-btn"
                onClick={stopAudio}
                aria-label="Dừng đọc"
                className="inline-flex min-h-[44px] w-[44px] items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] cursor-pointer"
              >
                <Square size={14} aria-hidden="true" />
              </button>
              {ttsProgress.total > 0 && (
                <span
                  data-testid="tts-progress"
                  aria-live="polite"
                  className="inline-flex min-h-[34px] items-center rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-xs font-medium text-[var(--ink-secondary)]"
                >
                  Đoạn {ttsProgress.current}/{ttsProgress.total} ({ttsProgress.percent}%)
                </span>
              )}
            </>
          )}
          <button
            type="button"
            role="switch"
            aria-checked={allowCloudVoice}
            data-testid="ai-tts-cloud-voice-toggle"
            onClick={handleToggleCloudVoice}
            className={`inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-xs font-medium leading-snug transition-colors cursor-pointer ${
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
      </div>

      {showVoicePrivacyBanner && (
        <div
          role="status"
          data-testid="ai-tts-voice-privacy-banner"
          className="mt-2.5 flex w-full flex-col gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-3 py-2.5 text-xs leading-relaxed text-[var(--ink-deep)]"
        >
          <p className="m-0">
            {speechUnsupported
              ? 'Trình duyệt hiện chưa hỗ trợ giọng đọc ngoại tuyến. Nội dung luận giải không tự gửi ra ngoài — bạn chỉ phát bằng giọng đọc đám mây khi chủ động bật tùy chọn ở trên.'
              : 'Thiết bị chưa có giọng tiếng Việt ngoại tuyến. Nội dung luận giải không tự gửi ra ngoài — hãy bật “Dùng giọng đọc đám mây (gửi kịch bản tóm tắt)” ở trên nếu bạn đồng ý phát qua giọng đọc ngoài máy.'}
          </p>
          {allowCloudVoice && (
            <p className="m-0 font-semibold text-[var(--jade-ink)]">
              Đã bật giọng đọc ngoài máy. Nhấn “Nghe Thầy luận” để phát.
            </p>
          )}
        </div>
      )}

      {ttsState !== 'idle' && ttsMode === 'browser' && (
        <p className="mt-2 mb-0 text-[11.5px] text-[var(--ink-muted)]">
          Đang đọc trọn bài bằng giọng đọc thiết bị{ttsProgress.total > 1 ? ` · ${ttsProgress.total} đoạn nối tiếp không cắt ngang` : ''}.
        </p>
      )}

      {aiError && (
        <p
          role="alert"
          className="mt-2.5 mb-0 rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-3 py-2 text-xs text-[var(--vermilion-ink)]"
        >
          {aiError}
        </p>
      )}

      {aiReading && (
        <div className="mt-4 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-3.5 sm:p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-fine)] pb-2 text-[11px] text-[var(--ink-muted)]">
            <span className="font-semibold text-[var(--ink-secondary)]">Chủ đề: {selectedTopic}</span>
            <span>{tone === 'thay-so' ? 'Văn phong Thầy Số' : 'Văn phong Chuyên gia'}</span>
          </div>
          {renderFormattedReading(aiReading, isPlain)}
        </div>
      )}
    </section>
  );
}
