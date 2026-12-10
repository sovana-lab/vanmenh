import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { sacredAudio } from '../src/lib/sacredAudio';
import {
  DEFAULT_SACRED_AUDIO_PREFS,
  ELEMENT_AUDIO_RECOMMENDATIONS,
  extractFiveElementFromText,
  normalizeSacredAudioPrefs,
  resolveEffectiveSoundscape,
  SACRED_AUDIO_PREFS_KEY,
  SOUNDSCAPE_CATALOG,
} from '../src/lib/sacredAudioPrefs';
import { SacredAudioPopover } from '../src/components/studio/SacredAudioPopover';

afterEach(() => {
  cleanup();
  sacredAudio.setEnabled(false);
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

    fireEvent.click(screen.getByTestId('audio-element-preset-btn'));
    expect(sacredAudio.getEffectiveSoundscape()).toBe('thien-chuong');
    expect(sacredAudio.getPrefs().autoScene).toBe(false);
  });
});
