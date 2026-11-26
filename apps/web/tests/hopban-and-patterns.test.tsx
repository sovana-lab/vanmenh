import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HopBanModal } from '../src/components/HopBanModal';
import { StructuredPatternsPanel } from '../src/components/StructuredPatternsPanel';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebHopBanReport, WebStructuredPatternViewModel } from '../src/types/viewModels';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('StructuredPatternsPanel & HopBanModal UI Verification', () => {
  it('renders 3-tier conditions (required, bonus, breaking) and Định Tạp Cục transit hits', () => {
    const patterns: WebStructuredPatternViewModel[] = [
      {
        id: 'PAT-01',
        nameVi: 'Quân Thần Khánh Hội',
        hanziOriginal: '君臣慶會',
        baseLevel: 'THUONG_CACH',
        effectiveLevel: 'PHA_CACH',
        isBroken: true,
        palaces: ['Mệnh'],
        classicalSource: 'Tử Vi Đẩu Số Toàn Thư',
        conditions: {
          required: ['Tử Vi tọa thủ cung Mệnh', 'Tả Phụ và Hữu Bật đồng hội'],
          bonus: ['Hội thêm Văn Xương / Văn Khúc'],
          breaking: ['Địa Không – Địa Kiếp hội chiếu'],
        },
        descriptionVi: 'Đế tinh đắc quần thần phò tá nhưng cần lưu tâm hao tán.',
        adviceVi: 'Trao quyền cho đội ngũ và lập quỹ dự phòng.',
      },
    ];

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <StructuredPatternsPanel
            patterns={patterns}
            dinhTapReport={{
              targetYear: 2026,
              targetAge: 21,
              allHits: [
                {
                  id: 'DT-08',
                  no: 8,
                  nameVi: 'Khô Mộc Phùng Xuân',
                  hanziOriginal: '枯木逢春',
                  classicalNote: 'Mệnh suy hạn hảo',
                  status: 'verified',
                  unit: 'DAI_HAN',
                  polarity: 'CAT',
                  startAge: 14,
                  endAge: 23,
                  startYear: 2019,
                  endYear: 2028,
                  palaceBranch: 8,
                  palaceBranchVi: 'Thân',
                  palaceName: 'Phụ Mẫu',
                  detailVi: 'Đại hạn gặp cát địa như cây khô gặp mùa xuân.',
                  adviceVi: 'Dồn lực bứt phá trong 10 năm thuận lợi.',
                },
              ],
              activeHits: [
                {
                  id: 'DT-08',
                  no: 8,
                  nameVi: 'Khô Mộc Phùng Xuân',
                  hanziOriginal: '枯木逢春',
                  classicalNote: 'Mệnh suy hạn hảo',
                  status: 'verified',
                  unit: 'DAI_HAN',
                  polarity: 'CAT',
                  startAge: 14,
                  endAge: 23,
                  startYear: 2019,
                  endYear: 2028,
                  palaceBranch: 8,
                  palaceBranchVi: 'Thân',
                  palaceName: 'Phụ Mẫu',
                  detailVi: 'Đại hạn gặp cát địa như cây khô gặp mùa xuân.',
                  adviceVi: 'Dồn lực bứt phá trong 10 năm thuận lợi.',
                },
              ],
            }}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(screen.getByText('Quân Thần Khánh Hội')).toBeTruthy();
    expect(screen.getByText('Bị chiết giảm / Phá cách')).toBeTruthy();
    expect(screen.getByText('Địa Không – Địa Kiếp hội chiếu')).toBeTruthy();
    expect(screen.getByText('Khô Mộc Phùng Xuân')).toBeTruthy();
    expect(screen.getByText('Đang ứng vận hiện tại')).toBeTruthy();
  });

  it('submits HopBanModal and switches between Hợp Hôn and Hợp Tác tabs cleanly', async () => {
    const mockReport: WebHopBanReport = {
      schemaVersion: '1.0.0',
      silo: 'nam-phai',
      targetYear: 2026,
      personA: {
        label: 'Minh Quân',
        gender: 'male',
        lunarYearCanChiVi: 'Giáp Tuất',
        cucNameVi: 'Hỏa lục cục',
        napAmVi: 'Sơn Đầu Hỏa',
        archetypeId: 'TU_PHU_VU_TUONG',
        archetypeLabelVi: 'Tử Phủ Vũ Tướng (Quản trị · Vững chãi)',
        menhBranchVi: 'Dần',
        menhMajorStars: ['Tử Vi', 'Thiên Phủ'],
        phuTheMajorStars: ['Thất Sát'],
        phucDucMajorStars: ['Vũ Khúc'],
        quanLocMajorStars: ['Liêm Trinh', 'Thiên Tướng'],
        taiBachMajorStars: ['Vũ Khúc'],
        dayMasterVi: 'Giáp',
        dayMasterElementVi: 'Mộc',
        dungThanElementVi: 'Thủy',
        hyThanElementVi: 'Mộc',
        activeDaiHanRange: '26–35 tuổi',
        activeDaiHanPalaceName: 'Phúc Đức',
      },
      personB: {
        label: 'Thu Hà',
        gender: 'female',
        lunarYearCanChiVi: 'Đinh Sửu',
        cucNameVi: 'Thủy nhị cục',
        napAmVi: 'Giản Hạ Thủy',
        archetypeId: 'CO_NGUYET_DONG_LUONG',
        archetypeLabelVi: 'Cơ Nguyệt Đồng Lương (Mưu lược · Điềm tĩnh)',
        menhBranchVi: 'Mùi',
        menhMajorStars: ['Thiên Cơ', 'Thiên Lương'],
        phuTheMajorStars: ['Thái Dương'],
        phucDucMajorStars: ['Thiên Đồng'],
        quanLocMajorStars: ['Thái Âm'],
        taiBachMajorStars: ['Thiên Đồng'],
        dayMasterVi: 'Kỷ',
        dayMasterElementVi: 'Thổ',
        dungThanElementVi: 'Hỏa',
        hyThanElementVi: 'Thổ',
        activeDaiHanRange: '22–31 tuổi',
        activeDaiHanPalaceName: 'Phu Thê',
      },
      crossPhiHoaFlights: [
        {
          direction: 'A_TO_B',
          fromPersonLabel: 'Minh Quân',
          toPersonLabel: 'Thu Hà',
          stemIndex: 0,
          stemVi: 'Giáp',
          transform: 'Hóa Lộc',
          starName: 'Liêm Trinh',
          targetBranchIndex: 6,
          targetBranchVi: 'Ngọ',
          targetPalaceName: 'Phúc Đức',
          impact: 'CAT',
          noteVi: 'Minh Quân phóng Hóa Lộc nhập Phúc Đức của Thu Hà.',
        },
      ],
      honNhan: {
        mode: 'HON_NHAN',
        modeLabelVi: 'Hợp Hôn & Tình Duyên Gia Đạo',
        totalScore: 84,
        starRating: 5,
        ratingLabelVi: 'Thiên Tác Tương Thành (Rất Tương Hợp)',
        bondType: 'SONG_LOC_GIAO_DUYEN',
        bondTypeLabelVi: 'Song Lộc Khoa Tương Sinh',
        headlineVi: 'Mối lương duyên đạt 84/100 điểm.',
        pillars: [
          {
            id: 'cot_cach_menh_phuc',
            titleVi: 'Tương Xứng Cốt Cách Mệnh – Thân – Phúc Đức',
            score: 18,
            maxScore: 20,
            verdictVi: 'Đồng điệu & Bổ trợ cao',
            highlightsVi: ['Thế Quân Thần – Mưu Lược bổ trợ lý tưởng.'],
            cautionsVi: [],
          },
        ],
        strengthsVi: ['Thế Quân Thần – Mưu Lược bổ trợ lý tưởng.'],
        frictionPointsVi: [],
        actionableAdviceVi: ['Cùng lập kế hoạch tích sản 3–5 năm.'],
        bestTimingHintVi: 'Thuận lợi giai đoạn 2026–2028.',
      },
      hopTac: {
        mode: 'HOP_TAC',
        modeLabelVi: 'Hợp Tác Kinh Doanh & Đồng Sự',
        totalScore: 78,
        starRating: 4,
        ratingLabelVi: 'Tương Đắc Bền Vững (Khá Tốt)',
        bondType: 'KHOA_LOC_TUONG_TRO',
        bondTypeLabelVi: 'Khoa Lộc Tương Trợ',
        headlineVi: 'Sự phối hợp công việc đạt 78/100 điểm.',
        pillars: [
          {
            id: 'doi_chieu_cung_chuyen_trach',
            titleVi: 'Đối Chiếu Trục Quan – Tài – Cộng Sự',
            score: 21,
            maxScore: 25,
            verdictVi: 'Ứng hợp sâu sắc',
            highlightsVi: ['Trục Quan – Tài ăn khớp hai chiều.'],
            cautionsVi: [],
          },
        ],
        strengthsVi: ['Trục Quan – Tài ăn khớp hai chiều.'],
        frictionPointsVi: [],
        actionableAdviceVi: ['Phân vai rạch ròi theo thế mạnh.'],
        bestTimingHintVi: 'Chốt dự án vào tháng Âm lịch hội Lưu Lộc.',
      },
    };

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(mockReport), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const prof = {
      ...createBlankBirthProfile(),
      fullName: 'Minh Quân',
      hasBirthDate: true,
      year: 1994,
      month: 6,
      day: 18,
    };

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <HopBanModal
            isOpen={true}
            currentProfile={prof}
            savedProfiles={[]}
            onClose={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('hopban-report-view')).toBeTruthy();
    });
    expect(screen.getByText('Mối lương duyên đạt 84/100 điểm.')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Hợp Tác Kinh Doanh/i }));
    expect(screen.getByText('Sự phối hợp công việc đạt 78/100 điểm.')).toBeTruthy();
  });
});
