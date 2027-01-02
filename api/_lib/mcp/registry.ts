/**
 * Single-Source TypeScript Registry for Vận Mệnh Remote MCP Platform v2 (2025-06-18).
 * Detached from vendored WASM binaries: declares exact 19 tools (with annotations,
 * inputSchema, and outputSchema), 2 static Zero-PII resource templates, and 6 prompts.
 */

export const MCP_PROTOCOL_VERSION = '2025-06-18' as const;
export const MCP_SUPPORTED_PROTOCOL_VERSIONS = ['2025-06-18'] as const;
export type SupportedMcpProtocolVersion = (typeof MCP_SUPPORTED_PROTOCOL_VERSIONS)[number];

export const MCP_ENDPOINT_URL = 'https://vanmenh-tuvi.vercel.app/api/mcp' as const;

export const MCP_SERVER_INFO = {
  name: 'sovana-vanmenh-mcp',
  version: '2.0.1',
} as const;

export const MCP_INSTRUCTIONS =
  'Vận Mệnh Remote MCP v2 (2025-06-18) provides 19 stateless, Zero-PII deterministic astrology, calendar, and divination tools backed by NASA JPL DE440s ephemeris and True Solar Time. Both Eastern and Western/Vedic tools accept unified BirthInputV2 inputs (with backwards compatibility for utcIso, nested birth/natal, and numeric year/month/day; note rectify_birth_hour, rectify_from_life_events, ask_ziwei_master, and analyze_hop_ban_synastry require named location strings rather than raw lat/lon coordinates). Use cast_ziwei_bazi_chart for the compact (< 8 KB) overview, inspect_ziwei_detail for lossless batched drill-downs (compact defaults to true; use phiTinhDirection: "both" or compact: false to include incomingPhiTinhByBranch on multi-slice calls), get_grounded_reading (topics: ["all"] or "*"; includeExcerpts defaults to false for >= 3 topics and true for 1-2 topics, with compact: true on multi-topic calls preserving all Vietnamese insights and vanmenh:// URIs), rectify_birth_hour for multi-step birth-hour verification via Zero-PII HMAC rectToken (resend date, gender, and location on every continuation step), rectify_from_life_events for narrative/dated-life-event birth-hour rectification across all 12 Shichen with calibrated confidence gating (HIGH_CONFIDENCE vs NEEDS_TIE_BREAKER), verify_or_reconstruct_chart for deterministic verification/reconstruction from structured 12-palace Vision OCR JSON (never raw/base64 images), analyze_hop_ban_synastry for 4-mode Eastern synastry (HON_NHAN, HOP_TAC, CHA_ME_CON_CAI, BAN_BE_DONG_NGHIEP), cast_qimen_chart for Chai Bu Qi Men Dun Jia across 11 intents (including tinh-cam, tim-do, and strictly non-medical wellness framing for suc-khoe), find_auspicious_dates for compact Trạch Nhật topDays + rangeSummary (includeAllDays: true for all days), sweep_years (<= 12 years) for multi-year scans, compute_transits/compute_synastry (both default to compact: true; set compact: false for full lossless lists)/compute_profections/cast_vedic_chart for Western/Vedic timing, and vanmenh://excerpts/{id} or vanmenh://rules/{id} resources for verified classical source lookups. Always ground readings strictly in returned placements, citations, and SHA-256 digests — never invent stars or fabricate 12 palaces or 3-pillar strength/dungThan when birth time is unknown.';

export interface RemoteMcpToolAnnotations {
  readonly readOnlyHint: boolean;
  readonly destructiveHint: boolean;
  readonly idempotentHint: boolean;
  readonly openWorldHint: boolean;
}

export interface RemoteMcpToolDefinition {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly annotations: RemoteMcpToolAnnotations;
  readonly inputSchema: Record<string, unknown>;
  readonly outputSchema: Record<string, unknown>;
}

export interface McpResourceTemplateDefinition {
  readonly uriTemplate: string;
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly mimeType: 'application/json';
}

export interface McpPromptArgumentDefinition {
  readonly name: string;
  readonly description: string;
  readonly required: boolean;
}

export interface McpPromptDefinition {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly arguments: readonly McpPromptArgumentDefinition[];
}

export interface McpPromptMessage {
  readonly role: 'user' | 'assistant';
  readonly content: {
    readonly type: 'text';
    readonly text: string;
  };
}

const READ_ONLY_ANNOTATIONS: RemoteMcpToolAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const BIRTH_INPUT_V2_PROPERTIES: Record<string, unknown> = {
  name: { type: 'string', description: 'Optional display label (never persisted on server).' },
  date: { type: 'string', description: 'Gregorian birth date in YYYY-MM-DD format (1900–2100).' },
  time: {
    type: 'string',
    description:
      '24-hour local birth time HH:MM (or HH:MM:SS). When omitted or hourCertaintyMode is UNKNOWN, Eastern tools switch to safe 3-pillar date_only mode without fabricating 12 palaces.',
  },
  hourCertaintyMode: {
    type: 'string',
    enum: ['EXACT_TIME', 'TIME_WINDOW', 'UNKNOWN'],
    description: 'Explicit certainty mode for birth hour.',
  },
  gender: { type: 'string', enum: ['male', 'female'], default: 'male', description: 'Subject biological gender for Yin/Yang directional cycles (male or female).' },
  location: { type: 'string', description: 'Birthplace name (Vietnamese 63/34 provinces or global city).', default: 'Hà Nội' },
  latitude: { type: 'number', minimum: -90, maximum: 90, description: 'Optional WGS-84 latitude.' },
  longitude: { type: 'number', minimum: -180, maximum: 180, description: 'Optional WGS-84 longitude.' },
  timezoneOffsetMinutes: { type: 'number', minimum: -720, maximum: 840, description: 'Optional UTC offset in minutes.' },
  calendarMode: {
    type: 'string',
    enum: ['VN_HISTORICAL', 'VN_UTC7', 'CN_UTC8'],
    default: 'VN_HISTORICAL',
    description: 'Lunar calendar meridian convention: VN_HISTORICAL (historical Vietnam timezone), VN_UTC7 (UTC+7), or CN_UTC8 (Beijing UTC+8).',
  },
  leapMonthPolicy: {
    type: 'string',
    enum: ['keep', 'split-15', 'next-month', 'prev-month'],
    default: 'keep',
    description: 'How Zi Wei Dou Shu maps a lunar leap month (keep, split-15, next-month, or prev-month).',
  },
  lateZiPolicy: {
    type: 'string',
    enum: ['next-day', 'current-day'],
    default: 'next-day',
    description: 'Day-boundary rule for Late Zi hour (23:00–23:59): next-day or current-day.',
  },
  timeMode: {
    type: 'string',
    enum: ['civil', 'true-solar'],
    default: 'civil',
    description: "Clock basis: 'civil' wall clock or 'true-solar' longitude + Equation of Time.",
  },
  activeSilo: {
    type: 'string',
    enum: ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'],
    default: 'nam-phai',
    description: 'Zi Wei Dou Shu school silo (aliases: school, silo).',
  },
  school: {
    type: 'string',
    enum: ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'],
    description: 'Legacy alias for activeSilo.',
  },
  targetYear: { type: 'integer', minimum: 1900, maximum: 2100, description: 'Annual transit forecast year.' },
  createdAt: { type: 'string', description: 'Legacy ISO-8601 timestamp alias with explicit UTC offset.' },
  year: { type: 'integer', minimum: 1900, maximum: 2100, description: 'Legacy numeric birth year alias.' },
  month: { type: 'integer', minimum: 1, maximum: 12, description: 'Legacy numeric birth month alias.' },
  day: { type: 'integer', minimum: 1, maximum: 31, description: 'Legacy numeric birth day alias.' },
  hour: { type: 'integer', minimum: 0, maximum: 23, description: 'Legacy numeric birth hour alias.' },
  minute: { type: 'integer', minimum: 0, maximum: 59, description: 'Legacy numeric birth minute alias.' },
  birth: { type: 'object', description: 'Legacy nested birth wrapper (utcIso or date/time + coordinates).' },
};

const WEST_BIRTH_OBJECT_SCHEMA: Record<string, unknown> = {
  type: 'object',
  description: 'Natal birth input object (accepts BirthInputV2 date/time/location or utcIso + coordinates).',
  properties: {
    name: { type: 'string', description: 'Optional display label (never persisted on server).' },
    utcIso: { type: 'string', description: 'ISO-8601 UTC timestamp.' },
    date: { type: 'string', description: 'YYYY-MM-DD local date.' },
    time: { type: 'string', description: 'HH:MM or HH:MM:SS.' },
    tzOffsetMinutes: { type: 'number', minimum: -720, maximum: 840, description: 'UTC offset in minutes.' },
    timezoneOffsetMinutes: { type: 'number', minimum: -720, maximum: 840, description: 'UTC offset in minutes (alias for tzOffsetMinutes).' },
    latitudeDeg: { type: 'number', minimum: -90, maximum: 90, description: 'WGS-84 latitude in degrees.' },
    longitudeDeg: { type: 'number', minimum: -180, maximum: 180, description: 'WGS-84 longitude in degrees.' },
    latitude: { type: 'number', minimum: -90, maximum: 90, description: 'WGS-84 latitude in degrees (alias for latitudeDeg).' },
    longitude: { type: 'number', minimum: -180, maximum: 180, description: 'WGS-84 longitude in degrees (alias for longitudeDeg).' },
    elevationMeters: { type: 'number', description: 'Optional observer elevation in meters above sea level.' },
    timezoneId: { type: 'string', description: 'Optional IANA timezone identifier (e.g. Asia/Ho_Chi_Minh).' },
    location: { type: 'string', description: 'Birthplace name (Vietnamese province or global city).' },
  },
  additionalProperties: true,
};

export const REMOTE_MCP_TOOLS: readonly RemoteMcpToolDefinition[] = [
  {
    name: 'cast_ziwei_bazi_chart',
    title: 'Cast Zi Wei Dou Shu & BaZi Chart',
    description:
      'Cast a compact (< 8 KB), deterministic Vietnamese Zi Wei Dou Shu (3 schools) + BaZi Four Pillars overview with SHA-256 verification and grounded topic summaries. Honors timeMode (civil vs true-solar). When time is omitted, returns safe 3-pillar date_only mode without fabricating 12 palaces — call rectify_birth_hour before inspect_ziwei_detail. When birth time is known, follow up with inspect_ziwei_detail or get_grounded_reading for full details.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: BIRTH_INPUT_V2_PROPERTIES,
      anyOf: [
        { required: ['date'] },
        { required: ['year', 'month', 'day'] },
        { required: ['createdAt'] },
        { required: ['utcIso'] },
        { required: ['timestamp'] },
        { required: ['birth'] },
      ],
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        action: { type: 'string' },
        mode: { type: 'string', enum: ['full_chart', 'date_only'] },
        subject: { type: 'object' },
        ziwei: { type: 'object' },
        bazi: { type: 'object' },
        groundedReadings: { type: 'object' },
        expertHighlights: { type: 'object' },
        verification: { type: 'object' },
      },
      required: ['ok', 'mode', 'subject', 'ziwei', 'bazi', 'verification'],
      additionalProperties: true,
    },
  },
  {
    name: 'inspect_ziwei_detail',
    title: 'Inspect Lossless Zi Wei & BaZi Details (Batched)',
    description:
      "Fast lossless drill-down directly on the deterministic chart compiler (no full rule-DAG overhead). Batch any combination of slices in one call: palace:<PalaceName>, minor_stars (all ~91 auxiliary/sha/ring stars), dai_han (all 10 decade cycles), phi_tinh (Bắc Phái outgoing/incoming flying transforms, self-transforms, luuNienSihua annual 4 transforms, and laiNhanCung.theDung Lục Nội/Lục Ngoại flight balance), bazi_cycles (10 BaZi Đại Vận & interactions), and compare_schools (3-silo diff across nam-phai, toan-thu, bac-phai-phi-tinh). Defaults to compact: true (omits null/false noise and omits derivable incomingPhiTinhByBranch on multi-slice batched calls while preserving all lossless data and emitting a concise < 4 KB Markdown summary); pass phiTinhDirection: 'both' or compact: false for full verbose kernel objects.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        ...BIRTH_INPUT_V2_PROPERTIES,
        include: {
          type: 'array',
          minItems: 1,
          items: { type: 'string' },
          description:
            "Slices to include: 'palace:<name>' (e.g. 'palace:Quan Lộc'), 'minor_stars', 'dai_han', 'phi_tinh', 'bazi_cycles', 'compare_schools'.",
        },
        compact: {
          type: 'boolean',
          default: true,
          description:
            'When true (default), omits null/false noise in phiTinh and minorStarsByPalace (and omits derivable incomingPhiTinhByBranch on multi-slice batched calls unless phiTinhDirection is "both"); set false for full verbose kernel objects.',
        },
        phiTinhDirection: {
          type: 'string',
          enum: ['outbound', 'both'],
          description:
            "Direction filter for the 'phi_tinh' slice: 'outbound' omits derivable incomingPhiTinhByBranch (default on compact multi-slice batched calls), while 'both' includes both outboundPhiTinhByBranch and incomingPhiTinhByBranch.",
        },
      },
      required: ['include'],
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        silo: { type: 'string' },
        timeMode: { type: 'string' },
        included: { type: 'array', items: { type: 'string' } },
        palaces: { type: 'array' },
        minorStarsByPalace: { type: 'array' },
        daiHan: { type: 'array' },
        phiTinh: { type: 'object' },
        baziCycles: { type: 'object' },
        schoolComparison: { type: 'object' },
        verification: { type: 'object' },
      },
      required: ['ok', 'silo', 'timeMode', 'included', 'verification'],
      additionalProperties: true,
    },
  },
  {
    name: 'get_grounded_reading',
    title: 'Get Grounded Classical Reading (Full, Un-truncated)',
    description:
      "Generate full, un-truncated verified Vietnamese grounded readings for selected topics (ban-than, nghe-nghiep, tai-dien, phu-the, theo-nam) — or pass topics: ['all'] / '*' / 'all' for all 5 topics — honoring activeSilo (nam-phai, toan-thu, bac-phai-phi-tinh) with strict school isolation, siloBoundaryNoteVi, readingMode, independent BaZi cross-check, and resolvable vanmenh://excerpts/{id} or vanmenh://rules/{id} (TB*, TT-*, BP-*, DTS-*) resource URIs. Inline classical excerpts (includeExcerpts) default to true for 1–2 focused topics and false for >= 3 topics (use vanmenh://excerpts/{id} or pass includeExcerpts: true to inline them); compact defaults to true on multi-topic calls (hoisting baziOverviewVi while keeping per-topic crossCheck.baziTopicVerdictVi <= 160 chars).",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        ...BIRTH_INPUT_V2_PROPERTIES,
        topics: {
          oneOf: [
            {
              type: 'array',
              minItems: 1,
              items: {
                type: 'string',
                enum: ['ban-than', 'nghe-nghiep', 'tai-dien', 'phu-the', 'theo-nam', 'all', '*'],
              },
            },
            {
              type: 'string',
              enum: ['all', '*'],
            },
          ],
          description:
            "Subset of grounded topics to synthesize, or ['all'] / '*' / 'all' to expand to all 5 topics (defaults to all 5 topics when omitted).",
        },
        includeExcerpts: {
          type: 'boolean',
          description:
            'Whether to inline full classical excerpt prose per topic. Defaults to true when requesting 1–2 topics and false when requesting >= 3 topics (lossless vanmenh://excerpts/{id} resourceUris are always returned). Explicit boolean always overrides.',
        },
        compact: {
          type: 'boolean',
          description:
            'When true (default for >= 3 topics, false for 1–2 topics), strips repeated debug/boilerplate fields and hoists shared baziOverviewVi while keeping per-topic crossCheck.baziTopicVerdictVi (<= 160 chars), full un-truncated Vietnamese readings, and all vanmenh:// resourceUris intact; set false for verbose per-topic metadata and full crossCheck.baziSummaryVi.',
        },
      },
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        hourKnown: { type: 'boolean' },
        silo: { type: 'string' },
        siloBoundaryNoteVi: {
          type: 'string',
          description: 'School isolation boundary note for the selected activeSilo.',
        },
        readingMode: {
          type: 'string',
          description: 'Grounded reading synthesis mode (e.g. school_chapters or date_only).',
        },
        timeMode: { type: 'string' },
        compact: { type: 'boolean' },
        includeExcerpts: { type: 'boolean' },
        topics: { type: 'object' },
        baziDieuHauNoteVi: { type: 'string' },
        baziOverviewVi: { type: 'string' },
        generalFlipConditionVi: {
          type: 'string',
          description: 'Shared flip-condition caveat hoisted once when common caveats apply across claims.',
        },
        resourceUris: { type: 'array', items: { type: 'string' } },
        verification: { type: 'object' },
      },
      required: ['ok', 'hourKnown', 'topics', 'resourceUris', 'verification'],
      additionalProperties: true,
    },
  },
  {
    name: 'rectify_birth_hour',
    title: 'Rectify Unknown Birth Hour (Stateless Multi-Step)',
    description:
      'Stateless Bayesian birth-hour rectification backed by a bounded HMAC-SHA256 rectToken (<= 4 KB, 30-minute TTL, Zero-PII). Step 1 omits rectToken to receive the highest-information question and initial posteriors; continuation calls MUST resend the same birth inputs (date, gender, location) alongside rectToken + answer (questionId, optionId). Once status === "LOCKED", pass a representative clock time inside the locked shichen timeRangeLabel with hourCertaintyMode: "EXACT_TIME" (or omit "UNKNOWN") to cast_ziwei_bazi_chart or inspect_ziwei_detail.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        ...BIRTH_INPUT_V2_PROPERTIES,
        rectToken: { type: 'string', description: 'HMAC-signed Zero-PII continuation token from prior step.' },
        answer: {
          type: 'object',
          description: 'Single rectification answer selecting an optionId for the current questionId.',
          properties: {
            questionId: { type: 'string', description: 'Question identifier returned in nextQuestion.' },
            optionId: { type: 'string', description: 'Selected option identifier for questionId.' },
          },
          required: ['questionId', 'optionId'],
        },
        answers: {
          type: 'array',
          description: 'Batch of rectification answers submitted in one turn.',
          items: {
            type: 'object',
            properties: {
              questionId: { type: 'string', description: 'Question identifier.' },
              optionId: { type: 'string', description: 'Selected option identifier.' },
            },
            required: ['questionId', 'optionId'],
          },
        },
        skipQuestionId: { type: 'string', description: 'Optional questionId to skip when the user is unsure.' },
        headToHeadChoice: {
          type: 'string',
          enum: ['A', 'B', 'UNSURE'],
          description: 'User choice in a tie-breaker head-to-head comparison between top two candidate hours (A, B, or UNSURE).',
        },
        lifeEvents: {
          type: 'array',
          description: 'Optional dated life events used to cross-check candidate birth hours against annual transits.',
          items: {
            type: 'object',
            properties: {
              year: { type: 'integer', minimum: 1900, maximum: 2100, description: 'Gregorian year of the life event.' },
              category: {
                type: 'string',
                enum: ['RELOCATION', 'CAREER_EXAM', 'FINANCE_LOSS', 'RELATIONSHIP', 'HEALTH_ACCIDENT'],
                description: 'Event category for transit matching.',
              },
            },
            required: ['year', 'category'],
          },
        },
      },
      anyOf: [
        { required: ['date'] },
        { required: ['year', 'month', 'day'] },
        { required: ['createdAt'] },
        { required: ['utcIso'] },
        { required: ['timestamp'] },
        { required: ['birth'] },
      ],
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        status: { type: 'string', enum: ['IN_PROGRESS', 'LOCKED', 'INVARIANT_INTERSECTION', 'HOSPITAL_VERIFIED'] },
        lockedShichenBranch: { type: ['integer', 'null'] },
        isInconclusive: { type: 'boolean' },
        topBranchIndex: { type: 'integer' },
        topProbabilityPct: { type: 'number' },
        entropyBits: { type: 'number' },
        askedCount: { type: 'integer' },
        posteriors: { type: 'array' },
        nextQuestion: { type: ['object', 'null'] },
        headToHeadChallenge: { type: ['object', 'null'] },
        invariantSummaryVi: { type: ['string', 'null'] },
        resolvedLocation: { type: 'string' },
        timezoneId: { type: 'string' },
        rectToken: { type: 'string' },
        verification: { type: 'object' },
      },
      required: ['ok', 'status', 'topBranchIndex', 'posteriors', 'rectToken', 'verification'],
      additionalProperties: true,
    },
  },
  {
    name: 'sweep_years',
    title: 'Sweep Annual Zi Wei & BaZi Transits (<= 12 Years)',
    description:
      'Scan annual Zi Wei Lưu Niên (Lộc/Quyền/Khoa/Kỵ, Tiểu Hạn, active Đại Hạn) and BaZi Lưu Niên across a multi-year window. Hard-capped at <= 12 years per call for predictable latency.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        ...BIRTH_INPUT_V2_PROPERTIES,
        startYear: { type: 'integer', minimum: 1900, maximum: 2100, description: 'First Gregorian year in the transit scan range (inclusive).' },
        endYear: { type: 'integer', minimum: 1900, maximum: 2100, description: 'Last Gregorian year in the transit scan range (inclusive, max 12-year span).' },
        years: {
          type: 'array',
          items: { type: 'integer', minimum: 1900, maximum: 2100 },
          minItems: 1,
          maxItems: 12,
          description: 'Explicit list of up to 12 years (alternative to startYear/endYear).',
        },
      },
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        silo: { type: 'string' },
        yearCount: { type: 'integer' },
        years: { type: 'array' },
        verification: { type: 'object' },
      },
      required: ['ok', 'silo', 'yearCount', 'years', 'verification'],
      additionalProperties: true,
    },
  },
  {
    name: 'ask_ziwei_master',
    title: 'Ask Zi Wei Master (7-Topic Deterministic Q&A)',
    description:
      'Answer a deterministic 7-topic Zi Wei & BaZi consultation (career/cong-danh, wealth/tien-bac, relationships/tinh-duyen, property/nha-dat, health/suc-khoe [traditional non-medical wellness framing only], children/con-cai, year/nam-hien-tai) grounded in natal/annual placements and classical citations.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        ...BIRTH_INPUT_V2_PROPERTIES,
        topic: {
          type: 'string',
          description:
            'English alias (career | wealth | relationships | property | health | children | year) or Vietnamese topicId (cong-danh | tien-bac | tinh-duyen | nha-dat | suc-khoe | con-cai | nam-hien-tai). Health/suc-khoe returns non-medical traditional framing only.',
        },
        question: { type: 'string', minLength: 3, maxLength: 240, description: 'User consultation question in Vietnamese or English (3–240 characters).' },
      },
      required: ['question'],
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        action: { type: 'string' },
        code: { type: 'string' },
        topicId: { type: 'string' },
        topicLabel: { type: 'string' },
        focusYear: { type: 'integer' },
        question: { type: 'string' },
        verdict: { type: 'string' },
        starAnalysis: { type: 'string' },
        timingAnalysis: { type: 'string' },
        cautionAndAdvice: { type: 'string' },
        focusPalaces: { type: 'array' },
        citations: { type: 'array' },
        disclaimer: { type: 'string' },
        verification: { type: 'object' },
      },
      required: ['ok', 'topicId', 'verdict', 'verification'],
      additionalProperties: true,
    },
  },
  {
    name: 'analyze_hop_ban_synastry',
    title: 'Analyze Hợp Bàn Synastry (Eastern 4-Mode)',
    description:
      'Compute deterministic Eastern Hợp Bàn synastry between two charts across all 4 modes — HON_NHAN (marriage/Hôn nhân), HOP_TAC (business partnership/Hợp tác), CHA_ME_CON_CAI (parent-child/Cha mẹ – Con cái), and BAN_BE_DONG_NGHIEP (peer & colleague/Bạn bè – Đồng nghiệp) — with 8 cross-chart Phi Hóa flights and explicit silo/school isolation.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        personA: { type: 'object', description: 'First person birth input (BirthInputV2 with named location).', properties: BIRTH_INPUT_V2_PROPERTIES, additionalProperties: true },
        personB: { type: 'object', description: 'Second person birth input (BirthInputV2 with named location).', properties: BIRTH_INPUT_V2_PROPERTIES, additionalProperties: true },
        agentA: { type: 'object', description: 'Legacy alias for personA.' },
        agentB: { type: 'object', description: 'Legacy alias for personB.' },
        activeSilo: { type: 'string', enum: ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'], default: 'nam-phai', description: 'Zi Wei Dou Shu school silo for synastry comparison.' },
        school: { type: 'string', enum: ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'], description: 'Legacy alias for activeSilo.' },
        silo: { type: 'string', enum: ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'], description: 'Legacy alias for activeSilo.' },
        mode: {
          type: 'string',
          enum: ['HON_NHAN', 'HOP_TAC', 'CHA_ME_CON_CAI', 'BAN_BE_DONG_NGHIEP'],
          description:
            'Optional focus mode: HON_NHAN (marriage), HOP_TAC (partnership), CHA_ME_CON_CAI (parent-child), or BAN_BE_DONG_NGHIEP (peer/colleague).',
        },
        targetYear: { type: 'integer', minimum: 1900, maximum: 2100, description: 'Optional Gregorian year for annual synastry transit overlay.' },
      },
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        action: { type: 'string' },
        school: { type: 'string' },
        mode: { type: ['string', 'null'] },
        personA: { type: 'object' },
        personB: { type: 'object' },
        partnership: { type: 'object' },
        romance: { type: 'object' },
        parentChild: { type: 'object' },
        peerColleague: { type: 'object' },
        topCrossSihuaFlights: { type: 'array' },
        verification: { type: 'object' },
      },
      required: ['ok', 'school', 'personA', 'personB', 'partnership', 'romance', 'parentChild', 'peerColleague', 'verification'],
      additionalProperties: true,
    },
  },
  {
    name: 'cast_liuyao_iching',
    title: 'Cast I Ching Liu Yao / Mai Hoa Hexagram',
    description:
      'Cast a deterministic I Ching Liu Yao (or Mai Hoa) hexagram with Six Relatives, Six Beasts, Tuần Không, Nguyệt Phá, Phục Thần, and classical Zhouyi (Chu Dịch) hexagram & moving-line texts.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        question: { type: 'string', maxLength: 240, description: 'Divination question or topic to frame the hexagram reading (max 240 characters).' },
        location: { type: 'string', default: 'Hà Nội', description: 'Observer location for True Solar Time when casting by timestamp.' },
        timestamp: { oneOf: [{ type: 'string' }, { type: 'number' }], description: 'Optional ISO-8601 or epoch ms.' },
        coins: {
          type: 'array',
          minItems: 6,
          maxItems: 6,
          items: { type: 'integer', enum: [6, 7, 8, 9] },
          description: 'Optional 6 coin line sums (6=old yin, 7=young yang, 8=young yin, 9=old yang).',
        },
        focusRelative: {
          type: 'string',
          enum: ['Thê Tài', 'Quan Quỷ', 'Phụ Mẫu', 'Tử Tôn', 'Huynh Đệ', 'Thế', 'Ứng'],
          description: 'Optional target Dụng Thần (Six Relative or Thế/Ứng) to focus hexagram analysis.',
        },
      },
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        action: { type: 'string' },
        primaryHexagram: { type: 'string' },
        transformedHexagram: { type: ['string', 'null'] },
        movingLines: { type: 'array', items: { type: 'integer' } },
        hexagramDiagnostics: { type: 'object' },
        dungThanAnalysis: { type: 'object' },
        tamHopCuc: { type: 'object' },
        dungThanDynamics: { type: 'object' },
        ungKy: { type: 'object' },
        lines: { type: 'array' },
        zhouyi: { type: 'object' },
        verification: { type: 'object' },
      },
      required: ['ok', 'primaryHexagram', 'lines', 'zhouyi', 'verification'],
      additionalProperties: true,
    },
  },
  {
    name: 'cast_qimen_chart',
    title: 'Cast QiMen Dun Jia Chart (Chai Bu)',
    description:
      'Cast a deterministic Chai Bu Qi Men Dun Jia (Lập bàn Kỳ Môn Độn Giáp Sách Bổ · Ký Khôn 2) chart from BirthInputV2 (date/time/location) or numeric year/month/day/hour/minute with True Solar Time support and classical directional analysis across 11 intents: tong-quat/tong-quan (general/Tổng quát), xuat-hanh (travel/Xuất hành), cau-tai (wealth/Cầu tài), cong-danh (career/Công danh), dam-phan (negotiation/Đàm phán), ky-ket (contract signing/Ký kết), thi-cu (exams/Thi cử), tinh-cam (love & harmony/Tình cảm), tim-do (lost-item directional search/Tìm đồ thất lạc), and suc-khoe (traditional non-medical wellness & rest timing/Dưỡng sinh nghỉ ngơi — phi y khoa, never clinical diagnosis).',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        ...BIRTH_INPUT_V2_PROPERTIES,
        intent: {
          type: 'string',
          enum: [
            'tong-quat',
            'tong-quan',
            'xuat-hanh',
            'cau-tai',
            'cong-danh',
            'dam-phan',
            'ky-ket',
            'thi-cu',
            'tinh-cam',
            'tim-do',
            'suc-khoe',
          ],
          default: 'tong-quat',
          description:
            'Mục đích luận phương vị Kỳ Môn / Classical Qi Men intent: tong-quat|tong-quan (Tổng quát / general), xuat-hanh (Xuất hành / travel), cau-tai (Cầu tài / wealth & business), cong-danh (Công danh / career), dam-phan (Đàm phán / negotiation), ky-ket (Ký kết / contract signing), thi-cu (Thi cử / exams & study), tinh-cam (Tình cảm – hôn nhân / love & relationships), tim-do (Tìm đồ thất lạc / lost-item directional search), suc-khoe (Dưỡng sinh – nghỉ ngơi phi y khoa / non-medical wellness timing only; never medical diagnosis).',
        },
      },
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        method: { type: 'string' },
        dunType: { type: 'string' },
        solarTermVi: { type: 'string' },
        juNumber: { type: 'integer' },
        digest: { type: 'string' },
        intent: { type: 'string' },
        qimenAnalysis: {
          type: 'object',
          properties: {
            intent: { type: 'string' },
            intentLabelVi: { type: 'string' },
            centerPalaceConventionVi: { type: 'string' },
            centerPalace: { type: 'object' },
            palaces: { type: 'array' },
            bestDirections: { type: 'array' },
            avoidDirections: { type: 'array' },
            khacUngHighlights: { type: 'array' },
            lucNghiKichHinh: { type: 'array' },
            cuuDonHighlights: { type: 'array' },
            nhapMoHighlights: { type: 'array' },
            structuralPatterns: { type: 'object' },
            directionalAdviceVi: { type: 'string' },
            nonMedicalDisclaimerVi: { type: 'string' },
          },
          additionalProperties: true,
        },
      },
      required: ['method', 'dunType', 'juNumber', 'digest'],
      additionalProperties: true,
    },
  },
  {
    name: 'resolve_vietnam_location',
    title: 'Resolve Vietnam Location (Bi-Temporal 63 <-> 34 GIS)',
    description:
      'Resolve any Vietnamese province, district, historical alias, or WGS-84 coordinate pair across both legacy 63-province and post-2025 34-province administrative boundaries.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Province, city, district, or historical alias.' },
        lat: { type: 'number', minimum: -90, maximum: 90, description: 'Optional WGS-84 latitude for reverse-geocoding a Vietnam administrative unit.' },
        lon: { type: 'number', minimum: -180, maximum: 180, description: 'Optional WGS-84 longitude for reverse-geocoding a Vietnam administrative unit.' },
      },
      additionalProperties: false,
    },
    outputSchema: {
      type: 'object',
      properties: {
        resolved: { type: 'object' },
        post2025Province: { type: ['object', 'null'] },
        mergedFromLegacy63: { type: 'array' },
      },
      required: ['resolved', 'mergedFromLegacy63'],
      additionalProperties: true,
    },
  },
  {
    name: 'convert_vietnam_calendar',
    title: 'Convert Vietnam Solar <-> Lunar Calendar',
    description:
      'Deterministic Vietnamese Solar <-> Lunar calendar conversion (1900–2100) with VN_HISTORICAL/VN_UTC7/CN_UTC8 divergence checks, 24 solar terms, True Solar Time, and deterministic SHA-256 verification on both solar_to_lunar and lunar_to_solar.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        mode: { type: 'string', enum: ['solar_to_lunar', 'lunar_to_solar'], default: 'solar_to_lunar', description: 'Conversion direction: solar_to_lunar or lunar_to_solar.' },
        ...BIRTH_INPUT_V2_PROPERTIES,
        isLeapMonth: { type: 'boolean', default: false, description: 'Set true when converting a lunar leap month in lunar_to_solar mode.' },
      },
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        mode: { type: 'string' },
        isLunarDivergentVnCn: { type: 'boolean' },
        sha256: { type: 'string' },
        temporal: { type: 'object' },
        solar: { type: 'object' },
      },
      required: ['mode', 'sha256'],
      additionalProperties: true,
    },
  },
  {
    name: 'find_auspicious_dates',
    title: 'Find Auspicious Dates (Trạch Nhật Electional)',
    description:
      'Rank auspicious dates (Trạch Nhật) across a date window (up to 93 days) for a target activity, optionally personalized against a birth chart. Returns a compact topDays + rangeSummary payload by default (includeAllDays: false); set includeAllDays: true to include the full daily breakdown array.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        startDate: { type: 'string', description: 'Start date YYYY-MM-DD.' },
        endDate: { type: 'string', description: 'Optional end date YYYY-MM-DD.' },
        activity: {
          type: 'string',
          description:
            'Activity slug (canonical: tong-quat [general], khai-truong [opening/launch], ky-hop-dong [contract signing], cuoi-hoi [wedding], dong-tho [groundbreaking], nhap-trach [housewarming], xuat-hanh [travel], giao-dich [trade]; underscore aliases like khai_truong are also normalized).',
        },
        location: { type: 'string', default: 'Hà Nội', description: 'Location for local meridian solar term and auspicious day calculation.' },
        calendarMode: { type: 'string', enum: ['VN_HISTORICAL', 'VN_UTC7', 'CN_UTC8'], default: 'VN_HISTORICAL', description: 'Lunar calendar meridian convention (VN_HISTORICAL, VN_UTC7, or CN_UTC8).' },
        topN: { type: 'integer', minimum: 1, maximum: 31, default: 5, description: 'Number of top-ranked auspicious dates to return in topDays (1–31).' },
        includeAllDays: {
          type: 'boolean',
          default: false,
          description:
            'When false (default), returns compact topDays + rangeSummary without the full per-day array; set true to return every scored day in days.',
        },
        birth: { type: 'object', description: 'Optional personal birth chart input (BirthInputV2) to personalize auspicious date scoring.', properties: BIRTH_INPUT_V2_PROPERTIES, additionalProperties: true },
      },
      required: ['startDate'],
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        topDays: { type: 'array' },
        rangeSummary: {
          type: 'object',
          properties: {
            startDate: { type: 'string' },
            endDate: { type: 'string' },
            scannedDays: { type: 'integer' },
          },
        },
        days: { type: 'array', description: 'Present only when includeAllDays is true.' },
        personalProfile: { type: 'object' },
        sha256: { type: 'string' },
      },
      required: ['topDays', 'rangeSummary', 'sha256'],
      additionalProperties: true,
    },
  },
  {
    name: 'cast_western_natal',
    title: 'Cast Western Natal Chart (JPL DE440s)',
    description:
      'Compute a deterministic Western natal chart (Tropical or Sidereal, 9 house systems, Hellenistic lots & annual profection) backed by JPL DE440s ephemeris. Accepts unified flat BirthInputV2 or nested birth wrapper (date/time/location/tzOffsetMinutes or utcIso).',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        ...BIRTH_INPUT_V2_PROPERTIES,
        birth: WEST_BIRTH_OBJECT_SCHEMA,
        tzOffsetMinutes: {
          type: 'number',
          minimum: -720,
          maximum: 840,
          description: 'Optional UTC offset in minutes (alias for timezoneOffsetMinutes).',
        },
        houseSystem: {
          type: 'string',
          enum: [
            'placidus',
            'whole_sign',
            'equal',
            'porphyry',
            'koch',
            'regiomontanus',
            'campanus',
            'alcabitius',
            'topocentric',
          ],
          default: 'placidus',
          description: 'House system (snake_case; polar fallback applies automatically at |lat| >= 66.55°).',
        },
        zodiac: { type: 'string', enum: ['tropical', 'sidereal'], description: 'Zodiac coordinate frame: tropical (default) or sidereal.' },
        includeAsteroids: {
          type: 'boolean',
          description: 'Include asteroids/minor points (default true); set false for the 14 core bodies.',
        },
        options: {
          type: 'object',
          description: 'Optional natal calculation options (houseSystem, zodiac, includeAsteroids).',
          additionalProperties: true,
        },
      },
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        contractVersion: { type: 'string' },
        engine: { type: 'string' },
        bodies: { type: 'array' },
        aspects: { type: 'array' },
        sha256: { type: 'string' },
      },
      required: ['contractVersion', 'bodies', 'sha256'],
      additionalProperties: true,
    },
  },
  {
    name: 'compute_transits',
    title: 'Compute Western Transits',
    description:
      "Compute planetary transits and natal-to-transit aspects using JPL DE440s ephemeris. Accepts natal, birth (alias), or flat BirthInputV2 fields for the natal chart, and either transitUtcIso or transitDate (YYYY-MM-DD, with optional transitTime defaulting to '12:00' and optional transitTzOffsetMinutes defaulting to 0 UTC). Defaults to compact: true (compact transitBodies + tightest <= 35 aspects with orb <= 3.5° and totalAspectsCount); set compact: false for the full lossless aspect list.",
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        ...BIRTH_INPUT_V2_PROPERTIES,
        natal: { ...WEST_BIRTH_OBJECT_SCHEMA, description: 'Natal chart birth input (BirthInputV2 or utcIso).' },
        birth: { ...WEST_BIRTH_OBJECT_SCHEMA, description: 'Alias for natal (accepts BirthInputV2 or utcIso).' },
        tzOffsetMinutes: {
          type: 'number',
          minimum: -720,
          maximum: 840,
          description: 'Optional natal UTC offset in minutes when using flat BirthInputV2 fields.',
        },
        transitUtcIso: {
          type: 'string',
          description: 'Target transit UTC ISO-8601 timestamp (alternative to transitDate).',
        },
        transitDate: {
          type: 'string',
          description: 'Target transit date YYYY-MM-DD (alias for transitUtcIso).',
        },
        transitTime: {
          type: 'string',
          default: '12:00',
          description: "Optional transit clock time HH:MM or HH:MM:SS used with transitDate (defaults to '12:00').",
        },
        transitTzOffsetMinutes: {
          type: 'number',
          minimum: -720,
          maximum: 840,
          default: 0,
          description: 'Optional UTC offset in minutes for transitDate/transitTime (defaults to 0 UTC).',
        },
        compact: {
          type: 'boolean',
          default: true,
          description:
            'When true (default), returns compact transitBodies and the tightest <= 35 natalToTransitAspects (orb <= 3.5°) plus totalAspectsCount; set false for the full lossless aspect list.',
        },
        options: {
          type: 'object',
          description: 'Optional transit calculation options.',
          additionalProperties: true,
        },
      },
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        contractVersion: { type: 'string' },
        engine: { type: 'string' },
        ephemerisSource: { type: 'string' },
        compact: { type: 'boolean' },
        transitUtcIso: { type: 'string' },
        transitBodies: { type: 'array' },
        totalAspectsCount: { type: 'integer' },
        natalToTransitAspects: { type: 'array' },
        sha256: { type: 'string' },
      },
      required: ['transitBodies', 'sha256'],
      additionalProperties: true,
    },
  },
  {
    name: 'compute_synastry',
    title: 'Compute Western Synastry',
    description:
      'Compute deterministic Western inter-chart aspects and composite midpoints between two natal charts. Both personA and personB accept full BirthInputV2 (date, time, location, tzOffsetMinutes, latitude, longitude) or legacy utcIso coordinates. Defaults to compact: true (omits duplicate chartA/chartB objects in favor of personASummary/personBSummary, top 30 tightest interAspects + totalInterAspectsCount, and top 15 compositeMidpoints); set compact: false for the full raw lossless synastry object.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        personA: { ...WEST_BIRTH_OBJECT_SCHEMA, description: 'First person natal birth input (BirthInputV2 or utcIso + coordinates).' },
        personB: { ...WEST_BIRTH_OBJECT_SCHEMA, description: 'Second person natal birth input (BirthInputV2 or utcIso + coordinates).' },
        compact: {
          type: 'boolean',
          default: true,
          description:
            'When true (default), replaces full chartA/chartB inner objects with compact personASummary/personBSummary and returns the top 30 tightest interAspects (plus totalInterAspectsCount) and top 15 compositeMidpoints; set false for the full raw lossless WASM synastry object.',
        },
        options: {
          type: 'object',
          description: 'Optional synastry calculation options.',
          additionalProperties: true,
        },
      },
      required: ['personA', 'personB'],
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        contractVersion: { type: 'string' },
        engine: { type: 'string' },
        ephemerisSource: { type: 'string' },
        compact: { type: 'boolean' },
        personASummary: { type: 'object' },
        personBSummary: { type: 'object' },
        chartA: { type: 'object' },
        chartB: { type: 'object' },
        totalInterAspectsCount: { type: 'integer' },
        interAspects: { type: 'array' },
        compositeMidpoints: { type: 'array' },
        sha256: { type: 'string' },
      },
      required: ['interAspects', 'sha256'],
      additionalProperties: true,
    },
  },
  {
    name: 'compute_profections',
    title: 'Compute Hellenistic Annual Profections',
    description:
      'Compute Hellenistic Annual Profections (profected house, profected sign, Lord of the Year). Accepts birth, natal (alias), or flat BirthInputV2 fields, and either targetAge, targetDate (YYYY-MM-DD), or targetYear (integer).',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        ...BIRTH_INPUT_V2_PROPERTIES,
        birth: { ...WEST_BIRTH_OBJECT_SCHEMA, description: 'Natal chart birth input (BirthInputV2 or utcIso).' },
        natal: { ...WEST_BIRTH_OBJECT_SCHEMA, description: 'Alias for birth (accepts BirthInputV2 or utcIso).' },
        tzOffsetMinutes: {
          type: 'number',
          minimum: -720,
          maximum: 840,
          description: 'Optional natal UTC offset in minutes when using flat BirthInputV2 fields.',
        },
        targetAge: {
          type: 'integer',
          minimum: 0,
          maximum: 130,
          description: 'Target age in completed years (alternative to targetDate or targetYear).',
        },
        targetDate: {
          type: 'string',
          description: 'Target date YYYY-MM-DD used to compute targetAge when targetAge is omitted.',
        },
        targetYear: {
          type: 'integer',
          minimum: 1900,
          maximum: 2100,
          description: 'Target Gregorian year used to compute targetAge when targetAge is omitted.',
        },
      },
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        contractVersion: { type: 'string' },
        annualProfection: { type: 'object' },
        sha256: { type: 'string' },
      },
      required: ['contractVersion', 'annualProfection', 'sha256'],
      additionalProperties: true,
    },
  },
  {
    name: 'cast_vedic_chart',
    title: 'Cast Vedic / Jyotish Sidereal Chart',
    description:
      'Compute a deterministic Vedic (Jyotish) sidereal Whole-Sign chart with Lagna, 9 Grahas, Nakshatras/Padas, Navamsha (D9), Dashamsha (D10), and Vimshottari Dasha timeline. Accepts unified BirthInputV2 or legacy birth wrapper.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        ...BIRTH_INPUT_V2_PROPERTIES,
        birth: WEST_BIRTH_OBJECT_SCHEMA,
        natal: { ...WEST_BIRTH_OBJECT_SCHEMA, description: 'Alias for birth (accepts BirthInputV2 or utcIso).' },
        tzOffsetMinutes: {
          type: 'number',
          minimum: -720,
          maximum: 840,
          description: 'Optional UTC offset in minutes (alias for timezoneOffsetMinutes).',
        },
        ayanamsa: {
          type: 'string',
          enum: [
            'sidereal_lahiri',
            'sidereal_raman',
            'sidereal_krishnamurti',
            'sidereal_fagan_bradley',
            'sidereal_true_citra',
          ],
          default: 'sidereal_lahiri',
          description: 'Sidereal ayanamsa system (default: sidereal_lahiri).',
        },
        options: {
          type: 'object',
          description: 'Optional Vedic options wrapper (only ayanamsa is accepted).',
          properties: {
            ayanamsa: {
              type: 'string',
              enum: [
                'sidereal_lahiri',
                'sidereal_raman',
                'sidereal_krishnamurti',
                'sidereal_fagan_bradley',
                'sidereal_true_citra',
              ],
            },
          },
          additionalProperties: false,
        },
        targetUtcIso: { type: 'string', description: 'Optional target UTC ISO timestamp for active Mahadasha/Antardasha.' },
      },
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        contractVersion: { type: 'string' },
        ayanamsaMode: { type: 'string' },
        lagna: { type: 'object' },
        grahas: { type: 'array' },
        vimshottariDasha: { type: 'object' },
        sha256: { type: 'string' },
      },
      required: ['contractVersion', 'lagna', 'grahas', 'vimshottariDasha', 'sha256'],
      additionalProperties: true,
    },
  },
  {
    name: 'verify_or_reconstruct_chart',
    title: 'Verify or Reconstruct Zi Wei Chart from Structured OCR',
    description:
      'Verify or reconstruct a 12-palace Zi Wei Dou Shu chart from structured Vision OCR output (raw or base64 image payloads are strictly forbidden). When birthDate, birthHour, and gender are present, re-casts deterministically and diffs Mệnh, Cục, Chính tinh, and Tứ Hóa (RECONSTRUCTED_FROM_BIRTH vs NEEDS_CLARIFICATION). When Thiên Bàn birth info is absent, verifies 12-palace structural invariants, Vô Chính Diệu borrowed stars, 14-star ring, and backward year_stem inference (VISUAL_STRUCTURAL_ONLY vs NEEDS_CLARIFICATION).',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      required: ['palaces'],
      additionalProperties: false,
      properties: {
        palaces: {
          type: 'array',
          minItems: 12,
          maxItems: 12,
          description:
            'Compact structured 12-palace array extracted from chart OCR (raw/base64 image payloads are strictly forbidden).',
          items: {
            type: 'object',
            required: ['branchIndex', 'palaceName'],
            additionalProperties: false,
            properties: {
              branchIndex: { type: 'integer', minimum: 0, maximum: 11 },
              palaceName: { type: 'string' },
              stemIndex: { type: 'integer', minimum: 0, maximum: 9 },
              isMenh: { type: 'boolean' },
              isThan: { type: 'boolean' },
              tuanTrung: { type: 'boolean' },
              trietLo: { type: 'boolean' },
              voChinhDieu: { type: 'boolean' },
              majorStars: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['name'],
                  additionalProperties: false,
                  properties: {
                    name: { type: 'string' },
                    category: { type: 'string', enum: ['major', 'auxiliary', 'sha', 'ring'] },
                    brightness: { type: 'string' },
                    sihuaTransform: {
                      type: 'string',
                      enum: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
                    },
                  },
                },
              },
              minorStars: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['name'],
                  additionalProperties: false,
                  properties: {
                    name: { type: 'string' },
                    category: { type: 'string', enum: ['major', 'auxiliary', 'sha', 'ring'] },
                    brightness: { type: 'string' },
                    sihuaTransform: {
                      type: 'string',
                      enum: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
                    },
                  },
                },
              },
              borrowedMajorStars: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['name'],
                  additionalProperties: false,
                  properties: {
                    name: { type: 'string' },
                    category: { type: 'string', enum: ['major', 'auxiliary', 'sha', 'ring'] },
                    brightness: { type: 'string' },
                    sihuaTransform: {
                      type: 'string',
                      enum: ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'],
                    },
                  },
                },
              },
            },
          },
        },
        birthDate: {
          type: 'string',
          pattern: '^\\d{4}-\\d{2}-\\d{2}$',
          description: 'Optional Gregorian birth date (YYYY-MM-DD) when Thiên Bàn is present.',
        },
        birthHour: {
          type: 'integer',
          minimum: 0,
          maximum: 23,
          description: 'Optional local birth hour (0-23) when Thiên Bàn is present.',
        },
        birthMinute: {
          type: 'integer',
          minimum: 0,
          maximum: 59,
          description: 'Optional local birth minute (0-59, default 0).',
        },
        gender: {
          type: 'string',
          enum: ['male', 'female'],
          description: 'Optional gender when Thiên Bàn is present (male or female).',
        },
        school: {
          type: 'string',
          enum: ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'],
          description: 'Optional Zi Wei school (default "nam-phai").',
        },
        location: {
          type: 'string',
          description: 'Optional birthplace in Vietnam (default "Hà Nội").',
        },
        calendarMode: {
          type: 'string',
          enum: ['VN_HISTORICAL', 'VN_UTC7', 'CN_UTC8'],
          description: 'Optional lunar calendar meridian convention (VN_HISTORICAL, VN_UTC7, or CN_UTC8).',
        },
        timeMode: {
          type: 'string',
          enum: ['civil', 'true-solar'],
          description: 'Optional clock basis (civil or true-solar).',
        },
        targetYear: {
          type: 'integer',
          minimum: 1900,
          maximum: 2100,
          description: 'Optional annual Lưu Niên target year (1900-2100).',
        },
        menhBranch: {
          type: 'integer',
          minimum: 0,
          maximum: 11,
          description: 'Optional Mệnh palace branch index (0-11) for structural verification.',
        },
        cucNumber: {
          type: 'integer',
          minimum: 2,
          maximum: 6,
          description: 'Optional Cục number (2-6) for structural verification.',
        },
      },
    },
    outputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['RECONSTRUCTED_FROM_BIRTH', 'VISUAL_STRUCTURAL_ONLY', 'NEEDS_CLARIFICATION'],
        },
        structuralInvariantsOk: { type: 'boolean' },
        mismatchReasons: { type: 'array', items: { type: 'string' } },
        ocrDiscrepancies: { type: 'array', items: { type: 'object' } },
        inferred: { type: ['object', 'null'] },
        reconstructedChart: { type: ['object', 'null'] },
      },
      required: ['status', 'structuralInvariantsOk', 'mismatchReasons', 'ocrDiscrepancies'],
      additionalProperties: true,
    },
  },
  {
    name: 'rectify_from_life_events',
    title: 'Rectify Birth Hour from Narrative & Dated Life Events',
    description:
      'Narrative birth-hour rectification across all 12 Shichen branches using dated life events (Đại Hạn + Lưu Niên + Tứ Hóa + domain palace alignment) or free-form Vietnamese narrativeText, with a calibrated confidence gate (HIGH_CONFIDENCE vs NEEDS_TIE_BREAKER + discriminative tie-breaker questions).',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Gregorian birth date in YYYY-MM-DD format (1900–2100).' },
        year: { type: 'integer', minimum: 1900, maximum: 2100, description: 'Gregorian birth year (1900–2100).' },
        month: { type: 'integer', minimum: 1, maximum: 12, description: 'Gregorian birth month (1–12).' },
        day: { type: 'integer', minimum: 1, maximum: 31, description: 'Gregorian birth day (1–31).' },
        gender: { type: 'string', enum: ['male', 'female'], description: 'Subject biological gender (male or female).' },
        location: { type: 'string', default: 'Hà Nội', description: 'Birthplace in Vietnam (default "Hà Nội").' },
        calendarMode: {
          type: 'string',
          enum: ['VN_HISTORICAL', 'VN_UTC7', 'CN_UTC8'],
          default: 'VN_HISTORICAL',
          description: 'Lunar calendar meridian convention (VN_HISTORICAL, VN_UTC7, or CN_UTC8).',
        },
        timeMode: {
          type: 'string',
          enum: ['civil', 'true-solar'],
          default: 'civil',
          description: "Clock basis: 'civil' wall clock or 'true-solar' Meeus True Solar Time.",
        },
        narrativeText: {
          type: 'string',
          description: 'Optional free-form Vietnamese life narrative / biography text to extract dated life events offline.',
        },
        events: {
          type: 'array',
          description: 'Structured dated life events (Career, Wealth, Marriage, Health, Family, Travel).',
          items: {
            type: 'object',
            properties: {
              year: { type: 'integer', minimum: 1900, maximum: 2100, description: 'Gregorian event year.' },
              domain: {
                type: 'string',
                enum: ['Career', 'Wealth', 'Marriage', 'Health', 'Family', 'Travel'],
                description: 'Life event domain.',
              },
              polarity: {
                type: 'string',
                enum: ['Positive', 'Negative', 'TurningPoint'],
                description: 'Event polarity.',
              },
              weight: { type: 'number', minimum: 0.01, maximum: 10, description: 'Optional event weight in (0, 10].' },
              summaryVi: { type: 'string', description: 'Optional Vietnamese summary of the event.' },
            },
            required: ['year', 'domain', 'polarity'],
            additionalProperties: true,
          },
        },
        answeredQuestions: {
          type: 'array',
          description: 'Optional tie-breaker question answers from a prior NEEDS_TIE_BREAKER response.',
          items: {
            type: 'object',
            properties: {
              questionId: { type: 'string', description: 'Question ID from tieBreakerQuestions.' },
              answer: { type: 'string', description: 'Selected option ID or answer text.' },
            },
            required: ['questionId', 'answer'],
            additionalProperties: false,
          },
        },
        age: { type: 'integer', minimum: 0, maximum: 120, description: 'Optional subject age in years.' },
      },
      anyOf: [
        { required: ['date'] },
        { required: ['year', 'month', 'day'] },
      ],
      additionalProperties: true,
    },
    outputSchema: {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        confidenceStatus: { type: 'string', enum: ['HIGH_CONFIDENCE', 'NEEDS_TIE_BREAKER'] },
        topShichen: { type: 'integer' },
        topShichenVi: { type: 'string' },
        candidates: { type: 'array' },
        tieBreakerQuestions: { type: 'array' },
        extractedEvents: { type: 'array' },
        sha256: { type: 'string' },
      },
      required: ['ok', 'confidenceStatus', 'topShichen', 'topShichenVi', 'candidates', 'tieBreakerQuestions', 'sha256'],
      additionalProperties: true,
    },
  },
];

export const REMOTE_MCP_TOOL_NAMES: readonly string[] = REMOTE_MCP_TOOLS.map((t) => t.name);

const BIRTH_INPUT_V2_ALIAS_KEYS = [
  'fullName',
  'birthLocation',
  'birthTimeMode',
  'silo',
  'school',
  'activeSilo',
  'utcIso',
  'createdAt',
  'timestamp',
  'second',
  'lat',
  'lon',
  'latitude',
  'longitude',
  'latitudeDeg',
  'longitudeDeg',
  'tzOffsetMinutes',
  'timezoneOffsetMinutes',
  'timezoneId',
  'elevationMeters',
  'careerCategory',
  'gengSihuaVariant',
] as const;

const WESTERN_VEDIC_ALIAS_KEYS = [
  'ayanamsa',
  'polarFallback',
  'includeAsteroids',
  'includeMinorAspects',
  'includeHellenistic',
  'profectionTargetAge',
  'houseSystem',
  'zodiac',
  'natal',
  'birth',
  'options',
] as const;

const WESTERN_ONLY_TOOL_NAMES = new Set([
  'cast_western_natal',
  'compute_transits',
  'compute_synastry',
  'compute_profections',
]);

const PER_TOOL_EXTRA_ALIAS_KEYS: Readonly<Record<string, readonly string[]>> = {
  ask_ziwei_master: ['questionText', 'topicId'],
  analyze_hop_ban_synastry: ['agentA', 'agentB'],
  cast_liuyao_iching: ['action', 'createdAt'],
  cast_vedic_chart: ['ayanamsa', 'natal', 'birth', 'options'],
};

export const ALLOWED_MCP_TOOL_ARG_KEYS: Readonly<Record<string, ReadonlySet<string>>> = Object.freeze(
  Object.fromEntries(
    REMOTE_MCP_TOOLS.map((t) => {
      const props = (t.inputSchema as { properties?: Record<string, unknown> }).properties ?? {};
      const keys = new Set<string>(Object.keys(props));
      const usesBirthV2 = 'date' in props && 'year' in props;
      if (usesBirthV2 || WESTERN_ONLY_TOOL_NAMES.has(t.name) || t.name === 'cast_vedic_chart') {
        for (const alias of BIRTH_INPUT_V2_ALIAS_KEYS) {
          keys.add(alias);
        }
      }
      if (WESTERN_ONLY_TOOL_NAMES.has(t.name)) {
        for (const alias of WESTERN_VEDIC_ALIAS_KEYS) {
          keys.add(alias);
        }
      }
      for (const alias of PER_TOOL_EXTRA_ALIAS_KEYS[t.name] ?? []) {
        keys.add(alias);
      }
      return [t.name, keys as ReadonlySet<string>];
    }),
  ),
);

export const RESOURCE_TEMPLATES: readonly McpResourceTemplateDefinition[] = [
  {
    uriTemplate: 'vanmenh://excerpts/{id}',
    name: 'curated_classical_excerpts',
    title: 'Curated Classical Excerpts',
    description:
      'Read an audited, sanitized classical source excerpt (Tử Vi Đẩu Số Tân Biên, Tử Bình Chân Thuyên, Cùng Thông Bảo Giám) by excerptId or sourceId. Strictly static and Zero-PII.',
    mimeType: 'application/json',
  },
  {
    uriTemplate: 'vanmenh://rules/{id}',
    name: 'curated_classical_rules',
    title: 'Curated Classical Rules',
    description:
      'Read an audited classical rule definition from the clean curated catalog covering Nam Phái Tân Biên (TB01–TB14, II.*), Tử Vi Đẩu Số Toàn Thư (TT-*), Bắc Phái Phi Tinh Tứ Hóa (BP-* / BP-PHI-*), and classical Bát Tự (DTS-*) (strictly blocking medical Tật Ách II.11.*, II.13.3.46, missing III.3.2.16–18, and raw internal KB dumps). Strictly static and Zero-PII.',
    mimeType: 'application/json',
  },
];

export const MCP_PROMPTS: readonly McpPromptDefinition[] = [
  {
    name: 'read_full_chart_vi',
    title: 'Read Full Chart (Vietnamese, Grounded)',
    description:
      'Step-by-step zero-hallucination workflow to cast a Zi Wei + BaZi chart, batch-inspect minor stars/Đại Hạn/Phi Tinh/BaZi cycles, fetch full grounded readings, and verify citations via vanmenh:// resources.',
    arguments: [
      { name: 'date', description: 'Birth date YYYY-MM-DD', required: true },
      { name: 'time', description: 'Birth time HH:MM (24h)', required: true },
      { name: 'gender', description: 'male or female', required: false },
      { name: 'location', description: 'Birthplace (default Hà Nội)', required: false },
      { name: 'timeMode', description: 'civil or true-solar', required: false },
      { name: 'activeSilo', description: 'nam-phai | toan-thu | bac-phai-phi-tinh (default nam-phai)', required: false },
    ],
  },
  {
    name: 'unknown_hour_triage',
    title: 'Unknown Birth-Hour Triage & Rectification',
    description:
      'Safe workflow when birth time is unknown: cast 3-pillar date_only BaZi first (never fabricate 12 palaces), then run multi-step stateless rectify_birth_hour with HMAC rectToken.',
    arguments: [
      { name: 'date', description: 'Birth date YYYY-MM-DD', required: true },
      { name: 'gender', description: 'male or female', required: false },
      { name: 'location', description: 'Birthplace (default Hà Nội)', required: false },
    ],
  },
  {
    name: 'compare_relationship_hopban',
    title: 'Compare Relationship (Hợp Bàn Synastry)',
    description:
      'Run deterministic 4-mode Hợp Bàn synastry between two people with explicit school/silo and relationship mode (HON_NHAN, HOP_TAC, CHA_ME_CON_CAI, BAN_BE_DONG_NGHIEP) and synthesize cross-chart Phi Hóa flights.',
    arguments: [
      { name: 'mode', description: 'HON_NHAN | HOP_TAC | CHA_ME_CON_CAI | BAN_BE_DONG_NGHIEP', required: false },
      { name: 'activeSilo', description: 'nam-phai | toan-thu | bac-phai-phi-tinh', required: false },
      { name: 'targetYear', description: 'Target year (YYYY)', required: false },
    ],
  },
  {
    name: 'annual_timing_review',
    title: 'Annual & Multi-Year Timing Review',
    description:
      'Review upcoming annual cycles using sweep_years (<= 12 years), inspect_ziwei_detail (dai_han + bazi_cycles), and get_grounded_reading (topic: theo-nam).',
    arguments: [
      { name: 'date', description: 'Birth date YYYY-MM-DD', required: true },
      { name: 'time', description: 'Birth time HH:MM (24h)', required: true },
      { name: 'startYear', description: 'Start year YYYY', required: false },
      { name: 'endYear', description: 'End year YYYY (max 12-year span)', required: false },
      { name: 'activeSilo', description: 'nam-phai | toan-thu | bac-phai-phi-tinh (default nam-phai)', required: false },
    ],
  },
  {
    name: 'western_vedic_timing',
    title: 'Western & Vedic Timing Review',
    description:
      'Combined Western & Vedic timing workflow guiding cast_western_natal -> compute_transits / compute_profections / cast_vedic_chart with unified BirthInputV2 inputs.',
    arguments: [
      { name: 'date', description: 'Birth date YYYY-MM-DD', required: true },
      { name: 'time', description: 'Birth time HH:MM (24h)', required: true },
      { name: 'location', description: 'Birthplace (default Hà Nội)', required: false },
      { name: 'transitDate', description: 'Target transit date YYYY-MM-DD (optional)', required: false },
      { name: 'targetYear', description: 'Target year YYYY for Annual Profections (optional)', required: false },
      { name: 'ayanamsa', description: 'Vedic ayanamsa (default sidereal_lahiri)', required: false },
    ],
  },
  {
    name: 'trach_nhat_date_picker',
    title: 'Trạch Nhật Auspicious Date Picker',
    description:
      'Guided Vietnamese electional date-selection workflow combining resolve_vietnam_location -> find_auspicious_dates (with optional convert_vietnam_calendar verification).',
    arguments: [
      { name: 'startDate', description: 'Window start date YYYY-MM-DD', required: false },
      { name: 'endDate', description: 'Window end date YYYY-MM-DD (max 93 days)', required: false },
      { name: 'activity', description: 'Activity slug (e.g. khai-truong, cuoi-hoi, dong-tho, ky-hop-dong)', required: false },
      { name: 'location', description: 'Vietnamese province/city or global city (default Hà Nội)', required: false },
      { name: 'birthDate', description: 'Optional subject birth date YYYY-MM-DD for personal clash filtering', required: false },
    ],
  },
];

function currentUtc7Year(): number {
  return new Date(Date.now() + 7 * 3600_000).getUTCFullYear();
}

type PromptSilo = 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
type PromptHopBanMode = 'HON_NHAN' | 'HOP_TAC' | 'CHA_ME_CON_CAI' | 'BAN_BE_DONG_NGHIEP';

function safeArg(args: Record<string, unknown> | undefined, key: string, fallback: string): string {
  const raw = args?.[key];
  if (typeof raw === 'string') {
    const cleaned = raw
      .replace(/[\u0000-\u001F\u007F-\u009F]/gu, '')
      .replace(/[`"'\\]/gu, '')
      .trim()
      .slice(0, 64);
    return cleaned || fallback;
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return fallback;
}

function parsePromptSiloArg(
  args: Record<string, unknown> | undefined,
  defaultIfMissing: PromptSilo,
): { ok: true; value: PromptSilo } | { ok: false; message: string };
function parsePromptSiloArg(
  args: Record<string, unknown> | undefined,
  defaultIfMissing?: PromptSilo,
): { ok: true; value: PromptSilo | undefined } | { ok: false; message: string };
function parsePromptSiloArg(
  args: Record<string, unknown> | undefined,
  defaultIfMissing?: PromptSilo,
): { ok: true; value: PromptSilo | undefined } | { ok: false; message: string } {
  const raw = [args?.activeSilo, args?.school, args?.silo].find(
    (v) => v !== undefined && v !== null && (typeof v !== 'string' || v.trim().length > 0),
  );
  if (raw === undefined) {
    return { ok: true, value: defaultIfMissing };
  }
  if (typeof raw !== 'string') {
    return {
      ok: false,
      message: "Invalid 'activeSilo'. Allowed: 'nam-phai', 'toan-thu', 'bac-phai-phi-tinh'.",
    };
  }
  const normalized = raw.trim().toLowerCase();
  if (
    normalized !== 'nam-phai' &&
    normalized !== 'toan-thu' &&
    normalized !== 'bac-phai-phi-tinh'
  ) {
    return {
      ok: false,
      message: "Invalid 'activeSilo'. Allowed: 'nam-phai', 'toan-thu', 'bac-phai-phi-tinh'.",
    };
  }
  return { ok: true, value: normalized };
}

function parsePromptHopBanModeArg(
  args: Record<string, unknown> | undefined,
): { ok: true; value: PromptHopBanMode } | { ok: false; message: string } {
  const raw = args?.mode;
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: 'HON_NHAN' };
  }
  if (typeof raw !== 'string') {
    return {
      ok: false,
      message:
        "Invalid 'mode'. Allowed: 'HON_NHAN', 'HOP_TAC', 'CHA_ME_CON_CAI', 'BAN_BE_DONG_NGHIEP'.",
    };
  }
  const trimmed = raw.trim();
  if (
    trimmed !== 'HON_NHAN' &&
    trimmed !== 'HOP_TAC' &&
    trimmed !== 'CHA_ME_CON_CAI' &&
    trimmed !== 'BAN_BE_DONG_NGHIEP'
  ) {
    return {
      ok: false,
      message:
        "Invalid 'mode'. Allowed: 'HON_NHAN', 'HOP_TAC', 'CHA_ME_CON_CAI', 'BAN_BE_DONG_NGHIEP'.",
    };
  }
  return { ok: true, value: trimmed };
}

function parsePromptYearArg(
  args: Record<string, unknown> | undefined,
  key: string,
  fallback: number,
): { ok: true; value: number } | { ok: false; message: string } {
  const raw = args?.[key];
  if (raw === undefined || raw === null) {
    return { ok: true, value: fallback };
  }
  if (typeof raw === 'number') {
    if (Number.isInteger(raw) && raw >= 1900 && raw <= 2100) {
      return { ok: true, value: raw };
    }
    return {
      ok: false,
      message: `Invalid '${key}'. Must be a 4-digit integer year in [1900, 2100].`,
    };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { ok: true, value: fallback };
    }
    if (/^\d{4}$/.test(trimmed)) {
      const num = Number(trimmed);
      if (num >= 1900 && num <= 2100) {
        return { ok: true, value: num };
      }
    }
  }
  return {
    ok: false,
    message: `Invalid '${key}'. Must be a 4-digit integer year in [1900, 2100].`,
  };
}

const PROMPT_TIME_MODE_CANONICAL: Readonly<Record<string, string>> = {
  civil: 'civil',
  'true-solar': 'true-solar',
  exact_time: 'EXACT_TIME',
  clock_time: 'CLOCK_TIME',
  true_solar: 'TRUE_SOLAR',
  unknown: 'UNKNOWN',
  approximate: 'APPROXIMATE',
};

const PROMPT_AYANAMSA_CANONICAL: Readonly<Record<string, string>> = {
  lahiri: 'sidereal_lahiri',
  sidereal_lahiri: 'sidereal_lahiri',
  raman: 'sidereal_raman',
  sidereal_raman: 'sidereal_raman',
  krishnamurti: 'sidereal_krishnamurti',
  sidereal_krishnamurti: 'sidereal_krishnamurti',
  fagan_bradley: 'sidereal_fagan_bradley',
  sidereal_fagan_bradley: 'sidereal_fagan_bradley',
  true_citra: 'sidereal_true_citra',
  sidereal_true_citra: 'sidereal_true_citra',
};

function parsePromptGenderArg(
  args: Record<string, unknown> | undefined,
): { ok: true; value: 'male' | 'female' | undefined } | { ok: false; message: string } {
  const raw = args?.gender;
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: undefined };
  }
  if (typeof raw === 'string') {
    const norm = raw.trim().toLowerCase();
    if (norm === 'male' || norm === 'female') {
      return { ok: true, value: norm };
    }
  }
  return { ok: false, message: "Invalid 'gender'. Allowed: 'male', 'female'." };
}

function parsePromptTimeModeArg(
  args: Record<string, unknown> | undefined,
): { ok: true; value: string | undefined } | { ok: false; message: string } {
  const raw = args?.timeMode;
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: undefined };
  }
  if (typeof raw === 'string') {
    const canonical = PROMPT_TIME_MODE_CANONICAL[raw.trim().toLowerCase()];
    if (canonical) {
      return { ok: true, value: canonical };
    }
  }
  return {
    ok: false,
    message:
      "Invalid 'timeMode'. Allowed: 'civil', 'true-solar', 'EXACT_TIME', 'CLOCK_TIME', 'TRUE_SOLAR', 'UNKNOWN', 'APPROXIMATE'.",
  };
}

function parsePromptOutputFormatArg(
  args: Record<string, unknown> | undefined,
): { ok: true; value: 'json' | 'markdown' | 'both' | undefined } | { ok: false; message: string } {
  const raw = args?.outputFormat;
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: undefined };
  }
  if (typeof raw === 'string') {
    const norm = raw.trim().toLowerCase();
    if (norm === 'json' || norm === 'markdown' || norm === 'both') {
      return { ok: true, value: norm };
    }
  }
  return { ok: false, message: "Invalid 'outputFormat'. Allowed: 'json', 'markdown', 'both'." };
}

function parsePromptAyanamsaArg(
  args: Record<string, unknown> | undefined,
): { ok: true; value: string | undefined } | { ok: false; message: string } {
  const raw = args?.ayanamsa;
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: undefined };
  }
  if (typeof raw === 'string') {
    const canonical = PROMPT_AYANAMSA_CANONICAL[raw.trim().toLowerCase()];
    if (canonical) {
      return { ok: true, value: canonical };
    }
  }
  return {
    ok: false,
    message:
      "Invalid 'ayanamsa'. Allowed: 'lahiri', 'raman', 'krishnamurti', 'fagan_bradley', 'true_citra' (or 'sidereal_*').",
  };
}

const PROMPT_COMMON_COMPAT_KEYS: readonly string[] = ['date', 'time', 'targetYear'];
const PROMPT_EXTRA_ALIAS_KEYS: Readonly<Record<string, readonly string[]>> = {
  read_full_chart_vi: ['school', 'silo'],
  compare_relationship_hopban: ['school', 'silo'],
  annual_timing_review: ['school', 'silo'],
  western_vedic_timing: ['targetDate', 'timezoneOffsetMinutes'],
};

const PROMPT_DATE_ARG_KEYS = ['date', 'transitDate', 'targetDate', 'startDate', 'endDate', 'birthDate'] as const;

function parsePromptIsoDateArg(
  args: Record<string, unknown> | undefined,
  key: string,
): { ok: true; value: string | undefined } | { ok: false; message: string } {
  const raw = args?.[key];
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: undefined };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (m) {
      const y = Number(m[1]);
      const mo = Number(m[2]);
      const d = Number(m[3]);
      if (y >= 1900 && y <= 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
        const dt = new Date(Date.UTC(y, mo - 1, d));
        if (dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) {
          return { ok: true, value: trimmed };
        }
      }
    }
  }
  return {
    ok: false,
    message: `Invalid '${key}'. Must be a valid calendar date YYYY-MM-DD in [1900, 2100].`,
  };
}

function parsePromptTimeArg(
  args: Record<string, unknown> | undefined,
): { ok: true; value: string | undefined } | { ok: false; message: string } {
  const raw = args?.time;
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: undefined };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^([01]?\d|2[0-3]):[0-5]\d$/.test(trimmed)) {
      return { ok: true, value: trimmed };
    }
  }
  return {
    ok: false,
    message: "Invalid 'time'. Must be a 24-hour time HH:MM (00:00–23:59).",
  };
}

function parsePromptTzOffsetArg(
  args: Record<string, unknown> | undefined,
): { ok: true; value: string | undefined } | { ok: false; message: string } {
  const raw = args?.timezoneOffsetMinutes;
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: undefined };
  }
  const num = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw.trim()) : Number.NaN;
  if (Number.isFinite(num) && num >= -720 && num <= 840) {
    return { ok: true, value: String(Math.trunc(num)) };
  }
  return {
    ok: false,
    message: "Invalid 'timezoneOffsetMinutes'. Must be a finite offset in [-720, 840].",
  };
}

const PROMPT_ACTIVITY_SLUG_RE = /^[a-z0-9-]{1,32}$/;
const PROMPT_LOCATION_SAFE_RE = /^[\p{L}\p{N}\s,.-]{1,64}$/u;

function parsePromptLocationArg(
  args: Record<string, unknown> | undefined,
  fallback = 'Hà Nội',
): { ok: true; value: string } | { ok: false; message: string } {
  const raw = args?.location;
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: fallback };
  }
  if (typeof raw !== 'string') {
    return {
      ok: false,
      message:
        "Invalid 'location'. Allowed: letters, digits, spaces, commas, periods, and hyphens (1–64 chars).",
    };
  }
  const normalized = raw.normalize('NFC');
  if (/[\u0000-\u001F\u007F-\u009F]/u.test(normalized)) {
    return {
      ok: false,
      message: "Invalid 'location'. Control characters are not allowed.",
    };
  }
  const cleaned = normalized.replace(/[`"'\\]/gu, '').trim();
  if (!cleaned || cleaned.length > 64 || !PROMPT_LOCATION_SAFE_RE.test(cleaned)) {
    return {
      ok: false,
      message:
        "Invalid 'location'. Allowed: letters, digits, spaces, commas, periods, and hyphens (1–64 chars).",
    };
  }
  return { ok: true, value: cleaned };
}

function parsePromptActivityArg(
  args: Record<string, unknown> | undefined,
  fallback = 'khai-truong',
): { ok: true; value: string } | { ok: false; message: string } {
  const raw = args?.activity;
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return { ok: true, value: fallback };
  }
  if (typeof raw !== 'string') {
    return {
      ok: false,
      message: "Invalid 'activity'. Must match /^[a-z0-9-]{1,32}$/ (e.g. 'khai-truong').",
    };
  }
  const trimmed = raw.trim();
  if (!PROMPT_ACTIVITY_SLUG_RE.test(trimmed)) {
    return {
      ok: false,
      message: "Invalid 'activity'. Must match /^[a-z0-9-]{1,32}$/ (e.g. 'khai-truong').",
    };
  }
  return { ok: true, value: trimmed };
}

export function getPromptMessages(
  name: string,
  args?: Record<string, unknown>,
): { ok: true; description: string; messages: McpPromptMessage[] } | { ok: false; message: string } {
  const def = MCP_PROMPTS.find((p) => p.name === name);
  if (!def) {
    const safeName = name.replace(/[\u0000-\u001F\u007F-\u009F<>`[\]]/gu, '').slice(0, 64) || '(empty)';
    return { ok: false, message: `Unknown MCP prompt: ${safeName}` };
  }

  const genderRes = parsePromptGenderArg(args);
  if (!genderRes.ok) return genderRes;
  const timeModeRes = parsePromptTimeModeArg(args);
  if (!timeModeRes.ok) return timeModeRes;
  const outputFormatRes = parsePromptOutputFormatArg(args);
  if (!outputFormatRes.ok) return outputFormatRes;
  const ayanamsaRes = parsePromptAyanamsaArg(args);
  if (!ayanamsaRes.ok) return ayanamsaRes;
  const timeRes = parsePromptTimeArg(args);
  if (!timeRes.ok) return timeRes;
  const tzOffsetRes = parsePromptTzOffsetArg(args);
  if (!tzOffsetRes.ok) return tzOffsetRes;
  const locationRes = parsePromptLocationArg(args, 'Hà Nội');
  if (!locationRes.ok) return locationRes;
  const activityRes = parsePromptActivityArg(args, 'khai-truong');
  if (!activityRes.ok) return activityRes;
  for (const dateKey of PROMPT_DATE_ARG_KEYS) {
    const dateRes = parsePromptIsoDateArg(args, dateKey);
    if (!dateRes.ok) return dateRes;
  }
  if (args) {
    const globalSiloRes = parsePromptSiloArg(args);
    if (!globalSiloRes.ok) return globalSiloRes;
    if (args.mode !== undefined) {
      const globalModeRes = parsePromptHopBanModeArg(args);
      if (!globalModeRes.ok) return globalModeRes;
    }
    for (const yearKey of ['targetYear', 'startYear', 'endYear'] as const) {
      if (args[yearKey] !== undefined) {
        const yRes = parsePromptYearArg(args, yearKey, currentUtc7Year());
        if (!yRes.ok) return yRes;
      }
    }
    const allowedKeys = new Set<string>([
      ...def.arguments.map((a) => a.name),
      ...PROMPT_COMMON_COMPAT_KEYS,
      ...(PROMPT_EXTRA_ALIAS_KEYS[name] ?? []),
    ]);
    for (const k of Object.keys(args)) {
      if (!allowedKeys.has(k)) {
        const safeKey = k.replace(/[\u0000-\u001F\u007F-\u009F<>`[\]]/gu, '').slice(0, 64) || '(empty)';
        return {
          ok: false,
          message: `Unknown argument '${safeKey}' for prompt '${name}'. Allowed: ${def.arguments.map((a) => a.name).join(', ')}.`,
        };
      }
    }
  }

  switch (name) {
    case 'read_full_chart_vi': {
      const siloRes = parsePromptSiloArg(args);
      if (!siloRes.ok) return siloRes;
      const activeSilo = siloRes.value;
      const date = safeArg(args, 'date', '<YYYY-MM-DD>');
      const time = safeArg(args, 'time', '<HH:MM>');
      const gender = genderRes.value ?? 'male';
      const location = locationRes.value;
      const timeMode = timeModeRes.value ?? 'civil';

      if (!activeSilo) {
        return {
          ok: true,
          description: def.description,
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: [
                  `Hãy luận giải đầy đủ lá số bằng tiếng Việt theo quy trình 0% bịa đặt cho đối tượng sinh ngày ${date}, giờ ${time}, giới tính ${gender}, nơi sinh ${location} (timeMode: ${timeMode}):`,
                  '1. Gọi `cast_ziwei_bazi_chart` để lấy khung lá số gọn và mã băm SHA-256.',
                  '2. Gọi 1 lượt gom lô `inspect_ziwei_detail` với `include: ["minor_stars", "dai_han", "phi_tinh", "bazi_cycles", "compare_schools"]` để lấy đủ phụ tinh, 10 Đại Hạn, Bắc Phái Phi Tinh và Bát Tự Đại Vận.',
                  '3. Gọi `get_grounded_reading` với `topics: ["all"]` (hoặc liệt kê 5 chủ đề `["ban-than", "nghe-nghiep", "tai-dien", "phu-the", "theo-nam"]`) để lấy nguyên văn nhận định có kiểm chứng và Bát Tự đối chiếu độc lập.',
                  '4. Nếu cần đối chứng nguyên văn nguồn cổ điển, đọc thêm qua `resources/read` với URI `vanmenh://excerpts/{id}` hoặc `vanmenh://rules/{id}` trả về từ bước 3.',
                  '5. Trình bày rõ ràng, tách biệt hệ phái, không bịa sao ngoài kết quả tool, và trích dẫn mã SHA-256 xác minh.',
                ].join('\n'),
              },
            },
          ],
        };
      }

      if (activeSilo === 'toan-thu') {
        return {
          ok: true,
          description: def.description,
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: [
                  `Hãy luận giải đầy đủ lá số bằng tiếng Việt theo hệ phái Tử Vi Đẩu Số Toàn Thư (activeSilo: "${activeSilo}", quy trình 0% bịa đặt) cho đối tượng sinh ngày ${date}, giờ ${time}, giới tính ${gender}, nơi sinh ${location} (timeMode: ${timeMode}):`,
                  `1. Gọi \`cast_ziwei_bazi_chart\` với \`activeSilo: "${activeSilo}"\` để lấy khung lá số Toàn Thư và mã băm SHA-256.`,
                  `2. Gọi 1 lượt gom lô \`inspect_ziwei_detail\` với \`activeSilo: "${activeSilo}"\` và \`include: ["minor_stars", "dai_han", "phi_tinh", "bazi_cycles", "compare_schools"]\` để lấy đủ phụ tinh, 10 Đại Hạn, Tứ Hóa và Bát Tự Đại Vận.`,
                  `3. Gọi \`get_grounded_reading\` với \`activeSilo: "${activeSilo}"\` và \`topics: ["all"]\` để lấy luận giải Toàn Thư (cách cục Quyển 1, độ sáng Miếu/Vượng/Đắc/Bất đắc địa/Hãm, Tứ Hóa, Tuần–Triệt) cùng Bát Tự đối chiếu độc lập.`,
                  '4. Đọc thêm quy tắc chuẩn hệ qua `resources/read` với URI `vanmenh://rules/TT-*` (như `TT-Q1-CACH-CUC`, `TT-TU-HOA`, `TT-HAN-VAN`), `vanmenh://rules/DTS-*` và các URI trả về từ bước 3.',
                  '5. Trình bày rõ ràng, giữ ranh giới tuyệt đối của hệ Toàn Thư, không bịa sao ngoài kết quả tool, và trích dẫn mã SHA-256 xác minh.',
                ].join('\n'),
              },
            },
          ],
        };
      }

      if (activeSilo === 'bac-phai-phi-tinh') {
        return {
          ok: true,
          description: def.description,
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: [
                  `Hãy luận giải đầy đủ lá số bằng tiếng Việt theo hệ phái Bắc Phái Phi Tinh Tứ Hóa (activeSilo: "${activeSilo}", quy trình 0% bịa đặt) cho đối tượng sinh ngày ${date}, giờ ${time}, giới tính ${gender}, nơi sinh ${location} (timeMode: ${timeMode}):`,
                  `1. Gọi \`cast_ziwei_bazi_chart\` với \`activeSilo: "${activeSilo}"\` để lấy khung 18 tinh hệ cốt lõi (14 chính tinh + Tả Phù, Hữu Bật, Văn Xương, Văn Khúc) và mã băm SHA-256.`,
                  `2. Gọi 1 lượt gom lô \`inspect_ziwei_detail\` với \`activeSilo: "${activeSilo}"\` và \`include: ["dai_han", "phi_tinh", "bazi_cycles", "compare_schools"]\` để lấy Lai Nhân Cung, \`laiNhanCung.theDung\`, Tự Hóa Ly Tâm/Hướng Tâm và \`luuNienSihua\`.`,
                  `3. Gọi \`get_grounded_reading\` với \`activeSilo: "${activeSilo}"\` và \`topics: ["all"]\` để lấy luận giải Bắc Phái Phi Tinh (Lai Nhân Cung, Phi Cung Tứ Hóa, Lộc Kỵ giao hội, Đại Vận/Lưu Niên Phi Hóa) cùng Bát Tự đối chiếu độc lập.`,
                  '4. Đọc thêm quy tắc chuẩn hệ qua `resources/read` với URI `vanmenh://rules/BP-*` / `vanmenh://rules/BP-PHI-*` (như `BP-PHI-LNC`, `BP-PHI-TU-HOA`, `BP-PHI-NHAP-CUNG`, `BP-PHI-LOC-KY`), `vanmenh://rules/DTS-*` và các URI trả về từ bước 3.',
                  '5. Trình bày thuần Bắc Phái 18 sao (không đưa độ sáng hay khái niệm ngoài hệ), không bịa sao ngoài kết quả tool, và trích dẫn mã SHA-256 xác minh.',
                ].join('\n'),
              },
            },
          ],
        };
      }

      return {
        ok: true,
        description: def.description,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Hãy luận giải đầy đủ lá số bằng tiếng Việt theo hệ phái Nam Phái (activeSilo: "${activeSilo}", quy trình 0% bịa đặt) cho đối tượng sinh ngày ${date}, giờ ${time}, giới tính ${gender}, nơi sinh ${location} (timeMode: ${timeMode}):`,
                `1. Gọi \`cast_ziwei_bazi_chart\` với \`activeSilo: "${activeSilo}"\` để lấy khung lá số gọn và mã băm SHA-256.`,
                `2. Gọi 1 lượt gom lô \`inspect_ziwei_detail\` với \`activeSilo: "${activeSilo}"\` và \`include: ["minor_stars", "dai_han", "phi_tinh", "bazi_cycles", "compare_schools"]\` để lấy đủ phụ tinh, 10 Đại Hạn, Tứ Hóa và Bát Tự Đại Vận.`,
                `3. Gọi \`get_grounded_reading\` với \`activeSilo: "${activeSilo}"\` và \`topics: ["all"]\` để lấy nguyên văn nhận định có kiểm chứng và Bát Tự đối chiếu độc lập.`,
                '4. Nếu cần đối chứng nguyên văn nguồn cổ điển, đọc thêm qua `resources/read` với URI `vanmenh://excerpts/{id}` hoặc `vanmenh://rules/{id}` (`TB*`, `EX-TB-*`, `DTS-*`) trả về từ bước 3.',
                '5. Trình bày rõ ràng, tách biệt hệ phái, không bịa sao ngoài kết quả tool, và trích dẫn mã SHA-256 xác minh.',
              ].join('\n'),
            },
          },
        ],
      };
    }

    case 'unknown_hour_triage': {
      const date = safeArg(args, 'date', '<YYYY-MM-DD>');
      const gender = genderRes.value ?? 'male';
      const location = locationRes.value;
      return {
        ok: true,
        description: def.description,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Người dùng chưa biết giờ sinh (ngày ${date}, giới tính ${gender}, nơi sinh ${location}). Thực hiện đúng quy trình an toàn:`,
                '1. Nếu địa danh lịch sử/mơ hồ, gọi `resolve_vietnam_location` trước; sau đó gọi `cast_ziwei_bazi_chart` KHÔNG truyền `time` (hoặc `hourCertaintyMode: "UNKNOWN"`) để lấy chế độ bảo toàn 3 trụ (`date_only`); tuyệt đối không tự đoán giờ 12:00 hay dựng 12 cung Tử Vi.',
                '2. Gọi `rectify_birth_hour` bước 1 (không kèm `rectToken`) để nhận câu hỏi phân tách có độ lợi thông tin cao nhất và chuỗi `rectToken`.',
                `3. Hỏi người dùng từng câu hỏi một và gửi lại \`rectify_birth_hour\` kèm ĐẦY ĐỦ thông tin ngày sinh ban đầu (\`date: "${date}"\`, \`gender: "${gender}"\`, \`location: "${location}"\`) cùng \`rectToken\` + \`answer: { questionId, optionId }\` cho đến khi \`status === "LOCKED"\` (nếu chưa đạt ngưỡng khóa, giữ nguyên chế độ 3 trụ và thông báo rõ).`,
                '4. Khi đã `status === "LOCKED"`, chọn một giờ đại diện nằm giữa khung `timeRangeLabel` của `lockedShichenBranch`, đồng thời đặt `hourCertaintyMode: "EXACT_TIME"` (hoặc bỏ `hourCertaintyMode: "UNKNOWN"`) để gọi `cast_ziwei_bazi_chart` hoặc `inspect_ziwei_detail`.',
              ].join('\n'),
            },
          },
        ],
      };
    }

    case 'compare_relationship_hopban': {
      const modeRes = parsePromptHopBanModeArg(args);
      if (!modeRes.ok) return modeRes;
      const siloRes = parsePromptSiloArg(args, 'nam-phai');
      if (!siloRes.ok) return siloRes;
      const targetYearRes = parsePromptYearArg(args, 'targetYear', currentUtc7Year());
      if (!targetYearRes.ok) return targetYearRes;
      const mode = modeRes.value;
      const activeSilo = siloRes.value;
      const targetYear = targetYearRes.value;
      return {
        ok: true,
        description: def.description,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Phân tích tương hợp Hợp Bàn chế độ ${mode} (hệ phái ${activeSilo}, năm trọng tâm ${targetYear}):`,
                '1. Thu thập đủ ngày, giờ sinh, giới tính và nơi sinh của cả 2 người (bắt buộc có giờ sinh để tính cung & Phi Hóa chéo).',
                `2. Gọi \`analyze_hop_ban_synastry\` với \`activeSilo: "${activeSilo}"\`, \`mode: "${mode}"\`, \`targetYear: ${targetYear}\`.`,
                '3. Trình bày điểm tương hợp, điểm thuận, điểm dễ ma sát, các đường Phi Hóa chéo nổi bật và trích dẫn SHA-256 xác minh.',
              ].join('\n'),
            },
          },
        ],
      };
    }

    case 'annual_timing_review': {
      const nowYear = currentUtc7Year();
      const startRes = parsePromptYearArg(args, 'startYear', nowYear);
      if (!startRes.ok) return startRes;
      const startYear = startRes.value;
      const endRes = parsePromptYearArg(args, 'endYear', Math.min(2100, startYear + 4));
      if (!endRes.ok) return endRes;
      const endYear = endRes.value;
      if (endYear < startYear) {
        return {
          ok: false,
          message: `Invalid 'endYear' (${endYear}): must be greater than or equal to 'startYear' (${startYear}).`,
        };
      }
      const siloRes = parsePromptSiloArg(args);
      if (!siloRes.ok) return siloRes;
      const activeSilo = siloRes.value;
      const date = safeArg(args, 'date', '<YYYY-MM-DD>');
      const time = safeArg(args, 'time', '<HH:MM>');

      if (!activeSilo) {
        return {
          ok: true,
          description: def.description,
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: [
                  `Rà soát vận hạn giai đoạn ${startYear}–${endYear} (tối đa 12 năm) cho lá số sinh ngày ${date}, giờ ${time}:`,
                  `1. Gọi \`sweep_years\` với \`startYear: ${startYear}\`, \`endYear: ${endYear}\` để quét Lưu Niên Tử Vi và Bát Tự từng năm.`,
                  '2. Gọi `inspect_ziwei_detail` với `include: ["dai_han", "bazi_cycles"]` để đặt từng năm vào đúng bối cảnh Đại Hạn & Đại Vận 10 năm.',
                  '3. Gọi `get_grounded_reading` với `topics: ["theo-nam"]` cho năm trọng tâm và đính kèm mã SHA-256.',
                  '4. Nếu cần đối chiếu thêm chu kỳ Tây Phương, có thể dùng cùng đầu vào `BirthInputV2` để gọi `compute_profections` (`targetYear`/`targetDate`) và `compute_transits` (`transitDate`).',
                ].join('\n'),
              },
            },
          ],
        };
      }

      if (activeSilo === 'toan-thu') {
        return {
          ok: true,
          description: def.description,
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: [
                  `Rà soát vận hạn giai đoạn ${startYear}–${endYear} (tối đa 12 năm) theo hệ phái Tử Vi Đẩu Số Toàn Thư (activeSilo: "${activeSilo}") cho lá số sinh ngày ${date}, giờ ${time}:`,
                  `1. Gọi \`sweep_years\` với \`activeSilo: "${activeSilo}"\`, \`startYear: ${startYear}\`, \`endYear: ${endYear}\` để quét Lưu Niên Toàn Thư và Bát Tự từng năm.`,
                  `2. Gọi \`inspect_ziwei_detail\` với \`activeSilo: "${activeSilo}"\` và \`include: ["dai_han", "bazi_cycles"]\` để đặt từng năm vào đúng bối cảnh Đại Hạn & Đại Vận 10 năm.`,
                  `3. Gọi \`get_grounded_reading\` với \`activeSilo: "${activeSilo}"\` và \`topics: ["theo-nam"]\` cho năm trọng tâm, đọc thêm quy tắc \`vanmenh://rules/TT-HAN-VAN\` / \`TT-HAN-VAN-*\` / \`DTS-HANH-VAN\` nếu cần và đính kèm mã SHA-256.`,
                  '4. Nếu cần đối chiếu thêm chu kỳ Tây Phương, có thể dùng cùng đầu vào `BirthInputV2` để gọi `compute_profections` (`targetYear`/`targetDate`) và `compute_transits` (`transitDate`).',
                ].join('\n'),
              },
            },
          ],
        };
      }

      if (activeSilo === 'bac-phai-phi-tinh') {
        return {
          ok: true,
          description: def.description,
          messages: [
            {
              role: 'user',
              content: {
                type: 'text',
                text: [
                  `Rà soát vận hạn giai đoạn ${startYear}–${endYear} (tối đa 12 năm) theo hệ phái Bắc Phái Phi Tinh Tứ Hóa (activeSilo: "${activeSilo}") cho lá số sinh ngày ${date}, giờ ${time}:`,
                  `1. Gọi \`sweep_years\` với \`activeSilo: "${activeSilo}"\`, \`startYear: ${startYear}\`, \`endYear: ${endYear}\` để quét Lưu Niên Phi Hóa (Lộc/Quyền/Khoa/Kỵ), Đại Vận và Bát Tự từng năm.`,
                  `2. Gọi \`inspect_ziwei_detail\` với \`activeSilo: "${activeSilo}"\` và \`include: ["dai_han", "phi_tinh", "bazi_cycles"]\` để phân tích Lai Nhân Cung, \`laiNhanCung.theDung\`, \`luuNienSihua\` và đường Phi Tứ Hóa Đại Vận – Lưu Niên.`,
                  `3. Gọi \`get_grounded_reading\` với \`activeSilo: "${activeSilo}"\` và \`topics: ["theo-nam"]\` cho năm trọng tâm, đọc thêm quy tắc \`vanmenh://rules/BP-PHI-DH-LOC\`, \`BP-PHI-DH-KY\`, \`BP-PHI-LN-LOC\`, \`BP-PHI-LN-KHOA\`, \`BP-PHI-LN-KY\`, \`DTS-HANH-VAN\` nếu cần và đính kèm mã SHA-256.`,
                  '4. Nếu cần đối chiếu thêm chu kỳ Tây Phương, có thể dùng cùng đầu vào `BirthInputV2` để gọi `compute_profections` (`targetYear`/`targetDate`) và `compute_transits` (`transitDate`).',
                ].join('\n'),
              },
            },
          ],
        };
      }

      return {
        ok: true,
        description: def.description,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Rà soát vận hạn giai đoạn ${startYear}–${endYear} (tối đa 12 năm) theo hệ phái Nam Phái (activeSilo: "${activeSilo}") cho lá số sinh ngày ${date}, giờ ${time}:`,
                `1. Gọi \`sweep_years\` với \`activeSilo: "${activeSilo}"\`, \`startYear: ${startYear}\`, \`endYear: ${endYear}\` để quét Lưu Niên Tử Vi và Bát Tự từng năm.`,
                `2. Gọi \`inspect_ziwei_detail\` với \`activeSilo: "${activeSilo}"\` và \`include: ["dai_han", "bazi_cycles"]\` để đặt từng năm vào đúng bối cảnh Đại Hạn & Đại Vận 10 năm.`,
                `3. Gọi \`get_grounded_reading\` với \`activeSilo: "${activeSilo}"\` và \`topics: ["theo-nam"]\` cho năm trọng tâm (tham khảo \`vanmenh://rules/TB12\`, \`vanmenh://rules/DTS-HANH-VAN\`) và đính kèm mã SHA-256.`,
                '4. Nếu cần đối chiếu thêm chu kỳ Tây Phương, có thể dùng cùng đầu vào `BirthInputV2` để gọi `compute_profections` (`targetYear`/`targetDate`) và `compute_transits` (`transitDate`).',
              ].join('\n'),
            },
          },
        ],
      };
    }

    case 'western_vedic_timing': {
      const nowYear = currentUtc7Year();
      const yearRes = parsePromptYearArg(args, 'targetYear', nowYear);
      if (!yearRes.ok) return yearRes;
      const date = safeArg(args, 'date', '<YYYY-MM-DD>');
      const time = safeArg(args, 'time', '<HH:MM>');
      const location = locationRes.value;
      const rawDateArg = safeArg(args, 'transitDate', '') || safeArg(args, 'targetDate', '');
      const ymdFromArg = /^(\d{4}-\d{2}-\d{2})/.exec(rawDateArg)?.[1] ?? '';
      const targetYear = ymdFromArg ? ymdFromArg.slice(0, 4) : String(yearRes.value);
      const targetDate = ymdFromArg || `${targetYear}-06-15`;
      const targetUtcIso = `${targetDate}T12:00:00Z`;
      const ayanamsa = ayanamsaRes.value ?? 'sidereal_lahiri';
      const tzOffsetArg = safeArg(args, 'timezoneOffsetMinutes', '');
      const tzInline = tzOffsetArg ? `, \`timezoneOffsetMinutes: ${tzOffsetArg}\`` : '';
      return {
        ok: true,
        description: def.description,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Phân tích vận hạn Tây Phương & Vedic (Jyotish) cho lá số sinh ngày ${date}, giờ ${time}, nơi sinh ${location} (mốc đánh giá thống nhất ${targetDate}):`,
                `1. Gọi \`cast_western_natal\` với cùng khối \`BirthInputV2\` (\`date: "${date}"\`, \`time: "${time}"\`, \`location: "${location}"\`${tzInline}; nếu nơi sinh ngoài Việt Nam, bắt buộc truyền rõ \`timezoneOffsetMinutes\` — hoặc \`utcIso\` — đúng múi giờ nơi sinh thay vì mặc định +07:00; có thể đặt \`includeAsteroids: false\` để tập trung 14 thiên thể lõi) để lấy bản đồ sao gốc, cung nhà và Hellenistic Lots.`,
                `2. Gọi \`compute_transits\` với cùng đầu vào gốc và \`transitDate: "${targetDate}"\` (mặc định \`compact: true\` lọc tối đa 35 góc chiếu chặt nhất; bật \`compact: false\` nếu cần toàn bộ danh sách).`,
                `3. Gọi \`compute_profections\` với cùng đầu vào gốc và \`targetDate: "${targetDate}"\` để xác định đúng tuổi hoàn thành, cung kích hoạt và Chủ Tinh Lưu Niên (Lord of the Year) tại mốc ${targetDate}.`,
                `4. Gọi \`cast_vedic_chart\` với cùng đầu vào gốc, \`ayanamsa: "${ayanamsa}"\` và \`targetUtcIso: "${targetUtcIso}"\` để đối chiếu Sidereal Lagna, 9 Grahas, Nakshatras và đại/tiểu vận Vimshottari Dasha đang hoạt động tại đúng mốc ${targetDate}.`,
                '5. Tổng hợp điểm hội tụ giữa Western Transits, Annual Profections và Vimshottari Dasha dựa hoàn toàn trên dữ liệu tool trả về, trích dẫn đầy đủ mã SHA-256 xác minh.',
              ].join('\n'),
            },
          },
        ],
      };
    }

    case 'trach_nhat_date_picker': {
      const startDateRaw = safeArg(args, 'startDate', '');
      const endDate = safeArg(args, 'endDate', '');
      if (startDateRaw && endDate && endDate < startDateRaw) {
        return {
          ok: false,
          message: `Invalid 'endDate' (${endDate}): must be on or after 'startDate' (${startDateRaw}).`,
        };
      }
      const startDate = startDateRaw || '<YYYY-MM-DD>';
      const activity = activityRes.value;
      const location = locationRes.value;
      const birthDate = safeArg(args, 'birthDate', '');
      const windowPhrase = endDate
        ? `trong khoảng ${startDate} đến ${endDate} (tối đa 93 ngày)`
        : `bắt đầu từ ${startDate} (khung mặc định; tối đa 93 ngày nếu người dùng chỉ định ngày kết thúc)`;
      const endDateArg = endDate ? `, \`endDate: "${endDate}"\`` : '';
      const birthNote = birthDate
        ? `kèm \`birth: { date: "${birthDate}", location: "${location}" }\` (nếu biết giờ sinh thì bổ sung \`time\`; nếu chưa biết giờ sinh thì bỏ \`time\` để hệ thống chỉ lọc xung Năm/Ngày an toàn mà không bịa Dụng Thần 3 trụ)`
        : 'và nếu người dùng cung cấp ngày sinh thì truyền thêm `birth` (bỏ `time` nếu chưa rõ giờ sinh để giữ chế độ lọc 3 trụ an toàn)';
      return {
        ok: true,
        description: def.description,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Chọn ngày tốt Trạch Nhật cho việc \`${activity}\` tại ${location} ${windowPhrase}:`,
                `1. Gọi \`resolve_vietnam_location\` với \`query: "${location}"\` để chuẩn hóa địa danh (63 ↔ 34 tỉnh/thành) và tọa độ WGS-84 trước khi tính lịch.`,
                `2. Gọi \`find_auspicious_dates\` với \`startDate: "${startDate}"\`${endDateArg}, \`activity: "${activity}"\`, \`location: "${location}"\` ${birthNote}. Mặc định trả gọn \`topDays\` + \`rangeSummary\` (chỉ bật \`includeAllDays: true\` khi người dùng yêu cầu bảng từng ngày).`,
                '3. Với các ngày đứng đầu, có thể gọi `convert_vietnam_calendar` để xác minh ngày Âm–Dương Việt Nam (cờ lệch `isLunarDivergentVnCn` UTC+7 vs UTC+8).',
                '4. Trình bày top ngày tốt kèm 12 Trực, 28 Tú, 6 Giờ Hoàng Đạo, kiêng kỵ (taboos) và mã SHA-256 xác minh.',
              ].join('\n'),
            },
          },
        ],
      };
    }

    default:
      return { ok: false, message: `Unknown MCP prompt: ${name}` };
  }
}
