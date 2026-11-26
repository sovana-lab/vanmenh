import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { HopBanModal } from '../src/components/HopBanModal';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { SavedProfilesModal } from '../src/components/SavedProfilesModal';
import { Step1Calibration } from '../src/components/Step1Calibration';
import { TopographicTimeRing } from '../src/components/TopographicTimeRing';
import { copyTextSafe, copyTextWithFallback } from '../src/lib/clipboard';
import { sacredAudio } from '../src/lib/sacredAudio';
import { buildPlainTextDossier } from '../src/lib/textDossier';
import {
  createBlankBirthProfile,
  DEMO_PRESETS,
  loadSavedProfiles,
  saveProfileToStorage,
} from '../src/lib/urlState';
import { createMockBundle, createMockRectification } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function readPngDimensions(buf: Buffer): { width: number; height: number } {
  // PNG IHDR chunk starts at byte 16: width (4 bytes BE), height (4 bytes BE)
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('Milestone M1 Regression Suite (R1 Audio, Blockers 1–3, R4 Social & ECC Polish)', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    sacredAudio.setEnabled(false);
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('Blocker 1: opening Step 1 with blank profile and typing 20-char fullName issues 0 chart/rect calls, while Realm V gieo-que still fetches bundle', async () => {
    const mockBundle = createMockBundle('saigon-1968');
    const mockRect = createMockRectification('IN_PROGRESS', 'EXACT_TIME');
    const apiCalls: string[] = [];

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

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        apiCalls.push(url);
        if (url === '/api/thien-thoi') {
          return new Response(JSON.stringify({ solarDate: '2026-11-26', shichenBranch: 5 }), {
            status: 200,
          });
        }
        if (url === '/api/chart/bundle') {
          return new Response(JSON.stringify(mockBundle), { status: 200 });
        }
        if (url === '/api/rectification/init') {
          return new Response(JSON.stringify(mockRect), { status: 200 });
        }
        if (url === '/api/calendar/convert') {
          return new Response(
            JSON.stringify({
              solar: { year: 1990, month: 5, day: 15, isoDate: '1990-05-15' },
              lunar: { lunarYear: 1990, lunarMonth: 4, lunarDay: 21, isLeapMonth: false, calendarMode: 'VN_UTC7' },
              leapInfo: { lunarYear: 1990, calendarMode: 'VN_UTC7', offsetSeconds: 25200, leapMonth: 5, months: [] },
              monthDays: 30,
            }),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 200 });
      }),
    );

    render(<App />);
    const openBtn = document.getElementById('vm-open-calibration-btn') as HTMLButtonElement;
    expect(openBtn).not.toBeNull();
    fireEvent.click(openBtn);

    const nameInput = await waitFor(() => {
      const el = document.getElementById('vm-fullname') as HTMLInputElement | null;
      expect(el).not.toBeNull();
      return el!;
    });

    const twentyCharName = 'Nguyen Van Hoang Nam';
    for (let i = 1; i <= twentyCharName.length; i++) {
      fireEvent.change(nameInput, { target: { value: twentyCharName.slice(0, i) } });
    }

    await act(async () => {
      await new Promise((r) => setTimeout(r, 420));
    });

    expect(apiCalls.filter((u) => u === '/api/chart/bundle')).toHaveLength(0);
    expect(apiCalls.filter((u) => u === '/api/rectification/init')).toHaveLength(0);

    // Entering valid birth date in Step 1 debounces (~350ms) and fires bundle + rect once
    fireEvent.change(document.getElementById('vm-day') as HTMLInputElement, { target: { value: '15' } });
    fireEvent.change(document.getElementById('vm-month') as HTMLInputElement, { target: { value: '5' } });
    fireEvent.change(document.getElementById('vm-year') as HTMLInputElement, { target: { value: '1990' } });

    expect(apiCalls.filter((u) => u === '/api/chart/bundle')).toHaveLength(0);
    await waitFor(
      () => {
        expect(apiCalls.filter((u) => u === '/api/chart/bundle')).toHaveLength(1);
        expect(apiCalls.filter((u) => u === '/api/rectification/init')).toHaveLength(1);
      },
      { timeout: 1000 },
    );
  });

  it('Blocker 1: switching to Gieo Quẻ from Landing still fetches /api/chart/bundle when !hasBirthProfile', async () => {
    const mockBundle = createMockBundle('saigon-1968');
    const apiCalls: string[] = [];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        apiCalls.push(url);
        if (url === '/api/thien-thoi') {
          return new Response(JSON.stringify({ solarDate: '2026-11-26', shichenBranch: 5 }), { status: 200 });
        }
        if (url === '/api/chart/bundle') {
          return new Response(JSON.stringify(mockBundle), { status: 200 });
        }
        return new Response('{}', { status: 200 });
      }),
    );

    render(<App />);
    const gieoQueBtn = screen.getByRole('button', { name: 'Gieo Quẻ Hỏi Việc Ngay' });
    fireEvent.click(gieoQueBtn);

    await waitFor(() => {
      expect(apiCalls.filter((u) => u === '/api/chart/bundle').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('Blocker 2: HopBanModal sends hour: 0 for 00:30, keeps cleared numeric drafts empty, and aborts superseded/closed requests', async () => {
    const capturedBodies: Array<{ personA: { hour: number; minute: number } }> = [];
    const capturedSignals: AbortSignal[] = [];

    vi.spyOn(globalThis, 'fetch').mockImplementation((_input, init) => {
      if (init?.body) {
        capturedBodies.push(JSON.parse(String(init.body)));
      }
      if (init?.signal) {
        capturedSignals.push(init.signal);
      }
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });

    const prof = {
      ...createBlankBirthProfile(),
      fullName: 'Người A',
      hasBirthDate: true,
      year: 1994,
      month: 6,
      day: 18,
      hour: 10,
      minute: 15,
    };

    const { rerender } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <HopBanModal isOpen={true} currentProfile={prof} savedProfiles={[]} onClose={() => {}} />
        </MotionConfig>
      </LazyMotion>,
    );

    const hourA = document.getElementById('hopban-a-hour') as HTMLInputElement;
    const minA = document.getElementById('hopban-a-minute') as HTMLInputElement;
    const yearTarget = document.getElementById('hopban-year') as HTMLInputElement;

    // Clearing numeric drafts must remain '' without snapping to 0 or 2026
    fireEvent.change(hourA, { target: { value: '' } });
    expect(hourA.value).toBe('');
    fireEvent.change(yearTarget, { target: { value: '' } });
    expect(yearTarget.value).toBe('');

    // Restore target year & enter Early-Tý 00:30
    fireEvent.change(yearTarget, { target: { value: '2026' } });
    fireEvent.change(hourA, { target: { value: '0' } });
    fireEvent.change(minA, { target: { value: '30' } });

    const runBtn = screen.getByTestId('run-hopban-btn');
    fireEvent.click(runBtn);
    await waitFor(() => {
      expect(capturedBodies).toHaveLength(1);
    });
    expect(capturedBodies[0]!.personA.hour).toBe(0);
    expect(capturedBodies[0]!.personA.minute).toBe(30);
    expect(capturedSignals[0]!.aborted).toBe(false);

    // Supersede request #1 by clicking again
    fireEvent.click(runBtn);
    await waitFor(() => {
      expect(capturedSignals).toHaveLength(2);
    });
    expect(capturedSignals[0]!.aborted).toBe(true);
    expect(capturedSignals[1]!.aborted).toBe(false);

    // Closing modal aborts in-flight request #2
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <HopBanModal isOpen={false} currentProfile={prof} savedProfiles={[]} onClose={() => {}} />
        </MotionConfig>
      </LazyMotion>,
    );
    expect(capturedSignals[1]!.aborted).toBe(true);
  });

  it('Blocker 3: saveProfileToStorage rejects blank profiles and preserves 2 distinct custom profiles; SavedProfilesModal disables blank save', () => {
    const blank = createBlankBirthProfile();
    expect(saveProfileToStorage(blank)).toHaveLength(0);
    expect(loadSavedProfiles()).toHaveLength(0);

    const profileA = {
      ...blank,
      id: 'custom',
      hasBirthDate: true,
      hasBirthTime: true,
      fullName: 'Nguyễn Văn A',
      year: 1990,
      month: 5,
      day: 15,
    };
    const profileB = {
      ...blank,
      id: 'custom',
      hasBirthDate: true,
      hasBirthTime: true,
      fullName: 'Trần Thị B',
      year: 1998,
      month: 11,
      day: 20,
    };

    const afterA = saveProfileToStorage(profileA);
    expect(afterA).toHaveLength(1);
    const afterB = saveProfileToStorage(profileB);
    expect(afterB).toHaveLength(2);

    const stored = loadSavedProfiles();
    expect(stored).toHaveLength(2);
    expect(stored.map((p) => p.fullName)).toEqual(['Trần Thị B', 'Nguyễn Văn A']);
    expect(stored[0]!.id).not.toBe(stored[1]!.id);
    expect(stored[0]!.id).not.toBe('custom');

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <SavedProfilesModal
            isOpen={true}
            savedProfiles={stored}
            currentProfile={blank}
            onSaveCurrent={() => {}}
            onLoadProfile={() => {}}
            onDeleteProfile={() => {}}
            onClose={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const saveBtn = screen.getByRole('button', { name: /Lưu hồ sơ hiện tại/i }) as HTMLButtonElement;
    expect(saveBtn.disabled).toBe(true);
    expect(document.body.textContent).not.toContain('1/1/1995');
    expect(document.body.textContent).not.toContain('không gửi dữ liệu ra ngoài');
    expect(document.body.textContent).toContain('máy chủ chỉ tính toán tức thời');
  });

  it('R1 Audio: defaults disabled, tracks isPlaying() accurately, sets audioSession.type="playback", unlocks instead of muting when enabled && !isPlaying()', async () => {
    let fakeCtxState: AudioContextState | 'interrupted' = 'suspended';
    const resumeSpy = vi.fn(async () => {
      fakeCtxState = 'running';
      fakeCtx.state = 'running';
      fakeCtx.onstatechange?.();
    });
    const fakeParam = {
      value: 0,
      setValueAtTime: vi.fn(),
      linearRampToValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
      setTargetAtTime: vi.fn(),
      cancelScheduledValues: vi.fn(),
    };
    const fakeNode = () => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      gain: { ...fakeParam },
      frequency: { ...fakeParam },
      delayTime: { ...fakeParam },
      threshold: { ...fakeParam },
      knee: { ...fakeParam },
      ratio: { ...fakeParam },
      attack: { ...fakeParam },
      release: { ...fakeParam },
      type: 'sine',
      onended: null as (() => void) | null,
    });
    const fakeCtx: {
      state: AudioContextState | 'interrupted';
      currentTime: number;
      destination: object;
      resume: typeof resumeSpy;
      suspend: () => Promise<void>;
      onstatechange: (() => void) | null;
      createDynamicsCompressor: () => ReturnType<typeof fakeNode>;
      createGain: () => ReturnType<typeof fakeNode>;
      createBiquadFilter: () => ReturnType<typeof fakeNode>;
      createOscillator: () => ReturnType<typeof fakeNode>;
      createDelay: () => ReturnType<typeof fakeNode>;
    } = {
      state: fakeCtxState,
      currentTime: 0,
      destination: {},
      resume: resumeSpy,
      suspend: vi.fn(async () => {
        fakeCtxState = 'suspended';
        fakeCtx.state = 'suspended';
      }),
      onstatechange: null,
      createDynamicsCompressor: fakeNode,
      createGain: fakeNode,
      createBiquadFilter: fakeNode,
      createOscillator: fakeNode,
      createDelay: fakeNode,
    };

    vi.stubGlobal('AudioContext', function MockAudioContext() {
      return fakeCtx;
    });
    const mediaPlaySpy = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined);
    const audioSessionMock = { type: 'auto' };
    Object.defineProperty(navigator, 'audioSession', {
      value: audioSessionMock,
      configurable: true,
    });

    expect(sacredAudio.isEnabled()).toBe(false);
    expect(sacredAudio.isPlaying()).toBe(false);

    const events: Array<{ enabled: boolean; playing: boolean }> = [];
    const unsub = sacredAudio.subscribe((enabled, playing) => {
      events.push({ enabled, playing });
    });

    render(<App />);
    const audioBtn = screen.getByRole('button', { name: 'Nhạc nền & Âm thanh tĩnh thất' });
    expect(audioBtn.getAttribute('aria-pressed')).toBe('false');
    expect(document.querySelector('.vm-eq-bars')).toBeNull();

    // Clicking audio button enables, sets audioSession.type='playback', and transitions to playing once running
    await act(async () => {
      fireEvent.click(audioBtn);
      await Promise.resolve();
    });
    expect(audioSessionMock.type).toBe('playback');
    expect(mediaPlaySpy).toHaveBeenCalled();
    expect(sacredAudio.isEnabled()).toBe(true);
    expect(sacredAudio.isPlaying()).toBe(true);
    expect(audioBtn.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('.vm-eq-bars')).not.toBeNull();

    // Simulate iOS 'interrupted' state: isPlaying() becomes false, equalizer hides, toggle() unlocks instead of muting
    await act(async () => {
      fakeCtxState = 'interrupted';
      fakeCtx.state = 'interrupted';
      fakeCtx.onstatechange?.();
    });
    expect(sacredAudio.isEnabled()).toBe(true);
    expect(sacredAudio.isPlaying()).toBe(false);
    expect(audioBtn.getAttribute('aria-pressed')).toBe('false');
    expect(document.querySelector('.vm-eq-bars')).toBeNull();

    await act(async () => {
      fireEvent.click(audioBtn);
      await Promise.resolve();
    });
    expect(sacredAudio.isEnabled()).toBe(true);
    expect(sacredAudio.isPlaying()).toBe(true);
    expect(resumeSpy).toHaveBeenCalled();
    expect(events.some((e) => e.playing === true)).toBe(true);
    unsub();

    // Check vercel.json CSP & silence.wav asset
    const vercelCfg = JSON.parse(readFileSync(resolve(process.cwd(), '../../vercel.json'), 'utf8')) as {
      headers: Array<{ headers: Array<{ key: string; value: string }> }>;
    };
    const cspHeader = vercelCfg.headers[0]!.headers.find((h) => h.key === 'Content-Security-Policy')!.value;
    expect(cspHeader).toContain("media-src 'self' data: blob:;");
    expect(cspHeader).toContain("script-src 'self';");

    const wavBuf = readFileSync(resolve(process.cwd(), 'public/audio/silence.wav'));
    expect(wavBuf.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(wavBuf.subarray(8, 12).toString('ascii')).toBe('WAVE');
  });

  it('R4: OpenGraph/Twitter tags + 1200x630 og-cover.png, clipboard fallback, readable .TXT status, TopographicTimeRing pointerEvents, Landing footer X-Ray guard, and >=16px <select>s', async () => {
    const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    for (const tag of ['og:title', 'og:description', 'og:image', 'og:url', 'og:type', 'og:locale', 'twitter:card']) {
      expect(indexHtml).toContain(tag);
    }
    expect(indexHtml).toContain('vi_VN');
    expect(indexHtml).toContain('summary_large_image');
    expect(indexHtml).toContain('/brand/og-cover.png');

    const ogPng = readFileSync(resolve(process.cwd(), 'public/brand/og-cover.png'));
    expect(readPngDimensions(ogPng)).toEqual({ width: 1200, height: 630 });

    // Clipboard fallback when navigator.clipboard.writeText rejects
    const execCommandMock = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, 'execCommand', { value: execCommandMock, configurable: true });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('NotAllowedError')) },
      configurable: true,
    });
    const ok = await copyTextSafe('https://vanmenh-tuvi.vercel.app/#test');
    expect(ok).toBe(true);
    expect(execCommandMock).toHaveBeenCalledWith('copy');

    let optimisticFired = false;
    await copyTextWithFallback('0834310806', {
      onOptimisticStart: () => {
        optimisticFired = true;
      },
    });
    expect(optimisticFired).toBe(true);

    // .TXT export contains no raw rectification enum tokens
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');
    for (const status of ['HOSPITAL_VERIFIED', 'IN_PROGRESS', 'LOCKED', 'INVARIANT_INTERSECTION'] as const) {
      const dossier = buildPlainTextDossier(profile, bundle, createMockRectification(status, 'EXACT_TIME'));
      expect(dossier).not.toContain(status);
    }

    // TopographicTimeRing corner <text> elements have pointerEvents="none"
    const { container: topoContainer } = render(
      <LazyMotion features={domAnimation} strict>
        <TopographicTimeRing
          sheet={bundle.activeSheet}
          temporal={bundle.temporal}
          selectedBranch={bundle.activeSheet.menhBranch}
          onSelectBranch={() => {}}
        />
      </LazyMotion>,
    );
    const cornerTexts = Array.from(topoContainer.querySelectorAll('svg text')).filter((el) => {
      const txt = el.textContent ?? '';
      return (
        txt.includes('GIỜ SINH THẬT') ||
        txt.includes('CANH GIỜ') ||
        txt.includes('BIỂU ĐỒ 12 CUNG')
      );
    });
    expect(cornerTexts).toHaveLength(3);
    for (const el of cornerTexts) {
      expect(el.getAttribute('pointer-events')).toBe('none');
    }

    // Landing footer hides/omits dead X-Ray button when bundle === null
    cleanup();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ solarDate: '2026-11-26', shichenBranch: 5 }), { status: 200 })),
    );
    render(<App />);
    expect(screen.queryByRole('button', { name: 'Kiểm chứng Học thuật & Cổ thư gốc' })).toBeNull();

    // <select> elements have no <16px inline fontSize overrides
    cleanup();
    render(
      <LazyMotion features={domAnimation} strict>
        <Step1Calibration
          profile={{ ...DEMO_PRESETS[0]!.profile, hasBirthDate: true, hasBirthTime: true }}
          temporal={bundle.temporal}
          isLunarDivergentVnCn={false}
          onUpdateProfile={() => {}}
          onSelectPreset={() => {}}
          onProceedStep2={() => {}}
          onSkipToStep3={() => {}}
        />
      </LazyMotion>,
    );
    expect((document.getElementById('vm-shichen-quick') as HTMLSelectElement).style.fontSize).toBe('');

    render(
      <LazyMotion features={domAnimation} strict>
        <PalaceEditorialSheet
          profileName={profile.fullName}
          gender={profile.gender}
          sheet={bundle.activeSheet}
          temporal={bundle.temporal}
          onChangeTargetYear={() => {}}
        />
      </LazyMotion>,
    );
    expect((document.getElementById('vm-target-year') as HTMLSelectElement).style.fontSize).toBe('');
  });
});
