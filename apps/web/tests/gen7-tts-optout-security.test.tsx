/** @vitest-environment jsdom */
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReadingAudioPlayer } from '../src/components/plain-reading/ReadingAudioPlayer';
import { sacredAudio } from '../src/lib/sacredAudio';
import { ChunkedSpeechPlayer, type VoiceAvailabilityStatus } from '../src/lib/voiceTts';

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

function makeMockSynth(initialVoices: Partial<SpeechSynthesisVoice>[]) {
  let currentVoices = initialVoices as SpeechSynthesisVoice[];
  const utterances: MockSpeechSynthesisUtterance[] = [];
  const listeners = new Map<string, Set<EventListener>>();

  const synth = {
    speaking: false,
    paused: false,
    speak: vi.fn((u: MockSpeechSynthesisUtterance) => {
      synth.speaking = true;
      synth.paused = false;
      utterances.push(u);
    }),
    cancel: vi.fn(() => {
      synth.speaking = false;
      synth.paused = false;
    }),
    pause: vi.fn(() => {
      synth.paused = true;
    }),
    resume: vi.fn(() => {
      synth.paused = false;
    }),
    getVoices: vi.fn(() => currentVoices),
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

  const setVoices = (nextVoices: Partial<SpeechSynthesisVoice>[], dispatch = true) => {
    currentVoices = nextVoices as SpeechSynthesisVoice[];
    if (dispatch) {
      const event = new Event('voiceschanged');
      for (const cb of [...(listeners.get('voiceschanged') ?? [])]) {
        cb(event);
      }
    }
  };

  return { synth, utterances, setVoices, listeners };
}

const LOCAL_NAM_MINH: Partial<SpeechSynthesisVoice> = {
  name: 'Microsoft NamMinh Local',
  lang: 'vi-VN',
  localService: true,
};

const LOCAL_HOAI_MY: Partial<SpeechSynthesisVoice> = {
  name: 'Microsoft HoaiMy Local',
  lang: 'vi-VN',
  localService: true,
};

const REMOTE_NAM_MINH: Partial<SpeechSynthesisVoice> = {
  name: 'Microsoft NamMinh Online (Natural)',
  lang: 'vi-VN',
  localService: false,
};

const REMOTE_HOAI_MY: Partial<SpeechSynthesisVoice> = {
  name: 'Microsoft HoaiMy Online (Natural)',
  lang: 'vi-VN',
  localService: false,
};

const MULTI_CHUNK_TEXT = [
  'Đoạn một giới thiệu tổng quan về bản mệnh, cung Mệnh và khí chất cốt lõi của đương số trong năm hiện tại.',
  'Đoạn hai phân tích sâu hơn về sự nghiệp, công danh và cách giữ nhịp ổn định trước những thay đổi lớn.',
  'Đoạn ba tổng kết phương hướng hành động thực tế giúp cân bằng tài chính, sức khỏe và đời sống tinh thần.',
].join('\n\n');

describe('Gen-7 TTS Live Remote Opt-Out Propagation & Voice-Switch Ownership Security (CR #30, #26, #27)', () => {
  beforeEach(() => {
    sacredAudio.setDucked(false);
  });

  afterEach(() => {
    cleanup();
    sacredAudio.setDucked(false);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('CR #30: ChunkedSpeechPlayer live setAllowRemoteVoice() & voiceschanged enforcement', () => {
    it('immediately stops playback on setAllowRemoteVoice(false) while playing on a remote voice and emits zero further remote chunks', () => {
      const { synth, utterances } = makeMockSynth([REMOTE_NAM_MINH, REMOTE_HOAI_MY]);
      const statuses: VoiceAvailabilityStatus[] = [];
      const player = new ChunkedSpeechPlayer({
        onVoiceStatusChange: (s) => statuses.push(s),
      });

      expect(player.speak(MULTI_CHUNK_TEXT, { voice: 'nam-minh', allowRemoteVoice: true })).toBe(
        true,
      );
      expect(player.getState()).toBe('playing');
      expect(utterances).toHaveLength(1);
      expect(utterances[0].voice?.localService).toBe(false);
      expect(sacredAudio.isDucked()).toBe(true);

      synth.cancel.mockClear();

      // Opt out live mid-playback
      player.setAllowRemoteVoice(false);

      expect(synth.cancel).toHaveBeenCalledTimes(1);
      expect(player.getState()).toBe('idle');
      expect(player.getVoiceStatus()).toBe('remote-opt-in-required');
      expect(statuses[statuses.length - 1]).toBe('remote-opt-in-required');
      expect(sacredAudio.isDucked()).toBe(false);

      // Stale onend on the cancelled remote utterance must NEVER speak chunk 2
      utterances[0].onend?.(new Event('end'));
      expect(utterances).toHaveLength(1);
      expect(synth.speak).toHaveBeenCalledTimes(1);
    });

    it('immediately stops paused remote playback on setAllowRemoteVoice(false) and refuses resume', () => {
      const { synth, utterances } = makeMockSynth([REMOTE_NAM_MINH]);
      const player = new ChunkedSpeechPlayer();

      expect(player.speak(MULTI_CHUNK_TEXT, { voice: 'nam-minh', allowRemoteVoice: true })).toBe(
        true,
      );
      player.pause();
      expect(player.getState()).toBe('paused');

      synth.cancel.mockClear();
      player.setAllowRemoteVoice(false);

      expect(synth.cancel).toHaveBeenCalledTimes(1);
      expect(player.getState()).toBe('idle');

      // Calling resume afterwards does nothing
      synth.resume.mockClear();
      player.resume();
      expect(synth.resume).not.toHaveBeenCalled();
      expect(utterances).toHaveLength(1);
    });

    it('immediately stops playback when voiceschanged drops the last local Vietnamese voice while allowRemoteVoice is false', () => {
      const { synth, utterances, setVoices } = makeMockSynth([LOCAL_NAM_MINH, REMOTE_NAM_MINH]);
      const statuses: VoiceAvailabilityStatus[] = [];
      const player = new ChunkedSpeechPlayer({
        onVoiceStatusChange: (s) => statuses.push(s),
      });

      // Start with allowRemoteVoice: true while a local voice is present, then revoke opt-in live
      expect(player.speak(MULTI_CHUNK_TEXT, { voice: 'nam-minh', allowRemoteVoice: true })).toBe(
        true,
      );
      expect(utterances).toHaveLength(1);
      expect(utterances[0].voice?.localService).toBe(true);

      // Revoking remote opt-in while on a local voice keeps local playback going
      player.setAllowRemoteVoice(false);
      expect(player.getState()).toBe('playing');

      // Now browser drops the last local Vietnamese voice mid-playback
      synth.cancel.mockClear();
      setVoices([REMOTE_NAM_MINH]);

      expect(synth.cancel).toHaveBeenCalledTimes(1);
      expect(player.getState()).toBe('idle');
      expect(player.getVoiceStatus()).toBe('remote-opt-in-required');
      expect(statuses[statuses.length - 1]).toBe('remote-opt-in-required');
      expect(sacredAudio.isDucked()).toBe(false);

      // Advancing old utterance's onend must NEVER leak a chunk to the remote voice
      utterances[0].onend?.(new Event('end'));
      expect(utterances).toHaveLength(1);
      expect(utterances.every((u) => u.voice?.localService === true)).toBe(true);
    });
  });

  describe('CR #30 & #26: ReadingAudioPlayer opt-out visibility & live propagation when local voice is present', () => {
    it('keeps opt-in switch revocable when a local voice appears, propagates setAllowRemoteVoice(false) to the live player, and stops cleanly if voiceschanged later removes the local voice', () => {
      const { synth, utterances, setVoices } = makeMockSynth([REMOTE_NAM_MINH]);
      const setAllowRemoteSpy = vi.spyOn(ChunkedSpeechPlayer.prototype, 'setAllowRemoteVoice');
      const onActiveChange = vi.fn();

      function Harness() {
        const [activeId, setActiveId] = useState<string | null>(null);
        return (
          <ReadingAudioPlayer
            id="gen7-full"
            variant="bar"
            label="Nghe toàn bộ bài luận"
            text={MULTI_CHUNK_TEXT}
            activeAudioId={activeId}
            onActiveAudioChange={(next) => {
              onActiveChange(next);
              setActiveId(next);
            }}
            testId="gen7-bar"
          />
        );
      }

      render(<Harness />);

      const root = screen.getByTestId('gen7-bar');
      const optInSwitch = screen.getByTestId('gen7-bar-remote-opt-in-toggle');
      const playBtn = screen.getByTestId('gen7-bar-toggle');

      // 1. User opts in to remote voice when only remote voice is present
      fireEvent.click(optInSwitch);
      expect(optInSwitch.getAttribute('aria-checked')).toBe('true');

      // 2. Local Vietnamese voice becomes available via voiceschanged
      act(() => {
        setVoices([LOCAL_NAM_MINH, REMOTE_NAM_MINH]);
      });
      expect(root.getAttribute('data-voice-status')).toBe('local-available');

      // CR #26: Opt-in toggle stays visible while allowRemoteVoice is true so user can revoke consent
      const visibleOptInSwitch = screen.getByTestId('gen7-bar-remote-opt-in-toggle');
      expect(visibleOptInSwitch.getAttribute('aria-checked')).toBe('true');

      // 3. Start playback (uses the local Vietnamese voice, with allowRemoteVoice: true)
      fireEvent.click(playBtn);
      expect(root.getAttribute('data-audio-state')).toBe('playing');
      expect(utterances).toHaveLength(1);
      expect(utterances[0].voice?.localService).toBe(true);

      // 4. User toggles remote voice opt-out OFF while local voice IS present
      fireEvent.click(visibleOptInSwitch);
      expect(setAllowRemoteSpy).toHaveBeenCalledWith(false);
      // Still playing locally because local voice is currently active
      expect(root.getAttribute('data-audio-state')).toBe('playing');
      // Switch now hides because hasLocalVoice === true && allowRemoteVoice === false
      expect(screen.queryByTestId('gen7-bar-remote-opt-in-toggle')).toBeNull();

      // 5. Mid-playback, voiceschanged removes the local Vietnamese voice (only remote remains)
      synth.cancel.mockClear();
      onActiveChange.mockClear();
      act(() => {
        setVoices([REMOTE_NAM_MINH]);
      });

      // Live player must stop immediately without ever speaking on a remote voice
      expect(synth.cancel).toHaveBeenCalled();
      expect(root.getAttribute('data-audio-state')).toBe('idle');
      expect(root.getAttribute('data-voice-status')).toBe('remote-opt-in-required');
      expect(onActiveChange).toHaveBeenCalledWith(null);
      expect(sacredAudio.isDucked()).toBe(false);

      // Stale onend on the interrupted local chunk must NOT emit any remote chunk
      act(() => {
        utterances[0].onend?.(new Event('end'));
      });
      expect(utterances).toHaveLength(1);
      expect(utterances.every((u) => u.voice?.localService === true)).toBe(true);
    });

    it('immediately stops active remote utterance if a local voice appears mid-chunk and the user revokes remote opt-in', () => {
      const { synth, utterances, setVoices } = makeMockSynth([REMOTE_NAM_MINH]);
      const onActiveChange = vi.fn();

      function Harness() {
        const [activeId, setActiveId] = useState<string | null>(null);
        return (
          <ReadingAudioPlayer
            id="gen7-remote-to-local"
            variant="bar"
            label="Nghe toàn bộ bài luận"
            text={MULTI_CHUNK_TEXT}
            activeAudioId={activeId}
            onActiveAudioChange={(next) => {
              onActiveChange(next);
              setActiveId(next);
            }}
            testId="gen7-rtl"
          />
        );
      }

      render(<Harness />);

      // Opt in and play on remote voice
      fireEvent.click(screen.getByTestId('gen7-rtl-remote-opt-in-toggle'));
      fireEvent.click(screen.getByTestId('gen7-rtl-toggle'));
      expect(utterances).toHaveLength(1);
      expect(utterances[0].voice?.localService).toBe(false);

      // Local voice appears while chunk 0 is still speaking remotely
      act(() => {
        setVoices([LOCAL_NAM_MINH, REMOTE_NAM_MINH]);
      });

      // User revokes remote opt-in -> active remote utterance MUST stop immediately
      synth.cancel.mockClear();
      onActiveChange.mockClear();
      fireEvent.click(screen.getByTestId('gen7-rtl-remote-opt-in-toggle'));

      expect(synth.cancel).toHaveBeenCalled();
      expect(screen.getByTestId('gen7-rtl').getAttribute('data-audio-state')).toBe('idle');
      expect(onActiveChange).toHaveBeenCalledWith(null);
      expect(sacredAudio.isDucked()).toBe(false);

      // Stale onend must not advance
      act(() => {
        utterances[0].onend?.(new Event('end'));
      });
      expect(utterances).toHaveLength(1);
    });
  });

  describe('CR #27: Voice preset switch stops active player cleanly BEFORE releasing ownership', () => {
    it('calls player.stop() BEFORE releasing playback ownership when switching Nam Minh <-> Hoài My while playing and voices become remote-only', () => {
      const { synth, utterances, setVoices } = makeMockSynth([LOCAL_NAM_MINH, LOCAL_HOAI_MY]);
      const callOrder: string[] = [];

      const origStop = ChunkedSpeechPlayer.prototype.stop;
      vi.spyOn(ChunkedSpeechPlayer.prototype, 'stop').mockImplementation(function (
        this: ChunkedSpeechPlayer,
      ) {
        callOrder.push('player.stop');
        return origStop.call(this);
      });

      function Harness() {
        const [activeId, setActiveId] = useState<string | null>(null);
        return (
          <ReadingAudioPlayer
            id="gen7-voice-switch"
            variant="bar"
            label="Nghe toàn bộ bài luận"
            text={MULTI_CHUNK_TEXT}
            activeAudioId={activeId}
            onActiveAudioChange={(next) => {
              callOrder.push(`onActiveAudioChange:${String(next)}`);
              setActiveId(next);
            }}
            testId="gen7-vs"
          />
        );
      }

      render(<Harness />);

      const root = screen.getByTestId('gen7-vs');
      const playBtn = screen.getByTestId('gen7-vs-toggle');

      // Keep voice/speed panel open so aria-pressed remains inspectable after stopping playback
      fireEvent.click(screen.getByRole('button', { name: 'Tùy chỉnh giọng và tốc độ đọc' }));
      // Start playing with local Nam Minh
      fireEvent.click(playBtn);
      const hoaiMyBtn = screen.getByTestId('gen7-vs-voice-hoai-my');
      expect(root.getAttribute('data-audio-state')).toBe('playing');
      expect(utterances).toHaveLength(1);
      expect(utterances[0].voice?.name).toContain('NamMinh');

      // Simulate local voices vanishing silently (no voiceschanged dispatched) before preset switch
      setVoices([REMOTE_NAM_MINH, REMOTE_HOAI_MY], false);
      callOrder.length = 0;
      synth.cancel.mockClear();

      // Switch voice preset Nam Minh -> Hoài My while playing
      fireEvent.click(hoaiMyBtn);

      expect(hoaiMyBtn.getAttribute('aria-pressed')).toBe('true');
      expect(synth.cancel).toHaveBeenCalled();
      expect(root.getAttribute('data-audio-state')).toBe('idle');
      expect(root.getAttribute('data-voice-status')).toBe('remote-opt-in-required');
      expect(sacredAudio.isDucked()).toBe(false);

      // player.stop MUST be called strictly BEFORE releasing ownership (onActiveAudioChange(null))
      const stopIdx = callOrder.indexOf('player.stop');
      const releaseIdx = callOrder.indexOf('onActiveAudioChange:null');
      expect(stopIdx).toBeGreaterThanOrEqual(0);
      expect(releaseIdx).toBeGreaterThan(stopIdx);

      // Stale onend on previous Nam Minh utterance must NOT keep playing orphaned chunks
      act(() => {
        utterances[0].onend?.(new Event('end'));
      });
      expect(utterances).toHaveLength(1);
    });

    it('calls player.stop() BEFORE releasing playback ownership when switching Nam Minh <-> Hoài My while paused', () => {
      const { synth, utterances } = makeMockSynth([LOCAL_NAM_MINH, LOCAL_HOAI_MY]);
      const callOrder: string[] = [];

      const origStop = ChunkedSpeechPlayer.prototype.stop;
      vi.spyOn(ChunkedSpeechPlayer.prototype, 'stop').mockImplementation(function (
        this: ChunkedSpeechPlayer,
      ) {
        callOrder.push('player.stop');
        return origStop.call(this);
      });

      function Harness() {
        const [activeId, setActiveId] = useState<string | null>(null);
        return (
          <ReadingAudioPlayer
            id="gen7-paused-switch"
            variant="bar"
            label="Nghe toàn bộ bài luận"
            text={MULTI_CHUNK_TEXT}
            activeAudioId={activeId}
            onActiveAudioChange={(next) => {
              callOrder.push(`onActiveAudioChange:${String(next)}`);
              setActiveId(next);
            }}
            testId="gen7-ps"
          />
        );
      }

      render(<Harness />);

      const playBtn = screen.getByTestId('gen7-ps-toggle');

      // Play then pause (reveals voice/speed controls automatically)
      fireEvent.click(playBtn);
      fireEvent.click(playBtn);
      const hoaiMyBtn = screen.getByTestId('gen7-ps-voice-hoai-my');
      expect(screen.getByTestId('gen7-ps').getAttribute('data-audio-state')).toBe('paused');

      callOrder.length = 0;
      synth.cancel.mockClear();

      // Switch voice preset while paused
      fireEvent.click(hoaiMyBtn);

      expect(synth.cancel).toHaveBeenCalled();
      expect(screen.getByTestId('gen7-ps').getAttribute('data-audio-state')).toBe('idle');

      const stopIdx = callOrder.indexOf('player.stop');
      const releaseIdx = callOrder.indexOf('onActiveAudioChange:null');
      expect(stopIdx).toBeGreaterThanOrEqual(0);
      expect(releaseIdx).toBeGreaterThan(stopIdx);

      // No orphaned utterance resumes or advances
      act(() => {
        utterances[0].onend?.(new Event('end'));
      });
      expect(utterances).toHaveLength(1);
    });
  });
});
