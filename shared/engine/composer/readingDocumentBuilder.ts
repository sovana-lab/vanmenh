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
  type ReadingSiloId,
  type ReadingTamPhuongSnapshot,
  type ReadingTimingContextInput,
  type TanBienBirthContextItemV2,
  type TanBienBirthContextV2,
} from '../../contracts/readingDocument.js';
import {
  describeHealthCulturalFacts,
  describePalaceAbstention,
  getTamHopIndices,
  getXungChieuIndex,
  hasPalaceResident,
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
import { buildTopicEvidencePacketCore } from './topicEvidenceCore.js';
import {
  DEFAULT_CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
  buildChartNarrativeSpineV2,
  calibratePalaceAndAgeCue,
  composeChapterFromPacket,
  composeTatAchChapter,
  computeChapterWordCount,
  computeReadingMinutes,
  countWordsVi,
  isBareLeadInStub,
  sanitizeConsumerProse,
  stripInternalCorpusMarkers,
  stripRepeatedDisclaimers,
  type BacPhaiContextInput,
  type BacPhaiLaiNhanInput,
  type BacPhaiPhiTinhFlightInput,
  type BacPhaiSelfTransformInput,
  type SiloMatchedRuleInput,
} from './discourseComposer.js';

export type {
  BacPhaiContextInput,
  BacPhaiLaiNhanInput,
  BacPhaiPhiTinhFlightInput,
  BacPhaiSelfTransformInput,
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
  'Tả Phù', 'Hữu Bật', 'Văn Xương', 'Văn Khúc',
]);

const BAC_PHAI_4_TRO_TINH: ReadonlySet<string> = new Set([
  'Tả Phù', 'Hữu Bật', 'Văn Xương', 'Văn Khúc',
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
    (silo === 'toan-thu' && TOAN_THU_NO_MIEU_STARS.has(star.name)) ||
    (silo === 'bac-phai-phi-tinh' && BAC_PHAI_4_TRO_TINH.has(star.name));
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
    // Replace "– Bất" / "– Bất đắc địa" and "– Lợi" / "– Lợi địa" with comma so raw "– Bất" / "– Lợi" never matches
    .replace(/\s*[–—-]\s*Bất(?:\s+đắc\s+địa)?(?![\p{L}\p{N}])/gu, ', Bất đắc địa')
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
      majorStars: p.majorStars.map((s) => mapStar(s, false)),
      borrowedMajorStars: p.borrowedMajorStars.map((s) => mapStar(s, false)),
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
        .map((s) => s.replace(/^(Tả Phù|Hữu Bật|Văn Xương|Văn Khúc)\s*\([^)]*\)/, '$1'));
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
                  .map((s) => s.replace(/^(Tả Phù|Hữu Bật|Văn Xương|Văn Khúc)\s*\([^)]*\)/, '$1'))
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

function enrichBacPhaiKbRule(
  rule: SiloMatchedRuleInput,
  bacPhaiContext: BacPhaiContextInput | undefined,
  allPalaces: readonly TopicPalaceInput[],
): SiloMatchedRuleInput {
  const flights = bacPhaiContext?.outboundFlights ?? [];
  const selfTransforms = bacPhaiContext?.selfTransforms ?? [];
  let claimVi = normalizeBrightnessEnumsInText(rule.claimVi, 'bac-phai-phi-tinh');
  let term = normalizeBrightnessEnumsInText(rule.term, 'bac-phai-phi-tinh');

  // Enrich vague "có Ly Tâm Tự Hóa" / "có Hướng Tâm Tự Hóa" with exact star + exact Hóa
  if (/có\s+(?:Ly Tâm\s+|Hướng Tâm\s+)?Tự Hóa(?![\s]+(?:Lộc|Quyền|Khoa|Kỵ))/i.test(claimVi)) {
    const matchedSt =
      selfTransforms.find((st) => st.palaceName === rule.palace) ??
      selfTransforms.find((st) => claimVi.includes(`cung ${st.palaceName}`) || claimVi.includes(`Cung ${st.palaceName}`));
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

  return {
    ...rule,
    term,
    claimVi,
    placementVi,
  };
}

function synthesizeBacPhaiRulesForChapter(
  chapterId: ReadingChapterId,
  palaces: readonly TopicPalaceInput[],
  allPalaces: readonly TopicPalaceInput[],
  bacPhaiContext: BacPhaiContextInput | undefined,
  timing: ReadingTimingContextInput | undefined,
  targetYear: number,
): SiloMatchedRuleInput[] {
  if (chapterId === 'tat-ach' || !bacPhaiContext) return [];
  const out: SiloMatchedRuleInput[] = [];
  const allFlights = bacPhaiContext.outboundFlights ?? [];
  const allSelf = bacPhaiContext.selfTransforms ?? [];

  const ln = bacPhaiContext.laiNhanCung;
  const lnSelfHits = ln
    ? allSelf.filter((st) => st.branchIndex === ln.primaryBranchIndex)
    : [];
  const lnSelfNamed =
    lnSelfHits.length > 0
      ? lnSelfHits.map((st) => formatNamedSelfTransformPhrase(st, allFlights, allPalaces)).join(', ')
      : undefined;

  if (chapterId === 'ban-than' && ln) {
    const isNoi = ln.palaceGroup === 'LUC_NOI_CUNG';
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
    out.push({
      ruleId: 'BP-PHI-LNC',
      silo: 'bac-phai-phi-tinh',
      domain: 'menh',
      polarity: isNoi ? 'CAT' : 'TRUNG',
      stratum: 1,
      palace: ln.primaryPalaceName,
      section: 'Lai Nhân Cung',
      term: `Lai Nhân Cung tại ${ln.primaryPalaceName} (${ln.primaryBranchVi})`,
      claimVi: `Lai Nhân Cung an tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}) thuộc ${isNoi ? 'Lục Nội Cung (thế tự thân chủ động cầm lái)' : 'Lục Ngoại Cung (thế phát triển qua nhân duyên xã hội và hợp tác)'}, dẫn ${ln.noiCungFlightCount} Hóa nhập Lục Nội và ${ln.ngoaiCungFlightCount} Hóa nhập Lục Ngoại${tuHoaClause}.${sinhNienSummary}`,
      actionableAdviceVi: isNoi
        ? `Chủ động nắm quyền quyết định cốt lõi trên trục ${ln.primaryPalaceName} (${ln.primaryBranchVi}) để phát huy thế Lục Nội Cung.`
        : `Chú trọng chọn đúng đối tác và môi trường đồng hành gắn với trục ${ln.primaryPalaceName} (${ln.primaryBranchVi}) để mở lực Lục Ngoại Cung.`,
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
    if (dhKy && dhKy.palaceName && dhKy.palaceName !== 'Tật Ách') {
      out.push({
        ruleId: 'BP-PHI-DH-KY',
        silo: 'bac-phai-phi-tinh',
        domain: 'theo_nam',
        polarity: 'HUNG',
        stratum: 2,
        palace: dhKy.palaceName,
        section: 'Đại Vận Phi Tứ Hóa',
        term: `Đại Vận phi ${dhKy.starName} Hóa Kỵ nhập ${dhKy.palaceName}`,
        claimVi: `Can Đại Vận${timing?.daiHanStemVi ? ` (${timing.daiHanStemVi})` : ''} phi ${dhKy.starName} Hóa Kỵ nhập cung ${dhKy.palaceName}${dhKy.branchVi ? ` (${dhKy.branchVi})` : ''}, nhấn mạnh điểm cần siết kỷ luật và tháo gỡ vướng mắc kéo dài trong chu kỳ vận.`,
        actionableAdviceVi: `Giữ phương án dự phòng rành mạch và tránh cam kết nóng trên mảng gắn với cung ${dhKy.palaceName}.`,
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
    if (lnKy && lnKy.palaceName && lnKy.palaceName !== 'Tật Ách') {
      out.push({
        ruleId: 'BP-PHI-LN-KY',
        silo: 'bac-phai-phi-tinh',
        domain: 'theo_nam',
        polarity: 'HUNG',
        stratum: 2,
        palace: lnKy.palaceName,
        section: 'Lưu Niên Phi Tứ Hóa',
        term: `Lưu Niên ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập ${lnKy.palaceName}`,
        claimVi: `Lưu Niên năm ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập cung ${lnKy.palaceName}, là điểm dễ phát sinh trì trệ hoặc cần kiểm soát rủi ro trong năm.`,
        actionableAdviceVi: `Giữ nhịp thận trọng, kiểm chứng giấy tờ và tiến độ trên mảng gắn với cung ${lnKy.palaceName} suốt năm ${targetYear}.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Lưu Niên ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập ${lnKy.palaceName}.`,
        flipConditionVi: `Tác động giảm nếu không trùng Hóa Kỵ Đại Vận trên trục ${lnKy.palaceName}.`,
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

  // Named Tự Hóa rule (ALWAYS specifies exact star + exact Hóa!)
  const selfHits = allSelf.filter(
    (st) => focusBranches.has(st.branchIndex) && st.palaceName !== 'Tật Ách',
  );
  const firstSelf = selfHits[0];
  if (firstSelf) {
    const selfId = `BP-PHI-${slugPalaceCode(firstSelf.palaceName)}-TUHOA`;
    const isHuongTam = firstSelf.kind === 'huong_tam';
    const namedPhrase = formatNamedSelfTransformPhrase(firstSelf, allFlights, allPalaces);
    out.push({
      ruleId: selfId,
      silo: 'bac-phai-phi-tinh',
      domain: domainForChapter,
      polarity: firstSelf.transform === 'Hóa Kỵ' ? 'HUNG' : 'TRUNG',
      stratum: 2,
      palace: firstSelf.palaceName,
      section: 'Tự Hóa',
      term: `${firstSelf.palaceName} · ${namedPhrase}`,
      claimVi: isHuongTam
        ? `Cung ${firstSelf.palaceName} (${firstSelf.branchVi}) có ${namedPhrase}${firstSelf.sourcePalaceName ? ` kéo từ ${firstSelf.sourcePalaceName}` : ''}, tạo xu hướng thu nạp và tập trung biến động về bản cung.`
        : `Cung ${firstSelf.palaceName} (${firstSelf.branchVi}) có ${namedPhrase}, năng lượng dễ chuyển pha nhanh nên cần khuôn khổ kỷ luật để giữ độ ổn định.`,
      actionableAdviceVi: `Theo dõi các chặng chuyển vận đi qua cung ${firstSelf.palaceName} quanh ${namedPhrase} để chủ động giữ nhịp bền vững.`,
      classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
      placementVi: `Cung ${firstSelf.palaceName} (${firstSelf.branchVi}), ${namedPhrase}.`,
      flipConditionVi: `Kích hoạt rõ khi đại vận hoặc lưu niên đi qua trục ${firstSelf.palaceName}.`,
    });
  }

  return out;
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
}): readonly SiloMatchedRuleInput[] {
  const { chapterId, silo, allSiloRules, bacPhaiContext, palaces, allPalaces, timing, targetYear } = params;
  // STRICT GUARDRAILS: never apply to nam-phai, never apply to cultural-only tat-ach!
  if (silo === 'nam-phai' || chapterId === 'tat-ach') return [];

  const maxRules = silo === 'bac-phai-phi-tinh' ? (chapterId === 'tai-dien' ? 4 : 3) : 5;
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
        : enrichBacPhaiKbRule(r, bacPhaiContext, allPalaces),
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
    if (sortedKb.length > 0) return sortedKb.slice(0, maxRules);
    // For theo-nam when active annual palace is Tật Ách (cultural-only) or has 0 verified Toàn Thư rules,
    // anchor on top verified Mệnh / Thiên Di Toàn Thư rules so theo-nam still reflects the active school.
    if (chapterId === 'theo-nam') {
      const fallback = strictPool.filter((r) => r.domain === 'menh' || r.domain === 'thien_di');
      return fallback.slice(0, Math.min(3, maxRules));
    }
    return [];
  }

  // bac-phai-phi-tinh: combine matched KBR-BP-* KB rules + Lai Nhân Cung + Phi Tứ Hóa flights
  const synthesized = synthesizeBacPhaiRulesForChapter(
    chapterId,
    palaces,
    allPalaces,
    bacPhaiContext,
    timing,
    targetYear,
  );
  const combined: SiloMatchedRuleInput[] = [];
  const seen = new Set<string>();
  const push = (r: SiloMatchedRuleInput) => {
    if (seen.has(r.ruleId) || combined.length >= maxRules) return;
    seen.add(r.ruleId);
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
        'Chưa có đủ dữ kiện ba trụ Năm–Tháng–Ngày hợp lệ để tổng hợp quan sát Bát Tự.',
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

  return {
    headlineVi: dayMasterVi
      ? `Đọc theo ngày sinh (3 trụ) · Nhật chủ ${dayMasterVi}`
      : 'Đọc theo ngày sinh (chế độ bảo toàn 3 trụ)',
    explanationVi:
      `Chưa có giờ sinh xác thực nên hệ thống dừng ở ba trụ đã biết (${pillarChain || 'Năm – Tháng – Ngày'}) và không an 12 cung hay suy đoán giờ sinh. Toàn bộ quan sát bên dưới rút từ Tứ Trụ ba trụ (Tử Bình Chân Thuyên, Cùng Thông Bảo Giám) và bối cảnh năm/mùa sinh không phụ thuộc giờ.`,
    pillars: threePillars,
    ...(dayMasterVi ? { dayMasterVi } : {}),
    dayOnlyBaziNotesVi,
    ...(cleanDieuHauNoteVi ? { dieuHauNoteVi: cleanDieuHauNoteVi } : {}),
    ...(tanBienBirthContext ? { tanBienBirthContext } : {}),
    hourRectificationHintVi:
      'Nếu bạn có khoảng giờ ước lượng hoặc ký ức các mốc sự kiện lớn, có thể mở công cụ Khảo giờ sinh để đối chiếu ứng viên; hệ thống chỉ mở đủ 6 chương 12 cung sau khi bạn tự xác nhận khung giờ.',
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
  const pillarChain = dateReading.pillars.map((p) => `${p.roleVi} ${p.labelVi}`).join(' · ');

  const subtitleParts: string[] = [];
  if (pillarChain) subtitleParts.push(`Ba trụ: ${pillarChain}`);
  if (napAmVi) subtitleParts.push(`Bản Mệnh ${napAmVi}`);
  if (seasonVi) subtitleParts.push(`Mùa sinh ${seasonVi}`);
  const subtitleVi = subtitleParts.length > 0
    ? `${subtitleParts.join(' · ')} — chỉ tổng hợp dữ kiện không phụ thuộc giờ sinh.`
    : 'Hiển thị dữ kiện bền vững không phụ thuộc giờ sinh: 3 trụ Năm–Tháng–Ngày, quan sát Bát Tự 3 trụ và bối cảnh Bản Mệnh – Mùa sinh.';

  const takeaways: string[] = [];
  if (dateReading.dayMasterVi) {
    takeaways.push(
      `Trụ Ngày định Nhật chủ ${dateReading.dayMasterVi}; kết luận vượng – nhược đầy đủ và 12 cung Tử Vi chỉ mở khi xác thực trụ Giờ.`,
    );
  }
  if (seasonVi || napAmVi) {
    const basisBits = [
      napAmVi ? `Nạp Âm ${napAmVi}` : '',
      seasonVi ? `mùa sinh ${seasonVi}` : '',
    ].filter(Boolean);
    takeaways.push(
      `Bối cảnh ${basisBits.join(' kết hợp ')} cung cấp trục Điều Hậu ngũ hành và nền khí chất năm sinh hoàn toàn độc lập với giờ sinh.`,
    );
  } else if (dateReading.dieuHauNoteVi) {
    takeaways.push(
      `Trục Điều Hậu 3 trụ gợi ý hướng cân bằng khí hậu ngũ hành theo tháng sinh mà không suy đoán dữ kiện trụ Giờ.`,
    );
  }
  takeaways.push(
    `Phạm vi bảo toàn năm ${input.targetYear} giữ đúng ba trụ Năm–Tháng–Ngày, không an cung Mệnh hay ước đoán tiểu hạn khi thiếu giờ sinh.`,
  );

  return {
    headlineVi: sanitizeConsumerProse(dateReading.headlineVi),
    subtitleVi: sanitizeConsumerProse(subtitleVi),
    keyTakeawaysVi: takeaways.map(sanitizeConsumerProse).filter(Boolean).slice(0, 3),
    chartBasisMetaVi: `Chế độ 3 trụ (chưa rõ giờ sinh) · Năm xem ${input.targetYear}`,
    ...(seasonVi ? { seasonMetaVi: `Mùa sinh Âm lịch: ${seasonVi}` } : {}),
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
  if (age <= 44) return { stageKey: 'prime', phraseVi: 'chặng trung vận gánh vác' };
  if (age <= 59) return { stageKey: 'consolidating', phraseVi: 'chặng củng cố cơ nghiệp' };
  return { stageKey: 'elder', phraseVi: 'chặng hậu vận an định' };
}

function deriveGenderCueVi(chartMeta: ReadingChartMetaInput): string {
  const yy = chartMeta.yinYangLabelVi ?? '';
  if (/Nữ/i.test(yy)) return 'nữ mệnh';
  if (/Nam/i.test(yy)) return 'nam mệnh';
  return 'bản mệnh';
}

function summarizePalaceStarSignature(palace: TopicPalaceInput | undefined): string {
  if (!palace) return 'bố cục bản cung';
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    return `${palace.majorStars.map((s) => s.name).join(' – ')} tại ${palace.branchVi}`;
  }
  if (palace.borrowedMajorStars.length > 0) {
    return `Vô Chính Diệu tại ${palace.branchVi} (chiếu ${palace.borrowedMajorStars.map((s) => s.name).join(' – ')})`;
  }
  return `Vô Chính Diệu tại ${palace.branchVi}`;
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

function buildChartBoundGuidancePool(params: {
  readonly chapterId: ReadingChapterId;
  readonly palaces: readonly TopicPalaceInput[];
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
  const primarySig = summarizePalaceStarSignature(primary);
  const secondarySig = secondary ? summarizePalaceStarSignature(secondary) : undefined;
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
  const lnCung = bacPhaiContext?.laiNhanCung;

  switch (chapterId) {
    case 'tai-dien': {
      const dienPalace = palaces.find((p) => p.palaceName === 'Điền Trạch') ?? secondary;
      const dienSig = dienPalace ? summarizePalaceStarSignature(dienPalace) : undefined;
      return [
        dienSig
          ? `Điều tiết nguồn thu tại ${primarySig} song hành thế an cư nơi Điền Trạch (${dienSig}), lấy nguyên tắc tích lũy bền gốc làm điểm tựa cho ${ageInfo.phraseVi}.`
          : `Lấy sắc thái ${primarySig} làm thước đo phân bổ nguồn lực trong ${ageInfo.phraseVi}, ưu tiên sự chắc chắn hơn là vội vã mở rộng.`,
        isBacPhai && lnCung
          ? `Bám trục Phi Tứ Hóa xuất từ Tài Bạch – Điền Trạch và Lai Nhân Cung tại ${lnCung.primaryPalaceName} (${lnCung.primaryBranchVi}) để định nhịp thu – chi hợp thời trong năm ${targetYear}.`
          : dhName
            ? `Cân bằng nhịp thu – chi của ${genderCue} quanh ${primarySig} khớp với trọng tâm Đại vận cung ${dhName}${dhBranch ? ` (${dhBranch})` : ''}${baziDv ? ` cùng Đại vận Bát Tự ${baziDv}` : ''} trong năm ${targetYear}.`
            : `Giữ kỷ luật giữ gốc tài sản theo nhịp ${primarySig}${dmVi ? ` và nền Nhật chủ ${dmVi}` : ''}, tránh mở rộng quá sức chịu đựng của bản thân.`,
        `Bồi đắp nhịp tích sản đều tay nơi ${primaryPalaceLabel} cho ${genderCue} bằng cách ưu tiên tính minh bạch và tiến thoái hợp thời theo từng mùa năm ${targetYear}.`,
        sihuaHit
          ? `Chủ động điều tiết sắc thái ${sihuaHit} bằng thói quen đối chiếu sổ sách rành mạch và suy xét kỹ trước mọi chuyển dịch tài sản lớn.`
          : `Soi chiếu kỹ nhịp vận chuyển của ${primarySig} trước khi thay đổi cơ cấu tài sản để giữ thế chủ động đường dài.`,
      ];
    }
    case 'nghe':
      return [
        `Vận dụng thế ${primarySig} cho ${genderCue} trong ${ageInfo.phraseVi}: dồn sức bồi đắp một mũi nhọn chuyên môn thực chất thay vì dàn trải nhiều nhánh cùng lúc.`,
        isBacPhai
          ? `Theo dõi chiều Phi Tứ Hóa từ Quan Lộc sang các cung liên đới${dhName ? ` trên nền Đại vận cung ${dhName}` : ''} để chọn đúng thời điểm tiến – thoái trong năm ${targetYear}.`
          : dhName
            ? `Điều tiết cương – nhu trong công việc tại ${primarySig} hài hòa với chủ đề Đại vận cung ${dhName}${dhBranch ? ` (${dhBranch})` : ''}${dmVi ? ` và khí chất Nhật chủ ${dmVi}` : ''} suốt năm ${targetYear}.`
            : `Lấy thực lực bền bỉ tại ${primarySig} làm thước đo uy tín nghề nghiệp, tránh đổi hướng đột ngột khi nền tảng chưa đủ chín.`,
        sihuaHit
          ? `Hóa giải áp lực và tận dụng lực đẩy từ ${sihuaHit} bằng kỷ luật giữ lời hứa, phân định rõ trách nhiệm và duy trì nhịp học hỏi sâu.`
          : `Giữ nề nếp làm việc mạch lạc, chọn đúng môi trường hợp chất sao ${primarySig} để tích lũy thanh danh bền vững qua từng chặng vận.`,
      ];
    case 'tinh-cam':
      return [
        `Điều hòa cương – nhu nơi trục ${primarySig} của ${genderCue}: lấy sự lắng nghe trọn vẹn và tôn trọng ranh giới làm gốc để giảm ma sát từ khác biệt tính khí.`,
        isBacPhai
          ? `Quan sát kỹ mạch Phi Tứ Hóa đi qua Phu Thê (${primary?.branchVi ?? 'bản cung'})${dhName ? ` dưới nền Đại vận cung ${dhName}` : ''} để chủ động giữ sự ấm áp và minh bạch trong đời sống chung.`
          : `Phân định rõ trách nhiệm gia đạo và tài chính chung theo nhịp ${primarySig}${baziDv ? ` trên nền Đại vận Bát Tự ${baziDv}` : ''}, tránh để hiểu lầm nhỏ tích tụ lâu ngày.`,
        sihuaHit
          ? `Giữ thái độ mềm dẻo trước điểm nhạy ${sihuaHit}, chọn đối thoại trực tiếp và bình tâm thay vì phản ứng theo cảm xúc nhất thời.`
          : `Dành quỹ thời gian tĩnh lặng cho gia đạo trong ${ageInfo.phraseVi} để mạch đồng hành trên trục ${primaryPalaceLabel} ngày càng sâu bền.`,
      ];
    case 'theo-nam':
      return [
        isBacPhai
          ? `Nương theo mạch Đại vận cung ${dhName ?? primaryPalaceLabel}${lnName ? ` phối Lưu niên cung ${lnName}${lnBranch ? ` (${lnBranch})` : ''}` : ''} năm ${targetYear}, lấy chiều Phi Tứ Hóa làm kim chỉ nam để tiến thoái hợp thời.`
          : `Đặt trục ${primarySig}${lnName ? ` kết nối Lưu niên cung ${lnName}${lnBranch ? ` (${lnBranch})` : ''}` : ''} làm trọng tâm hành động năm ${targetYear}, giữ thế tiến thoái hợp thời theo ${ageInfo.phraseVi}.`,
        baziDv
          ? `Đối chiếu song hành nhịp sao ${primarySig} với Đại vận Bát Tự ${baziDv}${dmVi ? ` (Nhật chủ ${dmVi})` : ''} để chọn thời điểm dồn lực và giữ khoảng đệm an toàn trong năm ${targetYear}.`
          : `Phân kỳ rõ việc cốt lõi theo từng mùa trong năm ${targetYear} quanh trục ${primarySig}, không để biến số ngắn hạn làm lệch hướng dài hơi.`,
        sihuaHit
          ? `Giữ kỷ luật rà soát kỹ những mốc chuyển giao năm ${targetYear} quanh ${primarySig} khi ${sihuaHit} kích hoạt, ưu tiên dứt điểm từng việc trọng yếu.`
          : `Duy trì sự tỉnh táo và khoảng nghỉ điều độ trong ${ageInfo.phraseVi} quanh trục ${primarySig} để ${genderCue} giữ vững sức bền qua các chặng cao điểm năm ${targetYear}.`,
      ];
    case 'tat-ach':
      return [
        `Giữ giờ giấc ăn ngủ điều độ phù hợp sắc thái ${primarySig} và tiết khí mùa ${chartMeta.lunarSeasonVi ?? 'sinh'} để nhịp sinh hoạt luôn khoan thai.`,
        `Đặt khoảng nghỉ xen kẽ giữa những giờ tập trung cao trong ${ageInfo.phraseVi} nhằm giữ cân bằng thân – tâm tự nhiên.`,
        `Giữ đúng ranh giới tham khảo văn hóa: mọi nhu cầu chăm sóc thể chất luôn trao đổi trực tiếp với bác sĩ chuyên khoa.`,
      ];
    case 'ban-than':
    default:
      return [
        `Tu bồi khí chất cốt lõi của ${genderCue} trên nền ${primarySig}${secondarySig ? ` và hậu phương ${secondarySig}` : ''}, giữ định hướng nhất quán qua ${ageInfo.phraseVi}.`,
        isBacPhai && lnCung
          ? `Đặt trục hành động bám sát Lai Nhân Cung tại ${lnCung.primaryPalaceName} (${lnCung.primaryBranchVi}) để chủ động điều tiết các mốc chuyển pha của Tứ Hóa.`
          : dmVi
            ? `Phối hợp bản lĩnh ${primarySig} với nhịp cân bằng của Nhật chủ ${dmVi}${dhName ? ` dưới nền Đại vận cung ${dhName}` : ''} để giữ thế vững trong năm ${targetYear}.`
            : `Định kỳ soi lại lựa chọn thực tế trước sở trường của ${primarySig} để giữ vững bản sắc riêng mà không cực đoan.`,
        sihuaHit
          ? `Biến điểm nhấn ${sihuaHit} thành động lực tự rèn kỷ luật nội tâm, giữ khoảng tĩnh cần thiết trước mọi quyết định bước ngoặt.`
          : `Chiêm nghiệm kỹ từng bài học sau mỗi chặng vận để cách cầm lái của ${genderCue} ngày càng điềm tĩnh và chín chắn.`,
      ];
  }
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
  'Tả': 'Tả Phù',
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
    phas: [],
    hais: [],
    banHops: [],
    lucHops: [],
  };
  if (!bazi || !yearBranchVi) return out;
  const yi = branchIdx(yearBranchVi);
  if (yi < 0) return out;

  const pillars = bazi.pillars ?? [];
  for (const p of pillars) {
    const pi = branchIdx(p.branchVi);
    if (pi < 0) continue;
    const role = p.roleVi.toLowerCase();
    if (Math.abs(yi - pi) === 6) {
      out.clashes.push(`xung ${p.branchVi} ở trụ ${role}`);
    }
    if (yi === pi && SELF_HINH.has(yi)) {
      out.selfHinhs.push(`${yearBranchVi}–${p.branchVi} tự hình với trụ ${role}`);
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
}): ChapterBaziBlockV2 | undefined {
  const { chapterId, baziBlock, bazi, timing, targetYear, banThanBaziSummaryVi } = params;
  if (!baziBlock) return undefined;

  let summaryVi = baziBlock.summaryVi;
  let comparisonSummaryVi = baziBlock.comparisonSummaryVi;
  let practicalShiftVi = baziBlock.practicalShiftVi;
  let mutated = false;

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
        ...rels.banHops,
        ...rels.clashes,
        ...rels.selfHinhs,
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
        ...rels.clashes,
        ...rels.selfHinhs,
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
    //    when exact tự hình / lục phá / Bính–Đinh Quan–Sát hỗn tạp exist (e.g. Chart 4)!
    if (
      /không tạo Thiên Khắc Địa Xung trực tiếp nên vận năm thiên về điều chỉnh linh hoạt/i.test(summaryVi) &&
      lnBranch
    ) {
      const exactHits = [...rels.selfHinhs, ...rels.phas, ...rels.clashes, ...rels.hais];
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
  [/\bKPIs?\b/gi, 'thước đo thành quả'],
  [/\bchecklists?\b/gi, 'danh mục rà soát'],
  [/\broadmaps?\b/gi, 'lộ trình dài hạn'],
];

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
    readonly nominalAge?: number | undefined;
    readonly isBaziText?: boolean | undefined;
  },
): string {
  if (!text) return text;
  let out = normalizeBrightnessEnumsInText(text, ctx.silo)
    // Canonicalize star spelling "Tả Phụ" -> "Tả Phù"
    .replace(/\bTả Phụ\b/g, 'Tả Phù');

  // 1. Fix duplicate "<Palace> (<Palace>)" -> "<Palace> (<Branch>)"
  const branchByPalace = new Map(ctx.allPalaces.map((p) => [p.palaceName, p.branchVi]));
  out = out.replace(
    new RegExp(`(${PALACE_NAME_GROUP_RE})\\s*\\(\\s*\\1\\s*\\)`, 'g'),
    (_m, pal: string) => {
      const br = branchByPalace.get(pal);
      return br ? `${pal} (${br})` : pal;
    },
  );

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

  // 8. Age-mismatch guard: never mention "chặng 26–35 tuổi" when nominalAge < 23
  if (typeof ctx.nominalAge === 'number' && ctx.nominalAge < 23) {
    out = out.replace(/chặng\s+26[–-]35\s+tuổi/gi, 'chặng lập thân sau tuổi 23');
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

  // 11. Replace ALL corporate/Agile PMO terms with refined classical-editorial Vietnamese
  for (const [re, rep] of CORPORATE_PMO_REPLACEMENTS) {
    out = out.replace(re, rep);
  }

  // 12. Eliminate ALL double-colon splices within sentences (skip pure Bát Tự blocks with structured headings)
  if (!ctx.isBaziText) {
    const sents = splitSentencesVi(out);
    if (sents.length > 0) {
      out = sents.map(fixDoubleColonInSentence).join(' ');
    }
  }

  return normalizeBrightnessEnumsInText(sanitizeConsumerProse(out), ctx.silo);
}

// ---------------------------------------------------------------------------
// Strict Bắc Phái Phi Tinh Purity Enforcement & Multi-School Enrichers
// ---------------------------------------------------------------------------

const BAC_PHAI_FORBIDDEN_SENTENCE_RE =
  /Tuần Trung|Triệt Lộ|Tuần[\/–-]Triệt|Tiểu Hạn|Tiểu hạn|vòng Tràng Sinh|nhận thế (?:Tràng Sinh|Mộc Dục|Quan Đới|Lâm Quan|Đế Vượng|Suy|Bệnh|Tử|Mộ|Tuyệt|Thai|Dưỡng)|đóng (?:Tuyệt|Lâm Quan|Bệnh|Tràng Sinh|Mộc Dục|Quan Đới|Đế Vượng|Suy|Mộ|Thai|Dưỡng)\s+đi cùng|Đại Hao|Tiểu Hao|Tướng Quân|Phục Binh|Bác Sĩ|Lực Sĩ|Thanh Long|Tấu Thư|Phi Liêm|Hỷ Thần|Bệnh Phù|Quan Phủ|Thiên Mã|Thiên Hình|Địa Không|Địa Kiếp|Lộc Tồn|Linh Tinh|Hỏa Tinh|Kình Dương|Đà La/i;

function enforceBacPhaiProsePurity(text: string): string {
  if (!text) return text;
  // First strip inline Tuần/Triệt / Tiểu hạn / non-18-star clauses cleanly
  let cleaned = text
    .replace(/,\s*có\s+Tuần\s+Trung(?:\s+án\s+ngữ)?/gi, '')
    .replace(/,\s*có\s+Triệt\s+Lộ(?:\s+án\s+ngữ)?/gi, '')
    .replace(/;\s*có\s+Tuần\s+Trung(?:\s+án\s+ngữ)?/gi, '')
    .replace(/;\s*có\s+Triệt\s+Lộ(?:\s+án\s+ngữ)?/gi, '')
    .replace(/\s*\(\s*Tuần\s+Trung(?:\s*&\s*Triệt\s+Lộ)?\s+án\s+ngữ\s*\)/gi, '')
    .replace(/\s*\(\s*Triệt\s+Lộ\s+án\s+ngữ\s*\)/gi, '')
    .replace(/\s*·\s*(?:Tuần|Triệt)(?=[,)\s])/g, '')
    .replace(/,\s*Tiểu\s+[Hh]ạn\s+đi\s+qua\s+cung\s+[^.,;—]+(?:\([^)]+\))?/gi, '')
    .replace(/\s*gặp\s+(?:Đại Hao|Tiểu Hao|Địa Không|Địa Kiếp|Kình Dương|Đà La|Thiên Hình|Linh Tinh|Hỏa Tinh)(?:\s*\([^)]+\))?(?:\s+và\s+(?:Đại Hao|Tiểu Hao|Địa Không|Địa Kiếp|Kình Dương|Đà La|Thiên Hình|Linh Tinh|Hỏa Tinh)(?:\s*\([^)]+\))?)?/gi, '')
    .replace(/,\s*đồng\s+cung\s+sát\/bại\s+tinh\s+[^.,;]+/gi, '');

  const sents = splitSentencesVi(cleaned);
  const kept = sents.filter((s) => !BAC_PHAI_FORBIDDEN_SENTENCE_RE.test(s));
  if (kept.length === 0) return '';
  return sanitizeConsumerProse(kept.join(' '));
}

function detectToanThuCachCucForChapter(
  chapterId: ReadingChapterId,
  allPalaces: readonly TopicPalaceInput[],
): string | undefined {
  const byName = new Map(allPalaces.map((p) => [p.palaceName, p]));
  const hasStars = (p: TopicPalaceInput | undefined, names: readonly string[]) =>
    Boolean(p && names.every((n) => p.majorStars.some((s) => s.name === n)));

  if (chapterId === 'ban-than') {
    const menh = byName.get('Mệnh');
    const phuc = byName.get('Phúc Đức');
    if (menh && hasStars(menh, ['Thái Dương', 'Thái Âm']) && (menh.branchVi === 'Sửu' || menh.branchVi === 'Mùi')) {
      const td = menh.majorStars.find((s) => s.name === 'Thái Dương');
      const ta = menh.majorStars.find((s) => s.name === 'Thái Âm');
      const tdBr = localizeBrightnessTokenVi(td?.brightness) ?? 'Bất đắc địa';
      const taKy = ta?.sihuaTransform === 'Hóa Kỵ' ? ', lại thêm Thái Âm Hóa Kỵ nên sắc thái nội tâm càng trầm sâu và thận trọng' : '';
      return `Xét theo Toàn Thư, cung Mệnh tại ${menh.branchVi} lập thế Nhật Nguyệt đồng cung (${menh.branchVi} cung), trong đó Thái Dương ở thế ${tdBr}${taKy}, đòi hỏi dung hòa hai cực sáng – tối và tránh nóng vội khi định hướng dài hạn.`;
    }
    if (menh && hasStars(menh, ['Tử Vi', 'Thiên Phủ']) && (menh.branchVi === 'Dần' || menh.branchVi === 'Thân')) {
      return `Xét theo Toàn Thư, cung Mệnh lập cách Tử Phủ đồng cung tại ${menh.branchVi}, chủ nền tảng chững chạc, ưa nề nếp và bền sức tích lũy lâu dài.`;
    }
    if (phuc && hasStars(phuc, ['Thiên Cơ', 'Cự Môn']) && (phuc.branchVi === 'Mão' || phuc.branchVi === 'Dậu')) {
      return `Trên trục Phúc Đức tại ${phuc.branchVi}, Toàn Thư ghi nhận thế Cơ Cự đồng cung, gợi chiều sâu suy xét sắc sảo và cần giữ lời nói điềm đạm để nuôi phúc khí.`;
    }
    if (menh) {
      const tam = new Set([menh.branchIndex, getXungChieuIndex(menh.branchIndex), ...getTamHopIndices(menh.branchIndex)]);
      const related = allPalaces.filter((p) => tam.has(p.branchIndex));
      const hasXuong = related.some((p) => hasPalaceResident(p, 'Văn Xương'));
      const hasKhuc = related.some((p) => hasPalaceResident(p, 'Văn Khúc'));
      if (hasXuong && hasKhuc) {
        return 'Trên tam phương cung Mệnh, Toàn Thư ghi nhận cách Xương Khúc hội Mệnh, trợ lực rõ cho học thuật, văn chương và khả năng diễn đạt rành mạch.';
      }
      const splCount = ['Thất Sát', 'Phá Quân', 'Tham Lang'].filter((sName) =>
        related.some((p) => p.majorStars.some((ms) => ms.name === sName)),
      ).length;
      if (splCount === 3) {
        return 'Trục Mệnh – Tài – Quan hợp thành thế Sát Phá Lang theo Toàn Thư, chủ khí chất hành động quyết đoán và nhiều bước ngoặt mở lối tự thân.';
      }
    }
  }

  if (chapterId === 'tai-dien') {
    const dien = byName.get('Điền Trạch');
    if (dien && hasStars(dien, ['Tử Vi', 'Thiên Tướng']) && (dien.branchVi === 'Thìn' || dien.branchVi === 'Tuất')) {
      return `Tại Điền Trạch (${dien.branchVi}), Toàn Thư ghi nhận thế Tử Tướng đồng cung, tạo khung nền an cư quy củ và coi trọng tính ổn định lâu dài của cơ nghiệp nhà đất.`;
    }
  }

  return undefined;
}

function buildDedicatedDienTrachSentence(params: {
  readonly dienPalace: TopicPalaceInput | undefined;
  readonly silo: ReadingSiloId;
  readonly bacPhaiContext: BacPhaiContextInput | undefined;
}): string | undefined {
  const { dienPalace, silo, bacPhaiContext } = params;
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
    const phiClause =
      flightParts.length > 0
        ? `, từ bản cung ${flightParts.join(' và ')}, phản ánh chiều dịch chuyển của tích sản và gia trạch qua từng chặng vận`
        : ', cần đối chiếu thêm chiều Phi Tứ Hóa nhập – xuất kho để đánh giá độ giữ tài sản cố định';
    return `Xét riêng cung Điền Trạch (${dienPalace.branchVi}) trong trục 18 sao cốt lõi có ${starList}${phiClause}.`;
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
      `Ghi chú không mang tính y khoa: dưới khung Bắc Phái Phi Tinh, mục Tật Ách (${branch}) chỉ ghi nhận 18 sao cốt lõi trên bàn số và gợi ý cân bằng năng lượng sinh hoạt theo tiết khí${season ? ` mùa ${season}` : ''}, hoàn toàn tách khỏi y học.`,
      `Ranh giới không mang tính y khoa: hệ Bắc Phái Phi Tinh chỉ tham khảo tọa độ sao tại cung Tật Ách (${branch}) để gợi ý nếp điều hòa nhịp nghỉ ngơi${season ? ` mùa ${season}` : ''}, không đưa ra bất kỳ đánh giá y tế nào.`,
    ];
    return sanitizeConsumerProse(bpVariants[stableHashIndex(seed, bpVariants.length)]!);
  }

  if (silo === 'toan-thu') {
    const ttVariants: readonly string[] = [
      `Ghi chú không mang tính y khoa: theo khung tham khảo văn hóa của Toàn Thư, mục Tật Ách (${branch}) chỉ nêu vị trí sao và gợi ý nếp sinh hoạt điều độ theo tiết khí${season ? ` mùa ${season}` : ''}, tuyệt đối không thay thế tư vấn y tế.`,
      `Ranh giới không mang tính y khoa: phần Tật Ách (${branch}) đối chiếu bố cục sao theo Toàn Thư để gợi ý nhịp nghỉ ngơi và dưỡng sức theo ngũ hành${season ? ` mùa ${season}` : ''}, hoàn toàn tách biệt chuyên môn y khoa.`,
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
  readonly targetYear: number;
  readonly banThanBaziSummaryVi?: string | undefined;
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
    targetYear,
    banThanBaziSummaryVi,
  } = params;

  const polishCtx = {
    chapterId: chapter.id,
    silo,
    allPalaces,
    nominalAge: timing?.nominalAge,
  };
  const polishText = (raw: string, isBaziText = false): string => {
    let next = polishEditorialVietnameseVi(raw, { ...polishCtx, isBaziText });
    if (silo === 'bac-phai-phi-tinh' && !isBaziText) {
      next = enforceBacPhaiProsePurity(next);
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

  // 2. Replace banned verbatim cloned bullets + deduplicate guidanceBulletsVi using chart-bound synthesis
  let guidanceBulletsVi = chapter.guidanceBulletsVi
    ? chapter.guidanceBulletsVi.map((b) => polishText(b)).filter(Boolean)
    : undefined;
  if (guidanceBulletsVi && guidanceBulletsVi.length >= 1) {
    const fallbackPool = buildChartBoundGuidancePool({
      chapterId: chapter.id,
      palaces: chapterPalaces,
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

  // 3. Axis 4 BaZi refinement + double "đều độc lập" echo guard + Axis 5 polish on baziBlock
  let cleanedBaziBlock = refineChapterBaziBlock({
    chapterId: chapter.id,
    baziBlock: dedupeBaziDoubleIndependentEcho(chapter.baziBlock),
    bazi,
    timing,
    targetYear,
    banThanBaziSummaryVi,
  });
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

  // 4. Ch 6 star priority guard & back-to-back "đã phân tích nền tĩnh ở chương 4" deduplication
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
        ? ` kết nối Lưu niên cung ${timing.luuNienPalaceName}${timing.luuNienBranchVi ? ` (${timing.luuNienBranchVi})` : ''}`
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
      // Deduplicate back-to-back "đã phân tích nền tĩnh ở chương X" between sections[0] and sections[1]
      if (
        sections.length >= 2 &&
        /đã phân tích nền tĩnh ở chương/i.test(sections[0]!.bodyVi) &&
        /đã phân tích nền tĩnh ở chương/i.test(sections[1]!.bodyVi)
      ) {
        const s1Body = sections[1]!.bodyVi.replace(
          /^[^.;]*đã phân tích nền tĩnh ở chương\s+\d+\s*\([^)]+\)\s*;\s*/i,
          'Đi vào động lực kích hoạt của năm, ',
        );
        sections = sections.map((sec, idx) =>
          idx === 1 ? { ...sec, bodyVi: polishText(s1Body) } : sec,
        );
      }
    }
  }

  // 5. Bắc Phái Phi Tinh: ensure siloRules (KBR-BP-*, BP-PHI-*, Lai Nhân Cung, Tài/Điền Phi Hóa) are rendered in prose (fixes Ch3 silent rule omission!)
  if (silo === 'bac-phai-phi-tinh' && chapter.id !== 'tat-ach' && sections && sections.length >= 2) {
    const combinedBody = `${leadParagraphVi} ${sections.map((s) => s.bodyVi).join(' ')}`;
    const missingRuleProse: string[] = [];
    for (const rule of siloRules) {
      const cleanClaim = polishText(rule.claimVi);
      if (!cleanClaim) continue;
      // Check if rule's core signal already appears in chapter body
      const keyProbe =
        rule.ruleId === 'BP-PHI-LNC' || rule.ruleId.startsWith('BP-PHI-LNC-')
          ? 'Lai Nhân Cung'
          : firstCleanSentence(cleanClaim, 8).slice(0, 32);
      if (keyProbe && !combinedBody.includes(keyProbe)) {
        missingRuleProse.push(finalizeBalancedSentence(cleanClaim));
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
    // Also ensure core section body is never empty after stripping leaked Tam Hợp/Tuần-Triệt sentences
    if (!sections[0]!.bodyVi.trim()) {
      const p0 = chapterPalaces[0];
      const coreFallback = p0
        ? `Xét theo Bắc Phái Phi Tinh trên hệ 18 sao cốt lõi, cung ${p0.palaceName} (${p0.branchVi}) mang trục ${summarizePalaceStarSignature(p0)}, lấy chiều Phi Tứ Hóa và Tự Hóa làm căn cứ chuyển động chính.`
        : `Xét theo Bắc Phái Phi Tinh trên hệ 18 sao cốt lõi, trục cung lấy chiều Phi Tứ Hóa và Tự Hóa làm căn cứ chuyển động chính.`;
      sections = sections.map((sec, idx) =>
        idx === 0 ? { ...sec, bodyVi: polishText(coreFallback) } : sec,
      );
    }
  }

  // 6. Toàn Thư: surface authentic Cách Cục when present & not yet named in chapter prose
  if (silo === 'toan-thu' && sections && sections.length >= 1) {
    const cachCucSentence = detectToanThuCachCucForChapter(chapter.id, allPalaces);
    if (cachCucSentence) {
      const fullBody = `${leadParagraphVi} ${sections.map((s) => s.bodyVi).join(' ')}`;
      const alreadyNamed =
        /Nhật Nguyệt đồng cung|Cơ Cự đồng cung|Tử Tướng đồng cung|Tử Phủ đồng cung|Xương Khúc hội Mệnh|Sát Phá Lang/i.test(
          fullBody,
        );
      if (!alreadyNamed) {
        sections = sections.map((sec, idx) =>
          idx === 0 ? { ...sec, bodyVi: polishText(`${sec.bodyVi} ${cachCucSentence}`.trim()) } : sec,
        );
      }
    }
  }

  // 7. Ch3 (tai-dien) across ALL 3 schools: guarantee substantive dedicated Điền Trạch analysis + Mệnh Tứ Hóa in Tài Bạch tam hợp
  if (chapter.id === 'tai-dien' && sections && sections.length >= 2) {
    const dienPalace =
      chapterPalaces.find((p) => p.palaceName === 'Điền Trạch') ??
      allPalaces.find((p) => p.palaceName === 'Điền Trạch');
    const secBodyText = sections.map((s) => s.bodyVi).join(' ');
    const hasDedicatedDien =
      /Điền Trạch[^.]{20,}/i.test(secBodyText) &&
      (dienPalace ? secBodyText.includes(dienPalace.branchVi) || secBodyText.includes('Điền Trạch') : true);
    if (!hasDedicatedDien && dienPalace) {
      const dienSentence = buildDedicatedDienTrachSentence({
        dienPalace,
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
        const xkSentence = `Ngay tại bản cung Tài Bạch (${taiPalace.branchVi}) còn có ${missingSeatedXk.join(' và ')} tọa thủ, bổ trợ tính tinh tế trong quản lý tài chính và văn thư khế ước.`;
        sections = sections.map((sec, idx) =>
          idx === 1 ? { ...sec, bodyVi: polishText(`${sec.bodyVi} ${xkSentence}`.trim()) } : sec,
        );
      }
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

function formatShortPalaceCoreVi(palace: TopicPalaceInput | undefined): string {
  if (!palace) return 'cấu trúc bản cung';
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    const stars = palace.majorStars.map((s) => s.name).join(' – ');
    return `${stars} tại ${palace.branchVi}`;
  }
  if (palace.borrowedMajorStars.length > 0) {
    const borrowed = palace.borrowedMajorStars.map((s) => s.name).join(' – ');
    return `thế Vô Chính Diệu chiếu ${borrowed} tại ${palace.branchVi}`;
  }
  return `thế Vô Chính Diệu tại ${palace.branchVi}`;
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
  const findPalace = (name: string) => input.palacesByBranch.find((p) => p.palaceName === name);

  const quanLoc = findPalace('Quan Lộc');
  const taiBach = findPalace('Tài Bạch');
  const dienTrach = findPalace('Điền Trạch');
  const phuThe = findPalace('Phu Thê');
  const daiHanPalace =
    timing?.daiHanPalaceBranch != null
      ? input.palacesByBranch.find((p) => p.branchIndex === timing.daiHanPalaceBranch)
      : timing?.daiHanPalaceName
        ? findPalace(timing.daiHanPalaceName)
        : undefined;

  const dmLabel = input.bazi?.dayMasterStemVi
    ? `${input.bazi.dayMasterStemVi}${input.bazi.dayMasterElement ? ` ${input.bazi.dayMasterElement}` : ''}`
    : undefined;
  const strengthLabel = input.bazi?.strengthLabelVi;
  const banThanVerdict = byId.get('ban-than')?.baziBlock?.verdict;
  const ngheVerdict = byId.get('nghe')?.baziBlock?.verdict;
  const taiVerdict = byId.get('tai-dien')?.baziBlock?.verdict;
  const tinhCamVerdict = byId.get('tinh-cam')?.baziBlock?.verdict;
  const theoNamVerdict = byId.get('theo-nam')?.baziBlock?.verdict;

  const menhCore = formatShortPalaceCoreVi(menh);
  const quanCore = formatShortPalaceCoreVi(quanLoc);
  const taiCore = formatShortPalaceCoreVi(taiBach);
  const dienCore = formatShortPalaceCoreVi(dienTrach);
  const phuTheCore = formatShortPalaceCoreVi(phuThe);
  const thanShift =
    than && than.palaceName !== 'Mệnh'
      ? `chuyển trọng tâm hậu vận sang ${than.palaceName} (${than.branchVi})`
      : than
        ? `giữ trục Mệnh–Thân đồng nhất tại ${than.branchVi}`
        : 'giữ trục bản mệnh làm nền tảng';

  const baziIdentityClause = dmLabel
    ? `phối cùng Nhật chủ ${dmLabel}${strengthLabel ? ` (${strengthLabel})` : ''}`
    : chartMeta.cucNameVi
      ? `đặt trên nền ${chartMeta.cucNameVi}`
      : 'theo trục đối chiếu độc lập';

  const identityVerdictTone =
    ngheVerdict === 'cung_huong' || banThanVerdict === 'cung_huong'
      ? 'tạo độ đồng thuận cao cho đường chuyên môn dài hạn'
      : ngheVerdict === 'khac_huong' || banThanVerdict === 'khac_huong'
        ? 'đòi hỏi dung hòa nội lực với nhịp thực tế từng chặng'
        : 'định hình phong cách lập thân riêng biệt qua từng giai đoạn';

  const t1Candidates: string[] = [
    `Bản mệnh & sự nghiệp: ${menhCore} ${thanShift}, kết nối Quan Lộc (${quanCore}) ${baziIdentityClause} — ${identityVerdictTone}.`,
    `Trục lập thân: ${menhCore} đi cùng Quan Lộc (${quanCore}) ${baziIdentityClause}, ${thanShift}.`,
    `Nền tảng bản mệnh nối ${menhCore} sang ${than && than.palaceName !== 'Mệnh' ? `Thân cư ${than.palaceName}` : 'Quan Lộc'}, nhấn mạnh kỷ luật nghề nghiệp dài hơi.`,
  ];

  const taiMark =
    input.silo === 'bac-phai-phi-tinh'
      ? input.bacPhaiContext?.laiNhanCung
        ? `gắn trục Phi Tứ Hóa từ Lai Nhân Cung (${input.bacPhaiContext.laiNhanCung.primaryPalaceName})`
        : 'soi trực tiếp qua chiều Phi Tứ Hóa và Tự Hóa của trục Tài – Điền'
      : taiBach?.tuanTrung || taiBach?.trietLo || dienTrach?.tuanTrung || dienTrach?.trietLo
        ? 'có lực tiết chế Tuần/Triệt nhắc quản trị vốn chặt'
        : taiVerdict === 'cung_huong'
          ? 'cùng hướng tích lũy kỷ luật giữa Tử Vi và Bát Tự'
          : taiVerdict === 'khac_huong'
            ? 'khác chiều hai hệ nên ưu tiên thanh khoản an toàn'
            : 'cần phân tầng rạch ròi giữa tích sản lõi và dòng tiền xoay vòng';

  const relationTone =
    tinhCamVerdict === 'cung_huong'
      ? 'mạch gia đạo thuận bồi đắp bền vững'
      : tinhCamVerdict === 'khac_huong'
        ? 'gia đạo cần đối thoại mềm để dung hòa khác biệt'
        : `gia đạo soi qua ${phuTheCore}`;

  const t2Candidates: string[] = [
    `Tài sản & gia đạo: Tài Bạch (${taiCore}) cùng Điền Trạch (${dienCore}) ${taiMark}, trong khi ${relationTone}.`,
    `Cân bằng tài chính – tình cảm: trục ${taiCore} đòi hỏi kỷ luật ngân sách chặt song hành nhịp gắn kết tại Phu Thê (${phuTheCore}).`,
    `Quản trị tài sản và đời sống chung xoay quanh ${taiCore} kết hợp Phu Thê (${phuTheCore}), ưu tiên bền vững hơn nóng vội.`,
  ];

  // Takeaway 3: Annual roadmap — strictly prioritize Đại Hạn / Lưu Niên / major stars / Bát Tự Đại Vận (NEVER Tướng Quân, and NEVER Tiểu hạn in Bắc Phái!)
  const dhMajorStars =
    daiHanPalace && !daiHanPalace.voChinhDieu && daiHanPalace.majorStars.length > 0
      ? daiHanPalace.majorStars.map((s) => s.name).join(' – ')
      : daiHanPalace?.borrowedMajorStars.length
        ? `Vô Chính Diệu chiếu ${daiHanPalace.borrowedMajorStars.map((s) => s.name).join(' – ')}`
        : undefined;
  const dhSpan =
    timing?.daiHanPalaceName
      ? `Đại vận${timing.daiHanStartAge !== undefined && timing.daiHanEndAge !== undefined ? ` ${timing.daiHanStartAge}–${timing.daiHanEndAge} tuổi Âm` : ''} cung ${timing.daiHanPalaceName}${dhMajorStars ? ` (${dhMajorStars})` : ''}`
      : 'khung đại vận hiện hành';
  const annualTrigger =
    input.silo === 'bac-phai-phi-tinh'
      ? timing?.luuNienPalaceName
        ? `Lưu Niên cung ${timing.luuNienPalaceName} cùng Tứ Hóa lưu động`
        : 'nhịp Phi Tứ Hóa lưu niên'
      : timing?.luuNienPalaceName && timing.tieuHanPalaceName && timing.luuNienPalaceName !== timing.tieuHanPalaceName
        ? `Lưu Niên ${timing.luuNienPalaceName} cùng Tiểu hạn ${timing.tieuHanPalaceName}`
        : timing?.tieuHanPalaceName
          ? `Tiểu hạn cung ${timing.tieuHanPalaceName}`
          : timing?.luuNienPalaceName
            ? `Lưu Niên cung ${timing.luuNienPalaceName}`
            : 'nhịp chuyển động lưu niên';
  const baziDv = timing?.activeBaziDaiVan?.labelVi
    ? ` trên nền Đại vận Bát Tự ${timing.activeBaziDaiVan.labelVi}`
    : '';
  const yearActionTone =
    theoNamVerdict === 'cung_huong'
      ? 'thuận chốt gọn ưu tiên lõi theo đúng nhịp vận'
      : theoNamVerdict === 'khac_huong'
        ? 'cần chia chặng ngắn và giữ quỹ đệm trước biến số'
        : 'ưu tiên dồn lực đúng trục trọng tâm và kiểm soát biên độ rủi ro';

  const t3Candidates: string[] = [
    `Vận trình ${input.targetYear}: ${dhSpan} phối ${annualTrigger}${baziDv}, ${yearActionTone}.`,
    `Trọng tâm năm ${input.targetYear}: nối nền ${dhSpan} với ${annualTrigger}${baziDv} để ${yearActionTone}.`,
    `Mốc năm ${input.targetYear} lấy ${dhSpan} làm trục chính kết hợp ${annualTrigger}, đòi hỏi nhịp hành động có chọn lọc.`,
  ];

  const picked: string[] = [];
  picked.push(pickNonOverlappingHeadline(t1Candidates, chapterSentences, picked));
  picked.push(pickNonOverlappingHeadline(t2Candidates, chapterSentences, picked));
  picked.push(pickNonOverlappingHeadline(t3Candidates, chapterSentences, picked));
  return picked.filter(Boolean).slice(0, 3);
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
      menhSummaryVi = `Mệnh Vô Chính Diệu tại ${menh.branchVi}${menhMarkTag}, mượn đối cung ${borrowed} (tham khảo chiếu)`;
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
  if (chartMeta.menhCucRelationVi) subtitleParts.push(chartMeta.menhCucRelationVi);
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
    subtitleParts.push(
      `Đại vận ${timing.daiHanStartAge}–${timing.daiHanEndAge} tuổi Âm tại ${timing.daiHanPalaceName}`,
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

  const cleanHeroText = (raw: string) => {
    const cleaned = sanitizeConsumerProse(
      input.silo === 'bac-phai-phi-tinh' ? enforceBacPhaiProsePurity(raw) || raw : raw,
    );
    return normalizeBrightnessEnumsInText(cleaned, input.silo);
  };

  return {
    headlineVi: cleanHeroText(headlineVi),
    subtitleVi: cleanHeroText(subtitleVi),
    keyTakeawaysVi: keyTakeawaysVi.map(cleanHeroText).filter(Boolean).slice(0, 3),
    chartBasisMetaVi: cleanHeroText(metaParts.join(' · ')),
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

function buildPalaceDetailsByBranch(
  input: ReadingDocumentBuilderInput,
  effectivePalaces: readonly TopicPalaceInput[],
  packetsByTopic: Readonly<Record<GroundedReadingTopic, ReadingEvidencePacket>>,
  chartMeta: ReadingChartMetaInput,
  nominalAge?: number,
): Readonly<Record<number, PalaceReadingDetailV2>> {
  const details: Record<number, PalaceReadingDetailV2> = {};

  // Non-Nam-Phái silos: clean school-native palace summaries with ZERO Nam Phái / Tân Biên bleed
  // and lean wire size (Tật Ách always strictly cultural-only with notes: []).
  if (input.silo !== 'nam-phai') {
    const siloLabel = input.silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh';
    const rulesByDomain = new Map<string, SiloMatchedRuleInput[]>();
    for (const r of input.siloMatchedRules ?? []) {
      if (r.silo !== input.silo || r.domain === 'tat_ach') continue;
      const calibrated =
        input.silo === 'toan-thu'
          ? calibrateToanThuRuleByBrightness(r, effectivePalaces)
          : enrichBacPhaiKbRule(r, input.bacPhaiContext, effectivePalaces);
      const list = rulesByDomain.get(calibrated.domain) ?? [];
      list.push(calibrated);
      rulesByDomain.set(calibrated.domain, list);
    }

    for (const palace of effectivePalaces) {
      const vcdNoticeVi =
        palace.voChinhDieu || palace.majorStars.length === 0
          ? normalizeBrightnessEnumsInText(
              sanitizeConsumerProse(
                palace.borrowedMajorStars.length > 0
                  ? `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu; sao mượn từ cung đối chiếu (${palace.borrowedMajorStars.map((s) => formatLocalizedStarLabel(s, input.silo)).join(', ')}) chỉ dùng tham khảo chiếu, không tính như sao cư trực tiếp.`
                  : `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu (không có chính tinh cư trực tiếp).`,
              ),
              input.silo,
            )
          : null;

      if (palace.palaceName === 'Tật Ách') {
        const rawTatSummary =
          describeHealthCulturalFacts(palace) ??
          `Cung Tật Ách (${palace.branchVi}): chỉ ghi nhận dữ kiện vị trí sao, không quy nạp bệnh lý.`;
        const cleanTatSummary = sanitizeConsumerProse(
          normalizeBrightnessEnumsInText(
            input.silo === 'bac-phai-phi-tinh'
              ? enforceBacPhaiProsePurity(rawTatSummary) ||
                  `Cung Tật Ách (${palace.branchVi}) trong hệ 18 sao cốt lõi: chỉ ghi nhận vị trí sao trên bàn số, không quy nạp bệnh lý.`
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
      const starHeader =
        palace.majorStars.length > 0
          ? palace.majorStars.map((s) => formatLocalizedStarLabel(s, input.silo)).join(', ')
          : 'Vô Chính Diệu';
      const isLaiNhan =
        input.silo === 'bac-phai-phi-tinh' &&
        input.bacPhaiContext?.laiNhanCung?.primaryBranchIndex === palace.branchIndex;
      const laiNhanTag = isLaiNhan ? ' Đây là Lai Nhân Cung của lá số.' : '';
      const rawSummary = topRule
        ? `${palace.palaceName} (${palace.branchVi} · ${starHeader}): ${firstCleanSentence(topRule.claimVi, input.silo === 'bac-phai-phi-tinh' ? 16 : 26)}${laiNhanTag}`
        : `Cung ${palace.palaceName} (${palace.branchVi} · ${starHeader}) theo hệ ${siloLabel}.${laiNhanTag}`;
      const summaryVi = normalizeBrightnessEnumsInText(
        sanitizeConsumerProse(
          input.silo === 'bac-phai-phi-tinh'
            ? enforceBacPhaiProsePurity(rawSummary) || rawSummary
            : rawSummary,
        ),
        input.silo,
      );

      details[palace.branchIndex] = {
        branchIndex: palace.branchIndex,
        branchVi: palace.branchVi,
        palaceName: palace.palaceName,
        isFivePalaceSource: FIVE_NON_DEFAULT_PALACE_NAMES.has(palace.palaceName),
        supported: true,
        summaryVi,
        notes: [],
        abstentionVi: null,
        vcdNoticeVi,
      };
    }
    return details;
  }

  // 1. Evaluate all 5 non-default palaces via Tier 2 fivePalacesRules.ts (clean internal line markers)
  const fivePalacesMap = evaluateAllFivePalacesDetailV2({
    silo: input.silo,
    isInvariantMasked: !input.hourKnown,
    palacesByBranch: effectivePalaces,
  });
  for (const [k, v] of Object.entries(fivePalacesMap)) {
    details[Number(k)] = {
      ...v,
      summaryVi: sanitizeConsumerProse(
        normalizeBrightnessEnumsInText(
          calibratePalaceAndAgeCue(v.summaryVi, v.palaceName, nominalAge),
          input.silo,
        ),
      ),
      ...(v.abstentionVi ? { abstentionVi: sanitizeConsumerProse(v.abstentionVi) } : {}),
      notes: v.notes.map((n) => ({
        id: n.id,
        palace: n.palace,
        section: n.section,
        term: n.term,
        placementVi: sanitizeConsumerProse(normalizeBrightnessEnumsInText(n.placementVi, input.silo)),
        meaningVi: sanitizeConsumerProse(
          normalizeBrightnessEnumsInText(
            calibratePalaceAndAgeCue(stripRepeatedDisclaimers(n.meaningVi), n.palace, nominalAge),
            input.silo,
          ),
        ),
        practicalCueVi: sanitizeConsumerProse(
          normalizeBrightnessEnumsInText(
            calibratePalaceAndAgeCue(stripRepeatedDisclaimers(n.practicalCueVi), n.palace, nominalAge),
            input.silo,
          ),
        ),
        flipConditionVi: compactFlipCondition(n.flipConditionVi),
        sourceVi: stripInternalCorpusMarkers(n.sourceVi),
        ...(n.direction ? { direction: n.direction } : {}),
        ...(n.toanThuNoteVi ? { toanThuNoteVi: sanitizeConsumerProse(n.toanThuNoteVi) } : {}),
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
    const notes: PalaceReadingNoteV2[] = palaceRules.map((r) => mapRuleToPalaceNote(r, nominalAge));

    let summaryVi: string;
    let abstentionVi: string | null = null;

    if (notes.length > 0) {
      summaryVi = sanitizeConsumerProse(
        normalizeBrightnessEnumsInText(
          notes
            .slice(0, 2)
            .map((n) => `${n.term} — ${stripRepeatedDisclaimers(n.meaningVi)}`)
            .join(' '),
          input.silo,
        ),
      );
    } else if (input.silo !== 'nam-phai') {
      const siloName = input.silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh';
      summaryVi = `Cung ${palace.palaceName} (${palace.branchVi} · ${palace.majorStars.length > 0 ? palace.majorStars.map((s) => formatLocalizedStarLabel(s, input.silo)).join(', ') : 'Vô Chính Diệu'}) theo phép an sao ${siloName}.`;
      abstentionVi = `Tập quy tắc nguồn Tử Vi Đẩu Số Tân Biên hiện chỉ áp dụng cho hệ Nam Phái; không trộn sang hệ ${siloName}.`;
    } else {
      const cleanAbs = sanitizeConsumerProse(
        normalizeBrightnessEnumsInText(
          describePalaceAbstention(palace, `cung ${palace.palaceName}`),
          input.silo,
        ),
      );
      summaryVi =
        cleanAbs ||
        `Cung ${palace.palaceName} (${palace.branchVi} · ${palace.majorStars.length > 0 ? palace.majorStars.map((s) => formatLocalizedStarLabel(s, input.silo)).join(', ') : 'Vô Chính Diệu'}) cần đọc tổng hòa từ thế sao tọa thủ, độ sáng và hội chiếu tam phương.`;
      abstentionVi = null;
    }

    details[palace.branchIndex] = {
      branchIndex: palace.branchIndex,
      branchVi: palace.branchVi,
      palaceName: palace.palaceName,
      isFivePalaceSource: false,
      supported: true,
      summaryVi,
      notes,
      abstentionVi,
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
      titleVi: 'Tài chính & Nhà cửa · Tài Bạch – Điền Trạch',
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
        ? `Vận trình năm ${input.targetYear} · Đại vận – Lưu niên Phi Hóa`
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

  const chapters: readonly ChapterDocumentV2[] = rawChapters.map((ch) =>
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
      targetYear: input.targetYear,
      banThanBaziSummaryVi,
    }),
  );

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
