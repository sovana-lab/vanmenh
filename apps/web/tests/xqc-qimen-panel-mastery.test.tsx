import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import {
  QIMEN_INTENT_OPTIONS,
  QIMEN_JOURNAL_STORAGE_KEY,
  QimenPanel,
  type QimenPresetInput,
} from '../src/components/QimenPanel';
import {
  TrachNhatTab,
  mapTrachNhatActivityToQimenIntent,
  resolveSampleTimeForBranch,
  type TrachNhatQimenHandoffPreset,
} from '../src/components/TrachNhatTab';
import type { BirthProfileState } from '../src/lib/urlState';
import type {
  WebQimenDayScheduleSlot,
  WebQimenIntent,
  WebQimenPalaceAnalysis,
  WebQimenWasmPalace,
  WebThienThoiWithQimenResponse,
} from '../src/types/qimen';

const TRIGRAMS: Record<number, { dir: string; trigram: string; elem: string }> = {
  1: { dir: 'Bắc', trigram: 'Khảm', elem: 'Thủy' },
  2: { dir: 'Tây Nam', trigram: 'Khôn', elem: 'Thổ' },
  3: { dir: 'Đông', trigram: 'Chấn', elem: 'Mộc' },
  4: { dir: 'Đông Nam', trigram: 'Tốn', elem: 'Mộc' },
  5: { dir: 'Trung Cung', trigram: 'Trung', elem: 'Thổ' },
  6: { dir: 'Tây Bắc', trigram: 'Càn', elem: 'Kim' },
  7: { dir: 'Tây', trigram: 'Đoài', elem: 'Kim' },
  8: { dir: 'Đông Bắc', trigram: 'Cấn', elem: 'Thổ' },
  9: { dir: 'Nam', trigram: 'Ly', elem: 'Hỏa' },
};

const INTENT_LABELS: Record<WebQimenIntent, string> = {
  'tong-quat': 'Tổng quát',
  'tong-quan': 'Tổng quan',
  'xuat-hanh': 'Xuất hành · Di chuyển',
  'cau-tai': 'Cầu tài · Giao dịch',
  'cong-danh': 'Công danh · Thi cử · Yết kiến',
  'dam-phan': 'Đàm phán · Thương lượng',
  'ky-ket': 'Ký kết · Hợp đồng',
  'thi-cu': 'Thi cử · Học hành · Công danh',
  'tinh-cam': 'Tình cảm · Giao tế',
  'tim-do': 'Tìm đồ · Mất mát',
  'suc-khoe': 'Nhịp sinh hoạt · Chăm sóc',
};

function makeDaySchedule(selectedBranchIndex = 4): WebQimenDayScheduleSlot[] {
  const branches = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const ranges = [
    '23:00–01:00',
    '01:00–03:00',
    '03:00–05:00',
    '05:00–07:00',
    '07:00–09:00',
    '09:00–11:00',
    '11:00–13:00',
    '13:00–15:00',
    '15:00–17:00',
    '17:00–19:00',
    '19:00–21:00',
    '21:00–23:00',
  ];
  const sampleTimes = [
    '00:30',
    '02:00',
    '04:00',
    '06:00',
    '08:00',
    '10:00',
    '12:00',
    '14:00',
    '16:00',
    '18:00',
    '20:00',
    '22:00',
  ];
  return branches.map((branchVi, idx) => ({
    branchIndex: idx,
    branchVi,
    timeRangeVi: ranges[idx]!,
    sampleTime: sampleTimes[idx]!,
    juLabelVi: 'Dương Độn 6 Cục',
    topDirectionVi: idx === 4 ? 'Tây Nam' : 'Đông Nam',
    topPalace: idx === 4 ? 2 : 4,
    topGateVi: idx === 4 ? 'Sinh Môn' : 'Khai Môn',
    topScore: idx === 6 ? 42 : idx === 4 ? 84 : 66 + (idx % 5),
    tierVi: idx === 6 ? 'Bất Lợi' : idx === 4 ? 'Đại Cát' : 'Cát',
    hasNguBatNgoThoi: idx === 6,
    isSelectedHour: idx === selectedBranchIndex,
  }));
}

function makeRichQimenResponse(opts: {
  intent?: WebQimenIntent;
  selectedBranchIndex?: number;
  withNatal?: boolean;
} = {}): WebThienThoiWithQimenResponse {
  const intent = opts.intent ?? 'tong-quan';
  const selectedBranchIndex = opts.selectedBranchIndex ?? 4;

  const rawPalaces: WebQimenWasmPalace[] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((palace) => {
    const meta = TRIGRAMS[palace]!;
    return {
      palace,
      directionVi: meta.dir,
      trigramVi: meta.trigram,
      elementVi: meta.elem,
      heavenStemIndex: palace === 5 ? null : palace % 9,
      heavenStemVi:
        palace === 5
          ? null
          : palace === 1
            ? 'Đinh'
            : palace === 2
              ? 'Bính'
              : palace === 3
                ? 'Ất'
                : 'Mậu',
      earthStemIndex: palace % 9,
      earthStemVi: palace === 5 ? 'Quý' : 'Kỷ',
      carriedHeavenStemIndex: palace === 1 ? 9 : null,
      carriedHeavenStemVi: palace === 1 ? 'Quý' : null,
      carriedStarId: palace === 1 ? 'thien-cam' : null,
      carriedStarVi: palace === 1 ? 'Thiên Cầm' : null,
      starId: palace === 5 ? null : 'thien-tam',
      starVi: palace === 5 ? null : 'Thiên Tâm',
      starElementVi: palace === 5 ? null : 'Kim',
      gateId: palace === 5 ? null : palace === 2 ? 'sinh-mon' : 'khai-mon',
      gateVi: palace === 5 ? null : palace === 2 ? 'Sinh Môn' : 'Khai Môn',
      gateElementVi: palace === 5 ? null : 'Thổ',
      deityId: palace === 5 ? null : 'truc-phu',
      deityVi: palace === 5 ? null : 'Trực Phù',
      isTrucPhu: palace === 2,
      isTrucSu: palace === 4,
      isMaTinh: palace === 2,
      isTuanKhong: palace === 7,
    };
  });

  const analyzedPalaces: WebQimenPalaceAnalysis[] = rawPalaces
    .filter((p) => p.palace !== 5)
    .map((p) => ({
      palace: p.palace,
      directionVi: p.directionVi,
      trigramVi: p.trigramVi,
      elementVi: p.elementVi,
      heavenStemVi: p.heavenStemVi,
      earthStemVi: p.earthStemVi,
      carriedHeavenStemVi: p.carriedHeavenStemVi,
      carriedStarVi: p.carriedStarVi,
      isCenterCarrier: p.palace === 1,
      starVi: p.starVi,
      gateVi: p.gateVi,
      gateElementVi: p.gateElementVi,
      deityVi: p.deityVi,
      gateRelation: {
        code: 'hoa',
        labelVi: 'Hòa (Tỷ Hòa)',
        polarity: 'cat',
        gateElementVi: 'Thổ',
        palaceElementVi: p.elementVi,
        descriptionVi: 'Cung Môn tương hòa.',
      },
      khacUng: null,
      carriedKhacUng: null,
      khacUngEntries: [],
      lucNghiKichHinh: [],
      isLucNghiKichHinh: false,
      cuuDon: [],
      isNgocNuThuMon: false,
      isTamKyDacSu: false,
      nhapMo: [],
      isTamKyNhapMo: false,
      isThoiCanNhapMo: false,
      hasTamKy: p.palace === 2 || p.palace === 3,
      tamKyStems: p.palace === 2 ? ['Bính'] : p.palace === 3 ? ['Ất'] : [],
      isTuanKhong: p.isTuanKhong,
      isMaTinh: p.isMaTinh,
      isMaXungKhong: false,
      tuanKhongEffect: 'none',
      isTrucPhu: p.isTrucPhu,
      isTrucSu: p.isTrucSu,
      score: p.palace === 2 ? 84 : p.palace === 4 ? 72 : 55,
      polarity: p.palace === 2 || p.palace === 4 ? 'cat' : 'trung',
      tierVi: p.palace === 2 ? 'Đại Cát' : p.palace === 4 ? 'Cát' : 'Bình Hòa',
      reasonsVi: ['Sinh Môn đắc thế'],
    }));

  return {
    solarDate: '2026-06-15',
    lunarDate: '01/05/2026 ÂL',
    canChiYear: 'Bính Ngọ',
    canChiMonth: 'Giáp Ngọ',
    canChiDay: 'Ất Mùi',
    canChiHour: 'Canh Thìn',
    solarTerm: 'Mang Chủng',
    shichenLabel: 'Giờ Thìn (Canh Thìn)',
    yearCanChiVi: 'Bính Ngọ',
    monthCanChiVi: 'Giáp Ngọ',
    dayCanChiVi: 'Ất Mùi',
    hourCanChiVi: 'Canh Thìn',
    solarTermVi: 'Mang Chủng',
    shichenBranch: selectedBranchIndex,
    shichenNameVi: 'Thìn',
    intent,
    qimen: {
      schemaVersion: '1.0',
      digest: 'abc123',
      method: 'chai-bu',
      dunType: 'yang',
      dunTypeVi: 'Dương Độn',
      isYangDun: true,
      isoWallClock: '2026-06-15T08:00:00+07:00',
      juLabelVi: 'Dương Độn 6 Cục',
      juNumber: 6,
      solarTermIndex: 8,
      solarTermVi: 'Mang Chủng',
      yuan: 'middle',
      yuanVi: 'Trung Nguyên',
      xunHead: {
        hiddenStemIndex: 4,
        hiddenStemVi: 'Mậu',
        palace: 6,
        xunIndex: 0,
        xunNameVi: 'Giáp Tuất',
      },
      trucPhu: { originPalace: 6, starId: 'thien-tam', starVi: 'Thiên Tâm', targetPalace: 2 },
      trucSu: { originPalace: 6, gateId: 'khai-mon', gateVi: 'Khai Môn', targetPalace: 4 },
      maTinh: { branch: 2, branchVi: 'Dần', palace: 2 },
      tuanKhong: { branches: [8, 9], branchesVi: ['Thân', 'Dậu'], palaces: [7] },
      pillars: {
        year: { stemIndex: 2, branchIndex: 6, stemVi: 'Bính', branchVi: 'Ngọ', labelVi: 'Bính Ngọ' },
        month: { stemIndex: 0, branchIndex: 6, stemVi: 'Giáp', branchVi: 'Ngọ', labelVi: 'Giáp Ngọ' },
        day: { stemIndex: 1, branchIndex: 7, stemVi: 'Ất', branchVi: 'Mùi', labelVi: 'Ất Mùi' },
        hour: { stemIndex: 6, branchIndex: selectedBranchIndex, stemVi: 'Canh', branchVi: 'Thìn', labelVi: 'Canh Thìn' },
      },
      palaces: rawPalaces,
    },
    qimenAnalysis: {
      intent,
      intentLabelVi: INTENT_LABELS[intent],
      centerPalaceConventionVi: 'Ký Khôn 2',
      centerPalace: {
        palace: 5,
        earthStemVi: 'Quý',
        attachedPalace: 2,
        carrierPalace: 1,
        carrierDirectionVi: 'Bắc',
        carrierTrigramVi: 'Khảm',
        conventionVi: 'Ký Khôn 2',
        noteVi: 'Ký Khôn 2.',
      },
      palaces: analyzedPalaces,
      bestDirections: [
        {
          palace: 2,
          directionVi: 'Tây Nam',
          trigramVi: 'Khôn',
          score: 84,
          polarity: 'cat',
          tierVi: 'Đại Cát',
          gateVi: 'Sinh Môn',
          starVi: 'Thiên Tâm',
          deityVi: 'Trực Phù',
          heavenStemVi: 'Bính',
          earthStemVi: 'Kỷ',
          carriedHeavenStemVi: null,
          gateRelation: null,
          khacUngNamesVi: [],
          cuuDonNamesVi: [],
          isTuanKhong: false,
          isMaXungKhong: false,
          isLucNghiKichHinh: false,
          summaryVi: 'Hướng Tây Nam đại cát.',
        },
      ],
      avoidDirections: [],
      khacUngHighlights: [],
      lucNghiKichHinh: [],
      cuuDonHighlights: [],
      nhapMoHighlights: [],
      structuralPatterns: {
        isPhucNgam: false,
        isPhanNgam: false,
        phucNgamKind: 'none',
        phanNgamKind: 'none',
        isNguBatNgoThoi: false,
        nguBatNgoThoi: { active: false, dayStemVi: 'Ất', hourStemVi: 'Canh', labelVi: null, warningVi: null },
        cuuDon: [],
        ngocNuThuMonPalace: null,
        isThoiCanNhapMo: false,
        thoiCanNhapMoPalace: null,
        nhapMoItems: [],
        labelsVi: [],
        summaryVi: 'Cục thế thông suốt.',
      },
      chuKhachVerdict: {
        dayStemVi: 'Ất',
        dayStemEffectiveVi: 'Ất',
        dayStemPalace: 3,
        dayStemDirectionVi: 'Đông',
        dayStemTrigramVi: 'Chấn',
        dayStemElementVi: 'Mộc',
        hourStemVi: 'Canh',
        hourStemEffectiveVi: 'Canh',
        hourStemPalace: 1,
        hourStemDirectionVi: 'Bắc',
        hourStemTrigramVi: 'Khảm',
        hourStemElementVi: 'Thủy',
        relationCode: 'thoi-sinh-nhat',
        relationLabelVi: 'Thời sinh Nhật',
        postureVi: 'Thuận thế · Việc tự đến thuận lợi, dễ mở khóa',
        summaryVi: 'Thời Can Thủy tại Khảm 1 sinh Nhật Can Mộc tại Chấn 3.',
      },
      natalLinkage: opts.withNatal
        ? {
            yearStemVi: 'Nhâm',
            yearStemEffectiveVi: 'Nhâm',
            yearStemPalace: 4,
            yearStemDirectionVi: 'Đông Nam',
            yearStemTrigramVi: 'Tốn',
            yearStemElementVi: 'Mộc',
            yearStemTierVi: 'Cát',
            yearStemScore: 72,
            dayStemVi: 'Mậu',
            dayStemPalace: 6,
            relationToEventCode: 'thoi-sinh-nhat',
            relationToEventVi: 'Thời Can (Thủy) tương sinh Niên Mệnh (Mộc) — thuận triển khai.',
            relationToTopDirectionVi: 'Niên Mệnh hài hòa với phương ưu tiên.',
            baziDungThanElement: 'Thổ',
            dungThanAlignmentVi: 'Hợp Dụng Thần Bát Tự (Thổ): hướng Tây Nam (Khôn) bổ trợ trực tiếp.',
            summaryVi: 'Niên Mệnh Can Nhâm lạc cung Tốn 4 (Đông Nam).',
          }
        : null,
      directionalAdviceVi: 'Ưu tiên hướng Tây Nam.',
    },
    daySchedule: makeDaySchedule(selectedBranchIndex),
  };
}

function makeSyntheticProfile(): BirthProfileState {
  return {
    id: 'synthetic-vm2',
    fullName: 'Trần Văn Minh',
    gender: 'male',
    year: 1992,
    month: 5,
    day: 14,
    hour: 9,
    minute: 30,
    inputCalendarType: 'solar',
    lunarYear: 1992,
    lunarMonth: 4,
    lunarDay: 12,
    lunarIsLeapMonth: false,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: 'Hà Nội',
    currentLocation: 'Đà Nẵng',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'tech',
    hasBirthDate: true,
    hasBirthTime: true,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('XQC VM-2 QimenPanel Mastery & TrachNhatTab 1-Click Handoff', () => {
  it('enforces zero <Sparkles> icons, clean <h1> landmark hierarchy, zero MutationObserver, and zero PII in owned components', () => {
    const qimenSrc = readFileSync(resolve(__dirname, '../src/components/QimenPanel.tsx'), 'utf8');
    const tnSrc = readFileSync(resolve(__dirname, '../src/components/TrachNhatTab.tsx'), 'utf8');

    expect(qimenSrc).not.toContain('Sparkles');
    expect(qimenSrc).not.toMatch(/MutationObserver/);
    expect(qimenSrc).not.toMatch(/shared\/engine\//);
    expect(qimenSrc).not.toContain('2006-08-31');
    expect(qimenSrc).not.toContain('Nguyễn Thanh Thế');

    expect(tnSrc).not.toContain('2006-08-31');
    expect(tnSrc).not.toContain('Nguyễn Thanh Thế');
    expect(qimenSrc).toContain('<h1 id="qimen-panel-heading"');
    expect(tnSrc).toContain('<h1 id="trach-nhat-heading"');
  });

  it('renders Natal Linkage, 12-Canh-Giờ Scrubber, Chủ–Khách Card, palace role badges, and refreshes immediately on intent & hour clicks (P1 fix)', async () => {
    const capturedBodies: Record<string, unknown>[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      capturedBodies.push(body);
      const intent = (body.intent as WebQimenIntent | undefined) ?? 'tong-quan';
      const selectedBranchIndex = body.time === '14:00' ? 7 : 4;
      return new Response(
        JSON.stringify(
          makeRichQimenResponse({
            intent,
            selectedBranchIndex,
            withNatal: typeof body.natalYearStemIndex === 'number',
          }),
        ),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    render(
      <QimenPanel
        defaultLocation="Đà Nẵng"
        natalYearStemIndex={8}
        natalDayStemIndex={4}
        baziDungThanElement="Thổ"
        natalLabelVi="Nhâm Thân 1992"
      />,
    );

    // Heading is clean <h1>
    const heading = screen.getByRole('heading', { level: 1, name: /An Bàn Kỳ Môn/i });
    expect(heading.id).toBe('qimen-panel-heading');

    // Initial request passes includeDaySchedule: true + natal props
    await screen.findByTestId('qimen-day-schedule');
    expect(capturedBodies).toHaveLength(1);
    expect(capturedBodies[0]!.includeDaySchedule).toBe(true);
    expect(capturedBodies[0]!.natalYearStemIndex).toBe(8);
    expect(capturedBodies[0]!.natalDayStemIndex).toBe(4);
    expect(capturedBodies[0]!.baziDungThanElement).toBe('Thổ');

    // Natal Linkage banner, Chủ–Khách card, and 12 bi-hour scrubber render
    const natalCard = screen.getByTestId('qimen-natal-linkage');
    expect(natalCard.textContent).toContain('Niên Mệnh Can Nhâm');
    expect(natalCard.textContent).toContain('Nhâm Thân 1992');
    expect(natalCard.textContent).toContain('Hợp Dụng Thần Bát Tự (Thổ)');

    const chuKhachCard = screen.getByTestId('qimen-chu-khach-card');
    expect(chuKhachCard.textContent).toContain('Thời sinh Nhật');
    expect(chuKhachCard.textContent).toContain('Can Ất');
    expect(chuKhachCard.textContent).toContain('Can Canh');

    // 3×3 grid badges for Niên Mệnh (4), Nhật Can (3), Thời Can (1) + zero truncate
    expect(screen.getByTestId('qimen-palace-4').textContent).toContain('Niên Mệnh');
    expect(screen.getByTestId('qimen-palace-3').textContent).toContain('Nhật Can');
    expect(screen.getByTestId('qimen-palace-1').textContent).toContain('Thời Can');
    expect(screen.getByTestId('qimen-palace-4').innerHTML).not.toContain('truncate');

    // All 12 bi-hour scrubber buttons + Ngũ Bất Ngộ warning on Giờ Ngọ (index 6)
    const scheduleEl = screen.getByTestId('qimen-day-schedule');
    for (let i = 0; i < 12; i += 1) {
      expect(within(scheduleEl).getByTestId(`qimen-hour-slot-${i}`)).toBeTruthy();
    }
    expect(screen.getByTestId('qimen-hour-slot-6').textContent).toContain('Ngũ Bất Ngộ');

    // P1 Audit Fix: clicking intent chip ('Tình cảm') IMMEDIATELY fetches and updates quick-read box!
    expect(QIMEN_INTENT_OPTIONS.some((o) => o.id === 'tinh-cam')).toBe(true);
    expect(QIMEN_INTENT_OPTIONS.some((o) => o.id === 'tim-do')).toBe(true);
    expect(QIMEN_INTENT_OPTIONS.some((o) => o.id === 'suc-khoe')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Tình cảm' }));
    await waitFor(() => expect(capturedBodies).toHaveLength(2));
    expect(capturedBodies[1]!.intent).toBe('tinh-cam');
    await waitFor(() => {
      expect(screen.getByTestId('qimen-quick-read-box').textContent).toContain('Tình cảm · Giao tế');
    });

    // Clicking a bi-hour scrubber slot (Giờ Mùi, index 7 -> 14:00) immediately updates time & fetches!
    fireEvent.click(screen.getByTestId('qimen-hour-slot-7'));
    await waitFor(() => expect(capturedBodies).toHaveLength(3));
    expect(capturedBodies[2]!.time).toBe('14:00');
    expect((screen.getByLabelText(/Giờ lập bàn/i) as HTMLInputElement).value).toBe('14:00');
  });

  it('reacts cleanly to preset updates, copies structured report, and saves/replays/deletes Nhật Ký Kỳ Môn in localStorage', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const capturedBodies: Record<string, unknown>[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
      capturedBodies.push(body);
      return new Response(
        JSON.stringify(
          makeRichQimenResponse({
            intent: (body.intent as WebQimenIntent | undefined) ?? 'tong-quan',
          }),
        ),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });

    const firstPreset: QimenPresetInput = {
      date: '2026-06-15',
      time: '08:00',
      location: 'Đà Nẵng',
      intent: 'ky-ket',
      note: 'Ký hợp đồng thuê văn phòng',
    };

    const { rerender } = render(<QimenPanel preset={firstPreset} />);
    await screen.findByTestId('qimen-loshu-grid');
    expect(capturedBodies).toHaveLength(1);
    expect(capturedBodies[0]).toMatchObject({
      date: '2026-06-15',
      time: '08:00',
      location: 'Đà Nẵng',
      intent: 'ky-ket',
    });
    expect((screen.getByTestId('qimen-note-input') as HTMLInputElement).value).toBe(
      'Ký hợp đồng thuê văn phòng',
    );

    // Copy report includes Chủ–Khách, Cục, and Inquiry Note
    fireEvent.click(screen.getByTestId('qimen-copy-report-btn'));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const copied = String(writeText.mock.calls[0]![0]);
    expect(copied).toContain('BÁO CÁO KỲ MÔN ĐỘN GIÁP');
    expect(copied).toContain('Ký hợp đồng thuê văn phòng');
    expect(copied).toContain('Chủ – Khách (Thời sinh Nhật)');
    expect(copied).toContain('Hướng Tây Nam');

    // Save to localStorage journal
    fireEvent.click(screen.getByTestId('qimen-save-journal-btn'));
    const journalSec = screen.getByTestId('qimen-journal-section');
    expect(journalSec.textContent).toContain('Nhật Ký Kỳ Môn Cục Bộ (1)');
    expect(journalSec.textContent).toContain('Ký hợp đồng thuê văn phòng');
    expect(JSON.parse(window.localStorage.getItem(QIMEN_JOURNAL_STORAGE_KEY) ?? '[]')).toHaveLength(1);

    // Rerender with a new preset -> immediately fetches new time/intent
    rerender(
      <QimenPanel
        preset={{
          date: '2026-06-20',
          time: '14:00',
          location: 'Huế',
          intent: 'xuat-hanh',
          note: 'Công tác miền Trung',
        }}
      />,
    );
    await waitFor(() => expect(capturedBodies).toHaveLength(2));
    expect(capturedBodies[1]).toMatchObject({
      date: '2026-06-20',
      time: '14:00',
      location: 'Huế',
      intent: 'xuat-hanh',
    });

    // Replay saved journal entry restores 2026-06-15 08:00 Đà Nẵng and fetches!
    fireEvent.click(within(journalSec).getByRole('button', { name: /Mở lại/i }));
    await waitFor(() => expect(capturedBodies).toHaveLength(3));
    expect(capturedBodies[2]).toMatchObject({
      date: '2026-06-15',
      time: '08:00',
      location: 'Đà Nẵng',
      intent: 'ky-ket',
    });

    // Delete journal entry removes it cleanly from state & localStorage
    fireEvent.click(within(journalSec).getByRole('button', { name: /Xóa/i }));
    expect(journalSec.textContent).toContain('Nhật Ký Kỳ Môn Cục Bộ (0)');
    expect(JSON.parse(window.localStorage.getItem(QIMEN_JOURNAL_STORAGE_KEY) ?? '[]')).toHaveLength(0);
  });

  it('TrachNhatTab: exposes accessible 1-click "Mở Kỳ Môn giờ này" handoff with accurate intent mapping and <h1> landmark', async () => {
    // Pure helper unit checks
    expect(mapTrachNhatActivityToQimenIntent('ky-hop-dong')).toBe('ky-ket');
    expect(mapTrachNhatActivityToQimenIntent('cuoi-hoi')).toBe('tinh-cam');
    expect(mapTrachNhatActivityToQimenIntent('khai-truong')).toBe('cau-tai');
    expect(mapTrachNhatActivityToQimenIntent('giao-dich')).toBe('cau-tai');
    expect(mapTrachNhatActivityToQimenIntent('xuat-hanh')).toBe('xuat-hanh');
    expect(mapTrachNhatActivityToQimenIntent('tong-quat')).toBe('tong-quan');
    expect(resolveSampleTimeForBranch(0)).toBe('00:30');
    expect(resolveSampleTimeForBranch(4)).toBe('08:00');
    expect(resolveSampleTimeForBranch(11)).toBe('22:00');

    const mockDay = {
      date: '2026-06-10',
      epochDay: 20614,
      jdn: 2461202,
      lunarDate: { year: 2026, month: 4, day: 25, isLeapMonth: false, labelVi: '25/04/2026 ÂL' },
      solarTermVi: 'Mang Chủng',
      canChiYear: 'Bính Ngọ',
      canChiMonth: 'Giáp Ngọ',
      canChiDay: 'Canh Mão',
      dayStemIndex: 6,
      truc12: {
        index: 8,
        id: 'thanh',
        nameVi: 'Thành',
        hanZi: '成',
        rating: 'CAT' as const,
        isNguyetPha: false,
        summaryVi: 'Cát nhật thành tựu.',
      },
      tu28: {
        index: 0,
        nameVi: 'Giác',
        hanZi: '角',
        fullNameVi: 'Giác Mộc Giao',
        elementVi: 'Mộc',
        quadrantVi: 'Đông Phương Thanh Long',
        rating: 'CAT' as const,
        summaryVi: 'Cát tú.',
      },
      hoangDaoDay: true,
      hoangDaoGodIndex: 0,
      hoangDaoGodVi: 'Thanh Long',
      hoangDaoHours: [
        {
          branchIndex: 4,
          branchVi: 'Thìn',
          canChiVi: 'Canh Thìn',
          timeRange: '07:00–09:00',
          godVi: 'Ngọc Đường',
          isPersonalClash: false,
        },
        {
          branchIndex: 7,
          branchVi: 'Mùi',
          canChiVi: 'Quý Mùi',
          timeRange: '13:00–15:00',
          godVi: 'Thanh Long',
          isPersonalClash: false,
        },
      ],
      taboos: [] as string[],
      score: 88,
      tierVi: 'Đại Cát' as const,
      clashReasons: [] as string[],
      auspiciousReasons: ['Ngày Hoàng Đạo'],
    };

    const mockReport = {
      sha256: 'b'.repeat(64),
      basis: 'SOLAR_TERM_MONTH' as const,
      calendarMode: 'VN_HISTORICAL' as const,
      location: 'Đà Nẵng',
      startDate: '2026-06-10',
      endDate: '2026-06-10',
      activity: 'ky-hop-dong' as const,
      personalized: true,
      totalDaysEvaluated: 1,
      days: [mockDay],
      topDays: [mockDay],
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      new Response(JSON.stringify(mockReport), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const receivedPresets: TrachNhatQimenHandoffPreset[] = [];
    render(
      <TrachNhatTab
        profile={makeSyntheticProfile()}
        onOpenQimenAt={(preset) => receivedPresets.push(preset)}
      />,
    );

    // Heading is clean <h1>
    const h1 = screen.getByRole('heading', { level: 1, name: /Chọn Ngày Tốt Theo Bản Mệnh/i });
    expect(h1.id).toBe('trach-nhat-heading');

    await screen.findByTestId('trach-nhat-day-2026-06-10');

    // Switch activity to "Ký hợp đồng" and add a note
    fireEvent.click(screen.getByRole('button', { name: 'Ký hợp đồng' }));
    const noteInput = screen.getByTestId('trach-nhat-ceremony-note-input') as HTMLInputElement;
    fireEvent.change(noteInput, { target: { value: 'Ký hợp đồng phân phối' } });

    const handoffBtn = await screen.findByTestId('trach-nhat-open-qimen-2026-06-10-4');
    expect(handoffBtn.textContent).toContain('Mở Kỳ Môn giờ này');
    expect(handoffBtn.className).toContain('min-h-[44px]');

    fireEvent.click(handoffBtn);
    expect(receivedPresets).toHaveLength(1);
    expect(receivedPresets[0]).toEqual({
      date: '2026-06-10',
      time: '08:00',
      location: 'Đà Nẵng',
      intent: 'ky-ket',
      note: 'Ký hợp đồng phân phối · Giờ Thìn (07:00–09:00)',
    });
  });
});
