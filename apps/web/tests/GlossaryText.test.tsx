import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { GlossaryText } from '../src/components/ui/GlossaryText';

describe('GlossaryText inline star matching', () => {
  afterEach(() => {
    cleanup();
  });

  it('matches full prefixed multiword star names instead of single-word star prefixes', () => {
    const { container } = render(
      <GlossaryText text="Cung Mệnh có Sao Tử Vi, Sao Thai Phụ và Sao Bệnh Phù hội chiếu." />,
    );

    const triggers = Array.from(container.querySelectorAll('button')).map((btn) => ({
      text: (btn.textContent ?? '').trim(),
      label: btn.getAttribute('aria-label') ?? '',
    }));

    expect(triggers).toContainEqual({
      text: 'Sao Tử Vi',
      label: 'Giải thích thuật ngữ Tử Vi',
    });
    expect(triggers).toContainEqual({
      text: 'Sao Thai Phụ',
      label: 'Giải thích thuật ngữ Thai Phụ',
    });
    expect(triggers).toContainEqual({
      text: 'Sao Bệnh Phù',
      label: 'Giải thích thuật ngữ Bệnh Phù',
    });
  });

  it('still matches standalone prefixed single-word stars and excludes ordinary prose', () => {
    const { container } = render(
      <GlossaryText text="Người bệnh khi mang thai vẫn sống tử tế; riêng Sao Tử cần lưu ý." />,
    );

    const triggers = Array.from(container.querySelectorAll('button')).map((btn) => ({
      text: (btn.textContent ?? '').trim(),
      label: btn.getAttribute('aria-label') ?? '',
    }));

    expect(triggers).toEqual([
      {
        text: 'Sao Tử',
        label: 'Giải thích thuật ngữ Tử',
      },
    ]);
  });
});
