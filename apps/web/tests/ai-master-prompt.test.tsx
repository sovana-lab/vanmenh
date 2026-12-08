import { describe, expect, it } from 'vitest';
import {
  AI_MASTER_PROMPT_MAX_BYTES,
  buildAiMasterPromptExport,
} from '../src/lib/aiMasterPromptExport';
import { BRANCHES_VI, STEMS_VI } from '../src/lib/constants';
import { DEMO_PRESETS, type BirthProfileState } from '../src/lib/urlState';
import type {
  WebDaiHanCycleViewModel,
  WebExpertPalaceScore,
  WebExpertReportViewModel,
  WebFullBundle,
  WebPalaceViewModel,
} from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

const utf8Bytes = (s: string) => new TextEncoder().encode(s).length;

function createDenseBundle(
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' = 'nam-phai',
): WebFullBundle {
  const base = createMockBundle('saigon-1968');
  const menhBranch = base.activeSheet.menhBranch; // 2 (Dần)

  const palacesByBranch: WebPalaceViewModel[] = base.activeSheet.palacesByBranch.map((p) => {
    const isMenh = p.branchIndex === menhBranch;
    const isTaiBach = p.palaceName === 'Tài Bạch';
    const isPhuThe = p.palaceName === 'Phu Thê';
    const isThienDi = p.palaceName === 'Thiên Di';
    const isQuanLoc = p.palaceName === 'Quan Lộc';
    const isPhucDuc = p.palaceName === 'Phúc Đức';

    let majorStars = p.majorStars;
    let minorStars = p.minorStars;

    if (isMenh) {
      majorStars = [
        { name: 'Tử Vi', isMajor: true, elementVi: 'Thổ', brightness: 'Miếu', sihuaTransform: 'Hóa Khoa' },
        { name: 'Thiên Phủ', isMajor: true, elementVi: 'Thổ', brightness: 'Vượng', sihuaTransform: null },
      ];
    } else if (isTaiBach) {
      majorStars = [
        { name: 'Vũ Khúc', isMajor: true, elementVi: 'Kim', brightness: 'Miếu', sihuaTransform: 'Hóa Lộc' },
        { name: 'Thiên Tướng', isMajor: true, elementVi: 'Thủy', brightness: 'Đắc', sihuaTransform: null },
      ];
    } else if (isPhuThe) {
      minorStars = [
        ...p.minorStars,
        { name: 'Văn Khúc', isMajor: false, elementVi: 'Thủy', brightness: 'Bình', sihuaTransform: 'Hóa Quyền' },
      ];
    }

    const tuanTrung = p.tuanTrung || p.branchIndex === 8;
    const trietLo = p.trietLo || p.branchIndex === 8;

    const phiFields =
      silo === 'bac-phai-phi-tinh'
        ? {
            selfTransforms: isMenh
              ? [
                  {
                    transform: 'Hóa Lộc' as const,
                    starName: 'Tử Vi',
                    kind: 'TU_HOA_BAN_CUNG' as const,
                    targetBranchIndex: 2,
                    targetBranchVi: 'Dần',
                    targetPalaceName: 'Mệnh',
                  },
                ]
              : isTaiBach
                ? [
                    {
                      transform: 'Hóa Kỵ' as const,
                      starName: 'Vũ Khúc',
                      kind: 'TU_HOA_BAN_CUNG' as const,
                      targetBranchIndex: p.branchIndex,
                      targetBranchVi: p.branchVi,
                      targetPalaceName: p.palaceName,
                    },
                  ]
                : [],
            oppositeOutwardTransforms: isPhucDuc
              ? [
                  {
                    transform: 'Hóa Quyền' as const,
                    starName: 'Thiên Lương',
                    kind: 'HOA_XUAT_DOI_CUNG' as const,
                    targetBranchIndex: 10,
                    targetBranchVi: 'Tuất',
                    targetPalaceName: 'Tài Bạch',
                  },
                ]
              : [],
            incomingPhiTinh: isMenh
              ? [
                  {
                    fromBranchIndex: 6,
                    fromBranchVi: 'Ngọ',
                    fromStemIndex: 4,
                    fromStemVi: 'Mậu',
                    fromPalaceName: 'Quan Lộc',
                    transform: 'Hóa Lộc' as const,
                    starName: 'Tham Lang',
                    relation: 'NHAP_CUNG' as const,
                  },
                  {
                    fromBranchIndex: 10,
                    fromBranchVi: 'Tuất',
                    fromStemIndex: 8,
                    fromStemVi: 'Nhâm',
                    fromPalaceName: 'Tài Bạch',
                    transform: 'Hóa Kỵ' as const,
                    starName: 'Vũ Khúc',
                    relation: 'XUNG_CHIEU' as const,
                  },
                ]
              : isTaiBach
                ? [
                    {
                      fromBranchIndex: 2,
                      fromBranchVi: 'Dần',
                      fromStemIndex: 4,
                      fromStemVi: 'Mậu',
                      fromPalaceName: 'Mệnh',
                      transform: 'Hóa Lộc' as const,
                      starName: 'Tham Lang',
                      relation: 'NHAP_CUNG' as const,
                    },
                  ]
                : isQuanLoc
                  ? [
                      {
                        fromBranchIndex: 12 - 1,
                        fromBranchVi: 'Hợi',
                        fromStemIndex: 9,
                        fromStemVi: 'Quý',
                        fromPalaceName: 'Phụ Mẫu',
                        transform: 'Hóa Kỵ' as const,
                        starName: 'Tham Lang',
                        relation: 'XUNG_CHIEU' as const,
                      },
                    ]
                  : isThienDi
                    ? [
                        {
                          fromBranchIndex: 0,
                          fromBranchVi: 'Tý',
                          fromStemIndex: 2,
                          fromStemVi: 'Bính',
                          fromPalaceName: 'Phu Thê',
                          transform: 'Hóa Lộc' as const,
                          starName: 'Thiên Đồng',
                          relation: 'NHAP_CUNG' as const,
                        },
                      ]
                    : [],
          }
        : {};

    return {
      ...p,
      tuanTrung,
      trietLo,
      majorStars,
      minorStars,
      ...phiFields,
    };
  });

  const daiHanCycles: WebDaiHanCycleViewModel[] = Array.from({ length: 10 }, (_, idx) => {
    const bIdx = (menhBranch + idx) % 12;
    const p = palacesByBranch[bIdx]!;
    const startAge = 5 + idx * 10;
    const endAge = startAge + 9;
    const isCurrent = bIdx === 8; // Thiên Di 65-74
    return {
      index: idx + 1,
      branchIndex: bIdx,
      branchVi: BRANCHES_VI[bIdx]!,
      stemIndex: p.stemIndex,
      stemVi: STEMS_VI[p.stemIndex]!,
      palaceName: p.palaceName,
      startAge,
      endAge,
      startYear: 1968 + startAge - 1,
      endYear: 1968 + endAge - 1,
      isCurrent,
      transforms: isCurrent
        ? [
            { transform: 'Hóa Lộc', starName: 'Thiên Cơ', branchIndex: 0, branchVi: 'Tý', palaceName: 'Phu Thê' },
            { transform: 'Hóa Quyền', starName: 'Thiên Lương', branchIndex: 4, branchVi: 'Thìn', palaceName: 'Phúc Đức' },
            { transform: 'Hóa Khoa', starName: 'Tử Vi', branchIndex: 2, branchVi: 'Dần', palaceName: 'Mệnh' },
            { transform: 'Hóa Kỵ', starName: 'Thái Âm', branchIndex: 6, branchVi: 'Ngọ', palaceName: 'Quan Lộc' },
          ]
        : [],
    };
  });

  const palaceScores: WebExpertPalaceScore[] = palacesByBranch.map((p, idx) => ({
    branchIndex: p.branchIndex,
    branchVi: p.branchVi,
    palaceName: p.palaceName,
    score: 55 + ((idx * 7) % 35),
    tierVi: idx % 3 === 0 ? 'Đại Cát' : idx % 3 === 1 ? 'Thuận Lợi' : 'Trung Hòa',
    annualYear: 2026,
    annualDelta: idx === menhBranch ? 4 : idx === 6 ? -3 : (idx % 5) - 2,
    annualScore: 60 + idx,
    isVoChinhDieu: p.voChinhDieu,
    effectiveMajorStars: p.majorStars.map((s) => s.name),
    catStars: ['Tả Phụ'],
    satStars: [],
    externalSupports: [],
    externalPressures: [],
    tuanTrietFlags: [],
    summaryVi: 'Tổng hợp điểm cung.',
  }));

  const expertReport: WebExpertReportViewModel = {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 59,
    headline: {
      archetypeTitleVi: 'Tử Phủ Vũ Tướng',
      oneMinuteVerdictVi: 'Nền tảng vững vàng.',
      cucMenhPlainVi: 'Cục sinh Mệnh.',
      activeDaiHanSummaryVi: 'Đại hạn Thiên Di.',
      tuHuyetAlert: {
        palaceName: 'Quan Lộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 58,
        riskPercent: 42,
        headlineVi: 'Lưu ý Quan Lộc',
        plainReasonVi: 'Gặp Hóa Kỵ lưu niên.',
        remedyVi: 'Giữ kỷ luật tiến độ.',
        sourceVi: 'Toàn Thư',
      },
    },
    sixAspects: [],
    pastYears: [],
    palaceScores,
    monthlyWave: [],
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: { topics: [], suggestedQuestions: [] },
  };

  const sheet = {
    ...base.activeSheet,
    silo,
    siloLabelVi:
      silo === 'bac-phai-phi-tinh'
        ? 'Bắc Phái Phi Tinh'
        : silo === 'toan-thu'
          ? 'Đẩu Số Toàn Thư'
          : 'Nam Phái Việt Nam',
    palacesByBranch,
    daiHanCycles,
    ...(silo === 'bac-phai-phi-tinh'
      ? {
          laiNhanCung: {
            stemIndex: 4,
            stemVi: 'Mậu',
            primaryBranchIndex: 8,
            primaryBranchVi: 'Thân',
            primaryPalaceName: 'Thiên Di',
            allMatchingBranches: [8],
            palaceGroup: 'LUC_NGOAI_CUNG',
            theDung: {
              thePalaceName: 'Thiên Di',
              thePalaceGroup: 'LUC_NGOAI_CUNG',
              theRoleVi: 'Thể tại Lục Ngoại (nhân duyên xã hội & đi xa dẫn dắt)',
              summaryVi: 'Thể–Dụng ngoại hướng.',
            },
          },
        }
      : {}),
  };

  return {
    ...base,
    activeSheet: sheet,
    expertReport,
  };
}

describe('aiMasterPromptExport', () => {
  it('stays strictly < 4096 UTF-8 bytes for normal, dense, and bac-phai-phi-tinh charts', () => {
    const presetProfile = DEMO_PRESETS[0]!.profile;

    const normalBundle = createMockBundle('saigon-1968');
    const normalOut = buildAiMasterPromptExport(presetProfile, normalBundle);
    expect(utf8Bytes(normalOut)).toBeLessThan(AI_MASTER_PROMPT_MAX_BYTES);

    const denseNamPhai = createDenseBundle('nam-phai');
    const denseOut = buildAiMasterPromptExport(presetProfile, denseNamPhai);
    expect(utf8Bytes(denseOut)).toBeLessThan(AI_MASTER_PROMPT_MAX_BYTES);

    const bacPhaiProfile: BirthProfileState = {
      ...DEMO_PRESETS[2]!.profile,
      activeSilo: 'bac-phai-phi-tinh',
    };
    const denseBacPhai = createDenseBundle('bac-phai-phi-tinh');
    const bacPhaiOut = buildAiMasterPromptExport(bacPhaiProfile, denseBacPhai);
    expect(utf8Bytes(bacPhaiOut)).toBeLessThan(AI_MASTER_PROMPT_MAX_BYTES);
  });

  it('includes exact chartSha256, astronomical/calendar metadata, all 12 palaces ordered from Mệnh with scores & deltas, active Đại Hạn + Lưu Niên, and 3 consultation steps', () => {
    const profile: BirthProfileState = {
      ...DEMO_PRESETS[0]!.profile,
      fullName: 'Nguyễn Văn Minh Khôi',
    };
    const bundle = createDenseBundle('nam-phai');
    bundle.temporal.timezone.isContestedZone = true;
    bundle.temporal.uncertainty.isShichenBoundaryAmbiguous = true;
    bundle.temporal.lunarCn = {
      ...bundle.temporal.lunarVn,
      lunarDay: 18,
    };

    const out = buildAiMasterPromptExport(profile, bundle);

    // Header & verified astronomical/calendar metadata
    expect(out).toContain('Nguyễn Văn Minh Khôi');
    expect(out).toContain('Nam');
    expect(out).toContain(`chartSha256: \`${bundle.chartSha256}\``);
    expect(out).toContain('1968-05-15 01:15:00 (UTC+8 · Múi giờ tranh chấp lịch sử)');
    expect(out).toContain('19/4/1968 (Lịch UTC+8 · Lệch lịch VN/CN)');
    expect(out).toContain('00:25 (Giờ Tý, cận ranh giờ) · Tiết Lập Hạ');
    expect(out).toContain('Sài Gòn');
    expect(out).toContain('Nam Phái Việt Nam (nam-phai)');

    // 12-Palace table ordered starting from Mệnh (branch 2) to Huynh Đệ (branch 1)
    expect(out).toContain('| Cung | Địa Bàn | Chính Tinh & Tứ Hóa | Tuần/Triệt | /100 (Δ2026) |');
    const tableLines = out
      .split('\n')
      .filter(
        (line) =>
          line.startsWith('| ') &&
          !line.startsWith('| Cung ') &&
          !line.startsWith('| --- '),
      );
    expect(tableLines).toHaveLength(12);
    expect(tableLines[0]).toContain('| Mệnh ★ | Mậu Dần | Tử Vi(M)[Khoa], Thiên Phủ(V) | — |');
    expect(tableLines[11]).toContain('| Huynh Đệ | Đinh Sửu |');

    // Natal Tứ Hóa across major & minor stars + VCD borrowed + Tuần/Triệt + scores/deltas
    expect(out).toContain('[Lộc]');
    expect(out).toContain('[Quyền]');
    expect(out).toContain('[Khoa]');
    expect(out).toContain('[Kỵ]');
    expect(out).toContain('VCD (mượn Thái Dương(V))');
    expect(out).toContain('Tuần/Triệt');
    expect(out).toContain('(+4)');
    expect(out).toContain('(-3)');

    // Active Đại Hạn + Lưu Niên
    expect(out).toContain('Đại Hạn');
    expect(out).toContain('Thiên Di (Giáp Thân · 65–74 tuổi · 2032–2041)');
    expect(out).toContain('Lưu Niên 2026 (Bính Ngọ) · 59 tuổi');
    expect(out).toContain('Cung Quan Lộc (Ngọ)');
    expect(out).toContain('Tiểu Hạn Phúc Đức (Thìn)');

    // 3 consultation steps
    expect(out).toContain('### Hướng dẫn cho AI Thầy Số (3 bước)');
    expect(out).toContain('1. **Không bịa dữ liệu:**');
    expect(out).toContain('2. **Hỏi bối cảnh & Nghiệm Lý trước');
    expect(out).toContain('3. **Luận nhân quả đúng phái:**');
  });

  it('masks identity with "Ẩn danh" and never leaks profile.fullName when maskIdentity is true', () => {
    const profile: BirthProfileState = {
      ...DEMO_PRESETS[1]!.profile,
      fullName: 'Nguyễn Văn Minh Khôi',
    };
    const bundle = createDenseBundle('nam-phai');

    const maskedOut = buildAiMasterPromptExport(profile, bundle, { maskIdentity: true });
    expect(maskedOut).toContain('**Họ tên:** Ẩn danh');
    expect(maskedOut).not.toContain('Nguyễn Văn Minh Khôi');
    expect(maskedOut).toContain('Nữ');

    const unmaskedOut = buildAiMasterPromptExport(profile, bundle, { maskIdentity: false });
    expect(unmaskedOut).toContain('**Họ tên:** Nguyễn Văn Minh Khôi');
  });

  it('emits Bắc Phái Phi Tinh block only for bac-phai-phi-tinh and never leaks Lai Nhân Cung in nam-phai', () => {
    const profile = DEMO_PRESETS[2]!.profile;

    // 1. bac-phai-phi-tinh includes Bắc Phái Phi Tinh, Lai Nhân Cung, Tự Hóa, and Phi Lộc–Kỵ
    const bpBundle = createDenseBundle('bac-phai-phi-tinh');
    const bpOut = buildAiMasterPromptExport({ ...profile, activeSilo: 'bac-phai-phi-tinh' }, bpBundle);
    expect(bpOut).toContain('### Bắc Phái Phi Tinh');
    expect(bpOut).toContain('Lai Nhân Cung');
    expect(bpOut).toContain('Thiên Di (Mậu Thân)');
    expect(bpOut).toContain('Thể tại Lục Ngoại (nhân duyên xã hội & đi xa dẫn dắt)');
    expect(bpOut).toContain('Tự Hóa');
    expect(bpOut).toContain('Tự Lộc(Tử Vi)');
    expect(bpOut).toContain('Xuất Quyền→Tài Bạch(Thiên Lương)');
    expect(bpOut).toContain('Phi Lộc–Kỵ');
    expect(bpOut).toContain('Quan Lộc(Mậu)→Lộc nhập Mệnh(Tham Lang)');

    // 2. nam-phai MUST NOT leak Lai Nhân Cung or Bắc Phái Phi Tinh, even if stale fields exist on activeSheet
    const namBundle = createDenseBundle('nam-phai');
    const pollutedNamBundle: WebFullBundle = {
      ...namBundle,
      activeSheet: {
        ...namBundle.activeSheet,
        laiNhanCung: bpBundle.activeSheet.laiNhanCung,
      },
    };
    const namOut = buildAiMasterPromptExport(profile, pollutedNamBundle);
    expect(namOut).not.toContain('Bắc Phái Phi Tinh');
    expect(namOut).not.toContain('Lai Nhân Cung');
    expect(namOut).not.toContain('Phi Lộc–Kỵ');
  });

  it('falls back to luuNienSummary/nominalAge when daiHanCycles is absent and supports progressive byte compaction', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const baseBundle = createMockBundle('saigon-1968');

    // No daiHanCycles in base mockBundle; uses luuNienSummary.activeDaiHanPalaceBranch (8 = Thiên Di)
    const outNoCycles = buildAiMasterPromptExport(profile, baseBundle);
    expect(outNoCycles).toContain('Cung Thiên Di (Giáp Thân · 65–74 tuổi)');
    expect(utf8Bytes(outNoCycles)).toBeLessThan(AI_MASTER_PROMPT_MAX_BYTES);

    // Fallback via nominalAge when both isCurrent and activeDaiHanPalaceBranch are unset
    const ageFallbackBundle = createDenseBundle('nam-phai');
    ageFallbackBundle.activeSheet = {
      ...ageFallbackBundle.activeSheet,
      daiHanCycles: ageFallbackBundle.activeSheet.daiHanCycles?.map((c) => ({
        ...c,
        isCurrent: false,
      })),
      luuNienSummary: {
        ...ageFallbackBundle.activeSheet.luuNienSummary!,
        nominalAge: 38,
        activeDaiHanPalaceBranch: null,
      },
    };
    const ageOut = buildAiMasterPromptExport(profile, ageFallbackBundle);
    expect(ageOut).toContain('Điền Trạch (Tân Tỵ · 35–44 tuổi · 2002–2011)');

    // Compacts cleanly below a tighter maxBytes limit while preserving required core sections
    const denseBp = createDenseBundle('bac-phai-phi-tinh');
    const tightLimit = 2450;
    const compactOut = buildAiMasterPromptExport(profile, denseBp, { maxBytes: tightLimit });
    expect(utf8Bytes(compactOut)).toBeLessThan(tightLimit);
    expect(compactOut).toContain(denseBp.chartSha256);
    expect(compactOut).toContain('### Hướng dẫn cho AI Thầy Số (3 bước)');
    expect(compactOut).toContain('Mệnh ★');
    expect(compactOut).toContain('Huynh Đệ');
  });
});
