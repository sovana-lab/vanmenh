import {
  READING_DOCUMENT_SCHEMA_VERSION,
  type PalaceReadingDetailV2,
  type ReadingDocumentV2,
} from '../../../../shared/contracts/index.js';
import { BRANCHES_VI, STEMS_VI } from '../../src/lib/constants';
import { SHICHEN_TIME_RANGES } from '../../src/lib/starMetadata';
import type {
  WebBaziViewModel,
  WebFullBundle,
  WebLiuyaoViewModel,
  WebPalaceViewModel,
  WebProvenanceChip,
  WebRectificationViewModel,
  WebTemporalViewModel,
  WebZiweiSheetViewModel,
} from '../../src/types/viewModels';

const PALACE_NAMES = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
] as const;

function buildMockSheet(silo: 'nam-phai' | 'toan-thu'): WebZiweiSheetViewModel {
  const menhBranch = 2; // Dần
  const thanBranch = 8; // Thân
  const palacesByBranch: WebPalaceViewModel[] = Array.from({ length: 12 }, (_, bIdx) => {
    const offset = (bIdx - menhBranch + 12) % 12;
    const palaceName = PALACE_NAMES[offset]!;
    const isVcd = bIdx === 4; // Thìn palace Vô Chính Diệu
    return {
      branchIndex: bIdx,
      branchVi: BRANCHES_VI[bIdx]!,
      stemIndex: (bIdx + 2) % 10,
      stemVi: STEMS_VI[(bIdx + 2) % 10]!,
      palaceName,
      isMenh: bIdx === menhBranch,
      isThan: bIdx === thanBranch,
      tuanTrung: bIdx === 4 || bIdx === 5,
      trietLo: bIdx === 8 || bIdx === 9,
      daiHanStartAge: 5 + offset * 10,
      daiHanEndAge: 14 + offset * 10,
      trangSinhLabel: bIdx % 2 === 0 ? 'Tràng Sinh' : 'Đế Vượng',
      thaiTueLabel: bIdx === 8 ? 'Thái Tuế' : 'Long Đức',
      majorStars: isVcd
        ? []
        : [
            {
              name: bIdx === menhBranch ? 'Tử Vi' : bIdx === 8 ? 'Thái Dương' : 'Thiên Cơ',
              isMajor: true,
              elementVi: bIdx === 8 ? 'Hỏa' : 'Thổ',
              brightness: 'Miếu',
              sihuaTransform: bIdx === menhBranch ? 'Hóa Khoa' : null,
            },
          ],
      minorStars: [
        {
          name: bIdx === menhBranch ? 'Tả Phụ' : 'Văn Xương',
          isMajor: false,
          elementVi: bIdx === menhBranch ? 'Thổ' : 'Kim',
          brightness: 'Đắc',
          sihuaTransform: bIdx === 6 ? 'Hóa Kỵ' : null,
        },
        {
          name: 'Kình Dương',
          isMajor: false,
          elementVi: 'Kim',
          brightness: 'Hãm',
          sihuaTransform: null,
        },
      ],
      voChinhDieu: isVcd,
      borrowedMajorStars: isVcd
        ? [
            {
              name: 'Thái Dương',
              isMajor: true,
              elementVi: 'Hỏa',
              brightness: 'Vượng',
              sihuaTransform: null,
            },
          ]
        : [],
      tamKhongTypes: isVcd ? ['Tuần'] : [],
      tuLinhPresent: bIdx === menhBranch ? ['Long Trì', 'Phượng Các'] : [],
      luuDongTinh: bIdx === 6 ? ['L.Thái Tuế'] : [],
    };
  });

  return {
    silo,
    siloLabelVi: silo === 'nam-phai' ? 'Nam Phái Việt Nam' : 'Đẩu Số Toàn Thư',
    cucNumber: 5,
    cucNameVi: 'Thổ Ngũ Cục',
    napAmVi: 'Đại Trạch Thổ',
    menhBranch,
    thanBranch,
    menhChu: 'Lộc Tồn',
    thanChu: 'Hỏa Tinh',
    tuanBranches: [4, 5],
    trietBranches: [8, 9],
    palacesByBranch,
    thaiTueTamHopTuLinh: {
      menhHasThaiTue: false,
      menhTriadTuLinh: ['Long Trì', 'Phượng Các'],
      hasFullTuLinhTriad: false,
    },
    luuNienSihua: [
      { transform: 'Hóa Lộc', starName: 'Liêm Trinh', branchIndex: 6, palaceName: 'Quan Lộc' },
      { transform: 'Hóa Quyền', starName: 'Phá Quân', branchIndex: 8, palaceName: 'Thiên Di' },
      { transform: 'Hóa Khoa', starName: 'Vũ Khúc', branchIndex: 10, palaceName: 'Tài Bạch' },
      { transform: 'Hóa Kỵ', starName: 'Thái Dương', branchIndex: 8, palaceName: 'Thiên Di' },
    ],
    nguyetHan: Array.from({ length: 12 }, (_, idx) => ({
      lunarMonth: idx + 1,
      branchIndex: (2 + idx) % 12,
      branchVi: BRANCHES_VI[(2 + idx) % 12]!,
      palaceName: PALACE_NAMES[idx]!,
    })),
    luuNienSummary: {
      targetYear: 2026,
      yearCanChiVi: 'Bính Ngọ',
      nominalAge: 59,
      luuNienPalaceBranch: 6,
      tieuHanPalaceBranch: 4,
      activeDaiHanPalaceBranch: 8,
    },
  };
}

function buildMockBazi(): WebBaziViewModel {
  return {
    dayMasterStemVi: 'Bính',
    dayMasterElement: 'Hỏa',
    dayMasterScoreBps: 5420,
    strengthClass: 'THAN_VUONG',
    strengthLabelVi: 'Thân Vượng',
    pillars: [
      {
        roleVi: 'Năm',
        stemVi: 'Mậu',
        branchVi: 'Thân',
        stemElement: 'Thổ',
        branchElement: 'Kim',
        tenGodStemVi: 'Thực Thần',
        napAmVi: 'Đại Trạch Thổ',
        trangSinhVi: 'Bệnh',
        tuanKhongVi: 'Dần·Mão',
        hiddenStems: [{ stemVi: 'Canh', elementVi: 'Kim', tenGodVi: 'Thiên Tài', weightPct: 60 }],
      },
      {
        roleVi: 'Tháng',
        stemVi: 'Đinh',
        branchVi: 'Tỵ',
        stemElement: 'Hỏa',
        branchElement: 'Hỏa',
        tenGodStemVi: 'Kiếp Tài',
        napAmVi: 'Sa Trung Thổ',
        trangSinhVi: 'Lâm Quan',
        tuanKhongVi: 'Tý·Sửu',
        hiddenStems: [{ stemVi: 'Bính', elementVi: 'Hỏa', tenGodVi: 'Tỷ Kiên', weightPct: 60 }],
      },
      {
        roleVi: 'Ngày',
        stemVi: 'Bính',
        branchVi: 'Thìn',
        stemElement: 'Hỏa',
        branchElement: 'Thổ',
        tenGodStemVi: 'Nhật Chủ',
        napAmVi: 'Sa Trung Thổ',
        trangSinhVi: 'Quan Đới',
        tuanKhongVi: 'Tý·Sửu',
        hiddenStems: [{ stemVi: 'Mậu', elementVi: 'Thổ', tenGodVi: 'Thực Thần', weightPct: 60 }],
      },
      {
        roleVi: 'Giờ',
        stemVi: 'Mậu',
        branchVi: 'Tý',
        stemElement: 'Thổ',
        branchElement: 'Thủy',
        tenGodStemVi: 'Thực Thần',
        napAmVi: 'Tích Lịch Hỏa',
        trangSinhVi: 'Thai',
        tuanKhongVi: 'Ngọ·Mùi',
        hiddenStems: [{ stemVi: 'Quý', elementVi: 'Thủy', tenGodVi: 'Chính Quan', weightPct: 100 }],
      },
    ],
    dieuHauSummaryVi: 'Mùa Hạ hỏa vượng, ưu tiên Thủy điều hậu giữ khí thanh nhuận.',
    dieuHauGodsVi: ['Nhâm', 'Quý'],
    climateAuditNoteVi: 'Cân bằng nghỉ ngơi điều độ vào buổi trưa nắng.',
    daiVanStartAge: 4,
    daiVanStartDetail: {
      years: 3,
      months: 2,
      days: 10,
      hours: 6,
      startSolarIso: '1971-07-25',
      startSolarYear: 1971,
      nominalStartAge: 4,
    },
    phuUcDungThan: {
      method: 'PHU_UC',
      dungThanElementVi: 'Thủy',
      hyThanElementVi: 'Kim',
      kyThanElementsVi: ['Hỏa', 'Mộc'],
      thieuHanhElementsVi: ['Thủy'],
      summaryVi: 'Thân Vượng ưu tiên Thủy tiết tú chế hỏa, Kim sinh Thủy hỗ trợ.',
    },
    taiYuan: { stemIndex: 4, branchIndex: 8, stemVi: 'Mậu', branchVi: 'Thân', labelVi: 'Mậu Thân' },
    mingGong: { stemIndex: 2, branchIndex: 2, stemVi: 'Bính', branchVi: 'Dần', labelVi: 'Bính Dần' },
    thanSat: [
      {
        nameVi: 'Văn Xương',
        pillarPositions: ['year'],
        branchesVi: ['Thân'],
        category: 'cat',
        meaningVi: 'Chủ sáng dạ, văn chương và năng lực học thuật.',
      },
      {
        nameVi: 'Khôi Cương',
        pillarPositions: ['day'],
        branchesVi: ['Thìn'],
        category: 'trung',
        meaningVi: 'Chủ bản lĩnh quyết đoán, khí chất cương nghị.',
      },
    ],
    daiVanList: [
      { startAge: 4, endAge: 13, startYear: 1971, endYear: 1980, labelVi: 'Mậu Ngọ', tenGodVi: 'Thực Thần', napAmVi: 'Thiên Thượng Hỏa', tuanKhongVi: 'Tý·Sửu' },
      { startAge: 14, endAge: 23, startYear: 1981, endYear: 1990, labelVi: 'Kỷ Mùi', tenGodVi: 'Thương Quan', napAmVi: 'Thiên Thượng Hỏa', tuanKhongVi: 'Tý·Sửu' },
    ],
  };
}

const FIVE_PALACE_NAMES = new Set(['Phụ Mẫu', 'Huynh Đệ', 'Tử Tức', 'Nô Bộc', 'Giao Hữu', 'Thiên Di']);

export function createMockReadingDocument(
  sheet: WebZiweiSheetViewModel,
  bazi: WebBaziViewModel,
  isInvariant = false,
): ReadingDocumentV2 {
  const targetYear = sheet.luuNienSummary?.targetYear ?? 2026;
  const tanBienBirthContext = {
    seasonVi: 'Sinh mùa Hạ (tháng 4 Âm lịch)',
    napAmVi: sheet.napAmVi,
    items: [
      {
        section: 'II.16.1',
        labelVi: 'Mùa sinh (Hạ)',
        detailVi: 'Sinh mùa Hạ khí Hỏa vượng, hợp cách giữ nhịp sinh hoạt điều hòa và tránh nóng vội.',
        sourceVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 16.1.',
      },
      {
        section: 'II.22',
        labelVi: `Bản Mệnh ${sheet.napAmVi}`,
        detailVi: `Bản Mệnh ${sheet.napAmVi} ưu tiên nền tảng chắc chắn và tích lũy bền bỉ theo từng bước.`,
        sourceVi: 'Tử Vi Đẩu Số Tân Biên, phần II mục 22.',
      },
    ],
  };

  if (isInvariant) {
    return {
      schemaVersion: READING_DOCUMENT_SCHEMA_VERSION,
      ruleVersion: 'v2.0.0-mock',
      mode: 'date_only',
      silo: sheet.silo,
      targetYear,
      hero: {
        headlineVi: 'Đọc theo ngày sinh (chưa rõ giờ sinh)',
        subtitleVi: 'Chỉ trình bày 3 trụ Năm – Tháng – Ngày và bối cảnh ngày sinh; chưa suy diễn 12 cung Tử Vi.',
        keyTakeawaysVi: [
          `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement}) cùng 3 trụ Năm – Tháng – Ngày đã xác định.`,
          'Cần xác nhận hoặc đối chiếu giờ sinh trước khi mở toàn bàn 12 cung.',
        ],
        chartBasisMetaVi: `3 trụ ngày sinh · ${sheet.napAmVi}`,
      },
      chapters: [],
      dateReading: {
        headlineVi: 'Bạn có thể đọc gì từ ngày sinh?',
        explanationVi:
          'Khi chưa rõ giờ sinh, hệ thống chỉ đọc từ 3 trụ Năm – Tháng – Ngày đã biết và không tự chốt giờ sinh hay suy diễn 12 cung Tử Vi.',
        pillars: bazi.pillars.slice(0, 3).map((p) => ({
          roleVi: p.roleVi,
          stemVi: p.stemVi,
          branchVi: p.branchVi,
          labelVi: `${p.stemVi} ${p.branchVi}`,
          napAmVi: p.napAmVi,
        })),
        dayMasterVi: `${bazi.dayMasterStemVi} (${bazi.dayMasterElement})`,
        dayOnlyBaziNotesVi: [
          `Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement}) sinh tháng ${bazi.pillars[1]?.branchVi ?? 'Tỵ'}, lực Hỏa vượng cần tiết chế và giữ nhịp cân bằng.`,
          'Ba trụ Năm – Tháng – Ngày cho thấy nền tảng thực tế rõ ràng; độ vượng nhược đầy đủ và đại vận cần bổ sung trụ Giờ.',
        ],
        dieuHauNoteVi: bazi.dieuHauSummaryVi,
        tanBienBirthContext,
        hourRectificationHintVi:
          'Gần ranh giới tiết khí hoặc khung 23:00–23:59, mốc trụ có thể thay đổi. Bạn có thể mở mục Kiểm tra giờ sinh để đối chiếu.',
      },
      palaceDetailsByBranch: {},
      tanBienBirthContext,
      methodologyFooterVi:
        'Bài đọc đối chiếu quy tắc cổ điển Tử Vi Đẩu Số Tân Biên (Nam Phái) và Bát Tự Tử Bình Chân Thuyên theo đúng dữ kiện ngày sinh đã nhập; mang tính tham khảo học thuật và tự chiêm nghiệm.',
    };
  }

  const palaceDetailsByBranch: Record<number, PalaceReadingDetailV2> = {};
  for (const p of sheet.palacesByBranch) {
    const isFive = FIVE_PALACE_NAMES.has(p.palaceName);
    const starsLabel = (p.majorStars.length > 0 ? p.majorStars : p.borrowedMajorStars)
      .map((s) => `${s.name}${s.brightness ? ` (${s.brightness})` : ''}`)
      .join(', ');
    palaceDetailsByBranch[p.branchIndex] = {
      branchIndex: p.branchIndex,
      branchVi: p.branchVi,
      palaceName: p.palaceName,
      isFivePalaceSource: isFive,
      supported: sheet.silo === 'nam-phai',
      summaryVi: p.voChinhDieu
        ? `Cung ${p.palaceName} tại ${p.branchVi} Vô Chính Diệu, mượn chính tinh đối cung (${starsLabel || 'chưa có chính tinh'}).`
        : `Cung ${p.palaceName} tại ${p.branchVi} có ${starsLabel || 'phụ tinh'} tọa thủ${p.tuanTrung ? ', gặp Tuần Trung' : ''}${p.trietLo ? ', gặp Triệt Lộ' : ''}.`,
      notes:
        sheet.silo === 'nam-phai'
          ? [
              {
                id: `mock-${p.branchIndex}-1`,
                palace: p.palaceName,
                section: isFive ? 'II.10.1' : 'II.3.1',
                term: p.majorStars[0]?.name ?? p.borrowedMajorStars[0]?.name ?? p.palaceName,
                placementVi: `${p.palaceName} tại ${p.branchVi}`,
                meaningVi: `Dữ kiện tại cung ${p.palaceName} (${p.branchVi}) cho thấy xu hướng ổn định khi giữ nhịp chủ động và minh bạch trong phối hợp.`,
                practicalCueVi: `Ưu tiên rà soát các yếu tố liên quan trực tiếp đến cung ${p.palaceName} trước khi quyết định lớn.`,
                flipConditionVi: 'Lời luận đổi chiều khi gặp Tuần/Triệt, sát tinh nặng hoặc chuyển sang đại hạn có Hóa Kỵ xung chiếu.',
                sourceVi: 'Tử Vi Đẩu Số Tân Biên (Nam Phái · 1956).',
                direction: 'steady',
              },
            ]
          : [],
      abstentionVi:
        sheet.silo === 'nam-phai'
          ? null
          : 'Hệ phái hiện tại không trộn quy tắc Tử Vi Đẩu Số Tân Biên (Nam Phái).',
      vcdNoticeVi: p.voChinhDieu
        ? `Cung ${p.palaceName} Vô Chính Diệu nên tham khảo chính tinh đối cung và các sao hội hợp.`
        : null,
      culturalScopeNoteVi:
        p.palaceName === 'Tật Ách'
          ? 'Ghi chú phạm vi văn hóa: Phần Tật Ách chỉ phản ánh thói quen sinh hoạt theo cổ thư, không dùng để chẩn đoán hay thay thế tư vấn y khoa.'
          : undefined,
    };
  }

  return {
    schemaVersion: READING_DOCUMENT_SCHEMA_VERSION,
    ruleVersion: 'v2.0.0-mock',
    mode: 'full_6_chapters',
    silo: sheet.silo,
    siloBoundaryNoteVi:
      sheet.silo !== 'nam-phai'
        ? `Đang xem hệ phái ${sheet.siloLabelVi}. Bài luận 6 chương sâu đối chiếu theo Nam Phái và không trộn quy tắc chéo sang hệ phái khác.`
        : undefined,
    targetYear,
    hero: {
      headlineVi: 'Trục Mệnh Tử Vi (Miếu · Hóa Khoa) tại Dần — chủ động điều phối, Thân cư Thiên Di mở rộng bên ngoài',
      subtitleVi:
        'Lá số Thổ Ngũ Cục đặt trọng tâm vào khả năng tổ chức có chuẩn mực, kết hợp nhịp dịch chuyển ở cung Thân cư Thiên Di có Triệt Lộ cần thận trọng khi mở hướng mới.',
      keyTakeawaysVi: [
        'Bản thân vững trục tự chủ nhờ Tử Vi Miếu Hóa Khoa tại Mệnh gặp Tả Phụ, tạo uy tín và khả năng điều phối.',
        'Công việc và tài chính thuận theo hướng chuyên môn sâu kết hợp quản trị kỷ luật, cần dự phòng trước áp lực Kình Dương.',
        'Đối chiếu Bát Tự Nhật Chủ Bính Hỏa (Thân Vượng) ưu tiên Thủy điều hậu, giúp tiết chế nóng vội trong cả công việc lẫn tình cảm.',
      ],
      chartBasisMetaVi: `Mệnh tại Dần (Tử Vi Miếu · Hóa Khoa) · Thân cư Thiên Di tại Thân (Triệt) · ${sheet.cucNameVi} · ${sheet.napAmVi}`,
      menhSummaryVi: 'Tử Vi (Miếu · Hóa Khoa), Tả Phụ tại Dần',
      thanSummaryVi: 'Thân cư Thiên Di tại Thân (Thái Dương Miếu · Triệt)',
      menhCucRelationVi: sheet.cucNameVi,
      seasonMetaVi: 'Mùa Hạ',
    },
    chapters: [
      {
        id: 'ban-than',
        titleVi: 'Bản thân & Khí chất',
        topic: 'ban-than',
        hasTuViRules: true,
        hasBaziCrossCheck: true,
        leadParagraphVi:
          'Cung Mệnh tại Dần có Tử Vi Miếu địa kèm Hóa Khoa và Tả Phụ tọa thủ, tạo nên phong thái chững chạc, thích tự cầm trịch và có khả năng giữ chuẩn mực khi xử lý việc phức tạp. Tuy vậy, Kình Dương đồng cung cùng cung Thân cư Thiên Di gặp Triệt Lộ cho thấy bạn dễ căng sức khi muốn chốt nhanh hoặc mở rộng quá sớm ra môi trường mới.',
        practicalImplicationVi:
          'Giữ lợi thế điều phối bằng cách chuẩn bị rõ tiêu chí trước khi quyết định, đồng thời tạo khoảng lặng lắng nghe phản hồi để giảm ma sát trực diện.',
        baziBlock: {
          verdict: 'cung_huong',
          verdictLabelVi: 'Cùng hướng',
          tuviDirection: 'steady',
          baziDirection: 'steady',
          summaryVi: 'Nhật Chủ Bính Hỏa Thân Vượng có Thực Thần tiết tú, hỗ trợ năng lực diễn đạt và tự chủ.',
          comparisonSummaryVi: 'Cả Tử Vi và Bát Tự đều ghi nhận thế chủ động mạnh nhưng cần tiết chế nhịp độ.',
          practicalShiftVi: 'Ưu tiên kỷ luật tiến độ đều đặn thay vì dồn sức ngắn hạn.',
          baziSourceId: 'ZBZQ-SELF-01',
          baziSourceVi: 'Tử Bình Chân Thuyên — Luận Nhật Chủ & Thực Thần.',
          flipConditionVi: 'Đổi hướng khi đại vận gặp thêm Hỏa/Mộc vượng làm mất cân bằng điều hậu.',
          dieuHauNoteVi: bazi.dieuHauSummaryVi,
          dieuHauSourceVi: 'Cùng Thông Bảo Giám — Bính Hỏa tháng Tỵ.',
        },
        provenance: {
          ruleCount: 1,
          rules: [
            {
              ruleId: 'mock-self-1',
              section: 'II.1.1',
              sourceId: 'TB-II.1.1',
              sourceLabelVi: 'Tân Biên II.1.1',
              palace: 'Mệnh',
              term: 'Tử Vi Hóa Khoa',
              placementVi: 'Mệnh tại Dần: Tử Vi (Miếu · Hóa Khoa) đồng cung Tả Phụ',
              meaningVi: 'Chủ về phong thái tự trọng, có khả năng điều phối và giữ uy tín chuyên môn.',
              practicalCueVi: 'Duy trì nguyên tắc minh bạch khi làm việc nhóm.',
              flipConditionVi: 'Giảm thuận lợi nếu gặp thêm sát tinh nặng hoặc Hóa Kỵ xung phá.',
              direction: 'steady',
            },
          ],
          baziBasis: {
            sourceId: 'ZBZQ-SELF-01',
            sourceVi: 'Tử Bình Chân Thuyên — Luận Nhật Chủ Bính Hỏa.',
            summaryVi: 'Thân Vượng dùng Thực Thần và Thủy điều hậu để giữ cân bằng.',
            flipConditionVi: 'Nếu trụ Giờ khác khiến Nhật Chủ suy nhược thì Dụng Thần đổi chiều.',
            dieuHauSourceVi: 'Cùng Thông Bảo Giám — Bính Hỏa tháng Tỵ.',
          },
          supportingExcerpts: [],
        },
        wordCount: 165,
      },
      {
        id: 'nghe',
        titleVi: 'Công việc & Đường nghề',
        topic: 'nghe-nghiep',
        hasTuViRules: true,
        hasBaziCrossCheck: true,
        leadParagraphVi:
          'Cung Quan Lộc tại Ngọ có Thiên Cơ Miếu địa đồng cung Văn Xương, thiên về công việc phân tích, lập kế hoạch và tối ưu hệ thống. Điểm cần tính trước là Văn Xương gặp Hóa Kỵ cùng Kình Dương đồng cung, dễ tạo áp lực tiến độ hoặc tranh luận về tiểu tiết nếu quy trình chưa rõ ràng.',
        practicalImplicationVi:
          'Phát huy sở trường hoạch định bằng văn bản rõ ràng và phân chia mốc nghiệm thu sớm để tránh vướng mắc vào phút chót.',
        baziBlock: {
          verdict: 'khac_huong',
          verdictLabelVi: 'Khác hướng',
          tuviDirection: 'steady',
          baziDirection: 'friction',
          summaryVi: 'Tháng Tỵ có Kiếp Tài vượng, cạnh tranh ngang hàng khá rõ trong môi trường làm việc.',
          comparisonSummaryVi: 'Tử Vi cho thấy năng lực chuyên môn sáng nhưng Bát Tự nhắc sức ép cạnh tranh.',
          practicalShiftVi: 'Chủ động ghi nhận phạm vi trách nhiệm và kết quả đo lường được.',
          baziSourceId: 'ZBZQ-CAREER-01',
          baziSourceVi: 'Tử Bình Chân Thuyên — Luận Quan Sát & Kiếp Tài.',
          flipConditionVi: 'Thuận lợi hơn khi đại vận hoặc lưu niên bổ sung Chính Quan hành Thủy.',
        },
        provenance: {
          ruleCount: 1,
          rules: [
            {
              ruleId: 'mock-career-1',
              section: 'II.8.4',
              sourceId: 'TB-II.8.4',
              sourceLabelVi: 'Tân Biên II.8.4',
              palace: 'Quan Lộc',
              term: 'Thiên Cơ',
              placementVi: 'Quan Lộc tại Ngọ: Thiên Cơ (Miếu) gặp Văn Xương (Hóa Kỵ)',
              meaningVi: 'Hợp công việc chuyên môn, hoạch định nhưng cần quản trị rủi ro giao tiếp do Hóa Kỵ.',
              practicalCueVi: 'Chốt rõ yêu cầu bằng văn bản trước khi triển khai.',
              flipConditionVi: 'Bớt ma sát khi không có Hóa Kỵ hoặc Kình Dương đồng cung.',
              direction: 'steady',
            },
          ],
          baziBasis: {
            sourceId: 'ZBZQ-CAREER-01',
            sourceVi: 'Tử Bình Chân Thuyên — Luận Quan Lộc Bát Tự.',
            summaryVi: 'Tỷ Kiếp vượng cần Quan Sát thanh thuần để dẫn dòng sự nghiệp.',
            flipConditionVi: 'Đổi đánh giá nếu trụ Giờ không có Quý Thủy tàng chi.',
          },
          supportingExcerpts: [],
        },
        wordCount: 162,
      },
      {
        id: 'tai-dien',
        titleVi: 'Tài chính & Nhà cửa',
        topic: 'tai-dien',
        hasTuViRules: true,
        hasBaziCrossCheck: true,
        leadParagraphVi:
          'Trục Tài Bạch tại Tuất có Thiên Cơ Miếu địa hỗ trợ cách tạo thu nhập qua tri thức và kỹ năng xoay xở, trong khi Điền Trạch tại Thìn Vô Chính Diệu gặp Tuần Trung nên nền tảng tài sản cố định thường hình thành theo từng giai đoạn thay vì ổn định ngay từ đầu.',
        practicalImplicationVi:
          'Tách rõ quỹ vận hành và quỹ tích lũy dài hạn, tránh dồn toàn bộ vốn vào một quyết định bất động sản chưa đủ biên độ an toàn.',
        baziBlock: {
          verdict: 'cung_huong',
          verdictLabelVi: 'Cùng hướng',
          tuviDirection: 'steady',
          baziDirection: 'steady',
          summaryVi: 'Thực Thần sinh Tài ở trụ Năm cho thấy dòng tiền bền khi đi từ chuyên môn thực tế.',
          practicalShiftVi: 'Ưu tiên tích sản định kỳ và kiểm soát khoản chi bốc đồng.',
          baziSourceId: 'ZBZQ-WEALTH-01',
          baziSourceVi: 'Tử Bình Chân Thuyên — Luận Thực Thần Sinh Tài.',
          flipConditionVi: 'Áp lực chi tiêu tăng khi gặp lưu niên Tỷ Kiếp vượng đoạt Tài.',
        },
        provenance: {
          ruleCount: 1,
          rules: [
            {
              ruleId: 'mock-wealth-1',
              section: 'II.12.2',
              sourceId: 'TB-II.12.2',
              sourceLabelVi: 'Tân Biên II.12.2',
              palace: 'Tài Bạch',
              term: 'Thiên Cơ',
              placementVi: 'Tài Bạch tại Tuất: Thiên Cơ (Miếu)',
              meaningVi: 'Thu nhập gắn với tư duy hoạch định và khả năng thích ứng linh hoạt.',
              practicalCueVi: 'Duy trì kế hoạch dòng tiền định kỳ.',
              flipConditionVi: 'Chuyển sang biến động nếu gặp Địa Không hoặc Đại Hao.',
              direction: 'steady',
            },
          ],
          baziBasis: {
            sourceId: 'ZBZQ-WEALTH-01',
            sourceVi: 'Tử Bình Chân Thuyên — Luận Tài Tinh.',
            summaryVi: 'Thực Thần dẫn khí sang Thiên Tài giúp tạo nguồn thu ổn định.',
            flipConditionVi: 'Đổi chiều nếu gặp Kiêu Ấn đoạt Thực.',
          },
          supportingExcerpts: [],
        },
        wordCount: 158,
      },
      {
        id: 'tinh-cam',
        titleVi: 'Tình cảm & Bạn đời',
        topic: 'phu-the',
        hasTuViRules: false,
        hasBaziCrossCheck: true,
        leadParagraphVi:
          'Cung Phu Thê tại Tý có Thiên Cơ Miếu địa cùng Văn Xương, thiên về nhu cầu đồng điệu trong đối thoại và tư duy, nhưng Kình Dương đồng cung nhắc cần hạ nhịp tranh luận khi cả hai đều muốn chốt ý ngay.',
        practicalImplicationVi:
          'Trao đổi thẳng thắn về kỳ vọng chung vào lúc bình tĩnh thay vì phản ứng ngay khi căng thẳng.',
        baziBlock: {
          verdict: 'thieu_can_cu',
          verdictLabelVi: 'Thiếu căn cứ đối chiếu hai hệ (Bát Tự độc lập)',
          tuviDirection: 'undetermined',
          baziDirection: 'steady',
          summaryVi:
            'Cung Phu Thê Bát Tự tại chi Ngày Thìn tàng Thực Thần ôn hòa, hỗ trợ sự nhẫn nại và chia sẻ thực tế trong đời sống chung.',
          practicalShiftVi:
            'Nuôi dưỡng thói quen chia sẻ việc nhà và kế hoạch dài hạn để giữ nhịp hòa khí bền vững.',
          baziSourceId: 'ZBZQ-REL-01',
          baziSourceVi: 'Tử Bình Chân Thuyên — Luận Cung Phu Thê (Chi Ngày).',
          flipConditionVi: 'Biến động hơn vào các năm Tuất xung Thìn kích hoạt chi Ngày.',
        },
        provenance: {
          ruleCount: 0,
          rules: [],
          baziBasis: {
            sourceId: 'ZBZQ-REL-01',
            sourceVi: 'Tử Bình Chân Thuyên — Luận Cung Phu Thê (Chi Ngày Thìn).',
            summaryVi: 'Chi Ngày Thìn bình hòa, không gặp hình xung trực tiếp trên nguyên cục.',
            flipConditionVi: 'Đổi hướng khi lưu niên hoặc đại vận xung phá chi Ngày.',
          },
          supportingExcerpts: [],
        },
        wordCount: 155,
      },
      {
        id: 'tat-ach',
        titleVi: 'Sức khỏe & Nhịp sinh hoạt',
        hasTuViRules: false,
        hasBaziCrossCheck: true,
        leadParagraphVi:
          'Cung Tật Ách tại Dậu gặp Triệt Lộ cùng Kình Dương, gợi ý lưu tâm đến nhịp nghỉ ngơi khi lịch làm việc kéo dài và tránh dồn áp lực tinh thần quá lâu.',
        practicalImplicationVi:
          'Duy trì giờ ngủ cố định, phân bổ thời gian vận động nhẹ và khám sức khỏe định kỳ theo khuyến nghị chuyên môn.',
        culturalScopeNoteVi:
          'Ghi chú phạm vi văn hóa: Mục Tật Ách chỉ ghi nhận hình tượng sinh hoạt theo cổ thư để tự chăm sóc điều độ, tuyệt đối không dùng để chẩn đoán bệnh hay thay thế bác sĩ.',
        baziBlock: {
          verdict: 'thieu_can_cu',
          verdictLabelVi: 'Thiếu căn cứ đối chiếu hai hệ (Bát Tự độc lập)',
          tuviDirection: 'undetermined',
          baziDirection: 'steady',
          summaryVi: 'Bính Hỏa sinh tháng Hạ cần bổ sung nhịp nghỉ mát mẻ và điều độ theo nguyên lý Điều Hậu.',
          practicalShiftVi: 'Tránh thức khuya kéo dài và giữ thói quen uống đủ nước.',
          baziSourceId: 'CTBG-HEALTH-01',
          baziSourceVi: 'Cùng Thông Bảo Giám — Điều Hậu Bính Hỏa mùa Hạ.',
          flipConditionVi: 'Cần chú ý hơn vào các giai đoạn Hỏa khí vượng giữa năm.',
          dieuHauNoteVi: bazi.dieuHauSummaryVi,
          dieuHauSourceVi: 'Cùng Thông Bảo Giám — Bính Hỏa tháng Tỵ.',
        },
        provenance: {
          ruleCount: 0,
          rules: [],
          baziBasis: {
            sourceId: 'CTBG-HEALTH-01',
            sourceVi: 'Cùng Thông Bảo Giám — Điều Hậu Bính Hỏa mùa Hạ.',
            summaryVi: 'Hỏa vượng cần Thủy điều hòa nhịp sinh hoạt.',
            flipConditionVi: 'Thay đổi theo chu kỳ tiết khí từng mùa trong năm.',
            dieuHauSourceVi: 'Cùng Thông Bảo Giám — Bính Hỏa tháng Tỵ.',
          },
          supportingExcerpts: [],
        },
        wordCount: 152,
      },
      {
        id: 'theo-nam',
        titleVi: `Vận trình năm ${targetYear}`,
        topic: 'theo-nam',
        hasTuViRules: true,
        hasBaziCrossCheck: true,
        leadParagraphVi: `Năm ${targetYear} (Bính Ngọ), Lưu Niên nhập cung Quan Lộc tại Ngọ kèm Lưu Thái Tuế và Lưu Niên Hóa Lộc vào Liêm Trinh, mở ra nhịp tập trung rõ nét vào công việc và vị thế. Đồng thời, Hóa Kỵ Lưu Niên chiếu trục Thiên Di nhắc cần kiểm tra kỹ cam kết đối ngoại trước khi mở rộng nhanh.`,
        practicalImplicationVi:
          'Tập trung hoàn thiện các đầu việc cốt lõi trong nửa đầu năm và rà soát kỹ điều khoản hợp tác bên ngoài.',
        baziBlock: {
          verdict: 'cung_huong',
          verdictLabelVi: 'Cùng hướng',
          tuviDirection: 'steady',
          baziDirection: 'steady',
          summaryVi: `Lưu niên ${targetYear} Bính Ngọ tăng nhiệt độ hành động, đòi hỏi giữ kỷ luật để chuyển động lực thành kết quả thực tế.`,
          practicalShiftVi: 'Ưu tiên hoàn tất mục tiêu trọng tâm trước khi nhận thêm dự án mới.',
          baziSourceId: 'ZBZQ-ANNUAL-01',
          baziSourceVi: 'Tử Bình Chân Thuyên — Luận Lưu Niên.',
          flipConditionVi: 'Thay đổi khi chuyển sang năm mới hoặc đại vận kế tiếp.',
        },
        provenance: {
          ruleCount: 1,
          rules: [
            {
              ruleId: 'mock-annual-1',
              section: 'III.1.1',
              sourceId: 'TB-III.1.1',
              sourceLabelVi: 'Tân Biên III.1.1',
              palace: 'Quan Lộc',
              term: 'Lưu Niên Quan Lộc',
              placementVi: `Lưu Niên ${targetYear} tại Ngọ (cung Quan Lộc)`,
              meaningVi: 'Trọng tâm trong năm hướng về công việc, dự án và cách sắp xếp trách nhiệm.',
              practicalCueVi: 'Đặt cột mốc kiểm tra theo từng quý.',
              flipConditionVi: 'Đổi trọng tâm khi thay đổi năm xem hạn.',
              direction: 'steady',
            },
          ],
          baziBasis: {
            sourceId: 'ZBZQ-ANNUAL-01',
            sourceVi: 'Tử Bình Chân Thuyên — Luận Lưu Niên Bính Ngọ.',
            summaryVi: 'Hỏa vượng năm Bính Ngọ kích thích hành động nhưng cần giữ nhịp điều độ.',
            flipConditionVi: 'Đổi chiều khi sang năm hành Thủy/Kim.',
          },
          supportingExcerpts: [],
        },
        wordCount: 154,
      },
    ],
    palaceDetailsByBranch,
    tanBienBirthContext,
    methodologyFooterVi:
      'Bài đọc đối chiếu quy tắc cổ điển Tử Vi Đẩu Số Tân Biên (Nam Phái · 1956) và Bát Tự Tử Bình Chân Thuyên / Cùng Thông Bảo Giám theo đúng dữ kiện lá số; mang tính tham khảo học thuật và tự chiêm nghiệm, không thay thế quyết định cá nhân hay tư vấn y khoa – pháp lý.',
  };
}

function buildMockLiuyao(): WebLiuyaoViewModel {
  return {
    primaryNameVi: 'Địa Thiên Thái',
    primaryHouseVi: 'Khôn (Thổ)',
    transformedNameVi: 'Lôi Thiên Đại Tráng',
    tuanKhongVi: 'Tuất · Hợi',
    nguyetPhaBranchVi: 'Hợi',
    nhatThanBranchVi: 'Thìn',
    movingLines: [4],
    inquiryTimeLabelVi: '25/11/2026 · 10:15 (Giờ Tỵ)',
    castMethod: 'mai-hoa',
    linesBottomToTop: [1, 2, 3, 4, 5, 6].map((ln) => ({
      lineNumber: ln,
      rawVal: ln === 4 ? 6 : 7,
      isYang: ln <= 3,
      isMoving: ln === 4,
      isThe: ln === 3,
      isUng: ln === 6,
      branchVi: BRANCHES_VI[ln]!,
      stemVi: STEMS_VI[ln % 10]!,
      elementVi: ln % 2 === 0 ? 'Thổ' : 'Kim',
      relativeVi: ln === 3 ? 'Huynh Đệ' : 'Tài',
      sixBeastVi: 'Thanh Long',
      transformedRelativeVi: ln === 4 ? 'Quan Quỷ' : undefined,
      transformedBranchVi: ln === 4 ? 'Ngọ' : undefined,
      phucThanVi: null,
    })),
  };
}

export function createMockTemporal(preset: 'saigon-1968' | 'hanoi-hcmc-1996' = 'saigon-1968'): WebTemporalViewModel {
  const isSaigon = preset === 'saigon-1968';
  return {
    schemaVersion: '1.0.0',
    inputEcho: {
      isoWallClock: isSaigon ? '1968-05-15T01:15:00' : '1996-10-12T09:30:00',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    },
    location: {
      matchedBy: isSaigon ? 'historical_alias' : 'district',
      query: isSaigon ? 'Sài Gòn' : 'Quận Hoàn Kiếm, Hà Nội',
      canonicalName: isSaigon ? 'Sài Gòn' : 'Quận Hoàn Kiếm, Hà Nội',
      province63Code: isSaigon ? '79' : '01',
      province63Name: isSaigon ? 'TP. Hồ Chí Minh' : 'Hà Nội',
      post2025Id: isSaigon ? 'tp-hcm' : 'ha-noi',
      post2025Name: isSaigon ? 'TP. Hồ Chí Minh' : 'Hà Nội',
      districtCode: null,
      districtName: null,
      latMicroDeg: isSaigon ? 10_776_889 : 21_028_511,
      lonMicroDeg: isSaigon ? 106_700_806 : 105_852_112,
      lat: isSaigon ? 10.776889 : 21.028511,
      lon: isSaigon ? 106.700806 : 105.852112,
      tzZone: isSaigon ? 'VN_SOUTH_RVN' : 'VN_NORTH_DRV',
      koppenZone: 'Aw',
      wideLongitudeWarning: false,
      lonSpanDeg: 0.2,
    },
    timezone: {
      source: 'VN_REGIME',
      zoneId: isSaigon ? 'VN_SOUTH_RVN' : 'VN_NORTH_DRV',
      regimeId: isSaigon ? 'RVN_UTC8_1960_1975' : 'SRV_UTC7_1975_PLUS',
      utcOffsetSeconds: isSaigon ? 28_800 : 25_200,
      utcOffsetLabel: isSaigon ? 'UTC+8' : 'UTC+7',
      isContestedZone: false,
      candidateOffsetsSeconds: [isSaigon ? 28_800 : 25_200],
      decision121CpLunar: !isSaigon,
      isDstGapOrFold: false,
      historicalNote: isSaigon
        ? 'Miền Nam Việt Nam (1960–1975) sử dụng múi giờ UTC+8.'
        : 'Việt Nam thống nhất sử dụng múi giờ chuẩn UTC+7.',
    },
    trueSolarTime: {
      instantUnixMs: isSaigon ? -51_432_300_000 : 845_087_400_000,
      localEpochDay: isSaigon ? -595 : 9781,
      trueSolarEpochDay: isSaigon ? -595 : 9781,
      dayOffset: 0,
      year: isSaigon ? 1968 : 1996,
      month: isSaigon ? 5 : 10,
      day: isSaigon ? 15 : 12,
      hour: isSaigon ? 0 : 9,
      minute: isSaigon ? 25 : 32,
      second: 0,
      formattedTime: isSaigon ? '00:25' : '09:32',
      lonMicroDeg: isSaigon ? 106_700_806 : 105_852_112,
      longitudeCorrectionMs: isSaigon ? -3_196_000 : 120_000,
      eotCentiseconds: 22_000,
      eotMs: 220_000,
      totalCorrectionMs: isSaigon ? -2_976_000 : 340_000,
      shichenBranch: isSaigon ? 0 : 5,
      shichenBranchVi: isSaigon ? 'Tý' : 'Tỵ',
      isLateZi: false,
      secondsToShichenBoundary: 1500,
      secondsToMidnightBoundary: 1500,
    },
    solarTerm: {
      index: isSaigon ? 3 : 13,
      termIndex: isSaigon ? 3 : 13,
      termNameVi: isSaigon ? 'Lập Hạ' : 'Hàn Lộ',
      isMajorTerm: false,
      startMs: 0,
      nextMs: 0,
      nextTermIndex: 4,
      nextTermNameVi: 'Tiểu Mãn',
      secondsToPrevTerm: 800_000,
      secondsToNextTerm: 400_000,
      minSecondsToTermBoundary: 400_000,
    },
    lunarVn: {
      lunarYear: isSaigon ? 1968 : 1996,
      lunarMonth: isSaigon ? 4 : 9,
      lunarDay: isSaigon ? 19 : 1,
      isLeapMonth: false,
      calendarMode: 'VN_UTC7',
    },
    lunarCn: {
      lunarYear: isSaigon ? 1968 : 1996,
      lunarMonth: isSaigon ? 4 : 9,
      lunarDay: isSaigon ? 19 : 1,
      isLeapMonth: false,
      calendarMode: 'CN_UTC8',
    },
    lunarActive: {
      lunarYear: isSaigon ? 1968 : 1996,
      lunarMonth: isSaigon ? 4 : 9,
      lunarDay: isSaigon ? 19 : 1,
      isLeapMonth: false,
      calendarMode: isSaigon ? 'CN_UTC8' : 'VN_UTC7',
    },
    pillars: {
      lunarYearPillar: { stemIndex: 4, branchIndex: 8, stemVi: 'Mậu', branchVi: 'Thân', labelVi: 'Mậu Thân' },
      baziYearPillar: { stemIndex: 4, branchIndex: 8, stemVi: 'Mậu', branchVi: 'Thân', labelVi: 'Mậu Thân' },
      baziMonthPillar: { stemIndex: 3, branchIndex: 5, stemVi: 'Đinh', branchVi: 'Tỵ', labelVi: 'Đinh Tỵ' },
      dayPillar: { stemIndex: 2, branchIndex: 4, stemVi: 'Bính', branchVi: 'Thìn', labelVi: 'Bính Thìn' },
      hourPillar: { stemIndex: 4, branchIndex: 0, stemVi: 'Mậu', branchVi: 'Tý', labelVi: 'Mậu Tý' },
      lateZiPolicy: 'next-day',
    },
    uncertainty: {
      isShichenBoundaryAmbiguous: false,
      secondsToShichenBoundary: 1500,
      isSolarTermBoundaryAmbiguous: false,
      minSecondsToTermBoundary: 400_000,
      isContestedTimezone: false,
      isDstGapOrFold: false,
      wideLongitudeWarning: false,
      isBoundaryAmbiguous: false,
      candidateShichenBranches: [],
    },
    migration: {
      distanceMeters: isSaigon ? 225_000 : 1_140_000,
      forwardAzimuthMilliDeg: 180_000,
      forwardAzimuthDeg: 180,
      palaceBranch: 6,
      palaceBranchVi: 'Ngọ',
      isSignificantMigration: true,
      isSectorBoundaryAmbiguous: false,
      minSectorBoundaryMilliDeg: 15_000,
    },
  };
}

export function createMockBundle(
  preset: 'saigon-1968' | 'hanoi-hcmc-1996' = 'saigon-1968',
  options?: { invariantIntersection?: boolean },
): WebFullBundle {
  const temporal = createMockTemporal(preset);
  const namPhaiSheet = buildMockSheet('nam-phai');
  const toanThuSheet = buildMockSheet('toan-thu');
  const bazi = buildMockBazi();

  const enrichedChip: WebProvenanceChip = {
    nodeId: 'KBR-CT-001',
    domain: 'menh',
    badgeText: 'Nam Phái · Tử Vi tọa Mệnh · Tử Vi Đẩu Số Toàn Thư',
    silo: 'nam-phai',
    stratum: 1,
    polarity: 'CAT',
    claimVi: 'Tử Vi miếu vượng tọa Mệnh biểu trưng khí chất điềm đạm, tư duy hệ thống và năng lực cầm trịch tổ chức tự nhiên.',
    actionableAdviceVi: 'Phát huy vai trò điều phối chiến lược và lắng nghe phản biện.',
    classicalSource: 'Tử Vi Đẩu Số Toàn Thư · Luận Cung Mệnh',
    premisesSummaryVi: 'star_brightness_in(Tử Vi, Mệnh, [Miếu, Vượng, Đắc])',
    hanziOriginal: '紫微居子午科權祿照最為奇',
    hanViet: 'Tử Vi cư Tý Ngọ Khoa Quyền Lộc chiếu tối vi kỳ',
    literalMeaningVi: 'Tử Vi miếu vượng gặp Khoa Quyền Lộc hội chiếu là cách cục quý hiển.',
    rarityPct: 12.345,
    frequencyBps: 1235,
    classicalStatus: 'verified',
  };

  const isInv = Boolean(options?.invariantIntersection);
  const baseChip = (id: string, domain: string, claim: string): WebProvenanceChip => ({
    nodeId: id,
    domain,
    badgeText: `Nam Phái · ${domain}`,
    silo: 'nam-phai',
    stratum: 1,
    polarity: 'TRUNG',
    claimVi: claim,
    actionableAdviceVi: 'Xây dựng nhịp sinh hoạt và tài chính kỷ luật dài hạn.',
    classicalSource: 'Tử Vi Đẩu Số Tân Biên',
    premisesSummaryVi: `domain=${domain}`,
  });

  const sections = [
    {
      id: 'menh-cuc',
      eyebrowVi: 'CHUYÊN ĐỀ 01 · TỔNG QUAN BẢN MỆNH',
      titleVi: 'Tính Cách Cốt Lõi & Đời Sống Tinh Thần',
      leadSummaryVi: 'Những nét tính cách nền tảng và chỗ dựa tinh thần của bạn.',
      items: [enrichedChip],
      conflicts: [],
    },
    {
      id: 'quan-loc',
      eyebrowVi: 'CHUYÊN ĐỀ 02 · CÔNG VIỆC & SỰ NGHIỆP',
      titleVi: 'Sự Nghiệp, Vị Thế & Phong Cách Làm Việc',
      leadSummaryVi: 'Xu hướng phát triển nghề nghiệp phù hợp nhất.',
      items: [baseChip('CORE-QUAN-01', 'quan', 'Cung Quan Lộc hội tụ cát tinh, hợp công việc nghiên cứu và điều phối hệ thống.')],
      conflicts: [],
    },
    {
      id: 'tai-dien',
      eyebrowVi: 'CHUYÊN ĐỀ 03 · TÀI CHÍNH & NHÀ CỬA',
      titleVi: 'Tiền Bạc, Thu Nhập & Tích Lũy Tài Sản',
      leadSummaryVi: 'Cách tạo thu nhập bền vững dài hạn.',
      items: [baseChip('CORE-TAI-01', 'tai', 'Dòng tiền gắn với năng lực chuyên môn và tài sản tích lũy bền vững.')],
      conflicts: [],
    },
    {
      id: 'phu-the',
      eyebrowVi: 'CHUYÊN ĐỀ 04 · TÌNH CẢM & GIA ĐÌNH',
      titleVi: 'Tình Duyên, Hôn Nhân & Hòa Khí Gia Đình',
      leadSummaryVi: 'Cách giữ hòa khí gia đình.',
      items: [
        isInv
          ? baseChip('INVARIANT-PHUTHE-PENDING', 'phu_the', 'Khía cạnh hôn nhân và Cung Phu Thê phụ thuộc nhiều vào giờ sinh chính xác.')
          : baseChip('CORE-PHUTHE-01', 'phu_the', 'Cung Phu Thê đề cao sự đồng hành và đối thoại tôn trọng lẫn nhau.'),
      ],
      conflicts: [],
    },
    {
      id: 'co-dia-dieu-hau',
      eyebrowVi: 'CHUYÊN ĐỀ 05 · SỨC KHỎE & CÂN BẰNG',
      titleVi: 'Thể Trạng Sức Khỏe & Cân Bằng Ngũ Hành',
      leadSummaryVi: 'Lưu ý về sức khỏe và nhịp sinh hoạt.',
      items: [baseChip('CORE-BAZI-DIEUHAU', 'tat_ach', 'Nhật Chủ Bính Hỏa cần giữ cân bằng Thủy khí và giấc ngủ điều độ.')],
      conflicts: [],
    },
    {
      id: 'phuong-vi-di-cu',
      eyebrowVi: 'CHUYÊN ĐỀ 06 · ĐI XA & GIAO TIẾP BÊN NGOÀI',
      titleVi: 'Đi Xa Lập Nghiệp & Quan Hệ Bên Ngoài',
      leadSummaryVi: 'Gợi ý hướng phát triển khi đi xa.',
      items: [baseChip('CORE-GEO-VINCENTY', 'thien_di', 'Dịch chuyển địa lý kích hoạt trục Thiên Di phương Nam.')],
      conflicts: [],
    },
    {
      id: 'van-han-luu-nien',
      eyebrowVi: 'CHUYÊN ĐỀ 07 · VẬN TRÌNH NĂM 2026',
      titleVi: 'Tổng Quan Vận Trình & Điểm Rơi Năm 2026',
      leadSummaryVi: 'Những điểm đáng chú ý trong năm 2026.',
      items: [baseChip('CORE-LUUNIEN-2026', 'luu_nien', 'Lưu Niên Bính Ngọ nhấn mạnh trọng tâm sự nghiệp và mở rộng hợp tác.')],
      conflicts: [],
    },
  ];

  const allProvenanceChips = isInv
    ? [enrichedChip, baseChip('CORE-BAZI-DIEUHAU', 'tat_ach', 'Điểm chung Bát Tự theo ngày sinh cố định.')]
    : sections.flatMap((s) => s.items);

  return {
    temporal,
    effectiveShichenBranch: temporal.trueSolarTime.shichenBranch,
    activeSheet: namPhaiSheet,
    namPhaiSheet,
    toanThuSheet,
    consensusMode: true,
    hasSihuaFork: false,
    forkedStars: [],
    bazi,
    liuyao: buildMockLiuyao(),
    domainSections: sections,
    allProvenanceChips,
    conflicts: [],
    chartSha256: 'a'.repeat(64),
    solverSha256: 'b'.repeat(64),
    rawCanonicalChartJson: '',
    totalKbRulesLoaded: 1683,
    totalQuestionsLoaded: 96,
    readingDocument: createMockReadingDocument(namPhaiSheet, bazi, isInv),
  };
}

export function createMockRectification(
  status: WebRectificationViewModel['status'] = 'IN_PROGRESS',
  hourCertaintyMode: 'EXACT_TIME' | 'TIME_WINDOW' | 'UNKNOWN' = 'EXACT_TIME',
): WebRectificationViewModel {
  return {
    status,
    hourCertaintyMode,
    entropyBits: status === 'LOCKED' || status === 'HOSPITAL_VERIFIED' ? 0 : 2.35,
    initialEntropyBits: 3.585,
    askedCount: status === 'IN_PROGRESS' ? 1 : 5,
    maxQuestions: hourCertaintyMode === 'UNKNOWN' ? 6 : 5,
    topBranchIndex: 0,
    topProbabilityPct: status === 'LOCKED' || status === 'HOSPITAL_VERIFIED' ? 100 : 42.5,
    top1ToTop2Ratio: 3.2,
    posteriors: Array.from({ length: 12 }, (_, idx) => ({
      branchIndex: idx,
      branchVi: `Giờ ${BRANCHES_VI[idx]}`,
      timeRangeLabel: SHICHEN_TIME_RANGES[idx]!,
      probPct: idx === 0 ? 42.5 : 5.2,
      probMicro: idx === 0 ? 425_000 : 52_000,
      isTop: idx === 0,
      isBirthInput: idx === 0,
    })),
    nextQuestion:
      status === 'IN_PROGRESS'
        ? {
            id: 'RB-MOCK-01',
            category: 'RETRODICTIVE_TIMELINE',
            categoryLabelVi: 'Cột mốc cuộc đời',
            promptVi: 'Giai đoạn tuổi trẻ bạn thường nổi bật ở khía cạnh nào?',
            options: [
              { id: 'OPT_A', labelVi: 'Tự lập sớm và chủ động quyết định hướng đi' },
              { id: 'OPT_B', labelVi: 'Nhận nhiều hỗ trợ định hướng từ gia đình' },
            ],
          }
        : null,
    answeredHistory:
      status === 'IN_PROGRESS'
        ? []
        : [
            {
              questionId: 'RB-MOCK-01',
              promptVi: 'Giai đoạn tuổi trẻ bạn thường nổi bật ở khía cạnh nào?',
              answerId: 'OPT_A',
              answerLabelVi: 'Tự lập sớm và chủ động quyết định hướng đi',
            },
          ],
    invariantSummaryVi:
      status === 'INVARIANT_INTERSECTION'
        ? 'Hệ thống tổng hợp những nhận định đúng chung trên các khung giờ sinh khả dĩ cùng ngày sinh cố định.'
        : null,
  };
}
