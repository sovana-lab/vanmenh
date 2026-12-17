import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { NumerologyConvergenceCard } from '../src/components/NumerologyConvergenceCard';
import type { WebConvergenceViewModel, WebNumerologyViewModel } from '../src/types/viewModels';

const MOCK_NUMEROLOGY: WebNumerologyViewModel = {
  normalizedName: 'TRANMINHQUAN',
  lifePath: 5,
  lifePathBase: 5,
  expression: 7,
  soulUrge: 6,
  personality: 1,
  birthday: 3,
  personalYear: 6,
  chaldeanExpression: 4,
  chaldeanCompound: 40,
  solarSignVi: 'Bạch Dương',
  solarElementVi: 'Lửa',
  pinnacles: [
    { index: 1, number: 6, startAge: 0, endAge: 31, isActive: true, themeVi: 'Mở rộng giao tiếp và học hỏi.' },
    { index: 2, number: 8, startAge: 32, endAge: 40, isActive: false, themeVi: 'Sáng tạo bền vững.' },
    { index: 3, number: 5, startAge: 41, endAge: 49, isActive: false, themeVi: 'Gắn kết gia đình.' },
    { index: 4, number: 9, startAge: 50, endAge: null, isActive: false, themeVi: 'Đào sâu chiêm nghiệm.' },
  ],
  challenges: [
    { index: 1, number: 2, themeVi: 'Rèn kỷ luật.' },
    { index: 2, number: 3, themeVi: 'Tránh cứng nhắc.' },
    { index: 3, number: 1, themeVi: 'Cân bằng đa chiều.' },
    { index: 4, number: 1, themeVi: 'Giữ tâm thế vững.' },
  ],
  karmicDebts: ['14/5'],
  lifePathThemeVi: 'Linh hoạt & Khám phá — Nhạy bén biến đổi.',
  personalYearThemeVi: 'Năm 6 · Củng cố trách nhiệm và nền tảng gia đình.',
};

const MOCK_CONVERGENCE: WebConvergenceViewModel = {
  alignmentScore: 84,
  headlineVi: 'Độ hội tụ 84/100 · Chủ đạo 5 × Giáp Mộc × Thái Dương',
  pillars: {
    tuViVi: 'Mệnh Thái Dương · Hỏa Lục Cục · ĐH Quan Lộc (26–35t)',
    batTuVi: 'Nhật Chủ Giáp (Mộc) · Thân Vượng · Dụng Thần Hỏa',
    thanSoHocVi: 'Chủ đạo 5 · Sứ mệnh 7 · Năm cá nhân 6 · Bạch Dương (Lửa)',
  },
  sharedThemesVi: [
    'Trục bản chất chủ động cùng hành Hỏa.',
    'Sứ mệnh 7 bổ trợ nghiên cứu chiều sâu.',
  ],
  timingPulseVi: 'Giao điểm 2026: Đại Hạn gặp Năm Cá Nhân 6 và Đỉnh Cao 1.',
  actionableFocusVi: 'Kích hoạt Dụng Thần Hỏa kết hợp kỷ luật Năm 6.',
  disclaimerVi: 'Tổng hợp tham chiếu từ 3 hệ độc lập.',
};

describe('NumerologyConvergenceCard', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders alignment score, 3-tradition pillars, Chaldean, active pinnacle, and toggles collapse', () => {
    render(
      <NumerologyConvergenceCard
        numerology={MOCK_NUMEROLOGY}
        convergence={MOCK_CONVERGENCE}
      />,
    );

    expect(screen.getByTestId('convergence-score-badge').textContent).toContain('84/100');
    expect(screen.getByTestId('convergence-pillars-grid').textContent).toContain('Tử Vi Đẩu Số');
    expect(screen.getByTestId('convergence-pillars-grid').textContent).toContain('Tứ Trụ Bát Tự');
    expect(screen.getByTestId('convergence-pillars-grid').textContent).toContain('Thần Số Học');
    expect(screen.getByTestId('numerology-convergence-card').textContent).toContain('4 (40)');
    expect(screen.getByTestId('numerology-convergence-card').textContent).toContain('14/5');

    const pinnaclesBar = screen.getByTestId('numerology-pinnacles-bar');
    const activeCards = pinnaclesBar.querySelectorAll('[data-active="true"]');
    expect(activeCards).toHaveLength(1);
    expect(activeCards[0]?.textContent).toContain('Đỉnh 1');

    const toggleBtn = screen.getByTestId('numerology-convergence-toggle');
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggleBtn);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('convergence-pillars-grid')).toBeNull();
  });

  it('returns null when both numerology and convergence are absent', () => {
    const { container } = render(<NumerologyConvergenceCard />);
    expect(container.firstChild).toBeNull();
  });
});
