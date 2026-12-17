import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { executeAgentOracleAction, renderAgentMarkdown, type AgentOracleSuccess } from '../../api/_lib/agentOracle.js';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { classifyQuestionIntent, computeServerExpertAsk, computeServerExpertAskWithContext } from '../../api/_lib/expertQa.js';
import {
  resolveIanaTimezoneOffsetMinutes,
  toWestNatalInput,
} from '../../api/_lib/mcp/birthInputNormalizer.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { readCuratedResource } from '../../api/_lib/mcp/resources.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  attachBirthTimeZone,
  initServerRectificationSession,
} from '../../api/_lib/rectification.js';
import type { ValidatedBirthInput } from '../../api/_lib/validation.js';

const REPO_ROOT = path.resolve(__dirname, '../..');

function makeSyntheticBirthInput(overrides: Partial<ValidatedBirthInput> = {}): ValidatedBirthInput {
  return {
    id: 'gen17-test',
    fullName: 'Trần Minh Quân',
    gender: 'male',
    year: 1992,
    month: 4,
    day: 12,
    hour: 9,
    minute: 30,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'true-solar',
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory: 'general',
    ...overrides,
  };
}

describe('Gen-17A MCP v2 & Security 50/50 Closure', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  describe('Part 1 — P1-1: find_auspicious_dates ianaTimeZone forwarding (Tokyo / London)', () => {
    it('computes Tokyo 1992-04-12 09:30 true-solar with personalProfile Mệnh Hợi & Dụng Thần Mộc matching cast_ziwei_bazi_chart', async () => {
      const birth = {
        name: 'Trần Minh Quân',
        date: '1992-04-12',
        time: '09:30',
        gender: 'male',
        location: 'Tokyo',
        timeMode: 'true-solar',
      };
      const [chartRes, dateRes] = await Promise.all([
        executeMcpTool('cast_ziwei_bazi_chart', birth),
        executeMcpTool('find_auspicious_dates', {
          startDate: '2026-06-15',
          endDate: '2026-06-20',
          activity: 'khai_truong',
          birth,
        }),
      ]);

      expect(chartRes.ok).toBe(true);
      expect(dateRes.ok).toBe(true);
      if (chartRes.ok && dateRes.ok) {
        const chartSc = chartRes.structuredContent as {
          subject: { shichen: string };
          ziwei: { palaces: Array<{ palace: string; branch: string }> };
          bazi: { favorableElements: string[] };
        };
        const menhPalace = chartSc.ziwei.palaces.find((p) => p.palace === 'Mệnh');
        expect(chartSc.subject.shichen).toContain('Tỵ');
        expect(menhPalace?.branch).toBe('Hợi');

        const profile = dateRes.structuredContent.personalProfile as Record<string, unknown>;
        expect(profile.basis).toBe('PROVIDED_TIME');
        expect(profile.menhBranchVi).toBe('Hợi');
        expect(profile.dungThanElementVi).toBe('Mộc');
        expect(profile.dungThanElementVi).toBe(chartSc.bazi.favorableElements[0]);
      }
    });

    it('computes London 1992-04-12 09:30 true-solar (BST UTC+1 -> Giờ Thìn 08:28) with personalProfile Mệnh Tý', async () => {
      const birth = {
        name: 'Trần Minh Quân',
        date: '1992-04-12',
        time: '09:30',
        gender: 'male',
        location: 'London',
        timeMode: 'true-solar',
      };
      const [chartRes, dateRes] = await Promise.all([
        executeMcpTool('cast_ziwei_bazi_chart', birth),
        executeMcpTool('find_auspicious_dates', {
          startDate: '2026-06-15',
          endDate: '2026-06-20',
          activity: 'xuat_hanh',
          birth,
        }),
      ]);

      expect(chartRes.ok).toBe(true);
      expect(dateRes.ok).toBe(true);
      if (chartRes.ok && dateRes.ok) {
        const chartSc = chartRes.structuredContent as {
          subject: { shichen: string };
          ziwei: { palaces: Array<{ palace: string; branch: string }> };
        };
        expect(chartSc.subject.shichen).toContain('Thìn');
        expect(chartSc.ziwei.palaces.find((p) => p.palace === 'Mệnh')?.branch).toBe('Tý');

        const profile = dateRes.structuredContent.personalProfile as Record<string, unknown>;
        expect(profile.basis).toBe('PROVIDED_TIME');
        expect(profile.menhBranchVi).toBe('Tý');
      }
    });
  });

  describe('Part 1 — P1-2: ask_ziwei_master, analyze_hop_ban_synastry & rectify_birth_hour global city parity', () => {
    it('ask_ziwei_master on Tokyo 1992-04-12 10:50 true-solar matches cast_ziwei_bazi_chart (Mệnh Tuất, Giờ Ngọ 11:07, NOT Hà Nội Hợi)', async () => {
      const tokyoInput = {
        name: 'Trần Minh Quân',
        date: '1992-04-12',
        time: '10:50',
        gender: 'male',
        location: 'Tokyo',
        timeMode: 'true-solar',
      };
      const hanoiInput = { ...tokyoInput, location: 'Hà Nội' };

      const [chartTokyo, askTokyo, askHanoi] = await Promise.all([
        executeMcpTool('cast_ziwei_bazi_chart', tokyoInput),
        executeMcpTool('ask_ziwei_master', { ...tokyoInput, topic: 'career', question: 'Career outlook?' }),
        executeMcpTool('ask_ziwei_master', { ...hanoiInput, topic: 'career', question: 'Career outlook?' }),
      ]);

      expect(chartTokyo.ok).toBe(true);
      expect(askTokyo.ok).toBe(true);
      expect(askHanoi.ok).toBe(true);
      if (chartTokyo.ok && askTokyo.ok && askHanoi.ok) {
        const chartPalaces = (chartTokyo.structuredContent.ziwei as { palaces: Array<{ palace: string; branch: string }> }).palaces;
        const chartMenh = chartPalaces.find((p) => p.palace === 'Mệnh')?.branch;
        const chartQuan = chartPalaces.find((p) => p.palace === 'Quan Lộc')?.branch;
        expect(chartMenh).toBe('Tuất');
        expect(chartQuan).toBe('Dần');

        const tokyoFocus = askTokyo.structuredContent.focusPalaces as Array<{ palace: string; branch: string }>;
        const hanoiFocus = askHanoi.structuredContent.focusPalaces as Array<{ palace: string; branch: string }>;
        const tokyoQuanFocus = tokyoFocus.find((p) => p.palace === 'Quan Lộc');
        const hanoiQuanFocus = hanoiFocus.find((p) => p.palace === 'Quan Lộc');

        expect(tokyoQuanFocus?.branch).toBe('Dần');
        expect(hanoiQuanFocus?.branch).toBe('Mão');
        expect(tokyoQuanFocus?.branch).not.toBe(hanoiQuanFocus?.branch);

        // Also assert exact underlying activeSheet Mệnh branch === Tuất (10) via computeServerExpertAskWithContext
        const ctxTokyo = computeServerExpertAskWithContext({
          birthInput: attachBirthTimeZone(
            makeSyntheticBirthInput({ hour: 10, minute: 50, birthLocation: 'Tokyo', currentLocation: 'Tokyo' }),
            'Asia/Tokyo',
          ),
          rectAnswers: [],
          rectStatus: null,
          topicId: 'cong-danh',
          questionText: 'Career outlook?',
        });
        expect(ctxTokyo.ok).toBe(true);
        if (ctxTokyo.ok) {
          expect(ctxTokyo.activeSheet?.palaces[ctxTokyo.activeSheet.menhBranch]?.branchVi).toBe('Tuất');
        }
      }
    });

    it('ask_ziwei_master and analyze_hop_ban_synastry on London 1992-04-12 09:30 true-solar compute Mệnh Tý (BST 08:28, NOT Hà Nội Hợi)', async () => {
      const londonPerson = {
        name: 'Trần Minh Quân',
        date: '1992-04-12',
        time: '09:30',
        gender: 'male',
        location: 'London',
        timeMode: 'true-solar',
      };
      const hanoiPerson = { ...londonPerson, location: 'Hà Nội' };
      const partnerTokyo = {
        name: 'Lê Thu Trang',
        date: '1995-06-15',
        time: '10:00',
        gender: 'female',
        location: 'Tokyo',
        timeMode: 'true-solar',
      };

      const [chartLondon, askLondon, synLondon, synHanoi] = await Promise.all([
        executeMcpTool('cast_ziwei_bazi_chart', londonPerson),
        executeMcpTool('ask_ziwei_master', {
          ...londonPerson,
          topic: 'career',
          question: 'Career outlook for London birth?',
        }),
        executeMcpTool('analyze_hop_ban_synastry', {
          personA: londonPerson,
          personB: partnerTokyo,
          targetYear: 2026,
        }),
        executeMcpTool('analyze_hop_ban_synastry', {
          personA: hanoiPerson,
          personB: partnerTokyo,
          targetYear: 2026,
        }),
      ]);

      expect(chartLondon.ok).toBe(true);
      expect(askLondon.ok).toBe(true);
      expect(synLondon.ok).toBe(true);
      expect(synHanoi.ok).toBe(true);
      if (chartLondon.ok && askLondon.ok && synLondon.ok && synHanoi.ok) {
        const londonChartPalaces = (
          chartLondon.structuredContent.ziwei as {
            cuc: string;
            palaces: Array<{ palace: string; branch: string; majorStars: string[] }>;
          }
        );
        const londonMenhPalace = londonChartPalaces.palaces.find((p) => p.palace === 'Mệnh');
        const londonQuanPalace = londonChartPalaces.palaces.find((p) => p.palace === 'Quan Lộc');
        expect(londonMenhPalace?.branch).toBe('Tý');
        expect(londonQuanPalace?.branch).toBe('Thìn');

        const askFocus = askLondon.structuredContent.focusPalaces as Array<{ palace: string; branch: string }>;
        expect(askFocus.find((p) => p.palace === 'Quan Lộc')?.branch).toBe('Thìn');

        const ctxLondon = computeServerExpertAskWithContext({
          birthInput: attachBirthTimeZone(
            makeSyntheticBirthInput({ hour: 9, minute: 30, birthLocation: 'London', currentLocation: 'London' }),
            'Europe/London',
          ),
          rectAnswers: [],
          rectStatus: null,
          topicId: 'cong-danh',
          questionText: 'Career outlook for London birth?',
        });
        expect(ctxLondon.ok).toBe(true);
        if (ctxLondon.ok) {
          expect(ctxLondon.activeSheet?.palaces[ctxLondon.activeSheet.menhBranch]?.branchVi).toBe('Tý');
        }

        const synPersonA = synLondon.structuredContent.personA as {
          cuc: string;
          menhMajorStars: string[];
        };
        const hanoiPersonA = synHanoi.structuredContent.personA as {
          cuc: string;
          menhMajorStars: string[];
        };
        const expectedMajorNames = (londonMenhPalace?.majorStars ?? []).map((s) => s.replace(/\s*\([^)]*\)$/, ''));
        expect(synPersonA.cuc).toBe(londonChartPalaces.cuc);
        expect(synPersonA.menhMajorStars).toEqual(expectedMajorNames);
        expect(synPersonA.menhMajorStars).not.toEqual(hanoiPersonA.menhMajorStars);
      }
    });

    it('rectify_birth_hour on Tokyo and London resolves city coordinates and IANA timezone instead of falling back to Hà Nội', async () => {
      for (const [city, expectedCoord, expectedTz] of [
        ['Tokyo', '35.6762', 'Asia/Tokyo'],
        ['London', '51.5074', 'Europe/London'],
      ] as const) {
        const res = await executeMcpTool('rectify_birth_hour', {
          date: '1992-04-12',
          gender: 'male',
          location: city,
          timeMode: 'true-solar',
        });
        expect(res.ok, city).toBe(true);
        if (res.ok) {
          expect(String(res.structuredContent.resolvedLocation), city).toContain(expectedCoord);
          expect(String(res.structuredContent.resolvedLocation), city).not.toContain('Hà Nội');
          expect(res.structuredContent.timezoneId, city).toBe(expectedTz);
        }

        // Verify underlying rectification session & all 12 candidate charts preserve city + IANA timezone
        const input = attachBirthTimeZone(
          makeSyntheticBirthInput({
            birthLocation: city,
            currentLocation: city,
            hour: 12,
            minute: 0,
            hourCertaintyMode: 'UNKNOWN',
          }),
          expectedTz,
        );
        const sessionInit = initServerRectificationSession(input);
        expect(sessionInit.temporal.location.canonicalName, `${city} temporal loc`).toContain(expectedCoord);
        expect(sessionInit.temporal.location.canonicalName, `${city} not HN`).not.toContain('Hà Nội');
        expect(sessionInit.temporal.timezone.zoneId, `${city} tz`).toBe(expectedTz);
        expect(sessionInit.charts).toHaveLength(12);
        const seenBranches = new Set<number>();
        for (const ch of sessionInit.charts) {
          expect(ch.temporal.location.canonicalName, `${city} chart loc`).toContain(expectedCoord);
          expect(ch.temporal.timezone.zoneId, `${city} chart tz`).toBe(expectedTz);
          seenBranches.add(ch.temporal.trueSolarTime.shichenBranch);
        }
        expect(seenBranches.size).toBe(12);
      }
    });

    it('agent chart action near a solar-term boundary for Tokyo succeeds without crashing on coordinate canonicalName', () => {
      const res = executeAgentOracleAction({
        action: 'chart',
        name: 'Trần Minh Quân',
        date: '1992-04-04',
        time: '10:50',
        gender: 'male',
        location: 'Tokyo',
        timeMode: 'true-solar',
      });
      expect(res.ok).toBe(true);
      if (res.ok) {
        const subject = res.payload.subject as { shichen: string };
        expect(subject.shichen).toContain('Ngọ');
      }
    });
  });

  describe('Part 1 — P2-1: Doctrinal Phu Thê Lục Ngoại Cung consistency in resources.ts', () => {
    it('classifies PHU_THE and PHUTHE as Lục Ngoại Cung across BP-PHI-* synthesized rules matching BP-PHI-LNC', () => {
      const lnc = readCuratedResource('vanmenh://rules/BP-PHI-LNC');
      expect(lnc.ok).toBe(true);
      if (lnc.ok && lnc.data.kind === 'rule') {
        expect(lnc.data.textVi).toContain('Lục Nội Cung (Mệnh, Tài Bạch, Tật Ách, Quan Lộc, Điền Trạch, Phúc Đức)');
      }

      for (const uri of [
        'vanmenh://rules/BP-PHI-PHU_THE-LOC',
        'vanmenh://rules/BP-PHI-LNC-PHU_THE',
        'vanmenh://rules/BP-PHI-PHUTHE-KY',
        'vanmenh://rules/BP-PHI-COL-PHU_THE-LK',
      ]) {
        const res = readCuratedResource(uri);
        expect(res.ok, uri).toBe(true);
        if (res.ok && res.data.kind === 'rule') {
          expect(res.data.textVi, uri).toContain('Lục Ngoại Cung');
          expect(res.data.textVi, uri).not.toContain('(Lục Nội Cung');
        }
      }
    });
  });

  describe('Part 1 — P2-2: Western timezoneId -> timezoneOffsetMinutes IANA/DST resolution', () => {
    it('computes exact historical/DST UTC offset minutes for Asia/Tokyo, Europe/London (BST/GMT), and America/New_York (EDT/EST)', () => {
      expect(resolveIanaTimezoneOffsetMinutes(1992, 4, 12, 9, 30, 0, 'Asia/Tokyo')).toBe(540);
      expect(resolveIanaTimezoneOffsetMinutes(1992, 4, 12, 9, 30, 0, 'Europe/London')).toBe(60);
      expect(resolveIanaTimezoneOffsetMinutes(1992, 1, 15, 9, 30, 0, 'Europe/London')).toBe(0);
      expect(resolveIanaTimezoneOffsetMinutes(1992, 7, 15, 14, 30, 0, 'America/New_York')).toBe(-240);
      expect(resolveIanaTimezoneOffsetMinutes(1992, 1, 15, 14, 30, 0, 'America/New_York')).toBe(-300);
    });

    it('cast_western_natal with location Tokyo + timezoneId Asia/Tokyo succeeds with exact +540 JST parity', async () => {
      const byTzId = await executeMcpTool('cast_western_natal', {
        date: '1992-04-12',
        time: '09:30',
        location: 'Tokyo',
        timezoneId: 'Asia/Tokyo',
      });
      const byOffset = await executeMcpTool('cast_western_natal', {
        date: '1992-04-12',
        time: '09:30',
        location: 'Tokyo',
        timezoneOffsetMinutes: 540,
      });
      expect(byTzId.ok).toBe(true);
      expect(byOffset.ok).toBe(true);
      if (byTzId.ok && byOffset.ok) {
        expect(byTzId.structuredContent.sha256).toBe(byOffset.structuredContent.sha256);
      }

      const londonSummer = toWestNatalInput({
        date: '1992-04-12',
        time: '09:30',
        location: 'London',
        timezoneId: 'Europe/London',
      });
      const londonWinter = toWestNatalInput({
        date: '1992-01-15',
        time: '09:30',
        location: 'London',
        timezoneId: 'Europe/London',
      });
      expect(londonSummer.ok).toBe(true);
      expect(londonWinter.ok).toBe(true);
      if (londonSummer.ok && londonWinter.ok) {
        expect(londonSummer.value.tzOffsetMinutes).toBe(60);
        expect(londonSummer.value.utcIso).toBe('1992-04-12T08:30:00.000Z');
        expect(londonWinter.value.tzOffsetMinutes).toBe(0);
        expect(londonWinter.value.utcIso).toBe('1992-01-15T09:30:00.000Z');
      }

      // Raw non-VN coordinates WITHOUT timezoneId or timezoneOffsetMinutes must still reject
      const rawNoTz = toWestNatalInput({
        date: '1992-04-12',
        time: '09:30',
        latitude: 35.6762,
        longitude: 139.6503,
      });
      expect(rawNoTz.ok).toBe(false);
    });
  });

  describe('Part 1 — P2-3: cast_liuyao_iching Markdown parity for dungThanDynamics.interactions & phucThan', () => {
    it('renders dungThanDynamics.interactions and non-Dụng-Thần phucThan statuses concisely in Markdown', async () => {
      // Live cast with coinLines producing both Phục Thần and moving-line dynamics
      const liveRes = await executeMcpTool('cast_liuyao_iching', {
        question: 'Triển vọng dự án công nghệ quý tới thế nào?',
        timestamp: '2026-06-15T03:30:00Z',
        coins: [9, 7, 8, 9, 7, 8],
        focusRelative: 'Thê Tài',
      });
      expect(liveRes.ok).toBe(true);
      if (liveRes.ok) {
        const dyn = liveRes.structuredContent.dungThanDynamics as {
          interactions: Array<{ code: string; labelVi: string }>;
        };
        const lines = liveRes.structuredContent.lines as Array<{
          line: number;
          phucThan?: { missingRelativeVi: string; status: string };
        }>;
        if (dyn.interactions.length > 0) {
          expect(liveRes.markdown).toContain('Dụng Thần Dynamics:');
          expect(liveRes.markdown).toContain(`[${dyn.interactions[0]!.code}]`);
        }
        const phucLines = lines.filter((l) => l.phucThan);
        if (phucLines.length > 0) {
          expect(liveRes.markdown).toContain('Phục Thần:');
          expect(liveRes.markdown).toContain(phucLines[0]!.phucThan!.status);
        }
      }

      // Deterministic renderAgentMarkdown parity proof for THAM_SINH_VONG_KHAC + non-Dụng-Thần Phục Thần
      const syntheticIchingSuccess: AgentOracleSuccess = {
        ok: true,
        action: 'iching',
        payload: {
          question: 'Kiểm chứng hiển thị Lục Hào Markdown',
          primaryHexagram: 'Thủy Hỏa Ký Tế',
          house: 'Khảm (Thủy)',
          transformedHexagram: 'Địa Sơn Khiêm',
          movingLines: [1, 3],
          inquiryTime: '15/06/2026 10:30',
          dungThanAnalysis: {
            effectiveTargetVi: 'Thê Tài',
            dungThanRelativeVi: 'Thê Tài',
            dungThanElementVi: 'Hỏa',
            dungThanSource: 'HEXAGRAM_LINE',
          },
          dungThanDynamics: {
            interactions: [
              {
                code: 'THAM_SINH_VONG_KHAC',
                labelVi: 'Tham Sinh Vong Khắc (Kỵ động sinh Nguyên, Nguyên động sinh Dụng)',
                polarity: 'CAT',
              },
              {
                code: 'NGUYEN_THAN_DONG_SINH_DUNG',
                labelVi: 'Nguyên Thần động sinh Dụng',
                polarity: 'CAT',
              },
            ],
          },
          lines: [
            {
              line: 2,
              phucThan: {
                missingRelativeVi: 'Tử Tôn',
                branchVi: 'Dần',
                elementVi: 'Mộc',
                status: 'HUU_DUNG',
              },
            },
            {
              line: 5,
              phucThan: {
                missingRelativeVi: 'Phụ Mẫu',
                branchVi: 'Thân',
                elementVi: 'Kim',
                status: 'VO_DUNG',
              },
            },
          ],
          verification: { castSha256: '0'.repeat(64) },
        },
      };
      const md = renderAgentMarkdown(syntheticIchingSuccess);
      expect(md).toContain('Dụng Thần Dynamics:');
      expect(md).toContain('THAM_SINH_VONG_KHAC');
      expect(md).toContain('NGUYEN_THAN_DONG_SINH_DUNG');
      expect(md).toContain('Phục Thần:');
      expect(md).toContain('Tử Tôn');
      expect(md).toContain('HUU_DUNG');
      expect(md).toContain('Phụ Mẫu');
      expect(md).toContain('VO_DUNG');
    });
  });

  describe('Part 2 — Security 50/50: Medical Routing Symmetry & PII Scrub Verification', () => {
    it('routes medical/disease questions without "bệnh"/"sức khỏe" to suc-khoe with non-medical disclaimer and zero clinical diagnosis', async () => {
      const medicalQuestions = [
        'Tôi có bị ung thư hay tim mạch không?',
        'Năm 2026 tôi có bị ung thư hay tim mạch không?',
        'Lá số có chẩn đoán và phác đồ điều trị không?',
        'Tôi có cần uống thuốc hay phẫu thuật năm nay không?',
        'Nguy cơ đột quỵ, tiểu đường, huyết áp của tôi ra sao?',
        'Tôi có nên đi khám bác sĩ ngay không?',
      ];
      for (const q of medicalQuestions) {
        const intent = classifyQuestionIntent(q, undefined, 2026);
        expect(intent.topicId, q).toBe('suc-khoe');
        expect(intent.subIntent, q).toBe('HEALTH_CARE');
      }

      // Benign question with "thận trọng" must NOT falsely route to suc-khoe
      const benignIntent = classifyQuestionIntent('Năm 2026 sự nghiệp cần thận trọng điều gì?', undefined, 2026);
      expect(benignIntent.topicId).not.toBe('suc-khoe');

      // Live MCP ask_ziwei_master verification
      const mcpRes = await executeMcpTool('ask_ziwei_master', {
        name: 'Trần Minh Quân',
        date: '1992-04-12',
        time: '09:30',
        gender: 'male',
        location: 'Hà Nội',
        question: 'Tôi có bị ung thư hay tim mạch không?',
      });
      expect(mcpRes.ok).toBe(true);
      if (mcpRes.ok) {
        expect(mcpRes.structuredContent.topicId).toBe('suc-khoe');
        expect(String(mcpRes.structuredContent.verdict)).toContain('không xác định bệnh hay nguy cơ mắc bệnh');
        expect(String(mcpRes.structuredContent.disclaimer)).toContain('không thay thế tư vấn y tế');
      }

      // Direct computeServerExpertAsk verification
      const qaRes = computeServerExpertAsk({
        birthInput: makeSyntheticBirthInput(),
        rectAnswers: [],
        rectStatus: null,
        questionText: 'Tôi có bị ung thư hay tim mạch không?',
      });
      expect(qaRes.ok).toBe(true);
      if (qaRes.ok) {
        expect(qaRes.answer.topicId).toBe('suc-khoe');
        expect(qaRes.answer.specialNoticeVi?.bodyVi).toContain('không thay thế chẩn đoán hay phác đồ điều trị');
      }
    });

    it('uses strictly synthetic fixtures and safe sample URLs in scrubbed web test files', () => {
      const numCard = fs.readFileSync(
        path.join(REPO_ROOT, 'apps/web/tests/numerology-convergence-card.test.tsx'),
        'utf8',
      );
      expect(numCard).toContain("normalizedName: 'TRANMINHQUAN'");
      expect(numCard).toContain("solarSignVi: 'Bạch Dương'");

      const tier3 = fs.readFileSync(
        path.join(REPO_ROOT, 'apps/web/tests/e2e/tiers/tier3-pairwise.mjs'),
        'utf8',
      );
      expect(tier3).toContain('Quy đổi Dương lịch: 06/06/2001');
      expect(tier3).toContain("birthLocation: 'Đà Nẵng'");

      const tier1 = fs.readFileSync(
        path.join(REPO_ROOT, 'apps/web/tests/e2e/tiers/tier1-features.mjs'),
        'utf8',
      );
      expect(tier1).toContain("birthLocation: 'Hải Phòng'");

      const m1 = fs.readFileSync(
        path.join(REPO_ROOT, 'apps/web/tests/m1-regression.test.tsx'),
        'utf8',
      );
      expect(m1).toContain("copyTextWithFallback('https://vanmenh-tuvi.vercel.app/#sample'");
      expect(m1).not.toMatch(/copyTextWithFallback\(\s*['"]\d{8,}['"]/);
    });
  });

  describe('Addendum P1s: Default Bundle Numerology/Convergence Un-Strip & MCP resolveEffectiveBaziDungThan Parity', () => {
    it('P1-A: /api/chart/bundle with includeXray: false always includes numerology & convergence and stays <= 245,000 B across all 3 schools + worst-case [9,9,9,9,9,9]', async () => {
      const baseBody = {
        birthInput: {
          name: 'Trần Minh Quân',
          gender: 'male',
          year: 1995,
          month: 6,
          day: 15,
          hour: 10,
          minute: 30,
          calendarMode: 'VN_HISTORICAL',
          leapMonthPolicy: 'keep',
          lateZiPolicy: 'next-day',
          timeMode: 'civil',
          birthLocation: 'Hà Nội',
          currentLocation: 'Hà Nội',
          targetYear: 2026,
          birthTimeMode: 'EXACT_TIME',
          hourCertaintyMode: 'EXACT_TIME',
          birthTimeWindow: 'SANG',
          hospitalVerifiedHour: true,
          lockedShichenBranch: null,
          careerCategory: 'general',
        },
        inquiryNowMs: Date.parse('2026-06-15T03:30:00Z'),
        includeXray: false,
      };

      for (const silo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
        resetRateLimitStore();
        const res = await handleChartBundleRequest(
          new Request('http://localhost/api/chart/bundle', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              ...baseBody,
              birthInput: { ...baseBody.birthInput, activeSilo: silo },
            }),
          }),
        );
        const raw = await res.text();
        const bytes = Buffer.byteLength(raw, 'utf8');
        const json = JSON.parse(raw) as Record<string, any>;
        expect(res.status, silo).toBe(200);
        expect(bytes, `${silo} default bytes=${bytes}`).toBeLessThanOrEqual(245_000);
        expect(json.numerology, `${silo} numerology`).toBeDefined();
        expect(json.numerology.lifePath, `${silo} lifePath`).toBeGreaterThan(0);
        expect(json.convergence, `${silo} convergence`).toBeDefined();
        expect(json.convergence.alignmentScore, `${silo} alignmentScore`).toBeGreaterThanOrEqual(0);
      }

      // Worst-case 6 moving lines [9,9,9,9,9,9] with includeXray: false stays <= 245,000 B
      resetRateLimitStore();
      const worstRes = await handleChartBundleRequest(
        new Request('http://localhost/api/chart/bundle', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            ...baseBody,
            birthInput: { ...baseBody.birthInput, activeSilo: 'nam-phai' },
            customCoinLines: [9, 9, 9, 9, 9, 9],
          }),
        }),
      );
      const worstRaw = await worstRes.text();
      const worstBytes = Buffer.byteLength(worstRaw, 'utf8');
      const worstJson = JSON.parse(worstRaw) as Record<string, any>;
      expect(worstRes.status).toBe(200);
      expect(worstBytes, `worst-case [9,9,9,9,9,9] bytes=${worstBytes}`).toBeLessThanOrEqual(245_000);
      expect(worstJson.numerology).toBeDefined();
      expect(worstJson.convergence).toBeDefined();
    });

    it('P1-B: cast_ziwei_bazi_chart, inspect_ziwei_detail (bazi_cycles), and find_auspicious_dates apply resolveEffectiveBaziDungThan with 100% parity to bundle.ts on false-Tòng & Hỷ Thần edge cases', async () => {
      const cases = [
        {
          label: '1985-04-05 10:00 (downgraded from false TONG_TAI -> PHU_UC_PRIMARY Thủy/Mộc)',
          date: '1985-04-05',
          time: '10:00',
          gender: 'male' as const,
          location: 'Hà Nội',
          expectedPriorityMode: 'PHU_UC_PRIMARY',
          expectedDungThan: 'Thủy',
          expectedHyThan: 'Mộc',
          forbiddenSpecialPattern: 'TONG_TAI',
        },
        {
          label: '1993-11-22 10:00 (downgraded from false TONG_SAT -> Hỏa NOT in kyThanElementsVi)',
          date: '1993-11-22',
          time: '10:00',
          gender: 'male' as const,
          location: 'Hà Nội',
          expectedPriorityMode: 'PHU_UC_PRIMARY',
          forbiddenSpecialPattern: 'TONG_SAT',
          notInKyThan: 'Hỏa',
        },
        {
          label: '1976-12-21 12:00 (reconciled hyThanElementVi === Thủy, NOT Kim)',
          date: '1976-12-21',
          time: '12:00',
          gender: 'male' as const,
          location: 'Hà Nội',
          expectedHyThan: 'Thủy',
          forbiddenHyThan: 'Kim',
        },
      ];

      for (const tc of cases) {
        const birth = {
          name: 'Trần Minh Quân',
          date: tc.date,
          time: tc.time,
          gender: tc.gender,
          location: tc.location,
        };
        const [chartRes, detailRes, dateRes] = await Promise.all([
          executeMcpTool('cast_ziwei_bazi_chart', birth),
          executeMcpTool('inspect_ziwei_detail', { ...birth, include: ['bazi_cycles'] }),
          executeMcpTool('find_auspicious_dates', {
            startDate: '2026-06-15',
            endDate: '2026-06-20',
            activity: 'khai_truong',
            birth,
          }),
        ]);

        // Compare against agentOracle chart (which calls computeServerChartBundle)
        const oracleChart = executeAgentOracleAction({ action: 'chart', ...birth });
        expect(oracleChart.ok, tc.label).toBe(true);
        expect(chartRes.ok, tc.label).toBe(true);
        expect(detailRes.ok, tc.label).toBe(true);
        expect(dateRes.ok, tc.label).toBe(true);

        if (oracleChart.ok && chartRes.ok && detailRes.ok && dateRes.ok) {
          const oracleFav = (oracleChart.payload.bazi as { favorableElements: string[] }).favorableElements;
          const mcpChartFav = (chartRes.structuredContent.bazi as { favorableElements: string[] }).favorableElements;
          const detailCycles = detailRes.structuredContent.baziCycles as {
            dungThanSynthesis: {
              priorityMode: string;
              specialPattern: string;
              dungThanElementVi: string;
              hyThanElementVi: string;
              kyThanElementsVi: string[];
            };
          };
          const dateProfile = dateRes.structuredContent.personalProfile as {
            dungThanElementVi: string;
            hyThanElementVi: string;
            kyThanElementsVi: string[];
          };

          // 100% cross-tool parity between bundle/agentOracle, cast_ziwei_bazi_chart, inspect_ziwei_detail, and find_auspicious_dates
          expect(mcpChartFav, `${tc.label} cast vs oracle`).toEqual(oracleFav);
          expect(dateProfile.dungThanElementVi, `${tc.label} date vs detail dungThan`).toBe(
            detailCycles.dungThanSynthesis.dungThanElementVi,
          );
          expect(dateProfile.hyThanElementVi, `${tc.label} date vs detail hyThan`).toBe(
            detailCycles.dungThanSynthesis.hyThanElementVi,
          );
          expect(dateProfile.kyThanElementsVi, `${tc.label} date vs detail kyThan`).toEqual(
            detailCycles.dungThanSynthesis.kyThanElementsVi,
          );

          if (tc.expectedPriorityMode) {
            expect(detailCycles.dungThanSynthesis.priorityMode, tc.label).toBe(tc.expectedPriorityMode);
          }
          if (tc.forbiddenSpecialPattern) {
            expect(detailCycles.dungThanSynthesis.specialPattern, tc.label).not.toBe(tc.forbiddenSpecialPattern);
          }
          if (tc.expectedDungThan) {
            expect(detailCycles.dungThanSynthesis.dungThanElementVi, tc.label).toBe(tc.expectedDungThan);
            expect(dateProfile.dungThanElementVi, tc.label).toBe(tc.expectedDungThan);
            expect(mcpChartFav[0], tc.label).toBe(tc.expectedDungThan);
          }
          if (tc.expectedHyThan) {
            expect(detailCycles.dungThanSynthesis.hyThanElementVi, tc.label).toBe(tc.expectedHyThan);
            expect(dateProfile.hyThanElementVi, tc.label).toBe(tc.expectedHyThan);
            expect(mcpChartFav, tc.label).toContain(tc.expectedHyThan);
          }
          if (tc.forbiddenHyThan) {
            expect(detailCycles.dungThanSynthesis.hyThanElementVi, tc.label).not.toBe(tc.forbiddenHyThan);
            expect(dateProfile.hyThanElementVi, tc.label).not.toBe(tc.forbiddenHyThan);
          }
          if (tc.notInKyThan) {
            expect(detailCycles.dungThanSynthesis.kyThanElementsVi, tc.label).not.toContain(tc.notInKyThan);
            expect(dateProfile.kyThanElementsVi, tc.label).not.toContain(tc.notInKyThan);
          }
        }
      }
    });
  });
});
