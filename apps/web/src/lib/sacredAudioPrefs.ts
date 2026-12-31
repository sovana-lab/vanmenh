import type { FiveElementVi } from '../types/viewModels';

export type AudioSceneId = 'sanctuary' | 'reading' | 'ritual';

export type SoundscapeId = 'co-cam' | 'mua-dem' | 'thien-chuong' | 'suoi-rung';

export interface SacredAudioPrefs {
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  bgmVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  autoScene: boolean;
  soundscape: SoundscapeId;
}

export interface SoundscapePreset {
  id: SoundscapeId;
  labelVi: string;
  shortHintVi: string;
  sceneLabelVi: string;
  audioSrc: string;
}

export interface ElementAudioRecommendation {
  element: FiveElementVi;
  soundscape: SoundscapeId;
  reasonVi: string;
}

export const SACRED_AUDIO_PREFS_KEY = 'vanmenh.sacredAudioPrefs.v2';

export const SCENE_LABELS_VI: Readonly<Record<AudioSceneId, string>> = {
  sanctuary: 'Sảnh & Tinh Bàn',
  reading: 'Đọc Luận Giải',
  ritual: 'Gieo Quẻ & Khảo Giờ',
};

export const SCENE_DEFAULT_SOUNDSCAPE: Readonly<Record<AudioSceneId, SoundscapeId>> = {
  sanctuary: 'co-cam',
  reading: 'mua-dem',
  ritual: 'thien-chuong',
};

export const SOUNDSCAPE_CATALOG: readonly SoundscapePreset[] = [
  {
    id: 'co-cam',
    labelVi: 'Cổ Cầm & Đàn Tranh',
    shortHintVi: 'Đàn mộc ấm áp · Sảnh & Tinh Bàn',
    sceneLabelVi: 'Sảnh & Tinh Bàn',
    audioSrc: '/audio/co-cam.mp3',
  },
  {
    id: 'mua-dem',
    labelVi: 'Mưa Đêm Mái Hiên',
    shortHintVi: 'Mưa rơi êm dịu · Tập trung đọc',
    sceneLabelVi: 'Đọc Luận Giải',
    audioSrc: '/audio/mua-dem.mp3',
  },
  {
    id: 'thien-chuong',
    labelVi: 'Chuông Xoay Thiền Viện',
    shortHintVi: 'Âm vang thanh tịnh · Gieo Quẻ',
    sceneLabelVi: 'Gieo Quẻ & Khảo Giờ',
    audioSrc: '/audio/thien-chuong.mp3',
  },
  {
    id: 'suoi-rung',
    labelVi: 'Suối Rừng & Gió Trúc',
    shortHintVi: 'Nước suối sơn khê · Thư thái',
    sceneLabelVi: 'Thư Thái',
    audioSrc: '/audio/suoi-rung.mp3',
  },
];

export const SOUNDSCAPE_BY_ID: Readonly<Record<SoundscapeId, SoundscapePreset>> =
  Object.fromEntries(SOUNDSCAPE_CATALOG.map((p) => [p.id, p])) as Record<
    SoundscapeId,
    SoundscapePreset
  >;

const LEGACY_SOUNDSCAPE_MAP: Readonly<Record<string, SoundscapeId>> = {
  'ngu-cung': 'co-cam',
  'thu-phong': 'mua-dem',
  'huong-an': 'thien-chuong',
  'gio-truc': 'suoi-rung',
  'thien-vien': 'thien-chuong',
};

export const ELEMENT_AUDIO_RECOMMENDATIONS: Readonly<
  Record<FiveElementVi, ElementAudioRecommendation>
> = {
  Kim: {
    element: 'Kim',
    soundscape: 'thien-chuong',
    reasonVi: 'Chuông xoay thiền viện thanh khiết hợp khí Kim sáng rõ',
  },
  Mộc: {
    element: 'Mộc',
    soundscape: 'suoi-rung',
    reasonVi: 'Suối rừng & gió trúc thoáng đạt hợp khí Mộc sinh trưởng',
  },
  Thủy: {
    element: 'Thủy',
    soundscape: 'mua-dem',
    reasonVi: 'Mưa đêm mái hiên êm dịu hợp khí Thủy tĩnh sâu',
  },
  Hỏa: {
    element: 'Hỏa',
    soundscape: 'co-cam',
    reasonVi: 'Cổ cầm & đàn tranh trầm ấm giúp điều hòa khí Hỏa',
  },
  Thổ: {
    element: 'Thổ',
    soundscape: 'thien-chuong',
    reasonVi: 'Chuông xoay trầm vững hợp khí Thổ điềm đạm an định',
  },
};

export const DEFAULT_SACRED_AUDIO_PREFS: SacredAudioPrefs = {
  bgmEnabled: true,
  sfxEnabled: true,
  voiceEnabled: true,
  bgmVolume: 0.72,
  sfxVolume: 0.78,
  voiceVolume: 0.9,
  autoScene: true,
  soundscape: 'co-cam',
};

function clamp01(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, Math.round(val * 100) / 100));
}

function resolveSoundscapeId(val: unknown): SoundscapeId {
  if (typeof val === 'string') {
    if (val in SOUNDSCAPE_BY_ID) return val as SoundscapeId;
    const migrated = LEGACY_SOUNDSCAPE_MAP[val];
    if (migrated) return migrated;
  }
  return DEFAULT_SACRED_AUDIO_PREFS.soundscape;
}

export function normalizeSacredAudioPrefs(raw: unknown): SacredAudioPrefs {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SACRED_AUDIO_PREFS };
  }
  const rec = raw as Record<string, unknown>;
  return {
    bgmEnabled:
      typeof rec.bgmEnabled === 'boolean'
        ? rec.bgmEnabled
        : DEFAULT_SACRED_AUDIO_PREFS.bgmEnabled,
    sfxEnabled:
      typeof rec.sfxEnabled === 'boolean'
        ? rec.sfxEnabled
        : DEFAULT_SACRED_AUDIO_PREFS.sfxEnabled,
    voiceEnabled:
      typeof rec.voiceEnabled === 'boolean'
        ? rec.voiceEnabled
        : DEFAULT_SACRED_AUDIO_PREFS.voiceEnabled,
    bgmVolume: clamp01(rec.bgmVolume, DEFAULT_SACRED_AUDIO_PREFS.bgmVolume),
    sfxVolume: clamp01(rec.sfxVolume, DEFAULT_SACRED_AUDIO_PREFS.sfxVolume),
    voiceVolume: clamp01(rec.voiceVolume, DEFAULT_SACRED_AUDIO_PREFS.voiceVolume),
    autoScene:
      typeof rec.autoScene === 'boolean'
        ? rec.autoScene
        : DEFAULT_SACRED_AUDIO_PREFS.autoScene,
    soundscape: resolveSoundscapeId(rec.soundscape),
  };
}

export function readStoredSacredAudioPrefs(): SacredAudioPrefs {
  if (typeof window === 'undefined') {
    return normalizeSacredAudioPrefs(null);
  }
  try {
    const raw = window.localStorage.getItem(SACRED_AUDIO_PREFS_KEY);
    if (!raw) return normalizeSacredAudioPrefs(null);
    return normalizeSacredAudioPrefs(JSON.parse(raw));
  } catch {
    return normalizeSacredAudioPrefs(null);
  }
}

export function writeStoredSacredAudioPrefs(prefs: SacredAudioPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SACRED_AUDIO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota/private mode errors
  }
}

export function resolveEffectiveSoundscape(
  prefs: SacredAudioPrefs,
  scene: AudioSceneId,
): SoundscapeId {
  if (!prefs.autoScene) return prefs.soundscape;
  return SCENE_DEFAULT_SOUNDSCAPE[scene] ?? prefs.soundscape;
}

export function extractFiveElementFromText(text?: string | null): FiveElementVi | null {
  if (!text) return null;
  const tokens = text
    .toLowerCase()
    .split(/[\s,.;:()·\-–—/]+/)
    .filter(Boolean);
  if (tokens.includes('kim')) return 'Kim';
  if (tokens.includes('mộc')) return 'Mộc';
  if (tokens.includes('thủy') || tokens.includes('thuỷ')) return 'Thủy';
  if (tokens.includes('hỏa') || tokens.includes('hoả')) return 'Hỏa';
  if (tokens.includes('thổ')) return 'Thổ';
  return null;
}
