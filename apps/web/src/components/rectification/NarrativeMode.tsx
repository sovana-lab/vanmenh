import { useState } from 'react';
import { CheckCircle2, Search, Sparkles } from 'lucide-react';
import { BRANCHES_VI } from '../../lib/constants';
import { SHICHEN_TIME_RANGES } from '../../lib/starMetadata';
import { EventReviewList, type ReviewedEventItem } from './EventReviewList';

export interface NarrativeAnswerInput {
  questionId: string;
  answer: string;
}

interface RawCandidateHourMatch {
  shichenBranch?: number;
  shichen_branch?: number;
  shichenBranchVi?: string;
  shichen_branch_vi?: string;
  probMicro?: number;
  prob_micro?: number;
  matchedEvidenceVi?: string[];
  matched_evidence_vi?: string[];
}

interface RawTieBreakerOption {
  id: string;
  labelVi?: string;
  label_vi?: string;
}

interface RawTieBreakerQuestion {
  questionId?: string;
  question_id?: string;
  question?: {
    id?: string;
    promptVi?: string;
    prompt_vi?: string;
    options?: RawTieBreakerOption[];
  };
  id?: string;
  promptVi?: string;
  prompt_vi?: string;
  options?: RawTieBreakerOption[];
}

interface RawNarrativeApiResponse {
  confidenceStatus?: 'HIGH_CONFIDENCE' | 'NEEDS_TIE_BREAKER';
  confidence_status?: 'HIGH_CONFIDENCE' | 'NEEDS_TIE_BREAKER';
  topShichen?: number;
  top_shichen?: number;
  topShichenVi?: string;
  top_shichen_vi?: string;
  candidates?: RawCandidateHourMatch[];
  tieBreakerQuestions?: RawTieBreakerQuestion[];
  tie_breaker_questions?: RawTieBreakerQuestion[];
  error?: string | { code?: string; message?: string };
}

interface RawExtractApiResponse {
  ok?: boolean;
  extractor?: 'gemini' | 'magpie' | 'offline' | 'wikidata';
  events?: ReviewedEventItem[];
  figure?: {
    qid: string;
    label: string;
    birthDate: string;
    wikipediaUrl?: string;
  };
  error?: string | { code?: string; message?: string };
}

interface NormalizedCandidate {
  shichenBranch: number;
  shichenBranchVi: string;
  probMicro: number;
  matchedEvidenceVi: string[];
}

interface NormalizedTieBreaker {
  questionId: string;
  promptVi: string;
  options: Array<{ id: string; labelVi: string }>;
}

interface NormalizedNarrativeResult {
  confidenceStatus: 'HIGH_CONFIDENCE' | 'NEEDS_TIE_BREAKER';
  topShichen: number;
  topShichenVi: string;
  candidates: NormalizedCandidate[];
  tieBreakerQuestions: NormalizedTieBreaker[];
}

const EXAMPLE_CHIPS: ReadonlyArray<{ id: string; label: string; text: string }> = [
  {
    id: 'career',
    label: 'Sự nghiệp & Học vấn',
    text: '2015 đỗ đại học top đầu, 2019 thăng chức trưởng nhóm, 2022 chuyển việc thu nhập tăng mạnh.',
  },
  {
    id: 'turning',
    label: 'Biến cố & Chuyển hướng',
    text: '2016 gặp tai nạn giao thông nhẹ, 2020 mất tiền đầu tư, 2023 kết hôn và chuyển sang thành phố mới.',
  },
  {
    id: 'family',
    label: 'Khởi nghiệp & Gia đạo',
    text: '2018 lập gia đình, 2020 sinh con đầu lòng, 2021 mở công ty riêng gặp nhiều thử thách nhưng 2024 ổn định.',
  },
];

function formatHourLabel(branchIndex: number, rawLabel?: string): string {
  const base = rawLabel?.trim() || BRANCHES_VI[branchIndex] || '';
  const name = base.startsWith('Giờ ') ? base : `Giờ ${base}`;
  const range = SHICHEN_TIME_RANGES[branchIndex];
  return range ? `${name} (${range})` : name;
}

function readApiErrorMessage(raw: RawNarrativeApiResponse | RawExtractApiResponse, fallback: string): string {
  if (typeof raw.error === 'string' && raw.error.trim()) return raw.error;
  if (raw.error && typeof raw.error === 'object' && typeof raw.error.message === 'string' && raw.error.message.trim()) {
    return raw.error.message;
  }
  return fallback;
}

function normalizeResponse(raw: RawNarrativeApiResponse): NormalizedNarrativeResult {
  const candidates: NormalizedCandidate[] = (raw.candidates ?? []).map((item) => {
    const branch = item.shichenBranch ?? item.shichen_branch ?? 0;
    return {
      shichenBranch: branch,
      shichenBranchVi: formatHourLabel(branch, item.shichenBranchVi ?? item.shichen_branch_vi),
      probMicro: item.probMicro ?? item.prob_micro ?? 0,
      matchedEvidenceVi: item.matchedEvidenceVi ?? item.matched_evidence_vi ?? [],
    };
  });

  const rawQuestions = raw.tieBreakerQuestions ?? raw.tie_breaker_questions ?? [];
  const tieBreakerQuestions: NormalizedTieBreaker[] = rawQuestions.slice(0, 2).map((item, idx) => {
    const q = item.question ?? item;
    const questionId = item.questionId ?? item.question_id ?? q.id ?? `tie-${idx}`;
    return {
      questionId,
      promptVi: q.promptVi ?? q.prompt_vi ?? '',
      options: (q.options ?? []).map((opt) => ({
        id: opt.id,
        labelVi: opt.labelVi ?? opt.label_vi ?? opt.id,
      })),
    };
  });

  const topShichen = raw.topShichen ?? raw.top_shichen ?? candidates[0]?.shichenBranch ?? 0;
  return {
    confidenceStatus: raw.confidenceStatus ?? raw.confidence_status ?? 'NEEDS_TIE_BREAKER',
    topShichen,
    topShichenVi: formatHourLabel(topShichen, raw.topShichenVi ?? raw.top_shichen_vi),
    candidates,
    tieBreakerQuestions,
  };
}

export interface NarrativeModeProps {
  birthDate: string;
  gender: 'male' | 'female';
  location?: string;
  hasValidBirthContext?: boolean;
  busy?: boolean;
  onLockBranch: (branchIndex: number) => void;
}

export function NarrativeMode({
  birthDate,
  gender,
  location,
  hasValidBirthContext = Boolean(birthDate),
  busy,
  onLockBranch,
}: NarrativeModeProps) {
  const [narrativeText, setNarrativeText] = useState('');
  const [figureName, setFigureName] = useState('');
  const [isPublicFigureMode, setIsPublicFigureMode] = useState(false);
  const [allowAi, setAllowAi] = useState(true);
  const [reviewedEvents, setReviewedEvents] = useState<ReviewedEventItem[] | null>(null);
  const [extractorMode, setExtractorMode] = useState<'gemini' | 'magpie' | 'offline' | 'wikidata'>('offline');
  const [answeredQuestions, setAnsweredQuestions] = useState<NarrativeAnswerInput[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NormalizedNarrativeResult | null>(null);

  const isDisabled = Boolean(busy || loading);

  async function lookupPublicFigure() {
    const trimmedName = figureName.trim();
    if (!trimmedName || !hasValidBirthContext) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch('/api/rectification/figure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          figureName: trimmedName,
          birthDate,
          allowAi,
        }),
      });
      const payload = (await response.json()) as RawExtractApiResponse;
      if (!response.ok) {
        throw new Error(readApiErrorMessage(payload, 'Không tìm thấy mốc sự kiện từ Wikidata/Wikipedia.'));
      }
      setExtractorMode(payload.extractor ?? 'wikidata');
      setReviewedEvents(payload.events ?? []);
      setIsPublicFigureMode(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi tra cứu nhân vật.');
    } finally {
      setLoading(false);
    }
  }

  async function extractEventsOnly() {
    const trimmed = narrativeText.trim();
    if (!trimmed || !hasValidBirthContext) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setIsPublicFigureMode(false);
    try {
      const response = await fetch('/api/rectification/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          birthDate,
          narrativeText: trimmed,
          allowAi,
        }),
      });
      const payload = (await response.json()) as RawExtractApiResponse;
      if (!response.ok) {
        throw new Error(readApiErrorMessage(payload, 'Không thể trích xuất sự kiện từ câu chuyện.'));
      }
      setExtractorMode(payload.extractor ?? 'offline');
      setReviewedEvents(payload.events ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi trích xuất.');
    } finally {
      setLoading(false);
    }
  }

  async function submitNarrative(nextAnswers: NarrativeAnswerInput[], eventsOverride?: ReviewedEventItem[]) {
    const trimmed = narrativeText.trim();
    const eventsToSend = eventsOverride ?? reviewedEvents;
    if ((!trimmed && (!eventsToSend || eventsToSend.length === 0)) || !hasValidBirthContext) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/rectification/narrative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          birthDate,
          gender,
          ...(location ? { location } : {}),
          ...(eventsToSend && eventsToSend.length > 0
            ? {
                events: eventsToSend.map((ev) => ({
                  year: ev.year,
                  domain: ev.domain,
                  polarity: ev.polarity,
                  weight: ev.weight,
                  summary_vi: ev.summary_vi,
                })),
              }
            : { narrativeText: trimmed }),
          answeredQuestions: nextAnswers,
        }),
      });
      const payload = (await response.json()) as RawNarrativeApiResponse;
      if (!response.ok) {
        throw new Error(readApiErrorMessage(payload, 'Không thể đối chiếu giờ sinh từ câu chuyện.'));
      }
      setResult(normalizeResponse(payload));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi đối chiếu.');
    } finally {
      setLoading(false);
    }
  }

  function handleAnswerTieBreaker(questionId: string, optionId: string) {
    const filtered = answeredQuestions.filter((a) => a.questionId !== questionId);
    const nextAnswers = [...filtered, { questionId, answer: optionId }];
    setAnsweredQuestions(nextAnswers);
    void submitNarrative(nextAnswers);
  }

  return (
    <div className="grid gap-4" data-testid="narrative-rectification-panel">
      <div className="grid gap-2">
        <label htmlFor="narrative-events-input" className="text-sm font-medium text-[var(--ink-deep)]">
          Kể lại các mốc sự kiện đáng nhớ theo từng năm (hoặc tiểu sử nhân vật)
        </label>
        <textarea
          id="narrative-events-input"
          data-testid="narrative-textarea"
          rows={4}
          disabled={isDisabled}
          value={narrativeText}
          placeholder="Ví dụ: 2016 tốt nghiệp đại học, 2019 chuyển việc lên quản lý, 2022 kết hôn..."
          onChange={(e) => {
            setNarrativeText(e.target.value);
            setReviewedEvents(null);
            setResult(null);
            setIsPublicFigureMode(false);
          }}
        />
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/50 p-2.5">
          <input
            type="text"
            disabled={isDisabled}
            value={figureName}
            data-testid="figure-name-input"
            placeholder="Hoặc tra cứu nhân vật công chúng (Wikidata/Wikipedia)…"
            className="vm-input min-h-[38px] flex-1 min-w-[200px]"
            onChange={(e) => setFigureName(e.target.value)}
          />
          <button
            type="button"
            className="vm-btn min-h-[38px]"
            data-testid="figure-lookup-btn"
            disabled={isDisabled || !figureName.trim() || !hasValidBirthContext}
            onClick={() => void lookupPublicFigure()}
          >
            <Search size={14} aria-hidden="true" />
            <span>Tìm mốc tiểu sử</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Ví dụ gợi ý">
          {EXAMPLE_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              disabled={isDisabled}
              className="vm-rect-example-chip"
              data-testid={`narrative-chip-${chip.id}`}
              onClick={() => {
                setNarrativeText(chip.text);
                setReviewedEvents(null);
                setResult(null);
                setError(null);
              }}
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>{chip.label}</span>
            </button>
          ))}
        </div>
      </div>

      <label className="inline-flex items-start gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer">
        <input
          type="checkbox"
          data-testid="narrative-ai-consent"
          checked={allowAi}
          disabled={isDisabled}
          onChange={(e) => setAllowAi(e.target.checked)}
        />
        <span>
          Cho phép AI đọc hiểu ngữ cảnh sâu (email/SĐT được che trước khi gửi, không lưu trữ). Bỏ chọn để chỉ xử lý offline trên máy.
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="vm-btn"
          data-testid="narrative-extract-btn"
          disabled={isDisabled || !narrativeText.trim() || !hasValidBirthContext}
          onClick={() => void extractEventsOnly()}
        >
          {loading && !reviewedEvents ? 'Đang trích xuất…' : 'Phân tích & duyệt mốc'}
        </button>

        <button
          type="button"
          className="vm-btn vm-btn-primary"
          data-testid="narrative-submit-btn"
          disabled={
            isDisabled ||
            !hasValidBirthContext ||
            (reviewedEvents !== null ? reviewedEvents.length === 0 : !narrativeText.trim())
          }
          onClick={() => {
            setAnsweredQuestions([]);
            void submitNarrative([]);
          }}
        >
          {loading ? 'Đang đối chiếu…' : 'Đối chiếu 12 giờ sinh'}
        </button>
      </div>

      {reviewedEvents !== null && (
        <EventReviewList
          extractor={extractorMode}
          events={reviewedEvents}
          disabled={isDisabled}
          onUpdateEvent={(idx, patch) => {
            setReviewedEvents((prev) =>
              prev ? prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)) : prev,
            );
          }}
          onRemoveEvent={(idx) => {
            setReviewedEvents((prev) => (prev ? prev.filter((_, i) => i !== idx) : prev));
          }}
        />
      )}

      {error && (
        <p role="alert" className="text-sm text-[var(--ink-danger,#b91c1c)]" data-testid="narrative-error">
          {error}
        </p>
      )}

      {result && (
        <div className="grid gap-4" data-testid="narrative-results">
          {result.confidenceStatus === 'HIGH_CONFIDENCE' && !isPublicFigureMode ? (
            <div className="vm-rect-why-card" data-testid="narrative-high-confidence-banner">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-deep)]">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  Khung giờ phù hợp nhất theo các mốc đã kể: {result.topShichenVi}
                </span>
                <button
                  type="button"
                  className="vm-btn vm-btn-primary"
                  data-testid="narrative-lock-btn"
                  disabled={isDisabled}
                  onClick={() => onLockBranch(result.topShichen)}
                >
                  Chốt giờ sinh này
                </button>
              </div>
            </div>
          ) : isPublicFigureMode ? (
            <p className="vm-rect-why-uncertainty" data-testid="narrative-public-figure-notice">
              Chế độ nhân vật công chúng chỉ hiển thị xếp hạng tham khảo (không tự chốt giờ sinh khi chưa kiểm chứng câu hỏi cá nhân).
            </p>
          ) : (
            <p className="vm-rect-why-uncertainty" data-testid="narrative-tie-breaker-notice">
              Các mốc hiện tại vẫn còn phân vân giữa những khung giờ đầu. Trả lời thêm câu hỏi bên dưới để làm rõ.
            </p>
          )}

          {result.candidates.length > 0 && (
            <div className="grid gap-2" data-testid="narrative-candidates-list">
              <h3>Xếp hạng khung giờ phù hợp</h3>
              {result.candidates.slice(0, 4).map((candidate) => (
                <article
                  key={candidate.shichenBranch}
                  data-testid={`narrative-candidate-${candidate.shichenBranch}`}
                >
                  <div className="vm-rect-diff-row">
                    <strong>{candidate.shichenBranchVi}</strong>
                    <span className="vm-rect-clue-chip">
                      {(candidate.probMicro / 10000).toFixed(1)}%
                    </span>
                  </div>
                  {candidate.matchedEvidenceVi.length > 0 && (
                    <ul className="vm-rect-why-list">
                      {candidate.matchedEvidenceVi.map((ev, idx) => (
                        <li key={`${candidate.shichenBranch}-ev-${idx}`}>{ev}</li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}

          {result.confidenceStatus === 'NEEDS_TIE_BREAKER' && result.tieBreakerQuestions.length > 0 && (
            <div className="grid gap-3" data-testid="narrative-tie-breaker-questions">
              <h3>Câu hỏi phân định thêm</h3>
              {result.tieBreakerQuestions.map((q) => (
                <div key={q.questionId} className="grid gap-2" data-testid={`tie-breaker-q-${q.questionId}`}>
                  <p className="font-medium text-[var(--ink-deep)]">{q.promptVi}</p>
                  <div className="grid gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isDisabled}
                        className="vm-btn vm-hour-option"
                        data-testid={`tie-breaker-opt-${q.questionId}-${opt.id}`}
                        onClick={() => handleAnswerTieBreaker(q.questionId, opt.id)}
                      >
                        <span>{opt.labelVi}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
