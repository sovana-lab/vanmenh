import { normalizeBirthTemporal, type NormalizedBirthTemporal } from '@sovana/geo-time';

const AUSPICIOUS_BY_BRANCH: readonly string[] = [
  'Giờ Tý tĩnh lặng, hợp định tâm suy xét kế hoạch dài hạn và dưỡng thần.',
  'Giờ Sửu trầm ổn, thuận lợi chuẩn bị nền tảng và rà soát việc trọng sự.',
  'Giờ Dần dương khí khởi sinh, tốt cho khai mở ý tưởng và đặt mục tiêu mới.',
  'Giờ Mão thanh quang, hợp đọc sách, cầu học, giao tiếp ôn hòa và khởi sự sáng.',
  'Giờ Thìn vượng khí quy tụ, thuận lợi ký kết, quyết đoán công việc then chốt.',
  'Giờ Tỵ minh triết, hợp phân tích tài chính, tháo gỡ nút thắt chuyên môn.',
  'Giờ Ngọ nhật chính trung thiên, nên giữ tâm bình hòa, tránh nóng vội tranh biện.',
  'Giờ Mùi ôn nhu, thuận lợi kết nối quý nhân, vun đắp cộng sự và gia đạo.',
  'Giờ Thân linh hoạt, tốt cho di chuyển, thương thảo và xoay chuyển cục diện.',
  'Giờ Dậu thu liễm, hợp tổng kết thành quả trong ngày và chỉnh đốn sổ sách.',
  'Giờ Tuất an định, thuận lợi sum họp người thân và chiêm nghiệm nội tâm.',
  'Giờ Hợi thủy khí sâu lắng, hợp tĩnh tọa, đọc mệnh thư và nghỉ ngơi phục hồi.',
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
