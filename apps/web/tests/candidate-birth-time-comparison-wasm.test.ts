import { beforeAll, describe, expect, it } from 'vitest';
import type { WebFullBundle } from '../src/types/viewModels';

let computeServerChartBundle: any;
let buildReadingDocumentForBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const readingModule = new URL('../../../api/_lib/readingEvidenceBuilder.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  ({ buildReadingDocumentForBundle } = await import(/* @vite-ignore */ readingModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});
function chart(hour: number, minute = 0): WebFullBundle {
  const birthInput = { id:'synthetic', fullName:'', gender:'male' as const, year:1995, month:6, day:15, hour, minute,
    birthLocation:'Hà Nội', currentLocation:'', calendarMode:'VN_UTC7' as const, leapMonthPolicy:'keep' as const,
    lateZiPolicy:'next-day' as const, timeMode:'civil' as const, activeSilo:'nam-phai' as const, targetYear:2026,
    hourCertaintyMode:'EXACT_TIME' as const, birthTimeWindow:'SANG' as const, hospitalVerifiedHour:true,
    lockedShichenBranch:null, careerCategory:'engineering_tech' as const };
  const result = computeServerChartBundle({birthInput, customCoinLines:null, inquiryNowMs:Date.UTC(2026,0,1), rectAnswers:[], rectStatus:null});
  if (!result.ok) throw new Error(result.message);
  const readingDocument = buildReadingDocumentForBundle(result.bundle, undefined, {
    hourCertaintyMode: birthInput.hourCertaintyMode,
    targetYear: birthInput.targetYear,
  });
  return { ...result.bundle, readingDocument } as WebFullBundle;
}
const palaceChi = (bundle: WebFullBundle, name: string) =>
  bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === name)?.branchVi;
const pillar = (bundle: WebFullBundle, index: number) => `${bundle.bazi.pillars[index]!.stemVi} ${bundle.bazi.pillars[index]!.branchVi}`;

describe('candidate birth time comparison from synthetic WASM charts', () => {
  it('compares same-birth cross-canh charts with stable day pillar and changed palace evidence', async () => {
    const { compareCandidateBirthTimes } = await import('../src/components/plain-reading/candidateBirthTimeComparison');
    const early = chart(2);
    const late = chart(10);
    const result = compareCandidateBirthTimes(
      { sampleTime: '02:00', bundle: early },
      { sampleTime: '10:00', bundle: late },
    );
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') throw new Error(result.reason);
    expect(result).not.toHaveProperty('recommended');
    expect(result).not.toHaveProperty('score');

    const quanLoc = result.rows.find((r) => r.palace === 'Quan Lộc')!;
    const phuThe = result.rows.find((r) => r.palace === 'Phu Thê')!;
    expect(quanLoc.first.cungChi).toBe(palaceChi(early, 'Quan Lộc'));
    expect(quanLoc.second.cungChi).toBe(palaceChi(late, 'Quan Lộc'));
    expect(phuThe.first.cungChi).toBe(palaceChi(early, 'Phu Thê'));
    expect(phuThe.second.cungChi).toBe(palaceChi(late, 'Phu Thê'));

    const rule840 = quanLoc.first.evidence.find((e) => e.section === 'II.8.40' || e.section === '8.40');
    expect(rule840).toBeTruthy();
    expect(rule840?.term).toContain('Thiên Hình');
    expect(rule840?.condition).toMatch(/Dậu/);
    expect(rule840?.source).toMatch(/8\.40/);
    const rule822 = quanLoc.second.evidence.find((e) => e.section === 'II.8.22' || e.section === '8.22');
    expect(rule822).toBeTruthy();
    expect(rule822?.term).toContain('Thiên Mã');
    expect(rule822?.condition).toMatch(/Tỵ/);
    expect(rule822?.source).toMatch(/8\.22/);
    expect(quanLoc.evidenceStatus).toBe('differs');

    expect(phuThe.first.evidence.some((e) => e.section === 'II.14.3' || e.section === '14.3')).toBe(true);
    expect(phuThe.second.evidence.some((e) => e.section === 'II.14.25' || e.section === '14.25')).toBe(true);
    expect(phuThe.evidenceStatus).toBe('differs');

    expect(result.bazi.dayPillar.first).toBe(pillar(early, 2));
    expect(result.bazi.dayPillar.second).toBe(pillar(late, 2));
    expect(result.bazi.dayPillar.first).toBe(result.bazi.dayPillar.second);
    expect(result.bazi.dayPillar.differs).toBe(false);
    expect(result.bazi.hourPillar.first).toBe(pillar(early, 3));
    expect(result.bazi.hourPillar.second).toBe(pillar(late, 3));
    expect(result.bazi.hourPillar.status).toBe('differs');
  });

  it('flags a differing day pillar between two actual late-Zi charts without forcing agreement', async () => {
    const { compareCandidateBirthTimes } = await import('../src/components/plain-reading/candidateBirthTimeComparison');
    const beforeZi = chart(22);
    const lateZi = chart(23, 30);
    const result = compareCandidateBirthTimes(
      { sampleTime: '22:00', bundle: beforeZi },
      { sampleTime: '23:30', bundle: lateZi },
    );
    expect(result.status).toBe('ok');
    if (result.status !== 'ok') throw new Error(result.reason);
    expect(result.bazi.dayPillar.first).toBe(pillar(beforeZi, 2));
    expect(result.bazi.dayPillar.second).toBe(pillar(lateZi, 2));
    expect(result.bazi.dayPillar.differs).toBe(true);
    expect(result.bazi.dayPillar.warning).toMatch(/trụ ngày khác nhau/i);
  });

  it('refuses identical sampled times, invalid sample times and missing or unknown hour bundles', async () => {
    const { compareCandidateBirthTimes } = await import('../src/components/plain-reading/candidateBirthTimeComparison');
    const chartA = chart(2);
    const chartB = chart(10);
    expect(compareCandidateBirthTimes({ sampleTime: '02:00', bundle: chartA }, { sampleTime: '02:00', bundle: chartB }))
      .toEqual({ status: 'refused', reason: 'IDENTICAL_SAMPLE_TIME' });
    expect(compareCandidateBirthTimes({ sampleTime: '2:00', bundle: chartA }, { sampleTime: '10:00', bundle: chartB }))
      .toEqual({ status: 'refused', reason: 'INVALID_SAMPLE_TIME' });

    const missingHour = structuredClone(chartA);
    missingHour.effectiveShichenBranch = null;
    expect(compareCandidateBirthTimes({ sampleTime: '02:00', bundle: missingHour }, { sampleTime: '10:00', bundle: chartB }))
      .toEqual({ status: 'refused', reason: 'UNKNOWN_HOUR_BUNDLE' });

    const brokenPillar = structuredClone(chartB);
    brokenPillar.bazi.pillars[3].branchVi = '—';
    expect(compareCandidateBirthTimes({ sampleTime: '02:00', bundle: chartA }, { sampleTime: '10:00', bundle: brokenPillar }))
      .toEqual({ status: 'refused', reason: 'UNKNOWN_HOUR_BUNDLE' });

    expect(compareCandidateBirthTimes({ sampleTime: '02:00', bundle: undefined as unknown as WebFullBundle }, { sampleTime: '10:00', bundle: chartB }))
      .toEqual({ status: 'refused', reason: 'MISSING_HOUR_BUNDLE' });
  });
});
