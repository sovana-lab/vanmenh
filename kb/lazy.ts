import type { VanmenhRuleIR } from './index.js';

export async function loadVanmenhRulesLazy(): Promise<VanmenhRuleIR[]> {
  const [c1, c2, c2b, c3, c3b, c4, c5] = await Promise.all([
    import('./chunks/cat1_chinh_tinh.json'),
    import('./chunks/cat2_cach_cuc.json'),
    import('./chunks/cat2b_toan_thu_49.json'),
    import('./chunks/cat3_bazi_dieu_hau.json'),
    import('./chunks/cat3b_bazi_classics.json'),
    import('./chunks/cat4_cross_silo.json'),
    import('./chunks/cat5_liuyao.json'),
  ]);
  return [
    ...c1.default,
    ...c2.default,
    ...c2b.default,
    ...c3.default,
    ...c3b.default,
    ...c4.default,
    ...c5.default,
  ] as unknown as VanmenhRuleIR[];
}
