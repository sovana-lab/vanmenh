/**
 * Server-side zero-PII Evidence Packet builder.
 * Extracts ONLY abstract astrological placements and Bát Tự pillar symbols
 * from a computed bundle — NEVER reads or forwards name, raw birth date/time,
 * location, or profile identifiers.
 */
import type {
  GroundedReadingTopic,
  HourCertaintyMode,
  ReadingEvidencePacket,
} from '../../shared/groundedReadingTypes.js';
import {
  buildTopicEvidencePacketCore,
  type TopicBaziInput,
  type TopicPalaceInput,
} from '../../shared/topicEvidenceCore.js';

export interface BundleForEvidenceInput {
  readonly effectiveShichenBranch?: number | null | undefined;
  readonly activeSheet?: {
    readonly silo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | string | undefined;
    readonly isInvariantMasked?: boolean | undefined;
    readonly palacesByBranch?: readonly TopicPalaceInput[] | undefined;
  } | undefined;
  readonly expertReport?: {
    readonly mode?: string | undefined;
  } | undefined;
  readonly bazi?: TopicBaziInput | undefined;
}

export interface BuildEvidencePacketOptions {
  readonly hourCertaintyMode?: HourCertaintyMode | undefined;
}

const FORBIDDEN_PII_KEYS = new Set([
  'fullName',
  'name',
  'birthDate',
  'solarDate',
  'lunarDate',
  'birthYear',
  'birthMonth',
  'birthDay',
  'birthHour',
  'birthMinute',
  'isoWallClock',
  'birthLocation',
  'currentLocation',
  'location',
  'profileId',
  'userId',
  'email',
  'phone',
  'lat',
  'lon',
  'latMicroDeg',
  'lonMicroDeg',
]);

function normalizeSilo(raw: unknown): 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' {
  if (raw === 'toan-thu' || raw === 'bac-phai-phi-tinh') return raw;
  return 'nam-phai';
}

/**
 * Recursively verifies that no forbidden PII key appears anywhere in an object graph.
 */
export function findForbiddenPiiKeys(value: unknown, prefix = ''): string[] {
  const hits: string[] = [];
  if (!value || typeof value !== 'object') return hits;
  if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      hits.push(...findForbiddenPiiKeys(item, `${prefix}[${idx}]`));
    });
    return hits;
  }
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (FORBIDDEN_PII_KEYS.has(key)) {
      hits.push(path);
    }
    hits.push(...findForbiddenPiiKeys(val, path));
  }
  return hits;
}

export function buildReadingEvidencePacket(
  bundle: BundleForEvidenceInput | Record<string, unknown>,
  topic: GroundedReadingTopic,
  options?: BuildEvidencePacketOptions,
): ReadingEvidencePacket {
  const b = bundle as BundleForEvidenceInput;
  const sheet = b.activeSheet;
  const palaces = Array.isArray(sheet?.palacesByBranch) ? sheet.palacesByBranch : [];
  const hourKnown =
    b.effectiveShichenBranch !== null &&
    b.effectiveShichenBranch !== undefined &&
    !sheet?.isInvariantMasked &&
    b.expertReport?.mode !== 'INVARIANT_ONLY' &&
    palaces.length === 12;

  const hourCertaintyMode: HourCertaintyMode =
    options?.hourCertaintyMode ?? (hourKnown ? 'EXACT_TIME' : 'UNKNOWN');

  return buildTopicEvidencePacketCore(
    {
      silo: normalizeSilo(sheet?.silo),
      hourKnown,
      hourCertaintyMode,
      palacesByBranch: hourKnown ? palaces : [],
      bazi: b.bazi,
    },
    topic,
  );
}
