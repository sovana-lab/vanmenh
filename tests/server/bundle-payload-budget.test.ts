import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { READING_DOCUMENT_SCHEMA_VERSION } from '../../shared/contracts/readingDocument.js';
import { GROUNDED_READING_TOPICS } from '../../shared/contracts/groundedReadingTypes.js';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const REPO_ROOT = path.resolve(__dirname, '../..');
const API_DIR = path.join(REPO_ROOT, 'api');

function countVercelApiRoutes(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '_lib') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...countVercelApiRoutes(full));
    } else if (/\.(?:ts|js|mjs)$/.test(entry.name) && !/\.d\.ts$/.test(entry.name)) {
      out.push(path.relative(API_DIR, full).replace(/\\/g, '/'));
    }
  }
  return out;
}

function makePayload(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Nguyễn Kiểm Thử Budget',
    gender: 'male',
    year: 1996,
    month: 4,
    day: 12,
    hour: 2,
    minute: 15,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: 'Hà Nội',
    currentLocation: 'Đà Nẵng',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    birthTimeMode: 'EXACT_TIME',
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
    ...overrides,
  };
}

describe('Task 5: /api/chart/bundle Payload Diet (<= 250 KB), ReadingDocumentV2 Attachment & <= 12 Vercel Functions', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('keeps total serverless route count under api/ strictly <= 12', () => {
    const routes = countVercelApiRoutes(API_DIR);
    expect(routes.length, `Routes: ${routes.join(', ')}`).toBeLessThanOrEqual(12);
  });

  it('keeps default /api/chart/bundle JSON strictly <= 250,000 UTF-8 bytes across 10 diverse real charts (incl. heavy Nam Phái, Toàn Thư, Bắc Phái, Unknown Hour)', async () => {
    const benchmarks = [
      {
        label: 'nam-phai-1990-hcm',
        body: makePayload({
          year: 1990,
          month: 7,
          day: 7,
          hour: 19,
          minute: 20,
          gender: 'male',
          birthLocation: 'TP. Hồ Chí Minh',
          activeSilo: 'nam-phai',
        }),
      },
      {
        label: 'nam-phai-1996-hn',
        body: makePayload({
          year: 1996,
          month: 5,
          day: 14,
          hour: 8,
          minute: 30,
          gender: 'male',
          birthLocation: 'Hà Nội',
          activeSilo: 'nam-phai',
        }),
      },
      {
        label: 'nam-phai-2006-tb',
        body: makePayload({
          year: 2006,
          month: 8,
          day: 31,
          hour: 1,
          minute: 45,
          gender: 'male',
          birthLocation: 'Thái Bình',
          activeSilo: 'nam-phai',
        }),
      },
      {
        label: 'nam-phai-1991-f-hcm',
        body: makePayload({
          year: 1991,
          month: 11,
          day: 22,
          hour: 14,
          minute: 15,
          gender: 'female',
          birthLocation: 'TP. Hồ Chí Minh',
          activeSilo: 'nam-phai',
        }),
      },
      { label: 'nam-phai-1996-apr', body: makePayload({ activeSilo: 'nam-phai' }) },
      {
        label: 'nam-phai-1985-f-dl',
        body: makePayload({
          year: 1985,
          month: 1,
          day: 27,
          hour: 20,
          minute: 15,
          gender: 'female',
          birthLocation: 'Đà Lạt',
          activeSilo: 'nam-phai',
        }),
      },
      {
        label: 'nam-phai-1978-m-dn',
        body: makePayload({
          year: 1978,
          month: 11,
          day: 5,
          hour: 6,
          minute: 30,
          gender: 'male',
          birthLocation: 'Đà Nẵng',
          activeSilo: 'nam-phai',
        }),
      },
      { label: 'toan-thu-1991', body: makePayload({ year: 1991, month: 1, day: 12, hour: 22, minute: 0, activeSilo: 'toan-thu' }) },
      { label: 'bac-phai-1988', body: makePayload({ year: 1988, month: 3, day: 22, hour: 22, minute: 0, activeSilo: 'bac-phai-phi-tinh' }) },
      {
        label: 'unknown-hour-2006',
        body: {
          birthInput: makePayload({
            year: 2006,
            month: 8,
            day: 31,
            birthTimeMode: 'UNKNOWN',
            hourCertaintyMode: 'UNKNOWN',
            hospitalVerifiedHour: false,
          }),
          rectStatus: 'INVARIANT_INTERSECTION',
          rectAnswers: [],
        },
      },
    ];

    for (const bm of benchmarks) {
      resetRateLimitStore();
      const res = await handleChartBundleRequest(
        new Request('http://localhost/api/chart/bundle', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(bm.body),
        }),
      );
      expect(res.status, bm.label).toBe(200);
      const rawText = await res.text();
      const bytes = Buffer.byteLength(rawText, 'utf8');
      const json = JSON.parse(rawText) as Record<string, any>;
      const breakdown = Object.entries(json)
        .map(([k, v]) => `${k}:${Buffer.byteLength(JSON.stringify(v), 'utf8')}`)
        .sort((a, b) => Number(b.split(':')[1]) - Number(a.split(':')[1]))
        .slice(0, 10)
        .join(', ');
      expect(bytes, `${bm.label} payload bytes=${bytes} [${breakdown}]`).toBeLessThanOrEqual(250_000);
      // activeSheet preserved intact
      expect(json.activeSheet, bm.label).toBeDefined();
      // Sibling sheets omitted by default
      expect(json.namPhaiSheet, `${bm.label} namPhaiSheet`).toBeUndefined();
      expect(json.toanThuSheet, `${bm.label} toanThuSheet`).toBeUndefined();
      expect(json.bacPhaiSheet, `${bm.label} bacPhaiSheet`).toBeUndefined();
      // X-Ray fields empty by default
      expect(json.domainSections, `${bm.label} domainSections`).toEqual([]);
      expect(json.allProvenanceChips, `${bm.label} allProvenanceChips`).toEqual([]);
      // ReadingDocumentV2 attached
      expect(json.readingDocument, `${bm.label} readingDocument`).toBeDefined();
      expect(json.readingDocument.schemaVersion, `${bm.label} schemaVersion`).toBe(READING_DOCUMENT_SCHEMA_VERSION);
      // Duplicate groundedReadings omitted on default browser wire payload
      expect(json.groundedReadings, `${bm.label} groundedReadings omitted by default`).toBeUndefined();
      // Essential UI surfaces preserved
      expect(json.bazi, bm.label).toBeDefined();
      expect(json.expertReport, bm.label).toBeDefined();
    }
  });

  it('restores each opt-in flag individually with zero cross-leakage (includeAltSilos, includeXray, includeDebugFacts)', async () => {
    // 1. includeAltSilos ONLY -> sibling sheets restored; X-Ray & groundedReadings remain omitted
    const altOnlyRes = await handleChartBundleRequest(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: makePayload({ activeSilo: 'bac-phai-phi-tinh' }),
          includeAltSilos: true,
        }),
      }),
    );
    expect(altOnlyRes.status).toBe(200);
    const altOnly = (await altOnlyRes.json()) as Record<string, any>;
    expect(altOnly.activeSheet).toBeDefined();
    expect(altOnly.namPhaiSheet).toBeDefined();
    expect(altOnly.toanThuSheet).toBeDefined();
    expect(altOnly.bacPhaiSheet).toBeDefined();
    expect(altOnly.domainSections).toEqual([]);
    expect(altOnly.allProvenanceChips).toEqual([]);
    expect(altOnly.groundedReadings).toBeUndefined();

    // 2. includeXray ONLY -> X-Ray arrays + slim groundedReadings restored; sibling sheets & raw packet.facts stay omitted
    resetRateLimitStore();
    const xrayRes = await handleChartBundleRequest(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: makePayload({ activeSilo: 'nam-phai' }),
          includeXray: true,
        }),
      }),
    );
    expect(xrayRes.status).toBe(200);
    const xrayJson = (await xrayRes.json()) as Record<string, any>;
    expect(xrayJson.namPhaiSheet).toBeUndefined();
    expect(xrayJson.toanThuSheet).toBeUndefined();
    expect(xrayJson.bacPhaiSheet).toBeUndefined();
    expect(xrayJson.domainSections).toHaveLength(7);
    expect(xrayJson.allProvenanceChips.length).toBeGreaterThan(0);
    expect(xrayJson.groundedReadings).toBeDefined();
    for (const topic of GROUNDED_READING_TOPICS) {
      expect(xrayJson.groundedReadings?.[topic]?.packet?.facts, `xray:${topic} facts`).toEqual([]);
    }

    // 3. includeDebugFacts ONLY -> full groundedReadings with raw packet.facts restored; sibling sheets & X-Ray stay omitted
    resetRateLimitStore();
    const debugOnlyRes = await handleChartBundleRequest(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: makePayload({ activeSilo: 'nam-phai' }),
          includeDebugFacts: true,
        }),
      }),
    );
    expect(debugOnlyRes.status).toBe(200);
    const debugOnly = (await debugOnlyRes.json()) as Record<string, any>;
    expect(debugOnly.namPhaiSheet).toBeUndefined();
    expect(debugOnly.toanThuSheet).toBeUndefined();
    expect(debugOnly.bacPhaiSheet).toBeUndefined();
    expect(debugOnly.domainSections).toEqual([]);
    expect(debugOnly.allProvenanceChips).toEqual([]);
    expect(debugOnly.readingDocument.schemaVersion).toBe(READING_DOCUMENT_SCHEMA_VERSION);
    expect(debugOnly.groundedReadings['ban-than'].packet.facts.length).toBeGreaterThan(0);
  });

  it('rejects non-boolean diet flags with HTTP 400 VALIDATION_ERROR naming the malformed flag', async () => {
    for (const [flagName, badValue] of [
      ['includeAltSilos', 'yes'],
      ['includeXray', 1],
      ['includeDebugFacts', {}],
    ] as const) {
      resetRateLimitStore();
      const res = await handleChartBundleRequest(
        new Request('http://localhost/api/chart/bundle', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ birthInput: makePayload(), [flagName]: badValue }),
        }),
      );
      expect(res.status, flagName).toBe(400);
      const errBody = (await res.json()) as { error?: { code?: string; message?: string } };
      expect(errBody.error?.code, flagName).toBe('VALIDATION_ERROR');
      expect(errBody.error?.message, flagName).toContain(flagName);
    }
  });
});
