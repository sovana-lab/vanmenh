import { useCallback, useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  FileText,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  fetchTrachNhat,
  toBirthInputPayload,
} from '../lib/apiClient';
import { copyTextWithFallback } from '../lib/clipboard';
import { formatCalendarModeVi, type BirthProfileState } from '../lib/urlState';
import { TermHelpPopover } from './ui/term-help-popover';
import type { WebQimenIntent } from '../types/qimen';
import type {
  CalendarMode,
  WebTrachNhatActivity,
  WebTrachNhatDayResult,
  WebTrachNhatHourSlot,
  WebTrachNhatReport,
  WebTrachNhatTierVi,
} from '../types/viewModels';

export interface TrachNhatQimenHandoffPreset {
  date: string;
  time: string;
  location: string;
  intent?: WebQimenIntent;
  note?: string;
}

export interface TrachNhatTabProps {
  profile: BirthProfileState;
  onOpenQimenAt?: (preset: TrachNhatQimenHandoffPreset) => void;
}

const SAMPLE_TIME_BY_BRANCH: readonly string[] = [
  '00:30', // Tý
  '02:00', // Sửu
  '04:00', // Dần
  '06:00', // Mão
  '08:00', // Thìn
  '10:00', // Tỵ
  '12:00', // Ngọ
  '14:00', // Mùi
  '16:00', // Thân
  '18:00', // Dậu
  '20:00', // Tuất
  '22:00', // Hợi
];

export function resolveSampleTimeForBranch(branchIndex: number): string {
  const normalized = ((Math.trunc(branchIndex) % 12) + 12) % 12;
  return SAMPLE_TIME_BY_BRANCH[normalized] ?? '12:00';
}

export function mapTrachNhatActivityToQimenIntent(activity: WebTrachNhatActivity): WebQimenIntent {
  switch (activity) {
    case 'khai-truong':
    case 'giao-dich':
      return 'cau-tai';
    case 'ky-hop-dong':
      return 'ky-ket';
    case 'cuoi-hoi':
      return 'tinh-cam';
    case 'xuat-hanh':
      return 'xuat-hanh';
    case 'dong-tho':
    case 'nhap-trach':
    case 'tong-quat':
    default:
      return 'tong-quan';
  }
}

function buildQimenHandoffNote(
  activityLabel: string,
  slot: WebTrachNhatHourSlot,
  ceremonyNote: string,
): string {
  const trimmedNote = ceremonyNote.trim();
  if (trimmedNote) {
    return `${trimmedNote} · Giờ ${slot.branchVi} (${slot.timeRange})`;
  }
  return `${activityLabel} · Giờ ${slot.branchVi} (${slot.timeRange})`;
}

interface TrachNhatScoreBreakdownItem {
  key: string;
  labelVi: string;
  delta: number;
}

interface ExtendedTrachNhatDayResult extends WebTrachNhatDayResult {
  scoreBreakdown?: TrachNhatScoreBreakdownItem[];
  hoangDaoGodNoteVi?: string;
  earlyLateZiNoteVi?: string;
}

interface ExtendedTrachNhatPersonalSummary {
  natalYearCanChi: string;
  natalDayCanChi: string;
  dayMasterVi: string;
  dungThanElementVi: string | null;
  hyThanElementVi: string | null;
  kyThanElementsVi: string[];
  menhBranchVi: string;
  hourUnknown?: boolean;
  caveatVi?: string;
}

interface ExtendedTrachNhatReport
  extends Omit<WebTrachNhatReport, 'days' | 'topDays' | 'personalProfile'> {
  days: ExtendedTrachNhatDayResult[];
  topDays: ExtendedTrachNhatDayResult[];
  topDaysWarningVi?: string;
  personalProfile?: ExtendedTrachNhatPersonalSummary;
}

const HARD_TABOO_RE = /Sát Chủ Dương|Thọ Tử|Dương Công|Nguyệt Phá|Xung Thái Tuế|Tuế Phá/i;

function isHardTabooLabel(taboo: string): boolean {
  return HARD_TABOO_RE.test(taboo);
}

function getTabooPillClass(taboo: string): string {
  return isHardTabooLabel(taboo)
    ? 'bg-vermilion-soft text-vermilion-ink border-vermilion-border'
    : 'bg-gold-soft text-gold-ink border-gold-border';
}

interface ActivityOption {
  slug: WebTrachNhatActivity;
  label: string;
}

export const TRACH_NHAT_ACTIVITIES: readonly ActivityOption[] = [
  { slug: 'tong-quat', label: 'Tổng quát' },
  { slug: 'khai-truong', label: 'Khai trương' },
  { slug: 'ky-hop-dong', label: 'Ký hợp đồng' },
  { slug: 'cuoi-hoi', label: 'Cưới hỏi' },
  { slug: 'dong-tho', label: 'Động thổ' },
  { slug: 'nhap-trach', label: 'Nhập trạch' },
  { slug: 'xuat-hanh', label: 'Xuất hành' },
  { slug: 'giao-dich', label: 'Giao dịch' },
] as const;

export interface TrachNhatRationaleResult {
  tone: 'fit' | 'neutral' | 'caution';
  textVi: string;
}

const ACTIVITY_LABEL_BY_SLUG: Readonly<Record<WebTrachNhatActivity, string>> = {
  'tong-quat': 'việc tổng quát',
  'khai-truong': 'khai trương',
  'ky-hop-dong': 'ký hợp đồng',
  'cuoi-hoi': 'cưới hỏi',
  'dong-tho': 'động thổ',
  'nhap-trach': 'nhập trạch',
  'xuat-hanh': 'xuất hành',
  'giao-dich': 'giao dịch',
};

interface TrucActivityProfile {
  coreVi: string;
  fit: readonly WebTrachNhatActivity[];
  caution: readonly WebTrachNhatActivity[];
  fitDetailVi: string;
  cautionDetailVi: string;
}

const TRUC12_ACTIVITY_PROFILES: Readonly<Record<string, TrucActivityProfile>> = {
  kien: {
    coreVi: 'Trực Kiến chủ khởi đầu và lập nền',
    fit: ['tong-quat', 'khai-truong', 'ky-hop-dong', 'xuat-hanh', 'giao-dich'],
    caution: ['dong-tho', 'cuoi-hoi'],
    fitDetailVi: 'khí khởi sinh mạnh, thuận mở bước đầu và chốt phương hướng rõ ràng.',
    cautionDetailVi: 'khí khởi công gắt, tránh đào xới lớn hay hỷ sự (nên ưu tiên Trực Thành, Khai hoặc Định).',
  },
  tru: {
    coreVi: 'Trực Trừ chủ gỡ bỏ cũ kỹ, thanh lọc trở ngại',
    fit: ['tong-quat', 'nhap-trach', 'dong-tho', 'giao-dich'],
    caution: ['cuoi-hoi', 'khai-truong'],
    fitDetailVi: 'thuận dọn sạch nền cũ, giải tỏa vướng mắc để đón nhịp mới.',
    cautionDetailVi: 'thiên về xả bỏ hơn là đón hỷ khí hay mở mới, nên ưu tiên Trực Thành, Mãn hoặc Khai.',
  },
  man: {
    coreVi: 'Trực Mãn chủ viên mãn, đầy đủ và thu nạp',
    fit: ['tong-quat', 'khai-truong', 'ky-hop-dong', 'cuoi-hoi', 'nhap-trach', 'giao-dich'],
    caution: ['dong-tho'],
    fitDetailVi: 'vượng khí tụ tài và hỷ sự, hợp mở hàng, ký ước và đón khách.',
    cautionDetailVi: 'khí đã đầy, ít hợp việc đào xới mở nền đất mới.',
  },
  binh: {
    coreVi: 'Trực Bình chủ cân bằng, hòa nhã và ổn định',
    fit: ['tong-quat', 'ky-hop-dong', 'giao-dich', 'xuat-hanh'],
    caution: [],
    fitDetailVi: 'nhịp khí êm đều, thuận thương lượng nhẹ nhàng và giữ thế an ổn.',
    cautionDetailVi: 'mức bình hòa, hợp các bước êm ả hơn là khởi sự cần bứt phá mạnh.',
  },
  dinh: {
    coreVi: 'Trực Định chủ an định, bền chặt và lập ước',
    fit: ['tong-quat', 'ky-hop-dong', 'cuoi-hoi', 'nhap-trach', 'giao-dich', 'khai-truong'],
    caution: ['xuat-hanh', 'dong-tho'],
    fitDetailVi: 'rất hợp chốt cam kết lâu dài, cưới hỏi, ký kết và an cư.',
    cautionDetailVi: 'khí thiên về giữ yên tại chỗ hơn là di chuyển xa hoặc xới động nền đất.',
  },
  chap: {
    coreVi: 'Trực Chấp chủ nắm giữ, kiên định và dựng nền',
    fit: ['tong-quat', 'dong-tho', 'ky-hop-dong', 'cuoi-hoi'],
    caution: ['xuat-hanh', 'khai-truong', 'giao-dich'],
    fitDetailVi: 'giúp giữ vững giao ước, dựng nền móng chắc chắn.',
    cautionDetailVi: 'thiên về cố thủ hơn xoay vòng linh hoạt hay đi xa; nên cân nhắc Trực Khai/Thành nếu cần mở rộng nhanh.',
  },
  pha: {
    coreVi: 'Trực Phá (Nguyệt Phá) chủ xung phá, tháo dỡ',
    fit: [],
    caution: ['tong-quat', 'khai-truong', 'ky-hop-dong', 'cuoi-hoi', 'dong-tho', 'nhap-trach', 'xuat-hanh', 'giao-dich'],
    fitDetailVi: 'chỉ phù hợp tháo dỡ đồ cũ hoặc kết thúc việc tồn đọng.',
    cautionDetailVi: 'mang khí xung phá mạnh, đại kỵ khởi sự tốt lành — nên dời sang ngày Trực Thành, Khai hoặc Định.',
  },
  nguy: {
    coreVi: 'Trực Nguy chủ chênh vênh, dễ phát sinh biến số',
    fit: [],
    caution: ['tong-quat', 'khai-truong', 'ky-hop-dong', 'cuoi-hoi', 'dong-tho', 'nhap-trach', 'xuat-hanh', 'giao-dich'],
    fitDetailVi: 'chỉ hợp việc nhẹ đã chuẩn bị sẵn phương án dự phòng.',
    cautionDetailVi: 'khí thiếu vững, dễ gặp trắc trở ngoài dự tính; nên tránh việc đại sự hoặc dời sang ngày cát hơn.',
  },
  thanh: {
    coreVi: 'Trực Thành chủ thành tựu, kết quả viên mãn',
    fit: ['tong-quat', 'khai-truong', 'ky-hop-dong', 'cuoi-hoi', 'dong-tho', 'nhap-trach', 'xuat-hanh', 'giao-dich'],
    caution: [],
    fitDetailVi: 'là một trong các trực đại cát nhất, thuận trọn vẹn cho khởi sự, ký kết và hỷ sự.',
    cautionDetailVi: 'thuận lợi cho phần lớn đại sự.',
  },
  thu: {
    coreVi: 'Trực Thu chủ thu hoạch, thu nạp và chốt sổ',
    fit: ['tong-quat', 'giao-dich', 'ky-hop-dong', 'nhap-trach', 'cuoi-hoi'],
    caution: ['xuat-hanh', 'dong-tho', 'khai-truong'],
    fitDetailVi: 'thuận thu hồi dòng tiền, chốt thỏa thuận và nhập kho an ổn.',
    cautionDetailVi: 'khí thiên thu về hơn là mở rộng hoặc đi xa; khai trương/động thổ nên ưu tiên Trực Khai hoặc Thành.',
  },
  khai: {
    coreVi: 'Trực Khai chủ khai mở, hanh thông mọi lối',
    fit: ['tong-quat', 'khai-truong', 'ky-hop-dong', 'cuoi-hoi', 'nhap-trach', 'xuat-hanh', 'giao-dich'],
    caution: ['dong-tho'],
    fitDetailVi: 'cát khí thông thoáng, đặc biệt hợp khai trương, ký kết, xuất hành và mở việc mới.',
    cautionDetailVi: 'hợp mở khởi công nhẹ nhưng tránh đào xới quá sâu hoặc đụng chạm phần âm.',
  },
  be: {
    coreVi: 'Trực Bế chủ thu liễm, đóng kín và bảo toàn',
    fit: [],
    caution: ['tong-quat', 'khai-truong', 'ky-hop-dong', 'cuoi-hoi', 'nhap-trach', 'xuat-hanh', 'giao-dich'],
    fitDetailVi: 'chỉ hợp tu sửa nhỏ, đắp nền hoặc tổng kết nội bộ.',
    cautionDetailVi: 'khí khép kín nên kém thuận cho khai mở, giao dịch hay xuất hành; nên chọn Trực Khai, Thành hoặc Mãn.',
  },
};

function normalizeTrucKey(truc12: WebTrachNhatDayResult['truc12']): string {
  const byId = truc12.id
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
  if (TRUC12_ACTIVITY_PROFILES[byId]) return byId;
  const byName = truc12.nameVi
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
  return byName;
}

export function buildTrucActivityRationale(
  truc12: WebTrachNhatDayResult['truc12'],
  activity: WebTrachNhatActivity,
): TrachNhatRationaleResult {
  const actText = ACTIVITY_LABEL_BY_SLUG[activity];
  const key = normalizeTrucKey(truc12);
  const profile = TRUC12_ACTIVITY_PROFILES[key];

  if (truc12.isNguyetPha || key === 'pha') {
    return {
      tone: 'caution',
      textVi: `Lưu ý cho ${actText}: Trực Phá (Nguyệt Phá) mang khí xung phá, chỉ hợp tháo dỡ đồ cũ; nên tránh ${actText} và chọn ngày Trực Thành, Khai hoặc Định.`,
    };
  }
  if (!profile) {
    return {
      tone: truc12.rating === 'CAT' ? 'fit' : truc12.rating === 'HUNG' ? 'caution' : 'neutral',
      textVi: `Với ${actText}: Trực ${truc12.nameVi} ở mức ${truc12.rating === 'CAT' ? 'thuận lợi' : truc12.rating === 'HUNG' ? 'nên thận trọng' : 'bình hòa'}.`,
    };
  }
  if (profile.fit.includes(activity)) {
    return {
      tone: 'fit',
      textVi: `Hợp cho ${actText}: ${profile.coreVi} — ${profile.fitDetailVi}`,
    };
  }
  if (profile.caution.includes(activity)) {
    return {
      tone: 'caution',
      textVi: `Cân nhắc khi ${actText}: ${profile.coreVi} — ${profile.cautionDetailVi}`,
    };
  }
  return {
    tone: 'neutral',
    textVi: `Mức bình hòa cho ${actText}: ${profile.coreVi} — có thể tiến hành nếu phối hợp thêm giờ Hoàng Đạo cát lợi.`,
  };
}

const TU28_ACTIVITY_FIT_HINTS: Readonly<Record<WebTrachNhatActivity, { cat: string; hung: string }>> = {
  'tong-quat': {
    cat: 'cát khí nâng đỡ, thuận xử lý các đầu việc quan trọng trong ngày.',
    hung: 'nên giữ nhịp chắc chắn, tránh quyết định vội vàng hoặc mở việc quá lớn.',
  },
  'khai-truong': {
    cat: 'thuận đón khách, mở hàng và tạo đà lưu thông tài lộc tốt.',
    hung: 'dễ chậm nhịp mở hàng hoặc hao hụt chi phí ban đầu; nên ưu tiên ngày có sao cát.',
  },
  'ky-hop-dong': {
    cat: 'thuận sự minh bạch, dễ đạt đồng thuận và giữ chữ tín lâu dài.',
    hung: 'cần rà kỹ điều khoản, tránh ký vội khi còn điểm chưa rõ ràng.',
  },
  'cuoi-hoi': {
    cat: 'vượng hỷ khí và sự hòa thuận, đẹp cho nghi lễ trăm năm.',
    hung: 'dễ thiếu trọn vẹn hỷ khí; nên ưu tiên chọn ngày có nhị thập bát tú cát tinh.',
  },
  'dong-tho': {
    cat: 'giúp nền khí an ổn, thuận khởi công dựng nền.',
    hung: 'khí sao kém ổn định cho việc động chạm thổ địa; nên cân nhắc đổi ngày đẹp hơn.',
  },
  'nhap-trach': {
    cat: 'tăng sinh khí an cư, thuận dọn vào nhà mới êm ấm.',
    hung: 'dễ tạo cảm giác xáo trộn nếp sinh hoạt ban đầu; nên chọn ngày sao cát hoặc giờ Hoàng Đạo tốt.',
  },
  'xuat-hanh': {
    cat: 'hanh thông lộ trình, thuận gặp quý nhân và bình an trên đường.',
    hung: 'dễ phát sinh trễ lịch hoặc trở ngại nhỏ khi đi xa; nên khởi hành đúng giờ Hoàng Đạo.',
  },
  'giao-dich': {
    cat: 'thuận thương thảo, xoay vòng vốn và chốt giá rõ ràng.',
    hung: 'dễ phát sinh tranh cãi lợi ích hoặc chậm thu hồi vốn; nên cân nhắc kỹ trước khi xuống tiền.',
  },
};

export function buildTu28ActivityRationale(
  tu28: WebTrachNhatDayResult['tu28'],
  activity: WebTrachNhatActivity,
): TrachNhatRationaleResult {
  const actText = ACTIVITY_LABEL_BY_SLUG[activity];
  const hints = TU28_ACTIVITY_FIT_HINTS[activity];
  if (tu28.rating === 'CAT') {
    return {
      tone: 'fit',
      textVi: `Hợp cho ${actText}: Sao ${tu28.nameVi} thuộc phương ${tu28.quadrantVi} (sao cát) — ${hints.cat}`,
    };
  }
  if (tu28.rating === 'HUNG') {
    return {
      tone: 'caution',
      textVi: `Lưu ý khi ${actText}: Sao ${tu28.nameVi} thuộc phương ${tu28.quadrantVi} (sao cần kiêng dè) — ${hints.hung}`,
    };
  }
  return {
    tone: 'neutral',
    textVi: `Mức trung bình cho ${actText}: Sao ${tu28.nameVi} (${tu28.quadrantVi}) ở thế bình hòa — làm được khi kết hợp Trực tốt và giờ Hoàng Đạo.`,
  };
}

export function buildTrachNhatDayCopyText(params: {
  day: ExtendedTrachNhatDayResult;
  activity: WebTrachNhatActivity;
  activityLabel: string;
  location: string;
  ceremonyNote?: string;
}): string {
  const { day, activity, activityLabel, location, ceremonyNote } = params;
  const noteTrimmed = ceremonyNote?.trim() ?? '';
  const trucRat = buildTrucActivityRationale(day.truc12, activity);
  const tuRat = buildTu28ActivityRationale(day.tu28, activity);

  const lines: string[] = [
    `NGÀY ĐẸP TRẠCH NHẬT · ${activityLabel}`,
    ...(noteTrimmed ? [`Mục tiêu cụ thể: ${noteTrimmed}`] : []),
    `Địa điểm: ${location}`,
    `Dương lịch: ${formatViDisplayDate(day.date)} | Âm lịch: ${day.lunarDate.labelVi}`,
    `Can Chi: Ngày ${day.canChiDay} · Tháng ${day.canChiMonth} · Năm ${day.canChiYear} (Tiết ${day.solarTermVi})`,
    `Đánh giá: ${day.score}/100 · ${day.tierVi} · ${day.hoangDaoDay ? 'Ngày Hoàng Đạo' : 'Ngày Hắc Đạo'} (${day.hoangDaoGodNoteVi ?? day.hoangDaoGodVi})`,
    `12 Trực: Trực ${day.truc12.nameVi} (${day.truc12.hanZi}) — ${trucRat.textVi}`,
    `28 Tú: Sao ${day.tu28.fullNameVi} (${day.tu28.hanZi}) — ${tuRat.textVi}`,
    '',
    'Giờ Hoàng Đạo trong ngày:',
  ];

  for (const slot of day.hoangDaoHours) {
    const clashSuffix = slot.isPersonalClash ? ' (Lưu ý: Xung bản mệnh, ưu tiên khung giờ khác)' : '';
    lines.push(`- Giờ ${slot.branchVi} (${slot.timeRange}) · ${slot.canChiVi} · ${slot.godVi}${clashSuffix}`);
  }

  if (day.taboos.length > 0) {
    lines.push('', `Lưu ý kiêng kỵ: ${day.taboos.join(', ')}`);
  }

  return lines.join('\n');
}

export const TRACH_NHAT_RANGE_PRESETS = [7, 14, 30, 90] as const;

export const TRACH_NHAT_LOCATION_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  value: string;
}> = [
  { id: 'ha-noi', label: 'Hà Nội', value: 'Hà Nội' },
  { id: 'tp-hcm', label: 'TP.HCM', value: 'TP. Hồ Chí Minh' },
  { id: 'da-nang', label: 'Đà Nẵng', value: 'Đà Nẵng' },
] as const;

function normalizeEventLocationQuery(raw: string, fallback: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (/^(?:tp\.?\s*hcm|tphcm|hcm)$/i.test(trimmed)) {
    return 'TP. Hồ Chí Minh';
  }
  return trimmed;
}

const MAX_SPAN_DAYS = 93;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIsoUtc(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function getDefaultVietnamDateRange(): { startDate: string; endDate: string } {
  const vnNow = new Date(Date.now() + 7 * 3600_000);
  const year = Math.min(2100, Math.max(1900, vnNow.getUTCFullYear()));
  const startMs = Date.UTC(year, vnNow.getUTCMonth(), vnNow.getUTCDate());
  const maxMs = Date.UTC(2100, 11, 31);
  const endMs = Math.min(maxMs, startMs + 13 * 86_400_000);
  return {
    startDate: formatIsoUtc(startMs),
    endDate: formatIsoUtc(endMs),
  };
}

function addDaysToIso(isoDate: string, deltaDays: number): string {
  const m = ISO_DATE_RE.exec(isoDate);
  if (!m) return isoDate;
  const startMs = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const minMs = Date.UTC(1900, 0, 1);
  const maxMs = Date.UTC(2100, 11, 31);
  const targetMs = Math.min(maxMs, Math.max(minMs, startMs + deltaDays * 86_400_000));
  return formatIsoUtc(targetMs);
}

function computeSpanDays(startDate: string, endDate: string): number | null {
  const sm = ISO_DATE_RE.exec(startDate);
  const em = ISO_DATE_RE.exec(endDate);
  if (!sm || !em) return null;
  const sMs = Date.UTC(Number(sm[1]), Number(sm[2]) - 1, Number(sm[3]));
  const eMs = Date.UTC(Number(em[1]), Number(em[2]) - 1, Number(em[3]));
  return Math.round((eMs - sMs) / 86_400_000) + 1;
}

export function formatViDisplayDate(isoDate: string): string {
  const m = ISO_DATE_RE.exec(isoDate);
  if (!m) return isoDate || 'dd/mm/yyyy';
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function openNativeDatePicker(e: MouseEvent<HTMLInputElement>): void {
  const input = e.currentTarget as HTMLInputElement & { showPicker?: () => void };
  if (typeof input.showPicker === 'function') {
    try {
      input.showPicker();
    } catch {
      // Ignore browsers or test environments that block programmatic showPicker()
    }
  }
}

function tierToneClass(tier: WebTrachNhatTierVi): string {
  if (tier === 'Đại Cát' || tier === 'Thuận Lợi') return 'is-cat';
  if (tier === 'Trung Hòa') return 'is-trung';
  return 'is-hung';
}

export type TrachNhatQueryMode = 'range' | 'single';
export type TrachNhatTierFilter = 'all' | 'auspicious' | 'neutral_plus';

export function TrachNhatTab({ profile, onOpenQimenAt }: TrachNhatTabProps) {
  const [initialRange] = useState(() => getDefaultVietnamDateRange());
  const hasValidBirthDate =
    profile.hasBirthDate !== false &&
    profile.id !== 'blank' &&
    Number.isFinite(profile.year) &&
    profile.year >= 1900;
  const [queryMode, setQueryMode] = useState<TrachNhatQueryMode>('range');
  const [singleDate, setSingleDate] = useState<string>(() => initialRange.startDate);
  const [usePersonalProfile, setUsePersonalProfile] = useState<boolean>(hasValidBirthDate);
  const [tierFilter, setTierFilter] = useState<TrachNhatTierFilter>('all');
  const defaultProfileLocation =
    profile.currentLocation?.trim() || profile.birthLocation?.trim() || 'Hà Nội';
  const [activity, setActivity] = useState<WebTrachNhatActivity>('tong-quat');
  const [calendarMode, setCalendarMode] = useState<CalendarMode>(profile.calendarMode);
  const [eventLocation, setEventLocation] = useState<string>(defaultProfileLocation);
  const [appliedLocation, setAppliedLocation] = useState<string>(defaultProfileLocation);
  const [locationTouched, setLocationTouched] = useState<boolean>(false);
  const [ceremonyNote, setCeremonyNote] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(() => initialRange.startDate);
  const [endDate, setEndDate] = useState<string>(() => initialRange.endDate);
  const [queryNonce, setQueryNonce] = useState<number>(0);

  const [report, setReport] = useState<ExtendedTrachNhatReport | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);
  const [focusNonce, setFocusNonce] = useState<number>(0);
  const [copiedDigest, setCopiedDigest] = useState<boolean>(false);
  const copyTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    setCalendarMode(profile.calendarMode);
  }, [profile.calendarMode]);

  useEffect(() => {
    if (!locationTouched) {
      setEventLocation(defaultProfileLocation);
      setAppliedLocation(defaultProfileLocation);
    }
  }, [defaultProfileLocation, locationTouched]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const validateDates = useCallback((sDate: string, eDate: string): string | null => {
    const span = computeSpanDays(sDate, eDate);
    if (span === null) {
      return 'Vui lòng chọn ngày bắt đầu và ngày kết thúc hợp lệ.';
    }
    if (span < 1) {
      return 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.';
    }
    if (span > MAX_SPAN_DAYS) {
      return `Khoảng tra cứu tối đa là ${MAX_SPAN_DAYS} ngày (hiện chọn ${span} ngày).`;
    }
    return null;
  }, []);

  const effectiveStartDate = queryMode === 'single' ? singleDate : startDate;
  const effectiveEndDate = queryMode === 'single' ? singleDate : endDate;
  const currentSpanDays = queryMode === 'range' ? computeSpanDays(startDate, endDate) : 1;

  useEffect(() => {
    const validationErr = validateDates(effectiveStartDate, effectiveEndDate);
    if (validationErr) {
      setLoading(false);
      setError(validationErr);
      return;
    }

    const ctrl = new AbortController();
    setLoading(true);
    setError(null);

    const shouldAttachBirth = usePersonalProfile && hasValidBirthDate;
    const requestLocation = normalizeEventLocationQuery(appliedLocation, defaultProfileLocation);

    fetchTrachNhat(
      {
        ...(shouldAttachBirth ? { birthInput: toBirthInputPayload(profile) } : {}),
        startDate: effectiveStartDate,
        endDate: effectiveEndDate,
        activity,
        location: requestLocation,
        calendarMode,
        topN: 5,
      },
      ctrl.signal,
    )
      .then((res) => {
        if (!ctrl.signal.aborted) {
          setReport(res as ExtendedTrachNhatReport);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) {
          setError(
            err instanceof Error ? err.message : 'Không thể tính toán lịch Chọn Ngày Tốt lúc này.',
          );
          setLoading(false);
        }
      });

    return () => {
      ctrl.abort();
    };
  }, [
    profile,
    hasValidBirthDate,
    usePersonalProfile,
    activity,
    calendarMode,
    appliedLocation,
    defaultProfileLocation,
    effectiveStartDate,
    effectiveEndDate,
    queryNonce,
    validateDates,
  ]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationErr = validateDates(effectiveStartDate, effectiveEndDate);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    const nextLocation = normalizeEventLocationQuery(eventLocation, defaultProfileLocation);
    if (nextLocation !== appliedLocation) {
      setAppliedLocation(nextLocation);
    } else {
      setQueryNonce((n) => n + 1);
    }
  };

  const applyQuickSpan = (days: number) => {
    const candidateBase = queryMode === 'single' ? singleDate : startDate;
    const base = ISO_DATE_RE.test(candidateBase)
      ? candidateBase
      : getDefaultVietnamDateRange().startDate;
    setQueryMode('range');
    setStartDate(base);
    setEndDate(addDaysToIso(base, days - 1));
  };

  const handleCopyDigest = async () => {
    if (!report) return;
    const ok = await copyTextWithFallback(report.sha256);
    if (!ok || !isMountedRef.current) return;
    setCopiedDigest(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      if (isMountedRef.current) {
        setCopiedDigest(false);
      }
    }, 2200);
  };

  useEffect(() => {
    if (!selectedDayIso || focusNonce === 0) return;
    const el = document.getElementById(`vm-tn-day-${selectedDayIso}`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedDayIso, focusNonce, tierFilter]);

  const handleFocusDay = (dayIso: string) => {
    setSelectedDayIso(dayIso);
    if (report && tierFilter !== 'all') {
      const target = report.days.find((d) => d.date === dayIso);
      const isVisible =
        target &&
        (tierFilter === 'auspicious'
          ? target.tierVi === 'Đại Cát' || target.tierVi === 'Thuận Lợi'
          : tierToneClass(target.tierVi) !== 'is-hung');
      if (!isVisible) {
        setTierFilter('all');
      }
    }
    setFocusNonce((n) => n + 1);
  };

  const activeActivityLabel =
    TRACH_NHAT_ACTIVITIES.find((item) => item.slug === activity)?.label ?? 'Tổng quát';

  return (
    <section
      className="vm-workspace-column vm-tn-root min-w-0 max-w-full"
      aria-labelledby="trach-nhat-heading"
    >
      {/* Compact Editorial Header & 2-Row Filter Toolbar */}
      <section
        className="vm-expert-card min-w-0"
        style={{ paddingTop: '0.35rem', paddingBottom: '0.85rem' }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <p className="vm-kicker-label" style={{ marginBottom: '0.15rem' }}>
              TRẠCH NHẬT · HIỆP KỶ BIỆN PHƯƠNG THƯ
            </p>
            <h1 id="trach-nhat-heading" className="vm-expert-h2" style={{ margin: 0 }}>
              Chọn Ngày Tốt Theo Bản Mệnh
            </h1>
          </div>

          {report?.personalProfile && (() => {
            const pp = report.personalProfile;
            const isHourUnknown = pp.hourUnknown === true;
            const dungThan = pp.dungThanElementVi?.trim() ?? '';
            const hyThan = pp.hyThanElementVi?.trim() ?? '';
            const menhBranch = pp.menhBranchVi?.trim() ?? '';
            const showHourUnknownCaveat = isHourUnknown || !dungThan || !hyThan;

            return (
              <div
                className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-secondary"
                aria-label="Thông số bản mệnh đang đối chiếu"
                data-testid="trach-nhat-profile-summary"
              >
                <span>
                  Tuổi <strong className="font-semibold text-ink">{pp.natalYearCanChi}</strong>
                </span>
                <span aria-hidden="true" className="text-ink-muted">·</span>
                <span>
                  Nhật trụ <strong className="font-semibold text-ink">{pp.natalDayCanChi}</strong>
                </span>
                {!isHourUnknown && dungThan && (
                  <>
                    <span aria-hidden="true" className="text-ink-muted">·</span>
                    <span>
                      Dụng Thần <strong className="font-semibold text-ink">{dungThan}</strong>
                    </span>
                  </>
                )}
                {!isHourUnknown && hyThan && (
                  <>
                    <span aria-hidden="true" className="text-ink-muted">·</span>
                    <span>
                      Hỷ Thần <strong className="font-semibold text-ink">{hyThan}</strong>
                    </span>
                  </>
                )}
                {!isHourUnknown && menhBranch && (
                  <>
                    <span aria-hidden="true" className="text-ink-muted">·</span>
                    <span>
                      Cung Mệnh <strong className="font-semibold text-ink">{menhBranch}</strong>
                    </span>
                  </>
                )}
                {showHourUnknownCaveat && (
                  <span
                    className="inline-flex items-center rounded-full border border-gold-border bg-gold-soft px-2.5 py-0.5 text-[12px] font-medium text-gold-ink"
                    data-testid="trach-nhat-hour-unknown-caveat"
                  >
                    {pp.caveatVi?.trim() ||
                      'Chưa rõ giờ sinh: chấm theo năm/ngày sinh & tránh Xung Tuổi'}
                  </span>
                )}
              </div>
            );
          })()}
        </div>

        <form
          className="vm-tn-form"
          onSubmit={handleSubmit}
          style={{ gap: '0.6rem', marginTop: '0.65rem' }}
        >
          <div
            className="flex flex-col gap-2 rounded-xl border border-hairline bg-surface p-2.5 sm:p-3 min-w-0 max-w-full"
            data-testid="trach-nhat-toolbar"
          >
            {/* Row 1: Wrapping Activity Segmented Bar + Compact Range Presets */}
            <div
              className="flex flex-col gap-2 min-w-0"
              data-testid="trach-nhat-toolbar-row-1"
            >
              <div
                className="flex flex-wrap items-center gap-1.5 max-w-full min-w-0 rounded-lg border border-hairline bg-canvas p-1.5"
                role="group"
                aria-label="Chọn mục đích sự việc"
                data-testid="trach-nhat-activity-bar"
              >
                <Compass
                  size={15}
                  aria-hidden="true"
                  className="ml-1.5 mr-0.5 shrink-0 text-ink-muted"
                />
                {TRACH_NHAT_ACTIVITIES.map((opt) => {
                  const isActive = activity === opt.slug;
                  return (
                    <button
                      key={opt.slug}
                      type="button"
                      aria-pressed={isActive}
                      className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-semibold border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-vermilion-soft text-vermilion-ink border-vermilion-border'
                          : 'bg-transparent text-ink-secondary border-transparent hover:bg-recessed hover:text-ink'
                      }`}
                      onClick={() => setActivity(opt.slug)}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div
                className="flex flex-wrap items-center gap-1 max-w-full self-start rounded-lg border border-hairline bg-canvas p-1"
                role="group"
                aria-label="Chọn nhanh khoảng ngày"
                data-testid="trach-nhat-range-presets"
              >
                <button
                  type="button"
                  aria-pressed={queryMode === 'single'}
                  className={`min-h-[44px] min-w-[44px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-semibold tabular-nums border transition-colors cursor-pointer ${
                    queryMode === 'single'
                      ? 'bg-gold-soft text-gold-ink border-gold-border'
                      : 'bg-transparent text-ink-secondary border-transparent hover:bg-recessed hover:text-ink'
                  }`}
                  onClick={() => setQueryMode('single')}
                  data-testid="trach-nhat-mode-single"
                >
                  1 ngày
                </button>
                {TRACH_NHAT_RANGE_PRESETS.map((days) => {
                  const isActive = queryMode === 'range' && currentSpanDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      aria-pressed={isActive}
                      className={`min-h-[44px] min-w-[44px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-semibold tabular-nums border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-gold-soft text-gold-ink border-gold-border'
                          : 'bg-transparent text-ink-secondary border-transparent hover:bg-recessed hover:text-ink'
                      }`}
                      onClick={() => applyQuickSpan(days)}
                      data-testid={`trach-nhat-preset-${days}`}
                    >
                      {days} ngày
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 2: Vietnamese dd/mm/yyyy Date Range Controls + Inline Personal Toggle + Submit */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline min-w-0"
              data-testid="trach-nhat-toolbar-row-2"
            >
              {queryMode === 'single' ? (
                <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                  <label
                    htmlFor="vm-trach-nhat-single"
                    className="relative inline-flex items-center gap-2 min-h-[44px] min-w-0 rounded-lg border border-hairline bg-canvas px-3 py-1.5 cursor-pointer focus-within:border-hairline-strong focus-within:ring-2 focus-within:ring-gold-border hover:border-hairline-strong transition-colors"
                  >
                    <Calendar size={14} aria-hidden="true" className="shrink-0 text-ink-muted" />
                    <span className="flex flex-col leading-tight min-w-0">
                      <span className="text-[13px] font-medium text-ink-muted">Ngày đánh giá</span>
                      <span
                        className="font-mono text-[13px] font-semibold tabular-nums text-ink"
                        data-testid="trach-nhat-single-display"
                      >
                        {formatViDisplayDate(singleDate)}
                      </span>
                    </span>
                    <input
                      id="vm-trach-nhat-single"
                      type="date"
                      min="1900-01-01"
                      max="2100-12-31"
                      value={singleDate}
                      onChange={(e) => setSingleDate(e.target.value)}
                      onClick={openNativeDatePicker}
                      required
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>

                  <div className="inline-flex items-center gap-1" role="group" aria-label="Chọn nhanh ngày">
                    <button
                      type="button"
                      className="min-h-[44px] min-w-[44px] rounded-lg border border-hairline bg-canvas px-2.5 text-[13px] font-semibold text-ink-secondary hover:bg-recessed hover:text-ink transition-colors cursor-pointer"
                      onClick={() => setSingleDate(getDefaultVietnamDateRange().startDate)}
                    >
                      Hôm nay
                    </button>
                    <button
                      type="button"
                      className="min-h-[44px] min-w-[44px] rounded-lg border border-hairline bg-canvas px-2.5 text-[13px] font-semibold text-ink-secondary hover:bg-recessed hover:text-ink transition-colors cursor-pointer"
                      onClick={() => setSingleDate(addDaysToIso(getDefaultVietnamDateRange().startDate, 1))}
                    >
                      Ngày mai
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
                  <div className="grid grid-cols-2 sm:inline-flex sm:items-stretch gap-2 w-full sm:w-auto min-w-0">
                    <label
                      htmlFor="vm-trach-nhat-start"
                      className="relative flex items-center gap-2 min-h-[44px] min-w-0 rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 cursor-pointer focus-within:border-hairline-strong focus-within:ring-2 focus-within:ring-gold-border hover:border-hairline-strong transition-colors"
                    >
                      <Calendar
                        size={14}
                        aria-hidden="true"
                        className="hidden sm:inline-block shrink-0 text-ink-muted"
                      />
                      <span className="flex flex-col leading-tight min-w-0">
                        <span className="text-[13px] font-medium text-ink-muted">Từ ngày</span>
                        <span
                          className="font-mono text-[13px] font-semibold tabular-nums text-ink truncate"
                          data-testid="trach-nhat-start-display"
                        >
                          {formatViDisplayDate(startDate)}
                        </span>
                      </span>
                      <input
                        id="vm-trach-nhat-start"
                        type="date"
                        min="1900-01-01"
                        max="2100-12-31"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        onClick={openNativeDatePicker}
                        required
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>

                    <span
                      aria-hidden="true"
                      className="hidden sm:inline self-center text-ink-muted text-sm select-none"
                    >
                      →
                    </span>

                    <label
                      htmlFor="vm-trach-nhat-end"
                      className="relative flex items-center gap-2 min-h-[44px] min-w-0 rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 cursor-pointer focus-within:border-hairline-strong focus-within:ring-2 focus-within:ring-gold-border hover:border-hairline-strong transition-colors"
                    >
                      <Calendar
                        size={14}
                        aria-hidden="true"
                        className="hidden sm:inline-block shrink-0 text-ink-muted"
                      />
                      <span className="flex flex-col leading-tight min-w-0">
                        <span className="text-[13px] font-medium text-ink-muted">Đến ngày</span>
                        <span
                          className="font-mono text-[13px] font-semibold tabular-nums text-ink truncate"
                          data-testid="trach-nhat-end-display"
                        >
                          {formatViDisplayDate(endDate)}
                        </span>
                      </span>
                      <input
                        id="vm-trach-nhat-end"
                        type="date"
                        min="1900-01-01"
                        max="2100-12-31"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        onClick={openNativeDatePicker}
                        required
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>

                    {currentSpanDays !== null &&
                      currentSpanDays >= 1 &&
                      currentSpanDays <= MAX_SPAN_DAYS && (
                        <span
                          className="col-span-2 sm:col-span-1 inline-flex items-center justify-center rounded-lg border border-dashed border-hairline bg-recessed px-3 py-1.5 text-[13px] font-mono font-medium tabular-nums text-ink-secondary whitespace-nowrap shrink-0"
                          data-testid="trach-nhat-span-summary"
                        >
                          {currentSpanDays} ngày
                        </span>
                      )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between md:justify-end gap-2 w-full md:w-auto min-w-0">
                <div
                  className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-hairline bg-canvas p-1 shrink-0"
                  role="group"
                  aria-label="Hệ lịch Trạch Nhật"
                  data-testid="trach-nhat-calendar-mode"
                >
                  <button
                    type="button"
                    aria-pressed={calendarMode === 'VN_HISTORICAL'}
                    className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-semibold border transition-colors cursor-pointer ${
                      calendarMode === 'VN_HISTORICAL'
                        ? 'bg-gold-soft text-gold-ink border-gold-border'
                        : 'bg-transparent text-ink-secondary border-transparent hover:bg-recessed hover:text-ink'
                    }`}
                    onClick={() => setCalendarMode('VN_HISTORICAL')}
                    data-testid="trach-nhat-cal-historical"
                  >
                    VN Lịch sử
                  </button>
                  <button
                    type="button"
                    aria-pressed={calendarMode === 'VN_UTC7'}
                    className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-semibold border transition-colors cursor-pointer ${
                      calendarMode === 'VN_UTC7'
                        ? 'bg-gold-soft text-gold-ink border-gold-border'
                        : 'bg-transparent text-ink-secondary border-transparent hover:bg-recessed hover:text-ink'
                    }`}
                    onClick={() => setCalendarMode('VN_UTC7')}
                    data-testid="trach-nhat-cal-utc7"
                  >
                    Chuẩn +7
                  </button>
                </div>

                <label
                  className={`inline-flex items-center gap-2 min-h-[44px] rounded-lg px-2 py-1 text-[13px] text-ink-secondary ${
                    hasValidBirthDate ? 'cursor-pointer hover:text-ink' : 'cursor-not-allowed opacity-75'
                  }`}
                  title={
                    hasValidBirthDate
                      ? 'Đối chiếu Dụng/Hỷ/Kỵ Thần & xung khắc theo lá số cá nhân'
                      : 'Nhập ngày sinh để bật chế độ đối chiếu theo bản mệnh'
                  }
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 shrink-0 accent-[var(--vermilion-anchor)]"
                    checked={usePersonalProfile && hasValidBirthDate}
                    disabled={!hasValidBirthDate}
                    onChange={(e) => setUsePersonalProfile(e.target.checked)}
                    data-testid="trach-nhat-personal-toggle"
                  />
                  <span>{hasValidBirthDate ? 'Đối chiếu bản mệnh' : 'Chế độ tổng quát'}</span>
                </label>

                <button
                  type="submit"
                  className="vm-btn vm-btn-primary vm-tn-submit-btn w-full md:w-auto"
                  disabled={loading}
                >
                  {loading ? (
                    <RefreshCw size={15} aria-hidden="true" />
                  ) : (
                    <CalendarCheck size={15} aria-hidden="true" />
                  )}
                  <span>
                    {loading
                      ? 'Đang tính...'
                      : queryMode === 'single'
                        ? 'Đánh Giá Ngày'
                        : 'Xem Ngày Tốt'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Event Venue & Ceremony Note Sub-Bar (outside strict 2-row toolbar) */}
          <div className="flex flex-col gap-2 pt-2 border-t border-hairline min-w-0">
            <div
              className="flex flex-wrap items-center gap-2 min-w-0"
              data-testid="trach-nhat-location-row"
            >
              <label
                htmlFor="vm-trach-nhat-location"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-secondary whitespace-nowrap shrink-0"
              >
                <MapPin size={14} aria-hidden="true" className="shrink-0 text-ink-muted" />
                <span>Địa điểm diễn ra sự kiện</span>
              </label>
              <input
                id="vm-trach-nhat-location"
                data-testid="trach-nhat-location-input"
                type="text"
                maxLength={120}
                value={eventLocation}
                placeholder="VD: Hà Nội, TP. Hồ Chí Minh, Đà Nẵng..."
                onChange={(e) => {
                  setLocationTouched(true);
                  setEventLocation(e.target.value);
                }}
                onBlur={() => {
                  const nextLocation = normalizeEventLocationQuery(
                    eventLocation,
                    defaultProfileLocation,
                  );
                  if (nextLocation !== appliedLocation) {
                    setAppliedLocation(nextLocation);
                  }
                }}
                className="min-h-[44px] flex-1 min-w-[160px] max-w-full sm:max-w-[260px] rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-[13.5px] text-ink focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold-border"
              />
              <div
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Chọn nhanh địa điểm sự kiện"
                data-testid="trach-nhat-location-presets"
              >
                {TRACH_NHAT_LOCATION_PRESETS.map((preset) => {
                  const normCurrent = normalizeEventLocationQuery(
                    eventLocation,
                    defaultProfileLocation,
                  ).toLowerCase();
                  const isActive = normCurrent === preset.value.toLowerCase();
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`trach-nhat-loc-preset-${preset.id}`}
                      aria-pressed={isActive}
                      onClick={() => {
                        setLocationTouched(true);
                        setEventLocation(preset.value);
                        setAppliedLocation(preset.value);
                      }}
                      className={`min-h-[44px] min-w-[44px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[13px] font-semibold border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-gold-soft text-gold-ink border-gold-border'
                          : 'bg-canvas text-ink-secondary border-hairline hover:bg-recessed hover:text-ink'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="flex flex-wrap items-center gap-2 pt-2 border-t border-hairline min-w-0"
              data-testid="trach-nhat-ceremony-note-row"
            >
              <label
                htmlFor="vm-trach-nhat-ceremony-note"
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-secondary whitespace-nowrap shrink-0"
              >
                <FileText size={14} aria-hidden="true" className="shrink-0 text-ink-muted" />
                <span>Ghi chú mục tiêu cụ thể</span>
              </label>
              <input
                id="vm-trach-nhat-ceremony-note"
                data-testid="trach-nhat-ceremony-note-input"
                type="text"
                maxLength={160}
                value={ceremonyNote}
                placeholder="VD: Ký hợp đồng thuê mặt bằng, Ra mắt sản phẩm..."
                onChange={(e) => setCeremonyNote(e.target.value)}
                className="min-h-[44px] flex-1 min-w-[180px] max-w-full rounded-lg border border-hairline bg-canvas px-3 py-1.5 text-[13.5px] text-ink focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold-border"
              />
            </div>
          </div>
        </form>

        {error && (
          <div className="vm-callout vm-callout-vermilion" role="alert" style={{ marginTop: '0.65rem' }}>
            {error}
          </div>
        )}
      </section>

      {/* Loading Skeleton */}
      {loading && !report && (
        <section className="vm-expert-card" aria-live="polite">
          <p className="vm-kicker-label">ĐANG LẬP BẢNG TRẠCH NHẬT</p>
          <p className="vm-reading-prose" style={{ fontSize: '0.95rem' }}>
            Đang tính 12 Trực, 28 Tú, giờ Hoàng Đạo và đối chiếu xung khắc bản mệnh cho việc{' '}
            <strong>{activeActivityLabel}</strong>...
          </p>
        </section>
      )}

      {/* Top Auspicious Days — Surfaced Directly Below the 2-Row Toolbar (Above the Fold) */}
      {report && Array.isArray(report.topDays) && report.topDays.length > 0 && report.days.length > 1 && (
        <section
          className={`vm-expert-card min-w-0 transition-opacity ${loading ? 'opacity-65' : 'opacity-100'}`}
          style={{ paddingTop: '0.85rem', paddingBottom: '1rem' }}
          aria-labelledby="trach-nhat-top-heading"
          aria-busy={loading}
          data-testid="trach-nhat-top-section"
        >
          <div className="vm-tn-section-head" style={{ marginBottom: '0.65rem' }}>
            <div>
              <p className="vm-kicker-label" style={{ marginBottom: '0.15rem' }}>
                ĐỀ XUẤT ƯU TIÊN · {activeActivityLabel.toUpperCase()}
              </p>
              <h3 id="trach-nhat-top-heading" className="vm-expert-h3" style={{ margin: 0 }}>
                Top {report.topDays.length} Ngày Cát Lợi Nhất ({report.totalDaysEvaluated} ngày đã chấm)
              </h3>
            </div>
            <span className="text-[13px] text-ink-secondary">
              {report.location} · {formatCalendarModeVi(report.calendarMode)}
            </span>
          </div>

          {report.topDaysWarningVi && (
            <div
              role="status"
              data-testid="trach-nhat-top-warning"
              className="mb-2.5 flex items-start gap-2 rounded-lg border border-vermilion-border bg-vermilion-soft px-3 py-2 text-[13px] text-vermilion-ink"
            >
              <AlertTriangle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
              <span>{report.topDaysWarningVi}</span>
            </div>
          )}

          {(() => {
            const renderTopCard = (day: ExtendedTrachNhatDayResult, idx: number) => {
              const isSelected = selectedDayIso === day.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  aria-pressed={isSelected}
                  className={`vm-tn-top-card min-w-0 ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handleFocusDay(day.date)}
                  data-testid={`trach-nhat-top-card-${day.date}`}
                >
                  <div className="vm-tn-top-card-head flex-wrap min-w-0">
                    <span className="vm-tn-rank text-[13px] tabular-nums" style={{ fontSize: '13px' }}>
                      #{idx + 1}
                    </span>
                    <span
                      className={`vm-tn-tier-badge max-w-full text-[13px] tabular-nums ${tierToneClass(day.tierVi)}`}
                      style={{ fontSize: '13px' }}
                    >
                      {day.score}/100 · {day.tierVi}
                    </span>
                  </div>
                  <strong className="vm-tn-top-date font-mono tabular-nums">
                    {formatViDisplayDate(day.date)}
                  </strong>
                  <span className="vm-tn-top-sub">
                    {day.lunarDate.labelVi} · Ngày {day.canChiDay}
                  </span>
                  <span className="vm-tn-top-tags text-[13px]" style={{ fontSize: '13px' }}>
                    Trực {day.truc12.nameVi} · Sao {day.tu28.nameVi} ·{' '}
                    {day.hoangDaoDay ? 'Hoàng Đạo' : 'Hắc Đạo'}
                  </span>
                  {day.taboos.length > 0 && (
                    <span
                      className="flex flex-wrap gap-1 mt-1"
                      data-testid={`trach-nhat-top-taboos-${day.date}`}
                    >
                      {day.taboos.map((taboo) => (
                        <span
                          key={`${day.date}-top-taboo-${taboo}`}
                          data-severity={isHardTabooLabel(taboo) ? 'danger' : 'warning'}
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[12px] font-semibold ${getTabooPillClass(taboo)}`}
                        >
                          {taboo}
                        </span>
                      ))}
                    </span>
                  )}
                </button>
              );
            };

            const count = report.topDays.length;
            if (count === 5) {
              const primaryDays = report.topDays.slice(0, 3);
              const runnerUpDays = report.topDays.slice(3);
              return (
                <div className="flex flex-col gap-2.5 min-w-0" data-testid="trach-nhat-top-grid">
                  <div
                    className="grid grid-cols-1 md:grid-cols-3 gap-2.5 min-w-0"
                    data-testid="trach-nhat-top-primary-row"
                  >
                    {primaryDays.map((day, idx) => renderTopCard(day, idx))}
                  </div>
                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0"
                    data-testid="trach-nhat-top-runnerup-row"
                  >
                    {runnerUpDays.map((day, idx) => renderTopCard(day, idx + 3))}
                  </div>
                </div>
              );
            }

            const balancedGridClass =
              count === 3 || count >= 6
                ? 'grid grid-cols-1 md:grid-cols-3 gap-2.5 min-w-0'
                : count === 2 || count === 4
                  ? 'grid grid-cols-1 sm:grid-cols-2 gap-2.5 min-w-0'
                  : 'grid grid-cols-1 gap-2.5 min-w-0';

            return (
              <div className={balancedGridClass} data-testid="trach-nhat-top-grid">
                {report.topDays.map((day, idx) => renderTopCard(day, idx))}
              </div>
            );
          })()}
        </section>
      )}

      {/* Detailed Day-by-Day Cards */}
      {report && Array.isArray(report.days) && report.days.length > 0 && (() => {
        const auspiciousDays = report.days.filter(
          (d) => d.tierVi === 'Đại Cát' || d.tierVi === 'Thuận Lợi',
        );
        const neutralPlusDays = report.days.filter((d) => tierToneClass(d.tierVi) !== 'is-hung');
        const filteredDays =
          tierFilter === 'auspicious'
            ? auspiciousDays
            : tierFilter === 'neutral_plus'
              ? neutralPlusDays
              : report.days;

        return (
        <section
          className="vm-expert-card min-w-0"
          aria-labelledby="trach-nhat-days-heading"
          aria-busy={loading}
        >
          <div className="vm-tn-section-head">
            <div>
              <p className="vm-kicker-label">BẢNG CHẤM ĐIỂM CHI TIẾT</p>
              <h3 id="trach-nhat-days-heading" className="vm-expert-h3" style={{ margin: 0 }}>
                Chi Tiết 12 Trực, 28 Tú &amp; 6 Giờ Hoàng Đạo Từng Ngày
              </h3>
            </div>
            {report.days.length > 1 && (
              <div
                className="flex flex-wrap items-center gap-1 max-w-full rounded-lg border border-hairline bg-canvas p-1"
                role="group"
                aria-label="Lọc theo mức độ ngày"
              >
                <button
                  type="button"
                  aria-pressed={tierFilter === 'all'}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-semibold border transition-colors cursor-pointer ${
                    tierFilter === 'all'
                      ? 'bg-vermilion-soft text-vermilion-ink border-vermilion-border'
                      : 'bg-transparent text-ink-secondary border-transparent hover:bg-recessed hover:text-ink'
                  }`}
                  onClick={() => setTierFilter('all')}
                >
                  Tất cả ({report.days.length})
                </button>
                <button
                  type="button"
                  aria-pressed={tierFilter === 'auspicious'}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-semibold border transition-colors cursor-pointer ${
                    tierFilter === 'auspicious'
                      ? 'bg-vermilion-soft text-vermilion-ink border-vermilion-border'
                      : 'bg-transparent text-ink-secondary border-transparent hover:bg-recessed hover:text-ink'
                  }`}
                  onClick={() => setTierFilter('auspicious')}
                  data-testid="trach-nhat-filter-auspicious"
                >
                  Chỉ ngày đẹp ({auspiciousDays.length})
                </button>
                <button
                  type="button"
                  aria-pressed={tierFilter === 'neutral_plus'}
                  className={`min-h-[44px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[13px] font-semibold border transition-colors cursor-pointer ${
                    tierFilter === 'neutral_plus'
                      ? 'bg-vermilion-soft text-vermilion-ink border-vermilion-border'
                      : 'bg-transparent text-ink-secondary border-transparent hover:bg-recessed hover:text-ink'
                  }`}
                  onClick={() => setTierFilter('neutral_plus')}
                >
                  Trung Hòa trở lên ({neutralPlusDays.length})
                </button>
              </div>
            )}
          </div>

          {filteredDays.length === 0 ? (
            <div className="vm-callout" style={{ marginTop: '0.85rem' }}>
              <p style={{ margin: 0 }}>
                Không có ngày nào đạt mức lọc này trong khoảng đã chọn.{' '}
                <button
                  type="button"
                  className="vm-btn vm-btn-sm vm-tn-range-btn"
                  onClick={() => setTierFilter('all')}
                  style={{ marginLeft: '0.5rem' }}
                >
                  Xem tất cả ngày
                </button>
              </p>
            </div>
          ) : (
            <div
              className={`vm-tn-days-list transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}
              aria-busy={loading}
              data-testid="trach-nhat-days-list"
            >
              {filteredDays.map((day) => (
                <TrachNhatDayCard
                  key={day.date}
                  day={day}
                  highlighted={selectedDayIso === day.date}
                  activity={activity}
                  activityLabel={activeActivityLabel}
                  location={report.location}
                  ceremonyNote={ceremonyNote}
                  onOpenQimenAt={onOpenQimenAt}
                />
              ))}
            </div>
          )}

          <div className="vm-tn-audit-bar">
            <div className="vm-tn-audit-info flex-wrap min-w-0">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                Mã kiểm chứng tất định:{' '}
                <code
                  className="vm-tn-digest-code"
                  data-testid="trach-nhat-digest"
                  title={report.sha256}
                >
                  {report.sha256.slice(0, 16)}…
                </code>
              </span>
            </div>
            <button
              type="button"
              className="vm-btn vm-btn-sm vm-tn-copy-btn"
              onClick={() => void handleCopyDigest()}
            >
              {copiedDigest ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copiedDigest ? 'Đã sao chép mã' : 'Sao chép mã kiểm chứng'}</span>
            </button>
          </div>
        </section>
        );
      })()}
    </section>
  );
}

function TrachNhatDayCard({
  day,
  highlighted,
  activity,
  activityLabel,
  location,
  ceremonyNote,
  onOpenQimenAt,
}: {
  day: ExtendedTrachNhatDayResult;
  highlighted: boolean;
  activity: WebTrachNhatActivity;
  activityLabel: string;
  location: string;
  ceremonyNote: string;
  onOpenQimenAt?: (preset: TrachNhatQimenHandoffPreset) => void;
}) {
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [copiedDay, setCopiedDay] = useState(false);
  const dayCopyTimerRef = useRef<number | null>(null);
  const dayMountedRef = useRef(true);
  const breakdownItems = day.scoreBreakdown ?? [];
  const breakdownListId = `vm-tn-breakdown-${day.date}`;

  useEffect(() => {
    dayMountedRef.current = true;
    return () => {
      dayMountedRef.current = false;
      if (dayCopyTimerRef.current !== null) {
        window.clearTimeout(dayCopyTimerRef.current);
        dayCopyTimerRef.current = null;
      }
    };
  }, []);

  const trucRationale = buildTrucActivityRationale(day.truc12, activity);
  const tuRationale = buildTu28ActivityRationale(day.tu28, activity);

  const handleCopyDay = async () => {
    const payload = buildTrachNhatDayCopyText({
      day,
      activity,
      activityLabel,
      location,
      ceremonyNote,
    });
    const ok = await copyTextWithFallback(payload);
    if (!ok || !dayMountedRef.current) return;
    setCopiedDay(true);
    if (dayCopyTimerRef.current !== null) {
      window.clearTimeout(dayCopyTimerRef.current);
    }
    dayCopyTimerRef.current = window.setTimeout(() => {
      dayCopyTimerRef.current = null;
      if (dayMountedRef.current) {
        setCopiedDay(false);
      }
    }, 2200);
  };

  return (
    <article
      id={`vm-tn-day-${day.date}`}
      className={`vm-tn-day-card ${highlighted ? 'is-highlighted' : ''}`}
      data-testid={`trach-nhat-day-${day.date}`}
    >
      <div className="vm-tn-day-head">
        <div className="vm-tn-day-title-col min-w-0">
          <div className="vm-tn-day-dates">
            <strong className="vm-tn-solar-date font-mono tabular-nums">{formatViDisplayDate(day.date)}</strong>
            <span className="vm-tn-lunar-date">{day.lunarDate.labelVi}</span>
          </div>
          <div className="vm-tn-day-canchi">
            Ngày <strong>{day.canChiDay}</strong> · Tháng {day.canChiMonth} · Năm {day.canChiYear} · Tiết{' '}
            <strong>{day.solarTermVi}</strong>
          </div>
        </div>

        <div className="vm-tn-score-col flex-wrap min-w-0">
          <span
            className={`vm-tn-tier-badge max-w-full text-[13px] tabular-nums ${tierToneClass(day.tierVi)}`}
            style={{ fontSize: '13px' }}
          >
            {day.score}/100 · {day.tierVi}
          </span>
          <span
            className={`vm-tn-hd-pill max-w-full text-[13px] ${day.hoangDaoDay ? 'is-cat' : 'is-hung'}`}
            style={{ fontSize: '13px' }}
          >
            {day.hoangDaoDay ? 'Ngày Hoàng Đạo' : 'Ngày Hắc Đạo'} ({day.hoangDaoGodNoteVi ?? day.hoangDaoGodVi})
          </span>
        </div>

        {day.taboos.length > 0 && (
          <div
            className="flex w-full flex-wrap items-center gap-1.5"
            data-testid={`trach-nhat-day-taboos-${day.date}`}
          >
            {day.taboos.map((taboo) => (
              <span
                key={`${day.date}-day-taboo-${taboo}`}
                data-severity={isHardTabooLabel(taboo) ? 'danger' : 'warning'}
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-semibold ${getTabooPillClass(taboo)}`}
              >
                {taboo}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 12 Trực & 28 Tú Summary */}
      <div className="vm-tn-pillars-grid">
        <div className="vm-tn-pillar-box">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="vm-tn-pillar-kicker text-[13px]" style={{ fontSize: '13px' }}>
              12 Trực (Kiến Trừ)
            </span>
            <TermHelpPopover term="12 Trực (Kiến Trừ)">
              Chu kỳ 12 trạng thái luân phiên mỗi ngày (Kiến, Trừ, Mãn, Bình, Định, Chấp, Phá, Nguy, Thành, Thu, Khai, Bế). Ví dụ trực Khai, Thành hợp khởi sự; Phá, Nguy nên tránh việc lớn.
            </TermHelpPopover>
          </div>
          <strong className="vm-tn-pillar-val">
            Trực {day.truc12.nameVi} ({day.truc12.hanZi})
            {day.truc12.isNguyetPha ? ' · Nguyệt Phá' : ''}
          </strong>
          <p className="vm-tn-pillar-desc">{day.truc12.summaryVi}</p>
          <p
            className={`m-0 mt-1.5 text-[12.5px] leading-relaxed ${
              trucRationale.tone === 'fit'
                ? 'text-jade'
                : trucRationale.tone === 'caution'
                  ? 'text-vermilion-ink'
                  : 'text-ink-secondary'
            }`}
            data-testid={`trach-nhat-truc-rationale-${day.date}`}
          >
            {trucRationale.textVi}
          </p>
        </div>

        <div className="vm-tn-pillar-box">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="vm-tn-pillar-kicker text-[13px]" style={{ fontSize: '13px' }}>
              28 Tú (Nhị Thập Bát Tú)
            </span>
            <TermHelpPopover term="28 Tú (Nhị Thập Bát Tú)">
              28 chòm sao cổ luân phiên trực ngày, giúp lọc ngày thuận cho cưới hỏi, ký kết hay nên giữ ổn định.
            </TermHelpPopover>
          </div>
          <strong className="vm-tn-pillar-val">
            Sao {day.tu28.fullNameVi} ({day.tu28.hanZi})
          </strong>
          <p className="vm-tn-pillar-desc">
            {day.tu28.quadrantVi} · {day.tu28.summaryVi}
          </p>
          <p
            className={`m-0 mt-1.5 text-[12.5px] leading-relaxed ${
              tuRationale.tone === 'fit'
                ? 'text-jade'
                : tuRationale.tone === 'caution'
                  ? 'text-vermilion-ink'
                  : 'text-ink-secondary'
            }`}
            data-testid={`trach-nhat-tu-rationale-${day.date}`}
          >
            {tuRationale.textVi}
          </p>
        </div>
      </div>

      {/* 6 Hoàng Đạo Hours */}
      <div className="vm-tn-hours-block">
        <div className="vm-tn-hours-label flex-wrap min-w-0">
          <Clock size={14} aria-hidden="true" />
          <span>6 Giờ Hoàng Đạo trong ngày</span>
          <TermHelpPopover term="6 Giờ Hoàng Đạo trong ngày">
            Các khung giờ cát lợi nhất trong ngày. Nếu có nhãn &ldquo;Xung bản mệnh&rdquo;, bạn nên ưu tiên chọn khung giờ Hoàng Đạo khác để an tâm hơn.
          </TermHelpPopover>
        </div>
        <div className="vm-tn-hours-grid">
          {day.hoangDaoHours.map((slot) => (
            <div
              key={`${day.date}-${slot.branchIndex}`}
              className={`vm-tn-hour-chip ${slot.isPersonalClash ? 'is-clash' : ''}`}
            >
              <div className="vm-tn-hour-top flex-wrap min-w-0">
                <strong>Giờ {slot.branchVi}</strong>
                <span className="tabular-nums">{slot.timeRange}</span>
              </div>
              <div className="vm-tn-hour-sub text-[13px]" style={{ fontSize: '13px' }}>
                <span>
                  {slot.canChiVi} · {slot.godVi}
                </span>
                {slot.isPersonalClash && <span className="vm-tn-clash-tag">Xung bản mệnh</span>}
              </div>
              {onOpenQimenAt && (
                <button
                  type="button"
                  data-testid={`trach-nhat-open-qimen-${day.date}-${slot.branchIndex}`}
                  aria-label={`Mở Kỳ Môn giờ ${slot.branchVi} (${slot.timeRange}) ngày ${formatViDisplayDate(day.date)}`}
                  onClick={() =>
                    onOpenQimenAt({
                      date: day.date,
                      time: resolveSampleTimeForBranch(slot.branchIndex),
                      location,
                      intent: mapTrachNhatActivityToQimenIntent(activity),
                      note: buildQimenHandoffNote(activityLabel, slot, ceremonyNote),
                    })
                  }
                  className="mt-1.5 inline-flex w-full items-center justify-center gap-1.5 min-h-[44px] rounded-lg border border-gold-border bg-gold-soft/50 px-2.5 py-1.5 text-[12px] font-semibold text-gold-ink hover:bg-gold-soft transition-colors cursor-pointer"
                >
                  <Compass size={13} aria-hidden="true" className="shrink-0" />
                  <span>Mở Kỳ Môn giờ này</span>
                </button>
              )}
            </div>
          ))}
        </div>
        {day.earlyLateZiNoteVi && (
          <p
            className="m-0 text-[12px] text-ink-secondary leading-relaxed"
            data-testid={`trach-nhat-zi-note-${day.date}`}
          >
            {day.earlyLateZiNoteVi}
          </p>
        )}
      </div>

      {/* Auspicious & Clash Reasons */}
      {(day.auspiciousReasons.length > 0 || day.clashReasons.length > 0) && (
        <div className="vm-tn-reasons-grid">
          {day.auspiciousReasons.length > 0 && (
            <div className="vm-tn-reason-col is-cat">
              <div className="vm-tn-reason-head flex-wrap">
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>Điểm cát lợi ({day.auspiciousReasons.length})</span>
              </div>
              <ul className="vm-tn-reason-list">
                {day.auspiciousReasons.map((reason, i) => (
                  <li key={`${day.date}-cat-${i}`}>{reason}</li>
                ))}
              </ul>
            </div>
          )}

          {day.clashReasons.length > 0 && (
            <div className="vm-tn-reason-col is-hung">
              <div className="vm-tn-reason-head flex-wrap">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>Lưu ý &amp; xung khắc ({day.clashReasons.length})</span>
              </div>
              <ul className="vm-tn-reason-list">
                {day.clashReasons.map((reason, i) => (
                  <li key={`${day.date}-hung-${i}`}>{reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2 pt-2 border-t border-hairline">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => void handleCopyDay()}
            className="inline-flex items-center gap-1.5 min-h-[44px] rounded-lg border border-hairline bg-surface px-3 py-1.5 text-[13px] font-semibold text-ink hover:bg-recessed transition-colors cursor-pointer"
            data-testid={`trach-nhat-copy-day-${day.date}`}
          >
            {copiedDay ? (
              <Check size={14} aria-hidden="true" className="text-jade shrink-0" />
            ) : (
              <Copy size={14} aria-hidden="true" className="shrink-0" />
            )}
            <span>{copiedDay ? 'Đã sao chép Ngày Đẹp' : 'Sao chép Ngày Đẹp & Giờ Hoàng Đạo'}</span>
          </button>

          {breakdownItems.length > 0 && (
            <button
              type="button"
              aria-expanded={breakdownOpen}
              aria-controls={breakdownListId}
              onClick={() => setBreakdownOpen((open) => !open)}
              className="inline-flex items-center justify-between gap-2 min-h-[44px] rounded-lg border border-hairline bg-surface px-3 py-1.5 text-[13px] font-semibold text-ink-secondary hover:bg-recessed hover:text-ink transition-colors cursor-pointer"
              data-testid={`trach-nhat-breakdown-toggle-${day.date}`}
            >
              <span>Chi tiết chấm điểm (±)</span>
              {breakdownOpen ? (
                <ChevronUp size={15} aria-hidden="true" />
              ) : (
                <ChevronDown size={15} aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {breakdownItems.length > 0 && breakdownOpen && (
          <div
            id={breakdownListId}
            className="flex flex-wrap gap-1.5"
            data-testid={`trach-nhat-breakdown-list-${day.date}`}
          >
            {breakdownItems.map((item, idx) => {
              const signPrefix = item.delta > 0 ? '+' : '';
              const toneClass =
                item.delta > 0
                  ? 'bg-jade-soft text-jade border-jade-border'
                  : item.delta < 0
                    ? 'bg-vermilion-soft text-vermilion-ink border-vermilion-border'
                    : 'bg-surface text-ink-secondary border-hairline';
              return (
                <span
                  key={`${day.date}-bd-${item.key}-${idx}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium ${toneClass}`}
                >
                  <span>{item.labelVi}</span>
                  <strong className="font-mono tabular-nums">
                    {signPrefix}
                    {item.delta}
                  </strong>
                </span>
              );
            })}
          </div>
        )}
      </div>
    </article>
  );
}
