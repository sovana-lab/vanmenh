export type LifeEventDomain =
  | 'Career'
  | 'Wealth'
  | 'Marriage'
  | 'Health'
  | 'Family'
  | 'Travel';

export type EventPolarity = 'Positive' | 'Negative' | 'TurningPoint';

export interface ExtractedLifeEvent {
  year: number;
  domain: LifeEventDomain;
  polarity: EventPolarity;
  weight: number;
  summary_vi: string;
}

export interface ExtractNarrativeOptions {
  birthYear?: number;
  maxEvents?: number;
}

const YEAR_RE = /\b(19\d{2}|20\d{2}|2100)\b/g;
const BIRTH_CLAUSE_RE =
  /\b(?:sinh\s+nam|sinh\s+ngay|chao\s+doi|ra\s+doi|born\s+in|born\s+on)\b/i;

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function cleanSnippet(raw: string, maxLen = 160): string {
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trim()}…`;
}

interface KeywordRule {
  /** Checked against lowercased diacritic-preserved text when set */
  diacriticPattern?: RegExp;
  /** Fallback checked against stripped-diacritic text when diacriticPattern is absent */
  pattern?: RegExp;
  weightBoost?: number;
}

const DOMAIN_RULES: Record<LifeEventDomain, readonly KeywordRule[]> = {
  Marriage: [
    { pattern: /\b(?:ket hon|cuoi|dam cuoi|lap gia dinh|dinh hon|hon nhan)\b/, weightBoost: 0.6 },
    { pattern: /\b(?:ly hon|ly than|chia tay|vo chong|ban doi|tinh duyen|tinh cam)\b/, weightBoost: 0.5 },
    { pattern: /\b(?:nguoi yeu|ban gai|ban trai|yeu duong)\b/, weightBoost: 0.2 },
  ],
  Career: [
    { diacriticPattern: /\b(?:mở công ty|khởi nghiệp|thành lập|thăng chức|bổ nhiệm|nhậm chức)\b/, weightBoost: 0.6 },
    { pattern: /\b(?:thang chuc|bo nhiem|nham chuc|khoi nghiep|thanh lap)\b/, weightBoost: 0.6 },
    { pattern: /\b(?:tot nghiep|do dai hoc|thi do|trung tuyen|hoc bong|giai thuong|huy chuong|vo dich)\b/, weightBoost: 0.5 },
    { pattern: /\b(?:sa thai|mat viec|nghi viec|chuyen viec|that nghiep|ra mat|debut|noi tieng)\b/, weightBoost: 0.4 },
    { pattern: /\b(?:su nghiep|cong danh|cong viec|nghe nghiep|di lam|lam viec|thang tien|chuc vu|truong nhom|quan ly)\b/, weightBoost: 0.2 },
  ],
  Wealth: [
    { diacriticPattern: /\b(?:tăng thu nhập|tăng lương|thu nhập tăng|phá sản|vỡ nợ|thua lỗ|mất tiền)\b/, weightBoost: 0.6 },
    { pattern: /\b(?:pha san|vo no|thua lo|mat tien|bi lua|trung so|trung dam)\b/, weightBoost: 0.6 },
    { pattern: /\b(?:dau tu|kinh doanh|co phieu|bat dong san|mua dat|ban dat|tau nha|mua nha)\b/, weightBoost: 0.5 },
    { pattern: /\b(?:tai chinh|tien bac|thu nhap|tai san|giau|kiem duoc|lai lon|tang luong|no nan)\b/, weightBoost: 0.3 },
  ],
  Health: [
    { diacriticPattern: /\b(?:phẫu thuật|mổ|tai nạn|cấp cứu|nhập viện|đột quỵ|ung thư|chấn thương)\b/, weightBoost: 0.7 },
    { pattern: /\b(?:phau thuat|tai nan|cap cuu|nhap vien|dot quy|ung thu|chan thuong)\b/, weightBoost: 0.7 },
    { diacriticPattern: /\b(?:bệnh|ốm|sức khỏe|suy nhược|gãy tay|gãy chân|khỏi bệnh|bình phục|nằm viện)\b/, weightBoost: 0.4 },
    { pattern: /\b(?:benh|suc khoe|suy nhuoc|gay tay|gay chan|khoi benh|binh phuc|nam vien)\b/, weightBoost: 0.4 },
  ],
  Family: [
    { diacriticPattern: /\b(?:qua đời|chịu tang|để tang|sinh con|con đầu lòng|có con|mất cha|mất mẹ|mất bố|mất má|bố mất|mẹ mất)\b/, weightBoost: 0.6 },
    { pattern: /\b(?:qua doi|chieu tang|de tang|sinh con|con dau long|co con|mat cha|mat me|mat bo|mat ma|bo mat|me mat)\b/, weightBoost: 0.6 },
    { pattern: /\b(?:gia dinh|cha me|bo me|con cai|doan tu|gia dao)\b/, weightBoost: 0.3 },
  ],
  Travel: [
    { pattern: /\b(?:dinh cu|di cu|xuat ngoai|di nuoc ngoai|du hoc|luu dien)\b/, weightBoost: 0.6 },
    { pattern: /\b(?:chuyen nha|don nha|chuyen cho o|chuyen cong tac|sang my|sang nhat|sang phap|vao sai gon|ra ha noi|thanh pho moi)\b/, weightBoost: 0.4 },
    { pattern: /\b(?:du lich|di xa|di chuyen|chuyen song)\b/, weightBoost: 0.2 },
  ],
};

const POSITIVE_DIACRITIC_PATTERNS: readonly RegExp[] = [
  /\b(?:tăng thu nhập|tăng lương|thu nhập tăng|mở công ty|khởi nghiệp|ổn định|thành công)\b/,
];

const POSITIVE_PATTERNS: readonly RegExp[] = [
  /\b(?:thang chuc|bo nhiem|nham chuc|do dai hoc|thi do|trung tuyen|tot nghiep|hoc bong)\b/,
  /\b(?:thanh cong|giau|lai lon|kiem duoc|trung|phat dat|thang tien|tang luong|on dinh)\b/,
  /\b(?:ket hon|cuoi|dam cuoi|lap gia dinh|dinh hon|sinh con|con dau long|co con)\b/,
  /\b(?:giai thuong|huy chuong|vo dich|noi tieng|khoi nghiep|khoi benh|binh phuc|mua nha|mua dat|tau nha)\b/,
];

const NEGATIVE_DIACRITIC_PATTERNS: readonly RegExp[] = [
  /\b(?:phẫu thuật|mổ|tai nạn|cấp cứu|nhập viện|chấn thương|bệnh|ốm|mất tiền|thua lỗ|phá sản|chịu tang|để tang|qua đời)\b/,
  /\b(?:mất cha|mất mẹ|mất bố|mất má|bố mất|mẹ mất|cha mất|ông mất|bà mất)\b/,
];

const NEGATIVE_PATTERNS: readonly RegExp[] = [
  /\b(?:pha san|vo no|thua lo|mat tien|bi lua|no nan)\b/,
  /\b(?:sa thai|mat viec|that nghiep|that bai|khung hoang|suy sup|thu thach)\b/,
  /\b(?:ly hon|ly than|chia tay)\b/,
  /\b(?:phau thuat|tai nan|chan thuong|nhap vien|cap cuu|dot quy|ung thu|gay tay|gay chan)\b/,
  /\b(?:qua doi|chieu tang|de tang)\b/,
  /\b(?:mat cha|mat me|mat bo|mat ma|bo mat|me mat|cha mat|ong mat|ba mat)\b/,
];

const TURNING_POINT_PATTERNS: readonly RegExp[] = [
  /\b(?:chuyen viec|chuyen nha|don nha|doi nganh|xuat ngoai|dinh cu|di cu|du hoc)\b/,
  /\b(?:ra mat|debut|buoc ngoat|thay doi|lap nghiep|re huong|chuyen cong tac|chuyen cho o|thanh pho moi)\b/,
];

function matchesRule(lowered: string, normalized: string, rule: KeywordRule): boolean {
  if (rule.diacriticPattern && rule.diacriticPattern.test(lowered)) {
    return true;
  }
  if (rule.pattern && rule.pattern.test(normalized)) {
    return true;
  }
  return false;
}

function classifyDomain(
  lowered: string,
  normalized: string,
): { domain: LifeEventDomain; boost: number; matched: boolean } {
  let bestDomain: LifeEventDomain = 'Career';
  let bestScore = 0;

  for (const domain of Object.keys(DOMAIN_RULES) as LifeEventDomain[]) {
    let score = 0;
    for (const rule of DOMAIN_RULES[domain]) {
      if (matchesRule(lowered, normalized, rule)) {
        score += 1 + (rule.weightBoost ?? 0);
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestDomain = domain;
    }
  }

  return {
    domain: bestDomain,
    boost: Math.min(1.0, bestScore * 0.35),
    matched: bestScore > 0,
  };
}

function classifyPolarity(
  lowered: string,
  normalized: string,
): { polarity: EventPolarity; boost: number } {
  let posHits = 0;
  let negHits = 0;
  let turnHits = 0;

  for (const re of POSITIVE_DIACRITIC_PATTERNS) {
    if (re.test(lowered)) posHits += 1;
  }
  for (const re of POSITIVE_PATTERNS) {
    if (re.test(normalized)) posHits += 1;
  }
  for (const re of NEGATIVE_DIACRITIC_PATTERNS) {
    if (re.test(lowered)) negHits += 1;
  }
  for (const re of NEGATIVE_PATTERNS) {
    if (re.test(normalized)) negHits += 1;
  }
  for (const re of TURNING_POINT_PATTERNS) {
    if (re.test(normalized)) turnHits += 1;
  }

  if (negHits > posHits) {
    return { polarity: 'Negative', boost: Math.min(0.6, negHits * 0.25) };
  }
  if (posHits > negHits) {
    return { polarity: 'Positive', boost: Math.min(0.6, posHits * 0.25) };
  }
  if (turnHits > 0) {
    return { polarity: 'TurningPoint', boost: 0.2 };
  }
  return { polarity: 'TurningPoint', boost: 0 };
}

/**
 * Offline, stateless, zero-PII Vietnamese narrative life-event extractor.
 * Parses free-form text or celebrity biographies into structured life events
 * compatible with `rectify_from_life_events`.
 */
export function extractNarrativeEvents(
  narrativeText: string,
  options?: ExtractNarrativeOptions,
): ExtractedLifeEvent[] {
  if (typeof narrativeText !== 'string' || !narrativeText.trim()) return [];

  const birthYear = options?.birthYear;
  const maxEvents = Math.min(20, Math.max(1, options?.maxEvents ?? 20));
  const maxAllowedYear = new Date().getUTCFullYear() + 1;

  // Split on newlines, semicolons, bullets, sentence periods (not decimals),
  // and commas/conjunctions preceding another year (e.g. "2018 kết hôn, 2020 sinh con").
  const clauses = narrativeText
    .split(
      /[\n\r;•]+|(?<!\d)\.(?!\d)|\.\s+|,\s*(?=(?:năm\s+|nam\s+)?(?:19\d{2}|20\d{2}|2100)\b)|(?:\s+(?:nhưng|nhung|rồi|roi|sau\s+đó|sau\s+do|tuy\s+nhiên|tuy\s+nhien)\s+(?=(?:năm\s+|nam\s+)?(?:19\d{2}|20\d{2}|2100)\b))/gi,
    )
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  const dedup = new Map<string, ExtractedLifeEvent>();

  for (const clause of clauses) {
    const lowered = clause.toLowerCase();
    const normalized = stripDiacritics(clause);
    const years = Array.from(clause.matchAll(YEAR_RE)).map((m) => Number(m[1]));
    if (years.length === 0) continue;

    const isPureBirthClause = BIRTH_CLAUSE_RE.test(normalized);

    for (const year of years) {
      if (!Number.isInteger(year) || year < 1900 || year > maxAllowedYear) continue;
      if (birthYear !== undefined) {
        if (year < birthYear) continue;
        if (year === birthYear && isPureBirthClause) continue;
      }

      const { domain, boost: domainBoost, matched } = classifyDomain(lowered, normalized);
      if (!matched) continue;

      const { polarity, boost: polarityBoost } = classifyPolarity(lowered, normalized);
      const weight = Number(Math.min(3.0, Math.max(0.8, 1.0 + domainBoost + polarityBoost)).toFixed(2));
      const summary_vi = cleanSnippet(clause);

      const key = `${year}:${domain}:${polarity}`;
      const existing = dedup.get(key);
      if (!existing || weight > existing.weight) {
        dedup.set(key, {
          year,
          domain,
          polarity,
          weight,
          summary_vi,
        });
      }
    }
  }

  return Array.from(dedup.values())
    .sort((a, b) => a.year - b.year || b.weight - a.weight)
    .slice(0, maxEvents);
}
