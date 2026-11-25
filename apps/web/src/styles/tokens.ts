export const ARCHIVAL_COLORS = {
  bgCanvas: '#F3F2F0',
  bgSurface: '#FCFBF8',
  bgRecessed: '#EDE8DD',
  bgElevated: '#FFFFFF',

  inkDeep: '#15181E',
  inkSecondary: '#3F4652',
  inkMuted: '#5C6470',

  borderFine: '#DED7C8',
  borderStrong: '#BFB5A2',
  inkFrame: '#1E232B',

  vermilionAnchor: '#C83219',
  vermilionInk: '#A62813',
  vermilionSoft: '#FAF0ED',

  astralGold: '#B68F22',
  astralGoldInk: '#75590C',

  elemKim: '#5A6270',
  elemKimBg: '#ECEEF1',
  elemMoc: '#1F6A4A',
  elemMocBg: '#E6F3EC',
  elemThuy: '#1B4D7E',
  elemThuyBg: '#E7F0F8',
  elemHoa: '#B82D18',
  elemHoaBg: '#FBEAE7',
  elemTho: '#825B11',
  elemThoBg: '#F9F0DC',
} as const;

export type ArchivalColors = typeof ARCHIVAL_COLORS;
