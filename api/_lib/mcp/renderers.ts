/**
 * Symmetric Markdown Renderer for all 17 Remote MCP v2 tools.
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

const FOOTER = `\n---\n> Powered by [Vận Mệnh](${AGENT_WEB_URL}) · ${AGENT_AUTHOR}`;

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
        return [
          `# Vận Mệnh 3-Pillar Date-Only Chart — ${esc(subj.name)}`,
          '',
          `- **Solar:** ${String(subj.solarDate)} · **Lunar:** ${String(subj.lunarDate)} · **Time Mode:** ${String(subj.timeMode)}`,
          `- **Hour Status:** Unknown (3-pillar safe mode — 12 Zi Wei palaces NOT fabricated)`,
          `- **BaZi 3 Pillars:** ${pillars} · **Day Master:** ${String(bz.dayMaster)} (${String(bz.dayMasterElement)}, ${String(bz.strength)})`,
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
      const lines: string[] = [
        `# Vận Mệnh Lossless Detail Inspection (${String(p.silo)} · ${String(p.timeMode)})`,
        '',
        `- **Included Slices:** ${included.join(', ')}`,
      ];

      if (Array.isArray(p.palaces) && p.palaces.length > 0) {
        lines.push('', '## Requested Palaces');
        for (const pal of p.palaces as Array<{
          palaceName: string;
          branchVi: string;
          stemVi: string;
          majorStars: Array<{ name: string; brightness: string | null }>;
          minorStars: Array<{ name: string }>;
        }>) {
          const majors = pal.majorStars.map((s) => `${s.name}${s.brightness ? `(${s.brightness})` : ''}`).join(', ') || 'Vô Chính Diệu';
          const minors = pal.minorStars.map((s) => s.name).join(', ');
          lines.push(`- **${pal.palaceName} (${pal.stemVi} ${pal.branchVi}):** Chính tinh: ${majors} · Phụ tinh (${pal.minorStars.length}): ${minors}`);
        }
      }

      if (Array.isArray(p.minorStarsByPalace)) {
        const total = (p.minorStarsByPalace as Array<{ minorStars: unknown[] }>).reduce(
          (acc, x) => acc + x.minorStars.length,
          0,
        );
        lines.push('', `## Minor Stars (${total} total across 12 palaces)`);
        for (const row of p.minorStarsByPalace as Array<{
          palaceName: string;
          branchVi: string;
          minorStars: Array<{ name: string }>;
        }>) {
          lines.push(`- **${row.palaceName} (${row.branchVi}):** ${row.minorStars.map((s) => s.name).join(', ')}`);
        }
      }

      if (Array.isArray(p.daiHan)) {
        lines.push('', '## 10 Đại Hạn (Decade Cycles)');
        for (const dh of p.daiHan as Array<{
          index: number;
          palaceName: string;
          branchVi: string;
          startAge: number;
          endAge: number;
          startYear: number;
          endYear: number;
          isCurrent: boolean;
        }>) {
          lines.push(
            `- **Đại Hạn ${dh.index}${dh.isCurrent ? ' (Đương Hạn)' : ''}:** ${dh.palaceName} (${dh.branchVi}) · Tuổi ${dh.startAge}–${dh.endAge} (${dh.startYear}–${dh.endYear})`,
          );
        }
      }

      if (p.phiTinh && typeof p.phiTinh === 'object') {
        const pt = p.phiTinh as {
          banMenhSihua?: Array<{ transform: string; starName: string; palaceName?: string }>;
          laiNhanCung?: { palaceName?: string; branchVi?: string } | null;
        };
        lines.push('', '## Bắc Phái Phi Tinh');
        if (pt.laiNhanCung?.palaceName) {
          lines.push(`- **Lai Nhân Cung:** ${pt.laiNhanCung.palaceName} (${pt.laiNhanCung.branchVi ?? ''})`);
        }
        if (Array.isArray(pt.banMenhSihua)) {
          lines.push(
            `- **Bản Mệnh Tứ Hóa:** ${pt.banMenhSihua.map((x) => `${x.transform}: ${x.starName}`).join(' · ')}`,
          );
        }
      }

      if (p.baziCycles && typeof p.baziCycles === 'object') {
        const bc = p.baziCycles as {
          dayMaster?: string;
          daiVan?: Array<{ labelVi: string; startAge: number; endAge: number; startYear: number }>;
        };
        lines.push('', `## Bát Tự Đại Vận (${String(bc.dayMaster ?? '')})`);
        if (Array.isArray(bc.daiVan)) {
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
          `## 3-School Comparison (nam-phai / toan-thu / bac-phai-phi-tinh)`,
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
          claims?: Array<{ system: string; summaryVi: string; explanationVi: string; citedSourceIds?: string[] }>;
          crossCheck?: { verdictLabelVi?: string; baziSummaryVi?: string; comparisonSummaryVi?: string } | null;
          abstentionVi?: string;
        }
      >;
      const uris = Array.isArray(p.resourceUris) ? (p.resourceUris as string[]) : [];
      const ver = (p.verification ?? {}) as Record<string, unknown>;
      const lines: string[] = [
        `# Vận Mệnh Grounded Classical Reading (${String(p.silo)})`,
        '',
        `- **Hour Known:** ${p.hourKnown ? 'Yes' : 'No (Abstention Enforced)'}`,
      ];

      for (const [slug, data] of Object.entries(topics)) {
        lines.push('', `## ${data.topicLabelVi ?? slug} (\`${slug}\`) — Verdict: \`${data.verdict ?? 'thieu_can_cu'}\``);
        if (data.abstentionVi) {
          lines.push(`- **Abstention:** ${data.abstentionVi}`);
        }
        for (const c of data.claims ?? []) {
          lines.push(`- **[${c.system}] ${c.summaryVi}**`);
          lines.push(`  ${c.explanationVi}`);
        }
        if (data.crossCheck?.baziSummaryVi) {
          lines.push(`- **Bát Tự đối chiếu (${data.crossCheck.verdictLabelVi ?? ''}):** ${data.crossCheck.baziSummaryVi}`);
          if (data.crossCheck.comparisonSummaryVi) {
            lines.push(`  ${data.crossCheck.comparisonSummaryVi}`);
          }
        }
      }

      if (uris.length > 0) {
        lines.push('', '## Curated MCP Resources (`resources/read`)', ...uris.slice(0, 12).map((u) => `- \`${u}\``));
      }
      lines.push('', `- **Verification SHA-256:** \`${String(ver.readingSha256)}\``, FOOTER);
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

    case 'cast_qimen_chart':
      return [
        '# Vận Mệnh QiMen Dun Jia Chart (Chai Bu)',
        '',
        `- **Method:** ${String(p.method)} · **Dun:** ${String(p.dunType)} · **Ju:** ${String(p.juNumber)}`,
        `- **Solar Term:** ${String(p.solarTermVi ?? '')}`,
        `- **Digest SHA-256:** \`${String(p.digest ?? '')}\``,
        FOOTER,
      ].join('\n');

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
        ? (p.topDays as Array<{ dateIso?: string; score?: number; tierVi?: string }>)
        : [];
      return [
        '# Vận Mệnh Trạch Nhật — Auspicious Dates',
        '',
        ...topDays.map((d, i) => `${i + 1}. **${String(d.dateIso ?? '')}** — Score ${String(d.score ?? '')} (${String(d.tierVi ?? '')})`),
        '',
        `- **Verification SHA-256:** \`${String(p.sha256 ?? '')}\``,
        FOOTER,
      ].join('\n');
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
      const aspects = Array.isArray(p.natalToTransitAspects)
        ? (p.natalToTransitAspects as Array<{ bodyA?: string; aspect?: string; bodyB?: string; orbDeg?: number }>)
        : [];
      return [
        `# Western Transits (${String(p.transitUtcIso ?? '')})`,
        '',
        `- **Transit Bodies (${transitBodies.length}):**`,
        ...transitBodies
          .slice(0, 10)
          .map(
            (b) =>
              `  - **${String(b.id ?? '')}:** ${String(b.sign ?? '')} ${typeof b.degreeInSign === 'number' ? b.degreeInSign.toFixed(1) : '?'}°${b.isRetrograde ? ' (R)' : ''}`,
          ),
        `- **Top Natal-to-Transit Aspects (${aspects.length} total):**`,
        ...aspects
          .slice(0, 12)
          .map(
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
      const midpoints = Array.isArray(p.compositeMidpoints)
        ? (p.compositeMidpoints as Array<{ id?: string; sign?: string; degreeInSign?: number }>)
        : [];
      return [
        '# Western Synastry',
        '',
        `- **Top Inter-Chart Aspects (${interAspects.length} total):**`,
        ...interAspects
          .slice(0, 12)
          .map(
            (a) =>
              `  - A:${String(a.bodyA ?? '')} ${String(a.aspect ?? '')} B:${String(a.bodyB ?? '')} (orb ${typeof a.orbDeg === 'number' ? a.orbDeg.toFixed(2) : '?'}°)`,
          ),
        `- **Composite Midpoints (${midpoints.length} total):**`,
        ...midpoints
          .slice(0, 10)
          .map(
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

    default:
      return JSON.stringify(p, null, 2);
  }
}
