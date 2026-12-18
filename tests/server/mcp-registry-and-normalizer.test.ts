import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  normalizeBirthInputV2,
  toWestNatalInput,
  type BirthInputV2,
} from '../../api/_lib/mcp/birthInputNormalizer.js';
import {
  MAX_RECT_TOKEN_BYTES,
  RECT_TOKEN_TTL_MS,
  computeBirthHash,
  signRectToken,
  verifyRectToken,
} from '../../api/_lib/mcp/rectToken.js';
import {
  MCP_ENDPOINT_URL,
  MCP_PROMPTS,
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_INFO,
  MCP_SUPPORTED_PROTOCOL_VERSIONS,
  REMOTE_MCP_TOOLS,
  REMOTE_MCP_TOOL_NAMES,
  RESOURCE_TEMPLATES,
  getPromptMessages,
} from '../../api/_lib/mcp/registry.js';

const EXPECTED_17_TOOLS = [
  'cast_ziwei_bazi_chart',
  'inspect_ziwei_detail',
  'get_grounded_reading',
  'rectify_birth_hour',
  'sweep_years',
  'ask_ziwei_master',
  'analyze_hop_ban_synastry',
  'cast_liuyao_iching',
  'cast_qimen_chart',
  'resolve_vietnam_location',
  'convert_vietnam_calendar',
  'find_auspicious_dates',
  'cast_western_natal',
  'compute_transits',
  'compute_synastry',
  'compute_profections',
  'cast_vedic_chart',
] as const;

describe('Task 1: TypeScript MCP Registry, BirthInputV2 Normalizer & Bounded HMAC rectToken', () => {
  describe('birthInputNormalizer', () => {
    it('normalizes flat BirthInputV2 and all 3 legacy aliases to identical canonical birth fields', () => {
      const flat: BirthInputV2 = {
        date: '1994-04-18',
        time: '01:45',
        gender: 'male',
        location: 'Hà Nội',
        timeMode: 'true-solar',
        activeSilo: 'toan-thu',
        targetYear: 2026,
      };
      const legacyDateTime = {
        date: '1994-04-18',
        time: '01:45',
        gender: 'male',
        birthLocation: 'Hà Nội',
        timeMode: 'true-solar',
        school: 'toan-thu',
        targetYear: 2026,
      };
      const legacyYmd = {
        year: 1994,
        month: 4,
        day: 18,
        hour: 1,
        minute: 45,
        gender: 'male',
        location: 'Hà Nội',
        timeMode: 'true-solar',
        silo: 'toan-thu',
        targetYear: 2026,
      };
      // 1994-04-18 01:45 UTC+7 === 1994-04-17T18:45:00Z
      const legacyIso = {
        birth: {
          utcIso: '1994-04-17T18:45:00Z',
          location: 'Hà Nội',
        },
        gender: 'male',
        timeMode: 'true-solar',
        activeSilo: 'toan-thu',
        targetYear: 2026,
      };

      const rFlat = normalizeBirthInputV2(flat);
      const rDt = normalizeBirthInputV2(legacyDateTime);
      const rYmd = normalizeBirthInputV2(legacyYmd);
      const rIso = normalizeBirthInputV2(legacyIso);

      expect(rFlat.ok).toBe(true);
      expect(rDt.ok).toBe(true);
      expect(rYmd.ok).toBe(true);
      expect(rIso.ok).toBe(true);
      if (!rFlat.ok || !rDt.ok || !rYmd.ok || !rIso.ok) return;

      for (const res of [rFlat.value, rDt.value, rYmd.value, rIso.value]) {
        expect(res.date).toBe('1994-04-18');
        expect(res.time).toBe('01:45');
        expect(res.hourKnown).toBe(true);
        expect(res.birthInput.year).toBe(1994);
        expect(res.birthInput.month).toBe(4);
        expect(res.birthInput.day).toBe(18);
        expect(res.birthInput.hour).toBe(1);
        expect(res.birthInput.minute).toBe(45);
        expect(res.birthInput.gender).toBe('male');
        expect(res.birthInput.birthLocation).toBe('Hà Nội');
        expect(res.birthInput.timeMode).toBe('true-solar');
        expect(res.birthInput.activeSilo).toBe('toan-thu');
        expect(res.birthInput.targetYear).toBe(2026);
        expect(res.birthInput.hourCertaintyMode).toBe('EXACT_TIME');
      }
    });

    it('sets hourCertaintyMode UNKNOWN when time is omitted and preserves timeMode true-solar', () => {
      const missingTime = normalizeBirthInputV2({
        date: '1995-01-15',
        gender: 'female',
        timeMode: 'true-solar',
      });
      expect(missingTime.ok).toBe(true);
      if (!missingTime.ok) return;
      expect(missingTime.value.hourKnown).toBe(false);
      expect(missingTime.value.time).toBeNull();
      expect(missingTime.value.birthInput.hourCertaintyMode).toBe('UNKNOWN');
      expect(missingTime.value.birthInput.timeMode).toBe('true-solar');

      const explicitUnknown = normalizeBirthInputV2({
        date: '1995-01-15',
        time: '12:00',
        hourCertaintyMode: 'UNKNOWN',
      });
      expect(explicitUnknown.ok).toBe(true);
      if (!explicitUnknown.ok) return;
      expect(explicitUnknown.value.hourKnown).toBe(false);
      expect(explicitUnknown.value.birthInput.hourCertaintyMode).toBe('UNKNOWN');
    });

    it('rejects malformed dates, invalid times, control chars, and out-of-bounds years', () => {
      const badCases: Record<string, unknown>[] = [
        { date: '2025-02-29', time: '10:00' },
        { date: '1850-05-10', time: '10:00' },
        { date: '1995-01-15', time: '25:99' },
        { date: '1995-01-15', time: '10:00', location: 'Hanoi\u0000evil' },
        { date: '1995-01-15', time: '10:00', timeMode: 'bogus' },
        { utcIso: '2025-02-30T08:00:00Z' },
        { birth: 'not-an-object', date: '1995-01-15' },
        { birth: [], date: '1995-01-15' },
        { date: 12345, year: 1995, month: 1, day: 15 },
      ];
      for (const payload of badCases) {
        const res = normalizeBirthInputV2(payload);
        expect(res.ok, `expected error for ${JSON.stringify(payload)}`).toBe(false);
      }
    });

    it('converts both flat BirthInputV2 and legacy birth.utcIso to WestNatalRequest', () => {
      const flatWest = toWestNatalInput({
        date: '1990-06-15',
        time: '14:30',
        latitude: 51.5074,
        longitude: -0.1278,
        timezoneOffsetMinutes: 0,
      });
      expect(flatWest.ok).toBe(true);
      if (flatWest.ok) {
        expect(flatWest.value.date).toBe('1990-06-15');
        expect(flatWest.value.time).toBe('14:30');
        expect(flatWest.value.latitudeDeg).toBeCloseTo(51.5074, 4);
        expect(flatWest.value.longitudeDeg).toBeCloseTo(-0.1278, 4);
      }

      const legacyWest = toWestNatalInput({
        birth: {
          utcIso: '1990-06-15T14:30:00Z',
          latitudeDeg: 51.5074,
          longitudeDeg: -0.1278,
        },
      });
      expect(legacyWest.ok).toBe(true);
      if (legacyWest.ok) {
        expect(legacyWest.value.date).toBe('1990-06-15');
        expect(legacyWest.value.time).toBe('14:30:00');
        expect(legacyWest.value.tzOffsetMinutes).toBe(0);
      }

      // Major #3: timezoneOffsetMinutes: null with utcIso must stay UTC (0), never shift +420
      const nullTzWest = toWestNatalInput({
        birth: {
          utcIso: '1990-06-15T14:30:00Z',
          latitudeDeg: 51.5074,
          longitudeDeg: -0.1278,
          timezoneOffsetMinutes: null,
        },
      });
      expect(nullTzWest.ok).toBe(true);
      if (nullTzWest.ok) {
        expect(nullTzWest.value.date).toBe('1990-06-15');
        expect(nullTzWest.value.time).toBe('14:30:00');
        expect(nullTzWest.value.tzOffsetMinutes).toBe(0);
      }

      // Minor: targetUtcIso without explicit UTC offset must be rejected
      const badTarget = toWestNatalInput({
        date: '1990-06-15',
        time: '14:30',
        latitude: 21.0285,
        longitude: 105.8542,
        targetUtcIso: '2026-06-15T12:00:00',
      });
      expect(badTarget.ok).toBe(false);

      // Major #4 + Minor: explicit lat/lon without location produces { lat, lon } locationQuery; partial coord fails
      const coordOnly = normalizeBirthInputV2({
        date: '1994-04-18',
        time: '09:30',
        latitude: 35.6762,
        longitude: 139.6503,
        timeMode: 'true-solar',
      });
      expect(coordOnly.ok).toBe(true);
      if (coordOnly.ok) {
        expect(coordOnly.value.locationQuery).toEqual({ lat: 35.6762, lon: 139.6503 });
      }
      // Major #3: explicit (latitude, longitude) is authoritative over conflicting location string
      const conflictCoord = normalizeBirthInputV2({
        date: '1994-04-18',
        time: '09:30',
        location: 'Hà Nội',
        latitude: 10.77,
        longitude: 106.7,
        timeMode: 'true-solar',
      });
      expect(conflictCoord.ok).toBe(true);
      if (conflictCoord.ok) {
        expect(conflictCoord.value.locationQuery).toEqual({ lat: 10.77, lon: 106.7 });
        expect(conflictCoord.value.birthInput.birthLocation).toBe('10.77,106.7');
      }

      // Pass 3 Major #2: non-Vietnam civil input without timezoneOffsetMinutes or utcIso is rejected
      const nonVnNoTz = toWestNatalInput({
        date: '1990-06-15',
        time: '08:30',
        latitude: 51.5074,
        longitude: -0.1278,
      });
      expect(nonVnNoTz.ok).toBe(false);
      if (!nonVnNoTz.ok) {
        expect(nonVnNoTz.message).toMatch(/timezoneOffsetMinutes|utcIso/i);
      }

      const partialCoord = normalizeBirthInputV2({
        date: '1994-04-18',
        time: '09:30',
        latitude: 35.6762,
      });
      expect(partialCoord.ok).toBe(false);

      // CodeRabbit #43 #1: nested birth.school takes precedence over top-level activeSilo
      const nestedSchoolWins = normalizeBirthInputV2({
        activeSilo: 'nam-phai',
        birth: {
          date: '1991-01-12',
          time: '22:00',
          school: 'toan-thu',
          location: 'Huế',
        },
      });
      expect(nestedSchoolWins.ok).toBe(true);
      if (nestedSchoolWins.ok) {
        expect(nestedSchoolWins.value.birthInput.activeSilo).toBe('toan-thu');
      }

      // CodeRabbit #43 #6: utcIso + explicit timezoneOffsetMinutes + named location must preserve UTC instant on Eastern path
      const easternIsoWithOffset = normalizeBirthInputV2({
        utcIso: '1991-01-12T15:00:00Z',
        timezoneOffsetMinutes: 0,
        location: 'Huế',
      });
      expect(easternIsoWithOffset.ok).toBe(true);
      if (easternIsoWithOffset.ok) {
        expect(easternIsoWithOffset.value.date).toBe('1991-01-12');
        expect(easternIsoWithOffset.value.time).toBe('22:00');
      }

      const cnIsoWithOffset = normalizeBirthInputV2({
        utcIso: '1991-01-12T15:00:00Z',
        calendarMode: 'CN_UTC8',
        timezoneOffsetMinutes: 0,
        location: 'Hà Nội',
      });
      expect(cnIsoWithOffset.ok).toBe(true);
      if (cnIsoWithOffset.ok) {
        expect(cnIsoWithOffset.value.date).toBe('1991-01-12');
        expect(cnIsoWithOffset.value.time).toBe('23:00');
      }

      // CodeRabbit #53 Major: toWestNatalInput must treat `timestamp` alias as ISO (tzOffsetMinutes=0, no +420 shift)
      const westTimestamp = toWestNatalInput({
        timestamp: '1990-06-15T14:30:00Z',
        location: 'Hà Nội',
      });
      expect(westTimestamp.ok).toBe(true);
      if (westTimestamp.ok) {
        expect(westTimestamp.value.date).toBe('1990-06-15');
        expect(westTimestamp.value.time).toBe('14:30:00');
        expect(westTimestamp.value.tzOffsetMinutes).toBe(0);
      }
    });
  });

  describe('rectToken (bounded HMAC-SHA256 Zero-PII token)', () => {
    const birthHash = computeBirthHash({
      year: 1995,
      month: 1,
      day: 15,
      gender: 'male',
      location: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
    });

    it('signs and verifies a compact <= 4 KB Zero-PII token with 30-minute TTL', () => {
      const now = 1_700_000_000_000;
      const signed = signRectToken(
        {
          birthHash,
          answers: [{ questionId: 'Q1', optionId: 'Q1_A' }],
          skippedQuestionIds: ['Q9'],
        },
        { nowMs: now },
      );

      expect(Buffer.byteLength(signed, 'utf8')).toBeLessThanOrEqual(MAX_RECT_TOKEN_BYTES);
      const decodedTokenText = Buffer.from(signed.split('.')[0]!, 'base64url').toString('utf8');
      expect(decodedTokenText).not.toContain('1995-01-15');
      expect(decodedTokenText).not.toContain('Hà Nội');

      const verified = verifyRectToken(signed, {
        nowMs: now + 60_000,
        expectedBirthHash: birthHash,
      });
      expect(verified.ok).toBe(true);
      if (!verified.ok) return;
      expect(verified.payload.birthHash).toBe(birthHash);
      expect(verified.payload.answers).toEqual([{ questionId: 'Q1', optionId: 'Q1_A' }]);
      expect(verified.payload.exp - verified.payload.iat).toBe(RECT_TOKEN_TTL_MS);
    });

    it('rejects tampered, expired, mismatched-birthHash, and oversized (> 4 KB) tokens', () => {
      const now = 1_700_000_000_000;
      const token = signRectToken({ birthHash, answers: [] }, { nowMs: now });

      // Tampered signature
      const [body, sig] = token.split('.');
      const tamperedSig = `${body}.${sig!.slice(0, -2)}AA`;
      expect(verifyRectToken(tamperedSig, { nowMs: now + 1000 }).ok).toBe(false);

      // Tampered payload
      const decoded = JSON.parse(Buffer.from(body!, 'base64url').toString('utf8')) as Record<string, unknown>;
      decoded.answers = [{ questionId: 'Q_INJECT', optionId: 'A' }];
      const tamperedPayload = `${Buffer.from(JSON.stringify(decoded)).toString('base64url')}.${sig}`;
      expect(verifyRectToken(tamperedPayload, { nowMs: now + 1000 }).ok).toBe(false);

      // Expired (> 30 min)
      const expired = verifyRectToken(token, { nowMs: now + RECT_TOKEN_TTL_MS + 1 });
      expect(expired.ok).toBe(false);
      if (!expired.ok) expect(expired.code).toBe('RECT_TOKEN_EXPIRED');

      // Birth hash mismatch
      const mismatch = verifyRectToken(token, {
        nowMs: now + 1000,
        expectedBirthHash: '0'.repeat(64),
      });
      expect(mismatch.ok).toBe(false);
      if (!mismatch.ok) expect(mismatch.code).toBe('RECT_TOKEN_BIRTH_MISMATCH');

      // Oversized (> 4 KB)
      const oversized = verifyRectToken(`${'a'.repeat(MAX_RECT_TOKEN_BYTES + 10)}.sig`, { nowMs: now });
      expect(oversized.ok).toBe(false);
      if (!oversized.ok) expect(oversized.code).toBe('RECT_TOKEN_TOO_LARGE');

      // Signing oversized payload throws/fails cleanly
      const hugeAnswers = Array.from({ length: 200 }, (_, i) => ({
        questionId: `QUESTION_VERY_LONG_ID_${i}`,
        optionId: `OPTION_VERY_LONG_ID_${i}`,
      }));
      expect(() => signRectToken({ birthHash, answers: hugeAnswers }, { nowMs: now })).toThrow(/4096|4 KB/i);
    });

    it('round-trips valid lifeEvents[].year while keeping top-level birth year blocked and birthHash keyed', () => {
      const now = 1_700_000_000_000;
      const token = signRectToken(
        {
          birthHash,
          answers: [{ questionId: 'Q1', optionId: 'Q1_A' }],
          lifeEvents: [{ year: 2020, category: 'CAREER_EXAM' }],
        },
        { nowMs: now },
      );
      const verified = verifyRectToken(token, { nowMs: now + 5000, expectedBirthHash: birthHash });
      expect(verified.ok).toBe(true);
      if (verified.ok) {
        expect(verified.payload.lifeEvents).toEqual([{ year: 2020, category: 'CAREER_EXAM' }]);
      }

      // Keyed HMAC birthHash differs when secret differs
      const hashAlt = computeBirthHash(
        {
          year: 1995,
          month: 1,
          day: 15,
          gender: 'male',
          location: 'Hà Nội',
          calendarMode: 'VN_HISTORICAL',
        },
        'different-secret-key',
      );
      expect(hashAlt).not.toBe(birthHash);
    });

    it('fails closed in production when RECT_TOKEN_SECRET and ENHANCE_TOKEN_SECRET are unset (CWE-321)', () => {
      const prevVercel = process.env.VERCEL;
      const prevRect = process.env.RECT_TOKEN_SECRET;
      const prevEnh = process.env.ENHANCE_TOKEN_SECRET;
      try {
        process.env.VERCEL = '1';
        delete process.env.RECT_TOKEN_SECRET;
        delete process.env.ENHANCE_TOKEN_SECRET;
        expect(() => signRectToken({ birthHash, answers: [] })).toThrow(/RECT_TOKEN_SECRET/);
      } finally {
        if (prevVercel === undefined) delete process.env.VERCEL;
        else process.env.VERCEL = prevVercel;
        if (prevRect === undefined) delete process.env.RECT_TOKEN_SECRET;
        else process.env.RECT_TOKEN_SECRET = prevRect;
        if (prevEnh === undefined) delete process.env.ENHANCE_TOKEN_SECRET;
        else process.env.ENHANCE_TOKEN_SECRET = prevEnh;
      }
    });
  });

  describe('registry.ts (Single Source of Truth)', () => {
    it('exports exact 17 canonical tools with annotations, inputSchema, outputSchema and zero WASM dependency', () => {
      expect(MCP_PROTOCOL_VERSION).toBe('2025-06-18');
      expect(MCP_SUPPORTED_PROTOCOL_VERSIONS).toEqual(['2025-06-18']);
      expect(MCP_ENDPOINT_URL).toBe('https://vanmenh-tuvi.vercel.app/api/mcp');
      expect(MCP_SERVER_INFO).toEqual({ name: 'sovana-vanmenh-mcp', version: '2.0.1' });

      expect(REMOTE_MCP_TOOLS).toHaveLength(17);
      expect(REMOTE_MCP_TOOLS.map((t) => t.name)).toEqual([...EXPECTED_17_TOOLS]);
      expect(REMOTE_MCP_TOOL_NAMES).toEqual([...EXPECTED_17_TOOLS]);
      expect(REMOTE_MCP_TOOL_NAMES).not.toContain('manage_dossier');

      for (const tool of REMOTE_MCP_TOOLS) {
        expect(tool.title.length).toBeGreaterThan(2);
        expect(tool.description.length).toBeGreaterThan(10);
        expect(typeof tool.annotations.readOnlyHint).toBe('boolean');
        expect(typeof tool.annotations.destructiveHint).toBe('boolean');
        expect(typeof tool.annotations.idempotentHint).toBe('boolean');
        expect(typeof tool.annotations.openWorldHint).toBe('boolean');
        expect(tool.annotations.readOnlyHint).toBe(true);
        expect(tool.annotations.destructiveHint).toBe(false);
        expect(tool.inputSchema).toMatchObject({ type: 'object' });
        const inputProps = (tool.inputSchema.properties ?? {}) as Record<string, { description?: unknown }>;
        for (const [propName, propDef] of Object.entries(inputProps)) {
          expect(typeof propDef.description, `${tool.name}.${propName} missing description`).toBe('string');
          expect(String(propDef.description).trim().length, `${tool.name}.${propName} empty description`).toBeGreaterThan(2);
        }
        expect(tool.outputSchema).toMatchObject({ type: 'object' });
        expect(Object.keys((tool.outputSchema.properties ?? {}) as Record<string, unknown>).length).toBeGreaterThan(0);
      }

      // Verify registry.ts never calls vanmenhWasm("mcp.remoteToolsJson")
      const src = readFileSync(resolve(process.cwd(), 'api/_lib/mcp/registry.ts'), 'utf8');
      expect(src).not.toContain('remoteToolsJson');
      expect(src).not.toContain('vanmenhWasm');
    });

    it('declares exact 2 static birth-free RESOURCE_TEMPLATES and 6 canonical MCP_PROMPTS', () => {
      expect(RESOURCE_TEMPLATES).toHaveLength(2);
      expect(RESOURCE_TEMPLATES.map((t) => t.uriTemplate)).toEqual([
        'vanmenh://excerpts/{id}',
        'vanmenh://rules/{id}',
      ]);
      for (const tpl of RESOURCE_TEMPLATES) {
        expect(tpl.mimeType).toBe('application/json');
      }

      expect(MCP_PROMPTS).toHaveLength(6);
      expect(MCP_PROMPTS.map((p) => p.name)).toEqual([
        'read_full_chart_vi',
        'unknown_hour_triage',
        'compare_relationship_hopban',
        'annual_timing_review',
        'western_vedic_timing',
        'trach_nhat_date_picker',
      ]);

      for (const p of MCP_PROMPTS) {
        const res = getPromptMessages(p.name, { date: '1994-04-18', time: '09:30', targetYear: '2026' });
        expect(res.ok).toBe(true);
        if (res.ok) {
          expect(res.messages.length).toBeGreaterThanOrEqual(1);
          expect(res.messages[0]!.content.text.length).toBeGreaterThan(20);
        }
      }
      expect(getPromptMessages('nonexistent_prompt').ok).toBe(false);

      // Major #1: cast_ziwei_bazi_chart schema allows date-only (no required time) and legacy aliases via anyOf
      const castTool = REMOTE_MCP_TOOLS.find((t) => t.name === 'cast_ziwei_bazi_chart')!;
      expect(castTool.inputSchema.required).toBeUndefined();
      expect(castTool.inputSchema.anyOf).toEqual([
        { required: ['date'] },
        { required: ['year', 'month', 'day'] },
        { required: ['createdAt'] },
        { required: ['utcIso'] },
        { required: ['timestamp'] },
        { required: ['birth'] },
      ]);

      // Minor: annual_timing_review never produces reversed range when startYear > 2030
      const futurePrompt = getPromptMessages('annual_timing_review', {
        date: '1994-04-18',
        time: '09:30',
        startYear: '2035',
      });
      expect(futurePrompt.ok).toBe(true);
      if (futurePrompt.ok) {
        expect(futurePrompt.messages[0]!.content.text).toContain('2035–2039');
      }
    });
  });
});
