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
    bazi: buildMockBazi(),
    liuyao: buildMockLiuyao(),
    domainSections: sections,
    allProvenanceChips,
    conflicts: [],
    chartSha256: 'a'.repeat(64),
    solverSha256: 'b'.repeat(64),
    rawCanonicalChartJson: '',
    totalKbRulesLoaded: 1683,
    totalQuestionsLoaded: 96,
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
