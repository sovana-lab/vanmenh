import { beforeAll, describe, expect, it } from 'vitest';
import rectificationInitRoute from '../../api/rectification/[action].js';
import rectificationStepRoute from '../../api/rectification/[action].js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { evaluateRectificationStep } from '../../api/_lib/readingHour.js';
import {
  applyHeadToHeadChoice,
  buildServerRectificationPayload,
  initServerRectificationSession,
} from '../../api/_lib/rectification.js';
import { validateBirthInput } from '../../api/_lib/validation.js';

const SYNTHETIC_UNKNOWN_INPUT = {
  name: 'Hồ Sơ Mẫu Không Khóa',
  gender: 'male' as const,
  year: 1995,
  month: 11,
  day: 3,
  hour: 12,
  minute: 0,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  timeMode: 'civil' as const,
  birthLocation: 'Hà Nội',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'UNKNOWN' as const,
  twinPosition: 'SANG' as const,
  hospitalVerifiedHour: false,
  lockedShichenBranch: null,
};

function makePost(path: string, body: Record<string, unknown>, ip: string): Request {
  return new Request(`https://vanmenh.sovana.ai${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh.sovana.ai',
      'X-Forwarded-For': ip,
    },
    body: JSON.stringify(body),
  });
}

describe('Server rectification no-lock hardening (0 substantive answers)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it.each(['A', 'B'] as const)(
    'rejects /api/rectification/step with answers: [] + lifeEvent + headToHeadChoice=%s (400) and never locks without headToHeadChoice',
    async (choice) => {
      const res = await rectificationStepRoute.fetch(
        makePost(
          '/api/rectification/step',
          {
            birthInput: SYNTHETIC_UNKNOWN_INPUT,
            answers: [],
            lifeEvents: [{ year: 2021, category: 'RELOCATION' }],
            headToHeadChoice: choice,
          },
          `198.51.100.${choice === 'A' ? 201 : 202}`,
        ),
      );
      expect(res.status).toBe(400);
      const err = (await res.json()) as { error?: { code?: string } };
      expect(err.error?.code).toBe('INVALID_RECTIFICATION_ANSWER');

      const noH2hRes = await rectificationStepRoute.fetch(
        makePost(
          '/api/rectification/step',
          {
            birthInput: SYNTHETIC_UNKNOWN_INPUT,
            answers: [],
            lifeEvents: [{ year: 2021, category: 'RELOCATION' }],
          },
          `198.51.100.${choice === 'A' ? 211 : 212}`,
        ),
      );
      expect(noH2hRes.status).toBe(200);
      const payload = (await noH2hRes.json()) as {
        status: string;
        isInconclusive: boolean;
        askedCount: number;
        lockedShichenBranch?: number | null;
      };
      expect(payload.askedCount).toBe(0);
      expect(payload.status).not.toBe('LOCKED');
      expect(payload.isInconclusive).toBe(true);
      expect(payload.lockedShichenBranch ?? null).toBeNull();
    },
  );

  it('rejects _NA + lifeEvent + headToHeadChoice (400) and never auto-locks when every questionnaire answer is _NA + lifeEvent', async () => {
    const initRes = await rectificationInitRoute.fetch(
      makePost('/api/rectification/init', { birthInput: SYNTHETIC_UNKNOWN_INPUT }, '198.51.100.203'),
    );
    expect(initRes.status).toBe(200);
    const initData = (await initRes.json()) as {
      nextQuestion: { id: string; options: Array<{ id: string }> } | null;
    };
    const firstQ = initData.nextQuestion!;
    const naOption = firstQ.options.find((o) => o.id.endsWith('_NA')) ?? firstQ.options[firstQ.options.length - 1]!;

    for (const [idx, choice] of (['A', 'B'] as const).entries()) {
      const stepRes = await rectificationStepRoute.fetch(
        makePost(
          '/api/rectification/step',
          {
            birthInput: SYNTHETIC_UNKNOWN_INPUT,
            answers: [{ questionId: firstQ.id, optionId: naOption.id }],
            lifeEvents: [{ year: 2021, category: 'RELOCATION' }],
            headToHeadChoice: choice,
          },
          `198.51.100.${204 + idx}`,
        ),
      );
      expect(stepRes.status).toBe(400);
      const err = (await stepRes.json()) as { error?: { code?: string } };
      expect(err.error?.code).toBe('INVALID_RECTIFICATION_ANSWER');
    }

    const noH2hRes = await rectificationStepRoute.fetch(
      makePost(
        '/api/rectification/step',
        {
          birthInput: SYNTHETIC_UNKNOWN_INPUT,
          answers: [{ questionId: firstQ.id, optionId: naOption.id }],
          lifeEvents: [{ year: 2021, category: 'RELOCATION' }],
        },
        '198.51.100.214',
      ),
    );
    expect(noH2hRes.status).toBe(200);
    const payload = (await noH2hRes.json()) as {
      status: string;
      isInconclusive: boolean;
      lockedShichenBranch?: number | null;
    };
    expect(payload.status).not.toBe('LOCKED');
    expect(payload.isInconclusive).toBe(true);
    expect(payload.lockedShichenBranch ?? null).toBeNull();
  });

  it('rejects premature evaluateRectificationStep headToHeadChoice and keeps buildServerRectificationPayload unlocked with 0 substantive answers', () => {
    const parsed = validateBirthInput(SYNTHETIC_UNKNOWN_INPUT);
    if (!parsed.ok) throw new Error('invalid synthetic input');

    const premature = evaluateRectificationStep({
      birthInput: parsed.data,
      answers: [],
      lifeEvents: [{ year: 2021, category: 'RELOCATION' }],
      headToHeadChoice: 'B',
      skippedQuestionIds: [],
    });
    expect(premature.ok).toBe(false);

    const evaluated = evaluateRectificationStep({
      birthInput: parsed.data,
      answers: [],
      lifeEvents: [{ year: 2021, category: 'RELOCATION' }],
      skippedQuestionIds: [],
    });
    expect(evaluated.ok).toBe(true);
    if (!evaluated.ok) return;
    expect(evaluated.payload.status).not.toBe('LOCKED');
    expect(evaluated.payload.isInconclusive).toBe(true);
    expect(evaluated.payload.lockedShichenBranch ?? null).toBeNull();
    expect(evaluated.state.status).not.toBe('LOCKED');
    expect(evaluated.state.lockedShichenBranch).toBeNull();

    // Direct call to buildServerRectificationPayload without skippedQuestionIds also refuses auto-lock
    const { session, charts, lifeEventTraces } = initServerRectificationSession(
      parsed.data,
      undefined,
      undefined,
      { lifeEvents: [{ year: 2021, category: 'RELOCATION' }] },
    );
    const h2h = applyHeadToHeadChoice(session.state, charts, parsed.data.year, 'B');
    const directPayload = buildServerRectificationPayload(
      h2h.state,
      session.state.entropyMillibits,
      false,
      null,
      0,
      session.compiledBank,
      'UNKNOWN',
      false,
      {
        candidateCharts: charts,
        birthYear: parsed.data.year,
        extraTraces: [...lifeEventTraces, h2h.trace],
        headToHeadApplied: true,
      },
    );
    expect(directPayload.status).toBe('INVARIANT_INTERSECTION');
    expect(directPayload.isInconclusive).toBe(true);
    expect(directPayload.lockedShichenBranch).toBeNull();
  });
});
