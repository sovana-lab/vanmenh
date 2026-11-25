#!/usr/bin/env node
/**
 * VẬN MỆNH — Calibrated Anti-Barnum Rectification Bank Compiler & Entropy Simulator
 * Zero external dependencies · Pure Node.js ESM
 *
 * Compiles 48 single-variate objective empirical questions stratified across 4 age cohorts
 * ("U18", "18_30", "30_50", "50_PLUS") and 3 Anti-Barnum anchor categories
 * ("RETRODICTIVE_TIMELINE", "SOMATIC_MEDICAL", "KINSHIP_TOPOLOGY"), with:
 *   - 0 Địa Chi / Dương chi / Âm chi leaks in prompts, labels, or option IDs
 *   - 24 ChartIR-driven + 24 circadian/perinatal/shichen-driven `chartPredicates`
 *   - Verified Shannon-Entropy Bayesian convergence in 3–5 questions across all 12 Shichen!
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.join(__dirname, 'question_bank.json');

const MICRO_SCALE = 1_000_000;
const MICRO_SCALE_BIG = 1_000_000n;
const VALID_CATEGORIES = new Set(['RETRODICTIVE_TIMELINE', 'SOMATIC_MEDICAL', 'KINSHIP_TOPOLOGY']);
const VALID_COHORTS = new Set(['U18', '18_30', '30_50', '50_PLUS']);

const VALID_PALACES = new Set([
  'Mệnh',
  'Huynh Đệ',
  'Phu Thê',
  'Tử Tức',
  'Tài Bạch',
  'Tật Ách',
  'Thiên Di',
  'Nô Bộc',
  'Quan Lộc',
  'Điền Trạch',
  'Phúc Đức',
  'Phụ Mẫu',
]);

const VALID_SIHUA_TRANSFORMS = new Set(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']);
const VALID_MENH_GROUPS = new Set(['TU_CHINH', 'TU_MO', 'TU_SINH']);

const VALID_STARS = new Set([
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
  'Lộc Tồn',
  'Kình Dương',
  'Đà La',
  'Thiên Khôi',
  'Thiên Việt',
  'Địa Kiếp',
  'Địa Không',
  'Hỏa Tinh',
  'Linh Tinh',
  'Thiên Mã',
  'Hồng Loan',
  'Thiên Hỷ',
  'Thiên Hình',
  'Thiên Riêu',
  'Cô Thần',
  'Quả Tú',
  'Đào Hoa',
]);

// Both ASCII-word-boundary regex and full Unicode-boundary regex to guard against any Địa Chi leak
const CHI_LEAK_REGEX_ASCII =
  /\b(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi|Dương chi|Âm chi)\b/u;
const CHI_LEAK_REGEX_UNICODE =
  /(?<![\p{L}\p{N}_])(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi|Dương chi|Âm chi)(?![\p{L}\p{N}_])/u;
const CHI_OPTION_ID_SUFFIX = /_(TY|SUU|DAN|MAO|THIN|NGO|MUI|THAN|DAU|TUAT|HOI)$/i;

function assertNoChiLeak(text, contextLabel) {
  const m1 = text.match(CHI_LEAK_REGEX_ASCII);
  const m2 = text.match(CHI_LEAK_REGEX_UNICODE);
  const hit = m2 ?? m1;
  if (hit) {
    throw new Error(`[${contextLabel}] Forbidden Địa Chi / polarity leak "${hit[0]}" in: ${text}`);
  }
}

function validateChartPredicateNode(node, qId, optId) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) {
    throw new Error(`[${qId}:${optId}] ChartPredicate must be an object`);
  }
  switch (node.op) {
    case 'always':
    case 'otherwise':
      return;
    case 'shichen_in':
      if (
        !Array.isArray(node.branches) ||
        node.branches.length === 0 ||
        !node.branches.every((b) => Number.isInteger(b) && b >= 0 && b <= 11)
      ) {
        throw new Error(`[${qId}:${optId}] Invalid shichen_in branches`);
      }
      return;
    case 'menh_vo_chinh_dieu':
      if (typeof node.expected !== 'boolean') {
        throw new Error(`[${qId}:${optId}] Invalid menh_vo_chinh_dieu expected`);
      }
      return;
    case 'menh_branch_parity':
      if (node.parity !== 0 && node.parity !== 1) {
        throw new Error(`[${qId}:${optId}] Invalid menh_branch_parity parity`);
      }
      return;
    case 'menh_branch_group':
      if (!VALID_MENH_GROUPS.has(node.group)) {
        throw new Error(`[${qId}:${optId}] Invalid menh_branch_group: ${node.group}`);
      }
      return;
    case 'cuc_in':
      if (
        !Array.isArray(node.cucNumbers) ||
        node.cucNumbers.length === 0 ||
        !node.cucNumbers.every((c) => Number.isInteger(c) && c >= 2 && c <= 6)
      ) {
        throw new Error(`[${qId}:${optId}] Invalid cuc_in cucNumbers`);
      }
      return;
    case 'than_palace_in':
      if (
        !Array.isArray(node.palaces) ||
        node.palaces.length === 0 ||
        !node.palaces.every((p) => VALID_PALACES.has(p))
      ) {
        throw new Error(`[${qId}:${optId}] Invalid than_palace_in palaces`);
      }
      return;
    case 'palace_has_any_star':
      if (
        !VALID_PALACES.has(node.palace) ||
        !Array.isArray(node.stars) ||
        node.stars.length === 0 ||
        !node.stars.every((s) => VALID_STARS.has(s))
      ) {
        throw new Error(`[${qId}:${optId}] Invalid palace_has_any_star (${node.palace})`);
      }
      return;
    case 'palace_has_sihua':
      if (
        !VALID_PALACES.has(node.palace) ||
        !Array.isArray(node.transforms) ||
        node.transforms.length === 0 ||
        !node.transforms.every((t) => VALID_SIHUA_TRANSFORMS.has(t))
      ) {
        throw new Error(`[${qId}:${optId}] Invalid palace_has_sihua (${node.palace})`);
      }
      return;
    case 'palace_has_tuan_triet':
      if (!VALID_PALACES.has(node.palace)) {
        throw new Error(`[${qId}:${optId}] Invalid palace_has_tuan_triet (${node.palace})`);
      }
      return;
    case 'and':
    case 'or':
      if (!Array.isArray(node.args) || node.args.length === 0) {
        throw new Error(`[${qId}:${optId}] Invalid ${node.op} args`);
      }
      for (const child of node.args) {
        validateChartPredicateNode(child, qId, optId);
      }
      return;
    default:
      throw new Error(`[${qId}:${optId}] Unknown ChartPredicate op: ${String(node.op)}`);
  }
}

function isPureShichenQuestion(chartPredicates) {
  const preds = Object.values(chartPredicates);
  const containsShichen = (node) => {
    if (node.op === 'shichen_in') return true;
    if (node.op === 'and' || node.op === 'or') return node.args.some(containsShichen);
    return false;
  };
  return preds.some(containsShichen);
}

/**
 * Helper to construct calibrated 12-branch conditional likelihood matrices P(option | branch)
 * where every entry is in 1..999_999 and every branch column b in 0..11 sums to 1_000_000.
 */
function buildPartitionMatrix(groups, hitProbMicro, naProbMicro, optionIds) {
  const numGroups = groups.length;
  const missProbMicro = Math.floor((MICRO_SCALE - hitProbMicro - naProbMicro) / (numGroups - 1));
  const remainder = MICRO_SCALE - hitProbMicro - naProbMicro - missProbMicro * (numGroups - 1);

  const matrix = {};
  for (const id of optionIds) {
    matrix[id] = new Array(12).fill(0);
  }
  const naId = optionIds[optionIds.length - 1];
  matrix[naId] = new Array(12).fill(naProbMicro);

  for (let b = 0; b < 12; b++) {
    let hitGroupIdx = -1;
    for (let g = 0; g < numGroups; g++) {
      if (groups[g].includes(b)) {
        hitGroupIdx = g;
        break;
      }
    }
    if (hitGroupIdx === -1) {
      throw new Error(`Branch ${b} not covered by partition groups`);
    }
    let remAssigned = false;
    for (let g = 0; g < numGroups; g++) {
      const optId = optionIds[g];
      if (g === hitGroupIdx) {
        matrix[optId][b] = hitProbMicro;
      } else if (!remAssigned) {
        matrix[optId][b] = missProbMicro + remainder;
        remAssigned = true;
      } else {
        matrix[optId][b] = missProbMicro;
      }
    }
  }
  return matrix;
}

/**
 * Helper for 6 Axis verification questions (branchA vs branchB vs other vs NA):
 * Sharpens specific branch pairs while keeping column sums at 1_000_000.
 */
function buildAxisMatrix(branchA, branchB, optA, optB, optOther, optNa) {
  const m = {
    [optA]: new Array(12).fill(95_000),
    [optB]: new Array(12).fill(95_000),
    [optOther]: new Array(12).fill(730_000),
    [optNa]: new Array(12).fill(80_000),
  };
  m[optA][branchA] = 770_000;
  m[optB][branchA] = 70_000;
  m[optOther][branchA] = 80_000;

  m[optA][branchB] = 70_000;
  m[optB][branchB] = 770_000;
  m[optOther][branchB] = 80_000;

  return m;
}

// Canonical Z_12 orthogonal partitions
const P_QUADRANT = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
];
const P_TAM_HOP = [
  [0, 4, 8],
  [1, 5, 9],
  [2, 6, 10],
  [3, 7, 11],
];
const P_TU_LOAI = [
  [0, 3, 6, 9],
  [1, 4, 7, 10],
  [2, 5, 8, 11],
];
const P_PARITY = [
  [0, 2, 4, 6, 8, 10],
  [1, 3, 5, 7, 9, 11],
];
const P_SEASON_SHIFT = [
  [11, 0, 1],
  [2, 3, 4],
  [5, 6, 7],
  [8, 9, 10],
];
const P_ADJ_PAIRS_4 = [
  [0, 1, 6],
  [2, 3, 7],
  [4, 5, 8],
  [9, 10, 11],
];
const P_THAN_PALACE = [
  [0, 1, 6, 7],
  [2, 8],
  [3, 4, 9, 10],
  [5, 11],
];

const COHORT_SPECS = [
  // =========================================================================
  // COHORT 1: U18 (minAge: 0, maxAge: 18) — 12 Questions (6 ChartIR + 6 Shichen)
  // =========================================================================
  {
    ageCohort: 'U18',
    minAge: 0,
    maxAge: 18,
    prefix: 'RB-U18',
    questions: [
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Trong những năm đầu đời khi không bị ép giờ giấc, nhịp tỉnh táo tự nhiên nhất trong ngày của trẻ nghiêng về buổi nào?',
        options: [
          { id: 'U18_Q1_A', labelVi: 'Tỉnh táo hoặc hay thức giấc vào khoảng nửa đêm về rạng sáng' },
          { id: 'U18_Q1_B', labelVi: 'Dậy sớm tự nhiên và tỉnh táo nhất suốt buổi sáng' },
          { id: 'U18_Q1_C', labelVi: 'Hiếu động và tỉnh táo mạnh nhất từ trưa tới xế chiều' },
          { id: 'U18_Q1_D', labelVi: 'Tỉnh táo rõ nhất vào buổi chiều tối trước giờ ngủ đêm' },
          { id: 'U18_Q1_NA', labelVi: 'Không rõ / Nhịp thức ngủ thay đổi thất thường' },
        ],
        chartPredicates: {
          U18_Q1_A: { op: 'shichen_in', branches: [0, 1, 2] },
          U18_Q1_B: { op: 'shichen_in', branches: [3, 4, 5] },
          U18_Q1_C: { op: 'shichen_in', branches: [6, 7, 8] },
          U18_Q1_D: { op: 'shichen_in', branches: [9, 10, 11] },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 760_000, 60_000, [
          'U18_Q1_A',
          'U18_Q1_B',
          'U18_Q1_C',
          'U18_Q1_D',
          'U18_Q1_NA',
        ]),
      },
      {
        category: 'KINSHIP_TOPOLOGY',
        promptVi:
          'Thứ bậc sinh và khoảng cách tuổi thực tế giữa trẻ với anh chị em ruột khớp với tình huống nào nhất?',
        options: [
          { id: 'U18_Q2_A', labelVi: 'Là con một hoặc con trưởng tự lập sớm nhất trong nhà' },
          { id: 'U18_Q2_B', labelVi: 'Có anh chị em ruột nhưng cách nhau từ 4 tuổi trở lên' },
          { id: 'U18_Q2_C', labelVi: 'Là anh/chị lớn sát tuổi (cách 1–3 năm) thường đứng ra nhường nhịn, dẫn dắt em' },
          { id: 'U18_Q2_D', labelVi: 'Gia đình có từ 3 anh chị em trở lên gần tuổi và quấn quýt hỗ trợ nhau' },
          { id: 'U18_Q2_NA', labelVi: 'Không rõ / Chưa thuộc các mẫu trên' },
        ],
        chartPredicates: {
          U18_Q2_A: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [2] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
            ],
          },
          U18_Q2_B: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [4] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
            ],
          },
          U18_Q2_C: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [6] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
              { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
            ],
          },
          U18_Q2_D: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [3] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng'] },
            ],
          },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_TAM_HOP, 760_000, 60_000, [
          'U18_Q2_A',
          'U18_Q2_B',
          'U18_Q2_C',
          'U18_Q2_D',
          'U18_Q2_NA',
        ]),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Trong 12 năm đầu đời, nơi ở và trường học của gia đình trẻ diễn ra theo xu hướng nào?',
        options: [
          { id: 'U18_Q3_A', labelVi: 'Ở ổn định tại một khu vực chính, chỉ có một bước ngoặt chuyển cấp hoặc đổi lớp rõ rệt' },
          { id: 'U18_Q3_B', labelVi: 'Gắn bó lâu dài tại nhà cũ hoặc nhà ông bà, hầu như không chuyển chỗ ở' },
          { id: 'U18_Q3_C', labelVi: 'Gia đình từng chuyển nhà, đổi quận/tỉnh hoặc đổi trường học ít nhất một lần' },
          { id: 'U18_Q3_NA', labelVi: 'Không rõ / Thông tin trung tính' },
        ],
        chartPredicates: {
          U18_Q3_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
          U18_Q3_B: { op: 'menh_branch_group', group: 'TU_MO' },
          U18_Q3_C: { op: 'menh_branch_group', group: 'TU_SINH' },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 760_000, 80_000, [
          'U18_Q3_A',
          'U18_Q3_B',
          'U18_Q3_C',
          'U18_Q3_NA',
        ]),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Nếu trẻ từng có vết sẹo nhỏ, vết bớt hoặc chấn thương nhẹ ngoài da, vị trí dễ thấy nhất nằm ở phía nào?',
        options: [
          { id: 'U18_Q4_A', labelVi: 'Nằm rõ hơn ở nửa người bên trái hoặc vùng trán – đầu mặt' },
          { id: 'U18_Q4_B', labelVi: 'Nằm rõ hơn ở nửa người bên phải' },
          { id: 'U18_Q4_NA', labelVi: 'Không có vết sẹo/bớt rõ hoặc cân bằng cả hai bên' },
        ],
        chartPredicates: {
          U18_Q4_A: { op: 'menh_branch_parity', parity: 0 },
          U18_Q4_B: { op: 'menh_branch_parity', parity: 1 },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 800_000, 100_000, [
          'U18_Q4_A',
          'U18_Q4_B',
          'U18_Q4_NA',
        ]),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Trong giai đoạn trẻ chào đời và những năm đầu nuôi con, công việc chính của cha mẹ thuộc nhóm nào?',
        options: [
          { id: 'U18_Q5_A', labelVi: 'Cha mẹ làm nghề biến động cao, tự doanh hoặc thường xuyên đổi địa điểm công tác' },
          { id: 'U18_Q5_B', labelVi: 'Cha mẹ làm chuyên môn giáo dục, y tế, hành chính hoặc công chức ổn định lâu năm' },
          { id: 'U18_Q5_C', labelVi: 'Cha mẹ kinh doanh thương mại, kỹ thuật hoặc phải đi làm xa nhà thường xuyên' },
          { id: 'U18_Q5_D', labelVi: 'Cha mẹ làm nghề gắn với chăm sóc, nghệ thuật, nội trợ hoặc được họ hàng nâng đỡ sát sao' },
          { id: 'U18_Q5_NA', labelVi: 'Không rõ bối cảnh công việc của cha mẹ' },
        ],
        chartPredicates: {
          U18_Q5_A: {
            op: 'palace_has_any_star',
            palace: 'Phụ Mẫu',
            stars: ['Thất Sát', 'Phá Quân', 'Tham Lang', 'Thiên Mã'],
          },
          U18_Q5_B: {
            op: 'palace_has_any_star',
            palace: 'Phụ Mẫu',
            stars: ['Thiên Phủ', 'Thiên Lương', 'Thiên Tướng', 'Văn Xương'],
          },
          U18_Q5_C: {
            op: 'palace_has_any_star',
            palace: 'Phụ Mẫu',
            stars: ['Vũ Khúc', 'Thái Dương', 'Cự Môn', 'Lộc Tồn'],
          },
          U18_Q5_D: {
            op: 'palace_has_any_star',
            palace: 'Phụ Mẫu',
            stars: ['Thái Âm', 'Thiên Đồng', 'Tả Phụ', 'Hữu Bật'],
          },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 740_000, 80_000, [
          'U18_Q5_A',
          'U18_Q5_B',
          'U18_Q5_C',
          'U18_Q5_D',
          'U18_Q5_NA',
        ]),
      },
      {
        category: 'KINSHIP_TOPOLOGY',
        promptVi:
          'Trong 3 năm đầu đời, ai là người trực tiếp chăm sóc giấc ngủ và bữa ăn hằng ngày cho trẻ nhiều nhất?',
        options: [
          { id: 'U18_Q6_A', labelVi: 'Chính tay mẹ chăm sát sao cả ngày lẫn đêm, ít gửi người khác' },
          { id: 'U18_Q6_B', labelVi: 'Ông bà hoặc người thân bên nội hỗ trợ trông nom thường xuyên' },
          { id: 'U18_Q6_C', labelVi: 'Ông bà hoặc người thân bên ngoại đỡ đần chăm sóc nhiều nhất' },
          { id: 'U18_Q6_D', labelVi: 'Đi nhà trẻ sớm hoặc có bảo mẫu chuyên trách hỗ trợ chăm sóc' },
          { id: 'U18_Q6_NA', labelVi: 'Không thuộc các trường hợp riêng biệt trên' },
        ],
        chartPredicates: {
          U18_Q6_A: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Mệnh', stars: ['Thái Âm', 'Thiên Đồng'] },
              { op: 'palace_has_sihua', palace: 'Mệnh', transforms: ['Hóa Lộc'] },
            ],
          },
          U18_Q6_B: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Tử Vi', 'Thiên Phủ', 'Thái Dương'] },
              { op: 'palace_has_tuan_triet', palace: 'Phụ Mẫu' },
            ],
          },
          U18_Q6_C: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Phụ Mẫu', stars: ['Thiên Cơ', 'Thiên Lương', 'Thái Âm'] },
              { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Khoa'] },
            ],
          },
          U18_Q6_D: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Nô Bộc', stars: ['Tả Phụ', 'Hữu Bật', 'Thiên Mã'] },
              { op: 'palace_has_sihua', palace: 'Phụ Mẫu', transforms: ['Hóa Quyền'] },
            ],
          },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_ADJ_PAIRS_4, 720_000, 100_000, [
          'U18_Q6_A',
          'U18_Q6_B',
          'U18_Q6_C',
          'U18_Q6_D',
          'U18_Q6_NA',
        ]),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Khi thời tiết thay đổi hoặc trẻ vui chơi quá sức, phản ứng cơ địa nào dễ gặp hơn?',
        options: [
          { id: 'U18_Q7_A', labelVi: 'Bàn tay bàn chân dễ bị lạnh vào ban đêm' },
          { id: 'U18_Q7_B', labelVi: 'Má dễ bốc nóng đỏ, nhiệt miệng hoặc chảy máu cam nhẹ vào mùa nóng' },
          { id: 'U18_Q7_OTH', labelVi: 'Không xuất hiện hai biểu hiện trên' },
          { id: 'U18_Q7_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          U18_Q7_A: { op: 'shichen_in', branches: [0] },
          U18_Q7_B: { op: 'shichen_in', branches: [6] },
          U18_Q7_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(0, 6, 'U18_Q7_A', 'U18_Q7_B', 'U18_Q7_OTH', 'U18_Q7_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Khi trẻ ăn uống lệch giờ hoặc dùng đồ ngọt béo, phản ứng tiêu hóa – giấc ngủ nào dễ xuất hiện nhất?',
        options: [
          { id: 'U18_Q8_A', labelVi: 'Hay trằn trọc thức giấc hoặc trướng bụng nhẹ vào khoảng 1h–3h sáng' },
          { id: 'U18_Q8_B', labelVi: 'Dễ đầy bụng, chậm tiêu sau bữa trưa hoặc đầu giờ chiều' },
          { id: 'U18_Q8_OTH', labelVi: 'Tiêu hóa và giấc ngủ đều bình ổn' },
          { id: 'U18_Q8_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          U18_Q8_A: { op: 'shichen_in', branches: [1] },
          U18_Q8_B: { op: 'shichen_in', branches: [7] },
          U18_Q8_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(1, 7, 'U18_Q8_A', 'U18_Q8_B', 'U18_Q8_OTH', 'U18_Q8_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Khi trời trở lạnh hoặc hanh khô, dấu hiệu cơ địa nào của trẻ xuất hiện rõ rệt hơn?',
        options: [
          { id: 'U18_Q9_A', labelVi: 'Nhạy cảm đường hô hấp trên, dễ ho khan hoặc nghẹt mũi lúc sáng sớm (3h–5h)' },
          { id: 'U18_Q9_B', labelVi: 'Hay khát nước nhiều hoặc mỏi bắp chân vào cuối buổi chiều' },
          { id: 'U18_Q9_OTH', labelVi: 'Không có biểu hiện nào trong hai nhóm trên' },
          { id: 'U18_Q9_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          U18_Q9_A: { op: 'shichen_in', branches: [2] },
          U18_Q9_B: { op: 'shichen_in', branches: [8] },
          U18_Q9_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(2, 8, 'U18_Q9_A', 'U18_Q9_B', 'U18_Q9_OTH', 'U18_Q9_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Về cơ địa nhạy cảm đường tiêu hóa và mũi họng hằng ngày, trẻ hay gặp tình huống nào hơn?',
        options: [
          { id: 'U18_Q10_A', labelVi: 'Đường ruột dễ nhạy cảm với đồ lạnh hoặc sữa vào sáng sớm (5h–7h)' },
          { id: 'U18_Q10_B', labelVi: 'Dễ hắt hơi, nghẹt mũi hoặc khô rát họng khi gió lạnh buổi chiều tối' },
          { id: 'U18_Q10_OTH', labelVi: 'Không có cơ địa nhạy cảm trên' },
          { id: 'U18_Q10_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          U18_Q10_A: { op: 'shichen_in', branches: [3] },
          U18_Q10_B: { op: 'shichen_in', branches: [9] },
          U18_Q10_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(3, 9, 'U18_Q10_A', 'U18_Q10_B', 'U18_Q10_OTH', 'U18_Q10_NA'),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Địa thế ngôi nhà nơi trẻ sinh sống lâu nhất trong 6 năm đầu đời có đặc điểm nào rõ nhất?',
        options: [
          { id: 'U18_Q11_A', labelVi: 'Gần hồ nước, sông kênh, công viên rộng hoặc trục đường giao thông thoáng lớn' },
          { id: 'U18_Q11_B', labelVi: 'Khu đất cao ráo yên tĩnh, gần trường học, cơ quan hoặc nơi thờ tự' },
          { id: 'U18_Q11_OTH', labelVi: 'Khu dân cư phố thị tiêu chuẩn không có đặc điểm nổi trội trên' },
          { id: 'U18_Q11_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          U18_Q11_A: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thái Âm', 'Thiên Đồng', 'Thiên Mã'] },
              { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc'] },
            ],
          },
          U18_Q11_B: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Phủ', 'Thiên Lương', 'Cô Thần'] },
              { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
            ],
          },
          U18_Q11_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(4, 10, 'U18_Q11_A', 'U18_Q11_B', 'U18_Q11_OTH', 'U18_Q11_NA'),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Theo giấy chứng sinh hoặc lời kể của gia đình, trẻ chào đời vào khoảng thời gian nào?',
        options: [
          { id: 'U18_Q12_A', labelVi: 'Khoảng gần trưa khi nắng lên cao trước bữa cơm trưa (9h–11h)' },
          { id: 'U18_Q12_B', labelVi: 'Khoảng tối muộn trước nửa đêm khi mọi người chuẩn bị đi ngủ (21h–23h)' },
          { id: 'U18_Q12_OTH', labelVi: 'Sinh vào khung giờ khác trong ngày hoặc đêm' },
          { id: 'U18_Q12_NA', labelVi: 'Không còn thông tin khung giờ sinh' },
        ],
        chartPredicates: {
          U18_Q12_A: { op: 'shichen_in', branches: [5] },
          U18_Q12_B: { op: 'shichen_in', branches: [11] },
          U18_Q12_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'U18_Q12_A', 'U18_Q12_B', 'U18_Q12_OTH', 'U18_Q12_NA'),
      },
    ],
  },

  // =========================================================================
  // COHORT 2: 18_30 (minAge: 18, maxAge: 30) — 12 Questions (6 ChartIR + 6 Shichen)
  // =========================================================================
  {
    ageCohort: '18_30',
    minAge: 18,
    maxAge: 30,
    prefix: 'RB-1830',
    questions: [
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Khi ôn thi hoặc tập trung giải quyết dự án khó, khung giờ nào trong ngày não bộ của bạn minh mẫn và đạt hiệu suất cao nhất?',
        options: [
          { id: 'A18_Q1_A', labelVi: 'Tập trung sâu nhất từ đêm khuya tới rạng sáng' },
          { id: 'A18_Q1_B', labelVi: 'Minh mẫn và xử lý công việc nhanh nhất suốt buổi sáng' },
          { id: 'A18_Q1_C', labelVi: 'Năng suất cao và sung sức nhất từ trưa tới xế chiều' },
          { id: 'A18_Q1_D', labelVi: 'Tập trung hiệu quả nhất vào chập tối đến trước nửa đêm' },
          { id: 'A18_Q1_NA', labelVi: 'Linh hoạt đều mọi khung giờ / Không cố định' },
        ],
        chartPredicates: {
          A18_Q1_A: { op: 'shichen_in', branches: [0, 1, 2] },
          A18_Q1_B: { op: 'shichen_in', branches: [3, 4, 5] },
          A18_Q1_C: { op: 'shichen_in', branches: [6, 7, 8] },
          A18_Q1_D: { op: 'shichen_in', branches: [9, 10, 11] },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 760_000, 60_000, [
          'A18_Q1_A',
          'A18_Q1_B',
          'A18_Q1_C',
          'A18_Q1_D',
          'A18_Q1_NA',
        ]),
      },
      {
        category: 'KINSHIP_TOPOLOGY',
        promptVi:
          'Vị thế tự lập tài chính và sự gắn kết của bạn trong hàng anh chị em ruột hiện nay khớp với mẫu nào?',
        options: [
          { id: 'A18_Q2_A', labelVi: 'Là con một hoặc người tự chủ tài chính sớm nhất trong anh chị em' },
          { id: 'A18_Q2_B', labelVi: 'Anh chị em cách tuổi xa hoặc mỗi người theo một hướng hoàn toàn tách biệt' },
          { id: 'A18_Q2_C', labelVi: 'Bạn thường là người đứng ra quyết định hoặc gánh vác việc chung cho anh chị em' },
          { id: 'A18_Q2_D', labelVi: 'Anh chị em gần tuổi, từng hỗ trợ chỗ ở hoặc giới thiệu việc làm cho nhau' },
          { id: 'A18_Q2_NA', labelVi: 'Không rõ / Không khớp đặc thù nào' },
        ],
        chartPredicates: {
          A18_Q2_A: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [2] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
            ],
          },
          A18_Q2_B: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [4] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
            ],
          },
          A18_Q2_C: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [6] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
              { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
            ],
          },
          A18_Q2_D: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [3] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng'] },
            ],
          },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_TAM_HOP, 760_000, 60_000, [
          'A18_Q2_A',
          'A18_Q2_B',
          'A18_Q2_C',
          'A18_Q2_D',
          'A18_Q2_NA',
        ]),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Quỹ đạo học tập và dịch chuyển địa bàn sống của bạn trong giai đoạn 18–24 tuổi diễn ra thế nào?',
        options: [
          { id: 'A18_Q3_A', labelVi: 'Đi thẳng một chuyên ngành chọn từ đầu, bước ngoặt lớn đến từ một kỳ thi tuyển duy nhất' },
          { id: 'A18_Q3_B', labelVi: 'Học tập và làm việc ngay tại địa phương gia đình hoặc ưu tiên nền tảng ổn định ít xê dịch' },
          { id: 'A18_Q3_C', labelVi: 'Rời quê đi tỉnh/nước khác ngay tuổi 18 hoặc từng chủ động rẽ ngang đổi ngành học' },
          { id: 'A18_Q3_NA', labelVi: 'Lộ trình khác / Không xác định rõ' },
        ],
        chartPredicates: {
          A18_Q3_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
          A18_Q3_B: { op: 'menh_branch_group', group: 'TU_MO' },
          A18_Q3_C: { op: 'menh_branch_group', group: 'TU_SINH' },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 760_000, 80_000, [
          'A18_Q3_A',
          'A18_Q3_B',
          'A18_Q3_C',
          'A18_Q3_NA',
        ]),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Nếu từng có vết sẹo nhỏ, nhổ răng khôn lệch hoặc bên cơ vai – cổ hay mỏi hơn, chúng tập trung ở phía nào?',
        options: [
          { id: 'A18_Q4_A', labelVi: 'Tập trung rõ hơn ở nửa người bên trái hoặc vùng đầu mặt' },
          { id: 'A18_Q4_B', labelVi: 'Tập trung rõ hơn ở nửa người bên phải' },
          { id: 'A18_Q4_NA', labelVi: 'Cân bằng hai bên / Chưa từng có sẹo hay tiểu phẫu' },
        ],
        chartPredicates: {
          A18_Q4_A: { op: 'menh_branch_parity', parity: 0 },
          A18_Q4_B: { op: 'menh_branch_parity', parity: 1 },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 800_000, 100_000, [
          'A18_Q4_A',
          'A18_Q4_B',
          'A18_Q4_NA',
        ]),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Khoản thu nhập tự thân đáng kể đầu tiên của bạn đến từ loại hình công việc nào?',
        options: [
          { id: 'A18_Q5_A', labelVi: 'Nghiên cứu, lập trình, phân tích dữ liệu hoặc công việc độc lập làm việc từ xa' },
          { id: 'A18_Q5_B', labelVi: 'Giảng dạy, gia sư, biên tập, thiết kế hoặc trợ giảng học thuật' },
          { id: 'A18_Q5_C', labelVi: 'Kinh doanh, truyền thông, tổ chức sự kiện hoặc giao tiếp bán hàng trực tiếp' },
          { id: 'A18_Q5_D', labelVi: 'Kỹ thuật vận hành, tài chính kế toán hoặc quản trị quy trình quy chuẩn' },
          { id: 'A18_Q5_NA', labelVi: 'Chưa đi làm hoặc đa dạng không phân nhóm' },
        ],
        chartPredicates: {
          A18_Q5_A: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thiên Cơ', 'Cự Môn', 'Thái Âm'] },
              { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Kỵ'] },
            ],
          },
          A18_Q5_B: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Văn Xương', 'Văn Khúc', 'Thiên Lương'] },
              { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Khoa'] },
            ],
          },
          A18_Q5_C: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Thái Dương', 'Tham Lang', 'Thiên Mã'] },
              { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Lộc'] },
            ],
          },
          A18_Q5_D: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Quan Lộc', stars: ['Vũ Khúc', 'Thiên Phủ', 'Thất Sát'] },
              { op: 'palace_has_sihua', palace: 'Quan Lộc', transforms: ['Hóa Quyền'] },
            ],
          },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 740_000, 80_000, [
          'A18_Q5_A',
          'A18_Q5_B',
          'A18_Q5_C',
          'A18_Q5_D',
          'A18_Q5_NA',
        ]),
      },
      {
        category: 'KINSHIP_TOPOLOGY',
        promptVi:
          'Trong giai đoạn lập nghiệp 18–30 tuổi, trọng tâm đời sống chi phối mọi quyết định lớn của bạn nghiêng về trục nào?',
        options: [
          { id: 'A18_Q6_A', labelVi: 'Khẳng định bản sắc cá nhân, giá trị tinh thần và hướng đi tự chủ riêng' },
          { id: 'A18_Q6_B', labelVi: 'Thăng tiến nghề nghiệp, vị thế chuyên môn và thành tựu công việc' },
          { id: 'A18_Q6_C', labelVi: 'Mở rộng quan hệ xã hội, xê dịch địa bàn mới và tích lũy tài chính độc lập' },
          { id: 'A18_Q6_D', labelVi: 'Xây dựng tình cảm gắn bó dài lâu và chuẩn bị tổ ấm gia đình' },
          { id: 'A18_Q6_NA', labelVi: 'Cân bằng đều các mặt / Chưa rõ trọng tâm' },
        ],
        chartPredicates: {
          A18_Q6_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
          A18_Q6_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
          A18_Q6_C: { op: 'than_palace_in', palaces: ['Thiên Di', 'Tài Bạch'] },
          A18_Q6_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_THAN_PALACE, 720_000, 100_000, [
          'A18_Q6_A',
          'A18_Q6_B',
          'A18_Q6_C',
          'A18_Q6_D',
          'A18_Q6_NA',
        ]),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Khi thiếu ngủ hoặc làm việc căng thẳng nhiều ngày, biểu hiện nào xuất hiện rõ hơn ở bạn?',
        options: [
          { id: 'A18_Q7_A', labelVi: 'Bàn chân dễ lạnh buốt hoặc mỏi vùng thắt lưng khi ngồi lâu' },
          { id: 'A18_Q7_B', labelVi: 'Nhịp tim đập nhanh rõ khi uống cà phê, kèm khô rát mắt' },
          { id: 'A18_Q7_OTH', labelVi: 'Không nhạy cảm đặc biệt ở hai nhóm biểu hiện này' },
          { id: 'A18_Q7_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          A18_Q7_A: { op: 'shichen_in', branches: [0] },
          A18_Q7_B: { op: 'shichen_in', branches: [6] },
          A18_Q7_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(0, 6, 'A18_Q7_A', 'A18_Q7_B', 'A18_Q7_OTH', 'A18_Q7_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Khi bỏ bữa hoặc ăn uống thất thường lúc chạy dự án, phản ứng tiêu hóa – giấc ngủ nào hay gặp nhất?',
        options: [
          { id: 'A18_Q8_A', labelVi: 'Dễ căng tức vùng hạ sườn và ngủ chập chờn đoạn 1h–3h sáng' },
          { id: 'A18_Q8_B', labelVi: 'Dễ trào ngược dạ dày hoặc đầy hơi chướng bụng vào đầu giờ chiều' },
          { id: 'A18_Q8_OTH', labelVi: 'Hệ tiêu hóa ổn định ít biểu hiện' },
          { id: 'A18_Q8_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          A18_Q8_A: { op: 'shichen_in', branches: [1] },
          A18_Q8_B: { op: 'shichen_in', branches: [7] },
          A18_Q8_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(1, 7, 'A18_Q8_A', 'A18_Q8_B', 'A18_Q8_OTH', 'A18_Q8_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Trong nhịp sinh hoạt hằng ngày khi thời tiết chuyển mùa, bạn hay gặp dấu hiệu nào hơn?',
        options: [
          { id: 'A18_Q9_A', labelVi: 'Dễ nghẹt mũi, ho khan hoặc nhạy cảm phế quản lúc sáng sớm (3h–5h)' },
          { id: 'A18_Q9_B', labelVi: 'Dễ khát nước về chiều hoặc căng mỏi bắp chân cuối ngày' },
          { id: 'A18_Q9_OTH', labelVi: 'Không gặp hai biểu hiện trên' },
          { id: 'A18_Q9_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          A18_Q9_A: { op: 'shichen_in', branches: [2] },
          A18_Q9_B: { op: 'shichen_in', branches: [8] },
          A18_Q9_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(2, 8, 'A18_Q9_A', 'A18_Q9_B', 'A18_Q9_OTH', 'A18_Q9_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Về cơ địa nhạy cảm niêm mạc hằng ngày, bạn thường gặp tình huống nào rõ hơn?',
        options: [
          { id: 'A18_Q10_A', labelVi: 'Đường ruột nhạy cảm với sữa hoặc đồ lạnh vào sáng sớm (5h–7h)' },
          { id: 'A18_Q10_B', labelVi: 'Viêm mũi dị ứng hoặc khô rát họng mỗi khi gió lạnh chiều tối' },
          { id: 'A18_Q10_OTH', labelVi: 'Không có cơ địa nhạy cảm trên' },
          { id: 'A18_Q10_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          A18_Q10_A: { op: 'shichen_in', branches: [3] },
          A18_Q10_B: { op: 'shichen_in', branches: [9] },
          A18_Q10_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(3, 9, 'A18_Q10_A', 'A18_Q10_B', 'A18_Q10_OTH', 'A18_Q10_NA'),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Theo lời kể của cha mẹ hoặc giấy chứng sinh, thời điểm bạn chào đời rơi vào khung nào?',
        options: [
          { id: 'A18_Q11_A', labelVi: 'Buổi sáng lúc phố xá vừa nhộn nhịp bắt đầu ngày làm việc (7h–9h)' },
          { id: 'A18_Q11_B', labelVi: 'Buổi tối sau giờ cơm chiều khi gia đình đã sum họp nghỉ ngơi (19h–21h)' },
          { id: 'A18_Q11_OTH', labelVi: 'Sinh vào khung giờ khác trong ngày hoặc đêm' },
          { id: 'A18_Q11_NA', labelVi: 'Gia đình hoàn toàn không nhớ khung giờ sinh' },
        ],
        chartPredicates: {
          A18_Q11_A: { op: 'shichen_in', branches: [4] },
          A18_Q11_B: { op: 'shichen_in', branches: [10] },
          A18_Q11_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(4, 10, 'A18_Q11_A', 'A18_Q11_B', 'A18_Q11_OTH', 'A18_Q11_NA'),
      },
      {
        category: 'KINSHIP_TOPOLOGY',
        promptVi:
          'Khoảng cách địa lý sinh sống hiện tại giữa bạn và gia đình gốc (cha mẹ, anh chị em) thuộc nhóm nào?',
        options: [
          { id: 'A18_Q12_A', labelVi: 'Đang học tập hoặc lập nghiệp ở thành phố/quốc gia khác xa gia đình' },
          { id: 'A18_Q12_B', labelVi: 'Sống chung nhà hoặc ở cùng thành phố, gặp gỡ gia đình hằng tuần' },
          { id: 'A18_Q12_OTH', labelVi: 'Ở cách một quãng trung bình, đi về định kỳ theo tháng hoặc dịp lễ' },
          { id: 'A18_Q12_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          A18_Q12_A: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Thiên Di', stars: ['Thiên Mã', 'Thái Dương', 'Thất Sát'] },
              { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
            ],
          },
          A18_Q12_B: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Phủ', 'Thái Âm', 'Tả Phụ'] },
              { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc'] },
            ],
          },
          A18_Q12_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'A18_Q12_A', 'A18_Q12_B', 'A18_Q12_OTH', 'A18_Q12_NA'),
      },
    ],
  },

  // =========================================================================
  // COHORT 3: 30_50 (minAge: 30, maxAge: 50) — 12 Questions (6 ChartIR + 6 Shichen)
  // =========================================================================
  {
    ageCohort: '30_50',
    minAge: 30,
    maxAge: 50,
    prefix: 'RB-3050',
    questions: [
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Ở độ tuổi 30–50, biểu hiện nào cảnh báo rõ nhất mỗi khi bạn làm việc quá tải nhiều tuần liền?',
        options: [
          { id: 'M30_Q1_A', labelVi: 'Thức giấc nửa đêm về rạng sáng và khó ngủ lại' },
          { id: 'M30_Q1_B', labelVi: 'Đau tức thượng vị hoặc rối loạn tiêu hóa vào buổi sáng' },
          { id: 'M30_Q1_C', labelVi: 'Mỏi nhức hốc mắt hoặc nặng đầu rõ rệt vào buổi chiều' },
          { id: 'M30_Q1_D', labelVi: 'Đau mỏi vùng thắt lưng rõ nhất vào cuối ngày làm việc' },
          { id: 'M30_Q1_NA', labelVi: 'Sức khỏe đồng đều / Chưa có triệu chứng lặp lại' },
        ],
        chartPredicates: {
          M30_Q1_A: { op: 'shichen_in', branches: [0, 1, 2] },
          M30_Q1_B: { op: 'shichen_in', branches: [3, 4, 5] },
          M30_Q1_C: { op: 'shichen_in', branches: [6, 7, 8] },
          M30_Q1_D: { op: 'shichen_in', branches: [9, 10, 11] },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 760_000, 60_000, [
          'M30_Q1_A',
          'M30_Q1_B',
          'M30_Q1_C',
          'M30_Q1_D',
          'M30_Q1_NA',
        ]),
      },
      {
        category: 'KINSHIP_TOPOLOGY',
        promptVi:
          'Trong hàng anh chị em ruột ở tuổi trưởng thành, vai trò thực tế của bạn khi lo việc chung và chăm sóc cha mẹ là gì?',
        options: [
          { id: 'M30_Q2_A', labelVi: 'Là con một hoặc người tự lo toàn bộ trách nhiệm phụng dưỡng cha mẹ một cách độc lập' },
          { id: 'M30_Q2_B', labelVi: 'Anh chị em sống độc lập rạch ròi tài chính, ít làm ăn hoặc sinh hoạt chung' },
          { id: 'M30_Q2_C', labelVi: 'Là người đứng ra quyết định chính trong mọi việc đại sự và tài sản chung của gia đình' },
          { id: 'M30_Q2_D', labelVi: 'Anh chị em gắn bó hỗ trợ lẫn nhau, từng hùn vốn hoặc đỡ đần việc nhà cho nhau' },
          { id: 'M30_Q2_NA', labelVi: 'Không rõ / Trường hợp đặc thù khác' },
        ],
        chartPredicates: {
          M30_Q2_A: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [2] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
            ],
          },
          M30_Q2_B: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [4] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
            ],
          },
          M30_Q2_C: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [6] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
              { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
            ],
          },
          M30_Q2_D: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [3] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng'] },
            ],
          },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_TAM_HOP, 760_000, 60_000, [
          'M30_Q2_A',
          'M30_Q2_B',
          'M30_Q2_C',
          'M30_Q2_D',
          'M30_Q2_NA',
        ]),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Nhìn lại chặng 26–38 tuổi, quỹ đạo dịch chuyển địa bàn làm việc và chuyên môn chính của bạn diễn ra như thế nào?',
        options: [
          { id: 'M30_Q3_A', labelVi: 'Đi sâu một chuyên môn cốt lõi với bước ngoặt thăng tiến rõ theo từng mốc năm' },
          { id: 'M30_Q3_B', labelVi: 'Bám trụ ổn định một vùng đất và công việc lâu dài, rất ít khi đổi chỗ ở' },
          { id: 'M30_Q3_C', labelVi: 'Từng chuyển vùng lập nghiệp từ 30 km trở lên hoặc công tác di chuyển liên tục' },
          { id: 'M30_Q3_NA', labelVi: 'Quỹ đạo khác / Không rõ' },
        ],
        chartPredicates: {
          M30_Q3_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
          M30_Q3_B: { op: 'menh_branch_group', group: 'TU_MO' },
          M30_Q3_C: { op: 'menh_branch_group', group: 'TU_SINH' },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 760_000, 80_000, [
          'M30_Q3_A',
          'M30_Q3_B',
          'M30_Q3_C',
          'M30_Q3_NA',
        ]),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Các dấu vết tiểu phẫu, vết sẹo cũ hoặc vùng khớp – cơ dễ đau mỏi hơn của bạn tập trung ở bên nào?',
        options: [
          { id: 'M30_Q4_A', labelVi: 'Tập trung rõ hơn ở nửa cơ thể bên trái hoặc vùng đầu mặt' },
          { id: 'M30_Q4_B', labelVi: 'Tập trung rõ hơn ở nửa cơ thể bên phải' },
          { id: 'M30_Q4_NA', labelVi: 'Không có sự chênh lệch trái – phải rõ rệt' },
        ],
        chartPredicates: {
          M30_Q4_A: { op: 'menh_branch_parity', parity: 0 },
          M30_Q4_B: { op: 'menh_branch_parity', parity: 1 },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 800_000, 100_000, [
          'M30_Q4_A',
          'M30_Q4_B',
          'M30_Q4_NA',
        ]),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Bối cảnh bạn quen biết người bạn đời (hoặc người đồng hành dài hạn nhất) thuộc tình huống nào?',
        options: [
          { id: 'M30_Q5_A', labelVi: 'Trải qua giai đoạn yêu xa, giữ kín hoặc lập gia đình muộn hơn bạn đồng trang lứa' },
          { id: 'M30_Q5_B', labelVi: 'Quen biết từ môi trường học tập, đồng môn hoặc cùng ngành chuyên môn' },
          { id: 'M30_Q5_C', labelVi: 'Quen qua hoạt động đối ngoại, sự kiện xã hội hoặc môi trường kinh doanh năng động' },
          { id: 'M30_Q5_D', labelVi: 'Quen qua hợp tác công việc thực tế hoặc người thân mai mối chín chắn' },
          { id: 'M30_Q5_NA', labelVi: 'Độc thân chủ động / Không thuộc các mẫu trên' },
        ],
        chartPredicates: {
          M30_Q5_A: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
              { op: 'palace_has_tuan_triet', palace: 'Phu Thê' },
            ],
          },
          M30_Q5_B: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Văn Xương', 'Văn Khúc', 'Thiên Cơ', 'Thiên Lương'] },
              { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Khoa'] },
            ],
          },
          M30_Q5_C: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thái Dương', 'Tham Lang', 'Hồng Loan', 'Đào Hoa'] },
              { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Lộc'] },
            ],
          },
          M30_Q5_D: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Phu Thê', stars: ['Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng', 'Lộc Tồn'] },
              { op: 'palace_has_sihua', palace: 'Phu Thê', transforms: ['Hóa Quyền'] },
            ],
          },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 740_000, 80_000, [
          'M30_Q5_A',
          'M30_Q5_B',
          'M30_Q5_C',
          'M30_Q5_D',
          'M30_Q5_NA',
        ]),
      },
      {
        category: 'KINSHIP_TOPOLOGY',
        promptVi:
          'Trong giai đoạn trung niên 30–50 tuổi, trụ cột nào chiếm nhiều tâm sức và chi phối các quyết định lớn của bạn nhất?',
        options: [
          { id: 'M30_Q6_A', labelVi: 'Tự chủ bản lĩnh cá nhân, đời sống tinh thần và nền tảng gia phong nội tâm' },
          { id: 'M30_Q6_B', labelVi: 'Sự nghiệp quản lý, uy tín nghề nghiệp và vị thế công việc' },
          { id: 'M30_Q6_C', labelVi: 'Mở rộng thị trường, đối ngoại bên ngoài và tích lũy dòng tiền tài chính' },
          { id: 'M30_Q6_D', labelVi: 'Chăm lo tổ ấm hôn nhân và đồng hành sát sao cùng người bạn đời' },
          { id: 'M30_Q6_NA', labelVi: 'Phân bổ đều các mặt / Không rõ' },
        ],
        chartPredicates: {
          M30_Q6_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
          M30_Q6_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
          M30_Q6_C: { op: 'than_palace_in', palaces: ['Thiên Di', 'Tài Bạch'] },
          M30_Q6_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_THAN_PALACE, 720_000, 100_000, [
          'M30_Q6_A',
          'M30_Q6_B',
          'M30_Q6_C',
          'M30_Q6_D',
          'M30_Q6_NA',
        ]),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Trong các đợt khám sức khỏe định kỳ sau tuổi 30, nhóm chỉ số nào bác sĩ thường nhắc bạn theo dõi sớm hơn?',
        options: [
          { id: 'M30_Q7_A', labelVi: 'Chức năng thận – tiết niệu, axit uric hoặc cột sống thắt lưng' },
          { id: 'M30_Q7_B', labelVi: 'Huyết áp, nhịp tim, mỡ máu nhẹ hoặc thị lực mắt' },
          { id: 'M30_Q7_OTH', labelVi: 'Các chỉ số trên đều hoàn toàn bình thường' },
          { id: 'M30_Q7_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          M30_Q7_A: { op: 'shichen_in', branches: [0] },
          M30_Q7_B: { op: 'shichen_in', branches: [6] },
          M30_Q7_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(0, 6, 'M30_Q7_A', 'M30_Q7_B', 'M30_Q7_OTH', 'M30_Q7_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Về chỉ số gan mật và dạ dày trong hồ sơ sức khỏe trung niên, bạn cần lưu ý phía nào hơn?',
        options: [
          { id: 'M30_Q8_A', labelVi: 'Men gan, túi mật hoặc hay thức giấc khoảng 1h–3h sáng khi nhiều việc' },
          { id: 'M30_Q8_B', labelVi: 'Niêm mạc dạ dày – tá tràng hoặc đầy hơi sau bữa ăn đầu giờ chiều' },
          { id: 'M30_Q8_OTH', labelVi: 'Cả gan mật và dạ dày đều khỏe mạnh' },
          { id: 'M30_Q8_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          M30_Q8_A: { op: 'shichen_in', branches: [1] },
          M30_Q8_B: { op: 'shichen_in', branches: [7] },
          M30_Q8_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(1, 7, 'M30_Q8_A', 'M30_Q8_B', 'M30_Q8_OTH', 'M30_Q8_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Trong sinh hoạt thường nhật khi thay đổi thời tiết, triệu chứng cơ thể nào hay làm phiền bạn hơn?',
        options: [
          { id: 'M30_Q9_A', labelVi: 'Dễ ho khan, hắt hơi hoặc nghẹt mũi vào lúc sáng sớm (3h–5h)' },
          { id: 'M30_Q9_B', labelVi: 'Hay khát nước, mỏi bắp chân hoặc nặng chân vào cuối buổi chiều' },
          { id: 'M30_Q9_OTH', labelVi: 'Không có hai biểu hiện trên' },
          { id: 'M30_Q9_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          M30_Q9_A: { op: 'shichen_in', branches: [2] },
          M30_Q9_B: { op: 'shichen_in', branches: [8] },
          M30_Q9_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(2, 8, 'M30_Q9_A', 'M30_Q9_B', 'M30_Q9_OTH', 'M30_Q9_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Giữa phản ứng đại tràng buổi sáng và dị ứng mũi họng buổi chiều tối, bạn hay gặp nhóm nào hơn?',
        options: [
          { id: 'M30_Q10_A', labelVi: 'Đại tràng nhạy cảm, dễ đau bụng hoặc đi ngoài sớm lúc 5h–7h sáng' },
          { id: 'M30_Q10_B', labelVi: 'Khô rát thanh quản hoặc dị ứng mũi khi gặp gió lạnh buổi chiều tối' },
          { id: 'M30_Q10_OTH', labelVi: 'Không gặp cả hai tình trạng trên' },
          { id: 'M30_Q10_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          M30_Q10_A: { op: 'shichen_in', branches: [3] },
          M30_Q10_B: { op: 'shichen_in', branches: [9] },
          M30_Q10_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(3, 9, 'M30_Q10_A', 'M30_Q10_B', 'M30_Q10_OTH', 'M30_Q10_NA'),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Bất động sản đầu tiên bạn đứng tên sở hữu (hoặc nơi an cư chính sau tuổi 30) có tính chất giao dịch nào?',
        options: [
          { id: 'M30_Q11_A', labelVi: 'Mua nhà dự án mới, khu đô thị mở rộng hạ tầng hoặc xoay vòng thanh khoản nhanh' },
          { id: 'M30_Q11_B', labelVi: 'Mua nhà đất hiện hữu lâu năm, thừa kế hoặc cải tạo kỹ để ở cố định dài hạn' },
          { id: 'M30_Q11_OTH', labelVi: 'Thuê dài hạn hoặc hình thức sở hữu khác' },
          { id: 'M30_Q11_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          M30_Q11_A: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Mã', 'Tham Lang', 'Phá Quân'] },
              { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc'] },
            ],
          },
          M30_Q11_B: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thiên Phủ', 'Thiên Lương', 'Cô Thần'] },
              { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
            ],
          },
          M30_Q11_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(4, 10, 'M30_Q11_A', 'M30_Q11_B', 'M30_Q11_OTH', 'M30_Q11_NA'),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Theo lời kể của cha mẹ hoặc giấy tờ hộ tịch, thời điểm bạn chào đời thuộc khoảng nào?',
        options: [
          { id: 'M30_Q12_A', labelVi: 'Vào ban ngày khoảng cuối buổi sáng trước bữa cơm trưa (9h–11h)' },
          { id: 'M30_Q12_B', labelVi: 'Vào ban đêm khoảng tối muộn trước nửa đêm (21h–23h)' },
          { id: 'M30_Q12_OTH', labelVi: 'Chào đời vào khung giờ khác trong ngày hoặc đêm' },
          { id: 'M30_Q12_NA', labelVi: 'Cha mẹ không còn nhớ khung giờ sinh' },
        ],
        chartPredicates: {
          M30_Q12_A: { op: 'shichen_in', branches: [5] },
          M30_Q12_B: { op: 'shichen_in', branches: [11] },
          M30_Q12_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'M30_Q12_A', 'M30_Q12_B', 'M30_Q12_OTH', 'M30_Q12_NA'),
      },
    ],
  },

  // =========================================================================
  // COHORT 4: 50_PLUS (minAge: 50, maxAge: 120) — 12 Questions (6 ChartIR + 6 Shichen)
  // =========================================================================
  {
    ageCohort: '50_PLUS',
    minAge: 50,
    maxAge: 120,
    prefix: 'RB-50P',
    questions: [
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Từ sau tuổi 50, khía cạnh sức khỏe nào cần bạn ưu tiên giữ gìn hằng ngày nhất theo mùa?',
        options: [
          { id: 'S50_Q1_A', labelVi: 'Giữ giấc ngủ sâu liền mạch vào nửa đêm về rạng sáng' },
          { id: 'S50_Q1_B', labelVi: 'Giữ ấm bụng và điều độ tiêu hóa dạ dày – đại tràng buổi sáng' },
          { id: 'S50_Q1_C', labelVi: 'Theo dõi huyết áp, tim mạch và thị lực vào ban ngày' },
          { id: 'S50_Q1_D', labelVi: 'Bảo vệ xương khớp thắt lưng – đầu gối khi trời trở lạnh buổi tối' },
          { id: 'S50_Q1_NA', labelVi: 'Thể trạng cân bằng / Không nghiêng nhóm nào' },
        ],
        chartPredicates: {
          S50_Q1_A: { op: 'shichen_in', branches: [0, 1, 2] },
          S50_Q1_B: { op: 'shichen_in', branches: [3, 4, 5] },
          S50_Q1_C: { op: 'shichen_in', branches: [6, 7, 8] },
          S50_Q1_D: { op: 'shichen_in', branches: [9, 10, 11] },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_QUADRANT, 760_000, 60_000, [
          'S50_Q1_A',
          'S50_Q1_B',
          'S50_Q1_C',
          'S50_Q1_D',
          'S50_Q1_NA',
        ]),
      },
      {
        category: 'KINSHIP_TOPOLOGY',
        promptVi:
          'Nhìn tổng thể gia đình nhiều thế hệ (anh chị em ruột và con cháu), vai trò gắn kết thực tế của bạn thuộc mẫu nào?',
        options: [
          { id: 'S50_Q2_A', labelVi: 'Là con một hoặc ít anh em, sống tự chủ độc lập, con cái cũng sớm đi học làm việc phương xa' },
          { id: 'S50_Q2_B', labelVi: 'Tài chính và sinh hoạt phân minh rạch ròi giữa các nhánh gia đình, trọng kỷ cương' },
          { id: 'S50_Q2_C', labelVi: 'Bạn là trụ cột đứng ra gánh vác giỗ chạp, hương hỏa hoặc quy tụ đại gia đình' },
          { id: 'S50_Q2_D', labelVi: 'Con cháu và anh em quần tụ gần gũi, thường xuyên sum họp thăm nom nhau' },
          { id: 'S50_Q2_NA', labelVi: 'Hoàn cảnh gia đình khác / Không rõ' },
        ],
        chartPredicates: {
          S50_Q2_A: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [2] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Cô Thần', 'Quả Tú', 'Đà La'] },
            ],
          },
          S50_Q2_B: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [4] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thất Sát', 'Kình Dương', 'Vũ Khúc'] },
            ],
          },
          S50_Q2_C: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [6] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thái Dương', 'Thiên Tướng'] },
              { op: 'palace_has_sihua', palace: 'Huynh Đệ', transforms: ['Hóa Quyền'] },
            ],
          },
          S50_Q2_D: {
            op: 'or',
            args: [
              { op: 'cuc_in', cucNumbers: [3] },
              { op: 'palace_has_any_star', palace: 'Huynh Đệ', stars: ['Thiên Phủ', 'Thái Âm', 'Thiên Đồng'] },
            ],
          },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_TAM_HOP, 760_000, 60_000, [
          'S50_Q2_A',
          'S50_Q2_B',
          'S50_Q2_C',
          'S50_Q2_D',
          'S50_Q2_NA',
        ]),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Tổng kết hành trình 30 năm làm việc và nơi sinh sống của bạn khớp nhất với mô hình nào?',
        options: [
          { id: 'S50_Q3_A', labelVi: 'Gắn bó trọn vẹn một ngành chuyên môn cốt lõi, danh tiếng tích lũy thẳng trục' },
          { id: 'S50_Q3_B', labelVi: 'Bền bỉ gây dựng cơ ngơi kiên cố tại một vùng đất gắn bó lâu đời, ít dời đổi' },
          { id: 'S50_Q3_C', labelVi: 'Cuộc đời gắn liền với di cư lập nghiệp xa quê hoặc nhiều lần chuyển đổi ngành nghề' },
          { id: 'S50_Q3_NA', labelVi: 'Hành trình pha trộn khác' },
        ],
        chartPredicates: {
          S50_Q3_A: { op: 'menh_branch_group', group: 'TU_CHINH' },
          S50_Q3_B: { op: 'menh_branch_group', group: 'TU_MO' },
          S50_Q3_C: { op: 'menh_branch_group', group: 'TU_SINH' },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_TU_LOAI, 760_000, 80_000, [
          'S50_Q3_A',
          'S50_Q3_B',
          'S50_Q3_C',
          'S50_Q3_NA',
        ]),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Qua hơn năm thập kỷ, các dấu vết phẫu thuật, sẹo cũ hoặc bên khớp – mắt suy giảm trước nằm ở phía nào?',
        options: [
          { id: 'S50_Q4_A', labelVi: 'Biểu hiện rõ trước ở nửa người bên trái (mắt trái, vai trái, gối trái hoặc sẹo bên trái)' },
          { id: 'S50_Q4_B', labelVi: 'Biểu hiện rõ trước ở nửa người bên phải (mắt phải, vai phải, gối phải hoặc sẹo bên phải)' },
          { id: 'S50_Q4_NA', labelVi: 'Hai bên đồng đều như nhau' },
        ],
        chartPredicates: {
          S50_Q4_A: { op: 'menh_branch_parity', parity: 0 },
          S50_Q4_B: { op: 'menh_branch_parity', parity: 1 },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_PARITY, 800_000, 100_000, [
          'S50_Q4_A',
          'S50_Q4_B',
          'S50_Q4_NA',
        ]),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Nguồn gốc hình thành ngôi nhà hoặc mảnh đất gắn bó giá trị nhất trong đời bạn đến từ đâu?',
        options: [
          { id: 'S50_Q5_A', labelVi: 'Tự lực hai bàn tay trắng mua ở vùng đất lập nghiệp mới hoặc qua giai đoạn tích lũy muộn' },
          { id: 'S50_Q5_B', labelVi: 'Có phần hương hỏa tổ tiên bên nội hoặc gần gũi đất đai họ tộc' },
          { id: 'S50_Q5_C', labelVi: 'Có duyên lộc nhà đất từ phía bạn đời, bên ngoại hoặc cơ quan phân phối cũ' },
          { id: 'S50_Q5_D', labelVi: 'Đổi từ nhà nhỏ lên nhà lớn từng bước theo kỷ luật tích lũy nhiều năm' },
          { id: 'S50_Q5_NA', labelVi: 'Không rõ / Trường hợp khác' },
        ],
        chartPredicates: {
          S50_Q5_A: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thất Sát', 'Phá Quân', 'Thiên Mã'] },
              { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Kỵ'] },
            ],
          },
          S50_Q5_B: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Tử Vi', 'Thiên Lương', 'Thiên Phủ'] },
              { op: 'palace_has_tuan_triet', palace: 'Điền Trạch' },
            ],
          },
          S50_Q5_C: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Thái Âm', 'Thái Dương', 'Thiên Tướng'] },
              { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Lộc'] },
            ],
          },
          S50_Q5_D: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Điền Trạch', stars: ['Vũ Khúc', 'Lộc Tồn', 'Tả Phụ'] },
              { op: 'palace_has_sihua', palace: 'Điền Trạch', transforms: ['Hóa Quyền'] },
            ],
          },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_SEASON_SHIFT, 740_000, 80_000, [
          'S50_Q5_A',
          'S50_Q5_B',
          'S50_Q5_C',
          'S50_Q5_D',
          'S50_Q5_NA',
        ]),
      },
      {
        category: 'KINSHIP_TOPOLOGY',
        promptVi:
          'Ở giai đoạn từ 50 tuổi trở đi, giá trị sống nào mang lại sự an tâm và ý nghĩa lớn nhất cho bạn?',
        options: [
          { id: 'S50_Q6_A', labelVi: 'Giữ tinh thần tự tại, tu dưỡng tâm tính và nề nếp phúc đức cho con cháu' },
          { id: 'S50_Q6_B', labelVi: 'Tiếp tục cố vấn chuyên môn, truyền nghề hoặc giữ uy tín công việc đã gây dựng' },
          { id: 'S50_Q6_C', labelVi: 'Đi đây đi đó giao lưu xã hội và giữ vững sự độc lập tài chính tuổi già' },
          { id: 'S50_Q6_D', labelVi: 'Chăm sóc bạn đời, quây quần bên mái ấm gia đình tuổi xế chiều' },
          { id: 'S50_Q6_NA', labelVi: 'Hài hòa các mặt / Không rõ' },
        ],
        chartPredicates: {
          S50_Q6_A: { op: 'than_palace_in', palaces: ['Mệnh', 'Phúc Đức'] },
          S50_Q6_B: { op: 'than_palace_in', palaces: ['Quan Lộc'] },
          S50_Q6_C: { op: 'than_palace_in', palaces: ['Thiên Di', 'Tài Bạch'] },
          S50_Q6_D: { op: 'than_palace_in', palaces: ['Phu Thê'] },
        },
        likelihoodMatrixMicro: buildPartitionMatrix(P_THAN_PALACE, 720_000, 100_000, [
          'S50_Q6_A',
          'S50_Q6_B',
          'S50_Q6_C',
          'S50_Q6_D',
          'S50_Q6_NA',
        ]),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Khi thời tiết khắc nghiệt giữa mùa đông và mùa hè, biểu hiện sức khỏe nào rõ nét hơn ở bạn?',
        options: [
          { id: 'S50_Q7_A', labelVi: 'Ù tai nhẹ, tiểu đêm hoặc mỏi lưng lạnh chân khi trời rét đậm' },
          { id: 'S50_Q7_B', labelVi: 'Huyết áp dễ tăng nhẹ mùa nắng nóng hoặc mắt chói sáng' },
          { id: 'S50_Q7_OTH', labelVi: 'Không có hai biểu hiện chuyên biệt trên' },
          { id: 'S50_Q7_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          S50_Q7_A: { op: 'shichen_in', branches: [0] },
          S50_Q7_B: { op: 'shichen_in', branches: [6] },
          S50_Q7_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(0, 6, 'S50_Q7_A', 'S50_Q7_B', 'S50_Q7_OTH', 'S50_Q7_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Trong các đợt kiểm tra chuyển hóa tuổi trung cao niên, bạn thường được lưu ý nhóm nào hơn?',
        options: [
          { id: 'S50_Q8_A', labelVi: 'Dễ chuột rút bắp chân ban đêm hoặc theo dõi gan mật nhẹ' },
          { id: 'S50_Q8_B', labelVi: 'Cần kiểm soát đường huyết sau ăn hoặc hay đầy bụng buổi chiều' },
          { id: 'S50_Q8_OTH', labelVi: 'Chuyển hóa gan mật và đường huyết đều ổn định' },
          { id: 'S50_Q8_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          S50_Q8_A: { op: 'shichen_in', branches: [1] },
          S50_Q8_B: { op: 'shichen_in', branches: [7] },
          S50_Q8_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(1, 7, 'S50_Q8_A', 'S50_Q8_B', 'S50_Q8_OTH', 'S50_Q8_NA'),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Ký ức gia đình hoặc sổ sách cũ ghi nhận dấu mốc sinh của bạn gắn với tín hiệu thời gian nào?',
        options: [
          { id: 'S50_Q9_A', labelVi: 'Lúc gà gáy canh năm rạng sáng khi sương còn dày (khoảng 3h–5h)' },
          { id: 'S50_Q9_B', labelVi: 'Lúc nắng xế chiều tan buổi làm việc hoặc chợ chiều (khoảng 15h–17h)' },
          { id: 'S50_Q9_OTH', labelVi: 'Khung giờ khác trong ngày hoặc đêm' },
          { id: 'S50_Q9_NA', labelVi: 'Không còn tư liệu truyền miệng' },
        ],
        chartPredicates: {
          S50_Q9_A: { op: 'shichen_in', branches: [2] },
          S50_Q9_B: { op: 'shichen_in', branches: [8] },
          S50_Q9_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(2, 8, 'S50_Q9_A', 'S50_Q9_B', 'S50_Q9_OTH', 'S50_Q9_NA'),
      },
      {
        category: 'RETRODICTIVE_TIMELINE',
        promptVi:
          'Nếu người lớn trong nhà nhớ bạn sinh vào lúc giao thời sáng sớm hoặc chập tối, mốc nào đúng hơn?',
        options: [
          { id: 'S50_Q10_A', labelVi: 'Lúc mặt trời vừa ló rạng ban mai (khoảng 5h–7h sáng)' },
          { id: 'S50_Q10_B', labelVi: 'Lúc lên đèn thu dọn bữa tối (khoảng 17h–19h tối)' },
          { id: 'S50_Q10_OTH', labelVi: 'Không thuộc hai mốc bình minh hay hoàng hôn' },
          { id: 'S50_Q10_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          S50_Q10_A: { op: 'shichen_in', branches: [3] },
          S50_Q10_B: { op: 'shichen_in', branches: [9] },
          S50_Q10_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(3, 9, 'S50_Q10_A', 'S50_Q10_B', 'S50_Q10_OTH', 'S50_Q10_NA'),
      },
      {
        category: 'KINSHIP_TOPOLOGY',
        promptVi:
          'Định hướng nghề nghiệp nổi bật của các con bạn hiện nay nghiêng về khối lĩnh vực nào?',
        options: [
          { id: 'S50_Q11_A', labelVi: 'Công nghệ, thương mại, tài chính hoặc làm việc năng động tại đại đô thị' },
          { id: 'S50_Q11_B', labelVi: 'Y dược, giáo dục, pháp chế, kỹ thuật chuẩn mực hoặc cơ quan nhà nước' },
          { id: 'S50_Q11_OTH', labelVi: 'Đa ngành nghề khác hoặc chưa lập nghiệp' },
          { id: 'S50_Q11_NA', labelVi: 'Không áp dụng / Không có con' },
        ],
        chartPredicates: {
          S50_Q11_A: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Thái Dương', 'Thiên Mã', 'Tham Lang', 'Vũ Khúc'] },
              { op: 'palace_has_sihua', palace: 'Tử Tức', transforms: ['Hóa Lộc'] },
            ],
          },
          S50_Q11_B: {
            op: 'or',
            args: [
              { op: 'palace_has_any_star', palace: 'Tử Tức', stars: ['Thiên Lương', 'Thiên Phủ', 'Văn Xương', 'Thiên Tướng'] },
              { op: 'palace_has_sihua', palace: 'Tử Tức', transforms: ['Hóa Khoa'] },
            ],
          },
          S50_Q11_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(4, 10, 'S50_Q11_A', 'S50_Q11_B', 'S50_Q11_OTH', 'S50_Q11_NA'),
      },
      {
        category: 'SOMATIC_MEDICAL',
        promptVi:
          'Nhịp sinh hoạt hằng ngày hiện nay cho thấy bạn thấy khỏe khoắn hoặc dễ mệt mỏi rõ nhất vào khoảng nào?',
        options: [
          { id: 'S50_Q12_A', labelVi: 'Tinh thần sảng khoái và hoạt bát nhất vào khoảng cuối buổi sáng trước giờ cơm trưa' },
          { id: 'S50_Q12_B', labelVi: 'Dễ thấm mệt hoặc cần nghỉ ngơi tĩnh tại sớm vào buổi tối muộn trước nửa đêm' },
          { id: 'S50_Q12_OTH', labelVi: 'Nhịp sức khỏe ổn định đều suốt ngày' },
          { id: 'S50_Q12_NA', labelVi: 'Không rõ' },
        ],
        chartPredicates: {
          S50_Q12_A: { op: 'shichen_in', branches: [5] },
          S50_Q12_B: { op: 'shichen_in', branches: [11] },
          S50_Q12_OTH: { op: 'otherwise' },
        },
        likelihoodMatrixMicro: buildAxisMatrix(5, 11, 'S50_Q12_A', 'S50_Q12_B', 'S50_Q12_OTH', 'S50_Q12_NA'),
      },
    ],
  },
];

// Exact BigInt Largest-Remainder normalizer matching @sovana/solver/src/rectify.ts
function normalizeMicroProbs(weights) {
  const bigWeights = weights.map((w) =>
    typeof w === 'bigint' ? (w < 0n ? 0n : w) : BigInt(Math.max(0, Math.trunc(w)))
  );
  let sum = 0n;
  for (const bw of bigWeights) sum += bw;
  const effectiveWeights = sum === 0n ? bigWeights.map(() => 1n) : bigWeights;
  const effectiveSum = sum === 0n ? BigInt(weights.length) : sum;

  const quotients = new Array(weights.length);
  const remainders = [];
  let qSum = 0;
  for (let i = 0; i < weights.length; i++) {
    const scaled = effectiveWeights[i] * MICRO_SCALE_BIG;
    quotients[i] = Number(scaled / effectiveSum);
    qSum += quotients[i];
    remainders.push({ idx: i, rem: scaled % effectiveSum });
  }
  const deficit = MICRO_SCALE - qSum;
  remainders.sort((a, b) => (a.rem > b.rem ? -1 : a.rem < b.rem ? 1 : a.idx - b.idx));
  for (let k = 0; k < deficit; k++) {
    quotients[remainders[k].idx] += 1;
  }
  return quotients;
}

function entropyBits(probsMicro) {
  let h = 0;
  for (const p of probsMicro) {
    if (p > 0) {
      const r = p / MICRO_SCALE;
      h -= r * Math.log2(r);
    }
  }
  return h;
}

function selectMaxInfoGainQuestion(probsMicro, availableQuestions, askedIds) {
  const hCurrent = entropyBits(probsMicro);
  let bestQ = null;
  let bestGain = -1;

  for (const q of availableQuestions) {
    if (askedIds.has(q.id)) continue;
    let expectedPosteriorH = 0;

    for (const opt of q.options) {
      const row = q.likelihoodMatrixMicro[opt.id];
      let pAnswer = 0;
      const unnorm = new Array(12);
      for (let b = 0; b < 12; b++) {
        const joint = (probsMicro[b] / MICRO_SCALE) * (row[b] / MICRO_SCALE);
        pAnswer += joint;
        unnorm[b] = BigInt(probsMicro[b]) * BigInt(row[b]);
      }
      if (pAnswer > 0) {
        const post = normalizeMicroProbs(unnorm);
        expectedPosteriorH += pAnswer * entropyBits(post);
      }
    }

    const gain = hCurrent - expectedPosteriorH;
    if (gain > bestGain) {
      bestGain = gain;
      bestQ = q;
    }
  }
  return bestQ;
}

export function compileRectificationBank() {
  const allQuestions = [];
  const seenIds = new Set();
  const seenPrompts = new Set();
  let shichenDrivenCount = 0;
  let chartIrDrivenCount = 0;

  for (const cohort of COHORT_SPECS) {
    if (!VALID_COHORTS.has(cohort.ageCohort)) {
      throw new Error(`Invalid ageCohort: ${cohort.ageCohort}`);
    }
    if (cohort.questions.length !== 12) {
      throw new Error(`Expected 12 questions in ${cohort.ageCohort}, got ${cohort.questions.length}`);
    }

    cohort.questions.forEach((q, i) => {
      const id = `${cohort.prefix}-${String(i + 1).padStart(2, '0')}`;
      if (seenIds.has(id)) throw new Error(`Duplicate question id: ${id}`);
      seenIds.add(id);

      if (!VALID_CATEGORIES.has(q.category)) {
        throw new Error(`[${id}] Forbidden Barnum category: ${q.category}`);
      }
      if (seenPrompts.has(q.promptVi.trim())) {
        throw new Error(`[${id}] Duplicate promptVi`);
      }
      seenPrompts.add(q.promptVi.trim());

      // Zero Địa Chi leak check on promptVi
      assertNoChiLeak(q.promptVi, `${id}:promptVi`);

      // Option IDs, labels, and Chi-suffix check
      const optIds = q.options.map((o) => o.id);
      for (const opt of q.options) {
        if (CHI_OPTION_ID_SUFFIX.test(opt.id)) {
          throw new Error(`[${id}] Forbidden Địa Chi suffix on option id: ${opt.id}`);
        }
        assertNoChiLeak(opt.labelVi, `${id}:${opt.id}:labelVi`);
      }

      // chartPredicates strict coverage and AST validation
      if (!q.chartPredicates || typeof q.chartPredicates !== 'object') {
        throw new Error(`[${id}] Missing chartPredicates`);
      }
      const nonNaOptionIds = optIds.filter((oid) => !oid.endsWith('_NA'));
      const predKeys = Object.keys(q.chartPredicates);
      for (const predKey of predKeys) {
        if (!optIds.includes(predKey)) {
          throw new Error(`[${id}] chartPredicates key ${predKey} does not match any option ID`);
        }
        if (predKey.endsWith('_NA')) {
          throw new Error(`[${id}] chartPredicates must exclude NA option ID: ${predKey}`);
        }
        validateChartPredicateNode(q.chartPredicates[predKey], id, predKey);
      }
      for (const nonNaId of nonNaOptionIds) {
        if (!Object.prototype.hasOwnProperty.call(q.chartPredicates, nonNaId)) {
          throw new Error(`[${id}] Missing chartPredicates entry for option ${nonNaId}`);
        }
      }

      if (isPureShichenQuestion(q.chartPredicates)) {
        shichenDrivenCount += 1;
      } else {
        chartIrDrivenCount += 1;
      }

      for (let b = 0; b < 12; b++) {
        let colSum = 0;
        for (const optId of optIds) {
          const row = q.likelihoodMatrixMicro[optId];
          if (!Array.isArray(row) || row.length !== 12) {
            throw new Error(`[${id}] Option ${optId} missing 12-branch likelihood vector`);
          }
          const v = row[b];
          if (!Number.isInteger(v) || v < 1 || v > 999_999) {
            throw new Error(`[${id}] Likelihood out of range 1..999_999: ${v}`);
          }
          colSum += v;
        }
        if (colSum !== MICRO_SCALE) {
          throw new Error(`[${id}] Branch ${b} column sum ${colSum} !== 1_000_000`);
        }
      }

      allQuestions.push({
        id,
        category: q.category,
        ageCohort: cohort.ageCohort,
        minAge: cohort.minAge,
        maxAge: cohort.maxAge,
        promptVi: q.promptVi,
        options: q.options,
        likelihoodMatrixMicro: q.likelihoodMatrixMicro,
        ...(q.chartPredicates ? { chartPredicates: q.chartPredicates } : {}),
      });
    });
  }

  if (allQuestions.length !== 48) {
    throw new Error(`Expected 48 questions, got ${allQuestions.length}`);
  }
  if (chartIrDrivenCount !== 24 || shichenDrivenCount !== 24) {
    throw new Error(
      `Expected 24 ChartIR-driven + 24 Shichen-driven questions, got ${chartIrDrivenCount} + ${shichenDrivenCount}`
    );
  }

  // Verify Shannon-Entropy Bayesian Convergence across ALL 4 cohorts × ALL 12 true Shichen!
  const testAges = [
    { cohort: 'U18', age: 12 },
    { cohort: '18_30', age: 24 },
    { cohort: '30_50', age: 38 },
    { cohort: '50_PLUS', age: 62 },
  ];

  let maxStepsObserved = 0;
  let minStepsObserved = 99;

  for (const { cohort, age } of testAges) {
    const eligible = allQuestions.filter((q) => age >= q.minAge && age <= q.maxAge);
    for (let trueBranch = 0; trueBranch < 12; trueBranch++) {
      let probs = normalizeMicroProbs(new Array(12).fill(1));
      const asked = new Set();
      let lockedAtStep = -1;

      for (let step = 1; step <= 5; step++) {
        const nextQ = selectMaxInfoGainQuestion(probs, eligible, asked);
        if (!nextQ) break;
        asked.add(nextQ.id);

        // Simulate realistic oracle user choosing highest-likelihood empirical answer for trueBranch
        let bestOpt = nextQ.options[0].id;
        let bestLikelihood = -1;
        for (const opt of nextQ.options) {
          const lk = nextQ.likelihoodMatrixMicro[opt.id][trueBranch];
          if (lk > bestLikelihood) {
            bestLikelihood = lk;
            bestOpt = opt.id;
          }
        }

        const lkVec = nextQ.likelihoodMatrixMicro[bestOpt];
        const unnorm = probs.map((p, b) => BigInt(p) * BigInt(lkVec[b]));
        probs = normalizeMicroProbs(unnorm);

        const sorted = [...probs].sort((a, b) => b - a);
        const top1 = sorted[0];
        const top2 = sorted[1];
        const winnerBranch = probs.indexOf(top1);

        if (top1 >= 800_000 && top1 >= 3 * top2) {
          if (winnerBranch !== trueBranch) {
            throw new Error(`[${cohort}] Converged to wrong branch ${winnerBranch} !== ${trueBranch}`);
          }
          lockedAtStep = step;
          break;
        }
      }

      if (lockedAtStep < 3 || lockedAtStep > 5) {
        throw new Error(
          `[${cohort} · branch ${trueBranch}] Expected convergence in 3–5 questions, got ${lockedAtStep}`
        );
      }
      if (lockedAtStep > maxStepsObserved) maxStepsObserved = lockedAtStep;
      if (lockedAtStep < minStepsObserved) minStepsObserved = lockedAtStep;
    }
  }

  const byCategory = {
    RETRODICTIVE_TIMELINE: allQuestions.filter((q) => q.category === 'RETRODICTIVE_TIMELINE').length,
    SOMATIC_MEDICAL: allQuestions.filter((q) => q.category === 'SOMATIC_MEDICAL').length,
    KINSHIP_TOPOLOGY: allQuestions.filter((q) => q.category === 'KINSHIP_TOPOLOGY').length,
  };

  return {
    questions: allQuestions,
    stats: {
      total: allQuestions.length,
      chartIrDrivenCount,
      shichenDrivenCount,
      byCategory,
      convergenceMinQuestions: minStepsObserved,
      convergenceMaxQuestions: maxStepsObserved,
    },
  };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCli) {
  const checkOnly = process.argv.includes('--check');
  const { questions, stats } = compileRectificationBank();
  const serialized = JSON.stringify(questions, null, 2) + '\n';

  if (checkOnly) {
    const existing = fs.readFileSync(OUTPUT_PATH, 'utf8');
    if (existing !== serialized) {
      console.error('ERROR: question_bank.json is out of sync with compile_bank.mjs!');
      process.exit(1);
    }
    console.log(`[vanmenh-rectification-bank] VALIDATED OK — ${stats.total} questions:`, stats);
  } else {
    fs.writeFileSync(OUTPUT_PATH, serialized, 'utf8');
    console.log(
      `[vanmenh-rectification-bank] COMPILED ${stats.total} questions -> ${OUTPUT_PATH}`,
      stats
    );
  }
}
