import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FeedbackWidget } from '../src/components/FeedbackWidget';
import { ShareChartDialog } from '../src/components/studio/ShareChartDialog';
import { buildFeedbackChartContext } from '../src/east/eastInitialState';
import { buildAiMasterPromptExport } from '../src/lib/aiMasterPromptExport';
import { buildPlainTextDossier } from '../src/lib/textDossier';
import { DEMO_PRESETS } from '../src/lib/urlState';
import { createMockBundle, createMockRectification } from './fixtures/mockBundle';

vi.mock('../src/hooks/useIsDesktop', () => ({ useIsDesktop: () => true }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Profile disclosure', () => {
  const profile = { ...DEMO_PRESETS[0].profile, fullName: 'Người thử riêng' };
  const bundle = createMockBundle('saigon-1968');

  it('uses the actual source of the hour, even with no result or an internal verified flag', () => {
    for (const result of [null, createMockRectification('HOSPITAL_VERIFIED', 'EXACT_TIME')]) {
      const text = buildPlainTextDossier({ ...profile, hourOrigin: 'entered' }, bundle, result);
      expect(text).toContain('Giờ do bạn nhập');
      expect(text).not.toMatch(/xác thực|bệnh viện|100\.0%|mức độ phù hợp/i);
    }
  });

  it.each(['estimated', 'manual', 'legacy'] as const)('does not export a placeholder clock for %s', hourOrigin => {
    const selected = { ...profile, hourOrigin, hourCertaintyMode: 'UNKNOWN' as const, lockedShichenBranch: 2 };
    for (const output of [buildPlainTextDossier(selected, bundle, null), buildAiMasterPromptExport(selected, bundle)]) {
      expect(output).not.toMatch(/01:15|00:25|đã xác thực/);
      expect(output).toContain('Dần');
      expect(output).toContain(hourOrigin === 'estimated' ? 'ước tính' : hourOrigin === 'manual' ? 'tự chọn' : 'hồ sơ cũ');
    }
  });

  it('omits identifying metadata and clock details in both masked formats', () => {
    const masked = { maskIdentity: true };
    for (const output of [buildPlainTextDossier(profile, bundle, null, masked), buildAiMasterPromptExport(profile, bundle, masked)]) {
      expect(output).toContain('Mệnh');
      expect(output).not.toContain(bundle.chartSha256);
      expect(output).not.toContain(profile.fullName);
      expect(output).not.toMatch(/1968|01:15|00:25|Sài Gòn|°N|°E|UTC|chartSha256|Hướng lập nghiệp|Thời điểm gieo quẻ|Tứ Trụ Can Chi/);
    }
  });

  it('explains the narrower scope of name masking in links', () => {
    const onCopyAiPrompt = vi.fn();
    const onPrint = vi.fn();
    const onOpenPoster = vi.fn();
    render(<ShareChartDialog onCopyAiPrompt={onCopyAiPrompt} onPrint={onPrint} onOpenPoster={onOpenPoster} open shareUrl="#example" shareMaskName onOpenChange={vi.fn()}
      copiedUrlToast={false} copiedDossierToast={false} onToggleShareMask={vi.fn()}
      onCopyShareUrl={vi.fn()} onCopyTextDossier={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sao chép cho AI' }));
    fireEvent.click(screen.getByRole('button', { name: 'In lá số' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tạo ảnh lá số' }));
    for (const action of [onCopyAiPrompt, onPrint, onOpenPoster]) expect(action).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog').textContent).toMatch(/chỉ ẩn họ tên.*ngày sinh.*nơi sinh/i);
  });

  it.each([false, true])('sends only the selected settings after opt-in (%s)', async consent => {
    const settings = { timeMode: profile.timeMode ?? 'civil', activeSilo: profile.activeSilo,
      calendarMode: profile.calendarMode, leapMonthPolicy: profile.leapMonthPolicy };
    expect(buildFeedbackChartContext(true, true, profile, bundle)).toEqual(settings);
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal('fetch', fetchMock);
    const extra = { ...settings, birthLocation: 'Private', chartSha256: bundle.chartSha256 };
    render(<FeedbackWidget chartContext={extra} />);
    fireEvent.click(screen.getByTestId('floating-feedback-btn'));
    const checkbox = screen.getByRole('checkbox') as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    if (consent) fireEvent.click(checkbox);
    fireEvent.click(screen.getByTestId('modal-star-4'));
    fireEvent.click(screen.getByTestId('feedback-submit-btn'));
    await waitFor(() => expect(screen.getByTestId('feedback-success')).toBeTruthy());
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.includeChartContext).toBe(consent);
    expect(body.chartContext).toEqual(consent ? settings : undefined);
    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    fireEvent.click(screen.getByTestId('floating-feedback-btn'));
    expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(false);
  });
});
