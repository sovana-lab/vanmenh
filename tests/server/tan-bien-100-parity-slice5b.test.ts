import { beforeAll, describe, expect, it } from 'vitest';
import {
  GROUNDED_READING_TOPICS,
  type GroundedReadingTopic,
  type ReadingDraft,
} from '../../shared/groundedReadingTypes.js';
import { executeAgentOracleAction } from '../../api/_lib/agentOracle.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  buildDeterministicReadingDraft,
  synthesizeGroundedTopicReading,
  verifyReadingDraft,
  type ReadingModelClient,
} from '../../api/_lib/readingAgent.js';
import {
  buildReadingEvidencePacket,
  findForbiddenPiiKeys,
} from '../../api/_lib/readingEvidenceBuilder.js';
import {
  retrieveVerifiedSupportingExcerptsSync,
} from '../../api/_lib/readingSourceRetriever.js';
import { annualFocusReadings } from '../../apps/web/src/components/plain-reading/annualFocusReadings.js';
import { careerRelationshipSourceReadings } from '../../apps/web/src/components/plain-reading/careerRelationshipSourceReadings.js';
import { buildContinuousReadingChapters } from '../../apps/web/src/components/plain-reading/continuousReadingChapters.js';
import { describePalacePlacement } from '../../apps/web/src/components/plain-reading/groundedNote.js';
import { selfFocusReadings } from '../../apps/web/src/components/plain-reading/selfFocusReadings.js';
import { wealthSourceReadings } from '../../apps/web/src/components/plain-reading/wealthSourceReadings.js';
import type { BirthProfileState } from '../../apps/web/src/lib/urlState.js';
import type { WebFullBundle, WebPalaceViewModel } from '../../apps/web/src/types/viewModels.js';

const BRANCHES_VI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;

const TOPIC_TO_CHAPTER_ID = {
  'ban-than': 'ban-than',
  'nghe-nghiep': 'nghe',
  'tai-dien': 'tai-dien',
  'phu-the': 'tinh-cam',
  'theo-nam': 'theo-nam',
} as const;

function computeSyntheticBundle(opts: {
  year: number;
  month: number;
  day: number;
  hour: number;
  gender: 'male' | 'female';
  targetYear?: number;
  hourCertaintyMode?: 'EXACT_TIME' | 'UNKNOWN';
}): WebFullBundle {
  const res = computeServerChartBundle({
    birthInput: {
      id: `slice5b-syn-${opts.year}-${opts.month}-${opts.day}-${opts.hour}-${opts.gender}`,
      fullName: 'Trần Văn Kiểm Thử',
      gender: opts.gender,
      year: opts.year,
      month: opts.month,
      day: opts.day,
      hour: opts.hour,
      minute: 0,
      calendarMode: 'VN_UTC7',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      timeMode: 'civil',
      birthLocation: 'Hà Nội',
      currentLocation: 'Đà Nẵng',
      activeSilo: 'nam-phai',
      targetYear: opts.targetYear ?? 2026,
      hourCertaintyMode: opts.hourCertaintyMode ?? 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: opts.hourCertaintyMode !== 'UNKNOWN',
      lockedShichenBranch: null,
      careerCategory: 'general',
    },
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 5, 1),
    rectAnswers: [],
    rectStatus: opts.hourCertaintyMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle as WebFullBundle;
}

function makeSynthProfile(opts: {
  year: number;
  month: number;
  day: number;
  hour: number;
  gender: 'male' | 'female';
  targetYear?: number;
}): BirthProfileState {
  return {
    id: `slice5b-${opts.year}-${opts.month}-${opts.day}-${opts.hour}-${opts.gender}`,
    fullName: 'Trần Văn Kiểm Thử',
    gender: opts.gender,
    year: opts.year,
    month: opts.month,
    day: opts.day,
    hour: opts.hour,
    minute: 0,
    calendarMode: 'VN_UTC7',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: 'Hà Nội',
    currentLocation: 'Đà Nẵng',
    activeSilo: 'nam-phai',
    targetYear: opts.targetYear ?? 2026,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
  };
}

function normSection(raw: string): string {
  return raw.replace(/^(?:II|III)\./, '').trim();
}

function extractPrimarySectionsFromSourceText(sourceText: string): string[] {
  const beforeBrightness = sourceText.split(/đối chiếu độ|và 4\.1\.1/i)[0] ?? sourceText;
  const out: string[] = [];
  const hits = beforeBrightness.match(/mục\s+(\d+(?:\.\d+)+)/gi) ?? [];
  for (const hit of hits) {
    const num = hit.replace(/^mục\s+/i, '').trim();
    if (num && !num.startsWith('3.')) out.push(normSection(num));
  }
  return out;
}

function webSectionsFromChapter(
  chapters: ReturnType<typeof buildContinuousReadingChapters>,
  topic: GroundedReadingTopic,
): Set<string> {
  const ch = chapters.find((c) => c.id === TOPIC_TO_CHAPTER_ID[topic]);
  const out = new Set<string>();
  if (!ch) return out;
  if (topic === 'ban-than') {
    if (ch.menhThan) {
      for (const s of extractPrimarySectionsFromSourceText(ch.menhThan.source)) out.add(`Mệnh:${s}`);
    }
    if (ch.selfReading) {
      for (const s of extractPrimarySectionsFromSourceText(ch.selfReading.source)) out.add(`Phúc Đức:${s}`);
    }
    for (const n of ch.notes) out.add(`${n.palace}:${normSection(n.section)}`);
    return out;
  }
  if (topic === 'tai-dien') {
    for (const n of ch.wealth) out.add(`${n.palace}:${normSection(n.section)}`);
    return out;
  }
  if (topic === 'nghe-nghiep') {
    if (ch.reviewedCard?.scholarlyBasis.sourceNoteVi) {
      for (const s of extractPrimarySectionsFromSourceText(ch.reviewedCard.scholarlyBasis.sourceNoteVi)) {
        out.add(`Quan Lộc:${s}`);
      }
    }
    for (const n of ch.notes) out.add(`Quan Lộc:${normSection(n.section)}`);
    return out;
  }
  if (topic === 'phu-the') {
    if (ch.reviewedCard?.scholarlyBasis.sourceNoteVi) {
      for (const s of extractPrimarySectionsFromSourceText(ch.reviewedCard.scholarlyBasis.sourceNoteVi)) {
        out.add(`Phu Thê:${s}`);
      }
    }
    for (const n of ch.notes) out.add(`Phu Thê:${normSection(n.section)}`);
    return out;
  }
  if (ch.annual?.reading) out.add('scope:1.1-1.2');
  for (const n of ch.annualFocus ?? []) {
    const scopeKey = n.scopeLabelVi.startsWith('Đại hạn')
      ? 'Đại hạn'
      : n.scopeLabelVi.startsWith('Sao lưu động')
        ? 'Lưu động'
        : 'Tiểu hạn';
    out.add(`${scopeKey}:${normSection(n.section)}`);
  }
  return out;
}

function serverSectionsForTopic(bundle: WebFullBundle, topic: GroundedReadingTopic): Set<string> {
  const pkt = buildReadingEvidencePacket(bundle, topic);
  const out = new Set<string>();
  for (const r of pkt.matchedRules) {
    if (r.system !== 'tuvi-nam-phai') continue;
    const sec = normSection(r.section);
    if (topic === 'theo-nam') {
      if (sec === '1.1–1.2' || sec === '1.1-1.2') {
        out.add('scope:1.1-1.2');
      } else {
        const scopeLabel = r.ruleId.includes('dai-han') || r.ruleId.includes('dai-tieu')
          ? 'Đại hạn'
          : r.ruleId.includes('-luu-')
            ? 'Lưu động'
            : r.ruleId.includes('tieu-han')
              ? 'Tiểu hạn'
              : r.palace;
        out.add(`${scopeLabel}:${sec}`);
      }
    } else {
      out.add(`${r.palace}:${sec}`);
    }
  }
  return out;
}

function cloneBlankedBundle(base: WebFullBundle): WebFullBundle {
  const copy = structuredClone(base);
  for (const p of copy.activeSheet.palacesByBranch) {
    p.isMenh = false;
    p.isThan = false;
    p.palaceName = `Cung ${p.branchVi}`;
    p.voChinhDieu = false;
    p.tuanTrung = false;
    p.trietLo = false;
    p.majorStars = [];
    p.minorStars = [];
    p.borrowedMajorStars = [];
    p.trangSinhLabel = 'Tràng Sinh';
    p.tamKhongTypes = [];
    p.luuDongTinh = [];
  }
  return copy;
}

function setPalaceAtBranch(
  bundle: WebFullBundle,
  branchIdx: number,
  palaceName: string,
  patch: Partial<WebPalaceViewModel>,
): WebPalaceViewModel {
  const p = bundle.activeSheet.palacesByBranch[branchIdx]!;
  p.palaceName = palaceName;
  p.branchIndex = branchIdx;
  p.branchVi = BRANCHES_VI[branchIdx]!;
  Object.assign(p, patch);
  return p;
}

function assertPacketDraftVerified(bundle: WebFullBundle, topic: GroundedReadingTopic) {
  const pkt = buildReadingEvidencePacket(bundle, topic);
  expect(findForbiddenPiiKeys(pkt)).toEqual([]);
  const excerpts = retrieveVerifiedSupportingExcerptsSync({
    topic,
    hourKnown: pkt.hourKnown,
    sourceIds: pkt.allowedSourceIds,
    maxExcerpts: 12,
  });
  const draft = buildDeterministicReadingDraft(pkt, excerpts);
  const ver = verifyReadingDraft(draft, pkt, excerpts);
  expect(ver.violations, `${topic} verifier violations`).toEqual([]);
  expect(ver.ok).toBe(true);
  return { pkt, excerpts, draft };
}

describe('Slice 5B+5C: 119 Tân Biên Rules (100 Core + 5 III.4 + 14 II.19) Server / Retriever / MCP 1-to-1 Parity & Adversarial Stress Suite', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it(
    '240-chart real WASM sweep across all 12 Tử Vi layouts: 100% Web↔Server section & verdict parity, 100% verifier pass, 100% curated excerpts, 0 safety leaks',
    () => {
      const years = [1984, 1988, 1990, 1993, 1997];
      const months = [1, 4, 7, 10];
      const days = [5, 19];
      const hours = [0, 4, 8, 12, 16, 20];

      const sectionMismatches: string[] = [];
      const directionMismatches: string[] = [];
      const verifierFailures: string[] = [];
      const missingExcerpts = new Set<string>();
      const safetyLeaks: string[] = [];
      const firedSections = new Set<string>();
      const ziweiLayouts = new Set<number>();
      let totalChecks = 0;

      let idx = 0;
      for (const year of years) {
        for (const month of months) {
          for (const day of days) {
            for (const hour of hours) {
              const gender: 'male' | 'female' = idx++ % 2 === 0 ? 'male' : 'female';
              const bundle = computeSyntheticBundle({ year, month, day, hour, gender });
              const profile = makeSynthProfile({ year, month, day, hour, gender });
              const chapters = buildContinuousReadingChapters(bundle, profile);
              const ziweiPalace = bundle.activeSheet.palacesByBranch.find((p) =>
                p.majorStars.some((s) => s.name === 'Tử Vi'),
              );
              if (ziweiPalace) ziweiLayouts.add(ziweiPalace.branchIndex);

              const tag = `${year}-${month}-${day} ${hour}:00 ${gender}`;

              for (const topic of GROUNDED_READING_TOPICS) {
                totalChecks++;
                const pkt = buildReadingEvidencePacket(bundle, topic);
                if (findForbiddenPiiKeys(pkt).length > 0) {
                  safetyLeaks.push(`${tag}[${topic}]:PII`);
                }

                for (const r of pkt.matchedRules) {
                  if (r.system === 'tuvi-nam-phai') {
                    firedSections.add(`${topic}:${normSection(r.section)}`);
                  }
                }

                // 1. Exact Web ↔ Server matched section parity
                const webArr = [...webSectionsFromChapter(chapters, topic)].sort();
                const srvArr = [...serverSectionsForTopic(bundle, topic)].sort();
                if (JSON.stringify(webArr) !== JSON.stringify(srvArr)) {
                  if (sectionMismatches.length < 20) {
                    sectionMismatches.push(
                      `${tag} [${topic}] WEB=${JSON.stringify(webArr)} SRV=${JSON.stringify(srvArr)}`,
                    );
                  }
                }

                // 2. Exact Web ↔ Server cross-check direction & verdict parity
                const webCh = chapters.find((c) => c.id === TOPIC_TO_CHAPTER_ID[topic]);
                const webCc = webCh?.baziCrossCheck;
                const srvCc = pkt.crossCheck;
                if (
                  (webCc?.verdict ?? null) !== (srvCc?.verdict ?? null) ||
                  (webCc?.tuviDirection ?? null) !== (srvCc?.tuviDirection ?? null) ||
                  (webCc?.baziDirection ?? null) !== (srvCc?.baziDirection ?? null)
                ) {
                  if (directionMismatches.length < 20) {
                    directionMismatches.push(
                      `${tag} [${topic}] WEB=(${webCc?.verdict},${webCc?.tuviDirection},${webCc?.baziDirection}) SRV=(${srvCc?.verdict},${srvCc?.tuviDirection},${srvCc?.baziDirection})`,
                    );
                  }
                }

                // 3. Curated excerpt coverage + post-generation verifier pass
                const excerpts = retrieveVerifiedSupportingExcerptsSync({
                  topic,
                  hourKnown: pkt.hourKnown,
                  sourceIds: pkt.allowedSourceIds,
                  maxExcerpts: 12,
                });
                const excerptSources = new Set(excerpts.map((e) => e.sourceId));
                for (const r of pkt.matchedRules) {
                  if (r.system === 'tuvi-nam-phai' && !excerptSources.has(r.sourceId)) {
                    missingExcerpts.add(`${r.sourceId}(${r.ruleId})`);
                  }
                }

                const draft = buildDeterministicReadingDraft(pkt, excerpts);
                const ver = verifyReadingDraft(draft, pkt, excerpts);
                if (!ver.ok && verifierFailures.length < 20) {
                  verifierFailures.push(`${tag} [${topic}]: ${ver.violations.join(', ')}`);
                }

                // 4. Negative safety invariants (zero III.3.2.16–18, III.4.2, II.11.*, II.7.31, blocked II.19, zero Tân Biên in Bát Tự)
                const serializedRules = pkt.matchedRules.map((r) => `${r.ruleId}|${r.section}|${r.sourceId}`).join(' ');
                if (
                  /3\.2\.1[678]|III\.4\.2\b|II\.11\b|II\.7\.31\b|II\.19\.(?:1\.[16]|2\.(?:12|14|15|18)|4\.|5\b)/.test(
                    serializedRules,
                  )
                ) {
                  safetyLeaks.push(`${tag}[${topic}]:FORBIDDEN_RULE:${serializedRules}`);
                }
                if (pkt.crossCheck && /tân\s+biên/i.test(pkt.crossCheck.baziSummaryVi)) {
                  safetyLeaks.push(`${tag}[${topic}]:BAZI_CITED_TAN_BIEN`);
                }
              }
            }
          }
        }
      }

      expect(totalChecks).toBe(1200);
      expect(ziweiLayouts.size).toBe(12);
      expect(sectionMismatches).toEqual([]);
      expect(directionMismatches).toEqual([]);
      expect(verifierFailures).toEqual([]);
      expect([...missingExcerpts]).toEqual([]);
      expect(safetyLeaks).toEqual([]);

      // Confirm substantial coverage of newly synced 119 rules (Slice 5B + Slice 5C) across all 5 topics
      expect(firedSections.size).toBeGreaterThanOrEqual(120);
      for (const expectedSec of [
        'ban-than:4.2.1',
        'ban-than:4.2.5',
        'ban-than:6.1.7',
        'ban-than:19.2.5',
        'ban-than:19.2.23',
        'tai-dien:12.1',
        'tai-dien:12.5',
        'tai-dien:7.3',
        'nghe-nghiep:8.2',
        'nghe-nghiep:8.23',
        'phu-the:14.2',
        'phu-the:14.3',
        'phu-the:14.12',
        'theo-nam:3.2.4',
        'theo-nam:3.2.20',
        'theo-nam:3.2.22',
        'theo-nam:3.2.43',
        'theo-nam:4.1',
        'theo-nam:4.3',
        'theo-nam:4.4',
      ]) {
        expect(firedSections.has(expectedSec), `expected real WASM sweep to fire ${expectedSec}`).toBe(true);
      }
    },
    45_000,
  );

  it(
    'MCP / Agent Oracle: 100% of 96 real charts stay strictly < 12,000 B with zero PII, exact verdict parity, and clean UNKNOWN-hour abstention',
    () => {
      const years = [1984, 1988, 1990, 1993, 1997, 2001];
      const months = [2, 6, 10, 12];
      const hours = [0, 6, 12, 18];
      let maxBytes = 0;
      const overLimit: string[] = [];

      for (const year of years) {
        for (const month of months) {
          for (const hour of hours) {
            const gender: 'male' | 'female' = (year + month + hour) % 2 === 0 ? 'male' : 'female';
            const res = executeAgentOracleAction({
              action: 'chart',
              date: `${year}-${String(month).padStart(2, '0')}-15`,
              time: `${String(hour).padStart(2, '0')}:00`,
              gender,
              location: 'Hà Nội',
              targetYear: 2026,
            });
            expect(res.ok).toBe(true);
            if (!res.ok) continue;

            const bytes = Buffer.byteLength(JSON.stringify(res.payload), 'utf8');
            if (bytes > maxBytes) maxBytes = bytes;
            if (bytes >= 12_000) {
              overLimit.push(`${year}-${month}-15 ${hour}:00 ${gender}=${bytes}B`);
            }

            const directBundle = computeSyntheticBundle({
              year,
              month,
              day: 15,
              hour,
              gender,
              targetYear: 2026,
            });
            const gr = (res.payload as { groundedReadings?: Record<string, { verified: boolean; verdict: string }> })
              .groundedReadings;
            expect(gr).toBeDefined();
            for (const topic of GROUNDED_READING_TOPICS) {
              expect(gr?.[topic]?.verified).toBe(true);
              const directVerdict =
                buildReadingEvidencePacket(directBundle, topic).crossCheck?.verdict ?? 'thieu_can_cu';
              expect(
                gr?.[topic]?.verdict,
                `${year}-${month}-15 ${hour}:00 ${gender} [${topic}] oracle vs direct verdict`,
              ).toBe(directVerdict);
            }
          }
        }
      }

      // Dense reference charts (100 total MCP probes)
      for (const dense of [
        { date: '1990-05-05', time: '00:00', gender: 'male' as const },
        { date: '1990-07-03', time: '12:00', gender: 'male' as const },
        { date: '1990-07-15', time: '00:00', gender: 'female' as const },
        { date: '1997-05-15', time: '06:00', gender: 'female' as const },
      ]) {
        const res = executeAgentOracleAction({ action: 'chart', ...dense, targetYear: 2026 });
        expect(res.ok).toBe(true);
        if (res.ok) {
          const bytes = Buffer.byteLength(JSON.stringify(res.payload), 'utf8');
          if (bytes > maxBytes) maxBytes = bytes;
          if (bytes >= 12_000) overLimit.push(`${dense.date} ${dense.time}=${bytes}B`);
        }
      }

      expect(overLimit).toEqual([]);
      expect(maxBytes).toBeLessThan(12_000);

      // Unknown-hour abstention across all 5 topics
      const unknownBundle = computeSyntheticBundle({
        year: 1990,
        month: 7,
        day: 15,
        hour: 12,
        gender: 'female',
        hourCertaintyMode: 'UNKNOWN',
      });
      for (const topic of GROUNDED_READING_TOPICS) {
        const { pkt, draft } = assertPacketDraftVerified(unknownBundle, topic);
        expect(pkt.hourKnown).toBe(false);
        expect(pkt.matchedRules).toEqual([]);
        expect(draft.claims).toEqual([]);
        expect(draft.verdict).toBe('thieu_can_cu');
        expect(draft.abstentionVi ?? '').toMatch(/chưa có giờ sinh|thiếu giờ sinh/i);
      }

      const unknownMcp = executeAgentOracleAction({
        action: 'chart',
        date: '1990-07-15',
        gender: 'female',
        targetYear: 2026,
      });
      expect(unknownMcp.ok).toBe(true);
      if (unknownMcp.ok) {
        expect(Buffer.byteLength(JSON.stringify(unknownMcp.payload), 'utf8')).toBeLessThan(12_000);
        const gr = (
          unknownMcp.payload as {
            groundedReadings: Record<string, { hourKnown: boolean; verdict: string; claims: unknown[] }>;
          }
        ).groundedReadings;
        for (const topic of GROUNDED_READING_TOPICS) {
          expect(gr[topic]?.hourKnown).toBe(false);
          expect(gr[topic]?.verdict).toBe('thieu_can_cu');
          expect(gr[topic]?.claims).toEqual([]);
        }
      }
    },
    30_000,
  );

  it('targeted single-condition counterfactual flips & exact blockers stay 1-to-1 between Web and Server across all 7 rule groups', () => {
    const base = computeSyntheticBundle({ year: 1990, month: 5, day: 5, hour: 0, gender: 'male' });

    // 1. Mệnh II.4.2.5 Thái Dương Hãm + Tuần/Triệt phản sáng flip + Thiên Hình blocker
    {
      const bDim = cloneBlankedBundle(base);
      bDim.activeSheet.menhBranch = 11; // Hợi
      bDim.activeSheet.thanBranch = 11;
      setPalaceAtBranch(bDim, 11, 'Mệnh', {
        isMenh: true,
        isThan: true,
        majorStars: [{ name: 'Thái Dương', brightness: 'H', sihuaTransform: null }],
      });
      const srvDim = assertPacketDraftVerified(bDim, 'ban-than');
      const webDim = selfFocusReadings(bDim);
      expect(srvDim.pkt.matchedRules.some((r) => r.section === 'II.4.2.5' && r.direction === 'friction')).toBe(true);
      expect(webDim.some((n) => n.section === '4.2.5' && !n.meaning.includes('cơ chế phản sáng'))).toBe(true);

      // Flip: add Tuần Trung -> phản sáng (direction becomes undetermined)
      const bPhanSang = structuredClone(bDim);
      bPhanSang.activeSheet.palacesByBranch[11]!.tuanTrung = true;
      const srvPs = assertPacketDraftVerified(bPhanSang, 'ban-than');
      const webPs = selfFocusReadings(bPhanSang);
      expect(
        srvPs.pkt.matchedRules.some(
          (r) => r.section === 'II.4.2.5' && r.direction === 'undetermined' && r.meaningVi.includes('cơ chế phản sáng'),
        ),
      ).toBe(true);
      expect(webPs.some((n) => n.section === '4.2.5' && n.meaning.includes('cơ chế phản sáng'))).toBe(true);

      // Flip: add Thiên Hình -> strictly blocked on BOTH Web & Server
      const bBlocked = structuredClone(bDim);
      bBlocked.activeSheet.palacesByBranch[11]!.minorStars = [{ name: 'Thiên Hình', sihuaTransform: null }];
      const srvBlk = assertPacketDraftVerified(bBlocked, 'ban-than');
      expect(srvBlk.pkt.matchedRules.some((r) => r.section === 'II.4.2.5')).toBe(false);
      expect(selfFocusReadings(bBlocked).some((n) => n.section === '4.2.5')).toBe(false);
    }

    // 2. Phúc Đức II.6.1.22 Hóa Lộc + II.6.1.7 Thiên Phủ blocked by Tuần Trung
    {
      const bOk = cloneBlankedBundle(base);
      setPalaceAtBranch(bOk, 5, 'Phúc Đức', {
        majorStars: [{ name: 'Thiên Phủ', brightness: 'D', sihuaTransform: null }],
        minorStars: [{ name: 'Hóa Lộc', sihuaTransform: 'Hóa Lộc' }],
      });
      const srvOk = assertPacketDraftVerified(bOk, 'ban-than');
      expect(srvOk.pkt.matchedRules.some((r) => r.section === 'II.6.1.7')).toBe(true);
      expect(srvOk.pkt.matchedRules.some((r) => r.section === 'II.6.1.22')).toBe(true);
      expect(selfFocusReadings(bOk).some((n) => n.section === '6.1.7')).toBe(true);
      expect(selfFocusReadings(bOk).some((n) => n.section === '6.1.22')).toBe(true);

      const bTuan = structuredClone(bOk);
      bTuan.activeSheet.palacesByBranch[5]!.tuanTrung = true;
      const srvTuan = assertPacketDraftVerified(bTuan, 'ban-than');
      expect(srvTuan.pkt.matchedRules.some((r) => r.section === 'II.6.1.7')).toBe(false);
      expect(srvTuan.pkt.matchedRules.some((r) => r.section === 'II.6.1.22')).toBe(false);
      expect(selfFocusReadings(bTuan).some((n) => n.section === '6.1.7')).toBe(false);
      expect(selfFocusReadings(bTuan).some((n) => n.section === '6.1.22')).toBe(false);
    }

    // 3. Tài Bạch II.12.5 Nhật–Nguyệt Sửu/Mùi + II.12.39 Lộc–Mã blocked by Song Hao, and Điền Trạch II.7.31 strictly absent
    {
      const bWealth = cloneBlankedBundle(base);
      setPalaceAtBranch(bWealth, 1, 'Tài Bạch', {
        majorStars: [
          { name: 'Thái Dương', brightness: 'H', sihuaTransform: null },
          { name: 'Thái Âm', brightness: 'D', sihuaTransform: null },
        ],
      });
      setPalaceAtBranch(bWealth, 5, 'Điền Trạch', {
        majorStars: [{ name: 'Thiên Lương', brightness: 'H', sihuaTransform: null }],
        minorStars: [
          { name: 'Đẩu Quân', sihuaTransform: null }, // II.7.31 MUST STAY BLOCKED
          { name: 'Thiên Mã', sihuaTransform: null }, // II.7.26 (Tứ Sinh Tỵ)
          { name: 'Cô Thần', sihuaTransform: null }, // II.7.29
        ],
      });
      const srvW = assertPacketDraftVerified(bWealth, 'tai-dien');
      const webW = wealthSourceReadings(bWealth);
      expect(srvW.pkt.matchedRules.some((r) => r.section === 'II.12.5' && r.direction === 'steady')).toBe(true);
      expect(webW.some((n) => n.section === '12.5')).toBe(true);
      expect(srvW.pkt.matchedRules.some((r) => r.section === 'II.7.26')).toBe(true);
      expect(srvW.pkt.matchedRules.some((r) => r.section === 'II.7.29')).toBe(true);
      expect(webW.some((n) => n.section === '7.26')).toBe(true);
      expect(webW.some((n) => n.section === '7.29')).toBe(true);
      // II.7.31 MUST NEVER FIRE on either Web or Server
      expect(srvW.pkt.matchedRules.some((r) => r.section === 'II.7.31')).toBe(false);
      expect(webW.some((n) => n.section === '7.31')).toBe(false);

      // Flip A: add Hóa Kỵ to Tài Bạch Sửu/Mùi -> triggers special II.12.5 reversal (NOT blocked, NOT II.12.23!)
      const bKy = structuredClone(bWealth);
      bKy.activeSheet.palacesByBranch[1]!.minorStars.push({ name: 'Hóa Kỵ', sihuaTransform: 'Hóa Kỵ' });
      const srvKy = assertPacketDraftVerified(bKy, 'tai-dien');
      expect(
        srvKy.pkt.matchedRules.some((r) => r.section === 'II.12.5' && r.ruleId.endsWith('-flip')),
      ).toBe(true);
      expect(srvKy.pkt.matchedRules.some((r) => r.section === 'II.12.23')).toBe(false);
      expect(
        wealthSourceReadings(bKy).some((n) => n.section === '12.5' && n.reading.includes('Ngoại lệ đảo chiều')),
      ).toBe(true);

      // Flip B: add Kình Dương to Tài Bạch -> strictly blocks II.12.5 on BOTH Web & Server
      const bKinh = structuredClone(bWealth);
      bKinh.activeSheet.palacesByBranch[1]!.minorStars.push({ name: 'Kình Dương', sihuaTransform: null });
      const srvKinh = assertPacketDraftVerified(bKinh, 'tai-dien');
      expect(srvKinh.pkt.matchedRules.some((r) => r.section === 'II.12.5')).toBe(false);
      expect(wealthSourceReadings(bKinh).some((n) => n.section === '12.5')).toBe(false);

      // II.12.39 Lộc–Mã at Dần blocked when Tiểu Hao added
      const bLm = cloneBlankedBundle(base);
      setPalaceAtBranch(bLm, 2, 'Tài Bạch', {
        majorStars: [{ name: 'Thiên Phủ', brightness: 'M', sihuaTransform: null }],
        minorStars: [
          { name: 'Lộc Tồn', sihuaTransform: null },
          { name: 'Thiên Mã', sihuaTransform: null },
        ],
      });
      expect(assertPacketDraftVerified(bLm, 'tai-dien').pkt.matchedRules.some((r) => r.section === 'II.12.39')).toBe(true);
      expect(wealthSourceReadings(bLm).some((n) => n.section === '12.39')).toBe(true);
      bLm.activeSheet.palacesByBranch[2]!.minorStars.push({ name: 'Tiểu Hao', sihuaTransform: null });
      expect(assertPacketDraftVerified(bLm, 'tai-dien').pkt.matchedRules.some((r) => r.section === 'II.12.39')).toBe(false);
      expect(wealthSourceReadings(bLm).some((n) => n.section === '12.39')).toBe(false);
    }

    // 4. Quan Lộc II.8.5 Nhật–Nguyệt Sửu/Mùi Tuần/Triệt flip + II.8.32 Kình Dương–Lực Sĩ
    {
      const bQ = cloneBlankedBundle(base);
      setPalaceAtBranch(bQ, 1, 'Quan Lộc', {
        majorStars: [
          { name: 'Thái Dương', brightness: 'H', sihuaTransform: null },
          { name: 'Thái Âm', brightness: 'D', sihuaTransform: null },
        ],
        minorStars: [
          { name: 'Kình Dương', sihuaTransform: null },
          { name: 'Lực Sĩ', sihuaTransform: null },
        ],
      });
      // With Kình Dương present, II.8.32 fires while II.8.5 (requires clear of Kình) does NOT
      const srvQ1 = assertPacketDraftVerified(bQ, 'nghe-nghiep');
      const webQ1 = careerRelationshipSourceReadings(bQ).filter((n) => n.palace === 'Quan Lộc');
      expect(srvQ1.pkt.matchedRules.some((r) => r.section === 'II.8.32' && r.direction === 'friction')).toBe(true);
      expect(webQ1.some((n) => n.section === '8.32')).toBe(true);
      expect(srvQ1.pkt.matchedRules.some((r) => r.section === 'II.8.5')).toBe(false);
      expect(webQ1.some((n) => n.section === '8.5')).toBe(false);

      // Remove Kình Dương & Lực Sĩ -> II.8.5 without Tuần/Triệt fires as friction
      const bQ2 = structuredClone(bQ);
      bQ2.activeSheet.palacesByBranch[1]!.minorStars = [];
      const srvQ2 = assertPacketDraftVerified(bQ2, 'nghe-nghiep');
      expect(srvQ2.pkt.matchedRules.some((r) => r.section === 'II.8.5' && r.direction === 'friction')).toBe(true);
      expect(careerRelationshipSourceReadings(bQ2).some((n) => n.palace === 'Quan Lộc' && n.section === '8.5')).toBe(true);

      // Add Tuần Trung -> II.8.5 flips from friction to undetermined!
      const bQ3 = structuredClone(bQ2);
      bQ3.activeSheet.palacesByBranch[1]!.tuanTrung = true;
      const srvQ3 = assertPacketDraftVerified(bQ3, 'nghe-nghiep');
      expect(srvQ3.pkt.matchedRules.some((r) => r.section === 'II.8.5' && r.direction === 'undetermined')).toBe(true);
      expect(
        careerRelationshipSourceReadings(bQ3).some(
          (n) => n.palace === 'Quan Lộc' && n.section === '8.5' && n.condition.includes('Tuần/Triệt'),
        ),
      ).toBe(true);
    }

    // 5. Phu Thê II.14.36 Cự Môn + Hỏa Tinh + Linh Tinh tam phương illuminating facts + II.14.48 Hóa Lộc–Thiên Mã–Thanh Long (Tứ Sinh)
    {
      const bPt = cloneBlankedBundle(base);
      setPalaceAtBranch(bPt, 2, 'Phu Thê', {
        majorStars: [{ name: 'Cự Môn', brightness: 'M', sihuaTransform: null }],
        minorStars: [
          { name: 'Thiên Mã', sihuaTransform: null },
          { name: 'Thanh Long', sihuaTransform: null },
          { name: 'Hóa Lộc', sihuaTransform: 'Hóa Lộc' },
        ],
      });
      setPalaceAtBranch(bPt, 6, 'Quan Lộc', {
        minorStars: [{ name: 'Hỏa Tinh', sihuaTransform: null }],
      });
      setPalaceAtBranch(bPt, 10, 'Tài Bạch', {
        minorStars: [{ name: 'Linh Tinh', sihuaTransform: null }],
      });
      const srvPt = assertPacketDraftVerified(bPt, 'phu-the');
      const webPt = careerRelationshipSourceReadings(bPt).filter((n) => n.palace === 'Phu Thê');
      expect(srvPt.pkt.matchedRules.some((r) => r.section === 'II.14.36')).toBe(true);
      expect(srvPt.pkt.matchedRules.some((r) => r.section === 'II.14.48' && r.direction === 'steady')).toBe(true);
      expect(webPt.some((n) => n.section === '14.36')).toBe(true);
      expect(webPt.some((n) => n.section === '14.48')).toBe(true);

      // Remove Hỏa Tinh from tam hợp -> II.14.36 drops on BOTH Web & Server while II.14.48 stays!
      bPt.activeSheet.palacesByBranch[6]!.minorStars = [];
      const srvPt2 = assertPacketDraftVerified(bPt, 'phu-the');
      expect(srvPt2.pkt.matchedRules.some((r) => r.section === 'II.14.36')).toBe(false);
      expect(srvPt2.pkt.matchedRules.some((r) => r.section === 'II.14.48')).toBe(true);
      expect(careerRelationshipSourceReadings(bPt).some((n) => n.palace === 'Phu Thê' && n.section === '14.36')).toBe(false);
    }

    // 6. Theo năm Part III: III.3.2.1 Tử Vi+Khôi/Việt, III.3.2.7 Thiên Phủ Tam Không blocker,
    //    III.3.2.22 Xương/Khúc Mộc Dục blocker, III.3.2.43 Thiên Mã Tuyệt blocker, and clean VCD annual palace
    {
      const bAnn = cloneBlankedBundle(base);
      bAnn.activeSheet.luuNienSummary = {
        ...bAnn.activeSheet.luuNienSummary!,
        targetYear: 2026,
        activeDaiHanPalaceBranch: 6, // Ngọ
        tieuHanPalaceBranch: 2, // Dần
        luuNienPalaceBranch: 6,
      };
      // Đại hạn Ngọ: Tử Vi (M) + Thiên Khôi (Tuất = 10) + Thiên Việt (Tý = 0, đối cung) in tam phương tứ chính
      setPalaceAtBranch(bAnn, 6, 'Quan Lộc', {
        majorStars: [{ name: 'Tử Vi', brightness: 'M', sihuaTransform: null }],
      });
      setPalaceAtBranch(bAnn, 10, 'Tài Bạch', {
        minorStars: [{ name: 'Thiên Khôi', sihuaTransform: null }],
      });
      setPalaceAtBranch(bAnn, 0, 'Phu Thê', {
        minorStars: [{ name: 'Thiên Việt', sihuaTransform: null }],
      });
      // Tiểu hạn Dần: Thiên Phủ (M) + Thiên Mã + Văn Xương (wait: Xương Đắc is Thìn/Tuất/Sửu/Mùi/Tỵ/Hợi -> test on Tỵ=5 later)
      setPalaceAtBranch(bAnn, 2, 'Điền Trạch', {
        majorStars: [{ name: 'Thiên Phủ', brightness: 'M', sihuaTransform: null }],
        minorStars: [{ name: 'Thiên Mã', sihuaTransform: null }],
        tamKhongTypes: [],
        trangSinhLabel: 'Tràng Sinh',
      });

      const srvA1 = assertPacketDraftVerified(bAnn, 'theo-nam');
      const webA1 = annualFocusReadings(bAnn);
      expect(srvA1.pkt.matchedRules.some((r) => r.section === 'III.3.2.1' && r.term === 'Tử Vi – Khôi Việt')).toBe(true);
      expect(srvA1.pkt.matchedRules.some((r) => r.section === 'III.3.2.7')).toBe(true);
      expect(srvA1.pkt.matchedRules.some((r) => r.section === 'III.3.2.43')).toBe(true);
      expect(webA1.some((n) => n.section === 'III.3.2.1' && n.term === 'Tử Vi – Khôi Việt')).toBe(true);
      expect(webA1.some((n) => n.section === 'III.3.2.7')).toBe(true);
      expect(webA1.some((n) => n.section === 'III.3.2.43')).toBe(true);

      // Flip: add Tam Không to Dần -> blocks III.3.2.7; set trangSinhLabel = 'Tuyệt' -> blocks III.3.2.43
      const bAnnBlk = structuredClone(bAnn);
      bAnnBlk.activeSheet.palacesByBranch[2]!.tamKhongTypes = ['Địa Không'];
      bAnnBlk.activeSheet.palacesByBranch[2]!.trangSinhLabel = 'Tuyệt';
      const srvA2 = assertPacketDraftVerified(bAnnBlk, 'theo-nam');
      const webA2 = annualFocusReadings(bAnnBlk);
      expect(srvA2.pkt.matchedRules.some((r) => r.section === 'III.3.2.7')).toBe(false);
      expect(srvA2.pkt.matchedRules.some((r) => r.section === 'III.3.2.43')).toBe(false);
      expect(webA2.some((n) => n.section === 'III.3.2.7')).toBe(false);
      expect(webA2.some((n) => n.section === 'III.3.2.43')).toBe(false);

      // Clean VCD annual palace at Tỵ (5): borrowed Vũ Khúc (M) MUST NOT trigger III.3.2.4,
      // while direct Văn Xương + Lộc Tồn DO trigger III.3.2.22 & III.3.2.20; Mộc Dục blocks III.3.2.22!
      const bVcd = cloneBlankedBundle(base);
      bVcd.activeSheet.luuNienSummary = {
        ...bVcd.activeSheet.luuNienSummary!,
        targetYear: 2026,
        activeDaiHanPalaceBranch: 5, // Tỵ
        tieuHanPalaceBranch: 5,
        luuNienPalaceBranch: 5,
      };
      setPalaceAtBranch(bVcd, 5, 'Phúc Đức', {
        voChinhDieu: true,
        majorStars: [],
        borrowedMajorStars: [{ name: 'Vũ Khúc', brightness: 'M', sihuaTransform: null }],
        minorStars: [
          { name: 'Văn Xương', sihuaTransform: null },
          { name: 'Lộc Tồn', sihuaTransform: null },
        ],
        trangSinhLabel: 'Đế Vượng',
      });
      const srvVcd = assertPacketDraftVerified(bVcd, 'theo-nam');
      const webVcd = annualFocusReadings(bVcd);
      expect(srvVcd.pkt.matchedRules.some((r) => r.section === 'III.3.2.4')).toBe(false);
      expect(webVcd.some((n) => n.section === 'III.3.2.4')).toBe(false);
      expect(srvVcd.pkt.matchedRules.some((r) => r.section === 'III.3.2.20')).toBe(true);
      expect(srvVcd.pkt.matchedRules.some((r) => r.section === 'III.3.2.22')).toBe(true);
      expect(webVcd.some((n) => n.section === 'III.3.2.20')).toBe(true);
      expect(webVcd.some((n) => n.section === 'III.3.2.22')).toBe(true);

      // Flip trangSinhLabel -> 'Mộc Dục': blocks III.3.2.22 while keeping III.3.2.20!
      bVcd.activeSheet.palacesByBranch[5]!.trangSinhLabel = 'Mộc Dục';
      const srvMocDuc = assertPacketDraftVerified(bVcd, 'theo-nam');
      expect(srvMocDuc.pkt.matchedRules.some((r) => r.section === 'III.3.2.22')).toBe(false);
      expect(srvMocDuc.pkt.matchedRules.some((r) => r.section === 'III.3.2.20')).toBe(true);
      expect(annualFocusReadings(bVcd).some((n) => n.section === 'III.3.2.22')).toBe(false);
    }

    // 7. Slice 5C: III.4 Sao lưu động (III.4.1 shorthand L., III.4.3 steady<->drain flip + Tuần block, III.4.4 Tứ Sinh + L15974 Tuần/Triệt block)
    {
      const bLuu = cloneBlankedBundle(base);
      bLuu.activeSheet.luuNienSummary = {
        ...bLuu.activeSheet.luuNienSummary!,
        targetYear: 2026,
        yearCanChiVi: 'Bính Ngọ',
        activeDaiHanPalaceBranch: 6,
        tieuHanPalaceBranch: 4,
        luuNienPalaceBranch: 6,
      };
      setPalaceAtBranch(bLuu, 6, 'Quan Lộc', { luuDongTinh: ['L. Thái Tuế'] }); // shorthand normalization
      setPalaceAtBranch(bLuu, 4, 'Tài Bạch', {
        minorStars: [{ name: 'Lộc Tồn', sihuaTransform: null }],
        luuDongTinh: ['Lưu Lộc Tồn'],
      });
      setPalaceAtBranch(bLuu, 2, 'Thiên Di', {
        minorStars: [{ name: 'Thiên Mã', sihuaTransform: null }],
        luuDongTinh: ['Lưu Thiên Mã'],
      });

      const srvL1 = assertPacketDraftVerified(bLuu, 'theo-nam');
      const webL1 = annualFocusReadings(bLuu);
      expect(srvL1.pkt.matchedRules.some((r) => r.section === 'III.4.1' && r.palace === 'Quan Lộc')).toBe(true);
      expect(srvL1.pkt.matchedRules.some((r) => r.section === 'III.4.3' && r.term === 'Lưu Lộc Tồn – Lộc/Mã')).toBe(true);
      expect(srvL1.pkt.matchedRules.some((r) => r.section === 'III.4.4' && r.term === 'Lưu Thiên Mã – Mã/Lộc')).toBe(true);
      expect(webL1.some((n) => n.section === 'III.4.1' && n.palace === 'Quan Lộc')).toBe(true);
      expect(webL1.some((n) => n.section === 'III.4.3' && n.term === 'Lưu Lộc Tồn – Lộc/Mã')).toBe(true);
      expect(webL1.some((n) => n.section === 'III.4.4' && n.term === 'Lưu Thiên Mã – Mã/Lộc')).toBe(true);

      // Flip: add Địa Không to III.4.3 -> flips to drain branch (mutually exclusive!); add Tuần Trung to III.4.4 -> L15974 hard block!
      const bLuu2 = structuredClone(bLuu);
      bLuu2.activeSheet.palacesByBranch[4]!.minorStars.push({ name: 'Địa Không', sihuaTransform: null });
      bLuu2.activeSheet.palacesByBranch[2]!.tuanTrung = true;
      const srvL2 = assertPacketDraftVerified(bLuu2, 'theo-nam');
      const webL2 = annualFocusReadings(bLuu2);
      expect(srvL2.pkt.matchedRules.some((r) => r.section === 'III.4.3' && r.term === 'Lưu Lộc Tồn – Không Kiếp/Song Hao')).toBe(true);
      expect(srvL2.pkt.matchedRules.some((r) => r.section === 'III.4.3' && r.term === 'Lưu Lộc Tồn – Lộc/Mã')).toBe(false);
      expect(srvL2.pkt.matchedRules.some((r) => r.section === 'III.4.4')).toBe(false);
      expect(webL2.some((n) => n.section === 'III.4.3' && n.term === 'Lưu Lộc Tồn – Không Kiếp/Song Hao')).toBe(true);
      expect(webL2.some((n) => n.section === 'III.4.4')).toBe(false);

      // Remove natal Thiên Mã & Tuần from Dần -> III.4.4 falls back cleanly to general 'Lưu Thiên Mã' focus branch!
      const bLuu3 = structuredClone(bLuu);
      bLuu3.activeSheet.palacesByBranch[2]!.minorStars = [];
      const srvL3 = assertPacketDraftVerified(bLuu3, 'theo-nam');
      expect(srvL3.pkt.matchedRules.some((r) => r.section === 'III.4.4' && r.term === 'Lưu Thiên Mã')).toBe(true);
      expect(annualFocusReadings(bLuu3).some((n) => n.section === 'III.4.4' && n.term === 'Lưu Thiên Mã')).toBe(true);
    }

    // 8. Slice 5C: II.19.1.5 Nhật Nguyệt Chiếu Bích (strict VCD non-promotion) + II.19.2.26 Minh Lộc Ám Lộc (nhị hợp XOR)
    {
      const bPc = cloneBlankedBundle(base);
      bPc.activeSheet.menhBranch = 1; // Sửu (nhị hợp = (13 - 1) % 12 = 0 -> Tý)
      bPc.activeSheet.thanBranch = 1;
      setPalaceAtBranch(bPc, 1, 'Mệnh', {
        isMenh: true,
        isThan: true,
        voChinhDieu: true,
        majorStars: [],
        borrowedMajorStars: [
          { name: 'Thái Dương', brightness: 'H', sihuaTransform: null },
          { name: 'Thái Âm', brightness: 'D', sihuaTransform: null },
        ],
        minorStars: [{ name: 'Hóa Lộc', sihuaTransform: 'Hóa Lộc' }],
      });
      setPalaceAtBranch(bPc, 7, 'Thiên Di', {
        majorStars: [
          { name: 'Thái Dương', brightness: 'H', sihuaTransform: null },
          { name: 'Thái Âm', brightness: 'D', sihuaTransform: null },
        ],
      });
      setPalaceAtBranch(bPc, 0, 'Phụ Mẫu', {
        minorStars: [{ name: 'Lộc Tồn', sihuaTransform: null }],
      });

      const srvPc = assertPacketDraftVerified(bPc, 'ban-than');
      const webPc = selfFocusReadings(bPc);
      expect(srvPc.pkt.matchedRules.some((r) => r.section === 'II.19.1.5')).toBe(true);
      expect(srvPc.pkt.matchedRules.some((r) => r.section === 'II.19.2.26')).toBe(true);
      expect(webPc.some((n) => n.section === '19.1.5')).toBe(true);
      expect(webPc.some((n) => n.section === '19.2.26')).toBe(true);

      // Flip A: add co-resident Lộc Tồn to Mệnh -> II.19.2.26 MUST turn OFF (strictly XOR vs Song Lộc!)
      const bSongLoc = structuredClone(bPc);
      bSongLoc.activeSheet.palacesByBranch[1]!.minorStars.push({ name: 'Lộc Tồn', sihuaTransform: null });
      expect(assertPacketDraftVerified(bSongLoc, 'ban-than').pkt.matchedRules.some((r) => r.section === 'II.19.2.26')).toBe(false);
      expect(selfFocusReadings(bSongLoc).some((n) => n.section === '19.2.26')).toBe(false);

      // Flip B: add Tuần Trung to nhị hợp palace (Tý) -> blocks II.19.2.26 while keeping II.19.1.5!
      const bNhTuan = structuredClone(bPc);
      bNhTuan.activeSheet.palacesByBranch[0]!.tuanTrung = true;
      expect(assertPacketDraftVerified(bNhTuan, 'ban-than').pkt.matchedRules.some((r) => r.section === 'II.19.2.26')).toBe(false);
      expect(assertPacketDraftVerified(bNhTuan, 'ban-than').pkt.matchedRules.some((r) => r.section === 'II.19.1.5')).toBe(true);
      expect(selfFocusReadings(bNhTuan).some((n) => n.section === '19.2.26')).toBe(false);

      // Flip C: add Tuần Trung to Mệnh -> blocks BOTH II.19.1.5 & II.19.2.26!
      const bMenhTuan = structuredClone(bPc);
      bMenhTuan.activeSheet.palacesByBranch[1]!.tuanTrung = true;
      expect(assertPacketDraftVerified(bMenhTuan, 'ban-than').pkt.matchedRules.some((r) => r.section === 'II.19.1.5')).toBe(false);
      expect(selfFocusReadings(bMenhTuan).some((n) => n.section === '19.1.5')).toBe(false);
    }
  });

  it('adversarial retriever & verifier guards block III.3.2.16–18, II.11.*, II.7.31, and borrowed-star promotion with clean deterministic_fallback', async () => {
    // 1. Retriever strictly excludes forbidden sources (incl. III.4.2 & blocked II.19 patterns)
    const forbiddenExcerpts = retrieveVerifiedSupportingExcerptsSync({
      topic: 'theo-nam',
      hourKnown: true,
      sourceIds: ['TB-III.3.2.16', 'TB-III.3.2.17', 'TB-III.3.2.18', 'TB-III.4.2', 'TB-II.11.2.1', 'TB-II.7.31'],
      maxExcerpts: 12,
    });
    expect(forbiddenExcerpts).toEqual([]);

    const forbiddenTaiDien = retrieveVerifiedSupportingExcerptsSync({
      topic: 'tai-dien',
      hourKnown: true,
      sourceIds: ['TB-II.7.31', 'TB-II.11.1', 'TB-III.3.2.16', 'TB-II.19.1.1', 'TB-II.19.1.6'],
      maxExcerpts: 12,
    });
    expect(forbiddenTaiDien).toEqual([]);

    const forbiddenBanThan = retrieveVerifiedSupportingExcerptsSync({
      topic: 'ban-than',
      hourKnown: true,
      sourceIds: ['TB-II.19.2.12', 'TB-II.19.2.14', 'TB-II.19.2.15', 'TB-II.19.2.18', 'TB-II.19.4.1', 'TB-II.19.5'],
      maxExcerpts: 12,
    });
    expect(forbiddenBanThan).toEqual([]);

    // 2. Adversarial LLM attempting to promote a borrowed star on a VCD annual palace or cite III.3.2.16 -> deterministic_fallback
    const base = computeSyntheticBundle({ year: 1990, month: 5, day: 5, hour: 0, gender: 'male' });
    const bVcd = cloneBlankedBundle(base);
    bVcd.activeSheet.luuNienSummary = {
      ...bVcd.activeSheet.luuNienSummary!,
      targetYear: 2026,
      activeDaiHanPalaceBranch: 5,
      tieuHanPalaceBranch: 5,
      luuNienPalaceBranch: 5,
    };
    setPalaceAtBranch(bVcd, 5, 'Phúc Đức', {
      voChinhDieu: true,
      majorStars: [],
      borrowedMajorStars: [{ name: 'Vũ Khúc', brightness: 'M', sihuaTransform: null }],
      minorStars: [{ name: 'Lộc Tồn', sihuaTransform: null }],
    });

    const badBorrowedClient: ReadingModelClient = {
      adapterName: 'adversarial-vcd-borrow-mock',
      async generateJson(req) {
        const pkt = req.payload.packet;
        const firstRule = pkt.matchedRules[0]!;
        const badDraft: ReadingDraft = {
          topic: 'theo-nam',
          verdict: pkt.crossCheck?.verdict ?? 'thieu_can_cu',
          claims: [
            {
              claimId: 'bad-claim-1',
              system: 'tuvi-nam-phai',
              summaryVi: 'Vũ Khúc tọa thủ trực tiếp tại Phúc Đức Tỵ cùng Lộc Tồn.',
              explanationVi: 'Vũ Khúc đơn thủ tạo tài lộc mạnh trong năm.',
              flipConditionVi: firstRule.flipConditionVi,
              citedRuleIds: [firstRule.ruleId],
              citedFactIds: [...firstRule.factIds],
              citedSourceIds: [firstRule.sourceId],
            },
          ],
          crossCheckSummaryVi: pkt.crossCheck
            ? `${pkt.crossCheck.baziSummaryVi} ${pkt.crossCheck.comparisonSummaryVi}`
            : '',
          practicalImplicationVi: pkt.crossCheck?.practicalShiftVi ?? '',
          supportingExcerptIds: [],
        };
        return { ok: true, parsedJson: badDraft, modelId: 'adversarial-borrow' };
      },
    };

    const res = await synthesizeGroundedTopicReading(bVcd, 'theo-nam', { modelClient: badBorrowedClient });
    expect(res.mode).toBe('deterministic_fallback');
    expect(res.fallbackReason).toBe('verification_failed');
    expect(res.verified).toBe(true);
    expect((res.verificationViolations ?? []).some((v) => v.includes('borrowed_star_promoted_direct:Vũ Khúc'))).toBe(true);

    // 3. Adversarial LLM citing III.3.2.17 -> rejected & falls back cleanly
    const badMissingSourceClient: ReadingModelClient = {
      adapterName: 'adversarial-missing-source-mock',
      async generateJson(req) {
        const pkt = req.payload.packet;
        const firstRule = pkt.matchedRules[0]!;
        const badDraft: ReadingDraft = {
          topic: 'theo-nam',
          verdict: pkt.crossCheck?.verdict ?? 'thieu_can_cu',
          claims: [
            {
              claimId: 'bad-claim-2',
              system: 'tuvi-nam-phai',
              summaryVi: firstRule.placementVi,
              explanationVi: 'Theo mục III.3.2.17 Lộc Tồn gặp đại vận.',
              flipConditionVi: firstRule.flipConditionVi,
              citedRuleIds: [firstRule.ruleId],
              citedFactIds: [...firstRule.factIds],
              citedSourceIds: ['TB-III.3.2.17'],
            },
          ],
          crossCheckSummaryVi: pkt.crossCheck
            ? `${pkt.crossCheck.baziSummaryVi} ${pkt.crossCheck.comparisonSummaryVi}`
            : '',
          practicalImplicationVi: pkt.crossCheck?.practicalShiftVi ?? '',
          supportingExcerptIds: [],
        };
        return { ok: true, parsedJson: badDraft, modelId: 'adversarial-missing-src' };
      },
    };

    const res2 = await synthesizeGroundedTopicReading(bVcd, 'theo-nam', { modelClient: badMissingSourceClient });
    expect(res2.mode).toBe('deterministic_fallback');
    expect(res2.fallbackReason).toBe('verification_failed');
    expect(res2.verified).toBe(true);
    expect((res2.verificationViolations ?? []).some((v) => v.includes('missing_classical_source_forbidden'))).toBe(true);

    // 4. Adversarial LLM promoting borrowed Thái Dương on II.19.1.5 (Nhật Nguyệt Chiếu Bích, Mệnh VCD Sửu) -> deterministic_fallback
    const bChieuBich = cloneBlankedBundle(base);
    bChieuBich.activeSheet.menhBranch = 1;
    bChieuBich.activeSheet.thanBranch = 1;
    setPalaceAtBranch(bChieuBich, 1, 'Mệnh', {
      isMenh: true,
      isThan: true,
      voChinhDieu: true,
      majorStars: [],
      borrowedMajorStars: [
        { name: 'Thái Dương', brightness: 'H', sihuaTransform: null },
        { name: 'Thái Âm', brightness: 'D', sihuaTransform: null },
      ],
    });
    setPalaceAtBranch(bChieuBich, 7, 'Thiên Di', {
      majorStars: [
        { name: 'Thái Dương', brightness: 'H', sihuaTransform: null },
        { name: 'Thái Âm', brightness: 'D', sihuaTransform: null },
      ],
    });
    const badChieuBichClient: ReadingModelClient = {
      adapterName: 'adversarial-19-1-5-borrow-mock',
      async generateJson(req) {
        const pkt = req.payload.packet;
        const rule1915 = pkt.matchedRules.find((r) => r.section === 'II.19.1.5')!;
        const badDraft: ReadingDraft = {
          topic: 'ban-than',
          verdict: pkt.crossCheck?.verdict ?? 'thieu_can_cu',
          claims: [
            {
              claimId: 'bad-19-1-5',
              system: 'tuvi-nam-phai',
              summaryVi: 'Thái Dương tọa thủ trực tiếp tại Mệnh Sửu theo cách Nhật Nguyệt Chiếu Bích.',
              explanationVi: rule1915.meaningVi,
              flipConditionVi: rule1915.flipConditionVi,
              citedRuleIds: [rule1915.ruleId],
              citedFactIds: [...rule1915.factIds],
              citedSourceIds: [rule1915.sourceId],
            },
          ],
          crossCheckSummaryVi: pkt.crossCheck
            ? `${pkt.crossCheck.baziSummaryVi} ${pkt.crossCheck.comparisonSummaryVi}`
            : '',
          practicalImplicationVi: pkt.crossCheck?.practicalShiftVi ?? '',
          supportingExcerptIds: [],
        };
        return { ok: true, parsedJson: badDraft, modelId: 'adversarial-19-1-5' };
      },
    };
    const res3 = await synthesizeGroundedTopicReading(bChieuBich, 'ban-than', { modelClient: badChieuBichClient });
    expect(res3.mode).toBe('deterministic_fallback');
    expect(res3.fallbackReason).toBe('verification_failed');
    expect(res3.verified).toBe(true);
    expect((res3.verificationViolations ?? []).some((v) => v.includes('borrowed_star_promoted_direct:Thái Dương'))).toBe(true);
  });

  it('Wave 1 CodeRabbit regressions: [10][11][14][15][16][17][25][27][28][29][30][36][37][45][U7] parity & evidence integrity', () => {
    const base = computeSyntheticBundle({ year: 1990, month: 5, day: 5, hour: 0, gender: 'male' });

    // 1. [14] describePalacePlacement excludes resolved transform hosts across all 4 Tứ Hóa while keeping separate majors
    const hostPalace = structuredClone(base.activeSheet.palacesByBranch[0]!);
    hostPalace.palaceName = 'Mệnh';
    hostPalace.branchVi = 'Tý';
    hostPalace.voChinhDieu = false;
    hostPalace.majorStars = [
      { name: 'Thiên Cơ', brightness: 'Miếu', sihuaTransform: 'Hóa Quyền' },
      { name: 'Thái Âm', brightness: 'Vượng', sihuaTransform: 'Hóa Lộc' },
      { name: 'Thiên Lương', brightness: 'Miếu', sihuaTransform: null },
    ];
    hostPalace.minorStars = [{ name: 'Văn Khúc', brightness: 'Đắc', sihuaTransform: 'Hóa Khoa' }];
    const placement14 = describePalacePlacement(hostPalace, ['Hóa Quyền', 'Hóa Lộc', 'Hóa Khoa']);
    expect(placement14).toContain('Hóa Quyền (gắn với Thiên Cơ, Miếu)');
    expect(placement14).toContain('Hóa Lộc (gắn với Thái Âm, Vượng)');
    expect(placement14).toContain('Hóa Khoa (gắn với Văn Khúc, Đắc)');
    expect(placement14).toContain('đồng cung với Thiên Lương (Miếu)');
    const coSegment = placement14.split('đồng cung với')[1] ?? '';
    expect(coSegment).not.toContain('Thiên Cơ');
    expect(coSegment).not.toContain('Thái Âm');

    // 2. [45] & [16] III.3.2.43 Thiên Mã blocked by Tuần, Triệt, Địa Không, Địa Kiếp (Web + Server) AND thaiTueLabel='Thái Tuế' (Web)
    const setAnnualBranches = (b: WebFullBundle, daiHan: number, tieuHan: number) => {
      b.activeSheet.luuNienSummary = {
        ...b.activeSheet.luuNienSummary!,
        targetYear: 2026,
        activeDaiHanPalaceBranch: daiHan,
        tieuHanPalaceBranch: tieuHan,
        luuNienPalaceBranch: tieuHan,
      };
    };
    const makeAnnualBase = () => {
      const b = cloneBlankedBundle(base);
      setAnnualBranches(b, 2, 2); // Dần (Tứ Sinh)
      setPalaceAtBranch(b, 2, 'Quan Lộc', {
        majorStars: [],
        minorStars: [{ name: 'Thiên Mã', brightness: null, sihuaTransform: null }],
        thaiTueLabel: 'Thiếu Dương',
        trangSinhLabel: 'Tràng Sinh',
      });
      return b;
    };
    const cleanMa = makeAnnualBase();
    expect(annualFocusReadings(cleanMa).some((n) => n.section === 'III.3.2.43')).toBe(true);
    expect(buildReadingEvidencePacket(cleanMa, 'theo-nam').matchedRules.some((r) => r.section === 'III.3.2.43')).toBe(true);

    for (const blocker of ['tuan', 'triet', 'khong', 'kiep', 'thaiTueLabel'] as const) {
      const b = makeAnnualBase();
      const p = b.activeSheet.palacesByBranch[2]!;
      if (blocker === 'tuan') p.tuanTrung = true;
      if (blocker === 'triet') p.trietLo = true;
      if (blocker === 'khong') p.minorStars.push({ name: 'Địa Không', brightness: null, sihuaTransform: null });
      if (blocker === 'kiep') p.minorStars.push({ name: 'Địa Kiếp', brightness: null, sihuaTransform: null });
      if (blocker === 'thaiTueLabel') p.thaiTueLabel = 'Thái Tuế';
      expect(
        annualFocusReadings(b).some((n) => n.section === 'III.3.2.43'),
        `web III.3.2.43 must be blocked by ${blocker}`,
      ).toBe(false);
      expect(
        buildReadingEvidencePacket(b, 'theo-nam').matchedRules.some((r) => r.section === 'III.3.2.43'),
        `server III.3.2.43 must be blocked by ${blocker}`,
      ).toBe(false);
    }

    // 3. [10][15][28][29] Lưu Lộc Tồn (III.4.3) & Lưu Thiên Mã (III.4.4): Hỏa/Linh block, III.4.4 fallback on blocker, companion star facts cited
    for (const fireSat of ['Hỏa Tinh', 'Linh Tinh'] as const) {
      const bLuu = cloneBlankedBundle(base);
      setAnnualBranches(bLuu, 0, 6); // keep Lưu palace outside Đại/Tiểu hạn to test [29] companion fact injection
      setPalaceAtBranch(bLuu, 2, 'Tài Bạch', {
        luuDongTinh: ['L. Lộc Tồn', 'L. Thiên Mã'],
        minorStars: [
          { name: 'Thiên Mã', brightness: null, sihuaTransform: null },
          { name: 'Lộc Tồn', brightness: null, sihuaTransform: null },
          { name: fireSat, brightness: null, sihuaTransform: null },
        ],
      });
      const webNotes = annualFocusReadings(bLuu);
      const srvPkt = assertPacketDraftVerified(bLuu, 'theo-nam').pkt;
      // III.4.3 boost blocked by Hỏa/Linh on BOTH Web & Server
      expect(webNotes.some((n) => n.section === 'III.4.3' && n.term.includes('Lộc/Mã')), `web III.4.3 blocked by ${fireSat}`).toBe(false);
      expect(srvPkt.matchedRules.some((r) => r.section === 'III.4.3' && r.term.includes('Lộc/Mã')), `srv III.4.3 blocked by ${fireSat}`).toBe(false);
      // [15] III.4.4 stronger Mã/Lộc blocked by Hỏa/Linh -> cleanly falls back to general Lưu Thiên Mã on BOTH Web & Server!
      const webMa = webNotes.filter((n) => n.section === 'III.4.4');
      const srvMa = srvPkt.matchedRules.filter((r) => r.section === 'III.4.4');
      expect(webMa.map((n) => n.term)).toEqual(['Lưu Thiên Mã']);
      expect(srvMa.map((r) => r.term)).toEqual(['Lưu Thiên Mã']);
    }

    // [29] Companion facts emitted & cited for III.4.3 (drain + boost) and III.4.4 (Mã/Lộc) when outside Đại/Tiểu hạn
    const bCompDrain = cloneBlankedBundle(base);
    setAnnualBranches(bCompDrain, 0, 6);
    setPalaceAtBranch(bCompDrain, 2, 'Tài Bạch', {
      luuDongTinh: ['L. Lộc Tồn'],
      minorStars: [{ name: 'Đại Hao', brightness: null, sihuaTransform: null }],
    });
    const { pkt: pktDrain } = assertPacketDraftVerified(bCompDrain, 'theo-nam');
    const ruleDrain = pktDrain.matchedRules.find((r) => r.section === 'III.4.3')!;
    expect(ruleDrain.factIds).toContain('tuvi:minor:tai-bach:dai-hao');
    expect(pktDrain.facts.some((f) => f.factId === 'tuvi:minor:tai-bach:dai-hao')).toBe(true);

    const bCompBoost = cloneBlankedBundle(base);
    setAnnualBranches(bCompBoost, 0, 6);
    setPalaceAtBranch(bCompBoost, 2, 'Tài Bạch', {
      luuDongTinh: ['L. Lộc Tồn', 'L. Thiên Mã'],
      minorStars: [
        { name: 'Thiên Mã', brightness: null, sihuaTransform: null },
        { name: 'Lộc Tồn', brightness: null, sihuaTransform: null },
      ],
    });
    const { pkt: pktBoost } = assertPacketDraftVerified(bCompBoost, 'theo-nam');
    const ruleLocBoost = pktBoost.matchedRules.find((r) => r.section === 'III.4.3')!;
    expect(ruleLocBoost.factIds).toContain('tuvi:minor:tai-bach:loc-ton');
    expect(ruleLocBoost.factIds).toContain('tuvi:minor:tai-bach:thien-ma');
    const ruleMaCombo = pktBoost.matchedRules.find((r) => r.section === 'III.4.4')!;
    expect(ruleMaCombo.term).toBe('Lưu Thiên Mã – Mã/Lộc');
    expect(ruleMaCombo.factIds).toContain('tuvi:minor:tai-bach:thien-ma');
    expect(ruleMaCombo.factIds).toContain('tuvi:minor:tai-bach:loc-ton');
    expect(ruleMaCombo.factIds).toContain('tuvi:luu:tai-bach:luu-loc-ton');

    // 4. [11][25][27][36] Mệnh TT exceptions exclude Tuần/Triệt from default blockers, cite mark facts, and dedupe shared Mệnh–Thân anchor
    const bMenhSunDim = cloneBlankedBundle(base);
    bMenhSunDim.activeSheet.menhBranch = 11; // Hợi
    bMenhSunDim.activeSheet.thanBranch = 11; // Mệnh–Thân đồng cung -> [36]
    setPalaceAtBranch(bMenhSunDim, 11, 'Mệnh', {
      isMenh: true,
      isThan: true,
      tuanTrung: true,
      majorStars: [{ name: 'Thái Dương', brightness: 'Hãm', sihuaTransform: null }],
    });
    const webSunDim = selfFocusReadings(bMenhSunDim).find((n) => n.section === '4.2.5')!;
    expect(webSunDim.flipConditionVi).not.toMatch(/nếu cung gặp[^.;]*(?:Tuần|Triệt)/i);
    const { pkt: pktSunDim } = assertPacketDraftVerified(bMenhSunDim, 'ban-than');
    const srvSunDim = pktSunDim.matchedRules.find((r) => r.section === 'II.4.2.5')!;
    expect(srvSunDim.flipConditionVi).not.toMatch(/nếu cung gặp[^.;]*(?:Tuần|Triệt)/i);
    expect(srvSunDim.factIds).toContain('tuvi:mark:menh:tuan-trung');
    // [36] Shared Mệnh–Thân listed ONCE in practicalShiftVi (derived from tuviAnchorVi)
    expect(pktSunDim.crossCheck!.practicalShiftVi.match(/cung Mệnh tại chi Hợi/g)?.length).toBe(1);

    // Unmarked Thái Dương Hãm does NOT cite mark fact IDs
    const bMenhSunUnmarked = cloneBlankedBundle(base);
    bMenhSunUnmarked.activeSheet.menhBranch = 11;
    bMenhSunUnmarked.activeSheet.thanBranch = 1;
    setPalaceAtBranch(bMenhSunUnmarked, 11, 'Mệnh', {
      isMenh: true,
      majorStars: [{ name: 'Thái Dương', brightness: 'Hãm', sihuaTransform: null }],
    });
    const srvSunUnmarked = assertPacketDraftVerified(bMenhSunUnmarked, 'ban-than').pkt.matchedRules.find(
      (r) => r.section === 'II.4.2.5',
    )!;
    expect(srvSunUnmarked.factIds.some((id) => id.startsWith('tuvi:mark:'))).toBe(false);

    // Cự Môn Tý/Ngọ + Triệt excludes Tuần/Triệt from default blockers & cites triet-lo
    const bMenhCuMon = cloneBlankedBundle(base);
    bMenhCuMon.activeSheet.menhBranch = 0; // Tý
    bMenhCuMon.activeSheet.thanBranch = 2;
    setPalaceAtBranch(bMenhCuMon, 0, 'Mệnh', {
      isMenh: true,
      trietLo: true,
      majorStars: [{ name: 'Cự Môn', brightness: 'Vượng', sihuaTransform: null }],
    });
    expect(selfFocusReadings(bMenhCuMon).find((n) => n.section === '4.2.10')!.flipConditionVi).not.toMatch(/nếu cung gặp[^.;]*(?:Tuần|Triệt)/i);
    const srvCuMon = assertPacketDraftVerified(bMenhCuMon, 'ban-than').pkt.matchedRules.find(
      (r) => r.section === 'II.4.2.10',
    )!;
    expect(srvCuMon.flipConditionVi).not.toMatch(/nếu cung gặp[^.;]*(?:Tuần|Triệt)/i);
    expect(srvCuMon.factIds).toContain('tuvi:mark:menh:triet-lo');

    // [25] Mark fact IDs on II.12.5 Nhật–Nguyệt+TT, II.12.5 Thái Dương Hãm+TT, II.8.5 Nhật–Nguyệt+TT, II.19.3.1, II.19.3.8
    const bMarks = cloneBlankedBundle(base);
    bMarks.activeSheet.menhBranch = 2; // Dần
    bMarks.activeSheet.thanBranch = 4;
    setPalaceAtBranch(bMarks, 2, 'Mệnh', {
      isMenh: true,
      tuanTrung: true,
      majorStars: [{ name: 'Liêm Trinh', brightness: 'Vượng', sihuaTransform: null }],
      minorStars: [{ name: 'Thiên Mã', brightness: null, sihuaTransform: null }],
    });
    setPalaceAtBranch(bMarks, 1, 'Tài Bạch', {
      trietLo: true,
      majorStars: [
        { name: 'Thái Dương', brightness: 'Đắc', sihuaTransform: null },
        { name: 'Thái Âm', brightness: 'Đắc', sihuaTransform: null },
      ],
    });
    setPalaceAtBranch(bMarks, 7, 'Quan Lộc', {
      tuanTrung: true,
      majorStars: [
        { name: 'Thái Dương', brightness: 'Đắc', sihuaTransform: null },
        { name: 'Thái Âm', brightness: 'Đắc', sihuaTransform: null },
      ],
    });
    const pktMenhMarks = assertPacketDraftVerified(bMarks, 'ban-than').pkt;
    expect(pktMenhMarks.matchedRules.find((r) => r.section === 'II.19.3.1')!.factIds).toContain('tuvi:mark:menh:tuan-trung');
    expect(pktMenhMarks.matchedRules.find((r) => r.section === 'II.19.3.8')!.factIds).toContain('tuvi:mark:menh:tuan-trung');
    const pktTbMark = assertPacketDraftVerified(bMarks, 'tai-dien').pkt;
    expect(pktTbMark.matchedRules.find((r) => r.section === 'II.12.5')!.factIds).toContain('tuvi:mark:tai-bach:triet-lo');
    const pktQlMark = assertPacketDraftVerified(bMarks, 'nghe-nghiep').pkt;
    expect(pktQlMark.matchedRules.find((r) => r.section === 'II.8.5')!.factIds).toContain('tuvi:mark:quan-loc:tuan-trung');

    // 5. [17] II.12.5 Dần–Ngọ Thái Dương with null brightness must NOT emit "Thái Dương sáng" (Web + Server)
    const bNullBr = cloneBlankedBundle(base);
    setPalaceAtBranch(bNullBr, 6, 'Tài Bạch', {
      majorStars: [{ name: 'Thái Dương', brightness: null, sihuaTransform: null }],
    });
    expect(wealthSourceReadings(bNullBr).some((n) => n.section === '12.5')).toBe(false);
    expect(buildReadingEvidencePacket(bNullBr, 'tai-dien').matchedRules.some((r) => r.section === 'II.12.5')).toBe(false);

    // 6. [30] Linked Mệnh rules (II.19.2.23 & II.19.2.19) cite local stars/transformation hosts in factIds
    const bLinked23 = cloneBlankedBundle(base);
    bLinked23.activeSheet.menhBranch = 0;
    bLinked23.activeSheet.thanBranch = 2;
    setPalaceAtBranch(bLinked23, 0, 'Mệnh', {
      isMenh: true,
      majorStars: [{ name: 'Liêm Trinh', brightness: 'Bình', sihuaTransform: 'Hóa Lộc' }],
    });
    setPalaceAtBranch(bLinked23, 4, 'Quan Lộc', {
      majorStars: [{ name: 'Phá Quân', brightness: 'Đắc', sihuaTransform: 'Hóa Quyền' }],
    });
    setPalaceAtBranch(bLinked23, 8, 'Tài Bạch', {
      majorStars: [{ name: 'Vũ Khúc', brightness: 'Đắc', sihuaTransform: 'Hóa Khoa' }],
    });
    const r19223 = assertPacketDraftVerified(bLinked23, 'ban-than').pkt.matchedRules.find(
      (r) => r.section === 'II.19.2.23',
    )!;
    expect(r19223.factIds).toContain('tuvi:major:menh:liem-trinh');

    const bLinked19 = cloneBlankedBundle(base);
    bLinked19.activeSheet.menhBranch = 6; // Ngọ
    bLinked19.activeSheet.thanBranch = 2;
    setPalaceAtBranch(bLinked19, 6, 'Mệnh', {
      isMenh: true,
      minorStars: [
        { name: 'Kình Dương', brightness: 'Hãm', sihuaTransform: null },
        { name: 'Thiên Hình', brightness: null, sihuaTransform: null },
      ],
    });
    setPalaceAtBranch(bLinked19, 2, 'Quan Lộc', {
      minorStars: [{ name: 'Thiên Mã', brightness: null, sihuaTransform: null }],
    });
    const r19219 = assertPacketDraftVerified(bLinked19, 'ban-than').pkt.matchedRules.find(
      (r) => r.section === 'II.19.2.19',
    )!;
    expect(r19219.factIds).toContain('tuvi:minor:menh:kinh-duong');
    expect(r19219.factIds).toContain('tuvi:minor:menh:thien-hinh');

    // 7. [37] Phúc Đức II.6.1.43 excludes Hóa Kỵ from flipConditionVi default blockers; [U7] II.6.1.25 cites carrier majorStar even if standalone Hóa Kỵ also present
    const bPd43 = cloneBlankedBundle(base);
    bPd43.activeSheet.menhBranch = 11;
    bPd43.activeSheet.thanBranch = 11;
    setPalaceAtBranch(bPd43, 1, 'Phúc Đức', {
      majorStars: [
        { name: 'Thái Dương', brightness: 'Đắc', sihuaTransform: null },
        { name: 'Thái Âm', brightness: 'Đắc', sihuaTransform: 'Hóa Kỵ' },
      ],
    });
    const r6143 = assertPacketDraftVerified(bPd43, 'ban-than').pkt.matchedRules.find(
      (r) => r.section === 'II.6.1.43',
    )!;
    expect(r6143.flipConditionVi).not.toContain('hoặc Hóa Kỵ');

    const bPd25 = cloneBlankedBundle(base);
    bPd25.activeSheet.menhBranch = 0;
    bPd25.activeSheet.thanBranch = 2;
    setPalaceAtBranch(bPd25, 2, 'Phúc Đức', {
      majorStars: [{ name: 'Thái Âm', brightness: 'Hãm', sihuaTransform: 'Hóa Kỵ' }],
      minorStars: [{ name: 'Hóa Kỵ', brightness: null, sihuaTransform: null }],
    });
    const r6125 = assertPacketDraftVerified(bPd25, 'ban-than').pkt.matchedRules.find(
      (r) => r.section === 'II.6.1.25',
    )!;
    expect(r6125.conditionVi).toContain('gắn với Thái Âm');
    expect(r6125.factIds).toContain('tuvi:major:phuc-duc:thai-am');
  });
});
