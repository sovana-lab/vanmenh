import { m } from 'motion/react';
import { ArrowRight, Check, CircleDot, RotateCcw, Scale, Stamp } from 'lucide-react';
import { BRANCHES_VI } from '../lib/constants';
import { sacredAudio } from '../lib/sacredAudio';
import { SHICHEN_TIME_RANGES } from '../lib/starMetadata';
import type { BirthTimeCertaintyMode, WebRectificationViewModel } from '../types/viewModels';

interface Step2RectificationProps {
  rectification: WebRectificationViewModel;
  userAge: number;
  birthInputBranch: number;
  hourCertaintyMode?: BirthTimeCertaintyMode;
  showScholarlyXRay?: boolean;
  onAnswerQuestion: (questionId: string, optionId: string) => void;
  onConfirmHospitalHour: () => void;
  onManualLockBranch: (branchIndex: number) => void;
  onResetRectification: () => void;
  onProceedStep3: () => void;
}

export function Step2Rectification({
  rectification,
  userAge,
  birthInputBranch,
  hourCertaintyMode,
  showScholarlyXRay = false,
  onAnswerQuestion,
  onConfirmHospitalHour,
  onManualLockBranch,
  onResetRectification,
  onProceedStep3,
}: Step2RectificationProps) {
  const effectiveMode = hourCertaintyMode ?? rectification.hourCertaintyMode ?? 'EXACT_TIME';

  const entropyReductionPct =
    rectification.initialEntropyBits > 0
      ? Math.max(
          0,
          Math.min(
            100,
            ((rectification.initialEntropyBits - rectification.entropyBits) /
              rectification.initialEntropyBits) *
              100,
          ),
        )
      : 100;

  const modeSubtitle =
    effectiveMode === 'UNKNOWN'
      ? `Đối chiếu các dấu ấn cuộc đời ở độ tuổi ${userAge} để ánh đèn sinh thần tự hội tụ về đúng 1 trong 12 khung giờ của ngày sinh.`
      : effectiveMode === 'TIME_WINDOW'
        ? `Thu hẹp từ khoảng buổi gia đình còn nhớ về đúng khung giờ sinh chuẩn xác qua các mốc thực tế ở tuổi ${userAge}.`
        : `Kiểm chứng lại giờ sinh đã khắc với trải nghiệm đời sống thực tế ở tuổi ${userAge} để đảm bảo tinh bàn không lệch cung.`;

  const isSealLocked =
    rectification.status === 'LOCKED' || rectification.status === 'HOSPITAL_VERIFIED';

  return (
    <div className="vm-grid-2col">
      {/* Left Column: Question Card */}
      <section className="vm-card" aria-labelledby="step2-question-heading">
        <div className="vm-card-header">
          <div>
            <span className="vm-section-index">KHẢO GIỜ SINH THẦN · ĐỐI CHIẾU THỰC NGHIỆM</span>
            <h2 id="step2-question-heading" className="vm-section-title" style={{ marginTop: '0.2rem' }}>
              {effectiveMode === 'UNKNOWN'
                ? 'Tìm Lại Giờ Sinh Qua Các Mốc Cuộc Đời'
                : effectiveMode === 'TIME_WINDOW'
                  ? 'Chọn Khung Giờ Đúng Trong Buổi Sinh'
                  : 'Kiểm Tra Lại Giờ Sinh Đã Nhập'}
            </h2>
            <p className="vm-subtitle">{modeSubtitle}</p>
          </div>
          <span className="vm-badge">
            {rectification.status === 'IN_PROGRESS'
              ? `Câu ${Math.min(rectification.askedCount + 1, rectification.maxQuestions)} / ${rectification.maxQuestions}`
              : `Đã xong ${rectification.answeredHistory.length} / ${rectification.maxQuestions} câu`}
          </span>
        </div>

        {/* Status Callout when LOCKED / HOSPITAL_VERIFIED / INVARIANT_INTERSECTION */}
        {rectification.status === 'LOCKED' && (
          <div className="vm-callout" style={{ marginBottom: '1rem', background: 'var(--elem-moc-bg)' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontWeight: 700,
                  color: 'var(--elem-moc)',
                  fontSize: '0.9375rem',
                }}
              >
                <Check size={16} strokeWidth={1.5} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>
                  ĐÃ CHỐT GIỜ SINH PHÙ HỢP NHẤT: GIỜ {BRANCHES_VI[rectification.topBranchIndex]?.toUpperCase()} (
                  {SHICHEN_TIME_RANGES[rectification.topBranchIndex]})
                </span>
              </div>
              <m.div
                className="vm-seal-stamp"
                initial={{ scale: 1.08, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <Stamp size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>ĐÃ CHỐT GIỜ SINH</span>
              </m.div>
            </div>
            <p style={{ margin: '0.45rem 0 0.75rem', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
              Độ phù hợp đạt <strong>{rectification.topProbabilityPct.toFixed(1)}%</strong> — cao hơn rõ rệt (gấp{' '}
              <strong>{rectification.top1ToTop2Ratio.toFixed(1)} lần</strong>) so với các khung giờ còn lại.
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="vm-btn vm-btn-primary" onClick={onProceedStep3}>
                <span>Xem lá số &amp; luận giải ngay</span>
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button type="button" className="vm-btn vm-btn-sm" onClick={onResetRectification}>
                <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Trả lời lại từ đầu</span>
              </button>
            </div>
          </div>
        )}

        {rectification.status === 'HOSPITAL_VERIFIED' && (
          <div className="vm-callout" style={{ marginBottom: '1rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontWeight: 700,
                  color: 'var(--ink-deep)',
                  fontSize: '0.9375rem',
                }}
              >
                <Check size={16} strokeWidth={1.5} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>
                  ĐÃ XÁC NHẬN GIỜ SINH: GIỜ {BRANCHES_VI[rectification.topBranchIndex]?.toUpperCase()}
                </span>
              </div>
              <m.div
                className="vm-seal-stamp"
                initial={{ scale: 1.08, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <Stamp size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>ĐÃ CHỐT GIỜ SINH</span>
              </m.div>
            </div>
            <p style={{ margin: '0.45rem 0 0.75rem', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
              Giữ nguyên giờ sinh bạn đã nhập (đã quy đổi theo giờ Mặt Trời tại nơi sinh).
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="vm-btn vm-btn-primary" onClick={onProceedStep3}>
                <span>Xem lá số &amp; luận giải ngay</span>
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button type="button" className="vm-btn vm-btn-sm" onClick={onResetRectification}>
                <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Thử kiểm tra lại bằng câu hỏi</span>
              </button>
            </div>
          </div>
        )}

        {rectification.status === 'INVARIANT_INTERSECTION' && (
          <div className="vm-callout vm-callout-gold" style={{ marginBottom: '1rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontWeight: 700,
                color: 'var(--astral-gold-ink)',
                fontSize: '0.9375rem',
              }}
            >
              <Scale size={16} strokeWidth={1.5} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>TỔNG HỢP NHỮNG ĐIỂM CHUNG CHẮC CHẮN</span>
            </div>
            <p style={{ margin: '0.4rem 0 0.75rem', fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
              {rectification.invariantSummaryVi ??
                'Dù còn vài khung giờ có thể đúng, những nhận định dưới đây đều đúng chung trên tất cả các khung giờ đó.'}
            </p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button type="button" className="vm-btn vm-btn-primary" onClick={onProceedStep3}>
                <span>Xem phần luận giải chung</span>
                <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button type="button" className="vm-btn vm-btn-sm" onClick={onResetRectification}>
                <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Trả lời lại từ đầu</span>
              </button>
            </div>
          </div>
        )}

        {/* Active Question Block */}
        {rectification.status === 'IN_PROGRESS' && rectification.nextQuestion && (
          <div
            style={{
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-fine)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                marginBottom: '0.5rem',
                flexWrap: 'wrap',
              }}
            >
              <span className="vm-badge vm-badge-vermilion">
                {rectification.nextQuestion.categoryLabelVi}
              </span>
              {showScholarlyXRay && (
                <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  Mã câu hỏi: {rectification.nextQuestion.id}
                </span>
              )}
            </div>

            <h3 style={{ margin: '0.4rem 0 0.9rem', fontSize: '1.125rem', lineHeight: 1.5, color: 'var(--ink-deep)' }}>
              {rectification.nextQuestion.promptVi}
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {rectification.nextQuestion.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="vm-btn"
                  style={{
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    padding: '0.75rem 0.95rem',
                    fontWeight: 500,
                    background: 'var(--bg-surface)',
                  }}
                  onClick={() => {
                    sacredAudio.playWoodblockTap();
                    onAnswerQuestion(rectification.nextQuestion!.id, opt.id);
                  }}
                >
                  <CircleDot
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    style={{ flexShrink: 0, color: 'var(--vermilion-anchor)' }}
                  />
                  <span>{opt.labelVi}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Skip (EXACT_TIME only) & Reset Action (only while IN_PROGRESS; completed callouts already expose reset) */}
        {(effectiveMode === 'EXACT_TIME' ||
          (rectification.status === 'IN_PROGRESS' && rectification.answeredHistory.length > 0)) && (
          <div
            style={{
              marginTop: '1rem',
              paddingTop: '0.85rem',
              borderTop: '1px dashed var(--border-fine)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            {effectiveMode === 'EXACT_TIME' && (
              <button type="button" className="vm-btn vm-btn-sm" onClick={onConfirmHospitalHour}>
                Bỏ qua, tôi đã chắc chắn giờ sinh (Giờ {BRANCHES_VI[birthInputBranch]})
              </button>
            )}

            {rectification.status === 'IN_PROGRESS' && rectification.answeredHistory.length > 0 && (
              <button type="button" className="vm-btn vm-btn-sm" onClick={onResetRectification}>
                <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Đặt lại câu trả lời ({rectification.answeredHistory.length})</span>
              </button>
            )}
          </div>
        )}

        {/* Answered History Log */}
        {rectification.answeredHistory.length > 0 && (
          <div style={{ marginTop: '0.9rem', fontSize: '0.875rem', color: 'var(--ink-muted)' }}>
            <strong>Các câu bạn đã trả lời:</strong>
            <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.15rem' }}>
              {rectification.answeredHistory.map((h) => (
                <li key={h.questionId} style={{ marginBottom: '0.25rem' }}>
                  <span>{h.promptVi}</span>
                  <ArrowRight
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    style={{ display: 'inline', verticalAlign: 'text-bottom', marginInline: '0.3rem' }}
                  />
                  <strong style={{ color: 'var(--ink-deep)' }}>{h.answerLabelVi}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Right Column: Live Convergence Meter & Candidate Posterior Bars */}
      <section className="vm-card" aria-labelledby="step2-bayes-heading">
        <div className="vm-card-header">
          <div>
            <span className="vm-section-index">HỘI TỤ 12 ĐÈN DẦU SINH THẦN</span>
            <h2 id="step2-bayes-heading" className="vm-section-title" style={{ marginTop: '0.2rem' }}>
              Khả năng đúng cao nhất:{' '}
              <span className="mono" style={{ color: 'var(--vermilion-ink)' }}>
                {rectification.topProbabilityPct.toFixed(1)}%
              </span>
            </h2>
            <p className="vm-subtitle">
              Hệ thống tự chốt khi một khung giờ đạt &ge; 80.0% và vượt trội so với các khung giờ khác.
            </p>
          </div>
          {isSealLocked ? (
            <m.div
              className="vm-seal-stamp"
              initial={{ scale: 1.08, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <Stamp size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>ĐÃ RÕ {entropyReductionPct.toFixed(0)}%</span>
            </m.div>
          ) : (
            <span className="vm-badge vm-badge-vermilion">
              <Scale size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>ĐÃ RÕ {entropyReductionPct.toFixed(0)}%</span>
            </span>
          )}
        </div>

        {/* Posterior Distribution across Candidate Shichen */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          {rectification.posteriors.map((cand) => {
            const isLockedWinner = isSealLocked && cand.isTop;
            return (
              <div
                key={cand.branchIndex}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(92px, auto) 1fr 56px auto',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.875rem',
                  padding: '0.3rem 0.45rem',
                  borderRadius: 'var(--radius-xs)',
                  background: isLockedWinner
                    ? 'var(--elem-moc-bg)'
                    : cand.isTop
                      ? 'var(--vermilion-soft)'
                      : 'transparent',
                }}
              >
                <span className="mono" style={{ fontSize: '0.75rem', fontWeight: cand.isTop ? 700 : 500 }}>
                  {cand.branchVi} ({cand.timeRangeLabel.slice(0, 5)})
                </span>

                <div
                  style={{
                    height: '8px',
                    background: 'var(--bg-recessed)',
                    borderRadius: 'var(--radius-xs)',
                    overflow: 'hidden',
                  }}
                >
                  <m.div
                    style={{
                      width: '100%',
                      height: '100%',
                      transformOrigin: 'left center',
                      background: isLockedWinner
                        ? 'var(--elem-moc)'
                        : cand.isTop
                          ? 'var(--vermilion-anchor)'
                          : 'var(--ink-muted)',
                    }}
                    initial={false}
                    animate={{ scaleX: Math.max(0.02, Math.min(1, cand.probPct / 100)) }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>

                <span className="mono" style={{ fontSize: '0.75rem', textAlign: 'right', fontWeight: cand.isTop ? 700 : 500 }}>
                  {cand.probPct.toFixed(1)}%
                </span>

                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{
                    minHeight: '44px',
                    minWidth: '58px',
                    padding: '0.35rem 0.65rem',
                    fontSize: '0.75rem',
                  }}
                  title={`Chọn trực tiếp Giờ ${cand.branchVi}`}
                  onClick={() => {
                    sacredAudio.playSealImpact();
                    onManualLockBranch(cand.branchIndex);
                  }}
                >
                  Chọn
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
