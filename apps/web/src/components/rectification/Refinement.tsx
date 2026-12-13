import { useState } from 'react';
import type { RectificationLifeEventCategory } from '../../types/viewModels';
import type { Step2RectificationProps } from '../Step2Rectification';

const labels: Record<RectificationLifeEventCategory, string> = {
  RELOCATION: 'Chuyển nhà, xa quê',
  CAREER_EXAM: 'Thi cử, công việc',
  FINANCE_LOSS: 'Mất mát tiền bạc',
  RELATIONSHIP: 'Tình cảm, hôn nhân',
  HEALTH_ACCIDENT: 'Sức khỏe, tai nạn',
};

export function Refinement({
  userAge, lifeEvents = [], onLifeEventsChange, onHeadToHeadChoice, rectification, onFinish,
}: Step2RectificationProps & { onFinish: () => void }) {
  const currentYear = new Date().getFullYear();
  const earliest = Math.max(1900, currentYear - userAge);
  const [draft, setDraft] = useState('');
  const [category, setCategory] = useState<RectificationLifeEventCategory>('CAREER_EXAM');
  const year = Number(draft);
  const valid = /^\d{4}$/.test(draft) && year >= earliest && year <= currentYear;
  const duplicate = lifeEvents.some((event) => event.category === category && event.year === year);
  const challenge = rectification.headToHeadChallenge;

  return (
    <>
      {onLifeEventsChange && (
        <div className="grid gap-3" data-testid="rectification-life-events-details">
          <p>Nếu nhớ rõ năm, bạn có thể thêm tối đa 3 mốc trong đời.</p>
          <div className="flex flex-wrap gap-3">
            <label>Năm
              <input inputMode="numeric" maxLength={4} value={draft} placeholder="Ví dụ 2019"
                data-testid="life-event-year-input"
                onChange={(event) => setDraft(event.target.value)} />
            </label>
            <label>Sự kiện
              <select value={category} data-testid="life-event-category-select"
                onChange={(event) => setCategory(event.target.value as RectificationLifeEventCategory)}>
                {Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          </div>
          {draft && !valid && <p role="status">Nhập năm từ {earliest} đến {currentYear}.</p>}
          {duplicate && <p role="status">Bạn đã thêm mốc này.</p>}
          <button className="vm-btn" type="button" data-testid="life-event-add-btn"
            disabled={!valid || duplicate || lifeEvents.length >= 3}
            onClick={() => {
              onLifeEventsChange([...lifeEvents, { year, category }]);
              setDraft('');
            }}>
            Thêm mốc
          </button>
          {lifeEvents.map((event, i) => (
            <div key={event.year + event.category} className="flex items-center justify-between gap-2"
              data-testid="life-event-item">
              <span>{event.year} · {labels[event.category]}</span>
              <button type="button" className="vm-btn" data-testid="life-event-remove-btn"
                aria-label={`Bỏ mốc ${labels[event.category]} năm ${event.year}`}
                onClick={() => onLifeEventsChange(lifeEvents.filter((_, index) => i !== index))}>
                Bỏ
              </button>
            </div>
          ))}
        </div>
      )}
      {onHeadToHeadChoice && challenge ? (
        <div className="grid gap-3" data-testid="rectification-head-to-head">
          <h3>Mô tả nào gần với bạn hơn?</h3>
          <p>Đây là câu cuối. Sau khi chọn, bạn sẽ thấy kết quả.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {[challenge.optionA, challenge.optionB].map((option) => (
              <article key={option.label} data-testid={`head-to-head-card-${option.label}`}>
                <strong>Chân dung {option.label}</strong>
                <p>{option.strengthsVi.join(' ')}</p>
                <p>{option.shadowWeaknessesVi.join(' ')}</p>
                <p>{option.lifeContextVi}</p>
                <button type="button" className="vm-btn mt-auto"
                  data-testid={`head-to-head-choose-${option.label}`}
                  onClick={() => onHeadToHeadChoice(option.label, challenge.id)}>
                  Chọn {option.label}
                </button>
              </article>
            ))}
          </div>
          <button type="button" className="vm-btn" data-testid="head-to-head-choose-UNSURE"
            onClick={() => onHeadToHeadChoice('UNSURE', challenge.id)}>
            Chưa rõ, xem kết quả
          </button>
        </div>
      ) : (
        <button type="button" className="vm-btn vm-btn-primary" onClick={onFinish}>Xem kết quả</button>
      )}
    </>
  );
}
