import { STAR_EVERYDAY_SYMBOLISM } from '../../lib/everydaySymbolism';
import type { BirthProfileState } from '../../lib/urlState';
import type {
  WebExpertChapter,
  WebExpertCitation,
  WebExpertPalaceScore,
  WebFullBundle,
  WebPalaceViewModel,
  WebStarViewModel,
  WebZiweiSheetViewModel,
} from '../../types/viewModels';

export type PlainLifeCardId = 'su-nghiep' | 'tien-bac' | 'tinh-cam' | 'suc-khoe';
export type PlainCardTone = 'good' | 'steady' | 'mindful';

export interface PlainScholarlyBasis {
  readonly palaceName: string;
  readonly branchVi: string;
  readonly branchIndex: number;
  readonly majorStarsLabel: string;
  readonly scoreLabel?: string;
  readonly rawSummaryVi: string;
  readonly matchedPatterns: ReadonlyArray<{
    readonly nameVi: string;
    readonly hanziOriginal?: string;
    readonly statusVi?: string;
    readonly classicalSource?: string;
  }>;
  readonly citations: readonly WebExpertCitation[];
}

export interface PlainLifeCard {
  readonly id: PlainLifeCardId;
  readonly titleVi: string;
  readonly tone: PlainCardTone;
  readonly toneLabelVi: string;
  readonly oneLineSummaryVi: string;
  readonly deepParagraphsVi: readonly string[];
  readonly doListVi: readonly string[];
  readonly dontListVi: readonly string[];
  readonly scholarlyBasis: PlainScholarlyBasis;
}

export interface PlainReadingModel {
  readonly profileLabelVi: string;
  readonly contextMetaVi: string;
  readonly heroVerdictVi: string;
  readonly heroSubtitleVi: string;
  readonly keyTakeawaysVi: readonly [string, string, string];
  readonly primaryFocus: {
    readonly kickerVi: string;
    readonly titleVi: string;
    readonly bodyVi: string;
    readonly timingHintVi: string;
  };
  readonly lifeCards: readonly PlainLifeCard[];
  readonly overallScholarlyBasis: {
    readonly siloLabelVi: string;
    readonly cucMenhRawVi: string;
    readonly napAmVi: string;
    readonly menhPalaceRawVi: string;
    readonly daiHanRawVi: string;
    readonly luuNienRawVi: string;
    readonly rawHeadlineVi: string;
  };
}

export interface PalacePlainSummary {
  readonly palaceTitlePlainVi: string;
  readonly toneLabelVi: string;
  readonly tone: PlainCardTone;
  readonly everydayOverviewVi: string;
  readonly everydayTraitsVi: readonly string[];
  readonly actionTipVi: string;
}

const PALACE_LIFE_MEANING: Readonly<Record<string, { label: string; scope: string }>> = {
  'Mệnh': { label: 'Bản thân & tính cách', scope: 'cách bạn suy nghĩ, phản xạ và dẫn dắt cuộc sống' },
  'Phụ Mẫu': { label: 'Cha mẹ & người dẫn dắt', scope: 'mối quan hệ với gia đình lớn, cấp trên và người chỉ đường' },
  'Phúc Đức': { label: 'Đời sống tinh thần', scope: 'cách bạn tìm thấy bình an, nghỉ ngơi và giữ năng lượng bên trong' },
  'Điền Trạch': { label: 'Nhà cửa & tổ ấm', scope: 'không gian sống, tài sản tích lũy và cảm giác ổn định tại nhà' },
  'Quan Lộc': { label: 'Công việc & sự nghiệp', scope: 'cách bạn làm việc, xây dựng uy tín và phát triển nghề nghiệp' },
  'Nô Bộc': { label: 'Bạn bè & đồng nghiệp', scope: 'mối quan hệ hợp tác, đội nhóm và những người xung quanh' },
  'Giao Hữu': { label: 'Bạn bè & đồng nghiệp', scope: 'mối quan hệ hợp tác, đội nhóm và những người xung quanh' },
  'Thiên Di': { label: 'Môi trường bên ngoài', scope: 'khi đi xa, giao tiếp xã hội và mở rộng cơ hội ngoài vùng quen thuộc' },
  'Tật Ách': { label: 'Sức khỏe & nhịp nghỉ ngơi', scope: 'thể trạng, dấu hiệu cơ thể khi căng thẳng và cách hồi phục' },
  'Tài Bạch': { label: 'Tiền bạc & tài chính', scope: 'cách bạn tạo thu nhập, giữ tiền và ra quyết định chi tiêu' },
  'Tử Tức': { label: 'Con cái & thế hệ sau', scope: 'tình cảm gia đình, việc chăm sóc người nhỏ tuổi và sản phẩm tinh thần' },
  'Phu Thê': { label: 'Tình cảm & bạn đời', scope: 'cách bạn gắn kết, chia sẻ và đồng hành trong chuyện tình cảm' },
  'Huynh Đệ': { label: 'Anh chị em & bạn thân', scope: 'sự gắn bó, hỗ trợ lẫn nhau với người ngang hàng trong nhà và ngoài đời' },
};

const HAN_VIET_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/Cục\s*\([^)]+\)\s*(?:hỗ|sinh|khắc|tương sinh|tương khắc|bình hòa)\s*Bản\s*Mệnh\s*\([^)]+\)/gi, 'môi trường xung quanh đang tương tác chặt với năng lực tự nhiên của bạn'],
  [/Bản\s*Mệnh\s*\([^)]+\)\s*(?:hỗ|sinh|khắc|tương sinh|tương khắc)\s*Cục\s*\([^)]+\)/gi, 'bạn thường chủ động tạo nhịp và thích nghi với môi trường bằng nội lực của mình'],
  [/Phủ\s*Tướng\s*Triều\s*Viên/gi, 'nền tảng chắc chắn và có người đồng hành đáng tin cậy'],
  [/Cơ\s*Nguyệt\s*Đồng\s*Lương/gi, 'phong cách đi đường dài ổn định, giỏi chuyên môn và kế hoạch'],
  [/Sát\s*Phá\s*(?:Lang|Tham)/gi, 'năng lượng hành động mạnh, hợp đổi mới và tiên phong'],
  [/Tử\s*Phủ\s*Vũ\s*Tướng/gi, 'tố chất tổ chức, quản lý thực tế và giữ chuẩn mực rõ ràng'],
  [/Nhật\s*Nguyệt\s*(?:Tịnh\s*Minh|Phản\s*Bối|Đồng\s*Lâm)/gi, 'góc nhìn sáng rõ giữa công việc bên ngoài và sự tinh tế bên trong'],
  [/Cự\s*Nhật\s*Đồng\s*Cung/gi, 'khả năng phân tích sắc bén và truyền đạt rõ ràng'],
  [/Vô\s*Chính\s*Diệu/gi, 'tâm thế linh hoạt, dễ thích nghi theo môi trường xung quanh'],
  [/Tam\s*Phương\s*Tứ\s*Chính/gi, 'các yếu tố hỗ trợ từ nhiều mặt trong cuộc sống'],
  [/Hóa\s*Kỵ\s*xung\s*Thiên\s*Di/gi, 'dễ gặp áp lực hoặc hiểu lầm khi giao tiếp bên ngoài nếu vội vàng'],
  [/Hóa\s*Kỵ\s*xung\s*Mệnh/gi, 'có áp lực tâm lý cần giữ bình tĩnh và tránh ôm đồm'],
  [/Hóa\s*Lộc/gi, 'điểm thuận lợi và hanh thông'],
  [/Hóa\s*Quyền/gi, 'sự chủ động và khả năng tự quyết'],
  [/Hóa\s*Khoa/gi, 'uy tín, sự khéo léo và cách gỡ rối êm đẹp'],
  [/Hóa\s*Kỵ/gi, 'điểm cần cẩn trọng để tránh hiểu lầm hoặc vướng mắc'],
  [/Tuần\s*Trung|Triệt\s*Lộ|Tuần\s*Triệt/gi, 'nhịp chậm lại để rà soát kỹ trước khi bước tiếp'],
  [/Đại\s*Hạn|Đại\s*Vận/gi, 'giai đoạn 10 năm hiện tại'],
  [/Lưu\s*Niên/gi, 'vận trình trong năm nay'],
  [/Tiểu\s*Hạn/gi, 'nhịp diễn biến cá nhân trong năm'],
  [/Tam\s*Không/gi, 'tư duy thoáng và ít bị ràng buộc bởi lối mòn'],
  [/Tứ\s*Linh/gi, 'sự trợ lực tốt và phong thái chững chạc'],
  [/Cát\s*tinh/gi, 'yếu tố thuận lợi'],
  [/Sát\s*tinh|Hung\s*tinh/gi, 'áp lực thử thách'],
  [/Bản\s*Mệnh/gi, 'nền tảng cá nhân'],
  [/Cung\s*Quan\s*Lộc|Quan\s*Lộc/gi, 'công việc và sự nghiệp'],
  [/Cung\s*Tài\s*Bạch|Tài\s*Bạch/gi, 'tài chính và dòng tiền'],
  [/Cung\s*Phu\s*Thê|Phu\s*Thê/gi, 'chuyện tình cảm'],
  [/Cung\s*Tật\s*Ách|Tật\s*Ách/gi, 'sức khỏe và nhịp sinh hoạt'],
  [/Cung\s*Thiên\s*Di|Thiên\s*Di/gi, 'môi trường bên ngoài và giao tiếp xã hội'],
  [/Cung\s*Phúc\s*Đức|Phúc\s*Đức/gi, 'đời sống tinh thần'],
  [/Cung\s*Điền\s*Trạch|Điền\s*Trạch/gi, 'nhà cửa và tài sản ổn định'],
  [/Cung\s*Mệnh/gi, 'tính cách cốt lõi'],
  [/\((?:Miếu|Vượng|Đắc|Bình|Hãm)\)/gi, ''],
  [/Bát\s*Tự\s*Nhật\s*Chủ/gi, 'thể trạng nền tự nhiên'],
  [/Nhật\s*Chủ/gi, 'thể trạng nền'],
  [/\s*\(\d{1,3}\/100(?:\s*[·•-][^)]*)?\)/g, ''],
  [/\b\d{1,3}\/100\b/g, ''],
  [/(?:Kim\s*tứ\s*cục|Mộc\s*tam\s*cục|Thủy\s*nhị\s*cục|Hỏa\s*lục\s*cục|Thổ\s*ngũ\s*cục)/gi, 'nhịp vận hành tự nhiên của bạn'],
];

function ensureSentence(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').replace(/\s+([,.;!?])/g, '$1').trim();
  if (!cleaned) return '';
  const capitalized = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  return /[.!?]$/.test(capitalized) ? capitalized : `${capitalized}.`;
}

/**
 * Deterministically converts dense classical/Hán-Việt astrology wording into calm, everyday Vietnamese.
 * Preserves semantic meaning without inventing facts outside the computed bundle.
 */
export function translateToPlainVi(raw: string): string {
  if (!raw || !raw.trim()) return '';
  let result = raw;
  for (const [pattern, replacement] of HAN_VIET_REPLACEMENTS) {
    result = result.replace(pattern, replacement);
  }
  result = result
    .replace(/\(\s*\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;!?])/g, '$1')
    .trim();
  return ensureSentence(result);
}

function getEffectiveMajorStars(palace: WebPalaceViewModel): readonly WebStarViewModel[] {
  return palace.majorStars.length > 0 ? palace.majorStars : palace.borrowedMajorStars;
}

function describePalaceStarsEveryday(palace: WebPalaceViewModel): {
  everydayTrait: string;
  workHabit: string;
  trigger?: string;
} {
  const stars = getEffectiveMajorStars(palace);
  const matchedSymbols = stars
    .map((s) => STAR_EVERYDAY_SYMBOLISM[s.name])
    .filter((sym): sym is NonNullable<typeof sym> => Boolean(sym));
  const [firstSymbol, secondSymbol] = matchedSymbols;

  if (firstSymbol && secondSymbol) {
    return {
      everydayTrait: `${firstSymbol.everydayVi}, đồng thời ${secondSymbol.everydayVi}`,
      workHabit: `${firstSymbol.workHabitVi} kết hợp ${secondSymbol.workHabitVi}`,
      trigger: firstSymbol.triggerVi ?? secondSymbol.triggerVi,
    };
  }
  if (firstSymbol) {
    return {
      everydayTrait: firstSymbol.everydayVi,
      workHabit: firstSymbol.workHabitVi,
      trigger: firstSymbol.triggerVi,
    };
  }
  return {
    everydayTrait: 'linh hoạt thích nghi theo hoàn cảnh và biết quan sát trước khi quyết định',
    workHabit: 'phối hợp linh hoạt và học nhanh từ môi trường thực tế',
  };
}

function toneFromScore(score?: number | null): { tone: PlainCardTone; label: string } {
  if (typeof score !== 'number' || !Number.isFinite(score)) {
    return { tone: 'steady', label: 'Ổn định, bền nhịp' };
  }
  if (score >= 70) {
    return { tone: 'good', label: 'Đang thuận đà' };
  }
  if (score >= 54) {
    return { tone: 'steady', label: 'Ổn định, bền nhịp' };
  }
  return { tone: 'mindful', label: 'Cần giữ cân bằng' };
}

function formatRawMajorStars(palace: WebPalaceViewModel): string {
  if (palace.majorStars.length > 0) {
    return palace.majorStars
      .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}${s.sihuaTransform ? ` · ${s.sihuaTransform}` : ''}`)
      .join(', ');
  }
  if (palace.borrowedMajorStars.length > 0) {
    const borrowed = palace.borrowedMajorStars
      .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`)
      .join(', ');
    return `Vô Chính Diệu (mượn ${borrowed})`;
  }
  return 'Vô Chính Diệu';
}

function findPalace(sheet: WebZiweiSheetViewModel, name: string, fallbackOffset: number): WebPalaceViewModel | undefined {
  const safeIdx = ((sheet.menhBranch + fallbackOffset) % 12 + 12) % 12;
  return (
    sheet.palacesByBranch.find((p) => p.palaceName === name) ??
    sheet.palacesByBranch[safeIdx] ??
    sheet.palacesByBranch[0]
  );
}

function findScore(
  scores: readonly WebExpertPalaceScore[] | undefined,
  palace?: WebPalaceViewModel,
): WebExpertPalaceScore | undefined {
  if (!palace) return undefined;
  return scores?.find((s) => s.branchIndex === palace.branchIndex);
}

function findChapter(
  chapters: readonly WebExpertChapter[] | undefined,
  id: WebExpertChapter['id'],
): WebExpertChapter | undefined {
  return chapters?.find((c) => c.id === id);
}

function buildLifeCard(params: {
  id: PlainLifeCardId;
  titleVi: string;
  palace: WebPalaceViewModel;
  score?: WebExpertPalaceScore;
  chapter?: WebExpertChapter;
  fallbackOneLine: string;
  fallbackDeep: readonly string[];
  fallbackDo: readonly string[];
  fallbackDont: readonly string[];
}): PlainLifeCard {
  const { id, titleVi, palace, score, chapter, fallbackOneLine, fallbackDeep, fallbackDo, fallbackDont } = params;
  const { tone, label } = toneFromScore(score?.annualScore ?? score?.score);
  const starTraits = describePalaceStarsEveryday(palace);

  const oneLineRaw = chapter?.layer1Practical?.bottomLineVi || '';
  const hasRawTechnicalHealthMetric =
    id === 'suc-khoe' && /(?:Bát\s*Tự|Nhật\s*Chủ|\d+\/100)/i.test(oneLineRaw);
  const oneLineSummaryVi =
    oneLineRaw && !hasRawTechnicalHealthMetric
      ? translateToPlainVi(oneLineRaw)
      : ensureSentence(fallbackOneLine);

  const chapterParagraphs = (chapter?.layer1Practical?.paragraphsVi ?? [])
    .slice(0, 2)
    .map((p) => translateToPlainVi(p))
    .filter(Boolean);

  const everydayLead =
    id === 'su-nghiep'
      ? `Trong công việc, điểm mạnh tự nhiên của bạn nằm ở khả năng ${starTraits.workHabit}.`
      : id === 'tien-bac'
        ? `Về tiền bạc, bạn thường tạo sự an tâm tốt nhất khi đi theo nhịp ${starTraits.everydayTrait}.`
        : id === 'tinh-cam'
          ? `Trong chuyện tình cảm, bạn thường thể hiện sự gắn bó qua nét ${starTraits.everydayTrait}.`
          : `Về sức khỏe và sinh hoạt, cơ thể bạn phản ứng rõ nhất với nhịp sống ${starTraits.everydayTrait}.`;

  const deepParagraphsVi =
    chapterParagraphs.length > 0
      ? [ensureSentence(everydayLead), ...chapterParagraphs]
      : [ensureSentence(everydayLead), ...fallbackDeep.map(ensureSentence)];

  const doListVi =
    chapter && (chapter.layer1Practical?.doListVi?.length ?? 0) > 0
      ? chapter.layer1Practical.doListVi.slice(0, 3).map(translateToPlainVi)
      : fallbackDo.map(ensureSentence);

  const dontListVi =
    chapter && (chapter.layer1Practical?.dontListVi?.length ?? 0) > 0
      ? chapter.layer1Practical.dontListVi.slice(0, 2).map(translateToPlainVi)
      : fallbackDont.map(ensureSentence);

  return {
    id,
    titleVi,
    tone,
    toneLabelVi: label,
    oneLineSummaryVi,
    deepParagraphsVi,
    doListVi,
    dontListVi,
    scholarlyBasis: {
      palaceName: palace.palaceName,
      branchVi: palace.branchVi,
      branchIndex: palace.branchIndex,
      majorStarsLabel: formatRawMajorStars(palace),
      scoreLabel: score ? `${score.score}/100 · ${score.tierVi}` : undefined,
      rawSummaryVi: score?.summaryVi || chapter?.layer1Practical?.bottomLineVi || '',
      matchedPatterns: (chapter?.layer2Evidence?.matchedPatterns ?? []).slice(0, 3),
      citations: (chapter?.layer2Evidence?.classicalCitations ?? []).slice(0, 3),
    },
  };
}

function getSiloLabelVi(silo: WebZiweiSheetViewModel['silo']): string {
  if (silo === 'bac-phai-phi-tinh') return 'Bắc Phái Phi Tinh';
  if (silo === 'toan-thu') return 'Tử Vi Đẩu Số Toàn Thư';
  return 'Tử Vi Nam Phái Việt Nam';
}

export function buildPlainReadingModel(
  bundle: WebFullBundle,
  profile: BirthProfileState,
): PlainReadingModel {
  const { activeSheet, expertReport, bazi } = bundle;
  const menhPalace = activeSheet.palacesByBranch[activeSheet.menhBranch] ?? activeSheet.palacesByBranch[0];
  const quanPalace = findPalace(activeSheet, 'Quan Lộc', 4) ?? menhPalace;
  const taiPalace = findPalace(activeSheet, 'Tài Bạch', 8) ?? menhPalace;
  const phuThePalace = findPalace(activeSheet, 'Phu Thê', 10) ?? menhPalace;
  const tatAchPalace = findPalace(activeSheet, 'Tật Ách', 5) ?? menhPalace;
  if (!menhPalace || !quanPalace || !taiPalace || !phuThePalace || !tatAchPalace) {
    const profileName = profile.fullName.trim() || 'Lá số của bạn';
    const focusYear = profile.targetYear ?? new Date().getFullYear();
    return {
      profileLabelVi: profileName,
      contextMetaVi: `${profile.gender === 'male' ? 'Nam' : 'Nữ'} · Xem năm ${focusYear}`,
      heroVerdictVi: 'Cần xác nhận khung giờ sinh để luận giải chi tiết 12 mảng đời sống.',
      heroSubtitleVi: 'Hoàn tất bài khảo giờ sinh ngắn để mở đầy đủ bản đọc cá nhân hóa.',
      keyTakeawaysVi: [
        'Bản đồ 12 cung thay đổi theo từng khung 2 tiếng trong ngày.',
        'Bạn vẫn có thể xem trước Bát Tự theo ngày sinh trong mục Công cụ.',
        'Khảo giờ sinh giúp khoanh vùng chính xác chỉ trong vài phút.',
      ],
      primaryFocus: {
        kickerVi: `BƯỚC TIẾP THEO · NĂM ${focusYear}`,
        titleVi: 'Xác nhận lại khung giờ sinh gần đúng nhất',
        bodyVi: 'Trả lời vài câu hỏi ngắn về thói quen và cột mốc đã qua để khóa giờ sinh.',
        timingHintVi: 'Mất khoảng 2 phút.',
      },
      lifeCards: [],
      overallScholarlyBasis: {
        siloLabelVi: getSiloLabelVi(activeSheet.silo),
        cucMenhRawVi: activeSheet.cucNameVi || 'Chưa khóa giờ sinh',
        napAmVi: activeSheet.napAmVi || '',
        menhPalaceRawVi: 'Chưa khóa giờ sinh',
        daiHanRawVi: '',
        luuNienRawVi: '',
        rawHeadlineVi: '',
      },
    };
  }

  const scores = expertReport?.palaceScores;
  const chapters = expertReport?.chapters;
  const menhScore = findScore(scores, menhPalace);
  const quanScore = findScore(scores, quanPalace);
  const taiScore = findScore(scores, taiPalace);
  const phuTheScore = findScore(scores, phuThePalace);
  const tatAchScore = findScore(scores, tatAchPalace);

  const menhTraits = describePalaceStarsEveryday(menhPalace);
  const focusYear =
    activeSheet.luuNienSummary?.targetYear ??
    expertReport?.targetYear ??
    profile.targetYear ??
    new Date().getFullYear();
  const nominalAge =
    activeSheet.luuNienSummary?.nominalAge ??
    expertReport?.nominalAge ??
    Math.max(1, focusYear - profile.year + 1);

  const currentDaiHan = expertReport?.daiHanRoadmap?.find((d) => d.isCurrent);
  const daiHanToneText =
    currentDaiHan?.tone === 'BUT_PHA'
      ? 'đang ở giai đoạn thuận đà để mở rộng và khẳng định mình'
      : currentDaiHan?.tone === 'THU_THACH'
        ? 'đang ở giai đoạn cần đi chắc, giữ sức và ưu tiên chiều sâu'
        : 'đang ở giai đoạn tích lũy đều đặn để xây nền dài hạn';

  const heroVerdictVi = ensureSentence(
    `Bạn là người có nét ${menhTraits.everydayTrait}, và ${daiHanToneText}`,
  );

  const activeLifeScope = currentDaiHan
    ? PALACE_LIFE_MEANING[currentDaiHan.palaceName]?.label.toLowerCase() ?? 'nhịp sống hiện tại'
    : 'nhịp sống hiện tại';

  const heroSubtitleVi = ensureSentence(
    `Năm ${focusYear} (${nominalAge} tuổi), trọng tâm lớn nhất xoay quanh ${activeLifeScope} và cách bạn chọn ưu tiên đúng việc`,
  );

  // Build 4 life cards first so we can identify strongest / mindful pillars deterministically
  const lifeCards: PlainLifeCard[] = [
    buildLifeCard({
      id: 'su-nghiep',
      titleVi: 'Sự nghiệp',
      palace: quanPalace,
      score: quanScore,
      chapter: findChapter(chapters, 'su-nghiep'),
      fallbackOneLine: `Công việc tiến vững nhất khi bạn phát huy thế mạnh ${describePalaceStarsEveryday(quanPalace).workHabit}.`,
      fallbackDeep: [
        'Bạn phù hợp với môi trường có mục tiêu rõ ràng, đánh giá bằng kết quả thực tế hơn là hình thức.',
        'Khi tập trung hoàn thành dứt điểm từng đầu việc quan trọng, uy tín của bạn sẽ tăng lên rất tự nhiên.',
      ],
      fallbackDo: [
        'Chọn 1–2 kỹ năng cốt lõi để đào sâu thành lợi thế lâu dài',
        'Đặt mốc hoàn thành cụ thể cho từng dự án thay vì làm dàn trải',
      ],
      fallbackDont: [
        'Tránh ôm quá nhiều đầu việc cùng lúc làm giảm chất lượng quyết định',
      ],
    }),
    buildLifeCard({
      id: 'tien-bac',
      titleVi: 'Tiền bạc',
      palace: taiPalace,
      score: taiScore,
      chapter: findChapter(chapters, 'tai-san'),
      fallbackOneLine: 'Tài chính bền vững khi ưu tiên dòng tiền thực chất, tích lũy đều và giữ quỹ dự phòng rõ ràng.',
      fallbackDeep: [
        'Tiền bạc của bạn thường đến tốt nhất qua năng lực chuyên môn và sự tin cậy tích lũy theo thời gian.',
        'Mỗi khi đứng trước quyết định chi lớn hoặc đầu tư, kiểm tra lại khả năng chịu rủi ro sẽ giúp bạn luôn chủ động.',
      ],
      fallbackDo: [
        'Tách riêng khoản tiết kiệm/tích lũy cố định trước khi chi tiêu linh hoạt',
        'Rà soát hợp đồng, điều khoản và chi phí ẩn trước khi cam kết tài chính',
      ],
      fallbackDont: [
        'Tránh quyết định tài chính vội vàng theo cảm xúc hoặc lời rủ rê ngắn hạn',
      ],
    }),
    buildLifeCard({
      id: 'tinh-cam',
      titleVi: 'Tình cảm',
      palace: phuThePalace,
      score: phuTheScore,
      chapter: findChapter(chapters, 'tinh-duyen'),
      fallbackOneLine: 'Sự gắn kết bền lâu đến từ việc nói thẳng điều mình nghĩ một cách nhẹ nhàng và tôn trọng khoảng riêng của nhau.',
      fallbackDeep: [
        'Trong mối quan hệ, bạn coi trọng sự chân thành, tin cậy và cảm giác cùng chung nhịp sống hơn là lời hứa hoa mỹ.',
        'Khi xảy ra khác biệt, lắng nghe hết ý đối phương trước khi phản hồi sẽ giúp gỡ nút thắt rất nhanh.',
      ],
      fallbackDo: [
        'Duy trì những cuộc trò chuyện ngắn, đều đặn về mong muốn và kế hoạch chung',
        'Chủ động nói rõ nhu cầu cá nhân thay vì để đối phương tự đoán',
      ],
      fallbackDont: [
        'Tránh im lặng kéo dài hoặc tranh đúng sai lúc cả hai đang mệt mỏi',
      ],
    }),
    buildLifeCard({
      id: 'suc-khoe',
      titleVi: 'Sức khỏe',
      palace: tatAchPalace,
      score: tatAchScore,
      chapter: findChapter(chapters, 'suc-khoe'),
      fallbackOneLine: bazi?.dieuHauSummaryVi
        ? translateToPlainVi(bazi.dieuHauSummaryVi)
        : 'Giữ giờ ngủ đều, vận động nhẹ mỗi ngày và xả bớt căng thẳng đầu óc là chìa khóa giữ bền thể lực.',
      fallbackDeep: [
        'Cơ thể bạn nhạy cảm với tình trạng thức khuya kéo dài hoặc làm việc quá tải mà quên nghỉ giữa giờ.',
        'Những điều chỉnh nhỏ nhưng đều đặn về giấc ngủ, nước uống và vận động sẽ mang lại cải thiện rõ rệt hơn các đợt cố sức ngắn hạn.',
      ],
      fallbackDo: [
        'Giữ giờ ngủ và bữa ăn ổn định, đặc biệt trong những tuần công việc dày',
        'Dành 20–30 phút vận động nhẹ hoặc đi bộ mỗi ngày để giải tỏa áp lực',
      ],
      fallbackDont: [
        'Tránh bỏ qua các dấu hiệu mệt mỏi kéo dài và dùng caffeine thay cho giấc ngủ',
      ],
    }),
  ];

  // Deterministic 3 key takeaways
  const rankedCards = [
    { card: lifeCards[0]!, score: quanScore?.score ?? 60 },
    { card: lifeCards[1]!, score: taiScore?.score ?? 60 },
    { card: lifeCards[2]!, score: phuTheScore?.score ?? 60 },
    { card: lifeCards[3]!, score: tatAchScore?.score ?? 60 },
  ].sort((a, b) => b.score - a.score);

  const strongestCard = rankedCards[0]!.card;
  const mindfulCard = rankedCards[rankedCards.length - 1]!.card;

  const takeaway1 = ensureSentence(
    `Điểm mạnh cốt lõi của bạn là ${menhTraits.workHabit}`,
  );
  const takeaway2 = ensureSentence(
    `Mảng đang có nền tảng tốt nhất là ${strongestCard.titleVi.toLowerCase()}: ${strongestCard.oneLineSummaryVi.replace(/\.$/, '').charAt(0).toLowerCase()}${strongestCard.oneLineSummaryVi.replace(/\.$/, '').slice(1)}`,
  );
  const alertPlain = expertReport?.headline?.tuHuyetAlert?.remedyVi
    ? translateToPlainVi(expertReport.headline.tuHuyetAlert.remedyVi)
    : `Điểm nên giữ nhịp đều là ${mindfulCard.titleVi.toLowerCase()}: chủ động đi từng bước chắc chắn để tránh áp lực dồn cuối kỳ.`;
  const takeaway3 = ensureSentence(
    menhTraits.trigger
      ? `Lưu ý nhỏ để nhẹ đầu hơn: ${menhTraits.trigger}; hãy ưu tiên trao đổi rõ ràng và giữ nhịp nghỉ hợp lý`
      : alertPlain,
  );

  // 1 Primary Focus Action
  const annualSummary = expertReport?.annualTransitSummary;
  const brightestMonth = annualSummary?.brightestMonths?.[0];
  const defensiveMonth = annualSummary?.defensiveMonths?.[0];
  const primaryFocusTitle =
    currentDaiHan?.tone === 'BUT_PHA'
      ? `Tận dụng đà năm ${focusYear} để chốt 1 mục tiêu quan trọng nhất`
      : currentDaiHan?.tone === 'THU_THACH'
        ? `Giữ nền thật chắc và giảm bớt việc dàn trải trong năm ${focusYear}`
        : `Tập trung tích lũy chiều sâu cho mảng ${strongestCard.titleVi.toLowerCase()} trong năm ${focusYear}`;

  const primaryFocusBody =
    strongestCard.doListVi[0] ??
    'Chọn một mục tiêu rõ ràng nhất trong 3 tháng tới, chia thành các bước nhỏ hàng tuần và hoàn thành dứt điểm trước khi mở việc mới.';

  const timingParts: string[] = [];
  if (brightestMonth) {
    timingParts.push(`Tháng ${brightestMonth.lunarMonth} âm lịch thuận lợi để đẩy tiến độ`);
  }
  if (defensiveMonth) {
    timingParts.push(`tháng ${defensiveMonth.lunarMonth} âm lịch nên đi chậm và rà kỹ`);
  }
  const timingHintVi =
    timingParts.length > 0
      ? ensureSentence(timingParts.join('; '))
      : `Ưu tiên giữ nhịp đều trong suốt năm ${focusYear} và rà lại mục tiêu mỗi quý.`;

  const profileName = profile.fullName.trim() || 'Lá số của bạn';
  const genderLabel = profile.gender === 'male' ? 'Nam' : 'Nữ';

  return {
    profileLabelVi: profileName,
    contextMetaVi: `${genderLabel} · ${nominalAge} tuổi · Xem năm ${focusYear}`,
    heroVerdictVi,
    heroSubtitleVi,
    keyTakeawaysVi: [takeaway1, takeaway2, takeaway3],
    primaryFocus: {
      kickerVi: `1 VIỆC NÊN TẬP TRUNG NHẤT · NĂM ${focusYear}`,
      titleVi: primaryFocusTitle,
      bodyVi: primaryFocusBody,
      timingHintVi,
    },
    lifeCards,
    overallScholarlyBasis: {
      siloLabelVi: getSiloLabelVi(activeSheet.silo),
      cucMenhRawVi:
        expertReport?.headline?.cucMenhPlainVi ||
        `${activeSheet.cucNameVi} · Bản mệnh ${activeSheet.napAmVi}`,
      napAmVi: activeSheet.napAmVi,
      menhPalaceRawVi: `Cung Mệnh tại ${menhPalace.stemVi} ${menhPalace.branchVi}: ${formatRawMajorStars(menhPalace)}${menhScore ? ` (${menhScore.score}/100 · ${menhScore.tierVi})` : ''}`,
      daiHanRawVi: currentDaiHan
        ? `Đại Hạn ${currentDaiHan.startAge}–${currentDaiHan.endAge} tuổi tại cung ${currentDaiHan.palaceName} (${currentDaiHan.branchVi})`
        : `Đang xem vận trình năm ${focusYear}`,
      luuNienRawVi: activeSheet.luuNienSummary
        ? `Lưu Niên ${activeSheet.luuNienSummary.yearCanChiVi} (${focusYear}) nhập cung ${activeSheet.palacesByBranch[activeSheet.luuNienSummary.luuNienPalaceBranch]?.palaceName ?? ''}`
        : `Năm xem: ${focusYear}`,
      rawHeadlineVi: expertReport?.headline?.oneMinuteVerdictVi || '',
    },
  };
}

/**
 * Generates plain-Vietnamese meaning for any of the 12 palaces (used in Tier 2 Dual-Layer Palace Sheet).
 */
export function buildPalacePlainSummary(
  palace: WebPalaceViewModel,
  palaceScore?: WebExpertPalaceScore | null,
): PalacePlainSummary {
  const lifeInfo = PALACE_LIFE_MEANING[palace.palaceName] ?? {
    label: palace.palaceName,
    scope: 'một khía cạnh riêng trong đời sống của bạn',
  };
  const { tone, label } = toneFromScore(palaceScore?.annualScore ?? palaceScore?.score);
  const starTraits = describePalaceStarsEveryday(palace);
  const effectiveStars = getEffectiveMajorStars(palace);

  const sihuaNotes: string[] = [];
  for (const st of [...effectiveStars, ...palace.minorStars]) {
    if (st.sihuaTransform === 'Hóa Lộc') {
      sihuaNotes.push('Có điểm hanh thông tự nhiên, dễ mở ra cơ hội thuận lợi.');
    } else if (st.sihuaTransform === 'Hóa Quyền') {
      sihuaNotes.push('Có xu hướng chủ động cầm trịch và muốn tự quyết rõ ràng.');
    } else if (st.sihuaTransform === 'Hóa Khoa') {
      sihuaNotes.push('Dễ giữ được uy tín và tìm ra cách xử lý êm đẹp khi có việc phát sinh.');
    } else if (st.sihuaTransform === 'Hóa Kỵ') {
      sihuaNotes.push('Có điểm cần thận trọng để tránh lo nghĩ nhiều hoặc hiểu lầm không đáng có.');
    }
  }
  const uniqueSihua = Array.from(new Set(sihuaNotes)).slice(0, 2);

  const traits: string[] = [
    ensureSentence(`Nét nổi bật: ${starTraits.everydayTrait}`),
    ensureSentence(`Cách xử lý quen thuộc: ${starTraits.workHabit}`),
    ...uniqueSihua,
  ];
  if (palace.tuanTrung || palace.trietLo) {
    traits.push('Giai đoạn đầu thường cần thêm chút kiên nhẫn và kiểm tra kỹ trước khi đi nhanh.');
  }

  const overview = palaceScore?.summaryVi
    ? translateToPlainVi(palaceScore.summaryVi)
    : ensureSentence(
        `Phần này phản ánh ${lifeInfo.scope}. Xu hướng tự nhiên của bạn ở đây là ${starTraits.everydayTrait}`,
      );

  const actionTipVi =
    tone === 'mindful'
      ? `Nên đi chậm lại một nhịp ở mảng ${lifeInfo.label.toLowerCase()}, giữ mọi trao đổi rõ ràng và ưu tiên sự bền vững.`
      : tone === 'good'
        ? `Đây là vùng năng lượng khá thuận lợi — bạn có thể chủ động đầu tư thời gian để phát huy rõ hơn.`
        : `Giữ nếp đều đặn và tránh thay đổi quá đột ngột sẽ giúp mảng ${lifeInfo.label.toLowerCase()} ổn định lâu dài.`;

  return {
    palaceTitlePlainVi: lifeInfo.label,
    toneLabelVi: label,
    tone,
    everydayOverviewVi: overview,
    everydayTraitsVi: traits.slice(0, 4),
    actionTipVi,
  };
}
