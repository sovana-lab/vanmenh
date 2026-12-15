import { chartPalaceGuide } from './palaceGuide';
import { relationshipAdvice } from './relationshipAdvice';
import { hasPrimarySatPlacement, hasReviewedTopicPlacement, reviewedTopicContext } from './reviewedTopicContext';
import { cueFor, suggestions } from './readingCopy';
import { STAR_EVERYDAY_SYMBOLISM } from '../../lib/everydaySymbolism';
import type { BirthProfileState } from '../../lib/urlState';
import type {
  WebExpertChapter,
  WebExpertCitation,
  WebExpertPalaceScore,
  WebFullBundle,
  WebPalaceViewModel,
  WebStarViewModel,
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
  readonly sourceNoteVi?: string;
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
  readonly takeawayVi?: string;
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
  readonly keyTakeawaysVi: readonly string[];
  readonly primaryFocus: {
    readonly kickerVi: string;
    readonly titleVi: string;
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
    return { tone: 'steady', label: 'Chưa có điểm' };
  }
  if (score >= 70) {
    return { tone: 'good', label: 'Có điểm thuận lợi' };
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

const topics = [
  {
    id: 'su-nghiep', title: 'Sự nghiệp', palace: 'Quan Lộc', chapter: 'su-nghiep', key: 'work',
    question: 'Trong lần làm việc gần nhất, phần nào khiến bạn muốn tự tay làm lại?',
    try: 'Chọn một việc đã hoàn thành và hỏi người nhận xem điều gì hữu ích nhất.',
    avoid: 'Nhận thêm phần việc khi hai bên chưa rõ ai chịu trách nhiệm.',
  },
  {
    id: 'tien-bac', title: 'Tiền bạc', palace: 'Tài Bạch', chapter: 'tai-san', key: 'money',
    question: 'Khoản nào trong tuần qua khác nhiều nhất so với điều bạn dự tính?',
    try: 'Ghi số tiền bạn định chi bên cạnh số tiền thực trả cho lần mua tiếp theo.',
    avoid: 'Đồng ý chia tiền khi chưa rõ tổng chi phí.',
  },
  {
    id: 'tinh-cam', title: 'Tình cảm', palace: 'Phu Thê', chapter: 'tinh-duyen', key: 'love',
    question: 'Chưa đủ căn cứ để đưa lời khuyên riêng về tình cảm.',
  },
  {
    id: 'suc-khoe', title: 'Sức khỏe', palace: 'Tật Ách', chapter: 'suc-khoe', key: 'rest',
    question: 'Bạn muốn dành khoảng thời gian nào trong ngày cho riêng mình?',
    try: 'Chọn một việc có thể để sang hôm sau nếu lịch hôm nay đã kín.',
    avoid: 'Dùng lá số để tự đánh giá tình trạng sức khỏe.',
  },
] as const;

function natalLabel(score?: WebExpertPalaceScore) {
  return score && Number.isFinite(score.score) ? `Gốc ${score.score}/100 · ${score.tierVi}` : undefined;
}

function buildReviewedTopicCard(
  id: 'su-nghiep' | 'tinh-cam',
  palace: WebPalaceViewModel,
  useTanBien: boolean,
  score?: WebExpertPalaceScore,
): PlainLifeCard {
  const reading = reviewedTopicContext(palace, useTanBien);
  const { tone, label } = toneFromScore(reading ? score?.score : undefined);
  return {
    id,
    titleVi: id === 'su-nghiep' ? 'Sự nghiệp' : 'Tình cảm',
    tone,
    toneLabelVi: reading && natalLabel(score) ? label : 'Cần xét thêm căn cứ',
    oneLineSummaryVi: reading?.summary ?? 'Chưa đủ căn cứ để luận riêng phần này.',
    deepParagraphsVi: reading ? [reading.reading] : [],
    doListVi: [],
    dontListVi: [],
    scholarlyBasis: {
      palaceName: palace.palaceName,
      branchVi: palace.branchVi,
      branchIndex: palace.branchIndex,
      majorStarsLabel: formatRawMajorStars(palace),
      scoreLabel: natalLabel(score),
      rawSummaryVi: '',
      ...(reading ? { sourceNoteVi: reading.sourceNoteVi } : {}),
      matchedPatterns: [],
      citations: [],
    },
  };
}

function buildRelationshipCard(
  palace: WebPalaceViewModel,
  useTanBien: boolean,
  score?: WebExpertPalaceScore,
): PlainLifeCard {
  const advice = relationshipAdvice(palace, useTanBien);
  if (hasPrimarySatPlacement(palace) || (!advice && hasReviewedTopicPlacement(palace))) {
    return buildReviewedTopicCard('tinh-cam', palace, useTanBien, score);
  }
  const { tone, label } = toneFromScore(score?.score);
  const byName = (a: WebStarViewModel, b: WebStarViewModel) => a.name.localeCompare(b.name, 'vi');
  return {
    id: 'tinh-cam',
    titleVi: 'Tình cảm',
    tone,
    toneLabelVi: advice && natalLabel(score) ? label : 'Cần xét thêm căn cứ',
    oneLineSummaryVi: advice?.summary ?? 'Chưa đủ căn cứ để đưa lời khuyên riêng về tình cảm.',
    ...(advice?.takeaway ? { takeawayVi: advice.takeaway } : {}),
    deepParagraphsVi: advice ? [advice.reading] : [],
    doListVi: advice?.try ? [advice.try] : [],
    dontListVi: advice?.avoid ? [advice.avoid] : [],
    scholarlyBasis: {
      palaceName: palace.palaceName,
      branchVi: palace.branchVi,
      branchIndex: palace.branchIndex,
      majorStarsLabel: formatRawMajorStars({
        ...palace,
        majorStars: [...palace.majorStars].sort(byName),
        borrowedMajorStars: [...palace.borrowedMajorStars].sort(byName),
      }),
      scoreLabel: natalLabel(score),
      rawSummaryVi: '',
      ...(advice ? { sourceNoteVi: advice.sourceNoteVi } : {}),
      matchedPatterns: [],
      citations: [],
    },
  };
}

function buildLifeCard(
  topic: Exclude<typeof topics[number], { id: 'tinh-cam' }>,
  palace: WebPalaceViewModel,
  chart: readonly WebPalaceViewModel[],
  score?: WebExpertPalaceScore,
  chapter?: WebExpertChapter,
): PlainLifeCard {
  const cue = cueFor(palace);
  const relation = chartPalaceGuide(palace, chart);
  const observation = topic.key !== 'rest' && cue ? cue[topic.key] : undefined;
  const { tone, label } = toneFromScore(score?.score);
  return {
    id: topic.id,
    titleVi: topic.title,
    tone: relation.mixed && !relation.linkedOnly ? 'mindful' : tone,
    toneLabelVi: relation.linkedOnly ? 'Cần xét thêm hoàn cảnh' : relation.mixed ? (relation.relationship ? 'Cần lưu ý khi bất đồng' : 'Cần xem thêm điều kiện') : topic.key === 'rest' ? 'Nhịp sinh hoạt' : natalLabel(score) ? label : 'Gợi ý để tự đối chiếu',
    oneLineSummaryVi: cue ? suggestions[cue.approach][topic.key] : topic.question,
    takeawayVi: observation,
    deepParagraphsVi: relation.mixed ? [relation.overview, relation.caution] : [cue ? topic.question : 'Chưa đủ dữ liệu để nhận xét riêng về phần này.'],
    doListVi: [topic.try],
    dontListVi: [topic.avoid],
    scholarlyBasis: {
      palaceName: palace.palaceName,
      branchVi: palace.branchVi,
      branchIndex: palace.branchIndex,
      majorStarsLabel: formatRawMajorStars(palace),
      scoreLabel: natalLabel(score),
      rawSummaryVi: score?.summaryVi ?? '',
      matchedPatterns: (chapter?.layer2Evidence?.matchedPatterns ?? []).slice(0, 3),
      citations: (chapter?.layer2Evidence?.classicalCitations ?? []).slice(0, 3),
    },
  };
}

export function needsDateOnlyReading(bundle: WebFullBundle) {
  return bundle.activeSheet.isInvariantMasked || bundle.effectiveShichenBranch === null ||
    bundle.expertReport?.mode === 'INVARIANT_ONLY' || bundle.activeSheet.palacesByBranch.length < 12;
}

const images = { Kim: 'kim loại', Mộc: 'cây', Thủy: 'nước', Hỏa: 'lửa', Thổ: 'đất' };

export function dateOnlySymbols(bundle: WebFullBundle) {
  // Do not use the hour, strength, forecasts or unstructured report strings here.
  return (['Năm', 'Tháng', 'Ngày'] as const).flatMap((role, i) => {
    const pillar = bundle.bazi?.pillars?.[i];
    if (!pillar || pillar.roleVi !== role || pillar.stemElement === '—' || pillar.branchElement === '—') return [];
    const first = images[pillar.stemElement];
    const second = images[pillar.branchElement];
    if (!first || !second) return [];
    const label = pillar.stemVi && pillar.branchVi && pillar.stemVi !== '—' && pillar.branchVi !== '—'
      ? `${pillar.stemVi} ${pillar.branchVi}` : undefined;
    return [{ role, label, image: first === second ? `cả hai đều là ${first}` : `${first} và ${second}` }];
  });
}

export function buildPlainReadingModel(
  bundle: WebFullBundle,
  profile: BirthProfileState,
): PlainReadingModel {
  const { activeSheet, expertReport } = bundle;
  const palaces = needsDateOnlyReading(bundle) ? [] : activeSheet.palacesByBranch;
  const menh = palaces.find((p) => p.palaceName === 'Mệnh');
  const cue = menh && cueFor(menh);
  const scoreFor = (palace: WebPalaceViewModel) => expertReport?.palaceScores?.find(
    (score) => score.branchIndex === palace.branchIndex && score.palaceName === palace.palaceName,
  );
  const lifeCards = topics.flatMap((topic) => {
    const palace = palaces.find((p) => p.palaceName === topic.palace);
    if (!palace) return [];
    const score = scoreFor(palace);
    if (topic.id === 'tinh-cam') return [buildRelationshipCard(palace, activeSheet.silo === 'nam-phai', score)];
    if (topic.id === 'su-nghiep' && hasReviewedTopicPlacement(palace)) {
      return [buildReviewedTopicCard('su-nghiep', palace, activeSheet.silo === 'nam-phai', score)];
    }
    const chapter = expertReport?.chapters?.find((entry) => entry.id === topic.chapter);
    return [buildLifeCard(topic, palace, palaces, score, chapter)];
  });

  const points = lifeCards.flatMap((card) => card.takeawayVi ? [card.takeawayVi] : []);
  const cycle = menh && expertReport?.daiHanRoadmap?.find((item) => item.isCurrent);
  const annual = menh && activeSheet.luuNienSummary;
  const annualPalace = annual && palaces.find((p) => p.branchIndex === annual.luuNienPalaceBranch);
  const menhScore = menh && natalLabel(scoreFor(menh));
  return {
    profileLabelVi: profile.fullName.trim() || 'Bạn',
    contextMetaVi: 'Theo ngày và giờ sinh',
    heroVerdictVi: cue?.portrait ?? 'Chưa đủ dữ liệu để đọc nét riêng của bạn.',
    heroSubtitleVi: cycle ? `Giai đoạn ${cycle.startYear}–${cycle.endYear} (${cycle.startAge}–${cycle.endAge} tuổi âm) gợi bạn nhìn lại ${PALACE_LIFE_MEANING[cycle.palaceName]?.label.toLowerCase().replace(' & ', ' và ') ?? 'những thay đổi trong cuộc sống'}.` : '',
    keyTakeawaysVi: points,
    primaryFocus: {
      kickerVi: 'Thử hôm nay',
      titleVi: cue?.action ?? 'Kiểm tra lại ngày và giờ sinh trong hồ sơ.',
    },
    lifeCards,
    overallScholarlyBasis: {
      siloLabelVi: activeSheet.siloLabelVi,
      cucMenhRawVi: menh ? expertReport?.headline?.cucMenhPlainVi || `${activeSheet.cucNameVi} · ${activeSheet.napAmVi}` : '',
      napAmVi: activeSheet.napAmVi,
      menhPalaceRawVi: menh ? `Cung Mệnh tại ${menh.stemVi} ${menh.branchVi}: ${formatRawMajorStars(menh)}${menhScore ? ` (${menhScore})` : ''}` : '',
      daiHanRawVi: cycle && menh ? `Đại Hạn ${cycle.startAge}–${cycle.endAge} tuổi tại cung ${cycle.palaceName} (${cycle.branchVi})` : '',
      luuNienRawVi: annual && annualPalace ? `Lưu Niên ${annual.yearCanChiVi} (${annual.targetYear}) nhập cung ${annualPalace.palaceName}` : '',
      rawHeadlineVi: menh ? expertReport?.headline?.oneMinuteVerdictVi || '' : '',
    },
  };
}

/**
 * Generates plain-Vietnamese meaning for any of the 12 palaces (used in Tier 2 Dual-Layer Palace Sheet).
 */
export function buildPalacePlainSummary(
  palace: WebPalaceViewModel,
  palaceScore?: WebExpertPalaceScore | null,
  chart: readonly WebPalaceViewModel[] = [],
): PalacePlainSummary {
  const lifeInfo = PALACE_LIFE_MEANING[palace.palaceName] ?? {
    label: palace.palaceName,
    scope: 'một khía cạnh riêng trong đời sống của bạn',
  };
  const { tone, label } = toneFromScore(palaceScore?.score);
  const { overview, question, caution, mixed, linkedOnly, relationship, action: actionTipVi } = chartPalaceGuide(palace, chart);
  const traits: string[] = [];
  if (caution) traits.push(caution);
  if (question) traits.push(question);
  if (palace.palaceName === 'Mệnh' && cueFor(palace)) {
    const { everydayTrait, trigger } = describePalaceStarsEveryday(palace);
    traits.unshift(ensureSentence(everydayTrait));
    if (trigger) traits.push(ensureSentence(trigger));
  }

  return {
    palaceTitlePlainVi: lifeInfo.label,
    toneLabelVi: linkedOnly ? 'Cần xét thêm hoàn cảnh' : mixed ? (relationship ? 'Cần lưu ý khi bất đồng' : 'Cần xem thêm điều kiện') : label,
    tone: mixed && !linkedOnly ? 'mindful' : tone,
    everydayOverviewVi: overview,
    everydayTraitsVi: traits.slice(0, 4),
    actionTipVi,
  };
}
