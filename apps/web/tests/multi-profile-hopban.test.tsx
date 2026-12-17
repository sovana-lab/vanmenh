import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HopBanModal } from '../src/components/HopBanModal';
import { SavedProfilesModal } from '../src/components/SavedProfilesModal';
import { AiThaySoCard } from '../src/components/expert/AiThaySoCard';
import { PalaceDetailContent } from '../src/components/studio/PalaceDetailContent';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function makeProfile(overrides: Partial<BirthProfileState>): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    hasBirthDate: true,
    hasBirthTime: true,
    ...overrides,
  };
}

describe('Multi-Profile 1-Tap Hợp Bàn & Palace-Context AI Q&A Shortcut', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders "Hợp Bàn" button in SavedProfilesModal and invokes onCompareHopBan(profile) + onClose()', () => {
    const activeProfile = makeProfile({
      id: 'active-1',
      fullName: 'Minh Quân',
      gender: 'male',
      year: 1994,
      month: 6,
      day: 18,
      hour: 9,
      minute: 30,
      birthLocation: 'Hà Nội',
    });
    const partnerProfile = makeProfile({
      id: 'saved-partner-1',
      fullName: 'Thu Hà',
      gender: 'female',
      year: 1997,
      month: 10,
      day: 12,
      hour: 14,
      minute: 15,
      birthLocation: 'Đà Nẵng',
    });

    const onCompareHopBan = vi.fn();
    const onClose = vi.fn();

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <SavedProfilesModal
            isOpen={true}
            savedProfiles={[partnerProfile]}
            currentProfile={activeProfile}
            onSaveCurrent={vi.fn()}
            onLoadProfile={vi.fn()}
            onCompareHopBan={onCompareHopBan}
            onDeleteProfile={vi.fn()}
            onClose={onClose}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const hopBanBtn = screen.getByTestId('saved-profile-hopban-btn');
    expect(hopBanBtn.textContent).toContain('Hợp Bàn');
    fireEvent.click(hopBanBtn);

    expect(onCompareHopBan).toHaveBeenCalledTimes(1);
    expect(onCompareHopBan).toHaveBeenCalledWith(partnerProfile);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('pre-fills Partner B in HopBanModal from initialPartnerProfile and quick saved-profile chips', () => {
    const activeProfile = makeProfile({
      id: 'active-a',
      fullName: 'Minh Quân',
      gender: 'male',
      year: 1994,
      month: 6,
      day: 18,
      hour: 9,
      minute: 30,
      hourOrigin: 'entered',
      birthLocation: 'Hà Nội',
    });
    const partner1 = makeProfile({
      id: 'partner-thu-ha',
      fullName: 'Thu Hà',
      gender: 'female',
      year: 1997,
      month: 10,
      day: 12,
      hour: 14,
      minute: 15,
      hourOrigin: 'entered',
      birthLocation: 'Đà Nẵng',
    });
    const partner2 = makeProfile({
      id: 'partner-hoang-nam',
      fullName: 'Hoàng Nam',
      gender: 'male',
      year: 1991,
      month: 3,
      day: 25,
      hour: 7,
      minute: 45,
      hourOrigin: 'entered',
      birthLocation: 'TP. Hồ Chí Minh',
    });

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <HopBanModal
            isOpen={true}
            currentProfile={activeProfile}
            savedProfiles={[partner1, partner2]}
            initialPartnerProfile={partner1}
            onClose={vi.fn()}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Pre-filled from initialPartnerProfile
    expect((document.getElementById('hopban-b-name') as HTMLInputElement).value).toBe('Thu Hà');
    expect((document.getElementById('hopban-b-gender') as HTMLSelectElement).value).toBe('female');
    expect((document.getElementById('hopban-b-day') as HTMLInputElement).value).toBe('12');
    expect((document.getElementById('hopban-b-month') as HTMLInputElement).value).toBe('10');
    expect((document.getElementById('hopban-b-year') as HTMLInputElement).value).toBe('1997');
    expect((document.getElementById('hopban-b-hour') as HTMLInputElement).value).toBe('14');
    expect((document.getElementById('hopban-b-minute') as HTMLInputElement).value).toBe('15');
    expect((document.getElementById('hopban-b-loc') as HTMLInputElement).value).toBe('Đà Nẵng');

    // Quick saved-profile chips populate Partner B on 1 tap
    expect(screen.getByText('Chọn nhanh hồ sơ đã lưu')).toBeTruthy();
    fireEvent.click(screen.getByTestId('hopban-quick-chip-partner-hoang-nam'));

    expect((document.getElementById('hopban-b-name') as HTMLInputElement).value).toBe('Hoàng Nam');
    expect((document.getElementById('hopban-b-gender') as HTMLSelectElement).value).toBe('male');
    expect((document.getElementById('hopban-b-day') as HTMLInputElement).value).toBe('25');
    expect((document.getElementById('hopban-b-month') as HTMLInputElement).value).toBe('3');
    expect((document.getElementById('hopban-b-year') as HTMLInputElement).value).toBe('1991');
    expect((document.getElementById('hopban-b-hour') as HTMLInputElement).value).toBe('7');
    expect((document.getElementById('hopban-b-minute') as HTMLInputElement).value).toBe('45');
    expect((document.getElementById('hopban-b-loc') as HTMLInputElement).value).toBe('TP. Hồ Chí Minh');
  });

  it('renders palace-ask-ai-btn in PalaceDetailContent and invokes onAskAboutPalace with tailored question', () => {
    const bundle = createMockBundle('saigon-1968');
    const targetPalace = bundle.activeSheet.palacesByBranch[0]!;
    const onAskAboutPalace = vi.fn();

    render(
      <PalaceDetailContent
        palace={targetPalace}
        sheet={bundle.activeSheet}
        onAskAboutPalace={onAskAboutPalace}
      />,
    );

    const askBtn = screen.getByTestId('palace-ask-ai-btn');
    expect(askBtn.style.minHeight).toBe('44px');
    expect(askBtn.textContent).toContain(`Hỏi Thầy Số về cung ${targetPalace.palaceName}`);

    fireEvent.click(askBtn);

    expect(onAskAboutPalace).toHaveBeenCalledTimes(1);
    expect(onAskAboutPalace).toHaveBeenCalledWith(
      targetPalace.palaceName,
      `Phân tích sâu cung ${targetPalace.palaceName} (${targetPalace.branchVi}) trên lá số này và lời khuyên thực tế cho năm nay?`,
    );
  });

  it('pre-fills AiThaySoCard custom question input when externalQuestion changes without auto-submitting', () => {
    const bundle = createMockBundle('saigon-1968');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const { rerender } = render(
      <AiThaySoCard
        bundle={bundle}
        report={bundle.expertReport!}
        externalQuestion={null}
      />,
    );

    const input = screen.getByTestId('ai-custom-question-input') as HTMLInputElement;
    expect(input.value).toBe('');

    const q1 = 'Phân tích sâu cung Quan Lộc (Thân) trên lá số này và lời khuyên thực tế cho năm nay?';
    rerender(
      <AiThaySoCard
        bundle={bundle}
        report={bundle.expertReport!}
        externalQuestion={{ text: q1, nonce: 1 }}
      />,
    );

    expect(input.value).toBe(q1);
    expect(fetchSpy).not.toHaveBeenCalled();

    const q2 = 'Phân tích sâu cung Tài Bạch (Thìn) trên lá số này và lời khuyên thực tế cho năm nay?';
    rerender(
      <AiThaySoCard
        bundle={bundle}
        report={bundle.expertReport!}
        externalQuestion={{ text: q2, nonce: 2 }}
      />,
    );

    expect(input.value).toBe(q2);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
