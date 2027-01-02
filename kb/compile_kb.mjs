#!/usr/bin/env node
/**
 * VẬN MỆNH — Deterministic Knowledge Base Compiler & Validator
 * Zero external dependencies · Pure Node.js ESM
 *
 * Compiles >= 1,500 clean-room Vietnamese multi-silo rules across 15 chunks into
 * `vanmenh/kb/vanmenh_rules.json` + `vanmenh/kb/chunks/*.json` and validates
 * 100% compatibility with `sovana-solver` & `< 260 KB` lazy-chunk limits.
 */

import { reviewSource } from './src/source-review.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { buildCat1ChinhTinhRules } from './src/cat1_chinh_tinh.mjs';
import { buildCat1bChinhTinhFull12Rules } from './src/cat1b_chinh_tinh_full12.mjs';
import { buildCat1cToanThu12PalaceRules } from './src/cat1c_toan_thu_12palace.mjs';
import { buildCat1dSongTinh144Rules } from './src/cat1d_song_tinh_144.mjs';
import { buildCat1eTuHoa12PalaceRules } from './src/cat1e_tu_hoa_12palace.mjs';
import { buildCat1fPhuTinh12PalaceARules } from './src/cat1f_phu_tinh_12palace_a.mjs';
import { buildCat1gPhuTinh12PalaceBRules } from './src/cat1g_phu_tinh_12palace_b.mjs';
import { buildCat1hTuHoaTamHop40Rules } from './src/cat1h_tu_hoa_tam_hop_40.mjs';
import { buildCat1iZhongzhou60TinhHeRules } from './src/cat1i_zhongzhou_60_tinh_he.mjs';
import { buildCat1jBacPhaiPhiTinhRules } from './src/cat1j_bac_phai_phi_tinh.mjs';
import { buildCat1jBacPhaiPhiTinhExpandedRules } from './src/cat1j_bac_phai_phi_tinh_expanded.mjs';
import { buildCat1kNamPhaiBooksSynthesisRules } from './src/cat1k_namphai_books_synthesis.mjs';
import { buildCat2CachCucRules } from './src/cat2_cach_cuc.mjs';
import { buildCat2bToanThu49Rules } from './src/cat2b_toan_thu_49.mjs';
import { buildCat3BaziDieuHauRules } from './src/cat3_bazi_dieu_hau.mjs';
import { buildCat3bBaziClassicsRules } from './src/cat3b_bazi_classics.mjs';
import { buildCat3cBaziLucThanRules } from './src/cat3c_bazi_luc_than.mjs';
import { buildCat4CrossSiloRules } from './src/cat4_cross_silo.mjs';
import { buildCat4bCrossSilo12PalaceRules } from './src/cat4b_cross_silo_12palace.mjs';
import { buildCat5LiuyaoRules } from './src/cat5_liuyao.mjs';
import { buildCat6MaiHoaVanSuRules } from './src/cat6_mai_hoa_van_su.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.join(__dirname, 'vanmenh_rules.json');
const RARITY_PATH = path.join(__dirname, 'kb_empirical_rarity.json');
const CHUNKS_DIR = path.join(__dirname, 'chunks');
const LAZY_PATH = path.join(__dirname, 'lazy.ts');
const MAX_CHUNK_BYTES = 260_000;
const MIN_RULES_FLOOR = 1500;
const KNOWLEDGE_CORPUS_DIRS = [
  path.resolve(__dirname, '../../knowledge/public-domain-classics/markdown'),
  path.resolve(__dirname, '../../knowledge/vn-namphai-reference/markdown'),
];
const MD_SOURCE_REF_RE = /([a-z0-9_.-]+\.md)(?::(\d+))?/gi;
const UNVERIFIED_SOURCE_RE = /chưa đối chiếu nguyên văn/i;

const FOREIGN_SCRIPT_RE =
  /[\u4e00-\u9fff\u3400-\u4dbf\uac00-\ud7af\u1100-\u11ff\u3040-\u30ff\u0400-\u04ff]/u;

const VALID_SILOS = new Set(['nam-phai', 'toan-thu', 'bac-phai-phi-tinh', 'bazi', 'liuyao', 'cross']);
const VALID_SUB_TRADITIONS = new Set([
  'tan-bien',
  'thien-luong',
  'nguyen-phat-loc',
  'zhongzhou-tam-hop',
  'zhongzhou-tu-hoa',
  'ao-bi-1992',
  'kham-thien-phi-tinh',
  'hi-di-hoc',
  'mai-hoa-van-su',
]);
const BAC_PHAI_18_CORE_STARS = new Set([
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);
const VALID_ZIWEI_SILOS = new Set(['nam-phai', 'toan-thu', 'bac-phai-phi-tinh']);
const VALID_CLASSICAL_STATUS = new Set(['verified', 'editorial_synthesis', 'unreachable', 'disputed']);
const VALID_DOMAINS = new Set([
  'menh',
  'quan',
  'tai',
  'phu_the',
  'tat_ach',
  'phuc',
  'dien',
  'thien_di',
  'huynh_de',
  'tu_tuc',
  'no_boc',
  'phu_mau',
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

const VALID_PHI_CUNG_MODES = new Set(['NHAP_CUNG', 'XUNG_CHIEU', 'ANY']);
const VALID_TU_HOA_DIRS = new Set(['LY_TAM', 'HUONG_TAM', 'SONG_TU_HOA', 'ANY']);
const VALID_PALACE_GROUPS = new Set(['LUC_NOI_CUNG', 'LUC_NGOAI_CUNG']);
const VALID_LIUYAO_TARGETS = new Set(['THE', 'UNG', 'DUNG_THAN', 'MOVING', 'ANY']);
const VALID_LIUYAO_DIAGNOSTICS = new Set([
  'TUAN_KHONG_CHAN',
  'TUAN_KHONG_GIA',
  'NGUYET_PHA_BROKEN',
  'NGUYET_PHA_RESCUED',
  'AM_DONG',
  'NHAT_PHA',
  'DONG_TAN',
  'HOA_TIEN_THAN',
  'HOA_THOAI_THAN',
  'HOA_HOI_DAU_SINH',
  'HOA_HOI_DAU_KHAC',
  'HOA_MO',
  'HOA_TUYET',
]);
const VALID_LIUYAO_DUNG_THAN_SOURCES = new Set(['HEXAGRAM_LINE', 'NHAT_NGUYET', 'PHUC_THAN']);
const VALID_LIUYAO_PHUC_STATUS = new Set(['HUU_DUNG', 'VO_DUNG']);
const VALID_LIUYAO_HEX_FLAGS = new Set([
  'QUE_LUC_HOP',
  'QUE_LUC_XUNG',
  'HOA_LUC_HOP',
  'HOA_LUC_XUNG',
  'XUNG_HOA_HOP',
  'HOP_HOA_XUNG',
  'PHAN_NGAM',
  'PHUC_NGAM',
  'DU_HON',
  'QUY_HON',
  'TINH_QUAI',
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
    case 'palace_flies_sihua_to': {
      validateOptionalSilo(ast, rule);
      if (!VALID_PALACES.has(ast.fromPalace)) {
        throw new Error(`[${rule.id}] palace_flies_sihua_to invalid fromPalace: ${ast.fromPalace}`);
      }
      if (!VALID_PALACES.has(ast.toPalace)) {
        throw new Error(`[${rule.id}] palace_flies_sihua_to invalid toPalace: ${ast.toPalace}`);
      }
      if (!VALID_SIHUA.has(ast.transform)) {
        throw new Error(`[${rule.id}] palace_flies_sihua_to invalid transform: ${ast.transform}`);
      }
      if (ast.mode !== undefined && !VALID_PHI_CUNG_MODES.has(ast.mode)) {
        throw new Error(`[${rule.id}] palace_flies_sihua_to invalid mode: ${ast.mode}`);
      }
      break;
    }
    case 'palace_has_tu_hoa': {
      validateOptionalSilo(ast, rule);
      if (!VALID_PALACES.has(ast.palace)) {
        throw new Error(`[${rule.id}] palace_has_tu_hoa invalid palace: ${ast.palace}`);
      }
      if (ast.direction !== undefined && !VALID_TU_HOA_DIRS.has(ast.direction)) {
        throw new Error(`[${rule.id}] palace_has_tu_hoa invalid direction: ${ast.direction}`);
      }
      if (ast.transform !== undefined && !VALID_SIHUA.has(ast.transform)) {
        throw new Error(`[${rule.id}] palace_has_tu_hoa invalid transform: ${ast.transform}`);
      }
      break;
    }
    case 'lai_nhan_cung_in': {
      validateOptionalSilo(ast, rule);
      if (ast.palaces !== undefined) {
        if (!Array.isArray(ast.palaces) || ast.palaces.length === 0 || !ast.palaces.every((p) => VALID_PALACES.has(p))) {
          throw new Error(`[${rule.id}] lai_nhan_cung_in invalid palaces`);
        }
      }
      if (ast.palaceGroup !== undefined && !VALID_PALACE_GROUPS.has(ast.palaceGroup)) {
        throw new Error(`[${rule.id}] lai_nhan_cung_in invalid palaceGroup: ${ast.palaceGroup}`);
      }
      if (ast.palaces === undefined && ast.palaceGroup === undefined) {
        throw new Error(`[${rule.id}] lai_nhan_cung_in requires palaces or palaceGroup`);
      }
      break;
    }
    case 'liuyao_line_diagnostic': {
      if (!VALID_LIUYAO_TARGETS.has(ast.target)) {
        throw new Error(`[${rule.id}] liuyao_line_diagnostic invalid target: ${ast.target}`);
      }
      if (!VALID_LIUYAO_DIAGNOSTICS.has(ast.diagnostic)) {
        throw new Error(`[${rule.id}] liuyao_line_diagnostic invalid diagnostic: ${ast.diagnostic}`);
      }
      break;
    }
    case 'liuyao_dung_than_status': {
      if (ast.source !== undefined && !VALID_LIUYAO_DUNG_THAN_SOURCES.has(ast.source)) {
        throw new Error(`[${rule.id}] liuyao_dung_than_status invalid source: ${ast.source}`);
      }
      if (ast.isLuongHien !== undefined && typeof ast.isLuongHien !== 'boolean') {
        throw new Error(`[${rule.id}] liuyao_dung_than_status isLuongHien must be boolean`);
      }
      if (ast.phucStatus !== undefined && !VALID_LIUYAO_PHUC_STATUS.has(ast.phucStatus)) {
        throw new Error(`[${rule.id}] liuyao_dung_than_status invalid phucStatus: ${ast.phucStatus}`);
      }
      break;
    }
    case 'liuyao_hexagram_flag': {
      if (!VALID_LIUYAO_HEX_FLAGS.has(ast.flag)) {
        throw new Error(`[${rule.id}] liuyao_hexagram_flag invalid flag: ${ast.flag}`);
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

function loadEmpiricalRarityMap() {
  if (!fs.existsSync(RARITY_PATH)) {
    return { meta: null, rules: {} };
  }
  const parsed = JSON.parse(fs.readFileSync(RARITY_PATH, 'utf8'));
  return {
    meta: parsed.meta ?? null,
    rules: parsed.rules && typeof parsed.rules === 'object' ? parsed.rules : {},
  };
}

function applyEmpiricalRarity(chunkRules, rarityById) {
  return chunkRules.map((rule) => {
    const cal = rarityById[rule.id];
    if (!cal) return rule;
    return {
      ...rule,
      rarityPct: cal.rarityPct,
      frequencyBps: cal.frequencyBps,
    };
  });
}

export function compileVanmenhKB({ requireCalibratedRarity = false } = {}) {
  const { meta: rarityMeta, rules: rarityById } = loadEmpiricalRarityMap();

  const cat1 = applyEmpiricalRarity(buildCat1ChinhTinhRules(), rarityById);
  const cat1b = applyEmpiricalRarity(buildCat1bChinhTinhFull12Rules(), rarityById);
  const cat1c = applyEmpiricalRarity(buildCat1cToanThu12PalaceRules(), rarityById);
  const cat1d = applyEmpiricalRarity(buildCat1dSongTinh144Rules(), rarityById);
  const cat1e = applyEmpiricalRarity(buildCat1eTuHoa12PalaceRules(), rarityById);
  const cat1f = applyEmpiricalRarity(buildCat1fPhuTinh12PalaceARules(), rarityById);
  const cat1g = applyEmpiricalRarity(buildCat1gPhuTinh12PalaceBRules(), rarityById);
  const cat1h = applyEmpiricalRarity(buildCat1hTuHoaTamHop40Rules(), rarityById);
  const cat1i = applyEmpiricalRarity(buildCat1iZhongzhou60TinhHeRules(), rarityById);
  const cat1j = applyEmpiricalRarity(buildCat1jBacPhaiPhiTinhRules(), rarityById);
  const cat1jExp = applyEmpiricalRarity(buildCat1jBacPhaiPhiTinhExpandedRules(), rarityById);
  const cat1k = applyEmpiricalRarity(buildCat1kNamPhaiBooksSynthesisRules(), rarityById);
  const cat2 = applyEmpiricalRarity(buildCat2CachCucRules(), rarityById);
  const cat2b = applyEmpiricalRarity(buildCat2bToanThu49Rules(), rarityById);
  const cat3 = applyEmpiricalRarity(buildCat3BaziDieuHauRules(), rarityById);
  const cat3b = applyEmpiricalRarity(buildCat3bBaziClassicsRules(), rarityById);
  const cat3c = applyEmpiricalRarity(buildCat3cBaziLucThanRules(), rarityById);
  const cat4 = applyEmpiricalRarity(buildCat4CrossSiloRules(), rarityById);
  const cat4b = applyEmpiricalRarity(buildCat4bCrossSilo12PalaceRules(), rarityById);
  const cat5 = applyEmpiricalRarity(buildCat5LiuyaoRules(), rarityById);
  const cat6 = applyEmpiricalRarity(buildCat6MaiHoaVanSuRules(), rarityById);

  const allRules = [
    ...cat1,
    ...cat1b,
    ...cat1c,
    ...cat1d,
    ...cat1e,
    ...cat1f,
    ...cat1g,
    ...cat1h,
    ...cat1i,
    ...cat1j,
    ...cat1jExp,
    ...cat1k,
    ...cat2,
    ...cat2b,
    ...cat3,
    ...cat3b,
    ...cat3c,
    ...cat4,
    ...cat4b,
    ...cat5,
    ...cat6,
  ];

  if (allRules.length < MIN_RULES_FLOOR) {
    throw new Error(`Expected >= ${MIN_RULES_FLOOR} rules, got ${allRules.length}`);
  }

  if (requireCalibratedRarity) {
    if (!rarityMeta || rarityMeta.count < 100_000) {
      throw new Error(
        `Missing or undersized kb_empirical_rarity.json (expected count >= 100000, got ${rarityMeta?.count ?? 0})`
      );
    }
    if (Array.isArray(rarityMeta.zeroHitNonUnreachable) && rarityMeta.zeroHitNonUnreachable.length > 0) {
      throw new Error(
        `kb_empirical_rarity.json has non-unreachable 0-hit rules: ${rarityMeta.zeroHitNonUnreachable.join(', ')}`
      );
    }
    if (Array.isArray(rarityMeta.unreachableWithHits) && rarityMeta.unreachableWithHits.length > 0) {
      throw new Error(
        `kb_empirical_rarity.json has unreachable rules with > 0 hits: ${rarityMeta.unreachableWithHits.join(', ')}`
      );
    }
  }

  const ruleMap = new Map();
  const seenClaims = new Set();
  let calibratedCount = 0;
  const classicalStatusCounts = {
    verified: 0,
    editorial_synthesis: 0,
    disputed: 0,
    unreachable: 0,
    untagged: 0,
  };

  const availableKnowledgeDirs = KNOWLEDGE_CORPUS_DIRS.filter((dir) => fs.existsSync(dir));
  const knowledgeLineCountCache = new Map();
  const resolveKnowledgeFile = (filename) => {
    for (const dir of availableKnowledgeDirs) {
      const candidate = path.join(dir, filename);
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
    return null;
  };
  const getKnowledgeLineCount = (filePath) => {
    if (!knowledgeLineCountCache.has(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      knowledgeLineCountCache.set(filePath, content.split(/\r?\n/).length);
    }
    return knowledgeLineCountCache.get(filePath);
  };

  for (const rule of allRules) {
    reviewSource(rule);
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
    if (rule.subTradition !== undefined && !VALID_SUB_TRADITIONS.has(rule.subTradition)) {
      throw new Error(`[${rule.id}] Invalid subTradition: ${rule.subTradition}`);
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

    for (const [fieldName, fieldVal] of [
      ['claimVi', rule.claimVi],
      ['actionableAdviceVi', rule.actionableAdviceVi],
      ['literalMeaningVi', rule.literalMeaningVi],
      ['hanViet', rule.hanViet],
    ]) {
      if (typeof fieldVal === 'string' && FOREIGN_SCRIPT_RE.test(fieldVal)) {
        throw new Error(
          `[${rule.id}] Foreign script character leak in ${fieldName}: ${fieldVal}`
        );
      }
    }

    if (
      rule.hanziOriginal !== undefined &&
      (typeof rule.hanziOriginal !== 'string' || rule.hanziOriginal.trim().length === 0)
    ) {
      throw new Error(`[${rule.id}] hanziOriginal must be a non-empty string when present`);
    }
    if (
      rule.classicalQuoteVi !== undefined &&
      (typeof rule.classicalQuoteVi !== 'string' || rule.classicalQuoteVi.trim().length === 0)
    ) {
      throw new Error(`[${rule.id}] classicalQuoteVi must be a non-empty string when present`);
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
    if (rule.rarityPct !== undefined && rule.frequencyBps !== undefined) {
      calibratedCount += 1;
    } else if (requireCalibratedRarity) {
      throw new Error(`[${rule.id}] Missing 100k empirical rarityPct/frequencyBps`);
    }
    if (rule.classicalStatus !== undefined && !VALID_CLASSICAL_STATUS.has(rule.classicalStatus)) {
      throw new Error(`[${rule.id}] Invalid classicalStatus: ${rule.classicalStatus}`);
    }

    // Zero-Fake-Citation CI Gate
    if (rule.classicalStatus === 'verified') {
      const hasHanzi = typeof rule.hanziOriginal === 'string' && rule.hanziOriginal.trim().length > 0;
      const hasQuoteVi =
        typeof rule.classicalQuoteVi === 'string' && rule.classicalQuoteVi.trim().length > 0;
      if (!hasHanzi && !hasQuoteVi) {
        throw new Error(
          `[${rule.id}] Zero-Fake-Citation CI Gate violation: classicalStatus === 'verified' requires non-empty hanziOriginal or classicalQuoteVi`
        );
      }
      if (UNVERIFIED_SOURCE_RE.test(rule.classicalSource)) {
        throw new Error(
          `[${rule.id}] Zero-Fake-Citation CI Gate violation: verified rule cannot use unverified placeholder classicalSource`
        );
      }
      if (availableKnowledgeDirs.length > 0) {
        for (const match of rule.classicalSource.matchAll(MD_SOURCE_REF_RE)) {
          const filename = match[1];
          const lineStr = match[2];
          const resolved = resolveKnowledgeFile(filename);
          if (!resolved) {
            throw new Error(
              `[${rule.id}] Zero-Fake-Citation CI Gate violation: source file "${filename}" not found in knowledge markdown corpora`
            );
          }
          if (lineStr !== undefined) {
            const lineNum = Number(lineStr);
            const maxLines = getKnowledgeLineCount(resolved);
            if (!Number.isInteger(lineNum) || lineNum < 1 || lineNum > maxLines) {
              throw new Error(
                `[${rule.id}] Zero-Fake-Citation CI Gate violation: source reference "${filename}:${lineStr}" out of range (1..${maxLines})`
              );
            }
          }
        }
      }
    }

    if (rule.classicalStatus === undefined) {
      classicalStatusCounts.untagged += 1;
    } else {
      classicalStatusCounts[rule.classicalStatus] += 1;
    }
  }

  // Second pass: validate all ConditionAST trees, stratified DAG acyclicity, and conflicting-polarity duplicates
  const canonicalAst = (val) => {
    if (Array.isArray(val)) return val.map(canonicalAst);
    if (val && typeof val === 'object') {
      const out = {};
      for (const k of Object.keys(val).sort()) {
        if (val[k] !== undefined) out[k] = canonicalAst(val[k]);
      }
      if ((out.op === 'and' || out.op === 'or') && Array.isArray(out.args)) {
        out.args = [...out.args].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
      }
      return out;
    }
    return val;
  };
  const validateBacPhaiPurity = (ast, rule) => {
    if (!ast || typeof ast !== 'object') return;
    if (Array.isArray(ast)) {
      for (const child of ast) validateBacPhaiPurity(child, rule);
      return;
    }
    if (
      ast.op === 'star_brightness_in' ||
      ast.op === 'palace_has_flag' ||
      ast.op === 'tam_khong_in_tam_phuong' ||
      ast.op === 'thai_tue_tu_linh'
    ) {
      throw new Error(`[${rule.id}] bac-phai-phi-tinh forbids AST op "${ast.op}" (no Miếu/Hãm or Tuần/Triệt)`);
    }
    if (typeof ast.star === 'string' && !BAC_PHAI_18_CORE_STARS.has(ast.star)) {
      throw new Error(`[${rule.id}] bac-phai-phi-tinh forbids non-core star "${ast.star}"`);
    }
    if (Array.isArray(ast.stars)) {
      for (const s of ast.stars) {
        if (!BAC_PHAI_18_CORE_STARS.has(s)) {
          throw new Error(`[${rule.id}] bac-phai-phi-tinh forbids non-core star "${s}"`);
        }
      }
    }
    for (const val of Object.values(ast)) {
      if (val && typeof val === 'object') validateBacPhaiPurity(val, rule);
    }
  };
  const seenAstByKey = new Map();
  for (const rule of allRules) {
    validateConditionAST(rule.when, rule, ruleMap);
    if (rule.silo === 'bac-phai-phi-tinh') {
      validateBacPhaiPurity(rule.when, rule);
      if (/Miếu|Vượng|Đắc địa|Hãm|Tuần|Triệt|Thái Tuế|Tràng Sinh|Bác Sỹ|Tả Phù|Đại Hạn|Đại vận/u.test(rule.claimVi + ' ' + rule.actionableAdviceVi)) {
        throw new Error(`[${rule.id}] bac-phai-phi-tinh prose contamination detected`);
      }
    }
    const astKey = `${rule.silo}|${rule.domain}|${JSON.stringify(canonicalAst(rule.when))}`;
    const prev = seenAstByKey.get(astKey);
    if (prev && prev.polarity !== rule.polarity) {
      throw new Error(
        `Conflicting polarity for identical (silo, domain, when) AST: ${prev.id} (${prev.polarity}) vs ${rule.id} (${rule.polarity})`
      );
    }
    if (!prev) {
      seenAstByKey.set(astKey, { id: rule.id, polarity: rule.polarity });
    }
  }

  // Third pass: validate defeater edges (schema, cross-silo isolation, and acyclic DAG)
  const defeaterAdj = new Map();
  for (const rule of allRules) {
    if (rule.defeaters === undefined) continue;
    if (!Array.isArray(rule.defeaters)) {
      throw new Error(`[${rule.id}] defeaters must be an array`);
    }
    const targets = [];
    for (const edge of rule.defeaters) {
      if (!edge || typeof edge !== 'object' || Array.isArray(edge)) {
        throw new Error(`[${rule.id}] Invalid DefeaterEdge: ${JSON.stringify(edge)}`);
      }
      if (typeof edge.targetRuleId !== 'string' || edge.targetRuleId.trim().length === 0) {
        throw new Error(`[${rule.id}] DefeaterEdge missing targetRuleId`);
      }
      if (edge.targetRuleId === rule.id) {
        throw new Error(`[${rule.id}] Self-defeat is forbidden`);
      }
      const targetRule = ruleMap.get(edge.targetRuleId);
      if (!targetRule) {
        throw new Error(`[${rule.id}] DefeaterEdge references unknown targetRuleId: ${edge.targetRuleId}`);
      }
      if (rule.silo !== 'cross' && targetRule.silo !== rule.silo) {
        throw new Error(
          `[${rule.id}] Cross-silo defeater violation: ${rule.silo} rule cannot defeat ${targetRule.silo} rule (${targetRule.id})`
        );
      }
      if (!Number.isInteger(edge.priority)) {
        throw new Error(`[${rule.id}] DefeaterEdge priority must be an integer`);
      }
      if (typeof edge.reasonVi !== 'string' || edge.reasonVi.trim().length === 0) {
        throw new Error(`[${rule.id}] DefeaterEdge missing reasonVi`);
      }
      if (FOREIGN_SCRIPT_RE.test(edge.reasonVi)) {
        throw new Error(`[${rule.id}] Foreign script character leak in DefeaterEdge reasonVi`);
      }
      if (edge.condition !== undefined) {
        validateConditionAST(edge.condition, rule, ruleMap);
      }
      targets.push(edge.targetRuleId);
    }
    if (targets.length > 0) {
      defeaterAdj.set(rule.id, targets);
    }
  }

  if (defeaterAdj.size > 0) {
    // 0 = unvisited, 1 = visiting, 2 = visited
    const dfsState = new Map();
    const visitDefeaterNode = (nodeId) => {
      dfsState.set(nodeId, 1);
      const nexts = defeaterAdj.get(nodeId) ?? [];
      for (const nextId of nexts) {
        const st = dfsState.get(nextId) ?? 0;
        if (st === 1) {
          throw new Error(`Defeater DAG cycle detected involving '${nodeId}' -> '${nextId}'`);
        }
        if (st === 0) {
          visitDefeaterNode(nextId);
        }
      }
      dfsState.set(nodeId, 2);
    };
    for (const nodeId of [...defeaterAdj.keys()].sort()) {
      if ((dfsState.get(nodeId) ?? 0) === 0) {
        visitDefeaterNode(nodeId);
      }
    }
  }

  return {
    rules: allRules,
    chunks: {
      cat1_chinh_tinh: cat1,
      cat1b_chinh_tinh_full12: cat1b,
      cat1c_toan_thu_12palace: cat1c,
      cat1d_song_tinh_144: cat1d,
      cat1e_tu_hoa_12palace: cat1e,
      cat1f_phu_tinh_12palace_a: cat1f,
      cat1g_phu_tinh_12palace_b: cat1g,
      cat1h_tu_hoa_tam_hop_40: cat1h,
      cat1i_zhongzhou_60_tinh_he: cat1i,
      cat1j_bac_phai_phi_tinh: cat1j,
      cat1j_bac_phai_phi_tinh_expanded: cat1jExp,
      cat1k_namphai_books_synthesis: cat1k,
      cat2_cach_cuc: cat2,
      cat2b_toan_thu_49: cat2b,
      cat3_bazi_dieu_hau: cat3,
      cat3b_bazi_classics: cat3b,
      cat3c_bazi_luc_than: cat3c,
      cat4_cross_silo: cat4,
      cat4b_cross_silo_12palace: cat4b,
      cat5_liuyao: cat5,
      cat6_mai_hoa_van_su: cat6,
    },
    stats: {
      total: allRules.length,
      calibratedCount,
      classicalStatusCounts,
      cat1ChinhTinh: cat1.length,
      cat1bChinhTinhFull12: cat1b.length,
      cat1cToanThu12Palace: cat1c.length,
      cat1dSongTinh144: cat1d.length,
      cat1eTuHoa12Palace: cat1e.length,
      cat1fPhuTinh12PalaceA: cat1f.length,
      cat1gPhuTinh12PalaceB: cat1g.length,
      cat1hTuHoaTamHop40: cat1h.length,
      cat1iZhongzhou60TinhHe: cat1i.length,
      cat1jBacPhaiPhiTinh: cat1j.length,
      cat1jBacPhaiPhiTinhExpanded: cat1jExp.length,
      cat1kNamPhaiBooksSynthesis: cat1k.length,
      cat2CachCuc: cat2.length,
      cat2bToanThu49: cat2b.length,
      cat3BaziDieuHau: cat3.length,
      cat3bBaziClassics: cat3b.length,
      cat3cBaziLucThan: cat3c.length,
      cat4CrossSilo: cat4.length,
      cat4bCrossSilo12Palace: cat4b.length,
      cat5Liuyao: cat5.length,
      cat6MaiHoaVanSu: cat6.length,
    },
  };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCli) {
  const checkOnly = process.argv.includes('--check');
  const { rules, chunks, stats } = compileVanmenhKB({ requireCalibratedRarity: checkOnly });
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
    // Normalize Windows CRLF checkouts (core.autocrlf) before strict LF parity check
    const existing = fs.readFileSync(OUTPUT_PATH, 'utf8').replace(/\r\n/g, '\n');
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
      const existingChunk = fs.readFileSync(chunkPath, 'utf8').replace(/\r\n/g, '\n');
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
    const c = stats.classicalStatusCounts;
    console.log(
      `[vanmenh-kb] Citation Audit: verified=${c.verified}, editorial_synthesis=${c.editorial_synthesis}, disputed=${c.disputed}, unreachable=${c.unreachable}, untagged=${c.untagged}`
    );
    console.log(`[vanmenh-kb] VALIDATED OK — ${stats.total} deterministic rules in sync:`, stats);
  } else {
    fs.writeFileSync(OUTPUT_PATH, serialized, 'utf8');
    fs.mkdirSync(CHUNKS_DIR, { recursive: true });
    for (const [chunkName, chunkRules] of chunkEntries) {
      const chunkPath = path.join(CHUNKS_DIR, `${chunkName}.json`);
      fs.writeFileSync(chunkPath, JSON.stringify(chunkRules) + '\n', 'utf8');
    }
    const c = stats.classicalStatusCounts;
    console.log(
      `[vanmenh-kb] Citation Audit: verified=${c.verified}, editorial_synthesis=${c.editorial_synthesis}, disputed=${c.disputed}, unreachable=${c.unreachable}, untagged=${c.untagged}`
    );
    console.log(
      `[vanmenh-kb] COMPILED ${stats.total} rules -> ${OUTPUT_PATH} + ${chunkEntries.length} chunks`,
      stats
    );
  }
}
