#!/usr/bin/env node
/**
 * VẬN MỆNH — 10-Second CLI to add an anonymized real-world Threads case
 * to `tests/fixtures/real_world_threads_benchmark.json` and run the CI benchmark.
 *
 * Usage:
 *   pnpm run benchmark:add-case -- --date 2002-02-02 --time 05:20 --gender female --concern "Hỏi Phu Thê" --palaces "Phu Thê,Phúc Đức"
 *   echo '{"date":"2002-02-02","time":"05:20","gender":"female","concern":"...","palaces":["Phu Thê"]}' | node scripts/add-threads-case.mjs --stdin
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { BRANCHES_VI, normalizeBirthTemporal } from 'sovana-geo-time';
import { preloadGeoTimeData } from 'sovana-geo-time/data';
import { castZiweiChart } from 'sovana-kernel';
import { preloadKernelData } from 'sovana-kernel/data';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const FIXTURE_PATH = path.join(ROOT, 'tests', 'fixtures', 'real_world_threads_benchmark.json');

const PII_PATTERNS = [
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
  /(?:\+84|0)(?:3|5|7|8|9)\d{8}\b/,
  /(?:^|\s)@[a-zA-Z0-9._]{2,}/,
  /threads\.net\/@/i,
  /facebook\.com\//i,
];

function assertNoPii(text, fieldName) {
  for (const re of PII_PATTERNS) {
    if (re.test(text)) {
      throw new Error(`Zero-PII Gate rejected '${fieldName}': detected potential PII pattern (${re})`);
    }
  }
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--stdin') out.stdin = true;
    else if (a === '--no-test') out.noTest = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else if (a.startsWith('--')) {
      const key = a.slice(2);
      const val = argv[i + 1];
      if (val === undefined || val.startsWith('--')) {
        throw new Error(`Missing value for flag ${a}`);
      }
      out[key] = val;
      i++;
    }
  }
  return out;
}

function branchFromCivilHour(hour) {
  const h = ((hour % 24) + 24) % 24;
  if (h === 23 || h === 0) return 0;
  return Math.floor((h + 1) / 2) % 12;
}

function nextCaseId(cases, prefix = 'TH-2026-') {
  let maxNum = 0;
  for (const c of cases) {
    if (typeof c.caseId === 'string' && c.caseId.startsWith(prefix)) {
      const n = Number.parseInt(c.caseId.slice(prefix.length), 10);
      if (Number.isInteger(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(
      [
        'Usage:',
        '  pnpm run benchmark:add-case -- --date YYYY-MM-DD --time HH:MM --gender male|female --concern "..." --palaces "Phu Thê,Tài Bạch" [--source threads] [--target-year 2026] [--no-test]',
        '  node scripts/add-threads-case.mjs --stdin < case.json',
      ].join('\n'),
    );
    return;
  }

  let raw = args;
  if (args.stdin) {
    const stdinText = fs.readFileSync(0, 'utf8').trim();
    raw = { ...JSON.parse(stdinText), ...args };
  }

  const dateStr = String(raw.date ?? '').trim();
  const timeStr = String(raw.time ?? '').trim();
  const gender = String(raw.gender ?? '').trim().toLowerCase();
  const concern = String(raw.concern ?? '').trim();
  const source = String(raw.source ?? 'threads').trim();
  const targetYear = Number(raw['target-year'] ?? raw.targetYear ?? new Date().getFullYear());
  const palacesRaw = Array.isArray(raw.palaces)
    ? raw.palaces
    : String(raw.palaces ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error('Invalid --date (expected YYYY-MM-DD)');
  }
  if (!/^\d{1,2}:\d{2}$/.test(timeStr)) {
    throw new Error('Invalid --time (expected HH:MM)');
  }
  if (gender !== 'male' && gender !== 'female') {
    throw new Error('Invalid --gender (expected male or female)');
  }
  if (concern.length < 4) {
    throw new Error('Invalid --concern (provide at least 4 characters describing the real-world concern)');
  }
  if (palacesRaw.length === 0) {
    throw new Error('Invalid --palaces (provide at least 1 comma-separated palace name, e.g. "Phu Thê,Phúc Đức")');
  }

  assertNoPii(concern, 'concern');
  assertNoPii(source, 'source');

  const [year, month, day] = dateStr.split('-').map(Number);
  const [hour, minute] = timeStr.split(':').map(Number);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`Invalid calendar date values: ${dateStr}`);
  }
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error(`Invalid clock time values: ${timeStr}`);
  }

  const fixture = JSON.parse(fs.readFileSync(FIXTURE_PATH, 'utf8'));
  const dup = fixture.cases.find(
    (c) =>
      c.birthInput.year === year &&
      c.birthInput.month === month &&
      c.birthInput.day === day &&
      c.birthInput.hour === hour &&
      c.birthInput.minute === minute &&
      c.birthInput.gender === gender,
  );
  if (dup) {
    throw new Error(`Duplicate birthInput already exists in fixture as ${dup.caseId}`);
  }

  await Promise.all([preloadGeoTimeData(), preloadKernelData()]);
  const temporal = normalizeBirthTemporal({
    year,
    month,
    day,
    hour,
    minute,
    second: 0,
    location: 'Hà Nội',
    calendarMode: 'VN_UTC7',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
  });
  const civilBranch = branchFromCivilHour(hour);
  const adjustedTemporal = {
    ...temporal,
    trueSolarTime: {
      ...temporal.trueSolarTime,
      shichenBranch: civilBranch,
      shichenBranchVi: BRANCHES_VI[civilBranch],
    },
  };
  const sheet = castZiweiChart(adjustedTemporal, gender, 'nam-phai', targetYear);

  const menhPalace = sheet.palaces[sheet.menhBranch];
  const thanPalace = sheet.palaces[sheet.thanBranch];
  const checkPalaceNames = Array.from(new Set(['Mệnh', ...palacesRaw.slice(0, 2)]));
  const keyPalaceChecks = checkPalaceNames
    .map((pName) => {
      const p = sheet.palaces.find((x) => x.palaceName === pName);
      if (!p) return null;
      const majorNames = p.majorStars.map((s) => s.name);
      const keyMinorNames = p.minorStars
        .filter((s) =>
          [
            'Lộc Tồn',
            'Thiên Mã',
            'Kình Dương',
            'Đà La',
            'Hỏa Tinh',
            'Linh Tinh',
            'Địa Không',
            'Địa Kiếp',
            'Thiên Hình',
            'Văn Xương',
            'Văn Khúc',
          ].includes(s.name),
        )
        .map((s) => s.name)
        .slice(0, 3);
      const entry = {
        palaceName: p.palaceName,
        stars: [...majorNames, ...keyMinorNames],
      };
      if (p.tuanTrung) entry.tuanTrung = true;
      if (p.trietLo) entry.trietLo = true;
      return entry;
    })
    .filter(Boolean);

  const newCase = {
    caseId: raw.caseId ? String(raw.caseId) : nextCaseId(fixture.cases),
    source,
    knownTrueBranchIndex: civilBranch,
    birthInput: {
      year,
      month,
      day,
      hour,
      minute,
      gender,
      targetYear,
    },
    expectedParity: {
      menhBranchVi: menhPalace.branchVi,
      thanBranchVi: thanPalace.branchVi,
      cucNameVi: sheet.cucNameVi,
      keyPalaceChecks,
    },
    reportedConcernVi: concern,
    expectedSignals: {
      watchedPalaces: palacesRaw,
      mustNotClaimAllGood: true,
    },
  };

  fixture.cases.push(newCase);
  fs.writeFileSync(FIXTURE_PATH, JSON.stringify(fixture, null, 2) + '\n', 'utf8');
  console.log(
    `[benchmark:add-case] Added ${newCase.caseId} (Mệnh ${newCase.expectedParity.menhBranchVi}, Thân ${newCase.expectedParity.thanBranchVi}, ${newCase.expectedParity.cucNameVi}) -> ${FIXTURE_PATH}`,
  );

  if (!args.noTest) {
    const res = spawnSync(
      process.platform === 'win32' ? 'npx.cmd' : 'npx',
      ['vitest', 'run', '--config', 'vitest.server.config.ts', 'tests/server/real-world-benchmark.test.ts'],
      { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' },
    );
    if (res.status !== 0) {
      process.exit(res.status ?? 1);
    }
  }
}

main().catch((err) => {
  console.error(`[benchmark:add-case] ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
