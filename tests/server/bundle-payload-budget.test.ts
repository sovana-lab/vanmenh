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
    } else if (/\.ts$/.test(entry.name)) {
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

  it('keeps default /api/chart/bundle JSON strictly <= 250,000 UTF-8 bytes across 4 real benchmark charts (Nam Phái, Toàn Thư, Bắc Phái, Unknown Hour)', async () => {
    const benchmarks = [
      { label: 'nam-phai-1996', body: makePayload({ activeSilo: 'nam-phai' }) },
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
      // packet.facts stripped on wire copy by default
      for (const topic of GROUNDED_READING_TOPICS) {
        expect(json.groundedReadings?.[topic]?.packet?.facts, `${bm.label}:${topic} facts`).toEqual([]);
      }
      // Essential UI surfaces preserved
      expect(json.bazi, bm.label).toBeDefined();
      expect(json.expertReport, bm.label).toBeDefined();
    }
  });

  it('restores sibling sheets with includeAltSilos:true, X-Ray arrays with includeXray:true, and raw packet.facts with includeDebugFacts:true', async () => {
    const res = await handleChartBundleRequest(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: makePayload({ activeSilo: 'bac-phai-phi-tinh' }),
          includeAltSilos: true,
          includeXray: true,
          includeDebugFacts: true,
        }),
      }),
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as Record<string, any>;

    expect(json.activeSheet).toBeDefined();
    expect(json.namPhaiSheet).toBeDefined();
    expect(json.toanThuSheet).toBeDefined();
    expect(json.bacPhaiSheet).toBeDefined();
    expect(json.domainSections).toHaveLength(7);
    expect(json.allProvenanceChips.length).toBeGreaterThan(0);
    expect(json.readingDocument.schemaVersion).toBe(READING_DOCUMENT_SCHEMA_VERSION);
    expect(json.groundedReadings['ban-than'].packet.facts.length).toBeGreaterThan(0);
  });

  it('rejects non-boolean diet flags with HTTP 400 VALIDATION_ERROR', async () => {
    for (const bad of [
      { includeAltSilos: 'yes' },
      { includeXray: 1 },
      { includeDebugFacts: {} },
    ]) {
      const res = await handleChartBundleRequest(
        new Request('http://localhost/api/chart/bundle', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ birthInput: makePayload(), ...bad }),
        }),
      );
      expect(res.status).toBe(400);
    }
  });
});
