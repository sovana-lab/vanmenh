import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { computeGaplessLoopBounds, sacredAudio } from '../src/lib/sacredAudio';
import {
  DEFAULT_SACRED_AUDIO_PREFS,
  ELEMENT_AUDIO_RECOMMENDATIONS,
  extractFiveElementFromText,
  normalizeSacredAudioPrefs,
  resolveEffectiveSoundscape,
  SACRED_AUDIO_PREFS_KEY,
  SOUNDSCAPE_CATALOG,
} from '../src/lib/sacredAudioPrefs';
import { ChunkedSpeechPlayer } from '../src/lib/voiceTts';
import { SacredAudioPopover } from '../src/components/studio/SacredAudioPopover';

afterEach(() => {
  cleanup();
  sacredAudio.setEnabled(false);
  sacredAudio.resetContextForTests();
  sacredAudio.setDucked(false);
  sacredAudio.setScene('sanctuary');
  sacredAudio.updatePrefs({ ...DEFAULT_SACRED_AUDIO_PREFS });
  window.localStorage.removeItem(SACRED_AUDIO_PREFS_KEY);
  vi.restoreAllMocks();
});

describe('Sacred Audio v2 — Real-Audio Dual-Deck Player, Prefs & Scene Separation', () => {
  it('provides 4 real-recording tracks and resolves scenes automatically unless locked', () => {
    expect(SOUNDSCAPE_CATALOG).toHaveLength(4);
    expect(SOUNDSCAPE_CATALOG.map((p) => p.id)).toEqual([
      'co-cam',
      'mua-dem',
      'thien-chuong',
      'suoi-rung',
    ]);
    for (const preset of SOUNDSCAPE_CATALOG) {
      expect(preset.audioSrc).toBe(`/audio/${preset.id}.mp3`);
    }

    const autoPrefs = normalizeSacredAudioPrefs({ autoScene: true, soundscape: 'suoi-rung' });
    expect(resolveEffectiveSoundscape(autoPrefs, 'sanctuary')).toBe('co-cam');
    expect(resolveEffectiveSoundscape(autoPrefs, 'reading')).toBe('mua-dem');
    expect(resolveEffectiveSoundscape(autoPrefs, 'ritual')).toBe('thien-chuong');

    const lockedPrefs = normalizeSacredAudioPrefs({ autoScene: false, soundscape: 'suoi-rung' });
    expect(resolveEffectiveSoundscape(lockedPrefs, 'sanctuary')).toBe('suoi-rung');
    expect(resolveEffectiveSoundscape(lockedPrefs, 'reading')).toBe('suoi-rung');
    expect(resolveEffectiveSoundscape(lockedPrefs, 'ritual')).toBe('suoi-rung');
  });

  it('migrates legacy soundscape IDs from old localStorage gracefully', () => {
    expect(normalizeSacredAudioPrefs({ soundscape: 'ngu-cung' }).soundscape).toBe('co-cam');
    expect(normalizeSacredAudioPrefs({ soundscape: 'thu-phong' }).soundscape).toBe('mua-dem');
    expect(normalizeSacredAudioPrefs({ soundscape: 'huong-an' }).soundscape).toBe('thien-chuong');
    expect(normalizeSacredAudioPrefs({ soundscape: 'gio-truc' }).soundscape).toBe('suoi-rung');
    expect(normalizeSacredAudioPrefs({ soundscape: 'thien-vien' }).soundscape).toBe('thien-chuong');
    expect(normalizeSacredAudioPrefs({ soundscape: 'unknown-id' }).soundscape).toBe('co-cam');
  });

  it('maps all 5 Ngũ Hành elements and extracts FiveElementVi from Nạp Âm strings', () => {
    expect(ELEMENT_AUDIO_RECOMMENDATIONS.Kim.soundscape).toBe('thien-chuong');
    expect(ELEMENT_AUDIO_RECOMMENDATIONS.Mộc.soundscape).toBe('suoi-rung');
    expect(ELEMENT_AUDIO_RECOMMENDATIONS.Thủy.soundscape).toBe('mua-dem');
    expect(ELEMENT_AUDIO_RECOMMENDATIONS.Hỏa.soundscape).toBe('co-cam');
    expect(ELEMENT_AUDIO_RECOMMENDATIONS.Thổ.soundscape).toBe('thien-chuong');

    expect(extractFiveElementFromText('Ốc Thượng Thổ')).toBe('Thổ');
    expect(extractFiveElementFromText('Hải Trung Kim')).toBe('Kim');
    expect(extractFiveElementFromText('Giản Hạ Thủy')).toBe('Thủy');
    expect(extractFiveElementFromText('Đại Lâm Mộc')).toBe('Mộc');
    expect(extractFiveElementFromText('Lư Trung Hỏa')).toBe('Hỏa');
    expect(extractFiveElementFromText(null)).toBeNull();
  });

  it('persists prefs, separates BGM/SFX, supports TTS ducking, and plays HTMLAudio only when enabled', async () => {
    const playSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined);

    // Changing scene/prefs while audio is disabled must NOT trigger HTMLAudio play()
    sacredAudio.setScene('ritual');
    expect(sacredAudio.getEffectiveSoundscape()).toBe('thien-chuong');
    expect(playSpy).not.toHaveBeenCalled();

    sacredAudio.updatePrefs({
      bgmEnabled: false,
      sfxEnabled: true,
      sfxVolume: 0.6,
    });
    const stored = JSON.parse(window.localStorage.getItem(SACRED_AUDIO_PREFS_KEY) || '{}');
    expect(stored.bgmEnabled).toBe(false);
    expect(stored.sfxEnabled).toBe(true);
    expect(stored.sfxVolume).toBe(0.6);

    // Enabling audio while bgmEnabled=false still does not start BGM deck
    sacredAudio.setEnabled(true);
    expect(playSpy).not.toHaveBeenCalled();

    // Turning bgmEnabled on triggers Dual-Deck HTMLAudio play()
    sacredAudio.updatePrefs({ bgmEnabled: true });
    await Promise.resolve();
    expect(playSpy).toHaveBeenCalledTimes(1);

    sacredAudio.setDucked(true);
    expect(sacredAudio.isDucked()).toBe(true);
    sacredAudio.setDucked(false);
    expect(sacredAudio.isDucked()).toBe(false);

    sacredAudio.applyElementPreset('Thủy');
    expect(sacredAudio.getPrefs().autoScene).toBe(false);
    expect(sacredAudio.getEffectiveSoundscape()).toBe('mua-dem');
  });

  it('opens SacredAudioPopover with 4 real tracks (no nature sliders), Ngũ Hành suggestion, and independent BGM/SFX toggles', () => {
    const onToggle = vi.fn(() => sacredAudio.toggle());
    render(
      <SacredAudioPopover
        audioPlaying={false}
        onToggleAudio={onToggle}
        userElement="Thổ"
        triggerVariant="header"
      />,
    );

    const trigger = screen.getByTestId('global-audio-toggle');
    fireEvent.click(trigger);
    expect(onToggle).toHaveBeenCalledTimes(1);

    expect(screen.getByTestId('sacred-audio-popover')).toBeTruthy();
    expect(screen.getByTestId('soundscape-btn-co-cam')).toBeTruthy();
    expect(screen.getByTestId('soundscape-btn-mua-dem')).toBeTruthy();
    expect(screen.getByTestId('soundscape-btn-thien-chuong')).toBeTruthy();
    expect(screen.getByTestId('soundscape-btn-suoi-rung')).toBeTruthy();

    // Old synthetic nature sliders must be removed
    expect(screen.queryByTestId('nature-toggle-rain')).toBeNull();
    expect(screen.queryByTestId('nature-toggle-wind')).toBeNull();
    expect(screen.queryByTestId('nature-toggle-stream')).toBeNull();

    expect(screen.getByTestId('audio-mode-auto')).toBeTruthy();
    expect(screen.getByTestId('audio-mode-lock')).toBeTruthy();
    expect(screen.getByTestId('audio-bgm-toggle')).toBeTruthy();
    expect(screen.getByTestId('audio-sfx-toggle')).toBeTruthy();
    expect(screen.getByTestId('audio-voice-toggle')).toBeTruthy();
    expect(screen.getByTestId('audio-voice-slider')).toBeTruthy();

    fireEvent.click(screen.getByTestId('audio-element-preset-btn'));
    expect(sacredAudio.getEffectiveSoundscape()).toBe('thien-chuong');
    expect(sacredAudio.getPrefs().autoScene).toBe(false);
  });

  it('supports gapless BGM looping (el.loop=false dual-deck crossfade + AudioBufferSourceNode silence trim)', async () => {
    // 1. computeGaplessLoopBounds trims leading & trailing near-silent MP3 padding
    const sampleRate = 1000;
    const totalSamples = 3000; // 3.0s
    const samples = new Float32Array(totalSamples);
    for (let i = 150; i < 2850; i += 1) {
      samples[i] = 0.25 * Math.sin(i * 0.1);
    }
    const mockBuffer = {
      sampleRate,
      length: totalSamples,
      duration: 3.0,
      numberOfChannels: 1,
      getChannelData: () => samples,
    } as unknown as AudioBuffer;

    const bounds = computeGaplessLoopBounds(mockBuffer);
    expect(bounds.loopStart).toBeCloseTo(0.15, 2);
    expect(bounds.loopEnd).toBeCloseTo(2.85, 2);

    // 2. Dual-deck HTMLAudio uses el.loop = false and triggers crossfade before duration - fadeSec
    const createdDecks: Array<{
      src: string;
      loop: boolean;
      volume: number;
      currentTime: number;
      duration: number;
      paused: boolean;
      listeners: Map<string, Set<() => void>>;
      getAttribute: (name: string) => string | null;
      setAttribute: () => void;
      addEventListener: (evt: string, cb: () => void) => void;
      play: ReturnType<typeof vi.fn>;
      pause: ReturnType<typeof vi.fn>;
    }> = [];

    class MockDualDeckAudio {
      public src = '';
      public loop = true;
      public preload = 'auto';
      public playsInline = false;
      public volume = 1;
      public currentTime = 0;
      public duration = 12;
      public paused = true;
      public listeners = new Map<string, Set<() => void>>();

      constructor() {
        createdDecks.push(this);
      }

      public getAttribute = (name: string) => (name === 'src' ? this.src || null : null);
      public setAttribute = () => {};
      public addEventListener = (evt: string, cb: () => void) => {
        if (!this.listeners.has(evt)) this.listeners.set(evt, new Set());
        this.listeners.get(evt)!.add(cb);
      };
      public play = vi.fn(() => {
        this.paused = false;
        return Promise.resolve();
      });
      public pause = vi.fn(() => {
        this.paused = true;
      });
    }

    vi.stubGlobal('Audio', MockDualDeckAudio);
    // Use internal fresh decks by mocking Audio before first enable
    const playSpy = vi.fn().mockResolvedValue(undefined);
    expect(playSpy).toBeDefined();

    // Test AudioBufferSourceNode path when AudioContext + decodeAudioData + fetch are available
    const startedSources: Array<{
      loop: boolean;
      loopStart: number;
      loopEnd: number;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
    }> = [];
    const gainNodes: Array<{
      gain: {
        value: number;
        setValueAtTime: ReturnType<typeof vi.fn>;
        linearRampToValueAtTime: ReturnType<typeof vi.fn>;
        setTargetAtTime: ReturnType<typeof vi.fn>;
        cancelScheduledValues: ReturnType<typeof vi.fn>;
      };
      connect: ReturnType<typeof vi.fn>;
    }> = [];

    class MockAudioContext {
      public state: AudioContextState = 'running';
      public currentTime = 0;
      public sampleRate = 44100;
      public destination = {};
      public onstatechange: (() => void) | null = null;
      public resume = vi.fn().mockResolvedValue(undefined);
      public suspend = vi.fn().mockResolvedValue(undefined);
      public decodeAudioData = vi.fn().mockResolvedValue(mockBuffer);
      public createBufferSource = vi.fn(() => {
        const srcNode = {
          buffer: null as AudioBuffer | null,
          loop: false,
          loopStart: 0,
          loopEnd: 0,
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
        startedSources.push(srcNode);
        return srcNode;
      });
      public createGain = vi.fn(() => {
        const g = {
          gain: {
            value: 1,
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
            setTargetAtTime: vi.fn(),
            cancelScheduledValues: vi.fn(),
          },
          connect: vi.fn(),
        };
        gainNodes.push(g);
        return g;
      });
      public createOscillator = vi.fn(() => ({
        type: 'sine',
        frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }));
    }

    vi.stubGlobal('AudioContext', MockAudioContext);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(new Uint8Array([1, 2, 3]), { status: 200 })),
    );

    sacredAudio.setEnabled(true);
    await vi.waitFor(() => {
      expect(startedSources.length).toBeGreaterThanOrEqual(1);
    });

    const loopSrc = startedSources[0]!;
    expect(loopSrc.loop).toBe(true);
    expect(loopSrc.loopStart).toBeCloseTo(0.15, 2);
    expect(loopSrc.loopEnd).toBeCloseTo(2.85, 2);
    if (createdDecks.length > 0) {
      expect(createdDecks[0]!.loop).toBe(false);
    }

    vi.unstubAllGlobals();
  });

  it('triggers dual-deck HTMLAudio overlapping crossfade before duration - fadeSec with el.loop=false when AudioContext is unavailable', async () => {
    vi.stubGlobal('AudioContext', undefined);
    const engine = new (sacredAudio.constructor as new () => typeof sacredAudio)();
    const createdDecks: Array<{
      src: string;
      loop: boolean;
      volume: number;
      currentTime: number;
      duration: number;
      paused: boolean;
      listeners: Map<string, Set<() => void>>;
      getAttribute: (name: string) => string | null;
      setAttribute: () => void;
      addEventListener: (evt: string, cb: () => void) => void;
      play: ReturnType<typeof vi.fn>;
      pause: ReturnType<typeof vi.fn>;
    }> = [];

    class MockDeck {
      public src = '';
      public loop = true;
      public preload = 'auto';
      public playsInline = false;
      public volume = 1;
      public currentTime = 0;
      public duration = 20;
      public paused = true;
      public listeners = new Map<string, Set<() => void>>();
      constructor() {
        createdDecks.push(this);
      }
      public getAttribute = (name: string) => (name === 'src' ? this.src || null : null);
      public setAttribute = () => {};
      public addEventListener = (evt: string, cb: () => void) => {
        if (!this.listeners.has(evt)) this.listeners.set(evt, new Set());
        this.listeners.get(evt)!.add(cb);
      };
      public play = vi.fn(() => {
        this.paused = false;
        return Promise.resolve();
      });
      public pause = vi.fn(() => {
        this.paused = true;
      });
    }

    vi.stubGlobal('Audio', MockDeck);
    engine.setEnabled(true);
    await Promise.resolve();
    await Promise.resolve();

    expect(createdDecks).toHaveLength(1);
    const deckA = createdDecks[0]!;
    expect(deckA.loop).toBe(false);
    expect(deckA.play).toHaveBeenCalledTimes(1);

    // Simulate playback reaching duration - fadeSec (20 - 1.2 = 18.8s)
    deckA.currentTime = 18.9;
    for (const cb of deckA.listeners.get('timeupdate') ?? []) {
      cb();
    }
    await Promise.resolve();
    await Promise.resolve();

    expect(createdDecks).toHaveLength(2);
    const deckB = createdDecks[1]!;
    expect(deckB.loop).toBe(false);
    expect(deckB.src).toBe(deckA.src);
    expect(deckB.currentTime).toBe(0);
    expect(deckB.play).toHaveBeenCalledTimes(1);

    engine.setEnabled(false);
    vi.unstubAllGlobals();
  });

  it('provides procedural WebAudio SFX suite (0 KB assets), independent Voice slider, and smooth 25% auto-ducking with voiceTts', () => {
    const oscStarts: number[] = [];
    const gainTargets: Array<{ val: number }> = [];

    class MockSfxAudioContext {
      public state: AudioContextState = 'running';
      public currentTime = 1.0;
      public sampleRate = 44100;
      public destination = {};
      public onstatechange: (() => void) | null = null;
      public resume = vi.fn().mockResolvedValue(undefined);
      public suspend = vi.fn().mockResolvedValue(undefined);
      public createBuffer = vi.fn((_c: number, len: number) => ({
        getChannelData: () => new Float32Array(len),
      }));
      public createBufferSource = vi.fn(() => ({
        buffer: null,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      }));
      public createBiquadFilter = vi.fn(() => ({
        type: 'lowpass',
        frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        Q: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
      }));
      public createOscillator = vi.fn(() => ({
        type: 'sine',
        frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn((t = 0) => oscStarts.push(t)),
        stop: vi.fn(),
      }));
      public createGain = vi.fn(() => ({
        gain: {
          value: 1,
          setValueAtTime: vi.fn((v: number) => gainTargets.push({ val: v })),
          linearRampToValueAtTime: vi.fn((v: number) => gainTargets.push({ val: v })),
          exponentialRampToValueAtTime: vi.fn(),
          setTargetAtTime: vi.fn(),
          cancelScheduledValues: vi.fn(),
        },
        connect: vi.fn(),
      }));
    }

    vi.stubGlobal('AudioContext', MockSfxAudioContext);
    sacredAudio.setEnabled(true);
    sacredAudio.updatePrefs({ bgmEnabled: false, sfxEnabled: true, sfxVolume: 0.8, voiceVolume: 0.55 });

    oscStarts.length = 0;
    sacredAudio.playChartOpeningChime();
    expect(oscStarts.length).toBeGreaterThanOrEqual(6);

    oscStarts.length = 0;
    sacredAudio.playCoinToss();
    expect(oscStarts.length).toBeGreaterThanOrEqual(12);

    oscStarts.length = 0;
    sacredAudio.playScrollFlip();
    expect(oscStarts.length).toBeGreaterThanOrEqual(1);

    oscStarts.length = 0;
    sacredAudio.playPalaceTap(3);
    expect(oscStarts.length).toBe(2);

    oscStarts.length = 0;
    sacredAudio.playWoodblockTap();
    expect(oscStarts.length).toBe(1);

    // Voice slider controls sacredAudio.getVoiceVolume() and ChunkedSpeechPlayer utterance.volume + ducking
    expect(sacredAudio.getVoiceVolume()).toBe(0.55);

    const utterances: Array<{ volume?: number; onend?: (() => void) | null }> = [];
    class MockUtterance {
      public text: string;
      public lang = '';
      public rate = 1;
      public pitch = 1;
      public volume = 1;
      public voice: SpeechSynthesisVoice | null = null;
      public onend: (() => void) | null = null;
      public onerror: (() => void) | null = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: {
        speaking: false,
        paused: false,
        speak: vi.fn((u: MockUtterance) => utterances.push(u)),
        cancel: vi.fn(),
        pause: vi.fn(),
        resume: vi.fn(),
        getVoices: vi.fn(() => [{ name: 'Local NamMinh', lang: 'vi-VN', localService: true }]),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      },
    });
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);

    const player = new ChunkedSpeechPlayer({}, 'test-duck');
    expect(player.speak('Nội dung thử nghiệm giảm âm nhạc nền.')).toBe(true);
    expect(sacredAudio.isDucked()).toBe(true);
    expect(utterances[0]?.volume).toBe(0.55);

    player.stop();
    expect(sacredAudio.isDucked()).toBe(false);

    vi.unstubAllGlobals();
  });

  it('unifies active/mute/pending-gesture state across SacredAudioPopover header icon, aria-pressed, and popover status', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);

    render(
      <SacredAudioPopover
        audioPlaying={false}
        onToggleAudio={() => sacredAudio.toggle()}
        triggerVariant="header"
      />,
    );

    const trigger = screen.getByTestId('global-audio-toggle');
    expect(trigger.getAttribute('aria-pressed')).toBe('false');

    // Open and switch to SFX-only (BGM OFF, SFX ON) while engine enabled
    act(() => {
      sacredAudio.setEnabled(true);
      sacredAudio.updatePrefs({ bgmEnabled: false, sfxEnabled: true, sfxVolume: 0.7 });
    });

    fireEvent.click(trigger);
    const masterToggle = screen.getByTestId('audio-master-toggle');
    expect(trigger.getAttribute('aria-pressed')).toBe('true');
    expect(masterToggle.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('sacred-audio-status').textContent).toContain('Chỉ bật hiệu ứng SFX (70%)');

    // Mute both BGM and SFX -> header aria-pressed & master toggle both reflect OFF/muted consistently
    fireEvent.click(screen.getByTestId('audio-sfx-toggle'));
    expect(trigger.getAttribute('aria-pressed')).toBe('false');
    expect(masterToggle.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByTestId('sacred-audio-status').textContent).toContain('Đã tắt tiếng');

    // Independent Voice slider updates prefs.voiceVolume
    const voiceSlider = screen.getByTestId('audio-voice-slider') as HTMLInputElement;
    fireEvent.change(voiceSlider, { target: { value: '60' } });
    expect(sacredAudio.getVoiceVolume()).toBe(0.6);
  });

  it('allows .vm-audio-label and .vm-audio-progress-text to wrap/truncate cleanly at 360px in plainReading.css', () => {
    const css = fs.readFileSync(
      path.resolve(__dirname, '../src/components/plain-reading/plainReading.css'),
      'utf8',
    );
    expect(css).toContain('.vm-audio-label');
    expect(css).toContain('overflow-wrap: anywhere');
    expect(css).toContain('.vm-audio-progress-text');
    expect(css).toMatch(/@media\s*\(max-width:\s*639px\)[\s\S]*\.vm-audio-playback-group[\s\S]*flex-wrap:\s*nowrap/);
  });
});
