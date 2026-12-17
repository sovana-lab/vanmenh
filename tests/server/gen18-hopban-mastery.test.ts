import { beforeAll, describe, expect, it } from 'vitest';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  computeServerHopBan,
  type ExtendedHopBanReport,
} from '../../api/_lib/hopban.js';
import type { ValidatedBirthInput } from '../../api/_lib/validation.js';

const FORBIDDEN_MEDICAL_FERTILITY_RE =
  /vô sinh|hiếm muộn|thụ thai|khó có con|sinh con trai|sinh con gái|bệnh lý|sảy thai|khám bác sĩ|y tế|sinh sản|khả năng mang thai/i;

const FORBIDDEN_JARGON = [
  'sha-256',
  'stratum',
  'axiom silo',
  'millibits',
  'giao thoa bất biến',
] as const;

const PROSE_CORRUPTION_RE = /\b(undefined|NaN)\b|\[object Object\]|\$\{|\{\{/;

function makeBirthInput(overrides: Partial<ValidatedBirthInput> = {}): ValidatedBirthInput {
  return {
    id: 'gen18-syn',
    fullName: 'Đỗ Gia Hưng',
    gender: 'male',
    year: 1995,
    month: 6,
    day: 15,
    hour: 10,
    minute: 0,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
    ...overrides,
  };
}

function assertCleanNonMedicalProse(report: ExtendedHopBanReport): void {
  const serialized = JSON.stringify(report);
  expect(serialized).not.toMatch(FORBIDDEN_MEDICAL_FERTILITY_RE);
  expect(serialized).not.toMatch(PROSE_CORRUPTION_RE);
  const lowered = serialized.toLowerCase();
  for (const term of FORBIDDEN_JARGON) {
    expect(lowered, `Forbidden jargon "${term}" leaked`).not.toContain(term);
  }
}

describe('Gen-18B Hợp Bàn Synastry Depth Mastery', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('detects Thiên Hợp Địa Hợp (Song Hợp Trụ) on Day Pillar and Year Pillar', () => {
    // Day Pillar Thiên Hợp Địa Hợp:
    // 1995-06-15 = Đinh Sửu (Đinh=3, Sửu=1)
    // 1995-07-20 (+35 days) = Nhâm Tý (Nhâm=8, Tý=0) -> Đinh–Nhâm Ngũ Hợp & Sửu–Tý Lục Hợp!
    const dayPersonA = makeBirthInput({
      fullName: 'Nguyễn Minh Quân',
      gender: 'male',
      year: 1995,
      month: 6,
      day: 15,
      hour: 10,
      minute: 0,
    });
    const dayPersonB = makeBirthInput({
      fullName: 'Trần Khánh Linh',
      gender: 'female',
      year: 1995,
      month: 7,
      day: 20,
      hour: 10,
      minute: 0,
    });

    const dayReport = computeServerHopBan({
      personA: dayPersonA,
      personB: dayPersonB,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'HON_NHAN',
    });
    assertCleanNonMedicalProse(dayReport);

    const dayP4 = dayReport.honNhan.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh');
    expect(dayP4).toBeDefined();
    expect(
      dayP4!.highlightsVi.some(
        (h) => h.includes('Trụ Ngày') && h.includes('Thiên Hợp Địa Hợp') && h.includes('Song Hợp Trụ'),
      ),
    ).toBe(true);

    // Year Pillar Thiên Hợp Địa Hợp:
    // 1988 = Mậu Thìn (Mậu=4, Thìn=4) & 1993 = Quý Dậu (Quý=9, Dậu=9) -> Mậu–Quý Ngũ Hợp & Thìn–Dậu Lục Hợp!
    const yearPersonA = makeBirthInput({
      fullName: 'Lê Hoàng Nam',
      gender: 'male',
      year: 1988,
      month: 4,
      day: 10,
      hour: 9,
      minute: 0,
    });
    const yearPersonB = makeBirthInput({
      fullName: 'Phạm Bảo Châu',
      gender: 'female',
      year: 1993,
      month: 9,
      day: 18,
      hour: 15,
      minute: 0,
    });

    const yearReport = computeServerHopBan({
      personA: yearPersonA,
      personB: yearPersonB,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'HON_NHAN',
    });
    assertCleanNonMedicalProse(yearReport);

    const yearP4 = yearReport.honNhan.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh');
    expect(yearP4).toBeDefined();
    expect(
      yearP4!.highlightsVi.some(
        (h) => h.includes('Trụ Năm') && h.includes('Thiên Hợp Địa Hợp') && h.includes('Song Hợp Trụ'),
      ),
    ).toBe(true);
  });

  it('detects cross-chart 3-branch Tam Hình triad completion (Dần–Tỵ–Thân & Sửu–Tuất–Mùi) and avoids false positives on incomplete pairs', () => {
    // 1) Dần–Tỵ–Thân (Vô Ân Chi Hình):
    // Person A: 1986 (Bính Dần year -> Dần), May 1986 (Tỵ month -> Tỵ), hour 12:00 (Ngọ)
    // Person B: 1992 (Nhâm Thân year -> Thân), Dec 1992 (Tý month), hour 14:00 (Mùi)
    const voAnA = makeBirthInput({
      fullName: 'Vũ Quốc Huy',
      gender: 'male',
      year: 1986,
      month: 5,
      day: 15,
      hour: 12,
      minute: 0,
    });
    const voAnB = makeBirthInput({
      fullName: 'Hoàng Minh Anh',
      gender: 'female',
      year: 1992,
      month: 12,
      day: 15,
      hour: 14,
      minute: 0,
    });

    const voAnReport = computeServerHopBan({
      personA: voAnA,
      personB: voAnB,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'HON_NHAN',
    });
    assertCleanNonMedicalProse(voAnReport);

    const voAnP4 = voAnReport.honNhan.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh');
    expect(voAnP4).toBeDefined();
    expect(
      voAnP4!.cautionsVi.some(
        (c) => c.includes('Tam Hình') && c.includes('Dần–Tỵ–Thân') && c.includes('Vô Ân Chi Hình'),
      ),
    ).toBe(true);

    // 2) Sửu–Tuất–Mùi (Trì Thế Chi Hình):
    // Person A: 1985 (Ất Sửu year -> Sửu), July 1985 (Mùi month -> Mùi), hour 12:00 (Ngọ)
    // Person B: 1994 (Giáp Tuất year -> Tuất), April 1994 (Thìn month), hour 00:30 (Tý)
    const triTheA = makeBirthInput({
      fullName: 'Bùi Đức Thành',
      gender: 'male',
      year: 1985,
      month: 7,
      day: 15,
      hour: 12,
      minute: 0,
    });
    const triTheB = makeBirthInput({
      fullName: 'Đinh Thảo Nguyên',
      gender: 'female',
      year: 1994,
      month: 4,
      day: 15,
      hour: 0,
      minute: 30,
    });

    const triTheReport = computeServerHopBan({
      personA: triTheA,
      personB: triTheB,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'HOP_TAC',
    });
    assertCleanNonMedicalProse(triTheReport);

    const triTheP4 = triTheReport.hopTac.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh');
    expect(triTheP4).toBeDefined();
    expect(
      triTheP4!.cautionsVi.some(
        (c) => c.includes('Tam Hình') && c.includes('Sửu–Tuất–Mùi') && c.includes('Trì Thế Chi Hình'),
      ),
    ).toBe(true);

    // 3) Negative control: no full 3-branch triad when Thân is missing
    // Person A: 1986 (Dần), May (Tỵ), 1986-05-15 (day branch != Thân), hour 12:00 (Ngọ)
    // Person B: 1991 (Mùi), Dec (Tý), 1991-12-14 (avoid Thân), hour 12:00 (Ngọ)
    const noTriadB = makeBirthInput({
      fullName: 'Phan Thanh Hà',
      gender: 'female',
      year: 1991,
      month: 12,
      day: 14,
      hour: 12,
      minute: 0,
    });
    const noTriadReport = computeServerHopBan({
      personA: voAnA,
      personB: noTriadB,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'HON_NHAN',
    });
    const noTriadP4 = noTriadReport.honNhan.pillars.find(
      (p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh',
    );
    expect(
      noTriadP4!.cautionsVi.some((c) => c.includes('ghép đủ Tam Hình Dần–Tỵ–Thân')),
    ).toBe(false);

    // 4) INVARIANT_3_PILLAR safety: unknown hour does NOT leak hour branch into Tam Hình
    const unknownHour0 = makeBirthInput({
      fullName: 'Ngô Nhật Minh',
      gender: 'male',
      year: 1992,
      month: 12,
      day: 15,
      hour: 0,
      minute: 0,
      hourCertaintyMode: 'UNKNOWN',
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
    });
    const unknownHour15 = makeBirthInput({
      ...unknownHour0,
      hour: 15, // Thân hour if leaked!
      minute: 30,
    });
    const inv0 = computeServerHopBan({
      personA: voAnA,
      personB: unknownHour0,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const inv15 = computeServerHopBan({
      personA: voAnA,
      personB: unknownHour15,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    expect(JSON.stringify(inv0)).toBe(JSON.stringify(inv15));
  });

  it('includes a non-medical, culturally grounded Tử Tức family-continuity & shared-home harmony check in HON_NHAN mode with zero fertility/medical claims', () => {
    const couples: Array<[ValidatedBirthInput, ValidatedBirthInput]> = [
      [
        makeBirthInput({
          fullName: 'Lý Tuấn Kiệt',
          gender: 'male',
          year: 1990,
          month: 5,
          day: 12,
          hour: 10,
          minute: 0,
        }),
        makeBirthInput({
          fullName: 'Đặng Phương Uyên',
          gender: 'female',
          year: 1992,
          month: 8,
          day: 20,
          hour: 14,
          minute: 0,
        }),
      ],
      [
        makeBirthInput({
          fullName: 'Trương Quốc Đạt',
          gender: 'male',
          year: 1988,
          month: 7,
          day: 18,
          hour: 10,
          minute: 0,
        }),
        makeBirthInput({
          fullName: 'Nguyễn Ngọc Diệp',
          gender: 'female',
          year: 1993,
          month: 3,
          day: 24,
          hour: 16,
          minute: 30,
        }),
      ],
      [
        makeBirthInput({
          fullName: 'Phạm Hữu Phúc',
          gender: 'male',
          year: 1995,
          month: 6,
          day: 15,
          hour: 6,
          minute: 30,
        }),
        makeBirthInput({
          fullName: 'Võ Minh Châu',
          gender: 'female',
          year: 1998,
          month: 4,
          day: 16,
          hour: 20,
          minute: 15,
        }),
      ],
    ];

    for (const [a, b] of couples) {
      const report = computeServerHopBan({
        personA: a,
        personB: b,
        activeSilo: 'nam-phai',
        targetYear: 2026,
        mode: 'HON_NHAN',
      });
      assertCleanNonMedicalProse(report);

      const p2 = report.honNhan.pillars.find((p) => p.id === 'doi_chieu_cung_chuyen_trach');
      expect(p2).toBeDefined();
      const allP2Notes = [...p2!.highlightsVi, ...p2!.cautionsVi];
      expect(
        allP2Notes.some((line) => line.includes('Tử Tức')),
        `Expected a culturally grounded Tử Tức harmony note for ${a.fullName} & ${b.fullName}`,
      ).toBe(true);
      expect(
        allP2Notes.some(
          (line) =>
            line.includes('tổ ấm') ||
            line.includes('gia phong') ||
            line.includes('gia đình') ||
            line.includes('dự án chung') ||
            line.includes('kế hoạch chung'),
        ),
      ).toBe(true);
    }
  });
});
