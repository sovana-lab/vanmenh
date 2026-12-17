/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiuyaoDivinationSection } from '../src/components/bazi-liuyao/LiuyaoDivinationSection';
import { LiuyaoCoinRitual3D } from '../src/components/LiuyaoCoinRitual3D';
import type { LiuyaoJournalPanelProps } from '../src/components/LiuyaoJournalPanel';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function StubJournalPanel(_props: LiuyaoJournalPanelProps) {
  return <div data-testid="stub-liuyao-journal">Nhật ký gieo quẻ</div>;
}

describe('Gen2 Liuyao Ritual Polish (P0-7 Blind Visual Judge Fixes)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('reconciles Mai Hoa 6/6 finished reading with explicit optional 3-coin new-cast tray and mid-toss progress', () => {
    const bundle = createMockBundle('saigon-1968');
    const onCastMaiHoa = vi.fn();
    const onCastThreeCoins = vi.fn();
    const onReplayLiuyaoLines = vi.fn();
    const onOpenDetailTable = vi.fn();

    const { rerender } = render(
      <LiuyaoDivinationSection
        liuyao={bundle.liuyao!}
        castMode="mai-hoa"
        mode="realm5"
        hasBirthDate={true}
        inquiryTopic=""
        onChangeInquiryTopic={vi.fn()}
        detailTableOpen={false}
        onToggleDetailTable={vi.fn()}
        onOpenDetailTable={onOpenDetailTable}
        onCastMaiHoa={onCastMaiHoa}
        onCastThreeCoins={onCastThreeCoins}
        onReplayLiuyaoLines={onReplayLiuyaoLines}
        JournalComponent={StubJournalPanel}
      />,
    );

    // 1. Active Mai Hoa badge clearly communicates why the hexagram verdict below is complete (6/6)
    const activeBadge = screen.getByTestId('liuyao-active-cast-badge');
    expect(activeBadge.textContent).toContain('Quẻ Mai Hoa theo thời khắc hiện tại · 6/6 hào');

    // 2. Coin ritual tray is framed unambiguously as an optional fresh 3-coin session
    expect(screen.getByTestId('coin-ritual-heading').textContent).toContain(
      'Hoặc tự gieo quẻ bằng 3 đồng xu (6 lần tung)',
    );
    expect(screen.getByTestId('coin-ritual-status-pill').textContent).toContain(
      'Phiên tung xu mới · 0/6 hào',
    );
    expect(screen.getByTestId('coin-ritual-status-copy').textContent).toContain(
      'Phiên tung xu mới (0/6 hào) — hoàn tất 6 hào sẽ thay thế quẻ Mai Hoa phía dưới',
    );

    // 3. Tower displays active Mai Hoa 6/6 lines rather than contradictory "sắp gieo / Chờ tung xu"
    const tower = screen.getByTestId('coin-ritual-tower');
    expect(screen.getByTestId('coin-ritual-tower-header').textContent).toContain(
      '6 hào quẻ Mai Hoa hiện tại',
    );
    expect(screen.getByTestId('coin-ritual-tower-header').textContent).toContain('6/6');
    expect(tower.textContent).not.toContain('Chờ tung xu');
    expect(tower.textContent).not.toContain('sắp gieo');
    expect(screen.queryByTestId('liuyao-verdict-pending-notice')).toBeNull();

    // 4. Begin tossing coins (2/6 tosses) and close cinema overlay mid-session
    fireEvent.click(screen.getByTestId('coin-ritual-toss-btn'));
    fireEvent.click(screen.getByTestId('coin-cinema-next-btn'));
    fireEvent.click(screen.getByTestId('coin-cinema-close-btn'));

    expect(onReplayLiuyaoLines).not.toHaveBeenCalled();
    expect(screen.getByTestId('coin-ritual-status-pill').textContent).toContain(
      'Đang gieo phiên tung xu mới · 2/6 hào',
    );
    expect(screen.getByTestId('coin-ritual-tower-header').textContent).toContain(
      'Tiến trình phiên tung xu mới',
    );
    expect(screen.getByTestId('coin-ritual-tower-header').textContent).toContain('2/6');
    expect(screen.getByTestId('liuyao-verdict-pending-notice').textContent).toContain(
      '2/6 hào',
    );

    // 5. Complete remaining 4 tosses -> commits 6/6 lines cleanly and clears pending notice
    fireEvent.click(screen.getByTestId('coin-ritual-toss-btn')); // Hào 3
    for (let step = 4; step <= 6; step += 1) {
      fireEvent.click(screen.getByTestId('coin-cinema-next-btn'));
    }
    fireEvent.click(screen.getByTestId('coin-cinema-finish-btn'));

    expect(onReplayLiuyaoLines).toHaveBeenCalledTimes(1);
    expect(onReplayLiuyaoLines.mock.calls[0]![0]).toHaveLength(6);
    expect(onOpenDetailTable).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('liuyao-verdict-pending-notice')).toBeNull();

    // 6. When parent reflects castMode="coin-cast", active badge updates clearly
    rerender(
      <LiuyaoDivinationSection
        liuyao={bundle.liuyao!}
        castMode="coin-cast"
        mode="realm5"
        hasBirthDate={true}
        inquiryTopic=""
        onChangeInquiryTopic={vi.fn()}
        detailTableOpen={false}
        onToggleDetailTable={vi.fn()}
        onOpenDetailTable={onOpenDetailTable}
        onCastMaiHoa={onCastMaiHoa}
        onCastThreeCoins={onCastThreeCoins}
        onReplayLiuyaoLines={onReplayLiuyaoLines}
        JournalComponent={StubJournalPanel}
      />,
    );
    expect(screen.getByTestId('liuyao-active-cast-badge').textContent).toContain(
      'Quẻ gieo 3 đồng xu · 6/6 hào',
    );

    // 7. Switching back to Mai Hoa mid-toss resets partial progress cleanly
    fireEvent.click(screen.getByTestId('coin-ritual-toss-btn')); // starts fresh Hào 1/6
    fireEvent.click(screen.getByTestId('coin-cinema-close-btn'));
    expect(screen.getByTestId('liuyao-verdict-pending-notice')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Lập quẻ theo giờ hiện tại/i }));
    expect(onCastMaiHoa).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('liuyao-verdict-pending-notice')).toBeNull();
  });

  it('renders engraved square-hole Cảnh Hưng Thông Bảo SVG bronze coins with distinct Yang/Yin faces and zero SVG blur filters', () => {
    const { container } = render(
      <LiuyaoCoinRitual3D
        onCompleteLines={vi.fn()}
        onCastMaiHoa={vi.fn()}
        castMode="mai-hoa"
      />,
    );

    // Inline tray must NOT use flat 2D CSS radial-gradient mini-coin circles
    expect(container.querySelector('.vm-chest-mini-coin')).toBeNull();

    // Clarified coin point legend prevents mistaking "(3) · (2)" for a 5-coin count
    const pointLegend = screen.getByTestId('coin-ritual-point-legend');
    expect(pointLegend.textContent).toBe('Ngửa = 3đ · Sấp = 2đ');
    expect(container.textContent).not.toContain('Ngửa (3)');
    expect(container.textContent).not.toContain('Sấp (2)');

    // Inline tray renders 3 authentic square-hole SVG bronze coins (default [3, 2, 3])
    const inlineContainer = screen.getByTestId('coin-ritual-inline-coins');
    const inlineSvgs = inlineContainer.querySelectorAll('svg');
    expect(inlineSvgs.length).toBe(3);

    // Coin 0 (Yang = 3): Cảnh Hưng Thông Bảo inscription + evenodd transparent square hole cutout
    const coin0 = screen.getByTestId('coin-inline-0');
    expect(coin0.getAttribute('data-coin-face')).toBe('yang');
    expect(coin0.textContent).toContain('景');
    expect(coin0.textContent).toContain('興');
    expect(coin0.textContent).toContain('通');
    expect(coin0.textContent).toContain('寶');
    expect(coin0.textContent).toContain('Ngửa · 3');
    expect(coin0.querySelector('path[fill-rule="evenodd"]')).toBeTruthy();

    // Coin 1 (Yin = 2): Distinct patinated cloud-scroll back face + evenodd transparent square hole cutout
    const coin1 = screen.getByTestId('coin-inline-1');
    expect(coin1.getAttribute('data-coin-face')).toBe('yin');
    expect(coin1.textContent).toContain('Sấp · 2');
    expect(coin1.textContent).not.toContain('景');
    expect(coin1.querySelector('path[fill-rule="evenodd"]')).toBeTruthy();

    // Zero heavy SVG <filter> or feGaussianBlur for mobile Helio P35 smoothness
    expect(inlineContainer.querySelector('filter')).toBeNull();
    expect(inlineContainer.querySelector('feGaussianBlur')).toBeNull();

    // Open cinema overlay and verify 3D coins also render Cảnh Hưng Thông Bảo + evenodd cutout
    fireEvent.click(screen.getByTestId('coin-ritual-toss-btn'));
    const overlay = screen.getByTestId('coin-cinema-overlay');
    const yangFaces = overlay.querySelectorAll('svg[data-coin-face="yang"]');
    const yinFaces = overlay.querySelectorAll('svg[data-coin-face="yin"]');
    expect(yangFaces.length).toBe(3);
    expect(yinFaces.length).toBe(3);
    expect(yangFaces[0]!.textContent).toContain('景');
    expect(yangFaces[0]!.querySelector('path[fill-rule="evenodd"]')).toBeTruthy();
    expect(overlay.querySelector('filter')).toBeNull();
    expect(overlay.textContent).not.toContain('Ngửa (3)');
    expect(overlay.textContent).not.toContain('Sấp (2)');
    expect(overlay.textContent).toMatch(/Ngửa \(3đ\)|Sấp \(2đ\)/);
  });

  it('aligns question input full-width with mindfulness strip, enforces >=44px targets, and contains zero sparkles', () => {
    const bundle = createMockBundle('saigon-1968');
    const { container } = render(
      <LiuyaoDivinationSection
        liuyao={bundle.liuyao!}
        castMode="mai-hoa"
        mode="realm5"
        hasBirthDate={true}
        inquiryTopic=""
        onChangeInquiryTopic={vi.fn()}
        detailTableOpen={false}
        onToggleDetailTable={vi.fn()}
        onOpenDetailTable={vi.fn()}
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        JournalComponent={StubJournalPanel}
      />,
    );

    // Question input wrapper spans full width (no asymmetric 560px 50% right void)
    const questionWrap = screen.getByTestId('liuyao-question-wrap');
    expect(questionWrap.className).toContain('w-full');
    expect(questionWrap.style.maxWidth).toBe('');
    const input = screen.getByLabelText(/Câu hỏi muốn gieo quẻ/i);
    expect(input.className).toContain('w-full');
    expect(input.className).toContain('min-h-[44px]');

    // Key action buttons meet >= 44px touch target floor
    expect(screen.getByTestId('coin-ritual-toss-btn').className).toContain('min-h-[44px]');
    expect(screen.getByTestId('coin-ritual-quick-btn').className).toContain('min-h-[44px]');
    expect(
      screen.getByRole('button', { name: /Lập quẻ theo giờ hiện tại/i }).className,
    ).toContain('min-h-[44px]');
    expect(
      screen.getByRole('button', { name: /Xem bảng học thuật 6 hào/i }).className,
    ).toContain('min-h-[44px]');

    // Zero ✨ emojis and zero Sparkles icons inline or inside completed cinema modal
    expect(container.textContent).not.toContain('✨');
    expect(container.querySelector('.lucide-sparkles')).toBeNull();

    fireEvent.click(screen.getByTestId('coin-ritual-quick-btn'));
    const overlay = screen.getByTestId('coin-cinema-overlay');
    expect(overlay.textContent).toContain('QUẺ ĐÃ THÀNH');
    expect(overlay.textContent).not.toContain('✨');
    expect(overlay.querySelector('.lucide-sparkles')).toBeNull();

    // Source-level regression guard: zero Sparkles icon imports or ✨ emojis in owned components
    const ritualSource = readFileSync(
      resolve(__dirname, '../src/components/LiuyaoCoinRitual3D.tsx'),
      'utf8',
    );
    const sectionSource = readFileSync(
      resolve(__dirname, '../src/components/bazi-liuyao/LiuyaoDivinationSection.tsx'),
      'utf8',
    );
    expect(ritualSource).not.toContain('Sparkles');
    expect(ritualSource).not.toContain('✨');
    expect(ritualSource).not.toContain('Ngửa (3)');
    expect(ritualSource).not.toContain('Sấp (2)');
    expect(sectionSource).not.toContain('Sparkles');
    expect(sectionSource).not.toContain('✨');
    expect(sectionSource).not.toContain('Ngửa (3)');
    expect(sectionSource).not.toContain('Sấp (2)');
  });
});
