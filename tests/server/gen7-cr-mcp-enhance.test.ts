import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import expertRoute, { handleGroundedReadingBody } from '../../api/expert/[action].js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  computeChartSha256,
  computePacketHash,
  signEnhanceToken,
} from '../../api/_lib/enhanceToken.js';
import type { GeminiReadingClient } from '../../api/_lib/geminiReadingClient.js';
import {
  normalizeBirthInputV2,
  toWestNatalInput,
} from '../../api/_lib/mcp/birthInputNormalizer.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { getPromptMessages } from '../../api/_lib/mcp/registry.js';
import { renderMcpToolMarkdown } from '../../api/_lib/mcp/renderers.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { findForbiddenPiiKeys } from '../../api/_lib/readingEvidenceBuilder.js';
import type { ReadingEvidencePacket } from '../../shared/groundedReadingTypes.js';
import {
  READING_DRAFT_V2_SCHEMA_VERSION,
  type ReadingDraftV2Polarity,
} from '../../shared/contracts/readingDraftV2.js';

const ENHANCE_SECRET = 'test-gen7-cr24-lean-enhance-secret-256bit';

function makeBirthInput(overrides: Record<string, unknown> = {}) {
  return {
    id: 'pii-gen7-secret-id-777',
    fullName: 'Nguyễn Minh Kiểm Thử Gen7',
    gender: 'male' as const,
    year: 1990,
    month: 5,
    day: 5,
    hour: 0,
    minute: 15,
    calendarMode: 'VN_UTC7' as const,
    leapMonthPolicy: 'keep' as const,
    lateZiPolicy: 'next-day' as const,
    timeMode: 'civil' as const,
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    activeSilo: 'nam-phai' as const,
    targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME' as const,
    birthTimeWindow: 'SANG' as const,
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
    ...overrides,
  };
}

function makeBundleRequest(
  birthOverrides: Record<string, unknown> = {},
  extraBody: Record<string, unknown> = {},
): Request {
  return new Request('https://vanmenh-tuvi.vercel.app/api/chart/bundle', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh-tuvi.vercel.app',
    },
    body: JSON.stringify({
      ...extraBody,
      birthInput: makeBirthInput(birthOverrides),
    }),
  });
}

function makeMockCacheOptions() {
  const mockUpstashFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const cmds = JSON.parse(String(init?.body)) as unknown[][];
    if (cmds[0]?.[0] === 'GET') {
      return new Response(JSON.stringify([{ result: null }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (cmds[0]?.[0] === 'INCR') {
      return new Response(JSON.stringify([{ result: 1 }, { result: 1 }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify([{ result: 'OK' }]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  return {
    fetchImpl: mockUpstashFetch as unknown as typeof fetch,
  };
}

function makeValidMockGeminiClient(
  capturedPackets: ReadingEvidencePacket[],
): GeminiReadingClient {
  return {
    canGenerate: () => true,
    generateDraftV2: async (packet, catalog) => {
      capturedPackets.push(packet);
      const firstHandle = catalog.entries[0]?.handleId;
      const usedHandleIds = firstHandle ? [firstHandle] : [];
      const handleToken = firstHandle ? `[[${firstHandle}]]` : 'cấu trúc lá số';
      const declaredPolarity: ReadingDraftV2Polarity =
        packet.crossCheck?.verdict ?? 'thieu_can_cu';
      const draft = {
        schemaVersion: READING_DRAFT_V2_SCHEMA_VERSION,
        topic: packet.topic,
        narrativeParagraphVi: `Dữ liệu kiểm chứng ghi nhận cấu trúc ${handleToken} làm điểm tựa diễn giải cho chủ đề này theo đúng chứng cứ nền tảng.`,
        practicalImplicationVi: `Khi định hướng thực hành cần quan sát chuyển biến gắn với ${handleToken} một cách điềm tĩnh và cân bằng.`,
        declaredPolarity,
        usedHandleIds,
      };
      return {
        ok: true as const,
        rawText: JSON.stringify(draft),
        parsedJson: draft,
        modelId: 'mock-gen7-gemini-v2',
      };
    },
  } as unknown as GeminiReadingClient;
}

describe('Gen-7 Deliverable #1 (CR #13): Civil Birth Date for Date-Based Profections', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  beforeEach(() => {
    resetRateLimitStore();
  });

  it('yields identical targetAge (25 on 2026-08-30, 26 on 2026-08-31) and profection output for ISO+07:00, local date/time+420, and UTC Z+420', async () => {
    const isoWithOffset = {
      utcIso: '2000-08-31T00:30:00+07:00',
      latitude: 21.0285,
      longitude: 105.8542,
    };
    const localCivil = {
      date: '2000-08-31',
      time: '00:30',
      timezoneOffsetMinutes: 420,
      latitude: 21.0285,
      longitude: 105.8542,
    };
    const utcZWithOffset = {
      utcIso: '2000-08-30T17:30:00Z',
      timezoneOffsetMinutes: 420,
      latitude: 21.0285,
      longitude: 105.8542,
    };

    const aug30Iso = await executeMcpTool('compute_profections', {
      ...isoWithOffset,
      targetDate: '2026-08-30',
    });
    const aug30Local = await executeMcpTool('compute_profections', {
      ...localCivil,
      targetDate: '2026-08-30',
    });
    const aug30Utc = await executeMcpTool('compute_profections', {
      ...utcZWithOffset,
      targetDate: '2026-08-30',
    });

    expect(aug30Iso.ok, aug30Iso.ok ? '' : aug30Iso.message).toBe(true);
    expect(aug30Local.ok, aug30Local.ok ? '' : aug30Local.message).toBe(true);
    expect(aug30Utc.ok, aug30Utc.ok ? '' : aug30Utc.message).toBe(true);
    if (!aug30Iso.ok || !aug30Local.ok || !aug30Utc.ok) return;

    const sc30Iso = aug30Iso.structuredContent as Record<string, unknown>;
    const sc30Local = aug30Local.structuredContent as Record<string, unknown>;
    const sc30Utc = aug30Utc.structuredContent as Record<string, unknown>;
    expect((sc30Iso.annualProfection as Record<string, unknown> | undefined)?.age).toBe(25);
    expect(sc30Iso).toEqual(sc30Local);
    expect(sc30Iso).toEqual(sc30Utc);

    const aug31Iso = await executeMcpTool('compute_profections', {
      ...isoWithOffset,
      targetDate: '2026-08-31',
    });
    const aug31Local = await executeMcpTool('compute_profections', {
      ...localCivil,
      targetDate: '2026-08-31',
    });
    const aug31Utc = await executeMcpTool('compute_profections', {
      ...utcZWithOffset,
      targetDate: '2026-08-31',
    });

    expect(aug31Iso.ok, aug31Iso.ok ? '' : aug31Iso.message).toBe(true);
    expect(aug31Local.ok, aug31Local.ok ? '' : aug31Local.message).toBe(true);
    expect(aug31Utc.ok, aug31Utc.ok ? '' : aug31Utc.message).toBe(true);
    if (!aug31Iso.ok || !aug31Local.ok || !aug31Utc.ok) return;

    const sc31Iso = aug31Iso.structuredContent as Record<string, unknown>;
    const sc31Local = aug31Local.structuredContent as Record<string, unknown>;
    const sc31Utc = aug31Utc.structuredContent as Record<string, unknown>;
    expect((sc31Iso.annualProfection as Record<string, unknown> | undefined)?.age).toBe(26);
    expect(sc31Iso).toEqual(sc31Local);
    expect(sc31Iso).toEqual(sc31Utc);
    expect(sc31Iso.sha256).not.toBe(sc30Iso.sha256);
  });

  it('handles negative UTC offsets consistently across ISO offset and Z + timezoneOffsetMinutes', async () => {
    // 2000-08-30T22:30:00-05:00 === 2000-08-31T03:30:00Z (civil date is 2000-08-30 in UTC-5)
    const negIso = {
      utcIso: '2000-08-30T22:30:00-05:00',
      latitude: 40.7128,
      longitude: -74.006,
    };
    const negUtc = {
      utcIso: '2000-08-31T03:30:00Z',
      timezoneOffsetMinutes: -300,
      latitude: 40.7128,
      longitude: -74.006,
    };

    const beforeBdayIso = await executeMcpTool('compute_profections', {
      ...negIso,
      targetDate: '2026-08-29',
    });
    const beforeBdayUtc = await executeMcpTool('compute_profections', {
      ...negUtc,
      targetDate: '2026-08-29',
    });
    expect(beforeBdayIso.ok && beforeBdayUtc.ok).toBe(true);
    if (!beforeBdayIso.ok || !beforeBdayUtc.ok) return;
    const scBefore = beforeBdayIso.structuredContent as Record<string, unknown>;
    expect((scBefore.annualProfection as Record<string, unknown> | undefined)?.age).toBe(25);
    expect(scBefore).toEqual(beforeBdayUtc.structuredContent);

    const onBdayIso = await executeMcpTool('compute_profections', {
      ...negIso,
      targetDate: '2026-08-30',
    });
    const onBdayUtc = await executeMcpTool('compute_profections', {
      ...negUtc,
      targetDate: '2026-08-30',
    });
    expect(onBdayIso.ok && onBdayUtc.ok).toBe(true);
    if (!onBdayIso.ok || !onBdayUtc.ok) return;
    const scOn = onBdayIso.structuredContent as Record<string, unknown>;
    expect((scOn.annualProfection as Record<string, unknown> | undefined)?.age).toBe(26);
    expect(scOn).toEqual(onBdayUtc.structuredContent);
  });
});

describe('Gen-7 Deliverable #2 (CR #16): Isolate Selected Nested Temporal Fields', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  beforeEach(() => {
    resetRateLimitStore();
  });

  it('prefers nested natal/birth temporal fields over conflicting top-level utcIso while preserving non-temporal defaults and flat inputs', async () => {
    const cleanNatal = {
      natal: {
        date: '2000-08-31',
        time: '00:30',
        timezoneOffsetMinutes: 420,
      },
      location: 'Hà Nội',
      ayanamsa: 'sidereal_lahiri',
    };
    const shadowedNatal = {
      utcIso: '1975-01-01T00:00:00Z',
      timezoneOffsetMinutes: 0,
      ...cleanNatal,
    };

    const vedicClean = await executeMcpTool('cast_vedic_chart', cleanNatal);
    const vedicShadowed = await executeMcpTool('cast_vedic_chart', shadowedNatal);
    expect(vedicClean.ok, vedicClean.ok ? '' : vedicClean.message).toBe(true);
    expect(vedicShadowed.ok, vedicShadowed.ok ? '' : vedicShadowed.message).toBe(true);
    if (!vedicClean.ok || !vedicShadowed.ok) return;
    expect(vedicShadowed.structuredContent).toEqual(vedicClean.structuredContent);

    // Same isolation for nested `birth` in toWestNatalInput and normalizeBirthInputV2
    const westNorm = toWestNatalInput({
      utcIso: '1975-01-01T00:00:00Z',
      timezoneOffsetMinutes: 0,
      latitude: 21.0285,
      longitude: 105.8542,
      houseSystem: 'whole_sign',
      birth: {
        date: '2000-08-31',
        time: '00:30',
        timezoneOffsetMinutes: 420,
      },
    });
    expect(westNorm.ok, westNorm.ok ? '' : westNorm.message).toBe(true);
    if (!westNorm.ok) return;
    expect(westNorm.value.date).toBe('2000-08-31');
    expect(westNorm.value.utcIso).toBe('2000-08-30T17:30:00.000Z');
    expect(westNorm.value.latitudeDeg).toBeCloseTo(21.0285, 4);
    expect(westNorm.value.houseSystem).toBe('whole_sign');

    const westNatalNorm = toWestNatalInput({
      utcIso: '1975-01-01T00:00:00Z',
      timezoneOffsetMinutes: 0,
      latitude: 21.0285,
      longitude: 105.8542,
      houseSystem: 'whole_sign',
      natal: {
        date: '2000-08-31',
        time: '00:30',
        timezoneOffsetMinutes: 420,
      },
    });
    expect(westNatalNorm.ok, westNatalNorm.ok ? '' : westNatalNorm.message).toBe(true);
    if (!westNatalNorm.ok) return;
    expect(westNatalNorm.value.date).toBe('2000-08-31');
    expect(westNatalNorm.value.utcIso).toBe('2000-08-30T17:30:00.000Z');
    expect(westNatalNorm.value.latitudeDeg).toBeCloseTo(21.0285, 4);
    expect(westNatalNorm.value.houseSystem).toBe('whole_sign');

    const eastNorm = normalizeBirthInputV2({
      utcIso: '1975-01-01T00:00:00Z',
      gender: 'female',
      location: 'Đà Nẵng',
      birth: {
        date: '2000-08-31',
        time: '00:30',
      },
    });
    expect(eastNorm.ok, eastNorm.ok ? '' : eastNorm.message).toBe(true);
    if (!eastNorm.ok) return;
    expect(eastNorm.value.date).toBe('2000-08-31');
    expect(eastNorm.value.time).toBe('00:30');
    expect(eastNorm.value.birthInput.gender).toBe('female');
    expect(eastNorm.value.birthInput.birthLocation).toBe('Đà Nẵng');

    // Flat input still works untouched
    const flatWest = await executeMcpTool('cast_western_natal', {
      date: '2000-08-31',
      time: '00:30',
      timezoneOffsetMinutes: 420,
      latitude: 21.0285,
      longitude: 105.8542,
    });
    expect(flatWest.ok, flatWest.ok ? '' : flatWest.message).toBe(true);
  });

  it('isolates personA and personB temporal fields from conflicting top-level utcIso in compute_synastry', async () => {
    const cleanArgs = {
      personA: {
        date: '1990-06-15',
        time: '14:30',
        timezoneOffsetMinutes: 420,
        latitude: 21.0285,
        longitude: 105.8542,
      },
      personB: {
        date: '1992-11-20',
        time: '09:15',
        timezoneOffsetMinutes: 420,
        latitude: 10.7769,
        longitude: 106.7009,
      },
    };
    const shadowedArgs = {
      utcIso: '1970-01-01T00:00:00Z',
      timezoneOffsetMinutes: 0,
      ...cleanArgs,
    };

    const synClean = await executeMcpTool('compute_synastry', cleanArgs);
    const synShadowed = await executeMcpTool('compute_synastry', shadowedArgs);
    expect(synClean.ok, synClean.ok ? '' : synClean.message).toBe(true);
    expect(synShadowed.ok, synShadowed.ok ? '' : synShadowed.message).toBe(true);
    if (!synClean.ok || !synShadowed.ok) return;
    expect(synShadowed.structuredContent).toEqual(synClean.structuredContent);
  });
});

describe('Gen-7 Deliverable #3 (CR #14, #9, #20 & MCP Judge #3): Prompts & Renderers', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  beforeEach(() => {
    resetRateLimitStore();
  });

  it('CR #14: western_vedic_timing uses one unified targetDate across transits, profections, and cast_vedic_chart targetUtcIso, and notes timezoneOffsetMinutes for non-VN birthplaces', () => {
    const withDate = getPromptMessages('western_vedic_timing', {
      date: '1995-04-12',
      time: '08:30',
      location: 'Tokyo',
      transitDate: '2026-09-21',
      timezoneOffsetMinutes: '540',
    });
    expect(withDate.ok).toBe(true);
    if (!withDate.ok) return;
    const text = withDate.messages[0]!.content.text;

    expect(text).toContain('transitDate: "2026-09-21"');
    expect(text).toContain('targetDate: "2026-09-21"');
    expect(text).toContain('targetUtcIso: "2026-09-21T12:00:00Z"');
    expect(text).toContain('timezoneOffsetMinutes: 540');
    expect(text).toContain('timezoneOffsetMinutes');
    expect(text).toMatch(/ngoài Việt Nam/i);

    // When only targetYear is supplied, still derives ONE unified targetDate for all 3 tools
    const withYearOnly = getPromptMessages('western_vedic_timing', {
      date: '1995-04-12',
      time: '08:30',
      location: 'London',
      targetYear: '2027',
    });
    expect(withYearOnly.ok).toBe(true);
    if (!withYearOnly.ok) return;
    const yearText = withYearOnly.messages[0]!.content.text;
    expect(yearText).toContain('transitDate: "2027-06-15"');
    expect(yearText).toContain('targetDate: "2027-06-15"');
    expect(yearText).toContain('targetUtcIso: "2027-06-15T12:00:00Z"');
    expect(yearText).toContain('timezoneOffsetMinutes');
  });

  it('CR #20: trach_nhat_date_picker omits endDate when caller did not supply it and includes it when provided', () => {
    const withoutEnd = getPromptMessages('trach_nhat_date_picker', {
      startDate: '2026-05-01',
      activity: 'khai-truong',
      location: 'Hà Nội',
    });
    expect(withoutEnd.ok).toBe(true);
    if (!withoutEnd.ok) return;
    const textNoEnd = withoutEnd.messages[0]!.content.text;
    expect(textNoEnd).toContain('startDate: "2026-05-01"');
    expect(textNoEnd).not.toContain('endDate:');

    const withEnd = getPromptMessages('trach_nhat_date_picker', {
      startDate: '2026-05-01',
      endDate: '2026-05-20',
      activity: 'khai-truong',
      location: 'Hà Nội',
    });
    expect(withEnd.ok).toBe(true);
    if (!withEnd.ok) return;
    const textWithEnd = withEnd.messages[0]!.content.text;
    expect(textWithEnd).toContain('startDate: "2026-05-01"');
    expect(textWithEnd).toContain('endDate: "2026-05-20"');
  });

  it('CR #9: find_auspicious_dates Markdown renders personalProfile.noteVi in unknown-hour mode and omits it cleanly when absent', async () => {
    // Live tool call with date-only birth (unknown-hour mode -> DATE_ONLY_3_PILLARS + noteVi)
    const unknownHourRes = await executeMcpTool('find_auspicious_dates', {
      startDate: '2026-05-01',
      endDate: '2026-05-10',
      activity: 'khai-truong',
      location: 'Hà Nội',
      birth: {
        date: '1990-06-15',
        location: 'Hà Nội',
      },
    });
    expect(unknownHourRes.ok, unknownHourRes.ok ? '' : unknownHourRes.message).toBe(true);
    if (!unknownHourRes.ok) return;
    const pp = (unknownHourRes.structuredContent as { personalProfile?: { noteVi?: string } }).personalProfile;
    expect(typeof pp?.noteVi).toBe('string');
    expect(pp!.noteVi!.trim().length).toBeGreaterThan(0);
    expect(unknownHourRes.markdown).toContain('Personalization Note:');
    expect(unknownHourRes.markdown).toContain(pp!.noteVi!.trim());

    // Direct renderer check when noteVi is absent or empty
    const noNoteMd = renderMcpToolMarkdown('find_auspicious_dates', {
      rangeSummary: { startDate: '2026-05-01', endDate: '2026-05-07', scannedDays: 7 },
      activity: 'khai-truong',
      personalProfile: {
        basis: 'EXACT_4_PILLARS',
        dayMasterVi: 'Giáp Mộc',
        noteVi: '',
      },
      topDays: [],
      sha256: 'abc123',
    });
    expect(noNoteMd).not.toContain('Personalization Note:');
  });

  it('MCP Judge #3: compute_transits and compute_synastry Markdown accurately report displayed preview count vs total aspects', async () => {
    const transitsRes = await executeMcpTool('compute_transits', {
      date: '1990-06-15',
      time: '14:30',
      timezoneOffsetMinutes: 420,
      latitude: 21.0285,
      longitude: 105.8542,
      transitDate: '2026-06-15',
    });
    expect(transitsRes.ok, transitsRes.ok ? '' : transitsRes.message).toBe(true);
    if (!transitsRes.ok) return;

    const tSc = transitsRes.structuredContent as {
      natalToTransitAspects?: unknown[];
      totalAspectsCount?: number;
    };
    const tReturned = tSc.natalToTransitAspects?.length ?? 0;
    const tShown = Math.min(12, tReturned);
    const tTotal = tSc.totalAspectsCount ?? tReturned;
    if (tShown < tTotal) {
      expect(transitsRes.markdown).toContain(`showing ${tShown} of ${tTotal} total`);
    }

    const synastryRes = await executeMcpTool('compute_synastry', {
      personA: {
        date: '1990-06-15',
        time: '14:30',
        timezoneOffsetMinutes: 420,
        latitude: 21.0285,
        longitude: 105.8542,
      },
      personB: {
        date: '1992-11-20',
        time: '09:15',
        timezoneOffsetMinutes: 420,
        latitude: 10.7769,
        longitude: 106.7009,
      },
    });
    expect(synastryRes.ok, synastryRes.ok ? '' : synastryRes.message).toBe(true);
    if (!synastryRes.ok) return;

    const sSc = synastryRes.structuredContent as {
      interAspects?: unknown[];
      totalInterAspectsCount?: number;
    };
    const sReturned = sSc.interAspects?.length ?? 0;
    const sShown = Math.min(12, sReturned);
    const sTotal = sSc.totalInterAspectsCount ?? sReturned;
    if (sShown < sTotal) {
      expect(synastryRes.markdown).toContain(`showing ${sShown} of ${sTotal} total`);
    }

    // Deterministic synthetic check covering preview < returned < total
    const fakeAspects = Array.from({ length: 20 }, (_, i) => ({
      bodyA: 'Sun',
      aspect: 'trine',
      bodyB: `Body${i}`,
      orbDeg: 0.5 + i * 0.1,
    }));
    const transitSyntheticMd = renderMcpToolMarkdown('compute_transits', {
      transitUtcIso: '2026-06-15T12:00:00Z',
      transitBodies: [],
      natalToTransitAspects: fakeAspects,
      totalAspectsCount: 55,
      sha256: 'deadbeef',
    });
    expect(transitSyntheticMd).toContain('showing 12 of 55 total; 20 in structuredContent');

    const synastrySyntheticMd = renderMcpToolMarkdown('compute_synastry', {
      interAspects: fakeAspects,
      totalInterAspectsCount: 48,
      compositeMidpoints: [],
      sha256: 'deadbeef',
    });
    expect(synastrySyntheticMd).toContain('showing 12 of 48 total; 20 in structuredContent');
  });
});

describe('Gen-7 Deliverable #5 (CR #24): Lean Server-Side Enhance Packet Support', () => {
  const prevSecret = process.env.ENHANCE_TOKEN_SECRET;
  const prevUpstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const prevUpstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  beforeAll(async () => {
    await ensureServerDataReady();
  });

  beforeEach(() => {
    resetRateLimitStore();
    process.env.ENHANCE_TOKEN_SECRET = ENHANCE_SECRET;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetRateLimitStore();
    if (prevSecret === undefined) {
      delete process.env.ENHANCE_TOKEN_SECRET;
    } else {
      process.env.ENHANCE_TOKEN_SECRET = prevSecret;
    }
    if (prevUpstashUrl === undefined) {
      delete process.env.UPSTASH_REDIS_REST_URL;
    } else {
      process.env.UPSTASH_REDIS_REST_URL = prevUpstashUrl;
    }
    if (prevUpstashToken === undefined) {
      delete process.env.UPSTASH_REDIS_REST_TOKEN;
    } else {
      process.env.UPSTASH_REDIS_REST_TOKEN = prevUpstashToken;
    }
  });

  it('rebuilds the exact verified ReadingEvidencePacket server-side from birthInput + topic + enhanceToken when inline packet is omitted, keeping default /api/chart/bundle <= 250 KB and Zero-PII', async () => {
    // 1. Default lean production /api/chart/bundle (canEnhance=true, includeDebugFacts=false)
    const prodRes = await handleChartBundleRequest(makeBundleRequest(), {
      enableEnhanceToken: true,
      enhanceTokenSecret: ENHANCE_SECRET,
    });
    expect(prodRes.status).toBe(200);
    const prodRaw = await prodRes.text();
    expect(Buffer.byteLength(prodRaw, 'utf8')).toBeLessThanOrEqual(250_000);
    const prodBody = JSON.parse(prodRaw) as {
      aiEnhancementAvailable?: boolean;
      enhanceToken?: string;
      groundedReadings?: unknown;
    };
    expect(prodBody.aiEnhancementAvailable).toBe(true);
    expect(typeof prodBody.enhanceToken).toBe('string');
    expect(prodBody.groundedReadings).toBeUndefined();

    // Also fetch debug bundle once to compare packet hash parity
    resetRateLimitStore();
    const debugRes = await handleChartBundleRequest(
      makeBundleRequest({}, { includeDebugFacts: true }),
      {
        enableEnhanceToken: true,
        enhanceTokenSecret: ENHANCE_SECRET,
      },
    );
    expect(debugRes.status).toBe(200);
    const debugBody = (await debugRes.json()) as {
      groundedReadings: Record<string, { packet: ReadingEvidencePacket }>;
    };

    const enhanceToken = prodBody.enhanceToken!;
    const expectedBanThanPacket = debugBody.groundedReadings['ban-than']!.packet;
    const expectedHash = computePacketHash(expectedBanThanPacket);

    // 2. Call handleGroundedReadingBody WITHOUT inline packet — only topic + enhanceToken + birthInput
    const capturedPackets: ReadingEvidencePacket[] = [];
    const telemetryLines: string[] = [];
    const mockGemini = makeValidMockGeminiClient(capturedPackets);

    process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-gen7-upstash-token';

    const leanRes = await handleGroundedReadingBody(
      {
        topic: 'ban-than',
        enhanceToken,
        birthInput: makeBirthInput(),
      },
      {
        enhanceTokenSecret: ENHANCE_SECRET,
        geminiClient: mockGemini,
        cacheOptions: makeMockCacheOptions(),
        budgetOptions: { limit: 10 },
        allowLiveLlm: true,
        telemetrySink: (line) => telemetryLines.push(line),
      },
    );

    expect(leanRes.status).toBe(200);
    expect(leanRes.headers.get('X-Request-Id')).toBeTruthy();
    const leanJson = (await leanRes.json()) as {
      ok: boolean;
      topic: string;
      mode: string;
      verified: boolean;
      enhancement?: { narrativeParagraphVi?: string };
    };
    expect(leanJson.ok).toBe(true);
    expect(leanJson.topic).toBe('ban-than');
    expect(leanJson.mode).toBe('verified_model');
    expect(leanJson.verified).toBe(true);
    expect(leanJson.enhancement?.narrativeParagraphVi).toBeTruthy();

    // Verify rebuilt packet hash matches debug bundle packet byte-for-byte & is Zero-PII
    expect(capturedPackets).toHaveLength(1);
    const rebuiltPacket = capturedPackets[0]!;
    expect(computePacketHash(rebuiltPacket)).toBe(expectedHash);
    expect(findForbiddenPiiKeys(rebuiltPacket)).toEqual([]);
    expect(JSON.stringify(rebuiltPacket)).not.toContain('Nguyễn Minh Kiểm Thử Gen7');
    expect(JSON.stringify(rebuiltPacket)).not.toContain('pii-gen7-secret-id-777');

    // Verify telemetry is strictly Zero-PII
    expect(telemetryLines).toHaveLength(1);
    expect(findForbiddenPiiKeys(JSON.parse(telemetryLines[0]!))).toEqual([]);
    expect(telemetryLines[0]).not.toContain('Nguyễn Minh Kiểm Thử Gen7');
    expect(telemetryLines[0]).not.toContain('pii-gen7-secret-id-777');

    // 3. Stripping/changing PII-only fields (fullName/id) still yields the exact same Zero-PII packetHash
    const strippedRes = await handleGroundedReadingBody(
      {
        topic: 'nghe-nghiep',
        enhanceToken,
        birthInput: makeBirthInput({ id: 'anon', fullName: 'Ẩn danh' }),
      },
      {
        enhanceTokenSecret: ENHANCE_SECRET,
        geminiClient: makeValidMockGeminiClient(capturedPackets),
        cacheOptions: makeMockCacheOptions(),
        budgetOptions: { limit: 10 },
        allowLiveLlm: true,
      },
    );
    expect(strippedRes.status).toBe(200);
    expect(capturedPackets).toHaveLength(2);
    expect(computePacketHash(capturedPackets[1]!)).toBe(
      computePacketHash(debugBody.groundedReadings['nghe-nghiep']!.packet),
    );

    // 4. Full HTTP route POST /api/expert/reading-agent without inline packet works end-to-end
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    resetRateLimitStore();
    const httpRes = await expertRoute.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/expert/reading-agent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://vanmenh-tuvi.vercel.app',
        },
        body: JSON.stringify({
          topic: 'phu-the',
          enhanceToken,
          birthInput: makeBirthInput(),
        }),
      }),
    );
    expect(httpRes.status).toBe(200);
    expect(httpRes.headers.get('X-Request-Id')).toBeTruthy();
    const httpJson = (await httpRes.json()) as { ok: boolean; topic: string; mode: string };
    expect(httpJson.ok).toBe(true);
    expect(httpJson.topic).toBe('phu-the');
    expect(httpJson.mode).toBe('deterministic_fallback');
  });

  it('rejects tampered birthInput, mismatched topic, invalid/expired/missing token, and missing packet+birthInput while preserving inline packet backwards compatibility', async () => {
    // Mint a real token from /api/chart/bundle (with includeDebugFacts so we can test inline compat too)
    const bundleRes = await handleChartBundleRequest(
      makeBundleRequest({}, { includeDebugFacts: true }),
      {
        enableEnhanceToken: true,
        enhanceTokenSecret: ENHANCE_SECRET,
      },
    );
    expect(bundleRes.status).toBe(200);
    const bundleBody = (await bundleRes.json()) as {
      enhanceToken: string;
      groundedReadings: Record<string, { packet: ReadingEvidencePacket }>;
    };
    const validToken = bundleBody.enhanceToken;
    const validPacket = bundleBody.groundedReadings['ban-than']!.packet;

    // 1. Tampered birthInput (different birth hour) -> 403 FORBIDDEN (packet_hash_mismatch)
    const tamperedBirthRes = await handleGroundedReadingBody(
      {
        topic: 'ban-than',
        enhanceToken: validToken,
        birthInput: makeBirthInput({ hour: 14, minute: 30 }),
      },
      { enhanceTokenSecret: ENHANCE_SECRET },
    );
    expect(tamperedBirthRes.status).toBe(403);
    const tamperedBirthJson = (await tamperedBirthRes.json()) as {
      error?: { code?: string; message?: string };
    };
    expect(tamperedBirthJson.error?.code).toBe('FORBIDDEN');
    expect(tamperedBirthJson.error?.message).toContain('packet_hash_mismatch');

    // 2. Tampered birthInput (different targetYear for 'theo-nam') -> 403 FORBIDDEN
    const tamperedYearRes = await handleGroundedReadingBody(
      {
        topic: 'theo-nam',
        enhanceToken: validToken,
        birthInput: makeBirthInput({ targetYear: 2027 }),
      },
      { enhanceTokenSecret: ENHANCE_SECRET },
    );
    expect(tamperedYearRes.status).toBe(403);

    // 3. Token signed only for 'ban-than' used for 'nghe-nghiep' -> 403 FORBIDDEN (topic_mismatch)
    const singleTopicHash = computePacketHash(validPacket);
    const singleTopicToken = signEnhanceToken(
      {
        chartSha256: computeChartSha256({ 'ban-than': singleTopicHash }),
        topicHashes: { 'ban-than': singleTopicHash },
      },
      { secret: ENHANCE_SECRET },
    );
    const wrongTopicRes = await handleGroundedReadingBody(
      {
        topic: 'nghe-nghiep',
        enhanceToken: singleTopicToken,
        birthInput: makeBirthInput(),
      },
      { enhanceTokenSecret: ENHANCE_SECRET },
    );
    expect(wrongTopicRes.status).toBe(403);
    const wrongTopicJson = (await wrongTopicRes.json()) as { error?: { message?: string } };
    expect(wrongTopicJson.error?.message).toContain('topic_mismatch');

    // 4. Invalid signature -> 401 UNAUTHORIZED
    const badSigRes = await handleGroundedReadingBody(
      {
        topic: 'ban-than',
        enhanceToken: `${validToken.split('.')[0]}.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`,
        birthInput: makeBirthInput(),
      },
      { enhanceTokenSecret: ENHANCE_SECRET },
    );
    expect(badSigRes.status).toBe(401);

    // 5. Expired token -> 401 UNAUTHORIZED
    const expiredToken = signEnhanceToken(
      {
        chartSha256: computeChartSha256({ 'ban-than': singleTopicHash }),
        topicHashes: { 'ban-than': singleTopicHash },
        exp: Math.floor(Date.now() / 1000) - 60,
      },
      { secret: ENHANCE_SECRET },
    );
    const expiredRes = await handleGroundedReadingBody(
      {
        topic: 'ban-than',
        enhanceToken: expiredToken,
        birthInput: makeBirthInput(),
      },
      { enhanceTokenSecret: ENHANCE_SECRET },
    );
    expect(expiredRes.status).toBe(401);

    // 6. Missing enhanceToken string with birthInput -> 401 UNAUTHORIZED
    const missingTokenRes = await handleGroundedReadingBody(
      {
        topic: 'ban-than',
        enhanceToken: '',
        birthInput: makeBirthInput(),
      },
      { enhanceTokenSecret: ENHANCE_SECRET },
    );
    expect(missingTokenRes.status).toBe(401);

    // 7. Neither packet nor birthInput -> 400 VALIDATION_ERROR
    const missingBothRes = await handleGroundedReadingBody(
      {
        topic: 'ban-than',
        enhanceToken: validToken,
      },
      { enhanceTokenSecret: ENHANCE_SECRET },
    );
    expect(missingBothRes.status).toBe(400);

    // 8. Existing inline packet path remains 100% backwards-compatible
    process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-gen7-upstash-token';
    const capturedInline: ReadingEvidencePacket[] = [];
    const inlineOkRes = await handleGroundedReadingBody(
      {
        topic: 'ban-than',
        enhanceToken: validToken,
        packet: validPacket,
      },
      {
        enhanceTokenSecret: ENHANCE_SECRET,
        geminiClient: makeValidMockGeminiClient(capturedInline),
        cacheOptions: makeMockCacheOptions(),
        budgetOptions: { limit: 10 },
        allowLiveLlm: true,
      },
    );
    expect(inlineOkRes.status).toBe(200);
    const inlineOkJson = (await inlineOkRes.json()) as {
      ok: boolean;
      mode: string;
      verified: boolean;
    };
    expect(inlineOkJson.ok).toBe(true);
    expect(inlineOkJson.mode).toBe('verified_model');
    expect(inlineOkJson.verified).toBe(true);

    // Tampered inline packet -> still 403 FORBIDDEN
    const inlineTamperedRes = await handleGroundedReadingBody(
      {
        topic: 'ban-than',
        enhanceToken: validToken,
        packet: { ...validPacket, silo: 'toan-thu' },
      },
      { enhanceTokenSecret: ENHANCE_SECRET },
    );
    expect(inlineTamperedRes.status).toBe(403);
  });
});
