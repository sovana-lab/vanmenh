import { describe, expect, it } from 'vitest';
import bank from '../../../rectification-bank/question_bank.json';
import { getQuestionCopy } from '../src/components/rectification/questionCopy';
import type { WebRectificationQuestion } from '../src/types/viewModels';

// Only the test reads the bank. The browser receives question and option IDs via the API.
const questions = bank.map(({ id, category, promptVi, options }): WebRectificationQuestion => ({
  id,
  category: category as WebRectificationQuestion['category'],
  categoryLabelVi: 'Nhóm câu hỏi',
  promptVi,
  options,
}));

describe('Birth time questionnaire copy', () => {
  it('covers every prompt and option across all four cohorts, regardless of order', () => {
    expect(questions).toHaveLength(96);
    for (const question of questions) {
      const original = structuredClone(question);
      const copy = getQuestionCopy(question);
      expect(question).toEqual(original);
      expect(copy).toEqual({
        ...original,
        promptVi: expect.any(String),
        options: original.options.map(option => ({ ...option, labelVi: expect.any(String) })),
      });
      expect(copy.promptVi, question.id).not.toBe(original.promptVi);
      expect(copy.promptVi).toMatch(/^.{1,100}\?$/u);
      expect(new Set(copy.options.map(option => option.labelVi)).size).toBe(copy.options.length);
      copy.options.forEach(({ id, labelVi }, index) => {
        expect(labelVi, id).not.toBe(original.options[index].labelVi);
        expect(labelVi, id).toMatch(/^\S.{0,84}\S$/u);
      });
      expect(getQuestionCopy({ ...question, options: [...question.options].reverse() }).options)
        .toEqual([...copy.options].reverse());
    }
  });

  it('distinguishes balance, uncertainty and absence of a physical mark', () => {
    const last = (id: string) => getQuestionCopy(questions.find(q => q.id === id)!).options.at(-1)?.labelVi;
    expect(last('RB-2540-01')).toMatch(/cân bằng|ngang nhau/i);
    expect(last('RB-41P-01')).toMatch(/cân bằng|ngang nhau/i);
    expect(last('RB-1824-01')).toMatch(/chưa rõ/i);
    expect(last('RB-U18-13')).toMatch(/hai bên/i);
    expect(last('RB-U18-14')).toMatch(/khỏe|ổn định/i);
  });

  it.each([
    ['RB-U18-07', 'U18_Q7_B', 'ít nhất 4 tuổi'],
    ['RB-1824-10', 'Y18_Q10_C', 'hơn 1 năm'],
    ['RB-2540-19', 'M25_Q19_C', 'ít nhất 30 km'],
    ['RB-41P-08', 'S41_Q8_A', 'trên 15 năm'],
    ['RB-41P-09', 'S41_Q9_B', 'trước khi tôi tròn 30 tuổi'],
  ])('keeps the boundary in %s / %s', (id, optionId, threshold) => {
    const copy = getQuestionCopy(questions.find(q => q.id === id)!);
    expect(copy.options.find(option => option.id === optionId)?.labelVi).toContain(threshold);
  });

  it('retains server wording for unfamiliar IDs', () => {
    const unknown = { ...questions[0], id: 'future' };
    expect(getQuestionCopy(unknown)).toEqual(unknown);
    const extra = { id: 'future_A', labelVi: 'Một lựa chọn khác' };
    const revised = { ...questions[0], options: [...questions[0].options, extra] };
    expect(getQuestionCopy(revised).options.at(-1)).toEqual(extra);
  });
});
