import { useState } from 'react';
import { submitRectificationCalibration } from '../../lib/apiClient';
import { BRANCHES_VI } from '../../lib/constants';
import { SHICHEN_TIME_RANGES } from '../../lib/starMetadata';
import type { WebCandidateChartSummary, WebCandidatePosterior } from '../../types/viewModels';
import type {
  ExtendedRectificationViewModel,
  RectificationEvidenceTraceEntry,
  Step2RectificationProps,
} from '../Step2Rectification';
import { getQuestionCopy } from './questionCopy';

export function getFriendlyQuestionCopy(item: {
  questionId: string;
  answerId: string;
  promptVi?: string;
  answerLabelVi?: string;
}): { questionId: string; answerId: string; promptVi: string; answerLabelVi: string } {
  const fallbackPrompt = item.promptVi ?? '';
  const fallbackLabel = item.answerLabelVi ?? '';
  const mapped = getQuestionCopy({
    id: item.questionId,
    category: '',
    categoryLabelVi: '',
    promptVi: fallbackPrompt,
    options: [{ id: item.answerId, labelVi: fallbackLabel }],
  });
  return {
    questionId: item.questionId,
    answerId: item.answerId,
    promptVi: mapped.promptVi,
    answerLabelVi: mapped.options[0]?.labelVi ?? fallbackLabel,
  };
}

function hour(index: number) {
  return `Giờ ${BRANCHES_VI[index]} · ${SHICHEN_TIME_RANGES[index]}`;
}

export function hasSuggestion(vm: ExtendedRectificationViewModel) {
  const best = vm.posteriors.find((row) => row.branchIndex === vm.topBranchIndex);
  return vm.status === 'LOCKED' && !vm.isInconclusive && vm.top1ToTop2Ratio >= 1.5 &&
    !!best && best.probPct > 0 && vm.posteriors.every(
      (row) => row === best || row.probPct < best.probPct,
    );
}

function Calibration({ rectification: vm, rectAnswers, chartSha256, lifeEvents, visible }: Step2RectificationProps & { visible: boolean }) {
  const [selected, setSelected] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  if (!visible) return null;

  async function send() {
    const trueBranch = Number(selected);
    setState('sending');
    try {
      await submitRectificationCalibration({
        predictedBranch: vm.topBranchIndex, trueBranch,
        top1ProbPct: Number(vm.topProbabilityPct.toFixed(2)), askedCount: vm.askedCount,
        answers: rectAnswers?.map(({ questionId, optionId }) => ({ questionId, answerId: optionId }))
          ?? vm.answeredHistory.map(({ questionId, answerId }) => ({ questionId, answerId })),
        lifeEventCategories: lifeEvents?.map((event) => event.category) ?? [],
        headToHeadChoice: vm.headToHeadChoice ?? null,
        isMatch: vm.topBranchIndex === trueBranch, chartSha256,
      });
      setState('sent');
    } catch {
      setState('error');
    }
  }

  return (
    <details data-testid="rectification-calibration-box">
      <summary>Góp ý nếu bạn biết giờ sinh thật</summary>
      <div className="grid gap-3">
        <p>Chỉ gửi khi bạn muốn chia sẻ giờ đã kiểm chứng, kết quả, mã câu trả lời, nhóm sự kiện và mã lá số nếu có.</p>
        <label>Giờ đã kiểm chứng
          <select value={selected} disabled={state === 'sending' || state === 'sent'}
            onChange={(event) => setSelected(event.target.value)}>
            <option value="">Chọn giờ</option>
            {BRANCHES_VI.map((branch, i) => <option key={branch} value={i}>{hour(i)}</option>)}
          </select>
        </label>
        <button type="button" className="vm-btn" disabled={!selected || state === 'sending' || state === 'sent'}
          onClick={send}>Gửi góp ý</button>
        <span role="status">{state === 'sent' ? 'Đã gửi góp ý.' : state === 'sending'
          ? 'Đang gửi…' : state === 'error' ? 'Chưa gửi được. Bạn có thể thử lại.' : ''}</span>
      </div>
    </details>
  );
}

function normalizeBranchToken(raw: string): string {
  return raw
    .trim()
    .replace(/^Giờ\s+/i, '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .trim()
    .toLowerCase();
}

function matchesBranchLabel(entries: readonly string[], branchName: string | null): boolean {
  if (!branchName) return false;
  const target = normalizeBranchToken(branchName);
  return entries.some((item) => normalizeBranchToken(item) === target);
}

interface TopVsRunnerUpSynthesis {
  headingVi: string;
  topBranchName: string;
  runnerUpBranchName: string | null;
  favoringTopCluesVi: string[];
  openUncertaintyCluesVi: string[];
  uncertaintyNoteVi: string | null;
}

export function buildTopVsRunnerUpSynthesis(
  vm: ExtendedRectificationViewModel,
): TopVsRunnerUpSynthesis | null {
  const ranked = [...vm.posteriors]
    .filter((row) => row.probPct > 0)
    .sort((a, b) => b.probPct - a.probPct);
  const topRow = ranked[0] ?? vm.posteriors.find((row) => row.branchIndex === vm.topBranchIndex);
  if (!topRow) return null;

  const topName = BRANCHES_VI[topRow.branchIndex] ?? '';
  const runnerUpRow = ranked.length >= 2 ? ranked[1] : undefined;
  const runnerUpName = runnerUpRow ? (BRANCHES_VI[runnerUpRow.branchIndex] ?? null) : null;
  const headingVi = runnerUpName
    ? `Vì sao giờ ${topName} vượt trội hơn giờ ${runnerUpName}?`
    : `Vì sao hệ thống nghiêng về giờ ${topName}?`;

  const answerLookup = new Map(
    vm.answeredHistory.map((item) => [item.questionId, getFriendlyQuestionCopy(item)]),
  );
  const resolveClueLabel = (entry: RectificationEvidenceTraceEntry): string => {
    const matched = answerLookup.get(entry.questionId);
    return matched?.answerLabelVi || entry.answerLabelVi;
  };

  const favoringTopCluesVi: string[] = [];
  const openUncertaintyCluesVi: string[] = [];

  for (const entry of vm.evidenceTrace ?? []) {
    const label = resolveClueLabel(entry);
    const reason = entry.reasonVi.trim();
    const favorsTop = matchesBranchLabel(entry.favoredBranches, topName);
    const disfavorsTop = matchesBranchLabel(entry.disfavoredBranches, topName);
    const favorsRunnerUp = matchesBranchLabel(entry.favoredBranches, runnerUpName);
    const disfavorsRunnerUp = matchesBranchLabel(entry.disfavoredBranches, runnerUpName);

    if ((favorsTop && !favorsRunnerUp) || (disfavorsRunnerUp && !disfavorsTop)) {
      const comparisonPhrase =
        favorsTop && disfavorsRunnerUp && runnerUpName
          ? `ủng hộ Giờ ${topName} và loại bớt Giờ ${runnerUpName}`
          : favorsTop && runnerUpName
            ? `hợp với Giờ ${topName} hơn Giờ ${runnerUpName}`
            : disfavorsRunnerUp && runnerUpName
              ? `làm giảm khả năng của Giờ ${runnerUpName}`
              : `ủng hộ Giờ ${topName}`;
      favoringTopCluesVi.push(
        reason ? `Dấu hiệu "${label}" ${comparisonPhrase} (${reason}).` : `Dấu hiệu "${label}" ${comparisonPhrase}.`,
      );
    } else if (favorsRunnerUp && !favorsTop && runnerUpName) {
      openUncertaintyCluesVi.push(
        reason
          ? `Dấu hiệu "${label}" lại nghiêng về Giờ ${runnerUpName} (${reason}).`
          : `Dấu hiệu "${label}" lại nghiêng về Giờ ${runnerUpName}.`,
      );
    } else if (disfavorsTop) {
      openUncertaintyCluesVi.push(
        reason
          ? `Dấu hiệu "${label}" làm giảm điểm Giờ ${topName} (${reason}).`
          : `Dấu hiệu "${label}" làm giảm điểm Giờ ${topName}.`,
      );
    } else if (favorsTop && favorsRunnerUp && runnerUpName) {
      openUncertaintyCluesVi.push(
        `Dấu hiệu "${label}" hợp với cả Giờ ${topName} lẫn Giờ ${runnerUpName}, nên chưa tách biệt hoàn toàn hai khung giờ này.`,
      );
    }
  }

  if (favoringTopCluesVi.length === 0 && vm.answeredHistory.length > 0) {
    const sample = getFriendlyQuestionCopy(vm.answeredHistory[0]!);
    favoringTopCluesVi.push(
      runnerUpName
        ? `Tổng hợp các câu trả lời (như "${sample.answerLabelVi}") nghiêng nhẹ về Giờ ${topName} hơn Giờ ${runnerUpName}.`
        : `Tổng hợp các câu trả lời (như "${sample.answerLabelVi}") nghiêng về Giờ ${topName}.`,
    );
  }

  const isLockedClearly = hasSuggestion(vm);
  const ratioText = Number.isFinite(vm.top1ToTop2Ratio)
    ? `${vm.top1ToTop2Ratio.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} lần`
    : null;

  let uncertaintyNoteVi: string | null = null;
  if (!isLockedClearly) {
    uncertaintyNoteVi = runnerUpName
      ? `Chưa chốt cứng giờ sinh vì khoảng cách giữa Giờ ${topName} và Giờ ${runnerUpName} còn gần${ratioText ? ` (${ratioText})` : ''}${openUncertaintyCluesVi.length > 0 ? ' và vẫn còn dấu hiệu chia điểm giữa hai giờ' : ''}. Bạn nên mở mục "So sánh hai khung giờ" để tự đối chiếu với trải nghiệm thật.`
      : `Kết quả hiện chưa đủ độ tách biệt để chốt cứng Giờ ${topName}. Bạn nên đọc phần chung hoặc đối chiếu thêm mốc sự kiện thật.`;
  } else if (runnerUpName && openUncertaintyCluesVi.length > 0) {
    uncertaintyNoteVi = `Dù Giờ ${topName} đang dẫn trước Giờ ${runnerUpName}${ratioText ? ` (${ratioText})` : ''}, vẫn còn một số dấu hiệu giao thoa nên giờ sinh vẫn mang tính ước tính.`;
  }

  return {
    headingVi,
    topBranchName: topName,
    runnerUpBranchName: runnerUpName,
    favoringTopCluesVi,
    openUncertaintyCluesVi,
    uncertaintyNoteVi,
  };
}

function summarizeTraceImpactVi(
  entry: RectificationEvidenceTraceEntry,
  topName: string,
  runnerUpName: string | null,
): string {
  const favorsTop = matchesBranchLabel(entry.favoredBranches, topName);
  const disfavorsTop = matchesBranchLabel(entry.disfavoredBranches, topName);
  const favorsRunner = matchesBranchLabel(entry.favoredBranches, runnerUpName);
  const disfavorsRunner = matchesBranchLabel(entry.disfavoredBranches, runnerUpName);

  if (favorsTop && !favorsRunner) {
    return runnerUpName
      ? `Nghiêng về Giờ ${topName} hơn Giờ ${runnerUpName}`
      : `Ủng hộ Giờ ${topName}`;
  }
  if (favorsRunner && !favorsTop && runnerUpName) {
    return `Nghiêng về Giờ ${runnerUpName}`;
  }
  if (favorsTop && favorsRunner && runnerUpName) {
    return `Hợp cả Giờ ${topName} lẫn Giờ ${runnerUpName}`;
  }
  if (disfavorsRunner && !disfavorsTop && runnerUpName) {
    return `Giảm điểm Giờ ${runnerUpName}`;
  }
  if (disfavorsTop) {
    return `Giảm điểm Giờ ${topName}`;
  }
  if (entry.favoredBranches.length > 0) {
    return `Phù hợp với ${entry.favoredBranches.length} khung giờ ứng viên`;
  }
  return 'Dấu hiệu tham khảo bổ sung';
}

function Evidence({ vm }: { vm: ExtendedRectificationViewModel }) {
  const synthesis = buildTopVsRunnerUpSynthesis(vm);
  const answerLookup = new Map(
    vm.answeredHistory.map((item) => [item.questionId, getFriendlyQuestionCopy(item)]),
  );

  return (
    <div className="grid gap-3" data-testid="rectification-evidence-trace">
      <h3>Căn cứ và câu trả lời</h3>
      {synthesis && (
        <section
          className="vm-rect-why-card"
          data-testid="rectification-why-top-card"
          aria-label={synthesis.headingVi}
        >
          <h4>{synthesis.headingVi}</h4>
          {Number.isFinite(vm.top1ToTop2Ratio) && (
            <p className="vm-rect-why-ratio">
              Mức chênh giữa hai giờ đứng đầu:{' '}
              <strong>
                {vm.top1ToTop2Ratio.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} lần
              </strong>
            </p>
          )}
          {synthesis.favoringTopCluesVi.length > 0 && (
            <div className="vm-rect-why-group">
              <strong className="vm-rect-why-label">Dấu hiệu nghiêng về Giờ {synthesis.topBranchName}:</strong>
              <ul className="vm-rect-why-list">
                {synthesis.favoringTopCluesVi.map((line, idx) => (
                  <li key={`favor-${idx}`}>{line}</li>
                ))}
              </ul>
            </div>
          )}
          {synthesis.openUncertaintyCluesVi.length > 0 && (
            <div className="vm-rect-why-group">
              <strong className="vm-rect-why-label">Điểm vẫn còn giao thoa / cần cân nhắc:</strong>
              <ul className="vm-rect-why-list">
                {synthesis.openUncertaintyCluesVi.map((line, idx) => (
                  <li key={`open-${idx}`}>{line}</li>
                ))}
              </ul>
            </div>
          )}
          {synthesis.uncertaintyNoteVi && (
            <p className="vm-rect-why-uncertainty" data-testid="rectification-uncertainty-note">
              {synthesis.uncertaintyNoteVi}
            </p>
          )}
        </section>
      )}
      {vm.answeredHistory.map((item) => {
        const friendly = getFriendlyQuestionCopy(item);
        return (
          <p key={item.questionId}>{friendly.promptVi} <strong>{friendly.answerLabelVi}</strong></p>
        );
      })}
      {vm.evidenceTrace && vm.evidenceTrace.length > 0 && synthesis && (
        <div className="grid gap-2">
          {vm.evidenceTrace.map((entry, index) => {
            const friendlyLabel = answerLookup.get(entry.questionId)?.answerLabelVi || entry.answerLabelVi;
            const impactText = summarizeTraceImpactVi(
              entry,
              synthesis.topBranchName,
              synthesis.runnerUpBranchName,
            );
            return (
              <article key={entry.questionId + index}>
                <div className="vm-rect-clue-head">
                  <strong>{friendlyLabel}</strong>
                  <span className="vm-rect-clue-chip">{impactText}</span>
                </div>
                <p>{entry.reasonVi}</p>
                {(entry.favoredBranches.length > 0 || entry.disfavoredBranches.length > 0) && (
                  <p className="vm-rect-clue-branches">
                    {entry.favoredBranches.length > 0 ? `Tăng điểm: ${entry.favoredBranches.join(', ')}` : ''}
                    {entry.favoredBranches.length > 0 && entry.disfavoredBranches.length > 0 ? ' · ' : ''}
                    {entry.disfavoredBranches.length > 0 ? `Giảm điểm: ${entry.disfavoredBranches.join(', ')}` : ''}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface CandidateDiffFlags {
  menh: boolean;
  than: boolean;
  cuc: boolean;
  quanLoc: boolean;
  taiBach: boolean;
  phuThe: boolean;
  hourPillar: boolean;
  diffCount: number;
}

export function computeCandidateDiffFlags(
  chartA: WebCandidateChartSummary | undefined,
  chartB: WebCandidateChartSummary | undefined,
): CandidateDiffFlags | null {
  if (!chartA || !chartB) return null;
  const norm = (s: string) => s.trim();
  const menh = norm(chartA.menhMajorsVi) !== norm(chartB.menhMajorsVi);
  const than = norm(chartA.thanPalaceNameVi) !== norm(chartB.thanPalaceNameVi);
  const cuc = norm(chartA.cucNameVi) !== norm(chartB.cucNameVi);
  const quanLoc = norm(chartA.quanLocMajorsVi) !== norm(chartB.quanLocMajorsVi);
  const taiBach = norm(chartA.taiBachMajorsVi) !== norm(chartB.taiBachMajorsVi);
  const phuThe = norm(chartA.phuTheMajorsVi) !== norm(chartB.phuTheMajorsVi);
  const hourPillar =
    norm(chartA.hourPillarVi) !== norm(chartB.hourPillarVi) ||
    norm(chartA.hourTenGodVi) !== norm(chartB.hourTenGodVi);
  const diffCount = [menh, than, cuc, quanLoc, taiBach, phuThe, hourPillar].filter(Boolean).length;
  return { menh, than, cuc, quanLoc, taiBach, phuThe, hourPillar, diffCount };
}

export function Result(props: Step2RectificationProps) {
  const { rectification: vm, onManualLockBranch } = props;
  const [compare, setCompare] = useState(false);
  const [all, setAll] = useState(false);
  const [evidence, setEvidence] = useState(false);
  const ranked = vm.posteriors.filter((row) => row.probPct > 0).sort((a, b) => b.probPct - a.probPct);
  // Do not break a tie at the second position by arbitrary calendar order.
  const pair = ranked.length >= 2 && ranked[1]!.probPct > (ranked[2]?.probPct ?? 0);
  const verified = vm.status === 'HOSPITAL_VERIFIED';
  const dateFirst = (props.hourCertaintyMode ?? vm.hourCertaintyMode ?? 'UNKNOWN') === 'UNKNOWN';
  const suggested = hasSuggestion(vm);
  const readGeneral = props.onReadGeneral ?? props.onProceedStep3;

  const suggestion = (
    <>
      <strong>{hour(vm.topBranchIndex)}</strong>
      <p>Bài đối chiếu nghiêng về khung giờ này. Giờ sinh vẫn là ước tính.</p>
      <button type="button" className="vm-btn" onClick={() => onManualLockBranch(vm.topBranchIndex, 'estimated')}>
        Dùng giờ {BRANCHES_VI[vm.topBranchIndex]}
      </button>
    </>
  );

  const top2Diff = pair
    ? computeCandidateDiffFlags(
        vm.candidateSummaries?.find((item) => item.branchIndex === ranked[0]!.branchIndex),
        vm.candidateSummaries?.find((item) => item.branchIndex === ranked[1]!.branchIndex),
      )
    : null;

  function renderFieldRow(key: string, text: string, isDiff: boolean) {
    return (
      <p
        key={key}
        className={isDiff ? 'vm-rect-diff-row is-diff' : 'vm-rect-diff-row'}
        data-diff={isDiff ? 'true' : undefined}
      >
        <span>{text}</span>
        {isDiff && <span className="vm-rect-diff-badge">Khác biệt</span>}
      </p>
    );
  }

  function candidate(row: WebCandidatePosterior, detailed: boolean, diffFlags: CandidateDiffFlags | null = null) {
    const i = row.branchIndex;
    const chart = vm.candidateSummaries?.find((item) => item.branchIndex === i);
    return (
      <article key={i} data-testid={detailed ? `twelve-hour-row-${i}` : `top-candidate-card-${i}`}>
        <strong>{hour(i)}</strong>
        {detailed && <span>Điểm tương đối · {row.probPct.toFixed(1)}%</span>}
        {chart && (
          <div className="vm-rect-card-fields">
            {renderFieldRow('menh', `Chính tinh Mệnh · ${chart.menhMajorsVi}`, Boolean(diffFlags?.menh))}
            {renderFieldRow('than', `Thân cư ${chart.thanPalaceNameVi}`, Boolean(diffFlags?.than))}
            {renderFieldRow('cuc', `Cục · ${chart.cucNameVi}`, Boolean(diffFlags?.cuc))}
            {renderFieldRow('quanLoc', `Quan Lộc · ${chart.quanLocMajorsVi}`, Boolean(diffFlags?.quanLoc))}
            {renderFieldRow('taiBach', `Tài Bạch · ${chart.taiBachMajorsVi}`, Boolean(diffFlags?.taiBach))}
            {renderFieldRow('phuThe', `Phu Thê · ${chart.phuTheMajorsVi}`, Boolean(diffFlags?.phuThe))}
            {renderFieldRow(
              'hourPillar',
              `Trụ giờ · ${chart.hourPillarVi} · ${chart.hourTenGodVi}`,
              Boolean(diffFlags?.hourPillar),
            )}
          </div>
        )}
        <button type="button" className="vm-btn mt-auto" data-testid={detailed ? undefined : `open-candidate-chart-${i}`}
          onClick={() => onManualLockBranch(i, detailed ? 'manual' : 'estimated')}>Dùng giờ {BRANCHES_VI[i]}</button>
      </article>
    );
  }

  return (
    <>
      {verified ? (
        <>
          <strong>{hour(vm.topBranchIndex)}</strong>
          <p>{(props.timeMode ?? vm.timeMode) === 'true-solar' ? 'Đã quy đổi theo Giờ Mặt Trời thật.' : 'Theo Giờ Đồng Hồ.'}</p>
          <button type="button" className="vm-btn vm-btn-primary" onClick={props.onProceedStep3}>Xem lá số</button>
        </>
      ) : suggested && !dateFirst ? suggestion : (
        <>
          {!suggested && <p data-testid="rectification-inconclusive-notice">
            Các câu trả lời chưa giúp phân biệt rõ các khung giờ. Bạn có thể đọc những điểm chung mà không cần chọn giờ.
          </p>}
          <button type="button" className="vm-btn vm-btn-primary" onClick={readGeneral}>
            Đọc phần chung
          </button>
          {suggested && (
            <details>
              <summary>Xem khung giờ tham khảo</summary>
              <div className="grid gap-2">{suggestion}</div>
            </details>
          )}
        </>
      )}
      {pair && (
        <button type="button" className="vm-btn" aria-expanded={compare} onClick={() => setCompare(!compare)}>
          {compare ? 'Thu gọn so sánh' : 'So sánh hai khung giờ'}
        </button>
      )}
      {compare && pair && (
        <div data-testid="top-candidates-comparison-grid" className="grid gap-3 sm:grid-cols-2">
          {top2Diff && top2Diff.diffCount > 0 && (
            <p
              className="sm:col-span-2 vm-rect-diff-legend"
              data-testid="top-candidates-diff-summary"
            >
              Có <strong>{top2Diff.diffCount}</strong> điểm khác biệt giữa Giờ{' '}
              {BRANCHES_VI[ranked[0]!.branchIndex]} và Giờ {BRANCHES_VI[ranked[1]!.branchIndex]} (được
              đánh dấu nhãn <span className="vm-rect-diff-badge">Khác biệt</span>).
            </p>
          )}
          {ranked.slice(0, 2).map((row) => candidate(row, false, top2Diff))}
        </div>
      )}
      <button type="button" className="vm-btn" aria-expanded={evidence} onClick={() => setEvidence(!evidence)}>
        {evidence ? 'Thu gọn chi tiết' : 'Xem chi tiết đối chiếu'}
      </button>
      {evidence && <Evidence vm={vm} />}
      <Calibration {...props} visible={evidence} />
      <button type="button" className="vm-btn" data-testid="toggle-12-hour-table-btn" aria-expanded={all}
        onClick={() => setAll(!all)}>
        {all ? 'Thu gọn 12 khung giờ' : 'Tự chọn trong 12 khung giờ'}
      </button>
      {all && (
        <div data-testid="all-12-hours-accordion-body" className="grid gap-3 sm:grid-cols-2">
          <p className="sm:col-span-2">Điểm chỉ để so sánh giữa các khung giờ, không cho biết độ chính xác.</p>
          {[...vm.posteriors].sort((a, b) => a.branchIndex - b.branchIndex).map((row) => candidate(row, true))}
        </div>
      )}
    </>
  );
}
