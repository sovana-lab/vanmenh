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
  type ReadingSiloId,
  type ReadingTimingContextInput,
  type TanBienBirthContextItemV2,
  type TanBienBirthContextV2,
} from '../../contracts/readingDocument.js';
import {
  describeHealthCulturalFacts,
  describePalaceAbstention,
  formatStarLabel,
  type FiveElementVi,
  type LunarSeasonVi,
  type TopicAnnualInput,
  type TopicPalaceInput,
} from '../helpers/palaceHelpers.js';
import type { TopicBaziInput } from '../helpers/baziHelpers.js';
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

function slugPalaceCode(palaceName: string): string {
  const domain = PALACE_NAME_TO_KB_DOMAIN[palaceName];
  return domain ? domain.toUpperCase() : 'CUNG';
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

  let claimVi: string;
  let adviceVi: string;
  if (flight.isSelfTransform) {
    claimVi = isLoc
      ? `Cung ${flight.fromPalaceName} Tự Hóa Lộc (${flight.starName}): tài nguyên và duyên thuận dễ tự khởi phát nhưng cũng dễ phân tán nếu thiếu điểm giữ.`
      : isKy
        ? `Cung ${flight.fromPalaceName} Tự Hóa Kỵ (${flight.starName}): nội tại dễ tự tạo áp lực và xoay vòng băn khoăn, cần giữ kỷ luật chốt việc gọn.`
        : `Cung ${flight.fromPalaceName} Tự Hóa ${flight.transform.replace(/^Hóa\s+/, '')} (${flight.starName}): sắc thái cung có xu hướng tự điều chỉnh theo hoàn cảnh thực tế.`;
    adviceVi = isKy
      ? `Đặt giới hạn rõ cho các cam kết gắn với cung ${flight.fromPalaceName} để tránh tự gây hao tổn.`
      : `Thiết lập cơ chế lưu giữ thành quả và kiểm soát nhịp triển khai tại cung ${flight.fromPalaceName}.`;
  } else if (isLoc) {
    claimVi = `Cung ${flight.fromPalaceName}${flight.fromStemVi ? ` (can ${flight.fromStemVi})` : ''} phi ${flight.starName} Hóa Lộc nhập ${flight.targetPalaceName} (${flight.targetBranchVi}): mở dòng trợ lực thuận duyên giữa ${flight.fromPalaceName} và ${flight.targetPalaceName}.`;
    adviceVi = `Tận dụng mạch liên kết giữa ${flight.fromPalaceName} và ${flight.targetPalaceName} để tạo đà phát triển bền.`;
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
    claimVi = `Cung ${flight.fromPalaceName}${flight.fromStemVi ? ` (can ${flight.fromStemVi})` : ''} phi ${flight.starName} Hóa Kỵ nhập ${flight.targetPalaceName} (${flight.targetBranchVi})${clashPart}${khoPart}: báo hiệu điểm chấp niệm và áp lực cần xử lý dứt khoát.`;
    adviceVi = `Chủ động đặt biên an toàn và rà soát kỹ cam kết trên trục ${flight.fromPalaceName} – ${flight.targetPalaceName}.`;
  } else {
    claimVi = `Cung ${flight.fromPalaceName} phi ${flight.starName} ${flight.transform} nhập ${flight.targetPalaceName} (${flight.targetBranchVi}): tăng trọng lực điều phối và tính tổ chức sang mảng ${flight.targetPalaceName}.`;
    adviceVi = `Khai thác ${flight.transform} bằng quy trình rõ ràng giữa ${flight.fromPalaceName} và ${flight.targetPalaceName}.`;
  }

  return {
    ruleId,
    silo: 'bac-phai-phi-tinh',
    domain,
    polarity,
    stratum: 2,
    palace: flight.fromPalaceName,
    section: 'Phi Tứ Hóa',
    term: `${flight.fromPalaceName} phi ${flight.transform.replace(/^Hóa\s+/, '')} nhập ${flight.targetPalaceName}`,
    claimVi,
    actionableAdviceVi: adviceVi,
    classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
    placementVi: `Trục ${flight.fromPalaceName} → ${flight.targetPalaceName} (${flight.targetBranchVi}): ${flight.starName} ${flight.transform}.`,
    flipConditionVi: `Đổi chiều khi gặp Tự Hóa hoặc đại vận xung trục ${flight.targetPalaceName}.`,
  };
}

function synthesizeBacPhaiRulesForChapter(
  chapterId: ReadingChapterId,
  palaces: readonly TopicPalaceInput[],
  bacPhaiContext: BacPhaiContextInput | undefined,
  timing: ReadingTimingContextInput | undefined,
  targetYear: number,
): SiloMatchedRuleInput[] {
  if (chapterId === 'tat-ach' || !bacPhaiContext) return [];
  const out: SiloMatchedRuleInput[] = [];

  if (chapterId === 'ban-than' && bacPhaiContext.laiNhanCung) {
    const ln = bacPhaiContext.laiNhanCung;
    const isNoi = ln.palaceGroup === 'LUC_NOI_CUNG';
    out.push({
      ruleId: 'BP-PHI-LNC',
      silo: 'bac-phai-phi-tinh',
      domain: 'menh',
      polarity: isNoi ? 'CAT' : 'TRUNG',
      stratum: 1,
      palace: ln.primaryPalaceName,
      section: 'Lai Nhân Cung',
      term: `Lai Nhân Cung tại ${ln.primaryPalaceName}`,
      claimVi: `Lai Nhân Cung an tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}) thuộc ${isNoi ? 'Lục Nội Cung (thế tự thân chủ động cầm lái)' : 'Lục Ngoại Cung (thế phát triển qua nhân duyên xã hội và hợp tác)'}: ${ln.noiCungFlightCount} Hóa nhập Lục Nội, ${ln.ngoaiCungFlightCount} Hóa nhập Lục Ngoại${ln.isTuHoaOnLaiNhan ? ', có Tự Hóa ngay trên trục Thể nên vận trình hay tự chuyển nhịp' : ''}.`,
      actionableAdviceVi: isNoi
        ? `Chủ động nắm quyền quyết định cốt lõi trên trục ${ln.primaryPalaceName} để phát huy thế Lục Nội Cung.`
        : `Chú trọng chọn đúng đối tác và môi trường đồng hành gắn với trục ${ln.primaryPalaceName} để mở lực Lục Ngoại Cung.`,
      classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
      placementVi: `Lai Nhân Cung: ${ln.primaryPalaceName} (${ln.primaryBranchVi}, ${isNoi ? 'Lục Nội' : 'Lục Ngoại'}).`,
      flipConditionVi: 'Đổi nhịp khi đại vận gặp cung đối chiếu hoặc Tự Hóa của Lai Nhân Cung.',
    });
  }

  const focusPalaces = palaces.filter((p) => p.palaceName !== 'Tật Ách');
  const focusBranches = new Set(focusPalaces.map((p) => p.branchIndex));
  const flights = (bacPhaiContext.outboundFlights ?? []).filter(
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
        section: 'Đại Hạn Tứ Hóa',
        term: `Đại Hạn Hóa Lộc nhập ${dhLoc.palaceName}`,
        claimVi: `Can Đại Hạn${timing?.daiHanStemVi ? ` (${timing.daiHanStemVi})` : ''} phi ${dhLoc.starName} Hóa Lộc nhập cung ${dhLoc.palaceName}${dhLoc.branchVi ? ` (${dhLoc.branchVi})` : ''}: mở điểm sáng nguồn lực trọng tâm cho chu kỳ 10 năm.`,
        actionableAdviceVi: `Ưu tiên tập trung nguồn lực vào mảng gắn với cung ${dhLoc.palaceName} trong chặng Đại Hạn hiện hành.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Đại Hạn phi ${dhLoc.starName} Hóa Lộc nhập ${dhLoc.palaceName}.`,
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
        section: 'Đại Hạn Tứ Hóa',
        term: `Đại Hạn Hóa Kỵ nhập ${dhKy.palaceName}`,
        claimVi: `Can Đại Hạn${timing?.daiHanStemVi ? ` (${timing.daiHanStemVi})` : ''} phi ${dhKy.starName} Hóa Kỵ nhập cung ${dhKy.palaceName}${dhKy.branchVi ? ` (${dhKy.branchVi})` : ''}: nhấn mạnh điểm cần siết kỷ luật và xử lý vướng mắc kéo dài trong chu kỳ vận.`,
        actionableAdviceVi: `Giữ phương án dự phòng rõ ràng và tránh cam kết nóng trên mảng gắn với cung ${dhKy.palaceName}.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Đại Hạn phi ${dhKy.starName} Hóa Kỵ nhập ${dhKy.palaceName}.`,
        flipConditionVi: 'Áp lực dịu khi có Hóa Khoa đồng trục hoặc chuyển Đại Hạn kế tiếp.',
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
        section: 'Lưu Niên Tứ Hóa',
        term: `Lưu Niên ${targetYear} Hóa Lộc nhập ${lnLoc.palaceName}`,
        claimVi: `Lưu Niên năm ${targetYear} đưa ${lnLoc.starName} Hóa Lộc nhập cung ${lnLoc.palaceName}: mở nhịp thuận ngắn hạn dễ triển khai việc cụ thể.`,
        actionableAdviceVi: `Chốt gọn các hạng mục mang tính mở rộng liên quan cung ${lnLoc.palaceName} trong năm ${targetYear}.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Lưu Niên ${targetYear} phi ${lnLoc.starName} Hóa Lộc nhập ${lnLoc.palaceName}.`,
        flipConditionVi: `Cần đối chiếu cùng điểm rơi Hóa Kỵ Đại Hạn năm ${targetYear}.`,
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
        section: 'Lưu Niên Tứ Hóa',
        term: `Lưu Niên ${targetYear} Hóa Kỵ nhập ${lnKy.palaceName}`,
        claimVi: `Lưu Niên năm ${targetYear} đưa ${lnKy.starName} Hóa Kỵ nhập cung ${lnKy.palaceName}: điểm dễ phát sinh trì trệ hoặc cần kiểm soát rủi ro trong năm.`,
        actionableAdviceVi: `Giữ nhịp thận trọng, kiểm chứng giấy tờ và tiến độ trên mảng gắn với cung ${lnKy.palaceName} suốt năm ${targetYear}.`,
        classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
        placementVi: `Lưu Niên ${targetYear} phi ${lnKy.starName} Hóa Kỵ nhập ${lnKy.palaceName}.`,
        flipConditionVi: `Tác động giảm nếu không trùng Hóa Kỵ Đại Hạn trên trục ${lnKy.palaceName}.`,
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

  // Pick primary palace Hóa Lộc and Hóa Kỵ outbound flights
  const primaryPalace = focusPalaces[0];
  const primaryFlights = primaryPalace
    ? flights.filter((f) => f.fromBranchIndex === primaryPalace.branchIndex)
    : flights;
  const locFlight = primaryFlights.find((f) => f.transform === 'Hóa Lộc');
  const kyFlight = primaryFlights.find((f) => f.transform === 'Hóa Kỵ');
  if (locFlight) out.push(buildBacPhaiFlightRule(locFlight, domainForChapter));
  if (kyFlight) out.push(buildBacPhaiFlightRule(kyFlight, domainForChapter));

  // If primary palace has Tự Hóa not already emitted, include a concise Tự Hóa rule
  const selfHits = (bacPhaiContext.selfTransforms ?? []).filter(
    (st) => focusBranches.has(st.branchIndex) && st.palaceName !== 'Tật Ách',
  );
  const firstSelf = selfHits[0];
  if (firstSelf) {
    const selfId = `BP-PHI-${slugPalaceCode(firstSelf.palaceName)}-TUHOA`;
    const isHuongTam = firstSelf.kind === 'huong_tam';
    out.push({
      ruleId: selfId,
      silo: 'bac-phai-phi-tinh',
      domain: domainForChapter,
      polarity: firstSelf.transform === 'Hóa Kỵ' ? 'HUNG' : 'TRUNG',
      stratum: 2,
      palace: firstSelf.palaceName,
      section: 'Tự Hóa',
      term: `${firstSelf.palaceName} ${isHuongTam ? 'Tự Hóa Hướng Tâm' : 'Tự Hóa Ly Tâm'}`,
      claimVi: isHuongTam
        ? `Cung ${firstSelf.palaceName} (${firstSelf.branchVi}) có Tự Hóa Hướng Tâm (${firstSelf.transform}${firstSelf.sourcePalaceName ? ` kéo từ ${firstSelf.sourcePalaceName}` : ''}): xu hướng thu nạp và tập trung biến động về bản cung.`
        : `Cung ${firstSelf.palaceName} (${firstSelf.branchVi}) có Tự Hóa Ly Tâm (${firstSelf.transform}${firstSelf.starName ? ` trên ${firstSelf.starName}` : ''}): năng lượng dễ biến đổi nhanh, cần khung kỷ luật giữ độ ổn định.`,
      actionableAdviceVi: `Theo dõi các giai đoạn chuyển vận đi qua cung ${firstSelf.palaceName} để chủ động giữ nhịp bền vững.`,
      classicalSourceVi: 'Bắc Phái Phi Tinh Tứ Hóa',
      placementVi: `Cung ${firstSelf.palaceName} (${firstSelf.branchVi}): ${isHuongTam ? 'Tự Hóa Hướng Tâm' : 'Tự Hóa Ly Tâm'}.`,
      flipConditionVi: `Kích hoạt rõ khi đại vận hoặc lưu niên qua trục ${firstSelf.palaceName}.`,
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
  readonly timing: ReadingTimingContextInput | undefined;
  readonly targetYear: number;
}): readonly SiloMatchedRuleInput[] {
  const { chapterId, silo, allSiloRules, bacPhaiContext, palaces, timing, targetYear } = params;
  // STRICT GUARDRAILS: never apply to nam-phai, never apply to cultural-only tat-ach!
  if (silo === 'nam-phai' || chapterId === 'tat-ach') return [];

  const maxRules = silo === 'bac-phai-phi-tinh' ? 3 : 5;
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
  const strictPool = (allSiloRules ?? []).filter(
    (r) => r.silo === silo && r.domain !== 'tat_ach' && idGuardRe.test(r.ruleId),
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

  // On ban-than, always include Lai Nhân Cung first, then KBR-BP-* KB rules, then Phi Hóa flights
  if (chapterId === 'ban-than') {
    const lnc = synthesized.find((r) => r.ruleId === 'BP-PHI-LNC');
    if (lnc) push(lnc);
  }
  for (const kbRule of sortedKb) push(kbRule);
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
      `Nhật chủ theo trụ Ngày là ${dateReading.dayMasterVi}; mức mạnh yếu cuối cùng chỉ chốt khi xác nhận đủ trụ Giờ.`,
    );
  }
  if (dateReading.dieuHauNoteVi) {
    takeaways.push(firstCleanSentence(dateReading.dieuHauNoteVi, 34));
  } else if (dateReading.dayOnlyBaziNotesVi[1]) {
    takeaways.push(firstCleanSentence(dateReading.dayOnlyBaziNotesVi[1], 34));
  }
  if (dateReading.tanBienBirthContext?.items[0]) {
    takeaways.push(firstCleanSentence(dateReading.tanBienBirthContext.items[0].detailVi, 34));
  } else if (dateReading.dayOnlyBaziNotesVi[2]) {
    takeaways.push(firstCleanSentence(dateReading.dayOnlyBaziNotesVi[2], 34));
  }
  if (takeaways.length < 3 && dateReading.tanBienBirthContext?.items[1]) {
    takeaways.push(firstCleanSentence(dateReading.tanBienBirthContext.items[1].detailVi, 34));
  }
  if (takeaways.length < 2) {
    takeaways.push('Chế độ bảo toàn giữ nguyên ranh giới: không an 12 cung Tử Vi và không suy diễn giờ sinh.');
  }

  return {
    headlineVi: sanitizeConsumerProse(dateReading.headlineVi),
    subtitleVi: sanitizeConsumerProse(subtitleVi),
    keyTakeawaysVi: takeaways.map(sanitizeConsumerProse).filter(Boolean).slice(0, 3),
    chartBasisMetaVi: `Chế độ 3 trụ (chưa rõ giờ sinh) · Năm xem ${input.targetYear}`,
    ...(seasonVi ? { seasonMetaVi: `Mùa sinh Âm lịch: ${seasonVi}` } : {}),
  };
}

function scoreChapterForHero(ch: ChapterDocumentV2): number {
  let score = 0;
  if (ch.hasTuViRules) score += 20 + Math.min(10, ch.provenance.ruleCount * 2);
  if (ch.baziBlock?.verdict === 'cung_huong') score += 18;
  else if (ch.baziBlock?.verdict === 'khac_huong') score += 15;
  else if (ch.hasBaziCrossCheck) score += 8;
  if (ch.id === 'ban-than') score += 6;
  if (ch.id === 'nghe') score += 5;
  if (ch.id === 'theo-nam') score += 4;
  return score;
}

const GENERIC_HERO_CUE_RE =
  /Giữ nhịp phát triển đều đặn|Chủ động nhận trách nhiệm|Lập kế hoạch năm dựa trên bức tranh tổng thể|Giờ sinh[–-]cung Mệnh|cần đối chiếu thêm chính tinh/i;

function pickSubstantiveHeroRule(ch: ChapterDocumentV2): ChapterDocumentV2['provenance']['rules'][number] | undefined {
  for (const rule of ch.provenance.rules) {
    if (/Giờ sinh[–-]cung Mệnh/i.test(rule.term)) continue;
    const candidate = rule.practicalCueVi ?? rule.meaningVi;
    if (GENERIC_HERO_CUE_RE.test(candidate)) continue;
    return rule;
  }
  return undefined;
}

function formatChapterTakeaway(
  ch: ChapterDocumentV2,
  timing: ReadingTimingContextInput | undefined,
  targetYear: number,
): string | undefined {
  const shortTitle = ch.titleVi.split(' · ')[0] ?? ch.titleVi;
  const verdictTag =
    ch.baziBlock?.verdict === 'cung_huong'
      ? ' (Cùng hướng với Bát Tự)'
      : ch.baziBlock?.verdict === 'khac_huong'
        ? ' (Khác hướng với Bát Tự, cần đọc song song)'
        : '';

  const substantiveRule = ch.hasTuViRules ? pickSubstantiveHeroRule(ch) : undefined;
  const primaryGuidance = ch.guidanceBulletsVi?.[0];

  if (ch.id === 'theo-nam') {
    const dhAnchor =
      timing?.daiHanPalaceName && timing.daiHanStartAge !== undefined && timing.daiHanEndAge !== undefined
        ? `Đại vận ${timing.daiHanStartAge}–${timing.daiHanEndAge} tuổi Âm tại ${timing.daiHanPalaceName}${timing.daiHanBranchVi ? ` (${timing.daiHanBranchVi})` : ''}`
        : timing?.daiHanPalaceName
          ? `Đại vận tại ${timing.daiHanPalaceName}${timing.daiHanBranchVi ? ` (${timing.daiHanBranchVi})` : ''}`
          : '';
    if (substantiveRule) {
      const ruleText = calibratePalaceAndAgeCue(
        stripRepeatedDisclaimers(substantiveRule.practicalCueVi ?? substantiveRule.meaningVi),
        substantiveRule.palace || timing?.daiHanPalaceName,
        timing?.nominalAge,
      );
      const topSentence = firstCleanSentence(ruleText, 28);
      return dhAnchor
        ? `Vận trình ${targetYear}${verdictTag}: ${dhAnchor}. ${topSentence}`
        : `Vận trình ${targetYear}${verdictTag}: ${topSentence}`;
    }
    if (ch.hasTuViRules && primaryGuidance) {
      const topSentence = firstCleanSentence(primaryGuidance, 28);
      return dhAnchor
        ? `Vận trình ${targetYear}${verdictTag}: ${dhAnchor}. ${topSentence}`
        : `Vận trình ${targetYear}${verdictTag}: ${topSentence}`;
    }
    if (ch.baziBlock) {
      const baziSentence = firstCleanSentence(ch.baziBlock.summaryVi, 28);
      return dhAnchor
        ? `Vận trình ${targetYear} (Bát Tự độc lập): ${dhAnchor}. ${baziSentence}`
        : `Vận trình ${targetYear} (Bát Tự độc lập): ${baziSentence}`;
    }
    if (primaryGuidance) {
      const topSentence = firstCleanSentence(primaryGuidance, 28);
      return dhAnchor
        ? `Vận trình ${targetYear}${verdictTag}: ${dhAnchor}. ${topSentence}`
        : `Vận trình ${targetYear}${verdictTag}: ${topSentence}`;
    }
    if (dhAnchor) {
      return `Vận trình ${targetYear}: ${dhAnchor}, trọng tâm điều tiết nguồn lực theo trục vận đang hành.`;
    }
  }

  if (substantiveRule) {
    const cleanText = calibratePalaceAndAgeCue(
      stripRepeatedDisclaimers(substantiveRule.practicalCueVi ?? substantiveRule.meaningVi),
      substantiveRule.palace,
      timing?.nominalAge,
    );
    return `${shortTitle}${verdictTag}: ${firstCleanSentence(cleanText, 30)}`;
  }
  if (ch.hasTuViRules && primaryGuidance) {
    return `${shortTitle}${verdictTag}: ${firstCleanSentence(primaryGuidance, 30)}`;
  }
  if (ch.baziBlock) {
    return `${shortTitle} (Bát Tự độc lập): ${firstCleanSentence(ch.baziBlock.summaryVi, 30)}`;
  }
  if (primaryGuidance) {
    return `${shortTitle}${verdictTag}: ${firstCleanSentence(primaryGuidance, 30)}`;
  }
  const pracFirst = firstCleanSentence(ch.practicalImplicationVi, 30);
  if (pracFirst) return `${shortTitle}: ${pracFirst}`;
  const leadFirst = firstCleanSentence(ch.leadParagraphVi, 30);
  return leadFirst ? `${shortTitle}: ${leadFirst}` : undefined;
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

  const menhMarks = menh
    ? [menh.tuanTrung ? 'Tuần Trung' : '', menh.trietLo ? 'Triệt Lộ' : ''].filter(Boolean)
    : [];
  const menhMarkTag = menhMarks.length > 0 ? ` (${menhMarks.join(' & ')} án ngữ)` : '';

  let menhSummaryVi = 'Cung Mệnh đang được đối chiếu trực tiếp từ lá số';
  if (menh) {
    if (!menh.voChinhDieu && menh.majorStars.length > 0) {
      const stars = menh.majorStars.map(formatStarLabel).join(' – ');
      menhSummaryVi = `Mệnh tại ${menh.branchVi} có ${stars} tọa thủ${menhMarkTag}`;
    } else if (menh.borrowedMajorStars.length > 0) {
      const borrowed = menh.borrowedMajorStars.map(formatStarLabel).join(' – ');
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

  // Build 3 balanced, chart-specific takeaways spanning (1) Bản thân/Nghề, (2) Tài/Tình cảm or runner-up, (3) Vận trình năm
  const byId = new Map<ReadingChapterId, ChapterDocumentV2>(chapters.map((ch) => [ch.id, ch]));
  const pickedChapters: ChapterDocumentV2[] = [];
  const pushUniqueChapter = (ch: ChapterDocumentV2 | undefined) => {
    if (ch && ch.id !== 'tat-ach' && !pickedChapters.some((x) => x.id === ch.id)) {
      pickedChapters.push(ch);
    }
  };

  const identityCandidates = [byId.get('ban-than'), byId.get('nghe')]
    .filter((ch): ch is ChapterDocumentV2 => Boolean(ch))
    .sort((a, b) => scoreChapterForHero(b) - scoreChapterForHero(a));
  pushUniqueChapter(identityCandidates[0]);

  const domainCandidates = [byId.get('tai-dien'), byId.get('tinh-cam'), identityCandidates[1]]
    .filter((ch): ch is ChapterDocumentV2 => Boolean(ch))
    .sort((a, b) => scoreChapterForHero(b) - scoreChapterForHero(a));
  pushUniqueChapter(domainCandidates[0]);

  pushUniqueChapter(byId.get('theo-nam'));

  // Fill any remaining slot up to 3 from highest-scoring remaining non-tat-ach chapters
  if (pickedChapters.length < 3) {
    const remaining = chapters
      .filter((ch) => ch.id !== 'tat-ach' && !pickedChapters.some((x) => x.id === ch.id))
      .sort((a, b) => scoreChapterForHero(b) - scoreChapterForHero(a));
    for (const ch of remaining) {
      pushUniqueChapter(ch);
      if (pickedChapters.length >= 3) break;
    }
  }

  const keyTakeawaysVi: string[] = [];
  for (const ch of pickedChapters) {
    const line = formatChapterTakeaway(ch, timing, input.targetYear);
    if (line && !keyTakeawaysVi.includes(line)) {
      keyTakeawaysVi.push(sanitizeConsumerProse(line));
    }
    if (keyTakeawaysVi.length >= 3) break;
  }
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

  return {
    headlineVi: sanitizeConsumerProse(headlineVi),
    subtitleVi,
    keyTakeawaysVi: keyTakeawaysVi.slice(0, 3),
    chartBasisMetaVi: sanitizeConsumerProse(metaParts.join(' · ')),
    menhSummaryVi: sanitizeConsumerProse(menhSummaryVi),
    ...(thanSummaryVi ? { thanSummaryVi: sanitizeConsumerProse(thanSummaryVi) } : {}),
    ...(chartMeta.menhCucRelationVi ? { menhCucRelationVi: sanitizeConsumerProse(chartMeta.menhCucRelationVi) } : {}),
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
  packetsByTopic: Readonly<Record<GroundedReadingTopic, ReadingEvidencePacket>>,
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
      const list = rulesByDomain.get(r.domain) ?? [];
      list.push(r);
      rulesByDomain.set(r.domain, list);
    }

    for (const palace of input.palacesByBranch) {
      const vcdNoticeVi =
        palace.voChinhDieu || palace.majorStars.length === 0
          ? sanitizeConsumerProse(
              palace.borrowedMajorStars.length > 0
                ? `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu; sao mượn từ cung đối chiếu (${palace.borrowedMajorStars.map(formatStarLabel).join(', ')}) chỉ dùng tham khảo chiếu, không tính như sao cư trực tiếp.`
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
            describeHealthCulturalFacts(palace) ??
              `Cung Tật Ách tại chi ${palace.branchVi}: chỉ ghi nhận dữ kiện vị trí sao, không quy nạp bệnh lý.`,
          ),
          notes: [],
          abstentionVi: null,
          vcdNoticeVi,
          culturalScopeNoteVi: CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
        };
        continue;
      }

      const domain = PALACE_NAME_TO_KB_DOMAIN[palace.palaceName];
      const topRule = domain ? rulesByDomain.get(domain)?.[0] : undefined;
      const starHeader =
        palace.majorStars.length > 0
          ? palace.majorStars.map(formatStarLabel).join(', ')
          : 'Vô Chính Diệu';
      const isLaiNhan =
        input.silo === 'bac-phai-phi-tinh' &&
        input.bacPhaiContext?.laiNhanCung?.primaryBranchIndex === palace.branchIndex;
      const laiNhanTag = isLaiNhan ? ' Đây là Lai Nhân Cung của lá số.' : '';
      const summaryVi = topRule
        ? sanitizeConsumerProse(
            `${palace.palaceName} (${palace.branchVi} · ${starHeader}): ${firstCleanSentence(topRule.claimVi, input.silo === 'bac-phai-phi-tinh' ? 16 : 26)}${laiNhanTag}`,
          )
        : sanitizeConsumerProse(
            `Cung ${palace.palaceName} tại chi ${palace.branchVi} (${starHeader}) theo hệ ${siloLabel}.${laiNhanTag}`,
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
    palacesByBranch: input.palacesByBranch,
  });
  for (const [k, v] of Object.entries(fivePalacesMap)) {
    details[Number(k)] = {
      ...v,
      summaryVi: sanitizeConsumerProse(calibratePalaceAndAgeCue(v.summaryVi, v.palaceName, nominalAge)),
      ...(v.abstentionVi ? { abstentionVi: sanitizeConsumerProse(v.abstentionVi) } : {}),
      notes: v.notes.map((n) => ({
        id: n.id,
        palace: n.palace,
        section: n.section,
        term: n.term,
        placementVi: sanitizeConsumerProse(n.placementVi),
        meaningVi: sanitizeConsumerProse(
          calibratePalaceAndAgeCue(stripRepeatedDisclaimers(n.meaningVi), n.palace, nominalAge),
        ),
        practicalCueVi: sanitizeConsumerProse(
          calibratePalaceAndAgeCue(stripRepeatedDisclaimers(n.practicalCueVi), n.palace, nominalAge),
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
  for (const palace of input.palacesByBranch) {
    if (details[palace.branchIndex]) continue;

    const vcdNoticeVi = palace.voChinhDieu || palace.majorStars.length === 0
      ? sanitizeConsumerProse(
          palace.borrowedMajorStars.length > 0
            ? `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu; sao mượn từ cung đối chiếu (${palace.borrowedMajorStars.map(formatStarLabel).join(', ')}) chỉ dùng tham khảo chiếu, không tính như sao cư trực tiếp.`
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
          describeHealthCulturalFacts(palace) ??
            `Cung Tật Ách tại chi ${palace.branchVi}: chỉ ghi nhận dữ kiện vị trí sao, không quy nạp bệnh lý.`,
        ),
        notes: [],
        abstentionVi: null,
        vcdNoticeVi,
        culturalScopeNoteVi: CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
      };
      continue;
    }

    const palaceRules = input.silo === 'nam-phai' ? (rulesByPalace.get(palace.palaceName) ?? []) : [];
    const notes: PalaceReadingNoteV2[] = palaceRules.map((r) => mapRuleToPalaceNote(r, nominalAge));

    let summaryVi: string;
    let abstentionVi: string | null = null;

    if (notes.length > 0) {
      summaryVi = sanitizeConsumerProse(
        notes
          .slice(0, 2)
          .map((n) => `${n.term}: ${stripRepeatedDisclaimers(n.meaningVi)}`)
          .join(' '),
      );
    } else if (input.silo !== 'nam-phai') {
      const siloName = input.silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh';
      summaryVi = `Cung ${palace.palaceName} tại chi ${palace.branchVi} (${palace.majorStars.length > 0 ? palace.majorStars.map(formatStarLabel).join(', ') : 'Vô Chính Diệu'}) theo phép an sao ${siloName}.`;
      abstentionVi = `Tập quy tắc nguồn Tử Vi Đẩu Số Tân Biên hiện chỉ áp dụng cho hệ Nam Phái; không trộn sang hệ ${siloName}.`;
    } else {
      const cleanAbs = sanitizeConsumerProse(
        describePalaceAbstention(palace, `cung ${palace.palaceName}`),
      );
      summaryVi =
        cleanAbs ||
        `Cung ${palace.palaceName} tại chi ${palace.branchVi} (${palace.majorStars.length > 0 ? palace.majorStars.map(formatStarLabel).join(', ') : 'Vô Chính Diệu'}) cần đọc tổng hòa từ thế sao tọa thủ, độ sáng và hội chiếu tam phương.`;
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

  // Known-hour path: resolve or build all 5 grounded topic packets
  const napAmElementVi: FiveElementVi | undefined = lookupTanBienNapAm(input.napAmVi)?.elementVi;
  const lunarSeasonVi = input.lunarSeasonVi ?? deriveLunarSeasonFromMonth(input.lunarMonth);
  const matchingAnnual =
    input.annual && input.annual.targetYear === input.targetYear ? input.annual : undefined;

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
          palacesByBranch: input.palacesByBranch,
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

  const findPalace = (name: string) => input.palacesByBranch.find((p) => p.palaceName === name);
  const menhPalace =
    input.palacesByBranch.find((p) => p.isMenh && p.palaceName === 'Mệnh') ?? findPalace('Mệnh');
  const thanPalace =
    input.palacesByBranch.find((p) => p.isThan) ??
    (input.thanBranch !== undefined
      ? input.palacesByBranch.find((p) => p.branchIndex === input.thanBranch)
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
              ? input.palacesByBranch.find((p) => p.branchIndex === dhBranch)
              : undefined;
          const dhAge = dhBranch !== null ? input.palaceAgeByBranch?.[dhBranch] : undefined;

          const rawLnBranch =
            t?.luuNienPalaceBranch !== undefined
              ? t.luuNienPalaceBranch
              : annualMatchesYear
                ? (a?.luuNienPalaceBranch ?? null)
                : null;
          const lnBranch = isValidBranchIndex(rawLnBranch) ? rawLnBranch : null;

          const rawThBranch =
            t?.tieuHanPalaceBranch !== undefined
              ? t.tieuHanPalaceBranch
              : annualMatchesYear
                ? (a?.tieuHanPalaceBranch ?? null)
                : null;
          const thBranch = isValidBranchIndex(rawThBranch) ? rawThBranch : null;

          const lnPalace =
            lnBranch !== null
              ? input.palacesByBranch.find((p) => p.branchIndex === lnBranch)
              : undefined;
          const thPalace =
            thBranch !== null
              ? input.palacesByBranch.find((p) => p.branchIndex === thBranch)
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
          const tieuHanPalaceName = t?.tieuHanPalaceName ?? thPalace?.palaceName;
          const tieuHanBranchVi = t?.tieuHanBranchVi ?? thPalace?.branchVi;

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
    allPalaces: input.palacesByBranch,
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
    const dh = input.palacesByBranch.find((p) => p.branchIndex === resolvedTiming.daiHanPalaceBranch);
    if (dh) annualPalaces.push(dh);
  }
  if (resolvedTiming?.tieuHanPalaceBranch != null) {
    const th = input.palacesByBranch.find((p) => p.branchIndex === resolvedTiming.tieuHanPalaceBranch);
    if (th && !annualPalaces.some((x) => x.branchIndex === th.branchIndex)) annualPalaces.push(th);
  }
  if (annualPalaces.length === 0 && resolvedTiming?.luuNienPalaceBranch != null) {
    const ln = input.palacesByBranch.find((p) => p.branchIndex === resolvedTiming.luuNienPalaceBranch);
    if (ln) annualPalaces.push(ln);
  }

  const sharedComposerContext = {
    allPalaces: input.palacesByBranch,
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
    timing: resolvedTiming,
    targetYear: input.targetYear,
  });
  const ngheSiloRules = selectChapterSiloRules({
    chapterId: 'nghe',
    silo: input.silo,
    allSiloRules: input.siloMatchedRules,
    bacPhaiContext: input.bacPhaiContext,
    palaces: nghePalaces,
    timing: resolvedTiming,
    targetYear: input.targetYear,
  });
  const taiDienSiloRules = selectChapterSiloRules({
    chapterId: 'tai-dien',
    silo: input.silo,
    allSiloRules: input.siloMatchedRules,
    bacPhaiContext: input.bacPhaiContext,
    palaces: taiDienPalaces,
    timing: resolvedTiming,
    targetYear: input.targetYear,
  });
  const tinhCamSiloRules = selectChapterSiloRules({
    chapterId: 'tinh-cam',
    silo: input.silo,
    allSiloRules: input.siloMatchedRules,
    bacPhaiContext: input.bacPhaiContext,
    palaces: tinhCamPalaces,
    timing: resolvedTiming,
    targetYear: input.targetYear,
  });
  const theoNamSiloRules = selectChapterSiloRules({
    chapterId: 'theo-nam',
    silo: input.silo,
    allSiloRules: input.siloMatchedRules,
    bacPhaiContext: input.bacPhaiContext,
    palaces: annualPalaces,
    timing: resolvedTiming,
    targetYear: input.targetYear,
  });

  const chapters: readonly ChapterDocumentV2[] = [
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
      ...(input.chapterEvidenceById?.['ban-than']
        ? { chapterEvidence: input.chapterEvidenceById['ban-than'] }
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
      ...(input.chapterEvidenceById?.nghe
        ? { chapterEvidence: input.chapterEvidenceById.nghe }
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
      ...(input.chapterEvidenceById?.['tai-dien']
        ? { chapterEvidence: input.chapterEvidenceById['tai-dien'] }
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
      ...(input.chapterEvidenceById?.['tinh-cam']
        ? { chapterEvidence: input.chapterEvidenceById['tinh-cam'] }
        : {}),
      ...(tinhCamSiloRules.length > 0 ? { siloRules: tinhCamSiloRules } : {}),
      ...(input.bacPhaiContext ? { bacPhaiContext: input.bacPhaiContext } : {}),
    }),
    composeTatAchChapter({
      palace: tatAchPalace,
      allPalaces: input.palacesByBranch,
      silo: input.silo,
      targetYear: input.targetYear,
      chartMeta: resolvedChartMeta,
      ...(matchingAnnual ? { annual: matchingAnnual } : {}),
      ...(resolvedTiming ? { timing: resolvedTiming } : {}),
      ...(input.chapterEvidenceById?.['tat-ach']
        ? { chapterEvidence: input.chapterEvidenceById['tat-ach'] }
        : {}),
      ...(input.palaceAgeByBranch ? { palaceAgeByBranch: input.palaceAgeByBranch } : {}),
      ...(tatAchDieuHau ? { dieuHau: tatAchDieuHau } : {}),
      culturalScopeNoteVi: CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
      spine: narrativeSpine,
    }),
    composeChapterFromPacket({
      id: 'theo-nam',
      titleVi: `Vận trình năm ${input.targetYear} · Đại hạn – Tiểu hạn`,
      packet: packetsByTopic['theo-nam'],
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
      ...(input.chapterEvidenceById?.['theo-nam']
        ? { chapterEvidence: input.chapterEvidenceById['theo-nam'] }
        : {}),
      ...(theoNamSiloRules.length > 0 ? { siloRules: theoNamSiloRules } : {}),
      ...(input.bacPhaiContext ? { bacPhaiContext: input.bacPhaiContext } : {}),
    }),
  ];

  const hero = buildChartGroundedHero(
    input,
    chapters,
    tanBienBirthContext,
    resolvedChartMeta,
    resolvedTiming,
  );
  const palaceDetailsByBranch = buildPalaceDetailsByBranch(
    input,
    packetsByTopic,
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
