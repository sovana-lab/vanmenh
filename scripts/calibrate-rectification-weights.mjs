#!/usr/bin/env node
/**
 * VẬN MỆNH — Real-World Rectification Calibration & Weight Diagnostic Script
 *
 * Reads anonymous `rectification_calibration` payloads from either:
 *   1. Local JSONL file (`--file path/to/calibration.jsonl`), OR
 *   2. GitHub Issues labeled `calibration-data` via `gh` CLI (`--repo sovana-lab/sovana`)
 *
 * Outputs:
 *   - Real-World Top-1 Accuracy & Match Rate
 *   - Per-question Empirical Hit Rate & Information Gain proxy
 *   - Flagged low-accuracy questions for Bayesian weight tuning
 */

import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

function parseArgs(argv) {
  const out = { repo: 'sovana-lab/sovana', limit: 200 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--file' && argv[i + 1]) {
      out.file = argv[++i];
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

function extractCalibrationFromIssueBody(body) {
  const match = /```json\s*([\s\S]*?)```/i.exec(body || '');
  if (!match) return null;
  try {
    const parsed = JSON.parse(match[1]);
    return parsed.calibrationData ?? parsed;
  } catch {
    return null;
  }
}

function loadRecords(args) {
  if (args.file) {
    const lines = fs
      .readFileSync(args.file, 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    return lines
      .map((l) => {
        try {
          const parsed = JSON.parse(l);
          return parsed.calibrationData ?? parsed;
        } catch {
          return null;
        }
      })
      .filter((r) => r && Number.isInteger(r.predictedBranch) && Number.isInteger(r.trueBranch));
  }

  const raw = execFileSync(
    'gh',
    [
      'issue',
      'list',
      '--repo',
      args.repo,
      '--label',
      'calibration-data',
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
    .map((iss) => extractCalibrationFromIssueBody(iss.body))
    .filter((r) => r && Number.isInteger(r.predictedBranch) && Number.isInteger(r.trueBranch));
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const records = loadRecords(args);

  if (records.length === 0) {
    console.log('[calibrate-rectification] No calibration records found yet.');
    return;
  }

  let matchCount = 0;
  let totalAsked = 0;
  let sumTop1Prob = 0;
  const questionStats = new Map();

  for (const r of records) {
    const isMatch = r.predictedBranch === r.trueBranch;
    if (isMatch) matchCount += 1;
    totalAsked += Number(r.askedCount || 0);
    sumTop1Prob += Number(r.top1ProbPct || 0);

    for (const ans of r.answers || []) {
      const st = questionStats.get(ans.questionId) ?? {
        questionId: ans.questionId,
        total: 0,
        matches: 0,
        mismatches: 0,
      };
      st.total += 1;
      if (isMatch) st.matches += 1;
      else st.mismatches += 1;
      questionStats.set(ans.questionId, st);
    }
  }

  const top1AccuracyPct = Number(((matchCount / records.length) * 100).toFixed(1));
  const avgAsked = Number((totalAsked / records.length).toFixed(1));
  const avgConfidence = Number((sumTop1Prob / records.length).toFixed(1));

  const perQuestion = [...questionStats.values()]
    .map((st) => ({
      ...st,
      hitRatePct: Number(((st.matches / st.total) * 100).toFixed(1)),
      suggestedAction:
        st.total >= 5 && st.matches / st.total < 0.55
          ? 'LOWER_WEIGHT'
          : st.total >= 5 && st.matches / st.total >= 0.8
            ? 'KEEP_OR_BOOST'
            : 'COLLECT_MORE',
    }))
    .sort((a, b) => a.hitRatePct - b.hitRatePct);

  const report = {
    totalRecords: records.length,
    top1MatchCount: matchCount,
    top1AccuracyPct,
    avgAskedCount: avgAsked,
    avgTop1ConfidencePct: avgConfidence,
    flaggedLowAccuracyQuestions: perQuestion.filter((q) => q.suggestedAction === 'LOWER_WEIGHT'),
    perQuestion,
  };

  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log('\n=== REAL-WORLD RECTIFICATION CALIBRATION REPORT ===');
  console.log(
    `Records: ${report.totalRecords} | Top-1 Accuracy: ${report.top1MatchCount}/${report.totalRecords} (${report.top1AccuracyPct}%) | Avg Asked: ${report.avgAskedCount} | Avg Top-1 Conf: ${report.avgTop1ConfidencePct}%`,
  );
  if (perQuestion.length > 0) {
    console.table(perQuestion.slice(0, 20));
  }
  if (report.flaggedLowAccuracyQuestions.length > 0) {
    console.log(
      `Flagged for weight reduction (${report.flaggedLowAccuracyQuestions.length}):`,
      report.flaggedLowAccuracyQuestions.map((q) => `${q.questionId} (${q.hitRatePct}%)`).join(', '),
    );
  }
}

main();
