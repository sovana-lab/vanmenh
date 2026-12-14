// Run from vanmenh after the web build. No remote host or rate-limit override.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { strict as assert } from 'node:assert';

const rows = [];
const port = Number(process.env.CHART_LOAD_PORT ?? 48137);
const sustainedMinutes = Number(process.env.CHART_LOAD_MINUTES ?? 0);
assert.ok(Number.isSafeInteger(sustainedMinutes) && sustainedMinutes >= 0);
const coldRuns = Number(process.env.CHART_LOAD_COLD_RUNS ?? 0);
assert.ok(Number.isSafeInteger(coldRuns) && coldRuns >= 0);
assert.ok(!(coldRuns && sustainedMinutes), 'Select either cold starts or sustained load');
const expected = coldRuns || (sustainedMinutes ? sustainedMinutes * 48 : 286);
const base = 'http://127.0.0.1:' + port;
for (let run = 1; run <= (coldRuns || (sustainedMinutes ? 1 : 5)); run++) {
  const server = spawn(process.execPath, ['apps/web/scripts/serve-e2e.mjs', '--port', String(port)],
    { windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'],
      env: { ...process.env, RATE_LIMIT_MAX: '60', RATE_LIMIT_WINDOW_MS: '60000',
        CHART_LOAD_COLD_START: coldRuns ? '1' : '0' } });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Startup timeout')), 30000);
      server.once('exit', () => { clearTimeout(timer); reject(new Error('Local server exited')); });
      server.stdout.on('data', data => {
        if (data.toString().includes('Listening on')) { clearTimeout(timer); resolve(); }
      });
    });
    let id = coldRuns ? run : 0;
    // Stay below 60 requests/minute on each isolated server, without overriding the limiter.
    const waves = sustainedMinutes
      ? Array.from({ length: sustainedMinutes * 6 }, () => 8)
      : coldRuns ? [1] : run <= 3 ? [16, 2, 4, 8, 12, 16] : [24, 8, 24];
    const scheduleStart = performance.now();
    for (const [wave, size] of waves.entries()) {
      if (sustainedMinutes) await wait(Math.max(0, scheduleStart + wave * 10000 - performance.now()));
      const batch = await Promise.all(Array.from({length: size}, async () => {
        const seq = ++id;
        const year = 1950 + seq % 56;
        const body = JSON.stringify({birthInput: {
          name: 'Demo', year, month: 8, day: 12, hour: seq % 24, minute: 15,
          gender: seq % 2 ? 'female' : 'male', activeSilo: seq % 3 ? 'nam-phai' : 'toan-thu',
          calendarMode: 'VN_HISTORICAL', birthLocation: 'Thái Bình', currentLocation: 'Hà Nội',
          birthTimeMode: 'EXACT_TIME', targetYear: 2026, hospitalVerifiedHour: true,
          leapMonthPolicy: 'keep', lateZiPolicy: 'next-day', lockedShichenBranch: null,
        }});
        const start = performance.now();
        const response = await fetch(base + '/api/chart/bundle', { method: 'POST', body,
          headers: { origin: base, 'content-type': 'application/json' }, signal: AbortSignal.timeout(15000) });
        const data = await response.json();
        const ms = performance.now() - start;
        const report = data.expertReport;
        // All generated profiles are adults. Guard against a fast but partial
        // payload, or cross-request contamination of historical scores.
        const historical = report?.pastYears?.length === 3 &&
          report.pastYears.every((past, index) => {
            const current = report.palaceScores?.find(p => p.palaceName === past.luuNienPalaceName);
            return current && past.year === 2023 + index && past.natalScore === current.score &&
              Number.isInteger(past.annualScore) && Number.isInteger(past.annualDelta);
          });
        const valid = historical && response.status === 200 && data.expertReport?.nominalAge === 2027-year &&
          data.activeSheet?.palacesByBranch?.length === 12 && data.totalKbRulesLoaded === 1863;
        return [run, wave, size, seq, response.status, valid, ms.toFixed(2)];
      }));
      rows.push(...batch);
      console.log(run, wave, size, Math.max(...batch.map(r => Number(r[6]))), batch.filter(r => !r[5]).length);
    }
  } finally {
    server.kill();
    await wait(300);
  }
}
if (process.env.CHART_LOAD_CSV) writeFileSync(process.env.CHART_LOAD_CSV,
  ['run,wave,concurrency,sequence,status,valid,ms', ...rows.map(r => r.join(','))].join('\n') + '\n');
assert.equal(rows.length, expected);
assert.ok(rows.every(r => r[5] && Number(r[6]) < 1500), 'Invalid response or latency >= 1500 ms');
