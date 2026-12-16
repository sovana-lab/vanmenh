import { describe, expect, it } from 'vitest';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady, getZhouyiHexagramMap } from '../../api/_lib/data.js';
import { validateChartBundleBody } from '../../api/_lib/validation.js';

describe('Zhouyi 64 Hexagrams & 384 Lines Clean-Room Classic Integration', () => {
  it('loads all 64 hexagrams, 384 lines, and Dung Cuu / Dung Luc cleanly on server', async () => {
    await ensureServerDataReady();
    const map = getZhouyiHexagramMap();
    expect(map.size).toBe(64);

    let lineTotal = 0;
    for (let kw = 1; kw <= 64; kw++) {
      const hex = map.get(kw);
      expect(hex, `Missing King Wen #${kw}`).toBeDefined();
      expect(hex!.lines).toHaveLength(6);
      expect(hex!.quaiTuZh.length).toBeGreaterThan(0);
      expect(hex!.quaiTuVi.length).toBeGreaterThan(0);
      expect(hex!.daiTuongVi.length).toBeGreaterThan(0);
      expect(hex!.phanBoiChauRef, `Missing phanBoiChauRef on #${kw}`).toContain('vi_iching_chu_dich_phan_boi_chau.md:');
      expect(hex!.phanBoiChauExcerptVi?.length ?? 0, `Missing phanBoiChauExcerptVi on #${kw}`).toBeGreaterThan(20);
      expect(hex!.everydaySymbolsVi.length).toBeGreaterThanOrEqual(2);
      lineTotal += hex!.lines.length;
    }
    expect(lineTotal).toBe(384);
    expect(map.get(1)?.extraLine?.lineTitleVi).toContain('Dụng Cửu');
    expect(map.get(2)?.extraLine?.lineTitleVi).toContain('Dụng Lục');
  });

  it('attaches zhouyiClassic primary, transformed, movingLineTexts & extraLine for 6-moving Thuan Can', async () => {
    await ensureServerDataReady();
    const reqCheck = validateChartBundleBody({
      birthInput: {
        name: 'Test Chu Dịch',
        gender: 'male',
        calendarType: 'solar',
        year: 1991,
        month: 11,
        day: 10,
        hour: 8,
        minute: 50,
        hourMode: 'EXACT_TIME',
        birthLocation: 'Hà Nội',
        targetYear: 2026,
      },
      customCoinLines: [9, 9, 9, 9, 9, 9],
      inquiryNowMs: Date.UTC(2026, 11, 8, 12, 0, 0),
      includeXray: true,
    });
    expect('response' in reqCheck).toBe(false);
    if ('response' in reqCheck) return;

    const result = computeServerChartBundle(reqCheck.data);
    expect('message' in result).toBe(false);
    if ('message' in result) return;

    const classic = result.bundle.liuyao.zhouyiClassic;
    expect(classic).toBeTruthy();
    expect(classic?.primary.kingWenNumber).toBe(1);
    expect(classic?.primary.nameVi).toBe('Thuần Càn');
    expect(classic?.primary.phanBoiChauRef).toContain('vi_iching_chu_dich_phan_boi_chau.md:74');
    expect(classic?.primary.phanBoiChauExcerptVi).toContain('Phan Bội Châu');
    expect(classic?.primary.phanBoiChauExcerptVi).not.toContain(classic!.primary.quaiTuVi);
    expect(classic?.transformed?.kingWenNumber).toBe(2);
    expect(classic?.transformed?.nameVi).toBe('Thuần Khôn');
    expect(classic?.transformed?.phanBoiChauExcerptVi).toContain('Phan Bội Châu');
    expect(classic?.movingLineTexts).toHaveLength(6);
    expect(classic?.allLines).toHaveLength(6);
    expect(classic?.extraLine?.lineTitleVi).toContain('Dụng Cửu');
  });
});
