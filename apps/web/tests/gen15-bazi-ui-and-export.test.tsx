import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ExecutiveSummaryCard } from '../src/components/ExecutiveSummaryCard';
import { NumerologyConvergenceCard } from '../src/components/NumerologyConvergenceCard';
import { PrintFullDossier } from '../src/components/PrintFullDossier';
import { BaziFourPillarsSection } from '../src/components/bazi-liuyao/BaziFourPillarsSection';
import { CenterThienBan } from '../src/components/palace-editorial/CenterThienBan';
import {
  AI_MASTER_PROMPT_MAX_BYTES,
  buildAiMasterPromptExport,
} from '../src/lib/aiMasterPromptExport';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import type {
  WebBaziViewModel,
  WebConvergenceViewModel,
  WebFullBundle,
  WebNumerologyViewModel,
  WebTemporalViewModel,
} from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const utf8Bytes = (s: string) => new TextEncoder().encode(s).length;

function renderWithMotion(ui: React.ReactElement) {
  return render(
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="always">{ui}</MotionConfig>
    </LazyMotion>,
  );
}

function makeSyntheticProfile(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    fullName: 'Trần Minh Quân',
    gender: 'male',
    year: 1985,
    month: 4,
    day: 5,
    hour: 10,
    minute: 0,
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    hasBirthDate: true,
    hasBirthTime: true,
    hourCertaintyMode: 'EXACT_TIME',
    hourOrigin: 'entered',
    targetYear: 2026,
    ...overrides,
  };
}

function makeNumerologyFixture(
  overrides: Partial<WebNumerologyViewModel> = {},
): WebNumerologyViewModel {
  return {
    normalizedName: 'NGUYENTHIHUYENYEN',
    lifePath: 3,
    lifePathBase: 3,
    expression: 6,
    soulUrge: 6,
    personality: 9,
    birthday: 2,
    personalYear: 4,
    personalYearMaster: 22,
    chaldeanExpression: 4,
    chaldeanCompound: 22,
    solarSignVi: 'Xử Nữ',
    solarElementVi: 'Đất',
    pinnacles: [
      {
        index: 1,
        number: 2,
        startAge: 0,
        endAge: 33,
        isActive: false,
        themeVi: 'Học cách lắng nghe và hợp tác.',
      },
      {
        index: 2,
        number: 7,
        startAge: 34,
        endAge: 42,
        isActive: true,
        themeVi: 'Đào sâu nghiên cứu và định hình giá trị lõi.',
      },
    ],
    challenges: [{ index: 1, number: 1, themeVi: 'Rèn sự chủ động.' }],
    karmicDebts: [],
    lifePathThemeVi: 'Diễn đạt sáng tạo và kết nối.',
    personalYearThemeVi: 'Năm 22/4 · Kiến tạo nền móng dài hạn.',
    ...overrides,
  };
}

function makeConvergenceFixture(
  overrides: Partial<WebConvergenceViewModel> = {},
): WebConvergenceViewModel {
  return {
    alignmentScore: 76,
    headlineVi: 'Độ hội tụ 76/100 · Chủ đạo 3 × Mộc × Tử Vi',
    pillars: {
      tuViVi: 'Mệnh Tử Vi · Thổ Ngũ Cục',
      batTuVi: 'Nhật Chủ Đinh (Hỏa) · Dụng Thần Mộc · Hỷ Thần Hỏa',
      thanSoHocVi: 'Chủ đạo 3 · Sứ mệnh 6 · Năm cá nhân 22/4',
    },
    sharedThemesVi: ['Kết hợp học thuật và kỷ luật thực hành.'],
    timingPulseVi: 'Năm 2027 kích hoạt chu kỳ kiến tạo 22/4.',
    actionableFocusVi: 'Tập trung bồi đắp nền tảng chuyên môn.',
    disclaimerVi: 'Tổng hợp tham chiếu từ 3 hệ độc lập.',
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
});

describe('Gen-15B Bát Tự · Tiết Khí · Thần Số Học UI & Export', () => {
  it('ExecutiveSummaryCard prefers dungThanSynthesis over stale phuUcDungThan and displays Lập Xuân caveat when year pillars differ', () => {
    const base = createMockBundle('saigon-1968');
    const profile = makeSyntheticProfile({
      fullName: 'Nguyễn Thị Huyền Yên',
      year: 1998,
      month: 2,
      day: 4,
      hour: 3,
      minute: 30,
    });

    const bundle: WebFullBundle = {
      ...base,
      temporal: {
        ...base.temporal,
        inputEcho: { ...base.temporal.inputEcho, isoWallClock: '1998-02-04T03:30:00' },
        solarTerm: { ...base.temporal.solarTerm, termNameVi: 'Đại Hàn', minSecondsToTermBoundary: 24_000 },
        pillars: {
          ...base.temporal.pillars,
          lunarYearPillar: { stemIndex: 4, branchIndex: 2, stemVi: 'Mậu', branchVi: 'Dần', labelVi: 'Mậu Dần' },
          baziYearPillar: { stemIndex: 3, branchIndex: 1, stemVi: 'Đinh', branchVi: 'Sửu', labelVi: 'Đinh Sửu' },
        },
      },
      bazi: {
        ...base.bazi,
        pillars: [
          { ...base.bazi.pillars[0]!, stemVi: 'Đinh', branchVi: 'Sửu', stemElement: 'Hỏa', branchElement: 'Thổ' },
          ...base.bazi.pillars.slice(1),
        ] as WebBaziViewModel['pillars'],
        phuUcDungThan: {
          method: 'PHU_UC',
          dungThanElementVi: 'Kim',
          hyThanElementVi: 'Thổ',
          kyThanElementsVi: ['Hỏa'],
          thieuHanhElementsVi: [],
          summaryVi: 'Stale Phù Ức.',
        },
        dungThanSynthesis: {
          priorityMode: 'PHU_UC_PRIMARY',
          dungThanElementVi: 'Thủy',
          hyThanElementVi: 'Mộc',
          nhanThanElementVi: 'Kim',
          kyThanElementsVi: ['Thổ', 'Hỏa'],
          dieuHauPrimaryStemsVi: ['Nhâm'],
          thongQuanElementVi: null,
          specialPattern: 'NONE',
          benhDuocSummaryVi: 'Ưu tiên Thủy và Mộc.',
        },
      },
    };

    const { container, rerender } = renderWithMotion(
      <ExecutiveSummaryCard profile={profile} bundle={bundle} />,
    );

    expect(container.textContent).toContain('Dụng Thủy, Hỷ Mộc');
    expect(container.textContent).not.toContain('Dụng Kim, Hỷ Thổ');

    const lapXuanBadge = screen.getByTestId('exec-lap-xuan-caveat');
    expect(lapXuanBadge.textContent).toContain('Lập Xuân');
    expect(lapXuanBadge.textContent).toContain('Mậu Dần');
    expect(lapXuanBadge.textContent).toContain('Đinh Sửu');

    // No Lập Xuân badge when lunarYearPillar matches bazi year pillar
    const alignedBundle: WebFullBundle = {
      ...bundle,
      temporal: {
        ...bundle.temporal,
        pillars: {
          ...bundle.temporal.pillars,
          lunarYearPillar: { stemIndex: 3, branchIndex: 1, stemVi: 'Đinh', branchVi: 'Sửu', labelVi: 'Đinh Sửu' },
        },
      },
    };
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <ExecutiveSummaryCard profile={profile} bundle={alignedBundle} />
        </MotionConfig>
      </LazyMotion>,
    );
    expect(screen.queryByTestId('exec-lap-xuan-caveat')).toBeNull();
  });

  it('CenterThienBan renders thienban-lap-xuan-chip in desktop Thiên Bàn and brief note in mobile summary only on Lập Xuân divergence', () => {
    const base = createMockBundle('saigon-1968');
    const divergentTemporal: WebTemporalViewModel = {
      ...base.temporal,
      pillars: {
        ...base.temporal.pillars,
        lunarYearPillar: { stemIndex: 4, branchIndex: 2, stemVi: 'Mậu', branchVi: 'Dần', labelVi: 'Mậu Dần' },
        baziYearPillar: { stemIndex: 3, branchIndex: 1, stemVi: 'Đinh', branchVi: 'Sửu', labelVi: 'Đinh Sửu' },
      },
    };

    const { container, rerender } = render(
      <CenterThienBan
        profileName="Trần Minh Quân"
        gender="male"
        sheet={base.activeSheet}
        temporal={divergentTemporal}
        effectiveSilo="nam-phai"
        isPhiTinh={false}
        showScholarlyXRay={false}
        effectiveTargetYear={2026}
        focusedPalace={base.activeSheet.palacesByBranch[2]!}
        focusedLocKyFlows={[]}
      />,
    );

    const chip = screen.getByTestId('thienban-lap-xuan-chip');
    expect(chip.textContent).toContain('Lệch Lập Xuân: ÂL Mậu Dần · Bát Tự Đinh Sửu');
    const mobileSummary = container.querySelector('.laso-center-mobile-summary')!;
    expect(mobileSummary.textContent).toContain('Lệch Lập Xuân: ÂL Mậu Dần · Bát Tự Đinh Sửu');

    rerender(
      <CenterThienBan
        profileName="Trần Minh Quân"
        gender="male"
        sheet={base.activeSheet}
        temporal={base.temporal}
        effectiveSilo="nam-phai"
        isPhiTinh={false}
        showScholarlyXRay={false}
        effectiveTargetYear={2026}
        focusedPalace={base.activeSheet.palacesByBranch[2]!}
        focusedLocKyFlows={[]}
      />,
    );
    expect(screen.queryByTestId('thienban-lap-xuan-chip')).toBeNull();
  });

  it('BaziFourPillarsSection renders luuNien interactions, Phục Ngâm / Phản Ngâm, active Đại Vận, Đại Vận ↔ Nguyên Cục, Không Vong, Yin Dương Nhận footnote, and Tiết Khí notice', () => {
    const base = createMockBundle('saigon-1968');
    const baziWithAllFeatures: WebBaziViewModel = {
      ...base.bazi,
      dayMasterStemVi: 'Đinh',
      dayMasterElement: 'Hỏa',
      pillars: [
        {
          ...base.bazi.pillars[0]!,
          roleVi: 'Năm',
          stemVi: 'Quý',
          branchVi: 'Dậu',
          tuanKhongVi: 'Tuất·Hợi',
        },
        {
          ...base.bazi.pillars[1]!,
          roleVi: 'Tháng',
          stemVi: 'Quý',
          branchVi: 'Hợi',
          tuanKhongVi: 'Tý·Sửu',
        },
        {
          ...base.bazi.pillars[2]!,
          roleVi: 'Ngày',
          stemVi: 'Đinh',
          branchVi: 'Mão',
          tuanKhongVi: 'Tuất·Hợi',
        },
        {
          ...base.bazi.pillars[3]!,
          roleVi: 'Giờ',
          stemVi: 'Ất',
          branchVi: 'Tỵ',
          tuanKhongVi: 'Dần·Mão',
        },
      ],
      daiVanList: [
        {
          index: 1,
          isCurrent: false,
          startAge: 5,
          endAge: 14,
          startYear: 1998,
          endYear: 2007,
          labelVi: 'Nhâm Tuất',
          tenGodVi: 'Chính Quan',
          napAmVi: 'Đại Hải Thủy',
          tuanKhongVi: 'Tý·Sửu',
        },
        {
          index: 2,
          isCurrent: true,
          startAge: 15,
          endAge: 24,
          startYear: 2008,
          endYear: 2017,
          labelVi: 'Tân Dậu',
          tenGodVi: 'Thiên Tài',
          napAmVi: 'Thạch Lựu Mộc',
          tuanKhongVi: 'Tý·Sửu',
        },
      ],
      luuNien: {
        targetYear: 2026,
        // Kỷ (Thổ) overcomes Quý (Thủy) and Mão clashes Dậu => Phản Ngâm (Thiên Khắc Địa Xung) with Năm Quý Dậu
        pillar: { stemIndex: 5, branchIndex: 3, stemVi: 'Kỷ', branchVi: 'Mão', labelVi: 'Kỷ Mão' },
        stemElementVi: 'Thổ',
        branchElementVi: 'Mộc',
        stemTenGod: 'Thực Thần',
        napAmVi: 'Thành Đầu Thổ',
        truongSinhVi: 'Bệnh',
        nominalAge: 34,
        activeDaiVanIndex: 2,
        interactions: {
          stemInteractions: [
            {
              kind: 'THIEN_CAN_XUNG',
              positions: ['year', 'luu_nien'],
              stemsVi: ['Quý', 'Kỷ'],
              classicalNameVi: 'Kỷ Quý Tương Khắc',
              resultElementVi: null,
              hoaStatus: null,
            },
          ],
          branchInteractions: [
            {
              kind: 'LUC_XUNG',
              positions: ['year', 'luu_nien'],
              branchesVi: ['Dậu', 'Mão'],
              resultElementVi: null,
              hoaStatus: null,
              subtype: null,
              overriddenByLucHop: false,
            },
          ],
          summaryTags: ['THIEN_CAN_XUNG', 'LUC_XUNG'],
        },
      },
      thanSat: [
        {
          nameVi: 'Dương Nhận',
          pillarPositions: ['hour'],
          branchesVi: ['Tỵ'],
          category: 'hung',
          meaningVi: 'Khí thế quyết liệt, cần tiết chế hành xử.',
        },
        {
          nameVi: 'Dịch Mã',
          pillarPositions: ['hour'],
          branchesVi: ['Tỵ'],
          category: 'trung',
          meaningVi: 'Dịch chuyển, mở rộng địa bàn hoạt động.',
        },
      ],
      boundaryGuard: {
        isSolarTermDayAmbiguity: true,
        termGapMin: 360,
        isLapXuanDivergent: true,
        lunarYearPillarVi: 'Mậu Dần',
        baziYearPillarVi: 'Đinh Sửu',
        termNameVi: 'Đại Hàn',
        nextTermNameVi: 'Lập Xuân',
      },
    };

    const { container, rerender } = renderWithMotion(
      <BaziFourPillarsSection
        bazi={baziWithAllFeatures}
        isInvariantOnly={false}
        showScholarlyXRay={false}
        effectiveScoreBps={4800}
        scorePct="48.0"
        strengthRatio={0.48}
        isBorderlineStrength={true}
        shouldReduceMotion={true}
      />,
    );

    // 1. Tiết Khí notice
    const tietKhiNotice = screen.getByTestId('bazi-tiet-khi-notice');
    expect(tietKhiNotice.textContent).toContain('Mậu Dần');
    expect(tietKhiNotice.textContent).toContain('Đinh Sửu');
    expect(tietKhiNotice.textContent).toContain('Đại Hàn');

    // 2. Lưu Niên interactions + Phản Ngâm
    const lnBox = screen.getByTestId('bazi-luunien-interactions');
    expect(lnBox.textContent).toContain('Thiên Can Xung: Quý–Kỷ');
    expect(lnBox.textContent).toContain('Lục Xung: Dậu–Mão');
    const phanNgamBadge = screen.getByTestId('bazi-luunien-phan-ngam');
    expect(phanNgamBadge.textContent).toContain('Phản Ngâm');
    expect(phanNgamBadge.textContent).toContain('Quý Dậu');

    // 3. Active Đại Vận card highlight & Đại Vận ↔ Nguyên Cục interactions
    const activeDvCard = screen.getByTestId('bazi-active-daivan-card');
    expect(activeDvCard.getAttribute('data-active')).toBe('true');
    expect(activeDvCard.textContent).toContain('Đang hành vận');
    expect(activeDvCard.textContent).toContain('Tân Dậu');
    expect(activeDvCard.style.border).toContain('2px solid var(--vermilion-ink)');

    const dvNatal = screen.getByTestId('bazi-daivan-natal-interactions');
    expect(dvNatal.textContent).toContain('Tân Dậu');
    expect(dvNatal.textContent).toContain('lục xung Dậu–Mão');

    // 4. Không Vong visible WITHOUT X-Ray
    expect(container.textContent).toContain('Không vong: Tuất·Hợi');
    expect(container.textContent).toContain('Không vong: Tý·Sửu');

    // 5. Thần Sát anchors & Yin Dương Nhận footnote
    const anchors = screen.getAllByTestId('bazi-thansat-anchor');
    expect(anchors.map((a) => a.textContent)).toContain('An theo Nhật Chủ (can Ngày)');
    expect(anchors.map((a) => a.textContent)).toContain('An theo Trụ Ngày (nhật chi)');
    const yinFoot = screen.getByTestId('bazi-yin-duong-nhan-footnote');
    expect(yinFoot.textContent).toContain('Âm can vô Nhận');
    expect(yinFoot.textContent).toContain('Tử Bình Chân Thuyên');

    // 6. Test Phục Ngâm + activeDaiVanIndex fallback (no dv.isCurrent) + summaryTags-only mock
    const phucNgamBazi: WebBaziViewModel = {
      ...baziWithAllFeatures,
      daiVanList: baziWithAllFeatures.daiVanList.map((dv) => ({ ...dv, isCurrent: undefined })),
      luuNien: {
        ...baziWithAllFeatures.luuNien!,
        pillar: { stemIndex: 7, branchIndex: 9, stemVi: 'Tân', branchVi: 'Dậu', labelVi: 'Tân Dậu' },
        activeDaiVanIndex: 2,
        interactions: {
          summaryTags: ['PHUC_NGAM', 'TU_HINH'],
        },
      },
      boundaryGuard: undefined,
    };

    const baseBundle = createMockBundle('saigon-1968');
    const nearTermTemporal: WebTemporalViewModel = {
      ...baseBundle.temporal,
      solarTerm: { ...baseBundle.temporal.solarTerm, minSecondsToTermBoundary: 43_200 },
      uncertainty: { ...baseBundle.temporal.uncertainty, isSolarTermDayAmbiguity: true },
    };

    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <BaziFourPillarsSection
            bazi={phucNgamBazi}
            temporal={nearTermTemporal}
            isInvariantOnly={false}
            showScholarlyXRay={false}
            effectiveScoreBps={4800}
            scorePct="48.0"
            strengthRatio={0.48}
            isBorderlineStrength={true}
            shouldReduceMotion={true}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(screen.getByTestId('bazi-luunien-phuc-ngam').textContent).toContain('Phục Ngâm');
    expect(screen.getByTestId('bazi-luunien-phuc-ngam').textContent).toContain('đại vận Tân Dậu');
    expect(screen.getByTestId('bazi-luunien-interactions').textContent).toContain('Tự Hình');
    expect(screen.getByTestId('bazi-active-daivan-card').textContent).toContain('Tân Dậu');
    expect(screen.getByTestId('bazi-tiet-khi-notice').textContent).toContain('cắt qua mốc chuyển tiết khí');
  });

  it('NumerologyConvergenceCard formats personalYearMaster as 22/4 across expanded/collapsed/fallback states and renders provisional banner', () => {
    const numMaster = makeNumerologyFixture({ personalYear: 4, personalYearMaster: 22 });
    const provisionalConv = makeConvergenceFixture({
      isProvisional: true,
      provisionalNoteVi: 'Tạm tính từ ngày sinh — chưa khóa giờ',
    });

    const { rerender } = render(
      <NumerologyConvergenceCard
        numerology={numMaster}
        convergence={provisionalConv}
        defaultExpanded={true}
      />,
    );

    expect(screen.getByTestId('personal-year-value').textContent).toBe('22/4');
    expect(screen.getByTestId('convergence-provisional-banner').textContent).toContain(
      'Tạm tính từ ngày sinh — chưa khóa giờ',
    );

    // Collapsed strip also shows 22/4
    fireEvent.click(screen.getByTestId('numerology-convergence-toggle'));
    expect(screen.getByTestId('personal-year-value').textContent).toBe('22/4');

    // Fallback heading (no convergence object) + isInvariantOnly provisional banner
    rerender(
      <NumerologyConvergenceCard
        numerology={numMaster}
        isInvariantOnly={true}
        defaultExpanded={true}
      />,
    );
    expect(screen.getByRole('heading', { level: 3 }).textContent).toContain('Năm Cá Nhân 22/4');
    expect(screen.getByTestId('convergence-provisional-banner').textContent).toContain(
      'Tạm tính từ ngày sinh — chưa khóa giờ',
    );

    // Plain year when personalYearMaster is null
    rerender(
      <NumerologyConvergenceCard
        numerology={makeNumerologyFixture({ personalYear: 4, personalYearMaster: null })}
        convergence={makeConvergenceFixture({ isProvisional: false, provisionalNoteVi: undefined })}
        defaultExpanded={true}
      />,
    );
    expect(screen.getByTestId('personal-year-value').textContent).toBe('4');
    expect(screen.queryByTestId('convergence-provisional-banner')).toBeNull();
  });

  it('PrintFullDossier renders Lưu Niên interactions/Phục Ngâm and Thần Sát anchors + Yin Dương Nhận footnote on Page 2', () => {
    const base = createMockBundle('saigon-1968');
    const profile = makeSyntheticProfile({
      fullName: 'Nguyễn Thị Huyền Yên',
      year: 1993,
      month: 11,
      day: 22,
      hour: 10,
      minute: 0,
    });

    const bundle: WebFullBundle = {
      ...base,
      bazi: {
        ...base.bazi,
        dayMasterStemVi: 'Đinh',
        dayMasterElement: 'Hỏa',
        pillars: [
          { ...base.bazi.pillars[0]!, roleVi: 'Năm', stemVi: 'Quý', branchVi: 'Dậu' },
          { ...base.bazi.pillars[1]!, roleVi: 'Tháng', stemVi: 'Quý', branchVi: 'Hợi' },
          { ...base.bazi.pillars[2]!, roleVi: 'Ngày', stemVi: 'Đinh', branchVi: 'Mão' },
          { ...base.bazi.pillars[3]!, roleVi: 'Giờ', stemVi: 'Ất', branchVi: 'Tỵ' },
        ],
        luuNien: {
          targetYear: 2026,
          pillar: { stemIndex: 9, branchIndex: 11, stemVi: 'Quý', branchVi: 'Hợi', labelVi: 'Quý Hợi' },
          stemElementVi: 'Thủy',
          branchElementVi: 'Thủy',
          stemTenGod: 'Thất Sát',
          napAmVi: 'Đại Hải Thủy',
          truongSinhVi: 'Thai',
          nominalAge: 34,
          activeDaiVanIndex: 1,
          interactions: {
            branchInteractions: [
              {
                kind: 'TU_HINH',
                positions: ['month', 'luu_nien'],
                branchesVi: ['Hợi', 'Hợi'],
                resultElementVi: null,
                hoaStatus: null,
                subtype: null,
                overriddenByLucHop: false,
              },
            ],
            stemInteractions: [],
            summaryTags: ['TU_HINH'],
          },
        },
        thanSat: [
          {
            nameVi: 'Dương Nhận',
            pillarPositions: ['day'],
            branchesVi: ['Tỵ'],
            category: 'hung',
            meaningVi: 'Âm Nhận phụ tham khảo.',
          },
          {
            nameVi: 'Đào Hoa',
            pillarPositions: ['year'],
            branchesVi: ['Ngọ'],
            category: 'trung',
            meaningVi: 'Nhân duyên.',
          },
        ],
      },
    };

    render(<PrintFullDossier profile={profile} bundle={bundle} />);

    const lnRow = screen.getByTestId('print-bazi-luu-nien');
    expect(lnRow.textContent).toContain('Quý Hợi');
    expect(lnRow.textContent).toContain('Phục Ngâm');
    expect(lnRow.textContent).toContain('Tự Hình: Hợi–Hợi');

    const tsRow = screen.getByTestId('print-bazi-than-sat');
    expect(tsRow.textContent).toContain('Dương Nhận');
    expect(tsRow.textContent).toContain('An theo Nhật Chủ (can Ngày)');
    expect(tsRow.textContent).toContain('Âm can vô Nhận');
    expect(tsRow.textContent).toContain('Đào Hoa');
  });

  it('aiMasterPromptExport emits ### Bát Tự & Thần Số Học before instructions, respects maskIdentity & invariant masking, and stays < 4096 bytes', () => {
    const base = createMockBundle('saigon-1968');
    const profile = makeSyntheticProfile({
      fullName: 'Nguyễn Thị Huyền Yên',
      year: 1990,
      month: 9,
      day: 2,
      targetYear: 2027,
    });

    const bundle: WebFullBundle = {
      ...base,
      temporal: {
        ...base.temporal,
        solarTerm: {
          ...base.temporal.solarTerm,
          termNameVi: 'Đại Hàn',
          minSecondsToTermBoundary: 18_000,
        },
        pillars: {
          ...base.temporal.pillars,
          lunarYearPillar: { stemIndex: 4, branchIndex: 2, stemVi: 'Mậu', branchVi: 'Dần', labelVi: 'Mậu Dần' },
          baziYearPillar: { stemIndex: 3, branchIndex: 1, stemVi: 'Đinh', branchVi: 'Sửu', labelVi: 'Đinh Sửu' },
        },
      },
      bazi: {
        ...base.bazi,
        dungThanSynthesis: {
          priorityMode: 'CONVERGENT',
          dungThanElementVi: 'Thủy',
          hyThanElementVi: 'Mộc',
          nhanThanElementVi: 'Kim',
          kyThanElementsVi: ['Thổ', 'Hỏa'],
          dieuHauPrimaryStemsVi: ['Nhâm'],
          thongQuanElementVi: null,
          specialPattern: 'NONE',
          benhDuocSummaryVi: 'Ưu tiên Thủy và Mộc.',
        },
        daiVanList: [
          {
            index: 1,
            isCurrent: false,
            startAge: 4,
            endAge: 13,
            startYear: 1994,
            endYear: 2003,
            labelVi: 'Mậu Ngọ',
            tenGodVi: 'Thực Thần',
          },
          {
            index: 2,
            isCurrent: true,
            startAge: 14,
            endAge: 23,
            startYear: 2004,
            endYear: 2013,
            labelVi: 'Kỷ Mùi',
            tenGodVi: 'Thương Quan',
          },
        ],
        luuNien: {
          targetYear: 2027,
          pillar: { stemIndex: 3, branchIndex: 7, stemVi: 'Đinh', branchVi: 'Mùi', labelVi: 'Đinh Mùi' },
          stemElementVi: 'Hỏa',
          branchElementVi: 'Thổ',
          stemTenGod: 'Kiếp Tài',
          napAmVi: 'Thiên Hà Thủy',
          truongSinhVi: 'Suy',
          nominalAge: 38,
          activeDaiVanIndex: 2,
        },
      },
      numerology: makeNumerologyFixture({ personalYear: 4, personalYearMaster: 22 }),
      convergence: makeConvergenceFixture(),
    };

    const fullOut = buildAiMasterPromptExport(profile, bundle);
    expect(utf8Bytes(fullOut)).toBeLessThan(AI_MASTER_PROMPT_MAX_BYTES);

    const baziIdx = fullOut.indexOf('### Bát Tự & Thần Số Học');
    const instrIdx = fullOut.indexOf('### Hướng dẫn cho AI Thầy Số (3 bước)');
    expect(baziIdx).toBeGreaterThan(-1);
    expect(instrIdx).toBeGreaterThan(baziIdx);

    expect(fullOut).toContain('Tứ Trụ (4 trụ):');
    expect(fullOut).toContain('Dụng Thủy · Hỷ Mộc · Kỵ Thổ, Hỏa');
    expect(fullOut).toContain('ĐV Kỷ Mùi (14–23t · 2004–2013)');
    expect(fullOut).toContain('LN 2027: Đinh Mùi (Kiếp Tài)');
    expect(fullOut).toContain('Tiết Khí:** Đại Hàn (cận chuyển tiết <=24h · lệch Lập Xuân Mậu Dần/Đinh Sửu)');
    expect(fullOut).toContain('Chủ đạo 3 · Sứ mệnh 6 · Linh hồn 6 · Nhân cách 9 · Năm cá nhân 22/4');

    // maskIdentity never leaks profile.fullName or Dai Van calendar years
    const maskedOut = buildAiMasterPromptExport(profile, bundle, { maskIdentity: true });
    expect(maskedOut).toContain('### Bát Tự & Thần Số Học');
    expect(maskedOut).not.toContain('Nguyễn Thị Huyền Yên');
    expect(maskedOut).not.toContain('2004–2013');
    expect(maskedOut).toContain('ĐV Kỷ Mùi (14–23t)');

    // Hour-masked invariant mode renders 3 pillars and omits Dụng/Hỷ/Kỵ Thần & Đại Vận
    const invBundle: WebFullBundle = {
      ...bundle,
      effectiveShichenBranch: null,
      activeSheet: { ...bundle.activeSheet, isInvariantMasked: true },
      bazi: {
        ...bundle.bazi,
        pillars: [
          bundle.bazi.pillars[0]!,
          bundle.bazi.pillars[1]!,
          bundle.bazi.pillars[2]!,
          { ...bundle.bazi.pillars[3]!, stemVi: 'Chưa rõ', branchVi: 'Chưa khóa giờ' },
        ] as WebBaziViewModel['pillars'],
      },
    };
    const invOut = buildAiMasterPromptExport(profile, invBundle);
    expect(invOut).toContain('Tứ Trụ (3 trụ):');
    expect(invOut).not.toContain('Chưa khóa giờ');
    expect(invOut).not.toContain('Dụng/Hỷ/Kỵ Thần');
    expect(invOut).not.toContain('ĐV Kỷ Mùi');

    // Ultra-tight budget drops Bát Tự via level 5 while keeping Tử Vi + 3-step instructions
    const ultraTight = buildAiMasterPromptExport(profile, bundle, { maxBytes: 2450 });
    expect(utf8Bytes(ultraTight)).toBeLessThan(2450);
    expect(ultraTight).toContain('### Hướng dẫn cho AI Thầy Số (3 bước)');
    expect(ultraTight).toContain('Mệnh ★');
  });
});
