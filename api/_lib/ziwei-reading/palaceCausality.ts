import { palaceContext } from '../../../shared/palaceContext.js';
import type {
  ZiweiChartIR,
  ZiweiMultiLayerSihuaIR,
  ZiweiPalaceIR,
} from 'sovana-kernel';
import type {
  ExpertDaiHanItem,
  ExpertPalaceScore,
  ExpertQaPresets,
  ExpertQaTopicMeta,
  ExpertSuggestedQuestion,
} from '../expertTypes.js';
import {
  getEffectiveMajorStars,
  STRONG_SAT_STARS,
} from '../expertScoring.js';
import {
  capCitationText,
  II11_CITATION_RE,
  ORGAN_DISEASE_CLAIM_RE,
} from './classicalCitations.js';
import { getPalaceMajorProfile } from './starPlainProfiles.js';

const PALACE_PLAIN_LABEL: Record<string, string> = {
  Mệnh: 'bản thân và định hướng sống',
  'Phụ Mẫu': 'gia đình gốc và cấp trên',
  'Phúc Đức': 'đời sống tinh thần và gia đạo',
  'Điền Trạch': 'nhà cửa và tài sản tích lũy',
  'Quan Lộc': 'công việc và vị thế nghề nghiệp',
  'Nô Bộc': 'bạn bè, đồng nghiệp và đối tác',
  'Thiên Di': 'môi trường bên ngoài và cơ hội đi xa',
  'Tật Ách': 'sức khỏe và nhịp sinh hoạt',
  'Tài Bạch': 'dòng tiền và thu nhập',
  'Tử Tức': 'con cái và dự án tâm huyết',
  'Phu Thê': 'hôn nhân và người bạn đời',
  'Huynh Đệ': 'anh em và cộng sự thân cận',
};

export function formatPalaceLabelVi(palaceName: string): string {
  return PALACE_PLAIN_LABEL[palaceName] ?? palaceName.toLowerCase();
}

export interface CareerContextLens {
  key: string;
  labelVi: string;
  roleByMode: Record<'QUAN_LY' | 'CHUYEN_MON' | 'TU_CHU', string>;
  cashflowNoteVi: string;
  guardrailVi: string;
}

const CAREER_CONTEXT_LENS: Record<string, CareerContextLens> = {
  engineering_tech: {
    key: 'engineering_tech',
    labelVi: 'Kỹ thuật · Công nghệ',
    roleByMode: {
      QUAN_LY: 'trưởng nhóm kỹ thuật, kiến trúc hệ thống hoặc điều phối sản phẩm công nghệ',
      TU_CHU: 'xây sản phẩm số ngách, nhận thầu giải pháp kỹ thuật hoặc khởi nghiệp có đầu ra rõ',
      CHUYEN_MON: 'chuyên gia kỹ thuật sâu, kiến trúc hệ thống, dữ liệu hoặc R&D khó thay thế',
    },
    cashflowNoteVi: 'thu nhập bền hơn khi gắn với giá trị sản phẩm hoặc hệ thống làm ra thay vì chỉ tính theo giờ công, đồng thời luôn để sẵn khoảng 6 tháng sinh hoạt phí phòng khi đổi dự án',
    guardrailVi: 'tránh làm kỹ thuật thuần túy mà thiếu ghi nhận đóng góp hoặc nhận sửa lỗi ngoài phạm vi cam kết',
  },
  finance_business: {
    key: 'finance_business',
    labelVi: 'Tài chính · Kinh doanh',
    roleByMode: {
      QUAN_LY: 'điều hành kinh doanh, quản trị dòng vốn hoặc phát triển thị trường',
      TU_CHU: 'tự chủ thương mại, dịch vụ doanh nghiệp hoặc mô hình tinh gọn có dòng tiền dương sớm',
      CHUYEN_MON: 'phân tích tài chính, thẩm định rủi ro hoặc cố vấn chiến lược thương mại',
    },
    cashflowNoteVi: 'nên tách rạch ròi tiền xoay vòng làm ăn với tiền để dành gia đình, mỗi khi có lãi nên cất riêng khoảng 25–30% vào kênh an toàn',
    guardrailVi: 'tránh dùng nợ ngắn hạn mở rộng quá nhanh, đứng tên bảo lãnh hoặc hùn vốn miệng thiếu điều khoản rút lui',
  },
  medicine_research: {
    key: 'medicine_research',
    labelVi: 'Y dược · Nghiên cứu',
    roleByMode: {
      QUAN_LY: 'quản lý chuyên môn phòng khám, khoa phòng hoặc điều phối đề tài nghiên cứu',
      TU_CHU: 'phòng chuyên môn độc lập hoặc tư vấn chuyên sâu có kiểm chứng thực tế',
      CHUYEN_MON: 'chuyên gia lâm sàng, y dược chuyên khoa hoặc nghiên cứu sâu tích uy tín theo thâm niên',
    },
    cashflowNoteVi: 'thu nhập tăng đều theo tay nghề và uy tín lâu năm; không nên bỏ vốn vào kênh đầu cơ cần canh bảng liên tục gây phân tán tâm sức',
    guardrailVi: 'tránh dồn ca trực hoặc đề tài quá tải kéo dài và giữ chặt chuẩn mực hồ sơ chuyên môn',
  },
  law_governance: {
    key: 'law_governance',
    labelVi: 'Quản trị · Pháp chế',
    roleByMode: {
      QUAN_LY: 'quản trị vận hành, pháp chế doanh nghiệp hoặc kiểm soát tuân thủ – nhân sự',
      TU_CHU: 'văn phòng tư vấn pháp lý/quản trị độc lập hoặc cố vấn tái cấu trúc',
      CHUYEN_MON: 'luật sư tư vấn/tranh tụng, kiểm toán tuân thủ hoặc hoạch định quy chế',
    },
    cashflowNoteVi: 'nguồn thu vững nhất đến từ uy tín tư vấn lâu dài và giấy tờ chặt chẽ; tránh hợp tác mập mờ làm ảnh hưởng danh tiếng',
    guardrailVi: 'tránh đối đầu cảm tính nơi tổ chức; mọi phản biện đều neo bằng chứng từ và quy trình',
  },
  arts_education: {
    key: 'arts_education',
    labelVi: 'Giáo dục · Sáng tạo',
    roleByMode: {
      QUAN_LY: 'quản lý đào tạo, giám đốc sáng tạo hoặc điều phối học viện – xuất bản',
      TU_CHU: 'thương hiệu giảng dạy/sáng tạo cá nhân hoặc xưởng nội dung – thiết kế tinh gọn',
      CHUYEN_MON: 'giảng dạy chuyên sâu, sáng tạo nội dung hoặc thiết kế ứng dụng mang dấu ấn riêng',
    },
    cashflowNoteVi: 'thu nhập hay lên xuống theo mùa dự án; nên đóng gói kiến thức thành khóa học hoặc gói dịch vụ lặp lại và dự trù trước các khoản chi cố định hằng tháng',
    guardrailVi: 'tránh nhận việc theo nể nang thiếu thỏa thuận bản quyền hoặc định giá thấp công sức sáng tạo',
  },
};

export function getCareerContextLens(careerCategory: string): CareerContextLens {
  return (
    CAREER_CONTEXT_LENS[careerCategory] ?? {
      key: 'general',
      labelVi: 'công việc nói chung',
      roleByMode: {
        QUAN_LY: 'đi từ chuyên môn vững lên quản lý, điều phối dự án hoặc dẫn dắt đội ngũ',
        TU_CHU: 'tự chủ điều hành mảng riêng khi đã có đầu ra khách hàng và quỹ đệm ổn định',
        CHUYEN_MON: 'tập trung giải quyết các vấn đề chuyên môn hoặc hướng dẫn đồng nghiệp',
      },
      cashflowNoteVi: 'nên chia rõ tiền chi tiêu – làm ăn hằng ngày, khoản dự phòng 6 tháng sinh hoạt và phần để dành lâu dài',
      guardrailVi: 'chốt rõ phạm vi trách nhiệm và quyền lợi bằng văn bản trước khi nhận việc mới hoặc hợp tác',
    }
  );
}

export function summarizePalaceBrief(palace: ZiweiPalaceIR): string {
  if (palace.voChinhDieu || palace.majorStars.length === 0) return 'Vô Chính Diệu';
  return palace.majorStars
    .slice(0, 2)
    .map((s) => `${s.name}${s.sihuaTransform ? ` [${s.sihuaTransform}]` : ''}`)
    .join(', ');
}

export function stripRestrictedMedicalCitations(text: string): string {
  return text
    .replace(/\s*\([^)]*(?:II\.11|\b11\.[12](?:\.\d+)?\b)[^)]*\)/gi, '')
    .replace(/\s*(?:Tân Biên\s*II[,\s]*)?(?:mục\s*)?(?:II\.11|\b11\.[12](?:\.\d+)?\b)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+\./g, '.')
    .trim();
}

export function formatPalaceContextExplanation(
  silo: ZiweiChartIR['silo'],
  context: ReturnType<typeof palaceContext>,
): string {
  const raw =
    silo === 'nam-phai' || !context.references
      ? context.explanation
      : context.explanation === context.references
        ? ''
        : context.explanation.startsWith(`${context.references}. `)
          ? context.explanation.slice(context.references.length + 2)
          : context.explanation;
  return II11_CITATION_RE.test(raw) ? stripRestrictedMedicalCitations(raw) : raw;
}

export function describeCrossPalaceCausality(
  sheet: ZiweiChartIR,
  _scoreMap: Map<number, ExpertPalaceScore>,
  palace: ZiweiPalaceIR,
): string {
  const context = palaceContext(palace, sheet.palaces, {
    includeNamPhaiExceptions: sheet.silo === 'nam-phai',
  });
  const explanation = formatPalaceContextExplanation(sheet.silo, context);
  const opposite = sheet.palaces.find(p => p.branchIndex === (palace.branchIndex + 6) % 12);
  const anchor = opposite && !opposite.majorStars.length
    ? 'Cần lưu ý đối cung ' + opposite.palaceName + ' (' + opposite.branchVi + ') Vô Chính Diệu.'
    : '';
  const combined = [anchor, explanation].filter(Boolean).join(' ') || 'Cần xét riêng các sao tại cung, tam hợp và đối cung.';
  return palace.palaceName === 'Nô Bộc' ? capCitationText(combined, 200) : combined;
}

export function describeLaiNhanCungVi(multiSihua: ZiweiMultiLayerSihuaIR): string {
  const ln = multiSihua.laiNhanCung;
  const isNoi = ln.palaceGroup === 'LUC_NOI_CUNG';
  return `Lai Nhân Cung tại ${ln.primaryPalaceName} (${ln.primaryBranchVi}) thuộc ${
    isNoi ? 'Lục Nội (tự thân chủ động cầm lái)' : 'Lục Ngoại (nhân duyên xã hội, đối tác dẫn dắt)'
  }: ${ln.theDung.noiCungFlightCount} Hóa nhập Lục Nội, ${ln.theDung.ngoaiCungFlightCount} Hóa nhập Lục Ngoại${
    ln.isTuHoaOnLaiNhan ? ', có Tự Hóa trên trục Thể nên vận đời hay tự chuyển nhịp' : ''
  }.`;
}

export function describePhiTinhPalaceCausality(
  multiSihua: ZiweiMultiLayerSihuaIR,
  palace: ZiweiPalaceIR,
): string {
  const out = multiSihua.outboundPhiTinhByBranch[palace.branchIndex] ?? [];
  const inb = multiSihua.incomingPhiTinhByBranch[palace.branchIndex] ?? [];
  const tuHoa = multiSihua.tuHoaByBranch[palace.branchIndex];

  const locOut = out.find((f) => f.transform === 'Hóa Lộc');
  const kyOut = out.find((f) => f.transform === 'Hóa Kỵ');
  const clauses: string[] = [];

  if (locOut) {
    clauses.push(
      locOut.isSelfTransform
        ? `${palace.palaceName} (${palace.stemVi}) Tự Hóa Lộc Ly Tâm (${locOut.starName}) nên lộc tự phát nhưng dễ tán`
        : `${palace.palaceName} (${palace.stemVi}) phi ${locOut.starName} Hóa Lộc nhập ${locOut.targetPalaceName} (${locOut.targetBranchVi})`,
    );
  }
  if (kyOut) {
    if (kyOut.isSelfTransform) {
      clauses.push(`tự hóa Kỵ Ly Tâm (${kyOut.starName}) ngay tại cung`);
    } else {
      const clashNote = kyOut.isXungMenh
        ? ' xung thẳng Mệnh'
        : kyOut.isXungDoiCung
          ? ' xung ngược lại bản cung'
          : ` xung ${kyOut.oppositePalaceName}`;
      const khoNote = kyOut.isNhapKho
        ? kyOut.isKhoLeaking
          ? ' (nhập kho nhưng tự hóa gây rò rỉ)'
          : ' (nhập kho giữ lại)'
        : '';
      clauses.push(`phi ${kyOut.starName} Hóa Kỵ nhập ${kyOut.targetPalaceName}${clashNote}${khoNote}`);
    }
  }

  const inLoc = inb.find((e) => e.transform === 'Hóa Lộc' && e.relation === 'NHAP_CUNG');
  const inKy = inb.find((e) => e.transform === 'Hóa Kỵ' && (e.relation === 'XUNG_CHIEU' || e.relation === 'NHAP_CUNG'));
  const inboundNotes: string[] = [];
  if (inLoc) inboundNotes.push(`được ${inLoc.fromPalaceName} phi Hóa Lộc (${inLoc.starName}) tiếp lực`);
  if (inKy) {
    inboundNotes.push(
      `chịu ${inKy.fromPalaceName} phi Hóa Kỵ (${inKy.starName}) ${inKy.relation === 'XUNG_CHIEU' ? `xung từ ${inKy.landingPalaceName}` : 'nhập trực tiếp'}`,
    );
  }
  if (tuHoa && tuHoa.centripetalTransforms.length > 0) {
    const ct = tuHoa.centripetalTransforms[0]!;
    inboundNotes.push(`Tự Hóa Hướng Tâm kéo ${ct.transform} từ ${ct.sourcePalaceName} về`);
  }

  const head = clauses.length > 0 ? clauses.join(', ') : `Cung ${palace.palaceName} phi hóa bình ổn`;
  const tail = inboundNotes.length > 0 ? `; đồng thời ${inboundNotes.join(' và ')}` : '';
  return `${head}${tail}.`;
}

export function describePhiTinhLuuNguyetTriggers(
  multiSihua: ZiweiMultiLayerSihuaIR,
  focusBranches: readonly number[],
  targetYear: number,
): string {
  const focusSet = new Set(focusBranches);
  const locHits: string[] = [];
  const kyHits: string[] = [];

  for (const m of multiSihua.luuNguyetSihua) {
    const loc = m.transforms.find((t) => t.transform === 'Hóa Lộc');
    const ky = m.transforms.find((t) => t.transform === 'Hóa Kỵ');
    if (loc && focusSet.has(loc.branchIndex) && locHits.length < 2) {
      locHits.push(`T${m.lunarMonth} ÂL (${loc.starName} Hóa Lộc nhập ${loc.palaceName})`);
    }
    if (ky) {
      const opp = (ky.branchIndex + 6) % 12;
      if ((focusSet.has(ky.branchIndex) || focusSet.has(opp)) && kyHits.length < 2) {
        const hitMode = focusSet.has(ky.branchIndex) ? `nhập ${ky.palaceName}` : `xung từ ${ky.palaceName}`;
        kyHits.push(`T${m.lunarMonth} ÂL (${ky.starName} Hóa Kỵ ${hitMode})`);
      }
    }
  }

  const fallbackLoc = multiSihua.luuNguyetSihua[0]?.transforms.find((t) => t.transform === 'Hóa Lộc');
  const fallbackKy = multiSihua.luuNguyetSihua[0]?.transforms.find((t) => t.transform === 'Hóa Kỵ');
  const locStr =
    locHits.length > 0
      ? locHits.join(', ')
      : fallbackLoc
        ? `T1 ÂL (${fallbackLoc.starName} Hóa Lộc nhập ${fallbackLoc.palaceName})`
        : 'bình ổn';
  const kyStr =
    kyHits.length > 0
      ? kyHits.join(', ')
      : fallbackKy
        ? `T1 ÂL (${fallbackKy.starName} Hóa Kỵ tại ${fallbackKy.palaceName})`
        : 'ít xung kích';
  return `Nhịp Lưu Nguyệt năm ${targetYear}: tháng sáng Lộc rơi vào ${locStr}; tháng cần kềm nhịp Kỵ là ${kyStr}.`;
}

export function describeAnnualShiftPlain(palaceScore: ExpertPalaceScore, targetYear: number): string {
  const shift = palaceScore.annualDelta ?? 0;
  if (shift >= 2) {
    return `riêng năm ${targetYear} vận khí khởi sắc hơn nền gốc, thuận đà triển khai dự định`;
  }
  if (shift <= -2) {
    return `riêng năm ${targetYear} có thêm áp lực thử thách, nên ưu tiên làm chắc và giữ nhịp an toàn`;
  }
  return `năm ${targetYear} giữ nhịp tương đối ổn định`;
}

export function describeTimingAnchor(params: {
  palaceScore: ExpertPalaceScore;
  activeDh: ExpertDaiHanItem | undefined;
  nominalAge: number;
  targetYear: number;
  cucNumber: number;
  multiSihua: ZiweiMultiLayerSihuaIR;
}): string {
  const { palaceScore, activeDh, nominalAge, targetYear, cucNumber, multiSihua } = params;
  const annPhrase = describeAnnualShiftPlain(palaceScore, targetYear);
  const dhHints: string[] = [];
  for (const tr of multiSihua.daiHanSihua?.transforms ?? []) {
    const hitsPalace = tr.branchIndex === palaceScore.branchIndex || (tr.branchIndex + 6) % 12 === palaceScore.branchIndex;
    if (!hitsPalace) continue;
    if (tr.transform === 'Hóa Lộc') dhHints.push('dễ mở ra luồng cơ hội mới');
    else if (tr.transform === 'Hóa Quyền') dhHints.push('vai trò chủ động và trách nhiệm tăng lên');
    else if (tr.transform === 'Hóa Khoa') dhHints.push('có quý nhân và uy tín nâng đỡ');
    else if (tr.transform === 'Hóa Kỵ') dhHints.push('cần xử lý khéo áp lực tâm lý hoặc vướng mắc phát sinh');
  }
  const dhHintStr = dhHints.length > 0 ? ` (${dhHints.slice(0, 2).join(', ')})` : '';

  if (activeDh) {
    const phaseVi =
      activeDh.tone === 'BUT_PHA'
        ? 'giai đoạn mở rộng thuận lợi'
        : activeDh.tone === 'THU_THACH'
          ? 'giai đoạn cần đi chậm và chắc'
          : 'giai đoạn tích lũy và củng cố nền tảng';
    return `Chặng 10 năm ${activeDh.startAge}–${activeDh.endAge} tuổi (${activeDh.startYear}–${activeDh.endYear}) là ${phaseVi}${dhHintStr}; ${annPhrase}.`;
  }
  if (nominalAge > 70) {
    return `Ở tuổi âm ${nominalAge} (giai đoạn hậu vận dưỡng sinh)${dhHintStr}; ${annPhrase}.`;
  }
  return `Ở tuổi âm ${nominalAge} (đồng hạn đầu đời dưới ${cucNumber} tuổi)${dhHintStr}; ${annPhrase}.`;
}

export function translateCucMenhPlain(menhCucRelationVi: string, cucNameVi: string, napAmVi: string): string {
  const lower = menhCucRelationVi.toLowerCase();
  if (lower.includes('cục sinh') || lower.includes('cục dưỡng')) {
    return `${cucNameVi} sinh Bản Mệnh (${napAmVi}) — hoàn cảnh bên ngoài thường nâng đỡ, dễ gặp quý nhân đúng lúc.`;
  }
  if (lower.includes('tỷ hòa') || lower.includes('bình hòa')) {
    return `${cucNameVi} và Bản Mệnh (${napAmVi}) hòa hợp — nhịp sống thuận đà, càng bền chí càng vững.`;
  }
  if (lower.includes('mệnh sinh cục')) {
    return `Bản Mệnh (${napAmVi}) sinh ${cucNameVi} — hay chủ động lo cho tập thể trước rồi mới gặt quả về sau.`;
  }
  if (lower.includes('mệnh khắc cục')) {
    return `Bản Mệnh (${napAmVi}) khắc ${cucNameVi} — tự lập mạnh, xoay chuyển hoàn cảnh bằng thực lực nhưng đầu đời hơi tốn sức.`;
  }
  return `Cục (${cucNameVi}) và Bản Mệnh (${napAmVi}) tạo áp lực rèn luyện — thành công bền nhất khi đi từng bước chắc.`;
}

export function findPalaceByName(sheet: ZiweiChartIR, name: string): ZiweiPalaceIR {
  return sheet.palaces.find((p) => p.palaceName === name) ?? sheet.palaces[sheet.menhBranch]!;
}

export function getAdjacentPalaces(sheet: ZiweiChartIR, branchIndex: number): [ZiweiPalaceIR, ZiweiPalaceIR] {
  return [sheet.palaces[(branchIndex + 11) % 12]!, sheet.palaces[(branchIndex + 1) % 12]!];
}

export function buildDaiHanRoadmap(
  sheet: ZiweiChartIR,
  scores: readonly ExpertPalaceScore[],
  birthYear: number,
  nominalAge: number,
): ExpertDaiHanItem[] {
  const scoreMap = new Map(scores.map((s) => [s.branchIndex, s]));
  const ordered = [...sheet.palaces]
    .sort((a, b) => a.daiHanStartAge - b.daiHanStartAge)
    .slice(0, 10);

  return ordered.map((p, idx) => {
    const sc = scoreMap.get(p.branchIndex)!;
    const startYear = birthYear + p.daiHanStartAge - 1;
    const endYear = birthYear + p.daiHanEndAge - 1;
    const isCurrent = nominalAge >= p.daiHanStartAge && nominalAge <= p.daiHanEndAge;

    const tone: 'BUT_PHA' | 'TICH_LUY' | 'THU_THACH' =
      sc.score >= 73 ? 'BUT_PHA' : sc.score <= 55 ? 'THU_THACH' : 'TICH_LUY';
    const verdictVi =
      tone === 'BUT_PHA'
        ? 'Vận bứt phá'
        : tone === 'THU_THACH'
          ? 'Vận thử thách'
          : 'Vận tích lũy';

    const majors = getEffectiveMajorStars(p);
    const majShort = p.voChinhDieu
      ? `VCD (${majors.map((s) => s.name).join('–') || 'trống'})`
      : majors.map((s) => s.name).join('–') || 'Vô Chính Diệu';
    const ttNote = sheet.silo !== 'bac-phai-phi-tinh' && (p.tuanTrung || p.trietLo) ? ' (Tuần/Triệt)' : '';
    const keyCat = sc.catStars[0];
    const keySat = sc.satStars.find((s) => STRONG_SAT_STARS.has(s) || s === 'Hóa Kỵ');
    const detailCue = [
      keyCat ? `có ${keyCat}` : '',
      keySat ? `gặp ${keySat}` : '',
    ]
      .filter(Boolean)
      .join(', ');
    const cueSuffix = detailCue ? ` (${detailCue})` : '';
    const summaryVi =
      tone === 'BUT_PHA'
        ? `${majShort}${cueSuffix}: thuận mở rộng.${ttNote}`
        : tone === 'THU_THACH'
          ? `${majShort}${cueSuffix}: thủ chắc nền.${ttNote}`
          : `${majShort}${cueSuffix}: hợp tích lũy.${ttNote}`;

    return {
      index: idx + 1,
      startAge: p.daiHanStartAge,
      endAge: p.daiHanEndAge,
      startYear,
      endYear,
      palaceName: p.palaceName,
      branchVi: p.branchVi,
      branchIndex: p.branchIndex,
      score: sc.score,
      verdictVi,
      tone,
      isCurrent,
      summaryVi,
    };
  });
}

export function buildQaPresets(
  sheet: ZiweiChartIR,
  nominalAge: number,
  targetYear: number,
  daiHanRoadmap: readonly ExpertDaiHanItem[],
): ExpertQaPresets {
  const quan = findPalaceByName(sheet, 'Quan Lộc');
  const tai = findPalaceByName(sheet, 'Tài Bạch');
  const phuThe = findPalaceByName(sheet, 'Phu Thê');
  const dien = findPalaceByName(sheet, 'Điền Trạch');
  const tat = findPalaceByName(sheet, 'Tật Ách');
  const tuTuc = findPalaceByName(sheet, 'Tử Tức');
  const lnPalace = sheet.luuNien
    ? sheet.palaces[sheet.luuNien.luuNienPalaceBranch]!
    : sheet.palaces[sheet.menhBranch]!;

  const describeHint = (p: ZiweiPalaceIR) => {
    const majors = getEffectiveMajorStars(p).map((s) => s.name).join('–');
    const tt =
      sheet.silo !== 'bac-phai-phi-tinh'
        ? [p.tuanTrung ? 'Tuần' : '', p.trietLo ? 'Triệt' : ''].filter(Boolean).join('/')
        : '';
    return `${p.palaceName} (${p.branchVi}): ${p.voChinhDieu ? `VCD (${majors || 'trống'})` : majors || 'VCD'}${tt ? `, ${tt}` : ''}`;
  };

  const topics: ExpertQaTopicMeta[] = [
    {
      id: 'cong-danh',
      labelVi: 'Công danh',
      hanSeal: '官',
      focusPalaceName: 'Quan Lộc',
      focusBranchVi: quan.branchVi,
      hintVi: describeHint(quan),
      defaultQuestionVi: `Tuổi ${nominalAge} hợp hướng sự nghiệp nào?`,
    },
    {
      id: 'tien-bac',
      labelVi: 'Tiền bạc',
      hanSeal: '財',
      focusPalaceName: 'Tài Bạch',
      focusBranchVi: tai.branchVi,
      hintVi: describeHint(tai),
      defaultQuestionVi: 'Cách tạo và giữ tiền bền nhất?',
    },
    {
      id: 'tinh-duyen',
      labelVi: 'Tình duyên',
      hanSeal: '夫',
      focusPalaceName: 'Phu Thê',
      focusBranchVi: phuThe.branchVi,
      hintVi: describeHint(phuThe),
      defaultQuestionVi: 'Tuổi nào hợp lập gia đình?',
    },
    {
      id: 'nha-dat',
      labelVi: 'Nhà đất',
      hanSeal: '田',
      focusPalaceName: 'Điền Trạch',
      focusBranchVi: dien.branchVi,
      hintVi: describeHint(dien),
      defaultQuestionVi: 'Khi nào thuận mua nhà đất?',
    },
    {
      id: 'suc-khoe',
      labelVi: 'Sức khỏe',
      hanSeal: '疾',
      focusPalaceName: 'Tật Ách',
      focusBranchVi: tat.branchVi,
      hintVi: describeHint(tat),
      defaultQuestionVi: 'Nhịp sinh hoạt nào nên giữ đều?',
    },
    {
      id: 'con-cai',
      labelVi: 'Con cái',
      hanSeal: '子',
      focusPalaceName: 'Tử Tức',
      focusBranchVi: tuTuc.branchVi,
      hintVi: describeHint(tuTuc),
      defaultQuestionVi: 'Đường con cái cần lưu ý gì?',
    },
    {
      id: 'nam-hien-tai',
      labelVi: `Năm ${targetYear}`,
      hanSeal: '年',
      focusPalaceName: lnPalace.palaceName,
      focusBranchVi: lnPalace.branchVi,
      hintVi: describeHint(lnPalace),
      defaultQuestionVi: `Năm ${targetYear} có cơ hội và lưu ý gì?`,
    },
  ];

  const activeDh = daiHanRoadmap.find((d) => d.isCurrent);
  const suggestedQuestions: ExpertSuggestedQuestion[] = [
    {
      topicId: 'tinh-duyen',
      labelVi: `Tuổi ${nominalAge} · Hôn nhân`,
      questionVi: `Tuổi ${nominalAge}, Phu Thê (${phuThe.branchVi}) hợp kết hôn khi nào?`,
    },
    {
      topicId: 'cong-danh',
      labelVi: 'Hướng sự nghiệp',
      questionVi: `Quan Lộc (${quan.branchVi}) hợp chuyên môn, quản lý hay tự chủ?`,
    },
    {
      topicId: 'nam-hien-tai',
      labelVi: `Năm ${targetYear}${activeDh ? ` (ĐH ${activeDh.startAge}–${activeDh.endAge})` : ''}`,
      questionVi: `Năm ${targetYear} tháng nào sáng và tháng nào cần thủ?`,
    },
    {
      topicId: 'tien-bac',
      labelVi: 'Giữ tiền bền',
      questionVi: 'Tiền bạc dễ hao ở đâu và cách giữ bền nhất?',
    },
  ];

  return { topics, suggestedQuestions };
}
