import { describe, expect, it } from 'vitest';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { validateBirthInput } from '../../api/_lib/validation.js';
import feedbackHandler from '../../api/health.js';

describe('Civil time default vs True Solar Time (Bug 1 & Bug 2 regression)', () => {
  it('keeps 08:50 TP.HCM in Giờ Thìn by default (civil) even when True Solar Time crosses into Giờ Tỵ', async () => {
    await ensureServerDataReady();

    // 1995-11-03 08:50 at TP.HCM (~106.66°E, EoT ~+16.3m => True Solar Time ~09:13 Giờ Tỵ)
    const civilCheck = validateBirthInput({
      gender: 'female',
      year: 1995,
      month: 11,
      day: 3,
      hour: 8,
      minute: 50,
      birthLocation: 'TP. Hồ Chí Minh',
      activeSilo: 'nam-phai',
    });
    expect(civilCheck.ok).toBe(true);
    if (!civilCheck.ok) return;
    expect(civilCheck.data.timeMode).toBe('civil');

    const civilRes = computeServerChartBundle({
      birthInput: civilCheck.data,
      customCoinLines: null,
      inquiryNowMs: Date.UTC(2026, 5, 1, 5, 0, 0),
      rectAnswers: [],
      rectStatus: null,
    });
    expect(civilRes.ok).toBe(true);
    if (!civilRes.ok) return;

    const civilBundle = civilRes.bundle as {
      effectiveShichenBranch: number;
      temporal: {
        timeMode: string;
        civilTime: { shichenBranch: number; shichenBranchVi: string; isDivergentFromSolar: boolean };
        trueSolarTime: { shichenBranch: number; shichenBranchVi: string };
      };
      activeSheet: { menhBranch: number };
    };

    // Civil time is Thìn (4), while astronomical True Solar Time is Tỵ (5)
    expect(civilBundle.temporal.timeMode).toBe('civil');
    expect(civilBundle.temporal.civilTime.shichenBranch).toBe(4);
    expect(civilBundle.temporal.civilTime.shichenBranchVi).toBe('Thìn');
    expect(civilBundle.temporal.trueSolarTime.shichenBranch).toBe(5);
    expect(civilBundle.temporal.civilTime.isDivergentFromSolar).toBe(true);
    expect(civilBundle.effectiveShichenBranch).toBe(4);

    // Switching explicitly to true-solar shifts to Giờ Tỵ (5) and moves Mệnh counter-clockwise by 1
    const solarCheck = validateBirthInput({
      gender: 'female',
      year: 1995,
      month: 11,
      day: 3,
      hour: 8,
      minute: 50,
      birthLocation: 'TP. Hồ Chí Minh',
      activeSilo: 'nam-phai',
      timeMode: 'true-solar',
    });
    expect(solarCheck.ok).toBe(true);
    if (!solarCheck.ok) return;

    const solarRes = computeServerChartBundle({
      birthInput: solarCheck.data,
      customCoinLines: null,
      inquiryNowMs: Date.UTC(2026, 5, 1, 5, 0, 0),
      rectAnswers: [],
      rectStatus: null,
    });
    expect(solarRes.ok).toBe(true);
    if (!solarRes.ok) return;
    const solarBundle = solarRes.bundle as {
      effectiveShichenBranch: number;
      activeSheet: { menhBranch: number };
    };
    expect(solarBundle.effectiveShichenBranch).toBe(5);
    expect((civilBundle.activeSheet.menhBranch - solarBundle.activeSheet.menhBranch + 12) % 12).toBe(1);
  });
});

describe('POST /api/feedback proxy', () => {
  it('validates input and accepts structured star rating + chart context without GitHub token in test env', async () => {
    const req = new Request('https://vanmenh.sovana.ai/api/feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://vanmenh.sovana.ai',
        'X-Forwarded-For': '203.0.113.77',
      },
      body: JSON.stringify({
        rating: 5,
        category: 'chart_mismatch',
        message: 'Đã khớp giờ Thìn sau khi chọn giờ đồng hồ!',
        includeChartContext: true,
        chartContext: {
          birthDate: '1995-11-03',
          birthTime: '08:50',
          timeMode: 'civil',
          chartSha256: 'abc123',
        },
      }),
    });

    const res = await feedbackHandler.fetch(req);
    expect([200, 202]).toContain(res.status);
    const json = (await res.json()) as { ok: boolean; referenceId?: string };
    expect(json.ok).toBe(true);
    expect(json.referenceId).toMatch(/^fb-/);
  });

  it('rejects out-of-range rating', async () => {
    const req = new Request('https://vanmenh.sovana.ai/api/feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://vanmenh.sovana.ai',
        'X-Forwarded-For': '203.0.113.78',
      },
      body: JSON.stringify({ rating: 9, message: 'invalid rating' }),
    });

    const res = await feedbackHandler.fetch(req);
    expect(res.status).toBe(400);
  });

  it('accepts anonymous rectification_calibration payload and strips any free-text PII fields', async () => {
    const infoLogs: string[] = [];
    const origInfo = console.info;
    console.info = (...args: unknown[]) => {
      infoLogs.push(args.map(String).join(' '));
    };
    try {
      const req = new Request('https://vanmenh.sovana.ai/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://vanmenh.sovana.ai',
          'X-Forwarded-For': '203.0.113.79',
        },
        body: JSON.stringify({
          category: 'rectification_calibration',
          message: 'ignore@pii.example 0912345678',
          contact: 'secret@example.com',
          pagePath: '/?name=NguyenVanA&phone=0912345678',
          viewport: 'evil@pii.example',
          calibrationData: {
            predictedBranch: 4,
            trueBranch: 4,
            top1ProbPct: 86.5,
            askedCount: 5,
            answers: [{ questionId: 'Q01_APPEARANCE', answerId: 'A' }],
            lifeEventCategories: ['CAREER_EXAM', 'INVALID_CAT'],
            headToHeadChoice: 'A',
            isMatch: true,
            chartSha256: '0123456789abcdef0123456789abcdef',
          },
        }),
      });

      const res = await feedbackHandler.fetch(req);
      expect([200, 202]).toContain(res.status);
      const json = (await res.json()) as { ok: boolean; referenceId?: string };
      expect(json.ok).toBe(true);
      expect(json.referenceId).toMatch(/^cal-/);

      const combinedLogs = infoLogs.join('\n');
      expect(combinedLogs).not.toContain('ignore@pii.example');
      expect(combinedLogs).not.toContain('secret@example.com');
      expect(combinedLogs).not.toContain('NguyenVanA');
      expect(combinedLogs).not.toContain('0912345678');
      expect(combinedLogs).not.toContain('evil@pii.example');
    } finally {
      console.info = origInfo;
    }
  });

  it('rejects invalid rectification_calibration payload with out-of-range branch', async () => {
    const req = new Request('https://vanmenh.sovana.ai/api/feedback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://vanmenh.sovana.ai',
        'X-Forwarded-For': '203.0.113.80',
      },
      body: JSON.stringify({
        category: 'rectification_calibration',
        calibrationData: {
          predictedBranch: 99,
          trueBranch: 4,
          top1ProbPct: 80,
          askedCount: 3,
        },
      }),
    });

    const res = await feedbackHandler.fetch(req);
    expect(res.status).toBe(400);
  });
});
