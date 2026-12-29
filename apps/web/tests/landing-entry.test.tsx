import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LandingPage, type LandingPageProps } from '../src/components/studio/LandingPage';
import { createBlankBirthProfile } from '../src/lib/urlState';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeBaseProps(overrides: Partial<LandingPageProps> = {}): LandingPageProps {
  return {
    profile: { ...createBlankBirthProfile(), fullName: 'An' },
    temporal: null,
    isLunarDivergentVnCn: false,
    hasCast: false,
    onUpdateProfile: vi.fn(),
    onSelectPreset: vi.fn(),
    onResetBlank: vi.fn(),
    onProceedStep2: vi.fn(),
    onSkipToStep3: vi.fn(),
    onOpenStudio: vi.fn(),
    onOpenAgents: vi.fn(),
    ...overrides,
  };
}

describe('LandingPage — Khâm Thiên Giám Editorial Sanctuary', () => {
  it('renders editorial sanctuary without form wall on first visit (hasCast=false)', () => {
    render(<LandingPage {...makeBaseProps()} />);

    // Zero form wall on initial load and no duplicate "Nhập ngày sinh" button
    expect(screen.queryByTestId('landing-inline-form-panel')).toBeNull();
    expect(screen.queryByText('Lập Lá Số Mới')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Nhập ngày sinh' })).toBeNull();

    // Hero editorial typography & artwork centerpiece
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toContain('Soi lá số sâu từ cổ thư — minh bạch từng căn cứ');
    expect(
      screen.getByText('KHÂM THIÊN GIÁM · TỬ VI TÂN BIÊN & BÁT TỰ ĐỘC LẬP'),
    ).toBeTruthy();

    expect(screen.getByTestId('hero-mountain-artwork')).toBeTruthy();
    const motto = screen.getByTestId('humanistic-motto');
    expect(motto.textContent).toContain('Biết mệnh để tu tâm');
    expect(motto.textContent).toContain('Hiểu thời để giữ mình');

    // Section 2 — Interactive 12-palace preview + editorial proof (01 / 02)
    const previewSection = screen.getByTestId('landing-preview-section');
    expect(previewSection.textContent).toContain('01');
    expect(previewSection.textContent).toContain('02');

    // Section 3 — 5 complementary Eastern tools (anti-duplication: NO landing-tool-chart, NO landing-story-start-btn)
    const toolsSection = screen.getByTestId('landing-tools-section');
    expect(toolsSection).toBeTruthy();
    expect(screen.queryByTestId('landing-tool-chart')).toBeNull();
    expect(screen.queryByTestId('landing-story-start-btn')).toBeNull();
    expect(screen.getByTestId('landing-start-chart-btn')).toBeTruthy();
    expect(screen.getByTestId('landing-scan-chart-btn')).toBeTruthy();
    expect(screen.getByTestId('landing-tool-expert')).toBeTruthy();
    expect(screen.getByTestId('landing-tool-gieo-que')).toBeTruthy();
    expect(screen.getByTestId('landing-tool-trach-nhat')).toBeTruthy();
    expect(screen.getByTestId('landing-tool-hop-ban')).toBeTruthy();
    expect(screen.getByTestId('landing-tool-agents')).toBeTruthy();

    // Copyable MCP snippet without unpublished npm version tag
    const copyMcpBtn = screen.getByTestId('landing-copy-mcp-btn');
    expect(copyMcpBtn.textContent).toContain('npx -y sovana-mcp');
    expect(screen.queryByText(/sovana-mcp@0\.5\.0/)).toBeNull();
  });

  it('reveals and focuses inline BirthProfileForm when onStartNewChart is omitted, and collapses cleanly', async () => {
    const props = makeBaseProps();
    render(<LandingPage {...props} />);

    const startBtn = screen.getByTestId('landing-start-chart-btn');
    expect(startBtn.textContent).toContain('Nhập ngày giờ sinh');
    expect(startBtn.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('landing-inline-form-panel')).toBeNull();

    fireEvent.click(startBtn);

    const formPanel = screen.getByTestId('landing-inline-form-panel');
    expect(formPanel.id).toBe('landing-profile');
    expect(startBtn.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Lập Lá Số Mới')).toBeTruthy();

    const nameField = screen.getByDisplayValue('An');
    await waitFor(() => {
      expect(document.activeElement).toBe(nameField);
    });
    expect(props.onOpenStudio).not.toHaveBeenCalled();
    expect(props.onResetBlank).not.toHaveBeenCalled();

    const collapseBtn = screen.getByTestId('landing-collapse-form-btn');
    expect(collapseBtn.textContent).toContain('Thu gọn');
    fireEvent.click(collapseBtn);

    expect(screen.queryByTestId('landing-inline-form-panel')).toBeNull();
    expect(startBtn.getAttribute('aria-expanded')).toBe('false');
  });

  it('calls external onStartNewChart without expanding inline form when provided', () => {
    const onStartNewChart = vi.fn();
    render(<LandingPage {...makeBaseProps({ onStartNewChart })} />);

    const startBtn = screen.getByTestId('landing-start-chart-btn');
    fireEvent.click(startBtn);

    expect(onStartNewChart).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('landing-inline-form-panel')).toBeNull();
  });

  it('invokes onOpenStudio(true) when clicking demo chart CTA', () => {
    const onOpenStudio = vi.fn();
    render(<LandingPage {...makeBaseProps({ onOpenStudio })} />);

    const demoBtn = screen.getByTestId('landing-demo-chart-btn');
    expect(demoBtn.textContent).toContain('Xem thử lá số mẫu');
    fireEvent.click(demoBtn);

    expect(onOpenStudio).toHaveBeenCalledTimes(1);
    expect(onOpenStudio).toHaveBeenCalledWith(true);
  });

  it('shows saved profiles shortcut only when savedProfilesCount > 0 and triggers callback', () => {
    const onOpenSavedProfiles = vi.fn();
    const { rerender } = render(
      <LandingPage {...makeBaseProps({ onOpenSavedProfiles })} />,
    );
    expect(screen.queryByTestId('landing-saved-profiles-btn')).toBeNull();

    rerender(
      <LandingPage
        {...makeBaseProps({ savedProfilesCount: 0, onOpenSavedProfiles })}
      />,
    );
    expect(screen.queryByTestId('landing-saved-profiles-btn')).toBeNull();

    rerender(
      <LandingPage
        {...makeBaseProps({ savedProfilesCount: 3, onOpenSavedProfiles })}
      />,
    );
    const savedBtn = screen.getByTestId('landing-saved-profiles-btn');
    expect(savedBtn.textContent).toContain('Hồ sơ đã lưu (3)');
    fireEvent.click(savedBtn);
    expect(onOpenSavedProfiles).toHaveBeenCalledTimes(1);
  });

  it('wires unified entry portal + 5 complementary tool shortcuts and falls back cleanly', () => {
    const onStartNewChart = vi.fn();
    const onOpenScanChart = vi.fn();
    const onOpenAskExpert = vi.fn();
    const onOpenGieoQue = vi.fn();
    const onOpenTrachNhat = vi.fn();
    const onOpenHopBan = vi.fn();
    const onOpenAgents = vi.fn();
    const onOpenStudio = vi.fn();

    const { rerender } = render(
      <LandingPage
        {...makeBaseProps({
          onStartNewChart,
          onOpenScanChart,
          onOpenAskExpert,
          onOpenGieoQue,
          onOpenTrachNhat,
          onOpenHopBan,
          onOpenAgents,
          onOpenStudio,
        })}
      />,
    );

    expect(screen.queryByTestId('landing-story-start-btn')).toBeNull();
    expect(screen.queryByTestId('landing-tool-chart')).toBeNull();

    fireEvent.click(screen.getByTestId('landing-start-chart-btn'));
    fireEvent.click(screen.getByTestId('landing-scan-chart-btn'));
    fireEvent.click(screen.getByTestId('landing-tool-expert'));
    fireEvent.click(screen.getByTestId('landing-tool-gieo-que'));
    fireEvent.click(screen.getByTestId('landing-tool-trach-nhat'));
    fireEvent.click(screen.getByTestId('landing-tool-hop-ban'));
    fireEvent.click(screen.getByTestId('landing-tool-agents'));

    expect(onStartNewChart).toHaveBeenCalledTimes(1);
    expect(onOpenScanChart).toHaveBeenCalledTimes(1);
    expect(onOpenAskExpert).toHaveBeenCalledTimes(1);
    expect(onOpenGieoQue).toHaveBeenCalledTimes(1);
    expect(onOpenTrachNhat).toHaveBeenCalledTimes(1);
    expect(onOpenHopBan).toHaveBeenCalledTimes(1);
    expect(onOpenAgents).toHaveBeenCalledTimes(1);
    expect(onOpenStudio).not.toHaveBeenCalled();

    // Fallback mode: omit optional tool callbacks
    const fallbackStudio = vi.fn();
    const fallbackAgents = vi.fn();
    rerender(
      <LandingPage
        {...makeBaseProps({
          onOpenStudio: fallbackStudio,
          onOpenAgents: fallbackAgents,
        })}
      />,
    );

    fireEvent.click(screen.getByTestId('landing-tool-expert'));
    fireEvent.click(screen.getByTestId('landing-tool-gieo-que'));
    fireEvent.click(screen.getByTestId('landing-tool-trach-nhat'));
    fireEvent.click(screen.getByTestId('landing-tool-hop-ban'));

    expect(fallbackStudio).toHaveBeenCalledTimes(4);
    expect(fallbackStudio).toHaveBeenNthCalledWith(1, false);
    expect(fallbackStudio).toHaveBeenNthCalledWith(2, false);
    expect(fallbackStudio).toHaveBeenNthCalledWith(3, false);
    expect(fallbackStudio).toHaveBeenNthCalledWith(4, false);

    fireEvent.click(screen.getByTestId('landing-tool-agents'));
    expect(fallbackAgents).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('landing-start-chart-btn'));
    expect(screen.getByTestId('landing-inline-form-panel')).toBeTruthy();
  });

  it('renders collapsed resume bar without duplicate inline form when hasCast is true', () => {
    render(<LandingPage {...makeBaseProps({ hasCast: true, onOpenScanChart: vi.fn() })} />);

    const resumeBar = screen.getByTestId('landing-resume-chart-bar');
    expect(resumeBar.textContent).toContain('Lá số đang mở');
    expect(screen.queryByTestId('landing-inline-form-panel')).toBeNull();
    expect(screen.queryByText('Chỉnh sửa ngày giờ sinh')).toBeNull();
    expect(screen.queryByTestId('landing-preview-section')).toBeNull();
    expect(screen.queryByTestId('landing-tools-section')).toBeNull();

    fireEvent.click(screen.getByTestId('landing-new-chart-toggle-btn'));
    expect(screen.getByTestId('landing-inline-form-panel')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Nhập lá số mới' })).toBeTruthy();
    expect(screen.getByDisplayValue('An')).toBeTruthy();
  });
});
