#!/usr/bin/env node
/**
 * VẬN MỆNH — Reading Calibration & Scoring/Prompt Diagnostic Script
 *
 * Aggregates anonymous `reading_calibration` payloads from either:
 *   1. Local JSON or JSONL file (`--input path/to/data.json`), OR
 *   2. GitHub Issues labeled `reading-calibration` via `gh` CLI (`--repo sovana-lab/sovana`)
 *
 * Outputs:
 *   - Overall Match Rate
 *   - Match Rate grouped by `topic` and `readingMode` (`plain` vs `expert`)
 *   - Most frequent mismatch `lifeEventTags`
 *   - Concrete calibration suggestions for `api/_lib/expertScoring.ts` and `AiThaySoCard` prompts
 */

import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const VALID_MODES = new Set(['plain', 'expert']);
const VALID_TOPICS = new Set(['overview', 'career', 'love', 'annual_monthly', 'caution']);

function parseArgs(argv) {
  const out = { repo: 'sovana-lab/sovana', limit: 200, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if ((a === '--input' || a === '--file') && argv[i + 1]) {
      out.input = argv[++i];
    } else if (a === '--repo' && argv[i + 1]) {
      out.repo = argv[++i];
    } else if (a === '--limit' && argv[i + 1]) {
      out.limit = Number(argv[++i]) || 200;
    } else if (a === '--json') {
      out.json = true;
    }
  }
  return out;
}

export function extractReadingCalibrationFromIssueBody(body) {
  const match = /```json\s*([\s\S]*?)```/i.exec(body || '');
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[1]);
    return parsed.calibrationData ?? parsed;
  } catch {
    return null;
  }
}

function isValidReadingRecord(r) {
  return Boolean(
    r &&
      typeof r === 'object' &&
      typeof r.chartSha256 === 'string' &&
      VALID_MODES.has(r.readingMode) &&
      VALID_TOPICS.has(r.topic) &&
      typeof r.isMatch === 'boolean',
  );
}

function loadRecords(args) {
  if (args.input) {
    const rawText = fs.readFileSync(args.input, 'utf8').trim();
    if (!rawText) return [];
    // Support JSON array, single JSON object, or JSONL
    try {
      const parsed = JSON.parse(rawText);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return arr
        .map((item) => {
          if (item && typeof item === 'object' && typeof item.body === 'string') {
            return extractReadingCalibrationFromIssueBody(item.body);
          }
          return item?.calibrationData ?? item;
        })
        .filter(isValidReadingRecord);
    } catch {
      const lines = rawText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      return lines
        .map((line) => {
          try {
            const parsed = JSON.parse(line);
            return parsed?.calibrationData ?? parsed;
          } catch {
            return null;
          }
        })
        .filter(isValidReadingRecord);
    }
  }

  const raw = execFileSync(
    'gh',
    [
      'issue',
      'list',
      '--repo',
      args.repo,
      '--label',
      'reading-calibration',
      '--state',
      'all',
      '--limit',
      String(args.limit),
      '--json',
      'number,body,createdAt',
    ],
    { encoding: 'utf8' },
  );
  const issues = JSON.parse(raw);
  return issues
    .map((iss) => extractReadingCalibrationFromIssueBody(iss.body))
    .filter(isValidReadingRecord);
}

export function analyzeReadingCalibrationRecords(records) {
  const totalRecords = records.length;
  let totalMatches = 0;

  const byTopic = new Map();
  const byMode = new Map();
  const byTopicMode = new Map();
  const mismatchTagCounts = new Map();

  for (const r of records) {
    if (r.isMatch) totalMatches += 1;

    const addBucket = (map, key, meta) => {
      const st = map.get(key) ?? { ...meta, total: 0, matches: 0, mismatches: 0 };
      st.total += 1;
      if (r.isMatch) st.matches += 1;
      else st.mismatches += 1;
      map.set(key, st);
    };

    addBucket(byTopic, r.topic, { topic: r.topic });
    addBucket(byMode, r.readingMode, { readingMode: r.readingMode });
    addBucket(byTopicMode, `${r.topic}:${r.readingMode}`, {
      topic: r.topic,
      readingMode: r.readingMode,
    });

    if (!r.isMatch && Array.isArray(r.lifeEventTags)) {
      for (const tag of r.lifeEventTags) {
        if (typeof tag === 'string' && tag.trim()) {
          mismatchTagCounts.set(tag, (mismatchTagCounts.get(tag) ?? 0) + 1);
        }
      }
    }
  }

  const withRate = (entries) =>
    entries
      .map((st) => ({
        ...st,
        matchRatePct: st.total > 0 ? Number(((st.matches / st.total) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => a.matchRatePct - b.matchRatePct);

  const topicStats = withRate([...byTopic.values()]);
  const modeStats = withRate([...byMode.values()]);
  const topicModeStats = withRate([...byTopicMode.values()]);
  const topMismatchTags = [...mismatchTagCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);

  const suggestions = [];

  for (const st of topicStats) {
    if (st.total < 3) continue;
    if (st.matchRatePct < 65) {
      if (st.topic === 'annual_monthly') {
        suggestions.push({
          target: 'api/_lib/expertScoring.ts',
          area: 'computeMonthlyFortuneWave / computeAnnualTransitSummary',
          severity: 'HIGH',
          reason: `Topic "annual_monthly" match rate is ${st.matchRatePct}% (${st.matches}/${st.total}).`,
          action:
            'Rebalance Lưu Nguyệt Tứ Hóa vs Lục Sát Tinh weights and review Song Lộc / Song Kỵ threshold caps.',
        });
      } else if (st.topic === 'caution') {
        suggestions.push({
          target: 'api/_lib/expertScoring.ts',
          area: 'computeExpertPalaceScores (Non-Masking Malefic Cap)',
          severity: 'HIGH',
          reason: `Topic "caution" match rate is ${st.matchRatePct}% (${st.matches}/${st.total}).`,
          action:
            'Audit Cát trung tàng Sát penalties for Địa Không/Địa Kiếp and Kình/Đà Hãm in sensitive palaces.',
        });
      } else {
        suggestions.push({
          target: 'apps/web/src/components/expert/AiThaySoCard.tsx',
          area: `Prompt calibration for topic="${st.topic}"`,
          severity: 'MEDIUM',
          reason: `Topic "${st.topic}" match rate is ${st.matchRatePct}% (${st.matches}/${st.total}).`,
          action:
            'Tighten anti-rambling grounding and prioritize Tam Phương Tứ Chính + active Đại Hạn signals in prompt summary.',
        });
      }
    }
  }

  for (const st of modeStats) {
    if (st.total >= 3 && st.matchRatePct < 65) {
      suggestions.push({
        target: 'apps/web/src/components/expert/AiThaySoCard.tsx',
        area: `readingMode="${st.readingMode}" prompt & narrative tone`,
        severity: 'MEDIUM',
        reason: `Mode "${st.readingMode}" match rate is ${st.matchRatePct}% (${st.matches}/${st.total}).`,
        action:
          st.readingMode === 'plain'
            ? 'Simplify plainSummaryVi and enforce crisp 3-bullet everyday phrasing without Sino-Vietnamese jargon.'
            : 'Verify expertDetailVi and 4-part scholarly prompt preserve exact star brightness and 4-tier Tứ Hóa evidence.',
      });
    }
  }

  for (const { tag, count } of topMismatchTags) {
    if (count >= 2 && tag === 'CAT_TRUNG_TANG_SAT') {
      suggestions.push({
        target: 'api/_lib/expertScoring.ts',
        area: 'Non-Masking Malefic Cap',
        severity: 'HIGH',
        reason: `${count} mismatch reports flagged CAT_TRUNG_TANG_SAT.`,
        action:
          'Increase penalty/cap strictness when bright major stars co-locate with Địa Không/Địa Kiếp or Hóa Kỵ.',
      });
    } else if (count >= 2 && tag === 'LOVE_GAP') {
      suggestions.push({
        target: 'api/_lib/expertScoring.ts',
        area: 'Phu Thê scoring & AiThaySoCard love prompt',
        severity: 'MEDIUM',
        reason: `${count} mismatch reports flagged LOVE_GAP.`,
        action:
          'Weigh Cô Thần/Quả Tú, Đào Hoa/Hồng Loan clashes, and Phu Thê đối cung Quan Lộc more explicitly.',
      });
    }
  }

  if (suggestions.length === 0) {
    suggestions.push({
      target: 'general',
      area: 'calibration-baseline',
      severity: 'INFO',
      reason:
        totalRecords < 5
          ? `Only ${totalRecords} sample(s) collected so far; continue gathering anonymous calibration data.`
          : `Overall match rate is ${Number(((totalMatches / totalRecords) * 100).toFixed(1))}% across ${totalRecords} samples — within healthy baseline.`,
      action: 'No immediate weight changes required; re-run after collecting more samples.',
    });
  }

  return {
    totalRecords,
    totalMatches,
    overallMatchRatePct:
      totalRecords > 0 ? Number(((totalMatches / totalRecords) * 100).toFixed(1)) : 0,
    byTopic: topicStats,
    byReadingMode: modeStats,
    byTopicAndMode: topicModeStats,
    topMismatchTags,
    suggestions,
  };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const records = loadRecords(args);

  if (records.length === 0) {
    if (args.json) {
      console.log(JSON.stringify(analyzeReadingCalibrationRecords([]), null, 2));
    } else {
      console.log('[calibrate-reading-weights] No reading-calibration records found yet.');
    }
    return;
  }

  const report = analyzeReadingCalibrationRecords(records);

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log('=== VẬN MỆNH — Reading Calibration Weight & Prompt Diagnostic ===');
  console.log(
    `Samples: ${report.totalRecords} | Matches: ${report.totalMatches} | Overall Match Rate: ${report.overallMatchRatePct}%`,
  );
  console.log('\nBy Topic:');
  for (const st of report.byTopic) {
    console.log(`  - ${st.topic.padEnd(16)} ${st.matches}/${st.total} (${st.matchRatePct}%)`);
  }
  console.log('\nBy Reading Mode:');
  for (const st of report.byReadingMode) {
    console.log(`  - ${st.readingMode.padEnd(16)} ${st.matches}/${st.total} (${st.matchRatePct}%)`);
  }
  if (report.topMismatchTags.length > 0) {
    console.log('\nTop Mismatch Life-Event Tags:');
    for (const t of report.topMismatchTags) {
      console.log(`  - ${t.tag}: ${t.count}`);
    }
  }
  console.log('\nCalibration Suggestions:');
  for (const s of report.suggestions) {
    console.log(`  [${s.severity}] (${s.target} :: ${s.area})`);
    console.log(`    Reason: ${s.reason}`);
    console.log(`    Action: ${s.action}`);
  }
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  main();
}
