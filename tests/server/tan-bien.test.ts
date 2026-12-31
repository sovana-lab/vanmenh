import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';
import { it, expect } from 'vitest';
import { VANMENH_RULES } from '@vanmenh/kb';
import { reviewTanBien, tanBienIndex } from '../../api/_lib/tanBien.js';

const rules = VANMENH_RULES.filter(r => r.classicalSource.includes('Tân Biên'));
it('separates commentary from quotations for every matched source', () => {
  expect(Object.keys(tanBienIndex)).toHaveLength(14);
  expect(rules.length).toBeGreaterThan(0);
  for (const r of rules) {
    const result = reviewTanBien(r);
    expect(result.classicalStatus).toBe('editorial_synthesis');
    expect(result.hanziOriginal).toBeUndefined();
    expect(result.domain).toBe(r.domain);
  }
});
it('requires placement, brightness and companions for named combinations', () => {
  const get = (id: string) => reviewTanBien(rules.find(r => r.id === 'VM-CC-' + id)!);
  expect(JSON.stringify(get('031').when)).toContain('[3,9]');
  expect(JSON.stringify(get('072').when)).toContain('Thiên Mã');
  expect(JSON.stringify(get('078').when)).toContain('Phượng Các');
  expect(JSON.stringify(get('079').when)).toContain('star_brightness_in');
  expect(get('093').claimVi).not.toContain('mượn trọn');
});

it('retains every rule ID, domain, school and 1:1 AST in the deployed catalog', async () => {
  await ensureServerDataReady();
  const actual = getKbRules();
  expect(actual.length).toBeGreaterThanOrEqual(2108);
  expect(new Set(actual.map(r => r.id)).size).toBe(VANMENH_RULES.length);
  expect(actual.map(({id,silo,domain}) => [id,silo,domain])).toEqual(
    VANMENH_RULES.map(({id,silo,domain}) => [id,silo,domain]));
  expect(actual.map(r => r.when)).toEqual(VANMENH_RULES.map(r => r.when));
  for (const r of actual) {
    expect(r.when.op).toBeTruthy();
    expect(r.claimVi.trim()).toBeTruthy();
  }
});

it('keeps reviewed interpretations and disputed variants outside direct quotations', () => {
  const rows = VANMENH_RULES;
  expect(new Set(rows.map(r => r.id)).size).toBe(rows.length);
  expect(rows.length).toBeGreaterThanOrEqual(2108);
  expect(rows.every(r => r.classicalStatus && r.when.op && r.classicalSource.trim())).toBe(true);
  expect(rows.filter(r => r.classicalStatus === 'editorial_synthesis').length).toBeGreaterThanOrEqual(809);
  expect(rows.filter(r => r.classicalStatus === 'disputed').map(r => r.id).sort()).toEqual([
    'VM-CC-091', 'VM-CC-092', 'VM-TT-014', 'VM-TT-028', 'VM-TT-031', 'VM-TT-032', 'VM-TT-035',
  ]);
});

it('links 24 star and palace topics without certifying the modern interpretation', () => {
  const links = rules.map(reviewTanBien).filter(r => r.classicalSource.startsWith('Đối chiếu chủ đề'));
  expect(links).toHaveLength(24);
  expect(links.find(r => r.id === 'VM-CT-049')?.classicalSource).toContain('4.2.3');
  expect(links.find(r => r.id === 'VM-CT-144')?.classicalSource).toContain('11.2.10');
});

it('distinguishes preset names from the Canh and Nhâm tables in the local books', () => {
  const row = (id: string) => rules.find(r => r.id === 'VM-CC-' + id)!;
  for (const id of ['051', '053', '055', '057', '059']) {
    expect(row(id).claimVi).toContain('Thái Âm Hóa Khoa, Thiên Đồng Hóa Kỵ');
  }
  for (const id of ['061', '062']) {
    expect(row(id).claimVi).toContain('Toàn Thư ghi Thiên Phủ Hóa Khoa');
    expect(row(id).claimVi).toContain('Tân Biên ghi Tả Phụ Hóa Khoa');
  }
});

it('requires the exact named positions and avoids overclaiming conditional patterns', () => {
  const get = (id: string) => VANMENH_RULES.find(r => r.id === 'VM-CC-' + id)!;
  for (const [id, branches] of Object.entries({ '027': [3], '028': [11], '030': [2], '032': [0, 6], '034': [1, 7] })) {
    expect(get(id).when).toMatchObject({ op: 'and', args: expect.arrayContaining([
      expect.objectContaining({ op: 'palace_branch_in', branches }),
    ]) });
  }
  expect(get('034').claimVi).toContain('chưa đủ');
  expect(get('064').claimVi).toContain('chưa đủ');
  expect(get('092').claimVi).toContain('như bản Toàn Thư');
});

it('does not certify a composite claim using a partial or contradictory passage', () => {
  for (const id of ['VM-BP-040', 'VM-TH40-035']) {
    const row = VANMENH_RULES.find(r => r.id === id)!;
    expect(row.classicalStatus).toBe('editorial_synthesis');
    expect(row.hanziOriginal).toBeUndefined();
  }
});

it('keeps the two Thiên Mã cases separate and avoids predicting repairs', () => {
  const get = (id: string) => VANMENH_RULES.find(r => r.id === 'VM-CC-' + id)!;
  expect(get('040').claimVi).toContain('Chiết Túc Mã');
  expect(get('040').claimVi).toContain('Tử Mã');
  expect(get('047').claimVi).not.toContain('mua ban đầu');
  expect(get('047').classicalSource).toContain('7.32');
});

it('never infers brightness from Tuần or Triệt, or marital harmony from Thất Sát', () => {
  const stars = VANMENH_RULES.filter(r => r.id.startsWith('VM-CT-') && Number(r.id.slice(6)) <= 336);
  expect(stars).toHaveLength(336);
  for (const row of stars) {
    expect(row.when.op).toBe('star_brightness_in');
    if (row.when.op !== 'star_brightness_in') continue;
    if (['Tử Vi', 'Thiên Phủ'].includes(row.when.star)) expect(row.when.levels).not.toContain('Hãm');
    if (row.when.star === 'Thất Sát') expect(row.when.levels).not.toContain('Bình');
  }
  for (const id of ['VM-CT-151', 'VM-ST-027', 'VM-CT-115', 'VM-CT-163', 'VM-CT-103']) {
    const row = VANMENH_RULES.find(r => r.id === id)!;
    expect(row.polarity).toBe('TRUNG');
    expect(row.classicalStatus).toBe('editorial_synthesis');
    expect(row.classicalSource).toContain('mục 14.');
  }
});

it('restores full compiled claims, polarity and Hanzi citations for all 504 VM-CT-* and VM-ST-* rules', async () => {
  await ensureServerDataReady();
  const catalog = getKbRules();
  const rows = catalog.filter(r => /^VM-(CT|ST)-/.test(r.id));
  expect(rows).toHaveLength(504);
  const ct001 = rows.find(r => r.id === 'VM-CT-001')!;
  expect(ct001.polarity).toBe('CAT');
  expect(ct001.claimVi.length).toBeGreaterThan(45);
  expect(ct001.claimVi).toContain('Tử Vi');
  const st001 = rows.find(r => r.id === 'VM-ST-001')!;
  expect(st001.polarity).toBe('CAT');
  expect(st001.classicalStatus).toBe('verified');
  expect(st001.hanziOriginal).toBeTruthy();
});

it('does not apply Tham Linh from another palace or reverse polarity by obstruction alone', async () => {
  await ensureServerDataReady();
  const get = (id:string) => getKbRules().find(r=>r.id==='VM-CC-'+id)!;
  expect(get('020').when).toMatchObject({op:'and',args:[
    {star:'Tham Lang',levels:['Miếu','Vượng']},
    {op:'star_in_palace',star:'Linh Tinh',palace:'Mệnh'},
  ]});
  for(const id of ['019','043','044','045','047','066','067','068'])
    expect(get(id).polarity).toBe('TRUNG');
});

it('applies the Tử Vi, Xương and Khúc source to Mệnh rather than Quan Lộc', () => {
  const rule = reviewTanBien(rules.find(r => r.id === 'VM-CC-004')!);
  expect(rule.when).toEqual({ op: 'and', args: [
    { op: 'star_in_palace', star: 'Tử Vi', palace: 'Mệnh' },
    { op: 'star_in_tam_phuong', star: 'Văn Xương', palace: 'Mệnh' },
    { op: 'star_in_tam_phuong', star: 'Văn Khúc', palace: 'Mệnh' },
  ] });
  expect(rule.rarityPct).toBeTypeOf('number');
  expect(rule.frequencyBps).toBeTypeOf('number');
});

it('requires Ngọ and both outside influences for Mã Đầu Đới Kiếm', () => {
  const rule = reviewTanBien(rules.find(r => r.id === 'VM-CC-072')!);
  expect(rule.when).toEqual({op:'or', args:['Mệnh','Quan Lộc'].map(palace => ({
    op:'and', args:[
      {op:'palace_branch_in', palace, branches:[6]},
      {op:'star_in_palace', palace, star:'Kình Dương'},
      ...['Thiên Hình','Thiên Mã'].map(star => ({op:'and',args:[
        {op:'star_in_tam_phuong',palace,star},
        {op:'not',arg:{op:'star_in_palace',palace,star}},
      ]})),
    ],
  }))});
});

it('requires all three transformations to project into the same eligible palace', () => {
  const rule = reviewTanBien(rules.find(r => r.id === 'VM-CC-080')!);
  expect(rule.when).toEqual({op:'or',args:['Mệnh','Quan Lộc'].map(palace => ({
    op:'and',args:['Hóa Khoa','Hóa Quyền','Hóa Lộc'].map(star => ({
      op:'and',args:[
        {op:'star_in_tam_phuong',palace,star},
        {op:'not',arg:{op:'star_in_palace',palace,star}},
      ],
    })),
  }))});
  expect(rule.classicalSource).toContain('19.2.23');
  expect(rule.frequencyBps).toBeTypeOf('number');
});

it('requires both bright lights in the Mệnh trines for the Tân Biên reading', () => {
  const rule = reviewTanBien(VANMENH_RULES.find(r => r.id === 'VM-CC-029')!);
  expect(rule.when).toEqual({op:'and',args:[
    {op:'vo_chinh_dieu',palace:'Mệnh',value:true},
    ...['Thái Dương','Thái Âm'].map(star => ({
      op:'or',args:['Quan Lộc','Tài Bạch'].map(palace => ({
        op:'star_brightness_in',palace,star,levels:['Miếu','Vượng','Đắc'],
      })),
    })),
  ]});
  expect(rule.claimVi).not.toContain('Minh Châu Xuất Hải');
  expect(rule.classicalStatus).toBe('editorial_synthesis');
});

it('limits the Tật Ách combination to a neutral placement description in the API catalog', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-050')!;
  expect(rule.polarity).toBe('TRUNG');
  expect(rule.classicalSource).toContain('11.2.18 và 11.2.26');
  expect(rule.claimVi).toContain('Lá số không cho biết');
  expect(rule.actionableAdviceVi).not.toMatch(/phẫu thuật|tiểu phẫu/i);
});

it('requires Hóa Lộc and both Không Kiếp stars at Tài Bạch in the live catalog', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-039')!;
  expect(rule.when).toEqual({op:'and',args:[
    {op:'sihua_in_palace',transform:'Hóa Lộc',palace:'Tài Bạch'},
    {op:'star_in_palace',star:'Địa Không',palace:'Tài Bạch'},
    {op:'star_in_palace',star:'Địa Kiếp',palace:'Tài Bạch'},
  ]});
  expect(rule.classicalSource).toContain('12.43');
  expect(rule.frequencyBps).toBeTypeOf('number');
});

it.each([
  ['VM-CC-005','Thiên Khôi','Thiên Việt','19.2.21'],
  ['VM-CC-041','Văn Xương','Văn Khúc','19.2.22'],
])('keeps resident and projecting stars distinct for %s', (id, first, second, section) => {
  const rule = reviewTanBien(VANMENH_RULES.find(r => r.id === id)!);
  expect(rule.when).toEqual({op:'or',args:['Mệnh','Quan Lộc'].flatMap(palace =>
    [[first,second],[second,first]].map(([resident,projecting]) => ({op:'and',args:[
      {op:'star_in_palace',palace,star:resident},
      {op:'and',args:[
        {op:'star_in_tam_phuong',palace,star:projecting},
        {op:'not',arg:{op:'star_in_palace',palace,star:projecting}},
      ]},
    ]})),
  )});
  expect(rule.classicalSource).toContain(section);
});

it('does not turn the natal Sát Phá Tham match into a period prediction', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-018')!;
  expect(rule.polarity).toBe('TRUNG');
  expect(rule.claimVi).toContain('chưa xét các sao của hạn');
  expect(rule.classicalSource).toContain('luận Mệnh và Hạn');
  expect(rule.classicalSource).not.toContain('Trúc La Tam Hạn');
});

it('does not infer the medicine or teaching variants from the natal group alone', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-011')!;
  expect(rule.classicalSource).toContain('4.2.6');
  expect(rule.claimVi).toContain('công chức');
  expect(rule.claimVi).not.toMatch(/giáo dục|y tế/i);
});

it('keeps Tử Phủ Vũ Tướng neutral until the full Tân Biên conditions are checked', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-001')!;
  expect(rule.polarity).toBe('TRUNG');
  expect(rule.classicalSource).toContain('17.1');
  expect(rule.claimVi).toContain('Mệnh–Cục');
  expect(rule.actionableAdviceVi).not.toContain('định chế tài chính');
});

it('keeps the two Tử Vi combinations distinct in the runtime catalog', async () => {
  await ensureServerDataReady();
  const catalog = getKbRules();
  const resident = (star: string) => ({op:'star_in_palace',palace:'Mệnh',star});
  const related = (star: string) => ({op:'star_in_tam_phuong',palace:'Mệnh',star});
  expect(catalog.find(rule => rule.id === 'VM-CC-003')?.when).toEqual({
    op:'and',args:['Tử Vi','Tả Phụ','Hữu Bật'].map(resident),
  });
  expect(catalog.find(rule => rule.id === 'VM-CC-006')?.when).toEqual({
    op:'and',args:[resident('Tử Vi'),related('Địa Không'),related('Địa Kiếp')],
  });
});

it('requires all three transformations for Thạch Trung Ẩn Ngọc', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-032')!;
  expect(rule.when).toEqual({op:'and',args:[
    {op:'palace_branch_in',palace:'Mệnh',branches:[0,6]},
    {op:'star_in_palace',palace:'Mệnh',star:'Cự Môn'},
    ...['Hóa Khoa','Hóa Quyền','Hóa Lộc'].map(star => ({op:'star_in_tam_phuong',palace:'Mệnh',star})),
  ]});
  expect(rule.classicalSource).toContain('4.2.10');
  expect(rule.frequencyBps).toBeTypeOf('number');
});

it('keeps Thiên Phủ with one or both Không Kiếp factors from becoming a financial forecast', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-009')!;
  expect(rule.polarity).toBe('TRUNG');
  expect(rule.classicalSource).toContain('12.7 và 12.17');
  expect(rule.claimVi).toContain('Địa Không hoặc Địa Kiếp');
  expect(rule.actionableAdviceVi).not.toContain('tài khoản');
});

it('does not treat a bright natal Sát Phá Tham factor as the full uy dũng condition', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-017')!;
  expect(rule.polarity).toBe('TRUNG');
  expect(rule.classicalSource).toContain('20.11');
  expect(rule.claimVi).toContain('còn xét Thân');
  expect(rule.claimVi).not.toContain('sinh ra để');
});

it('applies the same source limits to parallel catalog records', async () => {
  await ensureServerDataReady();
  const catalog = getKbRules();
  const get = (id: string) => catalog.find(rule => rule.id === 'VM-CC-' + id)!;
  for(const [first,second] of [['011','074'],['032','088'],['038','080']]){
    expect(get(first!).when).toEqual(get(second!).when);
    expect(get(first!).claimVi).toBe(get(second!).claimVi);
  }
  for(const id of ['028','073','075','081','090']){
    expect(get(id).polarity).toBe('TRUNG');
    expect(get(id).classicalStatus).toBe('editorial_synthesis');
  }
});

it('does not use the Đào Hoa star to trigger Phiếm Thủy Đào Hoa', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-071')!;
  expect(rule.when).toMatchObject({op:'and',args:[
    {op:'palace_branch_in',branches:[0,11]},
    {op:'star_in_palace',star:'Tham Lang'},
    {op:'or',args:[
      {op:'star_in_palace',star:'Kình Dương'},
      {op:'star_in_palace',star:'Đà La'},
    ]},
  ]});
  expect(JSON.stringify(rule.when)).not.toContain('Đào Hoa');
});

it('requires the complete Phúc Đức combination without a mental-health inference', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-049')!;
  expect(rule.when).toEqual({op:'and',args:[
    {op:'sihua_in_palace',transform:'Hóa Kỵ',palace:'Phúc Đức'},
    {op:'star_in_palace',star:'Địa Không',palace:'Phúc Đức'},
    {op:'star_in_palace',star:'Địa Kiếp',palace:'Phúc Đức'},
  ]});
  expect(rule.claimVi).toContain('họ hàng');
  expect(rule.classicalSource).toContain('6.1.53');
});

it('tracks every Nam Phái catalog rule with at least three named star factors', async () => {
  const reviewed = [
    '001','003','004','005','006','009','011','012','016','017','018','028','029','032','035','036',
    '038','039','041','042','043','044','049','050','066','067','071','073','074','075','078','080',
    '081','088','090',
  ].map(id => 'VM-CC-' + id);
  // These 5 rules were normalized at compile time to exact 2-factor classical ASTs.
  const normalizedTwoFactor = new Set(['VM-CC-005','VM-CC-029','VM-CC-035','VM-CC-036','VM-CC-041']);
  function collectFactors(node: unknown, factors: Set<string>): void {
    if (Array.isArray(node)) {
      for (const child of node) collectFactors(child, factors);
      return;
    }
    if (!node || typeof node !== 'object') return;
    for (const [key, value] of Object.entries(node)) {
      if ((key === 'star' || key === 'transform') && typeof value === 'string') factors.add(value);
      if (key === 'stars' && Array.isArray(value)) {
        for (const star of value) if (typeof star === 'string') factors.add(star);
      }
      collectFactors(value, factors);
    }
  }
  const matched = VANMENH_RULES.filter(rule => {
    if (rule.silo !== 'nam-phai') return false;
    const factors = new Set<string>();
    collectFactors(rule.when, factors);
    return factors.size >= 3;
  });
  const matchedIds = new Set(matched.map(rule => rule.id));
  for (const id of reviewed) {
    if (!normalizedTwoFactor.has(id)) expect(matchedIds.has(id), id).toBe(true);
  }
  await ensureServerDataReady();
  const catalog = new Map(getKbRules().map(rule => [rule.id, rule]));
  for (const id of reviewed) {
    const original = VANMENH_RULES.find(r => r.id === id)!;
    const revised = catalog.get(id);
    expect(revised?.classicalStatus, id).toBe('editorial_synthesis');
    expect(revised?.when, id).toEqual(original.when);
    expect(revised?.classicalSource, id).toBeTruthy();
  }
});

it('retains the Liêm Tham marriage caution without assuming romantic attraction', async () => {
  await ensureServerDataReady();
  const rule = getKbRules().find(rule => rule.id === 'VM-CC-024')!;
  expect(rule.claimVi).toContain('bất hòa');
  expect(rule.claimVi).not.toContain('sức hút');
  expect(rule.classicalSource).toContain('14.2');
});

it('preserves the cautions from Tân Biên for Tử Tướng and Vũ Sát at Quan Lộc', async () => {
  await ensureServerDataReady();
  const catalog = getKbRules();
  expect(catalog.find(rule => rule.id === 'VM-CC-008')?.claimVi).toContain('lấn quyền');
  expect(catalog.find(rule => rule.id === 'VM-CC-021')?.classicalSource).toContain('8.2');
  expect(catalog.find(rule => rule.id === 'VM-CC-022')?.claimVi).toContain('thăng giáng');
});

it('keeps the Tử Sát modifiers and Đồng Lương branch-specific reading visible', async () => {
  await ensureServerDataReady();
  const catalog = getKbRules();
  expect(catalog.find(rule => rule.id === 'VM-CC-023')?.claimVi).toContain('Tuần, Triệt');
  expect(catalog.find(rule => rule.id === 'VM-CC-023')?.claimVi).toContain('Hóa Quyền');
  expect(catalog.find(rule => rule.id === 'VM-CC-014')?.classicalSource).toContain('4.2.3');
});

it('does not infer both lights are bright from their Mệnh positions alone', async () => {
  await ensureServerDataReady();
  const catalog = getKbRules();
  expect(catalog.find(rule => rule.id === 'VM-CC-025')?.claimVi).toContain('chưa xác nhận độ sáng');
  expect(catalog.find(rule => rule.id === 'VM-CC-026')?.claimVi).toContain('độ sáng của Thái Âm');
  expect(catalog.find(rule => rule.id === 'VM-CC-030')?.classicalSource).toContain('4.2.10');
});

it('uses source-bounded descriptions for the remaining natal and wealth pairs', async () => {
  await ensureServerDataReady();
  const catalog = getKbRules();
  for(const id of ['002','007','013','015']) {
    expect(catalog.find(rule => rule.id === 'VM-CC-' + id)?.classicalSource).toContain('Tân Biên');
  }
  expect(catalog.find(rule => rule.id === 'VM-CC-007')?.claimVi).not.toContain('kiên cố');
});

it('retains the Cự Kỵ exception and limits personality claims for Không Kiếp', async () => {
  await ensureServerDataReady();
  const catalog = getKbRules();
  expect(catalog.find(rule => rule.id === 'VM-CC-033')?.claimVi).toContain('tuổi Tân');
  expect(catalog.find(rule => rule.id === 'VM-CC-048')?.claimVi).toContain('xét thêm chính tinh');
});

it('keeps the Canh school variants assigned to their own catalog silos', async () => {
  await ensureServerDataReady();
  const catalog = getKbRules();
  for (const id of ['051','053','055','057','059']) {
    expect(catalog.find(rule => rule.id === 'VM-CC-' + id)?.silo).toBe('nam-phai');
  }
  for (const id of ['052','054','056','058','060']) {
    expect(catalog.find(rule => rule.id === 'VM-CC-' + id)?.silo).toBe('toan-thu');
  }
});

it('keeps partial Song Lộc and Phủ Tướng matches distinct from named patterns', async () => {
  await ensureServerDataReady();
  const catalog = getKbRules();
  expect(catalog.find(rule => rule.id === 'VM-CC-037')?.claimVi).toContain('chưa xác nhận');
  expect(catalog.find(rule => rule.id === 'VM-CC-063')?.claimVi).toContain('độ sáng');
});

it('keeps cross-school financial readings from prescribing specific investments', async () => {
  await ensureServerDataReady();
  const rules = getKbRules().filter(rule => rule.id.startsWith('VM-CR-') && rule.domain === 'tai');
  expect(rules.length).toBeGreaterThan(0);
  for (const rule of rules) {
    expect(rule.polarity).toBe('TRUNG');
    expect(rule.classicalSource).toContain('Tổng hợp Tử Vi và Bát Tự');
    expect(rule.actionableAdviceVi).not.toMatch(/bất động sản|cổ phiếu|50%|mở rộng sản xuất/i);
  }
});
