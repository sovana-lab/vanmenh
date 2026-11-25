#!/usr/bin/env node
/**
 * VẬN MỆNH — Deterministic Knowledge Base Compiler & Validator
 * Zero external dependencies · Pure Node.js ESM
 *
 * Compiles >= 550 clean-room Vietnamese multi-silo rules across 7 chunks into
 * `vanmenh/kb/vanmenh_rules.json` + `vanmenh/kb/chunks/*.json` and validates
 * 100% compatibility with `@sovana/solver` & `< 280 KB` lazy-chunk limits.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildCat1ChinhTinhRules } from './src/cat1_chinh_tinh.mjs';
import { buildCat2CachCucRules } from './src/cat2_cach_cuc.mjs';
import { buildCat2bToanThu49Rules } from './src/cat2b_toan_thu_49.mjs';
import { buildCat3BaziDieuHauRules } from './src/cat3_bazi_dieu_hau.mjs';
import { buildCat3bBaziClassicsRules } from './src/cat3b_bazi_classics.mjs';
import { buildCat4CrossSiloRules } from './src/cat4_cross_silo.mjs';
import { buildCat5LiuyaoRules } from './src/cat5_liuyao.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.join(__dirname, 'vanmenh_rules.json');
const CHUNKS_DIR = path.join(__dirname, 'chunks');
const LAZY_PATH = path.join(__dirname, 'lazy.ts');
const MAX_CHUNK_BYTES = 260_000;
const MIN_RULES_FLOOR = 550;

const VALID_SILOS = new Set(['nam-phai', 'toan-thu', 'bazi', 'liuyao', 'cross']);
const VALID_ZIWEI_SILOS = new Set(['nam-phai', 'toan-thu']);
const VALID_CLASSICAL_STATUS = new Set(['verified', 'unreachable', 'disputed']);
const VALID_DOMAINS = new Set([
  'menh',
  'quan',
  'tai',
  'phu_the',
  'tat_ach',
  'phuc',
  'dien',
  'thien_di',
]);
const VALID_POLARITIES = new Set(['CAT', 'HUNG', 'TRUNG']);
const VALID_PALACES = new Set([
  'Mệnh',
  'Thân',
  'Huynh Đệ',
  'Phu Thê',
  'Tử Tức',
  'Tài Bạch',
  'Tật Ách',
  'Thiên Di',
  'Nô Bộc',
  'Giao Hữu',
  'Quan Lộc',
  'Điền Trạch',
  'Phúc Đức',
  'Phụ Mẫu',
]);
const VALID_RELATIVE_RELATIONS = new Set(['opposite', 'prev', 'next', 'nhi_hop']);
const VALID_SIHUA = new Set(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']);
const VALID_FLAGS = new Set(['tuanTrung', 'trietLo']);
const VALID_BRIGHTNESS = new Set(['Miếu', 'Vượng', 'Đắc', 'Lợi', 'Bình', 'Bất', 'Hãm']);
const VALID_BAZI_STRENGTH = new Set(['THAN_VUONG', 'THAN_NHUOC', 'CAN_BANG']);
const VALID_TEN_GODS = new Set([
  'Tỷ Kiên',
  'Kiếp Tài',
  'Thực Thần',
  'Thương Quan',
  'Thiên Tài',
  'Chính Tài',
  'Thất Sát',
  'Chính Quan',
  'Thiên Ấn',
  'Chính Ấn',
]);
const VALID_LIUYAO_RELATIONS = new Set([
  'UNG_SINH_THE',
  'THE_SINH_UNG',
  'UNG_KHAC_THE',
  'THE_KHAC_UNG',
  'TY_HOA',
]);
const VALID_LIUYAO_FLAGS = new Set([
  'theTuanKhong',
  'theNguyetPha',
  'ungTuanKhong',
  'ungNguyetPha',
  'theDong',
  'ungDong',
  'hoaTienThan',
  'hoaThoaiThan',
  'hoaHoiDauSinh',
  'hoaHoiDauKhac',
  'theVuongTuong',
  'theHuuTu',
  'hasPhucThan',
  'phiSinhPhuc',
  'phiKhacPhuc',
  'phiLamKhongPha',
  'theAmDong',
]);

function validateOptionalSilo(ast, rule) {
  if (ast.silo !== undefined && !VALID_ZIWEI_SILOS.has(ast.silo)) {
    throw new Error(`[${rule.id}] ${ast.op} invalid silo override: ${ast.silo}`);
  }
}

function validateConditionAST(ast, rule, ruleMap) {
  if (!ast || typeof ast !== 'object' || Array.isArray(ast)) {
    throw new Error(`[${rule.id}] Invalid ConditionAST node: ${JSON.stringify(ast)}`);
  }

  switch (ast.op) {
    case 'star_in_palace':
    case 'star_in_tam_phuong': {
      validateOptionalSilo(ast, rule);
      if (typeof ast.star !== 'string' || ast.star.trim().length === 0) {
        throw new Error(`[${rule.id}] ${ast.op} requires non-empty star`);
      }
      if (!VALID_PALACES.has(ast.palace)) {
        throw new Error(`[${rule.id}] ${ast.op} invalid palace: ${ast.palace}`);
      }
      break;
    }
    case 'star_brightness_in': {
      validateOptionalSilo(ast, rule);
      if (typeof ast.star !== 'string' || ast.star.trim().length === 0) {
        throw new Error(`[${rule.id}] star_brightness_in requires non-empty star`);
      }
      if (ast.palace !== undefined && ast.palace !== null && ast.palace !== '') {
        if (!VALID_PALACES.has(ast.palace)) {
          throw new Error(`[${rule.id}] star_brightness_in invalid palace: ${ast.palace}`);
        }
      }
      if (!Array.isArray(ast.levels) || ast.levels.length === 0) {
        throw new Error(`[${rule.id}] star_brightness_in requires non-empty levels[]`);
      }
      for (const lvl of ast.levels) {
        if (!VALID_BRIGHTNESS.has(lvl)) {
          throw new Error(`[${rule.id}] star_brightness_in invalid level: ${lvl}`);
        }
      }
      break;
    }
    case 'sihua_in_palace': {
      validateOptionalSilo(ast, rule);
      if (!VALID_SIHUA.has(ast.transform)) {
        throw new Error(`[${rule.id}] sihua_in_palace invalid transform: ${ast.transform}`);
      }
      if (!VALID_PALACES.has(ast.palace)) {
        throw new Error(`[${rule.id}] sihua_in_palace invalid palace: ${ast.palace}`);
      }
      break;
    }
    case 'palace_has_flag': {
      validateOptionalSilo(ast, rule);
      if (!VALID_PALACES.has(ast.palace)) {
        throw new Error(`[${rule.id}] palace_has_flag invalid palace: ${ast.palace}`);
      }
      if (!VALID_FLAGS.has(ast.flag)) {
        throw new Error(`[${rule.id}] palace_has_flag invalid flag: ${ast.flag}`);
      }
      break;
    }
    case 'palace_branch_in': {
      validateOptionalSilo(ast, rule);
      if (!VALID_PALACES.has(ast.palace)) {
        throw new Error(`[${rule.id}] palace_branch_in invalid palace: ${ast.palace}`);
      }
      if (
        !Array.isArray(ast.branches) ||
        ast.branches.length === 0 ||
        !ast.branches.every((b) => Number.isInteger(b) && b >= 0 && b <= 11)
      ) {
        throw new Error(`[${rule.id}] palace_branch_in requires branches in 0..11`);
      }
      break;
    }
    case 'star_in_relative_palace': {
      validateOptionalSilo(ast, rule);
      if (typeof ast.star !== 'string' || ast.star.trim().length === 0) {
        throw new Error(`[${rule.id}] star_in_relative_palace requires non-empty star`);
      }
      if (!VALID_PALACES.has(ast.palace)) {
        throw new Error(`[${rule.id}] star_in_relative_palace invalid palace: ${ast.palace}`);
      }
      if (!VALID_RELATIVE_RELATIONS.has(ast.relation)) {
        throw new Error(`[${rule.id}] star_in_relative_palace invalid relation: ${ast.relation}`);
      }
      break;
    }
    case 'palace_major_count': {
      validateOptionalSilo(ast, rule);
      if (!VALID_PALACES.has(ast.palace)) {
        throw new Error(`[${rule.id}] palace_major_count invalid palace: ${ast.palace}`);
      }
      if (ast.exact !== undefined && (!Number.isInteger(ast.exact) || ast.exact < 0)) {
        throw new Error(`[${rule.id}] palace_major_count invalid exact: ${ast.exact}`);
      }
      if (ast.min !== undefined && (!Number.isInteger(ast.min) || ast.min < 0)) {
        throw new Error(`[${rule.id}] palace_major_count invalid min: ${ast.min}`);
      }
      if (ast.max !== undefined && (!Number.isInteger(ast.max) || ast.max < 0)) {
        throw new Error(`[${rule.id}] palace_major_count invalid max: ${ast.max}`);
      }
      if (ast.exact === undefined && ast.min === undefined && ast.max === undefined) {
        throw new Error(`[${rule.id}] palace_major_count requires exact, min, or max`);
      }
      break;
    }
    case 'palace_star_count_in': {
      validateOptionalSilo(ast, rule);
      if (!VALID_PALACES.has(ast.palace)) {
        throw new Error(`[${rule.id}] palace_star_count_in invalid palace: ${ast.palace}`);
      }
      if (
        !Array.isArray(ast.stars) ||
        ast.stars.length === 0 ||
        !ast.stars.every((s) => typeof s === 'string' && s.trim().length > 0)
      ) {
        throw new Error(`[${rule.id}] palace_star_count_in requires non-empty stars[]`);
      }
      if (!Number.isInteger(ast.min) || ast.min < 0) {
        throw new Error(`[${rule.id}] palace_star_count_in requires non-negative integer min`);
      }
      if (ast.max !== undefined && (!Number.isInteger(ast.max) || ast.max < ast.min)) {
        throw new Error(`[${rule.id}] palace_star_count_in invalid max: ${ast.max}`);
      }
      break;
    }
    case 'star_co_located': {
      validateOptionalSilo(ast, rule);
      if (
        !Array.isArray(ast.stars) ||
        ast.stars.length === 0 ||
        !ast.stars.every((s) => typeof s === 'string' && s.trim().length > 0)
      ) {
        throw new Error(`[${rule.id}] star_co_located requires non-empty stars[]`);
      }
      if (ast.palace !== undefined && ast.palace !== null && ast.palace !== '') {
        if (!VALID_PALACES.has(ast.palace)) {
          throw new Error(`[${rule.id}] star_co_located invalid palace: ${ast.palace}`);
        }
      }
      break;
    }
    case 'vo_chinh_dieu': {
      validateOptionalSilo(ast, rule);
      if (!VALID_PALACES.has(ast.palace)) {
        throw new Error(`[${rule.id}] vo_chinh_dieu invalid palace: ${ast.palace}`);
      }
      if (typeof ast.value !== 'boolean') {
        throw new Error(`[${rule.id}] vo_chinh_dieu requires boolean value`);
      }
      break;
    }
    case 'tam_khong_in_tam_phuong': {
      validateOptionalSilo(ast, rule);
      if (!VALID_PALACES.has(ast.palace)) {
        throw new Error(`[${rule.id}] tam_khong_in_tam_phuong invalid palace: ${ast.palace}`);
      }
      if (!Number.isInteger(ast.minCount) || ast.minCount < 1 || ast.minCount > 4) {
        throw new Error(`[${rule.id}] tam_khong_in_tam_phuong requires minCount in 1..4`);
      }
      break;
    }
    case 'thai_tue_tu_linh': {
      validateOptionalSilo(ast, rule);
      if (ast.scope !== 'tam_hop' && ast.scope !== 'tam_phuong') {
        throw new Error(`[${rule.id}] thai_tue_tu_linh invalid scope: ${ast.scope}`);
      }
      break;
    }
    case 'year_stem_in':
    case 'day_stem_in': {
      if (
        !Array.isArray(ast.stems) ||
        ast.stems.length === 0 ||
        !ast.stems.every((s) => Number.isInteger(s) && s >= 0 && s <= 9)
      ) {
        throw new Error(`[${rule.id}] ${ast.op} requires stems in 0..9`);
      }
      break;
    }
    case 'month_branch_in': {
      if (
        !Array.isArray(ast.branches) ||
        ast.branches.length === 0 ||
        !ast.branches.every((b) => Number.isInteger(b) && b >= 0 && b <= 11)
      ) {
        throw new Error(`[${rule.id}] month_branch_in requires branches in 0..11`);
      }
      break;
    }
    case 'bazi_strength_is': {
      if (!VALID_BAZI_STRENGTH.has(ast.value)) {
        throw new Error(`[${rule.id}] bazi_strength_is invalid value: ${ast.value}`);
      }
      break;
    }
    case 'bazi_has_ten_god': {
      if (!VALID_TEN_GODS.has(ast.tenGod)) {
        throw new Error(`[${rule.id}] bazi_has_ten_god invalid tenGod: ${ast.tenGod}`);
      }
      break;
    }
    case 'liuyao_has_moving': {
      if (typeof ast.value !== 'boolean') {
        throw new Error(`[${rule.id}] liuyao_has_moving requires boolean value`);
      }
      break;
    }
    case 'liuyao_the_ung_relation': {
      if (!VALID_LIUYAO_RELATIONS.has(ast.relation)) {
        throw new Error(`[${rule.id}] liuyao_the_ung_relation invalid relation: ${ast.relation}`);
      }
      break;
    }
    case 'liuyao_state_flag': {
      if (!VALID_LIUYAO_FLAGS.has(ast.flag)) {
        throw new Error(`[${rule.id}] liuyao_state_flag invalid flag: ${ast.flag}`);
      }
      break;
    }
    case 'derived_node': {
      const target = ruleMap.get(ast.nodeId);
      if (!target) {
        throw new Error(`[${rule.id}] derived_node references unknown rule ${ast.nodeId}`);
      }
      if (target.stratum >= rule.stratum) {
        throw new Error(
          `[${rule.id}] Stratified DAG violation: stratum ${rule.stratum} cannot depend on ${ast.nodeId} (stratum ${target.stratum})`
        );
      }
      break;
    }
    case 'and':
    case 'or': {
      if (!Array.isArray(ast.args) || ast.args.length < 2) {
        throw new Error(`[${rule.id}] ${ast.op} requires >= 2 args`);
      }
      for (const child of ast.args) {
        validateConditionAST(child, rule, ruleMap);
      }
      break;
    }
    case 'not': {
      validateConditionAST(ast.arg, rule, ruleMap);
      break;
    }
    default:
      throw new Error(`[${rule.id}] Unsupported ConditionAST op: ${ast.op}`);
  }
}

export function compileVanmenhKB() {
  const cat1 = buildCat1ChinhTinhRules();
  const cat2 = buildCat2CachCucRules();
  const cat2b = buildCat2bToanThu49Rules();
  const cat3 = buildCat3BaziDieuHauRules();
  const cat3b = buildCat3bBaziClassicsRules();
  const cat4 = buildCat4CrossSiloRules();
  const cat5 = buildCat5LiuyaoRules();

  const allRules = [...cat1, ...cat2, ...cat2b, ...cat3, ...cat3b, ...cat4, ...cat5];

  if (allRules.length < MIN_RULES_FLOOR) {
    throw new Error(`Expected >= ${MIN_RULES_FLOOR} rules, got ${allRules.length}`);
  }

  const ruleMap = new Map();
  const seenClaims = new Set();

  for (const rule of allRules) {
    if (typeof rule.id !== 'string' || rule.id.length === 0) {
      throw new Error('Rule missing id');
    }
    if (ruleMap.has(rule.id)) {
      throw new Error(`Duplicate rule id: ${rule.id}`);
    }
    ruleMap.set(rule.id, rule);

    if (!VALID_SILOS.has(rule.silo)) {
      throw new Error(`[${rule.id}] Invalid silo: ${rule.silo}`);
    }
    if (!Number.isInteger(rule.stratum) || rule.stratum < 1 || rule.stratum > 3) {
      throw new Error(`[${rule.id}] Invalid stratum: ${rule.stratum}`);
    }
    if (!VALID_DOMAINS.has(rule.domain)) {
      throw new Error(`[${rule.id}] Invalid domain: ${rule.domain}`);
    }
    if (!VALID_POLARITIES.has(rule.polarity)) {
      throw new Error(`[${rule.id}] Invalid polarity: ${rule.polarity}`);
    }
    if (typeof rule.claimVi !== 'string' || rule.claimVi.trim().length < 30) {
      throw new Error(`[${rule.id}] claimVi too short or missing`);
    }
    if (seenClaims.has(rule.claimVi.trim())) {
      throw new Error(`[${rule.id}] Duplicate non-distinct claimVi detected: ${rule.id}`);
    }
    seenClaims.add(rule.claimVi.trim());

    if (typeof rule.actionableAdviceVi !== 'string' || rule.actionableAdviceVi.trim().length < 25) {
      throw new Error(`[${rule.id}] actionableAdviceVi too short or missing`);
    }
    if (typeof rule.classicalSource !== 'string' || rule.classicalSource.trim().length < 10) {
      throw new Error(`[${rule.id}] classicalSource too short or missing`);
    }

    if (
      rule.hanziOriginal !== undefined &&
      (typeof rule.hanziOriginal !== 'string' || rule.hanziOriginal.trim().length === 0)
    ) {
      throw new Error(`[${rule.id}] hanziOriginal must be a non-empty string when present`);
    }
    if (
      rule.hanViet !== undefined &&
      (typeof rule.hanViet !== 'string' || rule.hanViet.trim().length === 0)
    ) {
      throw new Error(`[${rule.id}] hanViet must be a non-empty string when present`);
    }
    if (
      rule.literalMeaningVi !== undefined &&
      (typeof rule.literalMeaningVi !== 'string' || rule.literalMeaningVi.trim().length === 0)
    ) {
      throw new Error(`[${rule.id}] literalMeaningVi must be a non-empty string when present`);
    }
    if (
      rule.rarityPct !== undefined &&
      (typeof rule.rarityPct !== 'number' || !Number.isFinite(rule.rarityPct) || rule.rarityPct < 0 || rule.rarityPct > 100)
    ) {
      throw new Error(`[${rule.id}] rarityPct must be finite in 0..100`);
    }
    if (
      rule.frequencyBps !== undefined &&
      (!Number.isInteger(rule.frequencyBps) || rule.frequencyBps < 0 || rule.frequencyBps > 10000)
    ) {
      throw new Error(`[${rule.id}] frequencyBps must be integer in 0..10000`);
    }
    if (rule.classicalStatus !== undefined && !VALID_CLASSICAL_STATUS.has(rule.classicalStatus)) {
      throw new Error(`[${rule.id}] Invalid classicalStatus: ${rule.classicalStatus}`);
    }
  }

  // Second pass: validate all ConditionAST trees & stratified DAG acyclicity
  for (const rule of allRules) {
    validateConditionAST(rule.when, rule, ruleMap);
  }

  return {
    rules: allRules,
    chunks: {
      cat1_chinh_tinh: cat1,
      cat2_cach_cuc: cat2,
      cat2b_toan_thu_49: cat2b,
      cat3_bazi_dieu_hau: cat3,
      cat3b_bazi_classics: cat3b,
      cat4_cross_silo: cat4,
      cat5_liuyao: cat5,
    },
    stats: {
      total: allRules.length,
      cat1ChinhTinh: cat1.length,
      cat2CachCuc: cat2.length,
      cat2bToanThu49: cat2b.length,
      cat3BaziDieuHau: cat3.length,
      cat3bBaziClassics: cat3b.length,
      cat4CrossSilo: cat4.length,
      cat5Liuyao: cat5.length,
    },
  };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCli) {
  const checkOnly = process.argv.includes('--check');
  const { rules, chunks, stats } = compileVanmenhKB();
  const serialized = JSON.stringify(rules, null, 2) + '\n';
  const chunkEntries = Object.entries(chunks);

  for (const [chunkName, chunkRules] of chunkEntries) {
    const chunkJson = JSON.stringify(chunkRules) + '\n';
    const chunkBytes = Buffer.byteLength(chunkJson, 'utf8');
    if (chunkBytes > MAX_CHUNK_BYTES) {
      console.error(
        `ERROR: KB chunk ${chunkName}.json is ${chunkBytes} bytes > MAX_CHUNK_BYTES (${MAX_CHUNK_BYTES})!`
      );
      process.exit(1);
    }
  }

  if (checkOnly) {
    const existing = fs.readFileSync(OUTPUT_PATH, 'utf8');
    if (existing !== serialized) {
      console.error('ERROR: vanmenh_rules.json is out of sync with compile_kb.mjs!');
      process.exit(1);
    }
    const lazySource = fs.readFileSync(LAZY_PATH, 'utf8');
    for (const [chunkName, chunkRules] of chunkEntries) {
      const expectedImport = `./chunks/${chunkName}.json`;
      if (!lazySource.includes(expectedImport)) {
        console.error(`ERROR: kb/lazy.ts is missing import for ${expectedImport}!`);
        process.exit(1);
      }
      const chunkPath = path.join(CHUNKS_DIR, `${chunkName}.json`);
      if (!fs.existsSync(chunkPath)) {
        console.error(`ERROR: Missing KB chunk ${chunkPath}!`);
        process.exit(1);
      }
      const expectedChunk = JSON.stringify(chunkRules) + '\n';
      const existingChunk = fs.readFileSync(chunkPath, 'utf8');
      if (existingChunk !== expectedChunk) {
        console.error(`ERROR: KB chunk ${chunkPath} is out of sync with compile_kb.mjs!`);
        process.exit(1);
      }
      const chunkBytes = Buffer.byteLength(existingChunk, 'utf8');
      if (chunkBytes > MAX_CHUNK_BYTES) {
        console.error(
          `ERROR: KB chunk ${chunkPath} is ${chunkBytes} bytes > MAX_CHUNK_BYTES (${MAX_CHUNK_BYTES})!`
        );
        process.exit(1);
      }
    }
    console.log(`[vanmenh-kb] VALIDATED OK — ${stats.total} deterministic rules in sync:`, stats);
  } else {
    fs.writeFileSync(OUTPUT_PATH, serialized, 'utf8');
    fs.mkdirSync(CHUNKS_DIR, { recursive: true });
    for (const [chunkName, chunkRules] of chunkEntries) {
      const chunkPath = path.join(CHUNKS_DIR, `${chunkName}.json`);
      fs.writeFileSync(chunkPath, JSON.stringify(chunkRules) + '\n', 'utf8');
    }
    console.log(
      `[vanmenh-kb] COMPILED ${stats.total} rules -> ${OUTPUT_PATH} + ${chunkEntries.length} chunks`,
      stats
    );
  }
}
