import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import {
  Check,
  ChevronDown,
  Compass,
  Copy,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  askExpertQuestion,
  toBirthInputPayload,
  type RectificationAnswerInput,
} from '../../lib/apiClient';
import {
  buildCompactChartSummary,
  buildDeterministicEvidenceSummary,
  extractTargetYearFromQuestion,
  getAiWorkerBaseUrl,
  streamWorkerAiChat,
  type WorkerAiChatMessage,
} from '../../lib/aiChartEvidence';
import { sanitizeLegacyTuViScoreText } from '../../lib/classicalPulseLabels';
import { copyTextWithFallback } from '../../lib/clipboard';
import { cn } from '../../lib/cn';
import type { ReadingModeId } from '../../lib/readingPrefs';
import { sacredAudio } from '../../lib/sacredAudio';
import type { BirthProfileState } from '../../lib/urlState';
import { useDialogA11y } from '../../lib/useDialogA11y';
import { ChunkedSpeechPlayer, splitSpeechIntoChunks, stripMarkdownForSpeech } from '../../lib/voiceTts';
import type {
  WebExpertQaAnswer,
  WebExpertQaTopicId,
  WebExpertReportViewModel,
  WebFullBundle,
} from '../../types/viewModels';
import { GlossaryText } from '../ui/GlossaryText';
import { CitationAccordion } from './CitationAccordion';
import { subscribeFloatingAiChat } from './floatingChatBus';
import { TienSinhCompanion } from '../companion/TienSinhCompanion';

export interface FloatingAiChatWidgetProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
  report: WebExpertReportViewModel;
  readingMode?: ReadingModeId;
  rectAnswers?: readonly RectificationAnswerInput[];
  rectStatus?: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
  onInspectPalace: (branchIndex: number) => void;
}

interface FloatingChatTurnMessage {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly content: string;
  readonly status: 'done' | 'grounding' | 'streaming' | 'fallback' | 'error';
  readonly reasoningStage?: string;
  readonly answer?: WebExpertQaAnswer | null;
  readonly effectiveYear?: number;
  readonly model?: string;
  readonly guarded?: boolean;
  readonly retryQuestion?: string;
}

interface StarterChip {
  readonly label: string;
  readonly question: string;
  readonly topicId?: WebExpertQaTopicId;
}

const MAX_SESSION_TURNS = 6;
const MAX_WIRE_MESSAGES = 12;
const TTS_TIMEOUT_MS = 12_000;
const CLOUD_TTS_MAX_CHUNK_LENGTH = 1100;
const DUCK_SOURCE_CLOUD = 'floating-ai-chat-cloud';
const DUCK_SOURCE_BROWSER = 'floating-ai-chat-browser';

function renderInlineMarkdown(text: string, enableGlossary: boolean): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[var(--ink-deep)]">
          <GlossaryText text={part.slice(2, -2)} enabled={enableGlossary} />
        </strong>
      );
    }
    return (
      <span key={idx}>
        <GlossaryText text={part} enabled={enableGlossary} />
      </span>
    );
  });
}

function renderSafeChatMarkdown(markdown: string, enableGlossary: boolean): ReactNode {
  const safe = sanitizeLegacyTuViScoreText(markdown).replace(/\r\n?/g, '\n').trim();
  if (!safe) return null;

  const lines = safe.split('\n');
  const blocks: ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (keyPrefix: string) => {
    if (bulletBuffer.length === 0) return;
    blocks.push(
      <ul key={`${keyPrefix}-ul`} className="my-1.5 list-disc space-y-1 pl-4.5">
        {bulletBuffer.map((item, idx) => (
          <li key={`${keyPrefix}-li-${idx}`} className="leading-[1.68]">
            {renderInlineMarkdown(item, enableGlossary)}
          </li>
        ))}
      </ul>,
    );
    bulletBuffer = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushBullets(`b-${index}`);
      return;
    }
    const bulletMatch = /^[-•*]\s+(.+)$/.exec(line);
    if (bulletMatch?.[1]) {
      bulletBuffer.push(bulletMatch[1]);
      return;
    }
    flushBullets(`p-${index}`);

    const hashHeading = /^#{1,4}\s+(.+)$/.exec(line);
    if (hashHeading?.[1]) {
      blocks.push(
        <p key={`hh-${index}`} className="mb-1 mt-2.5 text-[13.5px] font-semibold text-[var(--ink-deep)] first:mt-0">
          {renderInlineMarkdown(hashHeading[1], enableGlossary)}
        </p>,
      );
      return;
    }

    const boldHeading = /^\*\*([^*]+)\*\*:?$/.exec(line);
    if (boldHeading?.[1]) {
      blocks.push(
        <p key={`bh-${index}`} className="mb-1 mt-2.5 font-semibold text-[var(--ink-deep)] first:mt-0">
          <GlossaryText text={boldHeading[1]} enabled={enableGlossary} />
        </p>,
      );
      return;
    }

    blocks.push(
      <p key={`t-${index}`} className="my-1.5 leading-[1.68] first:mt-0 last:mb-0">
        {renderInlineMarkdown(line, enableGlossary)}
      </p>,
    );
  });
  flushBullets('end');

  return blocks;
}

function formatDeterministicReply(answer: WebExpertQaAnswer): string {
  return [
    sanitizeLegacyTuViScoreText(answer.verdictVi),
    sanitizeLegacyTuViScoreText(answer.starAnalysisVi),
    sanitizeLegacyTuViScoreText(answer.timingAnalysisVi),
    sanitizeLegacyTuViScoreText(answer.cautionAndAdviceVi),
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join('\n\n');
}

function buildStarterChips(report: WebExpertReportViewModel): StarterChip[] {
  const chips: StarterChip[] = [];
  const seen = new Set<string>();
  const usedTopics = new Set<string>();

  const pushChip = (chip: StarterChip, preferUniqueTopic: boolean) => {
    if (chips.length >= 4) return;
    const label = chip.label.replace(/^[|·•\s]+/, '').trim();
    const question = chip.question.trim();
    if (!label || !question) return;
    const key = question.toLowerCase();
    if (seen.has(key)) return;
    if (preferUniqueTopic && chip.topicId && usedTopics.has(chip.topicId)) return;
    seen.add(key);
    if (chip.topicId) usedTopics.add(chip.topicId);
    chips.push({ ...chip, label, question });
  };

  for (const sq of report.qaPresets.suggestedQuestions) {
    pushChip({ label: sq.labelVi, question: sq.questionVi, topicId: sq.topicId }, true);
  }
  for (const topic of report.qaPresets.topics) {
    if (topic.defaultQuestionVi?.trim()) {
      pushChip(
        {
          label: `${topic.labelVi} · ${topic.focusPalaceName || `Năm ${report.targetYear}`}`,
          question: topic.defaultQuestionVi,
          topicId: topic.id,
        },
        true,
      );
    }
  }
  for (const sq of report.qaPresets.suggestedQuestions) {
    pushChip({ label: sq.labelVi, question: sq.questionVi, topicId: sq.topicId }, false);
  }

  const defaults: StarterChip[] = [
    {
      label: `Vận năm ${report.targetYear} nổi bật gì?`,
      question: `Năm ${report.targetYear} tôi có cơ hội và lưu ý nào nổi bật nhất?`,
      topicId: 'nam-hien-tai',
    },
    {
      label: 'Hướng công danh phù hợp',
      question: `Năm ${report.targetYear} sự nghiệp của tôi nên củng cố hay chuyển hướng?`,
      topicId: 'cong-danh',
    },
    {
      label: 'Dòng tiền & tài lộc',
      question: `Năm ${report.targetYear} dòng tiền và tài chính của tôi có điểm gì cần lưu ý?`,
      topicId: 'tien-bac',
    },
    {
      label: 'Tình duyên & gia đạo',
      question: 'Chuyện tình cảm và gia đạo trên lá số của tôi cần lưu ý điều gì?',
      topicId: 'tinh-duyen',
    },
  ];
  for (const fallback of defaults) {
    pushChip(fallback, false);
  }

  return chips.slice(0, 4);
}

export function FloatingAiChatWidget({
  profile,
  bundle,
  report,
  readingMode = 'plain',
  rectAnswers = [],
  rectStatus = null,
  onInspectPalace,
}: FloatingAiChatWidgetProps) {
  const isPlain = readingMode === 'plain';
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<FloatingChatTurnMessage[]>([]);
  const [input, setInput] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [ttsLoadingMsgId, setTtsLoadingMsgId] = useState<string | null>(null);
  const [allowCloudVoice, setAllowCloudVoice] = useState(false);
  const [showVoicePrivacyBanner, setShowVoicePrivacyBanner] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const allowCloudVoiceRef = useRef(false);
  allowCloudVoiceRef.current = allowCloudVoice;

  const fabRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef<FloatingChatTurnMessage[]>(messages);
  messagesRef.current = messages;
  const [, setViewportTick] = useState(0);

  const pendingTopicRef = useRef<WebExpertQaTopicId | undefined>(undefined);
  const activeAbortRef = useRef<AbortController | null>(null);
  const userStoppedRef = useRef(false);
  const requestSeqRef = useRef(0);
  const isMountedRef = useRef(true);
  const prevChartShaRef = useRef(bundle.chartSha256);
  const autoSendGuardRef = useRef<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | null>(null);

  // Audio / TTS lifecycle refs
  const ttsAbortRef = useRef<AbortController | null>(null);
  const ttsSeqRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const speechPlayerRef = useRef<ChunkedSpeechPlayer | null>(null);

  const isInvariantMode = report.mode === 'INVARIANT_ONLY' || Boolean(bundle.activeSheet.isInvariantMasked);
  const starterChips = useMemo(() => buildStarterChips(report), [report]);
  const chartSubtitle = isInvariantMode
    ? `Bát Tự 3 Trụ · Chưa rõ giờ sinh · Năm ${report.targetYear}`
    : `${bundle.activeSheet.siloLabelVi} · Lưu Niên ${report.targetYear}`;

  const clearCopyTimer = useCallback(() => {
    if (copyTimerRef.current !== null) {
      globalThis.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, []);

  const releaseCloudAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.onpause = null;
      audio.onplay = null;
      audio.pause();
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore unready audio element resets in jsdom
      }
      audio.src = '';
    }
    if (audioUrlRef.current) {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(audioUrlRef.current);
      }
      audioUrlRef.current = null;
    }
  }, []);

  const stopSpeaking = useCallback(() => {
    ttsSeqRef.current += 1;
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    releaseCloudAudio();
    speechPlayerRef.current?.stop();
    sacredAudio.setDucked(false, DUCK_SOURCE_CLOUD);
    if (isMountedRef.current) {
      setSpeakingMsgId(null);
      setTtsLoadingMsgId(null);
    }
  }, [releaseCloudAudio]);

  const abortActiveRequest = useCallback(() => {
    requestSeqRef.current += 1;
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
    }
    if (isMountedRef.current) {
      setIsBusy(false);
    }
  }, []);

  const handleClose = useCallback(() => {
    stopSpeaking();
    setIsOpen(false);
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(() => {
        if (isMountedRef.current) {
          fabRef.current?.focus({ preventScroll: true });
        }
      });
    } else {
      globalThis.setTimeout(() => {
        if (isMountedRef.current) {
          fabRef.current?.focus({ preventScroll: true });
        }
      }, 0);
    }
  }, [stopSpeaking]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const onResize = () => setViewportTick((t) => t + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [isOpen]);

  const lockBodyScroll =
    isOpen && typeof window !== 'undefined' && window.innerWidth < 640;

  useDialogA11y(isOpen, handleClose, panelRef, { lockScroll: lockBodyScroll });

  const sendQuestionRef = useRef<
    ((rawQuestion: string, explicitTopicId?: WebExpertQaTopicId) => Promise<void>) | null
  >(null);
  const isBusyRef = useRef(isBusy);
  const autoSendTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | null>(null);
  isBusyRef.current = isBusy;

  // Subscribe to openFloatingAiChat() bus events (from ExpertQaTab or palace drawers)
  useEffect(() => {
    const unsub = subscribeFloatingAiChat((detail) => {
      setIsOpen(true);
      if (detail.topicId) {
        pendingTopicRef.current = detail.topicId;
      }
      if (detail.prefillQuestion?.trim()) {
        const question = detail.prefillQuestion.trim();
        setInput(question);
        if (detail.autoSend && !isBusyRef.current) {
          const guardKey = `${detail.topicId ?? ''}:${question}`;
          if (autoSendGuardRef.current !== guardKey) {
            autoSendGuardRef.current = guardKey;
            if (autoSendTimerRef.current !== null) {
              globalThis.clearTimeout(autoSendTimerRef.current);
            }
            autoSendTimerRef.current = globalThis.setTimeout(() => {
              autoSendTimerRef.current = null;
              autoSendGuardRef.current = null;
              if (isMountedRef.current && !activeAbortRef.current && !isBusyRef.current) {
                void sendQuestionRef.current?.(question, detail.topicId);
              }
            }, 30);
          }
        }
      }
      globalThis.setTimeout(() => {
        if (isMountedRef.current) {
          inputRef.current?.focus();
        }
      }, 0);
    });
    return () => {
      unsub();
      if (autoSendTimerRef.current !== null) {
        globalThis.clearTimeout(autoSendTimerRef.current);
        autoSendTimerRef.current = null;
      }
    };
  }, []);

  // Auto-grow composer textarea cleanly up to 120px
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(120, Math.max(40, el.scrollHeight));
    el.style.height = `${nextHeight}px`;
  }, [input, isOpen]);

  // Smooth auto-scroll on new messages / deltas
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages, isOpen]);

  // Reset turns and abort stream/audio cleanly when chart changes
  useEffect(() => {
    if (prevChartShaRef.current === bundle.chartSha256) return;
    prevChartShaRef.current = bundle.chartSha256;
    abortActiveRequest();
    stopSpeaking();
    clearCopyTimer();
    pendingTopicRef.current = undefined;
    setMessages([]);
    setInput('');
    setCopiedMsgId(null);
    setShowVoicePrivacyBanner(false);
    setVoiceError(null);
  }, [bundle.chartSha256, abortActiveRequest, stopSpeaking, clearCopyTimer]);

  // Sync live Giọng đọc volume updates onto active cloud audio element
  useEffect(() => {
    return sacredAudio.subscribe(() => {
      if (audioRef.current) {
        audioRef.current.volume = sacredAudio.getVoiceVolume();
      }
    });
  }, []);

  // Cleanup everything on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      requestSeqRef.current += 1;
      activeAbortRef.current?.abort();
      activeAbortRef.current = null;
      ttsSeqRef.current += 1;
      ttsAbortRef.current?.abort();
      ttsAbortRef.current = null;
      releaseCloudAudio();
      speechPlayerRef.current?.dispose();
      speechPlayerRef.current = null;
      sacredAudio.setDucked(false, DUCK_SOURCE_CLOUD);
      clearCopyTimer();
    };
  }, [releaseCloudAudio, clearCopyTimer]);

  const handleInspectPalaceFromChat = useCallback(
    (branchIndex: number) => {
      onInspectPalace(branchIndex);
      if (typeof window !== 'undefined' && window.innerWidth < 640) {
        stopSpeaking();
        setIsOpen(false);
      }
    },
    [onInspectPalace, stopSpeaking],
  );

  const handleResetConversation = useCallback(() => {
    abortActiveRequest();
    stopSpeaking();
    pendingTopicRef.current = undefined;
    setMessages([]);
    setInput('');
    inputRef.current?.focus();
  }, [abortActiveRequest, stopSpeaking]);

  const handleStopStreaming = useCallback(() => {
    userStoppedRef.current = true;
    requestSeqRef.current += 1;
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
    }
    setIsBusy(false);
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.status !== 'grounding' && msg.status !== 'streaming') return msg;
        if (msg.content.trim()) {
          return { ...msg, status: 'done', reasoningStage: undefined };
        }
        if (msg.answer) {
          return {
            ...msg,
            content: formatDeterministicReply(msg.answer),
            status: 'fallback',
            reasoningStage: undefined,
          };
        }
        return {
          ...msg,
          content: 'Đã dừng câu trả lời theo yêu cầu của bạn.',
          status: 'done',
          reasoningStage: undefined,
        };
      }),
    );
  }, []);

  const handleCopyMessage = useCallback(
    async (msg: FloatingChatTurnMessage) => {
      const ok = await copyTextWithFallback(sanitizeLegacyTuViScoreText(msg.content));
      if (!isMountedRef.current || !ok) return;
      setCopiedMsgId(msg.id);
      clearCopyTimer();
      copyTimerRef.current = globalThis.setTimeout(() => {
        copyTimerRef.current = null;
        if (isMountedRef.current) {
          setCopiedMsgId((prev) => (prev === msg.id ? null : prev));
        }
      }, 2000);
    },
    [clearCopyTimer],
  );

  const ensureSpeechPlayer = useCallback(() => {
    if (!speechPlayerRef.current) {
      speechPlayerRef.current = new ChunkedSpeechPlayer({
        duckSourceId: DUCK_SOURCE_BROWSER,
        onStateChange: (nextState) => {
          if (nextState === 'idle' && isMountedRef.current) {
            setSpeakingMsgId(null);
            setTtsLoadingMsgId(null);
          }
        },
        onEnd: () => {
          if (isMountedRef.current) {
            setSpeakingMsgId(null);
            setTtsLoadingMsgId(null);
          }
        },
        onError: (errMsg) => {
          if (isMountedRef.current) {
            setSpeakingMsgId(null);
            setTtsLoadingMsgId(null);
            setVoiceError(errMsg);
          }
        },
        onVoiceStatusChange: (status) => {
          if (!isMountedRef.current) return;
          if (status === 'remote-opt-in-required') {
            setShowVoicePrivacyBanner(true);
            setSpeakingMsgId(null);
            setTtsLoadingMsgId(null);
          } else {
            setShowVoicePrivacyBanner(false);
          }
        },
      });
    }
    return speechPlayerRef.current;
  }, []);

  const handleToggleCloudVoice = useCallback(() => {
    const nextAllowed = !allowCloudVoiceRef.current;
    allowCloudVoiceRef.current = nextAllowed;
    setAllowCloudVoice(nextAllowed);
    setVoiceError(null);
    speechPlayerRef.current?.setAllowRemoteVoice(nextAllowed);
    if (!nextAllowed) {
      const player = speechPlayerRef.current;
      const isCloudPlaying = Boolean(audioUrlRef.current || ttsAbortRef.current);
      const isRemoteBrowser =
        player &&
        player.getState() !== 'idle' &&
        player.getVoiceStatus() !== 'local-available';
      if (isCloudPlaying || isRemoteBrowser) {
        stopSpeaking();
      }
    }
  }, [stopSpeaking]);

  const handleToggleSpeak = useCallback(
    async (msg: FloatingChatTurnMessage) => {
      if (speakingMsgId === msg.id || ttsLoadingMsgId === msg.id) {
        stopSpeaking();
        return;
      }

      const speechText = stripMarkdownForSpeech(sanitizeLegacyTuViScoreText(msg.content)).trim();
      if (!speechText) return;

      stopSpeaking();
      setVoiceError(null);

      // CWE-359 privacy guard: default to local-only Web Speech synthesis.
      // Never POST chat replies to remote /ai/tts or use remote browser voices without explicit opt-in.
      if (!allowCloudVoiceRef.current) {
        const player = ensureSpeechPlayer();
        const started = player.speak(speechText, {
          voice: 'nam-minh',
          rate: 1,
          allowRemoteVoice: false,
        });
        if (started) {
          setSpeakingMsgId(msg.id);
          setShowVoicePrivacyBanner(false);
        } else {
          setSpeakingMsgId(null);
          setShowVoicePrivacyBanner(true);
        }
        return;
      }

      const seq = ++ttsSeqRef.current;

      // Unlock HTMLAudio synchronously inside the user click handler BEFORE await fetch()
      // so iOS Safari preserves user-gesture activation across async network requests.
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      audio.volume = sacredAudio.getVoiceVolume();
      try {
        audio.muted = true;
        const unlockPromise = audio.play?.();
        if (unlockPromise && typeof unlockPromise.then === 'function') {
          void unlockPromise
            .then(() => {
              if (ttsSeqRef.current === seq && !audioUrlRef.current) {
                audio.pause();
              }
              audio.muted = false;
            })
            .catch(() => {
              audio.muted = false;
            });
        } else {
          audio.muted = false;
        }
      } catch {
        audio.muted = false;
      }

      const chunks = splitSpeechIntoChunks(speechText, CLOUD_TTS_MAX_CHUNK_LENGTH);
      if (chunks.length === 0) return;

      setSpeakingMsgId(msg.id);
      setTtsLoadingMsgId(msg.id);

      const fallbackToBrowserSpeech = () => {
        if (
          !isMountedRef.current ||
          ttsSeqRef.current !== seq ||
          !allowCloudVoiceRef.current
        ) {
          return;
        }
        setTtsLoadingMsgId(null);
        const started = ensureSpeechPlayer().speak(speechText, {
          voice: 'nam-minh',
          rate: 1,
          allowRemoteVoice: true,
        });
        if (!started && isMountedRef.current && ttsSeqRef.current === seq) {
          setSpeakingMsgId(null);
          setShowVoicePrivacyBanner(true);
          setVoiceError('Không phát được giọng đọc trên trình duyệt này.');
        }
      };

      const baseUrl = getAiWorkerBaseUrl().replace(/\/+$/, '');

      const playChunkAt = async (chunkIdx: number): Promise<void> => {
        if (
          !isMountedRef.current ||
          ttsSeqRef.current !== seq ||
          !allowCloudVoiceRef.current
        ) {
          return;
        }
        if (chunkIdx >= chunks.length) {
          releaseCloudAudio();
          sacredAudio.setDucked(false, DUCK_SOURCE_CLOUD);
          if (isMountedRef.current && ttsSeqRef.current === seq) {
            setSpeakingMsgId(null);
            setTtsLoadingMsgId(null);
          }
          return;
        }

        const controller = new AbortController();
        ttsAbortRef.current = controller;
        const timeoutId = globalThis.setTimeout(() => controller.abort(), TTS_TIMEOUT_MS);

        try {
          if (isMountedRef.current && ttsSeqRef.current === seq) {
            setTtsLoadingMsgId(msg.id);
          }
          const resp = await fetch(`${baseUrl}/ai/tts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: chunks[chunkIdx]!,
              voice: 'nam-minh',
            }),
            signal: controller.signal,
          });

          if (
            !isMountedRef.current ||
            ttsSeqRef.current !== seq ||
            controller.signal.aborted ||
            !allowCloudVoiceRef.current
          ) {
            return;
          }
          const contentType = (resp.headers.get('Content-Type') ?? '').toLowerCase();
          if (
            !resp.ok ||
            !contentType.includes('audio') ||
            typeof URL.createObjectURL !== 'function'
          ) {
            fallbackToBrowserSpeech();
            return;
          }

          const blob = await resp.blob();
          if (
            !isMountedRef.current ||
            ttsSeqRef.current !== seq ||
            controller.signal.aborted ||
            !allowCloudVoiceRef.current
          ) {
            return;
          }

          releaseCloudAudio();
          const url = URL.createObjectURL(blob);
          audioUrlRef.current = url;
          const activeAudio = audioRef.current ?? new Audio();
          audioRef.current = activeAudio;
          activeAudio.muted = false;
          activeAudio.volume = sacredAudio.getVoiceVolume();
          activeAudio.src = url;
          activeAudio.onended = () => {
            if (ttsSeqRef.current !== seq) return;
            void playChunkAt(chunkIdx + 1);
          };
          activeAudio.onerror = () => {
            if (ttsSeqRef.current !== seq) return;
            releaseCloudAudio();
            sacredAudio.setDucked(false, DUCK_SOURCE_CLOUD);
            fallbackToBrowserSpeech();
          };

          setTtsLoadingMsgId(null);
          sacredAudio.setDucked(true, DUCK_SOURCE_CLOUD);
          await activeAudio.play();
        } catch {
          if (!isMountedRef.current || ttsSeqRef.current !== seq) return;
          sacredAudio.setDucked(false, DUCK_SOURCE_CLOUD);
          fallbackToBrowserSpeech();
        } finally {
          globalThis.clearTimeout(timeoutId);
          if (ttsAbortRef.current === controller) {
            ttsAbortRef.current = null;
          }
        }
      };

      await playChunkAt(0);
    },
    [speakingMsgId, ttsLoadingMsgId, stopSpeaking, ensureSpeechPlayer, releaseCloudAudio],
  );

  const sendQuestion = useCallback(
    async (rawQuestion: string, explicitTopicId?: WebExpertQaTopicId) => {
      const clean = rawQuestion.trim();
      if (clean.length < 2) return;

      activeAbortRef.current?.abort();
      userStoppedRef.current = false;
      const controller = new AbortController();
      activeAbortRef.current = controller;
      const seq = ++requestSeqRef.current;

      const topicId = explicitTopicId ?? pendingTopicRef.current;
      pendingTopicRef.current = undefined;

      const effectiveYear = extractTargetYearFromQuestion(clean, profile.targetYear);
      const priorMessages = messagesRef.current
        .filter((m) => m.status === 'done' || m.status === 'fallback')
        .slice(-((MAX_SESSION_TURNS - 1) * 2));

      const userMsgId = `u-${seq}`;
      const assistantMsgId = `a-${seq}`;

      const nextMessages: FloatingChatTurnMessage[] = [
        ...priorMessages,
        {
          id: userMsgId,
          role: 'user',
          content: clean,
          status: 'done',
        },
        {
          id: assistantMsgId,
          role: 'assistant',
          content: '',
          status: 'grounding',
          reasoningStage: isInvariantMode
            ? `Đang đối chiếu Bát Tự 3 Trụ năm ${effectiveYear}...`
            : `Đang đối chiếu lá số & lưu niên ${effectiveYear}...`,
          effectiveYear,
        },
      ];

      setMessages(nextMessages);
      setInput('');
      setIsBusy(true);

      const updateAssistant = (
        updater: (msg: FloatingChatTurnMessage) => FloatingChatTurnMessage,
      ) => {
        if (!isMountedRef.current || requestSeqRef.current !== seq) return;
        setMessages((prev) => prev.map((m) => (m.id === assistantMsgId ? updater(m) : m)));
      };

      // Step 1: Fast deterministic grounding via /api/expert/ask (with extracted targetYear)
      let detAnswer: WebExpertQaAnswer | null = null;
      try {
        const res = await askExpertQuestion(
          {
            birthInput: {
              ...toBirthInputPayload(profile),
              targetYear: effectiveYear,
            },
            rectAnswers: [...rectAnswers],
            rectStatus,
            ...(topicId ? { topicId } : {}),
            questionText: clean,
          },
          controller.signal,
        );
        if (!isMountedRef.current || requestSeqRef.current !== seq || controller.signal.aborted) {
          return;
        }
        detAnswer = res.answer;
        const primaryPalace = detAnswer.evidence.focusPalaces[0]?.palaceName?.trim();
        updateAssistant((msg) => ({
          ...msg,
          answer: detAnswer,
          status: 'streaming',
          reasoningStage: primaryPalace
            ? `Đang tổng hợp luận giải bám Cung ${primaryPalace}...`
            : 'Đang tổng hợp luận giải bám lá số...',
        }));
      } catch {
        if (!isMountedRef.current || requestSeqRef.current !== seq || controller.signal.aborted) {
          return;
        }
        updateAssistant((msg) => ({
          ...msg,
          status: 'streaming',
          reasoningStage: 'Đang tổng hợp luận giải bám lá số...',
        }));
      }

      // Step 2: Real SSE streaming via CF Worker POST /ai/chat
      const chartEvidence = buildCompactChartSummary(bundle, report, readingMode, effectiveYear);
      const deterministicContext = detAnswer
        ? buildDeterministicEvidenceSummary(detAnswer)
        : undefined;

      const wireMessages: WorkerAiChatMessage[] = [];
      for (const prevMsg of priorMessages) {
        if (!prevMsg.content.trim()) continue;
        wireMessages.push({
          role: prevMsg.role,
          content:
            prevMsg.role === 'assistant'
              ? sanitizeLegacyTuViScoreText(prevMsg.content).slice(0, 1200)
              : prevMsg.content.slice(0, 600),
        });
      }
      const cappedPrior = wireMessages.slice(-(MAX_WIRE_MESSAGES - 1));
      cappedPrior.push({ role: 'user', content: clean.slice(0, 600) });

      const primaryPalaceName = detAnswer?.evidence.focusPalaces[0]?.palaceName?.trim();

      const streamRes = await streamWorkerAiChat(
        {
          chartEvidence,
          deterministicContext,
          messages: cappedPrior,
          readingMode,
          tone: readingMode === 'expert' ? 'chuyen-gia' : 'thay-so',
        },
        {
          onStatus: (stage) => {
            updateAssistant((msg) => {
              if (msg.content.trim()) return msg;
              const nextStage =
                stage === 'reasoning'
                  ? primaryPalaceName
                    ? `Đang tổng hợp luận giải bám Cung ${primaryPalaceName}...`
                    : 'Đang tổng hợp luận giải bám lá số...'
                  : stage;
              return { ...msg, status: 'streaming', reasoningStage: nextStage };
            });
          },
          onDelta: (accumulatedSafeText) => {
            updateAssistant((msg) => ({
              ...msg,
              content: accumulatedSafeText,
              status: 'streaming',
              reasoningStage: undefined,
            }));
          },
        },
        controller.signal,
      );

      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
      }
      if (!isMountedRef.current || requestSeqRef.current !== seq || userStoppedRef.current) {
        return;
      }

      if (streamRes?.ok && streamRes.replyMarkdown) {
        updateAssistant((msg) => ({
          ...msg,
          content: sanitizeLegacyTuViScoreText(streamRes.replyMarkdown),
          status: 'done',
          reasoningStage: undefined,
          model: streamRes.model,
          guarded: streamRes.guarded,
        }));
      } else if (detAnswer) {
        updateAssistant((msg) => ({
          ...msg,
          content: formatDeterministicReply(detAnswer),
          status: 'fallback',
          reasoningStage: undefined,
        }));
      } else {
        updateAssistant((msg) => ({
          ...msg,
          content: 'Tạm thời chưa thể kết nối để luận giải câu hỏi này. Bạn có thể thử gửi lại ngay.',
          status: 'error',
          reasoningStage: undefined,
          retryQuestion: clean,
        }));
      }

      if (isMountedRef.current && requestSeqRef.current === seq) {
        setIsBusy(false);
      }
    },
    [profile, rectAnswers, rectStatus, bundle, report, readingMode, isInvariantMode],
  );
  sendQuestionRef.current = sendQuestion;

  const handleComposerKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!isBusy && input.trim().length >= 2) {
        void sendQuestion(input);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    if (input.trim().length >= 2) {
      void sendQuestion(input);
    }
  };

  return (
    <>
      {!isOpen && (
        <TienSinhCompanion
          mode="docked"
          buttonRef={fabRef}
          testId="floating-ai-chat-fab"
          ariaLabel="Hỏi AI — Mở Trợ lý Vận Mệnh"
          ariaHasPopup="dialog"
          ariaExpanded={false}
          defaultBubbleText="Cần soi cung hay vận năm nay? Bấm để hỏi Tiên Sinh."
          onClick={() => {
            setIsOpen(true);
            globalThis.setTimeout(() => {
              if (isMountedRef.current) inputRef.current?.focus();
            }, 0);
          }}
        />
      )}

      {isOpen && (
        <section
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="vm-floating-ai-chat-title"
          tabIndex={-1}
          data-testid="floating-ai-chat-panel"
          data-expanded={isExpanded ? 'true' : 'false'}
          className={cn(
            'vm-print-hide print:hidden fixed inset-0 z-[60] flex h-[100dvh] w-full flex-col overflow-hidden rounded-none border-0 bg-[var(--bg-surface)] pb-[env(safe-area-inset-bottom)] text-[var(--ink-deep)] shadow-2xl outline-none',
            isExpanded
              ? 'sm:inset-y-4 sm:right-4 sm:left-auto sm:h-auto sm:w-[520px] sm:max-w-[calc(100vw-2rem)] sm:rounded-2xl sm:border sm:border-[var(--border-strong)] sm:pb-0'
              : 'sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(600px,calc(100dvh-5rem))] sm:w-[400px] sm:max-w-[calc(100vw-2rem)] sm:rounded-2xl sm:border sm:border-[var(--border-strong)] sm:pb-0',
          )}
        >
          {/* Minimal ChatGPT Header */}
          <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2.5">
            <div className="min-w-0 flex-1">
              <h2
                id="vm-floating-ai-chat-title"
                className="m-0 truncate text-[15px] font-semibold leading-tight text-[var(--ink-deep)]"
              >
                Trợ lý Vận Mệnh
              </h2>
              <p className="m-0 mt-0.5 truncate text-[12px] text-[var(--ink-muted)]">
                {chartSubtitle}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                data-testid="floating-chat-new-btn"
                aria-label="Hội thoại mới"
                title="Hội thoại mới"
                onClick={handleResetConversation}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-transparent text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                <RotateCcw size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="floating-chat-expand-btn"
                aria-label={isExpanded ? 'Thu gọn khung trò chuyện' : 'Mở rộng thành ngăn bên'}
                title={isExpanded ? 'Thu gọn khung trò chuyện' : 'Mở rộng thành ngăn bên'}
                onClick={() => setIsExpanded((prev) => !prev)}
                className="hidden sm:inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-transparent text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                {isExpanded ? (
                  <Minimize2 size={16} aria-hidden="true" />
                ) : (
                  <Maximize2 size={16} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                data-testid="floating-chat-close-btn"
                aria-label="Đóng Trợ lý AI"
                title="Đóng"
                onClick={handleClose}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-transparent text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </header>

          {/* Conversation Canvas */}
          <div
            data-testid="floating-chat-messages"
            aria-live="polite"
            className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-3.5 py-4"
          >
            {messages.length === 0 ? (
              <div className="my-auto flex flex-col gap-3.5 py-2">
                <div className="space-y-1">
                  <p className="m-0 text-[15px] font-semibold text-[var(--ink-deep)]">
                    Hỏi trực tiếp trên lá số của bạn
                  </p>
                  <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                    {isInvariantMode
                      ? `Chưa rõ giờ sinh nên trợ lý chỉ đối chiếu theo Bát Tự 3 Trụ (Năm – Tháng – Ngày), không suy diễn 12 cung Tử Vi — bạn có thể hỏi tiếp nhiều lượt hoặc hỏi riêng cho năm ${report.targetYear + 1}, năm sau.`
                      : `Mỗi câu trả lời đều đối chiếu trực tiếp 12 cung, chính tinh và lưu niên — bạn có thể hỏi tiếp nhiều lượt hoặc hỏi riêng cho năm ${report.targetYear + 1}, năm sau.`}
                  </p>
                </div>

                <div
                  data-testid="floating-chat-starter-chips"
                  className="grid grid-cols-1 gap-2"
                >
                  {starterChips.map((chip, idx) => (
                    <button
                      key={`${chip.topicId ?? 'chip'}-${idx}`}
                      type="button"
                      disabled={isBusy}
                      onClick={() => void sendQuestion(chip.question, chip.topicId)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left text-[13.5px] font-medium text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]/60 hover:text-[var(--vermilion-ink)] disabled:opacity-50 cursor-pointer"
                    >
                      <span className="min-w-0 break-words leading-snug">{chip.label}</span>
                      <Send size={13} className="shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-[var(--vermilion-anchor)]/12 border border-[var(--vermilion-anchor)]/25 px-3.5 py-2.5 text-[14px] leading-relaxed text-[var(--ink-deep)] break-words">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                const focusPalaces = msg.answer?.evidence.focusPalaces ?? [];
                const jumpablePalaces = focusPalaces.filter((fp) => fp.branchIndex >= 0);
                const citations = msg.answer?.evidence.classicalCitations ?? [];
                const hasEvidence = jumpablePalaces.length > 0 || citations.length > 0;
                const isCompleted = msg.status === 'done' || msg.status === 'fallback';
                const isSpeakingThis = speakingMsgId === msg.id;
                const isTtsLoadingThis = ttsLoadingMsgId === msg.id;

                return (
                  <div key={msg.id} className="flex flex-col items-start gap-1.5">
                    <div
                      data-testid="floating-chat-ai-reply"
                      className="w-full max-w-[96%] rounded-2xl rounded-bl-sm border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3.5 py-3 text-[14px] text-[var(--ink-deep)]"
                    >
                      {msg.reasoningStage && !msg.content.trim() && (
                        <div
                          data-testid="floating-chat-reasoning"
                          className="flex items-center gap-2 text-[13px] text-[var(--ink-secondary)]"
                        >
                          <span
                            className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--vermilion-anchor)] animate-pulse motion-reduce:animate-none"
                            aria-hidden="true"
                          />
                          <span>{msg.reasoningStage}</span>
                        </div>
                      )}

                      {msg.content.trim() && (
                        <div className="break-words">
                          {renderSafeChatMarkdown(msg.content, isPlain)}
                        </div>
                      )}

                      {msg.status === 'fallback' && (
                        <div
                          data-testid="floating-chat-deterministic-badge"
                          className="mt-2 inline-flex items-center rounded-full border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--jade-ink)]"
                        >
                          Đối chiếu lá số tất định
                        </div>
                      )}

                      {msg.status === 'error' && msg.retryQuestion && (
                        <div className="mt-2">
                          <button
                            type="button"
                            data-testid="floating-chat-retry-btn"
                            onClick={() => void sendQuestion(msg.retryQuestion!)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold text-[var(--ink-deep)] hover:border-[var(--vermilion-anchor)] hover:text-[var(--vermilion-ink)] cursor-pointer"
                          >
                            <RotateCcw size={13} aria-hidden="true" />
                            <span>Thử lại</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Minimal Message Footer: Copy, 1-click TTS, Collapsed Evidence */}
                    {isCompleted && msg.content.trim() && (
                      <div className="flex w-full max-w-[96%] flex-col gap-1.5 pl-0.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            data-testid="floating-chat-copy-btn"
                            aria-label={copiedMsgId === msg.id ? 'Đã sao chép' : 'Sao chép câu trả lời'}
                            onClick={() => void handleCopyMessage(msg)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-md bg-transparent px-2 py-1 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
                          >
                            {copiedMsgId === msg.id ? (
                              <Check size={13} className="text-[var(--jade-ink)]" aria-hidden="true" />
                            ) : (
                              <Copy size={13} aria-hidden="true" />
                            )}
                            <span>{copiedMsgId === msg.id ? 'Đã chép' : 'Sao chép'}</span>
                          </button>

                          <button
                            type="button"
                            data-testid="floating-chat-tts-btn"
                            aria-label={isSpeakingThis ? 'Dừng đọc' : 'Nghe đọc'}
                            onClick={() => void handleToggleSpeak(msg)}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded-md bg-transparent px-2 py-1 text-[12px] font-medium text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
                          >
                            {isTtsLoadingThis ? (
                              <Loader2
                                size={13}
                                className="animate-spin motion-reduce:animate-none"
                                aria-hidden="true"
                              />
                            ) : isSpeakingThis ? (
                              <Square size={12} className="text-[var(--vermilion-ink)]" aria-hidden="true" />
                            ) : (
                              <Volume2 size={13} aria-hidden="true" />
                            )}
                            <span>{isSpeakingThis ? 'Dừng' : 'Nghe'}</span>
                          </button>
                        </div>

                        {hasEvidence && (
                          <details
                            data-testid="floating-chat-evidence"
                            className="group rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)]/80 px-2.5 py-1.5 text-[12.5px]"
                          >
                            <summary className="flex min-h-[32px] cursor-pointer list-none items-center justify-between gap-2 font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]">
                              <span>
                                Căn cứ lá số ({focusPalaces.length} cung · {citations.length} nguồn)
                              </span>
                              <ChevronDown
                                size={14}
                                className="shrink-0 transition-transform group-open:rotate-180"
                                aria-hidden="true"
                              />
                            </summary>

                            <div className="mt-2 space-y-2 border-t border-[var(--border-fine)] pt-2">
                              {jumpablePalaces.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                  {jumpablePalaces.map((fp) => (
                                    <button
                                      key={`chat-palace-${msg.id}-${fp.branchIndex}-${fp.palaceName}`}
                                      type="button"
                                      data-testid={`floating-chat-inspect-palace-${fp.branchIndex}`}
                                      onClick={() => handleInspectPalaceFromChat(fp.branchIndex)}
                                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[12px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--vermilion-anchor)] hover:text-[var(--vermilion-ink)] cursor-pointer"
                                    >
                                      <Compass size={12} aria-hidden="true" />
                                      <span>
                                        Soi Cung {fp.palaceName.trim()}
                                        {fp.branchVi?.trim() ? ` (${fp.branchVi.trim()})` : ''}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}

                              {citations.length > 0 && (
                                <CitationAccordion
                                  label={`Nguồn cổ thư (${citations.length} trích dẫn)`}
                                  citations={citations}
                                  forceOpen
                                  onSelectBranch={handleInspectPalaceFromChat}
                                />
                              )}
                            </div>
                          </details>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* CWE-359 Voice Privacy Opt-In Banner (shown when local Vietnamese voice is unavailable or opted in) */}
          {(showVoicePrivacyBanner || allowCloudVoice || voiceError) && (
            <div
              role="status"
              data-testid="floating-chat-voice-privacy-banner"
              className="shrink-0 border-t border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 py-2 text-[12px] text-[var(--ink-deep)]"
            >
              {voiceError && (
                <p role="alert" className="m-0 mb-1.5 font-medium text-[var(--vermilion-ink)]">
                  {voiceError}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="m-0 min-w-0 flex-1 leading-snug text-[var(--ink-secondary)]">
                  {allowCloudVoice
                    ? 'Đã bật giọng đọc đám mây / ngoài máy. Nhấn “Nghe” để phát.'
                    : 'Chưa có giọng tiếng Việt ngoại tuyến — chỉ dùng giọng đọc ngoài máy khi bạn bật đồng ý.'}
                </p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={allowCloudVoice}
                  data-testid="floating-chat-cloud-voice-toggle"
                  onClick={handleToggleCloudVoice}
                  className={cn(
                    'inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11.5px] font-semibold transition-colors cursor-pointer',
                    allowCloudVoice
                      ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-deep)] hover:border-[var(--vermilion-border)]',
                  )}
                >
                  <span>{allowCloudVoice ? 'Đang bật giọng ngoài máy' : 'Bật giọng đám mây'}</span>
                </button>
              </div>
            </div>
          )}

          {/* ChatGPT Composer */}
          <form
            onSubmit={handleSubmit}
            className="shrink-0 border-t border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 pb-2.5 pt-2.5"
          >
            <div className="flex items-end gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 focus-within:border-[var(--vermilion-anchor)]">
              <textarea
                ref={inputRef}
                data-testid="floating-chat-input"
                aria-label="Nhập câu hỏi cho Trợ lý AI"
                rows={1}
                maxLength={600}
                value={input}
                onChange={(e) => {
                  pendingTopicRef.current = undefined;
                  setInput(e.target.value);
                }}
                onKeyDown={handleComposerKeyDown}
                placeholder={`Hỏi về lá số, công việc, tài lộc, năm ${report.targetYear + 1}...`}
                className="max-h-[120px] min-h-[40px] flex-1 resize-none border-0 bg-transparent px-1 py-2 text-[14px] leading-snug text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />

              {isBusy ? (
                <button
                  type="button"
                  data-testid="floating-chat-stop-btn"
                  aria-label="Dừng trả lời"
                  onClick={handleStopStreaming}
                  className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-[var(--ink-deep)] text-[var(--bg-surface)] transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <Square size={14} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="submit"
                  data-testid="floating-chat-send-btn"
                  aria-label="Gửi câu hỏi"
                  disabled={input.trim().length < 2}
                  className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-[var(--vermilion-anchor)] text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] disabled:opacity-40 cursor-pointer"
                >
                  <Send size={15} aria-hidden="true" />
                </button>
              )}
            </div>
            <p className="m-0 mt-1.5 text-center text-[11.5px] text-[var(--ink-muted)]">
              Không lưu ngày sinh lên máy chủ · Đối chiếu lá số tất định
            </p>
          </form>
        </section>
      )}
    </>
  );
}

export default FloatingAiChatWidget;
