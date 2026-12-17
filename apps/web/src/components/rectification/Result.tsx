import { useState } from 'react';
import { submitRectificationCalibration } from '../../lib/apiClient';
import { BRANCHES_VI } from '../../lib/constants';
import { SHICHEN_TIME_RANGES } from '../../lib/starMetadata';
import type { WebCandidatePosterior } from '../../types/viewModels';
import type { ExtendedRectificationViewModel, Step2RectificationProps } from '../Step2Rectification';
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

function Evidence({ vm }: { vm: ExtendedRectificationViewModel }) {
  return (
    <div className="grid gap-3" data-testid="rectification-evidence-trace">
      <h3>Căn cứ và câu trả lời</h3>
      {Number.isFinite(vm.top1ToTop2Ratio) && (
        <p>Tỷ lệ điểm giữa hai giờ đứng đầu · {vm.top1ToTop2Ratio.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} lần</p>
      )}
      {vm.answeredHistory.map((item) => {
        const friendly = getFriendlyQuestionCopy(item);
        return (
          <p key={item.questionId}>{friendly.promptVi} <strong>{friendly.answerLabelVi}</strong></p>
        );
      })}
      {vm.evidenceTrace?.map((entry, index) => (
        <article key={entry.questionId + index}>
          <strong>{entry.answerLabelVi}</strong>
          <p>{entry.reasonVi}</p>
          {entry.favoredBranches.length > 0 && <p>Tăng điểm: {entry.favoredBranches.join(', ')}</p>}
          {entry.disfavoredBranches.length > 0 && <p>Giảm điểm: {entry.disfavoredBranches.join(', ')}</p>}
        </article>
      ))}
    </div>
  );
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

  function candidate(row: WebCandidatePosterior, detailed: boolean) {
    const i = row.branchIndex;
    const chart = vm.candidateSummaries?.find((item) => item.branchIndex === i);
    return (
      <article key={i} data-testid={detailed ? `twelve-hour-row-${i}` : `top-candidate-card-${i}`}>
        <strong>{hour(i)}</strong>
        {detailed && <span>Điểm tương đối · {row.probPct.toFixed(1)}%</span>}
        {chart && (
          <div>
            <p>Chính tinh Mệnh · {chart.menhMajorsVi}</p>
            <p>Thân cư {chart.thanPalaceNameVi} · {chart.cucNameVi}</p>
            <p>Quan Lộc · {chart.quanLocMajorsVi}</p>
            <p>Tài Bạch · {chart.taiBachMajorsVi}</p>
            <p>Phu Thê · {chart.phuTheMajorsVi}</p>
            <p>Trụ giờ · {chart.hourPillarVi} · {chart.hourTenGodVi}</p>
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
          {ranked.slice(0, 2).map((row) => candidate(row, false))}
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
