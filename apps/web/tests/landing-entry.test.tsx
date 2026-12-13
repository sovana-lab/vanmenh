import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LandingPage } from '../src/components/studio/LandingPage';
import { createBlankBirthProfile } from '../src/lib/urlState';

afterEach(cleanup);

it('keeps the current landing form first and focuses it without navigating or resetting', () => {
  const onOpenStudio = vi.fn();
  const onResetBlank = vi.fn();
  const onOpenTrachNhat = vi.fn();
  render(
    <LandingPage
      profile={{ ...createBlankBirthProfile(), fullName: 'An' }}
      temporal={null} isLunarDivergentVnCn={false} hasCast={false}
      onUpdateProfile={vi.fn()} onSelectPreset={vi.fn()} onResetBlank={onResetBlank}
      onProceedStep2={vi.fn()} onSkipToStep3={vi.fn()} onOpenStudio={onOpenStudio}
      onOpenGieoQue={vi.fn()} onOpenTrachNhat={onOpenTrachNhat} onOpenAgents={vi.fn()}
    />,
  );
  const field = screen.getByDisplayValue('An');
  fireEvent.click(screen.getByRole('button', { name: 'Mở Studio' }));
  expect(document.activeElement).toBe(field);
  expect(onOpenStudio).not.toHaveBeenCalled();
  expect(onResetBlank).not.toHaveBeenCalled();
  expect(field.compareDocumentPosition(screen.getByTestId('hero-mountain-artwork')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(screen.getByText('npx -y sovana-mcp').closest('details')?.open).toBe(false);
  fireEvent.click(screen.getByTestId('landing-trach-nhat-cta'));
  expect(onOpenTrachNhat).toHaveBeenCalledOnce();
});
