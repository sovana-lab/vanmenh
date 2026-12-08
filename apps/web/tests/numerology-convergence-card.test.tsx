import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { NumerologyConvergenceCard } from '../src/components/NumerologyConvergenceCard';
import type { WebConvergenceViewModel, WebNumerologyViewModel } from '../src/types/viewModels';

const MOCK_NUMEROLOGY: WebNumerologyViewModel = {
  normalizedName: 'NGUYENTHANHTHE',
  lifePath: 2,
  lifePathBase: 2,
  expression: 8,
  soulUrge: 5,
  personality: 3,
  birthday: 4,
  personalYear: 4,
  chaldeanExpression: 5,
  chaldeanCompound: 59,
  solarSignVi: 'Xử Nữ',
  solarElementVi: 'Đất',
  pinnacles: [
    { index: 1, number: 3, startAge: 0, endAge: 34, isActive: true, themeVi: 'Mở rộng giao tiếp và học hỏi.' },
    { index: 2, number: 3, startAge: 35, endAge: 43, isActive: false, themeVi: 'Sáng tạo bền vững.' },
    { index: 3, number: 6, startAge: 44, endAge: 52, isActive: false, themeVi: 'Gắn kết gia đình.' },
    { index: 4, number: 7, startAge: 53, endAge: null, isActive: false, themeVi: 'Đào sâu chiêm nghiệm.' },
  ],
  challenges: [
    { index: 1, number: 4, themeVi: 'Rèn kỷ luật.' },
    { index: 2, number: 4, themeVi: 'Tránh cứng nhắc.' },
    { index: 3, number: 0, themeVi: 'Cân bằng đa chiều.' },
    { index: 4, number: 0, themeVi: 'Giữ tâm thế vững.' },
  ],
  karmicDebts: ['14/5'],
  lifePathThemeVi: 'Kết nối & Tinh tế — Nhạy bén cảm xúc.',
  personalYearThemeVi: 'Năm 4 · Siết kỷ luật, củng cố nền tảng.',
};

const MOCK_CONVERGENCE: WebConvergenceViewModel = {
  alignmentScore: 84,
  headlineVi: 'Độ hội tụ 84/100 · Chủ đạo 2 × Nhâm Thủy × Tử Vi',
  pillars: {
    tuViVi: 'Mệnh Tử Vi · Thủy Nhị Cục · ĐH Phụ Mẫu (15–24t)',
    batTuVi: 'Nhật Chủ Nhâm (Thủy) · Thân Vượng · Dụng Thần Mộc',
    thanSoHocVi: 'Chủ đạo 2 · Sứ mệnh 8 · Năm cá nhân 4 · Xử Nữ (Đất)',
  },
  sharedThemesVi: [
    'Trục bản chất kết nối cùng hành Thủy.',
    'Sứ mệnh 8 bổ trợ thực thi dài hạn.',
  ],
  timingPulseVi: 'Giao điểm 2026: Đại Hạn gặp Năm Cá Nhân 4 và Đỉnh Cao 1.',
  actionableFocusVi: 'Kích hoạt Dụng Thần Mộc kết hợp kỷ luật Năm 4.',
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
    expect(screen.getByTestId('numerology-convergence-card').textContent).toContain('5 (59)');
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
