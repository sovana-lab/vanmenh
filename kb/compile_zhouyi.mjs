import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(__dirname, 'src', 'zhouyi');
const outPath = path.join(__dirname, 'zhouyi_64.json');

const SHARDS = [
  'part1_01_16.json',
  'part2_17_32.json',
  'part3_33_48.json',
  'part4_49_64.json',
];

const VALID_POLARITY = new Set(['CAT', 'TRUNG', 'HUNG']);
const all = [];

for (const shard of SHARDS) {
  const full = path.join(srcDir, shard);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing Zhouyi shard: ${full}`);
  }
  const items = JSON.parse(fs.readFileSync(full, 'utf8'));
  if (!Array.isArray(items) || items.length !== 16) {
    throw new Error(`Shard ${shard} must contain exactly 16 hexagrams`);
  }
  all.push(...items);
}

all.sort((a, b) => a.kingWenNumber - b.kingWenNumber);
if (all.length !== 64) {
  throw new Error(`Expected 64 hexagrams, got ${all.length}`);
}

let totalLines = 0;
let totalExtra = 0;
for (let i = 0; i < 64; i++) {
  const kw = i + 1;
  const h = all[i];
  if (h.kingWenNumber !== kw) {
    throw new Error(`Expected kingWenNumber=${kw}, got ${h.kingWenNumber}`);
  }
  for (const field of [
    'code6bit',
    'nameZh',
    'nameVi',
    'hanViet',
    'coreThemeVi',
    'quaiTuZh',
    'quaiTuVi',
    'daiTuongZh',
    'daiTuongVi',
    'phanBoiChauRef',
    'phanBoiChauExcerptVi',
    'modernInterpretationVi',
    'actionableAdviceVi',
  ]) {
    if (typeof h[field] !== 'string' || h[field].trim().length === 0) {
      throw new Error(`Hexagram #${kw} missing/empty field '${field}'`);
    }
  }
  if (
    h.phanBoiChauExcerptVi.includes('theo trục Thời – Vị – Nhân sự:') ||
    h.phanBoiChauExcerptVi.includes(h.quaiTuVi)
  ) {
    throw new Error(
      `Hexagram #${kw} phanBoiChauExcerptVi must be distinct commentary grounded in Phan Bội Châu, not a verbatim copy of quaiTuVi`,
    );
  }
  if (!VALID_POLARITY.has(h.polarity)) {
    throw new Error(`Hexagram #${kw} invalid polarity: ${h.polarity}`);
  }
  if (!Array.isArray(h.everydaySymbolsVi) || h.everydaySymbolsVi.length < 2) {
    throw new Error(`Hexagram #${kw} everydaySymbolsVi must have >= 2 items`);
  }
  if (!Array.isArray(h.lines) || h.lines.length !== 6) {
    throw new Error(`Hexagram #${kw} must have exactly 6 lines`);
  }
  for (let l = 0; l < 6; l++) {
    const ln = h.lines[l];
    if (ln.lineNumber !== l + 1) {
      throw new Error(`Hexagram #${kw} line index ${l} has lineNumber=${ln.lineNumber}`);
    }
    for (const lf of ['lineTitleVi', 'haoTuZh', 'haoTuVi', 'modernAdviceVi']) {
      if (typeof ln[lf] !== 'string' || ln[lf].trim().length === 0) {
        throw new Error(`Hexagram #${kw} line ${l + 1} missing/empty '${lf}'`);
      }
    }
    if (!VALID_POLARITY.has(ln.polarity)) {
      throw new Error(`Hexagram #${kw} line ${l + 1} invalid polarity: ${ln.polarity}`);
    }
    totalLines++;
  }
  if (kw === 1 || kw === 2) {
    if (!h.extraLine || !h.extraLine.haoTuVi || !h.extraLine.modernAdviceVi) {
      throw new Error(`Hexagram #${kw} missing extraLine (Dụng Cửu / Dụng Lục)`);
    }
    totalExtra++;
  }
}

const payload = {
  schemaVersion: '1.0.0',
  sourceLicense: 'Public Domain (Classical Chinese Zhouyi 周易) + Clean-Room Apache-2.0/Public-Domain Vietnamese Synthesis',
  hexagramCount: all.length,
  lineCount: totalLines,
  extraLineCount: totalExtra,
  hexagrams: all,
};

const checkMode = process.argv.includes('--check');
const serialized = JSON.stringify(payload, null, 2) + '\n';
if (checkMode) {
  if (!fs.existsSync(outPath)) {
    throw new Error(`Missing compiled ${outPath}; run node kb/compile_zhouyi.mjs`);
  }
  const existing = fs.readFileSync(outPath, 'utf8').replace(/\r\n/g, '\n');
  if (existing !== serialized) {
    throw new Error(`zhouyi_64.json is out of sync with src/zhouyi/*.json`);
  }
  console.log(`Zhouyi 64-hexagram check PASSED (${all.length} hexagrams, ${totalLines} lines, ${totalExtra} extra lines)`);
} else {
  fs.writeFileSync(outPath, serialized, 'utf8');
  console.log(`Compiled ${outPath} (${all.length} hexagrams, ${totalLines} lines, ${totalExtra} extra lines, ${(Buffer.byteLength(serialized) / 1024).toFixed(1)} KB)`);
}
