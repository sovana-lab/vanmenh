import { ArrowRight, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { SHA_STAR_NAMES } from '../../lib/starMetadata';
import type {
  WebExpertPalaceScore,
  WebExpertReportViewModel,
  WebFullBundle,
  WebPalaceViewModel,
} from '../../types/viewModels';
import { GlossaryText } from '../ui/GlossaryText';

export interface HonestCheckCardProps {
  bundle: WebFullBundle;
  report: WebExpertReportViewModel;
  onInspectPalace: (branchIndex: number) => void;
}

interface HonestPoint {
  id: string;
  palaceName: string;
  branchVi: string;
  branchIndex: number;
  titleVi: string;
  detailVi: string;
  badgeVi: string;
}

const CORE_PALACES = new Set([
  'Mệnh',
  'Quan Lộc',
  'Tài Bạch',
  'Phu Thê',
  'Phúc Đức',
  'Tật Ách',
]);

function isStrongBrightness(brightness: string | null | undefined): boolean {
  if (!brightness) return false;
  return /^(Miếu|Vượng|M|V)/i.test(brightness.trim());
}

function isWeakBrightness(brightness: string | null | undefined): boolean {
  if (!brightness) return false;
  return /^(Hãm|H)/i.test(brightness.trim());
}

function getPalaceByBranch(
  bundle: WebFullBundle,
  branchIndex: number,
): WebPalaceViewModel | undefined {
  return bundle.activeSheet.palacesByBranch[branchIndex];
}

function deriveStrengths(
  bundle: WebFullBundle,
  report: WebExpertReportViewModel,
): HonestPoint[] {
  const results: HonestPoint[] = [];
  const usedBranches = new Set<number>();

  const sortedHigh = [...report.palaceScores].sort((a, b) => b.score - a.score);

  for (const s of sortedHigh) {
    if (results.length >= 3) break;
    const isTopTier = s.tierVi === 'Đại Cát' || s.tierVi === 'Thuận Lợi';
    if (!isTopTier && results.length >= 2) break;

    const palace = getPalaceByBranch(bundle, s.branchIndex);
    const brightMajors = (palace?.majorStars ?? []).filter((st) =>
      isStrongBrightness(st.brightness),
    );
    const catHoaStars = [...(palace?.majorStars ?? []), ...(palace?.minorStars ?? [])].filter(
      (st) =>
        st.sihuaTransform === 'Hóa Lộc' ||
        st.sihuaTransform === 'Hóa Quyền' ||
        st.sihuaTransform === 'Hóa Khoa',
    );

    const evidenceParts: string[] = [];
    if (brightMajors.length > 0) {
      evidenceParts.push(
        `${brightMajors.map((st) => `${st.name} (${st.brightness})`).join(', ')} tọa thủ vững`,
      );
    }
    if (catHoaStars.length > 0) {
      evidenceParts.push(
        `có ${catHoaStars.map((st) => `${st.name} ${st.sihuaTransform}`).join(', ')} trợ lực`,
      );
    }
    if (evidenceParts.length === 0 && s.catStars.length > 0) {
      evidenceParts.push(`hội cát tinh ${s.catStars.slice(0, 3).join(', ')}`);
    }

    const detailVi =
      evidenceParts.length > 0
        ? `${evidenceParts.join('; ')}. ${s.summaryVi}`
        : s.summaryVi;

    usedBranches.add(s.branchIndex);
    results.push({
      id: `strength-${s.branchIndex}`,
      palaceName: s.palaceName,
      branchVi: s.branchVi,
      branchIndex: s.branchIndex,
      titleVi: `Điểm tựa mạnh ở cung ${s.palaceName}`,
      detailVi,
      badgeVi: s.tierVi,
    });
  }

  // Fill up to 3 from any core palace with Cát Hóa or Miếu/Vượng major stars if still < 2
  if (results.length < 2) {
    for (const palace of bundle.activeSheet.palacesByBranch) {
      if (results.length >= 2) break;
      if (usedBranches.has(palace.branchIndex)) continue;
      const brightMajors = palace.majorStars.filter((st) => isStrongBrightness(st.brightness));
      const catHoa = [...palace.majorStars, ...palace.minorStars].filter(
        (st) =>
          st.sihuaTransform === 'Hóa Lộc' ||
          st.sihuaTransform === 'Hóa Quyền' ||
          st.sihuaTransform === 'Hóa Khoa',
      );
      if (brightMajors.length === 0 && catHoa.length === 0) continue;

      const reason =
        catHoa.length > 0
          ? `Có ${catHoa.map((st) => `${st.name} ${st.sihuaTransform}`).join(', ')} giúp dễ mở hướng và gặp người nâng đỡ.`
          : `Chính tinh ${brightMajors.map((st) => `${st.name} (${st.brightness})`).join(', ')} sáng rõ, tạo nền tảng ổn định.`;

      usedBranches.add(palace.branchIndex);
      results.push({
        id: `strength-star-${palace.branchIndex}`,
        palaceName: palace.palaceName,
        branchVi: palace.branchVi,
        branchIndex: palace.branchIndex,
        titleVi: `Nội lực tốt tại cung ${palace.palaceName}`,
        detailVi: reason,
        badgeVi: catHoa.length > 0 ? 'Cát Hóa' : 'Sao sáng',
      });
    }
  }

  return results.slice(0, 3);
}

function deriveFlaws(
  bundle: WebFullBundle,
  report: WebExpertReportViewModel,
): HonestPoint[] {
  const results: HonestPoint[] = [];
  const usedBranches = new Set<number>();

  // 0. "Cát trung tàng Sát" alerts (high/bright palaces hiding Không/Kiếp or Hình-Đà-Cô-Quả)
  const hiddenSatPalaces = [...report.palaceScores]
    .filter((s) => Boolean(s.catTrungTangSatVi))
    .sort((a, b) => {
      const ca = CORE_PALACES.has(a.palaceName) ? 0 : 1;
      const cb = CORE_PALACES.has(b.palaceName) ? 0 : 1;
      if (ca !== cb) return ca - cb;
      return a.score - b.score;
    });

  for (const s of hiddenSatPalaces) {
    if (results.length >= 2) break;
    usedBranches.add(s.branchIndex);
    results.push({
      id: `risk-cat-tang-sat-${s.branchIndex}`,
      palaceName: s.palaceName,
      branchVi: s.branchVi,
      branchIndex: s.branchIndex,
      titleVi: `Cát trung tàng Sát tại cung ${s.palaceName}`,
      detailVi: s.catTrungTangSatVi!,
      badgeVi: 'Cát trung tàng Sát',
    });
  }

  // 1. Natal Hóa Kỵ palaces (prioritize core palaces)
  const hoaKyPalaces = bundle.activeSheet.palacesByBranch
    .map((palace) => {
      const kyStars = [...palace.majorStars, ...palace.minorStars].filter(
        (st) => st.sihuaTransform === 'Hóa Kỵ',
      );
      return { palace, kyStars };
    })
    .filter((entry) => entry.kyStars.length > 0)
    .sort((a, b) => {
      const ca = CORE_PALACES.has(a.palace.palaceName) ? 0 : 1;
      const cb = CORE_PALACES.has(b.palace.palaceName) ? 0 : 1;
      return ca - cb;
    });

  for (const { palace, kyStars } of hoaKyPalaces) {
    if (results.length >= 2) break;
    usedBranches.add(palace.branchIndex);
    const starLabel = kyStars.map((st) => st.name).join(', ');
    results.push({
      id: `risk-ky-${palace.branchIndex}`,
      palaceName: palace.palaceName,
      branchVi: palace.branchVi,
      branchIndex: palace.branchIndex,
      titleVi: `Điểm vướng Hóa Kỵ ở cung ${palace.palaceName}`,
      detailVi: `${starLabel} Hóa Kỵ đóng tại đây dễ gây tâm lý cầu toàn, lo nghĩ quá mức hoặc phát sinh trục trặc nhỏ lặp đi lặp lại nếu vội vàng.`,
      badgeVi: 'Hóa Kỵ',
    });
  }

  // 2. Lowest-scoring / Báo Động / Cần Lưu Tâm palaces
  const sortedLow = [...report.palaceScores].sort((a, b) => a.score - b.score);
  const scoreMap = new Map<number, WebExpertPalaceScore>(
    report.palaceScores.map((s) => [s.branchIndex, s]),
  );

  for (const s of sortedLow) {
    if (results.length >= 3) break;
    if (usedBranches.has(s.branchIndex)) continue;
    const isAlertTier = s.tierVi === 'Báo Động' || s.tierVi === 'Cần Lưu Tâm';
    if (!isAlertTier && results.length >= 2) break;

    const palace = getPalaceByBranch(bundle, s.branchIndex);
    const hamSat = (palace?.minorStars ?? []).filter(
      (st) => SHA_STAR_NAMES.has(st.name) && isWeakBrightness(st.brightness),
    );
    const hamMajor = (palace?.majorStars ?? []).filter((st) =>
      isWeakBrightness(st.brightness),
    );
    const tuanTriet = [
      palace?.tuanTrung ? 'Tuần' : null,
      palace?.trietLo ? 'Triệt' : null,
    ].filter(Boolean);

    const riskParts: string[] = [];
    if (hamMajor.length > 0) {
      riskParts.push(
        `chính tinh ${hamMajor.map((st) => `${st.name} (Hãm)`).join(', ')} yếu thế`,
      );
    }
    if (hamSat.length > 0) {
      riskParts.push(
        `sát tinh hãm địa (${hamSat.slice(0, 3).map((st) => st.name).join(', ')})`,
      );
    } else if (s.satStars.length > 0) {
      riskParts.push(`có áp lực từ ${s.satStars.slice(0, 3).join(', ')}`);
    }
    if (tuanTriet.length > 0) {
      riskParts.push(`gặp ${tuanTriet.join('/')}`);
    }

    const detailVi =
      riskParts.length > 0
        ? `Cần để mắt vì ${riskParts.join(', ')}. ${s.summaryVi}`
        : s.summaryVi;

    usedBranches.add(s.branchIndex);
    results.push({
      id: `risk-score-${s.branchIndex}`,
      palaceName: s.palaceName,
      branchVi: s.branchVi,
      branchIndex: s.branchIndex,
      titleVi: `Mảng dễ hụt nhịp: cung ${s.palaceName}`,
      detailVi,
      badgeVi: s.tierVi,
    });
  }

  // 3. Tuần / Triệt or sát tinh hãm địa on core palaces if still < 3
  if (results.length < 3) {
    for (const palace of bundle.activeSheet.palacesByBranch) {
      if (results.length >= 3) break;
      if (usedBranches.has(palace.branchIndex)) continue;
      if (!CORE_PALACES.has(palace.palaceName)) continue;

      const hasTuanTriet = palace.tuanTrung || palace.trietLo;
      const hamSat = palace.minorStars.filter(
        (st) => SHA_STAR_NAMES.has(st.name) && isWeakBrightness(st.brightness),
      );
      if (!hasTuanTriet && hamSat.length === 0) continue;

      const ttLabel = [
        palace.tuanTrung ? 'Tuần' : null,
        palace.trietLo ? 'Triệt' : null,
      ]
        .filter(Boolean)
        .join(' & ');

      const detailVi = hasTuanTriet
        ? `${ttLabel} án ngữ tại cung trọng yếu khiến mảng ${palace.palaceName} thường phải đi đường vòng, chậm chín ở giai đoạn đầu nhưng bền hơn nếu biết kiên nhẫn.`
        : `Có sát tinh hãm địa (${hamSat.slice(0, 3).map((st) => st.name).join(', ')}) nên dễ nóng vội hoặc hao sức khi gặp áp lực.`;

      const scoreEntry = scoreMap.get(palace.branchIndex);
      usedBranches.add(palace.branchIndex);
      results.push({
        id: `risk-struct-${palace.branchIndex}`,
        palaceName: palace.palaceName,
        branchVi: palace.branchVi,
        branchIndex: palace.branchIndex,
        titleVi: hasTuanTriet
          ? `Lực cản ${ttLabel} tại cung ${palace.palaceName}`
          : `Áp lực sát tinh tại cung ${palace.palaceName}`,
        detailVi,
        badgeVi: hasTuanTriet ? ttLabel : scoreEntry?.tierVi ?? 'Cần lưu tâm',
      });
    }
  }

  return results.slice(0, 3);
}

export function HonestCheckCard({
  bundle,
  report,
  onInspectPalace,
}: HonestCheckCardProps) {
  const strengths = deriveStrengths(bundle, report);
  const flaws = deriveFlaws(bundle, report);

  if (strengths.length === 0 && flaws.length === 0) return null;

  return (
    <section
      data-testid="honest-check-card"
      aria-labelledby="honest-check-heading"
      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <div className="mb-4">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          GÓC NHÌN THẲNG THẮN · KHÔNG TÔ HỒNG
        </p>
        <h3 id="honest-check-heading" className="vm-expert-h2 m-0 text-lg">
          Nói thẳng: Điểm mạnh thật &amp; Điểm gãy cần chú ý
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Real Strengths */}
        <div className="rounded-xl border border-[var(--jade-border)] bg-[var(--jade-soft)]/70 p-3.5 sm:p-4">
          <div className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[var(--jade-ink)]">
            <CheckCircle2 size={16} aria-hidden="true" className="shrink-0" />
            <span>Điểm mạnh thật trên lá số</span>
          </div>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {strengths.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3"
              >
                <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
                  <strong className="text-[14px] text-[var(--ink-deep)]">
                    {item.titleVi}
                  </strong>
                  <span className="rounded-md bg-[var(--jade-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--jade-ink)]">
                    {item.badgeVi}
                  </span>
                </div>
                <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                  <GlossaryText text={item.detailVi} enabled />
                </p>
                <button
                  type="button"
                  onClick={() => onInspectPalace(item.branchIndex)}
                  className="mt-2 inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[var(--jade-ink)] underline-offset-2 hover:underline cursor-pointer"
                >
                  <span>
                    Soi cung {item.palaceName} ({item.branchVi})
                  </span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Real Flaws / Risks */}
        <div className="rounded-xl border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)]/70 p-3.5 sm:p-4">
          <div className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[var(--vermilion-ink)]">
            <ShieldAlert size={16} aria-hidden="true" className="shrink-0" />
            <span>Điểm gãy &amp; vùng cần đề phòng</span>
          </div>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {flaws.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3"
              >
                <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5">
                  <strong className="text-[14px] text-[var(--ink-deep)]">
                    {item.titleVi}
                  </strong>
                  <span className="rounded-md bg-[var(--vermilion-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--vermilion-ink)]">
                    {item.badgeVi}
                  </span>
                </div>
                <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                  <GlossaryText text={item.detailVi} enabled />
                </p>
                <button
                  type="button"
                  onClick={() => onInspectPalace(item.branchIndex)}
                  className="mt-2 inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-[var(--vermilion-ink)] underline-offset-2 hover:underline cursor-pointer"
                >
                  <span>
                    Soi cung {item.palaceName} ({item.branchVi})
                  </span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Grounded Anti-Barnum Disclaimer */}
      <div className="mt-4 flex items-start gap-2 rounded-lg bg-[var(--bg-recessed)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
        <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ink-muted)]" />
        <p className="m-0">
          Lá số chỉ phản ánh <strong>xu hướng khí chất và các điểm mù dễ lặp lại</strong>, không phải bản án định sẵn. Kết quả thực tế luôn phụ thuộc vào môi trường sống, năng lực rèn luyện và lựa chọn của chính bạn.
        </p>
      </div>
    </section>
  );
}
