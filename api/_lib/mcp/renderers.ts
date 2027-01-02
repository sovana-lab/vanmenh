/**
 * Symmetric Markdown Renderer for all 19 Remote MCP v2 tools.
 * Every tools/call success response emits BOTH concise Markdown (content[0].text)
 * and matching structuredContent conforming to its declared outputSchema.
 */
import { AGENT_AUTHOR, AGENT_WEB_URL, renderAgentMarkdown, type AgentOracleSuccess } from '../agentOracle.js';

function esc(raw: unknown): string {
  return String(raw ?? '')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
}

function formatAspectPreviewCounts(shown: number, returned: number, total: number): string {
  if (returned > shown && returned < total) {
    return `showing ${shown} of ${total} total; ${returned} in structuredContent`;
  }
  return `showing ${shown} of ${total} total`;
}

function summarizeBaziCrossSnippetVi(raw: string, maxChars = 160): string {
  const clean = raw.replace(/\s+/gu, ' ').replace(/\|/gu, '/').trim();
  if (!clean) return '';
  if (clean.length <= maxChars) return clean;
  for (let i = Math.min(clean.length - 1, maxChars - 1); i >= 24; i -= 1) {
    const ch = clean[i]!;
    if ((ch === '.' || ch === '!' || ch === '?') && clean[i - 1] !== '.' && clean[i + 1] !== '.') {
      if (i + 1 === clean.length || /\s/u.test(clean[i + 1]!)) {
        return clean.slice(0, i + 1).trim();
      }
    }
  }
  const head = clean.slice(0, Math.max(1, maxChars - 1));
  const sep = Math.max(head.lastIndexOf('; '), head.lastIndexOf(', '));
  const cut =
    sep >= Math.floor(maxChars * 0.45)
      ? head.slice(0, sep)
      : (() => {
          const sp = head.lastIndexOf(' ');
          return sp > Math.floor(maxChars * 0.45) ? head.slice(0, sp) : head;
        })();
  const stripped = cut.replace(/[.…,;:\s—–-]+$/gu, '').trim();
  return stripped ? `${stripped}.` : '';
}

const FOOTER = `\n---\n> Powered by [Vận Mệnh](${AGENT_WEB_URL}) · ${AGENT_AUTHOR}`;
const NO_BRIGHTNESS_TOAN_THU_STARS = new Set(['Địa Không', 'Địa Kiếp', 'Lộc Tồn']);

export function renderMcpToolMarkdown(toolName: string, p: Record<string, unknown>): string {
  switch (toolName) {
    case 'cast_ziwei_bazi_chart': {
      const mode = String(p.mode ?? 'full_chart');
      const subj = (p.subject ?? {}) as Record<string, unknown>;
      const zw = (p.ziwei ?? {}) as Record<string, unknown>;
      const bz = (p.bazi ?? {}) as Record<string, unknown>;
      const ver = (p.verification ?? {}) as Record<string, unknown>;
      const pillars = Array.isArray(bz.pillars)
        ? (bz.pillars as Array<{ role: string; stemBranch: string }>)
            .map((x) => `${x.role}: **${x.stemBranch}**`)
            .join(' · ')
        : '';

      if (mode === 'date_only') {
        const strengthDisplay =
          typeof bz.strength === 'string' && bz.strength.trim()
            ? bz.strength
            : String(bz.noteVi ?? 'Chưa xác định (thiếu giờ sinh)');
        return [
          `# Vận Mệnh 3-Pillar Date-Only Chart — ${esc(subj.name)}`,
          '',
          `- **Solar:** ${String(subj.solarDate)} · **Lunar:** ${String(subj.lunarDate)} · **Time Mode:** ${String(subj.timeMode)}`,
          `- **Hour Status:** Unknown (3-pillar safe mode — 12 Zi Wei palaces NOT fabricated)`,
          `- **BaZi 3 Pillars:** ${pillars} · **Day Master:** ${String(bz.dayMaster)} (${String(bz.dayMasterElement)}, ${strengthDisplay})`,
          `- **Next Step:** Call \`rectify_birth_hour\` to verify birth hour interactively.`,
          `- **Verification SHA-256:** \`${String(ver.chartSha256)}\``,
          FOOTER,
        ].join('\n');
      }

      const palaces = Array.isArray(zw.palaces)
        ? (
            zw.palaces as Array<{
              palace: string;
              branch: string;
              majorStars: string[];
              sihua?: string[];
            }>
          )
            .map(
              (r) =>
                `| ${r.palace} (${r.branch}) | ${r.majorStars.join(', ') || 'Vô Chính Diệu'} | ${(r.sihua ?? []).join(', ') || '—'} |`,
            )
            .join('\n')
        : '';

      return [
        `# Vận Mệnh Chart — ${esc(subj.name)}`,
        '',
        `- **Solar:** ${String(subj.solarDate)} · **Lunar:** ${String(subj.lunarDate)} · **Shichen:** ${String(subj.shichen)} · **Time Mode:** ${String(subj.timeMode)}`,
        `- **School:** ${String(zw.schoolLabel)} · **Cục:** ${String(zw.cuc)} · **Bản Mệnh:** ${String(zw.banMenhNapAm)}`,
        `- **BaZi Four Pillars:** ${pillars} · **Day Master:** ${String(bz.dayMaster)} (${String(bz.dayMasterElement)}, ${String(bz.strength)})`,
        '',
        '## 12 Palaces Overview',
        '| Palace | Major Stars | Tứ Hóa |',
        '| --- | --- | --- |',
        palaces,
        '',
        `- **Drill-Down Hint:** Call \`inspect_ziwei_detail\` for minor stars, 10 Đại Hạn, Phi Tinh, or BaZi Đại Vận; call \`get_grounded_reading\` for full un-truncated readings.`,
        `- **Verification SHA-256:** \`${String(ver.chartSha256)}\``,
        FOOTER,
      ].join('\n');
    }

    case 'inspect_ziwei_detail': {
      const included = Array.isArray(p.included) ? (p.included as string[]) : [];
      const ver = (p.verification ?? {}) as Record<string, unknown>;
      const isBacPhai = String(p.silo ?? '') === 'bac-phai-phi-tinh';
      const isToanThu = String(p.silo ?? '') === 'toan-thu';
      const lines: string[] = [
        `# Vận Mệnh Detail Inspection (${String(p.silo)} · ${String(p.timeMode)})`,
        '',
        `- **Included Slices:** ${included.join(', ')} (full lossless data in \`structuredContent\`)`,
      ];

      if (Array.isArray(p.palaces) && p.palaces.length > 0) {
        lines.push(
          '',
          '## Requested Palaces',
          '| Palace | Can Chi | Major Stars | Minor Stars |',
          '| --- | --- | --- | --- |',
        );
        for (const pal of p.palaces as Array<{
          palaceName: string;
          branchVi: string;
          stemVi: string;
          majorStars?: Array<{ name: string; brightness?: string | null } | string>;
          minorStars?: unknown[];
        }>) {
          const majors =
            (pal.majorStars ?? [])
              .map((s) => {
                if (typeof s === 'string') {
                  return isBacPhai ? s.replace(/\([^)]*\)/g, '').trim() : s;
                }
                const suppressBrightness =
                  isBacPhai || (isToanThu && NO_BRIGHTNESS_TOAN_THU_STARS.has(s.name));
                const brightness =
                  !suppressBrightness && typeof s.brightness === 'string' ? s.brightness.trim() : '';
                return brightness ? `${s.name}(${brightness})` : s.name;
              })
              .join(', ') || 'Vô Chính Diệu';
          const minorCount = Array.isArray(pal.minorStars) ? pal.minorStars.length : 0;
          lines.push(`| **${pal.palaceName}** | ${pal.stemVi} ${pal.branchVi} | ${majors} | ${minorCount} stars |`);
        }
      }

      if (Array.isArray(p.minorStarsByPalace)) {
        const rows = p.minorStarsByPalace as Array<{
          palaceName: string;
          branchVi: string;
          minorStars?: unknown[];
        }>;
        const total = rows.reduce((acc, x) => acc + (Array.isArray(x.minorStars) ? x.minorStars.length : 0), 0);
        const counts = rows
          .map((r) => `${r.palaceName}: ${Array.isArray(r.minorStars) ? r.minorStars.length : 0}`)
          .join(' · ');
        lines.push('', `## Minor Stars (${total} total across ${rows.length} palaces)`, `- ${counts}`);
      }

      if (Array.isArray(p.daiHan) && p.daiHan.length > 0) {
        lines.push(
          '',
          '## 10 Đại Hạn (Decade Cycles)',
          '| # | Palace | Ages | Years |',
          '| --- | --- | --- | --- |',
        );
        for (const dh of p.daiHan as Array<{
          index: number;
          palaceName: string;
          branchVi: string;
          startAge: number;
          endAge: number;
          startYear: number;
          endYear: number;
          isCurrent?: boolean;
        }>) {
          lines.push(
            `| ${dh.index}${dh.isCurrent ? '*' : ''} | ${dh.palaceName} (${dh.branchVi})${dh.isCurrent ? ' — Đương Hạn' : ''} | ${dh.startAge}–${dh.endAge} | ${dh.startYear}–${dh.endYear} |`,
          );
        }
      }

      if (p.phiTinh && typeof p.phiTinh === 'object') {
        const pt = p.phiTinh as {
          banMenhSihua?: Array<{ transform: string; starName: string; palaceName?: string }>;
          luuNienSihua?: Array<{ transform: string; starName: string; palaceName?: string; branchVi?: string }>;
          laiNhanCung?: {
            palaceName?: string;
            primaryPalaceName?: string;
            branchVi?: string;
            primaryBranchVi?: string;
            theDung?: {
              thePalaceName?: string;
              thePalaceGroup?: string;
              theRoleVi?: string;
              noiCungFlightCount?: number;
              ngoaiCungFlightCount?: number;
              summaryVi?: string;
            };
          } | null;
        };
        const parts: string[] = [];
        const lnPalace = pt.laiNhanCung?.palaceName ?? pt.laiNhanCung?.primaryPalaceName;
        const lnBranch = pt.laiNhanCung?.branchVi ?? pt.laiNhanCung?.primaryBranchVi ?? '';
        if (lnPalace) {
          parts.push(`**Lai Nhân Cung:** ${lnPalace} (${lnBranch})`);
        }
        const td = pt.laiNhanCung?.theDung;
        if (td) {
          parts.push(
            `**Thể–Dụng (${td.thePalaceName ?? lnPalace ?? ''}${td.thePalaceGroup ? ` · ${td.thePalaceGroup}` : ''}):** Nội ${td.noiCungFlightCount ?? 0} · Ngoại ${td.ngoaiCungFlightCount ?? 0}${td.theRoleVi ? ` — ${td.theRoleVi}` : ''}`,
          );
        }
        if (Array.isArray(pt.banMenhSihua) && pt.banMenhSihua.length > 0) {
          parts.push(`**Bản Mệnh Tứ Hóa:** ${pt.banMenhSihua.map((x) => `${x.transform}: ${x.starName}`).join(' · ')}`);
        }
        if (Array.isArray(pt.luuNienSihua) && pt.luuNienSihua.length > 0) {
          parts.push(
            `**Lưu Niên Tứ Hóa:** ${pt.luuNienSihua.map((x) => `${x.transform}: ${x.starName}${x.palaceName ? ` (${x.palaceName})` : ''}`).join(' · ')}`,
          );
        }
        lines.push('', '## Bắc Phái Phi Tinh', `- ${parts.join(' | ') || 'Full flying transforms in `structuredContent.phiTinh`'}`);
      }

      if (p.baziCycles && typeof p.baziCycles === 'object') {
        const bc = p.baziCycles as {
          dayMaster?: string;
          daiVan?: Array<{ labelVi: string; startAge: number; endAge: number; startYear: number }>;
        };
        lines.push('', `## Bát Tự Đại Vận (${String(bc.dayMaster ?? '')})`);
        if (Array.isArray(bc.daiVan) && bc.daiVan.length > 0) {
          lines.push(
            bc.daiVan
              .map((dv) => `${dv.labelVi} (${dv.startAge}–${dv.endAge}, ${dv.startYear})`)
              .join(' → '),
          );
        }
      }

      if (p.schoolComparison && typeof p.schoolComparison === 'object') {
        const cmp = p.schoolComparison as {
          empiricalForks?: { hasSihuaFork?: boolean; brightnessDiffCount?: number };
        };
        lines.push(
          '',
          `## 3-School Comparison`,
          `- **Tứ Hóa Fork:** ${cmp.empiricalForks?.hasSihuaFork ? 'Yes' : 'No'} · **Brightness Diffs:** ${String(cmp.empiricalForks?.brightnessDiffCount ?? 0)}`,
        );
      }

      lines.push('', `- **Verification SHA-256:** \`${String(ver.chartSha256)}\``, FOOTER);
      return lines.join('\n');
    }

    case 'get_grounded_reading': {
      const topics = (p.topics ?? {}) as Record<
        string,
        {
          topicLabelVi?: string;
          verdict?: string;
          allowedSourceIds?: string[];
          provenance?: { ruleCount?: number; ruleIds?: string[] };
          claims?: Array<{ system: string; summaryVi: string; explanationVi?: string; citedSourceIds?: string[] }>;
          crossCheck?: {
            verdictLabelVi?: string;
            baziTopicVerdictVi?: string;
            baziSummaryVi?: string;
            comparisonSummaryVi?: string;
          } | null;
          abstentionVi?: string;
        }
      >;
      const uris = Array.isArray(p.resourceUris) ? (p.resourceUris as string[]) : [];
      const ver = (p.verification ?? {}) as Record<string, unknown>;
      const topicEntries = Object.entries(topics);
      const lines: string[] = [
        `# Vận Mệnh Grounded Classical Reading (${String(p.silo)})`,
        '',
        `- **Hour Known:** ${p.hourKnown ? 'Yes' : 'No (Abstention Enforced)'} · **Topics:** ${topicEntries.length} · Full un-truncated Vietnamese prose & excerpts in \`structuredContent.topics\``,
      ];
      if (typeof p.siloBoundaryNoteVi === 'string' && p.siloBoundaryNoteVi) {
        lines.push(`- **Silo Scope:** ${p.siloBoundaryNoteVi}`);
      }
      if (!p.hourKnown && typeof p.heroSummaryVi === 'string' && p.heroSummaryVi.trim()) {
        lines.push(`- **Summary:** ${p.heroSummaryVi.trim()}`);
      }
      if (typeof p.baziOverviewVi === 'string' && p.baziOverviewVi.trim()) {
        lines.push(`- **Bát Tự Overview:** ${p.baziOverviewVi.trim()}`);
      }
      if (typeof p.baziDieuHauNoteVi === 'string' && p.baziDieuHauNoteVi.trim()) {
        lines.push(`- **Bát Tự Điều Hậu:** ${p.baziDieuHauNoteVi.trim()}`);
      }
      if (Array.isArray(p.dateOnlyNotesVi)) {
        const dateNotes = (p.dateOnlyNotesVi as unknown[])
          .filter((n): n is string => typeof n === 'string')
          .map((n) => n.trim())
          .filter(Boolean);
        if (dateNotes.length > 0) {
          lines.push('', '## Date-Only 3-Pillar Notes');
          for (const note of dateNotes) {
            lines.push(`- ${note}`);
          }
        }
      }
      lines.push(
        '',
        '| Topic | Verdict | Bát Tự Cross-Check | Claims | Sources |',
        '| --- | --- | --- | --- | --- |',
      );

      for (const [slug, data] of topicEntries) {
        const claims = Array.isArray(data.claims) ? data.claims : [];
        const crossLabel = data.crossCheck?.verdictLabelVi ?? '—';
        const baziVerdict = data.crossCheck?.baziTopicVerdictVi?.trim();
        const baziSnippet =
          !baziVerdict && data.crossCheck?.baziSummaryVi
            ? summarizeBaziCrossSnippetVi(data.crossCheck.baziSummaryVi, 160)
            : '';
        const crossDetail = baziVerdict
          ? baziVerdict.replace(/\s+/gu, ' ').replace(/\|/gu, '/')
          : baziSnippet;
        const crossCol = crossDetail
          ? `${crossLabel} — ${crossDetail}`
          : crossLabel;
        const sourceSet = new Set<string>(Array.isArray(data.allowedSourceIds) ? data.allowedSourceIds : []);
        for (const rid of data.provenance?.ruleIds ?? []) sourceSet.add(rid);
        for (const c of claims) {
          for (const sid of c.citedSourceIds ?? []) sourceSet.add(sid);
        }
        const isAbstained = Boolean(data.abstentionVi && claims.length === 0);
        if (isAbstained && p.hourKnown === false) {
          sourceSet.delete('TT-TU-HOA');
          sourceSet.delete('BP-PHI-LNC');
        }
        const sources = sourceSet.size > 0 ? Array.from(sourceSet).join(', ') : '—';
        const claimCol = isAbstained ? '0 (abstained)' : String(claims.length);
        lines.push(
          `| ${data.topicLabelVi ?? slug} (\`${slug}\`) | \`${data.verdict ?? 'thieu_can_cu'}\` | ${crossCol} | ${claimCol} | ${sources} |`,
        );
      }

      if (uris.length > 0) {
        const shown = uris.slice(0, 6);
        const extra =
          uris.length > shown.length
            ? ` *(+${uris.length - shown.length} more in \`structuredContent.resourceUris\`)*`
            : '';
        lines.push('', `- **MCP Resources (${uris.length}):** ${shown.map((u) => `\`${u}\``).join(' · ')}${extra}`);
      }
      lines.push(`- **Verification SHA-256:** \`${String(ver.readingSha256)}\``, FOOTER);
      return lines.join('\n');
    }

    case 'rectify_birth_hour': {
      const posteriors = Array.isArray(p.posteriors)
        ? (p.posteriors as Array<{ branchVi: string; timeRangeLabel: string; probPct: number }>)
        : [];
      const top3 = [...posteriors].sort((a, b) => b.probPct - a.probPct).slice(0, 3);
      const q = p.nextQuestion as {
        id: string;
        promptVi: string;
        options: Array<{ id: string; labelVi: string }>;
      } | null;
      const ver = (p.verification ?? {}) as Record<string, unknown>;
      const lines: string[] = [
        `# Vận Mệnh Birth-Hour Rectification — Status: ${String(p.status)}`,
        '',
        `- **Asked:** ${String(p.askedCount)} · **Top Probability:** ${String(p.topProbabilityPct)}% · **Entropy:** ${String(p.entropyBits)} bits`,
        `- **Top Candidates:** ${top3.map((c) => `${c.branchVi} (${c.timeRangeLabel}): ${c.probPct}%`).join(' | ')}`,
      ];
      const h2h = p.headToHeadChallenge as {
        id: string;
        promptVi: string;
        optionA?: { label?: string; strengthsVi?: string[]; shadowWeaknessesVi?: string[]; lifeContextVi?: string };
        optionB?: { label?: string; strengthsVi?: string[]; shadowWeaknessesVi?: string[]; lifeContextVi?: string };
      } | null;
      if (h2h) {
        lines.push('', `## Head-to-Head Challenge (\`${h2h.id}\`)`, h2h.promptVi);
        if (h2h.optionA) {
          lines.push(
            `- **Option A:** ${(h2h.optionA.strengthsVi ?? []).join('; ')} | Thử thách: ${(h2h.optionA.shadowWeaknessesVi ?? []).join('; ')}${h2h.optionA.lifeContextVi ? ` | Bối cảnh: ${h2h.optionA.lifeContextVi}` : ''}`,
          );
        }
        if (h2h.optionB) {
          lines.push(
            `- **Option B:** ${(h2h.optionB.strengthsVi ?? []).join('; ')} | Thử thách: ${(h2h.optionB.shadowWeaknessesVi ?? []).join('; ')}${h2h.optionB.lifeContextVi ? ` | Bối cảnh: ${h2h.optionB.lifeContextVi}` : ''}`,
          );
        }
        lines.push('- Or answer `headToHeadChoice: "UNSURE"` if neither clearly fits.');
      }
      if (q) {
        lines.push('', `## Next Question (\`${q.id}\`)`, q.promptVi);
        for (const opt of q.options) {
          lines.push(`- \`${opt.id}\`: ${opt.labelVi}`);
        }
      } else if (p.invariantSummaryVi) {
        lines.push('', String(p.invariantSummaryVi));
      }
      lines.push(
        '',
        `- **Continuation Token (\`rectToken\`):** \`${String(p.rectToken ?? '')}\` (TTL 30m, Zero-PII).`,
        `- **Verification SHA-256:** \`${String(ver.rectificationSha256)}\``,
        FOOTER,
      );
      return lines.join('\n');
    }

    case 'sweep_years': {
      const years = Array.isArray(p.years)
        ? (p.years as Array<{
            year: number;
            nominalAge: number;
            yearCanChiVi: string;
            ziwei: { luuNienPalaceName: string; activeDaiHanPalaceName: string | null };
            bazi: { pillar: string; stemTenGod: string };
          }>)
        : [];
      const ver = (p.verification ?? {}) as Record<string, unknown>;
      const rows = years
        .map(
          (r) =>
            `| ${r.year} (${r.yearCanChiVi}) | ${r.nominalAge} | ${r.ziwei.luuNienPalaceName} | ${r.ziwei.activeDaiHanPalaceName ?? '—'} | ${r.bazi.pillar} (${r.bazi.stemTenGod}) |`,
        )
        .join('\n');
      return [
        `# Vận Mệnh Multi-Year Sweep (${String(p.yearCount)} years · ${String(p.silo)})`,
        '',
        '| Year | Age | Lưu Niên Palace | Active Đại Hạn | BaZi Lưu Niên |',
        '| --- | --- | --- | --- | --- |',
        rows,
        '',
        `- **Verification SHA-256:** \`${String(ver.sweepSha256)}\``,
        FOOTER,
      ].join('\n');
    }

    case 'ask_ziwei_master':
      return renderAgentMarkdown({ ok: true, action: 'ask', payload: p } as AgentOracleSuccess);

    case 'analyze_hop_ban_synastry':
      return renderAgentMarkdown({ ok: true, action: 'synastry', payload: p } as AgentOracleSuccess);

    case 'cast_liuyao_iching':
      return renderAgentMarkdown({ ok: true, action: 'iching', payload: p } as AgentOracleSuccess);

    case 'cast_vedic_chart': {
      const lagna = (p.lagna ?? {}) as Record<string, unknown>;
      const grahas = Array.isArray(p.grahas)
        ? (p.grahas as Array<{
            sanskritName: string;
            rashiName: string;
            house: number;
            nakshatraName: string;
            pada: number;
            isRetrograde: boolean;
          }>)
        : [];
      const dasha = (p.vimshottariDasha ?? {}) as {
        birthNakshatra?: string;
        activeAtTarget?: { mahadashaLord?: string; antardashaLord?: string };
      };
      const rows = grahas
        .map(
          (g) =>
            `| ${g.sanskritName}${g.isRetrograde ? ' (R)' : ''} | ${g.rashiName} | H${g.house} | ${g.nakshatraName} P${g.pada} |`,
        )
        .join('\n');
      return [
        `# Vận Mệnh Vedic / Jyotish Chart (${String(p.ayanamsaMode)})`,
        '',
        `- **Lagna (Ascendant):** ${String(lagna.rashiName ?? '')} (${String(lagna.nakshatraName ?? '')} P${String(lagna.pada ?? '')})`,
        `- **Birth Nakshatra:** ${String(dasha.birthNakshatra ?? '')} · **Active Dasha:** ${String(dasha.activeAtTarget?.mahadashaLord ?? '')} / ${String(dasha.activeAtTarget?.antardashaLord ?? '')}`,
        '',
        '| Graha | Rashi | House | Nakshatra |',
        '| --- | --- | --- | --- |',
        rows,
        '',
        `- **Verification SHA-256:** \`${String(p.sha256 ?? '')}\``,
        FOOTER,
      ].join('\n');
    }

    case 'cast_qimen_chart': {
      const pillars = (p.pillars ?? {}) as {
        year?: { labelVi?: string };
        month?: { labelVi?: string };
        day?: { labelVi?: string };
        hour?: { labelVi?: string };
      };
      const trucPhu = (p.trucPhu ?? {}) as { starVi?: string; originPalace?: number; targetPalace?: number };
      const trucSu = (p.trucSu ?? {}) as { gateVi?: string; originPalace?: number; targetPalace?: number };
      const analysis =
        p.qimenAnalysis && typeof p.qimenAnalysis === 'object'
          ? (p.qimenAnalysis as {
              intentLabelVi?: string;
              centerPalaceConventionVi?: string;
              structuralPatterns?: {
                isNguBatNgoThoi?: boolean;
                nguBatNgoThoi?: { warningVi?: string | null };
                labelsVi?: string[];
                summaryVi?: string;
              };
              bestDirections?: Array<{
                directionVi?: string;
                trigramVi?: string;
                score?: number;
                tierVi?: string;
                gateVi?: string | null;
                starVi?: string | null;
                deityVi?: string | null;
                khacUngNamesVi?: string[];
                cuuDonNamesVi?: string[];
              }>;
              khacUngHighlights?: Array<{
                nameVi?: string;
                pair?: string;
                directionVi?: string;
                polarity?: string;
              }>;
              lucNghiKichHinh?: Array<{
                stemVi?: string;
                directionVi?: string;
                trigramVi?: string;
                warningVi?: string;
              }>;
              directionalAdviceVi?: string;
              nonMedicalDisclaimerVi?: string;
            })
          : null;

      const lines: string[] = [
        '# Vận Mệnh QiMen Dun Jia Chart (Chai Bu)',
        '',
        `- **Method:** ${String(p.method)} (${esc(analysis?.centerPalaceConventionVi ?? 'Ký Khôn 2')}) · **Dun:** ${String(p.dunType)} · **Ju:** ${String(p.juNumber)}${p.juLabelVi ? ` (${esc(p.juLabelVi)})` : ''}`,
        `- **Solar Term:** ${String(p.solarTermVi ?? '')}${p.yuanVi ? ` · **Tam Nguyên:** ${esc(p.yuanVi)}` : ''}`,
      ];
      if (pillars.year?.labelVi || pillars.hour?.labelVi) {
        lines.push(
          `- **Four Pillars:** Năm ${esc(pillars.year?.labelVi ?? '—')} · Tháng ${esc(pillars.month?.labelVi ?? '—')} · Ngày ${esc(pillars.day?.labelVi ?? '—')} · Giờ ${esc(pillars.hour?.labelVi ?? '—')}`,
        );
      }
      if (trucPhu.starVi || trucSu.gateVi) {
        lines.push(
          `- **Trực Phù / Trực Sử:** ${esc(trucPhu.starVi ?? '—')} (P${String(trucPhu.originPalace ?? '?')}→P${String(trucPhu.targetPalace ?? '?')}) · ${esc(trucSu.gateVi ?? '—')} (P${String(trucSu.originPalace ?? '?')}→P${String(trucSu.targetPalace ?? '?')})`,
        );
      }
      if (analysis?.structuralPatterns?.isNguBatNgoThoi && analysis.structuralPatterns.nguBatNgoThoi?.warningVi) {
        lines.push('', `> **⚠️ ${esc(analysis.structuralPatterns.nguBatNgoThoi.warningVi)}**`);
      }
      if (analysis?.structuralPatterns) {
        const sp = analysis.structuralPatterns;
        if (Array.isArray(sp.labelsVi) && sp.labelsVi.length > 0) {
          lines.push(`- **Structural Patterns:** ${sp.labelsVi.map((l) => esc(l)).join(' · ')}`);
        }
        if (sp.summaryVi) {
          lines.push(`- **Pattern Summary:** ${esc(sp.summaryVi)}`);
        }
      }
      if (analysis?.bestDirections && analysis.bestDirections.length > 0) {
        lines.push('', `## Best Directions (${esc(analysis.intentLabelVi ?? 'Tổng quát')})`, '');
        lines.push('| Direction | Palace | Score | Gate | Star | Deity | Formations |');
        lines.push('| --- | --- | ---: | --- | --- | --- | --- |');
        for (const d of analysis.bestDirections.slice(0, 3)) {
          const tags = [...(d.cuuDonNamesVi ?? []), ...(d.khacUngNamesVi ?? [])].slice(0, 2).join(', ') || '—';
          lines.push(
            `| ${esc(d.directionVi)} | ${esc(d.trigramVi)} | ${String(d.score ?? '')} (${esc(d.tierVi)}) | ${esc(d.gateVi ?? '—')} | ${esc(d.starVi ?? '—')} | ${esc(d.deityVi ?? '—')} | ${esc(tags)} |`,
          );
        }
      }
      if (analysis?.khacUngHighlights && analysis.khacUngHighlights.length > 0) {
        const top = analysis.khacUngHighlights
          .slice(0, 5)
          .map((h) => `${esc(h.nameVi)} (${esc(h.pair)}, ${esc(h.directionVi)}, ${esc(h.polarity)})`)
          .join('; ');
        lines.push('', `- **Khắc Ứng Highlights:** ${top}`);
      }
      if (analysis?.lucNghiKichHinh && analysis.lucNghiKichHinh.length > 0) {
        const kh = analysis.lucNghiKichHinh
          .map((k) => `${esc(k.stemVi)} tại ${esc(k.trigramVi)} (${esc(k.directionVi)})`)
          .join('; ');
        lines.push(`- **Lục Nghi Kích Hình:** ${kh}`);
      }
      if (analysis?.directionalAdviceVi) {
        lines.push(`- **Directional Advice:** ${esc(analysis.directionalAdviceVi)}`);
      }
      if (analysis?.nonMedicalDisclaimerVi) {
        lines.push('', `> **ℹ️ ${esc(analysis.nonMedicalDisclaimerVi)}**`);
      }
      lines.push('', `- **Digest SHA-256:** \`${String(p.digest ?? '')}\``, FOOTER);
      return lines.join('\n');
    }

    case 'resolve_vietnam_location': {
      const r = (p.resolved ?? {}) as Record<string, unknown>;
      const post = p.post2025Province as { name?: string; id?: string } | null;
      return [
        `# Vietnam GIS Location — ${esc(r.canonicalName ?? r.query)}`,
        '',
        `- **Coordinates:** ${String(r.lat)}, ${String(r.lon)} · **Matched By:** ${String(r.matchedBy)}`,
        `- **Legacy 63 Province:** ${String(r.province63Name ?? '—')} (${String(r.province63Code ?? '—')})`,
        `- **Post-2025 34 Province:** ${String(post?.name ?? r.post2025Name ?? '—')} (${String(r.post2025Id ?? '—')})`,
        FOOTER,
      ].join('\n');
    }

    case 'convert_vietnam_calendar': {
      const mode = String(p.mode ?? 'solar_to_lunar');
      if (mode === 'lunar_to_solar') {
        const solar = (p.solar ?? {}) as Record<string, unknown>;
        return [
          '# Vietnam Calendar Conversion (Lunar -> Solar)',
          '',
          `- **Solar Date:** ${String(solar.year)}-${String(solar.month).padStart(2, '0')}-${String(solar.day).padStart(2, '0')}`,
          `- **Verification SHA-256:** \`${String(p.sha256 ?? '')}\``,
          FOOTER,
        ].join('\n');
      }
      const temp = (p.temporal ?? {}) as {
        lunarActive?: { lunarDay?: number; lunarMonth?: number; lunarYear?: number; isLeapMonth?: boolean };
        solarTerm?: { termNameVi?: string };
      };
      const lv = temp.lunarActive;
      return [
        '# Vietnam Calendar Conversion (Solar -> Lunar)',
        '',
        `- **Lunar Date:** ${lv ? `${String(lv.lunarDay).padStart(2, '0')}/${String(lv.lunarMonth).padStart(2, '0')}${lv.isLeapMonth ? ' (leap)' : ''}/${lv.lunarYear}` : '—'}`,
        `- **VN/CN Divergent:** ${p.isLunarDivergentVnCn ? 'Yes' : 'No'} · **Solar Term:** ${String(temp.solarTerm?.termNameVi ?? '')}`,
        `- **Verification SHA-256:** \`${String(p.sha256 ?? '')}\``,
        FOOTER,
      ].join('\n');
    }

    case 'find_auspicious_dates': {
      const topDays = Array.isArray(p.topDays)
        ? (p.topDays as Array<{
            date?: string;
            dateIso?: string;
            score?: number;
            tierVi?: string;
            lunarDate?: { labelVi?: string };
            truc12?: { nameVi?: string };
            tu28?: { nameVi?: string };
            hoangDaoHours?: Array<{ branchVi?: string; timeRange?: string; godVi?: string }>;
          }>)
        : [];
      const range = (p.rangeSummary ?? {}) as { startDate?: string; endDate?: string; scannedDays?: number };
      const startDate = range.startDate ?? (typeof p.startDate === 'string' ? p.startDate : undefined);
      const endDate = range.endDate ?? (typeof p.endDate === 'string' ? p.endDate : undefined);
      const scannedDays =
        range.scannedDays ?? (typeof p.totalDaysEvaluated === 'number' ? p.totalDaysEvaluated : undefined);
      const pp =
        p.personalProfile && typeof p.personalProfile === 'object'
          ? (p.personalProfile as {
              basis?: string;
              dayMasterVi?: string;
              dungThanElementVi?: string;
              noteVi?: unknown;
            })
          : null;

      const lines: string[] = ['# Vận Mệnh Trạch Nhật — Auspicious Dates', ''];
      if (startDate || endDate || scannedDays !== undefined) {
        const windowStr = startDate && endDate ? `${startDate} → ${endDate}` : String(startDate ?? endDate ?? '');
        const scannedStr = scannedDays !== undefined ? ` (${scannedDays} days scanned)` : '';
        const actStr = typeof p.activity === 'string' && p.activity ? ` · **Activity:** ${esc(p.activity)}` : '';
        lines.push(`- **Window:** ${windowStr}${scannedStr}${actStr}`);
      }
      if (pp) {
        const ppParts = [
          pp.basis ? String(pp.basis) : '',
          pp.dayMasterVi ? `Day Master ${pp.dayMasterVi}` : '',
          pp.dungThanElementVi ? `Dụng Thần ${pp.dungThanElementVi}` : '',
        ].filter(Boolean);
        if (ppParts.length > 0) lines.push(`- **Personalization:** ${ppParts.join(' · ')}`);
        const noteVi = typeof pp.noteVi === 'string' ? pp.noteVi.trim() : '';
        if (noteVi) {
          lines.push(`- **Personalization Note:** ${esc(noteVi)}`);
        }
      }
      if (lines.length > 2) lines.push('');

      for (let i = 0; i < topDays.length; i++) {
        const d = topDays[i]!;
        const dateLabel = String(d.date ?? d.dateIso ?? '');
        const lunar = d.lunarDate?.labelVi ? ` (${d.lunarDate.labelVi})` : '';
        const meta: string[] = [];
        if (d.truc12?.nameVi) meta.push(`Trực ${d.truc12.nameVi}`);
        if (d.tu28?.nameVi) meta.push(`Sao ${d.tu28.nameVi}`);
        const hours = Array.isArray(d.hoangDaoHours) ? d.hoangDaoHours : [];
        if (hours.length > 0) {
          const hourSummary = hours
            .map((h) => (h.branchVi && h.timeRange ? `${h.branchVi} (${h.timeRange})` : String(h.branchVi ?? h.timeRange ?? '')))
            .filter(Boolean)
            .join(', ');
          meta.push(`Giờ Hoàng Đạo (${hours.length}): ${hourSummary}`);
        }
        const suffix = meta.length > 0 ? ` · ${meta.join(' · ')}` : '';
        lines.push(`${i + 1}. **${dateLabel}**${lunar} — Score ${String(d.score ?? '')} (${String(d.tierVi ?? '')})${suffix}`);
      }

      lines.push('', `- **Verification SHA-256:** \`${String(p.sha256 ?? '')}\``, FOOTER);
      return lines.join('\n');
    }

    case 'cast_western_natal': {
      const bodies = Array.isArray(p.bodies)
        ? (p.bodies as Array<{ id: string; sign: string; degreeInSign: number; house: number }>)
        : [];
      return [
        `# Western Natal Chart (${String(p.zodiac ?? 'tropical')} · ${String(p.engine ?? '')})`,
        '',
        ...bodies
          .slice(0, 10)
          .map((b) => `- **${b.id}:** ${b.sign} ${b.degreeInSign.toFixed(1)}° (H${b.house})`),
        '',
        `- **Verification SHA-256:** \`${String(p.sha256 ?? '')}\``,
        FOOTER,
      ].join('\n');
    }

    case 'compute_transits': {
      const transitBodies = Array.isArray(p.transitBodies)
        ? (p.transitBodies as Array<{ id?: string; sign?: string; degreeInSign?: number; isRetrograde?: boolean }>)
        : [];
      const shownBodies = transitBodies.slice(0, 10);
      const aspects = Array.isArray(p.natalToTransitAspects)
        ? (p.natalToTransitAspects as Array<{ bodyA?: string; aspect?: string; bodyB?: string; orbDeg?: number }>)
        : [];
      const shownAspects = aspects.slice(0, 12);
      const totalAspects =
        typeof p.totalAspectsCount === 'number' &&
        Number.isFinite(p.totalAspectsCount) &&
        p.totalAspectsCount >= aspects.length
          ? p.totalAspectsCount
          : aspects.length;
      const bodyCountLabel =
        shownBodies.length < transitBodies.length
          ? `showing ${shownBodies.length} of ${transitBodies.length}`
          : String(transitBodies.length);
      return [
        `# Western Transits (${String(p.transitUtcIso ?? '')})`,
        '',
        `- **Transit Bodies (${bodyCountLabel}):**`,
        ...shownBodies.map(
          (b) =>
            `  - **${String(b.id ?? '')}:** ${String(b.sign ?? '')} ${typeof b.degreeInSign === 'number' ? b.degreeInSign.toFixed(1) : '?'}°${b.isRetrograde ? ' (R)' : ''}`,
        ),
        `- **Top Natal-to-Transit Aspects (${formatAspectPreviewCounts(shownAspects.length, aspects.length, totalAspects)}):**`,
        ...shownAspects.map(
          (a) =>
            `  - ${String(a.bodyA ?? '')} ${String(a.aspect ?? '')} ${String(a.bodyB ?? '')} (orb ${typeof a.orbDeg === 'number' ? a.orbDeg.toFixed(2) : '?'}°)`,
        ),
        '',
        `- **Verification SHA-256:** \`${String(p.sha256 ?? '')}\``,
        FOOTER,
      ].join('\n');
    }

    case 'compute_synastry': {
      const interAspects = Array.isArray(p.interAspects)
        ? (p.interAspects as Array<{ bodyA?: string; aspect?: string; bodyB?: string; orbDeg?: number }>)
        : [];
      const shownInterAspects = interAspects.slice(0, 12);
      const totalInterAspects =
        typeof p.totalInterAspectsCount === 'number' &&
        Number.isFinite(p.totalInterAspectsCount) &&
        p.totalInterAspectsCount >= interAspects.length
          ? p.totalInterAspectsCount
          : interAspects.length;
      const midpoints = Array.isArray(p.compositeMidpoints)
        ? (p.compositeMidpoints as Array<{ id?: string; sign?: string; degreeInSign?: number }>)
        : [];
      const shownMidpoints = midpoints.slice(0, 10);
      const midpointCountLabel =
        shownMidpoints.length < midpoints.length
          ? `showing ${shownMidpoints.length} of ${midpoints.length} total`
          : `${midpoints.length} total`;
      return [
        '# Western Synastry',
        '',
        `- **Top Inter-Chart Aspects (${formatAspectPreviewCounts(shownInterAspects.length, interAspects.length, totalInterAspects)}):**`,
        ...shownInterAspects.map(
          (a) =>
            `  - A:${String(a.bodyA ?? '')} ${String(a.aspect ?? '')} B:${String(a.bodyB ?? '')} (orb ${typeof a.orbDeg === 'number' ? a.orbDeg.toFixed(2) : '?'}°)`,
        ),
        `- **Composite Midpoints (${midpointCountLabel}):**`,
        ...shownMidpoints.map(
          (m) =>
            `  - **${String(m.id ?? '')}:** ${String(m.sign ?? '')} ${typeof m.degreeInSign === 'number' ? m.degreeInSign.toFixed(1) : '?'}°`,
        ),
        '',
        `- **Verification SHA-256:** \`${String(p.sha256 ?? '')}\``,
        FOOTER,
      ].join('\n');
    }

    case 'compute_profections': {
      const ap = (p.annualProfection ?? {}) as Record<string, unknown>;
      return [
        '# Hellenistic Annual Profection',
        '',
        `- **Age:** ${String(ap.age)} · **Profected House:** ${String(ap.profectedHouse)} · **Sign:** ${String(ap.profectedSign)} · **Lord of the Year:** ${String(ap.lordOfTheYear)}`,
        `- **Verification SHA-256:** \`${String(p.sha256 ?? '')}\``,
        FOOTER,
      ].join('\n');
    }

    case 'verify_or_reconstruct_chart': {
      const status = String(p.status ?? 'NEEDS_CLARIFICATION');
      const structuralOk = Boolean(p.structuralInvariantsOk);
      const mismatchReasons = Array.isArray(p.mismatchReasons)
        ? (p.mismatchReasons as unknown[]).map((r) => String(r))
        : [];
      const discrepancies = Array.isArray(p.ocrDiscrepancies)
        ? (p.ocrDiscrepancies as Array<{
            branchIndex?: number;
            field?: string;
            expected?: string;
            observed?: string;
            severity?: string;
            message?: string;
          }>)
        : [];
      const inferred =
        p.inferred && typeof p.inferred === 'object'
          ? (p.inferred as Record<string, unknown>)
          : null;
      const chart =
        p.reconstructedChart && typeof p.reconstructedChart === 'object'
          ? (p.reconstructedChart as Record<string, unknown>)
          : null;

      const titleMap: Record<string, string> = {
        RECONSTRUCTED_FROM_BIRTH: 'Đối Chiếu & Tái Dựng Lá Số Tử Vi (Từ Ngày Giờ Sinh)',
        VISUAL_STRUCTURAL_ONLY: 'Kiểm Tra Cấu Trúc Lá Số Tử Vi (Không Có Thiên Bàn)',
        NEEDS_CLARIFICATION: 'Cần Xác Minh Lại Lá Số Tử Vi (Phát Hiện Sai Lệch OCR)',
      };
      const statusLabelMap: Record<string, string> = {
        RECONSTRUCTED_FROM_BIRTH: 'RECONSTRUCTED_FROM_BIRTH — Đã tái dựng và đối chiếu từ ngày giờ sinh',
        VISUAL_STRUCTURAL_ONLY: 'VISUAL_STRUCTURAL_ONLY — Chỉ kiểm tra bất biến cấu trúc 12 cung',
        NEEDS_CLARIFICATION: 'NEEDS_CLARIFICATION — Cần làm rõ hoặc hiệu chỉnh dữ liệu OCR',
      };

      const lines: string[] = [
        `# ${titleMap[status] ?? 'Kiểm Tra & Tái Dựng Lá Số Tử Vi'}`,
        '',
        `- **Trạng thái:** ${statusLabelMap[status] ?? esc(status)}`,
        `- **Bất biến cấu trúc 12 cung:** ${structuralOk ? 'Đạt (hợp lệ)' : 'Chưa đạt (có bất thường)'}`,
      ];

      if (chart) {
        lines.push(
          `- **Lá số tái dựng:** ${esc(chart.siloNameVi ?? chart.silo ?? 'Nam Phái')} · **Cục:** ${esc(chart.cucNameVi ?? '—')} · **Bản Mệnh:** ${esc(chart.banMenhNapAmVi ?? '—')}`,
          `- **Cung Mệnh (chi):** ${String(chart.menhBranch ?? '—')} · **Cung Thân (chi):** ${String(chart.thanBranch ?? '—')} · **Mệnh Chủ:** ${esc(chart.menhChuStar ?? '—')} · **Thân Chủ:** ${esc(chart.thanChuStar ?? '—')}`,
        );
      }

      if (inferred) {
        lines.push(
          `- **Suy luận từ hình lá số:** Can năm **${esc(inferred.inferredYearStemVi ?? '—')}** · Trường phái **${esc(inferred.inferredSchool ?? '—')}** · Cung Mệnh (chi): ${String(inferred.menhBranch ?? '—')} · Tử Vi (chi): ${String(inferred.tuViBranch ?? '—')} · Thiên Phủ (chi): ${String(inferred.thienPhuBranch ?? '—')}`,
        );
      }

      if (mismatchReasons.length > 0) {
        lines.push('', '## Lý Do Cần Xác Minh');
        for (const reason of mismatchReasons) {
          lines.push(`- ${esc(reason)}`);
        }
      }

      if (discrepancies.length > 0) {
        lines.push(
          '',
          `## Sai Lệch OCR (${discrepancies.length} mục)`,
          '| Chi | Trường | Mức độ | Kỳ vọng | OCR ghi nhận | Ghi chú |',
          '| --- | --- | --- | --- | --- | --- |',
        );
        for (const d of discrepancies) {
          const sev = d.severity === 'critical' ? 'Nghiêm trọng' : d.severity === 'warning' ? 'Cảnh báo' : esc(d.severity ?? '—');
          lines.push(
            `| ${String(d.branchIndex ?? '—')} | ${esc(d.field ?? '—')} | ${sev} | ${esc(d.expected ?? '—')} | ${esc(d.observed ?? '—')} | ${esc(d.message ?? '—')} |`,
          );
        }
      }

      lines.push(FOOTER);
      return lines.join('\n');
    }

    case 'rectify_from_life_events': {
      const status = String(p.confidenceStatus ?? 'NEEDS_TIE_BREAKER');
      const topShichenVi = String(p.topShichenVi ?? '—');
      const candidates = Array.isArray(p.candidates)
        ? (p.candidates as Array<{
            shichenBranchVi?: string;
            probMicro?: number;
            matchedEvidenceVi?: string[];
          }>)
        : [];
      const tieBreakers = Array.isArray(p.tieBreakerQuestions)
        ? (p.tieBreakerQuestions as Array<{
            question?: { id?: string; promptVi?: string };
          }>)
        : [];

      const lines: string[] = [
        '# Khảo Giờ Sinh Theo Dòng Sự Kiện Cuộc Đời',
        '',
        `- **Trạng thái tin cậy:** ${esc(status)}`,
        `- **Giờ sinh dẫn đầu:** **${esc(topShichenVi)}**`,
      ];

      if (candidates.length > 0) {
        lines.push(
          '',
          '## Xếp Hạng Các Giờ Sinh Ứng Viên',
          '| Giờ | Xác suất | Bằng chứng đối chiếu |',
          '| --- | --- | --- |',
        );
        for (const c of candidates.slice(0, 6)) {
          const pct = typeof c.probMicro === 'number' ? `${(c.probMicro / 10_000).toFixed(1)}%` : '—';
          const ev = Array.isArray(c.matchedEvidenceVi) && c.matchedEvidenceVi.length > 0
            ? esc(c.matchedEvidenceVi.slice(0, 2).join('; '))
            : '—';
          lines.push(`| ${esc(c.shichenBranchVi ?? '—')} | ${pct} | ${ev} |`);
        }
      }

      if (tieBreakers.length > 0) {
        lines.push('', '## Câu Hỏi Phân Định (Tie-Breaker)');
        for (const tb of tieBreakers) {
          const q = tb.question;
          if (q?.id || q?.promptVi) {
            lines.push(`- \`${esc(q.id ?? '')}\`: ${esc(q.promptVi ?? '')}`);
          }
        }
      }

      if (typeof p.sha256 === 'string') {
        lines.push('', `- **Verification SHA-256:** \`${esc(p.sha256)}\``);
      }
      lines.push(FOOTER);
      return lines.join('\n');
    }

    default:
      return JSON.stringify(p, null, 2);
  }
}
