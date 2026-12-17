import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  BookmarkPlus,
  Check,
  Download,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  MAX_JOURNAL_BYTES,
  MAX_JOURNAL_ENTRIES,
  MAX_NOTE_LEN,
  MAX_QUESTION_LEN,
  createJournalEntryFromCast,
  hasUnsafeJournalText,
  loadLiuyaoJournal,
  mergeJournalEntries,
  parseAndValidateJournalImport,
  resolveJournalEntryCreatedAtMs,
  sanitizeLocalTextInput,
  saveLiuyaoJournal,
  serializeJournalExport,
  type LiuyaoJournalEntry,
  type LiuyaoOutcomeStatus,
} from '../lib/liuyaoJournal';
import type { LiuyaoLineValue, WebLiuyaoViewModel } from '../types/viewModels';

export interface LiuyaoJournalPanelProps {
  liuyao: WebLiuyaoViewModel;
  castMode: 'mai-hoa' | 'coin-cast';
  inquiryTopic: string;
  focusRelative?: string | null;
  onReplayEntry?: (
    lines: readonly LiuyaoLineValue[],
    question: string,
    meta?: { createdAtMs?: number; focusRelative?: string },
  ) => void;
}

const STATUS_OPTIONS: readonly { value: LiuyaoOutcomeStatus; labelVi: string }[] = [
  { value: 'PENDING', labelVi: 'Chờ nghiệm lý' },
  { value: 'MATCHED', labelVi: 'Ứng nghiệm' },
  { value: 'PARTIAL', labelVi: 'Ứng một phần' },
  { value: 'DIVERGED', labelVi: 'Chưa ứng' },
];

function formatEntryDateVi(iso: string, createdAtMs?: number): string {
  const ms = resolveJournalEntryCreatedAtMs({ createdAt: iso, createdAtMs });
  if (ms === null) return iso;
  try {
    return new Date(ms).toLocaleString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unsupported FileReader result'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsText(file, 'utf-8');
  });
}

export function LiuyaoJournalPanel({
  liuyao,
  castMode,
  inquiryTopic,
  focusRelative,
  onReplayEntry,
}: LiuyaoJournalPanelProps) {
  const [entries, setEntries] = useState<LiuyaoJournalEntry[]>(() => loadLiuyaoJournal());
  const [noteDrafts, setNoteDrafts] = useState<Map<string, string>>(() => {
    const map = new Map<string, string>();
    for (const e of entries) map.set(e.id, e.outcomeNote);
    return map;
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingRevokeTimersRef = useRef<Map<ReturnType<typeof setTimeout>, string>>(new Map());

  useEffect(() => {
    const pendingTimers = pendingRevokeTimersRef.current;
    return () => {
      for (const [timerId, url] of pendingTimers) {
        clearTimeout(timerId);
        URL.revokeObjectURL(url);
      }
      pendingTimers.clear();
    };
  }, []);

  function persistEntries(
    next: LiuyaoJournalEntry[],
    okMessage: string,
    nextDrafts?: Map<string, string>,
  ): boolean {
    const saved = saveLiuyaoJournal(next);
    if (!saved) {
      setErrorMsg(
        'Không thể lưu vào bộ nhớ cục bộ (vượt quá giới hạn 512 KB hoặc localStorage bị đầy/chặn).',
      );
      setStatusMsg(null);
      return false;
    }
    setEntries(next);
    if (nextDrafts) {
      setNoteDrafts(nextDrafts);
    }
    setErrorMsg(null);
    setStatusMsg(okMessage);
    return true;
  }

  function handleSaveCurrentCast() {
    const cleanedQuestion = sanitizeLocalTextInput(inquiryTopic, MAX_QUESTION_LEN);
    if (hasUnsafeJournalText(cleanedQuestion)) {
      setErrorMsg(
        'Nội dung câu hỏi chứa mã HTML/script không an toàn. Vui lòng nhập văn bản thuần để lưu nhật ký.',
      );
      setStatusMsg(null);
      return;
    }
    const entry = createJournalEntryFromCast(
      liuyao,
      castMode,
      cleanedQuestion,
      focusRelative ? { focusRelative } : undefined,
    );
    const next = [entry, ...entries].slice(0, MAX_JOURNAL_ENTRIES);
    const nextDrafts = new Map(noteDrafts);
    nextDrafts.set(entry.id, '');
    persistEntries(next, `Đã lưu quẻ "${entry.primaryNameVi}" vào nhật ký cục bộ.`, nextDrafts);
  }

  function handleSaveNote(entryId: string) {
    const draftRaw = noteDrafts.get(entryId) ?? '';
    const cleanedNote = sanitizeLocalTextInput(draftRaw, MAX_NOTE_LEN);
    if (hasUnsafeJournalText(cleanedNote)) {
      setErrorMsg(
        'Ghi chú chứa mã HTML/script không an toàn. Vui lòng nhập văn bản thuần để lưu nhật ký.',
      );
      setStatusMsg(null);
      return;
    }
    const nowIso = new Date().toISOString();
    const next = entries.map((item) =>
      item.id === entryId ? { ...item, outcomeNote: cleanedNote, updatedAt: nowIso } : item,
    );
    const nextDrafts = new Map(noteDrafts);
    nextDrafts.set(entryId, cleanedNote);
    persistEntries(next, 'Đã lưu ghi chú nghiệm lý vào bộ nhớ cục bộ.', nextDrafts);
  }

  function handleStatusChange(entryId: string, nextStatus: LiuyaoOutcomeStatus) {
    const nowIso = new Date().toISOString();
    const next = entries.map((item) =>
      item.id === entryId ? { ...item, outcomeStatus: nextStatus, updatedAt: nowIso } : item,
    );
    persistEntries(next, 'Đã cập nhật trạng thái nghiệm lý.');
  }

  function handleDeleteEntry(entryId: string) {
    const next = entries.filter((item) => item.id !== entryId);
    const nextDrafts = new Map(noteDrafts);
    nextDrafts.delete(entryId);
    persistEntries(next, 'Đã xóa bản ghi khỏi nhật ký cục bộ.', nextDrafts);
  }

  function handleExportJson() {
    if (entries.length === 0) {
      setStatusMsg('Chưa có quẻ nào được lưu để xuất JSON.');
      setErrorMsg(null);
      return;
    }
    let url: string | null = null;
    let scheduledRevoke = false;
    try {
      const serialized = serializeJournalExport(entries);
      const blob = new Blob([serialized], {
        type: 'application/json;charset=utf-8',
      });
      url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vanmenh-luc-hao-journal-${dateStr}.json`;
      document.body.appendChild(a);
      try {
        a.click();
      } finally {
        document.body.removeChild(a);
      }
      const revokeUrl = url;
      const timerId = setTimeout(() => {
        pendingRevokeTimersRef.current.delete(timerId);
        URL.revokeObjectURL(revokeUrl);
      }, 1000);
      pendingRevokeTimersRef.current.set(timerId, revokeUrl);
      scheduledRevoke = true;
      setErrorMsg(null);
      setStatusMsg(`Đã xuất ${entries.length} bản ghi nhật ký ra tệp JSON.`);
    } catch {
      setErrorMsg('Không thể tạo tệp tải xuống JSON trên trình duyệt này.');
    } finally {
      if (url && !scheduledRevoke) {
        URL.revokeObjectURL(url);
      }
    }
  }

  async function handleImportFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    try {
      if (!file) return;
      if (file.size > MAX_JOURNAL_BYTES) {
        setErrorMsg(
          `Tệp JSON vượt quá giới hạn 512 KB (${Math.ceil(file.size / 1024)} KB). Dữ liệu hiện tại được giữ nguyên.`,
        );
        setStatusMsg(null);
        return;
      }
      const rawText = await readFileAsText(file);
      const parsed = parseAndValidateJournalImport(rawText, file.size);
      if (!parsed.ok) {
        setErrorMsg(parsed.error);
        setStatusMsg(null);
        return;
      }
      const merged = mergeJournalEntries(entries, parsed.entries);
      const nextDrafts = new Map(noteDrafts);
      for (const item of parsed.entries) {
        nextDrafts.set(item.id, item.outcomeNote);
      }
      persistEntries(
        merged,
        `Đã nhập hợp lệ ${parsed.entries.length} bản ghi (tổng ${merged.length}/${MAX_JOURNAL_ENTRIES}).`,
        nextDrafts,
      );
    } catch {
      setErrorMsg('Không thể đọc tệp JSON đã chọn.');
      setStatusMsg(null);
    } finally {
      e.target.value = '';
    }
  }

  return (
    <div className="vm-journal-section" aria-labelledby="liuyao-journal-heading">
      <div className="vm-journal-head">
        <div>
          <h4 id="liuyao-journal-heading" className="vm-journal-title">
            Nhật Ký Gieo Quẻ Nghiệm Lý
            <span className="mono vm-journal-count">
              {entries.length}/{MAX_JOURNAL_ENTRIES}
            </span>
          </h4>
          <p className="vm-journal-sub">
            Lưu 100% cục bộ trên máy (localStorage), không gửi lên máy chủ. Ghi lại kết quả thực tế sau 1–3 tháng và sao lưu bằng JSON.
          </p>
        </div>

        <div className="vm-journal-toolbar">
          <button
            type="button"
            className="vm-btn vm-btn-primary vm-btn-sm vm-journal-btn"
            onClick={handleSaveCurrentCast}
          >
            <BookmarkPlus size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Lưu quẻ vào nhật ký</span>
          </button>

          <button
            type="button"
            className="vm-btn vm-btn-sm vm-journal-btn"
            onClick={handleExportJson}
          >
            <Download size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Xuất JSON</span>
          </button>

          <button
            type="button"
            className="vm-btn vm-btn-sm vm-journal-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Nhập JSON</span>
          </button>

          {/* Strictly display: none (never 1x1 sr-only) so touch-target audit skips hidden input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => void handleImportFile(e)}
          />
        </div>
      </div>

      {errorMsg && (
        <div className="vm-journal-alert" role="alert">
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div className="vm-journal-status" role="status" aria-live="polite">
          {statusMsg}
        </div>
      )}

      {entries.length === 0 ? (
        <p className="vm-journal-empty">
          Chưa có quẻ nào trong nhật ký. Sau khi gieo quẻ, bấm <strong>&ldquo;Lưu quẻ vào nhật ký&rdquo;</strong> để theo dõi độ ứng nghiệm theo thời gian.
        </p>
      ) : (
        <div className="vm-journal-list">
          {entries.map((entry) => {
            const draftVal = noteDrafts.get(entry.id) ?? entry.outcomeNote;
            return (
              <article key={entry.id} className="vm-journal-card">
                <div className="vm-journal-card-top">
                  <div className="vm-journal-card-meta">
                    <h5 className="vm-journal-card-q">{entry.question}</h5>
                    <div className="mono vm-journal-card-sub" style={{ alignItems: 'center' }}>
                      <span>
                        Quẻ <strong>{entry.primaryNameVi}</strong>
                        {entry.transformedNameVi ? ` → ${entry.transformedNameVi}` : ' (Tĩnh)'}
                      </span>
                      <span>·</span>
                      <span data-testid={`journal-cast-time-${entry.id}`}>
                        Gieo lúc {formatEntryDateVi(entry.createdAt, entry.createdAtMs)}
                        {entry.inquiryTimeLabelVi ? ` — ${entry.inquiryTimeLabelVi}` : ''}
                      </span>
                      {entry.focusRelative && (
                        <>
                          <span>·</span>
                          <span
                            data-testid={`journal-focus-relative-${entry.id}`}
                            className="vm-badge vm-badge-gold"
                          >
                            Dụng Thần: {entry.focusRelative}
                          </span>
                        </>
                      )}
                      {entry.movingLines.length > 0 && (
                        <>
                          <span>·</span>
                          <span>Hào động: {entry.movingLines.join(', ')}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="vm-journal-status-wrap">
                    <label
                      htmlFor={`journal-status-${entry.id}`}
                      className="vm-journal-field-label"
                    >
                      Trạng thái
                    </label>
                    <select
                      id={`journal-status-${entry.id}`}
                      aria-label="Trạng thái nghiệm lý"
                      className="vm-select vm-journal-select h-[44px]"
                      style={{ minHeight: '44px', height: '44px' }}
                      value={entry.outcomeStatus}
                      onChange={(e) =>
                        handleStatusChange(entry.id, e.target.value as LiuyaoOutcomeStatus)
                      }
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.labelVi}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {entry.outcomeNote && (
                  <p className="vm-journal-saved-note">
                    <strong>Ghi chú nghiệm lý:</strong> {entry.outcomeNote}
                  </p>
                )}

                <div className="vm-journal-note-box">
                  <label
                    htmlFor={`journal-note-${entry.id}`}
                    className="vm-journal-field-label"
                  >
                    Ghi chú kết quả nghiệm lý (1–3 tháng sau)
                  </label>
                  <textarea
                    id={`journal-note-${entry.id}`}
                    aria-label="Ghi chú kết quả nghiệm lý"
                    className="vm-input vm-journal-textarea"
                    rows={2}
                    maxLength={MAX_NOTE_LEN}
                    placeholder="Nhập ghi chú kết quả thực tế sau 1–3 tháng..."
                    value={draftVal}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNoteDrafts((prev) => {
                        const next = new Map(prev);
                        next.set(entry.id, val);
                        return next;
                      });
                    }}
                  />
                </div>

                <div className="vm-journal-card-actions">
                  <button
                    type="button"
                    className="vm-btn vm-btn-sm vm-btn-ink vm-journal-btn"
                    onClick={() => handleSaveNote(entry.id)}
                  >
                    <Check size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Lưu ghi chú</span>
                  </button>

                  {onReplayEntry && (
                    <button
                      type="button"
                      className="vm-btn vm-btn-sm vm-journal-btn"
                      onClick={() => {
                        const resolvedCreatedAtMs = resolveJournalEntryCreatedAtMs(entry);
                        onReplayEntry(entry.lines, entry.question, {
                          ...(resolvedCreatedAtMs !== null
                            ? { createdAtMs: resolvedCreatedAtMs }
                            : {}),
                          ...(entry.focusRelative ? { focusRelative: entry.focusRelative } : {}),
                        });
                      }}
                    >
                      <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>Xem lại quẻ</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="vm-btn vm-btn-sm vm-journal-btn vm-journal-btn-danger"
                    onClick={() => handleDeleteEntry(entry.id)}
                  >
                    <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Xóa</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
