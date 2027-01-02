import {
  getWestAspectLabel,
  getWestBodyLabel,
  getWestSignLabel,
} from './NatalWheelSvg';
import { resolveIanaOffsetMinutes, WEST_CITY_PRESETS } from './westApi';
import type {
  JyotishAyanamsa,
  JyotishChartResponse,
  VimshottariAntardashaSlot,
  WestAnnualProfection,
  WestAspect,
  WestHouseSystem,
  WestLang,
  WestMode,
  WestNatalRequest,
  WestNatalResponse,
  WestSignName,
  WestTableTab,
  WestTransitsResponse,
} from './westTypes';

export const SIGN_ORDER: readonly WestSignName[] = [
  'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
  'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
];

export const WEST_MODE_ITEMS: ReadonlyArray<{ id: WestMode; en: string; vi: string }> = [
  { id: 'natal', en: 'Natal Chart', vi: 'Bản Đồ Gốc' },
  { id: 'transits', en: 'Transits', vi: 'Quá Cảnh' },
  { id: 'synastry', en: 'Synastry & Composite', vi: 'Hợp Bàn & Trung Điểm' },
  { id: 'vedic', en: 'Vedic · Jyotish', vi: 'Vệ Đà · Jyotish' },
];

export const WEST_TABLE_TABS: ReadonlyArray<{ id: WestTableTab; en: string; vi: string }> = [
  { id: 'planets', en: 'Planets', vi: 'Hành Tinh' },
  { id: 'houses', en: '12 Houses', vi: '12 Nhà' },
  { id: 'aspects', en: 'Aspects', vi: 'Góc Chiếu' },
  { id: 'dignities', en: 'Essential Dignities', vi: 'Phẩm Chất' },
  { id: 'hellenistic', en: 'Hellenistic', vi: 'Cổ Điển Hy Lạp' },
];

export const JYOTISH_AYANAMSA_OPTIONS: ReadonlyArray<{ id: JyotishAyanamsa; label: string }> = [
  { id: 'sidereal_lahiri', label: 'Lahiri (Chitra Paksha)' },
  { id: 'sidereal_raman', label: 'B.V. Raman' },
  { id: 'sidereal_krishnamurti', label: 'Krishnamurti (KP)' },
  { id: 'sidereal_fagan_bradley', label: 'Fagan–Bradley' },
  { id: 'sidereal_true_citra', label: 'True Citra' },
];

export const HOUSE_SYSTEM_OPTIONS: ReadonlyArray<{ id: WestHouseSystem; en: string; vi: string }> = [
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

export const VEDIC_DIGNITY_LABELS: Record<
  'exalted' | 'own' | 'debilitated' | 'neutral',
  { en: string; vi: string }
> = {
  exalted: { en: 'Exalted', vi: 'Vượng (Uchcha)' },
  own: { en: 'Own Sign', vi: 'Chủ Cung (Swakshetra)' },
  debilitated: { en: 'Debilitated', vi: 'Suy (Neecha)' },
  neutral: { en: 'Neutral', vi: 'Trung Hòa' },
};

export const VEDIC_GRAHA_LABELS_VI: Record<string, string> = {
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

export const PRESET_NOTES_VI: Record<string, string> = {
  'Polar fallback test': 'Thử nghiệm cực Bắc',
};

export const HOUSE_THEMES_EN: readonly string[] = [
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

export const HOUSE_THEMES_VI: readonly string[] = [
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

export const ELEMENT_EN: readonly string[] = ['Fire', 'Earth', 'Air', 'Water'];
export const ELEMENT_VI: readonly string[] = ['Hỏa', 'Đất', 'Khí', 'Nước'];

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

export function buildProfectionInterpretation(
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

export function buildTransitAspectInterpretation(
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

export function getDefaultProfectionYear(): number {
  return Math.min(2200, Math.max(1800, new Date().getFullYear()));
}

export const DEFAULT_PERSON_A: WestNatalRequest = {
  name: 'London Observatory Reference',
  date: '1990-06-15',
  time: '14:30',
  timezone: 'Europe/London',
  latitudeDeg: 51.5074,
  longitudeDeg: -0.1278,
  houseSystem: 'placidus',
  zodiac: 'tropical',
};

export const DEFAULT_PERSON_B: WestNatalRequest = {
  name: 'Partner Chart B',
  date: '1993-11-08',
  time: '09:15',
  timezone: 'Asia/Ho_Chi_Minh',
  latitudeDeg: 21.0278,
  longitudeDeg: 105.8342,
  houseSystem: 'placidus',
  zodiac: 'tropical',
};

export function getVedicLordLabel(lord: string, lang: WestLang): string {
  if (lang === 'vi') return VEDIC_LORD_LABELS_VI[lord] ?? lord;
  return lord;
}

export function getDignityTagLabel(tag: string, lang: WestLang): string {
  if (lang === 'vi') {
    return DIGNITY_TAG_LABELS_VI[tag] ?? tag.replace(/_/g, ' ');
  }
  return tag;
}

export function getLotLabel(id: string, fallbackName: string, lang: WestLang): string {
  if (lang === 'vi') return LOT_LABELS_VI[id] ?? fallbackName;
  return fallbackName;
}

export function formatLotFormula(formula: string | undefined, lang: WestLang): string {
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

export function formatFallbackReason(reason: string | null, lang: WestLang): string {
  if (lang === 'vi') {
    if (!reason || reason === 'POLAR_LATITUDE_QUADRANT_UNDEFINED') {
      return 'Vĩ độ cực không xác định góc phần tư';
    }
    return reason.replace(/_/g, ' ').toLowerCase();
  }
  return reason ?? 'POLAR_LATITUDE_QUADRANT_UNDEFINED';
}

export function formatDms(degInSign: number): string {
  const whole = Math.floor(degInSign);
  const minFloat = (degInSign - whole) * 60;
  const mins = Math.floor(minFloat);
  return `${String(whole).padStart(2, '0')}°${String(mins).padStart(2, '0')}'`;
}

export function signFromAbsLon(absLon: number): { sign: WestSignName; idx: number; deg: number } {
  const norm = ((absLon % 360) + 360) % 360;
  const idx = Math.floor(norm / 30) % 12;
  return { sign: SIGN_ORDER[idx]!, idx, deg: norm - idx * 30 };
}

export function formatSignDegree(absLon: number, lang: WestLang): string {
  const { sign, deg } = signFromAbsLon(absLon);
  return `${formatDms(deg)} ${getWestSignLabel(sign, lang)}`;
}

export function parseNumericDraft(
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

export function computeBirthUtcMs(birth: WestNatalRequest): number {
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

export function clampVedicTargetUtcIso(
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

export function resolveEastProfileCoords(location: string): EastLocationCoords {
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

export function pad2Num(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}
