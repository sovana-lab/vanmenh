/**
 * ADR-001 Shared Contract (Tier 0 — Browser-safe, zero runtime engine deps).
 * Unified BirthInputV2 flat schema + legacy alias union shared across
 * Web API (PR A1/A2) and Remote MCP Platform v2 (PR B).
 */
import type { HourCertaintyMode } from './groundedReadingTypes.js';
import type { ReadingSiloId } from './readingDocument.js';

export type BirthGender = 'male' | 'female';
export type BirthTimeModeV2 = 'civil' | 'true-solar';

export interface BirthInputV2 {
  /** ISO calendar date YYYY-MM-DD */
  readonly date: string;
  /** Optional local wall-clock time HH:MM (omit or leave undefined when unknown hour) */
  readonly time?: string | undefined;
  readonly hourCertaintyMode?: HourCertaintyMode | undefined;
  readonly gender: BirthGender;
  readonly timezoneOffsetMinutes?: number | undefined;
  readonly latitude?: number | undefined;
  readonly longitude?: number | undefined;
  readonly locationName?: string | undefined;
  readonly timeMode?: BirthTimeModeV2 | undefined;
  readonly activeSilo?: ReadingSiloId | undefined;
  readonly targetYear?: number | undefined;
}

/** Legacy Alias 1: flat date/time with school string (legacy agentOracle) */
export interface BirthInputLegacyDateSchoolAlias {
  readonly date: string;
  readonly time?: string | undefined;
  readonly gender?: BirthGender | string | undefined;
  readonly school?: string | undefined;
  readonly location?: string | undefined;
  readonly locationName?: string | undefined;
  readonly timezoneOffsetMinutes?: number | undefined;
  readonly latitude?: number | undefined;
  readonly longitude?: number | undefined;
  readonly timeMode?: BirthTimeModeV2 | undefined;
  readonly targetYear?: number | undefined;
  readonly hourCertaintyMode?: HourCertaintyMode | undefined;
}

/** Legacy Alias 2: numeric year/month/day/hour/minute (legacy web / bundle input) */
export interface BirthInputLegacyNumericAlias {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour?: number | undefined;
  readonly minute?: number | undefined;
  readonly gender: BirthGender | string;
  readonly birthLocation?: string | undefined;
  readonly locationName?: string | undefined;
  readonly timezoneOffsetMinutes?: number | undefined;
  readonly latitude?: number | undefined;
  readonly longitude?: number | undefined;
  readonly timeMode?: BirthTimeModeV2 | undefined;
  readonly activeSilo?: ReadingSiloId | undefined;
  readonly school?: string | undefined;
  readonly targetYear?: number | undefined;
  readonly hourCertaintyMode?: HourCertaintyMode | undefined;
}

/** Legacy Alias 3: nested birth.utcIso object (legacy west / MCP tools) */
export interface BirthInputLegacyNestedUtcAlias {
  readonly birth: {
    readonly utcIso: string;
    readonly latitude?: number | undefined;
    readonly longitude?: number | undefined;
    readonly locationName?: string | undefined;
    readonly timezoneOffsetMinutes?: number | undefined;
  };
  readonly gender?: BirthGender | string | undefined;
  readonly activeSilo?: ReadingSiloId | undefined;
  readonly school?: string | undefined;
  readonly timeMode?: BirthTimeModeV2 | undefined;
  readonly targetYear?: number | undefined;
  readonly hourCertaintyMode?: HourCertaintyMode | undefined;
}

export type BirthInputLegacyAlias =
  | BirthInputLegacyDateSchoolAlias
  | BirthInputLegacyNumericAlias
  | BirthInputLegacyNestedUtcAlias;

export type BirthInputAny = BirthInputV2 | BirthInputLegacyAlias;
