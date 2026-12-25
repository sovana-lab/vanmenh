/**
 * Tier 3 Shared Engine Composer — ReadingDocumentV2 Builder.
 *
 * Strict DAG Invariant: imports ONLY Tier 0 (`shared/contracts/`),
 * Tier 1 (`shared/engine/helpers/`), Tier 2 (`shared/engine/rules/`),
 * and Tier 3 siblings (`topicEvidenceCore`, `discourseComposer`).
 * Zero external/Node/DOM deps, zero PII.
 *
 * Single server-side source of truth feeding all 4 Web reading surfaces:
 * 1. PlainReadingView (Hero + 6 Style A chapters)
 * 2. DateReading (Unknown hour: 3 pillars + dayOnlyBazi + tanBienBirthContext)
 * 3. PalaceEditorialSheet / PalaceDetailContent (all 12 palaces incl. 5 non-default)
 * 4. PrintFullDossier (clean A4 print view)
 */
import {
  GROUNDED_READING_TOPICS,
  type EvidenceMatchedRule,
  type GroundedReadingTopic,
  type GroundedReadingsBundleMap,
  type HourCertaintyMode,
  type ReadingEvidencePacket,
  type SourceExcerpt,
} from '../../contracts/groundedReadingTypes.js';
import {
  READING_DOCUMENT_SCHEMA_VERSION,
  type ChapterBaziBlockV2,
  type ChapterChartEvidenceInput,
  type ChapterDocumentV2,
  type DateReadingPillarV2,
  type DateReadingV2,
  type HeroSummaryV2,
  type PalaceReadingDetailV2,
  type PalaceReadingNoteV2,
  type ReadingChapterId,
  type ReadingChartMetaInput,
  type ReadingDocumentV2,
  type ReadingPalaceAgeMeta,
  type ReadingPalaceSnapshot,
  type ReadingSihuaTransformInput,
  type ReadingSiloId,
  type ReadingTamPhuongSnapshot,
  type ReadingTimingContextInput,
  type TanBienBirthContextItemV2,
  type TanBienBirthContextV2,
} from '../../contracts/readingDocument.js';
import {
  buildPalaceAuxSynthesisSentence,
  buildThayBoiPalaceSummaryVi,
  describeHealthCulturalFacts,
  describePalaceAbstention,
  getTamHopIndices,
  getXungChieuIndex,
  hasPalaceResident,
  matchAuxiliaryRulesForPalace,
  translateTuanTrietNaturalVi,
  type AuxiliaryRuleDataEntry,
  type FiveElementVi,
  type LunarSeasonVi,
  type TopicAnnualInput,
  type TopicPalaceInput,
  type TopicStarInput,
} from '../helpers/palaceHelpers.js';
import {
  BRANCH_ELEMENT,
  HAI_PAIRS,
  LUC_HOP,
  PHA_PAIRS,
  SELF_HINH,
  STEM_ELEMENT,
  branchIdx,
  detectCompletedTamHinh,
  isPairPartialTamHinh,
  pairKey,
  type TopicBaziInput,
} from '../helpers/baziHelpers.js';
import {
  buildDayOnlyBaziObservations,
  evaluateCungThongDieuHau,
} from '../rules/baziZbzqEvaluators.js';
import { evaluateAllFivePalacesDetailV2 } from '../rules/fivePalacesRules.js';
import {
  buildTanBienBirthContext,
  lookupTanBienNapAm,
} from '../rules/tanBienExpandedRules.js';
import {
  evaluateToanThuQ1Patterns,
  selectToanThuPatternsForChapter,
  type ToanThuChapterKey,
  type ToanThuMatchedPattern,
} from '../rules/toanThuCachCucDetector.js';
import { buildTopicEvidencePacketCore } from './topicEvidenceCore.js';
import {
  DEFAULT_CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
  analyzeBacPhaiLienHoan,
  buildChartNarrativeSpineV2,
  calibratePalaceAndAgeCue,
  composeChapterFromPacket,
  composeTatAchChapter,
  computeChapterWordCount,
  computeReadingMinutes,
  countWordsVi,
  isBareLeadInStub,
  sanitizeConsumerProse,
  splitIntoReadableParagraphs,
  stripInternalCorpusMarkers,
  stripRepeatedDisclaimers,
  type BacPhaiChuyenKyChain,
  type BacPhaiContextInput,
  type BacPhaiDaiHanSihuaContextInput,
  type BacPhaiDiepHoaHit,
  type BacPhaiKyLoopHit,
  type BacPhaiLaiNhanDungTargetInput,
  type BacPhaiLaiNhanInput,
  type BacPhaiLaiNhanTheDungInput,
  type BacPhaiLienHoanAnalysis,
  type BacPhaiPalaceTuHoaEntryInput,
  type BacPhaiPhiCungPalaceEntryInput,
  type BacPhaiPhiTinhFlightInput,
  type BacPhaiSelfTransformInput,
  type BacPhaiTheDungSummary,
  type BacPhaiTuHoaItemInput,
  type BacPhaiTuHoaPhaTuHit,
  type SiloMatchedRuleInput,
} from './discourseComposer.js';

export type {
  BacPhaiChuyenKyChain,
  BacPhaiContextInput,
  BacPhaiDaiHanSihuaContextInput,
  BacPhaiDiepHoaHit,
  BacPhaiKyLoopHit,
  BacPhaiLaiNhanDungTargetInput,
  BacPhaiLaiNhanInput,
  BacPhaiLaiNhanTheDungInput,
  BacPhaiLienHoanAnalysis,
  BacPhaiPalaceTuHoaEntryInput,
  BacPhaiPhiCungPalaceEntryInput,
  BacPhaiPhiTinhFlightInput,
  BacPhaiSelfTransformInput,
  BacPhaiTheDungSummary,
  BacPhaiTuHoaItemInput,
  BacPhaiTuHoaPhaTuHit,
  SiloMatchedRuleInput,
};

export const READING_DOCUMENT_RULE_VERSION = '2026.12.17-v2.2' as const;

export const CULTURAL_TAT_ACH_SCOPE_NOTE_VI = DEFAULT_CULTURAL_TAT_ACH_SCOPE_NOTE_VI;

export const METHODOLOGY_FOOTER_VI =
  'Ghi chú phương pháp: Phần Tử Vi đối chiếu riêng hệ Nam Phái theo Tử Vi Đẩu Số Tân Biên (Vân Đằng Thái Thứ Lang), tách biệt hoàn toàn với phần Bát Tự đối chiếu theo Tử Bình Chân Thuyên và Cùng Thông Bảo Giám. Mọi nhận định đều phụ thuộc vào độ chính xác của giờ sinh, học phái, độ sáng miếu–hãm và Tuần–Triệt; chỉ mang tính tham khảo tự đối chiếu, không phải dự báo định mệnh hay kết luận y khoa.';

function buildMethodologyFooterVi(silo: ReadingSiloId): string {
  if (silo === 'nam-phai') return METHODOLOGY_FOOTER_VI;
  if (silo === 'toan-thu') {
    return 'Ghi chú phương pháp: Phần Tử Vi đối chiếu riêng hệ phái Tử Vi Đẩu Số Toàn Thư, tách biệt hoàn toàn với phần Bát Tự đối chiếu theo Tử Bình Chân Thuyên và Cùng Thông Bảo Giám. Mọi nhận định đều phụ thuộc vào độ chính xác của giờ sinh, học phái, độ sáng miếu–hãm và Tuần–Triệt; chỉ mang tính tham khảo tự đối chiếu, không phải dự báo định mệnh hay kết luận y khoa.';
  }
  return 'Ghi chú phương pháp: Phần Tử Vi đối chiếu riêng hệ phái Bắc Phái Phi Tinh Tứ Hóa (Lai Nhân Cung, Phi Cung Tứ Hóa và Tự Hóa), tách biệt hoàn toàn với phần Bát Tự đối chiếu theo Tử Bình Chân Thuyên và Cùng Thông Bảo Giám. Mọi nhận định đều phụ thuộc vào độ chính xác của giờ sinh, học phái và khung vận hạn; chỉ mang tính tham khảo tự đối chiếu, không phải dự báo định mệnh hay kết luận y khoa.';
}

export interface ReadingDocumentPillarMeta {
  readonly roleVi: string;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly napAmVi?: string | undefined;
}

export interface ReadingDocumentBuilderInput {
  readonly silo: ReadingSiloId;
  readonly hourKnown: boolean;
  readonly hourCertaintyMode: HourCertaintyMode;
  readonly targetYear: number;
  readonly palacesByBranch: readonly TopicPalaceInput[];
  readonly menhBranch?: number | undefined;
  readonly thanBranch?: number | undefined;
  readonly cucNameVi?: string | undefined;
  readonly menhCucRelationVi?: string | undefined;
  readonly amDuongLyVi?: string | undefined;
  readonly yinYangLabelVi?: string | undefined;
  readonly napAmVi?: string | undefined;
  readonly lunarYearStemVi?: string | undefined;
  readonly lunarYearCanChiVi?: string | undefined;
  readonly lunarMonth?: number | undefined;
  readonly calendarLunarMonth?: number | undefined;
  readonly isLeapMonth?: boolean | undefined;
  readonly lunarSeasonVi?: LunarSeasonVi | undefined;
  readonly shichenBranchVi?: string | undefined;
  readonly annual?: TopicAnnualInput | undefined;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly chartMeta?: ReadingChartMetaInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly chapterEvidenceById?:
    | Readonly<Partial<Record<ReadingChapterId, ChapterChartEvidenceInput>>>
    | undefined;
  readonly bazi?: TopicBaziInput | undefined;
  readonly baziPillarsMeta?: readonly ReadingDocumentPillarMeta[] | undefined;
  readonly precomputedReadings?: GroundedReadingsBundleMap | undefined;
  readonly siloMatchedRules?: readonly SiloMatchedRuleInput[] | undefined;
  readonly bacPhaiContext?: BacPhaiContextInput | undefined;
  readonly isSolarTermDayAmbiguity?: boolean | undefined;
  readonly solarTermNameVi?: string | undefined;
}

function deriveLunarSeasonFromMonth(month?: number): LunarSeasonVi | undefined {
  if (typeof month !== 'number' || !Number.isInteger(month) || month < 1 || month > 12) {
    return undefined;
  }
  if (month <= 3) return 'Xuân';
  if (month <= 6) return 'Hạ';
  if (month <= 9) return 'Thu';
  return 'Đông';
}

function buildSiloBoundaryNote(silo: ReadingSiloId): string | undefined {
  if (silo === 'nam-phai') return undefined;
  if (silo === 'toan-thu') {
    return 'Đang xem theo hệ phái Tử Vi Đẩu Số Toàn Thư: hệ thống giữ nguyên an sao 12 cung, đối chiếu quy tắc Toàn Thư đã kiểm chứng và Bát Tự độc lập (Tử Bình Chân Thuyên), tách biệt hoàn toàn với hệ Nam Phái.';
  }
  return 'Đang xem theo hệ phái Bắc Phái Phi Tinh Tứ Hóa: hệ thống giữ nguyên an sao 12 cung, Lai Nhân Cung, ma trận Phi Tứ Hóa và đối chiếu Bát Tự độc lập (Tử Bình Chân Thuyên), tách biệt hoàn toàn với hệ Nam Phái.';
}

const PALACE_NAME_TO_KB_DOMAIN: Readonly<Record<string, string>> = {
  'Mệnh': 'menh',
  'Phúc Đức': 'phuc',
  'Quan Lộc': 'quan',
  'Tài Bạch': 'tai',
  'Điền Trạch': 'dien',
  'Phu Thê': 'phu_the',
  'Thiên Di': 'thien_di',
  'Phụ Mẫu': 'phu_mau',
  'Huynh Đệ': 'huynh_de',
  'Tử Tức': 'tu_tuc',
  'Nô Bộc': 'no_boc',
  'Giao Hữu': 'no_boc',
};

const FIVE_NON_DEFAULT_PALACE_NAMES = new Set([
  'Phụ Mẫu',
  'Thiên Di',
  'Nô Bộc',
  'Giao Hữu',
  'Tử Tức',
  'Huynh Đệ',
]);

// ---------------------------------------------------------------------------
// Gen-8 Multi-School Purity & Raw Brightness Localization Primitives
// ---------------------------------------------------------------------------

const BAC_PHAI_18_CORE_STARS: ReadonlySet<string> = new Set([
  'Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh',
  'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương',
  'Thất Sát', 'Phá Quân',
  'Tả Phụ', 'Tả Phù', 'Hữu Bật', 'Văn Xương', 'Văn Khúc',
]);

const BAC_PHAI_4_TRO_TINH: ReadonlySet<string> = new Set([
  'Tả Phụ', 'Tả Phù', 'Hữu Bật', 'Văn Xương', 'Văn Khúc',
]);

const TOAN_THU_NO_MIEU_STARS: ReadonlySet<string> = new Set([
  'Địa Không', 'Địa Kiếp', 'Lộc Tồn',
]);

const RAW_BRIGHTNESS_LOCALIZED_VI: Readonly<Record<string, string>> = {
  M: 'Miếu',
  V: 'Vượng',
  D: 'Đắc',
  B: 'Bình',
  H: 'Hãm',
  'Miếu': 'Miếu',
  'Vượng': 'Vượng',
  'Đắc': 'Đắc',
  'Bình': 'Bình',
  'Hãm': 'Hãm',
  'Miếu địa': 'Miếu',
  'Vượng địa': 'Vượng',
  'Đắc địa': 'Đắc',
  'Bình hòa': 'Bình',
  'Hãm địa': 'Hãm',
  'Bất': 'Bất đắc địa',
  'Bất đắc': 'Bất đắc địa',
  'Bất đắc địa': 'Bất đắc địa',
  'Lợi': 'Lợi địa',
  'Lợi địa': 'Lợi địa',
};

function localizeBrightnessTokenVi(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  return RAW_BRIGHTNESS_LOCALIZED_VI[trimmed] ?? trimmed;
}

function formatLocalizedStarLabel(star: TopicStarInput, silo: ReadingSiloId): string {
  const suppressBrightness =
    silo === 'bac-phai-phi-tinh' ||
    (silo === 'toan-thu' && TOAN_THU_NO_MIEU_STARS.has(star.name));
  const br = suppressBrightness ? undefined : localizeBrightnessTokenVi(star.brightness);
  const parts = [br, star.sihuaTransform].filter(Boolean);
  return parts.length > 0 ? `${star.name} (${parts.join(', ')})` : star.name;
}

function normalizeBrightnessEnumsInText(text: string, silo: ReadingSiloId): string {
  let out = text
    // First collapse any pre-existing repeated phrases so the function is 100% idempotent
    .replace(/Bất(?:\s+đắc\s+địa)+/g, 'Bất đắc địa')
    .replace(/Lợi(?:\s+địa)+/g, 'Lợi địa')
    // Replace slash combos like "Bất/Miếu", "Miếu/Bất", "Lợi/Miếu" cleanly without leaving "Bất/" or "– Bất"
    .replace(/\bBất(?:\s+đắc\s+địa)?\s*\/\s*(Miếu|Vượng|Đắc|Bình|Hãm|Lợi địa|Lợi)\b/g, 'Bất đắc địa và $1')
    .replace(/\b(Miếu|Vượng|Đắc|Bình|Hãm)\s*\/\s*Bất(?:\s+đắc\s+địa)?(?![\p{L}\p{N}])/gu, '$1 và Bất đắc địa')
    .replace(/\bLợi(?:\s+địa)?\s*\/\s*(Miếu|Vượng|Đắc|Bình|Hãm|Bất đắc địa|Bất)\b/g, 'Lợi địa và $1')
    .replace(/\b(Miếu|Vượng|Đắc|Bình|Hãm)\s*\/\s*Lợi(?:\s+địa)?(?![\p{L}\p{N}])/gu, '$1 và Lợi địa')
    // Replace "(Bất)" / "(Bất, ...)" and "(Lợi)" / "(Lợi, ...)"
    .replace(/\(Bất(?=[,)])/g, '(Bất đắc địa')
    .replace(/\(Lợi(?=[,)])/g, '(Lợi địa')
    // Replace bare "– Bất" and "– Lợi" with comma so raw "– Bất" / "– Lợi" never matches (preserve already-localized "– Bất đắc địa")
    .replace(/\s*[–—-]\s*Bất(?!\s+đắc\s+địa)(?:\s+đắc)?(?![\p{L}\p{N}])/gu, ', Bất đắc địa')
    .replace(/\s*[–—-]\s*Lợi(?:\s+địa)?(?![\p{L}\p{N}])/gu, ', Lợi địa')
    // Final idempotency guard
    .replace(/Bất(?:\s+đắc\s+địa)+/g, 'Bất đắc địa')
    .replace(/Lợi(?:\s+địa)+/g, 'Lợi địa');

  if (silo === 'toan-thu' || silo === 'bac-phai-phi-tinh') {
    out = out
      .replace(/(Địa Không|Địa Kiếp|Lộc Tồn)\s*\(\s*Miếu\s*\)/g, '$1')
      .replace(/(Địa Không|Địa Kiếp|Lộc Tồn)\s*[–—-]\s*Miếu(?=[,)\s.;]|$)/g, '$1');
  }
  return out;
}

function sanitizePalacesForSilo(
  palaces: readonly TopicPalaceInput[],
  silo: ReadingSiloId,
): readonly TopicPalaceInput[] {
  const mapStar = (s: TopicStarInput, stripBrightness: boolean): TopicStarInput => {
    const nextBr = stripBrightness ? null : (localizeBrightnessTokenVi(s.brightness) ?? null);
    return nextBr === s.brightness ? s : { ...s, brightness: nextBr };
  };

  if (silo === 'bac-phai-phi-tinh') {
    return palaces.map((p) => ({
      ...p,
      tuanTrung: false,
      trietLo: false,
      trangSinhLabel: null,
      bacSyLabel: null,
      tamKhongTypes: [],
      luuDongTinh: [],
      majorStars: p.majorStars.map((s) => mapStar(s, true)),
      borrowedMajorStars: p.borrowedMajorStars.map((s) => mapStar(s, true)),
      minorStars: p.minorStars
        .filter((s) => BAC_PHAI_18_CORE_STARS.has(s.name))
        .map((s) => mapStar(s, true)),
    }));
  }

  if (silo === 'toan-thu') {
    return palaces.map((p) => ({
      ...p,
      majorStars: p.majorStars.map((s) => mapStar(s, false)),
      borrowedMajorStars: p.borrowedMajorStars.map((s) => mapStar(s, false)),
      minorStars: p.minorStars.map((s) => mapStar(s, TOAN_THU_NO_MIEU_STARS.has(s.name))),
    }));
  }

  return palaces.map((p) => ({
    ...p,
    majorStars: p.majorStars.map((s) => mapStar(s, false)),
    borrowedMajorStars: p.borrowedMajorStars.map((s) => mapStar(s, false)),
    minorStars: p.minorStars.map((s) => mapStar(s, false)),
  }));
}

function isBacPhai18CoreLabel(label: string): boolean {
  for (const star of BAC_PHAI_18_CORE_STARS) {
    if (label.startsWith(star)) return true;
  }
  return false;
}

function sanitizePalaceSnapshotForSilo(
  snap: ReadingPalaceSnapshot,
  silo: ReadingSiloId,
): ReadingPalaceSnapshot {
  const normList = (arr: readonly string[]) =>
    arr.map((item) => normalizeBrightnessEnumsInText(item, silo));

  if (silo === 'bac-phai-phi-tinh') {
    const filterCore = (arr: readonly string[]) =>
      normList(arr)
        .filter(isBacPhai18CoreLabel)
        .map((s) => s.replace(/^(Tả Phụ|Tả Phù|Hữu Bật|Văn Xương|Văn Khúc)\s*\([^)]*\)/, '$1'));
    return {
      ...snap,
      tuanTrung: false,
      trietLo: false,
      trangSinhLabel: undefined,
      directMajorStarsVi: normList(snap.directMajorStarsVi),
      borrowedMajorStarsVi: normList(snap.borrowedMajorStarsVi),
      catTinhVi: filterCore(snap.catTinhVi),
      satBaiTinhVi: [],
      sihuaStarsVi: normList(snap.sihuaStarsVi),
      ...(snap.daiHanSihuaVi ? { daiHanSihuaVi: normList(snap.daiHanSihuaVi) } : {}),
      ...(snap.luuNienSihuaVi ? { luuNienSihuaVi: normList(snap.luuNienSihuaVi) } : {}),
    };
  }

  return {
    ...snap,
    directMajorStarsVi: normList(snap.directMajorStarsVi),
    borrowedMajorStarsVi: normList(snap.borrowedMajorStarsVi),
    catTinhVi: normList(snap.catTinhVi),
    satBaiTinhVi: normList(snap.satBaiTinhVi),
    sihuaStarsVi: normList(snap.sihuaStarsVi),
    ...(snap.daiHanSihuaVi ? { daiHanSihuaVi: normList(snap.daiHanSihuaVi) } : {}),
    ...(snap.luuNienSihuaVi ? { luuNienSihuaVi: normList(snap.luuNienSihuaVi) } : {}),
  };
}

function sanitizeChapterEvidenceForSilo(
  chapterEvidenceById:
    | Readonly<Partial<Record<ReadingChapterId, ChapterChartEvidenceInput>>>
    | undefined,
  allPalaces: readonly TopicPalaceInput[],
  silo: ReadingSiloId,
): Readonly<Partial<Record<ReadingChapterId, ChapterChartEvidenceInput>>> | undefined {
  if (!chapterEvidenceById) return undefined;
  const out: Partial<Record<ReadingChapterId, ChapterChartEvidenceInput>> = {};
  for (const [key, ev] of Object.entries(chapterEvidenceById) as Array<
    [ReadingChapterId, ChapterChartEvidenceInput | undefined]
  >) {
    if (!ev) continue;
    let tamPhuong: ReadingTamPhuongSnapshot | undefined = ev.tamPhuong
      ? (() => {
          const tp = ev.tamPhuong;
          const normList = (arr: readonly string[]) =>
            arr.map((item) => normalizeBrightnessEnumsInText(item, silo));
          const catTinhVi =
            silo === 'bac-phai-phi-tinh'
              ? normList(tp.catTinhVi)
                  .filter(isBacPhai18CoreLabel)
                  .map((s) => s.replace(/^(Tả Phụ|Tả Phù|Hữu Bật|Văn Xương|Văn Khúc)\s*\([^)]*\)/, '$1'))
              : normList(tp.catTinhVi);
          const satBaiTinhVi = silo === 'bac-phai-phi-tinh' ? [] : normList(tp.satBaiTinhVi);
          let sihuaStarsVi = normList(tp.sihuaStarsVi);

          // For tai-dien, ensure Mệnh Tứ Hóa and seated Văn Khúc/Văn Xương in Tài Bạch tam hợp are represented
          if (key === 'tai-dien') {
            const taiPalace = allPalaces.find((p) => p.palaceName === 'Tài Bạch');
            if (taiPalace) {
              const relatedIndices = new Set<number>([
                taiPalace.branchIndex,
                getXungChieuIndex(taiPalace.branchIndex),
                ...getTamHopIndices(taiPalace.branchIndex),
              ]);
              const relatedPalaces = allPalaces.filter((p) => relatedIndices.has(p.branchIndex));
              const sihuaSet = new Set(sihuaStarsVi);
              for (const rp of relatedPalaces) {
                for (const st of [...rp.majorStars, ...rp.minorStars]) {
                  if (st.sihuaTransform && /^Hóa\s+(Lộc|Quyền|Khoa|Kỵ)$/.test(st.sihuaTransform)) {
                    const label = `${st.name} ${st.sihuaTransform} (${rp.palaceName})`;
                    if (!sihuaSet.has(label) && !sihuaStarsVi.some((x) => x.includes(st.name) && x.includes(st.sihuaTransform!))) {
                      sihuaSet.add(label);
                      sihuaStarsVi = [...sihuaStarsVi, label];
                    }
                  }
                }
              }
              const nextCat = [...catTinhVi];
              for (const rp of relatedPalaces) {
                for (const st of rp.minorStars) {
                  if (st.name === 'Văn Khúc' || st.name === 'Văn Xương') {
                    if (!nextCat.some((x) => x.startsWith(st.name))) {
                      nextCat.push(formatLocalizedStarLabel(st, silo));
                    }
                  }
                }
              }
              return {
                ...tp,
                ...(tp.opposite ? { opposite: sanitizePalaceSnapshotForSilo(tp.opposite, silo) } : {}),
                triads: tp.triads.map((t) => sanitizePalaceSnapshotForSilo(t, silo)),
                catTinhVi: nextCat,
                satBaiTinhVi,
                sihuaStarsVi,
              };
            }
          }

          return {
            ...tp,
            ...(tp.opposite ? { opposite: sanitizePalaceSnapshotForSilo(tp.opposite, silo) } : {}),
            triads: tp.triads.map((t) => sanitizePalaceSnapshotForSilo(t, silo)),
            catTinhVi,
            satBaiTinhVi,
            sihuaStarsVi,
          };
        })()
      : undefined;

    out[key] = {
      ...ev,
      primaryPalaces: ev.primaryPalaces.map((p) => sanitizePalaceSnapshotForSilo(p, silo)),
      companionPalaces: ev.companionPalaces.map((p) => sanitizePalaceSnapshotForSilo(p, silo)),
      ...(tamPhuong ? { tamPhuong } : {}),
    };
  }
  return out;
}

function slugPalaceCode(palaceName: string): string {
  const domain = PALACE_NAME_TO_KB_DOMAIN[palaceName];
  return domain ? domain.toUpperCase() : 'CUNG';
}

function resolveNamedSelfTransformStar(
  st: BacPhaiSelfTransformInput,
  flights: readonly BacPhaiPhiTinhFlightInput[],
  allPalaces: readonly TopicPalaceInput[],
): string | undefined {
  if (st.starName && st.starName.trim()) return st.starName.trim();
  const matchingFlight = flights.find(
    (f) =>
      f.fromBranchIndex === st.branchIndex &&
      f.isSelfTransform &&
      f.transform === st.transform &&
      Boolean(f.starName),
  );
  if (matchingFlight) return matchingFlight.starName;
  const palace = allPalaces.find((p) => p.branchIndex === st.branchIndex);
  if (palace) {
    const byTransform = [...palace.majorStars, ...palace.minorStars].find(
      (s) => s.sihuaTransform === st.transform && BAC_PHAI_18_CORE_STARS.has(s.name),
    );
    if (byTransform) return byTransform.name;
    const firstMajor = palace.majorStars[0]?.name;
    if (firstMajor) return firstMajor;
  }
  return undefined;
}

function formatNamedSelfTransformPhrase(
  st: BacPhaiSelfTransformInput,
  flights: readonly BacPhaiPhiTinhFlightInput[],
  allPalaces: readonly TopicPalaceInput[],
): string {
  const hoaShort = st.transform.replace(/^Hóa\s+/i, '');
  const kindVi = st.kind === 'huong_tam' ? 'Hướng Tâm Tự Hóa' : 'Ly Tâm Tự Hóa';
  const starName = resolveNamedSelfTransformStar(st, flights, allPalaces);
  return starName ? `${starName} ${kindVi} ${hoaShort}` : `${kindVi} ${hoaShort}`;
}

function buildBacPhaiFlightRule(
  flight: BacPhaiPhiTinhFlightInput,
  domain: string,
): SiloMatchedRuleInput {
  const isLoc = flight.transform === 'Hóa Lộc';
  const isKy = flight.transform === 'Hóa Kỵ';
  const isKhoa = flight.transform === 'Hóa Khoa';
  const code = isLoc ? 'LOC' : isKy ? 'KY' : isKhoa ? 'KHOA' : 'QUYEN';
  const ruleId = `BP-PHI-${slugPalaceCode(flight.fromPalaceName)}-${code}`;
  const polarity: 'CAT' | 'HUNG' | 'TRUNG' = isLoc || isKhoa ? 'CAT' : isKy ? 'HUNG' : 'TRUNG';
  const hoaShort = flight.transform.replace(/^Hóa\s+/, '');

  let claimVi: string;
  let adviceVi: string;
  if (flight.isSelfTransform) {
    claimVi = isLoc
      ? `Cung ${flight.fromPalaceName} phát sinh ${flight.starName} Ly Tâm Tự Hóa Lộc, khiến duyên thuận và nguồn lực dễ tự khởi phát nhưng cũng dễ tản mát nếu thiếu điểm thu giữ.`
      : isKy
        ? `Cung ${flight.fromPalaceName} phát sinh ${flight.starName} Ly Tâm Tự Hóa Kỵ, nội tại dễ tự tạo áp lực và xoay vòng băn khoăn nên cần kỷ luật chốt việc gọn gàng.`
        : `Cung ${flight.fromPalaceName} phát sinh ${flight.starName} Ly Tâm Tự Hóa ${hoaShort}, sắc thái cung có xu hướng tự điều chỉnh linh hoạt theo hoàn cảnh thực tế.`;
    adviceVi = isKy
      ? `Đặt giới hạn rành mạch cho các cam kết gắn với cung ${flight.fromPalaceName} để tránh tự gây hao tổn từ ${flight.starName} Tự Hóa Kỵ.`
      : `Thiết lập điểm neo lưu giữ thành quả và điều tiết nhịp triển khai tại cung ${flight.fromPalaceName} quanh ${flight.starName} Tự Hóa ${hoaShort}.`;
  } else if (isLoc) {
    claimVi = `Cung ${flight.fromPalaceName}${flight.fromStemVi ? ` (can ${flight.fromStemVi})` : ''} phi ${flight.starName} Hóa Lộc nhập ${flight.targetPalaceName} (${flight.targetBranchVi}), mở dòng trợ lực thuận duyên giữa ${flight.fromPalaceName} và ${flight.targetPalaceName}.`;
    adviceVi = `Tận dụng mạch liên kết giữa ${flight.fromPalaceName} và ${flight.targetPalaceName} từ ${flight.starName} Hóa Lộc để bồi đắp nền tảng dài lâu.`;
  } else if (isKy) {
    const clashPart = flight.isXungMenh
      ? ', xung thẳng cung Mệnh'
      : flight.isXungDoiCung
        ? ', xung ngược lại bản cung'
        : flight.oppositePalaceName
          ? `, xung chiếu cung ${flight.oppositePalaceName}`
          : '';
    const khoPart = flight.isNhapKho
      ? flight.isKhoLeaking
        ? ' (nhập kho nhưng tự hóa làm giảm độ giữ)'
        : ' (thế nhập kho thu tàng)'
      : '';
    claimVi = `Cung ${flight.fromPalaceName}${flight.fromStemVi ? ` (can ${flight.fromStemVi})` : ''} phi ${flight.starName} Hóa Kỵ nhập ${flight.targetPalaceName} (${flight.targetBranchVi})${clashPart}${khoPart}, báo hiệu điểm chấp niệm và áp lực cần xử lý dứt khoát.`;
    adviceVi = `Chủ động đặt biên an toàn và rà soát kỹ cam kết trên trục ${flight.fromPalaceName} – ${flight.targetPalaceName} do ${flight.starName} Hóa Kỵ kích hoạt.`;
  } else {
    claimVi = `Cung ${flight.fromPalaceName}${flight.fromStemVi ? ` (can ${flight.fromStemVi})` : ''} phi ${flight.starName} ${flight.transform} nhập ${flight.targetPalaceName} (${flight.targetBranchVi}), tăng trọng lực điều phối và độ mạch lạc sang mảng ${flight.targetPalaceName}.`;
    adviceVi = `Khai thác ${flight.starName} ${flight.transform} bằng kỷ luật phối hợp rành mạch giữa ${flight.fromPalaceName} và ${flight.targetPalaceName}.`;
  }

  return {
    ruleId,
    silo: 'bac-phai-phi-tinh',
    domain,
    polarity,
    stratum: 2,
    palace: flight.fromPalaceName,
    section: 'Phi Tứ Hóa',
    term: flight.isSelfTransform
      ? `${flight.fromPalaceName} · ${flight.starName} Ly Tâm Tự Hóa ${hoaShort}`
      : `${flight.fromPalaceName} phi ${flight.starName} Hóa ${hoaShort} nhập ${flight.targetPalaceName}`,
    claimVi,
    actionableAdviceVi: adviceVi,
    classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
    placementVi: `Trục ${flight.fromPalaceName} → ${flight.targetPalaceName} (${flight.targetBranchVi}), ${flight.starName} ${flight.transform}.`,
    flipConditionVi: `Đổi chiều khi gặp Tự Hóa hoặc đại vận xung trục ${flight.targetPalaceName}.`,
  };
}

function formatHuongTamDirectionVi(
  palaceName: string,
  branchIndex: number,
  transform: string,
  allPalaces: readonly TopicPalaceInput[],
  palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>>,
): string | undefined {
  const oppIdx = getXungChieuIndex(branchIndex);
  const oppPalace = allPalaces.find((p) => p.branchIndex === oppIdx);
  if (!oppPalace) return undefined;
  const oppStem = palaceAgeByBranch?.[oppIdx]?.stemVi;
  const oppTag = oppStem ? `${oppStem} ${oppPalace.branchVi}` : oppPalace.branchVi;
  const normTransform = /^Hóa\s+/i.test(transform.trim())
    ? transform.trim()
    : `Hóa ${transform.trim()}`;
  return `từ đối cung ${oppPalace.palaceName} (${oppTag}) phi ${normTransform} nhập ${palaceName}`;
}

function enrichBacPhaiKbRule(
  rule: SiloMatchedRuleInput,
  bacPhaiContext: BacPhaiContextInput | undefined,
  allPalaces: readonly TopicPalaceInput[],
  palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>>,
): SiloMatchedRuleInput {
  const flights = bacPhaiContext?.outboundFlights ?? [];
  const selfTransforms = bacPhaiContext?.selfTransforms ?? [];
  let claimVi = normalizeBrightnessEnumsInText(rule.claimVi, 'bac-phai-phi-tinh');
  let term = normalizeBrightnessEnumsInText(rule.term, 'bac-phai-phi-tinh');

  const matchedSt =
    selfTransforms.find((st) => st.palaceName === rule.palace) ??
    selfTransforms.find(
      (st) => claimVi.includes(`cung ${st.palaceName}`) || claimVi.includes(`Cung ${st.palaceName}`),
    );

  // Enrich vague "có Ly Tâm Tự Hóa" / "có Hướng Tâm Tự Hóa" with exact star + exact Hóa
  if (/có\s+(?:Ly Tâm\s+|Hướng Tâm\s+)?Tự Hóa(?![\s]+(?:Lộc|Quyền|Khoa|Kỵ))/i.test(claimVi)) {
    if (matchedSt) {
      const namedPhrase = formatNamedSelfTransformPhrase(matchedSt, flights, allPalaces);
      claimVi = claimVi.replace(
        /có\s+(?:Ly Tâm\s+|Hướng Tâm\s+)?Tự Hóa(?![\s]+(?:Lộc|Quyền|Khoa|Kỵ))/i,
        `có ${namedPhrase}`,
      );
      if (/Tự Hóa$/i.test(term)) {
        term = `${rule.palace} · ${namedPhrase}`;
      }
    } else {
      const matchedFlight = flights.find((f) => f.isSelfTransform && f.fromPalaceName === rule.palace);
      if (matchedFlight) {
        const hoaShort = matchedFlight.transform.replace(/^Hóa\s+/i, '');
        const namedPhrase = `${matchedFlight.starName} Ly Tâm Tự Hóa ${hoaShort}`;
        claimVi = claimVi.replace(
          /có\s+(?:Ly Tâm\s+|Hướng Tâm\s+)?Tự Hóa(?![\s]+(?:Lộc|Quyền|Khoa|Kỵ))/i,
          `có ${namedPhrase}`,
        );
      }
    }
  }

  // Fix inverted Hướng Tâm Tự Hóa direction: NEVER "phi hóa nhập đối cung <O>", ALWAYS "từ đối cung <O> (<Stem> <Branch>) phi Hóa <Hóa> nhập <P>"
  if (/Hướng Tâm\s+Tự Hóa/i.test(claimVi) && /phi\s+hóa\s+nhập\s+đối\s+cung/i.test(claimVi)) {
    const htSt =
      selfTransforms.find((st) => st.kind === 'huong_tam' && st.palaceName === rule.palace) ??
      selfTransforms.find(
        (st) =>
          st.kind === 'huong_tam' &&
          (claimVi.includes(`cung ${st.palaceName}`) || claimVi.includes(`Cung ${st.palaceName}`)),
      );
    const hoaMatch = /Hướng Tâm\s+Tự Hóa\s+(Lộc|Quyền|Khoa|Kỵ)/i.exec(claimVi);
    const targetPalace =
      (htSt ? allPalaces.find((p) => p.branchIndex === htSt.branchIndex) : undefined) ??
      allPalaces.find((p) => p.palaceName === rule.palace);
    const transformLabel = htSt?.transform ?? (hoaMatch ? `Hóa ${hoaMatch[1]}` : 'Hóa');
    const dirClause = targetPalace
      ? formatHuongTamDirectionVi(
          targetPalace.palaceName,
          targetPalace.branchIndex,
          transformLabel,
          allPalaces,
          palaceAgeByBranch,
        )
      : undefined;
    if (dirClause) {
      claimVi = claimVi
        .replace(/\s*\(\s*phi\s+hóa\s+nhập\s+đối\s+cung\s+[^)]+\)/gi, ` — ${dirClause}`)
        .replace(/phi\s+hóa\s+nhập\s+đối\s+cung\s+[^.,;]+/gi, dirClause);
    }
  }

  // Avoid double-colon splices when composer joins rule term + claimVi
  claimVi = claimVi.replace(/^(Cung [^:]+):\s+/i, '$1 — ');

  return {
    ...rule,
    term,
    claimVi,
  };
}

function calibrateToanThuRuleByBrightness(
  rule: SiloMatchedRuleInput,
  allPalaces: readonly TopicPalaceInput[],
): SiloMatchedRuleInput {
  const palaceByName = new Map(allPalaces.map((p) => [p.palaceName, p]));
  const targetPalace = palaceByName.get(rule.palace);
  let term = normalizeBrightnessEnumsInText(rule.term, 'toan-thu');
  let claimVi = normalizeBrightnessEnumsInText(rule.claimVi, 'toan-thu');
  let placementVi = normalizeBrightnessEnumsInText(rule.placementVi, 'toan-thu');

  // Fix duplicate "Phúc Đức (Phúc Đức)" or any "<Palace> (<Palace>)"
  if (targetPalace) {
    const dupRe = new RegExp(`(${rule.palace})\\s*\\(\\s*${rule.palace}\\s*\\)`, 'g');
    term = term.replace(dupRe, `$1 (${targetPalace.branchVi})`);
    claimVi = claimVi.replace(dupRe, `$1 (${targetPalace.branchVi})`);
    placementVi = placementVi.replace(dupRe, `$1 (${targetPalace.branchVi})`);
  }

  // Gate brightness-blind Toàn Thư star descriptions by actual brightness + Hóa Kỵ
  if (targetPalace) {
    const thaiDuong = targetPalace.majorStars.find((s) => s.name === 'Thái Dương');
    const thaiAm = targetPalace.majorStars.find((s) => s.name === 'Thái Âm');
    const tdBr = localizeBrightnessTokenVi(thaiDuong?.brightness);
    const tdDim = tdBr === 'Bất đắc địa' || tdBr === 'Hãm';
    const hasThaiAmKy = thaiAm?.sihuaTransform === 'Hóa Kỵ';
    if (
      thaiDuong &&
      (tdDim || hasThaiAmKy) &&
      /Thái Dương/i.test(claimVi) &&
      /quang minh|hào phóng|rực rỡ/i.test(claimVi)
    ) {
      const qual =
        tdDim && hasThaiAmKy
          ? `Thái Dương ở thế ${tdBr} đồng cung Thái Âm Hóa Kỵ tại ${targetPalace.palaceName} (${targetPalace.branchVi})`
          : tdDim
            ? `Thái Dương ở thế ${tdBr} tại ${targetPalace.palaceName} (${targetPalace.branchVi})`
            : `Thái Dương đồng cung Thái Âm Hóa Kỵ tại ${targetPalace.palaceName} (${targetPalace.branchVi})`;
      claimVi = `${qual} trong Toàn Thư không phát sáng trực diện theo lối quang minh hào phóng thuần túy, mà chuyển sang chiều sâu trầm tĩnh, thận trọng trong biểu đạt và cần giữ sự rành mạch để hóa giải vướng bận nội tâm.`;
    }

    const thienLuong = targetPalace.majorStars.find((s) => s.name === 'Thiên Lương');
    const tlBr = localizeBrightnessTokenVi(thienLuong?.brightness);
    const tlDim = tlBr === 'Hãm' || tlBr === 'Bất đắc địa';
    if (thienLuong && tlDim && /Thiên Lương/i.test(claimVi) && /tỏa sáng/i.test(claimVi)) {
      claimVi = claimVi.replace(
        /tỏa sáng/gi,
        `tuy ở thế ${tlBr} nên cần bền chí rèn nền nhưng vẫn phát huy thực lực rõ rệt`,
      );
    }

    // General brightness guard for any other Hãm / Bất đắc địa major star claiming unqualified "tỏa sáng" / "rực rỡ"
    for (const st of targetPalace.majorStars) {
      const br = localizeBrightnessTokenVi(st.brightness);
      if ((br === 'Hãm' || br === 'Bất đắc địa') && claimVi.includes(st.name)) {
        if (/tỏa sáng/i.test(claimVi)) {
          claimVi = claimVi.replace(/tỏa sáng/gi, `cần rèn nền kỷ luật ở thế ${br} mới phát huy thực lực`);
        }
        if (/rực rỡ/i.test(claimVi)) {
          claimVi = claimVi.replace(/rực rỡ/gi, `chậm sáng và cần bồi đắp bền bỉ ở thế ${br}`);
        }
      }
    }
  }

  const cleanAdvice = rule.actionableAdviceVi
    ? rule.actionableAdviceVi.replace(
        /tài sản pháp lý sạch\s+và\s+chủ động/gi,
        'tài sản pháp lý sạch, đồng thời chủ động',
      )
    : undefined;

  return {
    ...rule,
    term,
    claimVi,
    placementVi,
    ...(cleanAdvice !== undefined ? { actionableAdviceVi: cleanAdvice } : {}),
  };
}

function synthesizeBacPhaiRulesForChapter(
  chapterId: ReadingChapterId,
  palaces: readonly TopicPalaceInput[],
  allPalaces: readonly TopicPalaceInput[],
  bacPhaiContext: BacPhaiContextInput | undefined,
  timing: ReadingTimingContextInput | undefined,
  targetYear: number,
  palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>>,
): SiloMatchedRuleInput[] {
  if (chapterId === 'tat-ach' || !bacPhaiContext) return [];
  const out: SiloMatchedRuleInput[] = [];
  const lienHoan = analyzeBacPhaiLienHoan(allPalaces, bacPhaiContext, timing);
  const allFlights = bacPhaiContext.outboundFlights ?? [];
  const allSelf = bacPhaiContext.selfTransforms ?? [];

  const ln = bacPhaiContext.laiNhanCung;
  const lnSelfHits = ln
    ? allSelf.filter((st) => st.branchIndex === ln.primaryBranchIndex)
    : [];
  const lnSelfNamed =
    lnSelfHits.length > 0
      ? lnSelfHits
          .map((st) => {
            const base = formatNamedSelfTransformPhrase(st, allFlights, allPalaces);
            if (st.kind === 'huong_tam') {
              const dir = formatHuongTamDirectionVi(
                st.palaceName,
                st.branchIndex,
                st.transform,
                allPalaces,
                palaceAgeByBranch,
              );
              if (dir) return `${base} — ${dir}`;
            }
            return base;
          })
          .join(', ')
      : undefined;

  if (chapterId === 'ban-than' && ln) {
    const isNoi = ln.palaceGroup === 'LUC_NOI_CUNG';
    const isAllNoi = ln.noiCungFlightCount >= 3 && ln.ngoaiCungFlightCount === 0;
    const tuHoaClause = ln.isTuHoaOnLaiNhan
      ? lnSelfNamed
        ? `, phát sinh ${lnSelfNamed} ngay trên trục Thể nên vận trình hay tự chuyển nhịp`
        : ', phát sinh Tự Hóa ngay trên trục Thể nên vận trình hay tự chuyển nhịp'
      : '';
    const sinhNienSummary =
      timing?.banMenhSihua && timing.banMenhSihua.length > 0
        ? ` Tứ Hóa Sinh Niên phát từ Lai Nhân Cung phân bổ ${timing.banMenhSihua
            .slice(0, 4)
            .map((t) => `${t.starName} ${t.transformVi}${t.palaceName ? ` (${t.palaceName})` : ''}`)
            .join(', ')}.`
        : '';
    const baseLncClaim = lienHoan.theDung
      ? `${lienHoan.theDung.summaryVi}${tuHoaClause}.${sinhNienSummary}`
      : `Lai Nhân Cung an tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}) thuộc ${isNoi ? 'Lục Nội Cung (thế Ngã Cung tự thân chủ động cầm lái)' : 'Lục Ngoại Cung (thế Tha Cung mượn nhân duyên môi trường)'}, dẫn ${ln.noiCungFlightCount} Hóa nhập Lục Nội và ${ln.ngoaiCungFlightCount} Hóa nhập ${isAllNoi ? 'Lục Ngoại (thuần tự chủ nội lực)' : 'Lục Ngoại'}${tuHoaClause}.${sinhNienSummary}`;
    out.push({
      ruleId: 'BP-PHI-LNC',
      silo: 'bac-phai-phi-tinh',
      domain: 'menh',
      polarity: isNoi ? 'CAT' : 'TRUNG',
      stratum: 1,
      palace: ln.primaryPalaceName,
      section: 'Lai Nhân Cung',
      term: `Lai Nhân Cung tại ${ln.primaryPalaceName} (${ln.primaryBranchVi})`,
      claimVi: applyCorporatePmoReplacements(sanitizeConsumerProse(baseLncClaim)),
      actionableAdviceVi: isNoi
        ? `Chủ động nắm quyền quyết định cốt lõi trên trục ${ln.primaryPalaceName} (${ln.primaryBranchVi}) để phát huy thế Lục Nội Cung.`
        : `Chú trọng chọn đúng môi trường đồng hành gắn với trục ${ln.primaryPalaceName} (${ln.primaryBranchVi}) để mở lực Lục Ngoại Cung.`,
      classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
      placementVi: `Lai Nhân Cung tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}, ${isNoi ? 'Lục Nội' : 'Lục Ngoại'}).`,
      flipConditionVi: 'Đổi nhịp khi đại vận gặp cung đối chiếu hoặc Tự Hóa của Lai Nhân Cung.',
    });
  }

  const focusPalaces = palaces.filter((p) => p.palaceName !== 'Tật Ách');
  const focusBranches = new Set(focusPalaces.map((p) => p.branchIndex));
  const flights = allFlights.filter(
    (f) => focusBranches.has(f.fromBranchIndex) && f.fromPalaceName !== 'Tật Ách',
  );

  if (chapterId === 'theo-nam') {
    const dhLoc = timing?.daiHanSihua?.find((t) => t.transformVi === 'Hóa Lộc');
    const dhKy = timing?.daiHanSihua?.find((t) => t.transformVi === 'Hóa Kỵ');
    const lnLoc = timing?.luuNienSihua?.find((t) => t.transformVi === 'Hóa Lộc');
    const lnKy = timing?.luuNienSihua?.find((t) => t.transformVi === 'Hóa Kỵ');
    const findOppositePalace = (t: ReadingSihuaTransformInput | undefined) => {
      if (!t) return undefined;
      const bIdx = t.branchIndex ?? allPalaces.find((p) => p.palaceName === t.palaceName)?.branchIndex;
      if (bIdx === undefined) return undefined;
      return allPalaces.find((p) => p.branchIndex === getXungChieuIndex(bIdx));
    };

    if (dhLoc && dhLoc.palaceName && dhLoc.palaceName !== 'Tật Ách') {
      out.push({
        ruleId: 'BP-PHI-DH-LOC',
        silo: 'bac-phai-phi-tinh',
        domain: 'theo_nam',
        polarity: 'CAT',
        stratum: 2,
        palace: dhLoc.palaceName,
        section: 'Đại Vận Phi Tứ Hóa',
        term: `Đại Vận phi ${dhLoc.starName} Hóa Lộc nhập ${dhLoc.palaceName}`,
        claimVi: `Can Đại Vận${timing?.daiHanStemVi ? ` (${timing.daiHanStemVi})` : ''} phi ${dhLoc.starName} Hóa Lộc nhập cung ${dhLoc.palaceName}${dhLoc.branchVi ? ` (${dhLoc.branchVi})` : ''}, mở điểm sáng nguồn lực trọng tâm cho chu kỳ 10 năm.`,
        actionableAdviceVi: `Ưu tiên tập trung nguồn lực vào mảng gắn với cung ${dhLoc.palaceName} trong chặng Đại Vận hiện hành.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Đại Vận phi ${dhLoc.starName} Hóa Lộc nhập ${dhLoc.palaceName}.`,
        flipConditionVi: `Lực Lộc giảm khi Lưu Niên ${targetYear} có Hóa Kỵ xung ${dhLoc.palaceName}.`,
      });
    }
    if (dhKy && dhKy.palaceName) {
      const dhKyOpp = findOppositePalace(dhKy);
      const isTat = dhKy.palaceName === 'Tật Ách';
      const oppTail = dhKyOpp ? `, xung ${dhKyOpp.palaceName} (${dhKyOpp.branchVi})` : '';
      out.push({
        ruleId: 'BP-PHI-DH-KY',
        silo: 'bac-phai-phi-tinh',
        domain: 'theo_nam',
        polarity: 'HUNG',
        stratum: 2,
        palace: dhKy.palaceName,
        section: 'Đại Vận Phi Tứ Hóa',
        term: `Đại Vận phi ${dhKy.starName} Hóa Kỵ nhập ${dhKy.palaceName}`,
        claimVi: isTat
          ? `Can Đại Vận${timing?.daiHanStemVi ? ` (${timing.daiHanStemVi})` : ''} phi ${dhKy.starName} Hóa Kỵ nhập cung Tật Ách${dhKy.branchVi ? ` (${dhKy.branchVi})` : ''}${oppTail}, nhắc giữ lịch sinh hoạt điều độ và tránh ôm đồm quá tải kéo dài trong chu kỳ vận.`
          : `Can Đại Vận${timing?.daiHanStemVi ? ` (${timing.daiHanStemVi})` : ''} phi ${dhKy.starName} Hóa Kỵ nhập cung ${dhKy.palaceName}${dhKy.branchVi ? ` (${dhKy.branchVi})` : ''}${oppTail}, nhấn mạnh điểm cần siết kỷ luật và tháo gỡ vướng mắc kéo dài trong chu kỳ vận.`,
        actionableAdviceVi: isTat
          ? `Giữ nếp làm việc – nghỉ ngơi điều độ và giảm áp lực trên trục Tật Ách${dhKyOpp ? ` – ${dhKyOpp.palaceName}` : ''}.`
          : `Giữ phương án dự phòng rành mạch và tránh cam kết nóng trên mảng gắn với cung ${dhKy.palaceName}.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Đại Vận phi ${dhKy.starName} Hóa Kỵ nhập ${dhKy.palaceName}.`,
        flipConditionVi: 'Áp lực dịu khi có Hóa Khoa đồng trục hoặc chuyển Đại Vận kế tiếp.',
      });
    }
    if (lnLoc && lnLoc.palaceName && lnLoc.palaceName !== 'Tật Ách') {
      out.push({
        ruleId: 'BP-PHI-LN-LOC',
        silo: 'bac-phai-phi-tinh',
        domain: 'theo_nam',
        polarity: 'CAT',
        stratum: 2,
        palace: lnLoc.palaceName,
        section: 'Lưu Niên Phi Tứ Hóa',
        term: `Lưu Niên ${targetYear} phi ${lnLoc.starName} Hóa Lộc nhập ${lnLoc.palaceName}`,
        claimVi: `Lưu Niên năm ${targetYear} phi ${lnLoc.starName} Hóa Lộc nhập cung ${lnLoc.palaceName}, mở nhịp thuận ngắn hạn dễ triển khai việc cụ thể.`,
        actionableAdviceVi: `Chốt gọn các hạng mục mang tính mở rộng liên quan cung ${lnLoc.palaceName} trong năm ${targetYear}.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Lưu Niên ${targetYear} phi ${lnLoc.starName} Hóa Lộc nhập ${lnLoc.palaceName}.`,
        flipConditionVi: `Cần đối chiếu cùng điểm rơi Hóa Kỵ Đại Vận năm ${targetYear}.`,
      });
    }
    if (lnKy && lnKy.palaceName) {
      const lnKyOpp = findOppositePalace(lnKy);
      const isTat = lnKy.palaceName === 'Tật Ách';
      const oppTail = lnKyOpp ? `, xung ${lnKyOpp.palaceName} (${lnKyOpp.branchVi})` : '';
      out.push({
        ruleId: 'BP-PHI-LN-KY',
        silo: 'bac-phai-phi-tinh',
        domain: 'theo_nam',
        polarity: 'HUNG',
        stratum: 2,
        palace: lnKy.palaceName,
        section: 'Lưu Niên Phi Tứ Hóa',
        term: `Lưu Niên ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập ${lnKy.palaceName}`,
        claimVi: isTat
          ? `Lưu Niên năm ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập Tật Ách${lnKy.branchVi ? ` (${lnKy.branchVi})` : ''}${oppTail}, nhắc giữ nhịp làm việc vừa sức và rà kỹ hồ sơ giấy tờ theo trục đối ứng.`
          : `Lưu Niên năm ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập cung ${lnKy.palaceName}${lnKy.branchVi ? ` (${lnKy.branchVi})` : ''}${oppTail}, là điểm dễ phát sinh trì trệ hoặc cần kiểm soát rủi ro trong năm.`,
        actionableAdviceVi: isTat
          ? `Điều tiết lịch làm việc gọn gàng và rà soát kỹ cam kết trên trục${lnKyOpp ? ` ${lnKyOpp.palaceName}` : ' vận năm'} suốt năm ${targetYear}.`
          : `Giữ nhịp thận trọng, kiểm chứng giấy tờ và tiến độ trên mảng gắn với cung ${lnKy.palaceName} suốt năm ${targetYear}.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Lưu Niên ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập ${lnKy.palaceName}.`,
        flipConditionVi: `Tác động giảm nếu không trùng Hóa Kỵ Đại Vận trên trục ${lnKy.palaceName}.`,
      });
    }
    const lnKhoa = timing?.luuNienSihua?.find((t) => t.transformVi === 'Hóa Khoa');
    const diepHighlight = lienHoan.diepKyHits[0] ?? lienHoan.diepLocHits[0];
    const loopHighlight = lienHoan.kyLoopHits[0];
    if (diepHighlight && out.length > 0) {
      const targetIdx = out.findIndex((r) =>
        lienHoan.diepKyHits[0] ? r.ruleId.endsWith('-KY') : r.ruleId.endsWith('-LOC'),
      );
      if (targetIdx >= 0) {
        const cur = out[targetIdx]!;
        out[targetIdx] = {
          ...cur,
          claimVi: `${cur.claimVi} ${sanitizeConsumerProse(diepHighlight.summaryVi)}.`,
        };
      }
    }
    if (out.length < 4 && (diepHighlight || loopHighlight)) {
      const hit = diepHighlight ?? loopHighlight!;
      const hitPalace = 'palaceName' in hit ? hit.palaceName : hit.fromPalaceName;
      if (hitPalace && hitPalace !== 'Tật Ách') {
        out.push({
          ruleId: diepHighlight
            ? `BP-PHI-LN-DIEP-${lienHoan.diepKyHits[0] ? 'KY' : 'LOC'}`
            : `BP-PHI-DH-${loopHighlight!.kind === 'phan_cung_ky' ? 'PHANCUNG' : 'HOIDAU'}`,
          silo: 'bac-phai-phi-tinh',
          domain: 'theo_nam',
          polarity: lienHoan.diepKyHits[0] || loopHighlight ? 'HUNG' : 'CAT',
          stratum: 2,
          palace: hitPalace,
          section: 'Liên Hoàn Đại Vận & Lưu Niên',
          term: diepHighlight
            ? `${lienHoan.diepKyHits[0] ? 'Điệp Kỵ' : 'Điệp Lộc'} đa tầng tại ${hitPalace}`
            : `${loopHighlight!.kind === 'phan_cung_ky' ? 'Phản Cung Kỵ' : 'Hồi Đầu Kỵ'} từ ${loopHighlight!.fromPalaceName}`,
          claimVi: `${sanitizeConsumerProse(hit.summaryVi)}.`,
          actionableAdviceVi: `Bám sát trục ${hitPalace} khi lập kế hoạch năm ${targetYear} để không lệch nhịp Đại Vận.`,
          classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
          placementVi: `Mạch liên hoàn trên trục ${hitPalace}.`,
          flipConditionVi: `Biến số thay đổi theo Lưu Niên ${targetYear} và Tứ Hóa Đại Vận.`,
        });
      }
    }
    if (out.length < 4 && lnKhoa && lnKhoa.palaceName && lnKhoa.palaceName !== 'Tật Ách') {
      out.push({
        ruleId: 'BP-PHI-LN-KHOA',
        silo: 'bac-phai-phi-tinh',
        domain: 'theo_nam',
        polarity: 'CAT',
        stratum: 2,
        palace: lnKhoa.palaceName,
        section: 'Lưu Niên Phi Tứ Hóa',
        term: `Lưu Niên ${targetYear} phi ${lnKhoa.starName} Hóa Khoa nhập ${lnKhoa.palaceName}`,
        claimVi: `Lưu Niên năm ${targetYear} phi ${lnKhoa.starName} Hóa Khoa nhập cung ${lnKhoa.palaceName}, mở lực hòa giải và sáng tỏ quyết sách trên trục vận năm.`,
        actionableAdviceVi: `Mượn mạch Hóa Khoa tại cung ${lnKhoa.palaceName} để chuẩn hóa kế hoạch và tháo gỡ vướng mắc bằng trao đổi minh bạch.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Lưu Niên ${targetYear} phi ${lnKhoa.starName} Hóa Khoa nhập ${lnKhoa.palaceName}.`,
        flipConditionVi: `Hiệu lực hòa giải rõ nhất khi giữ kỷ luật rành mạch trên trục ${lnKhoa.palaceName}.`,
      });
    }
    return out;
  }

  const domainForChapter =
    chapterId === 'ban-than'
      ? 'menh'
      : chapterId === 'nghe'
        ? 'quan'
        : chapterId === 'tai-dien'
          ? 'tai'
          : 'phu_the';

  // If Lai Nhân Cung sits inside Tài Bạch / Điền Trạch on tai-dien (or focus palace on another chapter), anchor it!
  if (chapterId === 'tai-dien' && ln && focusBranches.has(ln.primaryBranchIndex)) {
    const isNoi = ln.palaceGroup === 'LUC_NOI_CUNG';
    out.push({
      ruleId: `BP-PHI-LNC-${slugPalaceCode(ln.primaryPalaceName)}`,
      silo: 'bac-phai-phi-tinh',
      domain: 'tai',
      polarity: isNoi ? 'CAT' : 'TRUNG',
      stratum: 1,
      palace: ln.primaryPalaceName,
      section: 'Lai Nhân Cung',
      term: `Lai Nhân Cung tọa ${ln.primaryPalaceName} (${ln.primaryBranchVi})`,
      claimVi: `Lai Nhân Cung an ngay tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}) thuộc ${isNoi ? 'Lục Nội Cung' : 'Lục Ngoại Cung'}, cho thấy trục Tài – Điền là điểm phát gốc của Tứ Hóa Sinh Niên${lnSelfNamed ? ` và mang ${lnSelfNamed}` : ''}.`,
      actionableAdviceVi: `Lấy trục ${ln.primaryPalaceName} (${ln.primaryBranchVi}) làm trung tâm điều phối tài sản và giữ kỷ luật tích lũy xuyên suốt các đại vận.`,
      classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
      placementVi: `Lai Nhân Cung tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}).`,
      flipConditionVi: `Biến động mạnh khi đại vận hoặc lưu niên phi Kỵ xung trục ${ln.primaryPalaceName}.`,
    });
  }

  // Pick Hóa Lộc and Hóa Kỵ outbound flights for primary palace AND secondary palace (e.g. Điền Trạch in tai-dien!)
  const primaryPalace = focusPalaces[0];
  const primaryFlights = primaryPalace
    ? flights.filter((f) => f.fromBranchIndex === primaryPalace.branchIndex)
    : flights;
  const locFlight = primaryFlights.find((f) => f.transform === 'Hóa Lộc');
  const kyFlight = primaryFlights.find((f) => f.transform === 'Hóa Kỵ');
  if (locFlight) out.push(buildBacPhaiFlightRule(locFlight, domainForChapter));
  if (kyFlight) out.push(buildBacPhaiFlightRule(kyFlight, domainForChapter));

  if (chapterId === 'tai-dien' && focusPalaces.length > 1) {
    const dienPalace = focusPalaces.find((p) => p.palaceName === 'Điền Trạch');
    if (dienPalace) {
      const dienFlights = flights.filter((f) => f.fromBranchIndex === dienPalace.branchIndex);
      const dienLoc = dienFlights.find((f) => f.transform === 'Hóa Lộc');
      const dienKy = dienFlights.find((f) => f.transform === 'Hóa Kỵ');
      if (dienLoc) out.push(buildBacPhaiFlightRule(dienLoc, 'dien'));
      if (dienKy) out.push(buildBacPhaiFlightRule(dienKy, 'dien'));
    }
  }

  // Phản Cung Kỵ / Hồi Đầu Kỵ / Chuyển Kỵ 4-layer hooks on focus palaces (emit BEFORE Lộc–Kỵ collision so 4-rule cap keeps Liên Hoàn!)
  const focusLoop = lienHoan.kyLoopHits.find(
    (h) => focusBranches.has(h.fromBranchIndex) && h.fromPalaceName !== 'Tật Ách',
  );
  if (focusLoop) {
    out.push({
      ruleId: `BP-PHI-${slugPalaceCode(focusLoop.fromPalaceName)}-${focusLoop.kind === 'phan_cung_ky' ? 'PHANCUNG' : 'HOIDAU'}`,
      silo: 'bac-phai-phi-tinh',
      domain: domainForChapter,
      polarity: 'HUNG',
      stratum: 2,
      palace: focusLoop.fromPalaceName,
      section: 'Liên Hoàn Chuyển Kỵ',
      term: `${focusLoop.kind === 'phan_cung_ky' ? 'Phản Cung Kỵ' : 'Hồi Đầu Kỵ'} từ ${focusLoop.fromPalaceName}`,
      claimVi: `${sanitizeConsumerProse(focusLoop.summaryVi)}, đòi hỏi rà soát sớm gốc rễ vướng mắc trên trục ${focusLoop.fromPalaceName} – ${focusLoop.viaPalaceName}.`,
      actionableAdviceVi: `Xử lý gọn các điểm nghẽn phát sinh tại ${focusLoop.viaPalaceName} trước khi vòng Kỵ quay ngược về trục ${focusLoop.fromPalaceName}.`,
      classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
      placementVi: `Chuỗi Phi Kỵ từ ${focusLoop.fromPalaceName} qua ${focusLoop.viaPalaceName}.`,
      flipConditionVi: `Áp lực dịu đi khi có Hóa Khoa hoặc Hóa Lộc giao hội tháo nút tại cung trung gian.`,
    });
  } else {
    const firstFocusBranch = focusPalaces[0]?.branchIndex;
    const focusChuyenKy = firstFocusBranch !== undefined ? lienHoan.chuyenKyByBranch[firstFocusBranch] : undefined;
    if (focusChuyenKy) {
      out.push({
        ruleId: `BP-PHI-${slugPalaceCode(focusChuyenKy.fromPalaceName)}-CHUYENKY`,
        silo: 'bac-phai-phi-tinh',
        domain: domainForChapter,
        polarity: 'TRUNG',
        stratum: 2,
        palace: focusChuyenKy.fromPalaceName,
        section: 'Chuyển Kỵ Liên Hoàn',
        term: `Chuyển Kỵ ${focusChuyenKy.fromPalaceName} → ${focusChuyenKy.viaPalaceName} → ${focusChuyenKy.toPalaceName}`,
        claimVi: `${sanitizeConsumerProse(focusChuyenKy.summaryVi)}.`,
        actionableAdviceVi: `Theo dõi điểm dồn kết ở cung ${focusChuyenKy.toPalaceName} (${focusChuyenKy.toBranchVi}) để xử lý dứt điểm nguồn vướng mắc từ cung trung chuyển ${focusChuyenKy.viaPalaceName}.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Chuyển Kỵ ba cung ${focusChuyenKy.fromPalaceName} → ${focusChuyenKy.viaPalaceName} → ${focusChuyenKy.toPalaceName}.`,
        flipConditionVi: `Dòng Kỵ xoay chuyển khi cung ${focusChuyenKy.toPalaceName} được Hóa Lộc hoặc Hóa Khoa điều hòa.`,
      });
    }
  }

  // Detect Lộc–Kỵ collisions (Lộc Kỵ Song Phùng / Song Lộc / Song Kỵ) involving chapter flights & Sinh Niên Tứ Hóa
  const bmLoc = timing?.banMenhSihua?.find((t) => t.transformVi === 'Hóa Lộc');
  const bmKy = timing?.banMenhSihua?.find((t) => t.transformVi === 'Hóa Kỵ');
  if (locFlight && bmKy && bmKy.branchIndex !== undefined && locFlight.targetBranchIndex === bmKy.branchIndex) {
    out.push({
      ruleId: `BP-PHI-COL-${slugPalaceCode(locFlight.fromPalaceName)}-LK`,
      silo: 'bac-phai-phi-tinh',
      domain: domainForChapter,
      polarity: 'TRUNG',
      stratum: 2,
      palace: locFlight.targetPalaceName,
      section: 'Lộc Kỵ Giao Hội',
      term: `Lộc Kỵ Song Phùng tại ${locFlight.targetPalaceName}`,
      claimVi: `Cung ${locFlight.fromPalaceName} phi ${locFlight.starName} Hóa Lộc nhập ${locFlight.targetPalaceName} (${locFlight.targetBranchVi}) gặp Sinh Niên ${bmKy.starName} Hóa Kỵ tạo thế Lộc Kỵ Song Phùng, duyên khởi thuận nhưng dễ kèm ràng buộc hoặc biến số nếu thiếu kiểm soát.`,
      actionableAdviceVi: `Phân định rành mạch quyền lợi và ranh giới trách nhiệm tại cung ${locFlight.targetPalaceName} để giữ phần Lộc không bị Kỵ kéo lệch.`,
      classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
      placementVi: `Lộc Kỵ Song Phùng tại ${locFlight.targetPalaceName} (${locFlight.targetBranchVi}).`,
      flipConditionVi: `Áp lực tăng rõ khi Đại Vận hoặc Lưu Niên tiếp tục phi Kỵ vào trục ${locFlight.targetPalaceName}.`,
    });
  } else if (kyFlight && bmLoc && bmLoc.branchIndex !== undefined && kyFlight.targetBranchIndex === bmLoc.branchIndex) {
    out.push({
      ruleId: `BP-PHI-COL-${slugPalaceCode(kyFlight.fromPalaceName)}-KL`,
      silo: 'bac-phai-phi-tinh',
      domain: domainForChapter,
      polarity: 'TRUNG',
      stratum: 2,
      palace: kyFlight.targetPalaceName,
      section: 'Lộc Kỵ Giao Hội',
      term: `Lộc Kỵ Song Phùng tại ${kyFlight.targetPalaceName}`,
      claimVi: `Cung ${kyFlight.fromPalaceName} phi ${kyFlight.starName} Hóa Kỵ nhập ${kyFlight.targetPalaceName} (${kyFlight.targetBranchVi}) gặp Sinh Niên ${bmLoc.starName} Hóa Lộc tạo thế Lộc Kỵ Song Phùng, nguồn lực tuy có điểm sáng nhưng luôn đòi hỏi kỷ luật thu giữ chặt.`,
      actionableAdviceVi: `Giữ nhịp hành động thận trọng trên trục ${kyFlight.fromPalaceName} – ${kyFlight.targetPalaceName}, tránh để áp lực ngắn hạn làm hao phần Lộc sẵn có.`,
      classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
      placementVi: `Lộc Kỵ Song Phùng tại ${kyFlight.targetPalaceName} (${kyFlight.targetBranchVi}).`,
      flipConditionVi: `Biến động dịu khi có Hóa Khoa hội trục ${kyFlight.targetPalaceName}.`,
    });
  }

  // Named Tự Hóa rule (ALWAYS specifies exact star + exact Hóa, enriched with Tự Hóa Phá/Tụ!)
  const selfHits = allSelf.filter(
    (st) => focusBranches.has(st.branchIndex) && st.palaceName !== 'Tật Ách',
  );
  const firstSelf = selfHits[0];
  if (firstSelf) {
    const selfId = `BP-PHI-${slugPalaceCode(firstSelf.palaceName)}-TUHOA`;
    const isHuongTam = firstSelf.kind === 'huong_tam';
    const namedPhrase = formatNamedSelfTransformPhrase(firstSelf, allFlights, allPalaces);
    const htDir = isHuongTam
      ? formatHuongTamDirectionVi(
          firstSelf.palaceName,
          firstSelf.branchIndex,
          firstSelf.transform,
          allPalaces,
          palaceAgeByBranch,
        )
      : undefined;
    const phaTuList = lienHoan.tuHoaPhaTuByBranch[firstSelf.branchIndex] ?? [];
    const phaTuLabels: string[] = [];
    for (const h of phaTuList) {
      if (h.kind === 'tu_hoa_pha_loc' && !phaTuLabels.includes('Tự Hóa Phá Lộc')) phaTuLabels.push('Tự Hóa Phá Lộc');
      else if (h.kind === 'tu_hoa_xuat_ky' && !phaTuLabels.includes('Tự Hóa Xuất Kỵ')) phaTuLabels.push('Tự Hóa Xuất Kỵ');
      else if (h.kind === 'song_tu_hoa' && !phaTuLabels.includes('Song Tự Hóa')) phaTuLabels.push('Song Tự Hóa');
    }
    const phaTuTag = phaTuLabels.length > 0 ? ` (${phaTuLabels.join(', ')})` : '';
    const extraHuongTam = phaTuList.find((h) => h.kind === 'tu_hoa_tu_huong_tam');
    const htExtraTail = !isHuongTam && extraHuongTam ? `; đồng thời ${extraHuongTam.summaryVi}` : '';
    out.push({
      ruleId: selfId,
      silo: 'bac-phai-phi-tinh',
      domain: domainForChapter,
      polarity: firstSelf.transform === 'Hóa Kỵ' ? 'HUNG' : 'TRUNG',
      stratum: 2,
      palace: firstSelf.palaceName,
      section: 'Tự Hóa',
      term: `${firstSelf.palaceName} · ${namedPhrase}${phaTuTag}`,
      claimVi: isHuongTam
        ? `Cung ${firstSelf.palaceName} (${firstSelf.branchVi}) có ${namedPhrase}${htDir ? ` — ${htDir}` : ''}${phaTuTag}, tạo xu hướng thu nạp và tập trung biến động về bản cung.`
        : `Cung ${firstSelf.palaceName} (${firstSelf.branchVi}) có ${namedPhrase}${phaTuTag}, năng lượng dễ chuyển pha nhanh nên cần khuôn khổ kỷ luật để giữ độ ổn định${htExtraTail}.`,
      actionableAdviceVi: `Theo dõi các chặng chuyển vận đi qua cung ${firstSelf.palaceName} quanh ${namedPhrase} để chủ động giữ nhịp bền vững.`,
      classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
      placementVi: `Cung ${firstSelf.palaceName} (${firstSelf.branchVi}), ${namedPhrase}.`,
      flipConditionVi: `Kích hoạt rõ khi đại vận hoặc lưu niên đi qua trục ${firstSelf.palaceName}.`,
    });
  }

  return out;
}

function synthesizeToanThuAnnualRules(
  timing: ReadingTimingContextInput | undefined,
  targetYear: number,
): SiloMatchedRuleInput[] {
  if (!timing) return [];
  const out: SiloMatchedRuleInput[] = [];
  const dhLoc = timing.daiHanSihua?.find((t) => t.transformVi === 'Hóa Lộc');
  const dhKhoa = timing.daiHanSihua?.find((t) => t.transformVi === 'Hóa Khoa');
  const dhKy = timing.daiHanSihua?.find((t) => t.transformVi === 'Hóa Kỵ');
  const lnLoc = timing.luuNienSihua?.find((t) => t.transformVi === 'Hóa Lộc');
  const lnKhoa = timing.luuNienSihua?.find((t) => t.transformVi === 'Hóa Khoa');
  const lnKy = timing.luuNienSihua?.find((t) => t.transformVi === 'Hóa Kỵ');
  const dhName = timing.daiHanPalaceName ?? 'Đại Hạn';
  const dhStemTag = timing.daiHanStemVi ? ` (can ${timing.daiHanStemVi})` : '';
  const lnName = timing.luuNienPalaceName ?? `năm ${targetYear}`;

  if (dhLoc && dhLoc.palaceName && dhLoc.palaceName !== 'Tật Ách') {
    out.push({
      ruleId: 'KBR-TT-VAN-DH-LOC',
      silo: 'toan-thu',
      domain: 'theo_nam',
      polarity: 'CAT',
      stratum: 1,
      palace: dhLoc.palaceName,
      section: 'Đại Hạn Tứ Hóa',
      term: `Đại Hạn${dhStemTag} · ${dhLoc.starName} Hóa Lộc nhập ${dhLoc.palaceName}`,
      claimVi: `Theo phép vận hạn Toàn Thư, Đại Hạn tại ${dhName}${dhStemTag} đưa ${dhLoc.starName} Hóa Lộc vào cung ${dhLoc.palaceName}, mở dòng trợ lực thực chất cho toàn chu kỳ 10 năm.`,
      actionableAdviceVi: `Nương theo mạch ${dhLoc.starName} Hóa Lộc Đại Hạn tại cung ${dhLoc.palaceName} để dồn nguồn lực vào mục tiêu dài hơi trong năm ${targetYear}.`,
      classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Hạn Vận Tứ Hóa',
      placementVi: `Đại Hạn${dhStemTag} tại ${dhName}, ${dhLoc.starName} Hóa Lộc nhập ${dhLoc.palaceName}.`,
      flipConditionVi: `Lực Lộc chững lại nếu Lưu Niên ${targetYear} có Hóa Kỵ xung trực tiếp cung ${dhLoc.palaceName}.`,
    });
  }
  if (lnLoc && lnLoc.palaceName && lnLoc.palaceName !== 'Tật Ách') {
    out.push({
      ruleId: 'KBR-TT-VAN-LN-LOC',
      silo: 'toan-thu',
      domain: 'theo_nam',
      polarity: 'CAT',
      stratum: 2,
      palace: lnLoc.palaceName,
      section: 'Lưu Niên Tứ Hóa',
      term: `Lưu Niên ${targetYear} · ${lnLoc.starName} Hóa Lộc nhập ${lnLoc.palaceName}`,
      claimVi: `Trong năm ${targetYear}, Lưu Niên kích hoạt ${lnLoc.starName} Hóa Lộc tại cung ${lnLoc.palaceName}, tạo cửa sáng ngắn hạn giúp chốt gọn các bước tiến cụ thể quanh trục ${lnName}.`,
      actionableAdviceVi: `Tận dụng nhịp ${lnLoc.starName} Hóa Lộc Lưu Niên ${targetYear} tại cung ${lnLoc.palaceName} bằng kế hoạch chia chặng rành mạch.`,
      classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Hạn Vận Tứ Hóa',
      placementVi: `Lưu Niên ${targetYear} (${timing.yearCanChiVi ?? ''}), ${lnLoc.starName} Hóa Lộc nhập ${lnLoc.palaceName}.`,
      flipConditionVi: `Độ mở giảm nếu vội vàng dàn trải trước khi kiểm chứng nguồn lực.`,
    });
  }
  if (lnKhoa && lnKhoa.palaceName && lnKhoa.palaceName !== 'Tật Ách') {
    out.push({
      ruleId: 'KBR-TT-VAN-LN-KHOA',
      silo: 'toan-thu',
      domain: 'theo_nam',
      polarity: 'CAT',
      stratum: 2,
      palace: lnKhoa.palaceName,
      section: 'Lưu Niên Tứ Hóa',
      term: `Lưu Niên ${targetYear} · ${lnKhoa.starName} Hóa Khoa nhập ${lnKhoa.palaceName}`,
      claimVi: `Điểm hóa giải của năm ${targetYear} nằm ở ${lnKhoa.starName} Hóa Khoa tại cung ${lnKhoa.palaceName}, trợ lực cho sự điềm tĩnh, minh bạch và giải tỏa áp lực khi vận năm biến chuyển.`,
      actionableAdviceVi: `Dùng uy tín chuyên môn và lối đối thoại rõ ràng của ${lnKhoa.starName} Hóa Khoa tại cung ${lnKhoa.palaceName} làm điểm tựa hóa giải vướng mắc trong năm ${targetYear}.`,
      classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Hạn Vận Tứ Hóa',
      placementVi: `Lưu Niên ${targetYear}, ${lnKhoa.starName} Hóa Khoa nhập ${lnKhoa.palaceName}.`,
      flipConditionVi: `Phát huy tốt khi giữ phép tắc minh bạch và tránh quyết định cảm tính.`,
    });
  } else if (dhKhoa && dhKhoa.palaceName && dhKhoa.palaceName !== 'Tật Ách') {
    out.push({
      ruleId: 'KBR-TT-VAN-DH-KHOA',
      silo: 'toan-thu',
      domain: 'theo_nam',
      polarity: 'CAT',
      stratum: 2,
      palace: dhKhoa.palaceName,
      section: 'Đại Hạn Tứ Hóa',
      term: `Đại Hạn${dhStemTag} · ${dhKhoa.starName} Hóa Khoa nhập ${dhKhoa.palaceName}`,
      claimVi: `Đại Hạn đưa ${dhKhoa.starName} Hóa Khoa nhập cung ${dhKhoa.palaceName}, tạo điểm đệm hòa giải và giữ độ vững cho các bước chuyển trong năm ${targetYear}.`,
      actionableAdviceVi: `Bám sát lợi thế học hỏi và chuẩn mực minh bạch tại cung ${dhKhoa.palaceName} trong suốt chu kỳ Đại Hạn.`,
      classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Hạn Vận Tứ Hóa',
      placementVi: `Đại Hạn${dhStemTag}, ${dhKhoa.starName} Hóa Khoa nhập ${dhKhoa.palaceName}.`,
      flipConditionVi: `Giảm lực khi chủ quan bỏ qua khâu rà soát cam kết.`,
    });
  }
  if (dhKy && dhKy.palaceName && dhKy.palaceName !== 'Tật Ách') {
    out.push({
      ruleId: 'KBR-TT-VAN-DH-KY',
      silo: 'toan-thu',
      domain: 'theo_nam',
      polarity: 'HUNG',
      stratum: 2,
      palace: dhKy.palaceName,
      section: 'Đại Hạn Tứ Hóa',
      term: `Đại Hạn${dhStemTag} · ${dhKy.starName} Hóa Kỵ nhập ${dhKy.palaceName}`,
      claimVi: `Ở chiều cần phòng bị, Đại Hạn kích hoạt ${dhKy.starName} Hóa Kỵ tại cung ${dhKy.palaceName}, nhắc giữ biên an toàn và tránh vội vàng trước các biến số năm ${targetYear}.`,
      actionableAdviceVi: `Siết chặt rà soát cam kết và giữ quỹ đệm an toàn trên mảng gắn với cung ${dhKy.palaceName} trong năm ${targetYear}.`,
      classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Hạn Vận Tứ Hóa',
      placementVi: `Đại Hạn${dhStemTag}, ${dhKy.starName} Hóa Kỵ nhập ${dhKy.palaceName}.`,
      flipConditionVi: `Áp lực dịu rõ khi có Hóa Khoa chiếu trục hoặc bước sang Đại Hạn kế tiếp.`,
    });
  }
  if (lnKy && lnKy.palaceName && lnKy.palaceName !== 'Tật Ách') {
    out.push({
      ruleId: 'KBR-TT-VAN-LN-KY',
      silo: 'toan-thu',
      domain: 'theo_nam',
      polarity: 'HUNG',
      stratum: 2,
      palace: lnKy.palaceName,
      section: 'Lưu Niên Tứ Hóa',
      term: `Lưu Niên ${targetYear} · ${lnKy.starName} Hóa Kỵ nhập ${lnKy.palaceName}`,
      claimVi: `Lưu Niên ${targetYear} đặt ${lnKy.starName} Hóa Kỵ tại cung ${lnKy.palaceName}, báo hiệu điểm nhạy dễ phát sinh trì trệ cần xử lý gọn dứt khoát.`,
      actionableAdviceVi: `Chừa khoảng đệm thời gian và kiểm chứng kỹ mọi thỏa thuận liên quan cung ${lnKy.palaceName} trong năm ${targetYear}.`,
      classicalSourceVi: 'Tử Vi Đẩu Số Toàn Thư · Hạn Vận Tứ Hóa',
      placementVi: `Lưu Niên ${targetYear}, ${lnKy.starName} Hóa Kỵ nhập ${lnKy.palaceName}.`,
      flipConditionVi: `Nhẹ đi khi không trùng Hóa Kỵ Đại Hạn trên cùng trục cung.`,
    });
  }
  return out;
}

function convertToanThuQ1PatternToSiloRule(
  pattern: ToanThuMatchedPattern,
  chapterId: ReadingChapterId,
  allPalaces: readonly TopicPalaceInput[],
): SiloMatchedRuleInput {
  const polarity: 'CAT' | 'HUNG' | 'TRUNG' = pattern.polarity;
  const primaryPalace = pattern.matchedPalaces[0] ?? 'Mệnh';
  const safePalace = primaryPalace === 'Tật Ách' ? 'Mệnh' : primaryPalace;
  const domain =
    chapterId === 'theo-nam' || pattern.kind === 'dinh_tap'
      ? 'theo_nam'
      : PALACE_NAME_TO_KB_DOMAIN[safePalace] ?? 'menh';
  const classicalSource = /Toàn Thư/i.test(pattern.classicalSourceVi)
    ? pattern.classicalSourceVi
    : `Tử Vi Đẩu Số Toàn Thư · ${pattern.classicalSourceVi}`;
  const disruptNote =
    pattern.disruptors.length > 0
      ? ` Biến số cần lưu tâm: ${pattern.disruptors.join(', ')}.`
      : ' Chuyển sắc thái khi gia hội Sát tinh hoặc Tuần – Triệt.';
  const rawRule: SiloMatchedRuleInput = {
    ruleId: `KBR-TT-${pattern.id}`,
    silo: 'toan-thu',
    domain,
    polarity,
    stratum: pattern.kind === 'dinh_tap' || pattern.grade === 'chinh_cach' ? 1 : 2,
    palace: safePalace,
    section:
      pattern.kind === 'dinh_tap'
        ? 'Quyển 1 · Định Tạp Cục Đại Hạn'
        : 'Quyển 1 · Cách Cục Toàn Thư',
    term: `${pattern.nameVi}${pattern.gradeLabelVi ? ` · ${pattern.gradeLabelVi}` : ''}`,
    claimVi: applyCorporatePmoReplacements(
      sanitizeConsumerProse(
        pattern.proseSentenceVi || `${pattern.modernInterpretationVi} (${pattern.literalMeaningVi})`,
      ),
    ),
    actionableAdviceVi: applyCorporatePmoReplacements(
      sanitizeConsumerProse(pattern.actionableAdviceVi || pattern.modernInterpretationVi),
    ),
    classicalSourceVi: classicalSource.replace(/Tân Biên|Vân Đằng|Thái Thứ Lang/gi, 'Toàn Thư'),
    placementVi: applyCorporatePmoReplacements(
      sanitizeConsumerProse(
        `${pattern.nameVi}${pattern.gradeLabelVi ? ` (${pattern.gradeLabelVi})` : ''} tại ${pattern.matchedPalaces.join(', ') || safePalace}: ${pattern.modernInterpretationVi}`,
      ),
    ),
    flipConditionVi: applyCorporatePmoReplacements(sanitizeConsumerProse(disruptNote.trim())),
  };
  return calibrateToanThuRuleByBrightness(rawRule, allPalaces);
}

function selectChapterSiloRules(params: {
  readonly chapterId: ReadingChapterId;
  readonly silo: ReadingSiloId;
  readonly allSiloRules: readonly SiloMatchedRuleInput[] | undefined;
  readonly bacPhaiContext: BacPhaiContextInput | undefined;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly timing: ReadingTimingContextInput | undefined;
  readonly targetYear: number;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly lunarYearStemVi?: string | undefined;
}): readonly SiloMatchedRuleInput[] {
  const {
    chapterId,
    silo,
    allSiloRules,
    bacPhaiContext,
    palaces,
    allPalaces,
    timing,
    targetYear,
    palaceAgeByBranch,
    lunarYearStemVi,
  } = params;
  // STRICT GUARDRAILS: never apply to nam-phai, never apply to cultural-only tat-ach!
  if (silo === 'nam-phai' || chapterId === 'tat-ach') return [];

  const maxRules = silo === 'bac-phai-phi-tinh' ? 4 : 5;
  const allowedDomains: readonly string[] = (() => {
    switch (chapterId) {
      case 'ban-than':
        return ['menh', 'phuc'];
      case 'nghe':
        return ['quan'];
      case 'tai-dien':
        return ['tai', 'dien'];
      case 'tinh-cam':
        return ['phu_the'];
      case 'theo-nam': {
        const dynamicDomains = palaces
          .map((p) => PALACE_NAME_TO_KB_DOMAIN[p.palaceName])
          .filter((d): d is string => Boolean(d) && d !== 'tat_ach');
        return [...new Set(dynamicDomains)];
      }
    }
  })();

  const idGuardRe = silo === 'toan-thu' ? /^KBR-(?:TT|TH)-/ : /^KBR-BP-/;
  const strictPool = (allSiloRules ?? [])
    .filter((r) => r.silo === silo && r.domain !== 'tat_ach' && idGuardRe.test(r.ruleId))
    .map((r) =>
      silo === 'toan-thu'
        ? calibrateToanThuRuleByBrightness(r, allPalaces)
        : enrichBacPhaiKbRule(r, bacPhaiContext, allPalaces, palaceAgeByBranch),
    );

  const domainSet = new Set(allowedDomains);
  const matchedKb = strictPool.filter((r) => domainSet.has(r.domain));

  // Order primary domain first, then higher-priority stratum (stratum 1 before 2, or pattern before generic)
  const primaryDomain = allowedDomains[0];
  const sortedKb = [...matchedKb].sort((a, b) => {
    const aPrim = a.domain === primaryDomain ? 0 : 1;
    const bPrim = b.domain === primaryDomain ? 0 : 1;
    if (aPrim !== bPrim) return aPrim - bPrim;
    return a.stratum - b.stratum;
  });

  if (silo === 'toan-thu') {
    const activeDaiHanBranch =
      timing?.daiHanPalaceBranch ??
      bacPhaiContext?.daiHanSihua?.palaceBranchIndex ??
      (timing?.daiHanPalaceName
        ? allPalaces.find((p) => p.palaceName === timing.daiHanPalaceName)?.branchIndex
        : undefined);
    const resolvedStemVi =
      lunarYearStemVi ?? timing?.yearCanChiVi?.trim().split(/\s+/)[0];
    const q1Report = evaluateToanThuQ1Patterns(allPalaces, {
      ...(activeDaiHanBranch !== null && activeDaiHanBranch !== undefined
        ? { activeDaiHanBranch }
        : {}),
      ...(resolvedStemVi ? { lunarYearStemVi: resolvedStemVi } : {}),
    });
    const matchedQ1 = selectToanThuPatternsForChapter(
      chapterId as ToanThuChapterKey,
      q1Report,
    );
    const q1Rules = matchedQ1
      .map((p) => convertToanThuQ1PatternToSiloRule(p, chapterId, allPalaces));

    // Ch6 (theo-nam): ALWAYS prioritize matched Định Tạp Cục (TT-DT-01/02/03/08) + dynamic Đại Hạn + Lưu Niên Tứ Hóa!
    if (chapterId === 'theo-nam') {
      const dynamicAnnual = synthesizeToanThuAnnualRules(timing, targetYear);
      const dinhTapRules = q1Rules.filter((r) => /KBR-TT-TT-DT-/i.test(r.ruleId));
      const merged: SiloMatchedRuleInput[] = [];
      const seenId = new Set<string>();
      for (const r of [...dinhTapRules.slice(0, 2), ...dynamicAnnual, ...q1Rules]) {
        if (seenId.has(r.ruleId) || merged.length >= maxRules) continue;
        seenId.add(r.ruleId);
        merged.push(r);
      }
      if (merged.length > 0) return merged;
      const fallback = strictPool.filter((r) => r.domain === 'menh' || r.domain === 'thien_di');
      return fallback.slice(0, Math.min(3, maxRules));
    }

    const merged: SiloMatchedRuleInput[] = [];
    const seenIds = new Set<string>();
    const seenTerms = new Set<string>();
    const pushUnique = (r: SiloMatchedRuleInput) => {
      const tKey = r.term.toLowerCase().trim();
      if (seenIds.has(r.ruleId) || seenTerms.has(tKey) || merged.length >= maxRules) return;
      seenIds.add(r.ruleId);
      seenTerms.add(tKey);
      merged.push(r);
    };
    for (const r of q1Rules) pushUnique(r);
    // Retire generic fallback KB stubs whenever Q.1 / Định Tạp Cục patterns match
    const filteredKb =
      q1Rules.length > 0
        ? sortedKb.filter((r) => r.stratum <= 2 && !/-GEN|-FALLBACK/i.test(r.ruleId))
        : sortedKb;
    for (const r of filteredKb) pushUnique(r);
    return merged;
  }

  // bac-phai-phi-tinh: combine matched KBR-BP-* KB rules + Lai Nhân Cung + Phi Tứ Hóa flights
  const synthesized = synthesizeBacPhaiRulesForChapter(
    chapterId,
    palaces,
    allPalaces,
    bacPhaiContext,
    timing,
    targetYear,
    palaceAgeByBranch,
  );
  // Ch6 (theo-nam) in Bắc Phái: strictly dynamic Đại Vận + Lưu Niên Phi Tứ Hóa ONLY — NEVER paste static Ch4 Phu Thê rules!
  if (chapterId === 'theo-nam') {
    return synthesized.slice(0, maxRules);
  }

  const combined: SiloMatchedRuleInput[] = [];
  const seen = new Set<string>();
  const seenTuHoaPalaces = new Set<string>();
  const push = (r: SiloMatchedRuleInput) => {
    if (seen.has(r.ruleId) || combined.length >= maxRules) return;
    // Prevent intra-chapter duplicate Tự Hóa between KBR-BP-* and BP-PHI-*-TUHOA, without letting BP-PHI-*-LOC/KY block BP-PHI-*-TUHOA!
    if (r.ruleId.endsWith('-TUHOA') && seenTuHoaPalaces.has(r.palace)) return;
    seen.add(r.ruleId);
    if ((r.ruleId.startsWith('KBR-BP-') || r.ruleId.endsWith('-TUHOA')) && /(?:Ly Tâm|Hướng Tâm)\s+Tự Hóa/i.test(r.claimVi)) {
      seenTuHoaPalaces.add(r.palace);
    }
    combined.push(r);
  };

  // On ban-than, always include Lai Nhân Cung first
  if (chapterId === 'ban-than') {
    const lnc = synthesized.find((r) => r.ruleId === 'BP-PHI-LNC');
    if (lnc) push(lnc);
  }
  // On tai-dien, ensure Lai Nhân Cung (if in Tài/Điền) + at least one Tài Bạch flight + at least one Điền Trạch flight!
  if (chapterId === 'tai-dien') {
    const lncTai = synthesized.find((r) => r.ruleId.startsWith('BP-PHI-LNC-'));
    if (lncTai) push(lncTai);
    for (const kbRule of sortedKb.slice(0, 2)) push(kbRule);
    const taiFlight = synthesized.find((r) => r.ruleId.startsWith('BP-PHI-TAI-'));
    if (taiFlight) push(taiFlight);
    const dienFlight = synthesized.find((r) => r.ruleId.startsWith('BP-PHI-DIEN-'));
    if (dienFlight) push(dienFlight);
  } else {
    for (const kbRule of sortedKb) push(kbRule);
  }
  for (const synRule of synthesized) push(synRule);
  return combined;
}

function mapTanBienBirthContextV2(input: ReadingDocumentBuilderInput): TanBienBirthContextV2 | undefined {
  const raw = buildTanBienBirthContext({
    napAmVi: input.napAmVi,
    lunarMonth: input.lunarMonth,
    calendarLunarMonth: input.calendarLunarMonth,
    isLeapMonth: input.isLeapMonth,
    lunarYearCanChiVi: input.lunarYearCanChiVi,
    silo: input.silo,
  });
  if (!raw) return undefined;
  const items: TanBienBirthContextItemV2[] = [];
  if (raw.napAmNote) {
    items.push({
      section: raw.napAmNote.section,
      labelVi: sanitizeConsumerProse(raw.napAmNote.titleVi),
      detailVi: sanitizeConsumerProse(`${raw.napAmNote.summaryVi} ${raw.napAmNote.detailVi}`),
      sourceVi: stripInternalCorpusMarkers(raw.napAmNote.sourceVi),
    });
  }
  if (raw.seasonNote) {
    items.push({
      section: raw.seasonNote.section,
      labelVi: sanitizeConsumerProse(raw.seasonNote.titleVi),
      detailVi: sanitizeConsumerProse(`${raw.seasonNote.summaryVi} ${raw.seasonNote.detailVi}`),
      sourceVi: stripInternalCorpusMarkers(raw.seasonNote.sourceVi),
    });
  }
  if (items.length === 0) return undefined;
  const seasonVi = input.lunarSeasonVi ?? deriveLunarSeasonFromMonth(input.lunarMonth);
  const napAmVi = raw.napAmNote?.napAm?.canonicalVi ?? input.napAmVi;
  return {
    ...(seasonVi ? { seasonVi } : {}),
    ...(napAmVi ? { napAmVi } : {}),
    items,
  };
}

function buildDateReadingV2(
  input: ReadingDocumentBuilderInput,
  tanBienBirthContext: TanBienBirthContextV2 | undefined,
): DateReadingV2 {
  const rawPillars = input.baziPillarsMeta ?? input.bazi?.pillars ?? [];
  const threePillars: DateReadingPillarV2[] = rawPillars.slice(0, 3).map((p) => {
    const metaNapAm = 'napAmVi' in p && typeof p.napAmVi === 'string' ? p.napAmVi : undefined;
    return {
      roleVi: p.roleVi,
      stemVi: p.stemVi,
      branchVi: p.branchVi,
      labelVi: `${p.stemVi} ${p.branchVi}`,
      ...(metaNapAm ? { napAmVi: metaNapAm } : {}),
    };
  });

  const dayOnlyReport = buildDayOnlyBaziObservations(input.bazi, input.targetYear);
  const dayOnlyBaziNotesVi: string[] = dayOnlyReport
    ? dayOnlyReport.observations.map((obs) => sanitizeConsumerProse(`${obs.titleVi}: ${obs.textVi}`))
    : [
        'Chưa có đủ thông tin ba trụ Năm–Tháng–Ngày hợp lệ để tổng hợp quan sát Bát Tự.',
      ];

  const dieuHau = evaluateCungThongDieuHau(input.bazi, { hourKnown: false });
  const cleanDieuHauNoteVi = dieuHau
    ? sanitizeConsumerProse(dieuHau.summaryVi)
    : undefined;
  const dayMasterVi =
    input.bazi?.dayMasterStemVi && input.bazi?.dayMasterElement
      ? `${input.bazi.dayMasterStemVi} (${input.bazi.dayMasterElement})`
      : input.bazi?.dayMasterStemVi;

  const pillarChain = threePillars.map((p) => `${p.roleVi} ${p.labelVi}`).join(' · ');
  const solarBoundary =
    input.solarTermNameVi && input.isSolarTermDayAmbiguity
      ? ` gần mốc ${input.solarTermNameVi}`
      : ' gần mốc Tiết Khí';
  const explanationVi = input.isSolarTermDayAmbiguity
    ? `Chưa rõ giờ sinh nên bản này chỉ đọc ba trụ Năm–Tháng–Ngày (${pillarChain || 'chưa đủ dữ liệu'}), chưa lập 12 cung hay đoán giờ. Ngày sinh${solarBoundary} hoặc 23:00 Giờ Tý có thể làm đổi ranh giới trụ nếu giờ sinh nằm qua mốc.`
    : `Chưa rõ giờ sinh nên bản này chỉ đọc ba trụ Năm–Tháng–Ngày (${pillarChain || 'chưa đủ dữ liệu'}), chưa lập 12 cung hay đoán giờ.`;

  return {
    headlineVi: input.bazi?.dayMasterStemVi
      ? `Ba trụ ngày sinh · Nhật chủ ${input.bazi.dayMasterStemVi}${input.bazi.dayMasterElement ? ` ${input.bazi.dayMasterElement}` : ''}`
      : 'Ba trụ ngày sinh · Chưa xác định Nhật chủ',
    explanationVi,
    pillars: threePillars,
    ...(dayMasterVi ? { dayMasterVi } : {}),
    dayOnlyBaziNotesVi,
    ...(cleanDieuHauNoteVi ? { dieuHauNoteVi: cleanDieuHauNoteVi } : {}),
    ...(tanBienBirthContext ? { tanBienBirthContext } : {}),
    hourRectificationHintVi:
      'Nếu nhớ khoảng giờ sinh, bạn có thể dùng công cụ Khảo giờ sinh để đối chiếu; 12 cung chỉ được lập sau khi bạn xác nhận khung giờ.',
  };
}

function hasBalancedParens(text: string): boolean {
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

function splitTopLevel(text: string, delimiterRe: RegExp): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') {
      depth += 1;
      continue;
    }
    if (ch === ')') {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth === 0) {
      const slice = text.slice(i);
      const match = delimiterRe.exec(slice);
      if (match && match.index === 0) {
        const segment = text.slice(start, i).trim();
        if (segment) parts.push(segment);
        i += match[0].length - 1;
        start = i + 1;
      }
    }
  }
  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function finalizeBalancedSentence(text: string): string {
  let out = text.replace(/\s+/g, ' ').trim();
  if (!hasBalancedParens(out)) {
    const lastOpen = out.lastIndexOf('(');
    if (lastOpen > 0) {
      out = out.slice(0, lastOpen).trim();
    }
  }
  out = out.replace(/[,;:\-–—]+$/, '').trim();
  if (!out) return '';
  return /[.!?]$/.test(out) ? out : `${out}.`;
}

const CONTRAST_OPEN_RE =
  /(?<![\p{L}\p{N}])(?:dù|tuy|mặc dù|dẫu|nếu)(?![\p{L}\p{N}])/iu;
const CONTRAST_RESOLVE_RE =
  /(?<![\p{L}\p{N}])(?:nhưng|song|vẫn|lại|thì|sẽ)(?![\p{L}\p{N}])/iu;

function hasIncompleteClauseVi(text: string): boolean {
  if (isBareLeadInStub(text)) return true;
  return CONTRAST_OPEN_RE.test(text) && !CONTRAST_RESOLVE_RE.test(text);
}

function firstCleanSentence(raw: string, maxWords = 34): string {
  const cleaned = sanitizeConsumerProse(raw)
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  const first = cleaned.split(/(?<=[.!?])\s+/)[0] ?? cleaned;
  if (countWordsVi(first) <= maxWords && hasBalancedParens(first) && !isBareLeadInStub(first)) {
    return finalizeBalancedSentence(first);
  }
  const withoutParens = first
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (
    withoutParens.length >= 16 &&
    countWordsVi(withoutParens) <= maxWords &&
    hasBalancedParens(withoutParens) &&
    !isBareLeadInStub(withoutParens)
  ) {
    return finalizeBalancedSentence(withoutParens);
  }
  const candidate = withoutParens.length >= 16 ? withoutParens : first;
  const clauses = splitTopLevel(candidate, /^(?:;\s*|\s+—\s+)/);
  if (clauses.length > 1) {
    const kept: string[] = [];
    let words = 0;
    for (const c of clauses) {
      const w = countWordsVi(c);
      if (kept.length > 0 && words + w > maxWords) break;
      kept.push(c);
      words += w;
    }
    const joined = kept.join('; ').trim();
    if (joined && hasBalancedParens(joined) && !hasIncompleteClauseVi(joined)) {
      return finalizeBalancedSentence(joined);
    }
  }
  const commaParts = splitTopLevel(candidate, /^,\s+/);
  if (commaParts.length > 1) {
    const kept: string[] = [];
    let words = 0;
    for (const p of commaParts) {
      const w = countWordsVi(p);
      if (kept.length > 0 && words + w > maxWords && words >= 14) {
        const preview = kept.join(', ').trim();
        if (!hasIncompleteClauseVi(preview)) break;
      }
      kept.push(p);
      words += w;
    }
    if (kept.length < commaParts.length) {
      const joined = kept.join(', ').trim();
      if (joined && hasBalancedParens(joined) && !hasIncompleteClauseVi(joined)) {
        return finalizeBalancedSentence(joined);
      }
    }
  }
  return finalizeBalancedSentence(candidate);
}

function buildDateOnlyHero(
  input: ReadingDocumentBuilderInput,
  dateReading: DateReadingV2,
): HeroSummaryV2 {
  const seasonVi =
    input.chartMeta?.lunarSeasonVi ??
    input.lunarSeasonVi ??
    dateReading.tanBienBirthContext?.seasonVi;
  const napAmVi = dateReading.tanBienBirthContext?.napAmVi ?? input.napAmVi;
  const subtitleVi = input.isSolarTermDayAmbiguity
    ? `Chưa rõ giờ sinh nên bản này chỉ đọc Năm–Tháng–Ngày, chưa lập 12 cung. Ngày sinh gần mốc ${input.solarTermNameVi ?? 'Tiết Khí'} hoặc 23:00 Giờ Tý có thể làm đổi ranh giới trụ.`
    : 'Chưa rõ giờ sinh nên bản này chỉ đọc Năm–Tháng–Ngày, chưa lập 12 cung.';

  const takeaways: string[] = [];
  if (dateReading.dayMasterVi) {
    takeaways.push(
      `Ngày sinh cho biết Nhật chủ ${dateReading.dayMasterVi}; chưa thể kết luận đủ khi thiếu trụ Giờ.`,
    );
  }
  if (seasonVi || napAmVi) {
    takeaways.push(
      `Nạp Âm ${napAmVi ?? 'chưa xác định'} và mùa sinh ${seasonVi ?? 'chưa rõ'} là phần nền tham khảo, không thay cho trụ Giờ.`,
    );
  } else if (dateReading.dieuHauNoteVi) {
    takeaways.push(
      'Ba trụ gợi một phần nhịp ngũ hành theo tháng sinh, chưa đủ để kết luận toàn cục.',
    );
  }
  takeaways.push(
    `Năm xem ${input.targetYear} chỉ đối chiếu trên ba trụ đã biết; không suy đoán cung hay giờ sinh.`,
  );

  return {
    headlineVi: sanitizeConsumerProse(dateReading.headlineVi),
    subtitleVi: sanitizeConsumerProse(subtitleVi),
    keyTakeawaysVi: takeaways.map(sanitizeConsumerProse).filter(Boolean).slice(0, 3),
    chartBasisMetaVi: `Chế độ 3 trụ (chưa rõ giờ sinh) · Năm xem ${input.targetYear}`,
    ...(seasonVi ? { seasonMetaVi: `Mùa sinh: ${seasonVi}` } : {}),
  };
}

// ---------------------------------------------------------------------------
// Gen-7 Literary Polish Helpers:
// 1. Consecutive advice deduplication (practicalImplicationVi + guidanceBulletsVi)
// 2. Double "đều độc lập" Bát Tự echo fusion guard
// 3. Ch 6 star hierarchy (never promote Tướng Quân ahead of major stars/Song Kỵ/Kình Dương)
// 4. Varied non-medical Tật Ách cultural scope note
// 5. True executive Hero synthesis with Jaccard + exact non-duplication gate
// ---------------------------------------------------------------------------

const ADVICE_STOP_WORDS_VI = new Set([
  'và', 'của', 'các', 'cho', 'với', 'trong', 'khi', 'nên', 'để', 'trước', 'sau',
  'về', 'tại', 'có', 'là', 'một', 'những', 'cần', 'giữ', 'tránh', 'ưu', 'tiên',
  'theo', 'trên', 'đến', 'từ', 'vào', 'ra', 'hay', 'hoặc', 'nhưng', 'mà', 'thì',
  'được', 'không', 'chỉ', 'đã', 'đang', 'sẽ', 'nhiều', 'hơn', 'rất', 'mọi', 'từng',
  'này', 'đó', 'như', 'bằng', 'qua', 'lại', 'cũng', 'vẫn', 'thay', 'vì', 'đồng', 'thời',
]);

const ADVICE_TOPIC_CLUSTERS: readonly RegExp[] = [
  /mua\s+bán\s+nhà\s+đất|giao\s+dịch\s+(?:bất\s+động\s+sản|nhà\s+đất)|chuyển\s+nhượng\s+điền\s+sản/i,
  /dồn\s+(?:toàn\s+bộ|hết)|tất\s+tay|vào\s+một\s+(?:giao\s+dịch|kênh)\s+(?:duy\s+nhất|biến\s+động)/i,
  /quỹ\s+dự\s+phòng|dự\s+phòng\s+thanh\s+khoản|giới\s+hạn\s+thanh\s+khoản/i,
  /kiểm\s+chứng\s+(?:giấy\s+tờ|pháp\s+lý)|rà\s+soát\s+(?:kỹ\s+|chặt\s+)?(?:giấy\s+tờ|điều\s+khoản|pháp\s+lý)/i,
  /làm\s+chậm\s+nhịp\s+cam\s+kết|trì\s+hoãn\s+cam\s+kết|tránh\s+cam\s+kết\s+(?:nóng|vội)/i,
  /giữ\s+biên\s+độ\s+linh\s+hoạt|phân\s+kỳ\s+(?:nguồn\s+lực|mục\s+tiêu)/i,
];

function normalizeForSimilarityVi(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractContentTokensVi(text: string): string[] {
  return normalizeForSimilarityVi(text)
    .split(' ')
    .filter((w) => w.length >= 2 && !ADVICE_STOP_WORDS_VI.has(w));
}

function extractContentBigramsVi(tokens: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (let i = 0; i + 1 < tokens.length; i += 1) {
    out.add(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return out;
}

function computeTokenJaccardVi(a: string, b: string): number {
  const setA = new Set(extractContentTokensVi(a));
  const setB = new Set(extractContentTokensVi(b));
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const tok of setA) {
    if (setB.has(tok)) inter += 1;
  }
  const union = setA.size + setB.size - inter;
  return union > 0 ? inter / union : 0;
}

function areConsecutiveAdviceDuplicate(a: string, b: string): boolean {
  const normA = normalizeForSimilarityVi(a);
  const normB = normalizeForSimilarityVi(b);
  if (!normA || !normB) return false;
  if (normA === normB) return true;

  for (const clusterRe of ADVICE_TOPIC_CLUSTERS) {
    if (clusterRe.test(a) && clusterRe.test(b)) return true;
  }

  const tokensA = extractContentTokensVi(a);
  const tokensB = extractContentTokensVi(b);
  const bigramsA = extractContentBigramsVi(tokensA);
  const bigramsB = extractContentBigramsVi(tokensB);
  let sharedBigrams = 0;
  for (const bg of bigramsA) {
    if (bigramsB.has(bg)) sharedBigrams += 1;
  }
  if (sharedBigrams >= 2) return true;

  return computeTokenJaccardVi(a, b) >= 0.42;
}

function splitSentencesVi(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Gen-8 Literary & Multi-School Polish Helpers:
// 1. Dynamic chart-bound closing guidance (ZERO verbatim cloned bullets / PMO jargon)
// 2. DQ2 bullet scope tagger audit (tọa thủ vs tam hợp / hội chiếu)
// 3. Axis 4 BaZi Phù Ức & Lưu Niên 2026 exact causal refinement
// 4. Axis 5 editorial Vietnamese polish (Ch6 tuples, double-colons, tại cung X tại chi Y, dedupe)
// 5. Strict Bắc Phái Phi Tinh purity + Ch3 Phi Hóa/Điền Trạch + Toàn Thư Cách Cục
// ---------------------------------------------------------------------------

const BANNED_CLONED_ADVICE_PATTERNS: readonly RegExp[] = [
  /Rà soát lại danh sách đầu việc cốt lõi mỗi tháng/i,
  /Chừa sẵn khoảng thời gian dự phòng cho các mốc chuyển nhịp giữa năm/i,
  /Ưu tiên hoàn tất dứt điểm hai đầu việc trọng tâm thay vì mở rộng quá nhiều nhánh cùng lúc/i,
  /Giữ tách bạch lớp tài sản phòng vệ với dòng vốn luân chuyển,\s*kiểm tra thanh khoản trước mọi cam kết lớn/i,
];

function isBannedClonedAdvice(bullet: string): boolean {
  return BANNED_CLONED_ADVICE_PATTERNS.some((re) => re.test(bullet));
}

function deriveAgeStageTagVi(age: number | undefined): {
  readonly stageKey: 'early' | 'forming' | 'prime' | 'consolidating' | 'elder';
  readonly phraseVi: string;
} {
  if (typeof age !== 'number' || !Number.isFinite(age)) {
    return { stageKey: 'prime', phraseVi: 'giai đoạn hiện tại' };
  }
  if (age < 23) return { stageKey: 'early', phraseVi: 'chặng tạo nền đầu đời' };
  if (age <= 30) return { stageKey: 'forming', phraseVi: 'chặng định hình đường nghề' };
  if (age <= 44) return { stageKey: 'prime', phraseVi: 'chặng trưởng thành chín chắn' };
  if (age <= 59) return { stageKey: 'consolidating', phraseVi: 'chặng củng cố cơ nghiệp' };
  return { stageKey: 'elder', phraseVi: 'chặng hậu vận an định' };
}

function deriveGenderCueVi(chartMeta: ReadingChartMetaInput): string {
  const yy = chartMeta.yinYangLabelVi ?? '';
  if (/Nữ/i.test(yy)) return 'nữ mệnh';
  if (/Nam/i.test(yy)) return 'nam mệnh';
  return 'bản mệnh';
}

function summarizePalaceStarSignature(
  palace: TopicPalaceInput | undefined,
  allPalaces?: readonly TopicPalaceInput[],
  silo?: ReadingSiloId,
): string {
  if (!palace) return 'bố cục bản cung';
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    return `${palace.majorStars.map((s) => s.name).join(' – ')} (${palace.branchVi})`;
  }
  if (palace.borrowedMajorStars.length > 0) {
    const opp = allPalaces?.find((p) => p.branchIndex === getXungChieuIndex(palace.branchIndex));
    const borrowed = palace.borrowedMajorStars.map((s) => s.name).join(' – ');
    if (silo === 'bac-phai-phi-tinh') {
      return `Vô Chính Diệu tại ${palace.branchVi} (đối cung xung chiếu ${borrowed}${opp ? ` từ ${opp.palaceName}` : ''})`;
    }
    return `Vô Chính Diệu tại ${palace.branchVi} (mượn chiếu ${borrowed}${opp ? ` từ ${opp.palaceName}` : ''})`;
  }
  return `Vô Chính Diệu (${palace.branchVi})`;
}

function findPrimarySihuaInPalaces(palaces: readonly TopicPalaceInput[]): string | undefined {
  for (const p of palaces) {
    for (const s of [...p.majorStars, ...p.minorStars]) {
      if (s.sihuaTransform && /^Hóa\s+(Lộc|Quyền|Khoa|Kỵ)$/.test(s.sihuaTransform)) {
        return `${s.name} ${s.sihuaTransform} tại ${p.palaceName}`;
      }
    }
  }
  return undefined;
}

function rotateArrayByIndex<T>(items: readonly T[], startIdx: number): T[] {
  if (items.length <= 1) return [...items];
  const shift = ((startIdx % items.length) + items.length) % items.length;
  return [...items.slice(shift), ...items.slice(0, shift)];
}

function buildChartBoundGuidancePool(params: {
  readonly chapterId: ReadingChapterId;
  readonly palaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly primaryPalaceLabel: string;
  readonly silo: ReadingSiloId;
  readonly timing: ReadingTimingContextInput | undefined;
  readonly chartMeta: ReadingChartMetaInput;
  readonly bazi: TopicBaziInput | undefined;
  readonly bacPhaiContext: BacPhaiContextInput | undefined;
  readonly targetYear: number;
}): readonly string[] {
  const {
    chapterId,
    palaces,
    allPalaces,
    primaryPalaceLabel,
    silo,
    timing,
    chartMeta,
    bazi,
    bacPhaiContext,
    targetYear,
  } = params;
  const primary = palaces[0];
  const secondary = palaces[1];
  const primarySig = summarizePalaceStarSignature(primary, allPalaces);
  const secondarySig = secondary ? summarizePalaceStarSignature(secondary, allPalaces) : undefined;
  const sihuaHit = findPrimarySihuaInPalaces(palaces);
  const ageInfo = deriveAgeStageTagVi(timing?.nominalAge);
  const genderCue = deriveGenderCueVi(chartMeta);
  const dhName = timing?.daiHanPalaceName;
  const dhBranch = timing?.daiHanBranchVi;
  const lnName = timing?.luuNienPalaceName;
  const lnBranch = timing?.luuNienBranchVi;
  const baziDv = timing?.activeBaziDaiVan?.labelVi;
  const dmVi = bazi?.dayMasterStemVi
    ? `${bazi.dayMasterStemVi}${bazi.dayMasterElement ? ` ${bazi.dayMasterElement}` : ''}`
    : undefined;
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const dhTerm = silo === 'toan-thu' ? 'Đại Hạn' : 'Đại Vận';
  const baziDvTerm = silo === 'toan-thu' ? 'trụ vận Bát Tự' : 'Đại Vận Bát Tự';
  const lnCung = bacPhaiContext?.laiNhanCung;

  const firstStar = primary?.majorStars[0]?.name ?? primary?.borrowedMajorStars[0]?.name ?? 'VCD';
  const firstBr = localizeBrightnessTokenVi(primary?.majorStars[0]?.brightness) ?? 'none';
  const menhBranch = allPalaces.find((p) => p.isMenh || p.palaceName === 'Mệnh')?.branchVi ?? '';
  const chartSeed = `${silo}|${chapterId}|${menhBranch}|${primary?.branchVi ?? ''}|${firstStar}|${firstBr}|${ageInfo.stageKey}|${bazi?.dayMasterStemVi ?? ''}`;
  const slotA = stableHashIndex(`${chartSeed}|A`, 5);
  const slotB = stableHashIndex(`${chartSeed}|B`, 5);
  const slotC = stableHashIndex(`${chartSeed}|C`, 5);

  switch (chapterId) {
    case 'tai-dien': {
      const dienPalace = palaces.find((p) => p.palaceName === 'Điền Trạch') ?? secondary;
      const dienSig = dienPalace ? summarizePalaceStarSignature(dienPalace, allPalaces) : undefined;
      const poolA: readonly string[] = [
        dienSig
          ? `Lấy nguồn thu quanh ${primarySig} làm trục xoay vòng, đồng thời bám nền an cư nơi Điền Trạch ${dienSig} để giữ gốc tích sản vững qua ${ageInfo.phraseVi}.`
          : `Lấy sắc thái ${primarySig} làm thước đo phân bổ nguồn lực trong ${ageInfo.phraseVi}, ưu tiên sự chắc chắn thay vì vội mở rộng.`,
        dienSig
          ? `Trên trục Tài Bạch ${primarySig} nối Điền Trạch ${dienSig}, ${genderCue} nên phân tầng rạch ròi giữa dòng tiền lưu động và lớp tài sản tích giữ lâu dài.`
          : `Trong ${ageInfo.phraseVi}, ${genderCue} nên chia ngân sách quanh trục ${primarySig} theo nguyên tắc giữ gốc trước rồi mới tính bước tăng trưởng.`,
        dienSig
          ? `Nhịp tài khí nơi ${primarySig} khi đi cùng hậu phương Điền Trạch ${dienSig} đòi hỏi sổ sách rõ ràng, tích tiểu thành đại suốt ${ageInfo.phraseVi}.`
          : `Sắc thái ${primarySig} nhắc duy trì kỷ luật thu – chi chặt chẽ và dự phòng thanh khoản ổn định cho ${ageInfo.phraseVi}.`,
        dienSig
          ? `Gìn giữ cân bằng giữa dòng thu ở ${primarySig} và thế an cư tại Điền Trạch ${dienSig}: chỉ mở rộng tài sản lớn khi biên dự phòng đã đủ dày.`
          : `Giữ nhịp thu – chi tiết độ quanh ${primarySig}, tránh dàn trải vốn sang những khoản khó kiểm chứng trong ${ageInfo.phraseVi}.`,
        dienSig
          ? `Nương thế ${primarySig} kết nối nền điền sản ${dienSig}, ưu tiên kênh tích lũy minh bạch và tiến thoái từng nấc chắc cho ${genderCue}.`
          : `Nương theo nhịp ${primarySig}, xây dựng quỹ dự phòng định kỳ để ${genderCue} luôn giữ thế chủ động đường dài.`,
      ];
      const poolB: readonly string[] = [
        isBacPhai && lnCung
          ? `Bám trục Phi Tứ Hóa xuất từ Tài Bạch – Điền Trạch và Lai Nhân Cung tại ${lnCung.primaryPalaceName} (${lnCung.primaryBranchVi}) để định nhịp thu – chi hợp thời trong năm ${targetYear}.`
          : dhName
            ? `Cân chỉnh nhịp thu – chi của ${genderCue} quanh ${primarySig} khớp với chủ đề ${dhTerm} cung ${dhName}${dhBranch ? ` (${dhBranch})` : ''}${baziDv ? ` cùng ${baziDvTerm} ${baziDv}` : ''} trong năm ${targetYear}.`
            : `Giữ nề nếp bảo toàn tài sản theo nhịp ${primarySig}${dmVi ? ` cùng nền Nhật chủ ${dmVi}` : ''}, tránh mở rộng quá ngưỡng chịu đựng.`,
        sihuaHit
          ? `Rà soát kỹ giấy tờ và sổ sách mỗi khi xuất hiện chuyển dịch tài sản lớn để giữ điểm nhấn ${sihuaHit} vận hành đúng quỹ đạo an toàn.`
          : `Kiểm chứng rõ pháp lý và thanh khoản trước từng bước dịch chuyển vốn quanh ${primarySig} nhằm bảo toàn thành quả năm ${targetYear}.`,
        sihuaHit
          ? `Từ tín hiệu ${sihuaHit}, thiết lập nguyên tắc ghi chép minh bạch và tách bạch dòng vốn lõi để tránh hao hụt vì quyết định cảm tính.`
          : `Soi chiếu nhịp vận chuyển của ${primarySig} theo từng mùa trong năm ${targetYear} để xuất – nhập vốn đúng thời điểm.`,
        sihuaHit
          ? `Khi ${sihuaHit} hiện diện trên trục Tài – Điền, sự điềm tĩnh kiểm chứng chứng từ và phân kỳ ngân sách chính là lớp giáp giữ tài bền nhất.`
          : `Phân định rõ ngưỡng dự phòng quanh ${primaryPalaceLabel} để ${genderCue} giữ nhịp tích sản đều tay suốt năm ${targetYear}.`,
        sihuaHit
          ? `Giữ biên an toàn thanh khoản và đối chiếu sổ sách định kỳ nhằm hóa giải biến số quanh ${sihuaHit} trong năm ${targetYear}.`
          : `Bồi đắp nhịp tích sản đều tay nơi ${primaryPalaceLabel} bằng cách ưu tiên tính minh bạch và tiến thoái hợp thời năm ${targetYear}.`,
      ];
      return [poolA[slotA]!, poolB[slotB]!, poolA[(slotA + 2) % poolA.length]!, poolB[(slotB + 2) % poolB.length]!];
    }
    case 'nghe': {
      const poolA: readonly string[] = [
        `Trên nền ${primarySig}, ${genderCue} ở ${ageInfo.phraseVi} nên tập trung rèn sâu một sở trường cốt lõi thay vì phân tán sức sang nhiều ngả phụ.`,
        `Khí chất nghề nghiệp nơi ${primarySig} thuận nhất khi ${genderCue} dựng uy tín bằng thực lực chuyên sâu và lộ trình bền bỉ qua ${ageInfo.phraseVi}.`,
        `Lấy thế sao ${primarySig} làm kim chỉ nam trong ${ageInfo.phraseVi}: chốt gọn trọng tâm chuyên môn, giữ chữ tín và tích lũy thành quả hữu hình.`,
        `Ở ${ageInfo.phraseVi}, ${genderCue} nên chuyển hóa đặc trưng của ${primarySig} thành chuẩn mực nghề nghiệp nhất quán, tránh đứng núi này trông núi nọ.`,
        `Bám trục Quan Lộc ${primarySig}, ưu tiên chiều sâu học hỏi và phép tắc hành sự rành mạch để thanh danh tự lớn dần theo thời gian.`,
      ];
      const poolB: readonly string[] = isBacPhai
        ? [
            `Theo dõi chiều Phi Tứ Hóa từ Quan Lộc sang các cung liên đới${dhName ? ` trên nền Đại Vận cung ${dhName}` : ''} để chọn đúng thời điểm tiến – thoái trong năm ${targetYear}.`,
            `Lấy trục Tự Hóa và chiều Phi Cung tại Quan Lộc làm thước đo chuyển nhịp công việc suốt năm ${targetYear}.`,
            `Giữ kỷ luật chốt việc rành mạch trên mạch Phi Tứ Hóa của Quan Lộc để hạn chế phân tán năng lượng trong năm ${targetYear}.`,
            `Đối chiếu điểm rơi Hóa Lộc – Hóa Kỵ của Đại Vận${dhName ? ` (${dhName})` : ''} với cung Quan Lộc trước khi mở hướng sự nghiệp mới.`,
            `Phối hợp chiều vận động của Quan Lộc với Lai Nhân Cung để giữ thế chủ động trên lộ trình chuyên môn năm ${targetYear}.`,
          ]
        : [
            dhName
              ? `Dung hòa nhịp tiến – giữ trong công việc quanh ${primarySig} sao cho thuận mạch ${dhTerm} cung ${dhName}${dhBranch ? ` (${dhBranch})` : ''}${dmVi ? ` cùng khí chất Nhật chủ ${dmVi}` : ''} suốt năm ${targetYear}.`
              : `Lấy thực lực bền bỉ quanh ${primarySig} làm thước đo uy tín nghề nghiệp, tránh đổi hướng đột ngột khi nền tảng chưa chín.`,
            dhName
              ? `Gắn mục tiêu chuyên môn của ${primarySig} với trọng tâm ${dhTerm} cung ${dhName}${dhBranch ? ` (${dhBranch})` : ''}, giữ nhịp làm việc điều độ và có mốc rà soát rõ trong năm ${targetYear}.`
              : `Giữ nề nếp làm việc mạch lạc, chọn đúng môi trường hợp chất sao ${primarySig} để tích lũy thanh danh bền vững.`,
            dhName
              ? `Khớp nhịp triển khai công việc trên trục ${primarySig} cùng bối cảnh ${dhTerm} ${dhName}${dhBranch ? ` (${dhBranch})` : ''}${dmVi ? ` và nền Nhật chủ ${dmVi}` : ''}, dồn sức vào đầu việc then chốt năm ${targetYear}.`
              : `Rèn sức bền chuyên môn qua ${primarySig}, từng bước mở rộng ảnh hưởng thay vì nóng vội đốt cháy giai đoạn.`,
            dhName
              ? `Đặt lựa chọn nghề nghiệp của ${genderCue} quanh ${primarySig} song hành dòng chảy ${dhTerm} ${dhName}${dhBranch ? ` (${dhBranch})` : ''}, biết khi nào tiến mạnh và khi nào củng cố nội lực.`
              : `Giữ vững phép tắc hành sự và chất lượng chuyên môn nơi ${primarySig} để tạo chỗ đứng lâu dài.`,
            dhName
              ? `Trong năm ${targetYear}, lấy chuẩn mực từ ${primarySig} phối hợp chủ đề ${dhTerm} cung ${dhName}${dhBranch ? ` (${dhBranch})` : ''} để từng bước nâng tầm vị thế nghề nghiệp.`
              : `Xây uy tín từ những thành quả cụ thể gắn với thế ${primarySig}, tránh ôm đồm quá sức.`,
          ];
      const poolC: readonly string[] = [
        sihuaHit
          ? `Hóa giải sức ép và phát huy lực đẩy từ ${sihuaHit} bằng kỷ luật giữ lời hứa, phân định rõ trách nhiệm và duy trì nhịp học hỏi sâu.`
          : `Giữ nề nếp làm việc mạch lạc, chọn đúng môi trường hợp chất sao ${primarySig} để tích lũy thanh danh bền vững qua từng chặng vận.`,
        sihuaHit
          ? `Trước điểm nhấn ${sihuaHit}, giữ thái độ điềm tĩnh trong trao đổi đồng nghiệp và lấy kết quả thực chứng làm câu trả lời rõ ràng nhất.`
          : `Chủ động chọn lọc đầu việc hợp sở trường ${primarySig} để sức bền nghề nghiệp ngày càng vững.`,
      ];
      return [poolA[slotA]!, poolB[slotB]!, poolC[slotC % poolC.length]!];
    }
    case 'tinh-cam': {
      const poolA: readonly string[] = [
        `Trên trục gia đạo ${primarySig}, ${genderCue} nên lấy sự lắng nghe trọn vẹn và tôn trọng ranh giới làm nền để giảm ma sát từ khác biệt tính khí.`,
        `Nương theo sắc thái ${primarySig}, nuôi dưỡng đối thoại thẳng thắn nhưng ôn hòa để mỗi vướng mắc nhỏ được tháo gỡ kịp thời.`,
        `Với cấu trúc Phu Thê ${primarySig}, giữ sự tinh tế trong cách trao đổi và trân trọng nhịp sinh hoạt chung là chìa khóa bền lâu cho ${genderCue}.`,
        `Từ đặc tính ${primarySig}, chủ động xây quy ước ứng xử rõ ràng và chừa khoảng không gian tôn trọng lẫn nhau trong đời sống gia đạo.`,
        `Lấy sự chân thành và kiên nhẫn làm gốc quanh trục ${primarySig}, tránh để áp lực bên ngoài làm lạnh nhịp gắn kết của ${genderCue}.`,
      ];
      const poolB: readonly string[] = [
        isBacPhai
          ? `Quan sát kỹ mạch Phi Tứ Hóa đi qua Phu Thê (${primary?.branchVi ?? 'bản cung'})${dhName ? ` dưới nền Đại Vận cung ${dhName}` : ''} để chủ động giữ sự ấm áp và minh bạch trong đời sống chung.`
          : `Phân định rõ trách nhiệm gia đạo và tài chính chung theo nhịp ${primarySig}${baziDv ? ` trên nền ${baziDvTerm} ${baziDv}` : ''}, tránh để hiểu lầm nhỏ tích tụ lâu ngày.`,
        sihuaHit
          ? `Giữ thái độ mềm dẻo trước điểm nhạy ${sihuaHit}, chọn đối thoại trực tiếp và bình tâm thay vì phản ứng theo cảm xúc nhất thời.`
          : `Dành quỹ thời gian tĩnh lặng cho gia đạo trong ${ageInfo.phraseVi} để mạch đồng hành trên trục ${primaryPalaceLabel} ngày càng sâu bền.`,
      ];
      return [poolA[slotA]!, poolB[0]!, poolB[1]!];
    }
    case 'theo-nam': {
      const lnPhrase = lnName ? `cung ${lnName}${lnBranch ? ` (${lnBranch})` : ''}` : `năm ${targetYear}`;
      const poolA: readonly string[] = isBacPhai
        ? [
            `Nương theo mạch Đại vận cung ${dhName ?? primaryPalaceLabel} phối Lưu niên ${lnPhrase} năm ${targetYear}, lấy chiều Phi Tứ Hóa làm kim chỉ nam tiến thoái.`,
            `Bám trục Đại vận ${dhName ?? primaryPalaceLabel} kết nối Lưu niên ${lnPhrase}, ưu tiên hành động tại cung có Hóa Lộc và khóa rủi ro nơi có Hóa Kỵ.`,
            `Trong năm ${targetYear}, phối hợp nhịp Phi Hóa từ Đại vận (${dhName ?? primaryPalaceLabel}) với Lưu niên ${lnPhrase} để chọn đúng thời điểm chốt việc.`,
            `Lấy giao điểm Đại vận ${dhName ?? primaryPalaceLabel} và Lưu niên ${lnPhrase} làm trục điều phối, giữ kỷ luật trước mọi điểm Tự Hóa Kỵ.`,
            `Theo dõi sát chiều phi nhập của Tứ Hóa Đại vận – Lưu niên năm ${targetYear} quanh ${lnPhrase} nhằm chủ động nắm thời cơ và tránh xung đột.`,
          ]
        : [
            `Lấy nền ${primarySig} nối nhịp Lưu niên ${lnPhrase} làm trọng tâm triển khai năm ${targetYear}, giữ thế tiến thoái hợp thời theo ${ageInfo.phraseVi}.`,
            `Trong năm ${targetYear}, điều phối lịch hành động quanh ${primarySig} và biến chuyển nơi Lưu niên ${lnPhrase} sao cho vừa sức ${ageInfo.phraseVi}.`,
            `Kết hợp sắc thái ${primarySig} cùng nhịp kích hoạt tại Lưu Niên ${lnPhrase}: chốt gọn việc cốt lõi theo từng chặng và không dàn trải sức.`,
            `Nương theo dòng chảy từ ${primarySig} sang Lưu niên ${lnPhrase}, ưu tiên hoàn tất dứt điểm từng mục tiêu trọng yếu của năm ${targetYear}.`,
            `Giữ nhịp bước chắc chắn và linh hoạt điều chỉnh trên trục vận năm ${targetYear} qua ${primarySig} cùng Lưu Niên ${lnPhrase}.`,
          ];
      const poolB: readonly string[] = [
        baziDv
          ? `Soi song hành nhịp sao ${primarySig} cùng ${baziDvTerm} ${baziDv}${dmVi ? ` (Nhật chủ ${dmVi})` : ''} để chọn điểm dồn lực và giữ khoảng đệm an toàn năm ${targetYear}.`
          : `Phân kỳ rõ việc cốt lõi theo từng mùa trong năm ${targetYear} quanh trục ${primarySig}, không để biến số ngắn hạn làm lệch hướng dài hơi.`,
        baziDv
          ? `Kết hợp tín hiệu từ ${primarySig} với bối cảnh ${baziDvTerm} ${baziDv}${dmVi ? ` trên nền Nhật chủ ${dmVi}` : ''}, chia kế hoạch năm ${targetYear} thành từng nấc kiểm chứng rõ.`
          : `Giữ nhịp rà soát định kỳ theo từng mùa năm ${targetYear} quanh ${primarySig} để chủ động xoay chuyển khi gặp điểm nghẽn.`,
        baziDv
          ? `Giữa chuyển động của ${primarySig} và khí vận ${baziDvTerm} ${baziDv}, chủ động giữ quỹ đệm thời gian lẫn tài chính trước các mốc cao điểm năm ${targetYear}.`
          : `Ưu tiên chốt gọn hai trọng tâm lõi quanh ${primarySig} trong năm ${targetYear}, chừa khoảng lùi dự phòng trước biến số bất ngờ.`,
        baziDv
          ? `Bám sát thế tương tác giữa ${primarySig} và ${baziDvTerm} ${baziDv}${dmVi ? ` (${dmVi})` : ''} để biết lúc nào đẩy tiến độ và lúc nào thu giữ nội lực suốt năm ${targetYear}.`
          : `Lập nhịp tiến – giữ hài hòa quanh ${primarySig} để giữ vững sức bền qua suốt bốn mùa năm ${targetYear}.`,
        baziDv
          ? `Đặt nhịp chuyển của ${primarySig} cạnh khung ${baziDvTerm} ${baziDv} nhằm cân bằng giữa cơ hội mở lối và kỷ luật phòng thủ trong năm ${targetYear}.`
          : `Tránh quyết định vội vàng vào thời điểm giao mùa năm ${targetYear}; lấy nền ${primarySig} làm điểm neo ổn định.`,
      ];
      const poolC: readonly string[] = [
        sihuaHit
          ? `Giữ kỷ luật rà soát kỹ những mốc chuyển giao năm ${targetYear} quanh ${primarySig} khi ${sihuaHit} kích hoạt, ưu tiên dứt điểm từng việc trọng yếu.`
          : `Duy trì sự tỉnh táo và khoảng nghỉ điều độ trong ${ageInfo.phraseVi} quanh trục ${primarySig} để giữ vững sức bền qua các chặng cao điểm năm ${targetYear}.`,
        sihuaHit
          ? `Trước lực kích hoạt từ ${sihuaHit} trong năm ${targetYear}, xử lý gọn từng cam kết tồn đọng để giảm áp lực tích tụ.`
          : `Giữ nếp nghỉ ngơi điều độ và rà soát lại ưu tiên theo từng mùa năm ${targetYear} nhằm bảo toàn đà tiến suốt bốn mùa.`,
      ];
      return [poolA[slotA]!, poolB[slotB]!, poolC[slotC % poolC.length]!];
    }
    case 'tat-ach':
      return [
        `Giữ giờ giấc ăn ngủ điều độ phù hợp sắc thái ${primarySig} và tiết khí mùa ${chartMeta.lunarSeasonVi ?? 'sinh'} để nhịp sinh hoạt luôn khoan thai.`,
        `Đặt khoảng nghỉ xen kẽ giữa những giờ tập trung cao trong ${ageInfo.phraseVi} nhằm giữ cân bằng thân – tâm tự nhiên.`,
        `Duy trì nếp vận động nhẹ nhàng và lắng nghe độ bền năng lượng của bản thân qua từng mùa trong năm.`,
      ];
    case 'ban-than':
    default: {
      const poolA: readonly string[] = [
        `Tu bồi khí chất cốt lõi của ${genderCue} trên nền ${primarySig}${secondarySig ? ` cùng hậu phương ${secondarySig}` : ''}, giữ định hướng nhất quán qua ${ageInfo.phraseVi}.`,
        `Lấy bản lĩnh nơi ${primarySig} làm trục định tâm trong ${ageInfo.phraseVi}, biết tận dụng thế mạnh riêng mà vẫn giữ độ điềm tĩnh cần thiết.`,
        `Rèn sự nhất quán từ lõi ${primarySig}${secondarySig ? ` nối mạch ${secondarySig}` : ''} để mỗi bước chuyển của ${genderCue} đều có điểm tựa vững.`,
        `Trong ${ageInfo.phraseVi}, chuyển hóa sắc thái ${primarySig} thành nếp sống kỷ luật, tách bạch giữa mục tiêu dài hạn và nhiễu động nhất thời.`,
        `Gìn giữ bản sắc cốt lõi quanh ${primarySig}${secondarySig ? ` song hành ${secondarySig}` : ''}, lấy sự chín chắn nội tâm làm thước đo cầm lái.`,
      ];
      const poolB: readonly string[] = [
        isBacPhai && lnCung
          ? `Bám sát Lai Nhân Cung tại ${lnCung.primaryPalaceName} (${lnCung.primaryBranchVi}) để chủ động điều tiết các mốc chuyển pha của Tứ Hóa.`
          : dmVi
            ? `Phối hợp bản lĩnh ${primarySig} cùng nhịp cân bằng của Nhật chủ ${dmVi}${dhName ? ` dưới nền ${dhTerm} cung ${dhName}` : ''} để giữ thế vững trong năm ${targetYear}.`
            : `Định kỳ soi lại lựa chọn thực tế trước sở trường của ${primarySig} để giữ vững bản sắc riêng mà không cực đoan.`,
        sihuaHit
          ? `Biến điểm nhấn ${sihuaHit} thành động lực tự rèn kỷ luật nội tâm, giữ khoảng tĩnh cần thiết trước mọi quyết định bước ngoặt.`
          : `Chiêm nghiệm kỹ từng bài học sau mỗi chặng vận để cách cầm lái của ${genderCue} ngày càng điềm tĩnh và chín chắn.`,
      ];
      return [poolA[slotA]!, poolB[0]!, poolB[1]!];
    }
  }
}

function buildBacPhaiGuidanceBullets(params: {
  readonly chapterId: ReadingChapterId;
  readonly chapterPalaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly bacPhaiContext: BacPhaiContextInput | undefined;
  readonly timing: ReadingTimingContextInput | undefined;
  readonly chartMeta: ReadingChartMetaInput;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly targetYear: number;
}): readonly string[] {
  const { chapterId, chapterPalaces, allPalaces, bacPhaiContext, timing, chartMeta, palaceAgeByBranch, targetYear } = params;
  const primary = chapterPalaces[0];
  const primaryName = primary?.palaceName ?? 'bản cung';
  const primaryBranch = primary?.branchVi ?? '';
  const primaryTag = primaryBranch ? `${primaryName} (${primaryBranch})` : primaryName;
  const ln = bacPhaiContext?.laiNhanCung;
  const isNoi = ln ? ln.palaceGroup === 'LUC_NOI_CUNG' : true;
  const lnLabel = ln
    ? `Lai Nhân Cung tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}, ${isNoi ? 'Lục Nội Cung' : 'Lục Ngoại Cung'})`
    : 'Lai Nhân Cung trên trục Thể – Dụng';

  const flights = bacPhaiContext?.outboundFlights ?? [];
  const selfTransforms = bacPhaiContext?.selfTransforms ?? [];
  const focusBranches = new Set(chapterPalaces.map((p) => p.branchIndex));
  const chapterFlights = flights.filter((f) => focusBranches.has(f.fromBranchIndex));
  const locFlight = chapterFlights.find((f) => f.transform === 'Hóa Lộc');
  const kyFlight = chapterFlights.find((f) => f.transform === 'Hóa Kỵ');
  const chapterSelf = selfTransforms.find((st) => focusBranches.has(st.branchIndex));
  const selfPhraseBase = chapterSelf
    ? formatNamedSelfTransformPhrase(chapterSelf, flights, allPalaces)
    : undefined;
  const selfOppSource =
    chapterSelf && chapterSelf.kind === 'huong_tam'
      ? (() => {
          const oppIdx = getXungChieuIndex(chapterSelf.branchIndex);
          const opp = allPalaces.find((p) => p.branchIndex === oppIdx);
          if (!opp) return undefined;
          const oppStem = palaceAgeByBranch?.[oppIdx]?.stemVi;
          return `từ đối cung ${opp.palaceName} (${oppStem ? `${oppStem} ` : ''}${opp.branchVi}) phi sang`;
        })()
      : undefined;
  const selfPhrase = selfPhraseBase;
  const selfSourceTail = selfOppSource ? ` — ${selfOppSource}` : '';

  const dhName = timing?.daiHanPalaceName;
  const dhBranch = timing?.daiHanBranchVi;
  const dhStem = timing?.daiHanStemVi;
  const lnName = timing?.luuNienPalaceName;
  const lnBranch = timing?.luuNienBranchVi;

  switch (chapterId) {
    case 'ban-than': {
      const b1 = ln
        ? isNoi
          ? ln.noiCungFlightCount >= 3 && ln.ngoaiCungFlightCount === 0
            ? `Cầm lái trực tiếp từ ${lnLabel}: chốt quyền kiểm soát các đầu mối then chốt và đầu tư thẳng vào tay nghề cùng tài sản thực trong phạm vi Lục Nội tự thân định đoạt.`
            : `Cầm lái trực tiếp từ ${lnLabel}: giữ quyền quyết định cốt lõi trong tay tự thân và tập trung nguồn lực vào các cung thuộc Lục Nội.`
          : `Khai thác thế Dụng của ${lnLabel}: chọn lọc đối tác, cộng sự và môi trường xã hội tin cậy để mở dòng trợ lực cho trục bản mệnh.`
        : `Định vị rõ trục Thể – Dụng của cung ${primaryTag} qua chiều Phi Tứ Hóa để giữ chủ động khi định hướng dài hạn.`;
      const b2 = selfPhrase
        ? `Quản trị điểm chuyển pha ${selfPhrase} tại ${chapterSelf!.palaceName}${selfSourceTail}: mỗi khi Tứ Hóa lưu động kích hoạt trục này, giữ khoảng dừng rà soát thay vì phản ứng vội.`
        : locFlight && !locFlight.isSelfTransform
          ? `Nuôi dưỡng mạch ${locFlight.fromPalaceName} phi ${locFlight.starName} Hóa Lộc nhập ${locFlight.targetPalaceName} (${locFlight.targetBranchVi}) để biến thiện duyên thành nội lực bền vững.`
          : `Theo dõi sát dòng Phi Cung từ Mệnh sang các cung Lục Nội để bảo toàn sinh lực và tránh tản mát mục tiêu.`;
      const b3 = kyFlight && !kyFlight.isSelfTransform
        ? `Đặt biên kỷ luật trên trục ${kyFlight.fromPalaceName} phi ${kyFlight.starName} Hóa Kỵ nhập ${kyFlight.targetPalaceName} (${kyFlight.targetBranchVi}) để hóa giải chấp niệm và giảm xung lực sang cung đối chiếu.`
        : `Đối chiếu định kỳ 4 điểm rơi Tứ Hóa Sinh Niên phát từ Lai Nhân Cung mỗi khi chuyển Đại Vận để giữ quỹ đạo nhất quán.`;
      return [b1, b2, b3];
    }
    case 'nghe': {
      const menhToQuan = flights.find(
        (f) => f.fromPalaceName === 'Mệnh' && f.targetPalaceName === 'Quan Lộc' && !f.isSelfTransform,
      );
      const b1 = menhToQuan
        ? `Phát huy mạch Mệnh phi ${menhToQuan.starName} ${menhToQuan.transform} nhập Quan Lộc (${primaryBranch}): dựng uy tín bằng học thuật chuẩn mực và năng lực chuyên môn sâu.`
        : locFlight && !locFlight.isSelfTransform
          ? `Dẫn dòng ${locFlight.fromPalaceName} phi ${locFlight.starName} Hóa Lộc nhập ${locFlight.targetPalaceName} (${locFlight.targetBranchVi}) vào việc mở rộng nền tảng nghề nghiệp thực chất.`
          : `Lấy trục Phi Tứ Hóa xuất từ Quan Lộc (${primaryBranch}) làm thước đo định vị chuyên môn thay vì chạy theo thành tích ngắn hạn.`;
      const b2 = selfPhrase
        ? `Đặt khung kỷ luật chốt việc rành mạch trước ${selfPhrase} tại Quan Lộc (${primaryBranch})${selfSourceTail} để dòng năng lượng tự hóa không làm gián đoạn hoặc xoay chiều dự định giữa chừng.`
        : kyFlight && !kyFlight.isSelfTransform
          ? `Khóa rủi ro trên tuyến Quan Lộc phi ${kyFlight.starName} Hóa Kỵ nhập ${kyFlight.targetPalaceName}: rà kỹ cam kết và tránh ôm đồm quá tải.`
          : `Soi kỹ các điểm Tự Hóa trên trục Quan – Phu để chủ động sắp xếp nhịp chuyển đổi vai trò có tính toán.`;
      const b3 = `Đặt lộ trình công việc năm ${targetYear} theo thế ${isNoi ? 'tự chủ Lục Nội' : 'liên kết Lục Ngoại'}${dhName ? `, đồng bộ với Đại Vận cung ${dhName}${dhBranch ? ` (${dhBranch})` : ''}` : ''}.`;
      return [b1, b2, b3];
    }
    case 'tai-dien': {
      const dienPalace = chapterPalaces.find((p) => p.palaceName === 'Điền Trạch');
      const dienFlights = dienPalace
        ? flights.filter((f) => f.fromBranchIndex === dienPalace.branchIndex)
        : [];
      const dienLoc = dienFlights.find((f) => f.transform === 'Hóa Lộc');
      const menhKyToTai = flights.find(
        (f) => f.fromPalaceName === 'Mệnh' && f.targetPalaceName === 'Tài Bạch' && f.transform === 'Hóa Kỵ',
      );
      const b1 =
        ln && (ln.primaryPalaceName === 'Tài Bạch' || ln.primaryPalaceName === 'Điền Trạch')
          ? `Trục Tài – Điền trực tiếp giữ vai trò ${lnLabel}: tập trung quản trị dòng tiền theo nguyên tắc thu tàng minh bạch và giữ quyền chủ động nguồn vốn.`
          : `Lấy chiều Phi Tứ Hóa giữa Tài Bạch và cung Khố Điền Trạch${dienPalace ? ` (${dienPalace.branchVi})` : ''} làm chuẩn kiểm soát dòng tiền vào – ra.`;
      const b2 = selfPhrase
        ? `Chủ động đặt hạn mức an toàn trước ${selfPhrase} tại ${chapterSelf!.palaceName}${selfSourceTail} để dòng tiền thu về không bị rò rỉ hoặc biến động đột ngột khi gặp cung đối chiếu kích hoạt.`
        : menhKyToTai
          ? `Mạch Mệnh phi ${menhKyToTai.starName} Hóa Kỵ nhập Tài Bạch (Lục Nội thu tàng): tận dụng tính chặt chẽ để tích lũy nhưng tránh để tâm lý lo âu làm căng thẳng cung đối chiếu Phúc Đức.`
          : `Giữ rành mạch dòng tiền vận hành với lớp tích sản cố định tại Điền Trạch để tăng độ bền nhập kho.`;
      const b3 = dienLoc && !dienLoc.isSelfTransform
        ? `Tận dụng mạch Điền Trạch phi ${dienLoc.starName} Hóa Lộc nhập ${dienLoc.targetPalaceName} (${dienLoc.targetBranchVi}) song hành kỷ luật giữ vốn trong năm ${targetYear}.`
        : `Đối chiếu kỹ điểm rơi Hóa Kỵ của Đại Vận và Lưu Niên ${targetYear} trên trục Tài – Điền trước mọi cam kết đầu tư hoặc mua sửa tài sản lớn.`;
      return [b1, b2, b3];
    }
    case 'tinh-cam': {
      const quanKyToPhu = flights.find(
        (f) =>
          f.fromPalaceName === 'Quan Lộc' &&
          f.transform === 'Hóa Kỵ' &&
          (f.targetPalaceName === 'Phu Thê' || f.oppositePalaceName === 'Phu Thê' || f.isSelfTransform),
      );
      const companionLabel =
        typeof timing?.nominalAge === 'number' && timing.nominalAge < 23
          ? 'người đồng hành'
          : 'bạn đời';
      const b1 = locFlight && !locFlight.isSelfTransform
        ? `Bồi đắp mạch Phu Thê phi ${locFlight.starName} Hóa Lộc nhập ${locFlight.targetPalaceName} (${locFlight.targetBranchVi}): hồi đáp thiện ý của ${companionLabel} bằng sự quan tâm thiết thực và cam kết rành mạch.`
        : `Giữ rõ chiều Phi Tứ Hóa từ cung Phu Thê (${primaryBranch}) sang các cung Lục Nội để nuôi dưỡng sự gắn bó bằng hành động cụ thể.`;
      const b2 = selfPhrase
        ? `Ý thức rõ nhịp biến chuyển từ ${selfPhrase} tại Phu Thê (${primaryBranch})${selfSourceTail}: duy trì đối thoại đều đặn và tránh quyết định nóng trong những giai đoạn nhạy cảm.`
        : `Giữ sự ổn định trước các điểm Tự Hóa trên trục Phu – Quan bằng thỏa thuận tôn trọng ranh giới và lịch sinh hoạt chung minh bạch.`;
      const b3 = quanKyToPhu
        ? `Hóa giải áp lực từ tuyến Quan Lộc (${quanKyToPhu.starName} ${quanKyToPhu.isSelfTransform ? 'Ly Tâm Tự Hóa Kỵ' : 'Hóa Kỵ'} xung chiếu Phu Thê): giữ rành mạch công việc bận rộn khỏi không gian gia đạo và giữ lời ăn tiếng nói ôn hòa.`
        : `Đối chiếu điểm rơi Phi Tứ Hóa Đại Vận${dhName ? ` (${dhName})` : ''} trên trục Phu Thê để chủ động giữ hòa khí dài lâu.`;
      return [b1, b2, b3];
    }
    case 'tat-ach': {
      const season = chartMeta.lunarSeasonVi ?? 'sinh';
      const star = primary && !primary.voChinhDieu && primary.majorStars[0] ? primary.majorStars[0].name : 'bản cung';
      return [
        `Điều hòa nhịp Thể – Dụng theo thế ${isNoi ? 'Lục Nội tự chủ' : 'Lục Ngoại tương tác'}: giữ lịch làm việc vừa sức ${isNoi ? 'để tự thân không tự tạo quá tải' : 'và lọc bớt áp lực ngoại giao tiêu hao'} quanh trục ${star} (${primaryBranch || 'Tật Ách'}).`,
        `Nương tiết khí mùa ${season} để xếp quãng giãn nhịp rõ ràng trong ngày, cân bằng động – tĩnh theo tinh thần tham khảo văn hóa Bắc Phái Phi Tinh.`,
        `Giữ nếp ngủ nghỉ điều độ, lắng nghe độ bền năng lượng của bản thân qua từng nhịp vận và điều chỉnh cường độ sinh hoạt từ sớm.`,
      ];
    }
    case 'theo-nam':
    default: {
      const dhLoc = timing?.daiHanSihua?.find((t) => t.transformVi === 'Hóa Lộc' && t.palaceName !== 'Tật Ách');
      const dhKy = timing?.daiHanSihua?.find((t) => t.transformVi === 'Hóa Kỵ' && t.palaceName !== 'Tật Ách');
      const lnLoc = timing?.luuNienSihua?.find((t) => t.transformVi === 'Hóa Lộc' && t.palaceName !== 'Tật Ách');
      const lnKhoa = timing?.luuNienSihua?.find((t) => t.transformVi === 'Hóa Khoa' && t.palaceName !== 'Tật Ách');
      const b1 = dhLoc && lnLoc
        ? `Nương trục Đại Vận${dhStem ? ` can ${dhStem}` : ''} phi ${dhLoc.starName} Hóa Lộc nhập ${dhLoc.palaceName} phối Lưu Niên ${targetYear} phi ${lnLoc.starName} Hóa Lộc nhập ${lnLoc.palaceName} để dồn lực vào mảng mở cơ hội rõ nhất.`
        : `Bám sát trục Đại Vận tại ${dhName ?? primaryTag} phối Lưu Niên tại ${lnName ? `${lnName}${lnBranch ? ` (${lnBranch})` : ''}` : `năm ${targetYear}`}, lấy chiều Phi Tứ Hóa làm kim chỉ nam tiến thoái.`;
      const b2 = dhKy
        ? `Khóa biên an toàn tại điểm rơi Đại Vận phi ${dhKy.starName} Hóa Kỵ nhập ${dhKy.palaceName}: rà kỹ cam kết dài hạn và chừa quỹ đệm trước mọi biến động năm ${targetYear}.`
        : `Kiểm soát chặt các cung chịu Hóa Kỵ Lưu Niên ${targetYear} để không để áp lực ngắn hạn làm lệch kế hoạch đại vận.`;
      const b3 = lnKhoa
        ? `Tận dụng lực hòa giải của Lưu Niên ${targetYear} phi ${lnKhoa.starName} Hóa Khoa nhập ${lnKhoa.palaceName}, đồng thời đối chiếu song song trục Thể – Dụng toàn bàn.`
        : `Đối chiếu đều đặn theo từng chặng vận năm ${targetYear} giữa điểm Phi Tứ Hóa Đại Vận và khí vận Bát Tự để giữ thế chủ động cả năm.`;
      return [b1, b2, b3];
    }
  }
}

function isTamPhuongTuChinh(branchA: number | undefined, branchB: number | undefined): boolean {
  if (branchA === undefined || branchB === undefined) return false;
  const diff = (((branchA - branchB) % 12) + 12) % 12;
  return diff === 0 || diff === 4 || diff === 6 || diff === 8;
}

function buildDedicatedTheoNamPracticalImplicationVi(params: {
  readonly silo: ReadingSiloId;
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly timing: ReadingTimingContextInput | undefined;
  readonly baziBlock: ChapterBaziBlockV2 | undefined;
  readonly bacPhaiContext: BacPhaiContextInput | undefined;
  readonly targetYear: number;
}): string {
  const { silo, allPalaces, timing, baziBlock, bacPhaiContext, targetYear } = params;
  const dhName = timing?.daiHanPalaceName ?? 'Đại vận hiện hành';
  const dhBranch = timing?.daiHanBranchVi;
  const dhStem = timing?.daiHanStemVi;
  const lnName = timing?.luuNienPalaceName;
  const lnBranch = timing?.luuNienBranchVi;
  const dhLoc = timing?.daiHanSihua?.find((t) => t.transformVi === 'Hóa Lộc' && t.palaceName !== 'Tật Ách');
  const dhKy = timing?.daiHanSihua?.find((t) => t.transformVi === 'Hóa Kỵ' && t.palaceName !== 'Tật Ách');
  const bmKy = timing?.banMenhSihua?.find((t) => t.transformVi === 'Hóa Kỵ' && t.palaceName !== 'Tật Ách');
  const lnLoc = timing?.luuNienSihua?.find((t) => t.transformVi === 'Hóa Lộc' && t.palaceName !== 'Tật Ách');
  const lnKy = timing?.luuNienSihua?.find((t) => t.transformVi === 'Hóa Kỵ' && t.palaceName !== 'Tật Ách');
  const lnKhoa = timing?.luuNienSihua?.find((t) => t.transformVi === 'Hóa Khoa' && t.palaceName !== 'Tật Ách');
  const resolveSihuaPalace = (t?: ReadingSihuaTransformInput) =>
    t ? allPalaces.find((p) => (t.branchIndex !== undefined ? p.branchIndex === t.branchIndex : p.palaceName === t.palaceName)) : undefined;
  const resolveSihuaBranch = (t?: ReadingSihuaTransformInput) =>
    t?.branchIndex ?? resolveSihuaPalace(t)?.branchIndex;
  const resolveSihuaBranchVi = (t?: ReadingSihuaTransformInput) =>
    t?.branchVi ?? resolveSihuaPalace(t)?.branchVi;
  const baziTension =
    silo === 'bac-phai-phi-tinh'
      ? baziBlock?.verdict === 'khac_huong'
        ? `song hành Lưu Niên Bát Tự ${targetYear} đi ngược chiều nên ưu tiên giữ biên phòng vệ rõ ràng, chia từng nhịp xử lý gọn trước khi mở rộng bước mới`
        : baziBlock?.verdict === 'cung_huong'
          ? `kết hợp đà thuận từ Lưu Niên Bát Tự ${targetYear} để chốt dứt điểm những hạng mục sinh lực cốt lõi`
          : `đồng thời đối chiếu sát nhịp khí vận Bát Tự ${targetYear} để căn thời điểm xuất – thu lực hợp lý`
      : silo === 'toan-thu'
        ? baziBlock?.verdict === 'khac_huong'
          ? `trước tín hiệu ngược chiều từ Lưu Niên Bát Tự ${targetYear}, phép Toàn Thư nhắc lấy thủ làm công, chia mục tiêu thành từng bước chắc và chừa lớp đệm an toàn`
          : baziBlock?.verdict === 'cung_huong'
            ? `nhờ Lưu Niên Bát Tự ${targetYear} đồng thanh tương ứng nên thuận kết tụ thành quả theo lộ trình đã định`
            : `đồng thời soi thêm khí vận Bát Tự ${targetYear} để giữ nhịp tiến thoái vừa tầm`
        : baziBlock?.verdict === 'khac_huong'
          ? `do Bát Tự năm ${targetYear} mang tín hiệu khác chiều nên cần chia kế hoạch thành chặng ngắn và giữ quỹ đệm vững`
          : baziBlock?.verdict === 'cung_huong'
            ? `nhờ Bát Tự năm ${targetYear} cùng hướng nâng đỡ nên thuận chốt gọn ưu tiên cốt lõi theo đúng nhịp vận`
            : `đồng thời đối chiếu sát nhịp Lưu Niên Bát Tự ${targetYear} để phân bổ lực hợp thời`;

  if (silo === 'bac-phai-phi-tinh') {
    const lnCung = bacPhaiContext?.laiNhanCung;
    const phiLocPart = dhLoc && lnLoc
      ? `mạch Đại Vận${dhStem ? ` can ${dhStem}` : ''} phi ${dhLoc.starName} Hóa Lộc (${dhLoc.palaceName}) phối Lưu Niên ${targetYear} phi ${lnLoc.starName} Hóa Lộc (${lnLoc.palaceName})`
      : `trục Đại Vận ${dhName}${dhBranch ? ` (${dhBranch})` : ''} phối Lưu Niên ${lnName ? `${lnName}${lnBranch ? ` (${lnBranch})` : ''}` : targetYear}`;
    const kyGuard = dhKy
      ? `, đồng thời khóa biên an toàn trước ${dhKy.starName} Hóa Kỵ Đại Vận tại ${dhKy.palaceName}`
      : '';
    const lncAnchor = lnCung ? ` trên nền Lai Nhân Cung (${lnCung.primaryPalaceName})` : '';
    return `Trong năm ${targetYear}, bám sát ${phiLocPart}${lncAnchor}${kyGuard}; ${baziTension}.`;
  }

  if (silo === 'toan-thu') {
    const dhPart = `Đại Hạn tại ${dhName}${dhBranch ? ` (${dhStem ? `${dhStem} ` : ''}${dhBranch})` : dhStem ? ` (can ${dhStem})` : ''}`;
    const lnPart = lnName ? `Lưu Niên tại ${lnName}${lnBranch ? ` (${lnBranch})` : ''}` : `Lưu Niên ${targetYear}`;
    const khoaBranch = resolveSihuaBranch(lnKhoa);
    const khoaBranchVi = resolveSihuaBranchVi(lnKhoa);
    const mitigatedKy =
      lnKhoa && khoaBranch !== undefined
        ? [dhKy, bmKy, lnKy].find(
            (ky) => Boolean(ky) && isTamPhuongTuChinh(khoaBranch, resolveSihuaBranch(ky)),
          )
        : undefined;
    const dhKyBranchVi = resolveSihuaBranchVi(dhKy);
    const kyNote =
      dhKy && mitigatedKy !== dhKy
        ? `, riêng cần phòng bị ${dhKy.starName} Hóa Kỵ tại ${dhKy.palaceName}${dhKyBranchVi ? ` (${dhKyBranchVi})` : ''}`
        : dhLoc && dhKy && !mitigatedKy
          ? `, tận dụng lực nâng ${dhLoc.starName} Hóa Lộc (${dhLoc.palaceName}) song song phòng bị ${dhKy.starName} Hóa Kỵ (${dhKy.palaceName})`
          : '';
    const baseSentence = `Đặt trọng tâm năm ${targetYear} theo nhịp Toàn Thư trên trục ${dhPart} phối cùng ${lnPart}${kyNote}; ${baziTension}.`;
    if (lnKhoa && mitigatedKy) {
      const mitBranchVi = resolveSihuaBranchVi(mitigatedKy);
      const khoaSentence = `Đồng thời, ${lnKhoa.starName} Hóa Khoa tại ${lnKhoa.palaceName}${khoaBranchVi ? ` (${khoaBranchVi})` : ''} mượn lực hòa giải để tiết chế ${mitigatedKy.starName} Hóa Kỵ tại ${mitigatedKy.palaceName}${mitBranchVi ? ` (${mitBranchVi})` : ''}.`;
      return `${baseSentence} ${khoaSentence}`;
    }
    return baseSentence;
  }

  return `Lấy khung Đại vận tại ${dhName}${dhBranch ? ` (${dhBranch})` : ''} kết nối Lưu niên ${lnName ? `cung ${lnName}${lnBranch ? ` (${lnBranch})` : ''}` : `năm ${targetYear}`} làm trục hành động chính; ${baziTension}.`;
}

function buildBacPhaiTatAchPracticalImplicationVi(params: {
  readonly tatAchPalace: TopicPalaceInput | undefined;
  readonly bacPhaiContext: BacPhaiContextInput | undefined;
  readonly chartMeta: ReadingChartMetaInput;
}): string {
  const { tatAchPalace, bacPhaiContext, chartMeta } = params;
  const season = chartMeta.lunarSeasonVi ?? 'sinh';
  const branch = tatAchPalace?.branchVi ?? 'Tật Ách';
  const ln = bacPhaiContext?.laiNhanCung;
  const theDungCue = ln
    ? ln.palaceGroup === 'LUC_NOI_CUNG'
      ? `trục Thể – Dụng lấy Lục Nội Cung (${ln.primaryPalaceName}) làm gốc nhắc tự thân chủ động đặt điểm dừng thay vì gồng sức kéo dài`
      : `trục Thể – Dụng hướng Lục Ngoại (${ln.primaryPalaceName}) nhắc tiết giảm lịch xã giao quá dày để bảo toàn sinh lực`
    : `trục Thể – Dụng Bắc Phái tại cung Tật Ách (${branch}) nhắc giữ nhịp động – tĩnh điều độ`;
  return `Theo góc nhìn văn hóa Bắc Phái Phi Tinh, ${theDungCue}, kết hợp phân bổ giờ nghỉ hài hòa tiết khí mùa ${season} để bảo toàn tinh thần sáng suốt suốt chặng vận.`;
}

// ---------------------------------------------------------------------------
// DQ2 Scope Tagger Audit: never tag tam hợp / hội chiếu combos as (tọa thủ, <Palace>)
// ---------------------------------------------------------------------------

const COMBO_SHORT_STAR_MAP: Readonly<Record<string, string>> = {
  'Hình': 'Thiên Hình',
  'Riêu': 'Thiên Riêu',
  'Y': 'Thiên Y',
  'Lộc': 'Lộc Tồn',
  'Mã': 'Thiên Mã',
  'Khốc': 'Thiên Khốc',
  'Hư': 'Thiên Hư',
  'Không': 'Địa Không',
  'Kiếp': 'Địa Kiếp',
  'Kình': 'Kình Dương',
  'Đà': 'Đà La',
  'Hỏa': 'Hỏa Tinh',
  'Linh': 'Linh Tinh',
  'Xương': 'Văn Xương',
  'Khúc': 'Văn Khúc',
  'Tả': 'Tả Phụ',
  'Hữu': 'Hữu Bật',
  'Khôi': 'Thiên Khôi',
  'Việt': 'Thiên Việt',
  'Hồng': 'Hồng Loan',
  'Đào': 'Đào Hoa',
  'Hỷ': 'Thiên Hỷ',
  'Cô': 'Cô Thần',
  'Quả': 'Quả Tú',
  'Long': 'Long Trì',
  'Phượng': 'Phượng Các',
  'Quang': 'Ân Quang',
  'Quý': 'Thiên Quý',
};

function expandComboStarToken(tok: string): string {
  const clean = tok.trim();
  return COMBO_SHORT_STAR_MAP[clean] ?? clean;
}

function fixDq2BulletScopeTag(
  bullet: string,
  allPalaces: readonly TopicPalaceInput[],
): string {
  const match = /^(.+?)\s*\(tọa thủ,\s*([^)]+)\):([\s\S]*)$/.exec(bullet);
  if (!match) return bullet;
  const label = match[1]!.trim();
  const palaceName = match[2]!.trim();
  let body = match[3]!.trim();

  // Structural/non-star Mệnh/palace rules (e.g. Âm Dương thuận–nghịch, Ngũ hành Mệnh–Chính diệu, Tứ thế cung Mệnh)
  // are palace-level attributes, not star placements -> label cleanly as "(cung <Palace>)" rather than "(tọa thủ, <Palace>)"
  if (/^(?:Âm Dương|Ngũ hành|Tứ thế|Mệnh\s*[–-]\s*Cục|Bản cung)/i.test(label)) {
    return `${label} (cung ${palaceName}): ${body}`;
  }

  const targetPalace = allPalaces.find((p) => p.palaceName === palaceName);
  const bodySaysTamHop = /hội\s+tam\s+hợp|tam\s+hợp/i.test(body);
  const bodySaysHoiChieu = /hội\s+chiếu|xung\s+chiếu|đối\s+cung/i.test(body);

  // Check if label represents a multi-star combo where not all stars are seated in targetPalace
  const parts = label.split(/\s*[–—-]\s*/).map((s) => s.trim()).filter(Boolean);
  let computedScope: 'tọa thủ' | 'tam hợp' | 'hội chiếu' = 'tọa thủ';
  const seatedNames: string[] = [];
  const externalNotes: string[] = [];

  if (targetPalace && parts.length >= 2) {
    const candidateStars = parts.map(expandComboStarToken);
    // Only apply star-resident check if at least 2 parts actually map to known stars present somewhere on the chart
    const residentMap = candidateStars.map((starName) => {
      if (hasPalaceResident(targetPalace, starName)) {
        return { starName, where: 'self' as const, fromPalace: targetPalace.palaceName };
      }
      const tamIndices = new Set(getTamHopIndices(targetPalace.branchIndex));
      const oppIdx = getXungChieuIndex(targetPalace.branchIndex);
      const inTam = allPalaces.find(
        (p) => tamIndices.has(p.branchIndex) && hasPalaceResident(p, starName),
      );
      if (inTam) {
        return { starName, where: 'tam_hop' as const, fromPalace: inTam.palaceName };
      }
      const inOpp = allPalaces.find(
        (p) => p.branchIndex === oppIdx && hasPalaceResident(p, starName),
      );
      if (inOpp) {
        return { starName, where: 'xung_chieu' as const, fromPalace: inOpp.palaceName };
      }
      return { starName, where: 'unknown' as const, fromPalace: '' };
    });

    const knownCount = residentMap.filter((r) => r.where !== 'unknown').length;
    if (knownCount >= 2) {
      const hasTam = residentMap.some((r) => r.where === 'tam_hop');
      const hasOpp = residentMap.some((r) => r.where === 'xung_chieu');
      if (hasTam) {
        computedScope = 'tam hợp';
      } else if (hasOpp) {
        computedScope = 'hội chiếu';
      }
      if (hasTam || hasOpp) {
        for (const r of residentMap) {
          if (r.where === 'self') seatedNames.push(r.starName);
          else if (r.where === 'tam_hop' || r.where === 'xung_chieu') {
            externalNotes.push(`${r.starName} từ ${r.fromPalace}`);
          }
        }
      }
    }
  }

  if (computedScope === 'tọa thủ') {
    if (bodySaysTamHop) computedScope = 'tam hợp';
    else if (bodySaysHoiChieu) computedScope = 'hội chiếu';
  }

  if (computedScope === 'tọa thủ') return bullet;

  // Distinguish seated vs converging stars cleanly in the body when available
  if (seatedNames.length > 0 && externalNotes.length > 0) {
    const distinctLead = `${seatedNames.join(' – ')} tọa thủ ${palaceName}, hội ${externalNotes.join(' và ')}`;
    if (/^Bộ\s+[^,.:]+hội\s+tam\s+hợp\s+tại\s+[^,.:]+/i.test(body)) {
      body = body.replace(
        /^Bộ\s+[^,.:]+hội\s+tam\s+hợp\s+tại\s+[^,.:]+/i,
        distinctLead,
      );
    } else if (!body.includes('tọa thủ')) {
      body = `${distinctLead}; ${body.charAt(0).toLowerCase()}${body.slice(1)}`;
    }
  }

  return `${label} (${computedScope}, ${palaceName}): ${body}`;
}

// ---------------------------------------------------------------------------
// Axis 4 BaZi Phù Ức & Lưu Niên Causal Precision Helper
// ---------------------------------------------------------------------------

const TAM_HOP_GROUPS: ReadonlyArray<{ readonly element: string; readonly branches: readonly string[] }> = [
  { element: 'Hỏa', branches: ['Dần', 'Ngọ', 'Tuất'] },
  { element: 'Thủy', branches: ['Thân', 'Tý', 'Thìn'] },
  { element: 'Mộc', branches: ['Hợi', 'Mão', 'Mùi'] },
  { element: 'Kim', branches: ['Tỵ', 'Dậu', 'Sửu'] },
];

interface ComputedLuuNienRelations {
  readonly clashes: string[];
  readonly selfHinhs: string[];
  readonly tuongHinhs: string[];
  readonly completedTamHinhs: string[];
  readonly partialTamHinhs: string[];
  readonly phas: string[];
  readonly hais: string[];
  readonly banHops: string[];
  readonly lucHops: string[];
}

function computeLuuNienBranchRelations(
  bazi: TopicBaziInput | undefined,
  yearBranchVi: string | undefined,
): ComputedLuuNienRelations {
  const out: ComputedLuuNienRelations = {
    clashes: [],
    selfHinhs: [],
    tuongHinhs: [],
    completedTamHinhs: [],
    partialTamHinhs: [],
    phas: [],
    hais: [],
    banHops: [],
    lucHops: [],
  };
  if (!bazi || !yearBranchVi) return out;
  const yi = branchIdx(yearBranchVi);
  if (yi < 0) return out;

  const pillars = bazi.pillars ?? [];
  const completedBranches = new Set<string>();
  for (const hit of detectCompletedTamHinh(
    pillars.map((p) => p.branchVi),
    yearBranchVi,
  )) {
    if (!hit.involvesExtra) continue;
    out.completedTamHinhs.push(`tam hình đủ bộ ${hit.branches.join('–')} (${hit.shortNameVi})`);
    for (const b of hit.branches) completedBranches.add(b);
  }

  for (const p of pillars) {
    const pi = branchIdx(p.branchVi);
    if (pi < 0) continue;
    const role = p.roleVi.toLowerCase();
    if (Math.abs(yi - pi) === 6) {
      out.clashes.push(`xung ${p.branchVi} ở trụ ${role}`);
    }
    if ((yearBranchVi === 'Tý' && p.branchVi === 'Mão') || (yearBranchVi === 'Mão' && p.branchVi === 'Tý')) {
      out.tuongHinhs.push(`tương hình ${yearBranchVi}–${p.branchVi} (Vô Lễ Chi Hình) với trụ ${role}`);
    }
    if (yi === pi && SELF_HINH.has(yi)) {
      out.selfHinhs.push(`${yearBranchVi}–${p.branchVi} tự hình với trụ ${role}`);
    }
    if (
      isPairPartialTamHinh(yearBranchVi, p.branchVi) &&
      !(completedBranches.has(yearBranchVi) && completedBranches.has(p.branchVi))
    ) {
      out.partialTamHinhs.push(`bán hình ${yearBranchVi}–${p.branchVi} với trụ ${role}`);
    }
    if (PHA_PAIRS.has(pairKey(yi, pi))) {
      out.phas.push(`lục phá ${p.branchVi} ở trụ ${role}`);
    }
    if (HAI_PAIRS.has(pairKey(yi, pi))) {
      out.hais.push(`lục hại ${p.branchVi} ở trụ ${role}`);
    }
    if (LUC_HOP.has(pairKey(yi, pi))) {
      out.lucHops.push(`lục hợp ${p.branchVi} ở trụ ${role}`);
    }
    for (const grp of TAM_HOP_GROUPS) {
      if (
        grp.branches.includes(yearBranchVi) &&
        grp.branches.includes(p.branchVi) &&
        yearBranchVi !== p.branchVi
      ) {
        // Bán hợp requires cardinal (Ngọ/Tý/Mão/Dậu) or both present
        if (
          yearBranchVi === grp.branches[1] ||
          p.branchVi === grp.branches[1]
        ) {
          out.banHops.push(`bán hợp ${grp.element} (${yearBranchVi}–${p.branchVi} với trụ ${role})`);
        }
      }
    }
  }
  return out;
}

function extractKyThanElements(text: string | undefined): Set<string> {
  const out = new Set<string>();
  if (!text) return out;
  const m = /Kỵ\s+Thần\s*:?\s*([^.;]+)/i.exec(text);
  if (!m) return out;
  for (const el of ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy']) {
    if (m[1]!.includes(el)) out.add(el);
  }
  return out;
}

function refineChapterBaziBlock(params: {
  readonly chapterId: ReadingChapterId;
  readonly baziBlock: ChapterBaziBlockV2 | undefined;
  readonly bazi: TopicBaziInput | undefined;
  readonly timing: ReadingTimingContextInput | undefined;
  readonly targetYear: number;
  readonly banThanBaziSummaryVi?: string | undefined;
  readonly chapterPalaces?: readonly TopicPalaceInput[] | undefined;
}): ChapterBaziBlockV2 | undefined {
  const { chapterId, baziBlock, bazi, timing, targetYear, banThanBaziSummaryVi, chapterPalaces } = params;
  if (!baziBlock) return undefined;

  let summaryVi = baziBlock.summaryVi;
  let comparisonSummaryVi = baziBlock.comparisonSummaryVi;
  let practicalShiftVi = baziBlock.practicalShiftVi;
  let mutated = false;

  // Ch3: Smooth Tử Vi Tài–Điền VCD+Tuần/Triệt stability in Bát Tự comparisonSummaryVi
  if (
    chapterId === 'tai-dien' &&
    comparisonSummaryVi &&
    /lưu ý hao tán hoặc biến động/i.test(comparisonSummaryVi)
  ) {
    const taiBach = chapterPalaces?.find((p) => p.palaceName === 'Tài Bạch');
    if (taiBach && (taiBach.voChinhDieu || taiBach.majorStars.length === 0) && (taiBach.tuanTrung || taiBach.trietLo)) {
      const ttMark =
        taiBach.tuanTrung && taiBach.trietLo
          ? 'Tuần Trung và Triệt Lộ'
          : taiBach.tuanTrung
            ? 'Tuần Trung'
            : 'Triệt Lộ';
      comparisonSummaryVi = comparisonSummaryVi.replace(
        /lưu ý hao tán hoặc biến động/gi,
        `ghi nhận thế Vô Chính Diệu có ${ttMark} án ngữ giúp giữ nhịp chậm chắc dù vẫn nhắc kỷ luật dòng tiền`,
      );
      mutated = true;
    }
  }

  // Ch1: Reconcile thông quan (Mộc bridges Thủy–Hỏa) with Hỏa as Kỵ Thần cleanly
  if (
    chapterId === 'ban-than' &&
    /thông quan/i.test(summaryVi) &&
    /Mộc/i.test(summaryVi) &&
    /Kỵ\s+Thần[^.;]*Hỏa/i.test(summaryVi) &&
    !/phản khắc/i.test(summaryVi)
  ) {
    summaryVi = summaryVi.replace(
      /chọn\s+Mộc\s+làm\s+Dụng\s+Thần\s+thông\s+quan\s+giữa\s+Thủy\s+và\s+Hỏa,\s*theo\s+chiều\s+Thủy\s+sinh\s+Mộc\s+để\s+điều\s+hòa\s+dòng\s+khí,\s*Hỷ\s+Thần\s+Thủy;\s*Kỵ\s+Thần:\s*Hỏa,\s*Kim\./i,
      'lấy Mộc làm Dụng Thần thông quan (theo chiều Thủy sinh Mộc) để hóa giải thế Thủy vượng gặp Hỏa tài tinh phản khắc khi thiếu Mộc dẫn truyền, Hỷ Thần Thủy; Kỵ Thần gồm Hỏa và Kim nên vẫn cần tiết chế khi hỏa khí quá vượng.',
    );
    mutated = true;
  }

  // Ch5 (tat-ach): weave active targetYear Bát Tự annual pillar interaction into strictly non-medical lifestyle cadence
  if (chapterId === 'tat-ach' && bazi && !summaryVi.includes(String(targetYear))) {
    const yearCanChi =
      timing?.yearCanChiVi ??
      (bazi.luuNien?.stemVi && bazi.luuNien?.branchVi
        ? `${bazi.luuNien.stemVi} ${bazi.luuNien.branchVi}`
        : undefined);
    const [lnStem, lnBranch] = yearCanChi ? yearCanChi.trim().split(/\s+/) : [undefined, undefined];
    if (lnStem && lnBranch) {
      const rels = computeLuuNienBranchRelations(bazi, lnBranch);
      const STEM_CLASH_PAIRS: Readonly<Record<string, string>> = {
        Giáp: 'Canh', Canh: 'Giáp',
        Ất: 'Tân', Tân: 'Ất',
        Bính: 'Nhâm', Nhâm: 'Bính',
        Đinh: 'Quý', Quý: 'Đinh',
      };
      const clashPartner = STEM_CLASH_PAIRS[lnStem];
      const stemClashPillars = clashPartner
        ? (bazi.pillars ?? []).filter((p) => p.stemVi === clashPartner)
        : [];
      const stemClashLabels = stemClashPillars.map(
        (p) => `${p.stemVi}–${lnStem} tương xung tại trụ ${p.roleVi.toLowerCase()}`,
      );
      const branchHitBits = [
        ...rels.completedTamHinhs,
        ...rels.selfHinhs,
        ...rels.clashes,
        ...rels.tuongHinhs,
        ...rels.phas,
        ...rels.hais,
        ...rels.lucHops,
        ...rels.banHops,
      ].slice(0, stemClashLabels.length > 0 ? 1 : 2);
      const lnStemEl = STEM_ELEMENT[lnStem];
      const lnBranchEl = BRANCH_ELEMENT[lnBranch];
      const elDesc =
        lnStemEl && lnBranchEl
          ? lnStemEl === lnBranchEl
            ? `thuần ${lnStemEl}`
            : `${lnStemEl}–${lnBranchEl}`
          : '';
      const allHits = [...branchHitBits, ...stemClashLabels.slice(0, 1)];
      const isHotPureFire = lnStemEl === 'Hỏa' && lnBranchEl === 'Hỏa';
      const thermalCue = isHotPureFire
        ? 'nhắc hạ nhiệt lịch sinh hoạt và chừa quãng nghỉ mát giữa ngày'
        : 'nhắc sắp xếp giờ làm – nghỉ vừa sức và tránh đa nhiệm cuối ngày';
      const hitsJoined =
        allHits.length === 2
          ? `${allHits[0]} và ${allHits[1]}`
          : allHits.join(', ');
      const annualLine =
        allHits.length > 0
          ? `Lưu niên ${targetYear} (${yearCanChi}${elDesc ? `, ${elDesc}` : ''}) tạo ${hitsJoined}, ${thermalCue}.`
          : `Lưu niên ${targetYear} (${yearCanChi}${elDesc ? `, ${elDesc}` : ''}) mở nhịp chuyển khí mới, ${thermalCue}.`;
      summaryVi = `${summaryVi.replace(/\s+$/, '')} ${annualLine}`;
      mutated = true;
    }
  }

  // Ch6: Exact Lưu Niên causal precision against Kỵ Thần + computed branch interactions
  if (chapterId === 'theo-nam' && bazi) {
    const yearCanChi =
      timing?.yearCanChiVi ??
      (bazi.luuNien?.stemVi && bazi.luuNien?.branchVi
        ? `${bazi.luuNien.stemVi} ${bazi.luuNien.branchVi}`
        : undefined);
    const [lnStem, lnBranch] = yearCanChi ? yearCanChi.trim().split(/\s+/) : [undefined, undefined];
    const rels = computeLuuNienBranchRelations(bazi, lnBranch);
    const kyThan = extractKyThanElements(banThanBaziSummaryVi ?? timing?.baziPhuUcDungThanVi);
    const lnStemEl = lnStem ? STEM_ELEMENT[lnStem] : undefined;
    const lnBranchEl = lnBranch ? BRANCH_ELEMENT[lnBranch] : undefined;
    const lnHitsKyThan =
      Boolean(lnStemEl && kyThan.has(lnStemEl)) || Boolean(lnBranchEl && kyThan.has(lnBranchEl));

    // 1. NEVER call Lưu Niên a "nhịp năm bình ổn" when Lưu Niên stem+branch activate Kỵ Thần!
    if (lnHitsKyThan && /nhịp năm bình ổn/i.test(summaryVi)) {
      const pureEl = lnStemEl && lnStemEl === lnBranchEl ? `thuần ${lnStemEl}` : `${lnStemEl ?? ''}${lnBranchEl ? `–${lnBranchEl}` : ''}`;
      const hitBits = [
        ...rels.completedTamHinhs,
        ...rels.banHops,
        ...rels.clashes,
        ...rels.tuongHinhs,
        ...rels.selfHinhs,
        ...rels.partialTamHinhs,
        ...rels.phas,
      ];
      const relClause = hitBits.length > 0 ? `, đồng thời chi ${lnBranch} tạo ${hitBits.join(', ')}` : '';
      const replacement = `Lưu niên ${targetYear} (${yearCanChi ?? `${lnStem ?? ''} ${lnBranch ?? ''}`.trim()}) mang khí ${pureEl} kích hoạt trực tiếp Kỵ Thần ${[...kyThan].join(' – ')}${relClause}; do đó nhịp năm chứa áp lực biến động và hao lực đáng lưu ý thay vì bình ổn, cần tiết chế hành động nóng vội và giữ trục Dụng – Hỷ Thần làm điểm tựa.`;
      summaryVi = summaryVi.replace(
        /Lưu niên \d{4}[^.]+nhịp năm bình ổn[^.]*\./i,
        replacement,
      );
      mutated = true;
    }

    // 2. Replace vague "nhưng chi Ngọ lại chạm xung hoặc kỵ khí" with exact computed branch relations!
    if (/chạm xung hoặc kỵ khí/i.test(summaryVi) && lnBranch) {
      const exactNegs = [
        ...rels.completedTamHinhs,
        ...rels.clashes,
        ...rels.tuongHinhs,
        ...rels.selfHinhs,
        ...rels.partialTamHinhs,
        ...rels.phas,
        ...rels.hais,
      ];
      if (exactNegs.length > 0) {
        summaryVi = summaryVi.replace(
          /nhưng chi [A-ZÀ-Ỹa-zà-ỹ]+ lại chạm xung hoặc kỵ khí/i,
          `nhưng chi ${lnBranch} lại ${exactNegs.join(', ')}`,
        );
        mutated = true;
      }
    }

    // 3. Upgrade generic "không tạo Thiên Khắc Địa Xung trực tiếp nên vận năm thiên về điều chỉnh linh hoạt"
    //    when exact tự hình / lục phá / tương hình / tam hình / Bính–Đinh Quan–Sát hỗn tạp exist!
    if (
      /không tạo Thiên Khắc Địa Xung trực tiếp nên vận năm thiên về điều chỉnh linh hoạt/i.test(summaryVi) &&
      lnBranch
    ) {
      const exactHits = [
        ...rels.completedTamHinhs,
        ...rels.tuongHinhs,
        ...rels.selfHinhs,
        ...rels.partialTamHinhs,
        ...rels.phas,
        ...rels.clashes,
        ...rels.hais,
      ];
      const hasBinhDinhMix =
        lnStem === 'Bính' &&
        bazi.dayMasterStemVi === 'Tân' &&
        bazi.pillars.some((p) => p.stemVi === 'Đinh');
      const mixClause = hasBinhDinhMix
        ? '; trên thiên can, Bính (Chính Quan) gặp Đinh (Thất Sát) tạo thế Quan – Sát hỗn tạp song song với tác dụng Điều Hậu sưởi ấm của Bính Hỏa'
        : '';
      if (exactHits.length > 0 || hasBinhDinhMix) {
        const hitText = exactHits.length > 0 ? `tạo ${exactHits.join(', ')}` : 'kéo theo tương tác can – chi đan xen';
        summaryVi = summaryVi.replace(
          /không tạo Thiên Khắc Địa Xung trực tiếp nên vận năm thiên về điều chỉnh linh hoạt/i,
          `tuy không Thiên Khắc Địa Xung nhưng chi ${lnBranch} ${hitText}${mixClause}, nên nhịp năm đòi hỏi điều tiết khéo léo và giữ kỷ luật rành mạch`,
        );
        mutated = true;
      }
    }

    // 4. Preserve Thân Nhược drain nuance on Đại Vận tam hợp Mộc Tài + Thực Thần (e.g. Chart 4 Quý Mùi) if truncated upstream
    if (
      bazi.strengthClass === 'THAN_NHUOC' &&
      /Quý Mùi/i.test(summaryVi) &&
      /Hợi[–-]Mão[–-]Mùi|tam hợp.*Mộc/i.test(summaryVi) &&
      !/(?:hao tiết|phân bổ sức|nương lực Ấn|Tỷ Kiếp)/i.test(summaryVi)
    ) {
      summaryVi = `${summaryVi.replace(/\s+$/, '')} Tuy vậy, trên nền Thân Nhược, thế Mộc Tài nặng kèm Thực Thần vẫn làm hao tiết sức thân — cần phân bổ sức vừa tầm và nương lực Ấn – Tỷ Kiếp (Thổ – Kim).`;
      mutated = true;
    }

    // 5. Reconcile Chart 3-style Đinh (Thất Sát) with Dụng Thần Hỏa via classical Quan–Sát hỗn tạp nuance
    const dungThanIsFire = /chọn\s+Hỏa\s+làm\s+Dụng\s+Thần|Hỏa\s+làm\s+Dụng\s+Thần/i.test(
      banThanBaziSummaryVi ?? timing?.baziPhuUcDungThanVi ?? '',
    );
    if (
      dungThanIsFire &&
      !kyThan.has('Hỏa') &&
      /Đinh\s*\(\s*Thất Sát\s*\)\s*thuộc\s+nhánh\s+kỵ\s+khí/i.test(summaryVi)
    ) {
      summaryVi = summaryVi.replace(
        /tàng can chính Đinh\s*\(\s*Thất Sát\s*\)\s*thuộc\s+nhánh\s+kỵ\s+khí/gi,
        'tàng can chính Đinh (Thất Sát) — dù Hỏa giữ vai trò thông quan (Dụng Thần), tàng can Đinh (Thất Sát) đi cùng thiên can Bính (Chính Quan) dễ tạo thế Quan – Sát hỗn tạp, khiến áp lực trách nhiệm và kỷ luật dâng cao đòi hỏi sự điềm tĩnh hóa giải',
      );
      mutated = true;
    }
  }

  if (!mutated) return baziBlock;
  return {
    ...baziBlock,
    summaryVi: sanitizeConsumerProse(summaryVi),
    ...(comparisonSummaryVi ? { comparisonSummaryVi: sanitizeConsumerProse(comparisonSummaryVi) } : {}),
    practicalShiftVi: sanitizeConsumerProse(practicalShiftVi),
  };
}

// ---------------------------------------------------------------------------
// Axis 5 Literary Voice, Structural Hygiene & Corporate PMO Purge
// ---------------------------------------------------------------------------

const BRANCH_GROUP_RE = '(?:Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)';
const PALACE_NAME_GROUP_RE =
  '(?:Mệnh|Phụ Mẫu|Phúc Đức|Điền Trạch|Quan Lộc|Nô Bộc|Giao Hữu|Thiên Di|Tật Ách|Tài Bạch|Tử Tức|Phu Thê|Huynh Đệ)';

const CORPORATE_PMO_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/đầu mối bàn giao/gi, 'phần việc chủ chốt'],
  [/kết quả bàn giao cụ thể/gi, 'thành quả thực chất'],
  [/nhịp bàn giao minh bạch/gi, 'nhịp phối hợp minh bạch'],
  [/tiêu chí nghiệm thu/gi, 'chuẩn mực hoàn thành'],
  [/mốc nghiệm thu đầu ra/gi, 'chuẩn mực thành quả'],
  [/đo tiến độ bằng sản phẩm thực tế/gi, 'lấy thành quả thực tế làm thước đo'],
  [/sản phẩm thực tế/gi, 'thành quả thực tế'],
  [/khóa trần giải ngân/gi, 'giữ ngưỡng phân bổ vốn chặt chẽ'],
  [/hạn mức giải ngân/gi, 'ngưỡng phân bổ vốn'],
  [/tỷ lệ tiết kiệm theo quý/gi, 'nhịp tích lũy định kỳ'],
  [/công việc theo dự án/gi, 'việc ngắn kỳ có hạn định'],
  [/kỷ luật quy trình/gi, 'phép tắc hành sự'],
  [/điều phối nhân sự/gi, 'điều hành nhân lực'],
  [/kiểm soát chất lượng/gi, 'thẩm định chuẩn mực'],
  [/dự án sáng tạo mới/gi, 'hướng lập nghiệp hay sáng tác mới'],
  [/\bKPIs?\b/gi, 'thước đo thành quả'],
  [/\bchecklists?\b/gi, 'danh mục rà soát'],
  [/\broadmaps?\b/gi, 'lộ trình dài hạn'],
];

function applyCorporatePmoReplacements(text: string): string {
  let out = text;
  for (const [re, rep] of CORPORATE_PMO_REPLACEMENTS) {
    out = out.replace(re, rep);
  }
  return out;
}

function deduplicateInlineStarTagGroup(groupInner: string): string {
  const rawItems = groupInner.split(/\s*,\s*/).map((s) => s.trim()).filter(Boolean);
  if (rawItems.length <= 1) return groupInner;

  // Strip redundant trailing "– Vô Chính Diệu" when an earlier item already names "Vô Chính Diệu"
  const hasVcdItem = rawItems.some((item) => /^Vô Chính Diệu/i.test(item));
  const cleanedItems = rawItems.map((item) =>
    hasVcdItem && /Thân cư .+?\s*[–-]\s*Vô Chính Diệu/i.test(item)
      ? item.replace(/\s*[–-]\s*Vô Chính Diệu$/i, '').trim()
      : item,
  );

  // Collect compound star pairs (e.g. "Lộc Tồn – Thiên Mã") so standalone duplicates ("Lộc Tồn", "Thiên Mã") are dropped
  const coveredByCompound = new Set<string>();
  for (const item of cleanedItems) {
    if (/[–—]/.test(item) && !/^Thân cư/i.test(item)) {
      for (const part of item.split(/\s*[–—]\s*/)) {
        const norm = part.trim().toLowerCase();
        if (norm) coveredByCompound.add(norm);
      }
    }
  }

  const seen = new Set<string>();
  const kept: string[] = [];
  for (const item of cleanedItems) {
    const norm = item.toLowerCase();
    if (seen.has(norm)) continue;
    if (!/[–—]/.test(item) && coveredByCompound.has(norm)) continue;
    seen.add(norm);
    kept.push(item);
  }
  return kept.join(', ');
}

function fixDoubleColonInSentence(sentence: string): string {
  // Count ONLY colons outside parentheses (depth === 0) so "(Hợi: ...)" is NEVER corrupted!
  const topLevelColonIndices: number[] = [];
  let depth = 0;
  for (let i = 0; i < sentence.length; i += 1) {
    const ch = sentence[i]!;
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ':' && depth === 0) topLevelColonIndices.push(i);
  }
  if (topLevelColonIndices.length < 2) return sentence;

  // Keep the first top-level colon (or convert lead-in "Label: Star: clause" cleanly) and turn subsequent top-level colons into " — "
  const firstIdx = topLevelColonIndices[0]!;
  const secondIdx = topLevelColonIndices[1]!;
  const beforeFirst = sentence.slice(0, firstIdx).trim();
  const between = sentence.slice(firstIdx + 1, secondIdx).trim();
  const afterSecond = sentence.slice(secondIdx + 1).trim();

  // If beforeFirst is a short discourse lead-in without parens (e.g. "Mạch tích lũy có cửa khởi sắc"), join with "khi ... gợi"
  let out: string;
  if (beforeFirst.length >= 6 && beforeFirst.length <= 65 && !/\([^)]+\)$/.test(beforeFirst) && between.length >= 3 && between.length <= 55) {
    out = `${beforeFirst} khi ${between} cho thấy ${afterSecond}`;
  } else {
    out = `${beforeFirst}: ${between} — ${afterSecond}`;
  }

  // If any additional top-level colons still remain after the first, replace them with " — "
  let seenFirst = false;
  let d = 0;
  let rebuilt = '';
  for (let i = 0; i < out.length; i += 1) {
    const ch = out[i]!;
    if (ch === '(') d += 1;
    else if (ch === ')') d = Math.max(0, d - 1);
    if (ch === ':' && d === 0) {
      if (!seenFirst) {
        seenFirst = true;
        rebuilt += ':';
      } else {
        rebuilt += ' —';
      }
    } else {
      rebuilt += ch;
    }
  }
  return rebuilt.replace(/\s+—\s+/g, ' — ').replace(/\s{2,}/g, ' ');
}

function polishEditorialVietnameseVi(
  text: string,
  ctx: {
    readonly chapterId: ReadingChapterId;
    readonly silo: ReadingSiloId;
    readonly allPalaces: readonly TopicPalaceInput[];
    readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
    readonly nominalAge?: number | undefined;
    readonly daiHanStartAge?: number | undefined;
    readonly daiHanEndAge?: number | undefined;
    readonly isBaziText?: boolean | undefined;
  },
): string {
  if (!text) return text;
  let out = normalizeBrightnessEnumsInText(text, ctx.silo)
    // Canonicalize star spelling "Tả Phù" -> "Tả Phụ" (Unicode boundary — \b is ASCII-only in JS!)
    .replace(/(?<![\p{L}\p{N}])Tả Phù(?![\p{L}\p{N}])/gu, 'Tả Phụ');

  // 0. School-strict Đại Hạn / Đại Vận terminology & zero calendar-year conflation (e.g. NEVER "Đại Vận 2026"!)
  if (!ctx.isBaziText) {
    const dhSpanLabel =
      ctx.daiHanStartAge !== undefined && ctx.daiHanEndAge !== undefined
        ? `giai đoạn ${ctx.daiHanStartAge}–${ctx.daiHanEndAge} tuổi Âm`
        : 'hiện hành';
    if (ctx.silo === 'toan-thu') {
      out = out
        .replace(/(?<![\p{L}\p{N}])Đại\s+[Vv]ận\s+Bát\s+Tự(?![\p{L}\p{N}])/gu, 'trụ vận Bát Tự')
        .replace(/(?<![\p{L}\p{N}])đại\s+vận\s+Bát\s+Tự(?![\p{L}\p{N}])/gu, 'trụ vận Bát Tự')
        .replace(/(?<![\p{L}\p{N}])Đại\s+(?:[Vv]ận|[Hh]ạn)\s+(?:năm\s+)?(\d{4})(?![\p{L}\p{N}])/gu, `Đại Hạn ${dhSpanLabel}`)
        .replace(/(?<![\p{L}\p{N}])Đại\s+[Vv]ận(?![\p{L}\p{N}])/gu, 'Đại Hạn')
        .replace(/(?<![\p{L}\p{N}])đại\s+vận(?![\p{L}\p{N}])/gu, 'đại hạn');
    } else if (ctx.silo === 'bac-phai-phi-tinh') {
      out = out
        .replace(/(?<![\p{L}\p{N}])Đại\s+(?:[Vv]ận|[Hh]ạn)\s+(?:năm\s+)?(\d{4})(?![\p{L}\p{N}])/gu, `Đại Vận ${dhSpanLabel}`)
        .replace(/(?<![\p{L}\p{N}])Đại\s+vận(?![\p{L}\p{N}])/gu, 'Đại Vận');
    } else {
      out = out.replace(/(?<![\p{L}\p{N}])Đại\s+[Vv]ận\s+(?:năm\s+)?(\d{4})(?![\p{L}\p{N}])/gu, `Đại Vận ${dhSpanLabel}`);
    }
  }

  // 0b. Clean inline paren notation: unify "(Sửu: Thái Dương, Bất đắc địa, Thái Âm – Miếu, Hóa Kỵ)" & trailing VCD clause inside parens
  out = out
    .replace(
      /\(([^()]*?)(Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân),\s*(Bất đắc địa|Miếu|Vượng|Đắc|Bình|Hãm),\s*(Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân)/g,
      '($1$2 – $3; $4',
    )
    .replace(
      /\(([^()]+);\s*(không tính như chính tinh cư trực tiếp)\)/gi,
      '($1), $2',
    );

  // 1. Fix duplicate "<Palace> (<Palace>)" -> "<Palace> (<Branch>)"
  const branchByPalace = new Map(ctx.allPalaces.map((p) => [p.palaceName, p.branchVi]));
  out = out.replace(
    new RegExp(`(${PALACE_NAME_GROUP_RE})\\s*\\(\\s*\\1\\s*\\)`, 'g'),
    (_m, pal: string) => {
      const br = branchByPalace.get(pal);
      return br ? `${pal} (${br})` : pal;
    },
  );

  // 1b. Eliminate ALL `tại/ở/nơi <Star> tại <Chi>` double-preposition slot splices
  //     and collapse intra-sentence `tại <Palace> ... tại <Palace>` / `Khung Tiểu hạn ... tại X — Tiểu hạn ... đóng tại X` echoes!
  out = out.replace(
    new RegExp(`\\b(tại|ở|nơi)\\s+([^.,;()\\n]{2,34}?)\\s+tại\\s+(${BRANCH_GROUP_RE})\\b`, 'gi'),
    (_m, prep: string, anchor: string, br: string) => {
      const cleanAnchor = anchor.trim();
      const lead = /^tại$/i.test(prep) ? 'nơi trục' : prep;
      return `${lead} ${cleanAnchor} (${br})`;
    },
  );
  out = out.replace(
    new RegExp(
      `Khung\\s+Tiểu\\s+hạn\\s+(\\d{4})\\s+tại\\s+(${PALACE_NAME_GROUP_RE})\\s*\\(\\s*(${BRANCH_GROUP_RE})\\s*\\)\\s*[—–-]\\s*Tiểu\\s+hạn\\s+năm\\s+\\1\\s+đóng\\s+tại\\s+\\2\\s*\\(\\s*\\3\\s*\\)`,
      'gi',
    ),
    'Khung Tiểu hạn $1 đóng tại $2 ($3)',
  );
  {
    const palaceSingleRe = new RegExp(`(?<![\\p{L}\\p{N}])tại\\s+(${PALACE_NAME_GROUP_RE})(?![\\p{L}\\p{N}])`, 'giu');
    const sents = splitSentencesVi(out);
    if (sents.length > 0) {
      out = sents
        .map((sent) => {
          const seenPalaces = new Set<string>();
          return sent.replace(palaceSingleRe, (full, pal: string) => {
            const norm = pal.toLowerCase();
            if (!seenPalaces.has(norm)) {
              seenPalaces.add(norm);
              return full;
            }
            return `nơi ${pal}`;
          });
        })
        .join(' ');
    }
  }

  // 1b-2. Smooth `tạo hiệu ứng ... tạo thế` echo & expand clipped Ch 6 highlight endings
  out = out
    .replace(/tạo\s+hiệu\s+ứng([^.\n]*?)tạo\s+thế/gi, 'tạo hiệu ứng$1hình thành thế')
    .replace(/kéo tâm điểm năm về dịch chuyển\./gi, 'kéo tâm điểm năm về nhịp dịch chuyển, đối ngoại và thích nghi với môi trường mới.')
    .replace(/kéo tâm điểm năm về sự phối hợp\./gi, 'kéo tâm điểm năm về sự phối hợp, chia sẻ việc chung với anh chị em và đồng đội.')
    .replace(/kéo tâm điểm năm về quan hệ cộng sự\./gi, 'kéo tâm điểm năm về quan hệ cộng sự, phối hợp nhóm và mạng lưới đối tác.')
    .replace(/kéo tâm điểm năm về gia đạo\./gi, 'kéo tâm điểm năm về chuyện gia đạo, sự đồng hành và nếp gắn bó chung.')
    .replace(/kéo tâm điểm năm về tích lũy\./gi, 'kéo tâm điểm năm về nhịp tích lũy, giữ vững dòng tiền và kỷ luật ngân sách.');

  // 1b-3. Defense-in-depth: eliminate single-star slash brightness leaks in consumer prose
  if (!ctx.isBaziText) {
    out = out
      .replace(/\b(Miếu|Vượng|Đắc|Bình|Hãm)\s*\/\s*(Miếu|Vượng|Đắc|Bình|Hãm)\s*\/\s*(Miếu|Vượng|Đắc|Bình|Hãm)(?![\p{L}\p{N}])/gu, '$1, $2 hoặc $3')
      .replace(/\b(Miếu|Vượng|Đắc|Bình|Hãm)\s*\/\s*(Miếu|Vượng|Đắc|Bình|Hãm)(?![\p{L}\p{N}])/gu, '$1 hoặc $2');
  }

  // 1c. Remove ALL meta-internal `"đã phân tích nền tĩnh ở chương X (...)"` phrases -> natural domain prose
  out = out.replace(
    new RegExp(
      `cung\\s+(${PALACE_NAME_GROUP_RE})\\s*\\((${BRANCH_GROUP_RE})\\)\\s*đã\\s+phân\\s+tích\\s+nền\\s+tĩnh\\s+ở\\s+chương\\s+\\d+\\s*\\([^)]+\\)`,
      'gi',
    ),
    (_m, pal: string, br: string) => {
      const domainPhrase =
        pal === 'Phu Thê'
          ? 'vốn nối tiếp mạch gia đạo và cam kết đồng hành'
          : pal === 'Quan Lộc'
            ? 'vốn nối tiếp mạch sự nghiệp nơi cung Quan Lộc'
            : pal === 'Tài Bạch' || pal === 'Điền Trạch'
              ? `vốn nối tiếp mạch tích sản nơi cung ${pal}`
              : `vốn nối tiếp nền gốc nơi cung ${pal}`;
      return `cung ${pal} (${br}) — ${domainPhrase}`;
    },
  );
  out = out.replace(
    /đã\s+phân\s+tích\s+nền\s+tĩnh\s+ở\s+chương\s+\d+\s*\([^)]+\)/gi,
    'vốn nối tiếp mạch nền đã định hình từ bản mệnh',
  );

  // 1d. Guard localized Vietnamese grammar/redundancy splices (defense-in-depth alongside discourseComposer & rules)
  out = out
    .replace(/mở ra nét\s+(dù\s+có|tuy\s+có|dẫu\s+có)/gi, 'gợi mở rằng $1')
    .replace(
      /với\s+Vô Chính Diệu\s+tại\s+(Phúc Đức|Mệnh|Quan Lộc|Tài Bạch|Phu Thê),\s*([^,]+),\s*Thân cư\s+\1\s*\(\s*Vô Chính Diệu\s*\)/gi,
      'với trục Thân cư $1 Vô Chính Diệu hội $2',
    )
    .replace(
      /Thiên Riêu\s*[–-]\s*Thiên Y\s+tọa thủ\s+Quan Lộc,\s*hội\s+Thiên Hình\s+từ\s+Mệnh\s*—\s*(Thiên Riêu\s*[–-]\s*Thiên Y\s+tọa thủ\s+Quan Lộc[^.;]+)/gi,
      '$1',
    );

  // 1e. Smooth awkward repeated `"Với ... với ..."` & double `"và ... và"` syntax glitches
  out = out
    .replace(
      new RegExp(`(Với\\s+thế\\s+sao\\s+tại\\s+cung\\s+${PALACE_NAME_GROUP_RE}\\s*\\(${BRANCH_GROUP_RE}\\))\\s+với\\s+`, 'gi'),
      '$1 cùng ',
    )
    .replace(
      /tài sản pháp lý sạch\s+và\s+chủ động/gi,
      'tài sản pháp lý sạch, đồng thời chủ động',
    );

  // 1f. Unify Toàn Thư `(Thái Âm sáng, Thái Dương Hãm)` contradiction when Thái Dương is Bất đắc địa and Thái Âm is Miếu
  if (ctx.silo === 'toan-thu') {
    const menh = ctx.allPalaces.find((p) => p.isMenh || p.palaceName === 'Mệnh');
    const tdBr = localizeBrightnessTokenVi(menh?.majorStars.find((s) => s.name === 'Thái Dương')?.brightness);
    const taBr = localizeBrightnessTokenVi(menh?.majorStars.find((s) => s.name === 'Thái Âm')?.brightness);
    if (tdBr === 'Bất đắc địa') {
      out = out.replace(
        /\(\s*Thái Âm\s+sáng,\s*Thái Dương\s+Hãm\s*\)/gi,
        `(Thái Âm ${taBr ?? 'Miếu'}, Thái Dương Bất đắc địa)`,
      );
    }
  }

  // 2. Purge ALL Ch6 parenthetical semicolon tuple suffixes: "(Ngọ; Huynh Đệ)", "(Ngọ; Phụ Mẫu – Nô Bộc)", "(Thân; Tật Ách)"
  out = out.replace(
    new RegExp(
      `(tại\\s+(?:cung\\s+)?)?(${PALACE_NAME_GROUP_RE})\\s*\\(\\s*(${BRANCH_GROUP_RE})\\s*;\\s*([^)]+)\\)`,
      'g',
    ),
    (_m, prefix: string | undefined, prevPalace: string, br: string, rest: string) => {
      const cleanRest = rest.trim();
      const lead = `${prefix ?? ''}${prevPalace}`;
      if (cleanRest === prevPalace) {
        return `${lead} (${br})`;
      }
      if (cleanRest.includes('–') || cleanRest.includes('-')) {
        return `${lead} (${br}), nối trục ${cleanRest}`;
      }
      return `${lead} (${br}), liên hệ cung ${cleanRest}`;
    },
  );
  // Any remaining standalone "(Chi; Cung)" tuple not preceded by a palace name
  out = out.replace(
    new RegExp(`\\(\\s*(${BRANCH_GROUP_RE})\\s*;\\s*([^)]+)\\)`, 'g'),
    (_m, br: string, rest: string) => {
      const cleanRest = rest.trim();
      if (cleanRest.includes('–') || cleanRest.includes('-')) {
        return `tại ${br}, nối trục ${cleanRest}`;
      }
      if (new RegExp(`^${PALACE_NAME_GROUP_RE}$`).test(cleanRest)) {
        return `tại cung ${cleanRest} (${br})`;
      }
      return `(${br}, ${cleanRest})`;
    },
  );

  // 3. Fix awkward hyphen chains like "Phúc Đức – Mão – Thiên Di – Mùi" -> "trục Phúc Đức (Mão) – Thiên Di (Mùi)"
  out = out.replace(
    new RegExp(
      `(${PALACE_NAME_GROUP_RE})\\s*[–-]\\s*(${BRANCH_GROUP_RE})\\s*[–-]\\s*(${PALACE_NAME_GROUP_RE})\\s*[–-]\\s*(${BRANCH_GROUP_RE})`,
      'g',
    ),
    'trục $1 ($2) – $3 ($4)',
  );
  // Also tidy "đối cung Quan Lộc – Tỵ" inside parentheticals -> "đối cung Quan Lộc (Tỵ)"
  out = out.replace(
    new RegExp(`(đối cung\\s+${PALACE_NAME_GROUP_RE})\\s*[–-]\\s*(${BRANCH_GROUP_RE})(?=[,)])`, 'g'),
    '$1 tại $2',
  );

  // 4. Eliminate EVERY "tại cung <Palace> tại chi <Branch>" & "cung <Palace> tại chi <Branch>" & "tại cung <Palace> tại <Branch>"
  out = out.replace(
    new RegExp(`tại\\s+cung\\s+(${PALACE_NAME_GROUP_RE})\\s+tại\\s+chi\\s+(${BRANCH_GROUP_RE})`, 'g'),
    'tại cung $1 ($2)',
  );
  out = out.replace(
    new RegExp(`cung\\s+(${PALACE_NAME_GROUP_RE})\\s+tại\\s+chi\\s+(${BRANCH_GROUP_RE})`, 'g'),
    'cung $1 ($2)',
  );
  out = out.replace(
    new RegExp(`tại\\s+cung\\s+(${PALACE_NAME_GROUP_RE})\\s+tại\\s+(${BRANCH_GROUP_RE})`, 'g'),
    'tại cung $1 ($2)',
  );
  out = out.replace(
    new RegExp(`tại\\s+bản\\s+cung\\s+(${PALACE_NAME_GROUP_RE})\\s+chi\\s+(${BRANCH_GROUP_RE})`, 'gi'),
    'Tại bản cung $1 ($2)',
  );

  // 5. Fix awkward "nằm ở chỗ thế sao này lưu ý Thái Tuế tại Phu Thê"
  out = out.replace(
    /nằm ở chỗ thế sao này lưu ý Thái Tuế tại Phu Thê/gi,
    'nằm ở điểm nhạy của Thái Tuế tại Phu Thê, vốn',
  );
  out = out.replace(
    /nằm ở chỗ thế sao này lưu ý\s+/gi,
    'nằm ở điểm nhạy khi ',
  );

  // 6. Collapse duplicate palace mentions ("từ Hỏa Tinh xung chiếu từ Phúc Đức và Linh Tinh xung chiếu từ Phúc Đức")
  out = out.replace(
    new RegExp(
      `từ\\s+([^,.;]+?)\\s+(xung chiếu|hội chiếu)\\s+từ\\s+(${PALACE_NAME_GROUP_RE})\\s+và\\s+([^,.;]+?)\\s+\\2\\s+từ\\s+\\3`,
      'g',
    ),
    'từ $1 và $4 cùng $2 từ $3',
  );

  // 7. Deduplicate inline parenthetical star/tag lists
  out = out.replace(/\(([^()]{18,160})\)/g, (full, inner: string) => {
    if (!inner.includes(',')) return full;
    if (/Thân cư|Vô Chính Diệu|Lộc Tồn|Thiên Mã|Đẩu Quân|Thất Sát|Cô Thần|Hóa Khoa/i.test(inner)) {
      return `(${deduplicateInlineStarTagGroup(inner)})`;
    }
    return full;
  });

  // 8. Age-mismatch guard: never mention "chặng 26–35 tuổi" or "bạn đời" when nominalAge < 23
  if (typeof ctx.nominalAge === 'number' && ctx.nominalAge < 23) {
    out = out
      .replace(/chặng\s+26[–-]35\s+tuổi/gi, 'chặng lập thân sau tuổi 23')
      .replace(/\bbạn đời\b/gi, 'người đồng hành');
  }

  // 9. Diversify Vòng Tràng Sinh "Bệnh" copy-paste by chapter role
  if (/nhắc giảm dàn trải và chú trọng phục hồi sức bền/i.test(out)) {
    const variedByChapter: Partial<Record<ReadingChapterId, string>> = {
      nghe: 'nhắc tiết chế đa nhiệm trong công việc và giữ độ sâu chuyên môn thay vì ôm đồm quá sức',
      'tai-dien': 'nhắc giữ quỹ dự phòng chặt chẽ và tránh để dòng tiền bị bào mòn bởi các khoản chi dàn trải',
      'tinh-cam': 'nhắc nuôi dưỡng sự cảm thông bền bỉ và chừa khoảng tĩnh để tháo gỡ mệt mỏi đời thường',
      'ban-than': 'nhắc giữ nhịp tự điều tiết điềm tĩnh, biết dừng đúng lúc để bảo toàn nội lực',
    };
    const rep = variedByChapter[ctx.chapterId];
    if (rep) {
      out = out.replace(/nhắc giảm dàn trải và chú trọng phục hồi sức bền/gi, rep);
    }
  }

  // 10. Diversify cross-chapter clone "Đi qua bề mặt vào lớp cốt của cung ... tạo thước đo nhất quán cho chặng dài."
  if (/Đi qua bề mặt vào lớp cốt của cung/i.test(out)) {
    if (ctx.chapterId === 'nghe') {
      out = out.replace(
        /Đi qua bề mặt vào lớp cốt của cung ([^,]+),\s*([^.]+?)\s+tạo thước đo nhất quán cho chặng dài\./i,
        'Soi sâu vào trục nghề nghiệp nơi cung $1, $2 đóng vai trò cột mốc định hình kỷ luật chuyên môn dài lâu.',
      );
    } else if (ctx.chapterId === 'tinh-cam') {
      out = out.replace(
        /Đi qua bề mặt vào lớp cốt của cung ([^,]+),\s*([^.]+?)\s+tạo thước đo nhất quán cho chặng dài\./i,
        'Đi sâu vào mạch đồng hành nơi cung $1, $2 định hình chuẩn mực gắn bó và cách hai phía giữ hòa khí đường dài.',
      );
    } else if (ctx.chapterId === 'tai-dien') {
      out = out.replace(
        /Đi qua bề mặt vào lớp cốt của cung ([^,]+),\s*([^.]+?)\s+tạo thước đo nhất quán cho chặng dài\./i,
        'Nhìn vào lõi tích sản tại cung $1, $2 phản ánh cách tạo lập và gìn giữ tài khí qua từng chặng vận.',
      );
    } else if (ctx.chapterId === 'theo-nam') {
      out = out.replace(
        /Đi qua bề mặt vào lớp cốt của cung ([^,]+),\s*([^.]+?)\s+tạo thước đo nhất quán cho chặng dài\./i,
        'Đặt trọng tâm vào cung nhập vận $1, $2 trở thành nhịp dẫn chủ đạo cho toàn bộ bước tiến – thoái trong năm.',
      );
    }
  }

  // 11. Replace ALL corporate/Agile PMO & banned office idioms with refined classical-editorial Vietnamese
  out = applyCorporatePmoReplacements(out);

  // 12. Eliminate ALL double-colon splices within sentences (skip pure Bát Tự blocks with structured headings)
  if (!ctx.isBaziText) {
    const sents = splitSentencesVi(out);
    if (sents.length > 0) {
      out = sents.map(fixDoubleColonInSentence).join(' ');
    }
  }

  let finalized = normalizeBrightnessEnumsInText(sanitizeConsumerProse(out), ctx.silo);
  if (ctx.silo === 'toan-thu') {
    if (ctx.isBaziText) {
      finalized = finalized
        .replace(/(?<![\p{L}\p{N}])Đại\s+[Vv]ận\s+Bát\s+Tự(?![\p{L}\p{N}])/gu, 'trụ vận Bát Tự')
        .replace(/(?<![\p{L}\p{N}])Đại\s+[Vv]ận(?![\p{L}\p{N}])/gu, 'đại vận');
    } else {
      finalized = finalized
        .replace(/(?<![\p{L}\p{N}])Đại\s+[Vv]ận\s+Bát\s+Tự(?![\p{L}\p{N}])/gu, 'trụ vận Bát Tự')
        .replace(/(?<![\p{L}\p{N}])đại\s+vận\s+Bát\s+Tự(?![\p{L}\p{N}])/gu, 'trụ vận Bát Tự')
        .replace(/(?<![\p{L}\p{N}])Đại\s+[Vv]ận(?![\p{L}\p{N}])/gu, 'Đại Hạn')
        .replace(/(?<![\p{L}\p{N}])đại\s+vận(?![\p{L}\p{N}])/gu, 'đại hạn');
    }
  }
  return finalized;
}

// ---------------------------------------------------------------------------
// Strict Bắc Phái Phi Tinh Purity Enforcement & Multi-School Enrichers
// ---------------------------------------------------------------------------

// NOTE: NEVER match lowercase "bác sĩ" (medical doctor in Ch5 Tật Ách disclaimer)!
// Match star "Bác Sĩ" only via separate case-sensitive regex or explicit star context.
const BAC_PHAI_FORBIDDEN_SENTENCE_RE =
  /Tuần Trung|Triệt Lộ|Tuần[\/–-]Triệt|Tiểu Hạn|Tiểu hạn|Song\s+Lộc\s+tam\s+hợp|vòng Tràng Sinh|nhận thế (?:Tràng Sinh|Mộc Dục|Quan Đới|Lâm Quan|Đế Vượng|Suy|Bệnh|Tử|Mộ|Tuyệt|Thai|Dưỡng)|đóng (?:Tuyệt|Lâm Quan|Bệnh|Tràng Sinh|Mộc Dục|Quan Đới|Đế Vượng|Suy|Mộ|Thai|Dưỡng)\s+đi cùng|Đại Hao|Tiểu Hao|Tướng Quân|Phục Binh|vòng Bác Sĩ|sao Bác Sĩ|Lực Sĩ|Thanh Long|Tấu Thư|Hỷ Thần|Bệnh Phù|Quan Phủ|Thiên Mã|Thiên Hình|Địa Không|Địa Kiếp|Lộc Tồn|Linh Tinh|Hỏa Tinh|Kình Dương|Đà La/i;
const BAC_PHAI_STAR_BAC_SI_CASE_SENSITIVE_RE = /\b(?:Bác Sĩ|Phi Liêm)\b/;

function enforceBacPhaiProsePurity(
  text: string,
  allPalaces?: readonly TopicPalaceInput[],
  palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>>,
): string {
  if (!text) return text;
  // First strip inline Tuần/Triệt / Tiểu hạn / non-18-star clauses / brightness-tier evaluations cleanly
  let cleaned = text
    .replace(/(?<![\p{L}\p{N}])Tả Phù(?![\p{L}\p{N}])/gu, 'Tả Phụ')
    .replace(/,\s*có\s+Tuần\s+Trung(?:\s+án\s+ngữ)?/gi, '')
    .replace(/,\s*có\s+Triệt\s+Lộ(?:\s+án\s+ngữ)?/gi, '')
    .replace(/;\s*có\s+Tuần\s+Trung(?:\s+án\s+ngữ)?/gi, '')
    .replace(/;\s*có\s+Triệt\s+Lộ(?:\s+án\s+ngữ)?/gi, '')
    .replace(/\s*\(\s*Tuần\s+Trung(?:\s*&\s*Triệt\s+Lộ)?\s+án\s+ngữ\s*\)/gi, '')
    .replace(/\s*\(\s*Triệt\s+Lộ\s+án\s+ngữ\s*\)/gi, '')
    .replace(/\s*·\s*(?:Tuần|Triệt)(?=[,)\s])/g, '')
    .replace(/,\s*Tiểu\s+[Hh]ạn\s+đi\s+qua\s+cung\s+[^.,;—]+(?:\([^)]+\))?/gi, '')
    .replace(/\s*gặp\s+(?:Đại Hao|Tiểu Hao|Địa Không|Địa Kiếp|Kình Dương|Đà La|Thiên Hình|Linh Tinh|Hỏa Tinh)(?:\s*\([^)]+\))?(?:\s+và\s+(?:Đại Hao|Tiểu Hao|Địa Không|Địa Kiếp|Kình Dương|Đà La|Thiên Hình|Linh Tinh|Hỏa Tinh)(?:\s*\([^)]+\))?)?/gi, '')
    .replace(/,\s*đồng\s+cung\s+sát\/bại\s+tinh\s+[^.,;]+/gi, '')
    // Zero brightness-tier evaluation bleed in Bắc Phái Phi Tinh (VCD framed purely via đối cung + Phi Tứ Hóa + Lai Nhân Cung!)
    .replace(
      /\s*—\s*ở\s+mức\s+(?:Miếu|Vượng|Đắc|Bình|Hãm)[–-](?:Miếu|Vượng|Đắc|Bình|Hãm)\s+nên\s+đóng\s+vai\s+trò\s+tham\s+chiếu\s+bổ\s+trợ/gi,
      ' — làm trục đối cung tham chiếu phối cùng chiều Phi Tứ Hóa',
    )
    .replace(
      /\s*—\s*ở\s+thế\s+(?:sáng\s+)?(?:Miếu|Vượng|Đắc|Bình|Hãm)(?:[\/–-](?:Miếu|Vượng|Đắc|Bình|Hãm))?[^.,;]*/gi,
      ' — làm trục đối cung tham chiếu theo chiều Phi Tứ Hóa',
    )
    .replace(/\bĐắc[–-]Bình\b/g, 'đối cung tham chiếu')
    // Consistent Bắc Phái terminology: ALWAYS "Đại Vận" (NEVER "Đại Hạn" or inconsistent "Đại vận")!
    .replace(/(?<![\p{L}\p{N}])Đại Hạn(?![\p{L}\p{N}])/gu, 'Đại Vận')
    .replace(/(?<![\p{L}\p{N}])Đại hạn(?![\p{L}\p{N}])/gu, 'Đại Vận')
    .replace(/(?<![\p{L}\p{N}])Đại vận(?![\p{L}\p{N}])/gu, 'Đại Vận')
    // Defense-in-depth Bắc Phái purity: eliminate Tam Hợp / Tam Phương / mượn chiếu (Song Lộc tam hợp sentences are dropped by BAC_PHAI_FORBIDDEN_SENTENCE_RE!)
    .replace(/trục\s+Tam\s+Phương\s+Tứ\s+Chính/gi, 'trục cung vị đối ứng')
    .replace(/Tam\s+Phương\s+Tứ\s+Chính/gi, 'trục cung vị đối ứng')
    .replace(/trục\s+Tam\s+Phương/gi, 'trục cung vị đối ứng')
    .replace(/Tam\s+Phương/gi, 'trục cung vị đối ứng')
    .replace(/(?:hai\s+cánh|cặp|cánh|thế)\s+tam\s+hợp/gi, 'mạch Ngã Cung / Tha Cung liên kết')
    .replace(/hội\s+chiếu\s+về\s+trục/gi, 'tác động qua trục cung vị đối ứng')
    .replace(/mượn\s+chiếu/gi, 'đối cung xung chiếu')
    .replace(/(?<!bán\s+)(?<!Song\s+Lộc\s+)(?<![\p{L}\p{N}])tam\s+hợp(?![\p{L}\p{N}])/giu, 'trục cung vị đối ứng');

  // Defense-in-depth: fix inverted Hướng Tâm direction AND ALWAYS name originating opposite palace on Hướng Tâm Tự Hóa
  if (allPalaces && (/Hướng Tâm\s+Tự Hóa/i.test(cleaned) || /Tự Hóa\s+(?:Lộc|Quyền|Khoa|Kỵ)\s*\(\s*hướng tâm\s*\)/i.test(cleaned))) {
    if (/phi\s+hóa\s+nhập\s+đối\s+cung/i.test(cleaned)) {
      cleaned = cleaned.replace(
        new RegExp(
          `(Cung\\s+(${PALACE_NAME_GROUP_RE})[^.\\n]{0,60}?Hướng Tâm\\s+Tự Hóa\\s+(Lộc|Quyền|Khoa|Kỵ))\\s*\\(\\s*phi\\s+hóa\\s+nhập\\s+đối\\s+cung\\s+[^)]+\\)`,
          'gi',
        ),
        (full, prefix: string, palName: string, hoaShort: string) => {
          const pal = allPalaces.find((p) => p.palaceName === palName);
          if (!pal) return full;
          const dir = formatHuongTamDirectionVi(pal.palaceName, pal.branchIndex, `Hóa ${hoaShort}`, allPalaces, palaceAgeByBranch);
          return dir ? `${prefix} — ${dir}` : full;
        },
      );
    }

    const resolveOppTagForPalace = (pal: TopicPalaceInput | undefined): string | undefined => {
      if (!pal) return undefined;
      const oppIdx = getXungChieuIndex(pal.branchIndex);
      const opp = allPalaces.find((p) => p.branchIndex === oppIdx);
      if (!opp) return undefined;
      const oppStem = palaceAgeByBranch?.[oppIdx]?.stemVi;
      return `từ đối cung ${opp.palaceName} (${oppStem ? `${oppStem} ` : ''}${opp.branchVi}) phi sang`;
    };

    const sentsForHt = splitSentencesVi(cleaned);
    cleaned = sentsForHt
      .map((sent) => {
        if (/đối cung/i.test(sent)) return sent;
        // Case A: "thế Tự Hóa <Hóa> (hướng tâm) sẵn có trên sao <Star>"
        let next = sent.replace(
          /thế\s+Tự Hóa\s+(Lộc|Quyền|Khoa|Kỵ)\s*\(\s*hướng tâm\s*\)\s+sẵn\s+có\s+trên\s+sao\s+(Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Tả Phụ|Tả Phù|Hữu Bật|Văn Xương|Văn Khúc)/gi,
          (full, hoa: string, star: string) => {
            const normStar = star === 'Tả Phù' ? 'Tả Phụ' : star;
            const hostPal = allPalaces.find(
              (p) =>
                p.majorStars.some((s) => s.name === normStar || s.name === star) ||
                p.minorStars.some((s) => s.name === normStar || s.name === star),
            );
            const oppTag = resolveOppTagForPalace(hostPal);
            return oppTag ? `thế ${normStar} Hướng Tâm Tự Hóa ${hoa} (${oppTag})` : full;
          },
        );
        // Clean nested parens if oppTag itself contains parens: replace `(${oppTag})` -> `— ${oppTag}`
        next = next.replace(/thế\s+([^\n(]+Hướng Tâm Tự Hóa\s+(?:Lộc|Quyền|Khoa|Kỵ))\s*\((từ đối cung [^\n)]+\) phi sang)\)/gi, 'thế $1 $2');
        if (!/đối cung/i.test(next) && /Hướng Tâm\s+Tự Hóa/i.test(next)) {
          // Case B: "Hướng Tâm Tự Hóa <Hóa> (ngay )?tại (cung )?<Palace>"
          next = next.replace(
            new RegExp(
              `(Hướng Tâm\\s+Tự Hóa\\s+(?:Lộc|Quyền|Khoa|Kỵ)(?:\\s+ngay)?\\s+tại\\s+(?:cung\\s+)?(${PALACE_NAME_GROUP_RE})(?:\\s*\\([^)]+\\))?)`,
              'i',
            ),
            (full, prefix: string, palName: string) => {
              const pal = allPalaces.find((p) => p.palaceName === palName);
              const oppTag = resolveOppTagForPalace(pal);
              return oppTag ? `${prefix} — ${oppTag}` : full;
            },
          );
        }
        if (!/đối cung/i.test(next) && /Hướng Tâm\s+Tự Hóa/i.test(next)) {
          // Case C: "<Star> Hướng Tâm Tự Hóa <Hóa>" without explicit "tại <Palace>" (e.g. "ngay trên trục Thể")
          next = next.replace(
            /((?:Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Tả Phụ|Tả Phù|Hữu Bật|Văn Xương|Văn Khúc)\s+Hướng Tâm\s+Tự Hóa\s+(Lộc|Quyền|Khoa|Kỵ))/i,
            (full, prefix: string, hoaShort: string) => {
              const starMatch = prefix.match(/^(Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Tả Phụ|Tả Phù|Hữu Bật|Văn Xương|Văn Khúc)/i);
              const normStar = starMatch?.[1] === 'Tả Phù' ? 'Tả Phụ' : starMatch?.[1];
              const hostPal = normStar
                ? allPalaces.find(
                    (p) =>
                      p.majorStars.some((s) => s.name === normStar) ||
                      p.minorStars.some((s) => s.name === normStar),
                  )
                : undefined;
              const dir = hostPal
                ? formatHuongTamDirectionVi(
                    hostPal.palaceName,
                    hostPal.branchIndex,
                    `Hóa ${hoaShort}`,
                    allPalaces,
                    palaceAgeByBranch,
                  )
                : undefined;
              return dir ? `${prefix} — ${dir}` : full;
            },
          );
        }
        return next;
      })
      .join(' ');
  }

  const sents = splitSentencesVi(cleaned);
  const kept = sents.filter(
    (s) => !BAC_PHAI_FORBIDDEN_SENTENCE_RE.test(s) && !BAC_PHAI_STAR_BAC_SI_CASE_SENSITIVE_RE.test(s),
  );
  if (kept.length === 0) return '';
  return sanitizeConsumerProse(kept.join(' '));
}

interface ToanThuCachCucMatch {
  readonly keywordRe: RegExp;
  readonly fullSentence: string;
  readonly fuSupplement: string;
}

function detectToanThuCachCucForChapter(
  chapterId: ReadingChapterId,
  allPalaces: readonly TopicPalaceInput[],
  chapterPalaces: readonly TopicPalaceInput[] = [],
  timing?: ReadingTimingContextInput,
  lunarYearStemVi?: string,
): ToanThuCachCucMatch | undefined {
  if (chapterId === 'tat-ach') return undefined;
  const byName = new Map(allPalaces.map((p) => [p.palaceName, p]));
  const hasStars = (p: TopicPalaceInput | undefined, names: readonly string[]) =>
    Boolean(p && names.every((n) => p.majorStars.some((s) => s.name === n)));
  const getTamHopSet = (p: TopicPalaceInput) =>
    new Set([p.branchIndex, ...getTamHopIndices(p.branchIndex)]);
  const getTpSet = (p: TopicPalaceInput) =>
    new Set([p.branchIndex, getXungChieuIndex(p.branchIndex), ...getTamHopIndices(p.branchIndex)]);

  // Keep gen11 A2.1: Ch2 Văn Xương / Văn Khúc seated inside Quan Lộc ALWAYS surfaces first!
  if (chapterId === 'nghe') {
    const quan = chapterPalaces.find((p) => p.palaceName === 'Quan Lộc') ?? byName.get('Quan Lộc');
    if (quan) {
      const residentXk = quan.minorStars.filter((s) => s.name === 'Văn Xương' || s.name === 'Văn Khúc');
      if (residentXk.length > 0) {
        const labels = residentXk.map((s) => formatLocalizedStarLabel(s, 'toan-thu')).join(' và ');
        const hasBright = residentXk.some((s) => {
          const br = localizeBrightnessTokenVi(s.brightness);
          return br === 'Miếu' || br === 'Vượng' || br === 'Đắc';
        });
        const brightNote = hasBright ? 'đắc cách văn tinh' : 'bổ trợ văn mạch';
        return {
          keywordRe: /Văn Xương[^.\n]*Quan Lộc|Văn Khúc[^.\n]*Quan Lộc|Quan Lộc[^.\n]*(?:Văn Xương|Văn Khúc)/i,
          fullSentence: `Ngay tại cung Quan Lộc (${quan.branchVi}) có ${labels} tọa thủ (${brightNote}); Chư Tinh Vấn Đáp Luận trong Toàn Thư ghi nhận văn tinh cư Quan chủ thanh danh học thuật, văn chương và chuẩn mực chuyên môn.`,
          fuSupplement: `Chư Tinh Vấn Đáp Luận trong Toàn Thư xếp ${labels} tại Quan Lộc (${quan.branchVi}) vào mạch văn tinh trợ danh và chuẩn mực chuyên môn.`,
        };
      }
    }
  }

  // Verified 35 Toàn Thư Q.1 Patterns + 4 Định Tạp Cục
  const activeDaiHanBranch =
    timing?.daiHanPalaceBranch ??
    (timing?.daiHanPalaceName
      ? allPalaces.find((p) => p.palaceName === timing.daiHanPalaceName)?.branchIndex
      : undefined);
  const resolvedStemVi = lunarYearStemVi ?? timing?.yearCanChiVi?.trim().split(/\s+/)[0];
  const q1Report = evaluateToanThuQ1Patterns(allPalaces, {
    ...(activeDaiHanBranch !== null && activeDaiHanBranch !== undefined
      ? { activeDaiHanBranch }
      : {}),
    ...(resolvedStemVi ? { lunarYearStemVi: resolvedStemVi } : {}),
  });
  const q1Hits = selectToanThuPatternsForChapter(chapterId as ToanThuChapterKey, q1Report);
  if (q1Hits.length > 0) {
    const top = q1Hits[0]!;
    const coreTitle = top.nameVi.split('(')[0]!.trim();
    const escaped = coreTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const cleanSource = top.classicalSourceVi.replace(/Tân Biên|Vân Đằng|Thái Thứ Lang/gi, 'Toàn Thư');
    const bodyForFuCheck = `${cleanSource} ${top.proseSentenceVi} ${top.modernInterpretationVi}`;
    const hasFuTitle = /Chư Tinh Vấn Đáp Luận|Thái Vi Phú|Cốt Tủy Phú/i.test(bodyForFuCheck);
    const fuRef = hasFuTitle
      ? cleanSource
      : `${cleanSource} — đối chiếu Thái Vi Phú và Chư Tinh Vấn Đáp Luận trong Toàn Thư`;
    const primaryPal = top.matchedPalaces[0] ?? chapterPalaces[0]?.palaceName ?? 'Mệnh';
    const gradeTag = top.gradeLabelVi ? ` (${top.gradeLabelVi})` : '';
    const baseProse = top.proseSentenceVi || top.modernInterpretationVi;
    let nhatNguyetAliasClause = '';
    let keywordPattern = escaped;
    if (top.id === 'TT-DQ-14' || /Nhật Nguyệt/i.test(top.nameVi)) {
      const nnPal = allPalaces.find(
        (p) =>
          (p.branchVi === 'Sửu' || p.branchVi === 'Mùi') &&
          p.majorStars.some((s) => s.name === 'Thái Dương') &&
          p.majorStars.some((s) => s.name === 'Thái Âm'),
      );
      if (nnPal) {
        nhatNguyetAliasClause = ` (Nhật Nguyệt đồng cung tại ${nnPal.branchVi})`;
        keywordPattern = `${escaped}|Nhật Nguyệt đồng cung`;
      }
    }
    return {
      keywordRe: new RegExp(keywordPattern, 'i'),
      fullSentence: applyCorporatePmoReplacements(
        sanitizeConsumerProse(
          hasFuTitle && top.proseSentenceVi
            ? `Theo ${cleanSource}, ${top.proseSentenceVi}${nhatNguyetAliasClause}`
            : `Theo ${fuRef}, cung ${primaryPal} hội cách ${top.nameVi}${nhatNguyetAliasClause}${gradeTag}: ${baseProse}`,
        ),
      ),
      fuSupplement: applyCorporatePmoReplacements(
        sanitizeConsumerProse(
          `Theo ${fuRef}, cách ${top.nameVi}${nhatNguyetAliasClause}${gradeTag} chủ yếu vận hành qua nề nếp kỷ luật của cung ${primaryPal}.`,
        ),
      ),
    };
  }

  const matchNhatNguyet = (p: TopicPalaceInput | undefined): ToanThuCachCucMatch | undefined => {
    if (!p || !hasStars(p, ['Thái Dương', 'Thái Âm']) || (p.branchVi !== 'Sửu' && p.branchVi !== 'Mùi')) {
      return undefined;
    }
    const td = p.majorStars.find((s) => s.name === 'Thái Dương');
    const ta = p.majorStars.find((s) => s.name === 'Thái Âm');
    const tdBr = localizeBrightnessTokenVi(td?.brightness) ?? 'Bất đắc địa';
    const taBr = localizeBrightnessTokenVi(ta?.brightness) ?? 'Miếu';
    const taKy = ta?.sihuaTransform === 'Hóa Kỵ' ? ', thêm Thái Âm Hóa Kỵ' : '';
    return {
      keywordRe: /Nhật Nguyệt đồng cung/i,
      fullSentence: `Theo Chư Tinh Vấn Đáp Luận trong Toàn Thư, cung ${p.palaceName} (${p.branchVi}) lập thế Nhật Nguyệt đồng cung (${tdBr} – ${taBr}${taKy}), cần dung hòa hai cực sáng – tối và tránh nóng vội khi định hướng dài hạn.`,
      fuSupplement: `Theo Chư Tinh Vấn Đáp Luận trong Toàn Thư, cách Nhật Nguyệt đồng cung tại ${p.branchVi} đòi hỏi phân minh độ sáng hai sao và lực Tam Phương hỗ trợ.`,
    };
  };

  const matchTuPhu = (p: TopicPalaceInput | undefined): ToanThuCachCucMatch | undefined => {
    if (!p || !hasStars(p, ['Tử Vi', 'Thiên Phủ']) || (p.branchVi !== 'Dần' && p.branchVi !== 'Thân')) {
      return undefined;
    }
    return {
      keywordRe: /Tử Phủ đồng cung/i,
      fullSentence: `Theo Thái Vi Phú trong Toàn Thư, cung ${p.palaceName} (${p.branchVi}) lập cách Tử Phủ đồng cung, quy tụ đế tọa Nam – Bắc Đẩu, chủ phong độ chững chạc, trọng chuẩn mực và bền sức giữ căn cơ.`,
      fuSupplement: `Theo Thái Vi Phú trong Toàn Thư, cách Tử Phủ đồng cung tại ${p.branchVi} chủ nề nếp quy củ và căn cơ vững vàng.`,
    };
  };

  const matchTuTuong = (p: TopicPalaceInput | undefined): ToanThuCachCucMatch | undefined => {
    if (!p || !hasStars(p, ['Tử Vi', 'Thiên Tướng']) || (p.branchVi !== 'Thìn' && p.branchVi !== 'Tuất')) {
      return undefined;
    }
    return {
      keywordRe: /Tử Tướng đồng cung/i,
      fullSentence: `Theo Chư Tinh Vấn Đáp Luận trong Toàn Thư, cung ${p.palaceName} (${p.branchVi}) lập thế Tử Tướng đồng cung tại La Võng, chủ nền nếp công minh và coi trọng tính ổn định lâu dài.`,
      fuSupplement: `Theo Chư Tinh Vấn Đáp Luận trong Toàn Thư, thế Tử Tướng đồng cung tại ${p.branchVi} trọng phép tắc công minh và tính bền vững.`,
    };
  };

  const matchCoCu = (p: TopicPalaceInput | undefined): ToanThuCachCucMatch | undefined => {
    if (!p || !hasStars(p, ['Thiên Cơ', 'Cự Môn']) || (p.branchVi !== 'Mão' && p.branchVi !== 'Dậu')) {
      return undefined;
    }
    return {
      keywordRe: /Cơ Cự đồng cung/i,
      fullSentence: `Trên cung ${p.palaceName} (${p.branchVi}), Cốt Tủy Phú trong Toàn Thư luận thế Cơ Cự đồng cung chủ tư duy sắc sảo và cần giữ lời nói điềm đạm để tụ phúc khí.`,
      fuSupplement: `Theo Cốt Tủy Phú trong Toàn Thư, thế Cơ Cự đồng cung tại ${p.branchVi} trọng sự thận trọng trong ngôn từ.`,
    };
  };

  const matchTriadCachCuc = (p: TopicPalaceInput | undefined): ToanThuCachCucMatch | undefined => {
    if (!p || p.palaceName === 'Tật Ách') return undefined;
    const tamHop = getTamHopSet(p);
    const triadPalaces = allPalaces.filter((x) => tamHop.has(x.branchIndex));
    const hasMajorInTriad = (star: string) =>
      triadPalaces.some((x) => x.majorStars.some((ms) => ms.name === star));

    if (['Thất Sát', 'Phá Quân', 'Tham Lang'].every(hasMajorInTriad)) {
      return {
        keywordRe: /Sát Phá Tham/i,
        fullSentence: `Theo Cốt Tủy Phú trong Toàn Thư, trục ${p.palaceName} (${p.branchVi}) hợp thành thế Sát Phá Tham, chủ khí chất hành động quyết đoán và nhiều bước ngoặt mở lối thực chiến.`,
        fuSupplement: `Theo Cốt Tủy Phú trong Toàn Thư, thế Sát Phá Tham nhấn mạnh bản lĩnh hành động gắn với kỷ luật.`,
      };
    }
    if (hasMajorInTriad('Thiên Phủ') && hasMajorInTriad('Thiên Tướng')) {
      return {
        keywordRe: /Phủ Tướng/i,
        fullSentence: `Theo Cốt Tủy Phú trong Toàn Thư, trục ${p.palaceName} (${p.branchVi}) hội cách Phủ Tướng triều viên, chủ phong thái đĩnh đạc, giữ chữ tín và nguồn lực ổn định.`,
        fuSupplement: `Theo Cốt Tủy Phú trong Toàn Thư, cách Phủ Tướng triều viên chủ giữ chuẩn mực và tài nguyên bền gốc.`,
      };
    }
    if (hasMajorInTriad('Thiên Đồng') && hasMajorInTriad('Thiên Lương')) {
      return {
        keywordRe: /Đồng Lương/i,
        fullSentence: `Theo Thái Vi Phú trong Toàn Thư, trục ${p.palaceName} (${p.branchVi}) hội thế Đồng Lương, chủ tâm tính ôn hậu, mưu lược điềm tĩnh và hợp lối phát triển theo chuẩn mực.`,
        fuSupplement: `Theo Thái Vi Phú trong Toàn Thư, thế Đồng Lương trọng sự điềm tĩnh và nề nếp chuẩn mực.`,
      };
    }
    return undefined;
  };

  if (chapterId === 'nghe') {
    const quan = chapterPalaces.find((p) => p.palaceName === 'Quan Lộc') ?? byName.get('Quan Lộc');
    if (quan) {
      const residentXk = quan.minorStars.filter((s) => s.name === 'Văn Xương' || s.name === 'Văn Khúc');
      if (residentXk.length > 0) {
        const labels = residentXk.map((s) => formatLocalizedStarLabel(s, 'toan-thu')).join(' và ');
        const hasBright = residentXk.some((s) => {
          const br = localizeBrightnessTokenVi(s.brightness);
          return br === 'Miếu' || br === 'Vượng' || br === 'Đắc';
        });
        const brightNote = hasBright ? 'đắc cách văn tinh' : 'bổ trợ văn mạch';
        return {
          keywordRe: /Văn Xương[^.\n]*Quan Lộc|Văn Khúc[^.\n]*Quan Lộc|Quan Lộc[^.\n]*(?:Văn Xương|Văn Khúc)/i,
          fullSentence: `Ngay tại cung Quan Lộc (${quan.branchVi}) có ${labels} tọa thủ (${brightNote}); Chư Tinh Vấn Đáp Luận trong Toàn Thư ghi nhận văn tinh cư Quan chủ thanh danh học thuật, văn chương và chuẩn mực chuyên môn.`,
          fuSupplement: `Chư Tinh Vấn Đáp Luận trong Toàn Thư xếp ${labels} tại Quan Lộc (${quan.branchVi}) vào mạch văn tinh trợ danh và chuẩn mực chuyên môn.`,
        };
      }
      const pairHit = matchNhatNguyet(quan) ?? matchTuPhu(quan) ?? matchTuTuong(quan) ?? matchCoCu(quan) ?? matchTriadCachCuc(quan);
      if (pairHit) return pairHit;
    }
  }

  if (chapterId === 'ban-than') {
    const menh = byName.get('Mệnh');
    const phuc = byName.get('Phúc Đức');
    const directHit =
      matchNhatNguyet(menh) ??
      matchTuPhu(menh) ??
      matchTuTuong(menh) ??
      matchCoCu(menh) ??
      matchTuPhu(phuc) ??
      matchCoCu(phuc) ??
      matchNhatNguyet(phuc);
    if (directHit) return directHit;
    if (menh) {
      const tp = getTpSet(menh);
      const related = allPalaces.filter((p) => tp.has(p.branchIndex));
      if (related.some((p) => hasPalaceResident(p, 'Văn Xương')) && related.some((p) => hasPalaceResident(p, 'Văn Khúc'))) {
        return {
          keywordRe: /Xương Khúc hội Mệnh/i,
          fullSentence: `Trên Tam Phương Tứ Chính cung Mệnh (${menh.branchVi}), Thái Vi Phú trong Toàn Thư ghi nhận cách Xương Khúc hội Mệnh, trợ lực rõ cho học thuật, văn chương và khả năng diễn đạt rành mạch.`,
          fuSupplement: `Theo Thái Vi Phú trong Toàn Thư, cách Xương Khúc hội Mệnh hỗ trợ rõ cho học thuật và diễn đạt.`,
        };
      }
      const triadHit = matchTriadCachCuc(menh);
      if (triadHit) return triadHit;
    }
  }

  if (chapterId === 'tai-dien') {
    const dien = byName.get('Điền Trạch');
    const tai = byName.get('Tài Bạch');
    const hit =
      matchTuTuong(dien) ??
      matchTuPhu(tai) ??
      matchTuPhu(dien) ??
      matchNhatNguyet(tai) ??
      matchNhatNguyet(dien) ??
      matchCoCu(tai) ??
      matchTriadCachCuc(tai) ??
      matchTriadCachCuc(dien);
    if (hit) return hit;
  }

  if (chapterId === 'tinh-cam') {
    const phu = byName.get('Phu Thê');
    const hit =
      matchNhatNguyet(phu) ??
      matchTuPhu(phu) ??
      matchTuTuong(phu) ??
      matchCoCu(phu) ??
      matchTriadCachCuc(phu);
    if (hit) return hit;
  }

  if (chapterId === 'theo-nam') {
    for (const p of chapterPalaces) {
      if (p.palaceName === 'Tật Ách') continue;
      const hit =
        matchTuPhu(p) ??
        matchNhatNguyet(p) ??
        matchTuTuong(p) ??
        matchCoCu(p) ??
        matchTriadCachCuc(p);
      if (hit) return hit;
    }
  }

  return undefined;
}

function buildDedicatedDienTrachSentence(params: {
  readonly dienPalace: TopicPalaceInput | undefined;
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly silo: ReadingSiloId;
  readonly bacPhaiContext: BacPhaiContextInput | undefined;
}): string | undefined {
  const { dienPalace, allPalaces, palaceAgeByBranch, silo, bacPhaiContext } = params;
  if (!dienPalace) return undefined;

  const starList =
    !dienPalace.voChinhDieu && dienPalace.majorStars.length > 0
      ? dienPalace.majorStars.map((s) => formatLocalizedStarLabel(s, silo)).join(' – ')
      : dienPalace.borrowedMajorStars.length > 0
        ? `Vô Chính Diệu (chiếu ${dienPalace.borrowedMajorStars.map((s) => formatLocalizedStarLabel(s, silo)).join(' – ')})`
        : 'Vô Chính Diệu';

  if (silo === 'bac-phai-phi-tinh') {
    const dienFlights = (bacPhaiContext?.outboundFlights ?? []).filter(
      (f) => f.fromBranchIndex === dienPalace.branchIndex,
    );
    const dLoc = dienFlights.find((f) => f.transform === 'Hóa Lộc');
    const dKy = dienFlights.find((f) => f.transform === 'Hóa Kỵ');
    const flightParts: string[] = [];
    if (dLoc) {
      flightParts.push(
        dLoc.isSelfTransform
          ? `${dLoc.starName} Ly Tâm Tự Hóa Lộc`
          : `phi ${dLoc.starName} Hóa Lộc nhập ${dLoc.targetPalaceName} (${dLoc.targetBranchVi})`,
      );
    }
    if (dKy) {
      flightParts.push(
        dKy.isSelfTransform
          ? `${dKy.starName} Ly Tâm Tự Hóa Kỵ`
          : `phi ${dKy.starName} Hóa Kỵ nhập ${dKy.targetPalaceName} (${dKy.targetBranchVi})`,
      );
    }
    const dienStemVi = palaceAgeByBranch?.[dienPalace.branchIndex]?.stemVi;
    if (flightParts.length === 0 && dienStemVi) {
      const BAC_PHAI_STEM_LOC_KY: Readonly<Record<string, readonly [string, string]>> = {
        Giáp: ['Liêm Trinh', 'Thái Dương'],
        Ất: ['Thiên Cơ', 'Thái Âm'],
        Bính: ['Thiên Đồng', 'Liêm Trinh'],
        Đinh: ['Thái Âm', 'Cự Môn'],
        Mậu: ['Tham Lang', 'Thiên Cơ'],
        Kỷ: ['Vũ Khúc', 'Văn Khúc'],
        Canh: ['Thái Dương', 'Thiên Đồng'],
        Tân: ['Cự Môn', 'Văn Xương'],
        Nhâm: ['Thiên Lương', 'Vũ Khúc'],
        Quý: ['Phá Quân', 'Tham Lang'],
      };
      const pair = BAC_PHAI_STEM_LOC_KY[dienStemVi];
      if (pair) {
        const findPalace = (starName: string) =>
          allPalaces.find(
            (p) =>
              p.majorStars.some((s) => s.name === starName) ||
              p.minorStars.some((s) => s.name === starName),
          );
        const locTarget = findPalace(pair[0]);
        const kyTarget = findPalace(pair[1]);
        if (locTarget) {
          flightParts.push(
            locTarget.branchIndex === dienPalace.branchIndex
              ? `${pair[0]} Ly Tâm Tự Hóa Lộc`
              : `phi ${pair[0]} Hóa Lộc nhập ${locTarget.palaceName} (${locTarget.branchVi})`,
          );
        }
        if (kyTarget) {
          flightParts.push(
            kyTarget.branchIndex === dienPalace.branchIndex
              ? `${pair[1]} Ly Tâm Tự Hóa Kỵ`
              : `phi ${pair[1]} Hóa Kỵ nhập ${kyTarget.palaceName} (${kyTarget.branchVi})`,
          );
        }
      }
    }
    const phiClause =
      flightParts.length > 0
        ? `, từ can ${dienStemVi ?? 'bản cung'} ${flightParts.join(' và ')}, phản ánh chiều dịch chuyển của tích sản và gia trạch qua từng chặng vận`
        : ', tạo nền kho giữ tài sản cố định trong trục Bắc Phái Phi Tinh';
    return `Xét riêng cung Điền Trạch (${dienPalace.branchVi}) theo Bắc Phái Phi Tinh có ${starList}${phiClause}.`;
  }

  const sihuaNotes = [...dienPalace.majorStars, ...dienPalace.minorStars]
    .filter((s) => s.sihuaTransform && /^Hóa\s+(Lộc|Quyền|Khoa|Kỵ)$/.test(s.sihuaTransform))
    .map((s) => `${s.name} ${s.sihuaTransform}`);
  const sihuaClause =
    sihuaNotes.length > 0 ? `, mang điểm nhấn ${sihuaNotes.join(', ')}` : '';
  const ttNote =
    dienPalace.tuanTrung || dienPalace.trietLo
      ? `, gặp ${[dienPalace.tuanTrung ? 'Tuần Trung' : '', dienPalace.trietLo ? 'Triệt Lộ' : ''].filter(Boolean).join(' và ')} tiết chế nên việc lập cơ nghiệp nhà cửa thuận hơn khi tiến từng bước chắc`
      : ', cho thấy nền tảng an cư và tích sản cố định đòi hỏi kỷ luật gìn giữ bền bỉ song hành cùng dòng tiền Tài Bạch';

  if (silo === 'toan-thu') {
    const hasTuTuong =
      dienPalace.majorStars.some((s) => s.name === 'Tử Vi') &&
      dienPalace.majorStars.some((s) => s.name === 'Thiên Tướng');
    const cachTag = hasTuTuong ? ' (cách Tử Tướng đồng cung)' : '';
    return `Xét riêng cung Điền Trạch (${dienPalace.branchVi}) theo Toàn Thư có ${starList}${cachTag}${sihuaClause}${ttNote}.`;
  }

  return `Xét riêng cung Điền Trạch (${dienPalace.branchVi}), bố cục ${starList}${sihuaClause}${ttNote}.`;
}

function dedupeBaziDoubleIndependentEcho(
  baziBlock: ChapterBaziBlockV2 | undefined,
): ChapterBaziBlockV2 | undefined {
  if (!baziBlock) return undefined;
  const re = /đều\s+độc\s+lập/gi;
  const summaryCount = (baziBlock.summaryVi.match(re) ?? []).length;
  const compCount = (baziBlock.comparisonSummaryVi?.match(re) ?? []).length;
  const shiftCount = (baziBlock.practicalShiftVi.match(re) ?? []).length;
  if (summaryCount + compCount + shiftCount <= 1) return baziBlock;

  let nextComp = baziBlock.comparisonSummaryVi;
  let nextShift = baziBlock.practicalShiftVi;

  // Keep the first occurrence (preferring comparisonSummaryVi), strip echoes from practicalShiftVi
  if (shiftCount > 0 && (summaryCount > 0 || compCount > 0)) {
    nextShift = nextShift
      .replace(
        /^Cả\s+(.+?)\s+lẫn\s+Bát\s+Tự\s*\(([^)]+)\)\s+đều\s+độc\s+lập\s+cùng\s+hướng\s+([^n]+?)\s+nên\s+/i,
        (_m, a: string, b: string, dir: string) =>
          `Sự đồng quy giữa ${a} và ${b} theo hướng ${dir.trim()} cho phép `,
      )
      .replace(
        /^Cả\s+(.+?)\s+lẫn\s+Bát\s+Tự\s*\(([^)]+)\)\s+đều\s+độc\s+lập\s+lưu\s+ý\s+/i,
        (_m, a: string, b: string) => `Khi ${a} và ${b} cùng chỉ ra `,
      )
      .replace(/\bđều\s+độc\s+lập\b/gi, 'cùng ghi nhận');
    nextShift = sanitizeConsumerProse(nextShift);
  }

  // If comparisonSummaryVi itself had >= 2 occurrences, keep only the first
  if (nextComp && (nextComp.match(re) ?? []).length > 1) {
    let seen = 0;
    nextComp = sanitizeConsumerProse(
      nextComp.replace(re, (m) => {
        seen += 1;
        return seen === 1 ? m : 'cùng';
      }),
    );
  }

  // If practicalShiftVi alone had >= 2 occurrences
  if ((nextShift.match(re) ?? []).length > 1) {
    let seen = 0;
    nextShift = sanitizeConsumerProse(
      nextShift.replace(re, (m) => {
        seen += 1;
        return seen === 1 ? m : 'cùng';
      }),
    );
  }

  return {
    ...baziBlock,
    ...(nextComp ? { comparisonSummaryVi: nextComp } : {}),
    practicalShiftVi: nextShift,
  };
}

const MAJOR_STAR_OR_SIHUA_RE =
  /Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Vô Chính Diệu|Song Kỵ|Trùng Kỵ|Hóa Kỵ|Hóa Lộc|Hóa Quyền|Hóa Khoa/i;
const LUC_SAT_OR_MAJOR_AUX_RE =
  /Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Lộc Tồn|Thiên Mã|Tuần|Triệt/i;
const MINOR_BAC_SI_OR_STUB_RE =
  /Tướng Quân|Phục Binh|Bác Sĩ|Lực Sĩ|Thanh Long|Tiểu Hao|Đại Hao|Tấu Thư|Phi Liêm|Hỷ Thần|Bệnh Phù|Quan Phủ|Phân tầng Tiểu hạn/i;

function scoreTheoNamRulePriority(rule: EvidenceMatchedRule): number {
  const hay = `${rule.term} ${rule.ruleId}`;
  if (MINOR_BAC_SI_OR_STUB_RE.test(hay)) return 3;
  if (MAJOR_STAR_OR_SIHUA_RE.test(rule.term)) return 0;
  if (LUC_SAT_OR_MAJOR_AUX_RE.test(rule.term)) return 1;
  return 2;
}

function prioritizeTheoNamPacketRules(packet: ReadingEvidencePacket): ReadingEvidencePacket {
  if (packet.matchedRules.length <= 1) return packet;
  const indexed = packet.matchedRules.map((r, idx) => ({ r, idx, prio: scoreTheoNamRulePriority(r) }));
  const sorted = [...indexed].sort((a, b) => (a.prio !== b.prio ? a.prio - b.prio : a.idx - b.idx));
  const changed = sorted.some((item, idx) => item.idx !== idx);
  if (!changed) return packet;
  return {
    ...packet,
    matchedRules: sorted.map((item) => item.r),
  };
}

function stableHashIndex(seed: string, modulo: number): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % Math.max(1, modulo);
}

function buildVariedTatAchScopeNoteVi(
  tatAchPalace: TopicPalaceInput | undefined,
  chartMeta: ReadingChartMetaInput,
  silo: ReadingSiloId,
): string {
  const branch = tatAchPalace?.branchVi ?? 'Tật Ách';
  const star = tatAchPalace && !tatAchPalace.voChinhDieu ? tatAchPalace.majorStars[0]?.name : undefined;
  const season = chartMeta.lunarSeasonVi;
  const seed = `${silo}|${branch}|${star ?? 'VCD'}|${season ?? 'none'}|${chartMeta.napAmVi ?? ''}`;

  if (silo === 'bac-phai-phi-tinh') {
    const bpVariants: readonly string[] = [
      `Ghi chú không mang tính y khoa: dưới khung Bắc Phái Phi Tinh, mục Tật Ách (${branch}) chỉ đối chiếu tọa độ thuộc hệ 18 sao cốt lõi để gợi ý cân bằng nhịp sinh hoạt theo tiết khí${season ? ` mùa ${season}` : ''}, hoàn toàn tách khỏi y học.`,
      `Ghi chú không mang tính y khoa: hệ Bắc Phái Phi Tinh chỉ ghi nhận tọa độ thuộc hệ 18 sao cốt lõi tại cung Tật Ách (${branch}) để gợi ý nếp điều hòa nghỉ ngơi${season ? ` mùa ${season}` : ''}, hoàn toàn không đưa ra đánh giá y tế.`,
    ];
    return sanitizeConsumerProse(bpVariants[stableHashIndex(seed, bpVariants.length)]!);
  }

  if (silo === 'toan-thu') {
    const ttVariants: readonly string[] = [
      `Ghi chú không mang tính y khoa: theo khung tham khảo văn hóa của Toàn Thư, mục Tật Ách (${branch}) chỉ nêu vị trí sao và gợi ý nếp sinh hoạt điều độ theo tiết khí${season ? ` mùa ${season}` : ''}, tuyệt đối không thay thế tư vấn y tế.`,
      `Ghi chú không mang tính y khoa: phần Tật Ách (${branch}) đối chiếu bố cục sao theo Toàn Thư để gợi ý nhịp nghỉ ngơi và dưỡng sức theo ngũ hành${season ? ` mùa ${season}` : ''}, hoàn toàn tách biệt chuyên môn y khoa.`,
    ];
    return sanitizeConsumerProse(ttVariants[stableHashIndex(seed, ttVariants.length)]!);
  }

  const variants: readonly string[] = [
    `Ghi chú không mang tính y khoa: mục Tật Ách (${branch}) chỉ trình bày vị trí sao trên lá số và gợi ý nếp sinh hoạt điều hòa theo tiết khí${season ? ` mùa ${season}` : ''}, hoàn toàn tách biệt với chuyên môn y tế.`,
    `Ranh giới không mang tính y khoa: toàn bộ nội dung Tật Ách (${branch}) chỉ phục vụ tham khảo văn hóa về nhịp nghỉ ngơi và cân bằng năng lượng${season ? ` mùa ${season}` : ''}, không thay thế trao đổi trực tiếp với bác sĩ.`,
    `Lưu ý không mang tính y khoa: hệ thống chỉ ghi nhận bố cục sao tại cung Tật Ách (${branch}) cùng nhịp sinh hoạt phù hợp${season ? ` tiết khí mùa ${season}` : ''}, tuyệt đối không đánh giá thể trạng hay thay thế tư vấn y tế.`,
    `Phạm vi tham khảo văn hóa (không mang tính y khoa): mục Tật Ách (${branch}) dừng ở việc nêu vị trí sao và gợi ý điều phối lịch sinh hoạt${season ? ` theo mùa ${season}` : ''}, không đưa ra kết luận y học dưới bất kỳ hình thức nào.`,
  ];

  return sanitizeConsumerProse(variants[stableHashIndex(seed, variants.length)]!);
}

function computeBacPhaiChapterDirection(params: {
  readonly chapterId: ReadingChapterId;
  readonly chapterPalaces: readonly TopicPalaceInput[];
  readonly siloRules: readonly SiloMatchedRuleInput[];
  readonly bacPhaiContext: BacPhaiContextInput | undefined;
  readonly timing: ReadingTimingContextInput | undefined;
}): 'steady' | 'friction' | 'undetermined' {
  const { chapterId, chapterPalaces, siloRules, bacPhaiContext, timing } = params;
  if (chapterId === 'tat-ach') return 'undetermined';

  if (chapterId === 'theo-nam') {
    let score = 0;
    const dhSihua = timing?.daiHanSihua ?? [];
    const lnSihua = timing?.luuNienSihua ?? [];
    for (const t of [...dhSihua, ...lnSihua]) {
      if (!t.palaceName || t.palaceName === 'Tật Ách') continue;
      if (t.transformVi === 'Hóa Lộc') score += 1.5;
      else if (t.transformVi === 'Hóa Khoa') score += 1.0;
      else if (t.transformVi === 'Hóa Quyền') score += 0.5;
      else if (t.transformVi === 'Hóa Kỵ') score -= 1.0;
    }
    if (score >= 0.5) return 'steady';
    if (score <= -0.5) return 'friction';
    return 'undetermined';
  }

  let score = 0;
  const focusBranches = new Set(chapterPalaces.map((p) => p.branchIndex));
  const ln = bacPhaiContext?.laiNhanCung;
  if (ln && focusBranches.has(ln.primaryBranchIndex)) {
    score += ln.palaceGroup === 'LUC_NOI_CUNG' ? 2.0 : 1.0;
  }
  for (const r of siloRules) {
    if (r.polarity === 'CAT') score += r.stratum === 1 ? 1.5 : 1.25;
    else if (r.polarity === 'HUNG') score -= 1.0;
  }
  for (const p of chapterPalaces) {
    for (const s of [...p.majorStars, ...p.minorStars]) {
      if (s.sihuaTransform === 'Hóa Lộc' || s.sihuaTransform === 'Hóa Khoa') score += 1.0;
      else if (s.sihuaTransform === 'Hóa Quyền') score += 0.75;
      else if (s.sihuaTransform === 'Hóa Kỵ') score -= 0.75;
    }
  }
  if (score >= 0.5) return 'steady';
  if (score <= -0.5) return 'friction';
  return 'undetermined';
}

function buildVariedSchoolBaziComparisonVi(params: {
  readonly chapterId: ReadingChapterId;
  readonly silo: 'toan-thu' | 'bac-phai-phi-tinh';
  readonly isSame: boolean;
  readonly schoolDir: 'steady' | 'friction';
  readonly baziDir: 'steady' | 'friction';
  readonly targetYear: number;
  readonly bacPhaiKyDetailVi?: string | undefined;
}): { readonly comparisonSummaryVi: string; readonly practicalShiftVi: string } {
  const { chapterId, silo, isSame, schoolDir, baziDir, targetYear, bacPhaiKyDetailVi } = params;
  const isTt = silo === 'toan-thu';
  const schoolName = isTt ? 'Tử Vi Đẩu Số Toàn Thư' : 'Bắc Phái Phi Tinh Tứ Hóa';
  const dirPhrase = (d: 'steady' | 'friction') =>
    d === 'steady' ? 'chiều thuận nâng đỡ' : 'chiều áp lực cần siết kỷ luật';

  if (isSame) {
    const byChapter: Readonly<Record<ReadingChapterId, { readonly comp: string; readonly shift: string }>> = {
      'ban-than': {
        comp: isTt
          ? 'Đối chiếu hai hệ độc lập: nền bản mệnh trong Tử Vi Đẩu Số Toàn Thư và Nhật chủ Bát Tự cùng mở chiều thuận nâng đỡ, gia tăng độ tin cậy cho trục cốt cách.'
          : 'Đối chiếu độc lập hai hệ: trục Lai Nhân Cung – Phi Tứ Hóa của Bắc Phái và khí chất Nhật chủ Bát Tự đồng nhịp nâng đỡ nền bản mệnh.',
        shift: isTt
          ? 'Hướng thực hành: giữ vững nề nếp kỷ luật hợp cốt cách bản mệnh Toàn Thư, bồi đắp thực lực từng bước thay vì đổi hướng theo cảm hứng nhất thời.'
          : 'Hướng thực hành: bám sát trục Thể – Dụng từ Lai Nhân Cung, chủ động cầm lái những quyết sách cốt lõi và duy trì nhịp tự chủ nội lực xuyên suốt.',
      },
      nghe: {
        comp: isTt
          ? 'Soi chéo hai hệ độc lập: bố cục Quan Lộc theo Toàn Thư gặp đúng nhịp thuận từ trục Quan–Ấn Bát Tự, củng cố nền tảng phát triển đường nghề.'
          : 'Soi chéo hai hệ độc lập: chiều Phi Tứ Hóa quanh Quan Lộc của Bắc Phái đồng điệu với nguyệt lệnh Quan–Ấn bên Bát Tự trên đường nghề nghiệp.',
        shift: isTt
          ? 'Hướng thực hành: bám chắc sở trường chuyên môn nơi Quan Lộc Toàn Thư và dựng uy tín lâu dài qua từng chuẩn mực nghề nghiệp rõ ràng.'
          : 'Hướng thực hành: dẫn lực Phi Tứ Hóa tại Quan Lộc vào việc chốt gọn sản phẩm chuyên môn, đồng thời kiểm soát kỹ các điểm Tự Hóa giữa chặng.',
      },
      'tai-dien': {
        comp: isTt
          ? 'Kiểm chứng song hành hai hệ: cấu trúc Tài – Điền trong Toàn Thư cùng chiều nâng đỡ với sức gánh Tài tinh bên Bát Tự, ủng hộ nhịp tích sản bền gốc.'
          : 'Kiểm chứng song hành hai hệ: mạch Phi Tứ Hóa trục Tài – Điền và Lai Nhân Cung trong Bắc Phái đồng quy với nền Tài tinh Bát Tự về khả năng giữ của.',
        shift: isTt
          ? 'Hướng thực hành: lấy thế an cư của Điền Trạch làm gốc tích sản Toàn Thư, giữ sổ sách thu – chi rõ ràng và ưu tiên kênh bền vững.'
          : 'Hướng thực hành: quản trị dòng tiền theo nguyên tắc thu tàng Lục Nội Cung, rà chặt chiều Phi Lộc – Phi Kỵ trước mỗi quyết định dịch chuyển vốn.',
      },
      'tinh-cam': {
        comp: isTt
          ? 'Đối chiếu độc lập hai hệ: cung Phu Thê theo Toàn Thư hòa nhịp với tín hiệu chi ngày Bát Tự, tạo nền tảng thuận lợi cho sự gắn bó lâu dài.'
          : 'Đối chiếu độc lập hai hệ: dòng Phi Tứ Hóa quanh Phu Thê của Bắc Phái đồng điệu với tín hiệu chi ngày Bát Tự trên mạch gia đạo.',
        shift: isTt
          ? 'Hướng thực hành: bồi đắp sự ấm áp nơi cung Phu Thê Toàn Thư bằng nhịp trò chuyện chân thành và phân công việc chung minh bạch.'
          : 'Hướng thực hành: nuôi dưỡng mạch giao cảm Ngã Cung – Tha Cung quanh Phu Thê bằng hành động hồi đáp thiết thực và giữ ranh giới công – tư rõ ràng.',
      },
      'theo-nam': {
        comp: isTt
          ? `Soi chéo hai trục thời vận: Đại Hạn – Lưu Niên theo Toàn Thư đồng hướng với Lưu Niên Bát Tự năm ${targetYear}, thuận cho việc chốt gọn ưu tiên lõi.`
          : `Soi chéo hai trục thời vận: Tứ Hóa Đại Vận – Lưu Niên của Bắc Phái đồng điệu với khí vận Lưu Niên Bát Tự năm ${targetYear}.`,
        shift: isTt
          ? `Hướng thực hành: nương đà thuận Đại Hạn – Lưu Niên Toàn Thư năm ${targetYear} để hoàn tất dứt điểm mục tiêu trọng tâm đã hoạch định.`
          : `Hướng thực hành: bám đúng điểm rơi Phi Lộc Đại Vận – Lưu Niên năm ${targetYear}, tập trung nguồn lực vào trục sinh hiệu quả cao nhất.`,
      },
      'tat-ach': {
        comp: `${schoolName} và Bát Tự cùng ghi nhận ${dirPhrase(schoolDir)}.`,
        shift: isTt ? 'Giữ nhịp sinh hoạt điều độ theo tiết khí bản mệnh.' : 'Điều hòa nhịp động – tĩnh theo trục Thể – Dụng Bắc Phái.',
      },
    };
    const item = byChapter[chapterId];
    return { comparisonSummaryVi: item.comp, practicalShiftVi: item.shift };
  }

  const kyDetailClause = bacPhaiKyDetailVi ? ` (${bacPhaiKyDetailVi})` : '';
  const diffByChapter: Readonly<Record<ReadingChapterId, { readonly comp: string; readonly shift: string }>> = {
    'ban-than': {
      comp: `Đối chiếu hai hệ độc lập trên nền bản mệnh: ${schoolName} nghiêng về ${dirPhrase(schoolDir)}, trong khi Bát Tự lại chỉ ${dirPhrase(baziDir)} — cần giữ song song hai góc nhìn.`,
      shift: isTt
        ? 'Hướng thực hành: tận dụng nền cốt cách Toàn Thư nhưng luôn chừa khoảng tĩnh tự rà soát trước các bước ngoặt lớn.'
        : 'Hướng thực hành: giữ vững trục Thể Lục Nội của Bắc Phái song song việc điều tiết nhịp độ khi hai hệ phản ánh hai sắc thái trái chiều.',
    },
    nghe: {
      comp: isTt
        ? `Soi chéo đường nghề giữa hai hệ: ${schoolName} cho thấy ${dirPhrase(schoolDir)} nơi Quan Lộc, còn Bát Tự lưu ý ${dirPhrase(baziDir)} — nên tiến từng nấc chắc.`
        : `Soi chéo đường nghề hai hệ: Bát Tự mở nền Quan–Ấn thuận lợi, nhưng Bắc Phái Phi Tinh ghi nhận điểm ma sát Kỵ ngay trên trục Quan Lộc${kyDetailClause} — hai lớp thông tin cần dung hòa thay vì đọc một chiều.`,
      shift: isTt
        ? 'Hướng thực hành: thử nghiệm bước mở rộng nghề nghiệp theo từng nấc ngắn, lấy chất lượng chuyên môn làm thước đo dung hòa hai hệ.'
        : 'Hướng thực hành: tận dụng đà thuận tổ chức của Bát Tự để dựng vị thế, nhưng siết kỷ luật rà soát văn bản, cam kết và chốt việc gọn nhằm hóa giải lực Tự Hóa Kỵ tại Quan Lộc.',
    },
    'tai-dien': {
      comp: isTt
        ? `Đối chiếu song hành mảng tài – điền: ${schoolName} nghiêng về ${dirPhrase(schoolDir)}, trong khi Bát Tự cảnh báo ${dirPhrase(baziDir)} — cần khóa chặt quỹ dự phòng.`
        : `Đối chiếu song hành mảng tài – điền: Bát Tự ủng hộ nền tích lũy ổn định, nhưng Bắc Phái Phi Tinh nổi rõ áp lực Kỵ trên trục Tài – Điền${kyDetailClause} — cần dung hòa giữa khả năng tạo thu và kỷ luật chống rò rỉ.`,
      shift: isTt
        ? 'Hướng thực hành: giữ tỷ trọng quỹ dự phòng vững và rà soát pháp lý – dòng tiền kỹ trước mọi quyết định tài sản khó đảo ngược.'
        : 'Hướng thực hành: dựa trên sức giữ của từ Bát Tự để tích sản đều, đồng thời đặt hạn mức chi chặt và kiểm soát sổ sách khế ước trước lực Kỵ phi nhập Tài Bạch.',
    },
    'tinh-cam': {
      comp: `Đối chiếu mạch gia đạo giữa hai hệ: ${schoolName} nghiêng về ${dirPhrase(schoolDir)}, còn chi ngày Bát Tự gợi ${dirPhrase(baziDir)} — nên giữ đối thoại chậm rãi.`,
      shift: isTt
        ? 'Hướng thực hành: làm chậm cam kết lớn và giữ thái độ ôn hòa tôn trọng khi hai phía phát sinh khác biệt.'
        : 'Hướng thực hành: phân định rành mạch áp lực công việc từ trục Quan – Phu khỏi không gian gia đạo, dùng sự minh bạch để hóa giải độ lệch hai hệ.',
    },
    'theo-nam': {
      comp: isTt
        ? `Soi chéo thời vận năm ${targetYear}: Đại Hạn – Lưu Niên Toàn Thư nghiêng về ${dirPhrase(schoolDir)}, trong khi Lưu Niên Bát Tự lại báo ${dirPhrase(baziDir)} — cần phân định rạch ròi đà mở cơ hội với kỷ luật phòng bị.`
        : `Soi chéo thời vận năm ${targetYear}: Tứ Hóa Đại Vận – Lưu Niên của Bắc Phái nghiêng về ${dirPhrase(schoolDir)}, trong khi Lưu Niên Bát Tự lại chỉ ${dirPhrase(baziDir)} — cần giữ song song hai lớp tham chiếu thay vì gộp một chiều.`,
      shift: isTt
        ? `Hướng thực hành: phân nhịp năm ${targetYear} theo bốn mùa, tranh thủ chặng cát tinh nhưng luôn chừa phương án phòng bị khi Bát Tự báo áp lực.`
        : `Hướng thực hành: bám mũi Phi Lộc làm hướng triển khai chính, đồng thời khóa chặt giới hạn tại các cung chịu Phi Kỵ và tiết giảm cường độ vào những tháng Bát Tự xung khắc.`,
    },
    'tat-ach': {
      comp: `${schoolName} và Bát Tự mang hai góc nhìn độc lập.`,
      shift: isTt ? 'Giữ nhịp nghỉ ngơi điều độ.' : 'Cân bằng nhịp động – tĩnh mỗi ngày.',
    },
  };
  const item = diffByChapter[chapterId];
  return { comparisonSummaryVi: item.comp, practicalShiftVi: item.shift };
}

function extractTuHoaSignatureKeys(sentence: string): string[] {
  const keys: string[] = [];
  const re =
    /(Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Tả Phụ|Tả Phù|Hữu Bật|Văn Xương|Văn Khúc)\s+(Ly Tâm|Hướng Tâm)\s+Tự Hóa\s+(Lộc|Quyền|Khoa|Kỵ)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sentence)) !== null) {
    keys.push(`${m[1]!.toLowerCase()}|${m[2]!.toLowerCase()}|${m[3]!.toLowerCase()}`);
  }
  return keys;
}

function polishComposedChapter(params: {
  readonly chapter: ChapterDocumentV2;
  readonly chapterPalaces: readonly TopicPalaceInput[];
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly primaryPalaceLabel: string;
  readonly annualPalaces: readonly TopicPalaceInput[];
  readonly silo: ReadingSiloId;
  readonly siloRules: readonly SiloMatchedRuleInput[];
  readonly bacPhaiContext: BacPhaiContextInput | undefined;
  readonly chartMeta: ReadingChartMetaInput;
  readonly bazi: TopicBaziInput | undefined;
  readonly timing: ReadingTimingContextInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly targetYear: number;
  readonly lunarYearStemVi?: string | undefined;
  readonly banThanBaziSummaryVi?: string | undefined;
  readonly ch4PracticalImplicationVi?: string | undefined;
}): ChapterDocumentV2 {
  const {
    chapter,
    chapterPalaces,
    allPalaces,
    primaryPalaceLabel,
    annualPalaces,
    silo,
    siloRules,
    bacPhaiContext,
    chartMeta,
    bazi,
    timing,
    palaceAgeByBranch,
    targetYear,
    lunarYearStemVi,
    banThanBaziSummaryVi,
    ch4PracticalImplicationVi,
  } = params;

  const polishCtx = {
    chapterId: chapter.id,
    silo,
    allPalaces,
    palaceAgeByBranch,
    nominalAge: timing?.nominalAge,
    daiHanStartAge: timing?.daiHanStartAge,
    daiHanEndAge: timing?.daiHanEndAge,
  };
  const polishText = (raw: string, isBaziText = false): string => {
    let next = polishEditorialVietnameseVi(raw, { ...polishCtx, isBaziText });
    if (silo === 'bac-phai-phi-tinh' && !isBaziText) {
      next = enforceBacPhaiProsePurity(next, allPalaces, palaceAgeByBranch);
    }
    return next;
  };

  let leadParagraphVi = polishText(chapter.leadParagraphVi);
  let practicalImplicationVi = polishText(chapter.practicalImplicationVi);
  let sections = chapter.sections
    ? chapter.sections.map((sec) => ({
        ...sec,
        headingVi: polishText(sec.headingVi),
        bodyVi: polishText(sec.bodyVi),
        ...(sec.highlightsVi
          ? {
              highlightsVi: sec.highlightsVi
                .map((h) => fixDq2BulletScopeTag(h, allPalaces))
                .map((h) => polishText(h))
                .filter(Boolean),
            }
          : {}),
      }))
    : undefined;

  // 1. Consecutive advice deduplication on practicalImplicationVi
  const impSentences = splitSentencesVi(practicalImplicationVi);
  if (impSentences.length > 1) {
    const keptImp: string[] = [impSentences[0]!];
    for (let i = 1; i < impSentences.length; i += 1) {
      const candidate = impSentences[i]!;
      const prev = keptImp[keptImp.length - 1]!;
      if (!areConsecutiveAdviceDuplicate(prev, candidate)) {
        keptImp.push(candidate);
      }
    }
    if (keptImp.length < impSentences.length) {
      practicalImplicationVi = keptImp.join(' ');
    }
  }

  // 1b. Reconcile Ch 1 (ban-than) practicalImplicationVi vs Lục Nội >= 3/0 in Bắc Phái Phi Tinh (distinct from Bullet #1!)
  if (silo === 'bac-phai-phi-tinh' && chapter.id === 'ban-than') {
    const ln = bacPhaiContext?.laiNhanCung;
    if (ln && ln.noiCungFlightCount >= 3 && ln.ngoaiCungFlightCount === 0) {
      const selfReliantLine =
        'Cả bốn mũi Tứ Hóa Sinh Niên đều tụ về Lục Nội Cung, nên con đường bền vững nhất là tự xây chuẩn mực và tự chủ nội lực thay vì trông chờ trợ lực từ bên ngoài.';
      const rawSents = splitSentencesVi(practicalImplicationVi);
      let replaced = false;
      const nextSents: string[] = [];
      for (const s of rawSents) {
        if (/môi trường rộng mở|giao thương|đối ngoại|hợp tác liên vùng/i.test(s)) {
          if (!replaced) {
            nextSents.push(selfReliantLine);
            replaced = true;
          }
        } else {
          nextSents.push(s);
        }
      }
      if (!replaced && !/Lục Nội[^.\n]*(?:tự chủ|tự thân|nội lực|bên trong)|(?:tự chủ|tự thân|nội lực|bên trong)[^.\n]*Lục Nội/i.test(practicalImplicationVi)) {
        nextSents.push(selfReliantLine);
      }
      practicalImplicationVi = polishText(nextSents.join(' '));
    }
  }

  // 2. Replace banned verbatim cloned bullets + deduplicate guidanceBulletsVi using chart-bound synthesis
  //    For Bắc Phái Phi Tinh, decouple ALL 6 chapters into authentic Lai Nhân Cung / Tự Hóa / Phi Cung guidance!
  let guidanceBulletsVi = chapter.guidanceBulletsVi
    ? chapter.guidanceBulletsVi.map((b) => polishText(b)).filter(Boolean)
    : undefined;
  if (silo === 'bac-phai-phi-tinh') {
    guidanceBulletsVi = buildBacPhaiGuidanceBullets({
      chapterId: chapter.id,
      chapterPalaces,
      allPalaces,
      bacPhaiContext,
      timing,
      chartMeta,
      palaceAgeByBranch,
      targetYear,
    })
      .map((b) => polishText(b))
      .filter(Boolean);
  } else if (guidanceBulletsVi && guidanceBulletsVi.length >= 1) {
    const fallbackPool = buildChartBoundGuidancePool({
      chapterId: chapter.id,
      palaces: chapterPalaces,
      allPalaces,
      primaryPalaceLabel,
      silo,
      timing,
      chartMeta,
      bazi,
      bacPhaiContext,
      targetYear,
    }).map((fb) => polishText(fb));

    const outBullets: string[] = [];
    for (let i = 0; i < guidanceBulletsVi.length; i += 1) {
      const candidate = guidanceBulletsVi[i]!;
      const banned = isBannedClonedAdvice(candidate);
      const dupWithEarlier = outBullets.some((existing) => areConsecutiveAdviceDuplicate(existing, candidate));
      if (!banned && !dupWithEarlier) {
        outBullets.push(candidate);
      } else {
        const nextOriginal = guidanceBulletsVi[i + 1];
        const replacement =
          fallbackPool.find(
            (fb) =>
              !outBullets.some((existing) => areConsecutiveAdviceDuplicate(existing, fb)) &&
              (!nextOriginal || !areConsecutiveAdviceDuplicate(fb, nextOriginal)),
          ) ??
          fallbackPool.find(
            (fb) => !outBullets.some((existing) => normalizeForSimilarityVi(existing) === normalizeForSimilarityVi(fb)),
          );
        outBullets.push(replacement ?? (banned ? fallbackPool[0]! : candidate));
      }
    }
    guidanceBulletsVi = outBullets;
  }

  // 3. Axis 4 BaZi refinement + double "đều độc lập" echo guard + Multi-school alignment restoration & variation
  let cleanedBaziBlock = refineChapterBaziBlock({
    chapterId: chapter.id,
    baziBlock: dedupeBaziDoubleIndependentEcho(chapter.baziBlock),
    bazi,
    timing,
    targetYear,
    banThanBaziSummaryVi,
    chapterPalaces,
  });
  if (cleanedBaziBlock && silo !== 'nam-phai' && chapter.id !== 'tat-ach') {
    let nextVerdict = cleanedBaziBlock.verdict;
    let nextVerdictLabel = cleanedBaziBlock.verdictLabelVi;
    let nextTuviDir = cleanedBaziBlock.tuviDirection;
    const baziDir = cleanedBaziBlock.baziDirection;

    // Restore explicit Cùng hướng / Khác hướng in bac-phai-phi-tinh when baziDirection is decisive
    let bacPhaiKyDetailVi: string | undefined;
    if (
      silo === 'bac-phai-phi-tinh' &&
      nextVerdict === 'thieu_can_cu' &&
      (baziDir === 'steady' || baziDir === 'friction')
    ) {
      const bpDir = computeBacPhaiChapterDirection({
        chapterId: chapter.id,
        chapterPalaces,
        siloRules,
        bacPhaiContext,
        timing,
      });
      if (bpDir !== 'undetermined') {
        nextTuviDir = bpDir;
        const isSame = bpDir === baziDir;
        nextVerdict = isSame ? 'cung_huong' : 'khac_huong';
        nextVerdictLabel = isSame ? 'Cùng hướng' : 'Khác hướng';
        const upgradedLeadLine = isSame
          ? chapter.id === 'nghe'
            ? 'Đối chiếu độc lập sang Tứ Trụ ghi nhận đường nghề hai hệ Cùng hướng.'
            : chapter.id === 'tai-dien'
              ? 'Soi chéo sang Tứ Trụ xác nhận trục Tài – Điền và Tài tinh Bát Tự ở thế Cùng hướng.'
              : `Đối chiếu độc lập với Bát Tự ghi nhận nhịp Cùng hướng cho mảng này.`
          : chapter.id === 'theo-nam'
            ? `Giữa vận trình Phi Tứ Hóa năm ${targetYear} và Lưu Niên Bát Tự xuất hiện nhịp Khác hướng — phần đối chiếu bên dưới tách rõ từng chiều lực.`
            : 'Soi chéo sang Tứ Trụ ghi nhận độ lệch Khác hướng — cần đặt song song hai lớp tham chiếu.';
        leadParagraphVi = leadParagraphVi.replace(
          /(?:Mục Tứ Trụ đi kèm[^.]+|Mục Bát Tự đi kèm[^.]+|Mục đối chiếu Bát Tự bổ sung[^.]+|Phần Bát Tự bên dưới[^.]+|Song song đó, Tứ Trụ[^.]+|Song song với hạn Tử Vi[^.]+)\./i,
          upgradedLeadLine,
        );
      }
    }

    // Calibrate Bắc Phái Ch 2 / Ch 3 cross-check verdict when active Tự Hóa Kỵ / Phi Kỵ hits primary palace while Bát Tự is favorable
    if (
      silo === 'bac-phai-phi-tinh' &&
      (chapter.id === 'nghe' || chapter.id === 'tai-dien') &&
      baziDir === 'steady' &&
      bacPhaiContext
    ) {
      const primaryPal = chapterPalaces[0];
      if (primaryPal) {
        const primarySelfKy = (bacPhaiContext.selfTransforms ?? []).find(
          (st) => st.branchIndex === primaryPal.branchIndex && st.transform === 'Hóa Kỵ',
        );
        const menhInboundKy = (bacPhaiContext.outboundFlights ?? []).find(
          (f) =>
            f.fromPalaceName === 'Mệnh' &&
            f.targetBranchIndex === primaryPal.branchIndex &&
            f.transform === 'Hóa Kỵ',
        );
        const dhKyHit = timing?.daiHanSihua?.find((t) => {
          if (t.transformVi !== 'Hóa Kỵ') return false;
          const bIdx = t.branchIndex ?? allPalaces.find((p) => p.palaceName === t.palaceName)?.branchIndex;
          return bIdx !== undefined && (bIdx === primaryPal.branchIndex || getXungChieuIndex(bIdx) === primaryPal.branchIndex);
        });
        const kyNotes: string[] = [];
        if (primarySelfKy) {
          const baseKy = formatNamedSelfTransformPhrase(primarySelfKy, bacPhaiContext.outboundFlights ?? [], allPalaces);
          const dirKy =
            primarySelfKy.kind === 'huong_tam'
              ? formatHuongTamDirectionVi(
                  primaryPal.palaceName,
                  primaryPal.branchIndex,
                  primarySelfKy.transform,
                  allPalaces,
                  palaceAgeByBranch,
                )
              : undefined;
          kyNotes.push(dirKy ? `${baseKy} (${dirKy}) tại ${primaryPal.palaceName}` : `${baseKy} tại ${primaryPal.palaceName}`);
        }
        if (menhInboundKy) {
          kyNotes.push(`Mệnh phi ${menhInboundKy.starName} Hóa Kỵ nhập ${primaryPal.palaceName}`);
        }
        if (dhKyHit) {
          kyNotes.push(`Đại Vận phi ${dhKyHit.starName} Hóa Kỵ tác động trục ${primaryPal.palaceName}`);
        }
        if (kyNotes.length > 0) {
          bacPhaiKyDetailVi = kyNotes.slice(0, 2).join(' cùng ');
          nextTuviDir = 'friction';
          nextVerdict = 'khac_huong';
          nextVerdictLabel = 'Khác hướng — cần dung hòa';
          leadParagraphVi = leadParagraphVi.replace(
            /(?:Dấu hiệu Quan–Ấn Bát Tự[^.]+Cùng hướng|Cả cung Quan Lộc[^.]+Cùng hướng|Đối chiếu độc lập sang Tứ Trụ[^.]+Cùng hướng|Soi chéo sang Tứ Trụ[^.]+Cùng hướng)\./i,
            'Đối chiếu độc lập với Bát Tự ghi nhận hai chiều cần dung hòa giữa nền thuận Tứ Trụ và điểm Kỵ Phi Tinh.',
          );
        }
      }
    }

    // Vary comparisonSummaryVi per chapter domain for BOTH toan-thu and bac-phai-phi-tinh!
    if (
      (nextVerdict === 'cung_huong' || nextVerdict === 'khac_huong') &&
      (nextTuviDir === 'steady' || nextTuviDir === 'friction') &&
      (baziDir === 'steady' || baziDir === 'friction')
    ) {
      const varied = buildVariedSchoolBaziComparisonVi({
        chapterId: chapter.id,
        silo,
        isSame: nextVerdict === 'cung_huong',
        schoolDir: nextTuviDir,
        baziDir,
        targetYear,
        bacPhaiKyDetailVi,
      });
      cleanedBaziBlock = {
        ...cleanedBaziBlock,
        verdict: nextVerdict,
        verdictLabelVi: nextVerdictLabel,
        tuviDirection: nextTuviDir,
        comparisonSummaryVi: varied.comparisonSummaryVi,
        practicalShiftVi: varied.practicalShiftVi,
      };
    }
  }
  if (cleanedBaziBlock) {
    cleanedBaziBlock = {
      ...cleanedBaziBlock,
      summaryVi: polishText(cleanedBaziBlock.summaryVi, true),
      ...(cleanedBaziBlock.comparisonSummaryVi
        ? { comparisonSummaryVi: polishText(cleanedBaziBlock.comparisonSummaryVi, true) }
        : {}),
      practicalShiftVi: polishText(cleanedBaziBlock.practicalShiftVi, true),
      ...(cleanedBaziBlock.dieuHauNoteVi
        ? { dieuHauNoteVi: polishText(cleanedBaziBlock.dieuHauNoteVi, true) }
        : {}),
    };
  }

  // 3b. Restore cultural-only Thể–Dụng practicalImplicationVi on Bắc Phái Ch5 (0 medical terms!)
  if (silo === 'bac-phai-phi-tinh' && chapter.id === 'tat-ach') {
    practicalImplicationVi = polishText(
      buildBacPhaiTatAchPracticalImplicationVi({
        tatAchPalace: chapterPalaces[0],
        bacPhaiContext,
        chartMeta,
      }),
    );
  }

  // 3c. KILL Ch4 -> Ch6 practicalImplicationVi clone across ALL 3 schools!
  if (chapter.id === 'theo-nam') {
    const clonedFromCh4 =
      Boolean(ch4PracticalImplicationVi) &&
      (normalizeForSimilarityVi(practicalImplicationVi) === normalizeForSimilarityVi(ch4PracticalImplicationVi!) ||
        computeTokenJaccardVi(practicalImplicationVi, ch4PracticalImplicationVi!) >= 0.65);
    if (silo !== 'nam-phai' || clonedFromCh4 || !practicalImplicationVi.trim()) {
      practicalImplicationVi = polishText(
        buildDedicatedTheoNamPracticalImplicationVi({
          silo,
          allPalaces,
          timing,
          baziBlock: cleanedBaziBlock,
          bacPhaiContext,
          targetYear,
        }),
      );
    }
  }

  // 4. Ch 6 star priority guard & meta-callout cleanup
  if (chapter.id === 'theo-nam') {
    const primaryAnnual = annualPalaces[0];
    const majorLabel =
      primaryAnnual && !primaryAnnual.voChinhDieu && primaryAnnual.majorStars.length > 0
        ? primaryAnnual.majorStars.map((s) => s.name).join(' – ')
        : undefined;
    const dhLabel = timing?.daiHanPalaceName
      ? `Đại vận ${timing.daiHanPalaceName}${majorLabel ? ` (${majorLabel})` : ''}`
      : `vận trình năm ${targetYear}`;
    if (/Sắc thái chủ đạo[^.\n]*Tướng Quân|Tướng Quân nhập hạn/i.test(leadParagraphVi)) {
      const leadSents = splitSentencesVi(leadParagraphVi);
      const filteredLead = leadSents.filter(
        (s) => !/Sắc thái chủ đạo[^.\n]*Tướng Quân|Tướng Quân nhập hạn/i.test(s),
      );
      const lnLabel = timing?.luuNienPalaceName
        ? ` kết nối Lưu Niên cung ${timing.luuNienPalaceName}${timing.luuNienBranchVi ? ` (${timing.luuNienBranchVi})` : ''}`
        : '';
      const replacementLead = polishText(
        `Trọng tâm vận trình đặt trên nền ${dhLabel}${lnLabel}, cần đọc chính tinh và thế Tứ Hóa chủ trục trước khi xét thêm sắc thái phụ.`,
      );
      leadParagraphVi = [...filteredLead, replacementLead].join(' ');
    }
    if (sections && sections.length > 0) {
      sections = sections.map((sec) => {
        if (!/Tướng Quân/i.test(sec.headingVi)) return sec;
        return {
          ...sec,
          headingVi: polishText(`Trọng tâm ${dhLabel} và các sao kích hoạt năm ${targetYear}`),
        };
      });
    }
  }

  // 5. Bắc Phái Phi Tinh: ensure siloRules are rendered WITHOUT duplicating Tự Hóa sentences + reconcile Văn Xương on Ch4!
  if (silo === 'bac-phai-phi-tinh' && chapter.id !== 'tat-ach' && sections && sections.length >= 2) {
    const seenTuHoaKeys = new Set<string>(extractTuHoaSignatureKeys(leadParagraphVi));
    const seenSentenceNorms = new Set<string>(
      splitSentencesVi(leadParagraphVi).map((s) => normalizeForSimilarityVi(s)),
    );

    // First deduplicate existing sections[0..n] against leadParagraphVi & earlier sentences
    sections = sections.map((sec) => {
      const sents = splitSentencesVi(sec.bodyVi);
      const kept: string[] = [];
      for (const s of sents) {
        const norm = normalizeForSimilarityVi(s);
        if (norm && seenSentenceNorms.has(norm)) continue;
        const tuHoaKeys = extractTuHoaSignatureKeys(s);
        if (tuHoaKeys.length > 0 && tuHoaKeys.every((k) => seenTuHoaKeys.has(k))) continue;
        if (norm) seenSentenceNorms.add(norm);
        for (const k of tuHoaKeys) seenTuHoaKeys.add(k);
        kept.push(s);
      }
      return { ...sec, bodyVi: kept.join(' ').trim() };
    });

    // Inject any genuinely missing siloRules (NEVER re-injecting a Tự Hóa already present in the chapter!)
    const combinedBody = `${leadParagraphVi} ${sections.map((s) => s.bodyVi).join(' ')}`;
    const missingRuleProse: string[] = [];
    for (const rule of siloRules) {
      const cleanClaim = polishText(rule.claimVi);
      if (!cleanClaim) continue;
      const claimNorm = normalizeForSimilarityVi(cleanClaim);
      if (claimNorm && seenSentenceNorms.has(claimNorm)) continue;
      const tuHoaKeys = extractTuHoaSignatureKeys(cleanClaim);
      if (tuHoaKeys.length > 0 && tuHoaKeys.every((k) => seenTuHoaKeys.has(k))) continue;
      const keyProbe =
        rule.ruleId === 'BP-PHI-LNC' || rule.ruleId.startsWith('BP-PHI-LNC-')
          ? 'Lai Nhân Cung'
          : firstCleanSentence(cleanClaim, 8).slice(0, 32);
      if (keyProbe && !combinedBody.includes(keyProbe)) {
        missingRuleProse.push(finalizeBalancedSentence(cleanClaim));
        if (claimNorm) seenSentenceNorms.add(claimNorm);
        for (const k of tuHoaKeys) seenTuHoaKeys.add(k);
      }
    }
    if (missingRuleProse.length > 0) {
      const injectCore = missingRuleProse.slice(0, 2).join(' ');
      const injectInter = missingRuleProse.slice(2, 4).join(' ');
      sections = sections.map((sec, idx) => {
        if (idx === 0 && injectCore) {
          return {
            ...sec,
            bodyVi: polishText(`${sec.bodyVi} ${injectCore}`.trim()),
          };
        }
        if (idx === 1 && injectInter) {
          return {
            ...sec,
            bodyVi: polishText(`${sec.bodyVi} ${injectInter}`.trim()),
          };
        }
        return sec;
      });
    }

    // Reconcile Văn Xương on Phu Thê (Ch4) when Văn Xương has Ly Tâm Tự Hóa Kỵ from Quan Lộc clashing into Phu Thê
    if (chapter.id === 'tinh-cam') {
      const hasVanXuongKyClash = (bacPhaiContext?.selfTransforms ?? []).some(
        (st) =>
          st.palaceName === 'Quan Lộc' &&
          st.starName === 'Văn Xương' &&
          st.transform === 'Hóa Kỵ',
      );
      if (hasVanXuongKyClash) {
        sections = sections.map((sec) => {
          if (!/trợ lực nhờ Văn Xương/i.test(sec.bodyVi)) return sec;
          const reconciled = sec.bodyVi.replace(
            /Lớp phụ tinh trên trục nghiêng hẳn về chiều trợ lực nhờ Văn Xương[^.]*\./gi,
            'Văn Xương trên trục đối cung mang sắc thái văn nhã nhưng đang chịu Ly Tâm Tự Hóa Kỵ từ Quan Lộc xung chiếu, nên cần giữ lời ăn tiếng nói rõ ràng để tránh hiểu lầm khi công việc căng thẳng.',
          );
          return { ...sec, bodyVi: polishText(reconciled) };
        });
      }
    }

    // Bắc Phái Ch 6: guarantee Lộc–Kỵ giao chiến + xung Lai Nhân Cung + LN Hóa Kỵ opposite xung when omitted upstream
    if (chapter.id === 'theo-nam' && timing) {
      const combinedNow = `${leadParagraphVi} ${sections.map((s) => s.bodyVi).join(' ')}`;
      const ln = bacPhaiContext?.laiNhanCung;
      const bmLoc = timing.banMenhSihua?.find((t) => t.transformVi === 'Hóa Lộc');
      const bmKy = timing.banMenhSihua?.find((t) => t.transformVi === 'Hóa Kỵ');
      const dhLoc = timing.daiHanSihua?.find((t) => t.transformVi === 'Hóa Lộc');
      const dhKy = timing.daiHanSihua?.find((t) => t.transformVi === 'Hóa Kỵ');
      const lnKy = timing.luuNienSihua?.find((t) => t.transformVi === 'Hóa Kỵ');
      const resolveBr = (t?: ReadingSihuaTransformInput) =>
        t?.branchIndex ?? allPalaces.find((p) => p.palaceName === t?.palaceName)?.branchIndex;

      const dhLocBr = resolveBr(dhLoc);
      const bmKyBr = resolveBr(bmKy);
      const dhKyBr = resolveBr(dhKy);
      const bmLocBr = resolveBr(bmLoc);
      const hasLkClash =
        (dhLoc && bmKy && dhLocBr !== undefined && dhLocBr === bmKyBr) ||
        (dhKy && bmLoc && dhKyBr !== undefined && dhKyBr === bmLocBr);
      const dhKyXungLnc = Boolean(
        ln && dhKy && dhKyBr !== undefined && getXungChieuIndex(dhKyBr) === ln.primaryBranchIndex,
      );

      if (
        (hasLkClash || dhKyXungLnc) &&
        (!/Lộc\s*[–-]\s*Kỵ\s+giao\s+chiến/i.test(combinedNow) || (dhKyXungLnc && !/xung[^.\n]*Lai Nhân Cung/i.test(combinedNow)))
      ) {
        const clashBits: string[] = [];
        if (hasLkClash && !/Lộc\s*[–-]\s*Kỵ\s+giao\s+chiến/i.test(combinedNow)) {
          const locP = dhLoc && bmKy && dhLocBr === bmKyBr ? dhLoc : bmLoc!;
          const kyP = dhLoc && bmKy && dhLocBr === bmKyBr ? bmKy : dhKy!;
          clashBits.push(
            `Thế Lộc–Kỵ giao chiến kích hoạt tại ${locP.palaceName ?? locP.branchVi ?? 'cung hạn'} (${locP.starName} Hóa Lộc gặp ${kyP.starName} Hóa Kỵ)`,
          );
        }
        if (dhKyXungLnc && ln && dhKy && !/xung[^.\n]*Lai Nhân Cung/i.test(combinedNow)) {
          clashBits.push(
            `${dhKy.starName} Hóa Kỵ Đại Vận tại ${dhKy.palaceName} (${dhKy.branchVi ?? ''}) xung trực diện Lai Nhân Cung ${ln.primaryPalaceName} (${ln.primaryBranchVi})`,
          );
        }
        if (clashBits.length > 0 && sections[1]) {
          const extraCol = polishText(`${clashBits.join('; ')}.`);
          sections = sections.map((sec, idx) =>
            idx === 1 ? { ...sec, bodyVi: polishText(`${sec.bodyVi} ${extraCol}`.trim()) } : sec,
          );
        }
      }

      const lnKyBr = resolveBr(lnKy);
      const lnKyOpp = lnKyBr !== undefined ? allPalaces.find((p) => p.branchIndex === getXungChieuIndex(lnKyBr)) : undefined;
      const afterColText = `${leadParagraphVi} ${sections.map((s) => s.bodyVi).join(' ')}`;
      if (
        lnKy &&
        lnKyOpp &&
        !new RegExp(`xung[^.\\n]*${lnKyOpp.palaceName}|${lnKyOpp.palaceName}[^.\\n]*xung`, 'i').test(afterColText)
      ) {
        const lnKySent =
          lnKy.palaceName === 'Tật Ách'
            ? `Lưu Niên ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập Tật Ách (${allPalaces.find((p) => p.branchIndex === lnKyBr)?.branchVi ?? ''}), xung ${lnKyOpp.palaceName} (${lnKyOpp.branchVi}), nhắc giữ nhịp sinh hoạt điều độ và rà kỹ hồ sơ.`
            : `Lưu Niên ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập ${lnKy.palaceName ?? ''}, xung ${lnKyOpp.palaceName} (${lnKyOpp.branchVi}).`;
        const targetIdx = sections.length >= 3 ? 2 : 1;
        sections = sections.map((sec, idx) =>
          idx === targetIdx ? { ...sec, bodyVi: polishText(`${sec.bodyVi} ${lnKySent}`.trim()) } : sec,
        );
      }

      // Surface Hữu Bật / Tả Phụ when seated in active Lưu Niên or Đại Vận palace on Bắc Phái Ch 6!
      const lnBranchIdx = timing.luuNienPalaceBranch;
      const dhBranchIdx = timing.daiHanPalaceBranch;
      const lnPalObj = lnBranchIdx != null ? allPalaces.find((p) => p.branchIndex === lnBranchIdx) : undefined;
      const dhPalObj = dhBranchIdx != null ? allPalaces.find((p) => p.branchIndex === dhBranchIdx) : undefined;
      const activeCoreAuxTag = (pal: TopicPalaceInput | undefined): string[] =>
        pal
          ? pal.minorStars
              .filter((s) => s.name === 'Hữu Bật' || s.name === 'Tả Phụ' || s.name === 'Tả Phù')
              .map((s) => (s.name === 'Tả Phù' ? 'Tả Phụ' : s.name))
          : [];
      const lnCoreAux = activeCoreAuxTag(lnPalObj);
      const dhCoreAux = activeCoreAuxTag(dhPalObj);
      const ch6FullNow = `${leadParagraphVi} ${sections.map((s) => s.bodyVi).join(' ')}`;
      const auxAdditions: string[] = [];
      if (lnPalObj && lnCoreAux.length > 0 && !lnCoreAux.every((n) => ch6FullNow.includes(n))) {
        const lnStemVi = palaceAgeByBranch?.[lnPalObj.branchIndex]?.stemVi;
        auxAdditions.push(
          `Lưu Niên ${targetYear} đóng tại ${lnPalObj.palaceName} (${lnStemVi ? `${lnStemVi} ` : ''}${lnPalObj.branchVi}) có ${lnCoreAux.join(' – ')} đồng tọa, tăng độ trợ lực phối hợp quanh trục vận năm`,
        );
      }
      if (
        dhPalObj &&
        dhPalObj.branchIndex !== lnPalObj?.branchIndex &&
        dhCoreAux.length > 0 &&
        !dhCoreAux.every((n) => ch6FullNow.includes(n))
      ) {
        const dhStemVi = timing.daiHanStemVi ?? palaceAgeByBranch?.[dhPalObj.branchIndex]?.stemVi;
        auxAdditions.push(
          `Đại Vận tại ${dhPalObj.palaceName} (${dhStemVi ? `${dhStemVi} ` : ''}${dhPalObj.branchVi}) có ${dhCoreAux.join(' – ')} đồng tọa hỗ trợ triển khai dài hạn`,
        );
      }
      if (auxAdditions.length > 0 && sections[2]) {
        sections = sections.map((sec, idx) =>
          idx === 2 ? { ...sec, bodyVi: polishText(`${sec.bodyVi} ${auxAdditions.join('; ')}.`.trim()) } : sec,
        );
      }

      // Replace mirrored / Tam Hợp Song Lộc Ch 6 highlights with authentic Bắc Phái 1–7 Phi Hóa convergence bullets!
      if (sections[1]) {
        const bpHighlights: string[] = [];
        const dhStemTag = timing.daiHanStemVi ? ` can ${timing.daiHanStemVi}` : '';
        if (dhLoc && dhLoc.palaceName) {
          const hitBmKy = bmKy && dhLocBr !== undefined && bmKyBr === dhLocBr;
          bpHighlights.push(
            hitBmKy
              ? `Đại Vận${dhStemTag} phi ${dhLoc.starName} Hóa Lộc nhập ${dhLoc.palaceName} — giao chiến cùng ${bmKy!.starName} Hóa Kỵ Sinh Niên.`
              : `Đại Vận${dhStemTag} phi ${dhLoc.starName} Hóa Lộc nhập ${dhLoc.palaceName} (${dhLoc.branchVi ?? ''}), mở nguồn lực chủ lực 10 năm.`,
          );
        }
        if (dhKy && dhKy.palaceName) {
          const dhKyOpp = dhKyBr !== undefined ? allPalaces.find((p) => p.branchIndex === getXungChieuIndex(dhKyBr)) : undefined;
          const isXungLnc = Boolean(ln && dhKyOpp && dhKyOpp.branchIndex === ln.primaryBranchIndex);
          bpHighlights.push(
            isXungLnc
              ? `Đại Vận${dhStemTag} phi ${dhKy.starName} Hóa Kỵ nhập ${dhKy.palaceName} — xung thẳng Lai Nhân Cung ${ln!.primaryPalaceName} (${ln!.primaryBranchVi}).`
              : `Đại Vận${dhStemTag} phi ${dhKy.starName} Hóa Kỵ nhập ${dhKy.palaceName}${dhKyOpp ? `, xung đối cung ${dhKyOpp.palaceName}` : ''}.`,
          );
        }
        if (lnKy && lnKy.palaceName) {
          bpHighlights.push(
            `Lưu Niên ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập ${lnKy.palaceName}${lnKyOpp ? `, xung đối cung ${lnKyOpp.palaceName} (${lnKyOpp.branchVi})` : ''}.`,
          );
        }
        // Only emit Song Lộc convergence if two Lộc layers genuinely sit on the SAME palace or 1–7 OPPOSITE palace (NEVER Tam Hợp!)
        const lnLoc = timing.luuNienSihua?.find((t) => t.transformVi === 'Hóa Lộc');
        const lnLocBr = resolveBr(lnLoc);
        const is17 = (a: number | undefined, b: number | undefined) =>
          a !== undefined && b !== undefined && (a === b || getXungChieuIndex(a) === b);
        if (bmLoc && dhLoc && is17(bmLocBr, dhLocBr)) {
          bpHighlights.push(
            `Điệp Lộc trục 1–7: ${bmLoc.starName} Hóa Lộc Sinh Niên phối ${dhLoc.starName} Hóa Lộc Đại Vận tại trục ${dhLoc.palaceName ?? ''}.`,
          );
        } else if (dhLoc && lnLoc && is17(dhLocBr, lnLocBr)) {
          bpHighlights.push(
            `Điệp Lộc trục 1–7: ${dhLoc.starName} Hóa Lộc Đại Vận phối ${lnLoc.starName} Hóa Lộc Lưu Niên ${targetYear} tại trục ${lnLoc.palaceName ?? ''}.`,
          );
        } else if (bmLoc && lnLoc && is17(bmLocBr, lnLocBr)) {
          bpHighlights.push(
            `Điệp Lộc trục 1–7: ${bmLoc.starName} Hóa Lộc Sinh Niên phối ${lnLoc.starName} Hóa Lộc Lưu Niên ${targetYear} tại trục ${lnLoc.palaceName ?? ''}.`,
          );
        }
        if (bpHighlights.length > 0) {
          sections = sections.map((sec, idx) =>
            idx === 1
              ? { ...sec, highlightsVi: bpHighlights.slice(0, 3).map((h) => polishText(h)).filter(Boolean) }
              : sec,
          );
        }
      }
    }

    // Also ensure core section body is never empty after stripping leaked Tam Hợp/Tuần-Triệt sentences
    if (!sections[0]!.bodyVi.trim()) {
      const p0 = chapterPalaces[0];
      const coreFallback = p0
        ? `Xét theo Bắc Phái Phi Tinh, cung ${p0.palaceName} (${p0.branchVi}) mang trục ${summarizePalaceStarSignature(p0, allPalaces, silo)}, lấy chiều Phi Tứ Hóa và Tự Hóa làm căn cứ chuyển động chính.`
        : `Xét theo Bắc Phái Phi Tinh, trục cung lấy chiều Phi Tứ Hóa và Tự Hóa làm căn cứ chuyển động chính.`;
      sections = sections.map((sec, idx) =>
        idx === 0 ? { ...sec, bodyVi: polishText(coreFallback) } : sec,
      );
    }
  }

  // 5b. Ch 5 (tat-ach) Multi-School Precision: 1 crisp disclaimer, <= 1 "18 sao cốt lõi" in Ch 5, 1x Tuần Trung, rich school-specific Timing!
  if (chapter.id === 'tat-ach' && (silo === 'toan-thu' || silo === 'bac-phai-phi-tinh') && sections && sections.length >= 3) {
    const tatPal = chapterPalaces[0] ?? allPalaces.find((p) => p.palaceName === 'Tật Ách');

    // Strip redundant Lead non-medical boundary sentence (keep ONLY culturalScopeNoteVi as the sole Ch 5 disclaimer!)
    const leadSents = splitSentencesVi(leadParagraphVi);
    const cleanedLeadSents = leadSents.filter(
      (s) =>
        !/hoàn toàn tách khỏi đánh giá cơ quan|không mang ý nghĩa nhận định sức khỏe|tuyệt đối không suy diễn sang tình trạng thể chất|không thay thế hay hàm ý nhận định về thể trạng|hoàn toàn không phải đánh giá thể trạng|không mang tính y khoa hay nhận định cơ thể|chỉ xét 18 sao cốt lõi của Bắc Phái Phi Tinh/i.test(
          s,
        ),
    );
    let nextLead = cleanedLeadSents.join(' ').trim();
    if (silo === 'bac-phai-phi-tinh') {
      nextLead = nextLead
        .replace(/,\s*thuộc hệ 18 sao cốt lõi có\s+/gi, ' tọa ')
        .replace(/;\s*phụ tinh thuộc hệ 18 sao cốt lõi:\s*/gi, ', đồng tọa trợ tinh ');
    } else {
      // Toàn Thư: strip duplicate "Bản cung có Tuần Trung án ngữ trên bàn số." when already named in sentence 1
      if (/Tuần Trung|Triệt Lộ/i.test(cleanedLeadSents[0] ?? '')) {
        nextLead = cleanedLeadSents
          .filter((s, idx) => idx === 0 || !/^Bản cung có (?:Tuần Trung|Triệt Lộ)/i.test(s.trim()))
          .join(' ')
          .trim();
      }
    }
    if (nextLead) leadParagraphVi = polishText(nextLead);

    // Dedupe "18 sao cốt lõi" (BP) and duplicate "Tuần Trung" (TT) in tat-ach-core + Bát Tự summary
    if (silo === 'bac-phai-phi-tinh') {
      sections = sections.map((sec, idx) =>
        idx === 0
          ? {
              ...sec,
              bodyVi: polishText(
                sec.bodyVi
                  .replace(/Xét trục 18 sao cốt lõi của Bắc Phái tại/gi, 'Xét trục Bắc Phái Phi Tinh tại')
                  .replace(/\s+trong hệ 18 sao cốt lõi/gi, ''),
              ),
            }
          : sec,
      );
      if (cleanedBaziBlock) {
        cleanedBaziBlock = {
          ...cleanedBaziBlock,
          summaryVi: polishText(
            cleanedBaziBlock.summaryVi.replace(/Đặt hệ 18 sao cốt lõi cạnh/gi, 'Đặt tọa độ sao Bắc Phái cạnh'),
            true,
          ),
        };
      }
    } else if (/Tuần Trung|Triệt Lộ/i.test(leadParagraphVi)) {
      sections = sections.map((sec, idx) =>
        idx === 0
          ? {
              ...sec,
              bodyVi: polishText(
                sec.bodyVi
                  .replace(/,\s*có\s+Tuần Trung(?:\s+và\s+Triệt Lộ)?(?=,|\.)/gi, '')
                  .replace(/,\s*có\s+Triệt Lộ(?=,|\.)/gi, ''),
              ),
            }
          : sec,
      );
    }

    // Build rich, zero-medical, school-distinct Ch 5 Timing section (sections[2])
    if (tatPal && timing) {
      const tatIdx = tatPal.branchIndex;
      const tatStem = palaceAgeByBranch?.[tatIdx]?.stemVi;
      const tatTag = `${tatPal.palaceName} (${tatStem ? `${tatStem} ` : ''}${tatPal.branchVi})`;
      const dhName = timing.daiHanPalaceName;
      const dhBr = timing.daiHanBranchVi;
      const dhStem = timing.daiHanStemVi;
      const dhAgeTag =
        timing.daiHanStartAge !== undefined && timing.daiHanEndAge !== undefined
          ? ` (${timing.daiHanStartAge}–${timing.daiHanEndAge} tuổi Âm)`
          : '';
      const lnName = timing.luuNienPalaceName;
      const lnBr = timing.luuNienBranchVi;
      const yearCanChi = timing.yearCanChiVi ? ` (${timing.yearCanChiVi})` : '';
      const resolveSihuaBr = (t: ReadingSihuaTransformInput) =>
        t.branchIndex ?? allPalaces.find((p) => p.palaceName === t.palaceName)?.branchIndex;

      if (silo === 'toan-thu') {
        const thName = timing.tieuHanPalaceName;
        const thBr = timing.tieuHanBranchVi;
        const thIdx = timing.tieuHanPalaceBranch;
        const tatTimingParts: string[] = [];

        if (dhName) {
          tatTimingParts.push(
            `Xét hạn vận Toàn Thư, Đại Hạn${dhAgeTag} an cư ${dhName}${dhBr ? ` (${dhStem ? `${dhStem} ` : ''}${dhBr})` : ''}, định nhịp nền cho nếp dưỡng sinh mười năm.`,
          );
        }
        if (thName) {
          const thHitsTat = thIdx === tatIdx || thName === 'Tật Ách';
          tatTimingParts.push(
            thHitsTat
              ? `Vào năm ${targetYear}${yearCanChi}, Tiểu Hạn nhập thẳng cung Tật Ách (${tatPal.branchVi}), nhắc ưu tiên lịch ngủ nghỉ điều độ và tránh kéo dài cường độ làm việc quá sức.`
              : `Vào năm ${targetYear}${yearCanChi}, Tiểu Hạn chuyển sang cung ${thName}${thBr ? ` (${thBr})` : ''} trong khi Lưu Niên đóng ${lnName ?? 'bản vận'}${lnBr ? ` (${lnBr})` : ''}, đòi hỏi cân đối giờ nghỉ giữa những đợt bận rộn.`,
          );
        }
        const lnTatHits = (timing.luuNienSihua ?? []).filter((t) => {
          const b = resolveSihuaBr(t);
          return b !== undefined && isTamPhuongTuChinh(tatIdx, b);
        });
        const directLnHit = lnTatHits.find((t) => resolveSihuaBr(t) === tatIdx);
        const illumLnHit = lnTatHits.find((t) => resolveSihuaBr(t) !== tatIdx);
        if (directLnHit) {
          const tone =
            directLnHit.transformVi === 'Hóa Kỵ'
              ? 'nhắc hạ nhịp áp lực cuối ngày, giữ giờ nghỉ cố định và tách rõ công việc khỏi thời gian thư giãn'
              : 'hỗ trợ điều chỉnh nếp ăn ngủ ngăn nắp và giữ tinh thần thư thái hơn trong năm';
          tatTimingParts.push(
            `Đặc biệt, Lưu Niên ${targetYear}${yearCanChi}${lnName ? ` tại ${lnName}${lnBr ? ` (${lnBr})` : ''}` : ''} kích hoạt ${directLnHit.starName} ${directLnHit.transformVi} ngay tại Tật Ách (${tatPal.branchVi}), ${tone}.`,
          );
        } else if (illumLnHit) {
          const hitPal = allPalaces.find((p) => p.branchIndex === resolveSihuaBr(illumLnHit));
          const isOpp = hitPal && getXungChieuIndex(tatIdx) === hitPal.branchIndex;
          const relLabel = isOpp ? 'phương đối chiếu' : 'cánh tam hợp';
          tatTimingParts.push(
            `Cũng trong vận Lưu Niên ${targetYear}, ${illumLnHit.starName} ${illumLnHit.transformVi} từ ${relLabel} ${hitPal?.palaceName ?? illumLnHit.palaceName ?? ''}${hitPal ? ` (${hitPal.branchVi})` : ''} rọi sáng bản cung Tật Ách (${tatPal.branchVi}), thuận để sắp xếp lịch ăn ngủ điều độ theo bốn mùa.`,
          );
        }
        if (tatTimingParts.length > 0) {
          sections = sections.map((sec, idx) =>
            idx === 2 ? { ...sec, bodyVi: polishText(tatTimingParts.join(' ')) } : sec,
          );
        }
      } else {
        // Bắc Phái Phi Tinh: 18-star Phi Hóa vectors + Tự Hóa collision on Tật Ách / 1–7 opposite Phụ Mẫu (ZERO Tiểu Hạn/Tam Hợp/medical!)
        const oppIdx = getXungChieuIndex(tatIdx);
        const oppPal = allPalaces.find((p) => p.branchIndex === oppIdx);
        const bpTatParts: string[] = [];
        const lnPalObj = timing.luuNienPalaceBranch != null ? allPalaces.find((p) => p.branchIndex === timing.luuNienPalaceBranch) : undefined;
        const lnAux = lnPalObj
          ? lnPalObj.minorStars
              .filter((s) => s.name === 'Hữu Bật' || s.name === 'Tả Phụ' || s.name === 'Tả Phù')
              .map((s) => (s.name === 'Tả Phù' ? 'Tả Phụ' : s.name))
          : [];
        const lnAuxNote = lnAux.length > 0 ? `, có ${lnAux.join(' – ')} đồng tọa` : '';

        if (dhName) {
          bpTatParts.push(
            `Trên mạch Thể – Dụng lưu động ${targetYear}, cung Đại Vận an tại ${dhName}${dhBr ? ` (${dhStem ? `${dhStem} ` : ''}${dhBr})` : ''} kết nối Lưu Niên ${lnName ?? 'cung năm'}${lnBr ? ` (${lnBr}${lnAuxNote})` : ''}.`,
          );
        }

        const tatSelfFromList = (bacPhaiContext?.selfTransforms ?? []).find((st) => st.branchIndex === tatIdx);
        const tatSelfFlight = (bacPhaiContext?.outboundFlights ?? []).find(
          (f) => f.fromBranchIndex === tatIdx && f.isSelfTransform,
        );
        const tatSelfPhrase = tatSelfFromList
          ? formatNamedSelfTransformPhrase(tatSelfFromList, bacPhaiContext?.outboundFlights ?? [], allPalaces)
          : tatSelfFlight
            ? `${tatSelfFlight.starName} Ly Tâm Tự Hóa ${tatSelfFlight.transform.replace(/^Hóa\s+/i, '')}`
            : undefined;

        const lnDirectTat = (timing.luuNienSihua ?? []).find((t) => resolveSihuaBr(t) === tatIdx);
        const lnOppTat = (timing.luuNienSihua ?? []).find((t) => resolveSihuaBr(t) === oppIdx);
        const dhDirectTat = (timing.daiHanSihua ?? []).find((t) => resolveSihuaBr(t) === tatIdx);
        const dhOppTat = (timing.daiHanSihua ?? []).find((t) => resolveSihuaBr(t) === oppIdx);
        const lnStemOnly = timing.yearCanChiVi?.trim().split(/\s+/)[0];

        if (lnDirectTat) {
          const selfCollision = tatSelfPhrase
            ? `, giao chạm trực diện ${tatSelfPhrase} tại ${tatTag}`
            : '';
          const oppNote = oppPal ? ` và xung đối cung ${oppPal.palaceName} (${oppPal.branchVi})` : '';
          bpTatParts.push(
            `Mũi Phi Hóa Lưu Niên ${targetYear}${yearCanChi} phi ${lnDirectTat.starName} ${lnDirectTat.transformVi} nhập Tật Ách (${tatPal.branchVi})${selfCollision}${oppNote}, nhắc hạ tốc lịch làm việc và giữ quãng nghỉ chừng mực.`,
          );
        } else if (lnOppTat && oppPal) {
          const tatOutKyToOpp = (bacPhaiContext?.outboundFlights ?? []).find(
            (f) => f.fromBranchIndex === tatIdx && f.targetBranchIndex === oppIdx,
          );
          const pairNote = tatOutKyToOpp
            ? `, tương tác ngược chiều ${tatTag} phi ${tatOutKyToOpp.starName} ${tatOutKyToOpp.transform} sang ${oppPal.palaceName}`
            : '';
          bpTatParts.push(
            `Can năm ${lnStemOnly ?? targetYear} phát mũi Phi Hóa ${lnOppTat.starName} ${lnOppTat.transformVi} nhập ${oppPal.palaceName} (${oppPal.branchVi})${pairNote} trên trục đối ứng 1–7, khuyên giữ nhịp động – tĩnh thong thả.`,
          );
        } else if (dhDirectTat || dhOppTat) {
          const hit = dhDirectTat ?? dhOppTat!;
          const where = dhDirectTat ? `nhập thẳng Tật Ách (${tatPal.branchVi})` : `nhập đối cung ${oppPal?.palaceName ?? ''} chiếu về Tật Ách (${tatPal.branchVi})`;
          bpTatParts.push(
            `Can Đại Vận${dhStem ? ` (${dhStem})` : ''} phi ${hit.starName} ${hit.transformVi} ${where}${tatSelfPhrase ? `, đồng ứng cùng ${tatSelfPhrase}` : ''}, nhắc duy trì nhịp làm – nghỉ chừng mực suốt chặng vận.`,
          );
        } else if (tatSelfPhrase) {
          bpTatParts.push(
            `Tại bản cung ${tatTag} sẵn có ${tatSelfPhrase}, nhắc chủ động điều tiết cường độ sinh hoạt và giữ khoảng giãn nhịp ổn định trước các mốc đổi vận năm ${targetYear}.`,
          );
        } else {
          const tatOut = (bacPhaiContext?.outboundFlights ?? []).find((f) => f.fromBranchIndex === tatIdx && (f.transform === 'Hóa Lộc' || f.transform === 'Hóa Kỵ'));
          if (tatOut) {
            bpTatParts.push(
              `Theo chiều Phi Cung từ ${tatTag} phi ${tatOut.starName} ${tatOut.transform} sang ${tatOut.targetPalaceName} (${tatOut.targetBranchVi}), giữ nếp sinh hoạt chừng mực giúp cân bằng nhịp động – tĩnh suốt năm ${targetYear}.`,
            );
          }
        }
        if (bpTatParts.length > 0) {
          sections = sections.map((sec, idx) =>
            idx === 2 ? { ...sec, bodyVi: polishText(bpTatParts.join(' ')) } : sec,
          );
        }
      }
    }
  }

  // 6. Toàn Thư: surface authentic Q.1 Cách Cục & Ch 2 Văn Xương/Văn Khúc Quan Lộc + Ch 6 Lưu Nguyệt precision & paragraph break
  if (silo === 'toan-thu' && sections && sections.length >= 1) {
    if (chapter.id === 'theo-nam' && sections[2]) {
      let refinedCh6Tim = sections[2]!.bodyVi.replace(
        /;\s*theo\s+Lưu\s+Nguyệt\s+(\d{4}):/gi,
        '.\n\nXét nhịp bốn mùa theo chi lưu nguyệt năm $1 (quy chiếu theo địa chi cung vị, phân biệt với phép an Đẩu Quân từng tháng):',
      );
      if (refinedCh6Tim === sections[2]!.bodyVi && !/nhịp bốn mùa theo chi lưu nguyệt/i.test(refinedCh6Tim)) {
        refinedCh6Tim = refinedCh6Tim.replace(
          /(^|[.!?]\s+|\n+)Lưu\s+Nguyệt\s+(\d{4}):/gi,
          (_m, prefix: string, yr: string) => {
            const cleanPrefix = prefix.trimEnd();
            const sep = cleanPrefix ? `${cleanPrefix}\n\n` : '';
            return `${sep}Xét nhịp bốn mùa theo chi lưu nguyệt năm ${yr} (quy chiếu theo địa chi cung vị, phân biệt với phép an Đẩu Quân từng tháng):`;
          },
        );
      }
      if (refinedCh6Tim !== sections[2]!.bodyVi) {
        sections = sections.map((sec, idx) =>
          idx === 2 ? { ...sec, bodyVi: refinedCh6Tim } : sec,
        );
      }
    }
    if (chapter.id === 'theo-nam' && sections[1] && timing) {
      // Ensure Toàn Thư Ch 6 highlights use classical Hạn Vận / Tiểu Hạn framing distinct from Bắc Phái
      const thLine = timing.tieuHanPalaceName
        ? `Tiểu Hạn năm ${targetYear}: đi qua cung ${timing.tieuHanPalaceName}${timing.tieuHanBranchVi ? ` (${timing.tieuHanBranchVi})` : ''}, phối chiếu cùng Lưu Niên tại ${timing.luuNienPalaceName ?? 'bản vận'}${timing.luuNienBranchVi ? ` (${timing.luuNienBranchVi})` : ''}.`
        : undefined;
      const curH = sections[1]!.highlightsVi ?? [];
      if (thLine && !curH.some((h) => /Tiểu Hạn/i.test(h))) {
        sections = sections.map((sec, idx) =>
          idx === 1 ? { ...sec, highlightsVi: [...curH.slice(0, 2), polishText(thLine)] } : sec,
        );
      }
    }
    const cachCuc = detectToanThuCachCucForChapter(
      chapter.id,
      allPalaces,
      chapterPalaces,
      timing,
      lunarYearStemVi,
    );
    if (cachCuc) {
      const fullBody = `${leadParagraphVi} ${sections.map((s) => s.bodyVi).join(' ')}`;
      const alreadyCitedFu = /Chư Tinh Vấn Đáp Luận|Thái Vi Phú|Cốt Tủy Phú/i.test(fullBody);
      const alreadyNamedCachCuc = cachCuc.keywordRe.test(fullBody);
      if (!alreadyCitedFu || !alreadyNamedCachCuc) {
        const addition = alreadyNamedCachCuc ? cachCuc.fuSupplement : cachCuc.fullSentence;
        sections = sections.map((sec, idx) =>
          idx === 0 ? { ...sec, bodyVi: polishText(`${sec.bodyVi} ${addition}`.trim()) } : sec,
        );
      }
    }
  }

  // 7. Ch3 (tai-dien) across ALL 3 schools: school-distinct VCD Tài Bạch + dedicated Điền Trạch + Mệnh Tứ Hóa + Văn Khúc/Văn Xương
  if (chapter.id === 'tai-dien' && sections && sections.length >= 2) {
    const taiPalForVcd =
      chapterPalaces.find((p) => p.palaceName === 'Tài Bạch') ??
      allPalaces.find((p) => p.palaceName === 'Tài Bạch');
    if (
      taiPalForVcd &&
      (taiPalForVcd.voChinhDieu || taiPalForVcd.majorStars.length === 0) &&
      (silo === 'bac-phai-phi-tinh' || silo === 'toan-thu')
    ) {
      const oppIdx = getXungChieuIndex(taiPalForVcd.branchIndex);
      const oppPal = allPalaces.find((p) => p.branchIndex === oppIdx);
      const taiStem = palaceAgeByBranch?.[taiPalForVcd.branchIndex]?.stemVi;
      const oppStarsLabel =
        taiPalForVcd.borrowedMajorStars.length > 0
          ? taiPalForVcd.borrowedMajorStars.map((s) => formatLocalizedStarLabel(s, silo)).join(' – ')
          : oppPal?.majorStars.map((s) => formatLocalizedStarLabel(s, silo)).join(' – ') ?? '';

      if (silo === 'bac-phai-phi-tinh') {
        const taiFlights = (bacPhaiContext?.outboundFlights ?? []).filter(
          (f) => f.fromBranchIndex === taiPalForVcd.branchIndex,
        );
        const taiLoc = taiFlights.find((f) => f.transform === 'Hóa Lộc');
        const taiKy = taiFlights.find((f) => f.transform === 'Hóa Kỵ');
        const isLnc = bacPhaiContext?.laiNhanCung?.primaryBranchIndex === taiPalForVcd.branchIndex;
        const flightBits: string[] = [];
        if (taiLoc) {
          flightBits.push(`phi ${taiLoc.starName} Hóa Lộc nhập ${taiLoc.targetPalaceName} (${taiLoc.targetBranchVi})`);
        }
        if (taiKy) {
          flightBits.push(`phi ${taiKy.starName} Hóa Kỵ nhập ${taiKy.targetPalaceName} (${taiKy.targetBranchVi})`);
        }
        const keptTailSents = splitSentencesVi(sections[0]!.bodyVi).filter(
          (s) =>
            !/Cung Tài Bạch[^.]*Vô Chính Diệu|Bộ sao đối cung xung chiếu[^.]*Vô Chính Diệu|gợi nguồn thu gắn với chuyên môn lập luận/i.test(
              s,
            ),
        );
        const canPhrase = taiStem ? `can ${taiStem} của Tài Bạch (${taiStem} ${taiPalForVcd.branchVi})` : `thiên can cung Tài Bạch (${taiPalForVcd.branchVi})`;
        const lncInline = isLnc ? ', đồng thời là Lai Nhân Cung,' : '';
        const oppPhrase = oppPal && oppStarsLabel
          ? ` Trên trục đối ứng 1–7, đối cung ${oppPal.palaceName} (${oppPal.branchVi}) có ${oppStarsLabel} làm mốc tham chiếu lưu chuyển.`
          : '';
        const bpVcdOpening = `Cung Tài Bạch (${taiPalForVcd.branchVi})${lncInline} Vô Chính Diệu: phép Bắc Phái lấy ${canPhrase} làm chủ thể Phi Tứ Hóa${flightBits.length > 0 ? `, trực tiếp ${flightBits.join(' và ')}` : ''}.${oppPhrase}`;

        const nextCoreBody = [bpVcdOpening, ...keptTailSents].join(' ').trim();
        sections = sections.map((sec, idx) =>
          idx === 0 ? { ...sec, bodyVi: polishText(nextCoreBody) } : sec,
        );
      } else if (silo === 'toan-thu' && !/phép tá tinh/i.test(sections[0]!.bodyVi)) {
        // Enrich Toàn Thư VCD Tài Bạch with authentic tá tinh + Tam Phương Quan – Mệnh cổ quyết phrasing
        let nextTtCore = sections[0]!.bodyVi.replace(
          /Đối cung đưa bộ sao mượn chiếu ([^—]+)—\s*ở thế sáng ([^,]+?)(?:\s+nên\s+[^,]+)?,\s*gợi nguồn thu gắn với chuyên môn lập luận và xử lý thông tin;\s*minh bạch thỏa thuận giúp giảm tranh cãi\./i,
          'Theo phép tá tinh trong Toàn Thư, đối cung Phúc Đức đưa bộ $1 ở thế sáng $2 chiếu về giữ gốc, phối cùng hai cánh Tam Phương Quan Lộc – Mệnh giúp đường tài lộc phát bền qua tư duy mưu lược, chuẩn mực chuyên môn và minh bạch khế ước.',
        );
        if (nextTtCore === sections[0]!.bodyVi && oppPal && oppStarsLabel) {
          const taTinhSent = `Theo phép tá tinh trong Toàn Thư, đối cung ${oppPal.palaceName} đưa bộ ${oppStarsLabel} chiếu về giữ gốc, phối cùng hai cánh Tam Phương Quan Lộc – Mệnh giúp đường tài lộc phát bền qua tư duy mưu lược, chuẩn mực chuyên môn và minh bạch khế ước.`;
          const coreSents = splitSentencesVi(sections[0]!.bodyVi);
          if (coreSents.length > 0) {
            nextTtCore = [coreSents[0]!, taTinhSent, ...coreSents.slice(1)].join(' ').trim();
          } else {
            nextTtCore = `${sections[0]!.bodyVi} ${taTinhSent}`.trim();
          }
        }
        if (nextTtCore !== sections[0]!.bodyVi) {
          sections = sections.map((sec, idx) =>
            idx === 0 ? { ...sec, bodyVi: polishText(nextTtCore) } : sec,
          );
        }
      }
    }

    const dienPalace =
      chapterPalaces.find((p) => p.palaceName === 'Điền Trạch') ??
      allPalaces.find((p) => p.palaceName === 'Điền Trạch');
    const secBodyText = sections.map((s) => `${s.bodyVi} ${(s.highlightsVi ?? []).join(' ')}`).join(' ');
    const hasDedicatedDien =
      /Điền Trạch[^.]{20,}/i.test(secBodyText) &&
      (dienPalace ? secBodyText.includes(dienPalace.branchVi) || secBodyText.includes('Điền Trạch') : true);
    const dienMissingAdviceStar = dienPalace
      ? [
          ...dienPalace.majorStars,
          ...dienPalace.borrowedMajorStars,
          ...dienPalace.minorStars.filter((s) => Boolean(s.sihuaTransform)),
        ].some((s) => !secBodyText.includes(s.name))
      : false;
    if ((!hasDedicatedDien || dienMissingAdviceStar) && dienPalace) {
      const dienSentence = buildDedicatedDienTrachSentence({
        dienPalace,
        allPalaces,
        palaceAgeByBranch,
        silo,
        bacPhaiContext,
      });
      if (dienSentence) {
        sections = sections.map((sec, idx) =>
          idx === 0 ? { ...sec, bodyVi: polishText(`${sec.bodyVi} ${dienSentence}`.trim()) } : sec,
        );
      }
    }

    // Ensure Tài Bạch Tam Hợp Tứ Hóa highlight includes Mệnh Tứ Hóa AND seated/tam-hợp Văn Khúc/Văn Xương when present
    const taiPalace = allPalaces.find((p) => p.palaceName === 'Tài Bạch');
    const menhPalace = allPalaces.find((p) => p.palaceName === 'Mệnh');
    if (taiPalace && menhPalace) {
      const taiRelated = new Set<number>([
        taiPalace.branchIndex,
        getXungChieuIndex(taiPalace.branchIndex),
        ...getTamHopIndices(taiPalace.branchIndex),
      ]);
      if (taiRelated.has(menhPalace.branchIndex)) {
        const menhSihuas = [...menhPalace.majorStars, ...menhPalace.minorStars]
          .filter((s) => s.sihuaTransform && /^Hóa\s+(Lộc|Quyền|Khoa|Kỵ)$/.test(s.sihuaTransform))
          .map((s) => `${s.name} ${s.sihuaTransform} (Mệnh)`);
        if (menhSihuas.length > 0 && sections[1]?.highlightsVi) {
          const nextHighlights = sections[1]!.highlightsVi.map((h) => {
            if (!/^Tứ Hóa bản mệnh trục Tài Bạch:/i.test(h)) return h;
            const missing = menhSihuas.filter((ms) => !h.includes(ms.split(' (')[0]!));
            if (missing.length === 0) return h;
            return polishText(`${h.replace(/\.$/, '')}, cùng ${missing.join(', ')}.`);
          });
          sections = sections.map((sec, idx) =>
            idx === 1 ? { ...sec, highlightsVi: nextHighlights } : sec,
          );
        }
      }
      // Check seated Văn Khúc / Văn Xương in Tài Bạch (or tam hợp) missing from Ch3 sections[1]
      const seatedXuongKhuc = taiPalace.minorStars
        .filter((s) => s.name === 'Văn Khúc' || s.name === 'Văn Xương')
        .map((s) => formatLocalizedStarLabel(s, silo));
      const interText = `${sections[1]!.bodyVi} ${(sections[1]!.highlightsVi ?? []).join(' ')}`;
      const missingSeatedXk = seatedXuongKhuc.filter((label) => !interText.includes(label.split(' (')[0]!));
      if (missingSeatedXk.length > 0) {
        const xkSentence =
          silo === 'bac-phai-phi-tinh'
            ? `Tại bản cung Tài Bạch (${taiPalace.branchVi}) có ${missingSeatedXk.join(' và ')} tọa thủ, bổ trợ cho mạch tính toán dòng tiền và văn thư khế ước.`
            : silo === 'toan-thu'
              ? `Ngay tại bản cung Tài Bạch (${taiPalace.branchVi}), ${missingSeatedXk.join(' và ')} tọa thủ theo Toàn Thư giúp tăng độ tinh tế khi thu vén tài chính và văn thư khế ước.`
              : `Ngay tại bản cung Tài Bạch (${taiPalace.branchVi}) còn có ${missingSeatedXk.join(' và ')} tọa thủ, bổ trợ tính tinh tế trong quản lý tài chính và văn thư khế ước.`;
        sections = sections.map((sec, idx) =>
          idx === 1 ? { ...sec, bodyVi: polishText(`${sec.bodyVi} ${xkSentence}`.trim()) } : sec,
        );
      }
    }
  }

  // 7b. Post-polish Advice-Star Grounding invariant: EVERY star cited in `guidanceBulletsVi`
  //     MUST be explicitly introduced in `sections` text (prevents fallbackPool bullets from citing
  //     stars trimmed out of sections!).
  if (guidanceBulletsVi && guidanceBulletsVi.length > 0 && sections && sections.length > 0) {
    const sectionsTextAll = sections
      .map((s) => `${s.headingVi} ${s.bodyVi} ${(s.highlightsVi ?? []).join(' ')}`)
      .join('\n');
    const starCheckRe =
      /(?<![\p{L}\p{N}])(?:Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Văn Xương|Văn Khúc|Tả Phụ|Tả Phù|Hữu Bật|Thiên Khôi|Thiên Việt|Lộc Tồn|Thiên Mã|Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Thiên Hình|Thiên Riêu|Thiên Diêu|Đào Hoa|Hồng Loan|Thiên Hỷ|Thiên Hỉ|Cô Thần|Quả Tú|Thiên Không|Tuần Trung|Triệt Lộ|Hóa Lộc|Hóa Quyền|Hóa Khoa|Hóa Kỵ|Long Trì|Phượng Các|Giải Thần|Thiên Giải|Địa Giải|Thiên Đức|Nguyệt Đức|Thiên Quan|Thiên Phúc|Tam Thai|Bát Tọa|Ân Quang|Thiên Quý|Thai Phụ|Phong Cáo|Quốc Ấn|Đường Phù|Hoa Cái|Thanh Long|Tang Môn|Bạch Hổ|Thiên Khốc|Thiên Hư|Đại Hao|Tiểu Hao|Lưu Hà|Tuế Phá|Phá Toái|Kiếp Sát|Phục Binh|Tướng Quân|Đẩu Quân|Thiên La|Địa Võng|Thiên Thương|Thiên Sứ)(?![\p{L}\p{N}])/gu;
    const isBulletGrounded = (bullet: string): boolean => {
      const stars = bullet.match(starCheckRe);
      if (!stars) return true;
      return stars.every((st) => sectionsTextAll.includes(st));
    };
    const needsGroundingFix = guidanceBulletsVi.some((b) => !isBulletGrounded(b));
    if (needsGroundingFix) {
      const safeFallbackPool = buildChartBoundGuidancePool({
        chapterId: chapter.id,
        palaces: [chapterPalaces[0]!].filter(Boolean),
        allPalaces,
        primaryPalaceLabel,
        silo,
        timing,
        chartMeta,
        bazi,
        bacPhaiContext,
        targetYear,
      })
        .map((fb) => polishText(fb))
        .filter((fb) => isBulletGrounded(fb));
      guidanceBulletsVi = guidanceBulletsVi.map((b, idx) => {
        if (isBulletGrounded(b)) return b;
        // First try stripping ungrounded secondary palace splice ("nối mạch ...", "cùng hậu phương ...", "song hành ...")
        const stripped = polishText(
          b
            .replace(/\s+(?:nối mạch|cùng hậu phương|song hành)\s+[^.,;]+?\([^)]+\)/gi, '')
            .replace(/\s{2,}/g, ' ')
            .trim(),
        );
        if (stripped && isBulletGrounded(stripped)) return stripped;
        const picked = safeFallbackPool.find(
          (fb) =>
            !guidanceBulletsVi!.some(
              (other, oi) => oi !== idx && areConsecutiveAdviceDuplicate(other, fb),
            ),
        );
        return picked ?? stripped;
      });
    }
  }

  // 8. Provenance rules light hygiene (localize raw brightness enums & fix duplicate palace parens, never touch ruleId)
  const cleanedProvenanceRules = chapter.provenance.rules.map((r) => ({
    ...r,
    term: polishText(r.term),
    placementVi: polishText(r.placementVi),
    meaningVi: polishText(r.meaningVi),
    ...(r.practicalCueVi ? { practicalCueVi: polishText(r.practicalCueVi) } : {}),
    flipConditionVi: polishText(r.flipConditionVi),
  }));

  const wordCount = computeChapterWordCount({
    leadParagraphVi,
    sections,
    baziBlock: cleanedBaziBlock,
    practicalImplicationVi,
    guidanceBulletsVi,
    culturalScopeNoteVi: chapter.culturalScopeNoteVi,
    abstentionVi: chapter.abstentionVi,
  });

  return {
    ...chapter,
    leadParagraphVi,
    ...(sections ? { sections } : {}),
    practicalImplicationVi,
    ...(guidanceBulletsVi ? { guidanceBulletsVi } : {}),
    ...(cleanedBaziBlock ? { baziBlock: cleanedBaziBlock } : {}),
    provenance: {
      ...chapter.provenance,
      rules: cleanedProvenanceRules,
    },
    wordCount,
    readingMinutes: computeReadingMinutes(wordCount),
  };
}

function collectChapterSentencesForHeroCheck(chapters: readonly ChapterDocumentV2[]): string[] {
  const sentences: string[] = [];
  const pushText = (raw: string | undefined) => {
    if (!raw) return;
    for (const s of splitSentencesVi(raw)) {
      if (s.length >= 12) sentences.push(s);
    }
  };
  for (const ch of chapters) {
    pushText(ch.leadParagraphVi);
    pushText(ch.practicalImplicationVi);
    for (const b of ch.guidanceBulletsVi ?? []) pushText(b);
    for (const sec of ch.sections ?? []) {
      pushText(sec.bodyVi);
      for (const h of sec.highlightsVi ?? []) pushText(h);
    }
    if (ch.baziBlock) {
      pushText(ch.baziBlock.summaryVi);
      pushText(ch.baziBlock.comparisonSummaryVi);
      pushText(ch.baziBlock.practicalShiftVi);
      pushText(ch.baziBlock.dieuHauNoteVi);
    }
  }
  return sentences;
}

function pickNonOverlappingHeadline(
  candidates: readonly string[],
  chapterSentences: readonly string[],
  alreadyPicked: readonly string[],
): string {
  const normChapterSet = new Set(chapterSentences.map(normalizeForSimilarityVi));
  const scoreCandidate = (cand: string): { exactDup: boolean; maxJaccard: number } => {
    const norm = normalizeForSimilarityVi(cand);
    const exactDup =
      normChapterSet.has(norm) ||
      alreadyPicked.some((p) => normalizeForSimilarityVi(p) === norm);
    let maxJaccard = 0;
    for (const cs of chapterSentences) {
      const j = computeTokenJaccardVi(cand, cs);
      if (j > maxJaccard) maxJaccard = j;
    }
    for (const p of alreadyPicked) {
      const j = computeTokenJaccardVi(cand, p);
      if (j > maxJaccard) maxJaccard = j;
    }
    return { exactDup, maxJaccard };
  };

  let best = candidates[0] ?? '';
  let bestScore = Number.POSITIVE_INFINITY;
  for (const raw of candidates) {
    const clean = finalizeBalancedSentence(sanitizeConsumerProse(raw));
    if (!clean) continue;
    const { exactDup, maxJaccard } = scoreCandidate(clean);
    if (!exactDup && maxJaccard < 0.48) {
      return clean;
    }
    const penalty = (exactDup ? 10 : 0) + maxJaccard;
    if (penalty < bestScore) {
      bestScore = penalty;
      best = clean;
    }
  }
  return finalizeBalancedSentence(sanitizeConsumerProse(best));
}

function formatPalaceTtMark(p: TopicPalaceInput | undefined): string {
  if (!p) return '';
  if (p.tuanTrung && p.trietLo) return 'Tuần – Triệt';
  if (p.tuanTrung) return 'Tuần Trung';
  if (p.trietLo) return 'Triệt Lộ';
  return '';
}

function formatShortPalaceCoreVi(
  palace: TopicPalaceInput | undefined,
  silo?: ReadingSiloId,
): string {
  if (!palace) return 'cấu trúc bản cung';
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    const stars = palace.majorStars.slice(0, 1).map((s) => s.name).join('');
    return `${stars} tại ${palace.branchVi}`;
  }
  if (palace.borrowedMajorStars.length > 0) {
    const borrowed = palace.borrowedMajorStars[0]!.name;
    if (silo === 'bac-phai-phi-tinh') {
      return `${palace.branchVi}, Vô Chính Diệu; đối cung xung chiếu ${borrowed}`;
    }
    return `${palace.branchVi}, Vô Chính Diệu; mượn chiếu ${borrowed}`;
  }
  return `${palace.branchVi}, Vô Chính Diệu`;
}

function buildExecutiveHeroTakeaways(params: {
  readonly input: ReadingDocumentBuilderInput;
  readonly chapters: readonly ChapterDocumentV2[];
  readonly menh: TopicPalaceInput | undefined;
  readonly than: TopicPalaceInput | undefined;
  readonly chartMeta: ReadingChartMetaInput;
  readonly timing: ReadingTimingContextInput | undefined;
}): string[] {
  const { input, chapters, menh, than, chartMeta, timing } = params;
  const byId = new Map<ReadingChapterId, ChapterDocumentV2>(chapters.map((ch) => [ch.id, ch]));
  const chapterSentences = collectChapterSentencesForHeroCheck(chapters);
  const allPalaces = input.palacesByBranch;
  const findPalace = (name: string) => allPalaces.find((p) => p.palaceName === name);

  const quanLoc = findPalace('Quan Lộc');
  const taiBach = findPalace('Tài Bạch');
  const dienTrach = findPalace('Điền Trạch');
  const dmLabel = input.bazi?.dayMasterStemVi
    ? `${input.bazi.dayMasterStemVi}${input.bazi.dayMasterElement ? ` ${input.bazi.dayMasterElement}` : ''}`
    : undefined;
  const strengthLabel = input.bazi?.strengthLabelVi;
  const taiVerdict = byId.get('tai-dien')?.baziBlock?.verdict;
  const theoNamVerdict = byId.get('theo-nam')?.baziBlock?.verdict;

  const menhCore = formatShortPalaceCoreVi(menh, input.silo);
  const taiCore = formatShortPalaceCoreVi(taiBach, input.silo);
  const dienCore = formatShortPalaceCoreVi(dienTrach, input.silo);
  const heroSeed = `${input.silo}|${menh?.branchVi ?? ''}|${menh?.majorStars[0]?.name ?? 'VCD'}|${quanLoc?.majorStars[0]?.name ?? 'VCD'}|${timing?.nominalAge ?? 0}|${input.bazi?.dayMasterStemVi ?? ''}`;
  const t1Rot = stableHashIndex(`${heroSeed}|t1`, 5);
  const t2Rot = stableHashIndex(`${heroSeed}|t2`, 5);
  const t3Rot = stableHashIndex(`${heroSeed}|t3`, 5);

  const thanShiftVariants: readonly string[] =
    than && than.palaceName !== 'Mệnh'
      ? [
          `Thân cư ${than.palaceName} (${than.branchVi})`,
          `Thân neo tại ${than.palaceName} (${than.branchVi})`,
          `Thân hướng về ${than.palaceName} (${than.branchVi})`,
          `Thân đặt ở ${than.palaceName} (${than.branchVi})`,
          `Thân an tại ${than.palaceName} (${than.branchVi})`,
        ]
      : than
        ? [
            `Mệnh–Thân đồng cung ${than.branchVi}`,
            `Thân đồng vị tại ${than.branchVi}`,
            `Mệnh và Thân cùng ở ${than.branchVi}`,
            `Thân giữ trục Mệnh tại ${than.branchVi}`,
            `Mệnh–Thân chung một trục ${than.branchVi}`,
          ]
        : [
            'Mệnh giữ vai trò gốc',
            'Mệnh là điểm tựa',
            'Mệnh định nét cốt lõi',
            'Mệnh giữ trục chính',
            'Mệnh làm nền',
          ];
  const thanShift = thanShiftVariants[t1Rot]!;

  const baziIdentityVariants: readonly string[] = dmLabel
    ? [
          `Nhật chủ ${dmLabel}${strengthLabel ? ` (${strengthLabel})` : ''}`,
          `đối chiếu Nhật chủ ${dmLabel}`,
          `so cùng Nhật chủ ${dmLabel}`,
          `bổ sung bởi Nhật chủ ${dmLabel}`,
          `đặt cạnh Nhật chủ ${dmLabel}`,
      ]
    : chartMeta.cucNameVi
      ? [
            `${chartMeta.cucNameVi}`,
            `đối chiếu ${chartMeta.cucNameVi}`,
            `so cùng ${chartMeta.cucNameVi}`,
            `trên nền ${chartMeta.cucNameVi}`,
            `theo nhịp ${chartMeta.cucNameVi}`,
        ]
      : [
            'qua đối chiếu độc lập',
            'trên trục riêng',
            'qua nhịp rèn luyện',
            'theo mạch riêng',
            'trên nền tự thân',
        ];
  const baziIdentityClause = baziIdentityVariants[t1Rot]!;

  const bpLn = input.bacPhaiContext?.laiNhanCung;
  const bpFlights = input.bacPhaiContext?.outboundFlights ?? [];
  const HERO_COVERED_PALACE_PRIORITY: readonly string[] = [
    'Mệnh',
    'Quan Lộc',
    'Tài Bạch',
    'Phu Thê',
    'Phúc Đức',
    'Điền Trạch',
    'Tật Ách',
  ];
  const bpCoveredSelfs = (input.bacPhaiContext?.selfTransforms ?? []).filter((st) =>
    HERO_COVERED_PALACE_PRIORITY.includes(st.palaceName),
  );
  const bpSelfSalient =
    (bpLn ? bpCoveredSelfs.find((st) => st.branchIndex === bpLn.primaryBranchIndex) : undefined) ??
    [...bpCoveredSelfs].sort(
      (a, b) =>
        HERO_COVERED_PALACE_PRIORITY.indexOf(a.palaceName) -
        HERO_COVERED_PALACE_PRIORITY.indexOf(b.palaceName),
    )[0];
  const bpLncSummary = bpLn
    ? `Lai Nhân Cung tại ${bpLn.primaryPalaceName}`
    : 'mạch Phi Tứ Hóa Bắc Phái';
  const bpSelfNote = (() => {
    if (!bpSelfSalient) return '';
    const namedPhrase = formatNamedSelfTransformPhrase(bpSelfSalient, bpFlights, allPalaces);
    if (bpSelfSalient.kind === 'huong_tam') {
      const oppIdx = getXungChieuIndex(bpSelfSalient.branchIndex);
      const opp = allPalaces.find((p) => p.branchIndex === oppIdx);
      const oppStem = input.palaceAgeByBranch?.[oppIdx]?.stemVi;
      const oppTag = opp
        ? ` từ đối cung ${opp.palaceName} (${oppStem ? `${oppStem} ` : ''}${opp.branchVi}) phi sang`
        : '';
      return `${namedPhrase} nhập ${bpSelfSalient.palaceName} (${bpSelfSalient.branchVi})${oppTag}`;
    }
    return `${namedPhrase} trên cung ${bpSelfSalient.palaceName}`;
  })();
  const rawT1Candidates: string[] =
    input.silo === 'bac-phai-phi-tinh'
      ? [
          `${bpLncSummary}: ${bpSelfNote}; Mệnh ${menhCore}.`,
          `Mệnh ${menhCore} theo trục ${bpLncSummary}: ${bpSelfNote}.`,
          `${bpLncSummary} dẫn Mệnh ${menhCore}; ${bpSelfNote}.`,
          `Mạch Mệnh ${menhCore} khởi từ ${bpLncSummary}; ${bpSelfNote}.`,
          `Từ ${bpLncSummary}, Mệnh ${menhCore}; ${bpSelfNote}.`,
        ]
      : [
          `Mệnh ${menhCore}; ${thanShift}; ${baziIdentityClause}.`,
          `Mệnh ${menhCore}, Thân ${thanShift}; ${baziIdentityClause}.`,
          `Nếp lập thân từ Mệnh ${menhCore}, Thân ${thanShift}.`,
          `Mệnh ${menhCore} đặt nhịp; Thân ${thanShift}, ${baziIdentityClause}.`,
          `Cốt cách Mệnh ${menhCore}; ${thanShift}, ${baziIdentityClause}.`,
        ];
  const t1Candidates = rotateArrayByIndex(rawT1Candidates, t1Rot);

  const neutralTaiPool: readonly string[] = [
    'giữ vốn trước khi mở rộng',
    'chia ngân sách theo chặng',
    'ưu tiên kênh tích lũy rõ ràng',
    'tích tiểu thành đại',
    'chừa quỹ dự phòng',
  ];
  const taiTt = input.silo === 'bac-phai-phi-tinh' ? '' : formatPalaceTtMark(taiBach);
  const dienTt = input.silo === 'bac-phai-phi-tinh' ? '' : formatPalaceTtMark(dienTrach);
  const scopedTtClause =
    taiTt && dienTt
      ? `${taiTt} tại Tài Bạch, ${dienTt} tại Điền Trạch`
      : taiTt
        ? `${taiTt} tại Tài Bạch`
        : dienTt
          ? `${dienTt} tại Điền Trạch`
          : '';
  const taiMark =
    input.silo === 'bac-phai-phi-tinh'
      ? input.bacPhaiContext?.laiNhanCung
        ? `Lai Nhân Cung ${input.bacPhaiContext.laiNhanCung.primaryPalaceName}`
        : 'Phi Tứ Hóa trục Tài – Điền'
      : taiVerdict === 'cung_huong'
        ? 'hai hệ cùng hướng tích lũy'
        : taiVerdict === 'khac_huong'
          ? 'hai hệ khác nhịp, giữ thanh khoản'
          : neutralTaiPool[t2Rot]!;

  const rawT2Candidates: string[] = scopedTtClause
    ? [
        `Tài Bạch (${taiCore}) – Điền Trạch (${dienCore}); chú ý ${scopedTtClause}.`,
        `Trục tích lũy: Tài Bạch (${taiCore}), Điền Trạch (${dienCore}); ${scopedTtClause}.`,
        `Tài Bạch (${taiCore}) nối Điền Trạch (${dienCore}); ${scopedTtClause}.`,
        `Giữ nhịp tích sản ở Tài Bạch (${taiCore}) – Điền Trạch (${dienCore}); ${scopedTtClause}.`,
        `Tài sản dựa vào Tài Bạch (${taiCore}) và Điền Trạch (${dienCore}); ${scopedTtClause}.`,
      ]
    : [
        `Tài Bạch (${taiCore}) – Điền Trạch (${dienCore}): ${taiMark}.`,
        `Trục tích lũy: Tài Bạch (${taiCore}), Điền Trạch (${dienCore}); ${taiMark}.`,
        `Tài Bạch (${taiCore}) nối Điền Trạch (${dienCore}); ${taiMark}.`,
        `Giữ nhịp tích sản ở Tài Bạch (${taiCore}) – Điền Trạch (${dienCore}); ${taiMark}.`,
        `Tài sản dựa vào Tài Bạch (${taiCore}) và Điền Trạch (${dienCore}); ${taiMark}.`,
      ];
  const t2Candidates = rotateArrayByIndex(rawT2Candidates, t2Rot);

  // Takeaway 3: Annual roadmap — strictly prioritize Đại Vận / Lưu Niên / major stars / Bát Tự Đại Vận (NEVER Tướng Quân, and NEVER Tiểu hạn in Bắc Phái!)
  const heroDhTerm = input.silo === 'toan-thu' ? 'Đại Hạn' : 'Đại Vận';
  const dhSpan =
    timing?.daiHanPalaceName
      ? `${heroDhTerm}${timing.daiHanStartAge !== undefined && timing.daiHanEndAge !== undefined ? ` ${timing.daiHanStartAge}–${timing.daiHanEndAge}` : ''} ${timing.daiHanPalaceName}`
      : input.silo === 'toan-thu'
        ? 'khung đại hạn hiện hành'
        : 'khung Đại Vận hiện hành';
  const annualTrigger =
    input.silo === 'bac-phai-phi-tinh'
      ? timing?.luuNienPalaceName
          ? `Lưu Niên ${timing.luuNienPalaceName}`
          : 'nhịp Phi Tứ Hóa lưu niên'
      : timing?.luuNienPalaceName
          ? `Lưu Niên ${timing.luuNienPalaceName}`
          : timing?.tieuHanPalaceName
            ? `Tiểu Hạn ${timing.tieuHanPalaceName}`
            : 'nhịp chuyển động lưu niên';
  const yearActionTonePool: readonly string[] =
    theoNamVerdict === 'cung_huong'
      ? [
          'chốt một ưu tiên chính',
          'giữ đà ở việc trọng tâm',
          'tiến chắc theo nhịp năm',
          'dồn sức vào một mục tiêu',
          'giữ nhịp theo điểm tựa',
        ]
      : theoNamVerdict === 'khac_huong'
        ? [
            'chia việc thành chặng ngắn',
            'giữ quỹ đệm trước biến động',
            'kiểm chứng từng mốc thực tế',
            'chừa khoảng lùi khi đổi nhịp',
            'tiến từng bước chắc tay',
          ]
        : [
            'giữ sức cho việc thiết thực',
            'kiểm soát nhịp và rủi ro',
            'điều chỉnh theo từng chặng',
            'giữ quỹ dự phòng vững',
            'chốt việc chính trước',
          ];
  const yearActionTone = yearActionTonePool[t3Rot]!;

  const rawT3Candidates: string[] = [
    `Năm ${input.targetYear}: ${dhSpan}; ${annualTrigger}; ${yearActionTone}.`,
    `Nhịp ${input.targetYear}: ${annualTrigger} trên nền ${dhSpan}; ${yearActionTone}.`,
    `Điểm đổi nhịp ${input.targetYear}: ${annualTrigger}; ${yearActionTone}.`,
    `${input.targetYear}: ${dhSpan} mở nhịp ${annualTrigger}; ${yearActionTone}.`,
    `Trọng tâm ${input.targetYear}: ${dhSpan}, ${annualTrigger}; ${yearActionTone}.`,
  ];
  const t3Candidates = rotateArrayByIndex(rawT3Candidates, t3Rot);

  const picked: string[] = [];
  picked.push(pickNonOverlappingHeadline(t1Candidates, chapterSentences, picked));
  picked.push(pickNonOverlappingHeadline(t2Candidates, chapterSentences, picked));
  picked.push(pickNonOverlappingHeadline(t3Candidates, chapterSentences, picked));
  return picked.filter(Boolean).slice(0, 3);
}

const STAR_VERDICT_VI: Readonly<Record<string, string>> = {
  'Tử Vi': 'Bạn muốn cầm lái chủ động, nhưng **càng cần lắng nghe** trước khi chốt.',
  'Thiên Cơ': 'Đầu óc xoay nhanh, hay tính trước; **tránh nghĩ mãi chuyện chưa rõ**.',
  'Thái Dương': 'Bạn sống thẳng, thích sáng rõ, nhưng **dễ hao sức vì gánh thay người**.',
  'Vũ Khúc': 'Bạn trọng kết quả và thực lực, chỉ cần **bớt cứng với mình lẫn người thân**.',
  'Thiên Đồng': 'Bạn trọng cảm xúc, hợp chỗ dễ thở; **càng bị thúc càng dễ thu mình**.',
  'Liêm Trinh': 'Ngoài giữ lễ, trong rất tự tôn; **càng qua va chạm càng sắc nét**.',
  'Thiên Phủ': 'Bạn giỏi giữ nền và tính đường dài, **hợp tích chắc hơn đánh cược vội**.',
  'Thái Âm': 'Bạn quan sát kỹ, sâu bên trong; **đầu chặng chậm mà càng chín càng sáng**.',
  'Tham Lang': 'Bạn ưa trải nghiệm và xoay linh hoạt, **cần trục chính kẻo dàn trải**.',
  'Cự Môn': 'Bạn hay hỏi đến gốc trước khi tin; **nói mềm một nhịp sẽ đỡ va**.',
  'Thiên Tướng': 'Bạn hay đứng ra thu xếp, **cần giữ lập trường kẻo bị cuốn theo**.',
  'Thiên Lương': 'Bạn trọng nguyên tắc, nghĩ cho người; **nhớ chừa khoảng thở cho mình**.',
  'Thất Sát': 'Bạn hợp việc khó và ưa tự quyết; **bớt ôm hết một mình sẽ bền hơn**.',
  'Phá Quân': 'Bạn không hợp khuôn cũ lặp lại; **xây bằng thực lực bền hơn phá vội**.',
  'Vô Chính Diệu': 'Mệnh **Vô Chính Diệu** linh hoạt — **chọn đúng người, đúng nơi sẽ bật nhanh**.',
};

const STAR_SHORT_LIVED_MEANINGS_VI: Readonly<Record<string, string>> = {
  'Tử Vi': 'muốn cầm lái, tự chịu trách nhiệm',
  'Thiên Cơ': 'nhạy, hay tính trước vài nước',
  'Thái Dương': 'thẳng tính, thích sáng rõ',
  'Vũ Khúc': 'thực tế, trọng kết quả',
  'Thiên Đồng': 'mềm mỏng, cần chỗ dễ thở',
  'Liêm Trinh': 'giữ ranh giới, ngoài hiền trong nóng',
  'Thiên Phủ': 'giỏi giữ nền, tính đường dài',
  'Thái Âm': 'tinh ý, quan sát kỹ mới tin',
  'Tham Lang': 'ưa điều mới, dễ hào hứng',
  'Cự Môn': 'hay hỏi đến gốc mới gật đầu',
  'Thiên Tướng': 'hay thu xếp cho yên việc',
  'Thiên Lương': 'trọng lẽ phải và chuẩn mực',
  'Thất Sát': 'dứt khoát, ưa tự chủ việc khó',
  'Phá Quân': 'không hợp lối mòn cũ',
};

const STAR_THEME_BY_STAR_VI: Readonly<Record<string, string>> = {
  'Tử Vi': 'Muốn cầm lái, học cách lắng nghe',
  'Thiên Cơ': 'Nghĩ xa nhiều bước, chớ quá tải',
  'Thái Dương': 'Sống rõ ràng, dễ gánh thay người',
  'Vũ Khúc': 'Đi bằng thực lực, bớt cứng nhắc',
  'Thiên Đồng': 'Trọng cảm xúc, hợp nhịp mềm dẻo',
  'Liêm Trinh': 'Ngoài mềm trong nóng, rèn kỹ thành nét',
  'Thiên Phủ': 'Giữ nền chắc tay, tính đường dài',
  'Thái Âm': 'Sâu bên trong, càng chín càng sáng',
  'Tham Lang': 'Ham điều mới, giữ trục kẻo loãng',
  'Cự Môn': 'Hỏi đến gốc, nói mềm sẽ thuận',
  'Thiên Tướng': 'Hay thu xếp, giữ lập trường riêng',
  'Thiên Lương': 'Trọng nguyên tắc, chừa khoảng thở',
  'Thất Sát': 'Ưa tự quyết, bớt gánh một mình',
  'Phá Quân': 'Không hợp rập khuôn, xây mới chắc tay',
};

const CHAPTER_FALLBACK_THEMES_VI: Readonly<Record<ReadingChapterId, string>> = {
  'ban-than': 'Nét riêng càng mài càng rõ',
  nghe: 'Rõ vai trò thì sức đi mới bền',
  'tai-dien': 'Giữ chắc nền trước khi mở rộng',
  'tinh-cam': 'Bền nhờ nói thẳng và giữ nhịp mềm',
  'tat-ach': 'Giữ nhịp sinh hoạt đều để nhẹ đầu',
  'theo-nam': 'Gom sức vào trọng tâm của năm',
};

function buildChapterNarrativeFields(
  chapter: ChapterDocumentV2,
  chapterPalaces: readonly TopicPalaceInput[],
  input: ReadingDocumentBuilderInput,
): Pick<ChapterDocumentV2, 'themeTitleVi' | 'storyLeadVi' | 'followUpQuestionsVi'> {
  const palace = chapterPalaces[0];
  const firstStar = palace?.majorStars[0] ?? palace?.borrowedMajorStars[0];
  const starName = firstStar?.name;
  const starLabel = firstStar ? formatLocalizedStarLabel(firstStar, input.silo) : undefined;
  const palaceName = palace?.palaceName ?? 'trục chính';
  const tuanTriet = palace?.tuanTrung && palace.trietLo
    ? 'Tuần – Triệt'
    : palace?.tuanTrung
      ? 'Tuần Trung'
      : palace?.trietLo
        ? 'Triệt Lộ'
        : undefined;
  const annualTerm =
    input.silo === 'toan-thu'
      ? 'Đại Hạn'
      : input.silo === 'bac-phai-phi-tinh'
        ? 'Đại Vận'
        : 'Đại hạn';

  let themeTitleVi: string;
  if (chapter.id === 'theo-nam') {
    themeTitleVi = `Năm ${input.targetYear}: dồn sức ở ${palaceName}`;
  } else if (chapter.id === 'tat-ach') {
    themeTitleVi = CHAPTER_FALLBACK_THEMES_VI['tat-ach'];
  } else if (palace?.voChinhDieu) {
    themeTitleVi = 'Linh hoạt đổi nhịp, nhờ môi trường định hình';
  } else if (starName && STAR_THEME_BY_STAR_VI[starName]) {
    themeTitleVi = STAR_THEME_BY_STAR_VI[starName]!;
  } else {
    themeTitleVi = CHAPTER_FALLBACK_THEMES_VI[chapter.id];
  }

  let opening: string;
  if (chapter.id === 'tat-ach') {
    opening =
      'Góc **Dưỡng sinh** chỉ tham khảo văn hóa, không mang tính y khoa.';
  } else if (chapter.id === 'theo-nam') {
    const annualAnchor = palace?.voChinhDieu
      ? '**Vô Chính Diệu**, dễ đổi nhịp'
      : starName
        ? `**${starName}** làm tâm điểm`
        : 'cần gom việc chính';
    opening = `Năm ${input.targetYear} (${annualTerm}): **${palaceName}** nổi bật với ${annualAnchor}.`;
  } else if (palace?.voChinhDieu) {
    const borrowedNames = palace.borrowedMajorStars
      .slice(0, 2)
      .map((s) => s.name)
      .join(' – ');
    opening = borrowedNames
      ? input.silo === 'bac-phai-phi-tinh'
        ? `${palaceName} **Vô Chính Diệu**, đối cung xung chiếu **${borrowedNames}**.`
        : `${palaceName} **Vô Chính Diệu**, mượn **${borrowedNames}** đối cung.`
      : `${palaceName} **Vô Chính Diệu**, cần đúng môi trường.`;
  } else if (starLabel && starName) {
    const livedMeaning = STAR_SHORT_LIVED_MEANINGS_VI[starName] ?? 'có nhịp riêng';
    opening = `**${starName}** ở ${palaceName}: bạn ${livedMeaning}.`;
  } else {
    opening = `${palaceName} giữ nhịp đều, chọn đúng việc chính.`;
  }

  const secondParts: string[] = [];
  if (
    chapter.id === 'ban-than' &&
    input.silo === 'bac-phai-phi-tinh' &&
    input.bacPhaiContext?.laiNhanCung
  ) {
    secondParts.push(
      `**Lai Nhân Cung** ở ${input.bacPhaiContext.laiNhanCung.primaryPalaceName} mở mạch chuyển.`,
    );
  }
  if (tuanTriet && chapter.id !== 'tat-ach') {
    secondParts.push(
      `**${tuanTriet}** làm nhịp đầu chậm để sàng lọc kỹ.`,
    );
  }
  if (chapter.baziBlock && chapter.id !== 'tat-ach') {
    if (chapter.baziBlock.verdict === 'cung_huong') {
      secondParts.push('Bát Tự **củng cố** chiều này.');
    } else if (chapter.baziBlock.verdict === 'khac_huong') {
      secondParts.push('Bát Tự **gợi góc khác**, đi chắc từng bước.');
    }
  }
  const chapterFallbackLine: Record<ReadingChapterId, string> = {
    'ban-than': 'Giữ nhịp rõ ràng, càng đi càng vững.',
    nghe: 'Chọn đúng việc chính để đỡ hao sức.',
    'tai-dien': 'Tích lũy đều sẽ bền hơn nóng vội.',
    'tinh-cam': 'Nói thẳng, nghe kỹ thì dễ đồng điệu.',
    'tat-ach': 'Ăn ngủ đều; không thay bác sĩ.',
    'theo-nam': 'Đi chắc từng mốc, cuối năm nhẹ vai.',
  };
  const secondParagraph =
    secondParts.length > 0
      ? secondParts.join(' ')
      : chapterFallbackLine[chapter.id];
  const storyLeadVi = sanitizeConsumerProse(`${opening}\n\n${secondParagraph}`);

  const anchor = palace?.voChinhDieu ? 'Vô Chính Diệu' : starName ?? palaceName;
  const palaceQuestion =
    chapter.id === 'theo-nam'
      ? `${input.targetYear}: ${palaceName} lưu ý gì?`
      : `${palaceName} (${anchor}) ảnh hưởng gì?`;
  const yearQuestion =
    chapter.id === 'theo-nam'
      ? `Cuối ${input.targetYear} giữ nhịp hay tăng tốc?`
      : `${input.targetYear} ưu tiên gì trước?`;

  return {
    themeTitleVi: sanitizeConsumerProse(themeTitleVi),
    storyLeadVi,
    followUpQuestionsVi: [palaceQuestion, yearQuestion],
  };
}

function buildChartGroundedHero(
  input: ReadingDocumentBuilderInput,
  chapters: readonly ChapterDocumentV2[],
  tanBienBirthContext: TanBienBirthContextV2 | undefined,
  chartMeta: ReadingChartMetaInput,
  timing: ReadingTimingContextInput | undefined,
): HeroSummaryV2 {
  const menh =
    input.palacesByBranch.find((p) => p.isMenh && p.palaceName === 'Mệnh') ??
    (input.menhBranch !== undefined
      ? input.palacesByBranch.find((p) => p.branchIndex === input.menhBranch)
      : undefined) ??
    input.palacesByBranch.find((p) => p.palaceName === 'Mệnh');

  const than =
    input.palacesByBranch.find((p) => p.isThan) ??
    (input.thanBranch !== undefined
      ? input.palacesByBranch.find((p) => p.branchIndex === input.thanBranch)
      : undefined);

  const menhMarks =
    menh && input.silo !== 'bac-phai-phi-tinh'
      ? [menh.tuanTrung ? 'Tuần Trung' : '', menh.trietLo ? 'Triệt Lộ' : ''].filter(Boolean)
      : [];
  const menhMarkTag = menhMarks.length > 0 ? ` (${menhMarks.join(' & ')} án ngữ)` : '';

  let menhSummaryVi = 'Cung Mệnh đang được đối chiếu trực tiếp từ lá số';
  if (menh) {
    if (!menh.voChinhDieu && menh.majorStars.length > 0) {
      const stars = menh.majorStars.map((s) => formatLocalizedStarLabel(s, input.silo)).join(' – ');
      menhSummaryVi = `Mệnh tại ${menh.branchVi} có ${stars} tọa thủ${menhMarkTag}`;
    } else if (menh.borrowedMajorStars.length > 0) {
      const borrowed = menh.borrowedMajorStars
        .map((s) => formatLocalizedStarLabel(s, input.silo))
        .join(' – ');
      menhSummaryVi =
        input.silo === 'bac-phai-phi-tinh'
          ? `Mệnh Vô Chính Diệu tại ${menh.branchVi}${menhMarkTag}, đối cung xung chiếu ${borrowed}`
          : `Mệnh Vô Chính Diệu tại ${menh.branchVi}${menhMarkTag}, mượn đối cung ${borrowed} (tham khảo chiếu)`;
    } else {
      menhSummaryVi = `Mệnh Vô Chính Diệu tại ${menh.branchVi}${menhMarkTag}`;
    }
  }

  const thanSummaryVi = than
    ? than.palaceName === 'Mệnh'
      ? `Thân đồng cung Mệnh tại ${than.branchVi}`
      : `Thân cư ${than.palaceName} tại ${than.branchVi}`
    : undefined;

  const headlineVi = thanSummaryVi
    ? `${menhSummaryVi}; ${thanSummaryVi}.`
    : `${menhSummaryVi}.`;

  const subtitleParts: string[] = [];
  if (chartMeta.napAmVi) subtitleParts.push(`Bản Mệnh ${chartMeta.napAmVi}`);
  if (chartMeta.cucNameVi) subtitleParts.push(chartMeta.cucNameVi);
  if (chartMeta.menhCucRelationVi && input.silo !== 'bac-phai-phi-tinh') {
    subtitleParts.push(chartMeta.menhCucRelationVi);
  }
  if (chartMeta.amDuongLyVi) subtitleParts.push(chartMeta.amDuongLyVi);
  const seasonVi = chartMeta.lunarSeasonVi ?? tanBienBirthContext?.seasonVi;
  if (seasonVi) subtitleParts.push(`Mùa sinh ${seasonVi}`);
  if (input.bazi?.dayMasterStemVi) {
    subtitleParts.push(
      `Bát Tự Nhật chủ ${input.bazi.dayMasterStemVi}${input.bazi.strengthLabelVi ? ` (${input.bazi.strengthLabelVi})` : ''}`,
    );
  }
  if (
    timing?.daiHanPalaceName &&
    timing.daiHanStartAge !== undefined &&
    timing.daiHanEndAge !== undefined
  ) {
    const subDhTerm =
      input.silo === 'toan-thu'
        ? 'Đại Hạn'
        : input.silo === 'bac-phai-phi-tinh'
          ? 'Đại Vận'
          : 'Đại vận';
    subtitleParts.push(
      `${subDhTerm} ${timing.daiHanStartAge}–${timing.daiHanEndAge} tuổi Âm tại ${timing.daiHanPalaceName}`,
    );
  }
  const subtitleVi = subtitleParts.length > 0
    ? sanitizeConsumerProse(`${subtitleParts.join(' · ')}.`)
    : 'Tổng hợp trục lá số trực tiếp từ cấu trúc 12 cung và Tứ Trụ Bát Tự.';

  // Synthesize 3 crisp, truly distilled 1-sentence executive headlines (ZERO verbatim copy-paste from Ch 1–6!)
  const keyTakeawaysVi = buildExecutiveHeroTakeaways({
    input,
    chapters,
    menh,
    than,
    chartMeta,
    timing,
  });
  if (keyTakeawaysVi.length < 2) {
    keyTakeawaysVi.push(
      `Toàn bộ 6 chương đối chiếu trực tiếp trên cùng một bản lá số năm ${input.targetYear}, tách bạch rõ phần Tử Vi và Bát Tự.`,
    );
  }

  const siloLabel =
    input.silo === 'nam-phai'
      ? 'Nam Phái'
      : input.silo === 'toan-thu'
        ? 'Toàn Thư'
        : 'Bắc Phái Phi Tinh';
  const yearMeta =
    typeof timing?.nominalAge === 'number'
      ? `Năm hạn ${input.targetYear} (${timing.nominalAge} tuổi Âm)`
      : `Năm hạn ${input.targetYear}`;
  const metaParts = [
    siloLabel,
    menh ? `Mệnh ${menh.branchVi}` : '',
    thanSummaryVi ?? '',
    chartMeta.cucNameVi ?? '',
    yearMeta,
  ].filter(Boolean);

  const verdictStar = menh?.majorStars[0];
  const verdictLine = menh?.voChinhDieu
    ? STAR_VERDICT_VI['Vô Chính Diệu']!
    : verdictStar && STAR_VERDICT_VI[verdictStar.name]
      ? STAR_VERDICT_VI[verdictStar.name]!
      : 'Bạn đi lên bằng **thực lực và sự lựa chọn đúng môi trường**, càng vững hướng càng dễ tụ thành quả.';
  const verdictHeadlineVi =
    !menh?.voChinhDieu &&
    menh &&
    input.silo !== 'bac-phai-phi-tinh' &&
    (menh.tuanTrung || menh.trietLo) &&
    !/chậm|sàng lọc/i.test(verdictLine)
      ? `${verdictLine} Đầu chặng hơi chậm nhịp.`
      : verdictLine;
  const quickFacts = [
    ...(chartMeta.napAmVi
      ? [{ labelVi: 'Bản mệnh', valueVi: chartMeta.napAmVi }]
      : input.bazi?.dayMasterStemVi
        ? [{
            labelVi: 'Nhật chủ',
            valueVi: `${input.bazi.dayMasterStemVi}${input.bazi.dayMasterElement ? ` ${input.bazi.dayMasterElement}` : ''}`,
          }]
        : []),
    ...(timing?.daiHanStartAge !== undefined && timing.daiHanEndAge !== undefined
      ? [{
          labelVi: input.silo === 'toan-thu' ? 'Đại Hạn' : 'Đại Vận',
          valueVi: `${timing.daiHanStartAge}–${timing.daiHanEndAge} tuổi`,
        }]
      : []),
    { labelVi: 'Năm xem', valueVi: String(input.targetYear) },
  ];

  const cleanHeroText = (raw: string) => {
    const cleaned = applyCorporatePmoReplacements(
      sanitizeConsumerProse(
        input.silo === 'bac-phai-phi-tinh'
          ? enforceBacPhaiProsePurity(raw, input.palacesByBranch, input.palaceAgeByBranch) || raw
          : raw,
      ),
    );
    return normalizeBrightnessEnumsInText(cleaned, input.silo);
  };

  return {
    headlineVi: cleanHeroText(headlineVi),
    subtitleVi: cleanHeroText(subtitleVi),
    keyTakeawaysVi: keyTakeawaysVi.map(cleanHeroText).filter(Boolean).slice(0, 3),
    chartBasisMetaVi: cleanHeroText(metaParts.join(' · ')),
    verdictHeadlineVi: cleanHeroText(verdictHeadlineVi),
    quickFacts,
    menhSummaryVi: cleanHeroText(menhSummaryVi),
    ...(thanSummaryVi ? { thanSummaryVi: cleanHeroText(thanSummaryVi) } : {}),
    ...(chartMeta.menhCucRelationVi ? { menhCucRelationVi: cleanHeroText(chartMeta.menhCucRelationVi) } : {}),
    ...(seasonVi ? { seasonMetaVi: `Mùa sinh ${seasonVi}` } : {}),
  };
}

function compactFlipCondition(raw: string): string {
  const cleaned = sanitizeConsumerProse(raw);
  const idx = cleaned.indexOf('; ngoài ra,');
  if (idx > 20) return `${cleaned.slice(0, idx)}.`;
  return cleaned;
}

function mapRuleToPalaceNote(rule: EvidenceMatchedRule, nominalAge?: number): PalaceReadingNoteV2 {
  const cleanMeaning = sanitizeConsumerProse(
    calibratePalaceAndAgeCue(stripRepeatedDisclaimers(rule.meaningVi), rule.palace, nominalAge),
  );
  const cleanCue = rule.practicalCueVi
    ? sanitizeConsumerProse(
        calibratePalaceAndAgeCue(stripRepeatedDisclaimers(rule.practicalCueVi), rule.palace, nominalAge),
      )
    : cleanMeaning;
  return {
    id: rule.ruleId,
    palace: rule.palace,
    section: rule.section,
    term: rule.term,
    placementVi: sanitizeConsumerProse(rule.placementVi),
    meaningVi: cleanMeaning,
    practicalCueVi: cleanCue,
    flipConditionVi: compactFlipCondition(rule.flipConditionVi),
    sourceVi: stripInternalCorpusMarkers(rule.sourceLabelVi),
    direction: rule.direction,
  };
}

function capSummaryWordsCleanly(text: string, maxWords = 70): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return clean;
  const words = clean.split(' ');
  if (words.length <= maxWords) return clean;
  const sents = splitSentencesVi(clean);
  if (sents.length > 1) {
    const kept: string[] = [];
    let count = 0;
    for (const s of sents) {
      const w = countWordsVi(s);
      if (kept.length > 0 && count + w > maxWords) break;
      kept.push(s);
      count += w;
    }
    const candidate = kept.join(' ').trim();
    if (countWordsVi(candidate) <= maxWords && candidate.length > 0) return candidate;
  }
  const sliced = words.slice(0, maxWords).join(' ').replace(/[,;:\s]+$/, '');
  return /[.!?]$/.test(sliced) ? sliced : `${sliced}.`;
}

function mapAuxRuleToPalaceNote(
  entry: AuxiliaryRuleDataEntry,
  palace: TopicPalaceInput,
  nominalAge?: number,
): PalaceReadingNoteV2 {
  const cleanSec = entry.section.replace(/^II\.\s*/i, '').trim();
  const idSlug = cleanSec.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  const starPreview = entry.stars.slice(0, 3).join(', ');
  const cleanedMeaning = applyCorporatePmoReplacements(
    sanitizeConsumerProse(
      normalizeBrightnessEnumsInText(
        calibratePalaceAndAgeCue(stripRepeatedDisclaimers(entry.text), palace.palaceName, nominalAge),
        'nam-phai',
      ),
    ),
  );
  return {
    id: `aux-${idSlug}`,
    palace: palace.palaceName,
    section: cleanSec,
    term: entry.stars.slice(0, 3).join(' · '),
    placementVi: `Cung ${palace.palaceName} (${palace.branchVi}) có ${starPreview}.`,
    meaningVi: cleanedMeaning,
    practicalCueVi: applyCorporatePmoReplacements(
      sanitizeConsumerProse(
        `Đối chiếu tính chất của ${entry.stars.slice(0, 2).join(', ')} khi xử lý việc thuộc cung ${palace.palaceName}.`,
      ),
    ),
    flipConditionVi: `Cường độ thay đổi tùy chính tinh và Tuần – Triệt tại ${palace.palaceName}.`,
    sourceVi: `Tử Vi Đẩu Số Tân Biên, phần II, mục ${cleanSec}.`,
  };
}

function attachAuxNotesToPalace(
  baseNotes: PalaceReadingNoteV2[],
  palace: TopicPalaceInput | undefined,
  allPalaces: readonly TopicPalaceInput[],
  nominalAge?: number,
): PalaceReadingNoteV2[] {
  if (!palace || palace.palaceName === 'Tật Ách' || baseNotes.length >= 2) {
    return baseNotes;
  }
  const out = [...baseNotes];
  const seenSections = new Set(out.map((n) => n.section));
  const seenTerms = new Set(out.map((n) => n.term.toLowerCase()));
  const auxHits = matchAuxiliaryRulesForPalace(palace, allPalaces);
  for (const entry of auxHits) {
    if (out.length >= 2) break;
    const cleanSec = entry.section.replace(/^II\.\s*/i, '').trim();
    const note = mapAuxRuleToPalaceNote(entry, palace, nominalAge);
    if (seenSections.has(cleanSec) || seenTerms.has(note.term.toLowerCase())) continue;
    seenSections.add(cleanSec);
    seenTerms.add(note.term.toLowerCase());
    out.push(note);
  }
  return out;
}

const ROBOTIC_ABSTENTION_SUMMARY_RE =
  /bị chặn không áp dụng|quy tắc đơn thủ|quy tắc đồng cung yêu cầu|tạm dừng quy tắc|chưa đủ điều kiện/i;

function buildBacPhaiPalaceSummaryVi(params: {
  readonly palace: TopicPalaceInput;
  readonly allPalaces: readonly TopicPalaceInput[];
  readonly bacPhaiContext: BacPhaiContextInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly topRule?: SiloMatchedRuleInput | undefined;
}): string {
  const { palace, allPalaces, bacPhaiContext, palaceAgeByBranch, topRule } = params;
  const isLaiNhan = bacPhaiContext?.laiNhanCung?.primaryBranchIndex === palace.branchIndex;
  const aux18 = palace.minorStars
    .filter((s) => BAC_PHAI_4_TRO_TINH.has(s.name) || s.name === 'Tả Phụ')
    .map((s) => s.name);
  const auxTag = aux18.length > 0 ? ` phối trợ tinh ${aux18.join(', ')}` : '';
  const lncTag = isLaiNhan ? ', đồng thời là Lai Nhân Cung gốc của lá số' : '';

  let base: string;
  if (palace.majorStars.length > 0) {
    const majors = palace.majorStars.map((s) => formatLocalizedStarLabel(s, 'bac-phai-phi-tinh')).join(', ');
    base = `Theo Bắc Phái Phi Tinh, cung ${palace.palaceName} (${palace.branchVi}) tọa ${majors}${auxTag}${lncTag}.`;
  } else if (palace.borrowedMajorStars.length > 0) {
    const borrowed = palace.borrowedMajorStars
      .map((s) => formatLocalizedStarLabel(s, 'bac-phai-phi-tinh'))
      .join(', ');
    base = `Theo Bắc Phái Phi Tinh, cung ${palace.palaceName} (${palace.branchVi}) không chính tinh trực tọa${auxTag}, đối cung xung chiếu ${borrowed} làm trục tham chiếu${lncTag}.`;
  } else {
    base = `Theo Bắc Phái Phi Tinh, cung ${palace.palaceName} (${palace.branchVi}) không chính tinh trực tọa${auxTag}, lấy Phi Tứ Hóa xuất nhập làm trục luận${lncTag}.`;
  }

  const palaceOwnStarSet = new Set(
    [...palace.majorStars, ...palace.minorStars, ...palace.borrowedMajorStars].map((s) => s.name.trim()),
  );
  const matrixFlights =
    bacPhaiContext?.phiCungMatrix?.find((row) => row.fromBranchIndex === palace.branchIndex)?.flights ??
    (bacPhaiContext?.outboundFlights ?? []).filter((f) => f.fromBranchIndex === palace.branchIndex);
  const loc = matrixFlights.find((f) => f.transform === 'Hóa Lộc');
  const ky = matrixFlights.find((f) => f.transform === 'Hóa Kỵ');
  const flightParts: string[] = [];
  if (loc) {
    const locStarPrefix = palaceOwnStarSet.has(loc.starName.trim()) ? `${loc.starName} ` : '';
    flightParts.push(
      loc.isSelfTransform
        ? `${locStarPrefix}Ly Tâm Tự Hóa Lộc`
        : `phi ${locStarPrefix}Hóa Lộc nhập ${loc.targetPalaceName} (${loc.targetBranchVi})`,
    );
  }
  if (ky) {
    const kyStarPrefix = palaceOwnStarSet.has(ky.starName.trim()) ? `${ky.starName} ` : '';
    if (ky.isSelfTransform) {
      flightParts.push(`${kyStarPrefix}Ly Tâm Tự Hóa Kỵ`);
    } else {
      const oppTail = ky.oppositePalaceName ? `, xung ${ky.oppositePalaceName}` : '';
      flightParts.push(`phi ${kyStarPrefix}Hóa Kỵ nhập ${ky.targetPalaceName} (${ky.targetBranchVi})${oppTail}`);
    }
  }

  const tuHoaEntry = bacPhaiContext?.tuHoaByBranch?.find((e) => e.branchIndex === palace.branchIndex);
  const selfItem =
    tuHoaEntry?.centripetalTransforms[0] ??
    tuHoaEntry?.selfTransforms[0];
  let tuHoaSentence = '';
  if (selfItem && selfItem.starName) {
    const hoaShort = selfItem.transform.replace(/^Hóa\s+/i, '').trim();
    const stPrefix = palaceOwnStarSet.has(selfItem.starName.trim()) ? `${selfItem.starName} ` : '';
    const isHt = Boolean(tuHoaEntry?.centripetalTransforms[0]);
    if (isHt) {
      const opp = allPalaces.find((p) => p.branchIndex === getXungChieuIndex(palace.branchIndex));
      tuHoaSentence = `${stPrefix}Hướng Tâm Tự Hóa ${hoaShort} từ đối cung ${opp?.palaceName ?? 'đối ứng'} phi Hóa ${hoaShort} nhập ${palace.palaceName}.`;
    } else if (!flightParts.some((fp) => fp.includes('Tự Hóa'))) {
      tuHoaSentence = `${stPrefix}Ly Tâm Tự Hóa ${hoaShort}.`;
    }
  } else if (bacPhaiContext?.selfTransforms) {
    const st = bacPhaiContext.selfTransforms.find((x) => x.branchIndex === palace.branchIndex && x.starName);
    if (st && st.starName) {
      const hoaShort = st.transform.replace(/^Hóa\s+/i, '').trim();
      const stPrefix = palaceOwnStarSet.has(st.starName.trim()) ? `${st.starName} ` : '';
      if (st.kind === 'huong_tam') {
        const opp = allPalaces.find((p) => p.branchIndex === getXungChieuIndex(palace.branchIndex));
        tuHoaSentence = `${stPrefix}Hướng Tâm Tự Hóa ${hoaShort} từ đối cung ${opp?.palaceName ?? 'đối ứng'} phi Hóa ${hoaShort} nhập ${palace.palaceName}.`;
      } else if (!flightParts.some((fp) => fp.includes('Tự Hóa'))) {
        tuHoaSentence = `${stPrefix}Ly Tâm Tự Hóa ${hoaShort}.`;
      }
    }
  }

  const parts = [base];
  if (flightParts.length > 0) parts.push(`Chiều phi cung: ${flightParts.join('; ')}.`);
  if (tuHoaSentence) parts.push(tuHoaSentence);
  if (flightParts.length === 0 && topRule) {
    const claimSnippet = firstCleanSentence(topRule.claimVi, 18);
    const hasForeignStar =
      /Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Văn Xương|Văn Khúc|Tả Phù|Tả Phụ|Hữu Bật/i.test(
        claimSnippet,
      ) &&
      ![...palaceOwnStarSet].some((st) => claimSnippet.includes(st));
    if (!hasForeignStar) parts.push(claimSnippet);
  }

  const joined = parts.join(' ').replace(/\s+/g, ' ').trim();
  const pure = enforceBacPhaiProsePurity(joined, allPalaces, palaceAgeByBranch) || joined;
  return capSummaryWordsCleanly(
    applyCorporatePmoReplacements(
      sanitizeConsumerProse(normalizeBrightnessEnumsInText(pure, 'bac-phai-phi-tinh')),
    ),
    70,
  );
}

function appendAuxSynthesisIfMissing(
  baseSummary: string,
  palace: TopicPalaceInput,
  allPalaces: readonly TopicPalaceInput[],
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh',
  maxWords = 70,
): string {
  const minorNames = palace.minorStars.map((s) => s.name.trim()).filter(Boolean);
  if (minorNames.length === 0) return capSummaryWordsCleanly(baseSummary, maxWords);
  const alreadyNamed = minorNames.some((name) => baseSummary.includes(name));
  if (alreadyNamed) return capSummaryWordsCleanly(baseSummary, maxWords);
  const auxSent = buildPalaceAuxSynthesisSentence(palace, allPalaces, silo);
  if (!auxSent) return capSummaryWordsCleanly(baseSummary, maxWords);
  const cleanAux = applyCorporatePmoReplacements(
    sanitizeConsumerProse(normalizeBrightnessEnumsInText(auxSent, silo)),
  );
  const combined = `${baseSummary.trim()} ${cleanAux}`.trim();
  return capSummaryWordsCleanly(combined, maxWords);
}

function buildFullNamPhaiThayBoiSummary(
  palace: TopicPalaceInput,
  effectivePalaces: readonly TopicPalaceInput[],
  nominalAge?: number,
): { text: string; cap: number } {
  const hasTuanTriet = Boolean(palace.tuanTrung || palace.trietLo);
  const cap = hasTuanTriet ? 112 : 72;
  let text = buildThayBoiPalaceSummaryVi(palace, effectivePalaces, {
    silo: 'nam-phai',
    ...(nominalAge !== undefined ? { nominalAge } : {}),
    maxWords: hasTuanTriet ? 120 : 72,
  });
  if (hasTuanTriet && !/Tuần|Triệt/i.test(text)) {
    const tt = translateTuanTrietNaturalVi(palace, nominalAge);
    if (tt) text = `${text} ${tt}`;
  }
  const clean = applyCorporatePmoReplacements(
    sanitizeConsumerProse(normalizeBrightnessEnumsInText(text, 'nam-phai')),
  );
  return { text: clean, cap };
}

function buildPalaceDetailsByBranch(
  input: ReadingDocumentBuilderInput,
  effectivePalaces: readonly TopicPalaceInput[],
  packetsByTopic: Readonly<Record<GroundedReadingTopic, ReadingEvidencePacket>>,
  chartMeta: ReadingChartMetaInput,
  nominalAge?: number,
): Readonly<Record<number, PalaceReadingDetailV2>> {
  const details: Record<number, PalaceReadingDetailV2> = {};
  const guardYoungAgeText = (text: string): string =>
    typeof nominalAge === 'number' && nominalAge < 23
      ? text.replace(/\bbạn đời\b/gi, 'người đồng hành')
      : text;

  // Non-Nam-Phái silos: clean school-native palace summaries with ZERO Nam Phái / Tân Biên bleed
  // and lean wire size (Tật Ách always strictly cultural-only with notes: []).
  if (input.silo !== 'nam-phai') {
    const rulesByDomain = new Map<string, SiloMatchedRuleInput[]>();
    for (const r of input.siloMatchedRules ?? []) {
      if (r.silo !== input.silo || r.domain === 'tat_ach') continue;
      const calibrated =
        input.silo === 'toan-thu'
          ? calibrateToanThuRuleByBrightness(r, effectivePalaces)
          : enrichBacPhaiKbRule(r, input.bacPhaiContext, effectivePalaces, input.palaceAgeByBranch);
      const list = rulesByDomain.get(calibrated.domain) ?? [];
      list.push(calibrated);
      rulesByDomain.set(calibrated.domain, list);
    }

    for (const palace of effectivePalaces) {
      const rawVcdNotice =
        palace.voChinhDieu || palace.majorStars.length === 0
          ? normalizeBrightnessEnumsInText(
              sanitizeConsumerProse(
                palace.borrowedMajorStars.length > 0
                  ? input.silo === 'bac-phai-phi-tinh'
                    ? `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu; đối cung xung chiếu (${palace.borrowedMajorStars.map((s) => formatLocalizedStarLabel(s, input.silo)).join(', ')}) chỉ dùng tham chiếu đối ứng, không tính như sao cư trực tiếp.`
                    : `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu; sao mượn từ cung đối chiếu (${palace.borrowedMajorStars.map((s) => formatLocalizedStarLabel(s, input.silo)).join(', ')}) chỉ dùng tham khảo chiếu, không tính như sao cư trực tiếp.`
                  : input.silo === 'bac-phai-phi-tinh'
                    ? `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu trong hệ Phi Tinh, đọc qua trục Phi Tứ Hóa toàn bàn.`
                    : `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu (không có chính tinh cư trực tiếp).`,
              ),
              input.silo,
            )
          : null;
      const vcdNoticeVi =
        rawVcdNotice && input.silo === 'bac-phai-phi-tinh'
          ? enforceBacPhaiProsePurity(rawVcdNotice, effectivePalaces, input.palaceAgeByBranch) || rawVcdNotice
          : rawVcdNotice;

      if (palace.palaceName === 'Tật Ách') {
        const rawTatSummary =
          describeHealthCulturalFacts(palace) ??
          `Cung Tật Ách (${palace.branchVi}): chỉ ghi nhận dữ kiện vị trí sao, không quy nạp sang y khoa.`;
        const bacPhaiTatSummary = `Theo Bắc Phái Phi Tinh, cung Tật Ách (${palace.branchVi}) tọa ${palace.majorStars.length > 0 ? palace.majorStars.map((s) => s.name).join(' – ') : 'thế Vô Chính Diệu'}, dùng tham khảo nhịp điều hòa sinh hoạt hằng ngày.`;
        const cleanTatSummary = sanitizeConsumerProse(
          normalizeBrightnessEnumsInText(
            input.silo === 'bac-phai-phi-tinh'
              ? enforceBacPhaiProsePurity(bacPhaiTatSummary, effectivePalaces, input.palaceAgeByBranch) ||
                  bacPhaiTatSummary
              : rawTatSummary,
            input.silo,
          ),
        );
        details[palace.branchIndex] = {
          branchIndex: palace.branchIndex,
          branchVi: palace.branchVi,
          palaceName: palace.palaceName,
          isFivePalaceSource: false,
          supported: true,
          summaryVi: cleanTatSummary,
          notes: [],
          abstentionVi: null,
          vcdNoticeVi,
          culturalScopeNoteVi: buildVariedTatAchScopeNoteVi(palace, chartMeta, input.silo),
        };
        continue;
      }

      const domain = PALACE_NAME_TO_KB_DOMAIN[palace.palaceName];
      const topRule = domain ? rulesByDomain.get(domain)?.[0] : undefined;

      let summaryVi: string;
      if (input.silo === 'bac-phai-phi-tinh') {
        summaryVi = buildBacPhaiPalaceSummaryVi({
          palace,
          allPalaces: effectivePalaces,
          bacPhaiContext: input.bacPhaiContext,
          palaceAgeByBranch: input.palaceAgeByBranch,
          topRule,
        });
      } else {
        const thayBoiBase = buildThayBoiPalaceSummaryVi(palace, effectivePalaces, {
          silo: 'toan-thu',
          ...(nominalAge !== undefined ? { nominalAge } : {}),
          maxWords: topRule ? 48 : 70,
        });
        const combinedToanThu = topRule
          ? `${thayBoiBase} ${firstCleanSentence(topRule.claimVi, 22)}`
          : thayBoiBase;
        summaryVi = capSummaryWordsCleanly(
          applyCorporatePmoReplacements(
            normalizeBrightnessEnumsInText(
              sanitizeConsumerProse(combinedToanThu.replace(/Tử Vi Đẩu Số Tân Biên|Tân Biên|Vân Đằng Thái Thứ Lang/gi, 'Toàn Thư')),
              'toan-thu',
            ),
          ),
          70,
        );
      }

      details[palace.branchIndex] = {
        branchIndex: palace.branchIndex,
        branchVi: palace.branchVi,
        palaceName: palace.palaceName,
        isFivePalaceSource: FIVE_NON_DEFAULT_PALACE_NAMES.has(palace.palaceName),
        supported: true,
        summaryVi: guardYoungAgeText(summaryVi),
        notes: [],
        abstentionVi: null,
        vcdNoticeVi,
      };
    }
    return details;
  }

  // 1. Evaluate all 5 non-default palaces via Tier 2 fivePalacesRules.ts (clean internal line markers)
  const effectiveByBranch = new Map(effectivePalaces.map((p) => [p.branchIndex, p]));
  const fivePalacesMap = evaluateAllFivePalacesDetailV2({
    silo: input.silo,
    isInvariantMasked: !input.hourKnown,
    palacesByBranch: effectivePalaces,
  });
  for (const [k, v] of Object.entries(fivePalacesMap)) {
    const branchIdxKey = Number(k);
    const palaceObj = effectiveByBranch.get(branchIdxKey);
    const cleanedPrimaryNotes: PalaceReadingNoteV2[] = v.notes.map((n) => ({
      id: n.id,
      palace: n.palace,
      section: n.section,
      term: n.term,
      placementVi: sanitizeConsumerProse(normalizeBrightnessEnumsInText(n.placementVi, input.silo)),
      meaningVi: applyCorporatePmoReplacements(
        sanitizeConsumerProse(
          normalizeBrightnessEnumsInText(
            calibratePalaceAndAgeCue(stripRepeatedDisclaimers(n.meaningVi), n.palace, nominalAge),
            input.silo,
          ),
        ),
      ),
      practicalCueVi: applyCorporatePmoReplacements(
        sanitizeConsumerProse(
          normalizeBrightnessEnumsInText(
            calibratePalaceAndAgeCue(stripRepeatedDisclaimers(n.practicalCueVi), n.palace, nominalAge),
            input.silo,
          ),
        ),
      ),
      flipConditionVi: compactFlipCondition(n.flipConditionVi),
      sourceVi: stripInternalCorpusMarkers(n.sourceVi),
      ...(n.direction ? { direction: n.direction } : {}),
      ...(n.toanThuNoteVi ? { toanThuNoteVi: sanitizeConsumerProse(n.toanThuNoteVi) } : {}),
    }));
    const notes = attachAuxNotesToPalace(
      cleanedPrimaryNotes,
      palaceObj,
      effectivePalaces,
      nominalAge,
    );
    const cleanFiveAbs = v.abstentionVi
      ? sanitizeConsumerProse(normalizeBrightnessEnumsInText(v.abstentionVi, input.silo)) || null
      : null;
    const rawCalibratedFiveSummary = applyCorporatePmoReplacements(
      sanitizeConsumerProse(
        normalizeBrightnessEnumsInText(
          calibratePalaceAndAgeCue(v.summaryVi, v.palaceName, nominalAge),
          input.silo,
        ),
      ),
    );
    const fiveCap = palaceObj && (palaceObj.tuanTrung || palaceObj.trietLo) ? 112 : 72;
    const isRoboticFiveSummary =
      notes.length === 0 ||
      ROBOTIC_ABSTENTION_SUMMARY_RE.test(rawCalibratedFiveSummary) ||
      ROBOTIC_ABSTENTION_SUMMARY_RE.test(v.summaryVi);
    const fiveThayBoi =
      isRoboticFiveSummary && palaceObj
        ? buildFullNamPhaiThayBoiSummary(palaceObj, effectivePalaces, nominalAge)
        : undefined;
    const baseFiveSummary = fiveThayBoi ? fiveThayBoi.text : rawCalibratedFiveSummary;
    const summaryVi =
      notes.length > 0 && palaceObj
        ? appendAuxSynthesisIfMissing(baseFiveSummary, palaceObj, effectivePalaces, 'nam-phai', fiveCap)
        : capSummaryWordsCleanly(baseFiveSummary, fiveCap);

    details[branchIdxKey] = {
      ...v,
      summaryVi: guardYoungAgeText(summaryVi),
      ...(cleanFiveAbs ? { abstentionVi: guardYoungAgeText(cleanFiveAbs) } : {}),
      notes: notes.map((n) => ({
        ...n,
        meaningVi: guardYoungAgeText(n.meaningVi),
        practicalCueVi: guardYoungAgeText(n.practicalCueVi),
      })),
    };
  }

  // 2. Gather matched Tử Vi rules by palace name from the 5 grounded topic packets
  const rulesByPalace = new Map<string, EvidenceMatchedRule[]>();
  const seenRuleId = new Set<string>();
  for (const topic of GROUNDED_READING_TOPICS) {
    const packet = packetsByTopic[topic];
    for (const rule of packet.matchedRules) {
      if (rule.system !== 'tuvi-nam-phai') continue;
      if (seenRuleId.has(rule.ruleId)) continue;
      seenRuleId.add(rule.ruleId);
      const list = rulesByPalace.get(rule.palace) ?? [];
      list.push(rule);
      rulesByPalace.set(rule.palace, list);
    }
  }

  // 3. Populate remaining 7 palaces (Tật Ách + 6 core reading palaces)
  for (const palace of effectivePalaces) {
    if (details[palace.branchIndex]) continue;

    const vcdNoticeVi = palace.voChinhDieu || palace.majorStars.length === 0
      ? sanitizeConsumerProse(
          palace.borrowedMajorStars.length > 0
            ? `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu; sao mượn từ cung đối chiếu (${palace.borrowedMajorStars.map((s) => formatLocalizedStarLabel(s, input.silo)).join(', ')}) chỉ dùng tham khảo chiếu, không tính như sao cư trực tiếp.`
            : `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu (không có chính tinh cư trực tiếp).`,
        )
      : null;

    if (palace.palaceName === 'Tật Ách') {
      details[palace.branchIndex] = {
        branchIndex: palace.branchIndex,
        branchVi: palace.branchVi,
        palaceName: palace.palaceName,
        isFivePalaceSource: false,
        supported: true,
        summaryVi: sanitizeConsumerProse(
          normalizeBrightnessEnumsInText(
            describeHealthCulturalFacts(palace) ??
              `Cung Tật Ách (${palace.branchVi}): chỉ ghi nhận dữ kiện vị trí sao, không quy nạp bệnh lý.`,
            input.silo,
          ),
        ),
        notes: [],
        abstentionVi: null,
        vcdNoticeVi,
        culturalScopeNoteVi: buildVariedTatAchScopeNoteVi(palace, chartMeta, input.silo),
      };
      continue;
    }

    const palaceRules = input.silo === 'nam-phai' ? (rulesByPalace.get(palace.palaceName) ?? []) : [];
    const primaryCoreNotes: PalaceReadingNoteV2[] = palaceRules.map((r) => {
      const mapped = mapRuleToPalaceNote(r, nominalAge);
      return {
        ...mapped,
        meaningVi: applyCorporatePmoReplacements(mapped.meaningVi),
        practicalCueVi: applyCorporatePmoReplacements(mapped.practicalCueVi),
      };
    });
    const notes = attachAuxNotesToPalace(
      primaryCoreNotes,
      palace,
      effectivePalaces,
      nominalAge,
    );

    let summaryVi: string;
    let abstentionVi: string | null = null;

    const coreCap = palace.tuanTrung || palace.trietLo ? 112 : 72;
    if (primaryCoreNotes.length > 0) {
      const baseNoteSummary = applyCorporatePmoReplacements(
        sanitizeConsumerProse(
          normalizeBrightnessEnumsInText(
            notes
              .slice(0, 2)
              .map((n) => `${n.term} — ${stripRepeatedDisclaimers(n.meaningVi)}`)
              .join(' '),
            input.silo,
          ),
        ),
      );
      const fallbackThayBoi = buildFullNamPhaiThayBoiSummary(palace, effectivePalaces, nominalAge);
      summaryVi = ROBOTIC_ABSTENTION_SUMMARY_RE.test(baseNoteSummary)
        ? appendAuxSynthesisIfMissing(fallbackThayBoi.text, palace, effectivePalaces, 'nam-phai', coreCap)
        : appendAuxSynthesisIfMissing(baseNoteSummary, palace, effectivePalaces, 'nam-phai', coreCap);
      abstentionVi = null;
    } else {
      const cleanAbs = sanitizeConsumerProse(
        normalizeBrightnessEnumsInText(
          describePalaceAbstention(palace, `cung ${palace.palaceName}`),
          input.silo,
        ),
      );
      abstentionVi = cleanAbs || null;
      const thayBoiCore = buildFullNamPhaiThayBoiSummary(palace, effectivePalaces, nominalAge);
      summaryVi =
        notes.length > 0
          ? appendAuxSynthesisIfMissing(thayBoiCore.text, palace, effectivePalaces, 'nam-phai', coreCap)
          : capSummaryWordsCleanly(thayBoiCore.text, coreCap);
    }

    details[palace.branchIndex] = {
      branchIndex: palace.branchIndex,
      branchVi: palace.branchVi,
      palaceName: palace.palaceName,
      isFivePalaceSource: false,
      supported: true,
      summaryVi: guardYoungAgeText(summaryVi),
      notes: notes.map((n) => ({
        ...n,
        meaningVi: guardYoungAgeText(n.meaningVi),
        practicalCueVi: guardYoungAgeText(n.practicalCueVi),
      })),
      abstentionVi: abstentionVi ? guardYoungAgeText(abstentionVi) : null,
      vcdNoticeVi,
    };
  }

  return details;
}

export function buildReadingDocumentV2(input: ReadingDocumentBuilderInput): ReadingDocumentV2 {
  const hourKnown = Boolean(input.hourKnown && input.palacesByBranch.length === 12);
  const siloBoundaryNoteVi = buildSiloBoundaryNote(input.silo);
  const tanBienBirthContext = mapTanBienBirthContextV2(input);

  // Unknown-hour path: strict date_only mode with 0 12-palace claims or inferred hours
  if (!hourKnown) {
    const dateReading = buildDateReadingV2(input, tanBienBirthContext);
    const hero = buildDateOnlyHero(input, dateReading);
    return {
      schemaVersion: READING_DOCUMENT_SCHEMA_VERSION,
      ruleVersion: READING_DOCUMENT_RULE_VERSION,
      mode: 'date_only',
      silo: input.silo,
      ...(siloBoundaryNoteVi ? { siloBoundaryNoteVi } : {}),
      targetYear: input.targetYear,
      hero,
      chapters: [],
      dateReading,
      palaceDetailsByBranch: {},
      ...(tanBienBirthContext ? { tanBienBirthContext } : {}),
      methodologyFooterVi: buildMethodologyFooterVi(input.silo),
    };
  }

  // Known-hour path: sanitize palaces & chapterEvidence strictly by active silo
  const effectivePalacesByBranch = sanitizePalacesForSilo(input.palacesByBranch, input.silo);
  const effectiveChapterEvidenceById = sanitizeChapterEvidenceForSilo(
    input.chapterEvidenceById,
    effectivePalacesByBranch,
    input.silo,
  );
  const isBacPhai = input.silo === 'bac-phai-phi-tinh';

  const napAmElementVi: FiveElementVi | undefined = lookupTanBienNapAm(input.napAmVi)?.elementVi;
  const lunarSeasonVi = input.lunarSeasonVi ?? deriveLunarSeasonFromMonth(input.lunarMonth);
  const rawMatchingAnnual =
    input.annual && input.annual.targetYear === input.targetYear ? input.annual : undefined;
  const matchingAnnual =
    rawMatchingAnnual && isBacPhai
      ? { ...rawMatchingAnnual, tieuHanPalaceBranch: null }
      : rawMatchingAnnual;

  const packetsByTopic = {} as Record<GroundedReadingTopic, ReadingEvidencePacket>;
  const excerptsByTopic = {} as Record<GroundedReadingTopic, readonly SourceExcerpt[]>;

  for (const topic of GROUNDED_READING_TOPICS) {
    const existing = input.precomputedReadings?.[topic];
    if (existing) {
      packetsByTopic[topic] = existing.packet;
      excerptsByTopic[topic] = existing.supportingExcerpts;
    } else {
      packetsByTopic[topic] = buildTopicEvidencePacketCore(
        {
          silo: input.silo,
          hourKnown: true,
          hourCertaintyMode: input.hourCertaintyMode,
          palacesByBranch: effectivePalacesByBranch,
          ...(input.menhBranch !== undefined ? { menhBranch: input.menhBranch } : {}),
          ...(input.thanBranch !== undefined ? { thanBranch: input.thanBranch } : {}),
          ...(input.lunarYearStemVi ? { lunarYearStemVi: input.lunarYearStemVi } : {}),
          ...(lunarSeasonVi ? { lunarSeasonVi } : {}),
          ...(input.shichenBranchVi ? { shichenBranchVi: input.shichenBranchVi } : {}),
          ...(napAmElementVi ? { napAmElementVi } : {}),
          ...(matchingAnnual ? { annual: matchingAnnual } : {}),
          ...(input.bazi ? { bazi: input.bazi } : {}),
        },
        topic,
      );
      excerptsByTopic[topic] = [];
    }
  }

  const findPalace = (name: string) => effectivePalacesByBranch.find((p) => p.palaceName === name);
  const menhPalace =
    effectivePalacesByBranch.find((p) => p.isMenh && p.palaceName === 'Mệnh') ?? findPalace('Mệnh');
  const thanPalace =
    effectivePalacesByBranch.find((p) => p.isThan) ??
    (input.thanBranch !== undefined
      ? effectivePalacesByBranch.find((p) => p.branchIndex === input.thanBranch)
      : undefined);
  const phucDucPalace = findPalace('Phúc Đức');
  const quanLocPalace = findPalace('Quan Lộc');
  const taiBachPalace = findPalace('Tài Bạch');
  const dienTrachPalace = findPalace('Điền Trạch');
  const phuThePalace = findPalace('Phu Thê');
  const tatAchPalace = findPalace('Tật Ách');

  const resolvedChartMeta: ReadingChartMetaInput = {
    ...(input.cucNameVi ? { cucNameVi: input.cucNameVi } : {}),
    ...(input.menhCucRelationVi ? { menhCucRelationVi: input.menhCucRelationVi } : {}),
    ...(input.amDuongLyVi ? { amDuongLyVi: input.amDuongLyVi } : {}),
    ...(input.yinYangLabelVi ? { yinYangLabelVi: input.yinYangLabelVi } : {}),
    ...(input.napAmVi ? { napAmVi: input.napAmVi } : {}),
    ...(lunarSeasonVi ? { lunarSeasonVi } : {}),
    ...(input.chartMeta ?? {}),
  };

  const isValidBranchIndex = (v: number | null | undefined): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 12;

  const resolvedTiming: ReadingTimingContextInput | undefined =
    input.timing || matchingAnnual
      ? (() => {
          const t = input.timing;
          const a = matchingAnnual;
          const resolvedYear = t?.targetYear ?? input.targetYear;
          const annualMatchesYear = Boolean(a && a.targetYear === resolvedYear);

          const rawDhBranch =
            t?.daiHanPalaceBranch !== undefined
              ? t.daiHanPalaceBranch
              : annualMatchesYear
                ? (a?.activeDaiHanPalaceBranch ?? null)
                : null;
          const dhBranch = isValidBranchIndex(rawDhBranch) ? rawDhBranch : null;
          const dhPalace =
            dhBranch !== null
              ? effectivePalacesByBranch.find((p) => p.branchIndex === dhBranch)
              : undefined;
          const dhAge = dhBranch !== null ? input.palaceAgeByBranch?.[dhBranch] : undefined;

          const rawLnBranch =
            t?.luuNienPalaceBranch !== undefined
              ? t.luuNienPalaceBranch
              : annualMatchesYear
                ? (a?.luuNienPalaceBranch ?? null)
                : null;
          const lnBranch = isValidBranchIndex(rawLnBranch) ? rawLnBranch : null;

          const rawThBranch = isBacPhai
            ? null
            : t?.tieuHanPalaceBranch !== undefined
              ? t.tieuHanPalaceBranch
              : annualMatchesYear
                ? (a?.tieuHanPalaceBranch ?? null)
                : null;
          const thBranch = isValidBranchIndex(rawThBranch) ? rawThBranch : null;

          const lnPalace =
            lnBranch !== null
              ? effectivePalacesByBranch.find((p) => p.branchIndex === lnBranch)
              : undefined;
          const thPalace =
            thBranch !== null
              ? effectivePalacesByBranch.find((p) => p.branchIndex === thBranch)
              : undefined;

          const yearCanChiVi =
            t?.yearCanChiVi ?? (annualMatchesYear ? a?.yearCanChiVi : undefined);
          const daiHanPalaceName = t?.daiHanPalaceName ?? dhPalace?.palaceName;
          const daiHanBranchVi = t?.daiHanBranchVi ?? dhPalace?.branchVi;
          const daiHanStemVi = t?.daiHanStemVi ?? dhAge?.stemVi;
          const daiHanStartAge = t?.daiHanStartAge ?? dhAge?.daiHanStartAge;
          const daiHanEndAge = t?.daiHanEndAge ?? dhAge?.daiHanEndAge;
          const luuNienPalaceName = t?.luuNienPalaceName ?? lnPalace?.palaceName;
          const luuNienBranchVi = t?.luuNienBranchVi ?? lnPalace?.branchVi;
          const tieuHanPalaceName = isBacPhai ? undefined : (t?.tieuHanPalaceName ?? thPalace?.palaceName);
          const tieuHanBranchVi = isBacPhai ? undefined : (t?.tieuHanBranchVi ?? thPalace?.branchVi);

          return {
            targetYear: resolvedYear,
            ...(yearCanChiVi ? { yearCanChiVi } : {}),
            ...(t?.nominalAge !== undefined ? { nominalAge: t.nominalAge } : {}),
            ...(t?.banMenhSihua ? { banMenhSihua: t.banMenhSihua } : {}),
            daiHanPalaceBranch: dhBranch,
            ...(daiHanPalaceName ? { daiHanPalaceName } : {}),
            ...(daiHanBranchVi ? { daiHanBranchVi } : {}),
            ...(daiHanStemVi ? { daiHanStemVi } : {}),
            ...(daiHanStartAge !== undefined ? { daiHanStartAge } : {}),
            ...(daiHanEndAge !== undefined ? { daiHanEndAge } : {}),
            ...(t?.daiHanSihua ? { daiHanSihua: t.daiHanSihua } : {}),
            luuNienPalaceBranch: lnBranch,
            ...(luuNienPalaceName ? { luuNienPalaceName } : {}),
            ...(luuNienBranchVi ? { luuNienBranchVi } : {}),
            tieuHanPalaceBranch: thBranch,
            ...(tieuHanPalaceName ? { tieuHanPalaceName } : {}),
            ...(tieuHanBranchVi ? { tieuHanBranchVi } : {}),
            ...(t?.luuNienSihua ? { luuNienSihua: t.luuNienSihua } : {}),
            ...(t?.activeBaziDaiVanVi ? { activeBaziDaiVanVi: t.activeBaziDaiVanVi } : {}),
            ...(t?.activeBaziDaiVan ? { activeBaziDaiVan: t.activeBaziDaiVan } : {}),
            ...(t?.baziPhuUcDungThanVi ? { baziPhuUcDungThanVi: t.baziPhuUcDungThanVi } : {}),
          };
        })()
      : undefined;

  // Pre-compute zero-PII ChartNarrativeSpineV2 in-memory BEFORE composing Chapters 1–6
  const narrativeSpine = buildChartNarrativeSpineV2({
    allPalaces: effectivePalacesByBranch,
    menhPalace,
    thanPalace,
    chartMeta: resolvedChartMeta,
    timing: resolvedTiming,
    annual: matchingAnnual,
    lunarYearStemVi: input.lunarYearStemVi,
    targetYear: input.targetYear,
    silo: input.silo,
  });

  const annualPalaces: TopicPalaceInput[] = [];
  if (resolvedTiming?.daiHanPalaceBranch != null) {
    const dh = effectivePalacesByBranch.find((p) => p.branchIndex === resolvedTiming.daiHanPalaceBranch);
    if (dh) annualPalaces.push(dh);
  }
  if (isBacPhai) {
    // Bắc Phái Phi Tinh uses Đại Vận + Lưu Niên ONLY (NEVER Tiểu Hạn!)
    if (resolvedTiming?.luuNienPalaceBranch != null) {
      const ln = effectivePalacesByBranch.find((p) => p.branchIndex === resolvedTiming.luuNienPalaceBranch);
      if (ln && !annualPalaces.some((x) => x.branchIndex === ln.branchIndex)) annualPalaces.push(ln);
    }
  } else {
    if (resolvedTiming?.tieuHanPalaceBranch != null) {
      const th = effectivePalacesByBranch.find((p) => p.branchIndex === resolvedTiming.tieuHanPalaceBranch);
      if (th && !annualPalaces.some((x) => x.branchIndex === th.branchIndex)) annualPalaces.push(th);
    }
    if (annualPalaces.length === 0 && resolvedTiming?.luuNienPalaceBranch != null) {
      const ln = effectivePalacesByBranch.find((p) => p.branchIndex === resolvedTiming.luuNienPalaceBranch);
      if (ln) annualPalaces.push(ln);
    }
  }

  const sharedComposerContext = {
    allPalaces: effectivePalacesByBranch,
    ...(thanPalace ? { thanPalace } : {}),
    chartMeta: resolvedChartMeta,
    ...(matchingAnnual ? { annual: matchingAnnual } : {}),
    ...(resolvedTiming ? { timing: resolvedTiming } : {}),
    ...(input.palaceAgeByBranch ? { palaceAgeByBranch: input.palaceAgeByBranch } : {}),
    ...(input.bazi ? { bazi: input.bazi } : {}),
    ...(tanBienBirthContext ? { tanBienBirthContext } : {}),
    spine: narrativeSpine,
  };

  const tatAchDieuHau = evaluateCungThongDieuHau(input.bazi, { hourKnown: true });

  const banThanPalaces = [menhPalace, phucDucPalace].filter((p): p is TopicPalaceInput => Boolean(p));
  const nghePalaces = quanLocPalace ? [quanLocPalace] : [];
  const taiDienPalaces = [taiBachPalace, dienTrachPalace].filter((p): p is TopicPalaceInput => Boolean(p));
  const tinhCamPalaces = phuThePalace ? [phuThePalace] : [];

  const banThanSiloRules = selectChapterSiloRules({
    chapterId: 'ban-than',
    silo: input.silo,
    allSiloRules: input.siloMatchedRules,
    bacPhaiContext: input.bacPhaiContext,
    palaces: banThanPalaces,
    allPalaces: effectivePalacesByBranch,
    timing: resolvedTiming,
    targetYear: input.targetYear,
    palaceAgeByBranch: input.palaceAgeByBranch,
    lunarYearStemVi: input.lunarYearStemVi,
  });
  const ngheSiloRules = selectChapterSiloRules({
    chapterId: 'nghe',
    silo: input.silo,
    allSiloRules: input.siloMatchedRules,
    bacPhaiContext: input.bacPhaiContext,
    palaces: nghePalaces,
    allPalaces: effectivePalacesByBranch,
    timing: resolvedTiming,
    targetYear: input.targetYear,
    palaceAgeByBranch: input.palaceAgeByBranch,
    lunarYearStemVi: input.lunarYearStemVi,
  });
  const taiDienSiloRules = selectChapterSiloRules({
    chapterId: 'tai-dien',
    silo: input.silo,
    allSiloRules: input.siloMatchedRules,
    bacPhaiContext: input.bacPhaiContext,
    palaces: taiDienPalaces,
    allPalaces: effectivePalacesByBranch,
    timing: resolvedTiming,
    targetYear: input.targetYear,
    palaceAgeByBranch: input.palaceAgeByBranch,
    lunarYearStemVi: input.lunarYearStemVi,
  });
  const tinhCamSiloRules = selectChapterSiloRules({
    chapterId: 'tinh-cam',
    silo: input.silo,
    allSiloRules: input.siloMatchedRules,
    bacPhaiContext: input.bacPhaiContext,
    palaces: tinhCamPalaces,
    allPalaces: effectivePalacesByBranch,
    timing: resolvedTiming,
    targetYear: input.targetYear,
    palaceAgeByBranch: input.palaceAgeByBranch,
    lunarYearStemVi: input.lunarYearStemVi,
  });
  const theoNamSiloRules = selectChapterSiloRules({
    chapterId: 'theo-nam',
    silo: input.silo,
    allSiloRules: input.siloMatchedRules,
    bacPhaiContext: input.bacPhaiContext,
    palaces: annualPalaces,
    allPalaces: effectivePalacesByBranch,
    timing: resolvedTiming,
    targetYear: input.targetYear,
    palaceAgeByBranch: input.palaceAgeByBranch,
    lunarYearStemVi: input.lunarYearStemVi,
  });

  const tatAchScopeNoteVi = buildVariedTatAchScopeNoteVi(tatAchPalace, resolvedChartMeta, input.silo);
  const prioritizedTheoNamPacket = prioritizeTheoNamPacketRules(packetsByTopic['theo-nam']);

  const rawChapters: readonly ChapterDocumentV2[] = [
    composeChapterFromPacket({
      id: 'ban-than',
      titleVi: 'Bản thân · Mệnh – Thân – Phúc Đức',
      packet: packetsByTopic['ban-than'],
      supportingExcerpts: excerptsByTopic['ban-than'],
      palaces: banThanPalaces,
      primaryPalaceNames: ['Mệnh', 'Phúc Đức'],
      silo: input.silo,
      targetYear: input.targetYear,
      ...sharedComposerContext,
      ...(effectiveChapterEvidenceById?.['ban-than']
        ? { chapterEvidence: effectiveChapterEvidenceById['ban-than'] }
        : {}),
      ...(banThanSiloRules.length > 0 ? { siloRules: banThanSiloRules } : {}),
      ...(input.bacPhaiContext ? { bacPhaiContext: input.bacPhaiContext } : {}),
    }),
    composeChapterFromPacket({
      id: 'nghe',
      titleVi: 'Nghề nghiệp · Cung Quan Lộc',
      packet: packetsByTopic['nghe-nghiep'],
      supportingExcerpts: excerptsByTopic['nghe-nghiep'],
      palaces: nghePalaces,
      primaryPalaceNames: ['Quan Lộc'],
      silo: input.silo,
      targetYear: input.targetYear,
      ...sharedComposerContext,
      ...(effectiveChapterEvidenceById?.nghe
        ? { chapterEvidence: effectiveChapterEvidenceById.nghe }
        : {}),
      ...(ngheSiloRules.length > 0 ? { siloRules: ngheSiloRules } : {}),
      ...(input.bacPhaiContext ? { bacPhaiContext: input.bacPhaiContext } : {}),
    }),
    composeChapterFromPacket({
      id: 'tai-dien',
      titleVi: isBacPhai
        ? 'Tài Bạch – Điền Trạch · Phi Hóa Tài Sản'
        : 'Tài chính & Nhà cửa · Tài Bạch – Điền Trạch',
      packet: packetsByTopic['tai-dien'],
      supportingExcerpts: excerptsByTopic['tai-dien'],
      palaces: taiDienPalaces,
      primaryPalaceNames: ['Tài Bạch', 'Điền Trạch'],
      silo: input.silo,
      targetYear: input.targetYear,
      ...sharedComposerContext,
      ...(effectiveChapterEvidenceById?.['tai-dien']
        ? { chapterEvidence: effectiveChapterEvidenceById['tai-dien'] }
        : {}),
      ...(taiDienSiloRules.length > 0 ? { siloRules: taiDienSiloRules } : {}),
      ...(input.bacPhaiContext ? { bacPhaiContext: input.bacPhaiContext } : {}),
    }),
    composeChapterFromPacket({
      id: 'tinh-cam',
      titleVi: 'Tình cảm & Gia đạo · Cung Phu Thê',
      packet: packetsByTopic['phu-the'],
      supportingExcerpts: excerptsByTopic['phu-the'],
      palaces: tinhCamPalaces,
      primaryPalaceNames: ['Phu Thê'],
      silo: input.silo,
      targetYear: input.targetYear,
      ...sharedComposerContext,
      ...(effectiveChapterEvidenceById?.['tinh-cam']
        ? { chapterEvidence: effectiveChapterEvidenceById['tinh-cam'] }
        : {}),
      ...(tinhCamSiloRules.length > 0 ? { siloRules: tinhCamSiloRules } : {}),
      ...(input.bacPhaiContext ? { bacPhaiContext: input.bacPhaiContext } : {}),
    }),
    composeTatAchChapter({
      palace: tatAchPalace,
      allPalaces: effectivePalacesByBranch,
      silo: input.silo,
      targetYear: input.targetYear,
      chartMeta: resolvedChartMeta,
      ...(matchingAnnual ? { annual: matchingAnnual } : {}),
      ...(resolvedTiming ? { timing: resolvedTiming } : {}),
      ...(effectiveChapterEvidenceById?.['tat-ach']
        ? { chapterEvidence: effectiveChapterEvidenceById['tat-ach'] }
        : {}),
      ...(input.palaceAgeByBranch ? { palaceAgeByBranch: input.palaceAgeByBranch } : {}),
      ...(tatAchDieuHau ? { dieuHau: tatAchDieuHau } : {}),
      culturalScopeNoteVi: tatAchScopeNoteVi,
      spine: narrativeSpine,
    }),
    composeChapterFromPacket({
      id: 'theo-nam',
      titleVi: isBacPhai
        ? `Vận trình năm ${input.targetYear} · Đại Vận – Lưu Niên Phi Hóa`
        : input.silo === 'toan-thu'
          ? `Vận trình năm ${input.targetYear} · Đại Hạn – Tiểu Hạn`
          : `Vận trình năm ${input.targetYear} · Đại hạn – Tiểu hạn`,
      packet: prioritizedTheoNamPacket,
      supportingExcerpts: excerptsByTopic['theo-nam'],
      palaces: annualPalaces,
      primaryPalaceNames: [
        ...new Set([
          ...annualPalaces.map((p) => p.palaceName),
          ...(resolvedTiming?.luuNienPalaceName ? [resolvedTiming.luuNienPalaceName] : []),
        ]),
      ],
      silo: input.silo,
      targetYear: input.targetYear,
      ...sharedComposerContext,
      ...(effectiveChapterEvidenceById?.['theo-nam']
        ? { chapterEvidence: effectiveChapterEvidenceById['theo-nam'] }
        : {}),
      ...(theoNamSiloRules.length > 0 ? { siloRules: theoNamSiloRules } : {}),
      ...(input.bacPhaiContext ? { bacPhaiContext: input.bacPhaiContext } : {}),
    }),
  ];

  const primaryLabelByChapter: Readonly<Record<ReadingChapterId, string>> = {
    'ban-than': menhPalace ? `${menhPalace.palaceName} (${menhPalace.branchVi})` : 'cung Mệnh',
    nghe: quanLocPalace ? `${quanLocPalace.palaceName} (${quanLocPalace.branchVi})` : 'cung Quan Lộc',
    'tai-dien': taiBachPalace ? `${taiBachPalace.palaceName} (${taiBachPalace.branchVi})` : 'cung Tài Bạch',
    'tinh-cam': phuThePalace ? `${phuThePalace.palaceName} (${phuThePalace.branchVi})` : 'cung Phu Thê',
    'tat-ach': tatAchPalace ? `${tatAchPalace.palaceName} (${tatAchPalace.branchVi})` : 'cung Tật Ách',
    'theo-nam': annualPalaces[0]
      ? `${annualPalaces[0].palaceName} (${annualPalaces[0].branchVi})`
      : `vận trình năm ${input.targetYear}`,
  };

  const palacesByChapter: Readonly<Record<ReadingChapterId, readonly TopicPalaceInput[]>> = {
    'ban-than': banThanPalaces,
    nghe: nghePalaces,
    'tai-dien': taiDienPalaces,
    'tinh-cam': tinhCamPalaces,
    'tat-ach': tatAchPalace ? [tatAchPalace] : [],
    'theo-nam': annualPalaces,
  };

  const siloRulesByChapter: Readonly<Record<ReadingChapterId, readonly SiloMatchedRuleInput[]>> = {
    'ban-than': banThanSiloRules,
    nghe: ngheSiloRules,
    'tai-dien': taiDienSiloRules,
    'tinh-cam': tinhCamSiloRules,
    'tat-ach': [],
    'theo-nam': theoNamSiloRules,
  };

  const banThanBaziSummaryVi = rawChapters[0]?.baziBlock?.summaryVi;
  const ch4PracticalImplicationVi = rawChapters.find((c) => c.id === 'tinh-cam')?.practicalImplicationVi;

  const rawPolishedChapters: readonly ChapterDocumentV2[] = rawChapters.map((ch) =>
    polishComposedChapter({
      chapter: ch,
      chapterPalaces: palacesByChapter[ch.id],
      allPalaces: effectivePalacesByBranch,
      primaryPalaceLabel: primaryLabelByChapter[ch.id],
      annualPalaces,
      silo: input.silo,
      siloRules: siloRulesByChapter[ch.id],
      bacPhaiContext: input.bacPhaiContext,
      chartMeta: resolvedChartMeta,
      bazi: input.bazi,
      timing: resolvedTiming,
      palaceAgeByBranch: input.palaceAgeByBranch,
      targetYear: input.targetYear,
      lunarYearStemVi: input.lunarYearStemVi,
      banThanBaziSummaryVi,
      ch4PracticalImplicationVi,
    }),
  );

  // Keep total reading document high-signal within the visible word ceiling without mid-sentence truncation,
  // preserving core star theses, BaZi blocks, Tứ Hóa Đại Hạn/Lưu Niên clauses, and every star cited in guidanceBulletsVi.
  // Nam Phái & Toàn Thư reserve ~460w for HERO + chapter/section headings so fullVisibleWords stays <= 3,950 (cap chapter sum <= 3,470).
  const DOCUMENT_WORD_CAP = input.silo === 'bac-phai-phi-tinh' ? 3950 : 3435;
  const CORE_CHAPTER_WORD_CAP = input.silo === 'bac-phai-phi-tinh' ? 840 : 785;
  const TAT_ACH_WORD_CAP = 540;
  const chapterCapOf = (ch: ChapterDocumentV2): number =>
    ch.id === 'tat-ach' ? TAT_ACH_WORD_CAP : CORE_CHAPTER_WORD_CAP;
  const chapterFloorOf = (ch: ChapterDocumentV2): number =>
    ch.id === 'tat-ach' ? 395 : 515;
  const hasOverCapChapter = (list: readonly ChapterDocumentV2[]): boolean =>
    list.some((ch) => ch.wordCount > chapterCapOf(ch));

  const chapters: ChapterDocumentV2[] = rawPolishedChapters.map((ch) => ({
    ...ch,
    ...(ch.sections ? { sections: ch.sections.map((s) => ({ ...s })) } : {}),
  }));
  const isProtectedBudgetSentence = (ch: ChapterDocumentV2, candidateSentence: string, remainingChapterText: string): boolean => {
    if (/Tứ Hóa\s+(?:Lưu Niên|Đại Hạn|Đại Vận)|Mũi Phi Hóa|nhịp bốn mùa theo chi lưu nguyệt|Lưu Nguyệt|Lưu Động Tinh|Lưu Lộc Tồn|Lưu Thiên Mã|Lưu Kình Dương|ngược lại\s+nếu|Khoa giải Kỵ|Hữu Bật[^.\n]*đồng tọa|Tả Phụ[^.\n]*đồng tọa|Lưu Niên nhập cung|Tiểu Hạn đi qua cung|phép tá tinh|Vô Chính Diệu|mượn chiếu|Ngọ[–-]Ngọ|Hợi[–-]Mão[–-]Mùi|Quan[–-]Sát hỗn tạp|Phù Ức|Điều Hậu|Nhật Nguyệt đồng cung|Liêm Sát Mùi|nữ mệnh|Song Lộc/i.test(candidateSentence)) return true;
    if (ch.id === 'tat-ach' && /Tiểu Hạn|Phi Hóa|Tự Hóa|Lưu Niên\s+\d{4}/i.test(candidateSentence)) return true;
    if (ch.id === 'tai-dien' && /chủ thể Phi Tứ Hóa|trục đối ứng 1[–-]7|phép tá tinh/i.test(candidateSentence)) return true;
    const targetYearStr = String(input.targetYear);
    if (
      (candidateSentence.includes(targetYearStr) && /Lưu Niên|năm\s+\d{4}/i.test(candidateSentence)) &&
      !remainingChapterText.includes(targetYearStr)
    ) {
      return true;
    }
    if (
      /Đại Vận|Đại Hạn/i.test(candidateSentence) &&
      !/Đại Vận|Đại Hạn/i.test(remainingChapterText)
    ) {
      return true;
    }
    if (
      /Điệp Lộc|Điệp Kỵ|Tam Trùng Lộc|Tam Trùng Kỵ|Phản Cung Kỵ|Hồi Đầu Kỵ|Chuyển Kỵ|Tự Hóa Phá Lộc|Tự Hóa Xuất Kỵ|Song Tự Hóa|Lục Nội Cung|Lục Ngoại Cung|Thể\s*[–-]\s*Dụng/i.test(
        candidateSentence,
      )
    ) {
      return true;
    }
    if (
      ch.id === 'theo-nam' &&
      (/Lộc[–-]Kỵ giao chiến|xung trực diện.*Lai Nhân Cung|xung trực diện đối cung|Tam Trùng Kỵ/i.test(candidateSentence) ||
        (/(?:Lưu Niên|Hóa Kỵ)[^.\n]*xung/i.test(candidateSentence) && !/(?:Lưu Niên|Hóa Kỵ)[^.\n]*xung/i.test(remainingChapterText)))
    ) {
      return true;
    }
    if (
      /Chư Tinh Vấn Đáp Luận|Thái Vi Phú|Cốt Tủy Phú|Thượng Cách|Trung Cách|Thứ Cách|Phá Cách|Định Tạp Cục|Cung Vị Tam Hóa|Tử Phủ Vũ Tướng|Cơ Nguyệt Đồng Lương|Nhật Nguyệt Tịnh Minh|Sát Phá Tham|Cự Nhật|Tử Vi Đẩu Số Toàn Thư/i.test(
        candidateSentence,
      )
    ) {
      return true;
    }
    if (ch.id === 'nghe' && /Quan Lộc/i.test(candidateSentence) && /Văn Xương|Văn Khúc/i.test(candidateSentence)) {
      return true;
    }
    if (ch.id === 'tai-dien' && /Xét riêng cung Điền Trạch|Văn Khúc|Văn Xương/i.test(candidateSentence)) {
      return true;
    }
    const starPatternSource =
      '(?<![\\p{L}\\p{N}])(?:Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Văn Xương|Văn Khúc|Tả Phụ|Tả Phù|Hữu Bật|Thiên Khôi|Thiên Việt|Lộc Tồn|Thiên Mã|Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Thiên Hình|Thiên Riêu|Thiên Diêu|Đào Hoa|Hồng Loan|Thiên Hỷ|Thiên Hỉ|Cô Thần|Quả Tú|Thiên Không|Tuần Trung|Triệt Lộ|Hóa Lộc|Hóa Quyền|Hóa Khoa|Hóa Kỵ|Long Trì|Phượng Các|Giải Thần|Thiên Giải|Địa Giải|Thiên Đức|Nguyệt Đức|Thiên Quan|Thiên Phúc|Tam Thai|Bát Tọa|Ân Quang|Thiên Quý|Thai Phụ|Phong Cáo|Quốc Ấn|Đường Phù|Hoa Cái|Thanh Long|Tang Môn|Bạch Hổ|Thiên Khốc|Thiên Hư|Đại Hao|Tiểu Hao|Lưu Hà|Tuế Phá|Phá Toái|Kiếp Sát|Phục Binh|Tướng Quân|Đẩu Quân|Thiên La|Địa Võng|Thiên Thương|Thiên Sứ)(?![\\p{L}\\p{N}])';
    const starRegexGlobal = new RegExp(starPatternSource, 'gu');
    const starRegexTest = new RegExp(starPatternSource, 'u');
    const adviceText = (ch.guidanceBulletsVi ?? []).join(' ');
    if (adviceText) {
      // Preserve any sentence that is the sole introduction of a star mentioned in Hàm ý thực tế
      const starNames = adviceText.match(starRegexGlobal);
      if (starNames) {
        for (const star of new Set(starNames)) {
          if (candidateSentence.includes(star) && !remainingChapterText.includes(star)) {
            return true;
          }
        }
      }
    }
    // Protect key Cát/Phụ/Sát synthesis sentences when they introduce seated stars
    if (/ngay tại\s+[^.]+\(/i.test(candidateSentence) && starRegexTest.test(candidateSentence)) {
      return true;
    }
    return false;
  };

  let totalDocWords = chapters.reduce((sum, ch) => sum + ch.wordCount, 0);
  for (let guard = 0; guard < 90 && (totalDocWords > DOCUMENT_WORD_CAP || hasOverCapChapter(chapters)); guard++) {
    const pickTrimCandidate = (relaxed: boolean): { ci: number; si: number; sj: number } | undefined => {
      let bestChIdx = -1;
      let bestSecIdx = -1;
      let bestSentIdx = -1;
      let bestScore = -1;
      for (let ci = 0; ci < chapters.length; ci++) {
        const ch = chapters[ci]!;
        const overOwnCap = ch.wordCount > chapterCapOf(ch);
        if (ch.id === 'tat-ach' && !overOwnCap) continue;
        if (totalDocWords <= DOCUMENT_WORD_CAP && !overOwnCap) continue;
        if (!ch.sections) continue;
        for (let si = 0; si < ch.sections.length; si++) {
          const sec = ch.sections[si]!;
          const sents = splitSentencesVi(sec.bodyVi);
          const secWords = countWordsVi(sec.bodyVi);
          const isCore = sec.kind === 'core';
          const minSents = relaxed ? 2 : isCore ? 3 : 2;
          const minWords = relaxed ? (isCore ? 55 : 40) : isCore ? 120 : 72;
          if (sents.length < minSents || secWords < minWords) continue;
          for (let sj = sents.length - 1; sj >= 1; sj--) {
            const cand = sents[sj]!;
            const remainingSec = sents.filter((_, idx) => idx !== sj).join(' ');
            const remainingChapterText = ch.sections
              .map((s, idx) =>
                idx === si
                  ? `${remainingSec} ${(s.highlightsVi ?? []).join(' ')}`
                  : `${s.bodyVi} ${(s.highlightsVi ?? []).join(' ')}`,
              )
              .join(' ');
            if (isProtectedBudgetSentence(ch, cand, remainingChapterText)) continue;
            if (!overOwnCap && ch.wordCount - countWordsVi(cand) < chapterFloorOf(ch)) continue;
            const score =
              secWords +
              (overOwnCap ? 5000 + (ch.wordCount - chapterCapOf(ch)) : 0) +
              (isCore ? 0 : 1000) +
              (ch.id === 'theo-nam' ? -40 : 0);
            if (score > bestScore) {
              bestScore = score;
              bestChIdx = ci;
              bestSecIdx = si;
              bestSentIdx = sj;
            }
            break;
          }
        }
      }
      return bestChIdx >= 0 ? { ci: bestChIdx, si: bestSecIdx, sj: bestSentIdx } : undefined;
    };

    const pick = pickTrimCandidate(false) ?? pickTrimCandidate(true);
    if (!pick) {
      // Secondary safe compaction when all section sentences are protected: trim non-anchor lead/highlights/practical/comparison!
      let secondaryTrimmed = false;
      const targetOrder = chapters
        .map((ch, idx) => ({ ch, idx, excess: ch.wordCount - chapterCapOf(ch) }))
        .filter((x) => (x.excess > 0 || (totalDocWords > DOCUMENT_WORD_CAP && x.ch.wordCount > chapterFloorOf(x.ch) + 15)))
        .sort((a, b) => (b.excess > 0 ? 10000 + b.excess : b.ch.wordCount) - (a.excess > 0 ? 10000 + a.excess : a.ch.wordCount));

      const applyChapterUpdate = (ci: number, updated: ChapterDocumentV2): boolean => {
        const nextWc = computeChapterWordCount({
          leadParagraphVi: updated.leadParagraphVi,
          sections: updated.sections,
          baziBlock: updated.baziBlock,
          practicalImplicationVi: updated.practicalImplicationVi,
          guidanceBulletsVi: updated.guidanceBulletsVi,
          culturalScopeNoteVi: updated.culturalScopeNoteVi,
          abstentionVi: updated.abstentionVi,
        });
        if (nextWc >= chapters[ci]!.wordCount) return false;
        if (chapters[ci]!.wordCount <= chapterCapOf(chapters[ci]!) && nextWc < chapterFloorOf(chapters[ci]!)) return false;
        chapters[ci] = {
          ...updated,
          wordCount: nextWc,
          readingMinutes: computeReadingMinutes(nextWc),
        };
        totalDocWords = chapters.reduce((sum, item) => sum + item.wordCount, 0);
        return true;
      };

      for (const { ch, idx } of targetOrder) {
        // Tier A: Drop non-anchor highlights beyond 2
        const interSec = ch.sections?.[1];
        if (interSec?.highlightsVi && interSec.highlightsVi.length > 2) {
          const dropHIdx = interSec.highlightsVi.findIndex(
            (h, hi) => hi >= 2 && !/Tiểu Hạn|Tứ thế|Song Lộc/i.test(h),
          );
          if (dropHIdx >= 2) {
            const nextHl = interSec.highlightsVi.filter((_, hi) => hi !== dropHIdx);
            const nextSecs = ch.sections!.map((s, si) => (si === 1 ? { ...s, highlightsVi: nextHl } : s));
            const nextSecText = nextSecs.map((s) => `${s.headingVi} ${s.bodyVi} ${(s.highlightsVi ?? []).join(' ')}`).join(' ');
            const advText = (ch.guidanceBulletsVi ?? []).join(' ');
            const starReU = new RegExp(
              '(?<![\\p{L}\\p{N}])(?:Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Văn Xương|Văn Khúc|Tả Phụ|Hữu Bật|Thiên Khôi|Thiên Việt|Lộc Tồn|Thiên Mã|Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Thiên Hình|Thiên Riêu|Đào Hoa|Hồng Loan|Thiên Hỷ|Cô Thần|Quả Tú|Thiên Không|Tuần Trung|Triệt Lộ|Hóa Lộc|Hóa Quyền|Hóa Khoa|Hóa Kỵ|Đại Hao|Tiểu Hao)(?![\\p{L}\\p{N}])',
              'gu',
            );
            const advStars = [...new Set(advText.match(starReU) ?? [])];
            if (advStars.every((st) => nextSecText.includes(st))) {
              if (applyChapterUpdate(idx, { ...ch, sections: nextSecs })) {
                secondaryTrimmed = true;
                break;
              }
            }
          }
        }
        // Tier B: Drop trailing non-VCD / non-anchor sentence from leadParagraphVi (never trim Ch 5 tat-ach disclaimer lead!)
        const leadSents = splitSentencesVi(ch.leadParagraphVi);
        if (ch.id !== 'tat-ach' && leadSents.length >= 2) {
          const tail = leadSents[leadSents.length - 1]!;
          if (!/Vô Chính Diệu|mượn chiếu|không tính như chính tinh cư trực tiếp|Phụ Mẫu|Lưu Niên|Đại Vận|Đại Hạn|nữ mệnh|Song Lộc|Cùng hướng|Khác hướng/i.test(tail)) {
            const nextLead = leadSents.slice(0, -1).join(' ').trim();
            if (nextLead.length >= 40 && applyChapterUpdate(idx, { ...ch, leadParagraphVi: nextLead })) {
              secondaryTrimmed = true;
              break;
            }
          }
        }
        // Tier C: Drop trailing sentence from practicalImplicationVi when remaining sentences still retain all key anchors
        const pracSents = splitSentencesVi(ch.practicalImplicationVi);
        if (pracSents.length >= 2) {
          const tail = pracSents[pracSents.length - 1]!;
          const leadPrac = pracSents.slice(0, -1).join(' ').trim();
          const activeYearRe = new RegExp(
            String(input.targetYear).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
          );
          const pracAnchors: readonly RegExp[] = [
            activeYearRe,
            /Đại Hạn|Đại Vận/i,
            /Lưu Niên/i,
            /Lục Nội/i,
            /Khoa/i,
            /Hóa Kỵ/i,
            /nữ mệnh/i,
            /Song Lộc/i,
            /từ đối cung|Hướng Tâm/i,
          ];
          const tailSafeToDrop = pracAnchors.every((re) => !re.test(tail) || re.test(leadPrac));
          if (tailSafeToDrop && leadPrac.length >= 35 && applyChapterUpdate(idx, { ...ch, practicalImplicationVi: leadPrac })) {
            secondaryTrimmed = true;
            break;
          }
        }
        // Tier D: Compact verbose baziBlock.comparisonSummaryVi / practicalShiftVi (NEVER drop summaryVi anchors or dieuHauNoteVi!)
        if (ch.baziBlock?.comparisonSummaryVi && countWordsVi(ch.baziBlock.comparisonSummaryVi) > 22) {
          const cSents = splitSentencesVi(ch.baziBlock.comparisonSummaryVi);
          let nextComp = cSents.length >= 2 ? cSents[0]!.trim() : '';
          if (!nextComp) {
            const cut = ch.baziBlock.comparisonSummaryVi.replace(/\s*(?:—|;)\s*[^.!?]{14,}\.?$/, '.').trim();
            if (cut !== ch.baziBlock.comparisonSummaryVi && countWordsVi(cut) >= 14 && (cut.match(/\(/g) ?? []).length === (cut.match(/\)/g) ?? []).length) nextComp = cut;
          }
          if (nextComp && countWordsVi(nextComp) < countWordsVi(ch.baziBlock.comparisonSummaryVi) && applyChapterUpdate(idx, { ...ch, baziBlock: { ...ch.baziBlock, comparisonSummaryVi: nextComp } })) {
            secondaryTrimmed = true;
            break;
          }
        }
        if (ch.baziBlock?.practicalShiftVi && countWordsVi(ch.baziBlock.practicalShiftVi) > 26) {
          const pSents = splitSentencesVi(ch.baziBlock.practicalShiftVi);
          let nextShift = pSents.length >= 2 ? pSents[0]!.trim() : '';
          if (!nextShift) {
            const cut = ch.baziBlock.practicalShiftVi.replace(/,\s*(?:trong khi|thay vì|nhằm|để tránh)[^.!?]{14,}\.?$/i, '.').trim();
            if (cut !== ch.baziBlock.practicalShiftVi && countWordsVi(cut) >= 14 && (cut.match(/\(/g) ?? []).length === (cut.match(/\)/g) ?? []).length) nextShift = cut;
          }
          if (nextShift && countWordsVi(nextShift) < countWordsVi(ch.baziBlock.practicalShiftVi) && applyChapterUpdate(idx, { ...ch, baziBlock: { ...ch.baziBlock, practicalShiftVi: nextShift } })) {
            secondaryTrimmed = true;
            break;
          }
        }
        // Tier E: Compact verbose guidanceBulletsVi (> 22w) & highlightsVi (> 20w) preserving all stars & anchors
        if (ch.guidanceBulletsVi && ch.guidanceBulletsVi.length >= 2) {
          const sortedBIdx = ch.guidanceBulletsVi
            .map((b, bi) => ({ b, bi, w: countWordsVi(b) }))
            .filter((x) => x.w > 22 && !/từ đối cung|Hướng Tâm|nữ mệnh|Song Lộc/i.test(x.b))
            .sort((a, b) => b.w - a.w);
          let bulletCompacted = false;
          for (const { b, bi } of sortedBIdx) {
            const cut = b
              .replace(/,\s*(?:để|nhằm|giúp|vừa|tránh|thay vì|đồng thời|song song)[^.!?]{10,}\.?$/i, '.')
              .replace(/\s+(?:để|nhằm)\s+[^.,;!?]{14,}\.?$/i, '.');
            if (cut !== b && countWordsVi(cut) >= 12 && countWordsVi(cut) < countWordsVi(b) && (cut.match(/\(/g) ?? []).length === (cut.match(/\)/g) ?? []).length) {
              const nextBullets = ch.guidanceBulletsVi.map((item, j) => (j === bi ? cut : item));
              if (applyChapterUpdate(idx, { ...ch, guidanceBulletsVi: nextBullets })) {
                bulletCompacted = true;
                break;
              }
            }
          }
          if (bulletCompacted) {
            secondaryTrimmed = true;
            break;
          }
        }
        // Tier F: Compact non-anchor sentence in baziBlock.summaryVi ONLY when chapter is over cap or doc over cap (strictly protects all causal bridges!)
        if (ch.baziBlock?.summaryVi && countWordsVi(ch.baziBlock.summaryVi) > 85) {
          const bSents = splitSentencesVi(ch.baziBlock.summaryVi);
          const dvLabel = resolvedTiming?.activeBaziDaiVan?.labelVi;
          const activeYearRe = new RegExp(
            String(input.targetYear).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
          );
          const activeCanChiVi = resolvedTiming?.yearCanChiVi?.trim() ?? '';
          const activeCanChiRe = activeCanChiVi
            ? new RegExp(activeCanChiVi.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
            : null;
          const baziAnchorRe =
            /Dụng Thần|Hỷ Thần|Kỵ Thần|Phù Ức|Điều Hậu|không mâu thuẫn|không triệt tiêu|không đối nghịch|bổ trợ|bổ sung|Hợi[–-]Mão[–-]Mùi|tam hợp[^.\n]*Mộc|Thân Nhược|tiêu hao|rút lực|Ngọ[–-]Ngọ|tự hình|Quan[–-]Sát hỗn tạp|thông quan/i;
          const dropBIdx = bSents.findIndex(
            (s, si) =>
              si > 0 &&
              !baziAnchorRe.test(s) &&
              !activeYearRe.test(s) &&
              !(activeCanChiRe && activeCanChiRe.test(s)) &&
              !(dvLabel && s.includes(dvLabel)),
          );
          if (dropBIdx > 0) {
            const nextSum = bSents.filter((_, si) => si !== dropBIdx).join(' ').trim();
            if (nextSum.length >= 40 && applyChapterUpdate(idx, { ...ch, baziBlock: { ...ch.baziBlock, summaryVi: nextSum } })) {
              secondaryTrimmed = true;
              break;
            }
          }
        }
        // Tier G: When a chapter is STILL strictly over its own word cap (> 785w), allow trimming a second-pass non-protected section sentence (even if section has 2 sentences)
        if (ch.wordCount > chapterCapOf(ch) && ch.sections) {
          let deepTrimmed = false;
          for (let si = 0; si < ch.sections.length && !deepTrimmed; si++) {
            const sec = ch.sections[si]!;
            const sents = splitSentencesVi(sec.bodyVi);
            if (sents.length < 2) continue;
            for (let sj = sents.length - 1; sj >= 1; sj--) {
              const cand = sents[sj]!;
              const remSec = sents.filter((_, k) => k !== sj).join(' ');
              const remText = ch.sections
                .map((s, k) => (k === si ? `${remSec} ${(s.highlightsVi ?? []).join(' ')}` : `${s.bodyVi} ${(s.highlightsVi ?? []).join(' ')}`))
                .join(' ');
              if (isProtectedBudgetSentence(ch, cand, remText)) continue;
              const nextBody = sec.bodyVi
                .split(/\n{2,}/)
                .map((para) => {
                  const ps = splitSentencesVi(para);
                  const idxP = ps.findIndex((p) => p === cand);
                  return idxP >= 0 ? ps.filter((_, k) => k !== idxP).join(' ').trim() : para;
                })
                .filter(Boolean)
                .join('\n\n');
              if (nextBody && nextBody !== sec.bodyVi) {
                const nextSecs = ch.sections.map((s, k) => (k === si ? { ...s, bodyVi: nextBody } : s));
                if (applyChapterUpdate(idx, { ...ch, sections: nextSecs })) {
                  deepTrimmed = true;
                  break;
                }
              }
            }
          }
          if (deepTrimmed) {
            secondaryTrimmed = true;
            break;
          }
        }
        // Tier H: Over-cap / doc-budget safety valve — trim non-essential trailing clause in practicalImplicationVi or overlong core/interactions sentence
        // while strictly verifying every anchor token & advice star remains present in the chapter!
        if (
          (ch.wordCount > chapterCapOf(ch) ||
            (totalDocWords > DOCUMENT_WORD_CAP &&
              (ch.id === 'tat-ach' ? ch.wordCount > 415 : ch.wordCount > chapterFloorOf(ch) + 30))) &&
          ch.sections
        ) {
          const collectChapterAllText = (c: ChapterDocumentV2): string =>
            [
              c.leadParagraphVi,
              ...(c.sections ?? []).flatMap((s) => [s.bodyVi, ...(s.highlightsVi ?? [])]),
              c.baziBlock?.summaryVi ?? '',
              c.baziBlock?.comparisonSummaryVi ?? '',
              c.baziBlock?.practicalShiftVi ?? '',
              c.practicalImplicationVi,
              ...(c.guidanceBulletsVi ?? []),
            ].join(' ');
          const beforeText = collectChapterAllText(ch);
          const criticalAnchorRes: readonly RegExp[] = [
            /Tứ Hóa Đại Hạn/i,
            /Tứ Hóa Lưu Niên/i,
            /Lưu Lộc Tồn/i,
            /Lưu Thiên Mã/i,
            /Lưu Kình Dương/i,
            /Lưu Nguyệt/i,
            /nhịp bốn mùa theo chi lưu nguyệt/i,
            /ngược lại\s+nếu/i,
            /Khoa giải Kỵ/i,
            /Song Lộc/i,
            /Vô Chính Diệu/i,
            /không tính như chính tinh cư trực tiếp/i,
            /phép tá tinh/i,
            /nữ mệnh/i,
            /Nhật Nguyệt đồng cung/i,
            /Liêm Sát Mùi/i,
            /Ngọ[–-]Ngọ/i,
            /Tý[–-]Ngọ|Ngọ[–-]Tý/i,
            /Hợi[–-]Mão[–-]Mùi|tam hợp[^.\n]*Mộc/i,
            /Quan[–-]Sát hỗn tạp/i,
            /(?:Dụng Thần|thông quan)[^.\n]*Hỏa|Hỏa[^.\n]*(?:Dụng Thần|thông quan)/i,
            /Phù Ức/i,
            /Điều Hậu/i,
            /Lưu Niên nhập cung/i,
            /Tiểu Hạn đi qua cung/i,
            /Văn Khúc/i,
            /Văn Xương/i,
            /Xét riêng cung Điền Trạch/i,
            new RegExp(String(input.targetYear)),
            /Đại Vận/,
            /Đại Hạn/,
            /Tam Phương Tứ Chính|đối cung|tam hợp/i,
            /Thân cư|Cung Thân/i,
            /Sát Phá Tham|Tử Phủ Vũ Tướng|Cơ Nguyệt Đồng Lương|Cự Nhật|Tử Tướng đồng cung/i,
            /Dụng Thần/i,
            /Hỷ Thần/i,
            /Kỵ Thần/i,
            /bổ trợ|song song|hai lớp|không triệt tiêu|không đối nghịch|không mâu thuẫn/i,
            /Thân Nhược|tiêu hao|rút lực|hao tiết/i,
            ...(resolvedTiming?.yearCanChiVi?.trim()
              ? [
                  new RegExp(
                    resolvedTiming.yearCanChiVi
                      .trim()
                      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
                    'i',
                  ),
                ]
              : []),
          ];
          const activeAnchors = criticalAnchorRes.filter((re) => re.test(beforeText));
          const dvLab = resolvedTiming?.activeBaziDaiVan?.labelVi;
          const allAnchorsKept = (candCh: ChapterDocumentV2): boolean => {
            const after = collectChapterAllText(candCh);
            if (!activeAnchors.every((re) => re.test(after))) return false;
            if (dvLab && beforeText.includes(dvLab) && !after.includes(dvLab)) return false;
            const adv = (candCh.guidanceBulletsVi ?? []).join(' ');
            const secAll = (candCh.sections ?? []).map((s) => `${s.headingVi} ${s.bodyVi} ${(s.highlightsVi ?? []).join(' ')}`).join(' ');
            const stRe = /(?<![\p{L}\p{N}])(?:Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Văn Xương|Văn Khúc|Tả Phụ|Tả Phù|Hữu Bật|Thiên Khôi|Thiên Việt|Lộc Tồn|Thiên Mã|Kình Dương|Đà La|Hỏa Tinh|Linh Tinh|Địa Không|Địa Kiếp|Thiên Hình|Thiên Riêu|Thiên Diêu|Đào Hoa|Hồng Loan|Thiên Hỷ|Thiên Hỉ|Cô Thần|Quả Tú|Thiên Không|Tuần Trung|Triệt Lộ|Hóa Lộc|Hóa Quyền|Hóa Khoa|Hóa Kỵ|Long Trì|Phượng Các|Giải Thần|Thiên Giải|Địa Giải|Thiên Đức|Nguyệt Đức|Thiên Quan|Thiên Phúc|Tam Thai|Bát Tọa|Ân Quang|Thiên Quý|Thai Phụ|Phong Cáo|Quốc Ấn|Đường Phù|Hoa Cái|Thanh Long|Tang Môn|Bạch Hổ|Thiên Khốc|Thiên Hư|Đại Hao|Tiểu Hao|Lưu Hà|Tuế Phá|Phá Toái|Kiếp Sát|Phục Binh|Tướng Quân|Đẩu Quân|Thiên La|Địa Võng|Thiên Thương|Thiên Sứ)(?![\p{L}\p{N}])/gu;
            const advStars = [...new Set(adv.match(stRe) ?? [])];
            return advStars.every((st) => secAll.includes(st));
          };
          const hasBalancedParens = (s: string): boolean => {
            let depth = 0;
            for (let i = 0; i < s.length; i++) {
              if (s[i] === '(') depth++;
              else if (s[i] === ')') {
                depth--;
                if (depth < 0) return false;
              }
            }
            return depth === 0;
          };
          // H1: Trim trailing clause of verbose practicalImplicationVi (> 28w) or guidanceBulletsVi (> 20w)
          if (countWordsVi(ch.practicalImplicationVi) > 26) {
            const pCut = ch.practicalImplicationVi
              .replace(/;\s*[^.!?]{12,}\.?$/, '.')
              .replace(/,\s*(?:để|nhằm|giúp|qua đó|song song|đồng thời|thay vì|tránh|giữ|vừa)[^.!?]{10,}\.?$/i, '.')
              .replace(/\s+(?:để|nhằm|và\s+tránh|và\s+giữ|và\s+chừa)\s+[^.,;!?]{10,}\.?$/i, '.');
            if (pCut !== ch.practicalImplicationVi && hasBalancedParens(pCut) && countWordsVi(pCut) >= 14) {
              const candCh = { ...ch, practicalImplicationVi: pCut };
              if (allAnchorsKept(candCh) && applyChapterUpdate(idx, candCh)) {
                secondaryTrimmed = true;
                break;
              }
            }
          }
          if (ch.guidanceBulletsVi && ch.guidanceBulletsVi.length >= 2) {
            let h1bDone = false;
            const byLen = ch.guidanceBulletsVi
              .map((b, bi) => ({ b, bi, w: countWordsVi(b) }))
              .filter((x) => x.w > 18)
              .sort((a, b) => b.w - a.w);
            for (const { b, bi } of byLen) {
              const bCut = b
                .replace(/;\s*[^.!?]{10,}\.?$/, '.')
                .replace(/,\s*(?:vừa|thay vì|tránh|giữ|đồng thời|song song|qua đó|ưu tiên|nhắc|bám sát|tập trung)[^.!?]{10,}\.?$/i, '.')
                .replace(/\s+(?:để|nhằm|giúp|và\s+tránh|và\s+giữ)\s+[^.,;!?]{12,}\.?$/i, '.');
              if (bCut !== b && hasBalancedParens(bCut) && countWordsVi(bCut) >= 12 && countWordsVi(bCut) < countWordsVi(b)) {
                const candBullets = ch.guidanceBulletsVi.map((item, k) => (k === bi ? bCut : item));
                const candCh = { ...ch, guidanceBulletsVi: candBullets };
                if (allAnchorsKept(candCh) && applyChapterUpdate(idx, candCh)) {
                  h1bDone = true;
                  break;
                }
              }
            }
            if (h1bDone) {
              secondaryTrimmed = true;
              break;
            }
          }
          // H2: Trim verbose secondary sentence in core/interactions that isn't uniquely carrying any critical anchor
          let h2Done = false;
          for (const si of [0, 1]) {
            const sec = ch.sections[si];
            if (!sec || h2Done) continue;
            const sents = splitSentencesVi(sec.bodyVi);
            if (sents.length < 2) continue;
            for (let sj = sents.length - 1; sj >= 1; sj--) {
              const candSent = sents[sj]!;
              const nextBody = sec.bodyVi
                .split(/\n{2,}/)
                .map((para) => {
                  const ps = splitSentencesVi(para);
                  const idxP = ps.findIndex((p) => p === candSent);
                  return idxP >= 0 ? ps.filter((_, k) => k !== idxP).join(' ').trim() : para;
                })
                .filter(Boolean)
                .join('\n\n');
              if (!nextBody || nextBody === sec.bodyVi) continue;
              const nextSecs = ch.sections.map((s, k) => (k === si ? { ...s, bodyVi: nextBody } : s));
              const candCh = { ...ch, sections: nextSecs };
              if (allAnchorsKept(candCh) && applyChapterUpdate(idx, candCh)) {
                h2Done = true;
                break;
              }
            }
          }
          if (h2Done) {
            secondaryTrimmed = true;
            break;
          }
          // H3: Anchor-safe clause compaction on verbose highlights (>16w), baziBlock comparison/shift (>18w), or verbose non-flip/non-Tứ-Hóa section sentences (>30w)
          let h3Done = false;
          // H3a: Compact verbose highlights (>14w)
          const h3Inter = ch.sections[1];
          if (!h3Done && h3Inter?.highlightsVi && h3Inter.highlightsVi.length > 0) {
            for (let hi = 0; hi < h3Inter.highlightsVi.length; hi++) {
              const h = h3Inter.highlightsVi[hi]!;
              if (countWordsVi(h) <= 14 || /Tứ thế|Tiểu Hạn|Song Lộc/i.test(h)) continue;
              const hCut = h
                .replace(/;\s*[^.!?]{8,}\.?$/, '.')
                .replace(/,\s*(?:giúp|tạo|khiến|nên|để|nhằm|vừa|song|nhưng|cùng)[^.!?]{8,}\.?$/i, '.');
              if (hCut !== h && hasBalancedParens(hCut) && countWordsVi(hCut) >= 9 && countWordsVi(hCut) < countWordsVi(h)) {
                const nextSecs = ch.sections.map((s, k) =>
                  k === 1 ? { ...s, highlightsVi: h3Inter.highlightsVi!.map((x, j) => (j === hi ? hCut : x)) } : s,
                );
                const candCh = { ...ch, sections: nextSecs };
                if (allAnchorsKept(candCh) && applyChapterUpdate(idx, candCh)) {
                  h3Done = true;
                  break;
                }
              }
            }
          }
          // H3b: Compact verbose baziBlock.comparisonSummaryVi / practicalShiftVi (>16w)
          if (!h3Done && ch.baziBlock) {
            for (const field of ['comparisonSummaryVi', 'practicalShiftVi'] as const) {
              const val = ch.baziBlock[field];
              if (!val || countWordsVi(val) <= 16) continue;
              const vCut = val
                .replace(/\s*(?:—|;)\s*[^.!?]{10,}\.?$/, '.')
                .replace(/,\s*(?:thay vì|trong khi|nhằm|để|giúp|nên|tránh|kết hợp|qua đó|đồng thời|song song|ưu tiên|bám sát|giữ)[^.!?]{10,}\.?$/i, '.')
                .replace(/\s+(?:và\s+phân\s+bổ|và\s+bám\s+sát|và\s+tránh|và\s+giữ)\s+[^.!?]{10,}\.?$/i, '.');
              if (vCut !== val && hasBalancedParens(vCut) && countWordsVi(vCut) >= 11 && countWordsVi(vCut) < countWordsVi(val)) {
                const candCh = { ...ch, baziBlock: { ...ch.baziBlock, [field]: vCut } };
                if (allAnchorsKept(candCh) && applyChapterUpdate(idx, candCh)) {
                  h3Done = true;
                  break;
                }
              }
            }
          }
          // H3c: Compact trailing subordinate clause on verbose (>24w) section sentences (never touching flip rules, Tứ Hóa, Lưu Động Tinh, Lưu Nguyệt, VCD borrowed note, Thân cư, Tam Hợp, or phép tá tinh!)
          if (!h3Done) {
            const h3ProtectedSentRe =
              /ngược lại\s+nếu|Tứ Hóa|Lưu Động Tinh|Lưu Lộc Tồn|Lưu Nguyệt|nhịp bốn mùa|phép tá tinh|không tính như chính tinh cư trực tiếp|Lưu Niên nhập cung|Tiểu Hạn đi qua cung|Khi\s+Đại|Trước\s+sức\s+ép|Thân cư|Cung Thân|tam hợp|Tam Phương/i;
            for (const si of [0, 1, 2]) {
              const sec = ch.sections[si];
              if (!sec || h3Done) continue;
              const paras = sec.bodyVi.split(/\n{2,}/);
              for (let pi = 0; pi < paras.length && !h3Done; pi++) {
                const pSents = splitSentencesVi(paras[pi]!);
                for (let sj = pSents.length - 1; sj >= 0 && !h3Done; sj--) {
                  const s = pSents[sj]!;
                  if (countWordsVi(s) <= 24 || h3ProtectedSentRe.test(s)) continue;
                  const sCut = s
                    .replace(/;\s*(?:đồng thời|song song|riêng|còn|nhờ vậy|qua đó)[^.!?]{10,}\.?$/i, '.')
                    .replace(/,\s*(?:giúp|tạo|khiến|qua đó|nhằm|để|nên|tránh|thay vì|đồng thời|vì vậy|còn|riêng|gợi|mở|giữ|làm|mang)[^.!?]{10,}\.?$/i, '.');
                  if (sCut !== s && hasBalancedParens(sCut) && countWordsVi(sCut) >= 13 && countWordsVi(sCut) < countWordsVi(s)) {
                    const nextPara = pSents.map((x, k) => (k === sj ? sCut : x)).join(' ').trim();
                    const nextBody = paras.map((p, k) => (k === pi ? nextPara : p)).join('\n\n');
                    const nextSecs = ch.sections.map((secItem, k) => (k === si ? { ...secItem, bodyVi: nextBody } : secItem));
                    const candCh = { ...ch, sections: nextSecs };
                    if (allAnchorsKept(candCh) && applyChapterUpdate(idx, candCh)) {
                      h3Done = true;
                      break;
                    }
                  }
                }
              }
            }
          }
          // H3d: Compact verbose trailing clause inside baziBlock.summaryVi (> 68w) while strictly preserving ALL Bát Tự causal bridges!
          if (!h3Done && ch.baziBlock?.summaryVi && countWordsVi(ch.baziBlock.summaryVi) > 68) {
            const bParas = ch.baziBlock.summaryVi.split(/\n{2,}/);
            for (let pi = bParas.length - 1; pi >= 0 && !h3Done; pi--) {
              const bSents = splitSentencesVi(bParas[pi]!);
              for (let sj = bSents.length - 1; sj >= 0 && !h3Done; sj--) {
                const s = bSents[sj]!;
                if (countWordsVi(s) <= 22) continue;
                const sCut = s
                  .replace(/;\s*[^.!?]{10,}\.?$/, '.')
                  .replace(/,\s*(?:đồng thời|song song|nên|cần|giúp|khiến|tạo|tránh|ưu tiên|để|nhằm)[^.!?]{10,}\.?$/i, '.');
                if (sCut !== s && hasBalancedParens(sCut) && countWordsVi(sCut) >= 12 && countWordsVi(sCut) < countWordsVi(s)) {
                  const nextPara = bSents.map((x, k) => (k === sj ? sCut : x)).join(' ').trim();
                  const nextSum = bParas.map((p, k) => (k === pi ? nextPara : p)).join('\n\n');
                  const candCh = { ...ch, baziBlock: { ...ch.baziBlock, summaryVi: nextSum } };
                  if (allAnchorsKept(candCh) && applyChapterUpdate(idx, candCh)) {
                    h3Done = true;
                    break;
                  }
                }
              }
            }
          }
          if (h3Done) {
            secondaryTrimmed = true;
            break;
          }
        }
      }
      if (!secondaryTrimmed) break;
      continue;
    }
    const ch = chapters[pick.ci]!;
    const secs = [...ch.sections!];
    const targetSec = secs[pick.si]!;
    const sents = splitSentencesVi(targetSec.bodyVi);
    const removedSent = sents[pick.sj]!;
    // Preserve explicit paragraph breaks (\n\n) instead of flattening sections into mega-paragraphs!
    const rawParas = targetSec.bodyVi.split(/\n{2,}/);
    let removedOnce = false;
    const rebuiltParas = rawParas
      .map((para) => {
        if (removedOnce) return para;
        const pSents = splitSentencesVi(para);
        const idxInPara = pSents.findIndex((s) => s === removedSent);
        if (idxInPara < 0) return para;
        removedOnce = true;
        return pSents.filter((_, idx) => idx !== idxInPara).join(' ').trim();
      })
      .filter(Boolean);
    const trimmedBody = (
      removedOnce
        ? rebuiltParas.join('\n\n')
        : sents.filter((_, idx) => idx !== pick.sj).join(' ').trim()
    )
      .split(/\n{2,}/)
      .map((p) => (countWordsVi(p) > 105 ? splitIntoReadableParagraphs(p, 85) : p))
      .join('\n\n');
    if (!trimmedBody) break;
    secs[pick.si] = { ...targetSec, bodyVi: trimmedBody };
    const nextWordCount = computeChapterWordCount({
      leadParagraphVi: ch.leadParagraphVi,
      sections: secs,
      baziBlock: ch.baziBlock,
      practicalImplicationVi: ch.practicalImplicationVi,
      guidanceBulletsVi: ch.guidanceBulletsVi,
      culturalScopeNoteVi: ch.culturalScopeNoteVi,
      abstentionVi: ch.abstentionVi,
    });
    chapters[pick.ci] = {
      ...ch,
      sections: secs,
      wordCount: nextWordCount,
      readingMinutes: computeReadingMinutes(nextWordCount),
    };
    totalDocWords = chapters.reduce((sum, item) => sum + item.wordCount, 0);
  }

  // Final paragraph-length hygiene across Nam Phái & Toàn Thư: guarantee zero section/Bát Tự mega-paragraphs > 110w!
  if (input.silo !== 'bac-phai-phi-tinh') {
    for (let ci = 0; ci < chapters.length; ci++) {
      const ch = chapters[ci]!;
      const normParas = (text: string): string =>
        text
          .split(/\n{2,}/)
          .map((p) => (countWordsVi(p) > 105 ? splitIntoReadableParagraphs(p, 85) : p))
          .join('\n\n');
      const nextSections = ch.sections?.map((sec) => ({
        ...sec,
        bodyVi: normParas(sec.bodyVi),
      }));
      const nextBazi = ch.baziBlock
        ? {
            ...ch.baziBlock,
            summaryVi: normParas(ch.baziBlock.summaryVi),
          }
        : undefined;
      chapters[ci] = {
        ...ch,
        ...(nextSections ? { sections: nextSections } : {}),
        ...(nextBazi ? { baziBlock: nextBazi } : {}),
      };
    }
  }

  for (let ci = 0; ci < chapters.length; ci += 1) {
    const chapter = chapters[ci]!;
    chapters[ci] = {
      ...chapter,
      ...buildChapterNarrativeFields(
        chapter,
        palacesByChapter[chapter.id],
        { ...input, palacesByBranch: effectivePalacesByBranch },
      ),
    };
  }

  const heroInput: ReadingDocumentBuilderInput = {
    ...input,
    palacesByBranch: effectivePalacesByBranch,
  };
  const hero = buildChartGroundedHero(
    heroInput,
    chapters,
    tanBienBirthContext,
    resolvedChartMeta,
    resolvedTiming,
  );
  const palaceDetailsByBranch = buildPalaceDetailsByBranch(
    heroInput,
    effectivePalacesByBranch,
    packetsByTopic,
    resolvedChartMeta,
    resolvedTiming?.nominalAge,
  );

  return {
    schemaVersion: READING_DOCUMENT_SCHEMA_VERSION,
    ruleVersion: READING_DOCUMENT_RULE_VERSION,
    mode: 'full_6_chapters',
    silo: input.silo,
    ...(siloBoundaryNoteVi ? { siloBoundaryNoteVi } : {}),
    targetYear: input.targetYear,
    hero,
    chapters,
    palaceDetailsByBranch,
    ...(tanBienBirthContext ? { tanBienBirthContext } : {}),
    methodologyFooterVi: buildMethodologyFooterVi(input.silo),
  };
}
