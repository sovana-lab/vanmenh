import { normalizeBirthTemporal, type NormalizedBirthTemporal } from '@sovana/geo-time';

const AUSPICIOUS_BY_BRANCH: readonly string[] = [
  'Giờ Tý âm cực sinh dương — tĩnh tâm thu thần, thích hợp cân nhắc đại kế dài lâu và giữ giấc ngủ sâu.',
  'Giờ Sửu đất lạnh khí trầm — hợp củng cố nền tảng, rà soát sổ sách và chuẩn bị chu đáo cho việc trọng.',
  'Giờ Dần dương khí mới khởi — cát lợi để khơi mở ý niệm mới, lập định hướng rõ ràng cho chặng đường tới.',
  'Giờ Mão bình minh thanh quang — thuận lợi đọc sách, trao đổi thiện chí, khởi đầu công việc trong tâm thế sáng suốt.',
  'Giờ Thìn long khí quy tụ — đắc thời để quyết đoán việc then chốt, ký kết và triển khai kế hoạch chủ lực.',
  'Giờ Tỵ hỏa minh trí sáng — thích hợp phân tích dòng tiền, gỡ nút thắt chuyên môn và xử lý việc đòi hỏi tỉnh táo.',
  'Giờ Ngọ nhật chính trung thiên — dương khí cực thịnh, nên giữ lòng bình hòa, chớ nóng vội tranh biện.',
  'Giờ Mùi thổ khí ôn nhu — hợp kết nối quý nhân, chăm lo hòa khí cộng sự và gìn giữ sự ấm êm gia đạo.',
  'Giờ Thân kim khí linh hoạt — thuận lợi cho di chuyển, thương thảo và xoay chuyển thế cục khi gặp biến.',
  'Giờ Dậu khí thu về gốc — thích hợp tổng kết thành quả trong ngày, thu vén việc dang dở và giữ nếp kỷ luật.',
  'Giờ Tuất tĩnh tại an cư — hợp quây quần người thân, lắng nghe nội tâm và buông bớt muộn phiền ban ngày.',
  'Giờ Hợi thủy khí sâu lắng — thuận lợi tĩnh tọa, chiêm nghiệm mệnh thư và dưỡng sức cho chu kỳ ngày mới.',
];

export interface ServerThienThoiPayload {
  solarDate: string;
  lunarDate: string;
  canChiYear: string;
  canChiMonth: string;
  canChiDay: string;
  canChiHour: string;
  solarTerm: string;
  shichenLabel: string;
  solarDateLabel: string;
  lunarDateLabel: string;
  yearCanChiVi: string;
  monthCanChiVi: string;
  dayCanChiVi: string;
  hourCanChiVi: string;
  solarTermVi: string;
  shichenBranch: number;
  shichenNameVi: string;
  auspiciousGuidanceVi: string;
  temporal: NormalizedBirthTemporal | null;
}

export function computeServerThienThoi(nowMs = Date.now()): ServerThienThoiPayload {
  // Always evaluate Vietnam civil wall clock (UTC+7) even when deployed on UTC Serverless runtimes
  const vnWall = new Date(nowMs + 7 * 3600_000);
  const y = vnWall.getUTCFullYear();
  const m = vnWall.getUTCMonth() + 1;
  const d = vnWall.getUTCDate();
  const hh = vnWall.getUTCHours();
  const mm = vnWall.getUTCMinutes();

  const solarDateLabel = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const solarDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  try {
    const temporal = normalizeBirthTemporal({
      year: y,
      month: m,
      day: d,
      hour: hh,
      minute: mm,
      second: 0,
      location: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const lv = temporal.lunarActive;
    const leapTag = lv.isLeapMonth ? ' nhuận' : '';
    const lunarDateLabel = `${String(lv.lunarDay).padStart(2, '0')}/${String(lv.lunarMonth).padStart(2, '0')}${leapTag} Âm lịch`;
    const p = temporal.pillars;
    const yearCanChiVi = `${p.lunarYearPillar.stemVi} ${p.lunarYearPillar.branchVi}`;
    const monthCanChiVi = `${p.baziMonthPillar.stemVi} ${p.baziMonthPillar.branchVi}`;
    const dayCanChiVi = `${p.dayPillar.stemVi} ${p.dayPillar.branchVi}`;
    const hourCanChiVi = `${p.hourPillar.stemVi} ${p.hourPillar.branchVi}`;
    const branch = temporal.trueSolarTime.shichenBranch;
    const shichenNameVi = p.hourPillar.branchVi;

    return {
      solarDate,
      lunarDate: lunarDateLabel,
      canChiYear: yearCanChiVi,
      canChiMonth: monthCanChiVi,
      canChiDay: dayCanChiVi,
      canChiHour: hourCanChiVi,
      solarTerm: temporal.solarTerm.termNameVi,
      shichenLabel: `Giờ ${shichenNameVi} (${hourCanChiVi})`,
      solarDateLabel,
      lunarDateLabel,
      yearCanChiVi,
      monthCanChiVi,
      dayCanChiVi,
      hourCanChiVi,
      solarTermVi: temporal.solarTerm.termNameVi,
      shichenBranch: branch,
      shichenNameVi,
      auspiciousGuidanceVi: AUSPICIOUS_BY_BRANCH[branch] ?? AUSPICIOUS_BY_BRANCH[0]!,
      temporal,
    };
  } catch {
    const fallbackBranch = Math.floor(((hh + 1) % 24) / 2);
    return {
      solarDate,
      lunarDate: 'Lịch Thiên Văn Đại Việt',
      canChiYear: 'Bính Ngọ',
      canChiMonth: 'Kỷ Hợi',
      canChiDay: 'Nhật Lệnh',
      canChiHour: 'Đương Thời',
      solarTerm: 'Tiểu Tuyết',
      shichenLabel: 'Đương Thời',
      solarDateLabel,
      lunarDateLabel: 'Lịch Thiên Văn Đại Việt',
      yearCanChiVi: 'Bính Ngọ',
      monthCanChiVi: 'Kỷ Hợi',
      dayCanChiVi: 'Nhật Lệnh',
      hourCanChiVi: 'Đương Thời',
      solarTermVi: 'Tiểu Tuyết',
      shichenBranch: fallbackBranch,
      shichenNameVi: 'Đương Thời',
      auspiciousGuidanceVi: AUSPICIOUS_BY_BRANCH[fallbackBranch] ?? AUSPICIOUS_BY_BRANCH[0]!,
      temporal: null,
    };
  }
}
