import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QimenPanel, LO_SHU_GRID_ORDER, QIMEN_INTENT_OPTIONS } from '../components/QimenPanel';
import { ExtendedToolsTab } from '../components/expert/ExtendedToolsTab';
import { createBlankBirthProfile } from '../lib/urlState';
import type { WebThienThoiWithQimenResponse } from '../types/qimen';

function makeMockQimenResponse(options?: {
  nguBatNgoThoi?: boolean;
}): WebThienThoiWithQimenResponse {
  const isNgu = options?.nguBatNgoThoi ?? false;
  return {
    solarDate: isNgu ? '2026-06-19' : '2026-06-15',
    lunarDate: isNgu ? '05/05/2026' : '01/05/2026',
    canChiYear: 'Bính Ngọ',
    canChiMonth: 'Giáp Ngọ',
    canChiDay: isNgu ? 'Giáp Tý' : 'Canh Thân',
    canChiHour: isNgu ? 'Canh Ngọ' : 'Nhâm Ngọ',
    solarTerm: 'Mang Chủng',
    shichenLabel: isNgu ? 'Giờ Ngọ (Canh Ngọ)' : 'Giờ Ngọ (Nhâm Ngọ)',
    yearCanChiVi: 'Bính Ngọ',
    monthCanChiVi: 'Giáp Ngọ',
    dayCanChiVi: isNgu ? 'Giáp Tý' : 'Canh Thân',
    hourCanChiVi: isNgu ? 'Canh Ngọ' : 'Nhâm Ngọ',
    solarTermVi: 'Mang Chủng',
    shichenBranch: 6,
    shichenNameVi: 'Ngọ',
    intent: 'tong-quan',
    qimen: {
      schemaVersion: '1.0',
      digest: 'abc123def456',
      method: 'chai_bu',
      dunType: 'yang',
      dunTypeVi: 'Dương Độn',
      isYangDun: true,
      isoWallClock: '2026-06-15T10:55:00+07:00',
      juLabelVi: isNgu ? 'Dương Độn 6 Cục' : 'Dương Độn 9 Cục',
      juNumber: isNgu ? 6 : 9,
      solarTermIndex: 5,
      solarTermVi: 'Mang Chủng',
      yuan: 'lower',
      yuanVi: isNgu ? 'Thượng Nguyên' : 'Hạ Nguyên',
      xunHead: {
        hiddenStemIndex: 5,
        hiddenStemVi: 'Kỷ',
        palace: 1,
        xunIndex: 1,
        xunNameVi: 'Giáp Tuất',
      },
      trucPhu: { originPalace: 1, starId: 'thien-bong', starVi: 'Thiên Bồng', targetPalace: 4 },
      trucSu: { originPalace: 1, gateId: 'huu-mon', gateVi: 'Hưu Môn', targetPalace: 9 },
      maTinh: { branch: 8, branchVi: 'Thân', palace: 2 },
      tuanKhong: { branches: [8, 9], branchesVi: ['Thân', 'Dậu'], palaces: [2, 7] },
      pillars: {
        year: { stemIndex: 2, branchIndex: 6, stemVi: 'Bính', branchVi: 'Ngọ', labelVi: 'Bính Ngọ' },
        month: { stemIndex: 0, branchIndex: 6, stemVi: 'Giáp', branchVi: 'Ngọ', labelVi: 'Giáp Ngọ' },
        day: isNgu
          ? { stemIndex: 0, branchIndex: 0, stemVi: 'Giáp', branchVi: 'Tý', labelVi: 'Giáp Tý' }
          : { stemIndex: 6, branchIndex: 8, stemVi: 'Canh', branchVi: 'Thân', labelVi: 'Canh Thân' },
        hour: isNgu
          ? { stemIndex: 6, branchIndex: 6, stemVi: 'Canh', branchVi: 'Ngọ', labelVi: 'Canh Ngọ' }
          : { stemIndex: 8, branchIndex: 6, stemVi: 'Nhâm', branchVi: 'Ngọ', labelVi: 'Nhâm Ngọ' },
      },
      palaces: [
        {
          palace: 1,
          directionVi: 'Bắc',
          trigramVi: 'Khảm',
          elementVi: 'Thủy',
          heavenStemIndex: 6,
          heavenStemVi: 'Canh',
          earthStemIndex: 5,
          earthStemVi: 'Kỷ',
          carriedHeavenStemIndex: 9,
          carriedHeavenStemVi: 'Quý',
          carriedStarId: 'thien-cam',
          carriedStarVi: 'Thiên Cầm',
          starId: 'thien-nhue',
          starVi: 'Thiên Nhuế',
          starElementVi: 'Thổ',
          gateId: 'canh-mon',
          gateVi: 'Cảnh Môn',
          gateElementVi: 'Hỏa',
          deityId: 'huyen-vu',
          deityVi: 'Huyền Vũ',
          isTrucPhu: false,
          isTrucSu: false,
          isMaTinh: false,
          isTuanKhong: false,
        },
        {
          palace: 2,
          directionVi: 'Tây Nam',
          trigramVi: 'Khôn',
          elementVi: 'Thổ',
          heavenStemIndex: 7,
          heavenStemVi: 'Tân',
          earthStemIndex: 6,
          earthStemVi: 'Canh',
          carriedHeavenStemIndex: null,
          carriedHeavenStemVi: null,
          carriedStarId: null,
          carriedStarVi: null,
          starId: 'thien-xung',
          starVi: 'Thiên Xung',
          starElementVi: 'Mộc',
          gateId: 'sinh-mon',
          gateVi: 'Sinh Môn',
          gateElementVi: 'Thổ',
          deityId: 'thai-am',
          deityVi: 'Thái Âm',
          isTrucPhu: false,
          isTrucSu: false,
          isMaTinh: true,
          isTuanKhong: true,
        },
        {
          palace: 3,
          directionVi: 'Đông',
          trigramVi: 'Chấn',
          elementVi: 'Mộc',
          heavenStemIndex: 3,
          heavenStemVi: 'Đinh',
          earthStemIndex: 7,
          earthStemVi: 'Tân',
          carriedHeavenStemIndex: null,
          carriedHeavenStemVi: null,
          carriedStarId: null,
          carriedStarVi: null,
          starId: 'thien-tam',
          starVi: 'Thiên Tâm',
          starElementVi: 'Kim',
          gateId: 'kinh-mon',
          gateVi: 'Kinh Môn',
          gateElementVi: 'Kim',
          deityId: 'cuu-thien',
          deityVi: 'Cửu Thiên',
          isTrucPhu: false,
          isTrucSu: false,
          isMaTinh: false,
          isTuanKhong: false,
        },
        {
          palace: 4,
          directionVi: 'Đông Nam',
          trigramVi: 'Tốn',
          elementVi: 'Mộc',
          heavenStemIndex: 5,
          heavenStemVi: 'Kỷ',
          earthStemIndex: 8,
          earthStemVi: 'Nhâm',
          carriedHeavenStemIndex: null,
          carriedHeavenStemVi: null,
          carriedStarId: null,
          carriedStarVi: null,
          starId: 'thien-bong',
          starVi: 'Thiên Bồng',
          starElementVi: 'Thủy',
          gateId: 'khai-mon',
          gateVi: 'Khai Môn',
          gateElementVi: 'Kim',
          deityId: 'truc-phu',
          deityVi: 'Trực Phù',
          isTrucPhu: true,
          isTrucSu: false,
          isMaTinh: false,
          isTuanKhong: false,
        },
        {
          palace: 5,
          directionVi: 'Trung Cung',
          trigramVi: 'Trung',
          elementVi: 'Thổ',
          heavenStemIndex: null,
          heavenStemVi: null,
          earthStemIndex: 9,
          earthStemVi: 'Quý',
          carriedHeavenStemIndex: null,
          carriedHeavenStemVi: null,
          carriedStarId: null,
          carriedStarVi: null,
          starId: null,
          starVi: null,
          starElementVi: null,
          gateId: null,
          gateVi: null,
          gateElementVi: null,
          deityId: null,
          deityVi: null,
          isTrucPhu: false,
          isTrucSu: false,
          isMaTinh: false,
          isTuanKhong: false,
        },
        {
          palace: 6,
          directionVi: 'Tây Bắc',
          trigramVi: 'Càn',
          elementVi: 'Kim',
          heavenStemIndex: 4,
          heavenStemVi: 'Mậu',
          earthStemIndex: 3,
          earthStemVi: 'Đinh',
          carriedHeavenStemIndex: null,
          carriedHeavenStemVi: null,
          carriedStarId: null,
          carriedStarVi: null,
          starId: 'thien-anh',
          starVi: 'Thiên Anh',
          starElementVi: 'Hỏa',
          gateId: 'do-mon',
          gateVi: 'Đỗ Môn',
          gateElementVi: 'Mộc',
          deityId: 'bach-ho',
          deityVi: 'Bạch Hổ',
          isTrucPhu: false,
          isTrucSu: false,
          isMaTinh: false,
          isTuanKhong: false,
        },
        {
          palace: 7,
          directionVi: 'Tây',
          trigramVi: 'Đoài',
          elementVi: 'Kim',
          heavenStemIndex: 8,
          heavenStemVi: 'Nhâm',
          earthStemIndex: 2,
          earthStemVi: 'Bính',
          carriedHeavenStemIndex: null,
          carriedHeavenStemVi: null,
          carriedStarId: null,
          carriedStarVi: null,
          starId: 'thien-phu',
          starVi: 'Thiên Phụ',
          starElementVi: 'Mộc',
          gateId: 'thuong-mon',
          gateVi: 'Thương Môn',
          gateElementVi: 'Mộc',
          deityId: 'luc-hop',
          deityVi: 'Lục Hợp',
          isTrucPhu: false,
          isTrucSu: false,
          isMaTinh: false,
          isTuanKhong: true,
        },
        {
          palace: 8,
          directionVi: 'Đông Bắc',
          trigramVi: 'Cấn',
          elementVi: 'Thổ',
          heavenStemIndex: 2,
          heavenStemVi: 'Bính',
          earthStemIndex: 1,
          earthStemVi: 'Ất',
          carriedHeavenStemIndex: null,
          carriedHeavenStemVi: null,
          carriedStarId: null,
          carriedStarVi: null,
          starId: 'thien-tru',
          starVi: 'Thiên Trụ',
          starElementVi: 'Kim',
          gateId: 'tu-mon',
          gateVi: 'Tử Môn',
          gateElementVi: 'Thổ',
          deityId: 'cuu-dia',
          deityVi: 'Cửu Địa',
          isTrucPhu: false,
          isTrucSu: false,
          isMaTinh: false,
          isTuanKhong: false,
        },
        {
          palace: 9,
          directionVi: 'Nam',
          trigramVi: 'Ly',
          elementVi: 'Hỏa',
          heavenStemIndex: 1,
          heavenStemVi: 'Ất',
          earthStemIndex: 4,
          earthStemVi: 'Mậu',
          carriedHeavenStemIndex: null,
          carriedHeavenStemVi: null,
          carriedStarId: null,
          carriedStarVi: null,
          starId: 'thien-nham',
          starVi: 'Thiên Nhậm',
          starElementVi: 'Thổ',
          gateId: 'huu-mon',
          gateVi: 'Hưu Môn',
          gateElementVi: 'Thủy',
          deityId: 'dang-xa',
          deityVi: 'Đằng Xà',
          isTrucPhu: false,
          isTrucSu: true,
          isMaTinh: false,
          isTuanKhong: false,
        },
      ],
    },
    qimenAnalysis: {
      intent: 'tong-quan',
      intentLabelVi: 'Tổng quan',
      centerPalaceConventionVi: 'Ký Khôn 2',
      centerPalace: {
        palace: 5,
        earthStemVi: 'Quý',
        attachedPalace: 2,
        carrierPalace: 1,
        carrierDirectionVi: 'Bắc',
        carrierTrigramVi: 'Khảm',
        conventionVi: 'Ký Khôn 2',
        noteVi: 'Trung Cung 5 theo phái Ký Khôn 2: Thiên Cầm phụ Thiên Nhuế tại Khảm 1.',
      },
      palaces: [1, 2, 3, 4, 6, 7, 8, 9].map((pal) => ({
        palace: pal,
        directionVi:
          ({ 1: 'Bắc', 2: 'Tây Nam', 3: 'Đông', 4: 'Đông Nam', 6: 'Tây Bắc', 7: 'Tây', 8: 'Đông Bắc', 9: 'Nam' } as Record<number, string>)[pal]!,
        trigramVi:
          ({ 1: 'Khảm', 2: 'Khôn', 3: 'Chấn', 4: 'Tốn', 6: 'Càn', 7: 'Đoài', 8: 'Cấn', 9: 'Ly' } as Record<number, string>)[pal]!,
        elementVi: pal === 2 || pal === 8 ? 'Thổ' : pal === 1 ? 'Thủy' : pal === 9 ? 'Hỏa' : pal === 3 || pal === 4 ? 'Mộc' : 'Kim',
        heavenStemVi: pal === 2 ? 'Tân' : pal === 4 ? 'Kỷ' : pal === 9 ? 'Ất' : 'Mậu',
        earthStemVi: pal === 2 ? 'Canh' : pal === 4 ? 'Nhâm' : pal === 9 ? 'Mậu' : 'Đinh',
        carriedHeavenStemVi: pal === 1 ? 'Quý' : null,
        carriedStarVi: pal === 1 ? 'Thiên Cầm' : null,
        isCenterCarrier: pal === 1,
        starVi: pal === 2 ? 'Thiên Xung' : pal === 4 ? 'Thiên Bồng' : pal === 9 ? 'Thiên Nhậm' : 'Thiên Tâm',
        gateVi: pal === 2 ? 'Sinh Môn' : pal === 4 ? 'Khai Môn' : pal === 9 ? 'Hưu Môn' : 'Cảnh Môn',
        gateElementVi: 'Thổ',
        deityVi: pal === 2 ? 'Thái Âm' : pal === 4 ? 'Trực Phù' : 'Cửu Thiên',
        gateRelation: {
          code: 'hoa',
          labelVi: 'Hòa',
          polarity: 'cat',
          gateElementVi: 'Thổ',
          palaceElementVi: 'Thổ',
          descriptionVi: 'Cung Môn tỷ hòa.',
        },
        khacUng: {
          source: 'heaven',
          pair: pal === 9 ? 'Ất+Mậu' : 'Mậu+Đinh',
          heavenStem: pal === 9 ? 'Ất' : 'Mậu',
          earthStem: pal === 9 ? 'Mậu' : 'Đinh',
          nameVi: pal === 9 ? 'Lợi Âm Hại Dương' : 'Thanh Long Diệu Minh',
          polarity: 'cat',
          scoreDelta: 9,
          meaningVi: 'Cát cách hỗ trợ phương vị.',
        },
        carriedKhacUng: null,
        khacUngEntries: [],
        lucNghiKichHinh:
          pal === 4
            ? [
                {
                  palace: 4,
                  directionVi: 'Đông Nam',
                  trigramVi: 'Tốn',
                  stemVi: 'Nhâm',
                  source: 'heaven',
                  xunVi: 'Giáp Thìn Nhâm',
                  warningVi: 'Lục Nghi Kích Hình tại Tốn 4.',
                },
              ]
            : [],
        isLucNghiKichHinh: pal === 4,
        cuuDon:
          pal === 2
            ? [
                {
                  id: 'thien-don',
                  nameVi: 'Thiên Độn',
                  palace: 2,
                  directionVi: 'Tây Nam',
                  trigramVi: 'Khôn',
                  source: 'heaven',
                  basisVi: 'Thiên Bính + Địa Đinh + Sinh Môn',
                  meaningVi: 'Đại cát cách trong Cửu Độn.',
                  scoreDelta: 9,
                },
              ]
            : [],
        isNgocNuThuMon: false,
        isTamKyDacSu: pal === 9,
        nhapMo:
          pal === 6
            ? [
                {
                  kind: 'tam-ky-nhap-mo',
                  palace: 6,
                  directionVi: 'Tây Bắc',
                  trigramVi: 'Càn',
                  stemVi: 'Bính',
                  source: 'heaven',
                  tombBranchVi: 'Tuất (Càn 6)',
                  warningVi: 'Tam Kỳ Nhập Mộ tại Càn 6.',
                },
              ]
            : [],
        isTamKyNhapMo: pal === 6,
        isThoiCanNhapMo: false,
        hasTamKy: pal === 9,
        tamKyStems: pal === 9 ? ['Ất'] : [],
        isTuanKhong: pal === 2 || pal === 7,
        isMaTinh: pal === 2,
        isMaXungKhong: pal === 2,
        tuanKhongEffect: pal === 2 ? 'ma-xung-khong' : pal === 7 ? 'hung-khong-tac-cat' : 'none',
        isTrucPhu: pal === 4,
        isTrucSu: pal === 9,
        score: pal === 2 ? 78 : pal === 9 ? 71 : pal === 4 ? 62 : 42,
        polarity: pal === 2 || pal === 9 ? 'cat' : pal === 4 ? 'trung' : 'hung',
        tierVi: pal === 2 || pal === 9 ? 'Cát' : pal === 4 ? 'Bình Hòa' : 'Bất Lợi',
        reasonsVi: ['Sinh Môn cát môn'],
      })),
      bestDirections: [
        {
          palace: 2,
          directionVi: 'Tây Nam',
          trigramVi: 'Khôn',
          score: 78,
          polarity: 'cat',
          tierVi: 'Cát',
          gateVi: 'Sinh Môn',
          starVi: 'Thiên Xung',
          deityVi: 'Thái Âm',
          heavenStemVi: 'Tân',
          earthStemVi: 'Canh',
          carriedHeavenStemVi: null,
          gateRelation: null,
          khacUngNamesVi: ['Bạch Hổ Xuất Lực'],
          cuuDonNamesVi: ['Thiên Độn'],
          isTuanKhong: true,
          isMaXungKhong: true,
          isLucNghiKichHinh: false,
          summaryVi: 'Hướng Tây Nam (Cung Khôn, Cát · 78 điểm): Sinh Môn hội Thái Âm và Mã Xung Không.',
        },
        {
          palace: 9,
          directionVi: 'Nam',
          trigramVi: 'Ly',
          score: 71,
          polarity: 'cat',
          tierVi: 'Cát',
          gateVi: 'Hưu Môn',
          starVi: 'Thiên Nhậm',
          deityVi: 'Đằng Xà',
          heavenStemVi: 'Ất',
          earthStemVi: 'Mậu',
          carriedHeavenStemVi: null,
          gateRelation: null,
          khacUngNamesVi: ['Lợi Âm Hại Dương'],
          cuuDonNamesVi: [],
          isTuanKhong: false,
          isMaXungKhong: false,
          isLucNghiKichHinh: false,
          summaryVi: 'Hướng Nam (Cung Ly, Cát · 71 điểm): Hưu Môn hội Trực Sử và Ất Kỳ.',
        },
      ],
      avoidDirections: [
        {
          palace: 8,
          directionVi: 'Đông Bắc',
          trigramVi: 'Cấn',
          score: 32,
          polarity: 'hung',
          tierVi: 'Bất Lợi',
          gateVi: 'Tử Môn',
          starVi: 'Thiên Trụ',
          deityVi: 'Cửu Địa',
          heavenStemVi: 'Bính',
          earthStemVi: 'Ất',
          carriedHeavenStemVi: null,
          gateRelation: null,
          khacUngNamesVi: [],
          cuuDonNamesVi: [],
          isTuanKhong: false,
          isMaXungKhong: false,
          isLucNghiKichHinh: false,
          summaryVi: 'Hướng Đông Bắc (Cung Cấn, Bất Lợi · 32 điểm): Tử Môn bất lợi.',
        },
      ],
      khacUngHighlights: [],
      lucNghiKichHinh: [],
      cuuDonHighlights: [],
      nhapMoHighlights: [],
      structuralPatterns: {
        isPhucNgam: false,
        isPhanNgam: false,
        phucNgamKind: 'none',
        phanNgamKind: 'none',
        isNguBatNgoThoi: isNgu,
        nguBatNgoThoi: isNgu
          ? {
              active: true,
              dayStemVi: 'Giáp',
              hourStemVi: 'Canh',
              labelVi: 'Ngũ Bất Ngộ Thời (giờ Canh khắc ngày Giáp)',
              warningVi:
                'Cảnh báo cao — Ngũ Bất Ngộ Thời (giờ Canh khắc ngày Giáp): Thời Can khắc Nhật Can cùng âm dương, không nên khởi sự lớn.',
            }
          : {
              active: false,
              dayStemVi: 'Canh',
              hourStemVi: 'Nhâm',
              labelVi: null,
              warningVi: null,
            },
        cuuDon: [],
        ngocNuThuMonPalace: null,
        isThoiCanNhapMo: false,
        thoiCanNhapMoPalace: null,
        nhapMoItems: [],
        labelsVi: isNgu
          ? ['Ngũ Bất Ngộ Thời (giờ Canh khắc ngày Giáp)']
          : ['Thiên Độn (Tây Nam)'],
        summaryVi: isNgu
          ? 'Cảnh báo cao — Ngũ Bất Ngộ Thời (giờ Canh khắc ngày Giáp): bách sự đa trở.'
          : 'Đắc Cửu Độn cát cách: Thiên Độn ở hướng Tây Nam.',
      },
      directionalAdviceVi: isNgu
        ? 'Cảnh báo cao — Ngũ Bất Ngộ Thời (giờ Canh khắc ngày Giáp): hạn chế khởi sự lớn.'
        : 'Xét bàn Dương Độn 9 Cục (Ký Khôn 2): ưu tiên Tây Nam và Nam.',
    },
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Gen-16B QimenPanel Web UI & ExtendedToolsTab Lazy Mounting', () => {
  it('renders 3×3 Cửu Cung Lạc Thư grid in exact 4-9-2 / 3-5-7 / 8-1-6 order with classical badges and WCAG accessible controls', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(makeMockQimenResponse()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<QimenPanel defaultLocation="Đà Nẵng" />);

    // Accessible labeled inputs & 6 intent buttons
    expect(screen.getByLabelText(/Ngày dương lịch/i)).toBeTruthy();
    expect(screen.getByLabelText(/Giờ lập bàn/i)).toBeTruthy();
    expect(screen.getByLabelText(/Địa điểm/i)).toBeTruthy();
    for (const opt of QIMEN_INTENT_OPTIONS) {
      const btn = screen.getByRole('button', { name: opt.label });
      expect(btn.className).toContain('min-h-[44px]');
    }

    // Auto-loads once via POST /api/thien-thoi
    const grid = await screen.findByTestId('qimen-loshu-grid');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0]!;
    expect(url).toBe('/api/thien-thoi');
    expect(init?.method).toBe('POST');

    // Exact 3×3 Lo Shu order: 4-9-2 / 3-5-7 / 8-1-6
    const cells = Array.from(grid.children);
    expect(cells).toHaveLength(9);
    const renderedOrder = cells.map((el) =>
      Number((el.getAttribute('data-testid') ?? '').replace('qimen-palace-', '')),
    );
    expect(renderedOrder).toEqual([...LO_SHU_GRID_ORDER]);

    // Top banner & badges
    expect(screen.getByTestId('qimen-ju-badge').textContent).toContain('Dương Độn 9 Cục');
    expect(screen.getByTestId('qimen-summary-banner').textContent).toContain('Nhâm Ngọ');
    expect(screen.getByTestId('qimen-palace-5').textContent).toContain('Trung Cung 5');
    expect(screen.getByTestId('qimen-palace-5').textContent).toContain('Ký Khôn 2');
    expect(screen.getByTestId('qimen-palace-1').textContent).toContain('Thiên Cầm');
    expect(screen.getByTestId('qimen-palace-2').textContent).toContain('Mã Xung Không');
    expect(screen.getByTestId('qimen-palace-2').textContent).toContain('Thiên Độn');
    expect(screen.getByTestId('qimen-palace-4').textContent).toContain('Kích Hình');
    expect(screen.getByTestId('qimen-palace-6').textContent).toContain('Nhập Mộ');
    expect(screen.getByTestId('qimen-palace-7').textContent).toContain('Tuần Không');
    expect(screen.queryByTestId('qimen-ngu-bat-ngo-thoi-alert')).toBeNull();

    // Clicking palace 4 updates detail panel
    fireEvent.click(screen.getByTestId('qimen-palace-4'));
    expect(screen.getByTestId('qimen-palace-detail').textContent).toContain('Tốn 4');
    expect(screen.getByTestId('qimen-best-directions').textContent).toContain('Tây Nam');
  });

  it('displays high-visibility Ngũ Bất Ngộ Thời role="alert" banner when triggered', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(makeMockQimenResponse({ nguBatNgoThoi: true })), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<QimenPanel defaultLocation="Hà Nội" />);

    const alert = await screen.findByTestId('qimen-ngu-bat-ngo-thoi-alert');
    expect(alert.getAttribute('role')).toBe('alert');
    expect(alert.textContent).toContain('Ngũ Bất Ngộ Thời');
    expect(alert.textContent).toContain('giờ Canh khắc ngày Giáp');
  });

  it('aborts in-flight fetch cleanly on unmount and on superseded re-submission', async () => {
    const signals: AbortSignal[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation((_url, init) => {
      if (init?.signal) {
        signals.push(init.signal);
      }
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => reject(Object.assign(new Error('Aborted'), { name: 'AbortError' })),
          { once: true },
        );
      });
    });

    const { unmount } = render(<QimenPanel defaultLocation="Hà Nội" />);
    await waitFor(() => expect(signals).toHaveLength(1));
    expect(signals[0]!.aborted).toBe(false);

    // Re-submitting aborts the first in-flight request
    fireEvent.click(screen.getByRole('button', { name: 'Đàm phán' }));
    fireEvent.click(screen.getByTestId('qimen-submit-btn'));
    await waitFor(() => expect(signals).toHaveLength(2));
    expect(signals[0]!.aborted).toBe(true);
    expect(signals[1]!.aborted).toBe(false);

    // Unmounting aborts the active second request cleanly
    unmount();
    expect(signals[1]!.aborted).toBe(true);
  });

  it('lazy-loads QimenPanel inside ExtendedToolsTab when Kỳ Môn sub-tab is selected', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(makeMockQimenResponse()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const onChangeSubTab = vi.fn();
    render(
      <ExtendedToolsTab
        initialSubTab="chon-ngay"
        onChangeSubTab={onChangeSubTab}
        profile={{ ...createBlankBirthProfile(), hasBirthDate: false, hasBirthTime: false }}
        bundle={null}
        rectification={null}
        rectError={null}
        userAge={30}
        castMode="mai-hoa"
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        onAnswerQuestion={vi.fn()}
        onConfirmHospitalHour={vi.fn()}
        onManualLockBranch={vi.fn()}
        onResetRectification={vi.fn()}
        onProceedToReading={vi.fn()}
        onOpenHopBan={vi.fn()}
        onOpenSavedProfiles={vi.fn()}
        savedCount={0}
      />,
    );

    const tablist = screen.getByRole('tablist', { name: 'Công cụ chuyên sâu và tiện ích' });
    const kyMonTab = within(tablist).getByRole('tab', { name: /^Kỳ Môn$/i });
    fireEvent.click(kyMonTab);

    expect(onChangeSubTab).toHaveBeenCalledWith('ky-mon');
    expect(await screen.findByTestId('qimen-panel')).toBeTruthy();
    expect(await screen.findByTestId('qimen-loshu-grid')).toBeTruthy();
  });
});
