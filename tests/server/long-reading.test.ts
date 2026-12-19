import { describe, expect, it } from 'vitest';
import { expandChapterToLongForm } from '../../shared/longReading.js';
import type { ExpertChapter } from '../../api/_lib/expertTypes.js';

function makeChapter(over: Partial<ExpertChapter> = {}): ExpertChapter {
  return {
    id: 'ban-menh',
    number: 1,
    shortTitleVi: 'Bản Mệnh',
    titleVi: 'Chương 1 · Hiểu về bản thân',
    hanSeal: '命',
    palacesLabelVi: 'Mệnh (Tý) · Thân (Quan Lộc) · Phúc Đức (Thìn)',
    layer1Practical: {
      bottomLineVi: 'Bạn có xu hướng thực tế, ưu tiên làm trước khi nói.',
      paragraphsVi: [
        'Khi giao tiếp, bạn bộc lộ nét ấm áp nhưng giữ khoảng cách.',
        'Bên trong, bạn hay suy nghĩ lại sau khi đã quyết.',
      ],
      highlightsVi: ['Mệnh: Thái Âm hãm', 'Thân cư Quan Lộc'],
      doListVi: ['Chọn việc dùng được thế mạnh cốt lõi.'],
      dontListVi: ['Đổi hướng chỉ vì một biến cố ngắn.'],
    },
    layer2Evidence: {
      focusPalaces: [],
      matchedPatterns: [
        { nameVi: 'Thái Âm cư Mệnh', hanziOriginal: '太陰居命', statusVi: 'verified', classicalSource: 'Toàn Thư' },
      ],
      classicalCitations: [
        { kind: 'classical_axiom', sourceVi: 'Toàn Thư · Luận Mệnh', quoteVi: 'Mệnh hảo bất như vận hảo' },
      ] as ExpertChapter['layer2Evidence']['classicalCitations'],
    },
    ...over,
  };
}

describe('long-form chapter expander (luận giải dài)', () => {
  it('expands one chapter into several long, fact-preserving paragraphs', () => {
    const ch = makeChapter();
    const paras = expandChapterToLongForm(ch);
    expect(paras.length).toBeGreaterThanOrEqual(5);
    const text = paras.join(' ');
    // Facts from the chapter are restated, never invented
    expect(text).toContain('Bạn có xu hướng thực tế');
    expect(text).toContain('ấm áp nhưng giữ khoảng cách');
    expect(text).toContain('Thái Âm cư Mệnh');
    expect(text).toContain('Mệnh hảo bất như vận hảo');
    expect(text).toContain('Thân cư Quan Lộc');
    // Long-form: each chapter should be a full read, not a bullet list
    const words = text.split(/\s+/u).length;
    expect(words).toBeGreaterThan(250);
  });

  it('applies to all six chapters and keeps their ids', () => {
    const ids: ExpertChapter['id'][] = [
      'ban-menh',
      'su-nghiep',
      'tai-san',
      'tinh-duyen',
      'suc-khoe',
      'van-han',
    ];
    const chapters = ids.map((id, i) => makeChapter({ id, number: i + 1 }));
    const out = chapters.map((c) => ({ id: c.id, paras: expandChapterToLongForm(c) }));
    expect(out.map((c) => c.id)).toEqual(ids);
    for (const ch of out) {
      expect(Array.isArray(ch.paras)).toBe(true);
      expect(ch.paras.length).toBeGreaterThanOrEqual(5);
    }
    const totalWords = out
      .flatMap((c) => c.paras)
      .join(' ')
      .split(/\s+/u).length;
    // six chapters of long-form prose ≈ 2,000+ words
    expect(totalWords).toBeGreaterThan(1500);
  });

  it('handles a chapter with no bottom line / empty evidence without throwing', () => {
    const ch = makeChapter({
      layer1Practical: {
        bottomLineVi: '',
        paragraphsVi: [],
        highlightsVi: [],
        doListVi: [],
        dontListVi: [],
      },
      layer2Evidence: { focusPalaces: [], matchedPatterns: [], classicalCitations: [] },
    });
    const paras = expandChapterToLongForm(ch);
    expect(paras.length).toBeGreaterThanOrEqual(2);
    expect(paras[0]).toContain('Chương 1');
  });
});
