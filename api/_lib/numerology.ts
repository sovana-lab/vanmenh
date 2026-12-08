import type { FiveElementVi } from './starMetadata.js';

export type SolarElementVi = 'Lửa' | 'Đất' | 'Khí' | 'Nước';

export interface NumerologyPinnacle {
  index: 1 | 2 | 3 | 4;
  number: number;
  startAge: number;
  endAge: number | null;
  isActive: boolean;
  themeVi: string;
}

export interface NumerologyChallenge {
  index: 1 | 2 | 3 | 4;
  number: number;
  themeVi: string;
}

export interface NumerologyResult {
  normalizedName: string;
  lifePath: number;
  lifePathBase: number;
  expression: number | null;
  soulUrge: number | null;
  personality: number | null;
  birthday: number;
  personalYear: number;
  chaldeanExpression: number | null;
  chaldeanCompound: number | null;
  solarSignVi: string;
  solarElementVi: SolarElementVi;
  pinnacles: NumerologyPinnacle[];
  challenges: NumerologyChallenge[];
  karmicDebts: string[];
  lifePathThemeVi: string;
  personalYearThemeVi: string;
}

export interface CrossTraditionConvergenceResult {
  alignmentScore: number;
  headlineVi: string;
  pillars: {
    tuViVi: string;
    batTuVi: string;
    thanSoHocVi: string;
  };
  sharedThemesVi: string[];
  timingPulseVi: string;
  actionableFocusVi: string;
  disclaimerVi: string;
}

export interface NumerologyInput {
  fullName?: string | null | undefined;
  year: number;
  month: number;
  day: number;
  targetYear: number;
}

export interface ConvergenceInput {
  numerology: NumerologyResult;
  targetYear: number;
  isInvariantOnly: boolean;
  ziwei: {
    napAmVi: string;
    menhStars?: string[] | undefined;
    isVoChinhDieu?: boolean | undefined;
    cucNameVi?: string | undefined;
    cucElementVi?: FiveElementVi | null | undefined;
    activeDaiHan?: {
      palaceName: string;
      startAge: number;
      endAge: number;
    } | null | undefined;
  };
  bazi: {
    dayMasterStemVi: string;
    dayMasterElement: FiveElementVi;
    strengthLabelVi: string;
    dungThanElementVi?: FiveElementVi | null | undefined;
    hyThanElementVi?: FiveElementVi | null | undefined;
  };
}

const PYTHAGOREAN_MAP: Record<string, number> = {
  A: 1, J: 1, S: 1,
  B: 2, K: 2, T: 2,
  C: 3, L: 3, U: 3,
  D: 4, M: 4, V: 4,
  E: 5, N: 5, W: 5,
  F: 6, O: 6, X: 6,
  G: 7, P: 7, Y: 7,
  H: 8, Q: 8, Z: 8,
  I: 9, R: 9,
};

const CHALDEAN_MAP: Record<string, number> = {
  A: 1, I: 1, J: 1, Q: 1, Y: 1,
  B: 2, K: 2, R: 2,
  C: 3, G: 3, L: 3, S: 3,
  D: 4, M: 4, T: 4,
  E: 5, H: 5, N: 5, X: 5,
  U: 6, V: 6, W: 6,
  O: 7, Z: 7,
  F: 8, P: 8,
};

const VOWELS_AEIOU = new Set(['A', 'E', 'I', 'O', 'U']);
const MASTER_NUMBERS_ALL = new Set([11, 22, 33]);
const MASTER_NUMBERS_11_22 = new Set([11, 22]);
const KARMIC_DEBT_LABELS: Record<number, string> = {
  13: '13/4',
  14: '14/5',
  16: '16/7',
  19: '19/1',
};

const ELEMENT_GENERATES: Record<FiveElementVi, FiveElementVi> = {
  Kim: 'Thủy',
  Thủy: 'Mộc',
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
};

interface NumberArchetype {
  titleVi: string;
  themeVi: string;
  pinnacleThemeVi: string;
  challengeThemeVi: string;
  elementVi: FiveElementVi;
  traitTag: 'LEAD' | 'HARMONY' | 'EXPRESS' | 'STRUCT' | 'FREEDOM' | 'CARE' | 'ANALYZE' | 'EXEC' | 'WISDOM';
}

const NUMBER_ARCHETYPES: Record<number, NumberArchetype> = {
  0: {
    titleVi: 'Thử thách tổng hòa',
    themeVi: 'Làm chủ mọi bài học cùng lúc, giữ tâm thế tĩnh lặng trước biến số.',
    pinnacleThemeVi: 'Tổng hòa và tự chủ toàn diện.',
    challengeThemeVi: 'Đứng vững trước áp lực đa chiều, không phân tán nội lực.',
    elementVi: 'Thổ',
    traitTag: 'WISDOM',
  },
  1: {
    titleVi: 'Tiên phong & Tự chủ',
    themeVi: 'Khởi xướng hướng đi mới, quyết đoán và tự lập cao.',
    pinnacleThemeVi: 'Khẳng định dấu ấn cá nhân, tự lập dẫn đầu.',
    challengeThemeVi: 'Cân bằng cái tôi và biết lắng nghe để tránh độc đoán.',
    elementVi: 'Hỏa',
    traitTag: 'LEAD',
  },
  2: {
    titleVi: 'Kết nối & Tinh tế',
    themeVi: 'Nhạy bén cảm xúc, giỏi hòa giải và hợp tác bền bỉ.',
    pinnacleThemeVi: 'Xây dựng quan hệ tin cậy, đồng hành và ngoại giao.',
    challengeThemeVi: 'Giữ ranh giới cá nhân, tránh nhạy cảm quá mức.',
    elementVi: 'Thủy',
    traitTag: 'HARMONY',
  },
  3: {
    titleVi: 'Biểu đạt & Sáng tạo',
    themeVi: 'Truyền cảm hứng bằng ngôn từ, tư duy cởi mở và linh hoạt.',
    pinnacleThemeVi: 'Mở rộng giao tiếp, sáng tạo và lan tỏa giá trị.',
    challengeThemeVi: 'Giữ kỷ luật hoàn thành việc đang dở thay vì ôm đồm.',
    elementVi: 'Mộc',
    traitTag: 'EXPRESS',
  },
  4: {
    titleVi: 'Kỷ luật & Nền tảng',
    themeVi: 'Thực tế, bài bản, dựng xây hệ thống vững chãi từng bước.',
    pinnacleThemeVi: 'Củng cố chuyên môn, tài sản và quy trình dài hạn.',
    challengeThemeVi: 'Tránh cứng nhắc quá mức, mở lòng đón phương án linh hoạt.',
    elementVi: 'Thổ',
    traitTag: 'STRUCT',
  },
  5: {
    titleVi: 'Biến chuyển & Tự do',
    themeVi: 'Ưa trải nghiệm mới, thích nghi nhanh với dịch chuyển.',
    pinnacleThemeVi: 'Bứt phá khỏi vùng an toàn, mở rộng biên độ sống.',
    challengeThemeVi: 'Rèn sự kiên định để đổi mới không hóa thành bốc đồng.',
    elementVi: 'Mộc',
    traitTag: 'FREEDOM',
  },
  6: {
    titleVi: 'Trách nhiệm & Nuôi dưỡng',
    themeVi: 'Chăm lo gia đạo, tạo giá trị bền vững cho tập thể.',
    pinnacleThemeVi: 'Gắn kết gia đình, cộng đồng và phụng sự có chiều sâu.',
    challengeThemeVi: 'Không gánh thay quá mức, giữ cân bằng cho bản thân.',
    elementVi: 'Thổ',
    traitTag: 'CARE',
  },
  7: {
    titleVi: 'Chiêm nghiệm & Tinh luyện',
    themeVi: 'Đào sâu bản chất, nghiên cứu độc lập và trực giác sắc bén.',
    pinnacleThemeVi: 'Đào sâu học thuật, nghiên cứu và nội tâm chín muồi.',
    challengeThemeVi: 'Mở lòng chia sẻ tri thức, tránh khép kín cô lập.',
    elementVi: 'Kim',
    traitTag: 'ANALYZE',
  },
  8: {
    titleVi: 'Thực thi & Thành tựu',
    themeVi: 'Quản trị nguồn lực, tài chính và khát vọng thành công hữu hình.',
    pinnacleThemeVi: 'Thu hoạch thành quả vật chất, khẳng định năng lực điều hành.',
    challengeThemeVi: 'Điều phối tham vọng hài hòa với đạo đức và sức khỏe.',
    elementVi: 'Kim',
    traitTag: 'EXEC',
  },
  9: {
    titleVi: 'Hoàn tất & Nhân văn',
    themeVi: 'Tầm nhìn bao quát, buông bỏ điều cũ để phụng sự rộng mở.',
    pinnacleThemeVi: 'Đóng chu kỳ cũ, lan tỏa kinh nghiệm và giá trị cộng đồng.',
    challengeThemeVi: 'Học cách buông đúng lúc, không nặng lòng quá khứ.',
    elementVi: 'Hỏa',
    traitTag: 'WISDOM',
  },
  11: {
    titleVi: 'Trực giác & Khai sáng (Master 11)',
    themeVi: 'Trực giác mạnh, nhạy bén xu hướng tinh thần và truyền cảm hứng.',
    pinnacleThemeVi: 'Kích hoạt tầm nhìn trực giác và vai trò định hướng tinh thần.',
    challengeThemeVi: 'Chuyển hóa áp lực nhạy cảm thành hành động thực tế.',
    elementVi: 'Thủy',
    traitTag: 'HARMONY',
  },
  22: {
    titleVi: 'Kiến tạo đại cục (Master 22)',
    themeVi: 'Biến tầm nhìn lớn thành công trình, tổ chức thực tế có sức bền.',
    pinnacleThemeVi: 'Xây dựng nền tảng quy mô lớn, kết hợp lý tưởng và kỷ luật.',
    challengeThemeVi: 'Chia nhỏ mục tiêu lớn để tránh quá tải.',
    elementVi: 'Thổ',
    traitTag: 'STRUCT',
  },
  33: {
    titleVi: 'Phụng sự & Nâng đỡ (Master 33)',
    themeVi: 'Trách nhiệm cao với cộng đồng, chữa lành và dẫn dắt bằng tấm lòng.',
    pinnacleThemeVi: 'Lan tỏa tri thức, nâng đỡ tập thể ở tầm rộng.',
    challengeThemeVi: 'Giữ vững năng lượng cá nhân trước kỳ vọng lớn.',
    elementVi: 'Thổ',
    traitTag: 'CARE',
  },
};

const PERSONAL_YEAR_THEMES: Record<number, string> = {
  1: 'Năm 1 · Khởi sự hướng mới, đặt viên gạch đầu chu kỳ 9 năm.',
  2: 'Năm 2 · Kết nối, kiên nhẫn ươm mầm và phối hợp đối tác.',
  3: 'Năm 3 · Mở rộng giao tiếp, biểu đạt ý tưởng và học hỏi.',
  4: 'Năm 4 · Siết kỷ luật, củng cố nền tảng tài chính và quy trình.',
  5: 'Năm 5 · Dịch chuyển, linh hoạt nắm bắt bước ngoặt mới.',
  6: 'Năm 6 · Chăm lo gia đạo, trách nhiệm và ổn định hậu phương.',
  7: 'Năm 7 · Chậm lại để chiêm nghiệm, nâng cấp chuyên môn sâu.',
  8: 'Năm 8 · Thu hoạch thành quả thực tế, tăng tốc tài chính và vị thế.',
  9: 'Năm 9 · Tổng kết, thanh lọc việc cũ để chuẩn bị chu kỳ mới.',
};

function sumDigits(n: number): number {
  let x = Math.abs(Math.trunc(n));
  let s = 0;
  while (x > 0) {
    s += x % 10;
    x = Math.trunc(x / 10);
  }
  return s;
}

export function reducePythagorean(value: number, keepMasters = true): number {
  let n = Math.abs(Math.trunc(value));
  while (n > 9) {
    if (keepMasters && MASTER_NUMBERS_ALL.has(n)) {
      return n;
    }
    n = sumDigits(n);
  }
  return n;
}

function reduceKeep11And22(value: number): number {
  let n = Math.abs(Math.trunc(value));
  while (n > 9) {
    if (MASTER_NUMBERS_11_22.has(n)) {
      return n;
    }
    n = sumDigits(n);
  }
  return n;
}

function collectKarmicDebtsFromChain(startValue: number, out: Set<string>): void {
  let n = Math.abs(Math.trunc(startValue));
  if (KARMIC_DEBT_LABELS[n]) {
    out.add(KARMIC_DEBT_LABELS[n]!);
  }
  while (n > 9) {
    if (MASTER_NUMBERS_ALL.has(n)) break;
    n = sumDigits(n);
    if (KARMIC_DEBT_LABELS[n]) {
      out.add(KARMIC_DEBT_LABELS[n]!);
    }
  }
}

export function normalizeVietnameseLetters(rawName?: string | null): string {
  if (!rawName) return '';
  return rawName
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

function tokenizeNormalizedWords(rawName?: string | null): string[] {
  if (!rawName) return [];
  return rawName
    .trim()
    .split(/[\s\-_'.]+/)
    .map((token) => normalizeVietnameseLetters(token))
    .filter((token) => token.length > 0);
}

/**
 * Pythagorean Y-as-vowel heuristic aware of Vietnamese syllables:
 * Y acts as a vowel when a word has no A/E/I/O/U, when Y ends a word after U (e.g. HUY, THUY, QUY),
 * or when Y is neither preceded by A/E/I/O/U (except QU) nor followed by A/E/I/O/U.
 */
function isVowelAt(word: string, idx: number): boolean {
  const ch = word[idx]!;
  if (VOWELS_AEIOU.has(ch)) return true;
  if (ch !== 'Y') return false;

  let hasCoreVowel = false;
  for (let i = 0; i < word.length; i++) {
    if (VOWELS_AEIOU.has(word[i]!)) {
      hasCoreVowel = true;
      break;
    }
  }
  if (!hasCoreVowel) return true;

  const prev = idx > 0 ? word[idx - 1]! : '';
  const prev2 = idx > 1 ? word[idx - 2]! : '';
  const next = idx < word.length - 1 ? word[idx + 1]! : '';

  const afterQu = prev === 'U' && prev2 === 'Q';
  if (idx === word.length - 1 && prev === 'U') return true;
  const precededByVowel = VOWELS_AEIOU.has(prev) && !afterQu;
  const followedByVowel = VOWELS_AEIOU.has(next);

  return !precededByVowel && !followedByVowel;
}

export function getWesternSolarSign(month: number, day: number): {
  solarSignVi: string;
  solarElementVi: SolarElementVi;
} {
  const md = month * 100 + day;
  if (md >= 321 && md <= 419) return { solarSignVi: 'Bạch Dương', solarElementVi: 'Lửa' };
  if (md >= 420 && md <= 520) return { solarSignVi: 'Kim Ngưu', solarElementVi: 'Đất' };
  if (md >= 521 && md <= 620) return { solarSignVi: 'Song Tử', solarElementVi: 'Khí' };
  if (md >= 621 && md <= 722) return { solarSignVi: 'Cự Giải', solarElementVi: 'Nước' };
  if (md >= 723 && md <= 822) return { solarSignVi: 'Sư Tử', solarElementVi: 'Lửa' };
  if (md >= 823 && md <= 922) return { solarSignVi: 'Xử Nữ', solarElementVi: 'Đất' };
  if (md >= 923 && md <= 1022) return { solarSignVi: 'Thiên Bình', solarElementVi: 'Khí' };
  if (md >= 1023 && md <= 1121) return { solarSignVi: 'Bọ Cạp', solarElementVi: 'Nước' };
  if (md >= 1122 && md <= 1221) return { solarSignVi: 'Nhân Mã', solarElementVi: 'Lửa' };
  if (md >= 1222 || md <= 119) return { solarSignVi: 'Ma Kết', solarElementVi: 'Đất' };
  if (md >= 120 && md <= 218) return { solarSignVi: 'Bảo Bình', solarElementVi: 'Khí' };
  return { solarSignVi: 'Song Ngư', solarElementVi: 'Nước' };
}

export function computeNumerology(input: NumerologyInput): NumerologyResult {
  const { fullName, year, month, day, targetYear } = input;
  const words = tokenizeNormalizedWords(fullName);
  const normalizedName = words.join('');

  const rDay = reducePythagorean(day, true);
  const rMonth = reducePythagorean(month, true);
  const rYear = reducePythagorean(year, true);
  const lifePathRawSum = rDay + rMonth + rYear;
  const lifePath = reducePythagorean(lifePathRawSum, true);
  const lifePathBase = reducePythagorean(lifePath, false);

  const birthday = reduceKeep11And22(day);

  const rDayBase = reducePythagorean(day, false);
  const rMonthBase = reducePythagorean(month, false);
  const rYearBase = reducePythagorean(year, false);
  const rTargetYearBase = reducePythagorean(targetYear, false);
  const personalYear = reducePythagorean(rDayBase + rMonthBase + rTargetYearBase, false);

  let expression: number | null = null;
  let soulUrge: number | null = null;
  let personality: number | null = null;
  let chaldeanExpression: number | null = null;
  let chaldeanCompound: number | null = null;

  const karmicSet = new Set<string>();
  if (KARMIC_DEBT_LABELS[day]) {
    karmicSet.add(KARMIC_DEBT_LABELS[day]!);
  }
  collectKarmicDebtsFromChain(lifePathRawSum, karmicSet);

  if (normalizedName.length > 0) {
    let exprSum = 0;
    let vowelSum = 0;
    let consSum = 0;
    let hasVowel = false;
    let hasCons = false;
    let chaldeanSum = 0;

    for (const word of words) {
      for (let i = 0; i < word.length; i++) {
        const ch = word[i]!;
        const pVal = PYTHAGOREAN_MAP[ch] ?? 0;
        const cVal = CHALDEAN_MAP[ch] ?? 0;
        exprSum += pVal;
        chaldeanSum += cVal;
        if (isVowelAt(word, i)) {
          vowelSum += pVal;
          hasVowel = true;
        } else {
          consSum += pVal;
          hasCons = true;
        }
      }
    }

    expression = reducePythagorean(exprSum, true);
    soulUrge = hasVowel ? reducePythagorean(vowelSum, true) : null;
    personality = hasCons ? reducePythagorean(consSum, true) : null;
    chaldeanCompound = chaldeanSum;
    chaldeanExpression = reducePythagorean(chaldeanSum, false);

    collectKarmicDebtsFromChain(exprSum, karmicSet);
  }

  const p1Num = reduceKeep11And22(rMonthBase + rDayBase);
  const p2Num = reduceKeep11And22(rDayBase + rYearBase);
  const p3Num = reduceKeep11And22(p1Num + p2Num);
  const p4Num = reduceKeep11And22(rMonthBase + rYearBase);

  const end1 = 36 - lifePathBase;
  const end2 = end1 + 9;
  const end3 = end2 + 9;
  const currentAge = Math.max(0, targetYear - year);

  const pinnacleSpecs: Array<{
    index: 1 | 2 | 3 | 4;
    number: number;
    startAge: number;
    endAge: number | null;
  }> = [
    { index: 1, number: p1Num, startAge: 0, endAge: end1 },
    { index: 2, number: p2Num, startAge: end1 + 1, endAge: end2 },
    { index: 3, number: p3Num, startAge: end2 + 1, endAge: end3 },
    { index: 4, number: p4Num, startAge: end3 + 1, endAge: null },
  ];

  const pinnacles: NumerologyPinnacle[] = pinnacleSpecs.map((spec) => ({
    ...spec,
    isActive:
      spec.endAge === null
        ? currentAge >= spec.startAge
        : currentAge >= spec.startAge && currentAge <= spec.endAge,
    themeVi: (NUMBER_ARCHETYPES[spec.number] ?? NUMBER_ARCHETYPES[reducePythagorean(spec.number, false)]!).pinnacleThemeVi,
  }));

  const c1 = Math.abs(rMonthBase - rDayBase);
  const c2 = Math.abs(rDayBase - rYearBase);
  const c3 = Math.abs(c1 - c2);
  const c4 = Math.abs(rMonthBase - rYearBase);
  const challenges: NumerologyChallenge[] = [
    { index: 1, number: c1, themeVi: NUMBER_ARCHETYPES[c1]!.challengeThemeVi },
    { index: 2, number: c2, themeVi: NUMBER_ARCHETYPES[c2]!.challengeThemeVi },
    { index: 3, number: c3, themeVi: NUMBER_ARCHETYPES[c3]!.challengeThemeVi },
    { index: 4, number: c4, themeVi: NUMBER_ARCHETYPES[c4]!.challengeThemeVi },
  ];

  const { solarSignVi, solarElementVi } = getWesternSolarSign(month, day);
  const lifeArch = NUMBER_ARCHETYPES[lifePath] ?? NUMBER_ARCHETYPES[lifePathBase]!;
  const karmicDebts = [...karmicSet].sort();

  return {
    normalizedName,
    lifePath,
    lifePathBase,
    expression,
    soulUrge,
    personality,
    birthday,
    personalYear,
    chaldeanExpression,
    chaldeanCompound,
    solarSignVi,
    solarElementVi,
    pinnacles,
    challenges,
    karmicDebts,
    lifePathThemeVi: `${lifeArch.titleVi} — ${lifeArch.themeVi}`,
    personalYearThemeVi: PERSONAL_YEAR_THEMES[personalYear] ?? PERSONAL_YEAR_THEMES[1]!,
  };
}

function solarToFiveElement(solar: SolarElementVi): FiveElementVi {
  switch (solar) {
    case 'Lửa':
      return 'Hỏa';
    case 'Đất':
      return 'Thổ';
    case 'Khí':
      return 'Kim';
    case 'Nước':
      return 'Thủy';
  }
}

function elementRelationScore(a: FiveElementVi, b: FiveElementVi): number {
  if (a === b) return 6;
  if (ELEMENT_GENERATES[a] === b || ELEMENT_GENERATES[b] === a) return 8;
  return 2;
}

const STAR_TRAIT_HINTS: Array<{ stars: string[]; traits: NumberArchetype['traitTag'][]; labelVi: string }> = [
  {
    stars: ['Tử Vi', 'Thiên Phủ', 'Thái Dương', 'Vũ Khúc'],
    traits: ['LEAD', 'EXEC', 'STRUCT'],
    labelVi: 'năng lực tự chủ, quản trị và dựng nền tảng dài hạn',
  },
  {
    stars: ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng'],
    traits: ['ANALYZE', 'HARMONY', 'EXPRESS'],
    labelVi: 'tư duy chiến lược, quan sát tinh tế và linh hoạt xoay chuyển',
  },
  {
    stars: ['Thất Sát', 'Phá Quân', 'Tham Lang', 'Liêm Trinh'],
    traits: ['LEAD', 'FREEDOM', 'EXEC'],
    labelVi: 'khí chất đột phá, quyết liệt và dám mở lối đi mới',
  },
  {
    stars: ['Thiên Tướng', 'Thiên Lương', 'Cự Môn'],
    traits: ['CARE', 'WISDOM', 'ANALYZE', 'STRUCT'],
    labelVi: 'trách nhiệm, nguyên tắc và chiều sâu phản biện',
  },
];

export function buildCrossTraditionConvergence(
  input: ConvergenceInput,
): CrossTraditionConvergenceResult {
  const { numerology, targetYear, isInvariantOnly, ziwei, bazi } = input;
  const lifeArch = NUMBER_ARCHETYPES[numerology.lifePath] ?? NUMBER_ARCHETYPES[numerology.lifePathBase]!;
  const numElem = lifeArch.elementVi;
  const solarFiveElem = solarToFiveElement(numerology.solarElementVi);
  const activePinnacle =
    numerology.pinnacles.find((p) => p.isActive) ?? numerology.pinnacles[0]!;

  let score = 60;
  // Bát Tự Day Master & Dụng Thần vs Numerology + Solar element
  score += elementRelationScore(bazi.dayMasterElement, numElem);
  if (bazi.dungThanElementVi) {
    score += bazi.dungThanElementVi === numElem ? 8 : elementRelationScore(bazi.dungThanElementVi, solarFiveElem) >= 6 ? 5 : 2;
  }
  score += elementRelationScore(solarFiveElem, bazi.dayMasterElement) >= 6 ? 4 : 1;

  // Timing alignment: Personal Year & Active Pinnacle vs Life Path
  const activePinnacleBase = reducePythagorean(activePinnacle.number, false);
  if (numerology.personalYear === numerology.lifePathBase || numerology.personalYear === activePinnacleBase) {
    score += 5;
  } else {
    score += 2;
  }
  if (numerology.expression !== null) {
    const exprArch = NUMBER_ARCHETYPES[numerology.expression] ?? NUMBER_ARCHETYPES[reducePythagorean(numerology.expression, false)]!;
    score += exprArch.elementVi === numElem || ELEMENT_GENERATES[exprArch.elementVi] === numElem ? 4 : 2;
  }

  let matchedStarNote = '';
  if (!isInvariantOnly) {
    if (ziwei.cucElementVi) {
      score += elementRelationScore(ziwei.cucElementVi, numElem) >= 6 ? 6 : 2;
    }
    const stars = ziwei.menhStars ?? [];
    if (ziwei.isVoChinhDieu) {
      if (lifeArch.traitTag === 'HARMONY' || lifeArch.traitTag === 'FREEDOM' || lifeArch.traitTag === 'EXPRESS') {
        score += 6;
      } else {
        score += 3;
      }
      matchedStarNote = 'thế Mệnh Vô Chính Diệu linh hoạt mượn lực môi trường';
    } else {
      const hit = STAR_TRAIT_HINTS.find((h) => h.stars.some((s) => stars.includes(s)));
      if (hit && hit.traits.includes(lifeArch.traitTag)) {
        score += 7;
        matchedStarNote = hit.labelVi;
      } else if (hit) {
        score += 3;
        matchedStarNote = hit.labelVi;
      }
    }
  } else {
    // Invariant mode keeps score deterministic from date + 3-pillar BaZi only
    score += 3;
  }

  const alignmentScore = Math.max(55, Math.min(96, Math.round(score)));

  const menhSummary = isInvariantOnly
    ? `Bản mệnh ${ziwei.napAmVi} (chưa chốt giờ sinh nên tạm ẩn 12 cung & Đại Hạn)`
    : `Mệnh ${ziwei.isVoChinhDieu ? 'Vô Chính Diệu' : (ziwei.menhStars?.join(' · ') || 'Chính tinh')} · ${ziwei.cucNameVi || ziwei.napAmVi}${
        ziwei.activeDaiHan
          ? ` · ĐH ${ziwei.activeDaiHan.palaceName} (${ziwei.activeDaiHan.startAge}–${ziwei.activeDaiHan.endAge}t)`
          : ''
      }`;

  const batTuSummary = `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement}) · ${bazi.strengthLabelVi}${
    bazi.dungThanElementVi ? ` · Dụng Thần ${bazi.dungThanElementVi}` : ''
  }${bazi.hyThanElementVi ? ` · Hỷ Thần ${bazi.hyThanElementVi}` : ''}`;

  const thanSoHocSummary = `Chủ đạo ${numerology.lifePath}${
    numerology.expression !== null ? ` · Sứ mệnh ${numerology.expression}` : ''
  } · Năm cá nhân ${numerology.personalYear} · ${numerology.solarSignVi} (${numerology.solarElementVi})`;

  const sharedThemesVi: string[] = [];

  sharedThemesVi.push(
    `Trục bản chất: Đường đời ${numerology.lifePath} (${lifeArch.titleVi}, thiên khí ${numElem}) phối hợp cùng Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement}, ${bazi.strengthLabelVi})${
      bazi.dungThanElementVi ? ` và Dụng Thần ${bazi.dungThanElementVi}` : ''
    }.`,
  );

  if (!isInvariantOnly) {
    sharedThemesVi.push(
      `Giao thoa Tử Vi × Thần Số: ${
        ziwei.isVoChinhDieu ? 'Cung Mệnh Vô Chính Diệu' : `Chính tinh ${ziwei.menhStars?.join(' · ') || 'Mệnh'}`
      } trong ${ziwei.cucNameVi || ziwei.napAmVi}${
        matchedStarNote ? ` củng cố ${matchedStarNote}` : ''
      }, đồng điệu với ${numerology.solarSignVi} (${numerology.solarElementVi}).`,
    );
  } else {
    sharedThemesVi.push(
      `Tín hiệu bất biến theo ngày sinh: Nạp Âm ${ziwei.napAmVi} kết hợp ${numerology.solarSignVi} (${numerology.solarElementVi}) và Ngày sinh số ${numerology.birthday} giữ nguyên dù chưa chốt giờ sinh.`,
    );
  }

  if (numerology.expression !== null && numerology.soulUrge !== null) {
    sharedThemesVi.push(
      `Động lực danh tính: Sứ mệnh ${numerology.expression} (Chaldean ${numerology.chaldeanExpression ?? '—'}) đi cùng Linh hồn ${numerology.soulUrge} và Nhân cách ${numerology.personality ?? '—'} cho thấy cách bạn thể hiện năng lực ra bên ngoài.`,
    );
  } else {
    sharedThemesVi.push(
      `Chu kỳ nền: Đỉnh Cao ${activePinnacle.index} (số ${activePinnacle.number}) nhấn mạnh "${activePinnacle.themeVi}" làm điểm tựa thực hành trong giai đoạn hiện tại.`,
    );
  }

  if (numerology.karmicDebts.length > 0) {
    sharedThemesVi.push(
      `Lưu ý bài học lặp (${numerology.karmicDebts.join(', ')}): Giữ kỷ luật minh bạch và không đốt cháy giai đoạn khi cơ hội đến nhanh.`,
    );
  }

  const timingPulseVi = !isInvariantOnly && ziwei.activeDaiHan
    ? `Giao điểm ${targetYear}: Đại Hạn Tử Vi tại cung ${ziwei.activeDaiHan.palaceName} (${ziwei.activeDaiHan.startAge}–${ziwei.activeDaiHan.endAge} tuổi) gặp Năm Cá Nhân ${numerology.personalYear} và Đỉnh Cao ${activePinnacle.index} (số ${activePinnacle.number}, ${
        activePinnacle.endAge !== null ? `${activePinnacle.startAge}–${activePinnacle.endAge}t` : `${activePinnacle.startAge}t+`
      }) — ${numerology.personalYearThemeVi}`
    : `Giao điểm ${targetYear}: Năm Cá Nhân ${numerology.personalYear} nằm trong Đỉnh Cao ${activePinnacle.index} (số ${activePinnacle.number}, ${
        activePinnacle.endAge !== null ? `${activePinnacle.startAge}–${activePinnacle.endAge}t` : `${activePinnacle.startAge}t+`
      }) song hành Lưu Niên Bát Tự ${targetYear} — ${numerology.personalYearThemeVi}`;

  const actionableFocusVi = bazi.dungThanElementVi
    ? `Ưu tiên kích hoạt Dụng Thần ${bazi.dungThanElementVi} kết hợp nhịp "${activePinnacle.themeVi}" trong năm cá nhân ${numerology.personalYear} để giữ đà ổn định.`
    : `Tập trung hoàn thành từng cột mốc của Đỉnh Cao ${activePinnacle.index} (số ${activePinnacle.number}) theo nhịp năm cá nhân ${numerology.personalYear}.`;

  const headlineVi = `Độ hội tụ ${alignmentScore}/100 · Chủ đạo ${numerology.lifePath} × ${bazi.dayMasterStemVi} ${bazi.dayMasterElement}${
    !isInvariantOnly && ziwei.menhStars?.length ? ` × ${ziwei.isVoChinhDieu ? 'Mệnh VCD' : ziwei.menhStars[0]}` : ''
  }`;

  return {
    alignmentScore,
    headlineVi,
    pillars: {
      tuViVi: menhSummary,
      batTuVi: batTuSummary,
      thanSoHocVi: thanSoHocSummary,
    },
    sharedThemesVi: sharedThemesVi.slice(0, 4),
    timingPulseVi,
    actionableFocusVi,
    disclaimerVi:
      'Tổng hợp tham chiếu từ 3 hệ độc lập (Tử Vi · Bát Tự · Thần Số Học) nhằm gợi ý tự quan sát, không thay thế quyết định chuyên môn.',
  };
}

export function computeNumerologyAndConvergence(params: {
  fullName?: string | null | undefined;
  year: number;
  month: number;
  day: number;
  targetYear: number;
  isInvariantOnly: boolean;
  ziwei: ConvergenceInput['ziwei'];
  bazi: ConvergenceInput['bazi'];
}): {
  numerology: NumerologyResult;
  convergence: CrossTraditionConvergenceResult;
} {
  const numerology = computeNumerology({
    fullName: params.fullName,
    year: params.year,
    month: params.month,
    day: params.day,
    targetYear: params.targetYear,
  });
  const convergence = buildCrossTraditionConvergence({
    numerology,
    targetYear: params.targetYear,
    isInvariantOnly: params.isInvariantOnly,
    ziwei: params.ziwei,
    bazi: params.bazi,
  });
  return { numerology, convergence };
}
