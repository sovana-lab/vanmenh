export type WestZodiacMode = 'tropical' | 'sidereal';
export type WestSect = 'day' | 'night';
export type WestHouseSystem =
  | 'placidus'
  | 'whole_sign'
  | 'equal'
  | 'porphyry'
  | 'koch'
  | 'regiomontanus'
  | 'campanus'
  | 'alcabitius'
  | 'topocentric';

export type WestSignName =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export const WEST_SIGN_LABELS: Readonly<Record<WestSignName, string>> = {
  aries: 'Aries',
  taurus: 'Taurus',
  gemini: 'Gemini',
  cancer: 'Cancer',
  leo: 'Leo',
  virgo: 'Virgo',
  libra: 'Libra',
  scorpio: 'Scorpio',
  sagittarius: 'Sagittarius',
  capricorn: 'Capricorn',
  aquarius: 'Aquarius',
  pisces: 'Pisces',
};

export function formatWestSignLabel(sign: WestSignName | string): string {
  const key = sign.toLowerCase() as WestSignName;
  return WEST_SIGN_LABELS[key] ?? (sign ? sign[0]!.toUpperCase() + sign.slice(1) : '');
}

export type WestBodyId =
  | 'sun'
  | 'moon'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'pluto'
  | 'chiron'
  | 'ceres'
  | 'pallas'
  | 'juno'
  | 'vesta'
  | 'mean_north_node'
  | 'true_north_node'
  | 'mean_lilith'
  | 'true_lilith';

export type WestAspectType =
  | 'conjunction'
  | 'opposition'
  | 'trine'
  | 'square'
  | 'sextile'
  | 'quincunx'
  | 'semisextile'
  | 'semisquare'
  | 'sesquiquadrate'
  | 'quintile'
  | 'parallel'
  | 'contraparallel';

export interface WestNatalRequest {
  name?: string;
  date: string;
  time: string;
  tzOffsetMinutes?: number;
  timezone?: string;
  latitudeDeg: number;
  longitudeDeg: number;
  houseSystem?: WestHouseSystem;
  zodiac?: WestZodiacMode;
  profectionYear?: number;
}

export interface WestAngles {
  ascDeg: number;
  mcDeg: number;
  descDeg: number;
  icDeg: number;
  vertexDeg: number;
}

export interface WestHouses {
  requestedSystem: WestHouseSystem;
  effectiveSystem: WestHouseSystem;
  houseFallbackApplied: boolean;
  fallbackReason: string | null;
  cuspsDeg: number[];
}

export interface WestDignities {
  essentialScore: number;
  tags: string[];
}

export interface WestBodyPosition {
  id: WestBodyId;
  longitudeDeg: number;
  latitudeDeg: number;
  distanceAu: number;
  speedLonDegPerDay: number;
  declinationDeg: number;
  isRetrograde: boolean;
  isStationary: boolean;
  isOutOfBounds: boolean;
  sign: WestSignName;
  degreeInSign: number;
  house: number;
  dignities: WestDignities;
}

export interface WestAspect {
  bodyA: string;
  bodyB: string;
  aspect: WestAspectType;
  exactAngleDeg: number;
  orbDeg: number;
  applying: boolean;
  outOfSign: boolean;
}

export interface WestHellenisticLot {
  id: string;
  name: string;
  longitudeDeg: number;
  sign: WestSignName;
  degreeInSign: number;
  house: number;
  formula?: string;
}

export interface WestAnnualProfection {
  age: number;
  profectedHouse: number;
  profectedSign: WestSignName;
  lordOfTheYear: WestBodyId;
}

export type WestEphemerisSource =
  | 'SVNEPH02_JPL_DE440S'
  | 'JPL_SPK_DIRECT'
  | 'VSOP87D_ELP2000_FALLBACK'
  | 'STUB_PREVIEW';

export interface WestNatalResponse {
  contractVersion: 'west-v1';
  engine: string;
  ephemerisSource: WestEphemerisSource;
  julianDayUt: number;
  julianDayTt: number;
  deltaTSeconds: number;
  gmstDeg: number;
  lstDeg: number;
  obliquityTrueDeg: number;
  zodiac: WestZodiacMode;
  ayanamsaDeg: number;
  sect: WestSect;
  angles: WestAngles;
  houses: WestHouses;
  bodies: WestBodyPosition[];
  aspects: WestAspect[];
  hellenistic: {
    lots: WestHellenisticLot[];
    annualProfection: WestAnnualProfection;
  };
  sha256: string;
}

export interface WestTransitsResponse {
  contractVersion: 'west-v1';
  engine: string;
  ephemerisSource: WestEphemerisSource;
  transitUtcIso: string;
  transitBodies: WestBodyPosition[];
  natalToTransitAspects: WestAspect[];
  sha256: string;
}

export interface WestCompositeMidpoint {
  id: WestBodyId;
  longitudeDeg: number;
  sign: WestSignName;
  degreeInSign: number;
  house?: number;
}

export interface WestSynastryResponse {
  contractVersion: 'west-v1';
  engine: string;
  ephemerisSource: WestEphemerisSource;
  chartA: WestNatalResponse;
  chartB: WestNatalResponse;
  interAspects: WestAspect[];
  compositeMidpoints: WestCompositeMidpoint[];
  sha256: string;
}
