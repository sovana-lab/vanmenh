/**
 * Dual-palette tokens:
 * - ARCHIVAL_COLORS: Preserved for high-resolution 3200x2400 archival print posters (RetinaPosterModal)
 * - SACRED_COLORS: Primary dark-lacquer, Ngọc Lũ bronze, imperial gold foil & Hoàng Giấy scroll palette
 */
export const ARCHIVAL_COLORS = {
  bgCanvas: '#F6F2E8',
  bgSurface: '#FDFBF7',
  bgRecessed: '#EDE8DD',
  bgElevated: '#FFFFFF',

  inkDeep: '#14171D',
  inkSecondary: '#3A404B',
  inkMuted: '#565E6A',

  borderFine: '#D8CFBE',
  borderStrong: '#B4A791',
  inkFrame: '#1C2027',

  vermilionAnchor: '#C83219',
  vermilionInk: '#A62813',
  vermilionSoft: '#FAF0ED',

  astralGold: '#B68F22',
  astralGoldInk: '#75590C',

  elemKim: '#4F5866',
  elemKimBg: '#ECEEF1',
  elemMoc: '#1A663B',
  elemMocBg: '#E6F3EC',
  elemThuy: '#15294A',
  elemThuyBg: '#E7EEF6',
  elemHoa: '#9B1E10',
  elemHoaBg: '#FBEAE7',
  elemTho: '#704500',
  elemThoBg: '#F9F0DC',
} as const;

/** Sơn Mài dark lacquer archival palette for optional dark PNG/SVG poster export. */
export const ARCHIVAL_DARK_COLORS = {
  bgCanvas: '#120E0B',
  bgSurface: '#1A1410',
  bgRecessed: '#241C16',
  bgElevated: '#2C221B',

  inkDeep: '#F2E8D5',
  inkSecondary: '#D0C3AC',
  inkMuted: '#A99B84',

  borderFine: '#3A2E23',
  borderStrong: '#6B5334',
  inkFrame: '#6B5334',

  vermilionAnchor: '#E5735E',
  vermilionInk: '#F68D7E',
  vermilionSoft: '#2E1A16',

  astralGold: '#E8B85B',
  astralGoldInk: '#F0CF85',

  elemKim: '#E2E7F0',
  elemKimBg: '#272420',
  elemMoc: '#74E8AA',
  elemMocBg: '#192920',
  elemThuy: '#82C4FC',
  elemThuyBg: '#182430',
  elemHoa: '#F68D7E',
  elemHoaBg: '#2E1B18',
  elemTho: '#ECC66F',
  elemThoBg: '#2B2316',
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
