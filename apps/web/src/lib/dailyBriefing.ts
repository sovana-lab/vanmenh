import type { FiveElementVi, WebFullBundle } from '../types/viewModels';

const STEMS_VI = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
const BRANCHES_VI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const STEM_ELEMENTS: readonly FiveElementVi[] = [
  'Mộc', 'Mộc', 'Hỏa', 'Hỏa', 'Thổ', 'Thổ', 'Kim', 'Kim', 'Thủy', 'Thủy',
];
const BRANCH_HOURS_VI = [
  '23:00–01:00',
  '01:00–03:00',
  '03:00–05:00',
  '05:00–07:00',
  '07:00–09:00',
  '09:00–11:00',
  '11:00–13:00',
  '13:00–15:00',
  '15:00–17:00',
  '17:00–19:00',
  '19:00–21:00',
  '21:00–23:00',
] as const;

// Classical Vietnamese Hoàng Đạo hour branches by Day Earthly Branch (mod 6 pairs)
const HOANG_DAO_BY_DAY_MOD6: readonly (readonly number[])[] = [
  [0, 1, 3, 6, 8, 9],   // Tý / Ngọ
  [2, 3, 5, 8, 10, 11], // Sửu / Mùi
  [0, 1, 4, 5, 7, 10],  // Dần / Thân
  [0, 2, 3, 6, 7, 9],   // Mão / Dậu
  [2, 4, 5, 8, 9, 11],  // Thìn / Tuất
  [1, 4, 6, 7, 10, 11], // Tỵ / Hợi
];

export interface DailyPersonalBriefing {
  solarDateVi: string;
  weekdayVi: string;
  dayCanChiVi: string;
  dayElementVi: FiveElementVi;
  dayBranchIndex: number;
  luuNhatPalaceName: string;
  luuNhatBranchVi: string;
  luuNhatMajorStarsVi: string;
  tenGodVi: string;
  energyToneVi: 'Thuận khí' | 'Cân bằng' | 'Cần điềm tĩnh';
  headlineVi: string;
  doListVi: string[];
  avoidListVi: string[];
  hoangDaoHoursVi: Array<{ branchVi: string; rangeVi: string }>;
  speechScriptVi: string;
}

/** Exact Gregorian to Julian Day Number (Fliegel & Van Flandern). */
export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function getVietnamTodayParts(now: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  weekdayIndex: number;
} {
  const vnMs = now.getTime() + 7 * 3600_000;
  const d = new Date(vnMs);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekdayIndex: d.getUTCDay(),
  };
}

const WEEKDAYS_VI = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'] as const;

function resolveTenGod(dayMasterStemIdx: number, todayStemIdx: number): {
  tenGodVi: string;
  energyToneVi: DailyPersonalBriefing['energyToneVi'];
  doCue: string;
  avoidCue: string;
} {
  const dmElem = Math.floor(dayMasterStemIdx / 2); // 0:Mộc, 1:Hỏa, 2:Thổ, 3:Kim, 4:Thủy
  const tdElem = Math.floor(todayStemIdx / 2);
  const samePolarity = dayMasterStemIdx % 2 === todayStemIdx % 2;
  const rel = (tdElem - dmElem + 5) % 5;

  if (rel === 0) {
    return {
      tenGodVi: samePolarity ? 'Tỷ Kiên' : 'Kiếp Tài',
      energyToneVi: samePolarity ? 'Cân bằng' : 'Cần điềm tĩnh',
      doCue: 'Tự chủ kế hoạch cá nhân, hợp tác rõ ràng ranh giới trách nhiệm.',
      avoidCue: 'Tránh tranh cãi hơn thua hoặc chi tiêu cảm tính theo số đông.',
    };
  }
  if (rel === 1) {
    return {
      tenGodVi: samePolarity ? 'Thực Thần' : 'Thương Quan',
      energyToneVi: 'Thuận khí',
      doCue: 'Trình bày ý tưởng, sáng tạo nội dung và giải quyết việc cần sự linh hoạt.',
      avoidCue: 'Tránh nói thẳng quá mức dễ gây hiểu lầm với cấp trên hoặc đối tác.',
    };
  }
  if (rel === 2) {
    return {
      tenGodVi: samePolarity ? 'Thiên Tài' : 'Chính Tài',
      energyToneVi: 'Thuận khí',
      doCue: 'Rà soát dòng tiền, chốt đầu việc thực tế và gặp gỡ khách hàng/đối tác.',
      avoidCue: 'Tránh ôm đồm quá nhiều mục tiêu ngắn hạn cùng lúc.',
    };
  }
  if (rel === 3) {
    return {
      tenGodVi: samePolarity ? 'Thất Sát' : 'Chính Quan',
      energyToneVi: samePolarity ? 'Cần điềm tĩnh' : 'Cân bằng',
      doCue: 'Giữ kỷ luật, ưu tiên việc khó nhất trước và hoàn thành đúng cam kết.',
      avoidCue: 'Tránh phản ứng vội trước áp lực hoặc phá vỡ quy trình đã thống nhất.',
    };
  }
  return {
    tenGodVi: samePolarity ? 'Thiên Ấn' : 'Chính Ấn',
    energyToneVi: 'Thuận khí',
    doCue: 'Học hỏi chuyên sâu, đọc tài liệu, tham vấn người có kinh nghiệm và hồi phục năng lượng.',
    avoidCue: 'Tránh chần chừ suy nghĩ quá lâu mà bỏ lỡ bước hành động nhỏ đầu tiên.',
  };
}

function buildPalaceActionCue(palaceName: string): { doCue: string; avoidCue: string } {
  switch (palaceName) {
    case 'Tài Bạch':
      return {
        doCue: 'Ưu tiên việc liên quan đến thu nhập, báo giá hoặc tối ưu chi phí trong ngày.',
        avoidCue: 'Tránh mua sắm bốc đồng hoặc cho vay không rõ hạn.',
      };
    case 'Quan Lộc':
      return {
        doCue: 'Tập trung 1 đầu việc cốt lõi nhất để tạo tiến triển rõ rệt trong sự nghiệp.',
        avoidCue: 'Tránh phân tán năng lượng vào các việc phụ không tạo giá trị.',
      };
    case 'Phu Thê':
      return {
        doCue: 'Dành thời gian lắng nghe và chia sẻ chân thành với người thân hoặc đối tác.',
        avoidCue: 'Tránh giữ im lặng kéo dài khi có điều chưa rõ ý.',
      };
    case 'Điền Trạch':
      return {
        doCue: 'Sắp xếp gọn góc làm việc/nhà cửa và chăm lo nền tảng gia đình.',
        avoidCue: 'Tránh ký giấy tờ nhà đất khi chưa đọc kỹ điều khoản.',
      };
    case 'Tật Ách':
      return {
        doCue: 'Chú ý nhịp ngủ, uống đủ nước và vận động nhẹ 20 phút để giải tỏa căng thẳng.',
        avoidCue: 'Tránh thức khuya hoặc làm việc quá sức liên tục.',
      };
    case 'Thiên Di':
      return {
        doCue: 'Chủ động kết nối bên ngoài, mở rộng góc nhìn hoặc chuẩn bị cho kế hoạch di chuyển.',
        avoidCue: 'Tránh vội vàng khi đi lại hoặc tin ngay lời hứa chưa kiểm chứng.',
      };
    default:
      return {
        doCue: `Dành sự chú tâm cho phương diện ${palaceName} bằng một hành động cụ thể, nhẹ nhàng.`,
        avoidCue: 'Tránh tự gây áp lực cầu toàn quá mức trong hôm nay.',
      };
  }
}

export function buildDailyPersonalBriefing(
  bundle: WebFullBundle,
  now: Date = new Date(),
): DailyPersonalBriefing {
  const { year, month, day, weekdayIndex } = getVietnamTodayParts(now);
  const jdn = gregorianToJdn(year, month, day);
  const dayStemIdx = (jdn + 9) % 10;
  const dayBranchIdx = (jdn + 1) % 12;

  const dayStemVi = STEMS_VI[dayStemIdx]!;
  const dayBranchVi = BRANCHES_VI[dayBranchIdx]!;
  const dayCanChiVi = `${dayStemVi} ${dayBranchVi}`;
  const dayElementVi = STEM_ELEMENTS[dayStemIdx]!;
  const solarDateVi = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
  const weekdayVi = WEEKDAYS_VI[weekdayIndex] ?? 'Hôm nay';

  const palace =
    bundle.activeSheet?.palacesByBranch?.find((p) => p.branchIndex === dayBranchIdx) ??
    bundle.activeSheet?.palacesByBranch?.[0];
  const hasPalace = Boolean(palace);
  const luuNhatPalaceName = palace?.palaceName ?? 'Bản Mệnh';
  const luuNhatBranchVi = palace?.branchVi ?? dayBranchVi;
  const luuNhatMajorStarsVi =
    palace && palace.majorStars.length > 0
      ? palace.majorStars.map((s) => s.name).join(', ')
      : hasPalace
        ? 'Vô Chính Diệu'
        : 'Chưa khóa giờ sinh';

  const dmStemName = bundle.bazi?.dayMasterStemVi ?? 'Giáp';
  const dmStemIdx = Math.max(0, STEMS_VI.indexOf(dmStemName as (typeof STEMS_VI)[number]));
  const tenGod = resolveTenGod(dmStemIdx, dayStemIdx);
  const palaceCue = buildPalaceActionCue(luuNhatPalaceName);

  const hoangDaoBranches = HOANG_DAO_BY_DAY_MOD6[dayBranchIdx % 6] ?? [0, 3, 6];
  // Prioritize practical waking hours (05:00–21:00 -> branches 3..10) first
  const sortedHoangDao = [...hoangDaoBranches].sort((a, b) => {
    const aAwake = a >= 3 && a <= 10 ? 0 : 1;
    const bAwake = b >= 3 && b <= 10 ? 0 : 1;
    return aAwake - bAwake || a - b;
  });
  const hoangDaoHoursVi = sortedHoangDao.slice(0, 3).map((bIdx) => ({
    branchVi: BRANCHES_VI[bIdx]!,
    rangeVi: BRANCH_HOURS_VI[bIdx]!,
  }));

  const headlineVi = hasPalace
    ? `Lưu Nhật vào cung ${luuNhatPalaceName} (${luuNhatBranchVi}) · Khí ngày ${tenGod.tenGodVi} (${dayCanChiVi})`
    : `Khí ngày ${tenGod.tenGodVi} (${dayCanChiVi}) · Nhật Chủ ${dmStemName}`;
  const doListVi = [
    tenGod.doCue,
    palaceCue.doCue,
    `Ưu tiên việc quan trọng vào khung giờ Hoàng Đạo: ${hoangDaoHoursVi.map((h) => `giờ ${h.branchVi} (${h.rangeVi})`).join(', ')}.`,
  ];
  const avoidListVi = [tenGod.avoidCue, palaceCue.avoidCue];

  const speechScriptVi = [
    `Chào bạn, hôm nay là ${weekdayVi} ngày ${solarDateVi}, ngày ${dayCanChiVi}, ngũ hành ${dayElementVi}.`,
    hasPalace
      ? `Trên lá số của bạn, Lưu Nhật hôm nay chiếu vào cung ${luuNhatPalaceName} tại ${luuNhatBranchVi}, có ${luuNhatMajorStarsVi}.`
      : `Hôm nay năng lượng tập trung vào trụ ngày ${dayCanChiVi}.`,
    `Xét theo Bát Tự Nhật Chủ ${dmStemName}, hôm nay là ngày ${tenGod.tenGodVi}, trạng thái ${tenGod.energyToneVi.toLowerCase()}.`,
    `Việc nên làm: ${tenGod.doCue} ${palaceCue.doCue}`,
    `Điều cần lưu tâm: ${tenGod.avoidCue}`,
    `Khung giờ tốt nhất hôm nay là giờ ${hoangDaoHoursVi[0]?.branchVi} từ ${hoangDaoHoursVi[0]?.rangeVi}. Chúc bạn một ngày bình an và sáng suốt.`,
  ].join(' ');

  return {
    solarDateVi,
    weekdayVi,
    dayCanChiVi,
    dayElementVi,
    dayBranchIndex: dayBranchIdx,
    luuNhatPalaceName,
    luuNhatBranchVi,
    luuNhatMajorStarsVi,
    tenGodVi: tenGod.tenGodVi,
    energyToneVi: tenGod.energyToneVi,
    headlineVi,
    doListVi,
    avoidListVi,
    hoangDaoHoursVi,
    speechScriptVi,
  };
}
