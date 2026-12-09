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
      enums: { zodiacSign: string[]; bodyId: string[] };
      endpoints: {
        'POST /api/west/natal': {
          response: {
            properties: {
              bodies: { items: { properties: { id: { enum: string[] }; sign: { enum: string[] } } } };
              hellenistic: {
                properties: {
                  lots: { items: { required: string[]; properties: { sign: { enum: string[] }; formula: { type: string } } } };
                  annualProfection: {
                    properties: {
                      profectedSign: { enum: string[] };
                      lordOfTheYear: { enum: string[] };
                    };
                  };
                };
              };
            };
          };
        };
        'POST /api/west/transits': {
          response: {
            properties: {
              transitBodies: { $ref: string };
              natalToTransitAspects: { $ref: string };
              sha256: { pattern: string };
            };
          };
        };
        'POST /api/west/synastry': {
          response: {
            properties: {
              compositeMidpoints: {
                items: { properties: { sign: { enum: string[] } } };
              };
            };
          };
        };
      } & Record<string, unknown>;
    };
    const expectedLowerSigns = [
      'aries',
      'taurus',
      'gemini',
      'cancer',
      'leo',
      'virgo',
      'libra',
      'scorpio',
      'sagittarius',
      'capricorn',
      'aquarius',
      'pisces',
    ];
    expect(contract.contractVersion).toBe('west-v1');
    expect(contract.polarFallbackThresholdLatDeg).toBe(66.55);
    expect(contract.enums.zodiacSign).toEqual(expectedLowerSigns);
    const natalProps = contract.endpoints['POST /api/west/natal'].response.properties;
    expect(natalProps.bodies.items.properties.sign.enum).toEqual(expectedLowerSigns);
    expect(natalProps.hellenistic.properties.lots.items.required).toEqual([
      'id',
      'name',
      'longitudeDeg',
      'sign',
      'degreeInSign',
      'house',
    ]);
    expect(natalProps.hellenistic.properties.lots.items.required).not.toContain('formula');
    expect(natalProps.hellenistic.properties.lots.items.properties.sign.enum).toEqual(expectedLowerSigns);
    expect(natalProps.hellenistic.properties.lots.items.properties.formula.type).toBe('string');
    expect(natalProps.hellenistic.properties.annualProfection.properties.profectedSign.enum).toEqual(
      expectedLowerSigns,
    );
    expect(natalProps.hellenistic.properties.annualProfection.properties.lordOfTheYear.enum).toEqual([
      'sun',
      'moon',
      'mercury',
      'venus',
      'mars',
      'jupiter',
      'saturn',
    ]);
    expect(natalProps.bodies.items.properties.id.enum).toEqual(contract.enums.bodyId);
    expect(contract.endpoints['POST /api/west/transits'].response.properties.transitBodies.$ref).toBe(
      '#/endpoints/POST ~1api~1west~1natal/response/properties/bodies',
    );
    expect(
      contract.endpoints['POST /api/west/synastry'].response.properties.compositeMidpoints.items.properties.sign.enum,
    ).toEqual(expectedLowerSigns);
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
    expect(res1.headers.get('x-ephemeris-source')).toBe('SVNEPH02_JPL_DE440S');
    const data1 = (await res1.json()) as Record<string, unknown>;

    const res2 = await westHandler.fetch(postWest('natal', input));
    const data2 = (await res2.json()) as Record<string, unknown>;
    expect(data1).toEqual(data2);

    expect(data1.contractVersion).toBe('west-v1');
    expect(data1.engine).toBe('sovana-west/0.6.0');
    expect(data1.ephemerisSource).toBe('SVNEPH02_JPL_DE440S');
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

    const lowerSignSet = new Set([
      'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
      'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces',
    ]);
    const bodies = data1.bodies as Array<{
      id: string;
      sign: string;
      dignities: { essentialScore: number; tags: string[] };
    }>;
    expect(bodies.length).toBe(19);
    expect(bodies.map((b) => b.id)).toContain('sun');
    expect(bodies.map((b) => b.id)).toContain('moon');
    expect(bodies.map((b) => b.id)).toContain('mean_north_node');
    expect(bodies.map((b) => b.id)).toContain('chiron');
    expect(typeof bodies[0]!.dignities.essentialScore).toBe('number');
    for (const body of bodies) {
      expect(lowerSignSet.has(body.sign)).toBe(true);
    }
    expect(bodies.some((b) => b.dignities.essentialScore !== 0)).toBe(true);

    const hellenistic = data1.hellenistic as {
      lots: Array<{ id: string; sign: string }>;
      annualProfection: { age: number; profectedHouse: number; profectedSign: string; lordOfTheYear: string };
    };
    expect(hellenistic.lots.length).toBeGreaterThanOrEqual(2);
    for (const lot of hellenistic.lots) {
      expect(lowerSignSet.has(lot.sign)).toBe(true);
    }
    expect(hellenistic.annualProfection.age).toBe(36);
    expect(hellenistic.annualProfection.profectedHouse).toBe(1);
    expect(lowerSignSet.has(hellenistic.annualProfection.profectedSign)).toBe(true);
    expect(hellenistic.annualProfection.lordOfTheYear).toBe(
      hellenistic.annualProfection.lordOfTheYear.toLowerCase(),
    );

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
    expect(northPolar.houses.fallbackReason).toContain('66.55');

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
    expect(
      (transitData.transitBodies as Array<{ sign: string }>).every((b) => b.sign === b.sign.toLowerCase()),
    ).toBe(true);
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
    expect(
      (synData.compositeMidpoints as Array<{ sign: string }>).every((m) => m.sign === m.sign.toLowerCase()),
    ).toBe(true);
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

    // Reject null, empty string, booleans, and invalid IANA timezone names
    for (const badPayload of [
      { date: '2000-01-01', time: '12:00', latitudeDeg: null, longitudeDeg: 10 },
      { date: '2000-01-01', time: '12:00', latitudeDeg: '', longitudeDeg: 10 },
      { date: '2000-01-01', time: '12:00', latitudeDeg: false, longitudeDeg: true },
      { date: '2000-01-01', time: '12:00', latitudeDeg: 10, longitudeDeg: 10, timezone: 'Mars/Olympus' },
      { date: '2000-01-01', time: '12:00', latitudeDeg: 10, longitudeDeg: 10, timezone: 123 },
      { date: '2000-01-01', time: '12:00', latitudeDeg: 10, longitudeDeg: 10, profectionYear: true },
    ]) {
      const res = await westHandler.fetch(postWest('natal', badPayload));
      expect(res.status).toBe(400);
    }

    // Reject non-string / blank / invalid transit timing parameters instead of silently falling back
    const validNatal = { date: '1990-06-15', time: '14:30', latitudeDeg: 51.5, longitudeDeg: -0.13 };
    for (const badTransit of [
      { natal: validNatal, transitUtcIso: 12345 },
      { natal: validNatal, transitUtcIso: '   ' },
      { natal: validNatal, transitDate: 20261208 },
      { natal: validNatal, transitDate: '2026-02-30' },
      { natal: validNatal, transitTime: '99:99' },
      { natal: validNatal, transitTime: 1200 },
    ]) {
      const res = await westHandler.fetch(postWest('transits', badTransit));
      expect(res.status).toBe(400);
    }
  });

  it('computes genuine Placidus cusps distinct from Porphyry and strictly monotonic in both hemispheres', async () => {
    for (const lat of [51.5074, -33.8688]) {
      const base = {
        date: '1990-06-15',
        time: '14:30',
        tzOffsetMinutes: 0,
        latitudeDeg: lat,
        longitudeDeg: -0.1278,
        zodiac: 'tropical',
      };
      const placRes = await westHandler.fetch(postWest('natal', { ...base, houseSystem: 'placidus' }));
      const porpRes = await westHandler.fetch(postWest('natal', { ...base, houseSystem: 'porphyry' }));
      expect(placRes.status).toBe(200);
      expect(porpRes.status).toBe(200);
      const plac = (await placRes.json()) as { houses: { cuspsDeg: number[] } };
      const porp = (await porpRes.json()) as { houses: { cuspsDeg: number[] } };
      expect(plac.houses.cuspsDeg).not.toEqual(porp.houses.cuspsDeg);
      // Verify strict monotonicity around the 360° wheel
      for (let i = 0; i < 12; i += 1) {
        const span = ((plac.houses.cuspsDeg[(i + 1) % 12]! - plac.houses.cuspsDeg[i]!) % 360 + 360) % 360;
        expect(span).toBeGreaterThan(2);
        expect(span).toBeLessThan(120);
      }
    }
  });

  it('resolves IANA DST transitions accurately, keeps whole_sign/equal un-fallen-back at poles, handles 1800/2200 bounds, and preserves monotonic synastry composite houses', async () => {
    // Spring-forward EDT (2024-03-10 03:30 America/New_York = UTC-4 = -240m)
    const dstSpring = await (
      await westHandler.fetch(
        postWest('natal', {
          date: '2024-03-10',
          time: '03:30',
          timezone: 'America/New_York',
          latitudeDeg: 40.7128,
          longitudeDeg: -74.006,
        }),
      )
    ).json() as { julianDayUt: number };
    const dstSpringExact = await (
      await westHandler.fetch(
        postWest('natal', {
          date: '2024-03-10',
          time: '03:30',
          tzOffsetMinutes: -240,
          latitudeDeg: 40.7128,
          longitudeDeg: -74.006,
        }),
      )
    ).json() as { julianDayUt: number };
    expect(dstSpring.julianDayUt).toBe(dstSpringExact.julianDayUt);

    // Fall-back EST (2024-11-03 02:30 America/New_York = UTC-5 = -300m)
    const dstFall = await (
      await westHandler.fetch(
        postWest('natal', {
          date: '2024-11-03',
          time: '02:30',
          timezone: 'America/New_York',
          latitudeDeg: 40.7128,
          longitudeDeg: -74.006,
        }),
      )
    ).json() as { julianDayUt: number };
    const dstFallExact = await (
      await westHandler.fetch(
        postWest('natal', {
          date: '2024-11-03',
          time: '02:30',
          tzOffsetMinutes: -300,
          latitudeDeg: 40.7128,
          longitudeDeg: -74.006,
        }),
      )
    ).json() as { julianDayUt: number };
    expect(dstFall.julianDayUt).toBe(dstFallExact.julianDayUt);

    // whole_sign & equal at polar latitudes do NOT trigger houseFallbackApplied
    for (const hs of ['whole_sign', 'equal'] as const) {
      const r = await (
        await westHandler.fetch(
          postWest('natal', {
            date: '1995-07-10',
            time: '12:00',
            tzOffsetMinutes: 120,
            latitudeDeg: 69.65,
            longitudeDeg: 18.95,
            houseSystem: hs,
          }),
        )
      ).json() as { houses: { houseFallbackApplied: boolean; effectiveSystem: string } };
      expect(r.houses.houseFallbackApplied).toBe(false);
      expect(r.houses.effectiveSystem).toBe(hs);
    }

    // 1800-01-01 & 2200-12-31 bounds + strict [0, 360) and [0, 30) invariants
    for (const date of ['1800-01-01', '2200-12-31']) {
      const res = await westHandler.fetch(
        postWest('natal', { date, time: '00:00', tzOffsetMinutes: 0, latitudeDeg: 21.03, longitudeDeg: 105.83 }),
      );
      expect(res.status).toBe(200);
      const data = (await res.json()) as {
        gmstDeg: number;
        lstDeg: number;
        bodies: Array<{ longitudeDeg: number; degreeInSign: number }>;
      };
      expect(data.gmstDeg).toBeGreaterThanOrEqual(0);
      expect(data.gmstDeg).toBeLessThan(360);
      expect(data.lstDeg).toBeGreaterThanOrEqual(0);
      expect(data.lstDeg).toBeLessThan(360);
      for (const b of data.bodies) {
        expect(b.longitudeDeg).toBeGreaterThanOrEqual(0);
        expect(b.longitudeDeg).toBeLessThan(360);
        expect(b.degreeInSign).toBeGreaterThanOrEqual(0);
        expect(b.degreeInSign).toBeLessThan(30);
      }
    }

    // Opposite-Ascendant synastry preserves distributed monotonic composite houses (not collapsed into 1 house)
    const synRes = await westHandler.fetch(
      postWest('synastry', {
        personA: { date: '1990-06-15', time: '06:00', tzOffsetMinutes: 0, latitudeDeg: 51.5, longitudeDeg: 0, houseSystem: 'placidus' },
        personB: { date: '1990-06-15', time: '18:05', tzOffsetMinutes: 0, latitudeDeg: 51.5, longitudeDeg: 0, houseSystem: 'placidus' },
      }),
    );
    expect(synRes.status).toBe(200);
    const syn = (await synRes.json()) as {
      ephemerisSource: string;
      compositeMidpoints: Array<{ id: string; longitudeDeg: number; sign: string }>;
    };
    expect(syn.ephemerisSource).toBe('SVNEPH02_JPL_DE440S');
    expect(syn.compositeMidpoints).toHaveLength(19);
    const distinctSigns = new Set(syn.compositeMidpoints.map((m) => m.sign));
    expect(distinctSigns.size).toBeGreaterThanOrEqual(5);
  });

  it('enforces VERCEL=1 same-origin guard and Vercel [action] query fallback routing', async () => {
    const prevVercel = process.env.VERCEL;
    process.env.VERCEL = '1';
    try {
      const payload = JSON.stringify({ date: '1990-06-15', time: '14:30', latitudeDeg: 51.5, longitudeDeg: -0.13 });
      // Missing origin/same-origin signal -> 403
      const noOrigin = await westHandler.fetch(
        new Request('https://vanmenh-tuvi.vercel.app/api/west/natal', {
          method: 'POST',
          headers: { 'content-type': 'application/json', host: 'vanmenh-tuvi.vercel.app' },
          body: payload,
        }),
      );
      expect(noOrigin.status).toBe(403);

      // Cross-site -> 403
      const crossSite = await westHandler.fetch(
        new Request('https://vanmenh-tuvi.vercel.app/api/west/natal', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            host: 'vanmenh-tuvi.vercel.app',
            origin: 'https://evil.example',
            'sec-fetch-site': 'cross-site',
          },
          body: payload,
        }),
      );
      expect(crossSite.status).toBe(403);

      // Same-origin via [action] query fallback -> 200
      const sameOrigin = await westHandler.fetch(
        new Request('https://vanmenh-tuvi.vercel.app/api/west/%5Baction%5D?action=natal'.replace('%5Baction%5D', '[action]'), {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            host: 'vanmenh-tuvi.vercel.app',
            origin: 'https://vanmenh-tuvi.vercel.app',
            'sec-fetch-site': 'same-origin',
          },
          body: payload,
        }),
      );
      expect(sameOrigin.status).toBe(200);
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
    }
  });

  it('scopes Vercel functions config so api/west/[action].ts bundles api/_lib/wasm/** while East functions exclude it', () => {
    const vercelCfg = JSON.parse(
      fs.readFileSync(path.resolve(process.cwd(), 'vercel.json'), 'utf8'),
    ) as {
      functions: Record<string, { includeFiles?: string; excludeFiles?: string }>;
    };
    const keys = Object.keys(vercelCfg.functions);
    const westIdx = keys.indexOf('api/west/[action].ts');
    const eastIdx = keys.indexOf('api/**/*.ts');
    expect(westIdx).toBeGreaterThanOrEqual(0);
    expect(eastIdx).toBeGreaterThan(westIdx);
    expect(vercelCfg.functions['api/west/[action].ts']?.includeFiles).toContain('api/_lib/wasm/**');
    expect(vercelCfg.functions['api/**/*.ts']?.excludeFiles).toContain('api/_lib/wasm/**');
  });

  it('computes Jyotish / Vedic D1, D9, D10, 27 Nakshatras & Vimshottari Dasha via POST /api/west/vedic', async () => {
    const res = await westHandler.fetch(
      postWest('vedic', {
        date: '1990-06-15',
        time: '14:30',
        tzOffsetMinutes: 0,
        latitudeDeg: 51.5074,
        longitudeDeg: -0.1278,
        ayanamsa: 'sidereal_lahiri',
        targetUtcIso: '2026-12-09T00:00:00Z',
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Contract-Version')).toBe('jyotish-v1');
    expect(res.headers.get('X-Ephemeris-Source')).toBe('SVNEPH02_JPL_DE440S');

    const data = (await res.json()) as {
      contractVersion: string;
      ephemerisSource: string;
      ayanamsaDeg: number;
      lagna: { rashiName: string; nakshatraName: string; d9RashiName: string; d10RashiName: string };
      grahas: Array<{ id: string; house: number; d9House: number; d10House: number }>;
      vimshottariDasha: {
        mahadashas: Array<{ lord: string; durationYears: number }>;
        activeAtTarget: { mahadashaLord: string; antardashaLord: string };
      };
      sha256: string;
    };

    expect(data.contractVersion).toBe('jyotish-v1');
    expect(data.ephemerisSource).toBe('SVNEPH02_JPL_DE440S');
    expect(data.ayanamsaDeg).toBeGreaterThan(23);
    expect(data.lagna.rashiName.length).toBeGreaterThan(0);
    expect(data.lagna.nakshatraName.length).toBeGreaterThan(0);
    expect(data.grahas).toHaveLength(9);
    expect(data.grahas.map((g) => g.id)).toEqual(
      expect.arrayContaining(['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu']),
    );
    expect(data.vimshottariDasha.mahadashas).toHaveLength(9);
    expect(data.vimshottariDasha.activeAtTarget.mahadashaLord.length).toBeGreaterThan(0);
    expect(data.vimshottariDasha.activeAtTarget.antardashaLord.length).toBeGreaterThan(0);
    expect(data.sha256).toMatch(/^[0-9a-f]{64}$/);
  });
});
