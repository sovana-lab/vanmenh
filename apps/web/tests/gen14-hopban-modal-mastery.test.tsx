/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HopBanModal } from '../src/components/HopBanModal';
import * as apiClient from '../src/lib/apiClient';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function makePerson(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    id: 'p-test',
    fullName: 'Lê Minh Khang',
    gender: 'male',
    year: 1993,
    month: 7,
    day: 14,
    hour: 8,
    minute: 20,
    birthLocation: 'Đà Nẵng',
    hasBirthDate: true,
    hasBirthTime: true,
    hourOrigin: 'entered',
    hourCertaintyMode: 'EXACT_TIME',
    lockedShichenBranch: null,
    activeSilo: 'nam-phai',
    targetYear: 2026,
    ...overrides,
  };
}

function makeExtendedReport(overrides: Record<string, unknown> = {}) {
  const makeModeEval = (
    mode: 'HON_NHAN' | 'HOP_TAC' | 'CHA_ME_CON_CAI' | 'BAN_BE_DONG_NGHIEP',
    score: number,
    headlineVi: string,
  ) => ({
    mode,
    modeLabelVi: mode,
    totalScore: score,
    starRating: 4 as const,
    ratingLabelVi: 'Khá Tương Hợp',
    bondType: 'SONG_LOC_GIAO_DUYEN',
    bondTypeLabelVi: 'Song Lộc Giao Duyên',
    headlineVi,
    pillars: [
      {
        id: 'cot_cach_menh_phuc',
        titleVi: 'Cốt Cách Mệnh – Phúc Đức',
        score: 17,
        maxScore: 20,
        applicable: true,
        verdictVi: 'Đồng điệu cao',
        highlightsVi: ['Thế Tả Hữu tương phò rõ nét.'],
        cautionsVi: [],
      },
      {
        id: 'bo_khuyet_bat_tu_ngu_hanh',
        titleVi: 'Bổ Khuyết Bát Tự & Dụng Thần',
        score: 13,
        maxScore: 15,
        applicable: true,
        verdictVi: 'Bổ trợ tốt',
        highlightsVi: ['Cân bằng Thủy – Mộc song phương.'],
        cautionsVi: [],
      },
    ],
    strengthsVi: ['Bổ trợ ổn định'],
    frictionPointsVi: [],
    actionableAdviceVi: ['Thống nhất nguyên tắc minh bạch ngay từ đầu.'],
    bestTimingHintVi: 'Năm 2026 (Bính Ngọ) thuận khởi động, lưu ý tháng 7 Âm lịch năm 2027.',
  });

  const sharedFlightAToB = {
    direction: 'A_TO_B' as const,
    fromPersonLabel: 'Lê Minh Khang',
    toPersonLabel: 'Phạm Thảo Vy',
    stemIndex: 0,
    stemVi: 'Giáp',
    transform: 'Hóa Kỵ' as const,
    starName: 'Thái Dương',
    targetBranchIndex: 4,
    targetBranchVi: 'Thìn',
    targetPalaceName: 'Phu Thê',
    sourceLayer: 'CUNG_MENH' as const,
    sourcePalaceName: 'Mệnh',
    isTuHoaCollision: true,
    isSongKyCollision: false,
    impact: 'CANH_BAO' as const,
    impactByMode: {
      HON_NHAN: 'CANH_BAO' as const,
      HOP_TAC: 'TRUNG' as const,
      CHA_ME_CON_CAI: 'TRUNG' as const,
      BAN_BE_DONG_NGHIEP: 'TRUNG' as const,
    },
    noteVi: 'Ghi chú chung phi Hóa Kỵ vào Phu Thê.',
    noteByMode: {
      HON_NHAN: 'Trong hôn nhân cần tránh áp đặt kỳ vọng lên cung Phu Thê.',
      HOP_TAC: 'Trong hợp tác thương mại, xung lực Phu Thê không gây cản trở trục công việc.',
    },
  };

  const sharedFlightBToA = {
    direction: 'B_TO_A' as const,
    fromPersonLabel: 'Phạm Thảo Vy',
    toPersonLabel: 'Lê Minh Khang',
    stemIndex: 2,
    stemVi: 'Bính',
    transform: 'Hóa Lộc' as const,
    starName: 'Thiên Đồng',
    targetBranchIndex: 8,
    targetBranchVi: 'Thân',
    targetPalaceName: 'Nô Bộc',
    sourceLayer: 'LAI_NHAN_CUNG' as const,
    sourcePalaceName: 'Quan Lộc',
    isTuHoaCollision: false,
    isSongKyCollision: true,
    impact: 'CAT' as const,
    impactByMode: {
      HON_NHAN: 'CAT' as const,
      HOP_TAC: 'CAT' as const,
      CHA_ME_CON_CAI: 'CAT' as const,
      BAN_BE_DONG_NGHIEP: 'CAT' as const,
    },
    noteVi: 'Thảo Vy phóng Hóa Lộc từ Lai Nhân Cung nhập Nô Bộc của Minh Khang.',
  };

  return {
    schemaVersion: '2.0.0',
    silo: 'bac-phai-phi-tinh' as const,
    targetYear: 2026,
    precision: 'FULL_2_CHART' as const,
    precisionNoticeVi: '',
    personA: {
      label: 'Lê Minh Khang',
      gender: 'male' as const,
      lunarYearCanChiVi: 'Quý Dậu',
      cucNameVi: 'Kim tứ cục',
      napAmVi: 'Kiếm Phong Kim',
      archetypeId: 'TU_PHU_VU_TUONG',
      archetypeLabelVi: 'Tử Phủ Vũ Tướng',
      menhBranchVi: 'Dần',
      menhMajorStars: ['Tử Vi', 'Thiên Phủ'],
      phuTheMajorStars: ['Thất Sát'],
      phucDucMajorStars: ['Vũ Khúc', 'Thiên Tướng'],
      quanLocMajorStars: ['Liêm Trinh'],
      taiBachMajorStars: ['Thái Âm'],
      phuMauMajorStars: ['Thái Dương'],
      tuTucMajorStars: ['Thiên Cơ'],
      noBocMajorStars: ['Cự Môn'],
      huynhDeMajorStars: ['Thiên Lương'],
      dayMasterVi: 'Canh',
      dayMasterElementVi: 'Kim',
      dungThanElementVi: 'Thủy',
      hyThanElementVi: 'Mộc',
      kyThanElementsVi: ['Thổ'],
      activeDaiHanRange: '24–33 tuổi',
      activeDaiHanPalaceName: 'Phúc Đức',
      baziThreePillarsVi: 'Quý Dậu · Kỷ Mùi · Canh Thân',
    },
    personB: {
      label: 'Phạm Thảo Vy',
      gender: 'female' as const,
      lunarYearCanChiVi: 'Ất Hợi',
      cucNameVi: 'Hỏa lục cục',
      napAmVi: 'Sơn Đầu Hỏa',
      archetypeId: 'CO_NGUYET_DONG_LUONG',
      archetypeLabelVi: 'Cơ Nguyệt Đồng Lương',
      menhBranchVi: 'Mùi',
      menhMajorStars: ['Thiên Cơ', 'Thiên Lương'],
      phuTheMajorStars: ['Thái Dương'],
      phucDucMajorStars: ['Thiên Đồng'],
      quanLocMajorStars: ['Thái Âm'],
      taiBachMajorStars: ['Thiên Phủ'],
      phuMauMajorStars: ['Tử Vi'],
      tuTucMajorStars: ['Vũ Khúc'],
      noBocMajorStars: ['Tham Lang'],
      huynhDeMajorStars: ['Thất Sát'],
      dayMasterVi: 'Ất',
      dayMasterElementVi: 'Mộc',
      dungThanElementVi: 'Hỏa',
      hyThanElementVi: 'Mộc',
      kyThanElementsVi: ['Kim'],
      activeDaiHanRange: '26–35 tuổi',
      activeDaiHanPalaceName: 'Quan Lộc',
      baziThreePillarsVi: 'Ất Hợi · Đinh Hợi · Ất Mão',
    },
    crossPhiHoaFlights: [sharedFlightAToB, sharedFlightBToA],
    layeredPhiHoaFlights: {
      HON_NHAN: [sharedFlightAToB, sharedFlightBToA],
      HOP_TAC: [sharedFlightAToB, sharedFlightBToA],
      CHA_ME_CON_CAI: [sharedFlightAToB, sharedFlightBToA],
      BAN_BE_DONG_NGHIEP: [sharedFlightAToB, sharedFlightBToA],
    },
    palaceSuperposition: {
      aMenhInBPalace: 'Tài Bạch',
      aThanInBPalace: 'Quan Lộc',
      bMenhInAPalace: 'Phu Thê',
      bThanInAPalace: 'Phúc Đức',
      menhBranchRelationVi: 'Dần – Mùi giao hội bổ trợ',
      notesVi: ['Mệnh Thảo Vy tọa cung Phu Thê của Minh Khang tạo lực hút đồng hành lâu dài.'],
    },
    bacPhaiAnalysis: {
      personALaiNhanPalace: 'Phúc Đức',
      personBLaiNhanPalace: 'Quan Lộc',
      laiNhanCrossHighlightsVi: ['Lai Nhân Cung của Thảo Vy phi Hóa Lộc thẳng vào Nô Bộc của Minh Khang.'],
      tuHoaCollisionsVi: ['Kích hoạt Tự Hóa Kỵ tại trục Phu Thê – Quan Lộc.'],
      songKyAlertsVi: ['Cảnh báo Song Kỵ năm 2027 khi lưu niên trùng tụ Kỵ.'],
    },
    honNhan: makeModeEval('HON_NHAN', 82, 'Hợp Hôn đạt 82/100 điểm.'),
    hopTac: makeModeEval('HOP_TAC', 88, 'Hợp Tác đạt 88/100 điểm.'),
    chaMeConCai: makeModeEval('CHA_ME_CON_CAI', 75, 'Cha mẹ – Con cái đạt 75/100 điểm.'),
    banBeDongNghiep: makeModeEval('BAN_BE_DONG_NGHIEP', 91, 'Bạn bè – Đồng nghiệp đạt 91/100 điểm.'),
    ...overrides,
  };
}

function renderModal(props: Partial<React.ComponentProps<typeof HopBanModal>> = {}) {
  const personA = makePerson();
  const personB = makePerson({
    id: 'p-b',
    fullName: 'Phạm Thảo Vy',
    gender: 'female',
    year: 1995,
    month: 11,
    day: 22,
    hour: 15,
    minute: 40,
    birthLocation: 'Huế',
  });
  return render(
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="always">
        <HopBanModal
          isOpen={true}
          currentProfile={personA}
          initialPartnerProfile={personB}
          savedProfiles={[]}
          onClose={vi.fn()}
          {...props}
        />
      </MotionConfig>
    </LazyMotion>,
  );
}

describe('Gen-14B HopBanModal Mastery', () => {
  it('allows Step-2 lockedShichenBranch with badge & submits cleanly, and invalidates lock on date/gender edit or "Nhập giờ khác"', async () => {
    const fetchSpy = vi.spyOn(apiClient, 'fetchHopBan').mockResolvedValue(makeExtendedReport() as never);
    const rectifiedA = makePerson({
      hourOrigin: 'estimated',
      hourCertaintyMode: 'UNKNOWN',
      hasBirthTime: false,
      lockedShichenBranch: 2,
    });

    renderModal({ currentProfile: rectifiedA });

    const badge = screen.getByTestId('hopban-a-rectified-badge');
    expect(badge.textContent).toContain('Đã khảo giờ: Giờ Dần');
    expect((document.getElementById('hopban-a-hour') as HTMLInputElement).disabled).toBe(true);

    // Can submit immediately without unconfirmed error
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));
    expect(fetchSpy.mock.calls[0]![0].personA.lockedShichenBranch).toBe(2);

    // Editing gender invalidates lock & blocks submit until confirmed
    fetchSpy.mockClear();
    fireEvent.change(document.getElementById('hopban-a-gender')!, { target: { value: 'female' } });
    expect(screen.queryByTestId('hopban-a-rectified-badge')).toBeNull();
    expect(screen.getByText(/chưa được xác nhận/i)).toBeTruthy();
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    expect(fetchSpy).not.toHaveBeenCalled();

    // Test "Nhập giờ khác" button on Partner B with lockedShichenBranch
    const rectifiedB = makePerson({
      id: 'p-b-rect',
      fullName: 'Phạm Thảo Vy',
      gender: 'female',
      year: 1995,
      month: 11,
      day: 22,
      lockedShichenBranch: 4,
    });
    cleanup();
    renderModal({ currentProfile: makePerson(), initialPartnerProfile: rectifiedB });
    expect(screen.getByTestId('hopban-b-rectified-badge').textContent).toContain('Đã khảo giờ: Giờ Thìn');
    fireEvent.click(screen.getByRole('button', { name: 'Nhập giờ khác' }));
    expect(screen.queryByTestId('hopban-b-rectified-badge')).toBeNull();
    expect((document.getElementById('hopban-b-hour') as HTMLInputElement).disabled).toBe(false);
    expect(screen.getByText(/chưa được xác nhận/i)).toBeTruthy();
  });

  it('supports UNKNOWN_3_PILLAR toggle, displays 3-pillar info banner, submits cleanly, and guards maxScore=0 in INVARIANT_3_PILLAR report', async () => {
    const invariantReport = makeExtendedReport({
      precision: 'INVARIANT_3_PILLAR',
      precisionNoticeVi:
        'Đang đối chiếu Bát Tự 3 trụ do thiếu giờ sinh — bổ sung giờ sinh để mở thêm 12 cung Tử Vi & Phi Tứ Hóa.',
      crossPhiHoaFlights: [],
      layeredPhiHoaFlights: { HON_NHAN: [], HOP_TAC: [], CHA_ME_CON_CAI: [], BAN_BE_DONG_NGHIEP: [] },
      palaceSuperposition: null,
      bacPhaiAnalysis: null,
      personA: {
        ...makeExtendedReport().personA,
        hasConfirmedHour: false,
        cucNameVi: 'Chưa áp dụng (thiếu giờ sinh)',
        menhMajorStars: [],
      },
      honNhan: {
        ...makeExtendedReport().honNhan,
        pillars: [
          {
            id: 'cot_cach_menh_phuc',
            titleVi: 'Cốt Cách Mệnh – Phúc Đức',
            score: 0,
            maxScore: 0,
            applicable: false,
            verdictVi: 'Chưa áp dụng (thiếu giờ sinh)',
            highlightsVi: [],
            cautionsVi: ['Tử Vi 12 cung tạm lược do thiếu giờ sinh.'],
          },
          {
            id: 'bo_khuyet_bat_tu_ngu_hanh',
            titleVi: 'Bổ Khuyết Bát Tự & Dụng Thần',
            score: 52,
            maxScore: 70,
            applicable: true,
            verdictVi: 'Tương trợ Bát Tự 3 trụ',
            highlightsVi: ['Nhật Chủ bổ khuyết Dụng Thần Thủy.'],
            cautionsVi: [],
          },
        ],
      },
    });
    const fetchSpy = vi.spyOn(apiClient, 'fetchHopBan').mockResolvedValue(invariantReport as never);

    renderModal();
    const unknownCheckboxB = screen.getByTestId('hopban-b-unknown-hour') as HTMLInputElement;
    expect(unknownCheckboxB.checked).toBe(false);
    fireEvent.click(unknownCheckboxB);
    expect(unknownCheckboxB.checked).toBe(true);
    expect((document.getElementById('hopban-b-hour') as HTMLInputElement).disabled).toBe(true);
    expect((document.getElementById('hopban-b-minute') as HTMLInputElement).disabled).toBe(true);

    const banner = screen.getByTestId('hopban-3pillar-banner');
    expect(banner.textContent).toContain('Đang đối chiếu Bát Tự 3 trụ do thiếu giờ sinh');

    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));
    expect(fetchSpy.mock.calls[0]![0].personB.birthTimeMode).toBe('UNKNOWN');
    expect(fetchSpy.mock.calls[0]![0].personB.lockedShichenBranch).toBeNull();

    const reportView = await screen.findByTestId('hopban-report-view');
    expect(reportView.textContent).toContain('Chưa áp dụng (thiếu giờ sinh)');
    expect(reportView.textContent).toContain('Quý Dậu · Kỷ Mùi · Canh Thân');
    expect(reportView.textContent).not.toContain('NaN');
    expect(screen.queryByTestId('hopban-phi-hoa-group-a-to-b')).toBeNull();
  });

  it('converts Partner B Lunar + Tháng nhuận via /api/calendar/convert before calling /api/hop-ban', async () => {
    const convertSpy = vi.spyOn(apiClient, 'convertCalendar').mockResolvedValue({
      solar: { year: 1995, month: 10, day: 8, isoDate: '1995-10-08' },
      lunar: { lunarYear: 1995, lunarMonth: 8, lunarDay: 14, isLeapMonth: true, calendarMode: 'VN_HISTORICAL' },
      leapInfo: { lunarYear: 1995, calendarMode: 'VN_HISTORICAL', offsetSeconds: 25200, leapMonth: 8, months: [] },
      monthDays: 29,
    });
    const hopBanSpy = vi.spyOn(apiClient, 'fetchHopBan').mockResolvedValue(makeExtendedReport() as never);

    renderModal();
    fireEvent.click(screen.getByTestId('hopban-b-cal-lunar'));
    const leapCheckbox = screen.getByTestId('hopban-b-leap') as HTMLInputElement;
    expect(leapCheckbox.checked).toBe(false);

    // Lunar month 2 day 30 should be accepted as valid lunar date (never rejected by civil Feb 28-day cap)
    fireEvent.change(document.getElementById('hopban-b-day')!, { target: { value: '30' } });
    fireEvent.change(document.getElementById('hopban-b-month')!, { target: { value: '2' } });
    fireEvent.change(document.getElementById('hopban-b-year')!, { target: { value: '1995' } });
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    await waitFor(() => expect(convertSpy).toHaveBeenCalledTimes(1));

    // Now toggle Tháng nhuận ON and test leap month 8 day 14
    convertSpy.mockClear();
    hopBanSpy.mockClear();
    fireEvent.click(leapCheckbox);
    expect(leapCheckbox.checked).toBe(true);
    fireEvent.change(document.getElementById('hopban-b-day')!, { target: { value: '14' } });
    fireEvent.change(document.getElementById('hopban-b-month')!, { target: { value: '8' } });
    fireEvent.change(document.getElementById('hopban-b-year')!, { target: { value: '1995' } });

    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    await waitFor(() => expect(hopBanSpy).toHaveBeenCalledTimes(1));

    expect(convertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'lunar-to-solar',
        year: 1995,
        month: 8,
        day: 14,
        isLeapMonth: true,
        location: 'Huế',
      }),
      expect.any(AbortSignal),
    );
    expect(hopBanSpy.mock.calls[0]![0].personB.year).toBe(1995);
    expect(hopBanSpy.mock.calls[0]![0].personB.month).toBe(10);
    expect(hopBanSpy.mock.calls[0]![0].personB.day).toBe(8);
  });

  it('wires LocationAutocomplete on #hopban-b-loc and swaps A <-> B cleanly including Lunar and label translation', async () => {
    vi.spyOn(apiClient, 'fetchLocations').mockResolvedValue({
      items: [
        {
          id: 'loc-ct',
          queryValue: 'Cần Thơ',
          displayName: 'Thành phố Cần Thơ',
          subtitle: 'Đồng bằng sông Cửu Long',
          badgeLabel: 'Thành phố',
          kind: 'post2025',
          lat: 10.0452,
          lon: 105.7469,
        },
      ],
      resolved: null,
    });
    const hopBanSpy = vi.spyOn(apiClient, 'fetchHopBan').mockResolvedValue(makeExtendedReport() as never);

    renderModal({
      currentProfile: makePerson({ fullName: '', birthLocation: '' }),
      initialPartnerProfile: makePerson({
        fullName: '',
        gender: 'female',
        year: 1996,
        month: 5,
        day: 10,
        hour: 11,
        minute: 15,
        birthLocation: '',
      }),
    });

    const locB = document.getElementById('hopban-b-loc') as HTMLInputElement;
    expect(locB).toBeTruthy();
    fireEvent.focus(locB);
    fireEvent.change(locB, { target: { value: 'Cần Thơ' } });
    const option = await screen.findByRole('option', { name: /Cần Thơ/i });
    fireEvent.click(option);
    expect(locB.value).toBe('Cần Thơ');

    // Toggle B to lunar & swap A <-> B
    fireEvent.click(screen.getByTestId('hopban-b-cal-lunar'));
    fireEvent.click(screen.getByTestId('hopban-swap-ab-btn'));

    expect((document.getElementById('hopban-a-name') as HTMLInputElement).value).toBe('Người thứ nhất (A)');
    expect((document.getElementById('hopban-b-name') as HTMLInputElement).value).toBe('Người thứ hai (B)');
    expect((document.getElementById('hopban-a-loc') as HTMLInputElement).value).toBe('Cần Thơ');
    expect(screen.getByTestId('hopban-a-cal-lunar').getAttribute('aria-pressed')).toBe('true');

    // Even if Person B birthLocation is empty, allowEmpty permits submit
    fireEvent.click(screen.getByTestId('hopban-a-cal-solar'));
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    await waitFor(() => expect(hopBanSpy).toHaveBeenCalledTimes(1));
    expect(hopBanSpy.mock.calls[0]![0].personA.birthLocation).toBe('Cần Thơ');
  });

  it('supports bac-phai-phi-tinh silo, passes active mode, renders 4th tab, person card details, grouped Phi Hóa noteVi, and re-syncs silo/year', async () => {
    const hopBanSpy = vi.spyOn(apiClient, 'fetchHopBan').mockResolvedValue(makeExtendedReport() as never);
    const initialA = makePerson({ activeSilo: 'bac-phai-phi-tinh', targetYear: 2027 });

    const { rerender } = renderModal({ currentProfile: initialA });

    const siloSelect = document.getElementById('hopban-silo') as HTMLSelectElement;
    const yearInput = document.getElementById('hopban-year') as HTMLInputElement;
    expect(siloSelect.value).toBe('bac-phai-phi-tinh');
    expect(yearInput.value).toBe('2027');

    // Re-syncs when currentProfile updates
    const updatedA = makePerson({ activeSilo: 'toan-thu', targetYear: 2028 });
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <HopBanModal
            isOpen={true}
            currentProfile={updatedA}
            initialPartnerProfile={makePerson({ id: 'p-b', fullName: 'Phạm Thảo Vy', gender: 'female' })}
            savedProfiles={[]}
            onClose={vi.fn()}
          />
        </MotionConfig>
      </LazyMotion>,
    );
    expect(siloSelect.value).toBe('toan-thu');
    expect(yearInput.value).toBe('2028');

    fireEvent.change(siloSelect, { target: { value: 'bac-phai-phi-tinh' } });
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    await waitFor(() => expect(hopBanSpy).toHaveBeenCalledTimes(1));
    expect(hopBanSpy.mock.calls[0]![0]).toMatchObject({
      activeSilo: 'bac-phai-phi-tinh',
      targetYear: 2028,
      mode: 'HON_NHAN',
    });

    const reportView = await screen.findByTestId('hopban-report-view');
    expect(reportView.textContent).toContain('Kiếm Phong Kim');
    expect(reportView.textContent).toContain('Vũ Khúc, Thiên Tướng');
    expect(reportView.textContent).toContain('Thái Âm');
    expect(screen.getByTestId('hopban-palace-superposition').textContent).toContain('Dần – Mùi giao hội bổ trợ');
    expect(screen.getByTestId('hopban-bac-phai-analysis').textContent).toContain('Cảnh báo Song Kỵ năm 2027');

    // Grouped Phi Hóa with mode-specific note & impact badge
    const groupAB = screen.getByTestId('hopban-phi-hoa-group-a-to-b');
    const groupBA = screen.getByTestId('hopban-phi-hoa-group-b-to-a');
    expect(groupAB.textContent).toContain('Trong hôn nhân cần tránh áp đặt kỳ vọng lên cung Phu Thê.');
    expect(groupAB.querySelector('.vm-badge-vermilion')?.textContent).toContain('Hóa Kỵ (Thái Dương) → Phu Thê');
    expect(groupBA.textContent).toContain('Thảo Vy phóng Hóa Lộc từ Lai Nhân Cung nhập Nô Bộc của Minh Khang.');
    expect(groupBA.textContent).toContain('Song Kỵ');

    // Switch to Hợp Tác tab -> mode-specific note & neutral badge
    const tablist = screen.getByRole('tablist', { name: 'Chọn góc nhìn Hợp bàn' });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    fireEvent.click(document.getElementById('hopban-tab-HOP_TAC')!);
    expect(groupAB.textContent).toContain('Trong hợp tác thương mại, xung lực Phu Thê không gây cản trở trục công việc.');
    expect(groupAB.querySelector('.vm-badge-vermilion')).toBeNull();

    // Navigate to 4th tab Bạn bè – Đồng nghiệp and verify roving ArrowRight wraps across all 4 tabs
    const friendTab = document.getElementById('hopban-tab-BAN_BE_DONG_NGHIEP')!;
    fireEvent.click(friendTab);
    expect(friendTab.getAttribute('aria-selected')).toBe('true');
    expect(reportView.textContent).toContain('Bạn bè – Đồng nghiệp đạt 91/100 điểm.');
    expect(reportView.textContent).toContain('Cự Môn');

    friendTab.focus();
    fireEvent.keyDown(friendTab, { key: 'ArrowRight' });
    expect(document.getElementById('hopban-tab-HON_NHAN')!.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(document.getElementById('hopban-tab-HON_NHAN'));

    // Zero forbidden developer jargon in rendered UI
    const loweredText = (screen.getByRole('dialog').textContent ?? '').toLowerCase();
    for (const jargon of ['sha-256', 'stratum', 'axiom silo', 'millibits', 'giao thoa bất biến']) {
      expect(loweredText).not.toContain(jargon);
    }
  });

  it('keeps 360px quick-chip single-row scroll strip, responsive score alignment, and inline Thử lại retry CTA on error', async () => {
    const hopBanSpy = vi
      .spyOn(apiClient, 'fetchHopBan')
      .mockRejectedValueOnce(new apiClient.ApiClientError(429, 'RATE_LIMIT', 'Quá giới hạn yêu cầu.'))
      .mockResolvedValueOnce(makeExtendedReport() as never);

    const saved = [
      makePerson({ id: 'sp-1', fullName: 'Trần Nhật Minh' }),
      makePerson({ id: 'sp-2', fullName: 'Ngô Bảo Châu' }),
    ];

    renderModal({ savedProfiles: saved });

    // Quick-profile strip uses single-row horizontal scroll on mobile
    const quickWrap = screen.getByTestId('hopban-quick-profiles');
    const strip = quickWrap.querySelector('div')!;
    expect(strip.className).toContain('flex-nowrap');
    expect(strip.className).toContain('sm:flex-wrap');
    expect(strip.className).toContain('overflow-x-auto');
    const firstChip = screen.getByTestId('hopban-quick-chip-sp-1');
    expect(firstChip.className).toContain('shrink-0');
    expect(firstChip.className).toContain('whitespace-nowrap');

    // First submit fails with 429 -> shows inline retry button
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    const retryBtn = await screen.findByTestId('hopban-retry-btn');
    expect(screen.getByRole('alert').textContent).toContain('Quá giới hạn yêu cầu.');
    expect(retryBtn.className).toContain('min-h-[44px]');
    expect(screen.getByTestId('hopban-swap-ab-btn').className).toContain('min-h-[44px]');
    expect(screen.getByTestId('hopban-b-unknown-hour').closest('label')?.className).toContain('min-h-[44px]');

    // Clicking Thử lại succeeds on 2nd attempt
    fireEvent.click(retryBtn);
    const reportView = await screen.findByTestId('hopban-report-view');
    expect(hopBanSpy).toHaveBeenCalledTimes(2);
    const scoreBlock = reportView.querySelector('.vm-callout-gold .text-left.sm\\:text-right');
    expect(scoreBlock).toBeTruthy();

    // Validation errors (e.g. out-of-range year) are NOT retryable and hide retry CTA
    fireEvent.change(document.getElementById('hopban-year')!, { target: { value: '1800' } });
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    expect(screen.getByRole('alert').textContent).toContain('1950–2080');
    expect(screen.queryByTestId('hopban-retry-btn')).toBeNull();
  });
});
