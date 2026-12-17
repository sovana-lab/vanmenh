import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Compass,
  Copy,
  FileText,
  MapPin,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { ApiClientError, fetchQimenChart } from '../lib/apiClient';
import { copyTextWithFallback } from '../lib/clipboard';
import type { CalendarMode } from '../types/viewModels';
import type {
  WebQimenChuKhachRelationCode,
  WebQimenDayScheduleSlot,
  WebQimenIntent,
  WebQimenPalaceAnalysis,
  WebQimenPolarity,
  WebQimenPresetInput,
  WebQimenWasmPalace,
  WebThienThoiWithQimenResponse,
} from '../types/qimen';

export type QimenPresetInput = WebQimenPresetInput;

export interface QimenPanelProps {
  defaultLocation?: string;
  defaultCalendarMode?: CalendarMode;
  natalYearStemIndex?: number | null;
  natalDayStemIndex?: number | null;
  baziDungThanElement?: string | null;
  natalLabelVi?: string | null;
  preset?: QimenPresetInput | null;
}

export const QIMEN_INTENT_OPTIONS: ReadonlyArray<{
  id: WebQimenIntent;
  label: string;
}> = [
  { id: 'tong-quan', label: 'Tổng quan' },
  { id: 'dam-phan', label: 'Đàm phán' },
  { id: 'xuat-hanh', label: 'Xuất hành' },
  { id: 'ky-ket', label: 'Ký kết' },
  { id: 'cau-tai', label: 'Cầu tài' },
  { id: 'thi-cu', label: 'Thi cử' },
  { id: 'tinh-cam', label: 'Tình cảm' },
  { id: 'tim-do', label: 'Tìm đồ' },
  { id: 'suc-khoe', label: 'Nhịp sinh hoạt' },
];

export const QIMEN_QUICK_CITIES: readonly string[] = [
  'Hà Nội',
  'Đà Nẵng',
  'TP. Hồ Chí Minh',
  'Huế',
  'Hải Phòng',
  'Cần Thơ',
];

/** Classical Cửu Cung Lạc Thư 3×3 layout: 4-9-2 / 3-5-7 / 8-1-6 */
export const LO_SHU_GRID_ORDER: readonly number[] = [4, 9, 2, 3, 5, 7, 8, 1, 6];

const LO_SHU_MATRIX: readonly (readonly number[])[] = [
  [4, 9, 2],
  [3, 5, 7],
  [8, 1, 6],
];

export const QIMEN_JOURNAL_STORAGE_KEY = 'vanmenh_qimen_journal_v1';
const MAX_QIMEN_JOURNAL_ENTRIES = 30;
const MAX_QIMEN_NOTE_LEN = 160;
const UNSAFE_HTML_RE = /<\s*\/?\s*[a-z][^>]*>|javascript:|on\w+\s*=/i;

export interface QimenJournalEntry {
  id: string;
  savedAtIso: string;
  date: string;
  time: string;
  location: string;
  intent: WebQimenIntent;
  intentLabelVi: string;
  note: string;
  juLabelVi: string;
  canChiDay: string;
  canChiHour: string;
  topDirectionVi: string;
  topGateVi: string;
  topScore: number;
  relationLabelVi: string | null;
}

function sanitizeQimenNote(raw: string): string {
  const collapsed = raw.replace(/[\u0000-\u001F\u007F-\u009F]/gu, ' ').replace(/\s+/g, ' ').trim();
  const stripped = collapsed.replace(/[<>]/g, '');
  return stripped.slice(0, MAX_QIMEN_NOTE_LEN);
}

export function loadQimenJournal(): QimenJournalEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(QIMEN_JOURNAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is QimenJournalEntry => {
        if (!item || typeof item !== 'object') return false;
        const r = item as Record<string, unknown>;
        return (
          typeof r.id === 'string' &&
          typeof r.date === 'string' &&
          typeof r.time === 'string' &&
          typeof r.location === 'string' &&
          typeof r.intent === 'string' &&
          typeof r.juLabelVi === 'string'
        );
      })
      .slice(0, MAX_QIMEN_JOURNAL_ENTRIES);
  } catch {
    return [];
  }
}

export function saveQimenJournal(entries: readonly QimenJournalEntry[]): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    const trimmed = entries.slice(0, MAX_QIMEN_JOURNAL_ENTRIES);
    window.localStorage.setItem(QIMEN_JOURNAL_STORAGE_KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    return false;
  }
}

export function buildQimenReportCopyText(params: {
  data: WebThienThoiWithQimenResponse;
  date: string;
  time: string;
  location: string;
  note?: string;
}): string {
  const { data, date, time, location } = params;
  const noteClean = sanitizeQimenNote(params.note ?? '');
  const analysis = data.qimenAnalysis;
  const lines: string[] = [
    `BÁO CÁO KỲ MÔN ĐỘN GIÁP · ${analysis.intentLabelVi.toUpperCase()}`,
    `Thời điểm: ${date} ${time} · Địa điểm: ${location} (Giờ Mặt Trời Thật)`,
    `Cục thế: ${data.qimen.juLabelVi} · ${data.qimen.solarTermVi} (${data.qimen.yuanVi}) · ${analysis.centerPalaceConventionVi}`,
    `Tứ Trụ: Năm ${data.canChiYear} · Tháng ${data.canChiMonth} · Ngày ${data.canChiDay} · Giờ ${data.canChiHour}`,
    `Trực Phù: ${data.qimen.trucPhu.starVi} (Cung ${data.qimen.trucPhu.originPalace} → ${data.qimen.trucPhu.targetPalace}) · Trực Sử: ${data.qimen.trucSu.gateVi} (Cung ${data.qimen.trucSu.originPalace} → ${data.qimen.trucSu.targetPalace})`,
    `Tuần Thủ: ${data.qimen.xunHead.xunNameVi} (${data.qimen.xunHead.hiddenStemVi}) · Tuần Không: ${data.qimen.tuanKhong.branchesVi.join(', ')} · Dịch Mã: ${data.qimen.maTinh.branchVi}`,
  ];

  if (noteClean) {
    lines.push(`Ghi chú việc hỏi: ${noteClean}`);
  }

  if (analysis.chuKhachVerdict) {
    const ck = analysis.chuKhachVerdict;
    lines.push(
      `Chủ – Khách (${ck.relationLabelVi}): Nhật Can ${ck.dayStemVi} (Cung ${ck.dayStemTrigramVi ?? ''} ${ck.dayStemPalace}) ↔ Thời Can ${ck.hourStemVi} (Cung ${ck.hourStemTrigramVi ?? ''} ${ck.hourStemPalace}) · ${ck.postureVi}`,
    );
  }

  if (analysis.natalLinkage) {
    const nl = analysis.natalLinkage;
    lines.push(
      `Niên Mệnh Bản Mệnh: Can ${nl.yearStemVi} tại Cung ${nl.yearStemTrigramVi ?? ''} ${nl.yearStemPalace} (Hướng ${nl.yearStemDirectionVi}, ${nl.yearStemTierVi}) · ${nl.dungThanAlignmentVi}`,
    );
  }

  if (analysis.structuralPatterns.isNguBatNgoThoi && analysis.structuralPatterns.nguBatNgoThoi.warningVi) {
    lines.push(`Cảnh báo: ${analysis.structuralPatterns.nguBatNgoThoi.warningVi}`);
  }

  if (analysis.bestDirections.length > 0) {
    lines.push('Phương vị ưu tiên:');
    analysis.bestDirections.slice(0, 3).forEach((d, idx) => {
      const triad = [d.gateVi, d.starVi, d.deityVi].filter(Boolean).join(' + ');
      lines.push(
        `  ${idx + 1}. Hướng ${d.directionVi} (Cung ${d.trigramVi} ${d.palace} · ${d.score}đ · ${d.tierVi}) — ${triad}`,
      );
    });
  }

  if (analysis.avoidDirections.length > 0) {
    const avoidText = analysis.avoidDirections
      .slice(0, 3)
      .map((d) => `${d.directionVi} (${d.gateVi ?? d.trigramVi} · ${d.score}đ)`)
      .join('; ');
    lines.push(`Phương nên tránh: ${avoidText}`);
  }

  lines.push(`Khuyến nghị tổng hợp: ${analysis.directionalAdviceVi}`);
  lines.push('Ghi chú: Tham khảo học thuật Kỳ Môn Độn Giáp cổ truyền (Chai Bổ · Ký Khôn 2).');
  return lines.join('\n');
}

/**
 * Deterministic WCAG 2.1 AA 2D spatial roving navigation over the 3×3 Lo Shu grid.
 * Automatically skips inert center palace 5 so keyboard users glide cleanly across all 8 active palaces.
 */
export function resolveNextLoShuPalace(currentPalace: number, key: string): number | null {
  if (key === 'Home') return 4;
  if (key === 'End') return 6;

  let row = -1;
  let col = -1;
  for (let r = 0; r < LO_SHU_MATRIX.length; r += 1) {
    const c = LO_SHU_MATRIX[r]!.indexOf(currentPalace);
    if (c !== -1) {
      row = r;
      col = c;
      break;
    }
  }
  if (row === -1 || col === -1) return null;

  let dr = 0;
  let dc = 0;
  if (key === 'ArrowRight') dc = 1;
  else if (key === 'ArrowLeft') dc = -1;
  else if (key === 'ArrowDown') dr = 1;
  else if (key === 'ArrowUp') dr = -1;
  else return null;

  let nextRow = (row + dr + 3) % 3;
  let nextCol = (col + dc + 3) % 3;
  let candidate = LO_SHU_MATRIX[nextRow]![nextCol]!;
  if (candidate === 5) {
    nextRow = (nextRow + dr + 3) % 3;
    nextCol = (nextCol + dc + 3) % 3;
    candidate = LO_SHU_MATRIX[nextRow]![nextCol]!;
  }
  return candidate;
}

const PLAIN_GATE_HINTS_VI: Readonly<Record<string, string>> = {
  'Khai Môn': 'thuận mở việc mới, công khai đề xuất và gặp quý nhân',
  'Hưu Môn': 'thuận gặp gỡ ôn hòa, thương lượng nhẹ nhàng và nghỉ dưỡng',
  'Sinh Môn': 'thuận cầu tài, kinh doanh, đầu tư và khởi dựng thực tế',
  'Cảnh Môn': 'thuận trình bày, truyền thông, giấy tờ và thi cử',
  'Đỗ Môn': 'nên giữ kín kế hoạch, rà soát nội bộ hơn là phô trương',
  'Thương Môn': 'khí mạnh dễ va chạm, hợp việc đòi quyền lợi hơn là cầu hòa',
  'Kinh Môn': 'dễ phát sinh lo âu hoặc tranh luận, cần nói chậm và rõ bằng chứng',
  'Tử Môn': 'khí bế tắc, nên tránh khởi sự mới và ưu tiên kết thúc việc cũ',
};

function buildQimenQuickRead(
  data: WebThienThoiWithQimenResponse,
  analysisPalaceMap: Map<number, WebQimenPalaceAnalysis>,
): { bestLine: string; trucLine: string; cautionLine: string } {
  const topDir = data.qimenAnalysis.bestDirections[0];
  const gateHint = topDir?.gateVi ? PLAIN_GATE_HINTS_VI[topDir.gateVi] : undefined;
  const combo = topDir
    ? [topDir.gateVi, topDir.starVi, topDir.deityVi].filter(Boolean).join(' + ')
    : '';
  const bestLine = topDir
    ? `Hướng ưu tiên cho "${data.qimenAnalysis.intentLabelVi}": quay hoặc đi về hướng ${topDir.directionVi} (Cung ${topDir.trigramVi} ${topDir.palace}, ${topDir.score}đ · ${topDir.tierVi}) gặp bộ ${combo}${gateHint ? ` — ${gateHint}` : ''}.`
    : `Mục đích "${data.qimenAnalysis.intentLabelVi}": chưa nổi bật một hướng vượt trội, nên ưu tiên bước đi thận trọng và kiểm chứng thêm.`;

  const phuTarget = analysisPalaceMap.get(data.qimen.trucPhu.targetPalace);
  const suTarget = analysisPalaceMap.get(data.qimen.trucSu.targetPalace);
  const phuLoc = phuTarget
    ? `hướng ${phuTarget.directionVi} (Cung ${phuTarget.trigramVi} ${phuTarget.palace}, ${phuTarget.tierVi})`
    : `Cung ${data.qimen.trucPhu.targetPalace}`;
  const suLoc = suTarget
    ? `hướng ${suTarget.directionVi} (Cung ${suTarget.trigramVi} ${suTarget.palace}, ${suTarget.tierVi})`
    : `Cung ${data.qimen.trucSu.targetPalace}`;
  const trucLine = `Tín hiệu Trực Phù & Trực Sử: Trực Phù (${data.qimen.trucPhu.starVi}, đại diện đại cục & người dẫn dắt) đang đóng tại ${phuLoc}; Trực Sử (${data.qimen.trucSu.gateVi}, đại diện cửa hành động thực tế) mở tại ${suLoc}.`;

  const cautions: string[] = [];
  const structural = data.qimenAnalysis.structuralPatterns;
  if (structural.isNguBatNgoThoi) {
    cautions.push(
      'Đang phạm Ngũ Bất Ngộ Thời (giờ khắc ngày): việc lớn dễ trục trặc hoặc đổi kế hoạch phút chót, nên ưu tiên chuẩn bị hơn là chốt gấp',
    );
  }
  const tuanKhongPalaces = data.qimen.tuanKhong.palaces
    .map((pNum) => {
      const p = analysisPalaceMap.get(pNum);
      if (!p) return `Cung ${pNum}`;
      return p.isMaXungKhong
        ? `${p.directionVi} (Cung ${p.trigramVi} ${p.palace}, có Mã Xung Không giúp giải trống)`
        : `${p.directionVi} (Cung ${p.trigramVi} ${p.palace})`;
    })
    .filter(Boolean);
  if (tuanKhongPalaces.length > 0) {
    cautions.push(
      `Tuần Không (khoảng trống thời gian, khí dễ hụt hoặc chậm ứng) rơi tại ${tuanKhongPalaces.join(' và ')}`,
    );
  }
  if (structural.nhapMoItems.length > 0) {
    const nmList = structural.nhapMoItems
      .slice(0, 2)
      .map((nm) => `${nm.stemVi} tại hướng ${nm.directionVi} (Cung ${nm.trigramVi} ${nm.palace})`)
      .join(', ');
    cautions.push(`Nhập Mộ (khí bị kìm giữ, khó bung lực ngay): ${nmList}`);
  }
  if (data.qimenAnalysis.lucNghiKichHinh.length > 0) {
    const khList = data.qimenAnalysis.lucNghiKichHinh
      .slice(0, 2)
      .map((kh) => `${kh.stemVi} tại hướng ${kh.directionVi}`)
      .join(', ');
    cautions.push(`Kích Hình (dễ căng thẳng, cần rà kỹ điều khoản): ${khList}`);
  }
  const cautionLine =
    cautions.length > 0
      ? `Lưu ý cần tránh: ${cautions.join('; ')}.`
      : 'Lưu ý cần tránh: Hiện không kích hoạt cảnh báo nặng (Ngũ Bất Ngộ Thời, Nhập Mộ hay Kích Hình); chỉ cần tránh hướng bất lợi và giữ đúng nhịp cửa cát.';

  return { bestLine, trucLine, cautionLine };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getCurrentVietnamDateTime(): { date: string; time: string } {
  const vnNow = new Date(Date.now() + 7 * 3600_000);
  const year = Math.min(2100, Math.max(1900, vnNow.getUTCFullYear()));
  return {
    date: `${year}-${pad2(vnNow.getUTCMonth() + 1)}-${pad2(vnNow.getUTCDate())}`,
    time: `${pad2(vnNow.getUTCHours())}:${pad2(vnNow.getUTCMinutes())}`,
  };
}

function polarityToneClasses(polarity: WebQimenPolarity): string {
  if (polarity === 'cat') {
    return 'border-gold-border bg-gold-soft/50 text-gold-ink';
  }
  if (polarity === 'hung') {
    return 'border-vermilion-border bg-vermilion-soft/60 text-vermilion-ink';
  }
  return 'border-hairline bg-surface text-ink-secondary';
}

function chuKhachToneClasses(code: WebQimenChuKhachRelationCode): string {
  if (code === 'thoi-sinh-nhat' || code === 'ty-hoa') {
    return 'border-gold-border bg-gold-soft text-gold-ink';
  }
  if (code === 'thoi-khac-nhat') {
    return 'border-vermilion-border bg-vermilion-soft text-vermilion-ink';
  }
  return 'border-hairline bg-canvas text-ink';
}

function pickBestScheduleSlot(
  slots: readonly WebQimenDayScheduleSlot[],
): WebQimenDayScheduleSlot | null {
  if (slots.length === 0) return null;
  const cleanSlots = slots.filter((s) => !s.hasNguBatNgoThoi);
  const pool = cleanSlots.length > 0 ? cleanSlots : slots;
  return [...pool].sort((a, b) => b.topScore - a.topScore || a.branchIndex - b.branchIndex)[0] ?? null;
}

function serializePresetKey(preset: QimenPresetInput | null | undefined): string {
  if (!preset) return '';
  return [
    preset.date?.trim() ?? '',
    preset.time?.trim() ?? '',
    preset.location?.trim() ?? '',
    preset.intent ?? '',
    preset.note ?? '',
  ].join('|');
}

export function isQimenAbortError(err: unknown): boolean {
  return (
    (typeof DOMException !== 'undefined' &&
      err instanceof DOMException &&
      err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}

export function QimenPanel({
  defaultLocation = 'Hà Nội',
  defaultCalendarMode = 'VN_HISTORICAL',
  natalYearStemIndex = null,
  natalDayStemIndex = null,
  baziDungThanElement = null,
  natalLabelVi = null,
  preset = null,
}: QimenPanelProps) {
  const [initialClock] = useState(() => getCurrentVietnamDateTime());
  const initialDate = preset?.date?.trim() || initialClock.date;
  const initialTime = preset?.time?.trim() || initialClock.time;
  const initialLocation = preset?.location?.trim() || defaultLocation.trim() || 'Hà Nội';
  const initialIntent: WebQimenIntent = preset?.intent ?? 'tong-quan';
  const initialNote = preset?.note ?? '';

  const [date, setDate] = useState<string>(initialDate);
  const [time, setTime] = useState<string>(initialTime);
  const [location, setLocation] = useState<string>(initialLocation);
  const [intent, setIntent] = useState<WebQimenIntent>(initialIntent);
  const [inquiryNote, setInquiryNote] = useState<string>(initialNote);

  const [data, setData] = useState<WebThienThoiWithQimenResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPalace, setSelectedPalace] = useState<number | null>(null);

  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const [journalEntries, setJournalEntries] = useState<QimenJournalEntry[]>(() => loadQimenJournal());
  const [journalFeedback, setJournalFeedback] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef<number>(0);
  const palaceBtnRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const isMountedRef = useRef<boolean>(true);
  const copyTimerRef = useRef<number | null>(null);
  const latestFormRef = useRef({
    date: initialDate,
    time: initialTime,
    location: initialLocation,
    intent: initialIntent,
  });
  latestFormRef.current = { date, time, location, intent };

  const natalPropsRef = useRef({
    natalYearStemIndex,
    natalDayStemIndex,
    baziDungThanElement,
  });
  natalPropsRef.current = {
    natalYearStemIndex,
    natalDayStemIndex,
    baziDungThanElement,
  };

  const runFetch = useCallback(
    async (params: {
      date: string;
      time: string;
      location: string;
      intent: WebQimenIntent;
      calendarMode: CalendarMode;
    }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++requestSeqRef.current;

      setLoading(true);
      setError(null);

      const {
        natalYearStemIndex: yearStem,
        natalDayStemIndex: dayStem,
        baziDungThanElement: dungThan,
      } = natalPropsRef.current;

      try {
        const result = await fetchQimenChart(
          {
            date: params.date,
            time: params.time,
            location: params.location.trim() || 'Hà Nội',
            calendarMode: params.calendarMode,
            intent: params.intent,
            includeDaySchedule: true,
            ...(typeof yearStem === 'number' ? { natalYearStemIndex: yearStem } : {}),
            ...(typeof dayStem === 'number' ? { natalDayStemIndex: dayStem } : {}),
            ...(dungThan ? { baziDungThanElement: dungThan } : {}),
          },
          controller.signal,
        );
        if (controller.signal.aborted || reqId !== requestSeqRef.current) return;
        setData(result);
        const topPalace = result.qimenAnalysis.bestDirections[0]?.palace ?? 4;
        setSelectedPalace(topPalace);
      } catch (err: unknown) {
        if (controller.signal.aborted || isQimenAbortError(err) || reqId !== requestSeqRef.current) {
          return;
        }
        const message =
          err instanceof ApiClientError
            ? err.message
            : 'Không thể lập bàn Kỳ Môn lúc này. Vui lòng kiểm tra thông số và thử lại.';
        setError(message);
      } finally {
        if (!controller.signal.aborted && reqId === requestSeqRef.current) {
          setLoading(false);
        }
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [],
  );

  const initialPresetKey = serializePresetKey(preset);
  const lastAppliedPresetKeyRef = useRef<string>(initialPresetKey);
  const initialNatalKey = `${natalYearStemIndex ?? ''}|${natalDayStemIndex ?? ''}|${baziDungThanElement ?? ''}`;
  const lastNatalKeyRef = useRef<string>(initialNatalKey);

  // Auto-load once on mount with clean AbortController teardown on unmount
  useEffect(() => {
    isMountedRef.current = true;
    void runFetch({
      date: latestFormRef.current.date,
      time: latestFormRef.current.time,
      location: latestFormRef.current.location,
      intent: latestFormRef.current.intent,
      calendarMode: defaultCalendarMode,
    });
    return () => {
      isMountedRef.current = false;
      abortRef.current?.abort();
      abortRef.current = null;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, [defaultCalendarMode, runFetch]);

  // React immediately whenever preset changes (e.g. 1-click handoff from Trạch Nhật)
  const currentPresetKey = serializePresetKey(preset);
  useEffect(() => {
    if (!preset) {
      lastAppliedPresetKeyRef.current = '';
      return;
    }
    if (currentPresetKey === lastAppliedPresetKeyRef.current) return;
    lastAppliedPresetKeyRef.current = currentPresetKey;
    const nextDate = preset.date.trim() || latestFormRef.current.date;
    const nextTime = preset.time.trim() || latestFormRef.current.time;
    const nextLocation =
      preset.location?.trim() || latestFormRef.current.location || defaultLocation.trim() || 'Hà Nội';
    const nextIntent: WebQimenIntent = preset.intent ?? latestFormRef.current.intent;
    setDate(nextDate);
    setTime(nextTime);
    setLocation(nextLocation);
    setIntent(nextIntent);
    if (preset.note !== undefined) {
      setInquiryNote(preset.note);
    }
    void runFetch({
      date: nextDate,
      time: nextTime,
      location: nextLocation,
      intent: nextIntent,
      calendarMode: defaultCalendarMode,
    });
  }, [currentPresetKey, defaultCalendarMode, defaultLocation, preset, runFetch]);

  // Re-fetch cleanly when natal linkage props change after mount
  const currentNatalKey = `${natalYearStemIndex ?? ''}|${natalDayStemIndex ?? ''}|${baziDungThanElement ?? ''}`;
  useEffect(() => {
    if (currentNatalKey === lastNatalKeyRef.current) return;
    lastNatalKeyRef.current = currentNatalKey;
    void runFetch({
      date: latestFormRef.current.date,
      time: latestFormRef.current.time,
      location: latestFormRef.current.location,
      intent: latestFormRef.current.intent,
      calendarMode: defaultCalendarMode,
    });
  }, [currentNatalKey, defaultCalendarMode, runFetch]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void runFetch({
      date,
      time,
      location,
      intent,
      calendarMode: defaultCalendarMode,
    });
  };

  const handleResetNow = () => {
    const now = getCurrentVietnamDateTime();
    setDate(now.date);
    setTime(now.time);
    void runFetch({
      date: now.date,
      time: now.time,
      location,
      intent,
      calendarMode: defaultCalendarMode,
    });
  };

  const handleSelectIntent = (nextIntent: WebQimenIntent) => {
    setIntent(nextIntent);
    // P1 UX audit fix: immediately refresh whenever a chart is already displayed so quick-read never goes stale
    if (data !== null) {
      void runFetch({
        date,
        time,
        location,
        intent: nextIntent,
        calendarMode: defaultCalendarMode,
      });
    }
  };

  const handleSelectQuickCity = (city: string) => {
    setLocation(city);
    if (data !== null) {
      void runFetch({
        date,
        time,
        location: city,
        intent,
        calendarMode: defaultCalendarMode,
      });
    }
  };

  const handleSelectScheduleSlot = (slot: WebQimenDayScheduleSlot) => {
    setTime(slot.sampleTime);
    void runFetch({
      date,
      time: slot.sampleTime,
      location,
      intent,
      calendarMode: defaultCalendarMode,
    });
  };

  const handleCopyReport = async () => {
    if (!data) return;
    const text = buildQimenReportCopyText({
      data,
      date,
      time,
      location,
      note: inquiryNote,
    });
    const ok = await copyTextWithFallback(text);
    if (!ok || !isMountedRef.current) return;
    setCopiedReport(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) {
        setCopiedReport(false);
      }
      copyTimerRef.current = null;
    }, 2400);
  };

  const handlePrintBoard = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const handleSaveJournal = () => {
    if (!data) return;
    if (UNSAFE_HTML_RE.test(inquiryNote)) {
      setJournalFeedback('Ghi chú chứa ký tự HTML không an toàn — vui lòng nhập văn bản thuần.');
      return;
    }
    const cleanNote = sanitizeQimenNote(inquiryNote);
    const topDir = data.qimenAnalysis.bestDirections[0];
    const entry: QimenJournalEntry = {
      id: `qm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAtIso: new Date().toISOString(),
      date,
      time,
      location: location.trim() || 'Hà Nội',
      intent: data.intent,
      intentLabelVi: data.qimenAnalysis.intentLabelVi,
      note: cleanNote,
      juLabelVi: data.qimen.juLabelVi,
      canChiDay: data.canChiDay,
      canChiHour: data.canChiHour,
      topDirectionVi: topDir?.directionVi ?? '',
      topGateVi: topDir?.gateVi ?? '',
      topScore: topDir?.score ?? 50,
      relationLabelVi: data.qimenAnalysis.chuKhachVerdict?.relationLabelVi ?? null,
    };
    const next = [entry, ...journalEntries].slice(0, MAX_QIMEN_JOURNAL_ENTRIES);
    const ok = saveQimenJournal(next);
    setJournalEntries(next);
    setJournalFeedback(
      ok
        ? `Đã lưu bàn ${entry.juLabelVi} (${entry.date} ${entry.time}) vào Nhật Ký cục bộ.`
        : 'Đã ghi nhận tạm thời (trình duyệt đang tắt bộ nhớ cục bộ localStorage).',
    );
  };

  const handleReplayJournal = (entry: QimenJournalEntry) => {
    setDate(entry.date);
    setTime(entry.time);
    setLocation(entry.location);
    setIntent(entry.intent);
    setInquiryNote(entry.note);
    setJournalFeedback(`Đang mở lại bàn ${entry.juLabelVi} (${entry.date} ${entry.time}).`);
    void runFetch({
      date: entry.date,
      time: entry.time,
      location: entry.location,
      intent: entry.intent,
      calendarMode: defaultCalendarMode,
    });
  };

  const handleDeleteJournal = (entryId: string) => {
    const next = journalEntries.filter((item) => item.id !== entryId);
    saveQimenJournal(next);
    setJournalEntries(next);
    setJournalFeedback('Đã xóa mục khỏi Nhật Ký Kỳ Môn.');
  };

  const rawPalaceMap = new Map<number, WebQimenWasmPalace>();
  const analysisPalaceMap = new Map<number, WebQimenPalaceAnalysis>();
  if (data) {
    for (const p of data.qimen.palaces) rawPalaceMap.set(p.palace, p);
    for (const p of data.qimenAnalysis.palaces) analysisPalaceMap.set(p.palace, p);
  }

  const activePalaceDetail =
    selectedPalace !== null && selectedPalace !== 5
      ? analysisPalaceMap.get(selectedPalace) ?? null
      : null;

  const activeFocusablePalace =
    selectedPalace !== null && selectedPalace !== 5
      ? selectedPalace
      : (data?.qimenAnalysis.bestDirections[0]?.palace ?? 4);

  const handlePalaceKeyDown = (e: KeyboardEvent<HTMLButtonElement>, palaceNum: number) => {
    const nextPalace = resolveNextLoShuPalace(palaceNum, e.key);
    if (nextPalace === null) return;
    e.preventDefault();
    setSelectedPalace(nextPalace);
    palaceBtnRefs.current[nextPalace]?.focus();
  };

  const quickRead = data ? buildQimenQuickRead(data, analysisPalaceMap) : null;
  const structural = data?.qimenAnalysis.structuralPatterns ?? null;
  const chuKhach = data?.qimenAnalysis.chuKhachVerdict ?? null;
  const natalLinkage = data?.qimenAnalysis.natalLinkage ?? null;
  const daySchedule = data?.daySchedule ?? [];
  const bestScheduleSlot = pickBestScheduleSlot(daySchedule);

  return (
    <section
      aria-labelledby="qimen-panel-heading"
      data-testid="qimen-panel"
      className="flex flex-col gap-3 min-w-0 max-w-full overflow-x-clip"
    >
      {/* Header & Controls Card */}
      <div className="vm-expert-card min-w-0 max-w-full">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <p className="vm-kicker-label" style={{ marginBottom: '0.15rem' }}>
              KỲ MÔN ĐỘN GIÁP · CHAI BỔ · KÝ KHÔN 2
            </p>
            <h1 id="qimen-panel-heading" className="vm-expert-h2" style={{ margin: 0 }}>
              An Bàn Kỳ Môn Cửu Cung Lạc Thư
            </h1>
          </div>
          <button
            type="button"
            className="vm-btn vm-btn-sm min-h-[44px]"
            onClick={handleResetNow}
            disabled={loading}
          >
            <RefreshCw size={14} aria-hidden="true" className={loading ? 'animate-spin' : ''} />
            <span>Giờ hiện tại</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2.5 min-w-0">
          {/* Row 1: Date, Time, Location */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 min-w-0">
            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="qimen-date-input"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-secondary"
              >
                <Calendar size={14} aria-hidden="true" />
                <span>Ngày dương lịch</span>
              </label>
              <input
                id="qimen-date-input"
                type="date"
                min="1900-01-01"
                max="2100-12-31"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] w-full min-w-0 rounded-lg border border-hairline bg-canvas px-3 py-2 text-[14px] text-ink focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold-border"
              />
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="qimen-time-input"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-secondary"
              >
                <Clock size={14} aria-hidden="true" />
                <span>Giờ lập bàn</span>
              </label>
              <input
                id="qimen-time-input"
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="min-h-[44px] w-full min-w-0 rounded-lg border border-hairline bg-canvas px-3 py-2 text-[14px] text-ink focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold-border"
              />
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="qimen-location-input"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-secondary"
              >
                <MapPin size={14} aria-hidden="true" />
                <span>Địa điểm (Giờ Mặt Trời Thật)</span>
              </label>
              <input
                id="qimen-location-input"
                type="text"
                maxLength={120}
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="VD: Hà Nội, Đà Nẵng, TP. Hồ Chí Minh"
                className="min-h-[44px] w-full min-w-0 rounded-lg border border-hairline bg-canvas px-3 py-2 text-[14px] text-ink focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold-border"
              />
            </div>
          </div>

          {/* Row 2: Optional Inquiry Note */}
          <div className="flex flex-col gap-1 min-w-0">
            <label
              htmlFor="qimen-note-input"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-secondary"
            >
              <FileText size={14} aria-hidden="true" />
              <span>Ghi chú việc cần hỏi (tùy chọn)</span>
            </label>
            <input
              id="qimen-note-input"
              data-testid="qimen-note-input"
              type="text"
              maxLength={MAX_QIMEN_NOTE_LEN}
              value={inquiryNote}
              onChange={(e) => setInquiryNote(e.target.value)}
              placeholder="VD: Đàm phán hợp đồng quý III, xuất hành hướng nào thuận..."
              className="min-h-[44px] w-full min-w-0 rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13.5px] text-ink focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold-border"
            />
          </div>

          {/* Quick VN City Selector */}
          <div
            className="flex flex-wrap items-center gap-1.5 min-w-0"
            role="group"
            aria-label="Chọn nhanh tỉnh thành Việt Nam"
            data-testid="qimen-city-selector"
          >
            <span className="text-[12px] font-medium text-ink-muted mr-1">Chọn nhanh:</span>
            {QIMEN_QUICK_CITIES.map((city) => {
              const isSelected = location.trim().toLowerCase() === city.toLowerCase();
              return (
                <button
                  key={city}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectQuickCity(city)}
                  className={`min-h-[44px] rounded-md px-2.5 py-1 text-[12.5px] font-medium border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-gold-soft text-gold-ink border-gold-border'
                      : 'bg-canvas text-ink-secondary border-hairline hover:bg-recessed hover:text-ink'
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>

          {/* Intent Selector + Submit CTA */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline min-w-0">
            <div
              className="flex flex-wrap items-center gap-1.5 min-w-0"
              role="group"
              aria-label="Chọn mục đích luận Kỳ Môn"
              data-testid="qimen-intent-bar"
            >
              <Compass size={15} aria-hidden="true" className="shrink-0 text-ink-muted mr-0.5" />
              {QIMEN_INTENT_OPTIONS.map((opt) => {
                const isActive = intent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleSelectIntent(opt.id)}
                    className={`min-h-[44px] rounded-md px-3 py-1.5 text-[13px] font-semibold border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-vermilion-soft text-vermilion-ink border-vermilion-border'
                        : 'bg-transparent text-ink-secondary border-hairline hover:bg-recessed hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              data-testid="qimen-submit-btn"
              aria-busy={loading}
              className="vm-btn vm-btn-primary min-h-[44px] shrink-0"
            >
              <Compass size={15} aria-hidden="true" />
              <span>{loading ? 'Đang an bàn...' : 'Lập Bàn Kỳ Môn'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          data-testid="qimen-error-alert"
          className="vm-expert-card vm-expert-card-accent flex flex-col gap-2"
        >
          <div className="flex items-center gap-2 text-vermilion-ink font-semibold text-[14px]">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Không thể lập bàn Kỳ Môn</span>
          </div>
          <p className="m-0 text-[13.5px] text-ink-secondary">{error}</p>
        </div>
      )}

      {/* Initial Loading State */}
      {loading && !data && (
        <div
          role="status"
          aria-live="polite"
          className="vm-expert-card text-center py-6 text-[14px] text-ink-secondary"
        >
          Đang tính Giờ Mặt Trời Thật và an bàn Cửu Cung Kỳ Môn Độn Giáp...
        </div>
      )}

      {/* Results */}
      {data && (
        <>
          {/* Top Summary Banner */}
          <div
            data-testid="qimen-summary-banner"
            className="vm-expert-card min-w-0 max-w-full flex flex-col gap-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  data-testid="qimen-ju-badge"
                  className="inline-flex items-center rounded-full border border-gold-border bg-gold-soft px-3 py-1 text-[13px] font-bold text-gold-ink"
                >
                  {data.qimen.juLabelVi}
                </span>
                <span className="inline-flex items-center rounded-full border border-hairline bg-canvas px-2.5 py-1 text-[12.5px] font-medium text-ink">
                  {data.qimen.solarTermVi} · {data.qimen.yuanVi}
                </span>
                <span className="inline-flex items-center rounded-full border border-hairline bg-canvas px-2.5 py-1 text-[12px] text-ink-secondary">
                  {data.qimenAnalysis.centerPalaceConventionVi}
                </span>
              </div>
              <div className="text-[12.5px] text-ink-secondary tabular-nums">
                Tuần Thủ: <strong className="text-ink">{data.qimen.xunHead.xunNameVi}</strong> (
                {data.qimen.xunHead.hiddenStemVi})
              </div>
            </div>

            {/* Synchronized Four Pillars */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 min-w-0">
              {[
                { label: 'Trụ Năm', value: data.canChiYear },
                { label: 'Trụ Tháng', value: data.canChiMonth },
                { label: 'Trụ Ngày', value: data.canChiDay },
                { label: 'Trụ Giờ', value: data.canChiHour },
              ].map((pillar) => (
                <div
                  key={pillar.label}
                  className="rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 min-w-0"
                >
                  <div className="text-[11px] uppercase tracking-wider text-ink-muted">
                    {pillar.label}
                  </div>
                  <div className="text-[13.5px] font-bold text-ink truncate">{pillar.value}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-secondary">
              <span>
                Trực Phù:{' '}
                <strong className="text-ink">
                  {data.qimen.trucPhu.starVi} (Cung {data.qimen.trucPhu.originPalace} →{' '}
                  {data.qimen.trucPhu.targetPalace})
                </strong>
              </span>
              <span>
                Trực Sử:{' '}
                <strong className="text-ink">
                  {data.qimen.trucSu.gateVi} (Cung {data.qimen.trucSu.originPalace} →{' '}
                  {data.qimen.trucSu.targetPalace})
                </strong>
              </span>
              <span>
                Tuần Không:{' '}
                <strong className="text-ink">{data.qimen.tuanKhong.branchesVi.join(', ')}</strong>
              </span>
              <span>
                Dịch Mã: <strong className="text-ink">{data.qimen.maTinh.branchVi}</strong>
              </span>
            </div>

            {/* Action Toolbar: Copy Report / Print / Save to Journal */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-hairline">
              <button
                type="button"
                data-testid="qimen-copy-report-btn"
                onClick={() => void handleCopyReport()}
                className="inline-flex items-center gap-1.5 min-h-[44px] rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-[12.5px] font-semibold text-ink hover:bg-recessed transition-colors cursor-pointer"
              >
                {copiedReport ? (
                  <Check size={14} aria-hidden="true" className="text-jade shrink-0" />
                ) : (
                  <Copy size={14} aria-hidden="true" className="shrink-0" />
                )}
                <span>{copiedReport ? 'Đã sao chép Báo Cáo' : 'Sao chép Báo Cáo Kỳ Môn'}</span>
              </button>

              <button
                type="button"
                data-testid="qimen-save-journal-btn"
                onClick={handleSaveJournal}
                className="inline-flex items-center gap-1.5 min-h-[44px] rounded-lg border border-gold-border bg-gold-soft/50 px-3 py-1.5 text-[12.5px] font-semibold text-gold-ink hover:bg-gold-soft transition-colors cursor-pointer"
              >
                <BookmarkPlus size={14} aria-hidden="true" className="shrink-0" />
                <span>Lưu vào Nhật Ký</span>
              </button>

              <button
                type="button"
                data-testid="qimen-print-btn"
                onClick={handlePrintBoard}
                className="inline-flex items-center gap-1.5 min-h-[44px] rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-[12.5px] font-semibold text-ink-secondary hover:bg-recessed hover:text-ink transition-colors cursor-pointer"
              >
                <Printer size={14} aria-hidden="true" className="shrink-0" />
                <span>In Bàn</span>
              </button>
            </div>

            {/* Ngũ Bất Ngộ Thời High-Visibility Alert */}
            {structural?.isNguBatNgoThoi && (
              <div
                role="alert"
                data-testid="qimen-ngu-bat-ngo-thoi-alert"
                className="rounded-xl border-2 border-vermilion-border bg-vermilion-soft px-3.5 py-3 flex items-start gap-2.5 text-vermilion-ink"
              >
                <ShieldAlert size={20} aria-hidden="true" className="shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-[13.5px] font-bold">
                    Cảnh Báo Ngũ Bất Ngộ Thời (五不遇時)
                  </p>
                  <p className="m-0 mt-0.5 text-[13px] leading-relaxed">
                    {structural.nguBatNgoThoi.warningVi}
                  </p>
                </div>
              </div>
            )}

            {/* Structural Pattern Badges & Summary */}
            {structural && (
              <div className="flex flex-col gap-1.5 pt-1 border-t border-hairline">
                {structural.labelsVi.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {structural.labelsVi.map((label) => (
                      <span
                        key={label}
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${
                          /Ngũ Bất Ngộ|Phục Ngâm|Phản Ngâm|Nhập Mộ/.test(label)
                            ? 'border-vermilion-border bg-vermilion-soft text-vermilion-ink'
                            : 'border-gold-border bg-gold-soft text-gold-ink'
                        }`}
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                )}
                <p className="m-0 text-[13px] leading-relaxed text-ink-secondary">
                  {structural.summaryVi}
                </p>
              </div>
            )}
          </div>

          {/* Natal Linkage Banner (Niên Mệnh + Dụng Thần Bát Tự) */}
          {natalLinkage && (
            <div
              data-testid="qimen-natal-linkage"
              role="region"
              aria-labelledby="qimen-natal-linkage-heading"
              className="vm-expert-card min-w-0 max-w-full border border-jade-border bg-jade-soft/30 flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="qimen-natal-linkage-heading"
                  className="m-0 text-[14px] font-bold text-ink flex items-center gap-1.5"
                >
                  <UserCheck size={15} aria-hidden="true" className="shrink-0 text-jade" />
                  <span>
                    Liên Kết Bản Mệnh · Niên Mệnh Can {natalLinkage.yearStemVi}
                    {natalLabelVi ? ` (${natalLabelVi})` : ''}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedPalace(natalLinkage.yearStemPalace)}
                  className="inline-flex items-center gap-1 min-h-[44px] rounded-lg border border-jade-border bg-canvas px-2.5 py-1 text-[12px] font-semibold text-jade hover:bg-jade-soft transition-colors cursor-pointer"
                >
                  <span>
                    Cung {natalLinkage.yearStemTrigramVi ?? ''} {natalLinkage.yearStemPalace} ·{' '}
                    {natalLinkage.yearStemDirectionVi} ({natalLinkage.yearStemTierVi})
                  </span>
                </button>
              </div>
              <p className="m-0 text-[13px] leading-relaxed text-ink">{natalLinkage.relationToEventVi}</p>
              {natalLinkage.relationToTopDirectionVi && (
                <p className="m-0 text-[12.5px] leading-relaxed text-ink-secondary">
                  {natalLinkage.relationToTopDirectionVi}
                </p>
              )}
              <p className="m-0 text-[12.5px] leading-relaxed text-jade font-medium">
                {natalLinkage.dungThanAlignmentVi}
              </p>
            </div>
          )}

          {/* Interactive 12-Canh-Giờ Trong Ngày Scrubber */}
          {daySchedule.length > 0 && (
            <div
              data-testid="qimen-day-schedule"
              role="region"
              aria-labelledby="qimen-day-schedule-heading"
              className="vm-expert-card min-w-0 max-w-full flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2
                    id="qimen-day-schedule-heading"
                    className="m-0 text-[14.5px] font-bold text-ink flex items-center gap-1.5"
                  >
                    <Clock size={15} aria-hidden="true" className="shrink-0 text-gold-ink" />
                    <span>Nhịp 12 Canh Giờ Trong Ngày ({date})</span>
                  </h2>
                  <p className="m-0 mt-0.5 text-[12px] text-ink-muted">
                    Chạm bất kỳ canh giờ nào để xoay bàn Kỳ Môn ngay lập tức theo Giờ Mặt Trời Thật
                  </p>
                </div>
                {bestScheduleSlot && (
                  <span className="inline-flex items-center rounded-full border border-gold-border bg-gold-soft px-2.5 py-1 text-[12px] font-semibold text-gold-ink">
                    Sáng nhất: Giờ {bestScheduleSlot.branchVi} ({bestScheduleSlot.timeRangeVi}) ·{' '}
                    {bestScheduleSlot.topScore}đ
                  </span>
                )}
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 lg:grid-cols-6 sm:overflow-visible">
                {daySchedule.map((slot) => {
                  const isBest = bestScheduleSlot?.branchIndex === slot.branchIndex;
                  const scoreTone = slot.hasNguBatNgoThoi
                    ? 'bg-vermilion-soft text-vermilion-ink border-vermilion-border'
                    : slot.topScore >= 68
                      ? 'bg-gold-soft text-gold-ink border-gold-border'
                      : slot.topScore < 45
                        ? 'bg-vermilion-soft/70 text-vermilion-ink border-vermilion-border/70'
                        : 'bg-canvas text-ink-secondary border-hairline';
                  return (
                    <button
                      key={slot.branchIndex}
                      type="button"
                      data-testid={`qimen-hour-slot-${slot.branchIndex}`}
                      aria-pressed={slot.isSelectedHour}
                      aria-label={`Giờ ${slot.branchVi} ${slot.timeRangeVi}, điểm ${slot.topScore}, ${slot.topGateVi} hướng ${slot.topDirectionVi}${slot.hasNguBatNgoThoi ? ', cảnh báo Ngũ Bất Ngộ Thời' : ''}`}
                      onClick={() => handleSelectScheduleSlot(slot)}
                      className={`min-h-[44px] min-w-[116px] sm:min-w-0 shrink-0 rounded-xl border p-2 text-left flex flex-col justify-between gap-1 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-gold-border ${
                        slot.isSelectedHour
                          ? 'ring-2 ring-gold-border border-gold-border bg-surface shadow-sm'
                          : slot.hasNguBatNgoThoi
                            ? 'border-vermilion-border/80 bg-vermilion-soft/35 hover:bg-vermilion-soft/55'
                            : isBest
                              ? 'border-gold-border/80 bg-gold-soft/30 hover:bg-gold-soft/50'
                              : 'border-hairline bg-canvas hover:bg-recessed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12px] font-bold text-ink">Giờ {slot.branchVi}</span>
                        <span
                          className={`rounded-full border px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums ${scoreTone}`}
                        >
                          {slot.topScore}đ
                        </span>
                      </div>
                      <div className="text-[10.5px] text-ink-muted tabular-nums">
                        {slot.timeRangeVi}
                      </div>
                      <div className="text-[11px] font-semibold text-ink-secondary leading-tight">
                        {slot.topGateVi || '—'} · {slot.topDirectionVi || '—'}
                      </div>
                      {slot.hasNguBatNgoThoi && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-vermilion-soft px-1 py-0.5 text-[9.5px] font-bold text-vermilion-ink">
                          <AlertTriangle size={10} aria-hidden="true" />
                          <span>Ngũ Bất Ngộ</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Chủ – Khách Comparative Verdict Card */}
          {chuKhach && (
            <div
              data-testid="qimen-chu-khach-card"
              role="region"
              aria-labelledby="qimen-chu-khach-heading"
              className="vm-expert-card min-w-0 max-w-full flex flex-col gap-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="qimen-chu-khach-heading" className="m-0 text-[14.5px] font-bold text-ink">
                  Thế Chủ – Khách · Nhật Can ↔ Thời Can
                </h2>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-bold ${chuKhachToneClasses(
                    chuKhach.relationCode,
                  )}`}
                >
                  {chuKhach.relationLabelVi}
                </span>
              </div>

              <div
                className={`grid grid-cols-1 gap-2 ${
                  natalLinkage ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedPalace(chuKhach.dayStemPalace)}
                  className="min-h-[44px] rounded-xl border border-hairline bg-canvas p-2.5 text-left hover:border-gold-border transition-colors cursor-pointer"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Chủ · Nhật Can (Người hỏi)
                  </div>
                  <div className="mt-0.5 text-[13.5px] font-bold text-ink">
                    Can {chuKhach.dayStemVi}
                    {chuKhach.dayStemVi === 'Giáp' && chuKhach.dayStemEffectiveVi
                      ? ` (ẩn ${chuKhach.dayStemEffectiveVi})`
                      : ''}{' '}
                    · Cung {chuKhach.dayStemTrigramVi ?? ''} {chuKhach.dayStemPalace}
                  </div>
                  <div className="text-[12px] text-ink-secondary">
                    Hướng {chuKhach.dayStemDirectionVi ?? '—'}
                    {chuKhach.dayStemElementVi ? ` · Hành ${chuKhach.dayStemElementVi}` : ''}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPalace(chuKhach.hourStemPalace)}
                  className="min-h-[44px] rounded-xl border border-hairline bg-canvas p-2.5 text-left hover:border-gold-border transition-colors cursor-pointer"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Khách · Thời Can (Sự việc)
                  </div>
                  <div className="mt-0.5 text-[13.5px] font-bold text-ink">
                    Can {chuKhach.hourStemVi}
                    {chuKhach.hourStemVi === 'Giáp' && chuKhach.hourStemEffectiveVi
                      ? ` (ẩn ${chuKhach.hourStemEffectiveVi})`
                      : ''}{' '}
                    · Cung {chuKhach.hourStemTrigramVi ?? ''} {chuKhach.hourStemPalace}
                  </div>
                  <div className="text-[12px] text-ink-secondary">
                    Hướng {chuKhach.hourStemDirectionVi ?? '—'}
                    {chuKhach.hourStemElementVi ? ` · Hành ${chuKhach.hourStemElementVi}` : ''}
                  </div>
                </button>

                {natalLinkage && (
                  <button
                    type="button"
                    onClick={() => setSelectedPalace(natalLinkage.yearStemPalace)}
                    className="min-h-[44px] rounded-xl border border-jade-border bg-jade-soft/25 p-2.5 text-left hover:bg-jade-soft/45 transition-colors cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-jade">
                      Bản Mệnh · Niên Mệnh
                    </div>
                    <div className="mt-0.5 text-[13.5px] font-bold text-ink">
                      Can {natalLinkage.yearStemVi} · Cung {natalLinkage.yearStemTrigramVi ?? ''}{' '}
                      {natalLinkage.yearStemPalace}
                    </div>
                    <div className="text-[12px] text-ink-secondary">
                      Hướng {natalLinkage.yearStemDirectionVi} · {natalLinkage.yearStemTierVi}
                    </div>
                  </button>
                )}
              </div>

              <div className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-[13px] text-ink">
                <strong>Sách lược hành động: </strong>
                <span>{chuKhach.postureVi}</span>
              </div>
              <p className="m-0 text-[13px] leading-relaxed text-ink-secondary">
                {chuKhach.summaryVi}
              </p>
            </div>
          )}

          {/* "Thầy Đọc Nhanh" Plain-Vietnamese Executive Synthesis Box */}
          {quickRead && (
            <div
              data-testid="qimen-quick-read-box"
              role="region"
              aria-labelledby="qimen-quick-read-heading"
              className="vm-expert-card min-w-0 max-w-full border border-gold-border bg-gold-soft/25 flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id="qimen-quick-read-heading"
                  className="m-0 text-[14.5px] font-bold text-ink flex items-center gap-1.5"
                >
                  <BookOpen size={15} aria-hidden="true" className="shrink-0 text-gold-ink" />
                  <span>Thầy Đọc Nhanh · Tóm tắt cho người mới</span>
                </h2>
                <span className="text-[11.5px] font-semibold text-gold-ink">
                  {data.qimenAnalysis.intentLabelVi} · {data.qimen.juLabelVi}
                </span>
              </div>
              <ol className="m-0 pl-4 flex flex-col gap-1.5 text-[13px] leading-relaxed text-ink-secondary">
                <li data-testid="qimen-quick-read-best" className="text-ink">
                  {quickRead.bestLine}
                </li>
                <li data-testid="qimen-quick-read-truc">{quickRead.trucLine}</li>
                <li data-testid="qimen-quick-read-caution">{quickRead.cautionLine}</li>
              </ol>
            </div>
          )}

          {/* 3×3 Cửu Cung Lạc Thư Grid (4-9-2 / 3-5-7 / 8-1-6) */}
          <div className="vm-expert-card min-w-0 max-w-full">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
              <h2 className="m-0 text-[15px] font-bold text-ink">
                Cửu Cung Lạc Thư (4-9-2 / 3-5-7 / 8-1-6)
              </h2>
              <span className="text-[12px] text-ink-muted">
                Chạm hoặc dùng phím mũi tên (↑↓←→, Home/End) để xem chi tiết Khắc Ứng &amp; Cách Cục
              </span>
            </div>

            <div
              data-testid="qimen-loshu-grid"
              role="group"
              aria-label="Bàn Cửu Cung Lạc Thư Kỳ Môn Độn Giáp — dùng phím mũi tên để di chuyển giữa 8 cung"
              className="grid grid-cols-3 gap-1 sm:gap-2.5 w-full min-w-0"
            >
              {LO_SHU_GRID_ORDER.map((palaceNum) => {
                const raw = rawPalaceMap.get(palaceNum);
                if (palaceNum === 5) {
                  const center = data.qimenAnalysis.centerPalace;
                  return (
                    <div
                      key={5}
                      data-testid="qimen-palace-5"
                      aria-label={`Trung Cung 5, Địa bàn ${center.earthStemVi ?? raw?.earthStemVi ?? 'chưa rõ'}, ${center.conventionVi}`}
                      className="min-w-0 overflow-hidden rounded-xl border border-dashed border-gold-border bg-canvas/80 p-1.5 sm:p-3 flex flex-col justify-between gap-1 text-center"
                    >
                      <div className="text-[10.5px] sm:text-[12px] font-bold text-gold-ink leading-tight break-words">
                        Trung Cung 5
                      </div>
                      <div className="text-[10.5px] sm:text-[12.5px] font-semibold text-ink leading-tight break-words">
                        Địa: {center.earthStemVi ?? raw?.earthStemVi ?? '—'}
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-ink-secondary leading-snug break-words">
                        {center.conventionVi}
                        {center.carrierTrigramVi && center.carrierPalace !== null
                          ? ` → ${center.carrierTrigramVi} ${center.carrierPalace}`
                          : ''}
                      </div>
                    </div>
                  );
                }

                const analysis = analysisPalaceMap.get(palaceNum);
                const isSelected = selectedPalace === palaceNum;
                const isRovingTarget = activeFocusablePalace === palaceNum;
                const heavenLabel = analysis?.heavenStemVi ?? raw?.heavenStemVi ?? '—';
                const carriedLabel = analysis?.carriedHeavenStemVi ?? raw?.carriedHeavenStemVi;
                const earthLabel = analysis?.earthStemVi ?? raw?.earthStemVi ?? '—';
                const polarity = analysis?.polarity ?? 'trung';

                const isNhatCanPalace = chuKhach?.dayStemPalace === palaceNum;
                const isThoiCanPalace = chuKhach?.hourStemPalace === palaceNum;
                const isNienMenhPalace = natalLinkage?.yearStemPalace === palaceNum;

                return (
                  <button
                    key={palaceNum}
                    ref={(el) => {
                      palaceBtnRefs.current[palaceNum] = el;
                    }}
                    type="button"
                    data-testid={`qimen-palace-${palaceNum}`}
                    tabIndex={isRovingTarget ? 0 : -1}
                    aria-pressed={isSelected}
                    aria-label={`Cung ${raw?.trigramVi ?? palaceNum} ${palaceNum}, hướng ${raw?.directionVi ?? ''}, ${raw?.gateVi ?? ''}, ${raw?.starVi ?? ''}, ${raw?.deityVi ?? ''}, điểm ${analysis?.score ?? ''}${isNienMenhPalace ? ', Niên Mệnh' : ''}${isNhatCanPalace ? ', Nhật Can' : ''}${isThoiCanPalace ? ', Thời Can' : ''}`}
                    onClick={() => setSelectedPalace(palaceNum)}
                    onKeyDown={(e) => handlePalaceKeyDown(e, palaceNum)}
                    className={`min-w-0 min-h-[128px] sm:min-h-[150px] overflow-hidden rounded-xl border p-1.5 sm:p-2.5 text-left flex flex-col justify-between gap-1 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-gold-border ${
                      isSelected
                        ? 'ring-2 ring-gold-border border-gold-border bg-surface shadow-sm'
                        : isNienMenhPalace
                          ? 'border-jade-border bg-jade-soft/25 text-ink'
                          : polarityToneClasses(polarity)
                    }`}
                  >
                    {/* Header: Trigram + Direction + Score */}
                    <div className="flex flex-wrap items-center justify-between gap-0.5 min-w-0 w-full">
                      <span className="text-[10.5px] sm:text-[12px] font-bold text-ink leading-tight whitespace-normal break-words">
                        {raw?.trigramVi ?? ''} {palaceNum}
                      </span>
                      {analysis && (
                        <span className="shrink-0 text-[10px] sm:text-[11px] font-bold tabular-nums px-1 py-0.5 rounded bg-canvas/80 text-ink">
                          {analysis.score}đ
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-ink-muted leading-tight whitespace-normal break-words">
                      {raw?.directionVi ?? ''}
                    </div>

                    {/* Core Triad: Deity / Star / Gate (zero truncation at 360px/390px) */}
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="text-[10px] sm:text-[12px] font-semibold text-ink-secondary leading-tight whitespace-normal break-words">
                        {raw?.deityVi ?? '—'}
                      </div>
                      <div className="text-[10px] sm:text-[12px] font-medium text-ink leading-tight whitespace-normal break-words">
                        {raw?.starVi ?? '—'}
                        {raw?.carriedStarVi ? (
                          <span className="ml-0.5 inline-block rounded bg-gold-soft px-1 text-[9.5px] font-semibold text-gold-ink">
                            +{raw.carriedStarVi}
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[10.5px] sm:text-[12.5px] font-bold text-ink leading-tight whitespace-normal break-words">
                        {raw?.gateVi ?? '—'}
                      </div>
                    </div>

                    {/* Heaven / Earth Stems */}
                    <div className="flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5 text-[10px] sm:text-[11.5px] font-semibold border-t border-hairline/70 pt-1 min-w-0 leading-tight">
                      <span className="text-ink whitespace-normal break-words">
                        T:{heavenLabel}
                        {carriedLabel ? `+${carriedLabel}` : ''}
                      </span>
                      <span className="text-ink-secondary whitespace-normal break-words">Đ:{earthLabel}</span>
                    </div>

                    {/* Compact Classical & Role Badges */}
                    <div className="flex flex-wrap gap-0.5 sm:gap-1 min-w-0">
                      {isNienMenhPalace && (
                        <span className="rounded bg-jade-soft border border-jade-border px-1 py-0.5 text-[9.5px] leading-tight font-bold text-jade">
                          Niên Mệnh
                        </span>
                      )}
                      {isNhatCanPalace && (
                        <span className="rounded bg-canvas border border-hairline-strong px-1 py-0.5 text-[9.5px] leading-tight font-bold text-ink">
                          Nhật Can
                        </span>
                      )}
                      {isThoiCanPalace && (
                        <span className="rounded bg-vermilion-soft border border-vermilion-border px-1 py-0.5 text-[9.5px] leading-tight font-bold text-vermilion-ink">
                          Thời Can
                        </span>
                      )}
                      {raw?.isTrucPhu && (
                        <span className="rounded bg-gold-soft px-1 py-0.5 text-[9.5px] leading-tight font-bold text-gold-ink">
                          Trực Phù
                        </span>
                      )}
                      {raw?.isTrucSu && (
                        <span className="rounded bg-gold-soft px-1 py-0.5 text-[9.5px] leading-tight font-bold text-gold-ink">
                          Trực Sử
                        </span>
                      )}
                      {analysis?.isMaXungKhong ? (
                        <span className="rounded bg-gold-soft px-1 py-0.5 text-[9.5px] leading-tight font-bold text-gold-ink">
                          Mã Xung Không
                        </span>
                      ) : (
                        <>
                          {raw?.isTuanKhong && (
                            <span className="rounded bg-recessed px-1 py-0.5 text-[9.5px] leading-tight font-semibold text-ink-secondary">
                              Tuần Không
                            </span>
                          )}
                          {raw?.isMaTinh && (
                            <span className="rounded bg-gold-soft px-1 py-0.5 text-[9.5px] leading-tight font-semibold text-gold-ink">
                              Mã Tinh
                            </span>
                          )}
                        </>
                      )}
                      {analysis?.isLucNghiKichHinh && (
                        <span className="rounded bg-vermilion-soft px-1 py-0.5 text-[9.5px] leading-tight font-bold text-vermilion-ink">
                          Kích Hình
                        </span>
                      )}
                      {analysis?.cuuDon.map((don) => (
                        <span
                          key={don.id}
                          className="rounded bg-gold-soft px-1 py-0.5 text-[9.5px] leading-tight font-bold text-gold-ink"
                        >
                          {don.nameVi}
                        </span>
                      ))}
                      {(analysis?.isTamKyNhapMo || analysis?.isThoiCanNhapMo) && (
                        <span className="rounded bg-vermilion-soft px-1 py-0.5 text-[9.5px] leading-tight font-semibold text-vermilion-ink">
                          Nhập Mộ
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Palace Detail Box */}
            {activePalaceDetail && (
              <div
                data-testid="qimen-palace-detail"
                className="mt-3 rounded-xl border border-hairline bg-canvas p-3 flex flex-col gap-2 min-w-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="m-0 text-[14px] font-bold text-ink">
                    Chi tiết cung {activePalaceDetail.trigramVi} {activePalaceDetail.palace} · Hướng{' '}
                    {activePalaceDetail.directionVi} ({activePalaceDetail.tierVi} ·{' '}
                    {activePalaceDetail.score} điểm)
                  </h3>
                  {activePalaceDetail.gateRelation && (
                    <span className="text-[12px] font-semibold text-ink-secondary">
                      Môn–Cung: {activePalaceDetail.gateRelation.labelVi}
                    </span>
                  )}
                </div>

                {activePalaceDetail.khacUngEntries.length > 0 && (
                  <div className="flex flex-col gap-1">
                    {activePalaceDetail.khacUngEntries.map((ku) => (
                      <p
                        key={`${ku.source}-${ku.pair}`}
                        className="m-0 text-[13px] leading-relaxed text-ink-secondary"
                      >
                        <strong className="text-ink">
                          {ku.nameVi} ({ku.pair}
                          {ku.source === 'carried' ? ' · Ký cung' : ''}):
                        </strong>{' '}
                        {ku.meaningVi}
                      </p>
                    ))}
                  </div>
                )}

                {activePalaceDetail.cuuDon.length > 0 && (
                  <div className="flex flex-col gap-1">
                    {activePalaceDetail.cuuDon.map((don) => (
                      <p key={don.id} className="m-0 text-[13px] leading-relaxed text-gold-ink">
                        <strong>
                          {don.nameVi} ({don.basisVi}):
                        </strong>{' '}
                        {don.meaningVi}
                      </p>
                    ))}
                  </div>
                )}

                {activePalaceDetail.lucNghiKichHinh.map((kh) => (
                  <p
                    key={`${kh.source}-${kh.stemVi}`}
                    className="m-0 text-[13px] leading-relaxed text-vermilion-ink"
                  >
                    <strong>Kích Hình ({kh.stemVi}):</strong> {kh.warningVi}
                  </p>
                ))}

                {activePalaceDetail.nhapMo.map((nm) => (
                  <p
                    key={`${nm.kind}-${nm.stemVi}-${nm.source}`}
                    className="m-0 text-[13px] leading-relaxed text-vermilion-ink"
                  >
                    {nm.warningVi}
                  </p>
                ))}

                {activePalaceDetail.gateRelation && (
                  <p className="m-0 text-[12.5px] text-ink-muted">
                    {activePalaceDetail.gateRelation.descriptionVi}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Top 3 Recommended Directions + Avoid Directions */}
          <div
            data-testid="qimen-best-directions"
            className="vm-expert-card min-w-0 max-w-full flex flex-col gap-2.5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="m-0 text-[15px] font-bold text-ink">
                Phương Vị Cát Lợi Ưu Tiên ({data.qimenAnalysis.intentLabelVi})
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 min-w-0">
              {data.qimenAnalysis.bestDirections.slice(0, 3).map((dir, index) => (
                <article
                  key={dir.palace}
                  className="rounded-xl border border-gold-border bg-canvas p-3 flex flex-col gap-1.5 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-bold text-ink">
                      #{index + 1} · Hướng {dir.directionVi} ({dir.trigramVi})
                    </span>
                    <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[11.5px] font-bold text-gold-ink tabular-nums">
                      {dir.score}đ · {dir.tierVi}
                    </span>
                  </div>
                  <div className="text-[12.5px] font-medium text-ink-secondary">
                    {[dir.gateVi, dir.starVi, dir.deityVi].filter(Boolean).join(' · ')}
                  </div>
                  {(dir.cuuDonNamesVi.length > 0 || dir.khacUngNamesVi.length > 0) && (
                    <div className="flex flex-wrap gap-1">
                      {dir.cuuDonNamesVi.map((name) => (
                        <span
                          key={name}
                          className="rounded bg-gold-soft px-1.5 py-0.5 text-[11px] font-semibold text-gold-ink"
                        >
                          {name}
                        </span>
                      ))}
                      {dir.khacUngNamesVi.slice(0, 2).map((name) => (
                        <span
                          key={name}
                          className="rounded bg-surface border border-hairline px-1.5 py-0.5 text-[11px] text-ink-secondary"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="m-0 text-[12.5px] leading-relaxed text-ink-secondary">
                    {dir.summaryVi}
                  </p>
                </article>
              ))}
            </div>

            {data.qimenAnalysis.avoidDirections.length > 0 && (
              <div className="rounded-lg border border-vermilion-border/70 bg-vermilion-soft/30 px-3 py-2 text-[12.5px] text-ink-secondary">
                <strong className="text-vermilion-ink">Phương nên tránh: </strong>
                {data.qimenAnalysis.avoidDirections
                  .slice(0, 3)
                  .map(
                    (d) =>
                      `${d.directionVi} (${d.gateVi ?? d.trigramVi} · ${d.score}đ${d.isLucNghiKichHinh ? ', Kích Hình' : ''})`,
                  )
                  .join('; ')}
                .
              </div>
            )}

            <p className="m-0 text-[13px] leading-relaxed text-ink-secondary">
              {data.qimenAnalysis.directionalAdviceVi}
            </p>
          </div>
        </>
      )}

      {/* Nhật Ký Kỳ Môn (localStorage) */}
      <div
        data-testid="qimen-journal-section"
        role="region"
        aria-labelledby="qimen-journal-heading"
        className="vm-expert-card min-w-0 max-w-full flex flex-col gap-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="qimen-journal-heading" className="m-0 text-[14.5px] font-bold text-ink">
            Nhật Ký Kỳ Môn Cục Bộ ({journalEntries.length})
          </h2>
          <span className="text-[12px] text-ink-muted">
            Lưu riêng tư trên trình duyệt · tối đa {MAX_QIMEN_JOURNAL_ENTRIES} bàn
          </span>
        </div>

        {journalFeedback && (
          <p role="status" className="m-0 text-[12.5px] font-medium text-jade">
            {journalFeedback}
          </p>
        )}

        {journalEntries.length === 0 ? (
          <p className="m-0 text-[13px] text-ink-secondary">
            Chưa có bàn Kỳ Môn nào được lưu. Nhấn &ldquo;Lưu vào Nhật Ký&rdquo; sau khi lập bàn để đối chiếu nghiệm lý về sau.
          </p>
        ) : (
          <ul className="m-0 p-0 list-none flex flex-col gap-2">
            {journalEntries.map((entry) => (
              <li
                key={entry.id}
                data-testid={`qimen-journal-entry-${entry.id}`}
                className="rounded-xl border border-hairline bg-canvas p-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-bold text-ink">
                    <span>{entry.juLabelVi}</span>
                    <span className="text-ink-muted">·</span>
                    <span className="tabular-nums">
                      {entry.date} {entry.time}
                    </span>
                    <span className="text-ink-muted">·</span>
                    <span>{entry.location}</span>
                  </div>
                  <div className="text-[12px] text-ink-secondary">
                    {entry.intentLabelVi} · Hướng {entry.topDirectionVi} ({entry.topGateVi} ·{' '}
                    {entry.topScore}đ)
                    {entry.relationLabelVi ? ` · ${entry.relationLabelVi}` : ''}
                  </div>
                  {entry.note && (
                    <div className="text-[12px] text-ink italic">&ldquo;{entry.note}&rdquo;</div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleReplayJournal(entry)}
                    aria-label={`Mở lại bàn ${entry.juLabelVi} ngày ${entry.date} lúc ${entry.time}`}
                    className="inline-flex items-center gap-1 min-h-[44px] rounded-lg border border-gold-border bg-gold-soft/50 px-2.5 py-1 text-[12px] font-semibold text-gold-ink hover:bg-gold-soft transition-colors cursor-pointer"
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>Mở lại</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteJournal(entry.id)}
                    aria-label={`Xóa mục nhật ký ${entry.date} ${entry.time}`}
                    className="inline-flex items-center gap-1 min-h-[44px] rounded-lg border border-hairline bg-surface px-2.5 py-1 text-[12px] font-semibold text-ink-secondary hover:bg-vermilion-soft hover:text-vermilion-ink transition-colors cursor-pointer"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    <span>Xóa</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
