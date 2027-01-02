import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { answerQuestion, evalChartPredicate } from 'sovana-solver';
import chartBundleRoute from '../../api/chart/bundle.js';
import expertAskRoute from '../../api/expert/[action].js';
import rectInitRoute from '../../api/rectification/[action].js';
import rectStepRoute from '../../api/rectification/[action].js';
import trachNhatRoute from '../../api/trach-nhat.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  buildServerRectificationPayload,
  compile12CandidateChartsServer,
  initServerRectificationSession,
} from '../../api/_lib/rectification.js';
import type { ValidatedBirthInput } from '../../api/_lib/validation.js';

const FIXED_INQUIRY_MS = 1_770_000_000_000;

const AUDIT_DATES = [
  { label: '1962-04-11', year: 1962, month: 4, day: 11, gender: 'male' as const, loc: 'Hà Nội' },
  { label: '1983-06-07', year: 1983, month: 6, day: 7, gender: 'female' as const, loc: 'Huế' },
  { label: '1991-05-29', year: 1991, month: 5, day: 29, gender: 'male' as const, loc: 'TP.HCM' },
  { label: '1960-03-05', year: 1960, month: 3, day: 5, gender: 'female' as const, loc: 'Đà Nẵng' },
  { label: '1986-12-01', year: 1986, month: 12, day: 1, gender: 'male' as const, loc: 'Hải Phòng' },
  { label: '2008-09-12', year: 2008, month: 9, day: 12, gender: 'female' as const, loc: 'Cần Thơ' },
  { label: '1985-02-04-lapxuan', year: 1985, month: 2, day: 4, gender: 'male' as const, loc: 'Hà Nội' },
] as const;

const SILOS = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const;

function makeBirthInput(params: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  gender: 'male' | 'female';
  birthLocation: string;
  activeSilo: (typeof SILOS)[number];
  birthTimeMode: 'EXACT_TIME' | 'UNKNOWN' | 'TIME_WINDOW';
  lockedShichenBranch?: number | null;
  hospitalVerifiedHour?: boolean;
}) {
  return {
    name: 'Kiểm Chứng Bất Biến',
    gender: params.gender,
    year: params.year,
    month: params.month,
    day: params.day,
    hour: params.hour,
    minute: params.minute,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    birthLocation: params.birthLocation,
    currentLocation: params.birthLocation,
    activeSilo: params.activeSilo,
    targetYear: 2026,
    birthTimeMode: params.birthTimeMode,
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: params.hospitalVerifiedHour ?? false,
    lockedShichenBranch: params.lockedShichenBranch ?? null,
  };
}

async function postBundle(payload: Record<string, unknown>) {
  resetRateLimitStore();
  const res = await chartBundleRoute.fetch(
    new Request('http://localhost/api/chart/bundle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ includeAltSilos: true, includeXray: true, ...payload }),
    }),
  );
  expect(res.status).toBe(200);
  return (await res.json()) as Record<string, any>;
}

async function postExpertAsk(payload: Record<string, unknown>) {
  resetRateLimitStore();
  const res = await expertAskRoute.fetch(
    new Request('http://localhost/api/expert/ask', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
  expect(res.status).toBe(200);
  return (await res.json()) as { answer: Record<string, any> };
}

async function postTrachNhat(payload: Record<string, unknown>) {
  resetRateLimitStore();
  const res = await trachNhatRoute.fetch(
    new Request('http://localhost/api/trach-nhat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
  expect(res.status).toBe(200);
  return (await res.json()) as Record<string, any>;
}

describe('INVARIANT_ONLY Bit-Exact Dummy-Hour Invariance, Wire Sanitization & [LOW-1] Provenance', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('Group 1: /api/chart/bundle is 100% bit-exact invariant across dummy hours (3:15 vs 15:15 vs 23:30) across all 7 dates, 3 silos, UNKNOWN & TIME_WINDOW, and rectStatus null/INVARIANT_INTERSECTION', async () => {
    for (const d of AUDIT_DATES) {
      for (const silo of SILOS) {
        for (const mode of ['UNKNOWN', 'TIME_WINDOW'] as const) {
          for (const rectStatus of [null, 'INVARIANT_INTERSECTION'] as const) {
            const b3 = await postBundle({
              birthInput: makeBirthInput({
                year: d.year,
                month: d.month,
                day: d.day,
                hour: 3,
                minute: 15,
                gender: d.gender,
                birthLocation: d.loc,
                activeSilo: silo,
                birthTimeMode: mode,
              }),
              inquiryNowMs: FIXED_INQUIRY_MS,
              rectAnswers: [],
              ...(rectStatus ? { rectStatus } : {}),
            });

            const b15 = await postBundle({
              birthInput: makeBirthInput({
                year: d.year,
                month: d.month,
                day: d.day,
                hour: 15,
                minute: 15,
                gender: d.gender,
                birthLocation: d.loc,
                activeSilo: silo,
                birthTimeMode: mode,
              }),
              inquiryNowMs: FIXED_INQUIRY_MS,
              rectAnswers: [],
              ...(rectStatus ? { rectStatus } : {}),
            });

            const b23 = await postBundle({
              birthInput: makeBirthInput({
                year: d.year,
                month: d.month,
                day: d.day,
                hour: 23,
                minute: 30,
                gender: d.gender,
                birthLocation: d.loc,
                activeSilo: silo,
                birthTimeMode: mode,
              }),
              inquiryNowMs: FIXED_INQUIRY_MS,
              rectAnswers: [],
              ...(rectStatus ? { rectStatus } : {}),
            });

            const s3 = JSON.stringify(b3);
            expect(s3, `${d.label}/${silo}/${mode}/${rectStatus} h3 vs h15`).toBe(JSON.stringify(b15));
            expect(s3, `${d.label}/${silo}/${mode}/${rectStatus} h3 vs h23:30`).toBe(JSON.stringify(b23));

            expect(b3.effectiveShichenBranch).toBeNull();
            expect(b3.expertReport.mode).toBe('INVARIANT_ONLY');

            // All sheet slots strictly masked
            for (const key of ['activeSheet', 'namPhaiSheet', 'toanThuSheet'] as const) {
              expect(b3[key].isInvariantMasked).toBe(true);
              expect(b3[key].palacesByBranch).toHaveLength(0);
              expect(b3[key].menhBranch).toBe(-1);
              expect(b3[key].thanBranch).toBe(-1);
              expect(b3[key].daiHanCycles).toHaveLength(0);
              expect(b3[key].phiCungMatrix).toBeUndefined();
            }
            if (silo === 'bac-phai-phi-tinh') {
              expect(b3.bacPhaiSheet.isInvariantMasked).toBe(true);
              expect(b3.bacPhaiSheet.palacesByBranch).toHaveLength(0);
              expect(b3.bacPhaiSheet.phiCungMatrix).toBeUndefined();
            }

            // Temporal masked, date-only isoWallClock, numeric telemetry preserved
            expect(b3.temporal.inputEcho.isoWallClock).toMatch(/^\d{4}-\d{2}-\d{2}$/);
            expect(b3.temporal.trueSolarTime.shichenBranch).toBe(-1);
            expect(b3.temporal.trueSolarTime.shichenBranchVi).toBe('Chưa khóa giờ');
            expect(Number.isFinite(b3.temporal.trueSolarTime.eotMs)).toBe(true);
            expect(Number.isFinite(b3.temporal.trueSolarTime.longitudeCorrectionMs)).toBe(true);
            expect(b3.temporal.pillars.hourPillar.branchIndex).toBe(-1);
            expect(b3.temporal.pillars.hourPillar.labelVi).toBe('Chưa khóa giờ');

            // BaZi 3-pillar projection & zero 'hour' leakage
            const hourPillar = b3.bazi.pillars[3];
            expect(hourPillar.stemVi).toBe('Chưa rõ');
            expect(hourPillar.branchVi).toBe('Chưa khóa giờ');
            expect(hourPillar.stemElement).toBe('—');
            expect(hourPillar.branchElement).toBe('—');
            expect(hourPillar.hiddenStems).toHaveLength(0);
            expect(b3.bazi.mingGong).toBeUndefined();
            expect(b3.bazi.strengthClass).toBeNull();
            expect(b3.bazi.dayMasterScoreBps).toBeNull();
            expect(b3.bazi.phuUcDungThan).toBeUndefined();
            expect(b3.bazi.dungThanSynthesis).toBeUndefined();
            expect(b3.bazi.strengthBreakdown).toBeUndefined();
            for (const si of b3.bazi.interactions.stemInteractions) {
              expect(si.positions).not.toContain('hour');
            }
            for (const bi of b3.bazi.interactions.branchInteractions) {
              expect(bi.positions).not.toContain('hour');
            }
            for (const ts of b3.bazi.thanSat) {
              expect(ts.pillarPositions).not.toContain('hour');
            }
            if (b3.bazi.luuNien) {
              for (const si of b3.bazi.luuNien.interactions.stemInteractions) {
                expect(si.positions).not.toContain('hour');
              }
              for (const bi of b3.bazi.luuNien.interactions.branchInteractions) {
                expect(bi.positions).not.toContain('hour');
              }
            }
            for (const ln of b3.bazi.luuNguyet) {
              for (const si of ln.interactions.stemInteractions) {
                expect(si.positions).not.toContain('hour');
              }
              for (const bi of ln.interactions.branchInteractions) {
                expect(bi.positions).not.toContain('hour');
              }
            }

            // Zero un-intersected Zi Wei / cross rules when rectAnswers is empty
            for (const chip of b3.allProvenanceChips) {
              expect(['bazi', 'liuyao']).toContain(chip.silo);
            }
          }
        }
      }
    }
  });

  it('Group 2: /api/chart/bundle rectified INVARIANT_INTERSECTION (6x NA answers) is 100% bit-exact invariant and filters conflicts strictly to invariant nodes', async () => {
    const mkInput = (hour: number, minute: number) =>
      makeBirthInput({
        year: 1991,
        month: 5,
        day: 29,
        hour,
        minute,
        gender: 'male',
        birthLocation: 'TP.HCM',
        activeSilo: 'nam-phai',
        birthTimeMode: 'UNKNOWN',
      });

    // Step through 6x final ("Không rõ") answers on h=3
    const initRes = await rectInitRoute.fetch(
      new Request('http://localhost/api/rectification/init', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ birthInput: mkInput(3, 15) }),
      }),
    );
    expect(initRes.status).toBe(200);
    let state = (await initRes.json()) as {
      status: string;
      posteriors: Array<{ isBirthInput: boolean }>;
      nextQuestion: { id: string; options: Array<{ id: string }> } | null;
    };
    // Verify isBirthInput is never leaked in UNKNOWN mode
    expect(state.posteriors.every((p) => p.isBirthInput === false)).toBe(true);

    const answers: Array<{ questionId: string; optionId: string }> = [];
    while (state.status === 'IN_PROGRESS' && state.nextQuestion && answers.length < 6) {
      const naOpt = state.nextQuestion.options[state.nextQuestion.options.length - 1]!;
      answers.push({ questionId: state.nextQuestion.id, optionId: naOpt.id });
      resetRateLimitStore();
      const stepRes = await rectStepRoute.fetch(
        new Request('http://localhost/api/rectification/step', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ birthInput: mkInput(3, 15), answers }),
        }),
      );
      expect(stepRes.status).toBe(200);
      state = (await stepRes.json()) as typeof state;
    }
    expect(state.status).toBe('INVARIANT_INTERSECTION');

    const b3 = await postBundle({
      birthInput: mkInput(3, 15),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: answers,
      rectStatus: 'INVARIANT_INTERSECTION',
    });
    const b15 = await postBundle({
      birthInput: mkInput(15, 15),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: answers,
      rectStatus: 'INVARIANT_INTERSECTION',
    });
    const b23 = await postBundle({
      birthInput: mkInput(23, 30),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: answers,
      rectStatus: 'INVARIANT_INTERSECTION',
    });

    expect(JSON.stringify(b3)).toBe(JSON.stringify(b15));
    expect(JSON.stringify(b3)).toBe(JSON.stringify(b23));
    expect(b3.effectiveShichenBranch).toBeNull();
    expect(b3.expertReport.mode).toBe('INVARIANT_ONLY');

    const chipIds = new Set(b3.allProvenanceChips.map((c: { nodeId: string }) => c.nodeId));
    for (const cf of b3.conflicts) {
      expect(cf.positiveNodeIds.length).toBeGreaterThan(0);
      expect(cf.negativeNodeIds.length).toBeGreaterThan(0);
      for (const id of cf.positiveNodeIds) expect(chipIds.has(id)).toBe(true);
      for (const id of cf.negativeNodeIds) expect(chipIds.has(id)).toBe(true);
    }
  });

  it('Group 3: /api/expert/ask enforces INVARIANT_ONLY across all 3 silos, UNKNOWN/TIME_WINDOW, and rectStatus null/IN_PROGRESS/INVARIANT_INTERSECTION with 100% bit-exact dummy-hour invariance & zero 3-pillar Dụng Thần/strength leak', async () => {
    const sampleDate = AUDIT_DATES[0];
    const refBundle = await postBundle({
      birthInput: makeBirthInput({
        year: sampleDate.year,
        month: sampleDate.month,
        day: sampleDate.day,
        hour: 3,
        minute: 15,
        gender: sampleDate.gender,
        birthLocation: sampleDate.loc,
        activeSilo: 'nam-phai',
        birthTimeMode: 'UNKNOWN',
      }),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: [],
    });
    expect(refBundle.bazi.dungThanSynthesis).toBeUndefined();
    expect(refBundle.bazi.phuUcDungThan).toBeUndefined();
    expect(refBundle.bazi.strengthClass).toBeNull();

    for (const silo of SILOS) {
      for (const mode of ['UNKNOWN', 'TIME_WINDOW'] as const) {
        for (const rectStatus of [null, 'IN_PROGRESS', 'INVARIANT_INTERSECTION'] as const) {
          const askWith = (hour: number, minute: number) =>
            postExpertAsk({
              birthInput: makeBirthInput({
                year: sampleDate.year,
                month: sampleDate.month,
                day: sampleDate.day,
                hour,
                minute,
                gender: sampleDate.gender,
                birthLocation: sampleDate.loc,
                activeSilo: silo,
                birthTimeMode: mode,
              }),
              rectAnswers: [],
              ...(rectStatus ? { rectStatus } : {}),
              topicId: 'cong-danh',
              questionText: 'Công việc năm nay có nên chuyển hướng không?',
            });

          const a3 = await askWith(3, 15);
          const a15 = await askWith(15, 15);
          const a23 = await askWith(23, 30);

          expect(a3.answer.mode, `${silo}/${mode}/${rectStatus}`).toBe('INVARIANT_ONLY');
          expect(a3.answer.evidence.focusPalaces).toEqual([]);
          expect(JSON.stringify(a3.answer)).toBe(JSON.stringify(a15.answer));
          expect(JSON.stringify(a3.answer)).toBe(JSON.stringify(a23.answer));
          expect(a3.answer.verdictVi).not.toMatch(/Thân\s*(Vượng|Nhược)|Dụng\s*Thần\s+hành\s+(Kim|Mộc|Thủy|Hỏa|Thổ)/i);
          expect(a3.answer.verdictVi).toContain(refBundle.bazi.dayMasterStemVi);
        }
      }
    }
  });

  it('Group 4: [LOW-1] bac-phai-phi-tinh FULL mode emits zero Nam Phái Tân Biên / Nghiệm Lý provenance fallback misattributions', async () => {
    const b = await postBundle({
      birthInput: makeBirthInput({
        year: 1990,
        month: 6,
        day: 15,
        hour: 14,
        minute: 30,
        gender: 'male',
        birthLocation: 'Hà Nội',
        activeSilo: 'bac-phai-phi-tinh',
        birthTimeMode: 'EXACT_TIME',
        hospitalVerifiedHour: true,
      }),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: [],
      rectStatus: 'HOSPITAL_VERIFIED',
    });

    const coreChips = b.domainSections
      .flatMap((s: { items: Array<Record<string, any>> }) => s.items)
      .filter((item: Record<string, any>) => String(item.nodeId).startsWith('CORE-') && item.silo === 'bac-phai-phi-tinh');

    expect(coreChips.length).toBeGreaterThanOrEqual(1);
    for (const chip of coreChips) {
      expect(chip.classicalSource).not.toContain('Tân Biên');
      expect(chip.classicalSource).not.toContain('Nghiệm Lý');
    }
    const luuNienChip = coreChips.find((c: Record<string, any>) => c.nodeId === 'CORE-LUUNIEN-2026');
    expect(luuNienChip).toBeTruthy();
    expect(luuNienChip.classicalSource).toContain('Bắc Phái Phi Tinh');
  });

  it('Group 5: Zero regression on LOCKED & EXACT_TIME FULL mode (UNKNOWN + lockedShichenBranch=5 returns FULL 12 palaces identically across dummy hours)', async () => {
    const b3 = await postBundle({
      birthInput: makeBirthInput({
        year: 1991,
        month: 5,
        day: 29,
        hour: 3,
        minute: 15,
        gender: 'male',
        birthLocation: 'TP.HCM',
        activeSilo: 'nam-phai',
        birthTimeMode: 'UNKNOWN',
        lockedShichenBranch: 5,
      }),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: [],
      rectStatus: 'LOCKED',
    });

    const b15 = await postBundle({
      birthInput: makeBirthInput({
        year: 1991,
        month: 5,
        day: 29,
        hour: 15,
        minute: 15,
        gender: 'male',
        birthLocation: 'TP.HCM',
        activeSilo: 'nam-phai',
        birthTimeMode: 'UNKNOWN',
        lockedShichenBranch: 5,
      }),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: [],
      rectStatus: 'LOCKED',
    });

    expect(b3.expertReport.mode).toBe('FULL');
    expect(b3.effectiveShichenBranch).toBe(5);
    expect(b3.activeSheet.palacesByBranch).toHaveLength(12);
    expect(b3.activeSheet.isInvariantMasked).toBeUndefined();
    expect(b3.chartSha256).toBe(b15.chartSha256);
    expect(b3.activeSheet.menhBranch).toBe(b15.activeSheet.menhBranch);
  });

  it('Group 6: [HIGH-1] LOCKED (lockedShichenBranch=0 & 6) on UNKNOWN/TIME_WINDOW is bit-exact invariant across dummy hours 0:00, 12:00, 23:30 in /api/chart/bundle AND /api/expert/ask while EXACT_TIME Late-Tý 23:30 remains preserved', async () => {
    for (const mode of ['UNKNOWN', 'TIME_WINDOW'] as const) {
      for (const lockedBranch of [0, 6] as const) {
        const mkLocked = (hour: number, minute: number) =>
          makeBirthInput({
            year: 1990,
            month: 6,
            day: 15,
            hour,
            minute,
            gender: 'male',
            birthLocation: 'Hà Nội',
            activeSilo: 'nam-phai',
            birthTimeMode: mode,
            lockedShichenBranch: lockedBranch,
          });

        const b0 = await postBundle({
          birthInput: mkLocked(0, 0),
          inquiryNowMs: FIXED_INQUIRY_MS,
          rectAnswers: [],
          rectStatus: 'LOCKED',
        });
        const b12 = await postBundle({
          birthInput: mkLocked(12, 0),
          inquiryNowMs: FIXED_INQUIRY_MS,
          rectAnswers: [],
          rectStatus: 'LOCKED',
        });
        const b23 = await postBundle({
          birthInput: mkLocked(23, 30),
          inquiryNowMs: FIXED_INQUIRY_MS,
          rectAnswers: [],
          rectStatus: 'LOCKED',
        });

        expect(b0.expertReport.mode).toBe('FULL');
        expect(b0.effectiveShichenBranch).toBe(lockedBranch);
        expect(b0.temporal.pillars.dayPillar.labelVi).toBe('Tân Hợi');
        expect(JSON.stringify(b0), `${mode}/branch=${lockedBranch} bundle 0:00 vs 12:00`).toBe(
          JSON.stringify(b12),
        );
        expect(JSON.stringify(b0), `${mode}/branch=${lockedBranch} bundle 0:00 vs 23:30`).toBe(
          JSON.stringify(b23),
        );

        const a0 = await postExpertAsk({
          birthInput: mkLocked(0, 0),
          rectAnswers: [],
          rectStatus: 'LOCKED',
          topicId: 'suc-khoe',
          questionText: 'Sức khỏe năm nay cần lưu ý gì?',
        });
        const a12 = await postExpertAsk({
          birthInput: mkLocked(12, 0),
          rectAnswers: [],
          rectStatus: 'LOCKED',
          topicId: 'suc-khoe',
          questionText: 'Sức khỏe năm nay cần lưu ý gì?',
        });
        const a23 = await postExpertAsk({
          birthInput: mkLocked(23, 30),
          rectAnswers: [],
          rectStatus: 'LOCKED',
          topicId: 'suc-khoe',
          questionText: 'Sức khỏe năm nay cần lưu ý gì?',
        });

        expect(a0.answer.mode).toBe('FULL');
        expect(JSON.stringify(a0.answer), `${mode}/branch=${lockedBranch} ask 0:00 vs 12:00`).toBe(
          JSON.stringify(a12.answer),
        );
        expect(JSON.stringify(a0.answer), `${mode}/branch=${lockedBranch} ask 0:00 vs 23:30`).toBe(
          JSON.stringify(a23.answer),
        );
      }
    }

    // EXACT_TIME 23:30 with lateZiPolicy: 'next-day' MUST still shift Day Pillar to next day (Nhâm Tý vs Tân Hợi)
    const exactNoon = await postBundle({
      birthInput: makeBirthInput({
        year: 1990,
        month: 6,
        day: 15,
        hour: 12,
        minute: 0,
        gender: 'male',
        birthLocation: 'Hà Nội',
        activeSilo: 'nam-phai',
        birthTimeMode: 'EXACT_TIME',
        hospitalVerifiedHour: true,
      }),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: [],
    });
    const exactLateZi = await postBundle({
      birthInput: makeBirthInput({
        year: 1990,
        month: 6,
        day: 15,
        hour: 23,
        minute: 30,
        gender: 'male',
        birthLocation: 'Hà Nội',
        activeSilo: 'nam-phai',
        birthTimeMode: 'EXACT_TIME',
        hospitalVerifiedHour: true,
      }),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: [],
    });
    expect(exactNoon.temporal.pillars.dayPillar.labelVi).toBe('Tân Hợi');
    expect(exactLateZi.temporal.pillars.dayPillar.labelVi).toBe('Nhâm Tý');
    expect(exactLateZi.temporal.pillars.dayPillar.labelVi).not.toBe(
      exactNoon.temporal.pillars.dayPillar.labelVi,
    );
  });

  it('Group 7: [HIGH-3] POST /api/trach-nhat enforces INVARIANT_ONLY 3-pillar BaZi (menhBranchVi === "") & bit-exact dummy-hour invariance (h=3, 15, 23), handles overseas currentLocation, and preserves EXACT_TIME', async () => {
    const cases = [
      { year: 1962, month: 4, day: 11, gender: 'male' as const, mode: 'UNKNOWN' as const },
      { year: 1983, month: 6, day: 7, gender: 'female' as const, mode: 'TIME_WINDOW' as const },
      { year: 2008, month: 9, day: 12, gender: 'female' as const, mode: 'TIME_WINDOW' as const },
    ];

    for (const tc of cases) {
      const mkReq = (hour: number, minute: number, currentLocation = 'Hà Nội') => ({
        startDate: '2026-06-01',
        endDate: '2026-06-14',
        activity: 'KHAI_TRUONG',
        location: 'Hà Nội',
        calendarMode: 'VN_HISTORICAL',
        topN: 5,
        birthInput: {
          ...makeBirthInput({
            year: tc.year,
            month: tc.month,
            day: tc.day,
            hour,
            minute,
            gender: tc.gender,
            birthLocation: 'Hà Nội',
            activeSilo: 'nam-phai',
            birthTimeMode: tc.mode,
          }),
          currentLocation,
        },
      });

      const r3 = await postTrachNhat(mkReq(3, 15));
      const r15 = await postTrachNhat(mkReq(15, 15));
      const r23 = await postTrachNhat(mkReq(23, 30));

      expect(r3.personalProfile.menhBranchVi).toBe('');
      expect(r3.sha256, `${tc.year}/${tc.mode} h3 vs h15 sha256`).toBe(r15.sha256);
      expect(r3.sha256, `${tc.year}/${tc.mode} h3 vs h23 sha256`).toBe(r23.sha256);
      expect(JSON.stringify(r3.personalProfile)).toBe(JSON.stringify(r15.personalProfile));
      expect(JSON.stringify(r3.personalProfile)).toBe(JSON.stringify(r23.personalProfile));
      expect(JSON.stringify(r3.days)).toBe(JSON.stringify(r15.days));
      expect(JSON.stringify(r3.days)).toBe(JSON.stringify(r23.days));

      // Overseas / abbreviated currentLocation must not fail 400 and must remain bit-exact identical
      const rTokyo = await postTrachNhat(mkReq(15, 15, 'Tokyo'));
      const rTphcm = await postTrachNhat(mkReq(15, 15, 'TP.HCM'));
      expect(rTokyo.sha256).toBe(r3.sha256);
      expect(rTphcm.sha256).toBe(r3.sha256);
    }

    // EXACT_TIME still populates menhBranchVi & personal chart scoring unchanged (even with overseas currentLocation)
    const exactTn = await postTrachNhat({
      startDate: '2026-06-01',
      endDate: '2026-06-14',
      activity: 'KHAI_TRUONG',
      location: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
      topN: 5,
      birthInput: {
        ...makeBirthInput({
          year: 1962,
          month: 4,
          day: 11,
          hour: 15,
          minute: 15,
          gender: 'male',
          birthLocation: 'Hà Nội',
          activeSilo: 'nam-phai',
          birthTimeMode: 'EXACT_TIME',
          hospitalVerifiedHour: true,
        }),
        currentLocation: 'Tokyo',
      },
    });
    expect(exactTn.personalProfile.menhBranchVi).toBeTruthy();
    expect(exactTn.personalProfile.menhBranchVi.length).toBeGreaterThan(0);
  });

  it('Group 8: [HIGH-NEW] Spoofed rectStatus="LOCKED" with lockedShichenBranch=null & rectAnswers=[] enforces INVARIANT_ONLY on BOTH /api/chart/bundle and /api/expert/ask (UNKNOWN & TIME_WINDOW, bit-exact across dummy hours), while real answer-converged LOCKED still returns FULL', async () => {
    // Part A: Spoofed / stale client rectStatus: 'LOCKED' must NEVER bypass INVARIANT_ONLY
    for (const mode of ['UNKNOWN', 'TIME_WINDOW'] as const) {
      for (const silo of SILOS) {
        const mkUnconfirmed = (hour: number, minute: number) =>
          makeBirthInput({
            year: 1990,
            month: 6,
            day: 15,
            hour,
            minute,
            gender: 'male',
            birthLocation: 'Hà Nội',
            activeSilo: silo,
            birthTimeMode: mode,
            lockedShichenBranch: null,
            hospitalVerifiedHour: false,
          });

        const refBundle = await postBundle({
          birthInput: mkUnconfirmed(12, 0),
          inquiryNowMs: FIXED_INQUIRY_MS,
          rectAnswers: [],
        });
        const b3 = await postBundle({
          birthInput: mkUnconfirmed(3, 15),
          inquiryNowMs: FIXED_INQUIRY_MS,
          rectAnswers: [],
          rectStatus: 'LOCKED',
        });
        const b15 = await postBundle({
          birthInput: mkUnconfirmed(15, 15),
          inquiryNowMs: FIXED_INQUIRY_MS,
          rectAnswers: [],
          rectStatus: 'LOCKED',
        });
        const b23 = await postBundle({
          birthInput: mkUnconfirmed(23, 30),
          inquiryNowMs: FIXED_INQUIRY_MS,
          rectAnswers: [],
          rectStatus: 'LOCKED',
        });

        expect(b3.expertReport.mode, `bundle ${mode}/${silo}`).toBe('INVARIANT_ONLY');
        expect(b3.effectiveShichenBranch).toBeNull();
        expect(b3.activeSheet.isInvariantMasked).toBe(true);
        expect(b3.activeSheet.palacesByBranch).toHaveLength(0);
        expect(JSON.stringify(b3)).toBe(JSON.stringify(refBundle));
        expect(JSON.stringify(b3)).toBe(JSON.stringify(b15));
        expect(JSON.stringify(b3)).toBe(JSON.stringify(b23));

        const askPayload = (hour: number, minute: number, rectStatus?: 'LOCKED') => ({
          birthInput: mkUnconfirmed(hour, minute),
          rectAnswers: [],
          ...(rectStatus ? { rectStatus } : {}),
          topicId: 'cong-danh',
          questionText: 'Công danh năm 2026 thế nào?',
        });

        const refAsk = await postExpertAsk(askPayload(12, 0));
        const a3 = await postExpertAsk(askPayload(3, 15, 'LOCKED'));
        const a15 = await postExpertAsk(askPayload(15, 15, 'LOCKED'));
        const a23 = await postExpertAsk(askPayload(23, 30, 'LOCKED'));

        expect(a3.answer.mode, `ask ${mode}/${silo}`).toBe('INVARIANT_ONLY');
        expect(a3.answer.evidence.focusPalaces).toEqual([]);
        expect(JSON.stringify(a3.answer)).toBe(JSON.stringify(refAsk.answer));
        expect(JSON.stringify(a3.answer)).toBe(JSON.stringify(a15.answer));
        expect(JSON.stringify(a3.answer)).toBe(JSON.stringify(a23.answer));
      }
    }

    // Part B: Real server-replayed rectAnswers converging to LOCKED (lockedBranch !== null) still activate FULL mode cleanly
    const targetBranch = 5;
    const convProfile: ValidatedBirthInput = {
      id: 'group8-converged',
      fullName: 'Kiểm Chứng Bất Biến',
      gender: 'male',
      year: 1994,
      month: 7,
      day: 19,
      hour: 12,
      minute: 0,
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      birthLocation: 'Hà Nội',
      currentLocation: 'Hà Nội',
      activeSilo: 'nam-phai',
      targetYear: 2026,
      hourCertaintyMode: 'UNKNOWN',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: 'engineering_tech',
    };
    const candidateCharts = compile12CandidateChartsServer(convProfile);
    const targetChart = candidateCharts[targetBranch]!;
    const { session } = initServerRectificationSession(convProfile, candidateCharts);
    let state = session.state;
    const convergingAnswers: Array<{ questionId: string; optionId: string }> = [];

    let guard = 0;
    while (state.status === 'ACTIVE' && guard < 6) {
      const vm = buildServerRectificationPayload(
        state,
        session.state.entropyMillibits,
        false,
        null,
        targetChart.temporal.trueSolarTime.shichenBranch,
        session.compiledBank,
        'UNKNOWN',
      );
      const nextQ = vm.nextQuestion!;
      const compiledQ = session.compiledBank.find((q) => q.id === nextQ.id)!;
      const preds = compiledQ.chartPredicates ?? {};
      let chosenOptId = nextQ.options.find((o) => !o.id.endsWith('_NA'))?.id ?? nextQ.options[0]!.id;
      let matched = false;
      for (const opt of nextQ.options) {
        const pred = preds[opt.id];
        if (pred && pred.op !== 'otherwise' && evalChartPredicate(pred, targetChart)) {
          chosenOptId = opt.id;
          matched = true;
          break;
        }
      }
      if (!matched) {
        const otherwiseOpt = nextQ.options.find((o) => preds[o.id]?.op === 'otherwise');
        if (otherwiseOpt) chosenOptId = otherwiseOpt.id;
      }
      convergingAnswers.push({ questionId: nextQ.id, optionId: chosenOptId });
      state = answerQuestion(state, nextQ.id, chosenOptId, session.compiledBank);
      guard++;
    }
    expect(state.status).toBe('LOCKED');
    expect(state.lockedShichenBranch).toBe(targetBranch);

    const mkConvReqBirth = (hour: number, minute: number) =>
      makeBirthInput({
        year: 1994,
        month: 7,
        day: 19,
        hour,
        minute,
        gender: 'male',
        birthLocation: 'Hà Nội',
        activeSilo: 'nam-phai',
        birthTimeMode: 'UNKNOWN',
        lockedShichenBranch: null,
      });

    const convBundle3 = await postBundle({
      birthInput: mkConvReqBirth(3, 15),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: convergingAnswers,
    });
    const convBundle23 = await postBundle({
      birthInput: mkConvReqBirth(23, 30),
      inquiryNowMs: FIXED_INQUIRY_MS,
      rectAnswers: convergingAnswers,
    });
    expect(convBundle3.expertReport.mode).toBe('FULL');
    expect(convBundle3.effectiveShichenBranch).toBe(targetBranch);
    expect(convBundle3.activeSheet.palacesByBranch).toHaveLength(12);
    expect(JSON.stringify(convBundle3)).toBe(JSON.stringify(convBundle23));

    const convAsk3 = await postExpertAsk({
      birthInput: mkConvReqBirth(3, 15),
      rectAnswers: convergingAnswers,
      topicId: 'cong-danh',
      questionText: 'Công danh năm 2026 thế nào?',
    });
    const convAsk23 = await postExpertAsk({
      birthInput: mkConvReqBirth(23, 30),
      rectAnswers: convergingAnswers,
      topicId: 'cong-danh',
      questionText: 'Công danh năm 2026 thế nào?',
    });
    expect(convAsk3.answer.mode).toBe('FULL');
    expect(convAsk3.answer.evidence.focusPalaces.length).toBeGreaterThan(0);
    expect(JSON.stringify(convAsk3.answer)).toBe(JSON.stringify(convAsk23.answer));
  });
});
