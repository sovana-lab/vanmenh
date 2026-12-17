import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Info, ShieldAlert, ThumbsDown, ThumbsUp } from 'lucide-react';
import {
  submitReadingCalibration,
  type ReadingCalibrationTag,
  type ReadingCalibrationTopic,
} from '../../lib/apiClient';
import type { ReadingModeId } from '../../lib/readingPrefs';
import { formatPalaceTwoAxisSummary } from '../../lib/classicalPulseLabels';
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
  readingMode?: ReadingModeId;
  onInspectPalace: (branchIndex: number) => void;
}

const CALIBRATION_TOPICS: ReadonlyArray<{ id: ReadingCalibrationTopic; label: string }> = [
  { id: 'overview', label: 'Tính cách' },
  { id: 'career', label: 'Sự nghiệp' },
  { id: 'love', label: 'Tình duyên' },
  { id: 'annual_monthly', label: 'Hạn năm' },
];

function calibrationStorageKey(chartSha256: string, topic: ReadingCalibrationTopic): string {
  return `vm_reading_cal:${chartSha256}:${topic}`;
}

function readCalibrationSent(
  chartSha256: string,
  topic: ReadingCalibrationTopic,
): 'match' | 'mismatch' | null {
  try {
    const val = window.sessionStorage.getItem(calibrationStorageKey(chartSha256, topic));
    return val === 'match' || val === 'mismatch' ? val : null;
  } catch {
    return null;
  }
}

function writeCalibrationSent(
  chartSha256: string,
  topic: ReadingCalibrationTopic,
  verdict: 'match' | 'mismatch',
): void {
  try {
    window.sessionStorage.setItem(calibrationStorageKey(chartSha256, topic), verdict);
  } catch {
    // ignore storage errors in restricted contexts
  }
}

interface HonestPoint {
  id: string;
  palaceName: string;
  branchVi: string;
  branchIndex: number;
  titleVi: string;
  detailVi: string;
  badgeVi: string;
  evidenceTags?: string[];
  scoreLabelVi?: string;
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
  isPlain: boolean,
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
    const evidenceTags: string[] = [];
    if (brightMajors.length > 0) {
      evidenceParts.push(
        `${brightMajors.map((st) => `${st.name} (${st.brightness})`).join(', ')} tọa thủ vững`,
      );
      for (const st of brightMajors) {
        evidenceTags.push(`${st.name} (${st.brightness})`);
      }
    }
    if (catHoaStars.length > 0) {
      evidenceParts.push(
        `có ${catHoaStars.map((st) => `${st.name} ${st.sihuaTransform}`).join(', ')} trợ lực`,
      );
      for (const st of catHoaStars) {
        evidenceTags.push(`${st.name} · ${st.sihuaTransform}`);
      }
    }
    if (evidenceParts.length === 0 && s.catStars.length > 0) {
      evidenceParts.push(`hội cát tinh ${s.catStars.slice(0, 3).join(', ')}`);
      evidenceTags.push(...s.catStars.slice(0, 3));
    }

    const detailVi = isPlain
      ? s.summaryVi
      : evidenceParts.length > 0
        ? `${evidenceParts.join('; ')}. ${s.summaryVi}`
        : s.summaryVi;

    const twoAxis = formatPalaceTwoAxisSummary(s);
    usedBranches.add(s.branchIndex);
    results.push({
      id: `strength-${s.branchIndex}`,
      palaceName: s.palaceName,
      branchVi: s.branchVi,
      branchIndex: s.branchIndex,
      titleVi: isPlain ? `Thế mạnh rõ ở mảng ${s.palaceName}` : `Điểm tựa mạnh ở cung ${s.palaceName}`,
      detailVi,
      badgeVi: isPlain
        ? (s.tierVi === 'Đại Cát' ? 'Rất vững' : 'Thuận lợi')
        : `${s.tierVi} · ${twoAxis.strengthVi}`,
      evidenceTags: isPlain ? undefined : evidenceTags.slice(0, 4),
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

      const reason = isPlain
        ? catHoa.length > 0
          ? `Mảng ${palace.palaceName} có lực mở hướng tốt, dễ gặp người hỗ trợ đúng lúc khi bạn chủ động.`
          : `Mảng ${palace.palaceName} có nền tảng nội lực khá ổn định, càng làm lâu càng thấy rõ kết quả.`
        : catHoa.length > 0
          ? `Có ${catHoa.map((st) => `${st.name} ${st.sihuaTransform}`).join(', ')} giúp dễ mở hướng và gặp người nâng đỡ.`
          : `Chính tinh ${brightMajors.map((st) => `${st.name} (${st.brightness})`).join(', ')} sáng rõ, tạo nền tảng ổn định.`;

      usedBranches.add(palace.branchIndex);
      results.push({
        id: `strength-star-${palace.branchIndex}`,
        palaceName: palace.palaceName,
        branchVi: palace.branchVi,
        branchIndex: palace.branchIndex,
        titleVi: isPlain ? `Nội lực tốt ở mảng ${palace.palaceName}` : `Nội lực tốt tại cung ${palace.palaceName}`,
        detailVi: reason,
        badgeVi: isPlain ? 'Có trợ lực' : catHoa.length > 0 ? 'Cát Hóa' : 'Sao sáng',
      });
    }
  }

  return results.slice(0, 3);
}

function deriveFlaws(
  bundle: WebFullBundle,
  report: WebExpertReportViewModel,
  isPlain: boolean,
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
      titleVi: isPlain
        ? `Bề ngoài đẹp nhưng có bẫy ẩn ở mảng ${s.palaceName}`
        : `Cát trung tàng Sát tại cung ${s.palaceName}`,
      detailVi: isPlain
        ? `Mảng ${s.palaceName} trông khá thuận nhưng ẩn rủi ro bất ngờ nếu chủ quan. ${s.catTrungTangSatVi!}`
        : s.catTrungTangSatVi!,
      badgeVi: isPlain ? 'Bề ngoài đẹp · có bẫy ẩn' : 'Cát trung tàng Sát',
      evidenceTags: isPlain ? undefined : s.satStars.slice(0, 4),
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
      titleVi: isPlain
        ? `Điểm dễ vướng bận ở mảng ${palace.palaceName}`
        : `Điểm vướng Hóa Kỵ ở cung ${palace.palaceName}`,
      detailVi: isPlain
        ? `Ở mảng ${palace.palaceName}, bạn dễ tự tạo áp lực cầu toàn, lo nghĩ quá mức hoặc lặp lại trục trặc nhỏ nếu quyết định vội vàng.`
        : `${starLabel} Hóa Kỵ đóng tại đây dễ gây tâm lý cầu toàn, lo nghĩ quá mức hoặc phát sinh trục trặc nhỏ lặp đi lặp lại nếu vội vàng.`,
      badgeVi: isPlain ? 'Dễ vướng bận' : 'Hóa Kỵ',
      evidenceTags: isPlain ? undefined : kyStars.map((st) => `${st.name} · Hóa Kỵ`),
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
    const evidenceTags: string[] = [];
    if (hamMajor.length > 0) {
      riskParts.push(
        `chính tinh ${hamMajor.map((st) => `${st.name} (Hãm)`).join(', ')} yếu thế`,
      );
      evidenceTags.push(...hamMajor.map((st) => `${st.name} (Hãm)`));
    }
    if (hamSat.length > 0) {
      riskParts.push(
        `sát tinh hãm địa (${hamSat.slice(0, 3).map((st) => st.name).join(', ')})`,
      );
      evidenceTags.push(...hamSat.slice(0, 3).map((st) => `${st.name} (Hãm)`));
    } else if (s.satStars.length > 0) {
      riskParts.push(`có áp lực từ ${s.satStars.slice(0, 3).join(', ')}`);
      evidenceTags.push(...s.satStars.slice(0, 3));
    }
    if (tuanTriet.length > 0) {
      riskParts.push(`gặp ${tuanTriet.join('/')}`);
      evidenceTags.push(...(tuanTriet as string[]));
    }

    const detailVi = isPlain
      ? s.summaryVi
      : riskParts.length > 0
        ? `Cần để mắt vì ${riskParts.join(', ')}. ${s.summaryVi}`
        : s.summaryVi;

    const twoAxis = formatPalaceTwoAxisSummary(s);
    usedBranches.add(s.branchIndex);
    results.push({
      id: `risk-score-${s.branchIndex}`,
      palaceName: s.palaceName,
      branchVi: s.branchVi,
      branchIndex: s.branchIndex,
      titleVi: isPlain ? `Mảng dễ hụt nhịp: ${s.palaceName}` : `Mảng dễ hụt nhịp: cung ${s.palaceName}`,
      detailVi,
      badgeVi: isPlain
        ? (s.tierVi === 'Báo Động' ? 'Cần rất thận trọng' : 'Cần lưu tâm')
        : `${s.tierVi} · Áp lực ${twoAxis.pressureVi}`,
      evidenceTags: isPlain ? undefined : evidenceTags.slice(0, 4),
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

      const detailVi = isPlain
        ? hasTuanTriet
          ? `Mảng ${palace.palaceName} thường phải đi đường vòng, chậm thấy kết quả ở giai đoạn đầu nhưng bền hơn nếu bạn kiên nhẫn.`
          : `Mảng ${palace.palaceName} dễ gặp áp lực bất ngờ khiến bạn nóng vội hoặc hao sức nếu không giữ nhịp đều.`
        : hasTuanTriet
          ? `${ttLabel} án ngữ tại cung trọng yếu khiến mảng ${palace.palaceName} thường phải đi đường vòng, chậm chín ở giai đoạn đầu nhưng bền hơn nếu biết kiên nhẫn.`
          : `Có sát tinh hãm địa (${hamSat.slice(0, 3).map((st) => st.name).join(', ')}) nên dễ nóng vội hoặc hao sức khi gặp áp lực.`;

      const scoreEntry = scoreMap.get(palace.branchIndex);
      usedBranches.add(palace.branchIndex);
      results.push({
        id: `risk-struct-${palace.branchIndex}`,
        palaceName: palace.palaceName,
        branchVi: palace.branchVi,
        branchIndex: palace.branchIndex,
        titleVi: isPlain
          ? `Nhịp cần kiên nhẫn ở mảng ${palace.palaceName}`
          : hasTuanTriet
            ? `Lực cản ${ttLabel} tại cung ${palace.palaceName}`
            : `Áp lực sát tinh tại cung ${palace.palaceName}`,
        detailVi,
        badgeVi: isPlain ? 'Cần kiên nhẫn' : hasTuanTriet ? ttLabel : scoreEntry?.tierVi ?? 'Cần lưu tâm',
      });
    }
  }

  return results.slice(0, 3);
}

export function HonestCheckCard({
  bundle,
  report,
  readingMode = 'plain',
  onInspectPalace,
}: HonestCheckCardProps) {
  const isPlain = readingMode === 'plain';
  const strengths = deriveStrengths(bundle, report, isPlain);
  const flaws = deriveFlaws(bundle, report, isPlain);

  const [selectedTopic, setSelectedTopic] = useState<ReadingCalibrationTopic>('overview');
  const [submitting, setSubmitting] = useState(false);
  const [submittedByTopic, setSubmittedByTopic] = useState<
    Partial<Record<ReadingCalibrationTopic, 'match' | 'mismatch'>>
  >({});

  useEffect(() => {
    const hydrated: Partial<Record<ReadingCalibrationTopic, 'match' | 'mismatch'>> = {};
    for (const t of CALIBRATION_TOPICS) {
      const prev = readCalibrationSent(bundle.chartSha256, t.id);
      if (prev) hydrated[t.id] = prev;
    }
    setSubmittedByTopic(hydrated);
  }, [bundle.chartSha256]);

  if (strengths.length === 0 && flaws.length === 0) return null;

  const activeSubmission = submittedByTopic[selectedTopic] ?? null;
  const hasCatTrungTangSat = report.palaceScores.some((s) => Boolean(s.catTrungTangSatVi));

  const handleCalibrate = async (verdict: 'match' | 'mismatch') => {
    if (submitting || activeSubmission) return;
    setSubmitting(true);
    const lifeEventTags: ReadingCalibrationTag[] = [];
    if (hasCatTrungTangSat) lifeEventTags.push('CAT_TRUNG_TANG_SAT');
    if (selectedTopic === 'annual_monthly' && verdict === 'match') {
      lifeEventTags.push('ANNUAL_ACCURATE');
    }
    try {
      await submitReadingCalibration({
        chartSha256: bundle.chartSha256,
        readingMode,
        topic: selectedTopic,
        isMatch: verdict === 'match',
        ...(lifeEventTags.length > 0 ? { lifeEventTags } : {}),
      }).catch(() => undefined);
      writeCalibrationSent(bundle.chartSha256, selectedTopic, verdict);
      setSubmittedByTopic((prev) => ({ ...prev, [selectedTopic]: verdict }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      data-testid="honest-check-card"
      data-reading-mode={readingMode}
      aria-labelledby="honest-check-heading"
      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      <div className="mb-4">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          {isPlain
            ? 'GÓC NHÌN THẲNG THẮN · KHÔNG TÔ HỒNG'
            : 'ĐỐI CHIẾU HỌC THUẬT · CHỨNG CỨ SAO & CÁT TRUNG TÀNG SÁT'}
        </p>
        <h3 id="honest-check-heading" className="vm-expert-h2 m-0 text-lg">
          {isPlain
            ? 'Nói thẳng: Điểm mạnh thật & Điểm gãy cần chú ý'
            : 'Điểm Tựa Miếu/Vượng & Vùng Sát Tinh / Hóa Kỵ Trọng Yếu'}
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-4 @lg:grid-cols-2">
        {/* Real Strengths */}
        <div className="rounded-xl border border-[var(--jade-border)] bg-[var(--jade-soft)]/70 p-3.5 sm:p-4">
          <div className="mb-3 flex items-center gap-1.5 text-sm font-bold text-[var(--jade-ink)]">
            <CheckCircle2 size={16} aria-hidden="true" className="shrink-0" />
            <span>{isPlain ? 'Điểm mạnh thật trên lá số' : 'Nội lực sáng (Miếu/Vượng · Cát Hóa)'}</span>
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
                {!isPlain && item.evidenceTags && item.evidenceTags.length > 0 && (
                  <div className="mb-1.5 flex flex-wrap gap-1" data-testid="honest-expert-evidence">
                    {item.evidenceTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-[var(--jade-border)] bg-[var(--jade-soft)]/45 px-1.5 py-0.5 text-[11px] font-medium text-[var(--jade-ink)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                  <GlossaryText text={item.detailVi} enabled={isPlain} />
                </p>
                <button
                  type="button"
                  onClick={() => onInspectPalace(item.branchIndex)}
                  className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[var(--jade-ink)] underline-offset-2 hover:underline cursor-pointer"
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
            <span>{isPlain ? 'Điểm gãy & vùng cần đề phòng' : 'Sát tinh · Hóa Kỵ · Cát trung tàng Sát'}</span>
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
                {!isPlain && item.evidenceTags && item.evidenceTags.length > 0 && (
                  <div className="mb-1.5 flex flex-wrap gap-1" data-testid="honest-expert-evidence">
                    {item.evidenceTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)]/45 px-1.5 py-0.5 text-[11px] font-medium text-[var(--vermilion-ink)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                  <GlossaryText text={item.detailVi} enabled={isPlain} />
                </p>
                <button
                  type="button"
                  onClick={() => onInspectPalace(item.branchIndex)}
                  className="mt-2 inline-flex min-h-[44px] items-center gap-1 text-xs font-semibold text-[var(--vermilion-ink)] underline-offset-2 hover:underline cursor-pointer"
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

      {/* Zero-PII Calibration Bar */}
      <div
        data-testid="honest-calibration-bar"
        className="mt-4 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="text-[13px] font-semibold text-[var(--ink-deep)]">
            Nhận định này khớp với thực tế của bạn không?
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="calibration-match-btn"
              disabled={submitting || activeSubmission !== null}
              onClick={() => void handleCalibrate('match')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                activeSubmission === 'match'
                  ? 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-deep)] hover:border-[var(--jade-border)] hover:text-[var(--jade-ink)] disabled:opacity-60'
              }`}
            >
              <ThumbsUp size={14} aria-hidden="true" />
              <span>Khớp</span>
            </button>
            <button
              type="button"
              data-testid="calibration-mismatch-btn"
              disabled={submitting || activeSubmission !== null}
              onClick={() => void handleCalibrate('mismatch')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                activeSubmission === 'mismatch'
                  ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-deep)] hover:border-[var(--vermilion-border)] hover:text-[var(--vermilion-ink)] disabled:opacity-60'
              }`}
            >
              <ThumbsDown size={14} aria-hidden="true" />
              <span>Chưa đúng</span>
            </button>
          </div>
        </div>

        {/* Optional quick topic pills */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5" role="group" aria-label="Chọn mảng đối chiếu (tùy chọn)">
          <span className="text-[11.5px] text-[var(--ink-muted)] mr-1">Mảng (tùy chọn):</span>
          {CALIBRATION_TOPICS.map((t) => {
            const isSelected = selectedTopic === t.id;
            const isDone = Boolean(submittedByTopic[t.id]);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedTopic(t.id)}
                className={`inline-flex min-h-[44px] items-center rounded-full border px-3 text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[var(--ink-deep)] bg-[var(--ink-deep)] text-[var(--bg-surface)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]'
                }`}
              >
                {t.label}
                {isDone ? ' ✓' : ''}
              </button>
            );
          })}
        </div>

        {activeSubmission && (
          <p
            data-testid="calibration-confirmation"
            role="status"
            className="mt-2.5 mb-0 text-xs font-medium text-[var(--jade-ink)]"
          >
            Cảm ơn bạn đã đối chiếu! Phản hồi ẩn danh (không lưu họ tên/ngày sinh) đã được ghi nhận.
          </p>
        )}
      </div>

      {/* Grounded Anti-Barnum Disclaimer */}
      <div className="mt-3 flex items-start gap-2 rounded-lg bg-[var(--bg-recessed)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
        <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--ink-muted)]" />
        <p className="m-0">
          Lá số chỉ phản ánh <strong>xu hướng khí chất và các điểm mù dễ lặp lại</strong>, không phải bản án định sẵn. Kết quả thực tế luôn phụ thuộc vào môi trường sống, năng lực rèn luyện và lựa chọn của chính bạn.
        </p>
      </div>
    </section>
  );
}
