/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScholarlyXRayDrawer } from '../src/components/ScholarlyXRayDrawer';
import { Step3Synthesis } from '../src/components/Step3Synthesis';
import { DailyBriefingCard } from '../src/components/expert/DailyBriefingCard';
import { buildPlainTextDossier } from '../src/lib/textDossier';
import { DEMO_PRESETS } from '../src/lib/urlState';
import type { WebParaconsistentConflict, WebProvenanceChip } from '../src/types/viewModels';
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

function makeMockSynth(voices: Partial<SpeechSynthesisVoice>[]) {
  const utterances: MockSpeechSynthesisUtterance[] = [];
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
    getVoices: vi.fn(() => voices as SpeechSynthesisVoice[]),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    writable: true,
    value: synth,
  });
  vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance);

  return { synth, utterances };
}

function mockBrowserAudio() {
  const playSpy = vi.fn().mockResolvedValue(undefined);
  const pauseSpy = vi.fn();

  class MockAudio {
    public src = '';
    public paused = true;
    public currentTime = 0;
    public playbackRate = 1;
    public onended: (() => void) | null = null;
    public onerror: (() => void) | null = null;

    public play = vi.fn(() => {
      this.paused = false;
      return playSpy();
    });

    public pause = vi.fn(() => {
      this.paused = true;
      pauseSpy();
    });
  }

  vi.stubGlobal('Audio', MockAudio);
  const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-daily-tts');
  const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

  return { playSpy, pauseSpy, createObjectURLSpy, revokeObjectURLSpy };
}

function makeChip(overrides: Partial<WebProvenanceChip>): WebProvenanceChip {
  return {
    nodeId: 'TEST-NODE',
    domain: 'menh',
    badgeText: 'Nam Phái · Mệnh',
    silo: 'nam-phai',
    stratum: 1,
    polarity: 'TRUNG',
    claimVi: 'Nhận định văn hóa trung tính về nhịp sinh hoạt.',
    classicalSource: 'Tử Vi Đẩu Số Tân Biên',
    premisesSummaryVi: 'domain=menh',
    ...overrides,
  };
}

function makeConflict(overrides: Partial<WebParaconsistentConflict>): WebParaconsistentConflict {
  return {
    conflictId: 'CONF-1',
    domain: 'quan',
    kind: 'CROSS_SILO',
    positiveNodeIds: ['POS-1'],
    negativeNodeIds: ['NEG-1'],
    resolutionHintVi: 'Nam Phái và Bắc Phái có điểm nhấn khác nhau về nhịp sự nghiệp.',
    ...overrides,
  };
}

describe('Gen-8 Web Medical/Clinical Defense-in-Depth & DailyBriefingCard Audio Guards', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('textDossier strips Ziwei tat_ach chips, clinical-organ claims, II.11/11.1./11.2. citations, and tat_ach conflicts while keeping safe Bazi balance chips', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const baseBundle = createMockBundle('saigon-1968');

    const ziweiTatAchChip = makeChip({
      nodeId: 'VM-TT-TAT-01',
      domain: 'tat_ach',
      silo: 'nam-phai',
      claimVi: 'Cung Tật Ách có Liêm Trinh tọa thủ ở thế bình hòa.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên · Chương Tật Ách',
    });
    const clinicalOrganChip = makeChip({
      nodeId: 'VM-TT-086',
      domain: 'menh',
      silo: 'toan-thu',
      claimVi: 'Thái Dương hãm dễ suy giảm thị lực và cần theo dõi tim mạch sớm.',
      actionableAdviceVi: 'Nên khám mắt và khám sức khỏe định kỳ hàng năm.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư',
    });
    const sectionCitationChip = makeChip({
      nodeId: 'VM-TB-11-1',
      domain: 'phuc',
      silo: 'nam-phai',
      claimVi: 'Ghi chú đối chiếu cổ thư về cân bằng nghỉ ngơi.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên (Mục II.11 / 11.1. Tật Ách)',
    });
    const safeBaziTatAchChip = makeChip({
      nodeId: 'CORE-BAZI-WELLNESS',
      domain: 'tat_ach',
      silo: 'bazi',
      badgeText: 'Bát Tự · Điều Hậu',
      claimVi: 'Nhật Chủ Bính Hỏa sinh mùa Hạ hợp giữ nhịp nghỉ ngơi điều độ và không gian thoáng mát.',
      actionableAdviceVi: 'Duy trì thói quen ngủ sớm và cân bằng cường độ công việc.',
      classicalSource: 'Cùng Thông Bảo Giám',
    });
    const tatAchConflict = makeConflict({
      conflictId: 'CONF-TAT-1',
      domain: 'tat_ach',
      resolutionHintVi: 'Xung đột Tật Ách giữa Nam Phái và Toàn Thư.',
    });
    const clinicalConflict = makeConflict({
      conflictId: 'CONF-CLIN-1',
      domain: 'menh',
      resolutionHintVi: 'Cần lưu ý huyết áp và nguy cơ đột quỵ khi gặp sát tinh.',
    });
    const safeCareerConflict = makeConflict({
      conflictId: 'CONF-QUAN-SAFE',
      domain: 'quan',
      resolutionHintVi: 'Nam Phái chú trọng ổn định chuyên môn, Bắc Phái nhấn mạnh chuyển đổi chủ động.',
    });

    const bundle = {
      ...baseBundle,
      allProvenanceChips: [
        ziweiTatAchChip,
        clinicalOrganChip,
        sectionCitationChip,
        safeBaziTatAchChip,
      ],
      conflicts: [tatAchConflict, clinicalConflict, safeCareerConflict],
    };

    const dossier = buildPlainTextDossier(profile, bundle, null);

    expect(dossier).not.toContain('Cung Tật Ách có Liêm Trinh');
    expect(dossier).not.toContain('thị lực');
    expect(dossier).not.toContain('tim mạch');
    expect(dossier).not.toContain('khám mắt');
    expect(dossier).not.toContain('II.11');
    expect(dossier).not.toContain('11.1.');
    expect(dossier).not.toContain('Xung đột Tật Ách');
    expect(dossier).not.toContain('huyết áp');
    expect(dossier).not.toContain('đột quỵ');

    expect(dossier).toContain('Nhật Chủ Bính Hỏa sinh mùa Hạ hợp giữ nhịp nghỉ ngơi điều độ');
    expect(dossier).toContain('Nam Phái chú trọng ổn định chuyên môn');
  });

  it('Step3Synthesis and ScholarlyXRayDrawer filter Ziwei tat_ach, clinical-organ, and II.11/11.2. chips and conflicts before rendering', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const baseBundle = createMockBundle('saigon-1968');

    const ziweiTatAchChip = makeChip({
      nodeId: 'ZW-TAT-99',
      domain: 'tat_ach',
      silo: 'toan-thu',
      claimVi: 'Cung Tật Ách hội sát tinh cần giữ mình.',
      classicalSource: 'Tử Vi Đẩu Số Toàn Thư · 11.2. Tật Ách',
      hanziOriginal: '疾厄宮見煞',
      hanViet: 'Tật Ách cung kiến sát',
      rarityPct: 4.5,
    });
    const clinicalChip = makeChip({
      nodeId: 'CLIN-01',
      domain: 'menh',
      silo: 'nam-phai',
      claimVi: 'Dễ gặp vấn đề tiêu hóa, xương khớp và cần điều trị dài hạn.',
      classicalSource: 'Tân Biên II.11',
    });
    const safeBaziChip = makeChip({
      nodeId: 'BAZI-SAFE-01',
      domain: 'tat_ach',
      silo: 'bazi',
      claimVi: 'Bát Tự Điều Hậu khuyên giữ nhịp sinh hoạt đều đặn theo mùa.',
      classicalSource: 'Cùng Thông Bảo Giám',
      hanziOriginal: '調候為急',
      hanViet: 'Điều hậu vi cấp',
      rarityPct: 18.2,
    });
    const tatAchConflict = makeConflict({
      conflictId: 'CONF-TAT-STEP3',
      domain: 'tat_ach',
      resolutionHintVi: 'Dị biệt Tật Ách không được phép hiển thị.',
    });
    const safeConflict = makeConflict({
      conflictId: 'CONF-SAFE-STEP3',
      domain: 'quan',
      resolutionHintVi: 'Hai phái khác nhau về tốc độ thăng tiến công việc.',
    });

    const bundle = {
      ...baseBundle,
      allProvenanceChips: [ziweiTatAchChip, clinicalChip, safeBaziChip],
      conflicts: [tatAchConflict, safeConflict],
      domainSections: [
        {
          id: 'co-dia-dieu-hau',
          eyebrowVi: 'CHUYÊN ĐỀ 05 · CÂN BẰNG',
          titleVi: 'Nhịp Sinh Hoạt & Cân Bằng Ngũ Hành',
          leadSummaryVi: 'Cân bằng năng lượng theo mùa sinh.',
          items: [ziweiTatAchChip, clinicalChip, safeBaziChip],
          conflicts: [tatAchConflict, safeConflict],
        },
      ],
    };

    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <Step3Synthesis
            profile={profile}
            bundle={bundle}
            rectification={null}
            showScholarlyXRay={false}
            onOpenXRay={() => {}}
          />
          <ScholarlyXRayDrawer open={true} onClose={() => {}} bundle={bundle} rectification={null} />
        </MotionConfig>
      </LazyMotion>,
    );

    const text = container.textContent ?? '';
    expect(text).not.toContain('Cung Tật Ách hội sát tinh');
    expect(text).not.toContain('tiêu hóa');
    expect(text).not.toContain('xương khớp');
    expect(text).not.toContain('điều trị');
    expect(text).not.toContain('II.11');
    expect(text).not.toContain('11.2.');
    expect(text).not.toContain('Dị biệt Tật Ách không được phép hiển thị');

    expect(text).toContain('Bát Tự Điều Hậu khuyên giữ nhịp sinh hoạt đều đặn theo mùa.');
    expect(text).toContain('Hai phái khác nhau về tốc độ thăng tiến công việc.');
    expect(text).toContain('1 luận điểm');
    expect(text).toContain('Điều hậu vi cấp');
  });

  it('DailyBriefingCard stops active browser speech cleanly when bundle.chartSha256 changes and renders Giờ tốt chips at 13px', () => {
    const bundleA = createMockBundle('saigon-1968');
    const bundleB = { ...createMockBundle('hanoi-hcmc-1996'), chartSha256: 'b'.repeat(64) };
    const { synth } = makeMockSynth([
      { name: 'Local NamMinh Offline', lang: 'vi-VN', localService: true },
    ]);

    const { rerender } = render(
      <DailyBriefingCard bundle={bundleA} onInspectPalace={vi.fn()} />,
    );

    const goodHourChips = screen.getAllByTestId('daily-briefing-good-hour-chip');
    expect(goodHourChips.length).toBeGreaterThan(0);
    for (const chip of goodHourChips) {
      expect(chip.className).toContain('text-[13px]');
      expect(chip.className).not.toContain('text-[11px]');
    }

    fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toContain('Tạm dừng');

    synth.cancel.mockClear();

    rerender(<DailyBriefingCard bundle={bundleB} onInspectPalace={vi.fn()} />);

    expect(synth.cancel).toHaveBeenCalled();
    expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toContain('Nghe bản tin');
    expect(screen.queryByTestId('daily-briefing-stop-btn')).toBeNull();
  });

  it('DailyBriefingCard stops active cloud /ai/tts audio cleanly when bundle.chartSha256 changes', async () => {
    const bundleA = createMockBundle('saigon-1968');
    const bundleB = { ...createMockBundle('hanoi-hcmc-1996'), chartSha256: 'd'.repeat(64) };
    const { playSpy, pauseSpy, revokeObjectURLSpy } = mockBrowserAudio();
    makeMockSynth([
      { name: 'Microsoft NamMinh Online (Natural)', lang: 'vi-VN', localService: false },
    ]);
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(new Blob(['fake-mp3'], { type: 'audio/mpeg' }), {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      }),
    );
    vi.stubGlobal('fetch', fetchSpy);

    const { rerender } = render(
      <DailyBriefingCard bundle={bundleA} onInspectPalace={vi.fn()} />,
    );

    fireEvent.click(screen.getByTestId('daily-briefing-cloud-voice-toggle'));
    fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));

    await waitFor(() => {
      expect(playSpy).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toContain('Tạm dừng');

    pauseSpy.mockClear();
    revokeObjectURLSpy.mockClear();

    rerender(<DailyBriefingCard bundle={bundleB} onInspectPalace={vi.fn()} />);

    expect(pauseSpy).toHaveBeenCalled();
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-daily-tts');
    expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toContain('Nghe bản tin');
    expect(screen.queryByTestId('daily-briefing-stop-btn')).toBeNull();
  });
});
