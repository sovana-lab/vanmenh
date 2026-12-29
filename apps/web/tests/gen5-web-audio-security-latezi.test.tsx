/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReadingDocumentV2 } from '../../../shared/contracts/index.js';
import { PalaceCell } from '../src/components/palace-editorial/PalaceCell';
import { PalaceSightlineOverlay } from '../src/components/palace-editorial/PalaceSightlineOverlay';
import {
  computeSightlineData,
  getCellBridgeAnchor,
} from '../src/components/palace-editorial/palaceGeometry';
import {
  computeReadingContentFingerprint,
  PlainReadingView,
} from '../src/components/plain-reading/PlainReadingView';
import {
  ReadingAudioPlayer,
  type DeepChapterDocumentV2,
} from '../src/components/plain-reading/ReadingAudioPlayer';
import { BirthProfileForm } from '../src/components/studio/BirthProfileForm';
import { LandingPage, type LandingPageProps } from '../src/components/studio/LandingPage';
import type { Destination } from '../src/east/studioDestination';
import { useEastBundleAndSync } from '../src/east/useEastBundleAndSync';
import {
  createBlankBirthProfile,
  DEMO_PRESETS,
  serializeProfileToUrl,
  type BirthProfileState,
} from '../src/lib/urlState';
import {
  ChunkedSpeechPlayer,
  pickVietnameseVoice,
} from '../src/lib/voiceTts';
import type { FiveElementVi, WebPalaceViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

class MockSpeechSynthesisUtterance {
  public text: string;
  public lang = '';
  public rate = 1;
  public pitch = 1;
  public voice: SpeechSynthesisVoice | null = null;
  public onend: ((ev: Event) => void) | null = null;
  public onerror: ((ev: { error?: string }) => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

interface SynthEvent {
  op: 'speak' | 'cancel' | 'pause' | 'resume';
  text?: string;
}

function makeMockSynth(
  voices: Partial<SpeechSynthesisVoice>[],
  options: { stickyPausedOnCancel?: boolean } = {},
) {
  const events: SynthEvent[] = [];
  const utterances: MockSpeechSynthesisUtterance[] = [];
  const listeners = new Map<string, Set<EventListener>>();

  const synth = {
    speaking: false,
    paused: false,
    speak: vi.fn((u: MockSpeechSynthesisUtterance) => {
      synth.speaking = true;
      synth.paused = false;
      utterances.push(u);
      events.push({ op: 'speak', text: u.text });
    }),
    cancel: vi.fn(() => {
      synth.speaking = false;
      if (!options.stickyPausedOnCancel) {
        synth.paused = false;
      }
      events.push({ op: 'cancel' });
    }),
    pause: vi.fn(() => {
      synth.paused = true;
      events.push({ op: 'pause' });
    }),
    resume: vi.fn(() => {
      synth.paused = false;
      events.push({ op: 'resume' });
    }),
    getVoices: vi.fn(() => voices as SpeechSynthesisVoice[]),
    addEventListener: vi.fn((type: string, cb: EventListener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(cb);
    }),
    removeEventListener: vi.fn((type: string, cb: EventListener) => {
      listeners.get(type)?.delete(cb);
    }),
  };

  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    writable: true,
    value: synth,
  });
  vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance);

  return { synth, events, utterances };
}

function createReadingDoc(chapterBodyVi: string): ReadingDocumentV2 {
  const chapter: DeepChapterDocumentV2 = {
    id: 'ban-than',
    titleVi: 'Bản thân và khí chất',
    hasTuViRules: true,
    hasBaziCrossCheck: false,
    leadParagraphVi: 'Bạn có nền tảng điềm tĩnh và giữ nguyên tắc khá rõ.',
    sections: [
      {
        id: 'ban-than-core',
        kind: 'core',
        headingVi: 'Cốt lõi tính cách',
        bodyVi: chapterBodyVi,
      },
    ],
    practicalImplicationVi: 'Giữ nhịp hành động đều đặn theo kế hoạch dài hạn.',
    provenance: { ruleCount: 0, rules: [], supportingExcerpts: [] },
    wordCount: chapterBodyVi.split(/\s+/).length,
    readingMinutes: 2,
  };

  return {
    schemaVersion: '2.0.0',
    ruleVersion: 'gen5-test',
    mode: 'full_6_chapters',
    silo: 'nam-phai',
    targetYear: 2026,
    hero: {
      headlineVi: 'Tiêu đề giữ nguyên hoàn toàn',
      subtitleVi: 'Phụ đề giữ nguyên hoàn toàn',
      keyTakeawaysVi: ['Điểm cốt lõi giữ nguyên'],
      chartBasisMetaVi: 'Nam · 1968 · Giờ Sửu',
    },
    chapters: [chapter],
    palaceDetailsByBranch: {},
    methodologyFooterVi: 'Đối chiếu độc lập Tử Vi và Bát Tự.',
  };
}

function makeLandingProps(overrides: Partial<LandingPageProps> = {}): LandingPageProps {
  return {
    profile: { ...createBlankBirthProfile(), fullName: 'Minh An' },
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

describe('Gen-5 Web Audio Security, UX Correctness, Visual Polish & Late Zi Policy', () => {
  afterEach(() => {
    cleanup();
    document.documentElement.removeAttribute('data-theme');
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('1. CWE-359 Local-Only Vietnamese TTS Privacy Guard', () => {
    it('blocks remote-only (localService: false) Vietnamese voices by default, allows verified localService: true, and permits remote only on explicit opt-in', () => {
      const remoteOnlyVoices = [
        { name: 'Microsoft NamMinh Online (Natural)', lang: 'vi-VN', localService: false },
        { name: 'Microsoft HoaiMy Online (Natural)', lang: 'vi-VN', localService: false },
      ] as SpeechSynthesisVoice[];

      // Default local-only blocks remote voices
      const blocked = pickVietnameseVoice(remoteOnlyVoices, 'nam-minh');
      expect(blocked.status).toBe('remote-opt-in-required');
      expect(blocked.voice).toBeUndefined();
      expect(blocked.isLocalVoice).toBe(false);
      expect(blocked.hasLocalVietnameseVoice).toBe(false);
      expect(blocked.hasRemoteVietnameseVoice).toBe(true);

      // ChunkedSpeechPlayer refuses to synthesize without explicit opt-in
      const remoteEnv = makeMockSynth(remoteOnlyVoices);
      const statusLog: string[] = [];
      const player = new ChunkedSpeechPlayer({
        onVoiceStatusChange: (status) => statusLog.push(status),
      });

      const startedWithoutOptIn = player.speak('Luận giải bản mệnh chi tiết của riêng bạn.');
      expect(startedWithoutOptIn).toBe(false);
      expect(player.getState()).toBe('idle');
      expect(player.getVoiceStatus()).toBe('remote-opt-in-required');
      expect(statusLog).toContain('remote-opt-in-required');
      expect(remoteEnv.synth.speak).not.toHaveBeenCalled();

      // Explicit allowRemoteVoice: true allows remote synthesis
      const startedWithOptIn = player.speak('Luận giải bản mệnh chi tiết của riêng bạn.', {
        voice: 'nam-minh',
        allowRemoteVoice: true,
      });
      expect(startedWithOptIn).toBe(true);
      expect(player.getState()).toBe('playing');
      expect(player.getVoiceStatus()).toBe('remote-allowed');
      expect(remoteEnv.synth.speak).toHaveBeenCalledTimes(1);
      expect(remoteEnv.utterances[0]?.voice?.name).toContain('NamMinh');
      player.stop();

      // Verified localService: true works seamlessly by default
      const mixedVoices = [
        { name: 'Cloud HoaiMy', lang: 'vi-VN', localService: false },
        { name: 'Local Linh Offline', lang: 'vi-VN', localService: true },
      ] as SpeechSynthesisVoice[];
      const localPick = pickVietnameseVoice(mixedVoices, 'hoai-my');
      expect(localPick.status).toBe('local-available');
      expect(localPick.isLocalVoice).toBe(true);
      expect(localPick.voice?.name).toBe('Local Linh Offline');

      const localEnv = makeMockSynth(mixedVoices);
      const localPlayer = new ChunkedSpeechPlayer();
      expect(localPlayer.speak('Nội dung ngoại tuyến an toàn.', { voice: 'hoai-my' })).toBe(true);
      expect(localPlayer.getVoiceStatus()).toBe('local-available');
      expect(localEnv.synth.speak).toHaveBeenCalledTimes(1);
      expect(localEnv.utterances[0]?.voice?.localService).toBe(true);
      localPlayer.stop();
    });

    it('renders explicit accessible opt-in switch in ReadingAudioPlayer when no local Vietnamese voice exists, and stops playback if opt-in is revoked', () => {
      const { synth } = makeMockSynth([
        { name: 'Cloud NamMinh Online', lang: 'vi-VN', localService: false },
      ]);

      render(
        <ReadingAudioPlayer
          id="gen5-full"
          variant="bar"
          label="Nghe toàn bộ bài luận"
          text="Đoạn luận giải mẫu về bản mệnh và sự nghiệp."
          activeAudioId={null}
          onActiveAudioChange={vi.fn()}
          resetKey="gen5-key-1"
          testId="gen5-audio-bar"
        />,
      );

      const container = screen.getByTestId('gen5-audio-bar');
      expect(container.getAttribute('data-voice-status')).toBe('remote-opt-in-required');

      const playBtn = screen.getByTestId('gen5-audio-bar-toggle');
      fireEvent.click(playBtn);
      expect(synth.speak).not.toHaveBeenCalled();

      const optInSwitch = screen.getByTestId('gen5-audio-bar-remote-opt-in-toggle');
      expect(optInSwitch.getAttribute('role')).toBe('switch');
      expect(optInSwitch.getAttribute('aria-checked')).toBe('false');
      expect(optInSwitch.className).toContain('min-h-[44px]');
      expect(optInSwitch.textContent).toContain('Giọng đọc trình duyệt ngoài máy (cần đồng ý)');

      // Explicitly opt in, then press Play
      fireEvent.click(optInSwitch);
      expect(optInSwitch.getAttribute('aria-checked')).toBe('true');
      expect(container.getAttribute('data-voice-status')).toBe('remote-allowed');

      fireEvent.click(playBtn);
      expect(synth.speak).toHaveBeenCalledTimes(1);
      expect(container.getAttribute('data-audio-state')).toBe('playing');

      // Revoking opt-in while playing stops playback immediately
      fireEvent.click(optInSwitch);
      expect(optInSwitch.getAttribute('aria-checked')).toBe('false');
      expect(synth.cancel).toHaveBeenCalled();
      expect(container.getAttribute('data-audio-state')).toBe('idle');
    });
  });

  describe('2. SpeechSynthesis resume() after cancel() when replacing a paused session', () => {
    it('calls speechSynthesis.resume() strictly after cancel() and before speak() when replacing a paused reading (even when synth.paused stays sticky)', () => {
      const { synth, events } = makeMockSynth(
        [{ name: 'Offline NamMinh', lang: 'vi-VN', localService: true }],
        { stickyPausedOnCancel: true },
      );

      const playerA = new ChunkedSpeechPlayer();
      const playerB = new ChunkedSpeechPlayer();

      expect(playerA.speak('Chương một: Mở đầu luận giải bản mệnh.')).toBe(true);
      playerA.pause();
      expect(playerA.getState()).toBe('paused');
      expect(synth.paused).toBe(true);

      // Clear prior call log and switch directly to another chapter/player while paused
      events.length = 0;
      expect(playerB.speak('Chương hai: Phân tích sự nghiệp và tài bạch.')).toBe(true);
      expect(playerB.getState()).toBe('playing');

      const cancelIdx = events.findIndex((e) => e.op === 'cancel');
      const resumeIdx = events.findIndex((e) => e.op === 'resume');
      const speakIdx = events.findIndex((e) => e.op === 'speak');

      expect(cancelIdx).toBeGreaterThanOrEqual(0);
      expect(resumeIdx).toBeGreaterThan(cancelIdx);
      expect(speakIdx).toBeGreaterThan(resumeIdx);

      // Also verify same-player Pause -> Stop -> Play sequence
      playerB.pause();
      events.length = 0;
      playerB.stop();
      expect(playerB.speak('Chương ba: Tổng kết đại vận.')).toBe(true);

      const c2 = events.findIndex((e) => e.op === 'cancel');
      const r2 = events.findIndex((e) => e.op === 'resume');
      const s2 = events.findIndex((e) => e.op === 'speak');
      expect(c2).toBeGreaterThanOrEqual(0);
      expect(r2).toBeGreaterThan(c2);
      expect(s2).toBeGreaterThan(r2);

      playerB.stop();
    });
  });

  describe('3. PlainReadingView deterministic body fingerprint resetKey', () => {
    const baseProfile: BirthProfileState = {
      ...createBlankBirthProfile(),
      hasBirthDate: true,
      hasBirthTime: true,
      hourCertaintyMode: 'EXACT_TIME',
      year: 1968,
      month: 5,
      day: 15,
      hour: 1,
      minute: 15,
    };

    it('updates fingerprint and resets active playback when chapter body changes with identical hero text, and stays stable on unrelated rerenders', () => {
      const { synth } = makeMockSynth([
        { name: 'Offline NamMinh', lang: 'vi-VN', localService: true },
      ]);

      const bundleV1 = {
        ...createMockBundle('saigon-1968'),
        readingDocument: createReadingDoc('Đoạn luận giải thứ nhất với nội dung gốc ban đầu.'),
      };
      const bundleV1Clone = {
        ...createMockBundle('saigon-1968'),
        readingDocument: createReadingDoc('Đoạn luận giải thứ nhất với nội dung gốc ban đầu.'),
      };
      const bundleV2BodyChanged = {
        ...createMockBundle('saigon-1968'),
        readingDocument: createReadingDoc(
          'Đoạn luận giải đã cập nhật hoàn toàn phần thân chương trong khi tiêu đề hero giữ nguyên.',
        ),
      };

      const fp1 = computeReadingContentFingerprint(bundleV1.readingDocument, bundleV1, false);
      const fp1Clone = computeReadingContentFingerprint(
        bundleV1Clone.readingDocument,
        bundleV1Clone,
        false,
      );
      const fp2 = computeReadingContentFingerprint(
        bundleV2BodyChanged.readingDocument,
        bundleV2BodyChanged,
        false,
      );

      expect(fp1).toBe(fp1Clone);
      expect(fp2).not.toBe(fp1);

      const { rerender } = render(
        <PlainReadingView
          profile={baseProfile}
          bundle={bundleV1}
          isInvariantBundle={false}
          feedbackChartContext={null}
          onOpenBoard={vi.fn()}
          onOpenBaziLiuyao={vi.fn()}
          onOpenRectification={vi.fn()}
        />,
      );

      const audioBar = screen.getByTestId('reading-audio-full');
      const playBtn = screen.getByTestId('reading-audio-full-toggle');
      fireEvent.click(playBtn);
      expect(audioBar.getAttribute('data-audio-state')).toBe('playing');
      expect(synth.speak).toHaveBeenCalledTimes(1);

      const cancelCountBeforeUnrelated = synth.cancel.mock.calls.length;

      // Unrelated rerender (new callback references + cloned identical reading doc) MUST NOT reset playback
      rerender(
        <PlainReadingView
          profile={{ ...baseProfile }}
          bundle={bundleV1Clone}
          isInvariantBundle={false}
          feedbackChartContext={null}
          onOpenBoard={vi.fn()}
          onOpenBaziLiuyao={vi.fn()}
          onOpenRectification={vi.fn()}
        />,
      );

      expect(audioBar.getAttribute('data-audio-state')).toBe('playing');
      expect(synth.cancel.mock.calls.length).toBe(cancelCountBeforeUnrelated);

      // Chapter body changes with IDENTICAL hero text MUST change resetKey and stop stale playback
      rerender(
        <PlainReadingView
          profile={baseProfile}
          bundle={bundleV2BodyChanged}
          isInvariantBundle={false}
          feedbackChartContext={null}
          onOpenBoard={vi.fn()}
          onOpenBaziLiuyao={vi.fn()}
          onOpenRectification={vi.fn()}
        />,
      );

      expect(audioBar.getAttribute('data-audio-state')).toBe('idle');
      expect(synth.cancel.mock.calls.length).toBeGreaterThan(cancelCountBeforeUnrelated);
    });
  });

  describe('4. useEastBundleAndSync popstate ?tab=chon-ngay#top vs 01..06 anchor guard', () => {
    beforeEach(() => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(JSON.stringify({}), { status: 200 })),
      );
      const active = {
        ...DEMO_PRESETS[0]!.profile,
        id: 'active-gen5',
        hasBirthDate: true,
        hasBirthTime: true,
      };
      const initialUrl = new URL(serializeProfileToUrl(active, 3, { realm: 'tu-vi' }), 'http://localhost');
      window.history.replaceState(null, '', `/vi/east${initialUrl.hash}&view=plain`);
    });

    it('honors ?tab=chon-ngay#top on popstate while still protecting 01..06 chapter anchors from hash-wipe', () => {
      const active: BirthProfileState = {
        ...DEMO_PRESETS[0]!.profile,
        id: 'active-gen5',
        hasBirthDate: true,
        hasBirthTime: true,
        hourOrigin: 'entered',
      };
      const profileRef = { current: active };
      const setProfile = vi.fn<React.Dispatch<React.SetStateAction<BirthProfileState>>>();
      const setHasCast = vi.fn<React.Dispatch<React.SetStateAction<boolean>>>();
      const setDestination = vi.fn<(next: Destination) => void>();
      const clearRectificationState = vi.fn<() => void>();
      const setSelectedBranch = vi.fn<React.Dispatch<React.SetStateAction<number | null>>>();

      renderHook(() =>
        useEastBundleAndSync({
          route: 'studio',
          profile: active,
          profileRef,
          setProfile,
          hasCast: true,
          setHasCast,
          hasRealBirthDate: true,
          isStandaloneToolView: false,
          isLandingRoute: false,
          primaryTab: 'la-so',
          destination: 'plain',
          setDestination,
          toolSubTab: 'bazi-liuyao',
          inquiryNowMs: 1_700_000_000_000,
          customCoinLines: null,
          rectification: null,
          rectAnswers: [],
          effectiveRectStatus: null,
          shareMaskName: false,
          clearRectificationState,
          setSelectedBranch,
        }),
      );

      // 1) Pure in-page chapter anchor must NOT wipe chart state
      act(() => {
        window.history.pushState(null, '', '/vi/east#chapter-ban-than');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      expect(setDestination).not.toHaveBeenCalled();
      expect(setProfile).not.toHaveBeenCalled();
      expect(setHasCast).not.toHaveBeenCalled();

      // 2) Explicit tool search query with #top anchor MUST restore tool destination
      act(() => {
        window.history.pushState(null, '', '/vi/east?tab=chon-ngay#top');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      expect(setDestination).toHaveBeenCalledWith('chon-ngay');
      expect(setHasCast).toHaveBeenCalledWith(true);
    });
  });

  describe('5. LandingPage modifier clicks, prefers-reduced-motion scroll & focus restore', () => {
    it('does not preventDefault on Ctrl/Cmd/Shift/Alt/middle-click of /agents link, while intercepting plain left-click', () => {
      const onOpenAgents = vi.fn();
      render(<LandingPage {...makeLandingProps({ onOpenAgents })} />);

      const agentsLink = screen.getByRole('link', { name: /Hướng dẫn MCP/i });
      expect(agentsLink.getAttribute('href')).toBe('/agents');

      for (const modifierInit of [
        { ctrlKey: true, button: 0 },
        { metaKey: true, button: 0 },
        { shiftKey: true, button: 0 },
        { altKey: true, button: 0 },
        { button: 1 },
      ]) {
        const evt = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          ...modifierInit,
        });
        agentsLink.dispatchEvent(evt);
        expect(evt.defaultPrevented).toBe(false);
      }
      expect(onOpenAgents).not.toHaveBeenCalled();

      // Unmodified left-click should call preventDefault and invoke onOpenAgents
      const plainEvt = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        button: 0,
      });
      agentsLink.dispatchEvent(plainEvt);
      expect(plainEvt.defaultPrevented).toBe(true);
      expect(onOpenAgents).toHaveBeenCalledTimes(1);
    });

    it('uses behavior: "auto" when prefers-reduced-motion: reduce is active and restores focus to the trigger button on collapse', async () => {
      const scrollIntoViewMock = vi.fn();
      const origScrollIntoView = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = scrollIntoViewMock;

      const origMatchMedia = window.matchMedia;
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion: reduce'),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })) as unknown as typeof window.matchMedia;

      try {
        render(<LandingPage {...makeLandingProps()} />);

        // Trigger inline form from the single unified entry portal CTA to prove focus returns to exact opener
        const startChartTrigger = screen.getByTestId('landing-start-chart-btn');
        fireEvent.click(startChartTrigger);

        expect(screen.getByTestId('landing-inline-form-panel')).toBeTruthy();
        expect(scrollIntoViewMock).toHaveBeenCalledWith({
          block: 'start',
          behavior: 'auto',
        });

        const collapseBtn = screen.getByTestId('landing-collapse-form-btn');
        fireEvent.click(collapseBtn);

        await waitFor(() => {
          expect(screen.queryByTestId('landing-inline-form-panel')).toBeNull();
          expect(document.activeElement).toBe(startChartTrigger);
        });
      } finally {
        Element.prototype.scrollIntoView = origScrollIntoView;
        window.matchMedia = origMatchMedia;
      }
    });
  });

  describe('6. BirthProfileForm advanced drawer #vm-late-zi-policy control', () => {
    it('keeps primary collapsed form clean, exposes #vm-late-zi-policy inside advanced drawer with TermHelpPopover, and updates profile cleanly', () => {
      const onUpdateProfile = vi.fn();
      const profile = {
        ...createBlankBirthProfile(),
        hasBirthDate: true,
        year: 1990,
        month: 5,
        day: 15,
        lateZiPolicy: undefined,
      } as unknown as BirthProfileState;

      const { rerender } = render(
        <BirthProfileForm
          profile={profile}
          temporal={null}
          isLunarDivergentVnCn={false}
          onUpdateProfile={onUpdateProfile}
          onProceedStep2={vi.fn()}
          onSkipToStep3={vi.fn()}
        />,
      );

      // Collapsed by default: zero clutter
      expect(document.getElementById('vm-late-zi-policy')).toBeNull();

      const advancedBtn = screen.getByRole('button', {
        name: /Tùy chọn nâng cao/i,
      });
      expect(advancedBtn.getAttribute('aria-expanded')).toBe('false');
      fireEvent.click(advancedBtn);
      expect(advancedBtn.getAttribute('aria-expanded')).toBe('true');

      const select = document.getElementById('vm-late-zi-policy') as HTMLSelectElement | null;
      expect(select).not.toBeNull();
      expect(select!.value).toBe('next-day');
      expect(select!.className).toContain('min-h-[44px]');

      const label = screen.getByLabelText('Giờ Tý muộn (23:00–23:59)');
      expect(label).toBe(select);

      const options = within(select!).getAllByRole('option');
      expect(options.map((o) => (o as HTMLOptionElement).value)).toEqual([
        'next-day',
        'current-day',
      ]);
      expect(options[0]!.textContent).toBe('Sang ngày hôm sau — mặc định');
      expect(options[1]!.textContent).toBe('Giữ trong ngày hiện tại');

      // TermHelpPopover present for Giờ Tý muộn
      expect(
        screen.getByRole('button', { name: /Giải thích: Giờ Tý muộn \(23:00–23:59\)/i }),
      ).toBeTruthy();

      fireEvent.change(select!, { target: { value: 'current-day' } });
      expect(onUpdateProfile).toHaveBeenCalledWith({ lateZiPolicy: 'current-day' });

      rerender(
        <BirthProfileForm
          profile={{ ...profile, lateZiPolicy: 'current-day' }}
          temporal={null}
          isLunarDivergentVnCn={false}
          onUpdateProfile={onUpdateProfile}
          onProceedStep2={vi.fn()}
          onSkipToStep3={vi.fn()}
        />,
      );
      expect((document.getElementById('vm-late-zi-policy') as HTMLSelectElement).value).toBe(
        'current-day',
      );

      fireEvent.change(document.getElementById('vm-late-zi-policy')!, {
        target: { value: 'next-day' },
      });
      expect(onUpdateProfile).toHaveBeenCalledWith({ lateZiPolicy: 'next-day' });
    });
  });

  describe('7. PalaceCell Hỏa Tinh Unicode/diacritic normalization & Hoàng Giấy polish', () => {
    it('admits NFC, alternate tone, and NFD Hỏa Tinh variants into hung column with Hỏa element while gating non-core auxiliary stars behind showAllStars', () => {
      const bundle = createMockBundle('saigon-1968');
      const basePalace = bundle.activeSheet.palacesByBranch[0]!;
      const bridgeAnchor = getCellBridgeAnchor(2);
      const variants = [
        'Hỏa Tinh', // NFC modern tone
        'Hoả Tinh', // NFC classic tone
        'Hỏa Tinh'.normalize('NFD'), // NFD modern tone
        'Hoả Tinh'.normalize('NFD'), // NFD classic tone
      ];

      for (const variantName of variants) {
        const customPalace: WebPalaceViewModel = {
          ...basePalace,
          minorStars: [
            {
              name: variantName,
              isMajor: false,
              brightness: 'Đắc',
              elementVi: undefined as unknown as FiveElementVi,
              sihuaTransform: null,
            },
            {
              name: 'Thiên Trù',
              isMajor: false,
              brightness: null,
              elementVi: 'Thổ',
              sihuaTransform: null,
            },
          ],
          tamKhongTypes: [],
          luuDongTinh: [],
        };

        const { container, rerender } = render(
          <PalaceCell
            palace={customPalace}
            sheet={bundle.activeSheet}
            activeBranch={null}
            tamPhuongBranches={new Set()}
            isPhiTinh={false}
            showDualDiff={false}
            showAllStars={false}
            showDvMenhOverlay={false}
            showDvSihuaOverlay={false}
            showLnSihuaOverlay={false}
            showBorrowedVcdStars={false}
            effectiveDaiHanBranch={null}
            eastAsianAge={30}
            luuNienBranch={0}
            effectiveTargetYear={2026}
            dvSihuaTags={[]}
            lnSihuaTags={[]}
            sameTuanTriet={false}
            tuanBridgeAnchor={bridgeAnchor}
            trietBridgeAnchor={bridgeAnchor}
            seamAnchors={[]}
            onSelectPalace={vi.fn()}
            onPreviewBranch={vi.fn()}
          />,
        );

        const hungCol = container.querySelector('.laso-minor-col-hung');
        expect(hungCol).not.toBeNull();
        expect(hungCol!.textContent).toContain(variantName);
        expect(hungCol!.querySelector('.elem-Hỏa')).not.toBeNull();
        // Untransformed non-core auxiliary stays gated behind showAllStars
        expect(container.textContent).not.toContain('Thiên Trù');

        // With showAllStars=true, non-core auxiliary becomes visible
        rerender(
          <PalaceCell
            palace={customPalace}
            sheet={bundle.activeSheet}
            activeBranch={null}
            tamPhuongBranches={new Set()}
            isPhiTinh={false}
            showDualDiff={false}
            showAllStars={true}
            showDvMenhOverlay={false}
            showDvSihuaOverlay={false}
            showLnSihuaOverlay={false}
            showBorrowedVcdStars={false}
            effectiveDaiHanBranch={null}
            eastAsianAge={30}
            luuNienBranch={0}
            effectiveTargetYear={2026}
            dvSihuaTags={[]}
            lnSihuaTags={[]}
            sameTuanTriet={false}
            tuanBridgeAnchor={bridgeAnchor}
            trietBridgeAnchor={bridgeAnchor}
            seamAnchors={[]}
            onSelectPalace={vi.fn()}
            onPreviewBranch={vi.fn()}
          />,
        );
        expect(container.textContent).toContain('Thiên Trù');
        cleanup();
      }
    });

    it('applies +0.08 Hoàng Giấy sightline opacity boost on PalaceSightlineOverlay and defines Hoàng Giấy hairline CSS richness', () => {
      const plainReadingCss = readFileSync(
        resolve(__dirname, '../src/components/plain-reading/plainReading.css'),
        'utf8',
      );
      expect(plainReadingCss).toContain('[data-theme="hoang-giay"] .vm-chapter-nav .vm-reading-progress-bar');

      document.documentElement.setAttribute('data-theme', 'hoang-giay');
      const { container } = render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <PalaceSightlineOverlay
              activeBranch={2}
              isPhiTinh={false}
              shouldReduceMotion={true}
              sightlineData={computeSightlineData(2)}
              phiArrowPaths={[]}
              gridSize={{ w: 400, h: 400 }}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      const svg = container.querySelector<SVGSVGElement>('[data-testid="laso-sightlines"]');
      expect(svg).not.toBeNull();
      expect(svg!.style.getPropertyValue('--sightline-tamhop-opacity')).toBe('0.56');
      expect(svg!.style.getPropertyValue('--sightline-tamhop-chord-opacity')).toBe('0.40');
      expect(svg!.style.getPropertyValue('--sightline-xung-opacity')).toBe('0.74');
      expect(svg!.style.getPropertyValue('--sightline-nhihop-opacity')).toBe('0.60');
    });
  });
});
