import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import agentRoute from '../../api/agent.js';
import calendarConvertRoute from '../../api/calendar/convert.js';
import trachNhatRoute from '../../api/trach-nhat.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const REPO_ROOT = resolve(process.cwd());

const DEMO_BIRTH_INPUT = {
  name: 'Lê Quang Minh',
  gender: 'male',
  year: 1994,
  month: 5,
  day: 18,
  hour: 9,
  minute: 30,
  calendarMode: 'VN_HISTORICAL',
  leapMonthPolicy: 'keep',
  lateZiPolicy: 'next-day',
  birthLocation: 'Đà Nẵng',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai',
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME',
  twinPosition: 'SANG',
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

function makeTrachNhatReq(
  body?: unknown,
  options: { method?: string; headers?: Record<string, string> } = {},
): Request {
  const method = options.method ?? 'POST';
  return new Request('http://localhost/api/trach-nhat', {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers ?? {}),
    },
    body: body !== undefined && method !== 'GET' && method !== 'HEAD' ? JSON.stringify(body) : undefined,
  });
}

function assertApiSecurityHeaders(res: Response, label: string): void {
  expect(res.headers.get('cache-control')?.toLowerCase(), `${label} cache-control`).toContain('no-store');
  expect(res.headers.get('x-content-type-options')?.toLowerCase(), `${label} nosniff`).toBe('nosniff');
  expect(res.headers.get('x-frame-options')?.toUpperCase(), `${label} x-frame-options`).toBe('DENY');
  expect(res.headers.get('referrer-policy')?.toLowerCase(), `${label} referrer-policy`).toBe('no-referrer');
  expect(res.headers.get('x-robots-tag')?.toLowerCase(), `${label} x-robots-tag`).toContain('noindex');
}

describe('POST /api/trach-nhat & HEAD /api/agent (V2-M3b Server Contracts)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
    delete process.env.RATE_LIMIT_MAX;
    delete process.env.RATE_LIMIT_WINDOW_MS;
    delete process.env.AGENT_RATE_LIMIT_MAX;
  });

  it('scores personalized 14-day Trạch Nhật range deterministically with 12 Trực, 28 Tú, 6 Hoàng Đạo hours, personal clashes & zero internal ID leaks', async () => {
    const payload = {
      birthInput: DEMO_BIRTH_INPUT,
      startDate: '2026-06-01',
      endDate: '2026-06-14',
      activity: 'khai-truong',
    };

    const res1 = await trachNhatRoute.fetch(makeTrachNhatReq(payload));
    expect(res1.status).toBe(200);
    assertApiSecurityHeaders(res1, 'POST /api/trach-nhat valid');

    const rawText = await res1.text();
    expect(rawText.includes('VM-CT-')).toBe(false);
    expect(rawText.includes('VM-PT-')).toBe(false);

    const data = JSON.parse(rawText) as {
      sha256: string;
      basis: string;
      calendarMode: string;
      location: string;
      startDate: string;
      endDate: string;
      activity: string;
      personalized: boolean;
      totalDaysEvaluated: number;
      personalProfile?: {
        natalYearCanChi: string;
        natalDayCanChi: string;
        dungThanElementVi: string;
      };
      days: Array<{
        date: string;
        lunarDate: { year: number; month: number; day: number; labelVi: string };
        canChiDay: string;
        truc12: { index: number; nameVi: string };
        tu28: { index: number; nameVi: string; fullNameVi: string };
        hoangDaoDay: boolean;
        hoangDaoGodVi: string;
        hoangDaoHours: Array<{ branchVi: string; timeRange: string; isPersonalClash: boolean }>;
        score: number;
        tierVi: string;
        clashReasons: string[];
        auspiciousReasons: string[];
      }>;
      topDays: Array<{ date: string; score: number }>;
    };

    expect(data.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(data.basis).toBe('SOLAR_TERM_MONTH');
    expect(data.activity).toBe('khai-truong');
    expect(data.personalized).toBe(true);
    expect(data.totalDaysEvaluated).toBe(14);
    expect(data.days).toHaveLength(14);
    expect(data.topDays.length).toBeGreaterThanOrEqual(1);
    expect(data.topDays.length).toBeLessThanOrEqual(5);
    expect(data.personalProfile?.natalYearCanChi).toContain('Giáp Tuất');
    expect(data.personalProfile?.dungThanElementVi).toBe('Thổ');
    expect((data.personalProfile as { hyThanElementVi?: string } | undefined)?.hyThanElementVi).toBe('Hỏa');

    // Verify topDays sorted descending by score (tie-break ascending date)
    for (let i = 1; i < data.topDays.length; i++) {
      expect(data.topDays[i - 1]!.score).toBeGreaterThanOrEqual(data.topDays[i]!.score);
    }

    for (const day of data.days) {
      expect(day.truc12.nameVi.length).toBeGreaterThan(0);
      expect(day.tu28.fullNameVi.length).toBeGreaterThan(0);
      expect(typeof day.hoangDaoDay).toBe('boolean');
      expect(day.hoangDaoHours).toHaveLength(6);
      expect(Number.isInteger(day.score)).toBe(true);
      expect(day.score).toBeGreaterThanOrEqual(0);
      expect(day.score).toBeLessThanOrEqual(100);
      expect(Array.isArray(day.clashReasons)).toBe(true);
      expect(Array.isArray(day.auspiciousReasons)).toBe(true);
    }

    // 14 consecutive branches guarantee >= 1 personal year/day branch clash
    expect(data.days.some((d) => d.clashReasons.length > 0)).toBe(true);
    expect(data.days.some((d) => d.clashReasons.some((r) => /Thái Tuế|Nhật Chi|Thiên Khắc/i.test(r)))).toBe(true);

    // Golden check on 2026-06-01
    const june1 = data.days[0]!;
    expect(june1.date).toBe('2026-06-01');
    expect(june1.truc12.nameVi).toBe('Trừ');
    expect(june1.tu28.nameVi).toBe('Tâm');
    expect(june1.hoangDaoDay).toBe(true);
    expect(june1.hoangDaoGodVi).toBe('Thanh Long');

    // Repeat call produces bit-identical sha256
    const res2 = await trachNhatRoute.fetch(makeTrachNhatReq(payload));
    expect(res2.status).toBe(200);
    const data2 = (await res2.json()) as { sha256: string };
    expect(data2.sha256).toBe(data.sha256);
  });

  it('supports general (non-personalized) evaluation and verifies classical golden dates (1901-02-19, 2026-01-01)', async () => {
    const res1901 = await trachNhatRoute.fetch(
      makeTrachNhatReq({
        startDate: '1901-02-19',
        endDate: '1901-02-21',
        activity: 'tong-quat',
      }),
    );
    expect(res1901.status).toBe(200);
    const json1901 = (await res1901.json()) as {
      personalized: boolean;
      sha256: string;
      days: Array<{ date: string; truc12: { nameVi: string }; tu28: { nameVi: string }; hoangDaoHours: unknown[] }>;
    };
    expect(json1901.personalized).toBe(false);
    expect(json1901.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(json1901.days).toHaveLength(3);
    expect(json1901.days[0]!.truc12.nameVi).toBe('Mãn');
    expect(json1901.days[0]!.tu28.nameVi).toBe('Dực');
    expect(json1901.days[1]!.tu28.nameVi).toBe('Chẩn');
    expect(json1901.days[2]!.tu28.nameVi).toBe('Giác');

    const res2026 = await trachNhatRoute.fetch(
      makeTrachNhatReq({
        startDate: '2026-01-01',
        endDate: '2026-01-01',
        activity: 'giao-dich',
      }),
    );
    expect(res2026.status).toBe(200);
    const json2026 = (await res2026.json()) as {
      days: Array<{ truc12: { nameVi: string }; tu28: { nameVi: string }; hoangDaoDay: boolean; hoangDaoGodVi: string }>;
    };
    expect(json2026.days[0]!.truc12.nameVi).toBe('Bế');
    expect(json2026.days[0]!.tu28.nameVi).toBe('Tỉnh');
    expect(json2026.days[0]!.hoangDaoDay).toBe(false);
    expect(json2026.days[0]!.hoangDaoGodVi).toBe('Chu Tước');
  });

  it('enforces 405 + Allow: POST, 400 VALIDATION_ERROR bounds/control chars, 413 >32KB, and 429 + Retry-After', async () => {
    const getRes = await trachNhatRoute.fetch(makeTrachNhatReq(undefined, { method: 'GET' }));
    expect(getRes.status).toBe(405);
    expect(getRes.headers.get('allow')).toBe('POST');
    assertApiSecurityHeaders(getRes, 'GET /api/trach-nhat 405');

    const invalidCases: Array<[string, Record<string, unknown>]> = [
      [
        'reversed range',
        { birthInput: DEMO_BIRTH_INPUT, startDate: '2026-06-14', endDate: '2026-06-01', activity: 'khai-truong' },
      ],
      [
        'oversized >93 days',
        { birthInput: DEMO_BIRTH_INPUT, startDate: '2026-01-01', endDate: '2028-01-01', activity: 'khai-truong' },
      ],
      [
        'invalid Gregorian date',
        { startDate: '2026-02-31', endDate: '2026-03-01', activity: 'tong-quat' },
      ],
      [
        'control char in activity',
        { birthInput: DEMO_BIRTH_INPUT, startDate: '2026-06-01', endDate: '2026-06-07', activity: 'khai\u0000truong' },
      ],
      [
        'unknown activity',
        { startDate: '2026-06-01', endDate: '2026-06-07', activity: 'unknown-ritual' },
      ],
      [
        'control char in location',
        { startDate: '2026-06-01', endDate: '2026-06-02', location: 'Hà Nội\u0007' },
      ],
      [
        'invalid WGS-84 location',
        { startDate: '2026-06-01', endDate: '2026-06-02', location: { lat: 95, lon: 105 } },
      ],
    ];

    for (const [label, body] of invalidCases) {
      const res = await trachNhatRoute.fetch(makeTrachNhatReq(body));
      expect(res.status, label).toBe(400);
      assertApiSecurityHeaders(res, `400 ${label}`);
      const err = (await res.json()) as { error?: { code?: string } };
      expect(err.error?.code, label).toBe('VALIDATION_ERROR');
    }

    // 413 > 32 KB
    const bigRes = await trachNhatRoute.fetch(
      makeTrachNhatReq({
        birthInput: { ...DEMO_BIRTH_INPUT, name: 'X'.repeat(40_000) },
        startDate: '2026-06-01',
        endDate: '2026-06-07',
        activity: 'khai-truong',
      }),
    );
    expect(bigRes.status).toBe(413);
    assertApiSecurityHeaders(bigRes, '413 /api/trach-nhat');
    const bigJson = (await bigRes.json()) as { error?: { code?: string } };
    expect(bigJson.error?.code).toBe('PAYLOAD_TOO_LARGE');

    // 429 rate limit
    resetRateLimitStore();
    process.env.RATE_LIMIT_MAX = '2';
    const r1 = await trachNhatRoute.fetch(makeTrachNhatReq({ startDate: '2026-06-01', endDate: '2026-06-01' }));
    const r2 = await trachNhatRoute.fetch(makeTrachNhatReq({ startDate: '2026-06-01', endDate: '2026-06-01' }));
    const r3 = await trachNhatRoute.fetch(makeTrachNhatReq({ startDate: '2026-06-01', endDate: '2026-06-01' }));
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.headers.get('retry-after')).toBeTruthy();
    assertApiSecurityHeaders(r3, '429 /api/trach-nhat');
  });

  it('supports HEAD /api/agent returning 200 with headers & empty body, and syncs all discovery surfaces to v0.7.0', async () => {
    const headRes = await agentRoute.fetch(new Request('http://localhost/api/agent', { method: 'HEAD' }));
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get('access-control-allow-origin')).toBe('*');
    expect(headRes.headers.get('access-control-allow-methods')).toContain('HEAD');
    expect(headRes.headers.get('cache-control')).toContain('public');
    expect(await headRes.text()).toBe('');

    const delRes = await agentRoute.fetch(new Request('http://localhost/api/agent', { method: 'DELETE' }));
    expect(delRes.status).toBe(405);
    expect(delRes.headers.get('allow')).toContain('HEAD');

    const skillMd = readFileSync(resolve(REPO_ROOT, 'apps/web/public/skill.md'), 'utf8');
    expect(skillMd).toContain('npx -y sovana-mcp');
    expect(skillMd).toContain('find_auspicious_dates');
    expect(skillMd).toContain('/api/trach-nhat');
    expect(skillMd).toContain('CHA_ME_CON_CAI');
    expect(skillMd).not.toContain('published at `0.2.1`');
    expect(skillMd).not.toContain('phuUcDungThan');

    const llmsTxt = readFileSync(resolve(REPO_ROOT, 'apps/web/public/llms.txt'), 'utf8');
    expect(llmsTxt).toContain('npx -y sovana-mcp');
    expect(llmsTxt).toContain('find_auspicious_dates');
    expect(llmsTxt).toContain('/api/trach-nhat');
    expect(llmsTxt).toContain('CHA_ME_CON_CAI');
    expect(llmsTxt).not.toContain('phuUcDungThan');

    const agentsPage = readFileSync(
      resolve(REPO_ROOT, 'apps/web/src/components/AgentsGuidePage.tsx'),
      'utf8',
    );
    expect(agentsPage).toContain('Local Stdio (sovana-mcp)');
    expect(agentsPage).toContain('find_auspicious_dates');
    expect(agentsPage).toContain('/api/trach-nhat');
    expect(agentsPage).toContain('CHA_ME_CON_CAI');

    const serveSrc = readFileSync(resolve(REPO_ROOT, 'apps/web/scripts/serve-e2e.mjs'), 'utf8');
    expect(serveSrc).toContain("'/api/trach-nhat'");
    expect(serveSrc).toContain("'.xml': 'application/xml; charset=utf-8'");
    expect(serveSrc).toContain("'.webmanifest': 'application/manifest+json; charset=utf-8'");
  });

  it('rejects leading/trailing/pure control characters before trimming across birthInput, birth.location, and /api/calendar/convert', async () => {
    const controlCases: Array<[string, Record<string, unknown>]> = [
      [
        'birthInput.name trailing LF',
        { startDate: '2026-06-01', birthInput: { year: 1990, month: 5, day: 15, name: 'Ada\n' } },
      ],
      [
        'birthInput.fullName leading CR',
        { startDate: '2026-06-01', birthInput: { year: 1990, month: 5, day: 15, fullName: '\rAda' } },
      ],
      [
        'birthInput.birthLocation trailing LF',
        { startDate: '2026-06-01', birthInput: { year: 1990, month: 5, day: 15, birthLocation: 'Hà Nội\n' } },
      ],
      [
        'birthInput.birthLocation pure control chars',
        { startDate: '2026-06-01', birthInput: { year: 1990, month: 5, day: 15, birthLocation: '\r\n\t' } },
      ],
      [
        'birth.location trailing LF',
        {
          startDate: '2026-06-01',
          birth: { year: 1968, month: 1, day: 29, hour: 23, minute: 30, gender: 'female', location: 'Sài Gòn\n' },
        },
      ],
      [
        'birthInput.currentLocation trailing TAB',
        { startDate: '2026-06-01', birthInput: { year: 1990, month: 5, day: 15, currentLocation: 'Hà Nội\t' } },
      ],
      [
        'birthInput.careerCategory trailing LF',
        { startDate: '2026-06-01', birthInput: { year: 1990, month: 5, day: 15, careerCategory: 'finance_business\n' } },
      ],
    ];

    for (const [label, body] of controlCases) {
      const res = await trachNhatRoute.fetch(makeTrachNhatReq(body));
      expect(res.status, label).toBe(400);
      assertApiSecurityHeaders(res, `400 ${label}`);
      const err = (await res.json()) as { error?: { code?: string } };
      expect(err.error?.code, label).toBe('VALIDATION_ERROR');
    }

    const calRes = await calendarConvertRoute.fetch(
      new Request('http://localhost/api/calendar/convert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'solar-to-lunar',
          year: 2026,
          month: 6,
          day: 1,
          location: 'Hà Nội\n',
        }),
      }),
    );
    expect(calRes.status).toBe(400);
    assertApiSecurityHeaders(calRes, '400 /api/calendar/convert trailing LF');
    const calErr = (await calRes.json()) as { error?: { code?: string } };
    expect(calErr.error?.code).toBe('VALIDATION_ERROR');
  });

  it('honors body.birth.location alias with bit-exact 1968 South Vietnam RVN UTC+8 parity against birthInput.birthLocation', async () => {
    // True-solar mode: 1968-01-29 23:30 Sài Gòn under RVN UTC+8 (~22:24 solar, Giờ Hợi -> Mậu Tuất)
    const resAlias = await trachNhatRoute.fetch(
      makeTrachNhatReq({
        startDate: '2026-06-01',
        birth: {
          year: 1968,
          month: 1,
          day: 29,
          hour: 23,
          minute: 30,
          gender: 'female',
          location: 'Sài Gòn',
          timeMode: 'true-solar',
        },
      }),
    );
    expect(resAlias.status).toBe(200);
    assertApiSecurityHeaders(resAlias, '200 birth.location Saigon 1968 true-solar');
    const dataAlias = (await resAlias.json()) as {
      sha256: string;
      location: string;
      personalProfile?: { natalDayCanChi: string };
    };

    const resCanonical = await trachNhatRoute.fetch(
      makeTrachNhatReq({
        startDate: '2026-06-01',
        birthInput: {
          year: 1968,
          month: 1,
          day: 29,
          hour: 23,
          minute: 30,
          gender: 'female',
          birthLocation: 'Sài Gòn',
          timeMode: 'true-solar',
        },
      }),
    );
    expect(resCanonical.status).toBe(200);
    const dataCanonical = (await resCanonical.json()) as {
      sha256: string;
      location: string;
      personalProfile?: { natalDayCanChi: string };
    };

    expect(dataAlias.location).toBe(dataCanonical.location);
    expect(dataAlias.personalProfile?.natalDayCanChi).toBe('Mậu Tuất');
    expect(dataCanonical.personalProfile?.natalDayCanChi).toBe('Mậu Tuất');
    expect(dataAlias.sha256).toBe(dataCanonical.sha256);

    // Default civil mode (+ lateZiPolicy='next-day'): 23:30 advances to Kỷ Hợi identically via alias & canonical
    resetRateLimitStore();
    const resCivilAlias = await trachNhatRoute.fetch(
      makeTrachNhatReq({
        startDate: '2026-06-01',
        birth: {
          year: 1968,
          month: 1,
          day: 29,
          hour: 23,
          minute: 30,
          gender: 'female',
          location: 'Sài Gòn',
        },
      }),
    );
    const resCivilCanonical = await trachNhatRoute.fetch(
      makeTrachNhatReq({
        startDate: '2026-06-01',
        birthInput: {
          year: 1968,
          month: 1,
          day: 29,
          hour: 23,
          minute: 30,
          gender: 'female',
          birthLocation: 'Sài Gòn',
        },
      }),
    );
    expect(resCivilAlias.status).toBe(200);
    expect(resCivilCanonical.status).toBe(200);
    const dataCivilAlias = (await resCivilAlias.json()) as { sha256: string; personalProfile?: { natalDayCanChi: string } };
    const dataCivilCanonical = (await resCivilCanonical.json()) as { sha256: string; personalProfile?: { natalDayCanChi: string } };
    expect(dataCivilAlias.personalProfile?.natalDayCanChi).toBe('Kỷ Hợi');
    expect(dataCivilCanonical.personalProfile?.natalDayCanChi).toBe('Kỷ Hợi');
    expect(dataCivilAlias.sha256).toBe(dataCivilCanonical.sha256);
  });
});
