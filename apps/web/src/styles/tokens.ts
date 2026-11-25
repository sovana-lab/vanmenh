/**
 * Dual-palette tokens:
 * - ARCHIVAL_COLORS: Preserved for high-resolution 3200x2400 archival print posters (RetinaPosterModal)
 * - SACRED_COLORS: Primary dark-lacquer, Ngọc Lũ bronze, imperial gold foil & Hoàng Giấy scroll palette
 */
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

export const SACRED_COLORS = {
  bgAbyss: '#0B0907',
  bgLacquer: '#120E0B',
  bgSurface: '#1A1410',
  bgRecessed: '#241C16',
  bgElevated: '#2C221B',

  inkIvory: '#F2E8D5',
  inkSand: '#D0C3AC',
  inkAsh: '#A99B84',

  borderBronze: '#3A2E23',
  borderGold: '#6B5334',

  goldFoil: '#D8B365',
  goldBright: '#F0CF85',
  bronzePatina: '#4E7A6B',
  oilLampAmber: '#E89F42',
  cinnabarSeal: '#D43B21',
  cinnabarDeep: '#9E2410',

  hoangGiayBg: '#EFE4CE',
  hoangGiaySurface: '#F7EFE0',
  hoangGiayInk: '#18130F',
  hoangGiaySecondary: '#3E3328',

  sanctuaryGlowCenter: '#1E1610',
  sanctuaryGradBottom: '#15100C',
  plateGradInner: '#2C2015',
  plateGradMid: '#17120D',
  plateGradOuter: '#0E0B08',
  ambientWarmLight: '#F5E3C3',
  moonlitRimLight: '#7D92AB',
} as const;

export type ArchivalColors = typeof ARCHIVAL_COLORS;
export type SacredColors = typeof SACRED_COLORS;
