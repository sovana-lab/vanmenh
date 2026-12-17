import { useCallback, useEffect, useRef, useState } from 'react';
import './west.css';
import { EAST_STUDIO_PATH, navigateApp } from '../lib/router';
import { readStoredTheme } from '../lib/theme';
import { loadSavedProfiles, type BirthProfileState } from '../lib/urlState';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import {
  BODY_GLYPHS,
  BODY_LABELS,
  NatalWheelSvg,
  getWestAspectLabel,
  getWestBodyLabel,
  getWestHouseSystemLabel,
  getWestSignLabel,
} from './NatalWheelSvg';
import {
  fetchWestNatal,
  fetchWestSynastry,
  fetchWestTransits,
  fetchWestVedic,
  resolveIanaOffsetMinutes,
  WEST_CITY_PRESETS,
} from './westApi';
import {
  type JyotishAyanamsa,
  type JyotishChartResponse,
  type WestAnnualProfection,
  type WestAspect,
  type WestHouseSystem,
  type WestNatalRequest,
  type WestNatalResponse,
  type WestSignName,
  type WestSynastryResponse,
  type WestTransitsResponse,
  type WestZodiacMode,
} from './westTypes';

type WestMode = 'natal' | 'transits' | 'synastry' | 'vedic';
type WestTableTab = 'planets' | 'houses' | 'aspects' | 'dignities' | 'hellenistic';
type WestLang = 'en' | 'vi';

const SIGN_ORDER: readonly WestSignName[] = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];

const WEST_MODE_ITEMS: ReadonlyArray<{ id: WestMode; en: string; vi: string }> = [
  { id: 'natal', en: 'Natal Chart', vi: 'Bản Đồ Gốc' },
  { id: 'transits', en: 'Transits', vi: 'Quá Cảnh' },
  { id: 'synastry', en: 'Synastry & Composite', vi: 'Hợp Bàn & Trung Điểm' },
  { id: 'vedic', en: 'Vedic · Jyotish', vi: 'Vệ Đà · Jyotish' },
];

const WEST_TABLE_TABS: ReadonlyArray<{ id: WestTableTab; en: string; vi: string }> = [
  { id: 'planets', en: 'Planets', vi: 'Hành Tinh' },
  { id: 'houses', en: '12 Houses', vi: '12 Nhà' },
  { id: 'aspects', en: 'Aspects', vi: 'Góc Chiếu' },
  { id: 'dignities', en: 'Essential Dignities', vi: 'Phẩm Chất' },
  { id: 'hellenistic', en: 'Hellenistic', vi: 'Cổ Điển Hy Lạp' },
];

const JYOTISH_AYANAMSA_OPTIONS: ReadonlyArray<{ id: JyotishAyanamsa; label: string }> = [
  { id: 'sidereal_lahiri', label: 'Lahiri (Chitra Paksha)' },
  { id: 'sidereal_raman', label: 'B.V. Raman' },
  { id: 'sidereal_krishnamurti', label: 'Krishnamurti (KP)' },
  { id: 'sidereal_fagan_bradley', label: 'Fagan–Bradley' },
  { id: 'sidereal_true_citra', label: 'True Citra' },
];

const HOUSE_SYSTEM_OPTIONS: ReadonlyArray<{ id: WestHouseSystem; en: string; vi: string }> = [
  { id: 'placidus', en: 'Placidus', vi: 'Placidus' },
  { id: 'whole_sign', en: 'Whole Sign', vi: 'Toàn Cung (Whole Sign)' },
  { id: 'equal', en: 'Equal House', vi: 'Nhà Đều (Equal)' },
  { id: 'porphyry', en: 'Porphyry', vi: 'Porphyry' },
  { id: 'koch', en: 'Koch', vi: 'Koch' },
  { id: 'regiomontanus', en: 'Regiomontanus', vi: 'Regiomontanus' },
  { id: 'campanus', en: 'Campanus', vi: 'Campanus' },
  { id: 'alcabitius', en: 'Alcabitius', vi: 'Alcabitius' },
  { id: 'topocentric', en: 'Topocentric', vi: 'Tâm Địa Cầu (Topocentric)' },
];

const DIGNITY_TAG_LABELS_VI: Record<string, string> = {
  domicile: 'Chủ Cung (Domicile)',
  exaltation: 'Vượng Địa (Exaltation)',
  triplicity: 'Tam Hợp Nguyên Tố',
  egyptian_term: 'Giới Hạn Ai Cập',
  ptolemaic_term: 'Giới Hạn Ptolemy',
  decan: 'Thập Phân Cung (Decan)',
  detriment: 'Hãm Cung (Detriment)',
  fall: 'Suy Địa (Fall)',
  peregrine: 'Lưu Lạc (Peregrine)',
  mutual_reception: 'Hỗ Hoán',
  hayz: 'Đắc Thời Vị (Hayz)',
  cazimi: 'Tâm Nhật (Cazimi)',
  combust: 'Cháy Nhật (Combust)',
  under_beams: 'Dưới Ánh Nhật',
  joy: 'Hỷ Cung (Joy)',
  sect_light: 'Quang Tinh Chủ Nhật/Dạ',
  in_sect: 'Thuận Nhịp Ngày/Đêm',
  out_of_sect: 'Nghịch Nhịp Ngày/Đêm',
};

const LOT_LABELS_VI: Record<string, string> = {
  fortune: 'Điểm Phúc Đức (Fortuna)',
  spirit: 'Điểm Tinh Thần (Spirit)',
  eros: 'Điểm Tình Ái (Eros)',
  necessity: 'Điểm Tất Yếu (Necessity)',
  victory: 'Điểm Chiến Thắng',
  courage: 'Điểm Dũng Khí',
  nemesis: 'Điểm Định Mệnh',
};

const VEDIC_DIGNITY_LABELS: Record<
  'exalted' | 'own' | 'debilitated' | 'neutral',
  { en: string; vi: string }
> = {
  exalted: { en: 'Exalted', vi: 'Vượng (Uchcha)' },
  own: { en: 'Own Sign', vi: 'Chủ Cung (Swakshetra)' },
  debilitated: { en: 'Debilitated', vi: 'Suy (Neecha)' },
  neutral: { en: 'Neutral', vi: 'Trung Hòa' },
};

const VEDIC_GRAHA_LABELS_VI: Record<string, string> = {
  lagna: 'Cung Mọc',
  sun: 'Mặt Trời',
  moon: 'Mặt Trăng',
  mars: 'Sao Hỏa',
  mercury: 'Sao Thủy',
  jupiter: 'Sao Mộc',
  venus: 'Sao Kim',
  saturn: 'Sao Thổ',
  rahu: 'La Hầu',
  ketu: 'Kế Đô',
};

const VEDIC_LORD_LABELS_VI: Record<string, string> = {
  Sun: 'Mặt Trời',
  Moon: 'Mặt Trăng',
  Mars: 'Sao Hỏa',
  Mercury: 'Sao Thủy',
  Jupiter: 'Sao Mộc',
  Venus: 'Sao Kim',
  Saturn: 'Sao Thổ',
  Rahu: 'La Hầu',
  Ketu: 'Kế Đô',
};

const PRESET_NOTES_VI: Record<string, string> = {
  'Polar fallback test': 'Thử nghiệm cực Bắc',
};

const HOUSE_THEMES_EN: readonly string[] = [
  'identity, vitality & personal direction',
  'resources, livelihood & material values',
  'communication, study & daily surroundings',
  'home, roots & private foundations',
  'creativity, joy & self-expression',
  'craft, service & daily discipline',
  'partnerships, alliances & open commitments',
  'shared assets, transformation & depth',
  'philosophy, travel & higher learning',
  'vocation, public standing & visible achievement',
  'community, patrons & long-term aspirations',
  'solitude, contemplation & behind-the-scenes renewal',
];

const HOUSE_THEMES_VI: readonly string[] = [
  'bản sắc, sinh lực và định hướng cá nhân',
  'tài chính, nguồn lực và giá trị cốt lõi',
  'giao tiếp, học hỏi và môi trường gần',
  'gia đình, cội nguồn và nền tảng nội tâm',
  'sáng tạo, niềm vui và biểu đạt bản thân',
  'công việc hằng ngày, rèn luyện và phục vụ',
  'hợp tác, hôn nhân và đối tác song hành',
  'tài sản chung, chuyển hóa và chiều sâu tâm lý',
  'triết lý sống, học thuật cao và viễn du',
  'sự nghiệp, danh vị và thành tựu công chúng',
  'cộng đồng, bằng hữu và lý tưởng dài hạn',
  'chiêm nghiệm, tĩnh tại và chữa lành hậu trường',
];

const ELEMENT_EN: readonly string[] = ['Fire', 'Earth', 'Air', 'Water'];
const ELEMENT_VI: readonly string[] = ['Hỏa', 'Đất', 'Khí', 'Nước'];

/** Canonical 120-year Vimshottari Mahadasha sequence & planetary durations (years). */
export const VIMSHOTTARI_ORDER: ReadonlyArray<{ lord: string; years: number }> = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 },
];

export interface VimshottariAntardashaSlot {
  lord: string;
  durationYears: number;
  startUtcIso: string;
  endUtcIso: string;
  isPreBirth: boolean;
}

/**
 * Deterministic 9-Bhukti (Antardasha) computation for any Vimshottari Mahadasha:
 * exact proportion `mahaCanonicalYears * subYears / 120` anchored cleanly to `mahadasha.endUtcIso`
 * so both full Mahadashas and birth-balance first Mahadashas align to exact start–end dates.
 */
export function computeVimshottariAntardashas(
  mahadasha: JyotishChartResponse['vimshottariDasha']['mahadashas'][number],
  yearBasisDays = 365.2425,
): VimshottariAntardashaSlot[] {
  const startIdx = Math.max(
    0,
    VIMSHOTTARI_ORDER.findIndex((item) => item.lord.toLowerCase() === mahadasha.lord.toLowerCase()),
  );
  const mahaEntry = VIMSHOTTARI_ORDER[startIdx]!;
  const basisDays = yearBasisDays > 0 && Number.isFinite(yearBasisDays) ? yearBasisDays : 365.2425;
  const msPerYear = basisDays * 86_400_000;
  const clampedStartMs = Date.parse(mahadasha.startUtcIso);
  const endMs = Date.parse(mahadasha.endUtcIso);
  const fullMahaMs = mahaEntry.years * msPerYear;
  const isTruncatedBirthMaha =
    Number.isFinite(clampedStartMs) &&
    Number.isFinite(endMs) &&
    mahadasha.durationYears < mahaEntry.years - 0.05;

  const fullStartMs = Number.isFinite(endMs)
    ? isTruncatedBirthMaha
      ? endMs - fullMahaMs
      : Number.isFinite(clampedStartMs)
        ? clampedStartMs
        : endMs - fullMahaMs
    : 0;
  const spanMs = isTruncatedBirthMaha
    ? fullMahaMs
    : Number.isFinite(endMs) && Number.isFinite(fullStartMs) && endMs > fullStartMs
      ? endMs - fullStartMs
      : fullMahaMs;

  const slots: VimshottariAntardashaSlot[] = [];
  let cursorMs = fullStartMs;
  for (let i = 0; i < 9; i += 1) {
    const sub = VIMSHOTTARI_ORDER[(startIdx + i) % 9]!;
    const exactYears = (mahaEntry.years * sub.years) / 120;
    const subMs = (sub.years / 120) * spanMs;
    const nextMs = i === 8 && Number.isFinite(endMs) ? endMs : cursorMs + subMs;
    const isPreBirth = Number.isFinite(clampedStartMs) && nextMs <= clampedStartMs + 1000;
    const effectiveStartMs =
      isTruncatedBirthMaha && !isPreBirth && Number.isFinite(clampedStartMs)
        ? Math.max(cursorMs, clampedStartMs)
        : cursorMs;
    slots.push({
      lord: sub.lord,
      durationYears: exactYears,
      startUtcIso: new Date(effectiveStartMs).toISOString(),
      endUtcIso: new Date(nextMs).toISOString(),
      isPreBirth,
    });
    cursorMs = nextMs;
  }
  return slots;
}

const PLANET_THEMES_VI: Readonly<Record<string, string>> = {
  sun: 'ý chí, bản sắc và sức sống chủ đạo',
  moon: 'cảm xúc, nhịp sinh hoạt và nhu cầu an toàn',
  mercury: 'tư duy, giao tiếp, văn bản và trao đổi thông tin',
  venus: 'quan hệ hài hòa, thẩm mỹ và giá trị vật chất',
  mars: 'hành động, quyết đoán và năng lượng bứt phá',
  jupiter: 'mở rộng tầm nhìn, học hỏi và cơ hội phát triển',
  saturn: 'kỷ luật, cấu trúc dài hạn và trách nhiệm thực tế',
  uranus: 'đổi mới, phá vỡ khuôn cũ và sự linh hoạt',
  neptune: 'trực giác, sáng tạo nghệ thuật và chiều sâu tâm hồn',
  pluto: 'chuyển hóa chiều sâu, thanh lọc và tái tạo nội lực',
  chiron: 'nhận diện điểm nhạy cảm để chữa lành và trưởng thành',
  mean_north_node: 'hướng phát triển dài hạn và bài học trưởng thành',
  true_north_node: 'hướng phát triển dài hạn và bài học trưởng thành',
};

const PLANET_THEMES_EN: Readonly<Record<string, string>> = {
  sun: 'vitality, core purpose, and visible direction',
  moon: 'emotional rhythm, instincts, and everyday comfort',
  mercury: 'thinking, communication, planning, and agreements',
  venus: 'relationships, harmony, aesthetics, and resources',
  mars: 'initiative, drive, and decisive action',
  jupiter: 'growth, perspective, mentorship, and expansion',
  saturn: 'structure, discipline, patience, and durable commitments',
  uranus: 'innovation, fresh approaches, and adaptive change',
  neptune: 'imagination, intuition, and subtle reflection',
  pluto: 'deep renewal, distillation, and structural focus',
  chiron: 'integration of sensitive lessons into practical wisdom',
  mean_north_node: 'evolving direction and purposeful learning',
  true_north_node: 'evolving direction and purposeful learning',
};

const ASPECT_NATURE_VI: Readonly<Record<string, string>> = {
  conjunction: 'hợp nhất và dồn tiêu điểm rõ nét',
  trine: 'tạo dòng chảy thuận lợi, dễ phối hợp tự nhiên',
  sextile: 'mở ra cơ hội nhẹ nhàng nếu bạn chủ động nắm bắt',
  square: 'tạo lực ma sát thúc đẩy điều chỉnh kế hoạch thực tế',
  opposition: 'đặt hai cực đối diện để tìm điểm cân bằng tỉnh táo',
  quincunx: 'gợi ý tinh chỉnh nhịp độ ở những điểm đang lệch pha',
  semisextile: 'tạo kết nối tinh tế giữa hai lĩnh vực kế cận',
  semisquare: 'gợi nhắc xử lý các vướng mắc nhỏ trước khi tích tụ',
  sesquiquadrate: 'thúc đẩy hoàn thiện lại chi tiết còn dở dang',
  quintile: 'khơi gợi cách giải quyết sáng tạo và khéo léo',
  parallel: 'cộng hưởng cùng vĩ tuyến tương tự góc trùng tụ nhẹ',
  contraparallel: 'tạo thế cân bằng đối xứng tương tự góc đối xung nhẹ',
};

const ASPECT_NATURE_EN: Readonly<Record<string, string>> = {
  conjunction: 'merges focus and brings a clear spotlight',
  trine: 'offers supportive flow and natural alignment',
  sextile: 'opens constructive opportunities when acted on intentionally',
  square: 'creates productive friction that invites practical adjustment',
  opposition: 'highlights polarity so you can balance competing priorities',
  quincunx: 'invites fine-tuning where two rhythms feel out of sync',
  semisextile: 'links adjacent themes through subtle everyday cues',
  semisquare: 'nudges small course corrections before tension accumulates',
  sesquiquadrate: 'encourages refining unfinished details',
  quintile: 'sparks inventive problem-solving and craft',
  parallel: 'blends energies gently along shared declination',
  contraparallel: 'balances contrasting pulls along opposite declination',
};

function buildProfectionInterpretation(
  prof: WestAnnualProfection,
  chart: WestNatalResponse,
  lang: WestLang,
): string {
  const houseTheme =
    (lang === 'vi' ? HOUSE_THEMES_VI : HOUSE_THEMES_EN)[prof.profectedHouse - 1] ?? '';
  const signLabel = getWestSignLabel(prof.profectedSign, lang);
  const lordLabel = getWestBodyLabel(prof.lordOfTheYear, lang);
  const lordTheme =
    (lang === 'vi' ? PLANET_THEMES_VI : PLANET_THEMES_EN)[prof.lordOfTheYear] ??
    (lang === 'vi' ? 'nhịp vận động trọng tâm trong năm' : 'key annual focus');
  const lordBody = chart.bodies.find((b) => b.id === prof.lordOfTheYear);
  const lordHouseTheme = lordBody
    ? ((lang === 'vi' ? HOUSE_THEMES_VI : HOUSE_THEMES_EN)[lordBody.house - 1] ?? '')
    : '';

  if (lang === 'vi') {
    const placementNote = lordBody
      ? ` Trên bản đồ gốc, ${lordLabel} tọa tại Nhà ${lordBody.house} (${getWestSignLabel(lordBody.sign, 'vi')}), nối trực tiếp chủ đề năm nay với mảng ${lordHouseTheme}.`
      : '';
    return `Tiểu Hạn tuổi ${prof.age} đưa trọng tâm năm về Nhà ${prof.profectedHouse} (${signLabel}) — lĩnh vực ${houseTheme}. Chủ Tinh Năm là ${lordLabel} (đại diện cho ${lordTheme}).${placementNote} Đây là bản đồ gợi ý ưu tiên thời điểm để bạn chủ động phân bổ nguồn lực, không mang tính định mệnh cứng nhắc.`;
  }

  const placementNote = lordBody
    ? ` In the natal chart, ${lordLabel} sits in House ${lordBody.house} (${getWestSignLabel(lordBody.sign, 'en')}), linking this year's theme directly with ${lordHouseTheme}.`
    : '';
  return `Your age ${prof.age} Annual Profection activates House ${prof.profectedHouse} (${signLabel}), centering attention on ${houseTheme}. ${lordLabel} acts as Lord of the Year, emphasizing ${lordTheme}.${placementNote} Treat this as a reflective timing lens for prioritizing effort rather than a fixed prediction.`;
}

function buildTransitAspectInterpretation(
  asp: WestAspect,
  transits: WestTransitsResponse,
  natal: WestNatalResponse | null,
  lang: WestLang,
): string {
  const trLabel = getWestBodyLabel(asp.bodyA, lang);
  const natLabel = getWestBodyLabel(asp.bodyB, lang);
  const aspLabel = getWestAspectLabel(asp.aspect, lang);
  const trTheme =
    (lang === 'vi' ? PLANET_THEMES_VI : PLANET_THEMES_EN)[asp.bodyA] ??
    (lang === 'vi' ? 'dòng khí quá cảnh' : 'transiting rhythm');
  const natTheme =
    (lang === 'vi' ? PLANET_THEMES_VI : PLANET_THEMES_EN)[asp.bodyB] ??
    (lang === 'vi' ? 'điểm gốc bản mệnh' : 'natal placement');
  const aspNature =
    (lang === 'vi' ? ASPECT_NATURE_VI : ASPECT_NATURE_EN)[asp.aspect] ??
    (lang === 'vi' ? 'tạo điểm tương tác đáng chú ý' : 'highlights an active interplay');

  const trBody = transits.transitBodies.find((b) => b.id === asp.bodyA);
  const natBody = natal?.bodies.find((b) => b.id === asp.bodyB);
  const trHouse = trBody?.house;
  const natHouse = natBody?.house;
  const natHouseTheme = natHouse
    ? ((lang === 'vi' ? HOUSE_THEMES_VI : HOUSE_THEMES_EN)[natHouse - 1] ?? '')
    : '';

  if (lang === 'vi') {
    const phaseNote = asp.applying
      ? `Góc đang tiến tới (sai số ${asp.orbDeg.toFixed(2)}°), tín hiệu có xu hướng rõ dần trong những ngày tới.`
      : `Góc đang tách rời (sai số ${asp.orbDeg.toFixed(2)}°), phù hợp để đúc kết bài học và ổn định lại nhịp độ.`;
    const houseNote =
      natHouse && natHouseTheme
        ? ` Tác động thể hiện rõ quanh Nhà ${natHouse} gốc (${natHouseTheme})${trHouse ? `, xuất phát từ bối cảnh Nhà ${trHouse} quá cảnh` : ''}.`
        : trHouse
          ? ` Dòng quá cảnh đang đi qua Nhà ${trHouse} gốc.`
          : '';
    return `${trLabel} quá cảnh (${trTheme}) tạo góc ${aspLabel} với ${natLabel} gốc (${natTheme}), ${aspNature}.${houseNote} ${phaseNote} Hãy xem đây là gợi ý nhịp điệu để chủ động điều chỉnh cách hành xử thay vì dự báo cố định.`;
  }

  const phaseNote = asp.applying
    ? `This aspect is applying (orb ${asp.orbDeg.toFixed(2)}°), meaning its theme is building toward clarity.`
    : `This aspect is separating (orb ${asp.orbDeg.toFixed(2)}°), favoring integration and steady follow-through.`;
  const houseNote =
    natHouse && natHouseTheme
      ? ` It centers around natal House ${natHouse} (${natHouseTheme})${trHouse ? `, stimulated via transiting House ${trHouse}` : ''}.`
      : trHouse
        ? ` The transit is moving through natal House ${trHouse}.`
        : '';
  return `Transiting ${trLabel} (${trTheme}) forms a ${aspLabel} to natal ${natLabel} (${natTheme}), which ${aspNature}.${houseNote} ${phaseNote} Use this as a grounded timing prompt for thoughtful choices rather than a fatalistic outcome.`;
}

function getDefaultProfectionYear(): number {
  return Math.min(2200, Math.max(1800, new Date().getFullYear()));
}

const DEFAULT_PERSON_A: WestNatalRequest = {
  name: 'London Observatory Reference',
  date: '1990-06-15',
  time: '14:30',
  timezone: 'Europe/London',
  latitudeDeg: 51.5074,
  longitudeDeg: -0.1278,
  houseSystem: 'placidus',
  zodiac: 'tropical',
};

const DEFAULT_PERSON_B: WestNatalRequest = {
  name: 'Partner Chart B',
  date: '1993-11-08',
  time: '09:15',
  timezone: 'Asia/Ho_Chi_Minh',
  latitudeDeg: 21.0278,
  longitudeDeg: 105.8342,
  houseSystem: 'placidus',
  zodiac: 'tropical',
};

function getVedicLordLabel(lord: string, lang: WestLang): string {
  if (lang === 'vi') return VEDIC_LORD_LABELS_VI[lord] ?? lord;
  return lord;
}

function getDignityTagLabel(tag: string, lang: WestLang): string {
  if (lang === 'vi') {
    return DIGNITY_TAG_LABELS_VI[tag] ?? tag.replace(/_/g, ' ');
  }
  return tag;
}

function getLotLabel(id: string, fallbackName: string, lang: WestLang): string {
  if (lang === 'vi') return LOT_LABELS_VI[id] ?? fallbackName;
  return fallbackName;
}

function formatLotFormula(formula: string | undefined, lang: WestLang): string {
  if (!formula) return '—';
  if (lang !== 'vi') return formula;
  return formula
    .replace(/\bSun\b/g, 'Mặt Trời')
    .replace(/\bMoon\b/g, 'Mặt Trăng')
    .replace(/\bVenus\b/g, 'Sao Kim')
    .replace(/\bMars\b/g, 'Sao Hỏa')
    .replace(/\bSaturn\b/g, 'Sao Thổ')
    .replace(/\bJupiter\b/g, 'Sao Mộc')
    .replace(/\bMercury\b/g, 'Sao Thủy')
    .replace(/\bFortune\b/g, 'Phúc Đức')
    .replace(/\bSpirit\b/g, 'Tinh Thần');
}

function formatFallbackReason(reason: string | null, lang: WestLang): string {
  if (lang === 'vi') {
    if (!reason || reason === 'POLAR_LATITUDE_QUADRANT_UNDEFINED') {
      return 'Vĩ độ cực không xác định góc phần tư';
    }
    return reason.replace(/_/g, ' ').toLowerCase();
  }
  return reason ?? 'POLAR_LATITUDE_QUADRANT_UNDEFINED';
}

function formatDms(degInSign: number): string {
  const whole = Math.floor(degInSign);
  const minFloat = (degInSign - whole) * 60;
  const mins = Math.floor(minFloat);
  return `${String(whole).padStart(2, '0')}°${String(mins).padStart(2, '0')}'`;
}

function signFromAbsLon(absLon: number): { sign: WestSignName; idx: number; deg: number } {
  const norm = ((absLon % 360) + 360) % 360;
  const idx = Math.floor(norm / 30) % 12;
  return { sign: SIGN_ORDER[idx]!, idx, deg: norm - idx * 30 };
}

function formatSignDegree(absLon: number, lang: WestLang): string {
  const { sign, deg } = signFromAbsLon(absLon);
  return `${formatDms(deg)} ${getWestSignLabel(sign, lang)}`;
}

function parseNumericDraft(
  raw: string,
  min: number,
  max: number,
  integer = false,
): number | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-' || trimmed === '+' || trimmed === '.' || trimmed === '-.') {
    return null;
  }
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  if (integer && !Number.isInteger(n)) return null;
  return n;
}

function computeBirthUtcMs(birth: WestNatalRequest): number {
  const dMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birth.date.trim());
  const tMatch = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(birth.time.trim());
  if (!dMatch || !tMatch) return NaN;
  const y = Number(dMatch[1]);
  const m = Number(dMatch[2]);
  const d = Number(dMatch[3]);
  const hh = Number(tMatch[1]);
  const mm = Number(tMatch[2]);
  const ss = tMatch[3] ? Number(tMatch[3]) : 0;
  const offsetMin = birth.timezone
    ? (resolveIanaOffsetMinutes(birth.date, birth.time, birth.timezone) ?? birth.tzOffsetMinutes ?? 0)
    : (birth.tzOffsetMinutes ?? 0);
  return Date.UTC(y, m - 1, d, hh, mm, ss) - offsetMin * 60_000;
}

function clampVedicTargetUtcIso(
  requestedIso: string,
  birth: WestNatalRequest,
): { targetUtcIso: string; wasClamped: boolean; birthIso: string | null } {
  const birthMs = computeBirthUtcMs(birth);
  const reqMs = Date.parse(requestedIso);
  const birthIso = Number.isFinite(birthMs) ? new Date(birthMs).toISOString() : null;
  if (Number.isFinite(birthMs) && Number.isFinite(reqMs) && reqMs < birthMs) {
    return { targetUtcIso: birthIso!, wasClamped: true, birthIso };
  }
  return {
    targetUtcIso: Number.isFinite(reqMs) ? new Date(reqMs).toISOString() : requestedIso,
    wasClamped: false,
    birthIso,
  };
}

export interface WestAppProps {
  onSwitchToEast: () => void;
}

interface EastLocationCoords {
  latitudeDeg: number;
  longitudeDeg: number;
  timezone: string;
  tzOffsetMinutes: number;
}

const EAST_VIETNAM_COORDS: ReadonlyArray<{ keywords: readonly string[]; coords: EastLocationCoords }> = [
  { keywords: ['ho chi minh', 'tp hcm', 'tphcm', 'sai gon', 'saigon', 'gia dinh'], coords: { latitudeDeg: 10.8231, longitudeDeg: 106.6297, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
  { keywords: ['da nang', 'danang'], coords: { latitudeDeg: 16.0544, longitudeDeg: 108.2022, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
  { keywords: ['hai phong', 'haiphong'], coords: { latitudeDeg: 20.8449, longitudeDeg: 106.6881, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
  { keywords: ['can tho', 'cantho'], coords: { latitudeDeg: 10.0452, longitudeDeg: 105.7469, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
  { keywords: ['hue', 'thua thien'], coords: { latitudeDeg: 16.4637, longitudeDeg: 107.5909, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
  { keywords: ['thai binh', 'hung yen'], coords: { latitudeDeg: 20.4461, longitudeDeg: 106.3422, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
  { keywords: ['nha trang', 'khanh hoa'], coords: { latitudeDeg: 12.2388, longitudeDeg: 109.1967, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
  { keywords: ['da lat', 'lam dong'], coords: { latitudeDeg: 11.9404, longitudeDeg: 108.4583, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
  { keywords: ['vinh', 'nghe an'], coords: { latitudeDeg: 18.6796, longitudeDeg: 105.6813, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
  { keywords: ['thanh hoa'], coords: { latitudeDeg: 19.8067, longitudeDeg: 105.7852, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
  { keywords: ['ha noi', 'hanoi', 'ha tay'], coords: { latitudeDeg: 21.0278, longitudeDeg: 105.8342, timezone: 'Asia/Ho_Chi_Minh', tzOffsetMinutes: 420 } },
];

function normalizeLocationKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function resolveEastProfileCoords(location: string): EastLocationCoords {
  const key = normalizeLocationKey(location);
  if (key) {
    for (const preset of WEST_CITY_PRESETS) {
      if (key.includes(normalizeLocationKey(preset.label.split(',')[0] ?? preset.id))) {
        return {
          latitudeDeg: preset.latitudeDeg,
          longitudeDeg: preset.longitudeDeg,
          timezone: preset.timezone,
          tzOffsetMinutes: preset.tzOffsetMinutes,
        };
      }
    }
    for (const entry of EAST_VIETNAM_COORDS) {
      if (entry.keywords.some((kw) => key.includes(kw))) {
        return entry.coords;
      }
    }
  }
  return {
    latitudeDeg: 21.0278,
    longitudeDeg: 105.8342,
    timezone: 'Asia/Ho_Chi_Minh',
    tzOffsetMinutes: 420,
  };
}

function pad2Num(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function WestApp({ onSwitchToEast }: WestAppProps) {
  const [lang, setLang] = useState<WestLang>('en');
  const [westTheme, setWestTheme] = useState<'observatory' | 'almanac'>(() =>
    readStoredTheme() === 'hoang-giay' ? 'almanac' : 'observatory',
  );
  const [savedEastProfiles] = useState<BirthProfileState[]>(() =>
    loadSavedProfiles().filter(
      (p) => p.hasBirthDate !== false && Number.isFinite(p.year) && p.year >= 1800 && p.month >= 1 && p.day >= 1,
    ),
  );
  const [selectedEastProfileId, setSelectedEastProfileId] = useState<string>(
    () => savedEastProfiles[0]?.id ?? '',
  );
  const [importedEastNote, setImportedEastNote] = useState<string | null>(null);
  const [mode, setMode] = useState<WestMode>('natal');
  const [tableTab, setTableTab] = useState<WestTableTab>('planets');
  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(null);
  const [showAllTransitAspects, setShowAllTransitAspects] = useState<boolean>(false);
  const [showAllSynastryAspects, setShowAllSynastryAspects] = useState<boolean>(false);
  const [profectionNoteOpen, setProfectionNoteOpen] = useState<boolean>(false);
  const [selectedTransitKey, setSelectedTransitKey] = useState<string | null>(null);
  const [expandedMahadashaKey, setExpandedMahadashaKey] = useState<string | null>(null);

  const [personA, setPersonA] = useState<WestNatalRequest>(() => ({
    ...DEFAULT_PERSON_A,
    profectionYear: getDefaultProfectionYear(),
  }));
  const [personB, setPersonB] = useState<WestNatalRequest>(() => ({
    ...DEFAULT_PERSON_B,
    profectionYear: getDefaultProfectionYear(),
  }));
  const [draftsA, setDraftsA] = useState(() => ({
    tzOffsetMinutes: String(
      resolveIanaOffsetMinutes(DEFAULT_PERSON_A.date, DEFAULT_PERSON_A.time, 'Europe/London') ?? 0,
    ),
    latitudeDeg: String(DEFAULT_PERSON_A.latitudeDeg),
    longitudeDeg: String(DEFAULT_PERSON_A.longitudeDeg),
    profectionYear: String(getDefaultProfectionYear()),
  }));
  const [draftsB, setDraftsB] = useState(() => ({
    tzOffsetMinutes: String(
      resolveIanaOffsetMinutes(DEFAULT_PERSON_B.date, DEFAULT_PERSON_B.time, 'Asia/Ho_Chi_Minh') ?? 420,
    ),
    latitudeDeg: String(DEFAULT_PERSON_B.latitudeDeg),
    longitudeDeg: String(DEFAULT_PERSON_B.longitudeDeg),
  }));
  const [transitDate, setTransitDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [transitTime, setTransitTime] = useState<string>('12:00');

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevTitle = document.title;
    document.title =
      lang === 'vi'
        ? 'SOVANA · TÂY PHƯƠNG — Bản Đồ Sao & Chiêm Tinh Cổ Điển'
        : 'SOVANA · WEST — Celestial Astrolabe & Hellenistic Studio';
    return () => {
      document.title = prevTitle;
    };
  }, [lang]);

  const [natalData, setNatalData] = useState<WestNatalResponse | null>(null);
  const [transitsData, setTransitsData] = useState<WestTransitsResponse | null>(null);
  const [synastryData, setSynastryData] = useState<WestSynastryResponse | null>(null);
  const [vedicData, setVedicData] = useState<JyotishChartResponse | null>(null);
  const [vedicAyanamsa, setVedicAyanamsa] = useState<JyotishAyanamsa>('sidereal_lahiri');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [initialVedicTargetUtcIso] = useState<string>(() => new Date().toISOString());
  const vedicTargetUtcIsoRef = useRef<string>(initialVedicTargetUtcIso);
  const [vedicTargetDate, setVedicTargetDate] = useState<string>(() =>
    initialVedicTargetUtcIso.slice(0, 10),
  );
  const vedicTargetManualRef = useRef<boolean>(false);

  const isMountedRef = useRef(true);
  const recastCtrlRef = useRef<AbortController | null>(null);
  const effectCtrlRef = useRef<AbortController | null>(null);
  const effectTimerRef = useRef<number | null>(null);
  const langRef = useRef<WestLang>(lang);
  langRef.current = lang;

  const vedicClampState = clampVedicTargetUtcIso(vedicTargetUtcIsoRef.current, personA);

  const runCompute = useCallback(
    async (signal?: AbortSignal) => {
      const clearMatchingRef = () => {
        if (!signal) return;
        if (recastCtrlRef.current?.signal === signal) {
          recastCtrlRef.current = null;
        }
        if (effectCtrlRef.current?.signal === signal) {
          effectCtrlRef.current = null;
        }
      };

      if (!isMountedRef.current || Boolean(signal?.aborted)) {
        clearMatchingRef();
        return;
      }

      setLoading(true);
      setError(null);
      try {
        if (mode === 'natal') {
          const res = await fetchWestNatal(personA, signal);
          if (!isMountedRef.current || Boolean(signal?.aborted)) return;
          setNatalData(res);
        } else if (mode === 'transits') {
          const [natalRes, transitRes] = await Promise.all([
            fetchWestNatal(personA, signal),
            fetchWestTransits({ natal: personA, transitDate, transitTime }, signal),
          ]);
          if (!isMountedRef.current || Boolean(signal?.aborted)) return;
          setNatalData(natalRes);
          setTransitsData(transitRes);
        } else if (mode === 'vedic') {
          const clamped = clampVedicTargetUtcIso(vedicTargetUtcIsoRef.current, personA);
          const vedicRes = await fetchWestVedic(
            { ...personA, ayanamsa: vedicAyanamsa, targetUtcIso: clamped.targetUtcIso },
            signal,
          );
          if (!isMountedRef.current || Boolean(signal?.aborted)) return;
          setVedicData(vedicRes);
        } else {
          const synRes = await fetchWestSynastry({ personA, personB }, signal);
          if (!isMountedRef.current || Boolean(signal?.aborted)) return;
          setSynastryData(synRes);
          setNatalData(synRes.chartA);
        }
      } catch (err) {
        if (!isMountedRef.current || Boolean(signal?.aborted)) return;
        setError(
          err instanceof Error
            ? err.message
            : langRef.current === 'vi'
              ? 'Không thể tính toán bản đồ sao.'
              : 'Unable to compute Western chart.',
        );
      } finally {
        clearMatchingRef();
        if (isMountedRef.current && !signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [mode, personA, personB, transitDate, transitTime, vedicAyanamsa, vedicTargetDate],
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (effectTimerRef.current !== null) {
        window.clearTimeout(effectTimerRef.current);
        effectTimerRef.current = null;
      }
      recastCtrlRef.current?.abort();
      recastCtrlRef.current = null;
      effectCtrlRef.current?.abort();
      effectCtrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    recastCtrlRef.current?.abort();
    recastCtrlRef.current = null;

    const ctrl = new AbortController();
    effectCtrlRef.current = ctrl;
    const timer = window.setTimeout(() => {
      if (effectTimerRef.current === timer) {
        effectTimerRef.current = null;
      }
      if (!isMountedRef.current || ctrl.signal.aborted) return;
      recastCtrlRef.current?.abort();
      recastCtrlRef.current = null;
      void runCompute(ctrl.signal);
    }, 120);
    effectTimerRef.current = timer;
    return () => {
      window.clearTimeout(timer);
      if (effectTimerRef.current === timer) {
        effectTimerRef.current = null;
      }
      recastCtrlRef.current?.abort();
      recastCtrlRef.current = null;
      ctrl.abort();
      if (effectCtrlRef.current === ctrl) {
        effectCtrlRef.current = null;
      }
    };
  }, [runCompute]);

  const handleExplicitRecast = () => {
    if (effectTimerRef.current !== null) {
      window.clearTimeout(effectTimerRef.current);
      effectTimerRef.current = null;
    }
    effectCtrlRef.current?.abort();
    effectCtrlRef.current = null;
    recastCtrlRef.current?.abort();
    recastCtrlRef.current = null;
    const ctrl = new AbortController();
    recastCtrlRef.current = ctrl;

    if (mode === 'vedic' && !vedicTargetManualRef.current) {
      const nowIso = new Date().toISOString();
      const clampedNow = clampVedicTargetUtcIso(nowIso, personA).targetUtcIso;
      vedicTargetUtcIsoRef.current = clampedNow;
      const nextTargetDate = clampedNow.slice(0, 10);
      if (nextTargetDate !== vedicTargetDate) {
        setVedicTargetDate(nextTargetDate);
      }
    }
    void runCompute(ctrl.signal);
  };

  const activeChart = mode === 'synastry' ? (synastryData?.chartA ?? natalData) : natalData;
  const activeSource =
    mode === 'vedic'
      ? (vedicData?.ephemerisSource ?? activeChart?.ephemerisSource)
      : mode === 'transits'
        ? (transitsData?.ephemerisSource ?? activeChart?.ephemerisSource)
        : mode === 'synastry'
          ? (synastryData?.ephemerisSource ?? activeChart?.ephemerisSource)
          : activeChart?.ephemerisSource;
  const activeEngine =
    mode === 'vedic'
      ? ((vedicData as (JyotishChartResponse & { engine?: string }) | null)?.engine ?? 'sovana-jyotish/v1')
      : mode === 'transits'
        ? (transitsData?.engine ?? activeChart?.engine ?? 'sovana-west/0.7.0')
        : mode === 'synastry'
          ? (synastryData?.engine ?? activeChart?.engine ?? 'sovana-west/0.7.0')
          : (activeChart?.engine ?? 'sovana-west/0.7.0');
  const isStubPreview = activeSource === 'STUB_PREVIEW';
  const selectedBody = activeChart?.bodies.find((b) => b.id === selectedBodyId) ?? null;

  const updatePersonA = (patch: Partial<WestNatalRequest>) => {
    setPersonA((prev) => ({ ...prev, ...patch }));
  };

  const updatePersonB = (patch: Partial<WestNatalRequest>) => {
    setPersonB((prev) => ({ ...prev, ...patch }));
  };

  // Deterministic Natal Summary computations
  const renderNatalSummary = (chart: WestNatalResponse) => {
    const sun = chart.bodies.find((b) => b.id === 'sun');
    const moon = chart.bodies.find((b) => b.id === 'moon');
    const ascInfo = signFromAbsLon(chart.angles.ascDeg);
    const sunElemIdx = sun ? SIGN_ORDER.indexOf(sun.sign) % 4 : 0;
    const moonElemIdx = moon ? SIGN_ORDER.indexOf(moon.sign) % 4 : 0;
    const ascElemIdx = ascInfo.idx % 4;

    const sortedByDig = [...chart.bodies].sort(
      (a, b) => b.dignities.essentialScore - a.dignities.essentialScore,
    );
    const strongest = sortedByDig[0];
    const positiveCount = chart.bodies.filter((b) => b.dignities.essentialScore > 0).length;
    const negativeCount = chart.bodies.filter((b) => b.dignities.essentialScore < 0).length;
    const netScore = chart.bodies.reduce((acc, b) => acc + b.dignities.essentialScore, 0);

    const prof = chart.hellenistic.annualProfection;
    const lordBody = chart.bodies.find((b) => b.id === prof.lordOfTheYear);
    const houseIdx = Math.max(0, Math.min(11, prof.profectedHouse - 1));
    const houseTheme = lang === 'vi' ? HOUSE_THEMES_VI[houseIdx]! : HOUSE_THEMES_EN[houseIdx]!;

    return (
      <section
        className="west-summary-card"
        data-testid="west-natal-summary-card"
        aria-label={lang === 'vi' ? 'Tóm tắt luận giải bản đồ gốc' : 'Natal interpretive summary'}
      >
        <div>
          <p className="west-kicker" style={{ marginBottom: '0.1rem' }}>
            {lang === 'vi' ? 'Tổng Hợp Bản Đồ Gốc' : 'Natal Synthesis'}
          </p>
        </div>
        <div className="west-summary-grid">
          <div className="west-summary-item">
            <h3>{lang === 'vi' ? 'Tam Trụ Mặt Trời · Mặt Trăng · Cung Mọc' : 'Sun · Moon · Ascendant'}</h3>
            <p>
              {lang === 'vi' ? (
                <>
                  Mặt Trời tại <strong>{sun ? `${getWestSignLabel(sun.sign, 'vi')} (Nhà ${sun.house})` : '—'}</strong> (nguyên tố {ELEMENT_VI[sunElemIdx]}), Mặt Trăng tại{' '}
                  <strong>{moon ? `${getWestSignLabel(moon.sign, 'vi')} (Nhà ${moon.house})` : '—'}</strong> ({ELEMENT_VI[moonElemIdx]}), và Cung Mọc{' '}
                  <strong>{getWestSignLabel(ascInfo.sign, 'vi')}</strong> ({ELEMENT_VI[ascElemIdx]}).
                </>
              ) : (
                <>
                  Sun in <strong>{sun ? `${getWestSignLabel(sun.sign, 'en')} (H${sun.house})` : '—'}</strong> ({ELEMENT_EN[sunElemIdx]}), Moon in{' '}
                  <strong>{moon ? `${getWestSignLabel(moon.sign, 'en')} (H${moon.house})` : '—'}</strong> ({ELEMENT_EN[moonElemIdx]}), with{' '}
                  <strong>{getWestSignLabel(ascInfo.sign, 'en')}</strong> Ascendant ({ELEMENT_EN[ascElemIdx]}).
                </>
              )}
            </p>
          </div>
          <div className="west-summary-item">
            <h3>{lang === 'vi' ? 'Cân Bằng Phẩm Chất Hành Tinh' : 'Dignity Balance'}</h3>
            <p>
              {lang === 'vi' ? (
                <>
                  Tổng điểm thiết yếu: <strong className="west-mono">{netScore >= 0 ? `+${netScore}` : netScore}</strong> ({positiveCount} đắc lực, {negativeCount} suy/hãm).
                  {strongest ? ` Nổi bật: ${getWestBodyLabel(strongest.id, 'vi')} (${strongest.dignities.essentialScore >= 0 ? '+' : ''}${strongest.dignities.essentialScore} tại ${getWestSignLabel(strongest.sign, 'vi')}).` : ''}
                </>
              ) : (
                <>
                  Net essential score: <strong className="west-mono">{netScore >= 0 ? `+${netScore}` : netScore}</strong> ({positiveCount} dignified, {negativeCount} debilitated).
                  {strongest ? ` Strongest: ${getWestBodyLabel(strongest.id, 'en')} (${strongest.dignities.essentialScore >= 0 ? '+' : ''}${strongest.dignities.essentialScore} in ${getWestSignLabel(strongest.sign, 'en')}).` : ''}
                </>
              )}
            </p>
          </div>
          <div className="west-summary-item">
            <h3>
              {lang === 'vi'
                ? `Tiểu Hạn Tuổi ${prof.age} · Chủ Tinh Năm`
                : `Age ${prof.age} Profection · Lord of the Year`}
            </h3>
            <p>
              {lang === 'vi' ? (
                <>
                  Năm kích hoạt <strong>Nhà {prof.profectedHouse}</strong> ({getWestSignLabel(prof.profectedSign, 'vi')}) — trọng tâm {houseTheme}. Chủ tinh năm{' '}
                  <strong>{getWestBodyLabel(prof.lordOfTheYear, 'vi')}</strong>
                  {lordBody ? ` đặt tại Nhà ${lordBody.house} (${getWestSignLabel(lordBody.sign, 'vi')}).` : '.'}
                </>
              ) : (
                <>
                  Activating <strong>House {prof.profectedHouse}</strong> ({getWestSignLabel(prof.profectedSign, 'en')}) — focus on {houseTheme}. Lord of the Year{' '}
                  <strong>{getWestBodyLabel(prof.lordOfTheYear, 'en')}</strong>
                  {lordBody ? ` is placed in House ${lordBody.house} (${getWestSignLabel(lordBody.sign, 'en')}).` : '.'}
                </>
              )}
            </p>
          </div>
        </div>
      </section>
    );
  };

  // Top 3 tightest transits
  const renderTransitsSummary = (data: WestTransitsResponse) => {
    const tightest = [...data.natalToTransitAspects]
      .sort((a, b) => a.orbDeg - b.orbDeg)
      .slice(0, 3);
    return (
      <section
        className="west-summary-card"
        style={{ marginBottom: 0 }}
        data-testid="west-transits-summary-card"
        aria-label={lang === 'vi' ? 'Tóm tắt quá cảnh nổi bật' : 'Tightest transits summary'}
      >
        <p className="west-kicker" style={{ marginBottom: '0.1rem' }}>
          {lang === 'vi' ? '3 Góc Chiếu Quá Cảnh Sát Nhất' : 'Top 3 Tightest Transits'}
        </p>
        {tightest.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--west-ink-secondary)' }}>
            {lang === 'vi'
              ? 'Không có góc chiếu quá cảnh chặt nào tại thời điểm này.'
              : 'No tight natal-to-transit aspects detected for this epoch.'}
          </p>
        ) : (
          <div className="west-summary-grid">
            {tightest.map((asp, idx) => (
              <div key={`tr-sum-${asp.bodyA}-${asp.bodyB}-${idx}`} className="west-summary-item">
                <h3>
                  #{idx + 1} · {getWestAspectLabel(asp.aspect, lang)} ({asp.orbDeg.toFixed(2)}°)
                </h3>
                <p>
                  {lang === 'vi' ? (
                    <>
                      Quá cảnh <strong>{getWestBodyLabel(asp.bodyA, 'vi')}</strong> {getWestAspectLabel(asp.aspect, 'vi')}{' '}
                      <strong>{getWestBodyLabel(asp.bodyB, 'vi')}</strong> gốc ({asp.applying ? 'Đang tiến tới' : 'Đang tách rời'}).
                    </>
                  ) : (
                    <>
                      Transit <strong>{getWestBodyLabel(asp.bodyA, 'en')}</strong> {asp.aspect} natal{' '}
                      <strong>{getWestBodyLabel(asp.bodyB, 'en')}</strong> ({asp.applying ? 'Applying' : 'Separating'}).
                    </>
                  )}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  // Vedic summary
  const renderVedicSummary = (data: JyotishChartResponse) => {
    const moonGraha = data.grahas.find((g) => g.id === 'moon');
    const active = data.vimshottariDasha.activeAtTarget;
    return (
      <section
        className="west-summary-card"
        style={{ marginBottom: 0 }}
        data-testid="west-vedic-summary-card"
        aria-label={lang === 'vi' ? 'Tóm tắt Jyotish Vệ Đà' : 'Vedic Jyotish summary'}
      >
        <p className="west-kicker" style={{ marginBottom: '0.1rem' }}>
          {lang === 'vi' ? 'Tổng Hợp Jyotish Cốt Lõi' : 'Jyotish Core Synthesis'}
        </p>
        <div className="west-summary-grid">
          <div className="west-summary-item">
            <h3>{lang === 'vi' ? 'Cung Mọc (Lagna)' : 'Sidereal Lagna'}</h3>
            <p>
              {lang === 'vi' ? (
                <>
                  <strong>{data.lagna.rashiName}</strong> ({getWestSignLabel(data.lagna.signEn, 'vi')} {formatDms(data.lagna.degreeInSign)}) · Tinh tú{' '}
                  <strong>{data.lagna.nakshatraName}</strong> Chân {data.lagna.pada}.
                </>
              ) : (
                <>
                  <strong>{data.lagna.rashiName}</strong> ({getWestSignLabel(data.lagna.signEn, 'en')} {formatDms(data.lagna.degreeInSign)}) ·{' '}
                  <strong>{data.lagna.nakshatraName}</strong> Pada {data.lagna.pada}.
                </>
              )}
            </p>
          </div>
          <div className="west-summary-item">
            <h3>{lang === 'vi' ? 'Janma Nakshatra (Tú Bản Mệnh)' : 'Janma Nakshatra'}</h3>
            <p>
              {lang === 'vi' ? (
                <>
                  <strong>{data.vimshottariDasha.birthNakshatra}</strong> (Chủ tinh{' '}
                  {getVedicLordLabel(data.vimshottariDasha.birthNakshatraLord, 'vi')}, dư {data.vimshottariDasha.birthBalanceYears.toFixed(2)} năm)
                  {moonGraha ? ` · Mặt Trăng tại ${moonGraha.rashiName} (Nhà ${moonGraha.house}).` : '.'}
                </>
              ) : (
                <>
                  <strong>{data.vimshottariDasha.birthNakshatra}</strong> (Lord{' '}
                  {data.vimshottariDasha.birthNakshatraLord}, balance {data.vimshottariDasha.birthBalanceYears.toFixed(2)} yrs)
                  {moonGraha ? ` · Moon in ${moonGraha.rashiName} (H${moonGraha.house}).` : '.'}
                </>
              )}
            </p>
          </div>
          <div className="west-summary-item">
            <h3>{lang === 'vi' ? 'Đại Vận & Tiểu Vận Hiện Hành' : 'Active Mahadasha–Antardasha'}</h3>
            <p>
              {lang === 'vi' ? (
                <>
                  <strong>
                    {getVedicLordLabel(active.mahadashaLord, 'vi')} – {getVedicLordLabel(active.antardashaLord, 'vi')}
                  </strong>{' '}
                  ({active.antardashaStartUtcIso.slice(0, 10)} → {active.antardashaEndUtcIso.slice(0, 10)}).
                </>
              ) : (
                <>
                  <strong>
                    {active.mahadashaLord} – {active.antardashaLord}
                  </strong>{' '}
                  ({active.antardashaStartUtcIso.slice(0, 10)} → {active.antardashaEndUtcIso.slice(0, 10)}).
                </>
              )}
            </p>
          </div>
        </div>
      </section>
    );
  };

  const displayedTransitAspects = transitsData
    ? showAllTransitAspects
      ? transitsData.natalToTransitAspects
      : transitsData.natalToTransitAspects.slice(0, 24)
    : [];

  const displayedSynastryAspects = synastryData
    ? showAllSynastryAspects
      ? synastryData.interAspects
      : synastryData.interAspects.slice(0, 24)
    : [];

  return (
    <div
      className="west-app"
      data-world="west"
      data-west-theme={westTheme}
      data-testid="west-app-root"
      lang={lang}
    >
      {/* Celestial Editorial Header */}
      <header className="west-header">
        <div className="west-header-inner">
          <div className="west-brand">
            <span className="west-astrolabe-mark" aria-hidden="true">
              ☉
            </span>
            <div>
              <h1 className="west-brand-title">
                {lang === 'vi' ? 'SOVANA · TÂY PHƯƠNG' : 'SOVANA · WEST'}
              </h1>
              <div className="west-brand-sub">
                {lang === 'vi'
                  ? 'Bản Đồ Sao & Chiêm Tinh Cổ Điển'
                  : 'Celestial Astrolabe & Hellenistic Studio'}
              </div>
            </div>
          </div>

          <div className="west-header-controls">
            {isStubPreview ? (
              <span
                className="west-preview-pill"
                data-testid="west-preview-ephemeris-badge"
                title={
                  lang === 'vi'
                    ? 'Đang dùng lịch tinh xem trước dự phòng.'
                    : 'Preview ephemeris fallback.'
                }
              >
                <span aria-hidden="true">◉</span>
                <span>{lang === 'vi' ? 'Lịch Tinh Xem Trước' : 'Preview Ephemeris'}</span>
              </span>
            ) : activeSource === 'SVNEPH02_JPL_DE440S' ? (
              <span
                className="west-preview-pill"
                data-testid="west-jpl-ephemeris-badge"
                title={
                  lang === 'vi'
                    ? 'Tính toán chuẩn xác qua Rust WASM SVNEPH02 (NASA JPL DE440s, sai số < 1 giây cung).'
                    : 'Computed deterministically via Rust WASM SVNEPH02 (NASA JPL DE440s, < 1 arcsec).'
                }
              >
                <span aria-hidden="true">✦</span>
                <span>JPL DE440s · SVNEPH02</span>
              </span>
            ) : null}

            <div
              className="west-world-switcher"
              role="group"
              aria-label={lang === 'vi' ? 'Chọn ngôn ngữ giao diện' : 'Select interface language'}
              data-testid="west-lang-toggle"
            >
              <button
                type="button"
                data-testid="west-lang-vi"
                aria-pressed={lang === 'vi'}
                className={`west-world-link ${lang === 'vi' ? 'active' : ''}`}
                onClick={() => setLang('vi')}
              >
                VI
              </button>
              <button
                type="button"
                data-testid="west-lang-en"
                aria-pressed={lang === 'en'}
                className={`west-world-link ${lang === 'en' ? 'active' : ''}`}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>

            <nav
              className="west-world-switcher"
              aria-label={
                lang === 'vi'
                  ? 'Chuyển giữa không gian Đông phương và Tây phương'
                  : 'Switch between East Vietnamese and West English workspaces'
              }
              data-testid="world-switcher"
            >
              <a
                href={EAST_STUDIO_PATH}
                data-testid="world-switch-east"
                aria-label={
                  lang === 'vi'
                    ? 'Quay lại Tử Vi & Bát Tự Phương Đông'
                    : 'Return to East Tử Vi & BaZi Studio'
                }
                className="west-world-link"
                onClick={(e) => {
                  e.preventDefault();
                  onSwitchToEast();
                  navigateApp(EAST_STUDIO_PATH, true);
                }}
              >
                {lang === 'vi' ? '← Tử Vi & Bát Tự Phương Đông' : '← East · Tử Vi & BaZi'}
              </a>
              <a
                href="/en/west"
                data-testid="world-switch-west"
                aria-current="page"
                className="west-world-link active"
                onClick={(e) => e.preventDefault()}
              >
                {lang === 'vi' ? 'Tây · VI' : 'West · EN'}
              </a>
            </nav>

            <button
              type="button"
              className="west-btn"
              data-testid="west-theme-toggle"
              onClick={() =>
                setWestTheme((t) => (t === 'observatory' ? 'almanac' : 'observatory'))
              }
            >
              {westTheme === 'observatory'
                ? lang === 'vi'
                  ? 'Nền Sáng Lịch Thư'
                  : 'Almanac Light'
                : lang === 'vi'
                  ? 'Nền Tối Thiên Văn'
                  : 'Observatory Dark'}
            </button>
          </div>
        </div>
      </header>

      <main className="west-main">
        {/* Mode Switcher Bar */}
        <div className="west-mode-bar">
          <div
            className="west-tabs"
            role="tablist"
            aria-label={lang === 'vi' ? 'Chế độ chiêm tinh Tây phương' : 'Western astrology modes'}
          >
            {WEST_MODE_ITEMS.map((item, idx) => (
              <button
                key={item.id}
                id={`west-mode-tab-${item.id}`}
                type="button"
                role="tab"
                data-testid={`west-mode-${item.id}`}
                aria-selected={mode === item.id}
                aria-controls="west-mode-tabpanel"
                tabIndex={mode === item.id ? 0 : -1}
                className={`west-tab ${mode === item.id ? 'active' : ''}`}
                onClick={() => setMode(item.id)}
                onKeyDown={(e) =>
                  handleRovingTabKeyDown(e, idx, WEST_MODE_ITEMS.length, (nextIdx) =>
                    setMode(WEST_MODE_ITEMS[nextIdx]!.id),
                  )
                }
              >
                {lang === 'vi' ? item.vi : item.en}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="west-btn west-btn-primary"
            data-testid="west-recompute-btn"
            aria-busy={loading}
            onClick={handleExplicitRecast}
          >
            {loading
              ? lang === 'vi'
                ? 'Đang tính…'
                : 'Computing…'
              : lang === 'vi'
                ? 'Tính Lại Lá Số'
                : 'Recalculate Chart'}
          </button>
        </div>

        {/* Birth & Astronomical Input Panel */}
        <section
          className="west-card"
          aria-label={lang === 'vi' ? 'Tham số bản đồ sao' : 'Chart parameters'}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.6rem',
              marginBottom: '0.65rem',
            }}
          >
            <p className="west-kicker" style={{ margin: 0 }}>
              {mode === 'synastry'
                ? lang === 'vi'
                  ? 'Lá Số A · Tọa Độ Chính'
                  : 'Chart A · Primary Natal Coordinates'
                : lang === 'vi'
                  ? 'Tọa Độ Sinh & Hệ Thống Nhà'
                  : 'Natal Coordinates & System'}
            </p>
            {savedEastProfiles.length > 0 && (
              <div
                data-testid="west-import-east-profile-bar"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                {savedEastProfiles.length > 1 && (
                  <select
                    aria-label={lang === 'vi' ? 'Chọn hồ sơ Tử Vi đã lưu' : 'Select saved Tử Vi profile'}
                    data-testid="west-east-profile-select"
                    className="west-select"
                    style={{ minHeight: '44px', maxWidth: '220px' }}
                    value={selectedEastProfileId}
                    onChange={(e) => setSelectedEastProfileId(e.target.value)}
                  >
                    {savedEastProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {(p.fullName?.trim() || 'Hồ sơ Tử Vi')} ({pad2Num(p.day)}/{pad2Num(p.month)}/{p.year})
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  className="west-btn"
                  data-testid="west-import-east-profile-btn"
                  style={{ minHeight: '44px' }}
                  onClick={() => {
                    const target =
                      savedEastProfiles.find((p) => p.id === selectedEastProfileId) ??
                      savedEastProfiles[0];
                    if (!target) return;
                    const dateStr = `${target.year}-${pad2Num(target.month)}-${pad2Num(target.day)}`;
                    const timeStr =
                      target.hasBirthTime !== false
                        ? `${pad2Num(target.hour)}:${pad2Num(target.minute)}`
                        : '12:00';
                    const coords = resolveEastProfileCoords(target.birthLocation);
                    const resolvedOffset =
                      resolveIanaOffsetMinutes(dateStr, timeStr, coords.timezone) ??
                      coords.tzOffsetMinutes;
                    const nextProfectionYear =
                      target.targetYear >= 1800 && target.targetYear <= 2200
                        ? target.targetYear
                        : getDefaultProfectionYear();
                    const profileLabel = target.fullName?.trim() || target.birthLocation || 'Hồ sơ Tử Vi';
                    updatePersonA({
                      name: profileLabel,
                      date: dateStr,
                      time: timeStr,
                      latitudeDeg: coords.latitudeDeg,
                      longitudeDeg: coords.longitudeDeg,
                      timezone: coords.timezone,
                      tzOffsetMinutes: undefined,
                      profectionYear: nextProfectionYear,
                    });
                    setDraftsA({
                      tzOffsetMinutes: String(resolvedOffset),
                      latitudeDeg: String(coords.latitudeDeg),
                      longitudeDeg: String(coords.longitudeDeg),
                      profectionYear: String(nextProfectionYear),
                    });
                    setImportedEastNote(
                      lang === 'vi'
                        ? `Đã nạp từ Tử Vi: ${profileLabel} (${dateStr} ${timeStr})`
                        : `Loaded from Tử Vi: ${profileLabel} (${dateStr} ${timeStr})`,
                    );
                  }}
                >
                  {lang === 'vi' ? 'Nạp hồ sơ từ Tử Vi' : 'Nạp hồ sơ từ Tử Vi (Load East Profile)'}
                </button>
              </div>
            )}
          </div>
          {importedEastNote && (
            <p
              role="status"
              data-testid="west-import-east-profile-status"
              style={{
                margin: '0 0 0.65rem',
                fontSize: '0.8rem',
                color: 'var(--west-emerald)',
              }}
            >
              {importedEastNote}
            </p>
          )}
          <div className="west-form-grid">
            <label className="west-field">
              <span className="west-label">{lang === 'vi' ? 'Tên lá số' : 'Chart Name'}</span>
              <input
                type="text"
                className="west-input"
                data-testid="west-input-name"
                value={personA.name ?? ''}
                onChange={(e) => updatePersonA({ name: e.target.value })}
              />
            </label>
            <label className="west-field">
              <span className="west-label">
                {lang === 'vi' ? 'Ngày sinh (YYYY-MM-DD)' : 'Date (YYYY-MM-DD)'}
              </span>
              <input
                type="date"
                className="west-input west-mono"
                data-testid="west-input-date"
                value={personA.date}
                onChange={(e) => {
                  const nextDate = e.target.value;
                  updatePersonA({ date: nextDate });
                  if (personA.timezone) {
                    const resolved = resolveIanaOffsetMinutes(
                      nextDate,
                      personA.time,
                      personA.timezone,
                    );
                    if (resolved !== null) {
                      setDraftsA((d) => ({ ...d, tzOffsetMinutes: String(resolved) }));
                    }
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">
                {lang === 'vi' ? 'Giờ địa phương (24h)' : 'Local Time (24h)'}
              </span>
              <input
                type="time"
                className="west-input west-mono"
                data-testid="west-input-time"
                value={personA.time}
                onChange={(e) => {
                  const nextTime = e.target.value;
                  updatePersonA({ time: nextTime });
                  if (personA.timezone) {
                    const resolved = resolveIanaOffsetMinutes(
                      personA.date,
                      nextTime,
                      personA.timezone,
                    );
                    if (resolved !== null) {
                      setDraftsA((d) => ({ ...d, tzOffsetMinutes: String(resolved) }));
                    }
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">
                {lang === 'vi' ? 'Lệch UTC (phút)' : 'UTC Offset (min)'}
              </span>
              <input
                type="number"
                className="west-input west-mono"
                data-testid="west-input-tz"
                min={-720}
                max={840}
                step={15}
                value={draftsA.tzOffsetMinutes}
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftsA((d) => ({ ...d, tzOffsetMinutes: raw }));
                  const parsed = parseNumericDraft(raw, -720, 840);
                  if (parsed !== null) {
                    updatePersonA({ timezone: undefined, tzOffsetMinutes: parsed });
                  }
                }}
                onBlur={() => {
                  if (parseNumericDraft(draftsA.tzOffsetMinutes, -720, 840) === null) {
                    const fallback = personA.timezone
                      ? (resolveIanaOffsetMinutes(personA.date, personA.time, personA.timezone) ?? 0)
                      : (personA.tzOffsetMinutes ?? 0);
                    setDraftsA((d) => ({ ...d, tzOffsetMinutes: String(fallback) }));
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">{lang === 'vi' ? 'Vĩ độ (°)' : 'Latitude (°)'}</span>
              <input
                type="number"
                className="west-input west-mono"
                data-testid="west-input-lat"
                min={-89.99}
                max={89.99}
                step={0.01}
                value={draftsA.latitudeDeg}
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftsA((d) => ({ ...d, latitudeDeg: raw }));
                  const parsed = parseNumericDraft(raw, -89.99, 89.99);
                  if (parsed !== null) updatePersonA({ latitudeDeg: parsed });
                }}
                onBlur={() => {
                  if (parseNumericDraft(draftsA.latitudeDeg, -89.99, 89.99) === null) {
                    setDraftsA((d) => ({ ...d, latitudeDeg: String(personA.latitudeDeg) }));
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">{lang === 'vi' ? 'Kinh độ (°)' : 'Longitude (°)'}</span>
              <input
                type="number"
                className="west-input west-mono"
                data-testid="west-input-lon"
                min={-180}
                max={180}
                step={0.01}
                value={draftsA.longitudeDeg}
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftsA((d) => ({ ...d, longitudeDeg: raw }));
                  const parsed = parseNumericDraft(raw, -180, 180);
                  if (parsed !== null) updatePersonA({ longitudeDeg: parsed });
                }}
                onBlur={() => {
                  if (parseNumericDraft(draftsA.longitudeDeg, -180, 180) === null) {
                    setDraftsA((d) => ({ ...d, longitudeDeg: String(personA.longitudeDeg) }));
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">{lang === 'vi' ? 'Hệ thống Nhà' : 'House System'}</span>
              <select
                className="west-select"
                data-testid="west-input-houses"
                value={personA.houseSystem ?? 'placidus'}
                onChange={(e) => updatePersonA({ houseSystem: e.target.value as WestHouseSystem })}
              >
                {HOUSE_SYSTEM_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {lang === 'vi' ? opt.vi : opt.en}
                  </option>
                ))}
              </select>
            </label>
            <label className="west-field">
              <span className="west-label">{lang === 'vi' ? 'Hoàng Đạo' : 'Zodiac'}</span>
              <select
                className="west-select"
                data-testid="west-input-zodiac"
                value={personA.zodiac ?? 'tropical'}
                onChange={(e) => updatePersonA({ zodiac: e.target.value as WestZodiacMode })}
              >
                <option value="tropical">
                  {lang === 'vi' ? 'Chí tuyến (Tropical)' : 'Tropical'}
                </option>
                <option value="sidereal">
                  {lang === 'vi' ? 'Hằng tinh (Sidereal · Lahiri)' : 'Sidereal (Lahiri)'}
                </option>
              </select>
            </label>
            <label className="west-field">
              <span className="west-label">
                {lang === 'vi' ? 'Năm Tiểu Hạn' : 'Profection Year'}
              </span>
              <input
                type="number"
                className="west-input west-mono"
                data-testid="west-input-profection-year"
                min={1800}
                max={2200}
                value={draftsA.profectionYear}
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftsA((d) => ({ ...d, profectionYear: raw }));
                  const parsed = parseNumericDraft(raw, 1800, 2200, true);
                  if (parsed !== null) updatePersonA({ profectionYear: parsed });
                }}
                onBlur={() => {
                  if (parseNumericDraft(draftsA.profectionYear, 1800, 2200, true) === null) {
                    setDraftsA((d) => ({
                      ...d,
                      profectionYear: String(personA.profectionYear ?? getDefaultProfectionYear()),
                    }));
                  }
                }}
              />
            </label>
          </div>

          {/* City Quick Presets including Polar Latitude */}
          <div
            className="west-preset-row"
            aria-label={lang === 'vi' ? 'Địa điểm mẫu nhanh' : 'Quick city presets'}
          >
            {WEST_CITY_PRESETS.map((city) => {
              const active =
                Math.abs(personA.latitudeDeg - city.latitudeDeg) < 0.05 &&
                Math.abs(personA.longitudeDeg - city.longitudeDeg) < 0.05;
              const noteText = city.note
                ? lang === 'vi'
                  ? (PRESET_NOTES_VI[city.note] ?? city.note)
                  : city.note
                : null;
              return (
                <button
                  key={city.id}
                  type="button"
                  data-testid={`west-preset-${city.id}`}
                  className={`west-chip ${active ? 'active' : ''}`}
                  onClick={() => {
                    const resolved =
                      resolveIanaOffsetMinutes(personA.date, personA.time, city.timezone) ??
                      city.tzOffsetMinutes;
                    updatePersonA({
                      name: city.label,
                      latitudeDeg: city.latitudeDeg,
                      longitudeDeg: city.longitudeDeg,
                      timezone: city.timezone,
                      tzOffsetMinutes: undefined,
                    });
                    setDraftsA((d) => ({
                      ...d,
                      latitudeDeg: String(city.latitudeDeg),
                      longitudeDeg: String(city.longitudeDeg),
                      tzOffsetMinutes: String(resolved),
                    }));
                  }}
                >
                  <span>{city.label}</span>
                  {noteText && <span className="west-badge west-badge-gold">{noteText}</span>}
                </button>
              );
            })}
          </div>

          {/* Transit Date/Time Controls */}
          {mode === 'transits' && (
            <div style={{ marginTop: '0.9rem', paddingTop: '0.85rem', borderTop: '1px solid var(--west-border)' }}>
              <p className="west-kicker">
                {lang === 'vi' ? 'Thời Điểm Quá Cảnh (UTC)' : 'Transit Epoch (UTC)'}
              </p>
              <div className="west-form-grid">
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Ngày quá cảnh (UTC)' : 'Transit Date (UTC)'}
                  </span>
                  <input
                    type="date"
                    className="west-input west-mono"
                    data-testid="west-transit-date"
                    value={transitDate}
                    onChange={(e) => setTransitDate(e.target.value)}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Giờ quá cảnh (UTC)' : 'Transit Time (UTC)'}
                  </span>
                  <input
                    type="time"
                    className="west-input west-mono"
                    data-testid="west-transit-time"
                    value={transitTime}
                    onChange={(e) => setTransitTime(e.target.value)}
                  />
                </label>
              </div>
            </div>
          )}

          {/* Synastry Partner B Controls */}
          {mode === 'synastry' && (
            <div style={{ marginTop: '0.9rem', paddingTop: '0.85rem', borderTop: '1px solid var(--west-border)' }}>
              <p className="west-kicker">
                {lang === 'vi' ? 'Lá Số B · Tọa Độ Đối Tác' : 'Chart B · Partner Coordinates'}
              </p>
              <div className="west-form-grid">
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Tên đối tác' : 'Partner Name'}
                  </span>
                  <input
                    type="text"
                    className="west-input"
                    value={personB.name ?? ''}
                    onChange={(e) => updatePersonB({ name: e.target.value })}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">{lang === 'vi' ? 'Ngày sinh' : 'Date'}</span>
                  <input
                    type="date"
                    className="west-input west-mono"
                    data-testid="west-personb-date"
                    value={personB.date}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      updatePersonB({ date: nextDate });
                      if (personB.timezone) {
                        const resolved = resolveIanaOffsetMinutes(
                          nextDate,
                          personB.time,
                          personB.timezone,
                        );
                        if (resolved !== null) {
                          setDraftsB((d) => ({ ...d, tzOffsetMinutes: String(resolved) }));
                        }
                      }
                    }}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Giờ địa phương' : 'Local Time'}
                  </span>
                  <input
                    type="time"
                    className="west-input west-mono"
                    value={personB.time}
                    onChange={(e) => {
                      const nextTime = e.target.value;
                      updatePersonB({ time: nextTime });
                      if (personB.timezone) {
                        const resolved = resolveIanaOffsetMinutes(
                          personB.date,
                          nextTime,
                          personB.timezone,
                        );
                        if (resolved !== null) {
                          setDraftsB((d) => ({ ...d, tzOffsetMinutes: String(resolved) }));
                        }
                      }
                    }}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Lệch UTC (phút)' : 'UTC Offset (min)'}
                  </span>
                  <input
                    type="number"
                    className="west-input west-mono"
                    value={draftsB.tzOffsetMinutes}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDraftsB((d) => ({ ...d, tzOffsetMinutes: raw }));
                      const parsed = parseNumericDraft(raw, -720, 840);
                      if (parsed !== null) {
                        updatePersonB({ timezone: undefined, tzOffsetMinutes: parsed });
                      }
                    }}
                    onBlur={() => {
                      if (parseNumericDraft(draftsB.tzOffsetMinutes, -720, 840) === null) {
                        const fallback = personB.timezone
                          ? (resolveIanaOffsetMinutes(personB.date, personB.time, personB.timezone) ?? 0)
                          : (personB.tzOffsetMinutes ?? 0);
                        setDraftsB((d) => ({ ...d, tzOffsetMinutes: String(fallback) }));
                      }
                    }}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">{lang === 'vi' ? 'Vĩ độ (°)' : 'Latitude (°)'}</span>
                  <input
                    type="number"
                    className="west-input west-mono"
                    step={0.01}
                    value={draftsB.latitudeDeg}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDraftsB((d) => ({ ...d, latitudeDeg: raw }));
                      const parsed = parseNumericDraft(raw, -89.99, 89.99);
                      if (parsed !== null) updatePersonB({ latitudeDeg: parsed });
                    }}
                    onBlur={() => {
                      if (parseNumericDraft(draftsB.latitudeDeg, -89.99, 89.99) === null) {
                        setDraftsB((d) => ({ ...d, latitudeDeg: String(personB.latitudeDeg) }));
                      }
                    }}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Kinh độ (°)' : 'Longitude (°)'}
                  </span>
                  <input
                    type="number"
                    className="west-input west-mono"
                    step={0.01}
                    value={draftsB.longitudeDeg}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDraftsB((d) => ({ ...d, longitudeDeg: raw }));
                      const parsed = parseNumericDraft(raw, -180, 180);
                      if (parsed !== null) updatePersonB({ longitudeDeg: parsed });
                    }}
                    onBlur={() => {
                      if (parseNumericDraft(draftsB.longitudeDeg, -180, 180) === null) {
                        setDraftsB((d) => ({ ...d, longitudeDeg: String(personB.longitudeDeg) }));
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </section>

        {error && (
          <div className="west-error" role="alert" data-testid="west-error-banner">
            <strong>{lang === 'vi' ? 'Lỗi tính toán:' : 'Calculation Error:'}</strong> {error}
          </div>
        )}

        {/* Polar Latitude Automatic House Fallback Banner */}
        {activeChart?.houses.houseFallbackApplied && (
          <div
            className="west-polar-banner"
            role="status"
            data-testid="west-polar-fallback-banner"
          >
            <div>
              {lang === 'vi' ? (
                <>
                  <strong>Chuyển hệ nhà vùng cực (|vĩ độ| ≥ 66.55°):</strong> Hệ nhà{' '}
                  <code className="west-mono">
                    {getWestHouseSystemLabel(activeChart.houses.requestedSystem, 'vi')}
                  </code>{' '}
                  tự động chuyển sang{' '}
                  <code className="west-mono">
                    {getWestHouseSystemLabel(activeChart.houses.effectiveSystem, 'vi')}
                  </code>
                  .
                </>
              ) : (
                <>
                  <strong>Polar Latitude Fallback Active (|lat| ≥ 66.55°):</strong> Requested{' '}
                  <code className="west-mono">{activeChart.houses.requestedSystem}</code> automatically
                  fell back to <code className="west-mono">{activeChart.houses.effectiveSystem}</code>.
                </>
              )}
            </div>
            <span className="west-badge west-badge-gold">
              {formatFallbackReason(activeChart.houses.fallbackReason, lang)}
            </span>
          </div>
        )}

        <div
          id="west-mode-tabpanel"
          role="tabpanel"
          aria-labelledby={`west-mode-tab-${mode}`}
          className="west-mode-tabpanel"
        >
          {mode !== 'vedic' && !activeChart && (
            <section
              className="west-card west-empty-state"
              data-testid="west-chart-state"
              aria-live="polite"
              aria-busy={loading}
            >
              {loading ? (
                <>
                  <strong>
                    {lang === 'vi'
                      ? 'Đang tính Lịch Tinh Tây Phương…'
                      : 'Computing Western Ephemeris…'}
                  </strong>
                  <span>
                    {lang === 'vi'
                      ? 'Đang xác định kinh độ hành tinh, đỉnh cung nhà, góc chiếu và điểm Hy Lạp cổ.'
                      : 'Calculating planetary longitudes, house cusps, aspects, and Hellenistic lots.'}
                  </span>
                </>
              ) : (
                <>
                  <strong>
                    {lang === 'vi' ? 'Chưa có bản đồ sao được tính' : 'No chart computed yet'}
                  </strong>
                  <span>
                    {lang === 'vi'
                      ? 'Điều chỉnh tọa độ sinh phía trên hoặc chọn Tính Lại Lá Số để dựng vòng tròn và bảng tra.'
                      : 'Adjust birth coordinates above or select Recalculate Chart to render the wheel and tables.'}
                  </span>
                </>
              )}
            </section>
          )}

          {/* Astronomical Telemetry Bar */}
          {activeChart && mode !== 'vedic' && (
            <section
              className="west-telemetry-grid"
              aria-label={lang === 'vi' ? 'Thông số thiên văn' : 'Astronomical telemetry'}
            >
              <div className="west-telemetry-item">
                <div className="west-telemetry-label">JD (UT / TT)</div>
                <div className="west-telemetry-value" data-testid="west-telemetry-jd">
                  {activeChart.julianDayUt.toFixed(4)}
                </div>
              </div>
              <div className="west-telemetry-item">
                <div className="west-telemetry-label">
                  {lang === 'vi' ? 'ΔT / Độ nghiêng trục' : 'ΔT / Obliquity'}
                </div>
                <div className="west-telemetry-value">
                  {activeChart.deltaTSeconds.toFixed(1)}s · {activeChart.obliquityTrueDeg.toFixed(3)}°
                </div>
              </div>
              <div className="west-telemetry-item">
                <div className="west-telemetry-label">GMST / LST</div>
                <div className="west-telemetry-value">
                  {activeChart.gmstDeg.toFixed(2)}° / {activeChart.lstDeg.toFixed(2)}°
                </div>
              </div>
              <div className="west-telemetry-item">
                <div className="west-telemetry-label">
                  {lang === 'vi' ? 'Cung Mọc / Thiên Đỉnh' : 'Ascendant / MC'}
                </div>
                <div className="west-telemetry-value" data-testid="west-telemetry-angles">
                  {formatSignDegree(activeChart.angles.ascDeg, lang)} ·{' '}
                  {formatSignDegree(activeChart.angles.mcDeg, lang)}
                </div>
              </div>
              <div className="west-telemetry-item">
                <div className="west-telemetry-label">
                  {lang === 'vi' ? 'Nhật Dạ · Hoàng Đạo' : 'Sect · Zodiac'}
                </div>
                <div className="west-telemetry-value">
                  {activeChart.sect === 'day'
                    ? lang === 'vi'
                      ? 'Nhật sinh (Ngày)'
                      : 'Diurnal (Day)'
                    : lang === 'vi'
                      ? 'Dạ sinh (Đêm)'
                      : 'Nocturnal (Night)'}{' '}
                  ·{' '}
                  {activeChart.zodiac === 'sidereal'
                    ? lang === 'vi'
                      ? `Hằng tinh (${activeChart.ayanamsaDeg.toFixed(2)}°)`
                      : `Sidereal (${activeChart.ayanamsaDeg.toFixed(2)}°)`
                    : lang === 'vi'
                      ? 'Chí tuyến'
                      : 'Tropical'}
                </div>
              </div>
              <div className="west-telemetry-item">
                <div className="west-telemetry-label">
                  {lang === 'vi' ? 'Mã băm RFC 8785 SHA-256' : 'RFC 8785 SHA-256'}
                </div>
                <div className="west-telemetry-value" data-testid="west-telemetry-sha256">
                  {activeChart.sha256.slice(0, 14)}…
                </div>
              </div>
            </section>
          )}

          {/* Main Workspace: Interactive Wheel + Structured Tables */}
          {activeChart && mode !== 'vedic' && (
            <div className="west-workspace-grid">
              {/* Left Column: Interactive SVG Wheel */}
              <section
                className="west-card west-wheel-wrap"
                aria-label={lang === 'vi' ? 'Bản đồ sao tương tác' : 'Interactive natal wheel'}
              >
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <p className="west-kicker">
                      {lang === 'vi' ? 'Vòng Tròn Tinh Bàn Tương Tác' : 'Interactive Astrolabe Wheel'}
                    </p>
                    <h2 className="west-section-title" style={{ marginBottom: 0 }}>
                      {personA.name || (lang === 'vi' ? 'Bản Đồ Gốc' : 'Natal Chart')}
                    </h2>
                  </div>
                  {selectedBody && (
                    <button
                      type="button"
                      className="west-chip active"
                      onClick={() => setSelectedBodyId(null)}
                    >
                      {lang === 'vi'
                        ? `Bỏ lọc ${getWestBodyLabel(selectedBody.id, 'vi')} ×`
                        : `Clear ${BODY_LABELS[selectedBody.id] ?? selectedBody.id} filter ×`}
                    </button>
                  )}
                </div>

                <NatalWheelSvg
                  chart={activeChart}
                  outerBodies={
                    mode === 'transits'
                      ? transitsData?.transitBodies
                      : mode === 'synastry'
                        ? synastryData?.chartB.bodies
                        : undefined
                  }
                  outerLabel={
                    mode === 'transits'
                      ? lang === 'vi'
                        ? 'Quá cảnh'
                        : 'Transit'
                      : lang === 'vi'
                        ? 'Lá số B'
                        : 'Chart B'
                  }
                  selectedBodyId={selectedBodyId}
                  onSelectBody={setSelectedBodyId}
                  lang={lang}
                />

                {/* Selected Body Inspector Strip */}
                {selectedBody ? (
                  <div
                    style={{
                      width: '100%',
                      borderRadius: '10px',
                      border: '1px solid var(--west-border-strong)',
                      background: 'var(--west-bg-recessed)',
                      padding: '0.75rem 0.9rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.4rem',
                      }}
                    >
                      <strong>
                        {BODY_GLYPHS[selectedBody.id]} {getWestBodyLabel(selectedBody.id, lang)} —{' '}
                        {formatDms(selectedBody.degreeInSign)}{' '}
                        {getWestSignLabel(selectedBody.sign, lang)} (
                        {lang === 'vi' ? `Nhà ${selectedBody.house}` : `House ${selectedBody.house}`})
                      </strong>
                      <span className="west-mono" style={{ color: 'var(--west-gold-ink)', fontSize: '0.82rem' }}>
                        {lang === 'vi' ? 'Phẩm chất' : 'Dignity'}{' '}
                        {selectedBody.dignities.essentialScore >= 0 ? '+' : ''}
                        {selectedBody.dignities.essentialScore}
                      </span>
                    </div>
                    <div className="west-badge-row" style={{ marginTop: '0.4rem' }}>
                      <span className="west-badge">
                        {lang === 'vi' ? 'Tốc độ' : 'Speed'}{' '}
                        {selectedBody.speedLonDegPerDay.toFixed(3)}°/d
                      </span>
                      <span className="west-badge">
                        {lang === 'vi' ? 'Xích vĩ' : 'Decl'}{' '}
                        {selectedBody.declinationDeg.toFixed(2)}°
                      </span>
                      {selectedBody.isRetrograde && (
                        <span className="west-badge west-badge-rose">
                          {lang === 'vi' ? 'Nghịch hành' : 'Retrograde'}
                        </span>
                      )}
                      {selectedBody.isStationary && (
                        <span className="west-badge west-badge-gold">
                          {lang === 'vi' ? 'Lưu trú' : 'Stationary'}
                        </span>
                      )}
                      {selectedBody.isOutOfBounds && (
                        <span className="west-badge west-badge-azure">
                          {lang === 'vi' ? 'Ngoài giới hạn' : 'Out of Bounds'}
                        </span>
                      )}
                      {selectedBody.dignities.tags.map((tag) => (
                        <span key={tag} className="west-badge west-badge-emerald">
                          {getDignityTagLabel(tag, lang)}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--west-ink-muted)', textAlign: 'center' }}>
                    {lang === 'vi'
                      ? 'Chạm vào biểu tượng hành tinh trên vòng tròn để lọc góc chiếu và xem phẩm chất.'
                      : 'Click any planet glyph on the wheel to isolate its aspect chords and inspect dignity telemetry.'}
                  </p>
                )}
              </section>

              {/* Right Column: Mode-Specific Analysis Tables */}
              <section
                className="west-card"
                aria-label={lang === 'vi' ? 'Bảng dữ liệu chiêm tinh' : 'Astrological data tables'}
              >
                {mode === 'natal' && (
                  <>
                    {renderNatalSummary(activeChart)}

                    <div
                      className="west-tabs"
                      role="tablist"
                      aria-label={
                        lang === 'vi' ? 'Bảng phân tích bản đồ gốc' : 'Natal analysis panels'
                      }
                      style={{ marginBottom: '0.9rem' }}
                    >
                      {WEST_TABLE_TABS.map((t, idx) => {
                        const tabLabel = lang === 'vi' ? t.vi : t.en;
                        return (
                          <button
                            key={t.id}
                            id={`west-natal-tab-${t.id}`}
                            type="button"
                            role="tab"
                            data-testid={`west-tab-${t.id}`}
                            aria-selected={tableTab === t.id}
                            aria-controls="west-natal-tabpanel"
                            tabIndex={tableTab === t.id ? 0 : -1}
                            className={`west-tab ${tableTab === t.id ? 'active' : ''}`}
                            onClick={() => setTableTab(t.id)}
                            onKeyDown={(e) =>
                              handleRovingTabKeyDown(e, idx, WEST_TABLE_TABS.length, (nextIdx) =>
                                setTableTab(WEST_TABLE_TABS[nextIdx]!.id),
                              )
                            }
                          >
                            {t.id === 'aspects'
                              ? `${tabLabel} (${activeChart.aspects.length})`
                              : tabLabel}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      id="west-natal-tabpanel"
                      role="tabpanel"
                      aria-labelledby={`west-natal-tab-${tableTab}`}
                    >
                      {tableTab === 'planets' && (
                        <>
                          <div className="west-table-wrap has-mobile-cards" data-testid="west-planets-table">
                            <table className="west-table">
                              <thead>
                                <tr>
                                  <th>{lang === 'vi' ? 'Hành tinh' : 'Body'}</th>
                                  <th>{lang === 'vi' ? 'Vị trí' : 'Position'}</th>
                                  <th>{lang === 'vi' ? 'Nhà' : 'House'}</th>
                                  <th>{lang === 'vi' ? 'Tốc độ' : 'Speed'}</th>
                                  <th>{lang === 'vi' ? 'Xích vĩ' : 'Decl.'}</th>
                                  <th>{lang === 'vi' ? 'Trạng thái' : 'Flags'}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeChart.bodies.map((b) => {
                                  const isSelected = selectedBodyId === b.id;
                                  const toggleBody = () => setSelectedBodyId(isSelected ? null : b.id);
                                  const bodyName = getWestBodyLabel(b.id, lang);
                                  const signName = getWestSignLabel(b.sign, lang);
                                  return (
                                    <tr
                                      key={b.id}
                                      tabIndex={0}
                                      className={`west-planet-row ${isSelected ? 'is-selected' : ''}`}
                                      data-selected={isSelected ? 'true' : 'false'}
                                      aria-label={
                                        lang === 'vi'
                                          ? `Chọn ${bodyName} tại ${signName}, Nhà ${b.house}`
                                          : `Select ${bodyName} in ${signName}, House ${b.house}`
                                      }
                                      onClick={toggleBody}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          toggleBody();
                                        }
                                      }}
                                      style={{ cursor: 'pointer' }}
                                    >
                                      <td>
                                        <strong>
                                          {BODY_GLYPHS[b.id]} {bodyName}
                                        </strong>
                                      </td>
                                      <td className="west-mono">
                                        {formatDms(b.degreeInSign)} {signName}
                                      </td>
                                      <td className="west-mono">
                                        {lang === 'vi' ? `Nhà ${b.house}` : `H${b.house}`}
                                      </td>
                                      <td className="west-mono">{b.speedLonDegPerDay.toFixed(3)}°</td>
                                      <td className="west-mono">{b.declinationDeg.toFixed(2)}°</td>
                                      <td>
                                        <div className="west-badge-row">
                                          {b.isRetrograde && (
                                            <span className="west-badge west-badge-rose">
                                              {lang === 'vi' ? 'Nghịch' : 'Rx'}
                                            </span>
                                          )}
                                          {b.isStationary && (
                                            <span className="west-badge west-badge-gold">
                                              {lang === 'vi' ? 'Lưu' : 'Stat'}
                                            </span>
                                          )}
                                          {b.isOutOfBounds && (
                                            <span className="west-badge west-badge-azure">
                                              {lang === 'vi' ? 'Ngoài biên' : 'OOB'}
                                            </span>
                                          )}
                                          {!b.isRetrograde && !b.isStationary && !b.isOutOfBounds && (
                                            <span className="west-badge">
                                              {lang === 'vi' ? 'Thuận hành' : 'Direct'}
                                            </span>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          <div className="west-mobile-card-list" data-testid="west-planets-mobile-cards">
                            {activeChart.bodies.map((b) => {
                              const isSelected = selectedBodyId === b.id;
                              const toggleBody = () => setSelectedBodyId(isSelected ? null : b.id);
                              const bodyName = getWestBodyLabel(b.id, lang);
                              const signName = getWestSignLabel(b.sign, lang);
                              return (
                                <button
                                  key={`mob-${b.id}`}
                                  type="button"
                                  className={`west-mobile-card west-mobile-card-btn ${isSelected ? 'is-selected' : ''}`}
                                  data-selected={isSelected ? 'true' : 'false'}
                                  aria-label={
                                    lang === 'vi'
                                      ? `Xem chi tiết ${bodyName} tại ${signName}`
                                      : `Inspect ${bodyName} in ${signName}`
                                  }
                                  onClick={toggleBody}
                                >
                                  <div className="west-mobile-card-head">
                                    <strong>
                                      {BODY_GLYPHS[b.id]} {bodyName}
                                    </strong>
                                    <span className="west-mono" style={{ fontSize: '0.82rem' }}>
                                      {formatDms(b.degreeInSign)} {signName}
                                    </span>
                                  </div>
                                  <div className="west-mobile-card-grid">
                                    <div className="west-mobile-card-kv">
                                      <span className="west-mobile-card-k">
                                        {lang === 'vi' ? 'Nhà' : 'House'}
                                      </span>
                                      <span className="west-mobile-card-v west-mono">
                                        {lang === 'vi' ? `Nhà ${b.house}` : `H${b.house}`}
                                      </span>
                                    </div>
                                    <div className="west-mobile-card-kv">
                                      <span className="west-mobile-card-k">
                                        {lang === 'vi' ? 'Tốc độ / Xích vĩ' : 'Speed / Decl.'}
                                      </span>
                                      <span className="west-mobile-card-v west-mono">
                                        {b.speedLonDegPerDay.toFixed(3)}° · {b.declinationDeg.toFixed(2)}°
                                      </span>
                                    </div>
                                  </div>
                                  <div className="west-badge-row">
                                    {b.isRetrograde && (
                                      <span className="west-badge west-badge-rose">
                                        {lang === 'vi' ? 'Nghịch hành' : 'Rx'}
                                      </span>
                                    )}
                                    {b.isStationary && (
                                      <span className="west-badge west-badge-gold">
                                        {lang === 'vi' ? 'Lưu trú' : 'Stat'}
                                      </span>
                                    )}
                                    {b.isOutOfBounds && (
                                      <span className="west-badge west-badge-azure">
                                        {lang === 'vi' ? 'Ngoài giới hạn' : 'OOB'}
                                      </span>
                                    )}
                                    {!b.isRetrograde && !b.isStationary && !b.isOutOfBounds && (
                                      <span className="west-badge">
                                        {lang === 'vi' ? 'Thuận hành' : 'Direct'}
                                      </span>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </>
                      )}

                      {tableTab === 'houses' && (
                        <div className="west-table-wrap" data-testid="west-houses-table">
                          <p style={{ marginTop: 0, fontSize: '0.82rem', color: 'var(--west-ink-secondary)' }}>
                            {lang === 'vi' ? 'Yêu cầu:' : 'Requested:'}{' '}
                            <strong className="west-mono">
                              {lang === 'vi'
                                ? getWestHouseSystemLabel(activeChart.houses.requestedSystem, 'vi')
                                : activeChart.houses.requestedSystem}
                            </strong>{' '}
                            · {lang === 'vi' ? 'Hiệu lực:' : 'Effective:'}{' '}
                            <strong className="west-mono">
                              {lang === 'vi'
                                ? getWestHouseSystemLabel(activeChart.houses.effectiveSystem, 'vi')
                                : activeChart.houses.effectiveSystem}
                            </strong>
                            {activeChart.houses.houseFallbackApplied
                              ? lang === 'vi'
                                ? ' (Chuyển đổi vùng cực)'
                                : ' (Polar Fallback)'
                              : ''}
                          </p>
                          <table className="west-table">
                            <thead>
                              <tr>
                                <th>{lang === 'vi' ? 'Nhà' : 'House'}</th>
                                <th>{lang === 'vi' ? 'Đỉnh cung' : 'Cusp Sign'}</th>
                                <th>{lang === 'vi' ? 'Độ tuyệt đối' : 'Absolute °'}</th>
                                <th>{lang === 'vi' ? 'Hành tinh tọa thủ' : 'Occupants'}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {activeChart.houses.cuspsDeg.map((cusp, idx) => {
                                const hNum = idx + 1;
                                const occupants = activeChart.bodies.filter((b) => b.house === hNum);
                                return (
                                  <tr key={hNum}>
                                    <td className="west-mono">
                                      <strong>{lang === 'vi' ? `Nhà ${hNum}` : `House ${hNum}`}</strong>
                                      {hNum === 1 ? ' (ASC)' : hNum === 4 ? ' (IC)' : hNum === 7 ? ' (DSC)' : hNum === 10 ? ' (MC)' : ''}
                                    </td>
                                    <td className="west-mono">{formatSignDegree(cusp, lang)}</td>
                                    <td className="west-mono">{cusp.toFixed(2)}°</td>
                                    <td>
                                      <div className="west-badge-row">
                                        {occupants.length > 0 ? (
                                          occupants.map((occ) => (
                                            <span key={occ.id} className="west-badge west-badge-gold">
                                              {BODY_GLYPHS[occ.id]} {getWestBodyLabel(occ.id, lang)}
                                            </span>
                                          ))
                                        ) : (
                                          <span style={{ color: 'var(--west-ink-muted)' }}>—</span>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {tableTab === 'aspects' && (
                        <>
                          <div className="west-table-wrap has-mobile-cards" data-testid="west-aspects-table">
                            <table className="west-table">
                              <thead>
                                <tr>
                                  <th>{lang === 'vi' ? 'Cặp hành tinh' : 'Pair'}</th>
                                  <th>{lang === 'vi' ? 'Góc chiếu' : 'Aspect'}</th>
                                  <th>{lang === 'vi' ? 'Sai số' : 'Orb'}</th>
                                  <th>{lang === 'vi' ? 'Chuyển động' : 'Motion'}</th>
                                  <th>{lang === 'vi' ? 'Quan hệ cung' : 'Sign'}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeChart.aspects.length === 0 ? (
                                  <tr data-testid="west-aspects-empty">
                                    <td colSpan={5} className="west-empty-cell">
                                      {lang === 'vi'
                                        ? 'Không phát hiện góc chiếu chính nào trong biên độ cho phép.'
                                        : 'No major natal aspects detected within configured orbs.'}
                                    </td>
                                  </tr>
                                ) : (
                                  activeChart.aspects.map((asp, idx) => (
                                    <tr key={`${asp.bodyA}-${asp.bodyB}-${idx}`}>
                                      <td>
                                        {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)} —{' '}
                                        {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                                      </td>
                                      <td>
                                        <span
                                          className={`west-badge ${
                                            asp.aspect === 'trine' || asp.aspect === 'sextile'
                                              ? 'west-badge-emerald'
                                              : asp.aspect === 'square' || asp.aspect === 'opposition'
                                                ? 'west-badge-rose'
                                                : 'west-badge-gold'
                                          }`}
                                        >
                                          {getWestAspectLabel(asp.aspect, lang)} ({asp.exactAngleDeg}°)
                                        </span>
                                      </td>
                                      <td className="west-mono">{asp.orbDeg.toFixed(2)}°</td>
                                      <td>
                                        <span className={`west-badge ${asp.applying ? 'west-badge-azure' : ''}`}>
                                          {asp.applying
                                            ? lang === 'vi'
                                              ? 'Đang tiến tới'
                                              : 'Applying'
                                            : lang === 'vi'
                                              ? 'Đang tách rời'
                                              : 'Separating'}
                                        </span>
                                      </td>
                                      <td>
                                        {asp.outOfSign ? (
                                          <span className="west-badge west-badge-rose">
                                            {lang === 'vi' ? 'Khác cung' : 'Out of Sign'}
                                          </span>
                                        ) : (
                                          <span className="west-badge">
                                            {lang === 'vi' ? 'Cùng cung' : 'In Sign'}
                                          </span>
                                        )}
                                      </td>
                                    </tr>
                                  ))
                                )}
                              </tbody>
                            </table>
                          </div>

                          <div className="west-mobile-card-list" data-testid="west-aspects-mobile-cards">
                            {activeChart.aspects.length === 0 ? (
                              <div className="west-empty-state">
                                <span>
                                  {lang === 'vi'
                                    ? 'Không phát hiện góc chiếu chính nào trong biên độ cho phép.'
                                    : 'No major natal aspects detected within configured orbs.'}
                                </span>
                              </div>
                            ) : (
                              activeChart.aspects.map((asp, idx) => (
                                <div key={`mob-asp-${asp.bodyA}-${asp.bodyB}-${idx}`} className="west-mobile-card">
                                  <div className="west-mobile-card-head">
                                    <strong>
                                      {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)} —{' '}
                                      {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                                    </strong>
                                    <span
                                      className={`west-badge ${
                                        asp.aspect === 'trine' || asp.aspect === 'sextile'
                                          ? 'west-badge-emerald'
                                          : asp.aspect === 'square' || asp.aspect === 'opposition'
                                            ? 'west-badge-rose'
                                            : 'west-badge-gold'
                                      }`}
                                    >
                                      {getWestAspectLabel(asp.aspect, lang)} ({asp.exactAngleDeg}°)
                                    </span>
                                  </div>
                                  <div className="west-mobile-card-grid">
                                    <div className="west-mobile-card-kv">
                                      <span className="west-mobile-card-k">
                                        {lang === 'vi' ? 'Sai số' : 'Orb'}
                                      </span>
                                      <span className="west-mobile-card-v west-mono">
                                        {asp.orbDeg.toFixed(2)}°
                                      </span>
                                    </div>
                                    <div className="west-mobile-card-kv">
                                      <span className="west-mobile-card-k">
                                        {lang === 'vi' ? 'Trạng thái' : 'Motion / Sign'}
                                      </span>
                                      <span className="west-mobile-card-v">
                                        {asp.applying
                                          ? lang === 'vi'
                                            ? 'Đang tiến tới'
                                            : 'Applying'
                                          : lang === 'vi'
                                            ? 'Đang tách rời'
                                            : 'Separating'}{' '}
                                        ·{' '}
                                        {asp.outOfSign
                                          ? lang === 'vi'
                                            ? 'Khác cung'
                                            : 'Out of Sign'
                                          : lang === 'vi'
                                            ? 'Cùng cung'
                                            : 'In Sign'}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </>
                      )}

                      {tableTab === 'dignities' && (
                        <div className="west-table-wrap" data-testid="west-dignities-table">
                          <table className="west-table">
                            <thead>
                              <tr>
                                <th>{lang === 'vi' ? 'Hành tinh' : 'Body'}</th>
                                <th>{lang === 'vi' ? 'Vị trí' : 'Placement'}</th>
                                <th>{lang === 'vi' ? 'Điểm' : 'Score'}</th>
                                <th>{lang === 'vi' ? 'Thẻ phẩm chất thiết yếu' : 'Essential Tags'}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {activeChart.bodies.map((b) => (
                                <tr key={b.id}>
                                  <td>
                                    <strong>
                                      {BODY_GLYPHS[b.id]} {getWestBodyLabel(b.id, lang)}
                                    </strong>
                                  </td>
                                  <td className="west-mono">
                                    {formatDms(b.degreeInSign)} {getWestSignLabel(b.sign, lang)}
                                  </td>
                                  <td className="west-mono">
                                    <span
                                      className={`west-badge ${
                                        b.dignities.essentialScore > 0
                                          ? 'west-badge-emerald'
                                          : b.dignities.essentialScore < 0
                                            ? 'west-badge-rose'
                                            : ''
                                      }`}
                                    >
                                      {b.dignities.essentialScore > 0 ? '+' : ''}
                                      {b.dignities.essentialScore}
                                    </span>
                                  </td>
                                  <td>
                                    <div className="west-badge-row">
                                      {b.dignities.tags.map((tag) => (
                                        <span key={tag} className="west-badge west-badge-gold">
                                          {getDignityTagLabel(tag, lang)}
                                        </span>
                                      ))}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {tableTab === 'hellenistic' && (
                        <div data-testid="west-hellenistic-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                          <div className="west-profection-box">
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.5rem',
                                marginBottom: '0.4rem',
                              }}
                            >
                              <p className="west-kicker" style={{ margin: 0 }}>
                                {lang === 'vi'
                                  ? `Tiểu Hạn Năm (${personA.profectionYear ?? getDefaultProfectionYear()})`
                                  : `Annual Profection (${personA.profectionYear ?? getDefaultProfectionYear()})`}
                              </p>
                              <button
                                type="button"
                                className="west-btn"
                                data-testid="west-profection-toggle"
                                aria-expanded={profectionNoteOpen}
                                style={{ minHeight: '36px', fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}
                                onClick={() => setProfectionNoteOpen((v) => !v)}
                              >
                                {profectionNoteOpen
                                  ? lang === 'vi'
                                    ? 'Ẩn giải nghĩa Tiểu Hạn'
                                    : 'Hide Interpretation'
                                  : lang === 'vi'
                                    ? 'Xem giải nghĩa Tiểu Hạn'
                                    : 'Interpret Profection'}
                              </button>
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'baseline' }}>
                              <div>
                                <div className="west-telemetry-label">
                                  {lang === 'vi' ? 'Tuổi tròn' : 'Age'}
                                </div>
                                <div className="west-telemetry-value">
                                  {activeChart.hellenistic.annualProfection.age}{' '}
                                  {lang === 'vi' ? 'tuổi' : 'yrs'}
                                </div>
                              </div>
                              <div>
                                <div className="west-telemetry-label">
                                  {lang === 'vi' ? 'Nhà Tiểu Hạn' : 'Profected House'}
                                </div>
                                <div className="west-telemetry-value">
                                  {lang === 'vi'
                                    ? `Nhà ${activeChart.hellenistic.annualProfection.profectedHouse}`
                                    : `House ${activeChart.hellenistic.annualProfection.profectedHouse}`}
                                </div>
                              </div>
                              <div>
                                <div className="west-telemetry-label">
                                  {lang === 'vi' ? 'Cung Hoàng Đạo' : 'Profected Sign'}
                                </div>
                                <div className="west-telemetry-value">
                                  {getWestSignLabel(activeChart.hellenistic.annualProfection.profectedSign, lang)}
                                </div>
                              </div>
                              <div>
                                <div className="west-telemetry-label">
                                  {lang === 'vi' ? 'Chủ Tinh Năm' : 'Lord of the Year'}
                                </div>
                                <div className="west-telemetry-value" style={{ color: 'var(--west-gold-ink)' }}>
                                  {BODY_GLYPHS[activeChart.hellenistic.annualProfection.lordOfTheYear]}{' '}
                                  {getWestBodyLabel(
                                    activeChart.hellenistic.annualProfection.lordOfTheYear,
                                    lang,
                                  )}
                                </div>
                              </div>
                            </div>
                            {profectionNoteOpen && (
                              <div
                                data-testid="west-profection-interpretation"
                                role="region"
                                aria-label={
                                  lang === 'vi'
                                    ? 'Giải nghĩa Tiểu Hạn Năm'
                                    : 'Annual Profection interpretation'
                                }
                                style={{
                                  marginTop: '0.75rem',
                                  paddingTop: '0.65rem',
                                  borderTop: '1px dashed var(--west-border)',
                                  fontSize: '0.84rem',
                                  lineHeight: 1.6,
                                  color: 'var(--west-ink-secondary)',
                                }}
                              >
                                {buildProfectionInterpretation(
                                  activeChart.hellenistic.annualProfection,
                                  activeChart,
                                  lang,
                                )}
                              </div>
                            )}
                          </div>

                          <div className="west-table-wrap">
                            <table className="west-table">
                              <thead>
                                <tr>
                                  <th>
                                    {lang === 'vi'
                                      ? 'Điểm Ả Rập / Hy Lạp Cổ'
                                      : 'Arabic / Hellenistic Lot'}
                                  </th>
                                  <th>{lang === 'vi' ? 'Vị trí' : 'Position'}</th>
                                  <th>{lang === 'vi' ? 'Nhà' : 'House'}</th>
                                  <th>
                                    {lang === 'vi'
                                      ? `Công thức (${activeChart.sect === 'day' ? 'Ngày' : 'Đêm'})`
                                      : `Sect Formula (${activeChart.sect})`}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {activeChart.hellenistic.lots.map((lot) => (
                                  <tr key={lot.id}>
                                    <td>
                                      <strong>{getLotLabel(lot.id, lot.name, lang)}</strong>
                                    </td>
                                    <td className="west-mono">
                                      {formatDms(lot.degreeInSign)} {getWestSignLabel(lot.sign, lang)}
                                    </td>
                                    <td className="west-mono">
                                      {lang === 'vi' ? `Nhà ${lot.house}` : `H${lot.house}`}
                                    </td>
                                    <td className="west-mono" style={{ color: 'var(--west-ink-secondary)' }}>
                                      {formatLotFormula(lot.formula, lang)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {mode === 'transits' &&
                  (transitsData ? (
                    <div data-testid="west-transits-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {renderTransitsSummary(transitsData)}

                      <div className="west-aspect-bar">
                        <div>
                          <p className="west-kicker">
                            {lang === 'vi'
                              ? `Thời điểm quá cảnh · ${transitsData.transitUtcIso}`
                              : `Transit Snapshot · ${transitsData.transitUtcIso}`}
                          </p>
                          <h2 className="west-section-title" style={{ marginBottom: 0 }}>
                            {lang === 'vi'
                              ? `Góc Chiếu Gốc–Quá Cảnh (${transitsData.natalToTransitAspects.length})`
                              : `Natal-to-Transit Aspects (${transitsData.natalToTransitAspects.length})`}
                          </h2>
                        </div>
                        {transitsData.natalToTransitAspects.length > 24 && (
                          <button
                            type="button"
                            className="west-btn"
                            data-testid="west-transits-toggle-all-aspects"
                            onClick={() => setShowAllTransitAspects((prev) => !prev)}
                          >
                            {showAllTransitAspects
                              ? lang === 'vi'
                                ? 'Thu gọn 24 góc sát nhất'
                                : 'Show Top 24'
                              : lang === 'vi'
                                ? `Xem tất cả (${transitsData.natalToTransitAspects.length})`
                                : `Show All (${transitsData.natalToTransitAspects.length})`}
                          </button>
                        )}
                      </div>

                      {(() => {
                        const selectedTransitAspect = selectedTransitKey
                          ? displayedTransitAspects.find(
                              (asp, idx) => `${asp.bodyA}-${asp.aspect}-${asp.bodyB}-${idx}` === selectedTransitKey,
                            ) ?? null
                          : null;

                        return (
                          <>
                            {selectedTransitAspect && (
                              <div
                                data-testid="west-transit-interpretation"
                                role="region"
                                aria-label={
                                  lang === 'vi'
                                    ? 'Giải nghĩa góc chiếu quá cảnh đã chọn'
                                    : 'Selected transit aspect interpretation'
                                }
                                style={{
                                  borderRadius: '10px',
                                  border: '1px solid var(--west-gold-ink)',
                                  background: 'var(--west-bg-recessed)',
                                  padding: '0.75rem 0.9rem',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '0.4rem',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '0.5rem',
                                  }}
                                >
                                  <strong style={{ fontSize: '0.88rem', color: 'var(--west-ink)' }}>
                                    {BODY_GLYPHS[selectedTransitAspect.bodyA]}{' '}
                                    {getWestBodyLabel(selectedTransitAspect.bodyA, lang)}{' '}
                                    {getWestAspectLabel(selectedTransitAspect.aspect, lang)}{' '}
                                    {BODY_GLYPHS[selectedTransitAspect.bodyB]}{' '}
                                    {getWestBodyLabel(selectedTransitAspect.bodyB, lang)}{' '}
                                    <span className="west-mono" style={{ color: 'var(--west-gold-ink)' }}>
                                      ({selectedTransitAspect.orbDeg.toFixed(2)}°)
                                    </span>
                                  </strong>
                                  <button
                                    type="button"
                                    className="west-btn"
                                    style={{ minHeight: '32px', fontSize: '0.75rem', padding: '0.2rem 0.55rem' }}
                                    onClick={() => setSelectedTransitKey(null)}
                                  >
                                    {lang === 'vi' ? 'Đóng' : 'Close'}
                                  </button>
                                </div>
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: '0.84rem',
                                    lineHeight: 1.6,
                                    color: 'var(--west-ink-secondary)',
                                  }}
                                >
                                  {buildTransitAspectInterpretation(
                                    selectedTransitAspect,
                                    transitsData,
                                    natalData,
                                    lang,
                                  )}
                                </p>
                              </div>
                            )}

                            <div className="west-table-wrap has-mobile-cards">
                              <table className="west-table">
                                <thead>
                                  <tr>
                                    <th>{lang === 'vi' ? 'Hành tinh quá cảnh' : 'Transit Body'}</th>
                                    <th>{lang === 'vi' ? 'Góc chiếu' : 'Aspect'}</th>
                                    <th>{lang === 'vi' ? 'Hành tinh gốc' : 'Natal Body'}</th>
                                    <th>{lang === 'vi' ? 'Sai số' : 'Orb'}</th>
                                    <th>{lang === 'vi' ? 'Chuyển động' : 'Motion'}</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {transitsData.natalToTransitAspects.length === 0 ? (
                                    <tr data-testid="west-transits-aspects-empty">
                                      <td colSpan={5} className="west-empty-cell">
                                        {lang === 'vi'
                                          ? 'Không phát hiện góc chiếu quá cảnh nào cho thời điểm này.'
                                          : 'No natal-to-transit aspects detected for this epoch.'}
                                      </td>
                                    </tr>
                                  ) : (
                                    displayedTransitAspects.map((asp, idx) => {
                                      const rowKey = `${asp.bodyA}-${asp.aspect}-${asp.bodyB}-${idx}`;
                                      const isSelected = selectedTransitKey === rowKey;
                                      return (
                                        <tr
                                          key={`tr-${rowKey}`}
                                          className={`west-planet-row${isSelected ? ' is-selected' : ''}`}
                                          style={{ cursor: 'pointer' }}
                                          onClick={() =>
                                            setSelectedTransitKey((prev) => (prev === rowKey ? null : rowKey))
                                          }
                                        >
                                          <td>
                                            <button
                                              type="button"
                                              data-testid={`west-transit-aspect-btn-${idx}`}
                                              aria-expanded={isSelected}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedTransitKey((prev) =>
                                                  prev === rowKey ? null : rowKey,
                                                );
                                              }}
                                              style={{
                                                background: 'transparent',
                                                border: 0,
                                                padding: 0,
                                                color: 'inherit',
                                                font: 'inherit',
                                                cursor: 'pointer',
                                                textAlign: 'left',
                                              }}
                                            >
                                              {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)}
                                            </button>
                                          </td>
                                          <td>
                                            <span className="west-badge west-badge-azure">
                                              {getWestAspectLabel(asp.aspect, lang)}
                                            </span>
                                          </td>
                                          <td>
                                            {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                                          </td>
                                          <td className="west-mono">{asp.orbDeg.toFixed(2)}°</td>
                                          <td>
                                            <span className="west-badge">
                                              {asp.applying
                                                ? lang === 'vi'
                                                  ? 'Đang tiến tới'
                                                  : 'Applying'
                                                : lang === 'vi'
                                                  ? 'Đang tách rời'
                                                  : 'Separating'}
                                            </span>
                                          </td>
                                        </tr>
                                      );
                                    })
                                  )}
                                </tbody>
                              </table>
                            </div>

                            <div className="west-mobile-card-list" data-testid="west-transits-mobile-cards">
                              {transitsData.natalToTransitAspects.length === 0 ? (
                                <div className="west-empty-state">
                                  <span>
                                    {lang === 'vi'
                                      ? 'Không phát hiện góc chiếu quá cảnh nào cho thời điểm này.'
                                      : 'No natal-to-transit aspects detected for this epoch.'}
                                  </span>
                                </div>
                              ) : (
                                displayedTransitAspects.map((asp, idx) => {
                                  const rowKey = `${asp.bodyA}-${asp.aspect}-${asp.bodyB}-${idx}`;
                                  const isSelected = selectedTransitKey === rowKey;
                                  return (
                                    <button
                                      key={`mob-tr-${rowKey}`}
                                      type="button"
                                      data-testid={`west-transit-mobile-btn-${idx}`}
                                      aria-expanded={isSelected}
                                      onClick={() =>
                                        setSelectedTransitKey((prev) => (prev === rowKey ? null : rowKey))
                                      }
                                      className={`west-mobile-card west-mobile-card-btn${isSelected ? ' is-selected' : ''}`}
                                    >
                                      <div className="west-mobile-card-head">
                                        <strong>
                                          {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)} →{' '}
                                          {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                                        </strong>
                                        <span className="west-badge west-badge-azure">
                                          {getWestAspectLabel(asp.aspect, lang)}
                                        </span>
                                      </div>
                                      <div className="west-mobile-card-grid">
                                        <div className="west-mobile-card-kv">
                                          <span className="west-mobile-card-k">
                                            {lang === 'vi' ? 'Sai số' : 'Orb'}
                                          </span>
                                          <span className="west-mobile-card-v west-mono">
                                            {asp.orbDeg.toFixed(2)}°
                                          </span>
                                        </div>
                                        <div className="west-mobile-card-kv">
                                          <span className="west-mobile-card-k">
                                            {lang === 'vi' ? 'Chuyển động' : 'Motion'}
                                          </span>
                                          <span className="west-mobile-card-v">
                                            {asp.applying
                                              ? lang === 'vi'
                                                ? 'Đang tiến tới'
                                                : 'Applying'
                                              : lang === 'vi'
                                                ? 'Đang tách rời'
                                                : 'Separating'}
                                          </span>
                                        </div>
                                      </div>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </>
                        );
                      })()}

                      <div>
                        <p className="west-kicker">
                          {lang === 'vi'
                            ? 'Vị Trí Quá Cảnh Trong Các Nhà Gốc'
                            : 'Transit Positions in Natal Houses'}
                        </p>
                        <div className="west-table-wrap">
                          <table className="west-table">
                            <thead>
                              <tr>
                                <th>{lang === 'vi' ? 'Hành tinh quá cảnh' : 'Transit Body'}</th>
                                <th>{lang === 'vi' ? 'Vị trí' : 'Position'}</th>
                                <th>{lang === 'vi' ? 'Nhà gốc' : 'Natal House'}</th>
                                <th>{lang === 'vi' ? 'Trạng thái' : 'Status'}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {transitsData.transitBodies.map((tb) => (
                                <tr key={tb.id}>
                                  <td>
                                    {BODY_GLYPHS[tb.id]} {getWestBodyLabel(tb.id, lang)}
                                  </td>
                                  <td className="west-mono">
                                    {formatDms(tb.degreeInSign)} {getWestSignLabel(tb.sign, lang)}
                                  </td>
                                  <td className="west-mono">
                                    {lang === 'vi' ? `Nhà ${tb.house}` : `H${tb.house}`}
                                  </td>
                                  <td>
                                    {tb.isRetrograde ? (
                                      <span className="west-badge west-badge-rose">
                                        {lang === 'vi' ? 'Nghịch' : 'Rx'}
                                      </span>
                                    ) : (
                                      <span className="west-badge">
                                        {lang === 'vi' ? 'Thuận hành' : 'Direct'}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="west-empty-state"
                      data-testid="west-transits-state"
                      aria-live="polite"
                      aria-busy={loading}
                    >
                      {loading ? (
                        <>
                          <strong>
                            {lang === 'vi'
                              ? 'Đang tính Lớp Quá Cảnh…'
                              : 'Computing Transit Overlay…'}
                          </strong>
                          <span>
                            {lang === 'vi'
                              ? 'Đang xác định tọa độ hành tinh quá cảnh và góc chiếu với bản đồ gốc.'
                              : 'Calculating transit positions and natal-to-transit aspect chords.'}
                          </span>
                        </>
                      ) : (
                        <>
                          <strong>
                            {lang === 'vi'
                              ? 'Chưa có dữ liệu Quá Cảnh'
                              : 'Transit overlay not yet computed'}
                          </strong>
                          <span>
                            {lang === 'vi'
                              ? 'Điều chỉnh thời điểm quá cảnh hoặc chọn Tính Lại Lá Số để tải dữ liệu.'
                              : 'Adjust the transit epoch or select Recalculate Chart to load transits.'}
                          </span>
                        </>
                      )}
                    </div>
                  ))}

                {mode === 'synastry' &&
                  (synastryData ? (
                    <div data-testid="west-synastry-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div className="west-aspect-bar">
                        <div>
                          <p className="west-kicker">
                            {lang === 'vi' ? 'So Sánh Vòng Đôi' : 'Bi-Wheel Comparison'}
                          </p>
                          <h2 className="west-section-title" style={{ marginBottom: 0 }}>
                            {lang === 'vi'
                              ? `Góc Chiếu Tương Tác (${synastryData.interAspects.length})`
                              : `Inter-Chart Aspects (${synastryData.interAspects.length})`}
                          </h2>
                        </div>
                        {synastryData.interAspects.length > 24 && (
                          <button
                            type="button"
                            className="west-btn"
                            data-testid="west-synastry-toggle-all-aspects"
                            onClick={() => setShowAllSynastryAspects((prev) => !prev)}
                          >
                            {showAllSynastryAspects
                              ? lang === 'vi'
                                ? 'Thu gọn 24 góc sát nhất'
                                : 'Show Top 24'
                              : lang === 'vi'
                                ? `Xem tất cả (${synastryData.interAspects.length})`
                                : `Show All (${synastryData.interAspects.length})`}
                          </button>
                        )}
                      </div>

                      <div className="west-table-wrap has-mobile-cards">
                        <table className="west-table">
                          <thead>
                            <tr>
                              <th>{lang === 'vi' ? 'Lá Số A' : 'Chart A'}</th>
                              <th>{lang === 'vi' ? 'Góc chiếu' : 'Aspect'}</th>
                              <th>{lang === 'vi' ? 'Lá Số B' : 'Chart B'}</th>
                              <th>{lang === 'vi' ? 'Sai số' : 'Orb'}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {synastryData.interAspects.length === 0 ? (
                              <tr data-testid="west-synastry-aspects-empty">
                                <td colSpan={4} className="west-empty-cell">
                                  {lang === 'vi'
                                    ? 'Không phát hiện góc chiếu tương tác nào giữa Lá Số A và B.'
                                    : 'No inter-chart aspects detected between Chart A and Chart B.'}
                                </td>
                              </tr>
                            ) : (
                              displayedSynastryAspects.map((asp, idx) => (
                                <tr key={`syn-${asp.bodyA}-${asp.bodyB}-${idx}`}>
                                  <td>
                                    {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)}
                                  </td>
                                  <td>
                                    <span className="west-badge west-badge-gold">
                                      {getWestAspectLabel(asp.aspect, lang)}
                                    </span>
                                  </td>
                                  <td>
                                    {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                                  </td>
                                  <td className="west-mono">{asp.orbDeg.toFixed(2)}°</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      <div className="west-mobile-card-list" data-testid="west-synastry-mobile-cards">
                        {synastryData.interAspects.length === 0 ? (
                          <div className="west-empty-state">
                            <span>
                              {lang === 'vi'
                                ? 'Không phát hiện góc chiếu tương tác nào giữa Lá Số A và B.'
                                : 'No inter-chart aspects detected between Chart A and Chart B.'}
                            </span>
                          </div>
                        ) : (
                          displayedSynastryAspects.map((asp, idx) => (
                            <div key={`mob-syn-${asp.bodyA}-${asp.bodyB}-${idx}`} className="west-mobile-card">
                              <div className="west-mobile-card-head">
                                <strong>
                                  {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)} ↔{' '}
                                  {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                                </strong>
                                <span className="west-badge west-badge-gold">
                                  {getWestAspectLabel(asp.aspect, lang)}
                                </span>
                              </div>
                              <div className="west-mobile-card-grid">
                                <div className="west-mobile-card-kv">
                                  <span className="west-mobile-card-k">
                                    {lang === 'vi' ? 'Sai số' : 'Orb'}
                                  </span>
                                  <span className="west-mobile-card-v west-mono">
                                    {asp.orbDeg.toFixed(2)}°
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div>
                        <p className="west-kicker">
                          {lang === 'vi' ? 'Trung Điểm Hợp Bàn' : 'Composite Midpoints'}
                        </p>
                        <div className="west-table-wrap">
                          <table className="west-table">
                            <thead>
                              <tr>
                                <th>{lang === 'vi' ? 'Hành tinh' : 'Body'}</th>
                                <th>{lang === 'vi' ? 'Vị trí trung điểm' : 'Composite Position'}</th>
                                <th>{lang === 'vi' ? 'Nhà trung điểm' : 'Composite House'}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {synastryData.compositeMidpoints.map((mp) => (
                                <tr key={mp.id}>
                                  <td>
                                    {BODY_GLYPHS[mp.id]} {getWestBodyLabel(mp.id, lang)}
                                  </td>
                                  <td className="west-mono">
                                    {formatDms(mp.degreeInSign)} {getWestSignLabel(mp.sign, lang)}
                                  </td>
                                  <td className="west-mono">
                                    {mp.house ? (lang === 'vi' ? `Nhà ${mp.house}` : `H${mp.house}`) : '—'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="west-empty-state"
                      data-testid="west-synastry-state"
                      aria-live="polite"
                      aria-busy={loading}
                    >
                      {loading ? (
                        <>
                          <strong>
                            {lang === 'vi'
                              ? 'Đang tính Hợp Bàn & Trung Điểm…'
                              : 'Computing Synastry & Composite…'}
                          </strong>
                          <span>
                            {lang === 'vi'
                              ? 'Đang tính toán góc chiếu tương tác vòng đôi và các trung điểm hợp bàn.'
                              : 'Calculating bi-wheel inter-chart aspects and composite midpoints.'}
                          </span>
                        </>
                      ) : (
                        <>
                          <strong>
                            {lang === 'vi'
                              ? 'Chưa có dữ liệu Hợp Bàn'
                              : 'Synastry comparison not yet computed'}
                          </strong>
                          <span>
                            {lang === 'vi'
                              ? 'Kiểm tra tọa độ Lá Số B hoặc chọn Tính Lại Lá Số để so sánh.'
                              : 'Verify Chart B coordinates or select Recalculate Chart to compare charts.'}
                          </span>
                        </>
                      )}
                    </div>
                  ))}
              </section>
            </div>
          )}

          {/* Vedic / Jyotish View (D1 Rashi · 27 Nakshatras · D9 Navamsa · D10 Dasamsa · Vimshottari Dasha) */}
          {mode === 'vedic' && (
            <section
              className="west-card"
              data-testid="west-vedic-panel"
              aria-label={lang === 'vi' ? 'Bản đồ sao Vệ Đà Jyotish' : 'Jyotish Vedic Astrology Chart'}
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  marginBottom: '0.9rem',
                }}
              >
                <div>
                  <p className="west-kicker" style={{ marginBottom: '0.2rem' }}>
                    {lang === 'vi'
                      ? 'JYOTISH · CHIÊM TINH VỆ ĐÀ HẰNG TINH (D1 · D9 · D10 · VIMSHOTTARI DASHA)'
                      : 'JYOTISH · SIDEREAL VEDIC ASTROLOGY (D1 · D9 · D10 · VIMSHOTTARI DASHA)'}
                  </p>
                  {vedicData && (
                    <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--west-ink-secondary)' }}>
                      {lang === 'vi' ? 'Mọc (Lagna):' : 'Lagna:'}{' '}
                      <strong style={{ color: 'var(--west-ink)' }}>{vedicData.lagna.rashiName}</strong> (
                      {getWestSignLabel(vedicData.lagna.signEn, lang)} {formatDms(vedicData.lagna.degreeInSign)}) ·{' '}
                      {vedicData.lagna.nakshatraName}{' '}
                      {lang === 'vi' ? `Chân ${vedicData.lagna.pada}` : `Pada ${vedicData.lagna.pada}`} · Ayanamsa{' '}
                      <span className="west-mono">{vedicData.ayanamsaDeg.toFixed(4)}°</span>
                    </p>
                  )}
                </div>
                <div className="west-vedic-controls">
                  <label className="west-field" style={{ minWidth: '170px' }}>
                    <span className="west-label">
                      {lang === 'vi' ? 'Ngày xem Dasha' : 'Dasha Target Date'}
                    </span>
                    <input
                      type="date"
                      className="west-input west-mono"
                      data-testid="west-vedic-target-date"
                      value={vedicTargetDate}
                      onChange={(e) => {
                        const nextDate = e.target.value;
                        vedicTargetManualRef.current = true;
                        setVedicTargetDate(nextDate);
                        if (/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
                          vedicTargetUtcIsoRef.current = `${nextDate}T12:00:00.000Z`;
                        }
                      }}
                    />
                  </label>
                  <label className="west-field" style={{ minWidth: '200px' }}>
                    <span className="west-label">
                      {lang === 'vi' ? 'Hệ Ayanamsa Hằng Tinh' : 'Sidereal Ayanamsa'}
                    </span>
                    <select
                      className="west-select"
                      data-testid="west-vedic-ayanamsa"
                      value={vedicAyanamsa}
                      onChange={(e) => setVedicAyanamsa(e.target.value as JyotishAyanamsa)}
                    >
                      {JYOTISH_AYANAMSA_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              {vedicClampState.wasClamped && (
                <div className="west-clamped-note" role="status" data-testid="west-vedic-clamped-note">
                  {lang === 'vi' ? (
                    <>
                      Ngày xem Dasha được giữ tối thiểu bằng mốc sinh (
                      <span className="west-mono">{vedicClampState.targetUtcIso.slice(0, 10)}</span>) vì thời điểm yêu cầu nằm trước ngày sinh.
                    </>
                  ) : (
                    <>
                      Dasha target timestamp clamped to birth time (
                      <span className="west-mono">{vedicClampState.targetUtcIso.slice(0, 10)}</span>) because the requested date precedes birth.
                    </>
                  )}
                </div>
              )}

              {vedicData ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                  {renderVedicSummary(vedicData)}

                  {/* Active Vimshottari Dasha Highlight */}
                  <div
                    style={{
                      borderRadius: '10px',
                      border: '1px solid var(--west-border-strong)',
                      background: 'var(--west-bg-recessed)',
                      padding: '0.8rem 0.95rem',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: '0.6rem',
                    }}
                  >
                    <div>
                      <p className="west-kicker" style={{ marginBottom: '0.15rem' }}>
                        {lang === 'vi' ? 'Đại Vận Vimshottari Hiện Hành' : 'Active Vimshottari Dasha'}
                      </p>
                      <strong style={{ fontSize: '0.95rem' }}>
                        {getVedicLordLabel(vedicData.vimshottariDasha.activeAtTarget.mahadashaLord, lang)}{' '}
                        {lang === 'vi' ? 'Đại vận' : 'Mahadasha'} /{' '}
                        {getVedicLordLabel(vedicData.vimshottariDasha.activeAtTarget.antardashaLord, lang)}{' '}
                        {lang === 'vi' ? 'Tiểu vận' : 'Antardasha'}
                      </strong>
                      <div
                        className="west-mono"
                        style={{ fontSize: '0.76rem', color: 'var(--west-ink-secondary)', marginTop: '0.15rem' }}
                      >
                        {lang === 'vi' ? 'Tiểu vận:' : 'Antardasha:'}{' '}
                        {vedicData.vimshottariDasha.activeAtTarget.antardashaStartUtcIso.slice(0, 10)} →{' '}
                        {vedicData.vimshottariDasha.activeAtTarget.antardashaEndUtcIso.slice(0, 10)}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', fontSize: '0.78rem', color: 'var(--west-ink-secondary)' }}>
                      <div>
                        {lang === 'vi' ? 'Tú bản mệnh (Janma Nakshatra):' : 'Birth Janma Nakshatra:'}{' '}
                        <strong style={{ color: 'var(--west-ink)' }}>
                          {vedicData.vimshottariDasha.birthNakshatra}
                        </strong>{' '}
                        ({getVedicLordLabel(vedicData.vimshottariDasha.birthNakshatraLord, lang)})
                      </div>
                      <div className="west-mono">
                        {lang === 'vi' ? 'Dư vận khi sinh:' : 'Balance at birth:'}{' '}
                        {vedicData.vimshottariDasha.birthBalanceYears.toFixed(2)}{' '}
                        {lang === 'vi' ? 'năm' : 'yrs'}
                      </div>
                    </div>
                  </div>

                  {/* 9 Navagrahas + Lagna Table (Desktop) */}
                  <div className="west-table-wrap has-mobile-cards">
                    <table className="west-table">
                      <thead>
                        <tr>
                          <th>{lang === 'vi' ? 'Hành tinh (Graha)' : 'Graha'}</th>
                          <th>{lang === 'vi' ? 'Cung Rashi (D1)' : 'D1 Rashi'}</th>
                          <th>{lang === 'vi' ? 'Độ' : 'Deg'}</th>
                          <th>{lang === 'vi' ? 'Nhà' : 'House'}</th>
                          <th>{lang === 'vi' ? 'Phẩm chất' : 'Dignity'}</th>
                          <th>{lang === 'vi' ? 'Tinh Tú Nakshatra' : 'Nakshatra · Pada'}</th>
                          <th>{lang === 'vi' ? 'Phân Cung Hôn Nhân (D9)' : 'D9 Navamsa'}</th>
                          <th>{lang === 'vi' ? 'Phân Cung Sự Nghiệp (D10)' : 'D10 Dasamsa'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[vedicData.lagna, ...vedicData.grahas].map((g) => {
                          const digInfo = VEDIC_DIGNITY_LABELS[g.dignity];
                          const digLabel = lang === 'vi' ? digInfo.vi : digInfo.en;
                          const subLabel =
                            lang === 'vi' ? (VEDIC_GRAHA_LABELS_VI[g.id] ?? g.id) : g.id;
                          return (
                            <tr key={`vedic-${g.id}`}>
                              <td>
                                <strong>{g.sanskritName}</strong>{' '}
                                <span style={{ fontSize: '0.75rem', color: 'var(--west-ink-secondary)' }}>
                                  ({subLabel}
                                  {g.isRetrograde ? (lang === 'vi' ? ' · Nghịch' : ' ℞') : ''})
                                </span>
                              </td>
                              <td>
                                {g.rashiName}{' '}
                                <span style={{ fontSize: '0.75rem', color: 'var(--west-ink-secondary)' }}>
                                  ({getWestSignLabel(g.signEn, lang)})
                                </span>
                              </td>
                              <td className="west-mono">{formatDms(g.degreeInSign)}</td>
                              <td className="west-mono">
                                {lang === 'vi' ? `Nhà ${g.house}` : `H${g.house}`}
                              </td>
                              <td>
                                <span
                                  className={`west-badge ${
                                    g.dignity === 'exalted' || g.dignity === 'own'
                                      ? 'west-badge-gold'
                                      : g.dignity === 'debilitated'
                                        ? 'west-badge-azure'
                                        : ''
                                  }`}
                                >
                                  {digLabel}
                                </span>
                              </td>
                              <td>
                                {g.nakshatraName}{' '}
                                {lang === 'vi' ? `Chân ${g.pada}` : `P${g.pada}`}{' '}
                                <span style={{ fontSize: '0.74rem', color: 'var(--west-ink-secondary)' }}>
                                  ({getVedicLordLabel(g.nakshatraLord, lang)})
                                </span>
                              </td>
                              <td>
                                {g.d9RashiName}{' '}
                                <span className="west-mono">
                                  ({lang === 'vi' ? `Nhà ${g.d9House}` : `H${g.d9House}`})
                                </span>
                              </td>
                              <td>
                                {g.d10RashiName}{' '}
                                <span className="west-mono">
                                  ({lang === 'vi' ? `Nhà ${g.d10House}` : `H${g.d10House}`})
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* 9 Navagrahas + Lagna Mobile Cards */}
                  <div className="west-mobile-card-list" data-testid="west-vedic-mobile-cards">
                    {[vedicData.lagna, ...vedicData.grahas].map((g) => {
                      const digInfo = VEDIC_DIGNITY_LABELS[g.dignity];
                      const digLabel = lang === 'vi' ? digInfo.vi : digInfo.en;
                      const subLabel =
                        lang === 'vi' ? (VEDIC_GRAHA_LABELS_VI[g.id] ?? g.id) : g.id;
                      return (
                        <div key={`mob-vedic-${g.id}`} className="west-mobile-card">
                          <div className="west-mobile-card-head">
                            <strong>
                              {g.sanskritName}{' '}
                              <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--west-ink-secondary)' }}>
                                ({subLabel}{g.isRetrograde ? (lang === 'vi' ? ' · Nghịch' : ' ℞') : ''})
                              </span>
                            </strong>
                            <span
                              className={`west-badge ${
                                g.dignity === 'exalted' || g.dignity === 'own'
                                  ? 'west-badge-gold'
                                  : g.dignity === 'debilitated'
                                    ? 'west-badge-azure'
                                    : ''
                              }`}
                            >
                              {digLabel}
                            </span>
                          </div>
                          <div className="west-mobile-card-grid">
                            <div className="west-mobile-card-kv">
                              <span className="west-mobile-card-k">
                                {lang === 'vi' ? 'Cung Rashi (D1)' : 'D1 Rashi'}
                              </span>
                              <span className="west-mobile-card-v">
                                {g.rashiName} ({getWestSignLabel(g.signEn, lang)}) ·{' '}
                                <span className="west-mono">{formatDms(g.degreeInSign)}</span> ·{' '}
                                {lang === 'vi' ? `Nhà ${g.house}` : `H${g.house}`}
                              </span>
                            </div>
                            <div className="west-mobile-card-kv">
                              <span className="west-mobile-card-k">
                                {lang === 'vi' ? 'Tinh Tú Nakshatra' : 'Nakshatra'}
                              </span>
                              <span className="west-mobile-card-v">
                                {g.nakshatraName} {lang === 'vi' ? `Chân ${g.pada}` : `P${g.pada}`} (
                                {getVedicLordLabel(g.nakshatraLord, lang)})
                              </span>
                            </div>
                            <div className="west-mobile-card-kv">
                              <span className="west-mobile-card-k">
                                {lang === 'vi' ? 'Phân Cung Hôn Nhân (D9)' : 'D9 Navamsa'}
                              </span>
                              <span className="west-mobile-card-v">
                                {g.d9RashiName} ({lang === 'vi' ? `Nhà ${g.d9House}` : `H${g.d9House}`})
                              </span>
                            </div>
                            <div className="west-mobile-card-kv">
                              <span className="west-mobile-card-k">
                                {lang === 'vi' ? 'Phân Cung Sự Nghiệp (D10)' : 'D10 Dasamsa'}
                              </span>
                              <span className="west-mobile-card-v">
                                {g.d10RashiName} ({lang === 'vi' ? `Nhà ${g.d10House}` : `H${g.d10House}`})
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* 120-Year Vimshottari Mahadasha Timeline with Interactive Antardasha Drill-Down */}
                  {(() => {
                    const selectedMdIndex = vedicData.vimshottariDasha.mahadashas.findIndex(
                      (md, idx) => `${md.lord}-${idx}` === expandedMahadashaKey,
                    );
                    const selectedMd =
                      selectedMdIndex >= 0
                        ? vedicData.vimshottariDasha.mahadashas[selectedMdIndex] ?? null
                        : null;
                    const antardashas = selectedMd
                      ? computeVimshottariAntardashas(
                          selectedMd,
                          vedicData.vimshottariDasha.yearBasisDays,
                        )
                      : [];
                    const activeTargetMs = Date.parse(
                      vedicData.vimshottariDasha.activeAtTarget.targetUtcIso,
                    );

                    return (
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'baseline',
                            justifyContent: 'space-between',
                            gap: '0.4rem',
                            marginBottom: '0.45rem',
                          }}
                        >
                          <p className="west-kicker" style={{ margin: 0 }}>
                            {lang === 'vi'
                              ? 'Chu Kỳ Đại Vận Vimshottari 120 Năm'
                              : '120-Year Vimshottari Mahadasha Cycle'}
                          </p>
                          <span style={{ fontSize: '0.74rem', color: 'var(--west-ink-secondary)' }}>
                            {lang === 'vi'
                              ? 'Chạm từng Đại vận để xem 9 Tiểu vận (Antardasha / Bhukti)'
                              : 'Select any Mahadasha to expand its 9 Antardasha (Bhukti) sub-periods'}
                          </span>
                        </div>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                            gap: '0.5rem',
                          }}
                        >
                          {vedicData.vimshottariDasha.mahadashas.map((md, idx) => {
                            const mdKey = `${md.lord}-${idx}`;
                            const isActive =
                              md.lord === vedicData.vimshottariDasha.activeAtTarget.mahadashaLord;
                            const isExpanded = expandedMahadashaKey === mdKey;
                            return (
                              <button
                                key={`md-${mdKey}`}
                                type="button"
                                data-testid={`west-mahadasha-card-${md.lord.toLowerCase()}-${idx}`}
                                data-active={isActive ? 'true' : 'false'}
                                aria-expanded={isExpanded}
                                onClick={() =>
                                  setExpandedMahadashaKey((prev) => (prev === mdKey ? null : mdKey))
                                }
                                style={{
                                  borderRadius: '8px',
                                  border: `1px solid ${
                                    isExpanded || isActive
                                      ? 'var(--west-gold-ink)'
                                      : 'var(--west-border)'
                                  }`,
                                  background: isExpanded
                                    ? 'var(--west-bg-recessed)'
                                    : isActive
                                      ? 'var(--west-bg-recessed)'
                                      : 'transparent',
                                  padding: '0.55rem 0.7rem',
                                  textAlign: 'left',
                                  color: 'inherit',
                                  font: 'inherit',
                                  cursor: 'pointer',
                                  minHeight: '44px',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '0.35rem',
                                  }}
                                >
                                  <strong>{getVedicLordLabel(md.lord, lang)}</strong>
                                  <span
                                    className="west-mono"
                                    style={{ fontSize: '0.74rem', color: 'var(--west-gold-ink)' }}
                                  >
                                    {md.durationYears.toFixed(1)}
                                    {lang === 'vi' ? ' năm' : 'y'} {isExpanded ? '▾' : '▸'}
                                  </span>
                                </div>
                                <div
                                  className="west-mono"
                                  style={{
                                    fontSize: '0.72rem',
                                    color: 'var(--west-ink-secondary)',
                                    marginTop: '0.2rem',
                                  }}
                                >
                                  {md.startUtcIso.slice(0, 10)} → {md.endUtcIso.slice(0, 10)}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {selectedMd && (
                          <div
                            data-testid="west-antardasha-panel"
                            role="region"
                            aria-label={
                              lang === 'vi'
                                ? `9 Tiểu vận Antardasha trong Đại vận ${getVedicLordLabel(selectedMd.lord, 'vi')}`
                                : `9 Antardasha sub-periods within ${selectedMd.lord} Mahadasha`
                            }
                            style={{
                              marginTop: '0.75rem',
                              borderRadius: '10px',
                              border: '1px solid var(--west-border-strong)',
                              background: 'var(--west-bg-recessed)',
                              padding: '0.8rem 0.9rem',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.5rem',
                                marginBottom: '0.55rem',
                              }}
                            >
                              <strong style={{ fontSize: '0.88rem', color: 'var(--west-ink)' }}>
                                {lang === 'vi'
                                  ? `9 Tiểu Vận (Antardasha / Bhukti) · Đại Vận ${getVedicLordLabel(selectedMd.lord, 'vi')}`
                                  : `9 Antardasha (Bhukti) Sub-Periods · ${selectedMd.lord} Mahadasha`}
                              </strong>
                              <span
                                className="west-mono"
                                style={{ fontSize: '0.74rem', color: 'var(--west-ink-secondary)' }}
                              >
                                {selectedMd.startUtcIso.slice(0, 10)} → {selectedMd.endUtcIso.slice(0, 10)}
                              </span>
                            </div>

                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
                                gap: '0.45rem',
                              }}
                            >
                              {antardashas.map((sub) => {
                                const subStartMs = Date.parse(sub.startUtcIso);
                                const subEndMs = Date.parse(sub.endUtcIso);
                                const isSubActive =
                                  !sub.isPreBirth &&
                                  selectedMd.lord ===
                                    vedicData.vimshottariDasha.activeAtTarget.mahadashaLord &&
                                  sub.lord ===
                                    vedicData.vimshottariDasha.activeAtTarget.antardashaLord &&
                                  (!Number.isFinite(activeTargetMs) ||
                                    (activeTargetMs >= subStartMs - 86_400_000 &&
                                      activeTargetMs <= subEndMs + 86_400_000));
                                return (
                                  <div
                                    key={`ad-${selectedMd.lord}-${sub.lord}`}
                                    data-testid={`west-antardasha-row-${sub.lord.toLowerCase()}`}
                                    data-active={isSubActive ? 'true' : 'false'}
                                    style={{
                                      borderRadius: '7px',
                                      border: `1px solid ${
                                        isSubActive ? 'var(--west-gold-ink)' : 'var(--west-border)'
                                      }`,
                                      padding: '0.45rem 0.6rem',
                                      opacity: sub.isPreBirth ? 0.55 : 1,
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: '0.3rem',
                                        fontSize: '0.8rem',
                                      }}
                                    >
                                      <strong>
                                        {getVedicLordLabel(selectedMd.lord, lang)} –{' '}
                                        {getVedicLordLabel(sub.lord, lang)}
                                      </strong>
                                      <span
                                        className="west-mono"
                                        style={{ fontSize: '0.72rem', color: 'var(--west-gold-ink)' }}
                                      >
                                        {sub.durationYears.toFixed(2)}
                                        {lang === 'vi' ? ' năm' : 'y'}
                                      </span>
                                    </div>
                                    <div
                                      className="west-mono"
                                      style={{
                                        fontSize: '0.7rem',
                                        color: 'var(--west-ink-secondary)',
                                        marginTop: '0.18rem',
                                      }}
                                    >
                                      {sub.startUtcIso.slice(0, 10)} → {sub.endUtcIso.slice(0, 10)}
                                    </div>
                                    {isSubActive && (
                                      <span
                                        className="west-badge west-badge-gold"
                                        style={{ marginTop: '0.25rem', display: 'inline-block' }}
                                      >
                                        {lang === 'vi' ? 'Tiểu vận hiện hành' : 'Active Antardasha'}
                                      </span>
                                    )}
                                    {sub.isPreBirth && (
                                      <span
                                        style={{
                                          display: 'inline-block',
                                          marginTop: '0.2rem',
                                          fontSize: '0.68rem',
                                          color: 'var(--west-ink-secondary)',
                                        }}
                                      >
                                        {lang === 'vi' ? 'Trước ngày sinh' : 'Pre-birth'}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div
                  data-testid="west-vedic-state"
                  className="west-empty-state"
                  aria-live="polite"
                  aria-busy={loading}
                >
                  {loading ? (
                    <>
                      <strong>
                        {lang === 'vi'
                          ? 'Đang tính Vệ Đà Jyotish D1 / D9 / D10 & Đại Vận…'
                          : 'Computing Sidereal Jyotish D1 / D9 / D10 & Vimshottari Dasha…'}
                      </strong>
                      <span>
                        {lang === 'vi'
                          ? 'Đang tính cung Rashi, 27 tinh tú Nakshatra, phân cung D9/D10 và chu kỳ Đại vận.'
                          : 'Calculating planetary rashis, 27 nakshatras, divisional charts, and dasha timeline.'}
                      </span>
                    </>
                  ) : (
                    <>
                      <strong>
                        {lang === 'vi'
                          ? 'Chưa tính được lá số Vệ Đà Jyotish'
                          : 'Sidereal Jyotish chart not yet computed'}
                      </strong>
                      <span>
                        {lang === 'vi'
                          ? 'Điều chỉnh tọa độ sinh hoặc chọn Tính Lại Lá Số để lập lá số Jyotish.'
                          : 'Adjust coordinates or select Recalculate Chart to calculate Jyotish D1 / D9 / D10 & Dasha.'}
                      </span>
                    </>
                  )}
                </div>
              )}
            </section>
          )}
        </div>

        <footer className="west-footer">
          <div>
            <strong>{lang === 'vi' ? 'SOVANA · TÂY PHƯƠNG' : 'SOVANA · WEST'}</strong> ·{' '}
            {lang === 'vi' ? 'Chuẩn' : 'Contract'}{' '}
            <code className="west-mono">
              {mode === 'vedic'
                ? (vedicData?.contractVersion ?? 'jyotish-v1')
                : (activeChart?.contractVersion ?? 'west-v1')}
            </code>{' '}
            · {lang === 'vi' ? 'Động cơ' : 'Engine'}{' '}
            <code className="west-mono" data-testid="west-footer-engine">
              {activeEngine}
            </code>{' '}
            · {lang === 'vi' ? 'Nguồn' : 'Source'}{' '}
            <code className="west-mono">{activeSource ?? 'SVNEPH02_JPL_DE440S'}</code>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default WestApp;
