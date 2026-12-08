import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { computeJcsSha256 } from '../../api/_lib/westEngine.js';
import westHandler from '../../api/west/[action].js';

const REPO_ROOT = path.resolve(__dirname, '../..');
const CONTRACT_PATH = path.join(REPO_ROOT, 'specs', 'contracts', 'west-api-contract.v1.json');

function postWest(action: string, body: unknown, method = 'POST'): Request {
  return new Request(`http://127.0.0.1:4186/api/west/${action}`, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
  });
}

describe('Western Astrology API Contract v1 (/api/west/[action])', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it('keeps specs/contracts/west-api-contract.v1.json valid and Vercel Hobby function count <= 12', () => {
    const contract = JSON.parse(fs.readFileSync(CONTRACT_PATH, 'utf8')) as {
      contractVersion: string;
      polarFallbackThresholdLatDeg: number;
      endpoints: Record<string, unknown>;
    };
    expect(contract.contractVersion).toBe('west-v1');
    expect(contract.polarFallbackThresholdLatDeg).toBe(66.55);
    expect(Object.keys(contract.endpoints)).toEqual([
      'POST /api/west/natal',
      'POST /api/west/transits',
      'POST /api/west/synastry',
    ]);

    // Count non-_lib Vercel Serverless Functions under api/
    const apiRoot = path.join(REPO_ROOT, 'api');
    const fnFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          if (entry.name.startsWith('_')) continue;
          walk(path.join(dir, entry.name));
        } else if (entry.isFile() && entry.name.endsWith('.ts')) {
          fnFiles.push(path.relative(apiRoot, path.join(dir, entry.name)));
        }
      }
    };
    walk(apiRoot);
    expect(fnFiles.length).toBeLessThanOrEqual(12);
    expect(fnFiles.some((f) => f.replace(/\\/g, '/') === 'west/[action].ts')).toBe(true);
  });

  it('computes deterministic POST /api/west/natal with exact contract fields and RFC 8785 JCS SHA-256', async () => {
    const input = {
      name: 'Ada Lovelace',
      date: '1990-06-15',
      time: '14:30',
      tzOffsetMinutes: 0,
      latitudeDeg: 51.5074,
      longitudeDeg: -0.1278,
      houseSystem: 'placidus',
      zodiac: 'tropical',
      profectionYear: 2026,
    };

    const res1 = await westHandler.fetch(postWest('natal', input));
    expect(res1.status).toBe(200);
    expect(res1.headers.get('x-contract-version')).toBe('west-v1');
    expect(res1.headers.get('x-ephemeris-source')).toBe('STUB_PREVIEW');
    const data1 = (await res1.json()) as Record<string, unknown>;

    const res2 = await westHandler.fetch(postWest('natal', input));
    const data2 = (await res2.json()) as Record<string, unknown>;
    expect(data1).toEqual(data2);

    expect(data1.contractVersion).toBe('west-v1');
    expect(data1.engine).toBe('sovana-west-stub@0.1.0');
    expect(data1.ephemerisSource).toBe('STUB_PREVIEW');
    expect(typeof data1.julianDayUt).toBe('number');
    expect(typeof data1.julianDayTt).toBe('number');
    expect(typeof data1.deltaTSeconds).toBe('number');
    expect(typeof data1.gmstDeg).toBe('number');
    expect(typeof data1.lstDeg).toBe('number');
    expect(typeof data1.obliquityTrueDeg).toBe('number');
    expect(data1.zodiac).toBe('tropical');
    expect(data1.ayanamsaDeg).toBe(0);
    expect(data1.sect).toBe('day');

    const houses = data1.houses as {
      requestedSystem: string;
      effectiveSystem: string;
      houseFallbackApplied: boolean;
      fallbackReason: string | null;
      cuspsDeg: number[];
    };
    expect(houses.requestedSystem).toBe('placidus');
    expect(houses.effectiveSystem).toBe('placidus');
    expect(houses.houseFallbackApplied).toBe(false);
    expect(houses.fallbackReason).toBeNull();
    expect(houses.cuspsDeg).toHaveLength(12);

    const bodies = data1.bodies as Array<{ id: string; dignities: { essentialScore: number; tags: string[] } }>;
    expect(bodies.length).toBeGreaterThanOrEqual(10);
    expect(bodies.map((b) => b.id)).toContain('sun');
    expect(bodies.map((b) => b.id)).toContain('moon');
    expect(typeof bodies[0]!.dignities.essentialScore).toBe('number');

    const hellenistic = data1.hellenistic as {
      lots: unknown[];
      annualProfection: { age: number; profectedHouse: number; profectedSign: string; lordOfTheYear: string };
    };
    expect(hellenistic.lots.length).toBeGreaterThanOrEqual(2);
    expect(hellenistic.annualProfection.age).toBe(36);
    expect(hellenistic.annualProfection.profectedHouse).toBe(1);

    // Verify RFC 8785 JCS SHA-256 matches exact recomputation
    expect(typeof data1.sha256).toBe('string');
    expect(data1.sha256).toMatch(/^[0-9a-f]{64}$/);
    const withoutHash = { ...data1 };
    delete withoutHash.sha256;
    expect(data1.sha256).toBe(computeJcsSha256(withoutHash));

    // Verify dynamic updates when inputs change (sidereal, different time, different city)
    const siderealRes = await westHandler.fetch(postWest('natal', { ...input, zodiac: 'sidereal' }));
    const siderealData = (await siderealRes.json()) as { zodiac: string; ayanamsaDeg: number; sha256: string };
    expect(siderealData.zodiac).toBe('sidereal');
    expect(siderealData.ayanamsaDeg).toBeGreaterThan(23);
    expect(siderealData.sha256).not.toBe(data1.sha256);
  });

  it('triggers houseFallbackApplied=true automatically at polar latitudes |lat| >= 66.55', async () => {
    const northPolarRes = await westHandler.fetch(
      postWest('natal', {
        date: '1995-07-10',
        time: '12:00',
        tzOffsetMinutes: 120,
        latitudeDeg: 69.6492, // Tromsø
        longitudeDeg: 18.9553,
        houseSystem: 'placidus',
      }),
    );
    expect(northPolarRes.status).toBe(200);
    const northPolar = (await northPolarRes.json()) as {
      houses: {
        requestedSystem: string;
        effectiveSystem: string;
        houseFallbackApplied: boolean;
        fallbackReason: string | null;
      };
    };
    expect(northPolar.houses.requestedSystem).toBe('placidus');
    expect(northPolar.houses.effectiveSystem).toBe('whole_sign');
    expect(northPolar.houses.houseFallbackApplied).toBe(true);
    expect(northPolar.houses.fallbackReason).toBe('POLAR_LATITUDE_QUADRANT_UNDEFINED');

    const southBoundaryRes = await westHandler.fetch(
      postWest('natal', {
        date: '1995-07-10',
        time: '12:00',
        tzOffsetMinutes: 0,
        latitudeDeg: -66.55,
        longitudeDeg: 0,
        houseSystem: 'koch',
      }),
    );
    const southBoundary = (await southBoundaryRes.json()) as {
      houses: { houseFallbackApplied: boolean; effectiveSystem: string };
    };
    expect(southBoundary.houses.houseFallbackApplied).toBe(true);
    expect(southBoundary.houses.effectiveSystem).toBe('whole_sign');
  });

  it('computes POST /api/west/transits and POST /api/west/synastry with valid JCS hashes', async () => {
    const natalA = {
      name: 'Person A',
      date: '1992-03-21',
      time: '08:15',
      tzOffsetMinutes: -300,
      latitudeDeg: 40.7128,
      longitudeDeg: -74.006,
      houseSystem: 'placidus',
      zodiac: 'tropical',
    };
    const natalB = {
      name: 'Person B',
      date: '1994-11-05',
      time: '19:45',
      tzOffsetMinutes: 420,
      latitudeDeg: 21.0278,
      longitudeDeg: 105.8342,
      houseSystem: 'whole_sign',
      zodiac: 'tropical',
    };

    const transitRes = await westHandler.fetch(
      postWest('transits', {
        natal: natalA,
        transitUtcIso: '2026-12-08T12:00:00.000Z',
      }),
    );
    expect(transitRes.status).toBe(200);
    const transitData = (await transitRes.json()) as Record<string, unknown>;
    expect(transitData.transitUtcIso).toBe('2026-12-08T12:00:00.000Z');
    expect(Array.isArray(transitData.transitBodies)).toBe(true);
    expect(Array.isArray(transitData.natalToTransitAspects)).toBe(true);
    expect(transitData.sha256).toMatch(/^[0-9a-f]{64}$/);
    const transitCore = { ...transitData };
    delete transitCore.sha256;
    expect(transitData.sha256).toBe(computeJcsSha256(transitCore));

    const synRes = await westHandler.fetch(
      postWest('synastry', { personA: natalA, personB: natalB }),
    );
    expect(synRes.status).toBe(200);
    const synData = (await synRes.json()) as Record<string, unknown>;
    expect(synData.chartA).toBeTruthy();
    expect(synData.chartB).toBeTruthy();
    expect(Array.isArray(synData.interAspects)).toBe(true);
    expect(Array.isArray(synData.compositeMidpoints)).toBe(true);
    expect(synData.sha256).toMatch(/^[0-9a-f]{64}$/);
    const synCore = { ...synData };
    delete synCore.sha256;
    expect(synData.sha256).toBe(computeJcsSha256(synCore));
  });

  it('rejects invalid payloads (400), unknown actions (404), and GET requests (405)', async () => {
    const badAction = await westHandler.fetch(postWest('unknown-route', {}));
    expect(badAction.status).toBe(404);

    const badMethod = await westHandler.fetch(postWest('natal', {}, 'GET'));
    expect(badMethod.status).toBe(405);

    const badDate = await westHandler.fetch(
      postWest('natal', { date: '2026-02-30', time: '12:00', latitudeDeg: 10, longitudeDeg: 10 }),
    );
    expect(badDate.status).toBe(400);

    const badLat = await westHandler.fetch(
      postWest('natal', { date: '2000-01-01', time: '12:00', latitudeDeg: 95, longitudeDeg: 10 }),
    );
    expect(badLat.status).toBe(400);
  });
});
