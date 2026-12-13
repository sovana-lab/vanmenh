import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import chartBundleRoute from '../api/chart/bundle.js';

// Optional loopback transport exercises the compiled same-origin server.
const port = process.env.CHART_LOOPBACK_PORT;
if (port && !/^\d{1,5}$/.test(port)) throw new Error('Expected a local port');
const base = port ? 'http://127.0.0.1:' + port : 'http://localhost';
const send = (request: Request) => port ? fetch(request) : chartBundleRoute.fetch(request);

const USER_BIRTH_INPUT = {
  name: 'Demo',
  gender: 'male' as const,
  year: 2006,
  month: 8,
  day: 31,
  hour: 1,
  minute: 45,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  birthLocation: 'Thái Bình',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME' as const,
  twinPosition: 'SANG' as const,
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

function makeBundleRequest(overrides: Record<string, unknown> = {}, extraBody: Record<string, unknown> = {}): Request {
  return new Request(base + '/api/chart/bundle', {
    method: 'POST',
    headers: { Origin: base, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      birthInput: { ...USER_BIRTH_INPUT, ...overrides },
      ...extraBody,
    }),
  });
}


it('keeps the first chart and twelve distinct follow-up requests below 1500 ms', async () => {
  const times: number[] = [];
  for (let i = 0; i < 13; i++) {
    const request = makeBundleRequest({ year: 1990 + i, hour: i + 1 });
    const start = performance.now();
    const res = await send(request);
    const body = await res.arrayBuffer();
    times.push(performance.now() - start);
    expect(res.status).toBe(200);
    expect(body.byteLength).toBeGreaterThan(1000);
  }
  if (process.env.CHART_TIMINGS) writeFileSync(process.env.CHART_TIMINGS, JSON.stringify(times));
  expect(Math.max(...times), JSON.stringify(times)).toBeLessThan(1500);
});

it('also returns full responses within budget across schools and uncertain hours', async () => {
  const profiles = [
    { gender: 'female', activeSilo: 'toan-thu', year: 1970 },
    { gender: 'female', activeSilo: 'nam-phai', year: 1992 },
    { birthTimeMode: 'TIME_WINDOW', birthTimeWindow: 'SANG', hospitalVerifiedHour: false },
    { birthTimeMode: 'UNKNOWN', hospitalVerifiedHour: false },
  ];
  const times: number[] = [];
  for (const profile of profiles) {
    const request = makeBundleRequest(profile);
    const start = performance.now();
    const res = await send(request);
    const body = await res.arrayBuffer();
    times.push(performance.now() - start);
    expect(res.status).toBe(200);
    expect(body.byteLength).toBeGreaterThan(1000);
  }
  if (process.env.CHART_TIMINGS) writeFileSync(process.env.CHART_TIMINGS + '.mixed', JSON.stringify(times));
  expect(Math.max(...times), JSON.stringify(times)).toBeLessThan(1500);
});
