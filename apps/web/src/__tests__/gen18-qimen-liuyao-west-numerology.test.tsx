/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeWestNatal,
  computeWestTransits,
  computeWestVedic,
} from '../../../../api/_lib/westEngine';
import {
  NumerologyConvergenceCard,
  computeClientPersonalYear,
} from '../components/NumerologyConvergenceCard';
import { PrintFullDossier } from '../components/PrintFullDossier';
import { QimenPanel, resolveNextLoShuPalace } from '../components/QimenPanel';
import {
  LiuyaoDivinationSection,
  formatLiuyaoCopyText,
} from '../components/bazi-liuyao/LiuyaoDivinationSection';
import { LiuyaoScholarlyLinesTable } from '../components/bazi-liuyao/LiuyaoScholarlyLinesTable';
import type { LiuyaoJournalPanelProps } from '../components/LiuyaoJournalPanel';
import { createBlankBirthProfile } from '../lib/urlState';
import type { WebThienThoiWithQimenResponse } from '../types/qimen';
import type {
  WebConvergenceViewModel,
  WebFullBundle,
  WebLiuyaoLineViewModel,
  WebLiuyaoViewModel,
  WebNumerologyViewModel,
} from '../types/viewModels';
import { WestApp, computeVimshottariAntardashas } from '../west/WestApp';
import { createMockBundle } from '../../tests/fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function StubJournal(_props: LiuyaoJournalPanelProps) {
  return <div data-testid="stub-gen18-journal">Journal</div>;
}

function makeQimenFixture(options?: { nguBatNgoThoi?: boolean }): WebThienThoiWithQimenResponse {
  const isNgu = options?.nguBatNgoThoi ?? false;
  const palacesRaw = [
    { palace: 1, directionVi: 'Bắc', trigramVi: 'Khảm', elementVi: 'Thủy', heavenStemVi: 'Canh', earthStemVi: 'Kỷ', starVi: 'Thiên Nhuế', gateVi: 'Cảnh Môn', deityVi: 'Huyền Vũ', isTrucPhu: false, isTrucSu: false, isMaTinh: false, isTuanKhong: false },
    { palace: 2, directionVi: 'Tây Nam', trigramVi: 'Khôn', elementVi: 'Thổ', heavenStemVi: 'Tân', earthStemVi: 'Canh', starVi: 'Thiên Xung', gateVi: 'Sinh Môn', deityVi: 'Thái Âm', isTrucPhu: false, isTrucSu: false, isMaTinh: true, isTuanKhong: true },
    { palace: 3, directionVi: 'Đông', trigramVi: 'Chấn', elementVi: 'Mộc', heavenStemVi: 'Đinh', earthStemVi: 'Tân', starVi: 'Thiên Tâm', gateVi: 'Kinh Môn', deityVi: 'Cửu Thiên', isTrucPhu: false, isTrucSu: false, isMaTinh: false, isTuanKhong: false },
    { palace: 4, directionVi: 'Đông Nam', trigramVi: 'Tốn', elementVi: 'Mộc', heavenStemVi: 'Kỷ', earthStemVi: 'Nhâm', starVi: 'Thiên Bồng', gateVi: 'Khai Môn', deityVi: 'Trực Phù', isTrucPhu: true, isTrucSu: false, isMaTinh: false, isTuanKhong: false },
    { palace: 5, directionVi: 'Trung Cung', trigramVi: 'Trung', elementVi: 'Thổ', heavenStemVi: null, earthStemVi: 'Quý', starVi: 'Thiên Cầm', gateVi: null, deityVi: null, isTrucPhu: false, isTrucSu: false, isMaTinh: false, isTuanKhong: false },
    { palace: 6, directionVi: 'Tây Bắc', trigramVi: 'Càn', elementVi: 'Kim', heavenStemVi: 'Bính', earthStemVi: 'Ất', starVi: 'Thiên Anh', gateVi: 'Thương Môn', deityVi: 'Lục Hợp', isTrucPhu: false, isTrucSu: false, isMaTinh: false, isTuanKhong: false },
    { palace: 7, directionVi: 'Tây', trigramVi: 'Đoài', elementVi: 'Kim', heavenStemVi: 'Ất', earthStemVi: 'Mậu', starVi: 'Thiên Trụ', gateVi: 'Đỗ Môn', deityVi: 'Bạch Hổ', isTrucPhu: false, isTrucSu: false, isMaTinh: false, isTuanKhong: true },
    { palace: 8, directionVi: 'Đông Bắc', trigramVi: 'Cấn', elementVi: 'Thổ', heavenStemVi: 'Mậu', earthStemVi: 'Đinh', starVi: 'Thiên Nhậm', gateVi: 'Tử Môn', deityVi: 'Đằng Xà', isTrucPhu: false, isTrucSu: false, isMaTinh: false, isTuanKhong: false },
    { palace: 9, directionVi: 'Nam', trigramVi: 'Ly', elementVi: 'Hỏa', heavenStemVi: 'Nhâm', earthStemVi: 'Bính', starVi: 'Thiên Phụ', gateVi: 'Hưu Môn', deityVi: 'Cửu Địa', isTrucPhu: false, isTrucSu: true, isMaTinh: false, isTuanKhong: false },
  ];

  return {
    solarDate: '2026-06-15',
    lunarDate: '01/05/2026',
    canChiYear: 'Bính Ngọ',
    canChiMonth: 'Giáp Ngọ',
    canChiDay: isNgu ? 'Giáp Tý' : 'Canh Thân',
    canChiHour: isNgu ? 'Canh Ngọ' : 'Nhâm Ngọ',
    solarTerm: 'Mang Chủng',
    shichenLabel: 'Giờ Ngọ',
    yearCanChiVi: 'Bính Ngọ',
    monthCanChiVi: 'Giáp Ngọ',
    dayCanChiVi: isNgu ? 'Giáp Tý' : 'Canh Thân',
    hourCanChiVi: isNgu ? 'Canh Ngọ' : 'Nhâm Ngọ',
    solarTermVi: 'Mang Chủng',
    shichenBranch: 6,
    shichenNameVi: 'Ngọ',
    intent: 'cau-tai',
    qimen: {
      schemaVersion: '1.0',
      digest: 'gen18-digest',
      method: 'chai_bu',
      dunType: 'yang',
      dunTypeVi: 'Dương Độn',
      isYangDun: true,
      isoWallClock: '2026-06-15T11:30:00+07:00',
      juLabelVi: 'Dương Độn 9 Cục',
      juNumber: 9,
      solarTermIndex: 5,
      solarTermVi: 'Mang Chủng',
      yuan: 'lower',
      yuanVi: 'Hạ Nguyên',
      xunHead: { hiddenStemIndex: 5, hiddenStemVi: 'Kỷ', palace: 1, xunIndex: 1, xunNameVi: 'Giáp Tuất' },
      trucPhu: { originPalace: 1, starId: 'thien-bong', starVi: 'Thiên Bồng', targetPalace: 4 },
      trucSu: { originPalace: 1, gateId: 'huu-mon', gateVi: 'Hưu Môn', targetPalace: 9 },
      maTinh: { branch: 8, branchVi: 'Thân', palace: 2 },
      tuanKhong: { branches: [8, 9], branchesVi: ['Thân', 'Dậu'], palaces: [2, 7] },
      pillars: {
        year: { stemIndex: 2, branchIndex: 6, stemVi: 'Bính', branchVi: 'Ngọ', labelVi: 'Bính Ngọ' },
        month: { stemIndex: 0, branchIndex: 6, stemVi: 'Giáp', branchVi: 'Ngọ', labelVi: 'Giáp Ngọ' },
        day: { stemIndex: 6, branchIndex: 8, stemVi: 'Canh', branchVi: 'Thân', labelVi: 'Canh Thân' },
        hour: { stemIndex: 8, branchIndex: 6, stemVi: 'Nhâm', branchVi: 'Ngọ', labelVi: 'Nhâm Ngọ' },
      },
      palaces: palacesRaw.map((p) => ({
        ...p,
        heavenStemIndex: p.heavenStemVi ? 1 : null,
        earthStemIndex: 2,
        carriedHeavenStemIndex: p.palace === 1 ? 9 : null,
        carriedHeavenStemVi: p.palace === 1 ? 'Quý' : null,
        carriedStarId: p.palace === 1 ? 'thien-cam' : null,
        carriedStarVi: p.palace === 1 ? 'Thiên Cầm' : null,
        starId: p.starVi ? 'star' : null,
        starElementVi: p.elementVi,
        gateId: p.gateVi ? 'gate' : null,
        gateElementVi: p.elementVi,
        deityId: p.deityVi ? 'deity' : null,
      })),
    },
    qimenAnalysis: {
      intent: 'cau-tai',
      intentLabelVi: 'Cầu tài',
      centerPalaceConventionVi: 'Ký Khôn 2',
      centerPalace: {
        palace: 5,
        earthStemVi: 'Quý',
        attachedPalace: 2,
        carrierPalace: 1,
        carrierDirectionVi: 'Bắc',
        carrierTrigramVi: 'Khảm',
        conventionVi: 'Ký Khôn 2',
        noteVi: 'Trung Cung 5 ký cung Khôn 2.',
      },
      palaces: palacesRaw
        .filter((p) => p.palace !== 5)
        .map((p) => ({
          palace: p.palace,
          directionVi: p.directionVi,
          trigramVi: p.trigramVi,
          elementVi: p.elementVi,
          heavenStemVi: p.heavenStemVi,
          earthStemVi: p.earthStemVi,
          carriedHeavenStemVi: p.palace === 1 ? 'Quý' : null,
          carriedStarVi: p.palace === 1 ? 'Thiên Cầm' : null,
          isCenterCarrier: p.palace === 1,
          starVi: p.starVi,
          gateVi: p.gateVi,
          gateElementVi: p.elementVi,
          deityVi: p.deityVi,
          gateRelation: null,
          khacUng: null,
          carriedKhacUng: null,
          khacUngEntries: [],
          lucNghiKichHinh: [],
          isLucNghiKichHinh: false,
          cuuDon: [],
          isNgocNuThuMon: false,
          isTamKyDacSu: false,
          nhapMo:
            p.palace === 6
              ? [
                  {
                    kind: 'tam-ky-nhap-mo',
                    palace: 6,
                    directionVi: 'Tây Bắc',
                    trigramVi: 'Càn',
                    stemVi: 'Bính',
                    source: 'heaven',
                    tombBranchVi: 'Tuất',
                    warningVi: 'Bính nhập mộ tại Càn 6.',
                  },
                ]
              : [],
          isTamKyNhapMo: p.palace === 6,
          isThoiCanNhapMo: false,
          hasTamKy: p.palace === 6,
          tamKyStems: p.palace === 6 ? ['Bính'] : [],
          isTuanKhong: p.isTuanKhong,
          isMaTinh: p.isMaTinh,
          isMaXungKhong: p.palace === 2,
          tuanKhongEffect: p.palace === 2 ? 'ma-xung-khong' : p.isTuanKhong ? 'trung-khong' : 'none',
          isTrucPhu: p.isTrucPhu,
          isTrucSu: p.isTrucSu,
          score: p.palace === 2 ? 86 : p.palace === 9 ? 74 : 58,
          polarity: p.palace === 2 || p.palace === 9 ? 'cat' : 'trung',
          tierVi: p.palace === 2 ? 'Đại Cát' : p.palace === 9 ? 'Thuận Lợi' : 'Trung Hòa',
          reasonsVi: [],
        })),
      bestDirections: [
        {
          palace: 2,
          directionVi: 'Tây Nam',
          trigramVi: 'Khôn',
          score: 86,
          polarity: 'cat',
          tierVi: 'Đại Cát',
          gateVi: 'Sinh Môn',
          starVi: 'Thiên Xung',
          deityVi: 'Thái Âm',
          heavenStemVi: 'Tân',
          earthStemVi: 'Canh',
          carriedHeavenStemVi: null,
          gateRelation: null,
          khacUngNamesVi: [],
          cuuDonNamesVi: [],
          isTuanKhong: true,
          isMaXungKhong: true,
          isLucNghiKichHinh: false,
          summaryVi: 'Sinh Môn thuận tài chính và hợp tác thực tế.',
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
        isNguBatNgoThoi: isNgu,
        nguBatNgoThoi: isNgu
          ? {
              active: true,
              dayStemVi: 'Giáp',
              hourStemVi: 'Canh',
              labelVi: 'Ngũ Bất Ngộ Thời (giờ Canh khắc ngày Giáp)',
              warningVi: 'Thời Can khắc Nhật Can cùng âm dương, tránh chốt gấp việc lớn.',
            }
          : { active: false, dayStemVi: 'Canh', hourStemVi: 'Nhâm', labelVi: null, warningVi: null },
        cuuDon: [],
        ngocNuThuMonPalace: null,
        isThoiCanNhapMo: false,
        thoiCanNhapMoPalace: null,
        nhapMoItems: [
          {
            kind: 'tam-ky-nhap-mo',
            palace: 6,
            directionVi: 'Tây Bắc',
            trigramVi: 'Càn',
            stemVi: 'Bính',
            source: 'heaven',
            tombBranchVi: 'Tuất',
            warningVi: 'Bính nhập mộ tại Càn 6.',
          },
        ],
        labelsVi: isNgu ? ['Ngũ Bất Ngộ Thời'] : [],
        summaryVi: 'Tổng quan cấu trúc bàn Kỳ Môn.',
      },
      directionalAdviceVi: 'Ưu tiên Tây Nam.',
    },
  };
}

function makeLiuyaoFixture(): WebLiuyaoViewModel {
  const linesBottomToTop: WebLiuyaoLineViewModel[] = [
    {
      lineNumber: 1,
      rawVal: 9,
      isYang: true,
      isMoving: true,
      isThe: false,
      isUng: false,
      branchVi: 'Tý',
      stemVi: 'Canh',
      elementVi: 'Thủy',
      relativeVi: 'Thê Tài',
      sixBeastVi: 'Thanh Long',
      seasonStrength: 'Vượng',
      transformedRelativeVi: 'Tử Tôn',
      transformedBranchVi: 'Thân',
      transformationTags: ['Hồi Đầu Sinh'],
      tuanKhongKind: 'NONE',
      nguyetPhaStatus: 'NONE',
      phucThanVi: null,
    },
    {
      lineNumber: 2,
      rawVal: 8,
      isYang: false,
      isMoving: false,
      isThe: true,
      isUng: false,
      branchVi: 'Dần',
      stemVi: 'Canh',
      elementVi: 'Mộc',
      relativeVi: 'Tử Tôn',
      sixBeastVi: 'Chu Tước',
      seasonStrength: 'Tướng',
      tuanKhongKind: 'NONE',
      nguyetPhaStatus: 'NONE',
      phucThanVi: null,
    },
    {
      lineNumber: 3,
      rawVal: 6,
      isYang: false,
      isMoving: true,
      isThe: false,
      isUng: false,
      branchVi: 'Thìn',
      stemVi: 'Canh',
      elementVi: 'Thổ',
      relativeVi: 'Quan Quỷ',
      sixBeastVi: 'Câu Trần',
      seasonStrength: 'Tướng',
      transformedRelativeVi: 'Phụ Mẫu',
      transformedBranchVi: 'Thân',
      tuanKhongKind: 'NONE',
      nguyetPhaStatus: 'NONE',
      phucThanVi: null,
    },
    {
      lineNumber: 4,
      rawVal: 7,
      isYang: true,
      isMoving: false,
      isThe: false,
      isUng: false,
      branchVi: 'Ngọ',
      stemVi: 'Mậu',
      elementVi: 'Hỏa',
      relativeVi: 'Huynh Đệ',
      sixBeastVi: 'Đằng Xà',
      seasonStrength: 'Hưu',
      tuanKhongKind: 'NONE',
      nguyetPhaStatus: 'NONE',
      phucThanVi: null,
    },
    {
      lineNumber: 5,
      rawVal: 7,
      isYang: true,
      isMoving: false,
      isThe: false,
      isUng: true,
      branchVi: 'Thân',
      stemVi: 'Mậu',
      elementVi: 'Kim',
      relativeVi: 'Phụ Mẫu',
      sixBeastVi: 'Bạch Hổ',
      seasonStrength: 'Tướng',
      tuanKhongKind: 'NONE',
      nguyetPhaStatus: 'NONE',
      phucThanVi: null,
    },
    {
      lineNumber: 6,
      rawVal: 8,
      isYang: false,
      isMoving: false,
      isThe: false,
      isUng: false,
      branchVi: 'Tuất',
      stemVi: 'Mậu',
      elementVi: 'Thổ',
      relativeVi: 'Quan Quỷ',
      sixBeastVi: 'Huyền Vũ',
      seasonStrength: 'Tù',
      tuanKhongKind: 'NONE',
      nguyetPhaStatus: 'NONE',
      phucThanVi: null,
    },
  ];

  return {
    primaryNameVi: 'Thủy Lôi Truân',
    transformedNameVi: 'Trạch Lôi Tùy',
    primaryHouseVi: 'Khảm (Thủy)',
    inquiryTimeLabelVi: '10:30 · 15/06/2026',
    movingLines: [1, 3],
    castMethod: 'manual-lines',
    nhatThanBranchVi: 'Thân',
    nguyetPhaBranchVi: 'Tý',
    tuanKhongVi: 'Tuất – Hợi',
    linesBottomToTop,
    dungThan: {
      effectiveTargetVi: 'Thê Tài',
      relativeVi: 'Thê Tài',
      elementVi: 'Thủy',
      source: 'HEXAGRAM_LINE',
      primaryLine: 1,
      lineNumbers: [1],
      isLuongHien: false,
    },
    dungThanDynamics: {
      dungThan: {
        role: 'DUNG_THAN',
        roleLabelVi: 'Dụng Thần',
        relativeVi: 'Thê Tài',
        elementVi: 'Thủy',
        source: 'HEXAGRAM_LINE',
        summaryVi: 'Thê Tài tại Hào 1 động vượng, Hồi Đầu Sinh.',
        lines: [
          {
            lineNumber: 1,
            branchVi: 'Tý',
            elementVi: 'Thủy',
            seasonStrength: 'Vượng',
            isMoving: true,
            isAmDong: false,
            stateVi: 'Động',
            hoaTienThoai: null,
            hoiDau: 'HOI_DAU_SINH',
            tuanKhongKind: 'NONE',
            nguyetPhaStatus: 'NONE',
          },
        ],
      },
      nguyenThan: { role: 'NGUYEN_THAN', roleLabelVi: 'Nguyên Thần', relativeVi: 'Phụ Mẫu', elementVi: 'Kim', source: 'HEXAGRAM_LINE', lines: [], summaryVi: 'Phụ Mẫu tĩnh trợ lực.' },
      kyThan: { role: 'KY_THAN', roleLabelVi: 'Kỵ Thần', relativeVi: 'Quan Quỷ', elementVi: 'Thổ', source: 'HEXAGRAM_LINE', lines: [], summaryVi: 'Quan Quỷ có chế hóa.' },
      cuuThan: { role: 'CUU_THAN', roleLabelVi: 'Cừu Thần', relativeVi: 'Huynh Đệ', elementVi: 'Hỏa', source: 'HEXAGRAM_LINE', lines: [], summaryVi: 'Huynh Đệ hưu tù.' },
      interactions: [
        {
          code: 'HOI_DAU_SINH',
          polarity: 'CAT',
          labelVi: 'Hồi Đầu Sinh',
          detailVi: 'Hào 1 động hóa Thân Kim sinh ngược lại Tý Thủy.',
        },
      ],
      hoaTienLines: [],
      hoaThoaiLines: [],
      phucThanSummary: {
        total: 0,
        huuDungCount: 0,
        voDungCount: 0,
        dungThanPhucStatus: null,
        relationVi: null,
      },
      summaryVi: 'Dụng Thần Thê Tài động vượng, được Hồi Đầu Sinh.',
    },
    tamHopCuc: {
      hasTamHop: true,
      primary: {
        code: 'THUY_CUC',
        elementVi: 'Thủy',
        bureauNameVi: 'Thủy Cục',
        trioLabelVi: 'Thân–Tý–Thìn',
        status: 'COMPLETE',
        formationType: 'TWO_MOVING_PLUS_TRANSFORMED',
        labelVi: 'Tam Hợp thành cục',
        members: [
          { lineNumber: 1, branchVi: 'Tý', role: 'MOVING' },
          { lineNumber: 3, branchVi: 'Thìn', role: 'MOVING' },
          { lineNumber: 3, branchVi: 'Thân', role: 'TRANSFORMED' },
        ],
        missingBranchVi: null,
        staticTriggerBranchVi: null,
        summaryVi: 'Hào 1, Hào 3 và Hào biến hợp thành Thủy Cục trợ Dụng Thần.',
      },
      bureaus: [],
    },
    ungKy: {
      keyBranchesVi: ['Tý', 'Thân'],
      cues: [
        {
          mechanism: 'DONG_PHUNG_TRI',
          conditionLabelVi: 'Ngày/tháng gặp Chi Tý hoặc Thân',
          explanationVi: 'Kích hoạt Dụng Thần và Tam Hợp Thủy Cục đi vào thực tế.',
          triggerBranchesVi: ['Tý', 'Thân'],
          lineNumber: 1,
        },
      ],
      methodologyNoteVi: 'Ứng Kỳ tham chiếu cơ chế quẻ, không mang tính định mệnh.',
    },
  };
}

const SYNTHETIC_NUMEROLOGY: WebNumerologyViewModel = {
  normalizedName: 'TRANMINHQUAN',
  lifePath: 3,
  lifePathBase: 3,
  expression: 7,
  soulUrge: 5,
  personality: 2,
  birthday: 4,
  personalYear: 4,
  personalYearMaster: null,
  chaldeanExpression: 6,
  chaldeanCompound: 33,
  solarSignVi: 'Bạch Dương',
  solarElementVi: 'Lửa',
  pinnacles: [
    { index: 1, number: 6, startAge: 0, endAge: 33, isActive: true, themeVi: 'Gắn kết trách nhiệm.' },
    { index: 2, number: 8, startAge: 34, endAge: 42, isActive: false, themeVi: 'Khẳng định năng lực.' },
  ],
  challenges: [{ index: 1, number: 2, themeVi: 'Kiên nhẫn phối hợp.' }],
  karmicDebts: ['16/7'],
  lifePathThemeVi: 'Sáng tạo và giao tiếp mạch lạc.',
  personalYearThemeVi: 'Năm 4 · Siết kỷ luật, củng cố nền tảng.',
};

const SYNTHETIC_CONVERGENCE: WebConvergenceViewModel = {
  alignmentScore: 78,
  headlineVi: 'Độ hội tụ 78/100 · Chủ đạo 3 × Giáp Mộc × Tử Vi',
  pillars: {
    tuViVi: 'Mệnh Tử Vi · Hỏa Lục Cục',
    batTuVi: 'Nhật Chủ Giáp (Mộc) · Dụng Thần Hỏa',
    thanSoHocVi: 'Chủ đạo 3 · Sứ mệnh 7 · Năm cá nhân 4',
  },
  sharedThemesVi: ['Sáng tạo gắn với kỷ luật thực tế.'],
  timingPulseVi: 'Giao điểm 2026: Đại Hạn gặp Năm Cá Nhân 4.',
  actionableFocusVi: 'Khóa nền tảng chuyên môn trong chu kỳ Năm 4.',
  disclaimerVi: 'Tổng hợp tham chiếu từ 3 hệ độc lập.',
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Gen-18C Kỳ Môn, Lục Hào, Tây Phương/Vedic, Thần Số Học & Print Dossier UX', () => {
  it('QimenPanel: supports 2D roving arrow-key navigation skipping center 5, mobile zero-truncation grid, and Thầy Đọc Nhanh box', async () => {
    // Pure unit checks for spatial roving navigation
    expect(resolveNextLoShuPalace(4, 'ArrowRight')).toBe(9);
    expect(resolveNextLoShuPalace(9, 'ArrowDown')).toBe(1); // skips center 5
    expect(resolveNextLoShuPalace(1, 'ArrowUp')).toBe(9); // skips center 5
    expect(resolveNextLoShuPalace(3, 'ArrowRight')).toBe(7); // skips center 5
    expect(resolveNextLoShuPalace(7, 'ArrowLeft')).toBe(3); // skips center 5
    expect(resolveNextLoShuPalace(7, 'Home')).toBe(4);
    expect(resolveNextLoShuPalace(4, 'End')).toBe(6);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(makeQimenFixture({ nguBatNgoThoi: true })), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<QimenPanel defaultLocation="Đà Nẵng" />);

    const quickRead = await screen.findByTestId('qimen-quick-read-box');
    expect(quickRead.textContent).toContain('Thầy Đọc Nhanh');
    expect(screen.getByTestId('qimen-quick-read-best').textContent).toContain('Tây Nam');
    expect(screen.getByTestId('qimen-quick-read-best').textContent).toContain('Sinh Môn');
    expect(screen.getByTestId('qimen-quick-read-truc').textContent).toContain('Thiên Bồng');
    expect(screen.getByTestId('qimen-quick-read-truc').textContent).toContain('Hưu Môn');
    expect(screen.getByTestId('qimen-quick-read-caution').textContent).toContain('Ngũ Bất Ngộ Thời');
    expect(screen.getByTestId('qimen-quick-read-caution').textContent).toContain('Tuần Không');
    expect(screen.getByTestId('qimen-quick-read-caution').textContent).toContain('Nhập Mộ');

    // Mobile zero-truncation check: active palace button labels use whitespace-normal break-words (no truncate)
    const palace4 = screen.getByTestId('qimen-palace-4');
    expect(palace4.innerHTML).not.toContain('truncate');

    // Roving tabIndex & Arrow-key focus + selection updates
    const palace2 = screen.getByTestId('qimen-palace-2');
    expect(palace2.getAttribute('tabindex')).toBe('0');
    expect(palace4.getAttribute('tabindex')).toBe('-1');

    palace2.focus();
    fireEvent.keyDown(palace2, { key: 'Home' });
    expect(document.activeElement).toBe(palace4);
    expect(palace4.getAttribute('tabindex')).toBe('0');
    expect(screen.getByTestId('qimen-palace-detail').textContent).toContain('Tốn 4');

    fireEvent.keyDown(palace4, { key: 'ArrowRight' });
    const palace9 = screen.getByTestId('qimen-palace-9');
    expect(document.activeElement).toBe(palace9);

    fireEvent.keyDown(palace9, { key: 'ArrowDown' });
    const palace1 = screen.getByTestId('qimen-palace-1');
    expect(document.activeElement).toBe(palace1);
    expect(screen.getByTestId('qimen-palace-detail').textContent).toContain('Khảm 1');

    fireEvent.keyDown(palace1, { key: 'End' });
    const palace6 = screen.getByTestId('qimen-palace-6');
    expect(document.activeElement).toBe(palace6);
  });

  it('LiuyaoDivinationSection & LiuyaoScholarlyLinesTable: renders 3-sentence beginner summary, copies full cast summary, and highlights Dụng Thần line', async () => {
    const liuyao = makeLiuyaoFixture();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    render(
      <LiuyaoDivinationSection
        liuyao={liuyao}
        castMode="coin-cast"
        mode="realm5"
        hasBirthDate={true}
        inquiryTopic="Mở rộng hợp đồng quý III"
        onChangeInquiryTopic={vi.fn()}
        detailTableOpen={true}
        onToggleDetailTable={vi.fn()}
        onOpenDetailTable={vi.fn()}
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        JournalComponent={StubJournal}
      />,
    );

    const summary = screen.getByTestId('liuyao-beginner-summary');
    expect(summary.textContent).toContain('Tóm tắt nhanh cho người mới');
    const items = within(summary).getAllByRole('listitem');
    expect(items).toHaveLength(3);
    expect(items[0]!.textContent).toContain('Thủy Lôi Truân');
    expect(items[0]!.textContent).toContain('Trạch Lôi Tùy');
    expect(items[1]!.textContent).toContain('Thê Tài');
    expect(items[1]!.textContent).toContain('Thân–Tý–Thìn');
    expect(items[2]!.textContent).toContain('Ứng Kỳ');
    expect(items[2]!.textContent).toContain('Tý');

    const copyBtn = screen.getByTestId('liuyao-copy-result-btn');
    fireEvent.click(copyBtn);
    await waitFor(() => expect(writeTextMock).toHaveBeenCalledTimes(1));
    const copied = String(writeTextMock.mock.calls[0]?.[0] ?? '');
    expect(copied).toContain('Mở rộng hợp đồng quý III');
    expect(copied).toContain('Thủy Lôi Truân');
    expect(copied).toContain('Trạch Lôi Tùy');
    expect(copied).toContain('Thê Tài');
    expect(copied).toContain('Ứng Kỳ');
    expect(copyBtn.textContent).toContain('Đã sao chép');

    // Pure formatter check
    expect(formatLiuyaoCopyText(liuyao, 'mai-hoa', '', null)).toContain('Mai Hoa Thời Khắc');

    // Scholarly table Dụng Thần badge & WCAG scope="col"
    const { container } = render(<LiuyaoScholarlyLinesTable liuyao={liuyao} castMode="coin-cast" />);
    const headers = Array.from(container.querySelectorAll('th'));
    expect(headers.length).toBeGreaterThanOrEqual(8);
    expect(headers.every((th) => th.getAttribute('scope') === 'col')).toBe(true);
    expect(container.textContent).toContain('Dụng Thần');
  });

  it('WestApp: 100% Vietnamese Vedic headers, interactive 9-Antardasha drill-down, and clickable Transit & Profection interpretations', async () => {
    // Pure Antardasha math check: 9 sub-periods summing exactly to Mahadasha canonical duration
    const sampleVedic = computeWestVedic({
      date: '1993-05-14',
      time: '09:30',
      tzOffsetMinutes: 420,
      latitudeDeg: 16.0544,
      longitudeDeg: 108.2022,
      ayanamsa: 'sidereal_lahiri',
      targetUtcIso: '2026-06-15T12:00:00.000Z',
    });
    const fullMaha = sampleVedic.vimshottariDasha.mahadashas[1]!;
    const subPeriods = computeVimshottariAntardashas(
      fullMaha,
      sampleVedic.vimshottariDasha.yearBasisDays,
    );
    expect(subPeriods).toHaveLength(9);
    const totalSubYears = subPeriods.reduce((acc, s) => acc + s.durationYears, 0);
    expect(totalSubYears).toBeCloseTo(fullMaha.durationYears, 1);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
      if (url === '/api/west/natal') {
        return new Response(JSON.stringify(computeWestNatal(body as never)), { status: 200 });
      }
      if (url === '/api/west/transits') {
        return new Response(JSON.stringify(computeWestTransits(body as never)), { status: 200 });
      }
      if (url === '/api/west/vedic') {
        return new Response(JSON.stringify(computeWestVedic(body as never)), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });

    render(<WestApp onSwitchToEast={vi.fn()} />);

    // Wait for initial Natal load, then switch to Vietnamese
    await screen.findByTestId('west-natal-wheel-svg', {}, { timeout: 6000 });
    fireEvent.click(screen.getByTestId('west-lang-vi'));

    // 1. Hellenistic Annual Profection interactive interpretation
    const hellenisticTab = screen.getByRole('tab', { name: /Cổ Điển Hy Lạp/i });
    fireEvent.click(hellenisticTab);
    const profToggle = await screen.findByTestId('west-profection-toggle');
    expect(profToggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(profToggle);
    expect(profToggle.getAttribute('aria-expanded')).toBe('true');
    const profNote = screen.getByTestId('west-profection-interpretation');
    expect(profNote.textContent).toContain('Tiểu Hạn');
    expect(profNote.textContent).toContain('không mang tính định mệnh');

    // 2. Transit aspect interactive interpretation
    fireEvent.click(screen.getByTestId('west-mode-transits'));
    await screen.findByTestId('west-transits-panel', {}, { timeout: 6000 });
    const firstAspectBtn = await screen.findByTestId('west-transit-aspect-btn-0', {}, { timeout: 6000 });
    expect(firstAspectBtn.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(firstAspectBtn);
    expect(firstAspectBtn.getAttribute('aria-expanded')).toBe('true');
    const transitNote = screen.getByTestId('west-transit-interpretation');
    expect(transitNote.textContent).toContain('quá cảnh');

    // 3. Vedic mode: 100% Vietnamese headers on desktop & mobile + interactive Antardasha drill-down
    fireEvent.click(screen.getByTestId('west-mode-vedic'));
    const vedicPanel = await screen.findByTestId('west-vedic-panel', {}, { timeout: 6000 });
    await screen.findByTestId('west-vedic-summary-card', {}, { timeout: 6000 });

    expect(vedicPanel.textContent).toContain('Cung Rashi (D1)');
    expect(vedicPanel.textContent).toContain('Tinh Tú Nakshatra');
    expect(vedicPanel.textContent).toContain('Phân Cung Hôn Nhân (D9)');
    expect(vedicPanel.textContent).toContain('Phân Cung Sự Nghiệp (D10)');
    expect(vedicPanel.textContent).not.toContain('D1 Rashi');
    expect(vedicPanel.textContent).not.toContain('D9 Navamsa');
    expect(vedicPanel.textContent).not.toContain('D10 Dasamsa');

    // Mobile cards also localized
    const mobileCards = screen.getByTestId('west-vedic-mobile-cards');
    expect(mobileCards.textContent).toContain('Cung Rashi (D1)');
    expect(mobileCards.textContent).toContain('Phân Cung Sự Nghiệp (D10)');

    // Click active Mahadasha card to reveal 9 Antardashas and highlight active Antardasha
    const mahaButtons = Array.from(
      vedicPanel.querySelectorAll<HTMLButtonElement>('[data-testid^="west-mahadasha-card-"]'),
    );
    expect(mahaButtons.length).toBeGreaterThanOrEqual(9);
    const activeMahaBtn = mahaButtons.find((b) => b.getAttribute('data-active') === 'true') ?? mahaButtons[1]!;
    expect(activeMahaBtn.getAttribute('aria-expanded')).toBe('false');
    await act(async () => {
      fireEvent.click(activeMahaBtn);
    });
    expect(activeMahaBtn.getAttribute('aria-expanded')).toBe('true');
    const antarPanel = screen.getByTestId('west-antardasha-panel');
    const antarRows = antarPanel.querySelectorAll('[data-testid^="west-antardasha-row-"]');
    expect(antarRows).toHaveLength(9);
    const activeAntarRows = antarPanel.querySelectorAll('[data-active="true"]');
    expect(activeAntarRows).toHaveLength(1);
    expect(activeAntarRows[0]!.textContent).toContain('Tiểu vận hiện hành');

    // Switch back to English and verify clean English headers remain intact
    fireEvent.click(screen.getByTestId('west-lang-en'));
    expect(vedicPanel.textContent).toContain('D1 Rashi');
    expect(vedicPanel.textContent).toContain('D9 Navamsa');
    expect(vedicPanel.textContent).toContain('D10 Dasamsa');
  });

  it('NumerologyConvergenceCard: supports interactive Personal Year stepper (1..9 + Master 11/22) and collapsible methodology breakdown', () => {
    // Pure deterministic client-side Personal Year math (incl. Master 11 and 22)
    // Birth 2000-02-09 (m=2, d=9 -> 11): 2027 (2+0+2+7=11) -> 11+11=22 (Master 22/4)!
    const master22 = computeClientPersonalYear({
      year: 2027,
      baseYear: 2026,
      basePersonalYear: 3,
      birthMonth: 2,
      birthDay: 9,
    });
    expect(master22.personalYearMaster).toBe(22);
    expect(master22.personalYear).toBe(4);
    expect(master22.display).toBe('22/4');

    // Birth 2000-05-05 (m=5, d=5 -> 10): 2026 (2+0+2+6=10->1) -> 10+1=11 (Master 11/2)!
    const master11 = computeClientPersonalYear({
      year: 2026,
      baseYear: 2026,
      basePersonalYear: 2,
      birthMonth: 5,
      birthDay: 5,
    });
    expect(master11.personalYearMaster).toBe(11);
    expect(master11.personalYear).toBe(2);
    expect(master11.display).toBe('11/2');

    render(
      <NumerologyConvergenceCard
        numerology={SYNTHETIC_NUMEROLOGY}
        convergence={SYNTHETIC_CONVERGENCE}
        targetYear={2026}
      />,
    );

    expect(screen.getByTestId('personal-year-value').textContent).toBe('4');
    expect(screen.getByTestId('personal-year-active-year').textContent).toContain('Năm 2026');

    const nextBtn = screen.getByTestId('personal-year-next');
    const prevBtn = screen.getByTestId('personal-year-prev');

    fireEvent.click(nextBtn);
    expect(screen.getByTestId('personal-year-active-year').textContent).toContain('Năm 2027');
    expect(screen.getByTestId('personal-year-value').textContent).toBe('5');
    expect(screen.getByTestId('personal-year-explanation').textContent).toContain('Năm 5');

    // Step back twice to 2025
    fireEvent.click(prevBtn);
    fireEvent.click(prevBtn);
    expect(screen.getByTestId('personal-year-active-year').textContent).toContain('Năm 2025');
    expect(screen.getByTestId('personal-year-value').textContent).toBe('3');

    // Collapsible methodology panel
    const methodToggle = screen.getByTestId('numerology-methodology-toggle');
    expect(methodToggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('numerology-methodology-panel')).toBeNull();
    fireEvent.click(methodToggle);
    expect(methodToggle.getAttribute('aria-expanded')).toBe('true');
    const methodPanel = screen.getByTestId('numerology-methodology-panel');
    expect(methodPanel.textContent).toContain('Pythagoras');
    expect(methodPanel.textContent).toContain('Chaldean');
    expect(methodPanel.textContent).toContain('78/100');
  });

  it('PrintFullDossier: surfaces Tiết Khí / Lập Xuân boundary notice and compact Thần Số Học & Hội tụ Đông–Tây block on Page 2', () => {
    const base = createMockBundle('saigon-1968');
    const profile = {
      ...createBlankBirthProfile(),
      fullName: 'Lê Minh Khang',
      gender: 'male' as const,
      year: 1991,
      month: 2,
      day: 4,
      hour: 6,
      minute: 15,
      hasBirthDate: true,
      hasBirthTime: true,
      hourCertaintyMode: 'EXACT_TIME' as const,
      hourOrigin: 'entered' as const,
      targetYear: 2026,
    };

    const enrichedBundle: WebFullBundle = {
      ...base,
      temporal: {
        ...base.temporal,
        solarTerm: {
          ...base.temporal.solarTerm,
          termNameVi: 'Đại Hàn',
          nextTermNameVi: 'Lập Xuân',
          minSecondsToTermBoundary: 7200,
        },
        pillars: {
          ...base.temporal.pillars,
          lunarYearPillar: { stemIndex: 7, branchIndex: 7, stemVi: 'Tân', branchVi: 'Mùi', labelVi: 'Tân Mùi' },
          baziYearPillar: { stemIndex: 6, branchIndex: 6, stemVi: 'Canh', branchVi: 'Ngọ', labelVi: 'Canh Ngọ' },
        },
      },
      numerology: SYNTHETIC_NUMEROLOGY,
      convergence: SYNTHETIC_CONVERGENCE,
    };

    render(<PrintFullDossier profile={profile} bundle={enrichedBundle} />);

    const tietKhiNotice = screen.getByTestId('print-tiet-khi-notice');
    expect(tietKhiNotice.textContent).toContain('Lưu ý ranh giới Tiết Khí & Lập Xuân');
    expect(tietKhiNotice.textContent).toContain('Tân Mùi');
    expect(tietKhiNotice.textContent).toContain('Canh Ngọ');
    expect(tietKhiNotice.textContent).toContain('Đại Hàn');

    const numBlock = screen.getByTestId('print-numerology-convergence');
    expect(numBlock.textContent).toContain('Thần Số Học & Hội Tụ Đông–Tây');
    expect(numBlock.textContent).toContain('Hội tụ 78/100');
    expect(numBlock.textContent).toContain('Chủ đạo 3');
    expect(numBlock.textContent).toContain('Chaldean 6 (33)');
    expect(numBlock.textContent).toContain('16/7');
  });

  it('enforces hard architectural invariants across all Gen-18C owned files (0 MutationObserver, 0 shared/engine imports, 0 owner PII)', () => {
    const ownedPaths = [
      '../components/QimenPanel.tsx',
      '../components/bazi-liuyao/LiuyaoDivinationSection.tsx',
      '../components/bazi-liuyao/LiuyaoScholarlyLinesTable.tsx',
      '../west/WestApp.tsx',
      '../components/NumerologyConvergenceCard.tsx',
      '../components/PrintFullDossier.tsx',
    ];
    for (const rel of ownedPaths) {
      const src = readFileSync(resolve(__dirname, rel), 'utf8');
      expect(src, `${rel} must not use MutationObserver`).not.toMatch(/MutationObserver/);
      expect(src, `${rel} must not import shared/engine/`).not.toMatch(/shared\/engine\//);
      expect(src, `${rel} must not contain owner birth date`).not.toContain('2006-08-31');
      expect(src, `${rel} must not contain owner PII`).not.toContain('Nguyễn Thanh Thế');
    }
  });
});
