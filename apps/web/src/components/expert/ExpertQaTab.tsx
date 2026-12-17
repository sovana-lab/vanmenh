import { Component, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Loader2,
  MessageSquare,
  Printer,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  askExpertQuestion,
  toBirthInputPayload,
  type RectificationAnswerInput,
} from '../../lib/apiClient';
import {
  buildCompactChartSummary,
  buildDeterministicEvidenceSummary,
  requestWorkerAiChat,
  type WorkerAiChatMessage,
} from '../../lib/aiChartEvidence';
import { copyTextWithFallback } from '../../lib/clipboard';
import { sanitizeLegacyTuViScoreText } from '../../lib/classicalPulseLabels';
import { cn } from '../../lib/cn';
import type { ReadingModeId } from '../../lib/readingPrefs';
import type { BirthProfileState } from '../../lib/urlState';
import type {
  WebExpertQaAnswer,
  WebExpertQaTopicId,
  WebExpertQaTopicMeta,
  WebExpertReportViewModel,
  WebExpertSuggestedQuestion,
  WebFullBundle,
} from '../../types/viewModels';
import { GlossaryText } from '../ui/GlossaryText';
import { AiExternalQuestionContext, AiThaySoCard } from './AiThaySoCard';
import { CitationAccordion } from './CitationAccordion';

export interface ExpertQaTabProps {
  profile: BirthProfileState;
  bundle?: WebFullBundle;
  report: WebExpertReportViewModel;
  readingMode?: ReadingModeId;
  rectAnswers?: readonly RectificationAnswerInput[];
  rectStatus?: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
  onInspectPalace: (branchIndex: number) => void;
}

const AI_OFFLINE_FRIENDLY_NOTE =
  'AI mở rộng cần kết nối máy chủ AI; phần trả lời theo lá số phía trên luôn hoạt động ngay lập tức qua bộ máy đối chiếu lá số cục bộ, không phụ thuộc kết nối AI đám mây.';

function formatDeterministicAnswerForCopy(
  answer: WebExpertQaAnswer,
  aiReplyMarkdown?: string | null,
): string {
  const parts = [
    `HỎI CHUYÊN GIA · ${answer.topicLabelVi.trim()} (${answer.code})`,
    `Câu hỏi: ${answer.questionEchoVi}`,
  ];
  if (aiReplyMarkdown?.trim()) {
    parts.push('', 'ĐỐI THOẠI AI BÁM LÁ SỐ:', sanitizeLegacyTuViScoreText(aiReplyMarkdown.trim()));
  }
  parts.push(
    '',
    sanitizeLegacyTuViScoreText(answer.verdictVi),
    sanitizeLegacyTuViScoreText(answer.starAnalysisVi),
    sanitizeLegacyTuViScoreText(answer.timingAnalysisVi),
    sanitizeLegacyTuViScoreText(answer.cautionAndAdviceVi),
  );
  if (answer.specialNoticeVi) {
    parts.push('', `${answer.specialNoticeVi.titleVi}: ${answer.specialNoticeVi.bodyVi}`);
  }
  if (answer.disclaimerVi) {
    parts.push('', answer.disclaimerVi);
  }
  return parts.filter((line) => line !== undefined).join('\n');
}

interface HybridChatTurn {
  readonly id: string;
  readonly question: string;
  readonly answer: WebExpertQaAnswer;
  readonly aiReplyMarkdown: string | null;
  readonly aiStatus: 'idle' | 'loading' | 'ready' | 'fallback';
  readonly aiGuarded?: boolean;
}

const MAX_CHAT_TURNS = 6;

function renderSafeAiMarkdown(markdown: string, glossaryEnabled: boolean): ReactNode {
  const safe = sanitizeLegacyTuViScoreText(markdown).replace(/\r\n?/g, '\n').trim();
  const lines = safe.split('\n');
  const blocks: ReactNode[] = [];
  let bulletBuffer: string[] = [];

  const flushBullets = (keyPrefix: string) => {
    if (bulletBuffer.length === 0) return;
    blocks.push(
      <ul key={`${keyPrefix}-ul`} className="my-2 list-disc space-y-1.5 pl-5">
        {bulletBuffer.map((item, idx) => (
          <li key={`${keyPrefix}-li-${idx}`} className="leading-[1.72]">
            <GlossaryText text={item} enabled={glossaryEnabled} />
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
      bulletBuffer.push(bulletMatch[1].replace(/\*\*/g, ''));
      return;
    }
    flushBullets(`p-${index}`);
    const headingMatch = /^\*\*([^*]+)\*\*:?$/.exec(line);
    if (headingMatch?.[1]) {
      blocks.push(
        <p key={`h-${index}`} className="mb-1 mt-3 font-semibold text-[var(--ink-deep)] first:mt-0">
          {headingMatch[1]}
        </p>,
      );
      return;
    }
    blocks.push(
      <p key={`t-${index}`} className="my-1.5 leading-[1.76] first:mt-0">
        <GlossaryText text={line.replace(/\*\*/g, '')} enabled={glossaryEnabled} />
      </p>,
    );
  });
  flushBullets('end');
  return blocks;
}

/**
 * Normalizes topic hints and palace citations so orphan leading separators (`|`, `·`)
 * never render and palace references (`Cung Quan Lộc`, etc.) are cleanly capitalized.
 */
export function formatExpertPalaceCopy(raw: string): string {
  const segments = raw
    .split(/[|·•]/)
    .map((segment) => segment.trim())
    .filter(Boolean);
  if (segments.length === 0) return '';
  const joined = segments.join(' · ');
  const normalizedPalaces = joined.replace(
    /(^|(?:·|:)\s*)cung(?=\s+\S)/gu,
    '$1Cung',
  );
  return normalizedPalaces.charAt(0).toUpperCase() + normalizedPalaces.slice(1);
}

const OFF_TOPIC_LEAK_GUARD: Partial<Record<WebExpertQaTopicId, RegExp>> = {
  'cong-danh': /\b(?:hôn nhân|kết hôn|phu thê|tình duyên|vợ chồng|con cái|tử tức|nhà đất|điền trạch)\b/iu,
  'tien-bac': /\b(?:hôn nhân|kết hôn|phu thê|tình duyên|vợ chồng|con cái|tử tức)\b/iu,
  'tinh-duyen': /\b(?:quan lộc|chuyển việc|nhà đất|điền trạch|tử tức)\b/iu,
  'nha-dat': /\b(?:hôn nhân|kết hôn|phu thê|tình duyên|con cái|tử tức)\b/iu,
  'suc-khoe': /\b(?:hôn nhân|kết hôn|phu thê|tình duyên|mua nhà|điền trạch)\b/iu,
  'con-cai': /\b(?:quan lộc|chuyển việc|hao tài)\b/iu,
};

function normalizePromptKey(value: string): string {
  return formatExpertPalaceCopy(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function buildTopicFallbackSuggestions(
  topicId: WebExpertQaTopicId,
  topicMeta: WebExpertQaTopicMeta | undefined,
  report: WebExpertReportViewModel,
): WebExpertSuggestedQuestion[] {
  const targetYear = report.targetYear;
  const nominalAge = report.nominalAge;
  const defaultQ = topicMeta?.defaultQuestionVi?.trim();

  if (report.mode === 'INVARIANT_ONLY') {
    const invariantMap: Record<WebExpertQaTopicId, WebExpertSuggestedQuestion[]> = {
      'cong-danh': [
        {
          topicId: 'cong-danh',
          labelVi: 'Phong cách làm việc hợp Dụng Thần Bát Tự',
          questionVi:
            defaultQ ||
            'Môi trường và phong cách làm việc nào hợp với Dụng Thần Bát Tự của tôi?',
        },
      ],
      'tien-bac': [
        {
          topicId: 'tien-bac',
          labelVi: 'Nguyên tắc giữ tiền theo ngũ hành Bát Tự',
          questionVi:
            defaultQ || 'Chiến lược tích lũy tài chính nào hợp với ngũ hành Bát Tự của tôi?',
        },
      ],
      'tinh-duyen': [
        {
          topicId: 'tinh-duyen',
          labelVi: 'Cách xem rõ đường tình duyên khi chưa rõ giờ sinh',
          questionVi:
            defaultQ || 'Làm sao để xem chính xác tình duyên khi tôi chưa rõ giờ sinh?',
        },
      ],
      'nha-dat': [
        {
          topicId: 'nha-dat',
          labelVi: 'Cách tích sản hợp ngũ hành Bát Tự',
          questionVi: defaultQ || 'Ngũ hành Bát Tự của tôi hợp hướng và cách tích sản nào?',
        },
      ],
      'suc-khoe': [
        {
          topicId: 'suc-khoe',
          labelVi: 'Điều chỉnh nhịp sinh hoạt theo Điều Hầu Bát Tự',
          questionVi:
            defaultQ || 'Theo ngũ hành Bát Tự, tôi cần giữ sức khỏe và điều chỉnh thói quen gì?',
        },
      ],
      'con-cai': [
        {
          topicId: 'con-cai',
          labelVi: 'Cách mở luận giải chi tiết đường con cái',
          questionVi: defaultQ || 'Tôi cần làm gì để mở luận giải chi tiết đường con cái?',
        },
      ],
      'nam-hien-tai': [
        {
          topicId: 'nam-hien-tai',
          labelVi: `Ưu tiên năm ${targetYear} theo Dụng Thần Bát Tự`,
          questionVi:
            defaultQ || `Năm ${targetYear} tôi nên ưu tiên điều gì theo ngũ hành Dụng Thần?`,
        },
      ],
    };
    const preset = invariantMap[topicId];
    if (preset) return preset;
    return defaultQ ? [{ topicId, labelVi: defaultQ, questionVi: defaultQ }] : [];
  }

  const palaceName = topicMeta?.focusPalaceName?.trim();
  const palaceBranch = topicMeta?.focusBranchVi?.trim();
  const palaceRef = palaceName
    ? `Cung ${palaceName}${palaceBranch ? ` (${palaceBranch})` : ''}`
    : 'lá số hiện tại';

  const fullMap: Record<WebExpertQaTopicId, WebExpertSuggestedQuestion[]> = {
    'cong-danh': [
      {
        topicId: 'cong-danh',
        labelVi: `Tuổi ${nominalAge} · Hướng phát triển sự nghiệp phù hợp`,
        questionVi:
          defaultQ || `Tuổi ${nominalAge}, ${palaceRef} hợp hướng sự nghiệp nào để đi đường dài?`,
      },
      {
        topicId: 'cong-danh',
        labelVi: `Năm ${targetYear} · Nên chuyển hướng hay củng cố vị thế?`,
        questionVi: `Năm ${targetYear}, theo ${palaceRef} và vận hạn hiện tại tôi nên chuyển hướng công việc hay giữ ổn định?`,
      },
    ],
    'tien-bac': [
      {
        topicId: 'tien-bac',
        labelVi: `Dòng tiền & điểm cần tránh hao tài năm ${targetYear}`,
        questionVi: `Năm ${targetYear}, ${palaceRef} báo hiệu dòng tiền mạnh ở đâu và nên tránh rủi ro tài chính nào?`,
      },
      {
        topicId: 'tien-bac',
        labelVi: 'Hợp tích lũy bền vững hay đầu tư mở rộng?',
        questionVi:
          defaultQ ||
          `Theo ${palaceRef}, tôi hợp tích lũy bền vững hay mở rộng kinh doanh, đầu tư?`,
      },
    ],
    'tinh-duyen': [
      {
        topicId: 'tinh-duyen',
        labelVi: 'Mẫu người đồng hành & cách giữ hòa khí lâu bền',
        questionVi: `Theo ${palaceRef}, chuyện tình cảm của tôi hợp người đồng hành thế nào và cần lưu ý gì để bền lâu?`,
      },
      {
        topicId: 'tinh-duyen',
        labelVi: `Chuyển biến tình cảm & gia đạo năm ${targetYear}`,
        questionVi:
          defaultQ ||
          `Năm ${targetYear}, chuyện tình cảm và gia đạo theo ${palaceRef} có điểm sáng nào đáng chú ý?`,
      },
    ],
    'nha-dat': [
      {
        topicId: 'nha-dat',
        labelVi: 'Giai đoạn nào thuận mua nhà đất & tích sản?',
        questionVi:
          defaultQ ||
          `Theo ${palaceRef}, giai đoạn nào thuận lợi để mua nhà đất hoặc tích sản dài hạn?`,
      },
      {
        topicId: 'nha-dat',
        labelVi: `Năm ${targetYear} có thuận mua bán hay sửa sang nhà cửa?`,
        questionVi: `Năm ${targetYear}, ${palaceRef} và Tài Bạch có ủng hộ việc mua bán, sửa sang nhà cửa không?`,
      },
      {
        topicId: 'nha-dat',
        labelVi: 'Lưu ý giữ điền sản bền & tránh rủi ro giấy tờ',
        questionVi: `Với ${palaceRef}, tôi cần lưu ý gì khi đứng tên, vay mua hoặc giữ tài sản nhà đất?`,
      },
    ],
    'suc-khoe': [
      {
        topicId: 'suc-khoe',
        labelVi: 'Nhịp sinh hoạt & thói quen nghỉ ngơi nên giữ đều',
        questionVi:
          defaultQ ||
          `Theo ${palaceRef} và Ngũ Hành Bát Tự, tôi nên giữ nhịp sinh hoạt và nghỉ ngơi như thế nào?`,
      },
      {
        topicId: 'suc-khoe',
        labelVi: 'Điểm dễ quá tải sức khỏe cần chủ động phòng ngừa',
        questionVi: `Với ${palaceRef} và khí hậu Bát Tự, cơ thể tôi dễ mệt ở đâu và nên điều chỉnh thói quen nào?`,
      },
      {
        topicId: 'suc-khoe',
        labelVi: `Năng lượng & nhịp giảm tải trong năm ${targetYear}`,
        questionVi: `Năm ${targetYear}, nhịp sức khỏe của tôi có giai đoạn nào cần chủ động giảm áp lực công việc không?`,
      },
    ],
    'con-cai': [
      {
        topicId: 'con-cai',
        labelVi: 'Đường con cái & cách đồng hành gia đình',
        questionVi:
          defaultQ ||
          `Theo ${palaceRef}, đường con cái của tôi có điểm gì nổi bật và cần lưu ý gì khi nuôi dạy?`,
      },
      {
        topicId: 'con-cai',
        labelVi: `Năm ${targetYear} có thuận cho kế hoạch con cái không?`,
        questionVi: `Năm ${targetYear}, trục ${palaceRef} – Điền Trạch có thuận lợi cho kế hoạch sinh con hoặc chăm sóc con cái không?`,
      },
    ],
    'nam-hien-tai': [
      {
        topicId: 'nam-hien-tai',
        labelVi: `Cơ hội & rủi ro nổi bật năm ${targetYear} (tuổi ${nominalAge})`,
        questionVi:
          defaultQ || `Năm ${targetYear} (tuổi ${nominalAge}) có cơ hội và rủi ro gì nổi bật nhất?`,
      },
      {
        topicId: 'nam-hien-tai',
        labelVi: `Tháng nào sáng nhất và tháng nào nên thủ chắc năm ${targetYear}?`,
        questionVi: `Trong năm ${targetYear}, những tháng âm lịch nào thuận để tiến và tháng nào nên chậm lại?`,
      },
    ],
  };

  const preset = fullMap[topicId];
  if (preset) return preset;
  return defaultQ ? [{ topicId, labelVi: defaultQ, questionVi: defaultQ }] : [];
}

/**
 * Returns strictly topic-scoped suggested prompts for the active tab,
 * preserving matching bundle/API suggestions first and filling with
 * grounded topic-specific prompts so off-topic prompts never leak across tabs.
 */
export function getScopedSuggestedQuestions(
  activeTopicId: WebExpertQaTopicId,
  activeTopicMeta: WebExpertQaTopicMeta | undefined,
  suggestedQuestions: readonly WebExpertSuggestedQuestion[],
  report: WebExpertReportViewModel,
): WebExpertSuggestedQuestion[] {
  if (report.qaPresets.topics.length === 0 && suggestedQuestions.length === 0) {
    return [];
  }

  const leakPattern = OFF_TOPIC_LEAK_GUARD[activeTopicId];
  const seenKeys = new Set<string>();
  const scoped: WebExpertSuggestedQuestion[] = [];

  const pushUnique = (item: WebExpertSuggestedQuestion, checkLeak: boolean) => {
    const label = item.labelVi.trim();
    const question = item.questionVi.trim();
    if (!label || !question) return;
    if (checkLeak && leakPattern && leakPattern.test(`${label} ${question}`)) return;
    const labelKey = normalizePromptKey(label);
    const questionKey = normalizePromptKey(question);
    if (!labelKey || seenKeys.has(labelKey) || seenKeys.has(questionKey)) return;
    seenKeys.add(labelKey);
    seenKeys.add(questionKey);
    scoped.push({ ...item, topicId: activeTopicId });
  };

  for (const sq of suggestedQuestions) {
    if (sq.topicId === activeTopicId) {
      pushUnique(sq, true);
    }
  }

  for (const fallback of buildTopicFallbackSuggestions(activeTopicId, activeTopicMeta, report)) {
    if (scoped.length >= 3) break;
    pushUnique(fallback, false);
  }

  return scoped.slice(0, 3);
}

class AiCardErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <p
          role="status"
          data-testid="expert-qa-ai-fallback"
          className="m-0 border-l-2 border-[var(--border-strong)] pl-3.5 py-1 text-sm leading-relaxed text-[var(--ink-secondary)]"
        >
          {AI_OFFLINE_FRIENDLY_NOTE}
        </p>
      );
    }
    return this.props.children;
  }
}

export function ExpertQaTab({
  profile,
  bundle,
  report,
  readingMode = 'plain',
  rectAnswers = [],
  rectStatus = null,
  onInspectPalace,
}: ExpertQaTabProps) {
  const draft = useContext(AiExternalQuestionContext);
  const [showAi, setShowAi] = useState(Boolean(draft?.text.trim()));
  const isPlain = readingMode === 'plain';
  const { topics, suggestedQuestions } = report.qaPresets;
  const [selectedTopic, setSelectedTopic] = useState<WebExpertQaTopicId>(() =>
    topics.some((t) => t.id === 'cong-danh') ? 'cong-danh' : (topics[0]?.id ?? 'cong-danh'),
  );
  const [questionText, setQuestionText] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeAnswer, setActiveAnswer] = useState<WebExpertQaAnswer | null>(null);
  const [chatTurns, setChatTurns] = useState<HybridChatTurn[]>([]);
  const [history, setHistory] = useState<WebExpertQaAnswer[]>([]);
  const [copiedAnswerCode, setCopiedAnswerCode] = useState<string | null>(null);
  const askAbortRef = useRef<AbortController | null>(null);
  const chatAbortRef = useRef<AbortController | null>(null);
  const chatTurnsRef = useRef<HybridChatTurn[]>([]);
  const askSeqRef = useRef(0);
  const isMountedRef = useRef(true);
  const progressTimersRef = useRef<number[]>([]);
  const copyTimerRef = useRef<number | null>(null);
  const chartSha256 = bundle?.chartSha256 ?? null;
  const prevChartShaRef = useRef<string | null>(chartSha256);

  chatTurnsRef.current = chatTurns;

  const clearProgressTimers = () => {
    for (const timerId of progressTimersRef.current) {
      window.clearTimeout(timerId);
    }
    progressTimersRef.current = [];
  };

  const clearCopyTimer = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      askSeqRef.current += 1;
      askAbortRef.current?.abort();
      askAbortRef.current = null;
      chatAbortRef.current?.abort();
      chatAbortRef.current = null;
      clearProgressTimers();
      clearCopyTimer();
    };
  }, []);

  useEffect(() => {
    if (prevChartShaRef.current === chartSha256) return;
    prevChartShaRef.current = chartSha256;
    askSeqRef.current += 1;
    askAbortRef.current?.abort();
    askAbortRef.current = null;
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    clearProgressTimers();
    clearCopyTimer();
    setLoading(false);
    setProgressStep(0);
    setErrorMsg(null);
    setActiveAnswer(null);
    setChatTurns([]);
    setHistory([]);
    setCopiedAnswerCode(null);
  }, [chartSha256]);

  const activeTopicMeta = topics.find((t) => t.id === selectedTopic) ?? topics[0];
  const activeTopicId = activeTopicMeta?.id ?? selectedTopic;
  const scopedSuggestedQuestions = getScopedSuggestedQuestions(
    activeTopicId,
    activeTopicMeta,
    suggestedQuestions,
    report,
  );
  const hasAiExpansion = Boolean(bundle && report.mode === 'FULL');
  const formattedTopicHint = activeTopicMeta ? formatExpertPalaceCopy(activeTopicMeta.hintVi) : '';
  const loadingFocusLabel = [
    activeTopicMeta?.focusPalaceName
      ? formatExpertPalaceCopy(activeTopicMeta.focusPalaceName)
      : '',
    activeTopicMeta?.focusBranchVi?.trim() ? `(${activeTopicMeta.focusBranchVi.trim()})` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const runAsk = async (textToAsk: string, explicitTopic?: WebExpertQaTopicId) => {
    const clean = textToAsk.trim();
    if (clean.length < 2) {
      setErrorMsg('Vui lòng nhập câu hỏi hoặc chọn một câu hỏi gợi ý bên dưới.');
      return;
    }

    askAbortRef.current?.abort();
    chatAbortRef.current?.abort();
    clearProgressTimers();

    const controller = new AbortController();
    askAbortRef.current = controller;
    const seq = ++askSeqRef.current;

    setErrorMsg(null);
    setLoading(true);
    setProgressStep(1);

    const t1 = window.setTimeout(() => {
      if (isMountedRef.current && askSeqRef.current === seq) {
        setProgressStep(2);
      }
    }, 180);
    const t2 = window.setTimeout(() => {
      if (isMountedRef.current && askSeqRef.current === seq) {
        setProgressStep(3);
      }
    }, 360);
    progressTimersRef.current = [t1, t2];

    try {
      const res = await askExpertQuestion(
        {
          birthInput: toBirthInputPayload(profile),
          rectAnswers: [...rectAnswers],
          rectStatus,
          ...(explicitTopic ? { topicId: explicitTopic } : {}),
          questionText: clean,
        },
        controller.signal,
      );
      if (!isMountedRef.current || askSeqRef.current !== seq) return;
      const canRunHybridAi = Boolean(bundle && report.mode === 'FULL');
      const turnId = `${res.answer.code}-${seq}`;
      const priorTurns = chatTurnsRef.current.slice(-(MAX_CHAT_TURNS - 1));
      const newTurn: HybridChatTurn = {
        id: turnId,
        question: clean,
        answer: res.answer,
        aiReplyMarkdown: null,
        aiStatus: canRunHybridAi ? 'loading' : 'fallback',
      };

      setActiveAnswer(res.answer);
      setSelectedTopic(res.answer.topicId);
      setChatTurns([...priorTurns, newTurn]);
      setHistory((prev) => {
        const filtered = prev.filter((item) => item.code !== res.answer.code);
        return [res.answer, ...filtered].slice(0, MAX_CHAT_TURNS);
      });

      if (canRunHybridAi && bundle) {
        const chatController = new AbortController();
        chatAbortRef.current = chatController;
        const chartEvidence = buildCompactChartSummary(bundle, report, readingMode);
        const deterministicContext = buildDeterministicEvidenceSummary(res.answer);
        const wireMessages: WorkerAiChatMessage[] = [];
        for (const prevTurn of priorTurns) {
          wireMessages.push({ role: 'user', content: prevTurn.question });
          const assistantEcho =
            prevTurn.aiReplyMarkdown?.trim() ||
            sanitizeLegacyTuViScoreText(prevTurn.answer.verdictVi);
          if (assistantEcho) {
            wireMessages.push({ role: 'assistant', content: assistantEcho.slice(0, 1200) });
          }
        }
        wireMessages.push({ role: 'user', content: clean });

        void requestWorkerAiChat(
          {
            chartEvidence,
            deterministicContext,
            messages: wireMessages,
            readingMode,
          },
          chatController.signal,
        ).then((aiRes) => {
          if (chatAbortRef.current === chatController) {
            chatAbortRef.current = null;
          }
          if (!isMountedRef.current || askSeqRef.current !== seq) return;
          setChatTurns((prev) =>
            prev.map((turn) => {
              if (turn.id !== turnId) return turn;
              if (aiRes?.ok && aiRes.replyMarkdown) {
                return {
                  ...turn,
                  aiReplyMarkdown: aiRes.replyMarkdown,
                  aiStatus: 'ready',
                  aiGuarded: aiRes.guarded,
                };
              }
              return { ...turn, aiStatus: 'fallback' };
            }),
          );
        });
      }
    } catch (err) {
      if (!isMountedRef.current || askSeqRef.current !== seq) return;
      if (
        controller.signal.aborted ||
        (err instanceof Error && err.name === 'AbortError') ||
        (typeof DOMException !== 'undefined' &&
          err instanceof DOMException &&
          err.name === 'AbortError')
      ) {
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi câu hỏi lúc này.');
    } finally {
      if (askAbortRef.current === controller) {
        askAbortRef.current = null;
      }
      if (askSeqRef.current === seq) {
        clearProgressTimers();
        if (isMountedRef.current) {
          setLoading(false);
          setProgressStep(0);
        }
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = questionText.trim() || activeTopicMeta?.defaultQuestionVi || '';
    // ponytail: always pass activeTopicId so generic prompts stay grounded in the user's selected tab
    void runAsk(query, activeTopicId);
  };

  const handlePickTopic = (topicId: WebExpertQaTopicId) => {
    setSelectedTopic(topicId);
    setErrorMsg(null);
  };

  const handlePickSuggested = (topicId: WebExpertQaTopicId, q: string) => {
    setSelectedTopic(topicId);
    setQuestionText(q);
    void runAsk(q, topicId);
  };

  const activeTurn = activeAnswer
    ? [...chatTurns].reverse().find((t) => t.answer.code === activeAnswer.code) ?? null
    : null;
  const priorChatTurns = activeTurn
    ? chatTurns.filter((t) => t.id !== activeTurn.id)
    : chatTurns;

  const handleCopyAnswer = async (answer: WebExpertQaAnswer, aiReplyMarkdown?: string | null) => {
    const ok = await copyTextWithFallback(formatDeterministicAnswerForCopy(answer, aiReplyMarkdown));
    if (!isMountedRef.current || !ok) return;
    setCopiedAnswerCode(answer.code);
    clearCopyTimer();
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      if (isMountedRef.current) {
        setCopiedAnswerCode((prev) => (prev === answer.code ? null : prev));
      }
    }, 2200);
  };

  const handleResetChat = () => {
    askSeqRef.current += 1;
    askAbortRef.current?.abort();
    askAbortRef.current = null;
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    clearProgressTimers();
    setLoading(false);
    setProgressStep(0);
    setErrorMsg(null);
    setActiveAnswer(null);
    setChatTurns([]);
    setHistory([]);
    setQuestionText('');
    const el = document.getElementById('vm-expert-question-input');
    el?.focus();
  };

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[760px] flex-col gap-6">
      {/* Open Editorial Ask Section */}
      <section
        className={cn(
          'vm-qa-form-card min-w-0',
          !hasAiExpansion && 'border-b border-[var(--border-fine)] pb-6',
        )}
        aria-labelledby="expert-qa-heading"
      >
        <header className="mb-4 border-b border-[var(--border-fine)] pb-4">
          <p
            data-testid="expert-qa-kicker"
            className="m-0 mb-1 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]"
          >
            HỎI CHUYÊN GIA · ĐỐI CHIẾU LÁ SỐ TRỰC TIẾP
          </p>
          <h1 id="expert-qa-heading" className="vm-plain-heading m-0">
            Hỏi Theo Lá Số
          </h1>
          <p className="mb-0 mt-1.5 max-w-[62ch] text-[14.5px] leading-relaxed text-[var(--ink-secondary)]">
            Chọn chủ đề rồi nhập câu hỏi — hệ thống đối chiếu trực tiếp cung, sao và lưu niên trên lá số của bạn để trả lời tức thì, đồng thời hỗ trợ đối thoại nhiều lượt cùng AI Thầy Số (tối đa 6 lượt/phiên).
          </p>
        </header>

        {/* Open Hairline Topic Tabs (min-h-[44px], editorial underline active rule, zero boxed clutter or Han seals) */}
        <div
          className="flex flex-wrap gap-x-1.5 gap-y-0.5 border-b border-[var(--border-fine)]"
          role="group"
          aria-label="Chọn chủ đề hỏi chuyên gia"
        >
          {topics.map((topic) => {
            const isSelected = activeTopicId === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handlePickTopic(topic.id)}
                className={cn(
                  'inline-flex min-h-[44px] items-center border-b-2 bg-transparent px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer -mb-px',
                  isSelected
                    ? 'border-[var(--vermilion-anchor)] text-[var(--vermilion-ink)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]',
                )}
              >
                <span>{topic.labelVi}</span>
              </button>
            );
          })}
        </div>

        {/* Quiet Hairline Chart-Aware Hint */}
        {formattedTopicHint && (
          <p
            data-testid="expert-qa-topic-hint"
            className="mt-4 mb-0 flex w-full items-start gap-2 border-l-2 border-[var(--border-strong)] pl-3.5 py-0.5 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]"
          >
            <BookOpen size={14} className="mt-1 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
            <span className="min-w-0 flex-1 break-words">{formattedTopicHint}</span>
          </p>
        )}

        {/* Personalized Suggested Questions — Strictly Scoped to Active Topic */}
        {scopedSuggestedQuestions.length > 0 && (
          <div className="mt-5" data-testid="expert-qa-suggested-list" data-topic-id={activeTopicId}>
            <div className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Gợi ý theo lá số của bạn
            </div>
            <div className="divide-y divide-[var(--border-fine)] border-y border-[var(--border-fine)]">
              {scopedSuggestedQuestions.map((sq, idx) => (
                <button
                  key={`${sq.topicId}-${idx}`}
                  type="button"
                  disabled={loading}
                  onClick={() => handlePickSuggested(sq.topicId, sq.questionVi)}
                  className="flex min-h-[44px] w-full max-w-full items-center justify-between gap-3 bg-transparent px-1 py-2.5 text-left text-[14px] font-medium text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)]/50 hover:text-[var(--vermilion-ink)] disabled:opacity-50 cursor-pointer"
                >
                  <span className="min-w-0 break-words">{formatExpertPalaceCopy(sq.labelVi)}</span>
                  <ArrowUpRight size={15} className="shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Free-Text Question Input & Single Primary Submit */}
        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
          <label htmlFor="vm-expert-question-input" className="text-sm font-semibold text-[var(--ink-deep)]">
            Câu hỏi của bạn
          </label>
          <textarea
            id="vm-expert-question-input"
            rows={3}
            maxLength={600}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !loading) {
                e.preventDefault();
                const query = questionText.trim() || activeTopicMeta?.defaultQuestionVi || '';
                void runAsk(query, activeTopicId);
              }
            }}
            placeholder="Nhập câu hỏi bạn muốn trao đổi theo lá số (nhấn Enter để gửi)..."
            className="w-full min-h-[88px] resize-y rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base leading-relaxed text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] transition-colors focus:border-[var(--vermilion-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
          />

          {errorMsg && (
            <div role="alert" className="text-sm font-semibold text-[var(--vermilion-ink)]">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--vermilion-anchor)] px-5 py-2.5 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] disabled:opacity-50 cursor-pointer sm:w-auto"
            >
              {loading ? (
                <Loader2 size={17} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Send size={16} aria-hidden="true" />
              )}
              <span>
                {loading ? 'Đang soi cung & đối chiếu lưu niên...' : 'Xem luận giải'}
              </span>
            </button>
            {chatTurns.length > 0 && (
              <button
                type="button"
                data-testid="qa-reset-chat-btn"
                onClick={handleResetChat}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-transparent px-3.5 py-2 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Bắt đầu hội thoại mới ({chatTurns.length}/{MAX_CHAT_TURNS})</span>
              </button>
            )}
          </div>
        </form>
      </section>

      {hasAiExpansion && bundle && (
        <details
          data-testid="expert-qa-ai-details"
          open={showAi}
          onToggle={(event) => setShowAi(event.currentTarget.open)}
          className="vm-print-hide border-y border-[var(--border-fine)] bg-[var(--bg-recessed)]/40 px-3 py-1"
        >
          <summary className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 py-2.5 text-sm font-semibold text-[var(--ink-deep)]">
            <span className="inline-flex items-center gap-2">
              <MessageSquare size={15} className="shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
              <span>Mở rộng cùng AI Thầy Số</span>
            </span>
            <span className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
              Tùy chọn · Mở rộng AI
            </span>
          </summary>
          {showAi && (
            <div className="space-y-3 pb-4 pt-1">
              <p
                role="note"
                data-testid="expert-qa-ai-status-note"
                className="m-0 max-w-[62ch] border-l-2 border-[var(--border-strong)] pl-3.5 py-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]"
              >
                {AI_OFFLINE_FRIENDLY_NOTE}
              </p>
              <AiCardErrorBoundary key={bundle.chartSha256}>
                <AiThaySoCard key={bundle.chartSha256} bundle={bundle} report={report} readingMode={readingMode} />
              </AiCardErrorBoundary>
            </div>
          )}
        </details>
      )}
      {/* Brief Real-Time Reading Progress */}
      {loading && (
        <section
          className="border-b border-[var(--border-fine)] py-5"
          aria-live="polite"
        >
          <div className="flex flex-col items-center text-center">
            <Loader2 size={28} className="mb-3 animate-spin motion-reduce:animate-none text-[var(--ink-deep)]" aria-hidden="true" />
            <strong className="mb-3 text-base text-[var(--ink-deep)]">
              Đang xét {loadingFocusLabel || 'lá số'}...
            </strong>
            <div className="flex w-full max-w-[420px] flex-col gap-2 text-left text-sm text-[var(--ink-secondary)]">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="shrink-0 text-[var(--jade-ink)]" aria-hidden="true" />
                <span>Đọc câu hỏi và đối chiếu tuổi hiện tại</span>
              </div>
              <div className={cn('flex items-center gap-2', progressStep < 2 && 'opacity-45')}>
                <CheckCircle2
                  size={15}
                  className={cn('shrink-0', progressStep >= 2 ? 'text-[var(--jade-ink)]' : 'text-[var(--ink-muted)]')}
                  aria-hidden="true"
                />
                <span>Soi chính tinh, tam hợp, giáp cung và Tuần/Triệt</span>
              </div>
              <div className={cn('flex items-center gap-2', progressStep < 3 && 'opacity-45')}>
                <CheckCircle2
                  size={15}
                  className={cn('shrink-0', progressStep >= 3 ? 'text-[var(--jade-ink)]' : 'text-[var(--ink-muted)]')}
                  aria-hidden="true"
                />
                <span>Quét đại hạn &amp; lưu niên tìm mốc thuận lợi</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Earlier Multi-Turn Chat Context */}
      {priorChatTurns.length > 0 && (
        <section
          data-testid="expert-qa-chat-thread"
          aria-label="Mạch hội thoại trước đó trong phiên"
          className="flex flex-col gap-3"
        >
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Mạch hội thoại trước đó ({priorChatTurns.length} lượt)
          </div>
          {priorChatTurns.map((turn) => (
            <div
              key={turn.id}
              className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/35 p-3.5 sm:p-4"
            >
              <div className="mb-2 border-l-2 border-[var(--vermilion-anchor)] pl-3 text-sm text-[var(--ink-deep)]">
                <strong>Bạn hỏi:</strong> {turn.question}
              </div>
              <div className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                {turn.aiStatus === 'ready' && turn.aiReplyMarkdown ? (
                  renderSafeAiMarkdown(turn.aiReplyMarkdown, isPlain)
                ) : (
                  <p className="m-0">
                    <GlossaryText
                      text={sanitizeLegacyTuViScoreText(turn.answer.verdictVi)}
                      enabled={isPlain}
                    />
                  </p>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                <span>
                  {turn.aiStatus === 'ready'
                    ? 'AI Thầy Số · Đã đối chiếu lá số'
                    : 'Đối chiếu lá số tất định'}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveAnswer(turn.answer)}
                  className="min-h-[36px] bg-transparent px-1 font-semibold text-[var(--vermilion-ink)] hover:underline cursor-pointer"
                >
                  Xem lại bằng chứng đầy đủ
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Structured Hybrid AI + Deterministic Grounded Answer Sheet */}
      {!loading && activeAnswer && (
        <article
          data-testid="expert-qa-deterministic-answer"
          className="vm-qa-answer-sheet rounded-xl border border-[var(--border-fine)] border-t-2 border-t-[var(--vermilion-anchor)] bg-[var(--bg-surface)] p-4 sm:p-6"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="m-0 text-xs font-semibold uppercase tracking-wider text-[var(--astral-gold-ink)]">
              {['CHUYÊN GIA TRẢ LỜI', activeAnswer.topicLabelVi.trim().toUpperCase()]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <span
              data-testid="expert-qa-answer-mode-badge"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--jade-ink)]"
            >
              {activeTurn?.aiStatus === 'loading' ? (
                <>
                  <Loader2 size={13} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  <span>Đối chiếu lá số tất định · Đang tổng hợp AI...</span>
                </>
              ) : activeTurn?.aiStatus === 'ready' ? (
                <span>AI Thầy Số · Đối chiếu lá số tất định</span>
              ) : (
                <span>Đối chiếu lá số tất định · Đã luận xong</span>
              )}
            </span>
          </div>

          <div className="my-4 border-l-2 border-[var(--vermilion-anchor)] pl-3.5 text-[15px] leading-relaxed text-[var(--ink-deep)]">
            <strong>Câu hỏi:</strong> {activeAnswer.questionEchoVi}
          </div>

          {activeTurn?.aiStatus === 'ready' && activeTurn.aiReplyMarkdown && (
            <div
              data-testid="expert-qa-ai-reply"
              className="mb-5 max-w-[62ch] rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/45 p-4 text-[15.5px] text-[var(--ink-deep)]"
            >
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--vermilion-ink)]">
                <MessageSquare size={14} aria-hidden="true" />
                <span>Đối thoại AI bám lá số (lượt {chatTurns.length}/{MAX_CHAT_TURNS})</span>
              </div>
              {renderSafeAiMarkdown(activeTurn.aiReplyMarkdown, isPlain)}
            </div>
          )}

          <div className="space-y-3.5 text-[15.5px] leading-[1.78] text-[var(--ink-deep)] max-w-[62ch]">
            {activeTurn?.aiStatus === 'ready' && (
              <p className="m-0 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Bằng chứng đối chiếu tất định
              </p>
            )}
            <p className="m-0 font-medium">
              <GlossaryText text={sanitizeLegacyTuViScoreText(activeAnswer.verdictVi)} enabled={isPlain} />
            </p>
            <p className="m-0">
              <GlossaryText text={sanitizeLegacyTuViScoreText(activeAnswer.starAnalysisVi)} enabled={isPlain} />
            </p>
            <p className="m-0">
              <GlossaryText text={sanitizeLegacyTuViScoreText(activeAnswer.timingAnalysisVi)} enabled={isPlain} />
            </p>
            <p className="m-0">
              <GlossaryText text={sanitizeLegacyTuViScoreText(activeAnswer.cautionAndAdviceVi)} enabled={isPlain} />
            </p>
          </div>

          {activeAnswer.specialNoticeVi && (
            <div className="mt-5 max-w-[62ch] border-y border-[var(--border-fine)] border-l-2 border-l-[var(--vermilion-anchor)] bg-transparent py-3.5 pl-4">
              <div className="mb-1 text-sm font-bold text-[var(--vermilion-ink)]">
                {activeAnswer.specialNoticeVi.titleVi}
              </div>
              <div className="text-sm leading-relaxed text-[var(--ink-deep)]">
                <GlossaryText text={activeAnswer.specialNoticeVi.bodyVi} enabled={isPlain} />
              </div>
            </div>
          )}

          {activeAnswer.evidence.focusPalaces.some((fp) => fp.branchIndex >= 0) && (
            <div
              className="vm-print-hide mt-4 flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Mở nhanh cung trọng tâm"
            >
              {activeAnswer.evidence.focusPalaces
                .filter((fp) => fp.branchIndex >= 0)
                .map((fp) => (
                  <button
                    key={`jump-${fp.palaceName}-${fp.branchIndex}-${fp.relationVi}`}
                    type="button"
                    data-testid={`qa-inspect-palace-${fp.branchIndex}`}
                    onClick={() => onInspectPalace(fp.branchIndex)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-transparent px-3 py-2 text-[13px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]/60 cursor-pointer"
                  >
                    <Compass size={14} aria-hidden="true" />
                    <span>
                      Soi Cung {fp.palaceName.trim()}
                      {fp.branchVi?.trim() ? ` (${fp.branchVi.trim()})` : ''}
                    </span>
                  </button>
                ))}
            </div>
          )}

          <CitationAccordion
            label={`Căn cứ sao & nguồn cổ thư (${activeAnswer.evidence.classicalCitations.length} nguồn)`}
            focusPalaces={activeAnswer.evidence.focusPalaces}
            citations={activeAnswer.evidence.classicalCitations}
            onSelectBranch={onInspectPalace}
          />

          <p className="mb-3.5 mt-4 max-w-[62ch] text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
            {activeAnswer.disclaimerVi}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-fine)] pt-3 text-xs text-[var(--ink-muted)]">
            <span>
              Mã bài <strong className="font-code text-[var(--ink-secondary)]">{activeAnswer.code}</strong>
            </span>
            <div className="vm-print-hide flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="qa-copy-answer-btn"
                onClick={() => void handleCopyAnswer(activeAnswer, activeTurn?.aiReplyMarkdown)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-transparent px-3 py-2 text-[13px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]/60 cursor-pointer"
              >
                {copiedAnswerCode === activeAnswer.code ? (
                  <Check size={14} className="text-[var(--jade-ink)]" aria-hidden="true" />
                ) : (
                  <Copy size={14} aria-hidden="true" />
                )}
                <span>
                  {copiedAnswerCode === activeAnswer.code ? 'Đã sao chép' : 'Sao chép câu trả lời'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-transparent px-3 py-2 text-[13px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]/60 cursor-pointer"
              >
                <Printer size={14} aria-hidden="true" />
                <span>In bài</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuestionText('');
                  const el = document.getElementById('vm-expert-question-input');
                  el?.focus();
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-transparent px-3 py-2 text-[13px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]/60 cursor-pointer"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Hỏi câu khác</span>
              </button>
            </div>
          </div>
        </article>
      )}

      {/* Session Q&A History */}
      {history.length > 1 && (
        <section className="vm-print-hide pt-2">
          <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Các câu đã hỏi trong phiên ({history.length})
          </div>
          <div className="divide-y divide-[var(--border-fine)] border-y border-[var(--border-fine)]">
            {history.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setActiveAnswer(item)}
                className={cn(
                  'flex min-h-[44px] w-full items-center justify-between gap-2 bg-transparent px-2 py-2.5 text-left text-sm transition-colors cursor-pointer',
                  activeAnswer?.code === item.code
                    ? 'border-l-2 border-l-[var(--vermilion-anchor)] pl-3 text-[var(--vermilion-ink)]'
                    : 'hover:bg-[var(--bg-recessed)]/50',
                )}
              >
                <strong className="truncate text-[var(--ink-deep)]">
                  {[item.topicLabelVi.trim(), item.questionEchoVi.trim().slice(0, 72)]
                    .filter(Boolean)
                    .join(' · ')}
                </strong>
                <span className="shrink-0 font-code text-xs text-[var(--ink-muted)]">{item.code}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
