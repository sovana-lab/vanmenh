import { useState } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { SavedProfilesModal } from '../src/components/SavedProfilesModal';
import { ApiClientError, fetchHealth } from '../src/lib/apiClient';
import { handleRovingTabKeyDown } from '../src/lib/useDialogA11y';
import { DEMO_PRESETS } from '../src/lib/urlState';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('Cycle 3 Production Resilience & Feedback Suite', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('appends Vietnamese Retry-After guidance on HTTP 429 and throws 408 REQUEST_TIMEOUT after 15s stall', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            error: {
              code: 'RATE_LIMITED',
              message: 'Quá nhiều yêu cầu trong thời gian ngắn.',
            },
          }),
          { status: 429, headers: { 'Retry-After': '12' } },
        ),
      ),
    );

    await expect(fetchHealth()).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 429,
      code: 'RATE_LIMITED',
      retryAfterSec: 12,
    });
    try {
      await fetchHealth();
    } catch (err) {
      expect(err).toBeInstanceOf(ApiClientError);
      expect((err as ApiClientError).message).toContain('12 giây');
    }

    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
          }),
      ),
    );

    const pending = fetchHealth();
    const assertion = expect(pending).rejects.toMatchObject({
      status: 408,
      code: 'REQUEST_TIMEOUT',
    });
    await vi.advanceTimersByTimeAsync(15_100);
    await assertion;
  });

  it.each(['timeout', 'caller abort'])('interrupts a stalled response body on %s', async (mode) => {
    vi.useFakeTimers();
    const caller = new AbortController();
    let rejectBody: ((reason: Error) => void) | undefined;
    const text = vi.fn(() => new Promise<string>((_, reject) => { rejectBody = reject; }));
    vi.stubGlobal('fetch', vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      init?.signal?.addEventListener('abort', () => rejectBody?.(new DOMException('Aborted', 'AbortError')));
      return { ok: true, text } as unknown as Response;
    }));

    const result = fetchHealth(caller.signal).catch((error: unknown) => error);
    await Promise.resolve();
    expect(text).toHaveBeenCalledOnce();
    if (mode === 'timeout') await vi.advanceTimersByTimeAsync(15_000);
    else caller.abort();
    expect(await Promise.race([result, Promise.resolve().then(() => Promise.resolve()).then(() => 'still pending')]))
      .toMatchObject(mode === 'timeout' ? { code: 'REQUEST_TIMEOUT' } : { name: 'AbortError' });
  });

  it('shows brief "Đã lưu hồ sơ!" confirmation feedback in SavedProfilesModal', () => {
    const onSave = vi.fn();
    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <SavedProfilesModal
            isOpen={true}
            savedProfiles={[]}
            currentProfile={DEMO_PRESETS[0]!.profile}
            onSaveCurrent={onSave}
            onLoadProfile={() => {}}
            onDeleteProfile={() => {}}
            onClose={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const saveBtn = screen.getByRole('button', { name: /Lưu hồ sơ hiện tại/i });
    fireEvent.click(saveBtn);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Đã lưu hồ sơ!')).toBeTruthy();
  });

  it('surfaces Vietnamese error alert and retry button in Realm III (Khảo giờ) instead of infinite spinner', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    let bundleAttempts = 0;
    let rectAttempts = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/api/thien-thoi') {
          return new Response(JSON.stringify({ solarDate: '2026-11-26', shichenBranch: 5 }), { status: 200 });
        }
        if (url === '/api/rectification/init') {
          rectAttempts += 1;
        }
        if (url === '/api/chart/bundle') {
          bundleAttempts += 1;
          return new Response(
            JSON.stringify({ error: { code: 'UPSTREAM_ERR', message: 'Máy chủ đang bận.' } }),
            { status: 503 },
          );
        }
        return new Response(JSON.stringify({ error: { code: 'ERR', message: 'Offline' } }), { status: 503 });
      }),
    );

    window.history.replaceState(
      null,
      '',
      '/#y=1994&m=6&d=18&h=9&min=30&loc=%C4%90%C3%A0+N%E1%BA%B5ng&step=2&realm=khao-gio',
    );
    render(<App />);

    // Current contract (d402219): Realm III opens HourSourceCheck without auto-calling /api/rectification/init
    await screen.findByTestId('hour-source-check');
    expect(rectAttempts).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: 'Người nhà nhớ khoảng giờ' }));
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '08:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '10:00' } });
    const attemptsBeforeCompare = bundleAttempts;
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));

    const alert = await waitFor(() => screen.getByRole('alert'));
    expect(alert.textContent).toContain('Không thể so sánh hai mốc lúc này');
    expect(bundleAttempts).toBeGreaterThan(attemptsBeforeCompare);

    const attemptsBeforeRetry = bundleAttempts;
    const retryBtn = screen.getByRole('button', { name: 'Thử lại' });
    fireEvent.click(retryBtn);
    await waitFor(() => {
      expect(bundleAttempts).toBeGreaterThan(attemptsBeforeRetry);
    });
  });

  it('moves focus into modal dialogs on open, closes on Escape, and restores focus to triggering button', async () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <button type="button" onClick={() => setOpen(true)}>
              Mở hồ sơ đã lưu
            </button>
            <SavedProfilesModal
              isOpen={open}
              savedProfiles={[]}
              currentProfile={DEMO_PRESETS[0]!.profile}
              onSaveCurrent={() => {}}
              onLoadProfile={() => {}}
              onDeleteProfile={() => {}}
              onClose={() => setOpen(false)}
            />
          </MotionConfig>
        </LazyMotion>
      );
    }

    render(<Harness />);
    const trigger = screen.getByRole('button', { name: 'Mở hồ sơ đã lưu' });
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(dialog.contains(document.activeElement)).toBe(true);
    });

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(document.activeElement).toBe(trigger);
  });

  it('supports WAI-ARIA APG roving keyboard navigation (ArrowRight/ArrowLeft/End/Home) across tablists', () => {
    const labels = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4'];
    function TabHarness() {
      const [activeIdx, setActiveIdx] = useState(0);
      return (
        <div role="tablist" aria-label="Thử nghiệm tháng">
          {labels.map((label, idx) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={activeIdx === idx}
              tabIndex={activeIdx === idx ? 0 : -1}
              onClick={() => setActiveIdx(idx)}
              onKeyDown={(e) => handleRovingTabKeyDown(e, idx, labels.length, setActiveIdx)}
            >
              {label}
            </button>
          ))}
        </div>
      );
    }

    render(<TabHarness />);
    const tabs = screen.getAllByRole('tab');
    tabs[0]!.focus();
    fireEvent.keyDown(tabs[0]!, { key: 'ArrowRight' });
    expect(tabs[1]!.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[1]);

    fireEvent.keyDown(tabs[1]!, { key: 'End' });
    expect(tabs[3]!.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[3]);

    fireEvent.keyDown(tabs[3]!, { key: 'ArrowRight' });
    expect(tabs[0]!.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[0]);

    fireEvent.keyDown(tabs[0]!, { key: 'ArrowLeft' });
    expect(tabs[3]!.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[3]);

    fireEvent.keyDown(tabs[3]!, { key: 'Home' });
    expect(tabs[0]!.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(tabs[0]);
  });
});
