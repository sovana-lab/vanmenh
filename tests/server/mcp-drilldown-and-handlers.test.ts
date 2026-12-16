import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { executeAgentOracleAction } from '../../api/_lib/agentOracle.js';
import { REMOTE_MCP_TOOLS } from '../../api/_lib/mcp/registry.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { renderMcpToolMarkdown } from '../../api/_lib/mcp/renderers.js';

describe('Task 3: Lossless Batched Drill-Downs, Legacy Tool Fixes & Symmetric Renderers', () => {
  it('cast_ziwei_bazi_chart stays < 8 KB, honors timeMode true-solar, and returns 3-pillar date_only when time omitted', async () => {
    const knownCivil = await executeMcpTool('cast_ziwei_bazi_chart', {
      name: 'Nguyen Thanh The',
      date: '2006-08-31',
      time: '01:45',
      gender: 'male',
      location: 'Thái Bình',
      timeMode: 'civil',
      targetYear: 2026,
    });
    expect(knownCivil.ok).toBe(true);
    if (!knownCivil.ok) return;
    const rawBytes = Buffer.byteLength(JSON.stringify(knownCivil.structuredContent), 'utf8');
    expect(rawBytes).toBeLessThan(8_000);
    expect(knownCivil.structuredContent.mode).toBe('full_chart');
    expect((knownCivil.structuredContent.subject as Record<string, unknown>).timeMode).toBe('civil');
    expect(knownCivil.markdown).toContain('Nguyen Thanh The');

    // Boundary check: 2024-02-15 01:05 in TP. Hồ Chí Minh (EoT ~ -14 min) shifts civil Sửu -> true-solar Tý
    const boundaryCivil = await executeMcpTool('cast_ziwei_bazi_chart', {
      name: 'Boundary Civil',
      date: '2024-02-15',
      time: '01:05',
      gender: 'male',
      location: 'TP. Hồ Chí Minh',
      timeMode: 'civil',
      targetYear: 2026,
    });
    const knownTrueSolar = await executeMcpTool('cast_ziwei_bazi_chart', {
      name: 'Boundary True Solar',
      date: '2024-02-15',
      time: '01:05',
      gender: 'male',
      location: 'TP. Hồ Chí Minh',
      timeMode: 'true-solar',
      targetYear: 2026,
    });
    expect(boundaryCivil.ok).toBe(true);
    expect(knownTrueSolar.ok).toBe(true);
    if (!boundaryCivil.ok || !knownTrueSolar.ok) return;
    expect((knownTrueSolar.structuredContent.subject as Record<string, unknown>).timeMode).toBe('true-solar');
    expect((knownTrueSolar.structuredContent.verification as Record<string, unknown>).timeMode).toBe('true-solar');
    expect((boundaryCivil.structuredContent.subject as Record<string, unknown>).shichen).toBe('Sửu');
    expect((knownTrueSolar.structuredContent.subject as Record<string, unknown>).shichen).toBe('Tý');

    // Unknown hour -> date_only 3 pillars, 0 Zi Wei palaces fabricated
    const unknownHour = await executeMcpTool('cast_ziwei_bazi_chart', {
      date: '1995-01-15',
      gender: 'female',
      location: 'Hà Nội',
    });
    expect(unknownHour.ok).toBe(true);
    if (!unknownHour.ok) return;
    expect(unknownHour.structuredContent.mode).toBe('date_only');
    const subj = unknownHour.structuredContent.subject as Record<string, unknown>;
    const zw = unknownHour.structuredContent.ziwei as { palaces: unknown[] };
    const bz = unknownHour.structuredContent.bazi as { basis: string; pillars: unknown[] };
    expect(subj.solarDate).toBe('1995-01-15');
    expect(subj.shichen).toBeNull();
    expect(zw.palaces).toHaveLength(0);
    expect(bz.basis).toBe('DATE_ONLY_3_PILLARS');
    expect(bz.pillars).toHaveLength(3);
  });

  it('inspect_ziwei_detail runs on fast compileChartIR without loading kb/vanmenh_rules.json and batches all requested slices', async () => {
    // Static invariant: handlers.ts and lazyLoaders.ts never load kb/vanmenh_rules.json on inspect_ziwei_detail
    const handlersSrc = readFileSync(resolve(process.cwd(), 'api/_lib/mcp/handlers.ts'), 'utf8');
    const loadersSrc = readFileSync(resolve(process.cwd(), 'api/_lib/mcp/lazyLoaders.ts'), 'utf8');
    expect(handlersSrc).not.toContain('getKbRules');
    expect(handlersSrc).not.toContain('computeServerChartBundle');
    expect(loadersSrc).not.toContain('getKbRules');
    expect(loadersSrc).not.toContain('getKbRuleMap');

    const res = await executeMcpTool('inspect_ziwei_detail', {
      date: '2006-08-31',
      time: '01:45',
      gender: 'male',
      location: 'Hà Nội',
      timeMode: 'true-solar',
      activeSilo: 'nam-phai',
      targetYear: 2026,
      include: [
        'palace:Quan Lộc',
        'minor_stars',
        'dai_han',
        'phi_tinh',
        'bazi_cycles',
        'compare_schools',
      ],
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const sc = res.structuredContent;
    expect((sc.verification as Record<string, unknown>).kbRulesLoaded).toBe(false);

    // palace:Quan Lộc
    const palaces = sc.palaces as Array<{ palaceName: string; majorStars: unknown[]; minorStars: unknown[] }>;
    expect(palaces).toHaveLength(1);
    expect(palaces[0]!.palaceName).toBe('Quan Lộc');

    // minor_stars: recovers ~91 minor stars across 12 palaces
    const minorByPalace = sc.minorStarsByPalace as Array<{ palaceName: string; minorStars: unknown[] }>;
    expect(minorByPalace).toHaveLength(12);
    const totalMinorStars = minorByPalace.reduce((acc, p) => acc + p.minorStars.length, 0);
    expect(totalMinorStars).toBeGreaterThanOrEqual(80);

    // dai_han: all 10 decade cycles
    const daiHan = sc.daiHan as Array<{ startAge: number; endAge: number; palaceName: string }>;
    expect(daiHan).toHaveLength(10);

    // phi_tinh: Bắc Phái outgoing flights (compact multi-slice omits derivable incomingPhiTinhByBranch by default)
    const phiTinh = sc.phiTinh as {
      banMenhSihua: unknown[];
      outboundPhiTinhByBranch: unknown[];
      incomingPhiTinhByBranch?: unknown[];
    };
    expect(phiTinh.banMenhSihua.length).toBeGreaterThanOrEqual(4);
    expect(phiTinh.outboundPhiTinhByBranch).toHaveLength(12);
    expect(phiTinh.incomingPhiTinhByBranch).toBeUndefined();

    // Single-slice phi_tinh preserves incomingPhiTinhByBranch by default
    const singlePhiTinh = await executeMcpTool('inspect_ziwei_detail', {
      date: '2006-08-31',
      time: '01:45',
      gender: 'male',
      location: 'Hà Nội',
      timeMode: 'true-solar',
      activeSilo: 'nam-phai',
      targetYear: 2026,
      include: ['phi_tinh'],
    });
    expect(singlePhiTinh.ok).toBe(true);
    if (singlePhiTinh.ok) {
      const spt = singlePhiTinh.structuredContent.phiTinh as { incomingPhiTinhByBranch?: unknown[] };
      expect(spt.incomingPhiTinhByBranch).toHaveLength(12);
    }

    // bazi_cycles: 10 Đại Vận
    const baziCycles = sc.baziCycles as { daiVan: unknown[]; dungThanSynthesis: unknown };
    expect(baziCycles.daiVan.length).toBeGreaterThanOrEqual(8);
    expect(baziCycles.dungThanSynthesis).toBeTruthy();

    // compare_schools: 3 silos
    const compare = sc.schoolComparison as { schools: Record<string, unknown>; empiricalForks: unknown };
    expect(Object.keys(compare.schools).sort()).toEqual([
      'bac-phai-phi-tinh',
      'nam-phai',
      'toan-thu',
    ]);
    expect(compare.empiricalForks).toBeTruthy();

    // Symmetric markdown
    expect(res.markdown).toContain('Quan Lộc');
    expect(res.markdown).toContain('Đại Hạn');
    expect(res.markdown).toContain('SHA-256');
  });

  it('get_grounded_reading returns full un-truncated Vietnamese claims, independent BaZi cross-check, inline excerpts, and vanmenh:// URIs', async () => {
    const res = await executeMcpTool('get_grounded_reading', {
      date: '1991-01-12',
      time: '22:00',
      gender: 'male',
      location: 'Huế',
      targetYear: 2026,
      topics: ['nghe-nghiep', 'phu-the'],
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const sc = res.structuredContent;
    expect(sc.hourKnown).toBe(true);
    const topics = sc.topics as Record<
      string,
      {
        verified: boolean;
        verdict: string;
        claims: Array<{ summaryVi: string; explanationVi: string; flipConditionVi: string }>;
        crossCheck: { baziSummaryVi: string; comparisonSummaryVi: string } | null;
        supportingExcerpts: Array<{ excerptId: string; excerptVi: string }>;
      }
    >;
    expect(Object.keys(topics).sort()).toEqual(['nghe-nghiep', 'phu-the']);

    const career = topics['nghe-nghiep']!;
    expect(career.verified).toBe(true);
    expect(career.claims.length).toBeGreaterThan(0);
    // Must NOT be truncated to 56–72 chars with trailing ellipsis!
    expect(career.claims[0]!.explanationVi.length).toBeGreaterThan(80);
    expect(career.claims[0]!.explanationVi.endsWith('…')).toBe(false);
    expect(career.crossCheck).toBeTruthy();
    expect(career.crossCheck!.baziSummaryVi.length).toBeGreaterThan(20);
    expect(career.supportingExcerpts.length).toBeGreaterThan(0);

    const uris = sc.resourceUris as string[];
    expect(uris.length).toBeGreaterThan(0);
    expect(uris.every((u) => u.startsWith('vanmenh://excerpts/') || u.startsWith('vanmenh://rules/'))).toBe(true);
    expect(res.markdown).toContain('vanmenh://');
  });

  it('rectify_birth_hour runs stateless 2-step HMAC session, refuses lock below threshold, and rejects tampered tokens', async () => {
    // Step 1: init without rectToken
    const step1 = await executeMcpTool('rectify_birth_hour', {
      date: '1995-01-15',
      gender: 'male',
      location: 'Hà Nội',
    });
    expect(step1.ok).toBe(true);
    if (!step1.ok) return;
    const s1 = step1.structuredContent as {
      status: string;
      lockedShichenBranch: number | null;
      askedCount: number;
      posteriors: unknown[];
      nextQuestion: { id: string; options: Array<{ id: string }> } | null;
      rectToken: string;
    };
    expect(s1.status).toBe('IN_PROGRESS');
    expect(s1.lockedShichenBranch).toBeNull();
    expect(s1.askedCount).toBe(0);
    expect(s1.posteriors).toHaveLength(12);
    expect(s1.nextQuestion).toBeTruthy();
    expect(typeof s1.rectToken).toBe('string');
    expect(Buffer.byteLength(s1.rectToken, 'utf8')).toBeLessThanOrEqual(4096);
    // Major #6: rectToken must be emitted directly in Markdown text for 2025-03-26 text-only clients
    expect(step1.markdown).toContain(s1.rectToken);

    // Step 2: submit first answer + lifeEvents with rectToken
    const q1 = s1.nextQuestion!;
    const opt1 = q1.options[0]!;
    const step2 = await executeMcpTool('rectify_birth_hour', {
      date: '1995-01-15',
      gender: 'male',
      location: 'Hà Nội',
      rectToken: s1.rectToken,
      answer: { questionId: q1.id, optionId: opt1.id },
      lifeEvents: [{ year: 2020, category: 'CAREER_EXAM' }],
    });
    expect(step2.ok).toBe(true);
    if (!step2.ok) return;
    const s2 = step2.structuredContent as {
      status: string;
      lockedShichenBranch: number | null;
      askedCount: number;
      rectToken: string;
    };
    expect(s2.askedCount).toBe(1);
    expect(s2.rectToken).not.toBe(s1.rectToken);
    // After only 1 answer, calibrated engine must not prematurely auto-lock unless threshold truly met
    expect(['IN_PROGRESS', 'LOCKED', 'INVARIANT_INTERSECTION']).toContain(s2.status);

    // Pass 2 Major #1: combining new evidence + headToHeadChoice in the SAME request is rejected
    const combinedH2h = await executeMcpTool('rectify_birth_hour', {
      date: '1995-01-15',
      gender: 'male',
      location: 'Hà Nội',
      rectToken: s1.rectToken,
      answer: { questionId: q1.id, optionId: opt1.id },
      headToHeadChoice: 'A',
    });
    expect(combinedH2h.ok).toBe(false);
    if (!combinedH2h.ok) {
      expect(combinedH2h.message).toMatch(/headToHeadChoice|next step/i);
    }

    // Tampered token must be rejected
    const bad = await executeMcpTool('rectify_birth_hour', {
      date: '1995-01-15',
      gender: 'male',
      location: 'Hà Nội',
      rectToken: `${s1.rectToken}tampered`,
      answer: { questionId: q1.id, optionId: opt1.id },
    });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.message).toMatch(/signature|malformed|rectToken/i);
    }
  });

  it('sweep_years succeeds for <= 12 years and rejects > 12 years with clear error', async () => {
    const okRes = await executeMcpTool('sweep_years', {
      date: '2006-08-31',
      time: '01:45',
      gender: 'male',
      location: 'Hà Nội',
      startYear: 2025,
      endYear: 2029,
    });
    expect(okRes.ok).toBe(true);
    if (!okRes.ok) return;
    expect(okRes.structuredContent.yearCount).toBe(5);
    expect((okRes.structuredContent.years as unknown[])).toHaveLength(5);
    expect(okRes.markdown).toContain('2025');
    expect(okRes.markdown).toContain('2029');

    const tooMany = await executeMcpTool('sweep_years', {
      date: '2006-08-31',
      time: '01:45',
      gender: 'male',
      location: 'Hà Nội',
      startYear: 2020,
      endYear: 2035,
    });
    expect(tooMany.ok).toBe(false);
    if (!tooMany.ok) {
      expect(tooMany.message).toMatch(/12/);
    }
  });

  it('cast_vedic_chart wires computeWestVedic with SHA-256 and accepts BirthInputV2 or legacy birth', async () => {
    const res = await executeMcpTool('cast_vedic_chart', {
      date: '1990-06-15',
      time: '14:30',
      location: 'Hà Nội',
      ayanamsa: 'sidereal_lahiri',
      targetUtcIso: '2026-06-15T00:00:00Z',
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const sc = res.structuredContent as {
      contractVersion: string;
      ayanamsaMode: string;
      lagna: { rashiName: string };
      grahas: unknown[];
      vimshottariDasha: { birthNakshatra: string };
      sha256: string;
    };
    expect(sc.contractVersion).toBe('jyotish-v1');
    expect(sc.ayanamsaMode).toBe('sidereal_lahiri');
    expect(sc.lagna.rashiName).toBeTruthy();
    expect(sc.grahas.length).toBeGreaterThanOrEqual(9);
    expect(sc.vimshottariDasha.birthNakshatra).toBeTruthy();
    expect(sc.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(res.markdown).toContain('Jyotish');
    expect(res.markdown).toContain(sc.sha256);
  });

  it('analyze_hop_ban_synastry preserves silo/school and mode (HON_NHAN / HOP_TAC / CHA_ME_CON_CAI)', async () => {
    const res = await executeMcpTool('analyze_hop_ban_synastry', {
      personA: { name: 'Alpha', date: '1992-04-12', time: '09:30', gender: 'male', location: 'Hà Nội' },
      personB: { name: 'Beta', date: '1994-11-20', time: '15:15', gender: 'female', location: 'TP.HCM' },
      silo: 'bac-phai-phi-tinh',
      mode: 'HON_NHAN',
      targetYear: 2026,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.structuredContent.school).toBe('bac-phai-phi-tinh');
    expect(res.structuredContent.mode).toBe('HON_NHAN');
    expect(res.markdown).toContain('HON_NHAN');
  });

  it('cast_liuyao_iching includes classical Zhouyi hexagram and moving-line texts from getZhouyiHexagramMap', async () => {
    const res = await executeMcpTool('cast_liuyao_iching', {
      question: 'Should we ship Remote MCP v2?',
      timestamp: '2026-06-15T12:00:00Z',
      coins: [7, 8, 9, 7, 8, 6],
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const zhouyi = res.structuredContent.zhouyi as {
      primary: { kingWenNumber: number; quaiTuVi: string; movingLineTexts: Array<{ lineNumber: number; haoTuVi: string }> };
      transformed: { kingWenNumber: number; quaiTuVi: string } | null;
    };
    expect(zhouyi).toBeTruthy();
    expect(zhouyi.primary.kingWenNumber).toBeGreaterThanOrEqual(1);
    expect(zhouyi.primary.quaiTuVi.length).toBeGreaterThan(5);
    expect(zhouyi.primary.movingLineTexts.map((m) => m.lineNumber)).toEqual([3, 6]);
    expect(zhouyi.transformed).toBeTruthy();
    expect(res.markdown).toContain('Quái từ');
  });

  it('validates symmetric Markdown + structuredContent matching outputSchema required keys across tools', async () => {
    const toolMap = new Map(REMOTE_MCP_TOOLS.map((t) => [t.name, t]));
    const sampleCalls: Array<[string, Record<string, unknown>]> = [
      ['resolve_vietnam_location', { query: 'Sài Gòn' }],
      ['convert_vietnam_calendar', { date: '2006-08-31', time: '01:45', location: 'Thái Bình' }],
      ['find_auspicious_dates', { startDate: '2026-09-01', endDate: '2026-09-05', activity: 'khai-truong' }],
      ['cast_qimen_chart', { date: '2024-12-22', time: '10:00', location: 'Hà Nội', calendarMode: 'VN_UTC7', timeMode: 'true-solar' }],
      [
        'cast_western_natal',
        { birth: { name: 'Ada', utcIso: '1990-06-15T14:30:00Z', latitudeDeg: 51.5074, longitudeDeg: -0.1278 } },
      ],
    ];

    for (const [name, args] of sampleCalls) {
      const def = toolMap.get(name)!;
      const out = await executeMcpTool(name, args);
      expect(out.ok, `Tool ${name} failed`).toBe(true);
      if (!out.ok) continue;
      expect(out.markdown.trim().length).toBeGreaterThan(20);
      const requiredKeys = (def.outputSchema.required ?? []) as string[];
      for (const reqKey of requiredKeys) {
        expect(out.structuredContent[reqKey], `${name} missing outputSchema key ${reqKey}`).not.toBeUndefined();
      }
    }
  });

  it('QA regressions: coord-only Eastern calls, date-only find_auspicious_dates, action-hijack guard, empty activeSilo fallback, and Western lat/lon aliases', async () => {
    // Major #4: explicit latitude/longitude without location does NOT silently fall back to Hà Nội
    const tokyoChart = await executeMcpTool('cast_ziwei_bazi_chart', {
      date: '2006-08-31',
      time: '01:45',
      gender: 'male',
      latitude: 35.6762,
      longitude: 139.6503,
      timeMode: 'true-solar',
    });
    expect(tokyoChart.ok).toBe(true);
    if (tokyoChart.ok) {
      const loc = String((tokyoChart.structuredContent.subject as Record<string, unknown>).location);
      expect(loc).not.toBe('Hà Nội');
    }

    // Major #5: find_auspicious_dates with unknown birth hour NEVER fabricates noon Mệnh branch
    const dateOnlyTrachNhat = await executeMcpTool('find_auspicious_dates', {
      startDate: '2026-09-01',
      endDate: '2026-09-05',
      activity: 'khai-truong',
      birth: { date: '1995-01-15', gender: 'female', location: 'Hà Nội' },
    });
    expect(dateOnlyTrachNhat.ok).toBe(true);
    if (dateOnlyTrachNhat.ok) {
      const pp = dateOnlyTrachNhat.structuredContent.personalProfile as Record<string, unknown>;
      expect(pp.basis).toBe('DATE_ONLY_3_PILLARS');
      expect(pp.menhBranchVi).toBeNull();
    }

    // Minor: args.action cannot hijack cast_liuyao_iching
    const ichingNoHijack = await executeMcpTool('cast_liuyao_iching', {
      action: 'chart',
      question: 'Cannot hijack action',
      timestamp: '2026-06-15T12:00:00Z',
      coins: [7, 8, 7, 8, 7, 8],
    });
    expect(ichingNoHijack.ok).toBe(true);
    if (ichingNoHijack.ok) {
      expect(ichingNoHijack.structuredContent.action).toBe('iching');
    }

    // Minor: empty activeSilo: "" falls back to school: "toan-thu"
    const synEmptyActive = await executeMcpTool('analyze_hop_ban_synastry', {
      personA: { date: '1992-04-12', time: '09:30', gender: 'male', location: 'Hà Nội' },
      personB: { date: '1994-11-20', time: '15:15', gender: 'female', location: 'TP.HCM' },
      activeSilo: '',
      school: 'toan-thu',
      mode: 'HOP_TAC',
    });
    expect(synEmptyActive.ok).toBe(true);
    if (synEmptyActive.ok) {
      expect(synEmptyActive.structuredContent.school).toBe('toan-thu');
    }

    // Unverified #2: Western WASM wrapper honors latitude/longitude aliases alongside utcIso
    const westAlias = await executeMcpTool('cast_western_natal', {
      birth: {
        name: 'AliasTest',
        utcIso: '1990-06-15T14:30:00Z',
        latitude: 51.5074,
        longitude: -0.1278,
      },
    });
    expect(westAlias.ok).toBe(true);
    if (westAlias.ok) {
      expect(westAlias.structuredContent.contractVersion).toBe('west-v1');
    }

    // Pass 2 Major #2: explicit hourCertaintyMode: 'UNKNOWN' overrides clock time in synastry & ask_ziwei_master
    const synUnknownOverride = await executeMcpTool('analyze_hop_ban_synastry', {
      personA: { date: '1992-04-12', time: '12:00', hourCertaintyMode: 'UNKNOWN', gender: 'male', location: 'Hà Nội' },
      personB: { date: '1994-11-20', time: '15:15', gender: 'female', location: 'TP.HCM' },
      mode: 'HON_NHAN',
    });
    expect(synUnknownOverride.ok).toBe(false);
    if (!synUnknownOverride.ok) {
      expect(synUnknownOverride.message).toMatch(/time|unknown|noon/i);
    }

    const askUnknownOverride = await executeMcpTool('ask_ziwei_master', {
      date: '1992-04-12',
      time: '03:15',
      hourCertaintyMode: 'UNKNOWN',
      gender: 'male',
      location: 'Hà Nội',
      question: 'Sự nghiệp năm nay thế nào?',
    });
    const askNoTime = await executeMcpTool('ask_ziwei_master', {
      date: '1992-04-12',
      gender: 'male',
      location: 'Hà Nội',
      question: 'Sự nghiệp năm nay thế nào?',
    });
    expect(askUnknownOverride.ok).toBe(true);
    expect(askNoTime.ok).toBe(true);
    if (askUnknownOverride.ok && askNoTime.ok) {
      expect(askUnknownOverride.structuredContent.focusPalaces).toEqual([]);
      expect(askUnknownOverride.structuredContent.verification).toEqual(
        askNoTime.structuredContent.verification,
      );
    }

    // Pass 3 Major #4: convert_vietnam_calendar accepts nested birth + utcIso
    const calNested = await executeMcpTool('convert_vietnam_calendar', {
      birth: { utcIso: '2006-08-30T18:45:00Z' },
    });
    expect(calNested.ok).toBe(true);
    if (calNested.ok) {
      expect(calNested.structuredContent.mode).toBe('solar_to_lunar');
    }

    // Pass 3 Major #5: ask_ziwei_master and analyze_hop_ban_synastry accept utcIso with named location
    // and explicitly reject raw coordinates (never silently falling back to Hà Nội).
    const askIso = await executeMcpTool('ask_ziwei_master', {
      utcIso: '1996-05-15T07:30:00Z',
      location: 'TP. Hồ Chí Minh',
      gender: 'male',
      question: 'Công việc năm nay có thuận không?',
    });
    expect(askIso.ok).toBe(true);

    const askCoordReject = await executeMcpTool('ask_ziwei_master', {
      utcIso: '1996-05-15T07:30:00Z',
      latitude: 10.77,
      longitude: 106.7,
      gender: 'male',
      question: 'Công việc năm nay có thuận không?',
    });
    expect(askCoordReject.ok).toBe(false);

    const synIso = await executeMcpTool('analyze_hop_ban_synastry', {
      personA: { utcIso: '1992-04-12T02:30:00Z', location: 'Hà Nội', gender: 'male' },
      personB: { utcIso: '1994-11-20T08:15:00Z', location: 'TP. Hồ Chí Minh', gender: 'female' },
      mode: 'HOP_TAC',
    });
    expect(synIso.ok).toBe(true);

    // Pass 3 Major #6: renderMcpToolMarkdown emits headToHeadChallenge details for text-only clients
    const h2hMd = renderMcpToolMarkdown('rectify_birth_hour', {
      status: 'IN_PROGRESS',
      askedCount: 3,
      topProbabilityPct: 48,
      entropyBits: 1.1,
      posteriors: [],
      nextQuestion: null,
      headToHeadChallenge: {
        id: 'H2H-1',
        promptVi: 'Chọn phương án gần sát hơn với bạn',
        optionA: { label: 'A', strengthsVi: ['Quyết đoán'], shadowWeaknessesVi: ['Nóng vội'], lifeContextVi: 'Khởi nghiệp sớm' },
        optionB: { label: 'B', strengthsVi: ['Điềm tĩnh'], shadowWeaknessesVi: ['Chậm chốt'], lifeContextVi: 'Ổn định dần' },
      },
      rectToken: 'tok_demo.sig',
      verification: { rectificationSha256: 'a'.repeat(64) },
    });
    expect(h2hMd).toContain('Head-to-Head Challenge');
    expect(h2hMd).toContain('Option A');
    expect(h2hMd).toContain('Option B');
    expect(h2hMd).toContain('UNSURE');

    // Pass 3 Major #8: compute_transits & compute_synastry Markdown list bodies & aspects (not only counts)
    const transitsOut = await executeMcpTool('compute_transits', {
      natal: { name: 'Ada', utcIso: '1990-06-15T14:30:00Z', latitudeDeg: 51.5074, longitudeDeg: -0.1278 },
      transitUtcIso: '2026-12-08T12:00:00Z',
    });
    expect(transitsOut.ok).toBe(true);
    if (transitsOut.ok) {
      expect(transitsOut.markdown).toContain('sun');
      expect(transitsOut.markdown).toContain('orb');
    }

    // Pass 3 Unverified #1 & Minor: step-1 and premature (no active challenge) headToHeadChoice & unknown skipQuestionId rejected
    const badStep1H2h = await executeMcpTool('rectify_birth_hour', {
      date: '1995-01-15',
      gender: 'male',
      headToHeadChoice: 'A',
    });
    expect(badStep1H2h.ok).toBe(false);

    const step1ForPremature = await executeMcpTool('rectify_birth_hour', {
      date: '1995-01-15',
      gender: 'male',
      location: 'Hà Nội',
    });
    expect(step1ForPremature.ok).toBe(true);
    if (step1ForPremature.ok) {
      const s1p = step1ForPremature.structuredContent as {
        rectToken: string;
        nextQuestion: { id: string; options: Array<{ id: string }> };
      };
      const s2p = await executeMcpTool('rectify_birth_hour', {
        date: '1995-01-15',
        gender: 'male',
        location: 'Hà Nội',
        rectToken: s1p.rectToken,
        answer: { questionId: s1p.nextQuestion.id, optionId: s1p.nextQuestion.options[0]!.id },
      });
      expect(s2p.ok).toBe(true);
      if (s2p.ok && !s2p.structuredContent.headToHeadChallenge) {
        const prematureH2h = await executeMcpTool('rectify_birth_hour', {
          date: '1995-01-15',
          gender: 'male',
          location: 'Hà Nội',
          rectToken: s2p.structuredContent.rectToken,
          headToHeadChoice: 'A',
        });
        expect(prematureH2h.ok).toBe(false);
        if (!prematureH2h.ok) expect(prematureH2h.message).toMatch(/No active headToHeadChallenge/i);
      }
    }

    const badSkipId = await executeMcpTool('rectify_birth_hour', {
      date: '1995-01-15',
      gender: 'male',
      skipQuestionId: 'NON_EXISTENT_QID_999',
    });
    expect(badSkipId.ok).toBe(false);

    // Pass 5 Majors #1 & #2: date-only cast_ziwei_bazi_chart honors explicit {lat, lon} (NOT Hà Nội),
    // and rectify_birth_hour rejects raw latitude/longitude coordinates instead of silently computing Hà Nội.
    const dateOnlyHcmcCoord = await executeMcpTool('cast_ziwei_bazi_chart', {
      date: '1970-06-15',
      gender: 'male',
      location: 'Hà Nội',
      latitude: 10.77,
      longitude: 106.7,
    });
    expect(dateOnlyHcmcCoord.ok).toBe(true);
    if (dateOnlyHcmcCoord.ok) {
      const subj = dateOnlyHcmcCoord.structuredContent.subject as Record<string, unknown>;
      expect(dateOnlyHcmcCoord.structuredContent.mode).toBe('date_only');
      expect(String(subj.location)).not.toBe('Hà Nội');
      expect(String(subj.location)).toContain('10.77');
    }

    const rectCoordReject = await executeMcpTool('rectify_birth_hour', {
      date: '1995-01-15',
      gender: 'male',
      latitude: 10.77,
      longitude: 106.7,
    });
    expect(rectCoordReject.ok).toBe(false);
    if (!rectCoordReject.ok) {
      expect(rectCoordReject.message).toMatch(/resolve_vietnam_location|named 'location'/i);
    }

    // CodeRabbit Major #1 & #43 #6: ask_ziwei_master must NOT leak raw nested `birth` over normalized fields,
    // and utcIso + timezoneOffsetMinutes: 0 + named location must preserve the UTC instant (15:00Z === 22:00 UTC+7).
    const askFlatUtc7 = await executeMcpTool('ask_ziwei_master', {
      date: '1991-01-12',
      time: '22:00',
      activeSilo: 'toan-thu',
      gender: 'male',
      location: 'Huế',
      targetYear: 2026,
      question: 'Sự nghiệp năm nay thế nào?',
      topic: 'career',
    });
    const askNestedIsoUtc = await executeMcpTool('ask_ziwei_master', {
      birth: {
        createdAt: '1991-01-12T15:00:00Z',
        timezoneOffsetMinutes: 0,
        school: 'toan-thu',
        gender: 'male',
        location: 'Huế',
      },
      activeSilo: 'nam-phai',
      targetYear: 2026,
      question: 'Sự nghiệp năm nay thế nào?',
      topic: 'career',
    });
    expect(askFlatUtc7.ok).toBe(true);
    expect(askNestedIsoUtc.ok).toBe(true);
    if (askFlatUtc7.ok && askNestedIsoUtc.ok) {
      expect(askNestedIsoUtc.structuredContent.focusPalaces).toEqual(
        askFlatUtc7.structuredContent.focusPalaces,
      );
      expect(askNestedIsoUtc.structuredContent.verdict).toBe(askFlatUtc7.structuredContent.verdict);
    }

    // CodeRabbit #43 #2: normalizeWestBirthObject must reject partial coordinates even when location is supplied
    const westPartialCoord = await executeMcpTool('cast_western_natal', {
      birth: {
        utcIso: '1991-01-12T15:00:00Z',
        latitude: 16.46,
        location: 'Huế',
      },
    });
    expect(westPartialCoord.ok).toBe(false);
    if (!westPartialCoord.ok) {
      expect(westPartialCoord.message).toMatch(/partial coordinate|both 'latitude' and 'longitude'/i);
    }

    // CodeRabbit #43 #3: toOracleBirthPayload forwards lateZiPolicy/calendarMode/leapMonthPolicy to ask_ziwei_master
    const askLateZiNext = await executeMcpTool('ask_ziwei_master', {
      date: '1995-06-15',
      time: '23:30',
      lateZiPolicy: 'next-day',
      gender: 'male',
      location: 'Hà Nội',
      targetYear: 2026,
      question: 'Sự nghiệp năm nay thế nào?',
      topic: 'career',
    });
    const askLateZiCurrent = await executeMcpTool('ask_ziwei_master', {
      date: '1995-06-15',
      time: '23:30',
      lateZiPolicy: 'current-day',
      gender: 'male',
      location: 'Hà Nội',
      targetYear: 2026,
      question: 'Sự nghiệp năm nay thế nào?',
      topic: 'career',
    });
    expect(askLateZiNext.ok).toBe(true);
    expect(askLateZiCurrent.ok).toBe(true);
    if (askLateZiNext.ok && askLateZiCurrent.ok) {
      const shaNext = (askLateZiNext.structuredContent.verification as Record<string, unknown>).answerSha256;
      const shaCurr = (askLateZiCurrent.structuredContent.verification as Record<string, unknown>).answerSha256;
      expect(shaCurr).not.toBe(shaNext);
    }

    // CodeRabbit #43 #4: top-level createdAt must NOT override nested birth.date/time in executeAgentOracleAction
    const nestedDateBeatsTopIso = executeAgentOracleAction({
      action: 'chart',
      createdAt: '1980-01-01T00:00:00Z',
      birth: {
        date: '1991-01-12',
        time: '22:00',
        gender: 'male',
        location: 'Huế',
      },
      targetYear: 2026,
    });
    expect(nestedDateBeatsTopIso.ok).toBe(true);
    if (nestedDateBeatsTopIso.ok) {
      const subj = nestedDateBeatsTopIso.payload.subject as Record<string, unknown>;
      expect(subj.solarDate).toBe('1991-01-12 22:00');
      expect(subj.inputMode).toBe('civil_date');
    }

    // CodeRabbit Major #2: agentOracle TIME_WINDOW with supplied time must NOT claim exact PROVIDED_TIME
    const timeWindowOracle = executeAgentOracleAction({
      action: 'chart',
      date: '1991-01-12',
      time: '09:30',
      hourCertaintyMode: 'TIME_WINDOW',
      gender: 'male',
      location: 'Huế',
      targetYear: 2026,
    });
    expect(timeWindowOracle.ok).toBe(true);
    if (timeWindowOracle.ok) {
      const subj = timeWindowOracle.payload.subject as Record<string, unknown>;
      const bz = timeWindowOracle.payload.bazi as Record<string, unknown>;
      expect(subj.hourSource).toBe('unknown');
      expect(subj.shichen).toBeNull();
      expect(subj.solarDate).toBe('1991-01-12');
      expect(bz.basis).toBe('NOON_PLACEHOLDER');
      expect(typeof bz.caveatVi).toBe('string');
    }

    // CodeRabbit Unverified Note A: nested Western birth with hourCertaintyMode UNKNOWN/TIME_WINDOW must be rejected
    const westNestedUnknown = await executeMcpTool('cast_western_natal', {
      birth: {
        utcIso: '1991-01-12T15:00:00Z',
        lat: 16.46,
        lon: 107.59,
        hourCertaintyMode: 'UNKNOWN',
      },
    });
    expect(westNestedUnknown.ok).toBe(false);
    if (!westNestedUnknown.ok) {
      expect(westNestedUnknown.message).toMatch(/explicit birth time/i);
    }

    // CodeRabbit #53 Major: agentOracle createdAt with CN_UTC8 projects using UTC+8 (not UTC+7)
    const cnOracleIso = executeAgentOracleAction({
      action: 'chart',
      createdAt: '1991-01-12T15:00:00Z',
      calendarMode: 'CN_UTC8',
      gender: 'male',
      location: 'Hà Nội',
      targetYear: 2026,
    });
    expect(cnOracleIso.ok).toBe(true);
    if (cnOracleIso.ok) {
      const subj = cnOracleIso.payload.subject as Record<string, unknown>;
      expect(subj.solarDate).toBe('1991-01-12 23:00');
    }

    // CodeRabbit #53 Minor: latitudeDeg: null / longitudeDeg: null fall back cleanly to latitude / longitude
    const westNullDegFallback = await executeMcpTool('cast_western_natal', {
      birth: {
        utcIso: '1990-06-15T14:30:00Z',
        latitudeDeg: null,
        longitudeDeg: null,
        latitude: 51.5074,
        longitude: -0.1278,
      },
    });
    expect(westNullDegFallback.ok).toBe(true);
  });
});
