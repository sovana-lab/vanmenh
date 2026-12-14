import { expect, it } from 'vitest';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';

it('does not treat advancing or retreating as unconditionally favorable', async () => {
  await ensureServerDataReady();
  for (const [id, flag] of [['VM-LY-016', 'hoaTienThan'], ['VM-LY-017', 'hoaThoaiThan']]) {
    const rule = getKbRules().find(row => row.id === id)!;
    expect(rule.when).toEqual({ op: 'liuyao_state_flag', flag });
    expect(rule.polarity).toBe('TRUNG');
    expect(rule.claimVi).toContain('hào có lợi hay bất lợi');
    expect(rule.actionableAdviceVi).toContain('vai trò của hào động');
  }
});

it('keeps the KB-01 source wording separate from the effective machine conditions', async () => {
  await ensureServerDataReady();
  const lookup = new Map(getKbRules().map(rule => [rule.id, rule]));
  const advance = lookup.get('VM-LY-038')!;
  expect(advance.claimVi).toContain('không xác định việc đang tăng trưởng');
  expect(advance.classicalSource).toContain('675');
  const retreat = lookup.get('VM-LY-039')!;
  expect(retreat.claimVi).toContain('hào được thời hoặc sinh trợ thì chưa thoái');
  expect(retreat.classicalSource).toContain('530,675');
  expect(lookup.get('VM-LY-043')!.claimVi).toContain('bộ tính xếp vượng hoặc tướng theo tháng');

  const translations = [
    'Dụng sinh Thể, sách xem là có thêm lợi ích.',
    'Thể khắc Dụng, sách xem các việc là thuận.',
    'Thể sinh Dụng, có điều đáng lo về hao tổn.',
    'Dụng khắc Thể, sách xem các việc là bất lợi.',
    'Thể và Dụng tỷ hòa, sách xem các việc là thuận.',
  ];
  for (const [offset, literal] of translations.entries()) {
    const rule = lookup.get('VM-LY-0' + (48 + offset))!;
    expect(rule.literalMeaningVi).toBe(literal);
    expect(rule.hanziOriginal).toBeTruthy();
    expect(rule.claimVi).toContain('chưa xác lập Thể–Dụng của Mai Hoa');
  }
});

it('does not assign an independently detected moving line to Thế or nguyên thần', async () => {
  await ensureServerDataReady();
  for (const id of ['026', '027', '028']) {
    const rule = getKbRules().find(row => row.id === 'VM-LY-' + id)!;
    expect(rule.polarity).toBe('TRUNG');
    expect(rule.claimVi).toContain('chưa xác định');
    expect(rule.classicalSource).toContain('Tổng hợp của ứng dụng');
  }
});

it('limits the Canh placements to what the Toàn Thư transformation table establishes', async () => {
  await ensureServerDataReady();
  for (const id of ['052', '054', '056', '058', '060']) {
    const rule = getKbRules().find(row => row.id === 'VM-CC-' + id)!;
    expect(rule.polarity).toBe('TRUNG');
    expect(rule.classicalStatus).toBe('editorial_synthesis');
    expect(rule.claimVi).toContain('bảng an sao không xác lập');
    expect(rule.classicalSource).toContain('Toàn Thư');
  }
});

it('keeps cross-school health factors separate from medical conclusions', async () => {
  await ensureServerDataReady();
  const rows = getKbRules();
  for (let n = 25; n <= 33; n++) {
    const rule = rows.find(row => row.id === `VM-CR-${String(n).padStart(3, '0')}`)!;
    expect(rule.polarity).toBe('TRUNG');
    expect(rule.classicalStatus).toBe('editorial_synthesis');
    expect(rule.claimVi).toContain('không xác định');
    expect(rule.classicalSource).toContain('Tổng hợp');
    expect(rule.actionableAdviceVi).not.toMatch(/tắm nắng|ăn uống|điều trị|trường thọ|tập luyện/i);
  }
  expect(rows.find(row => row.id === 'VM-CR-025')!.claimVi).toContain('Mệnh hoặc Tật Ách');
  expect(rows.find(row => row.id === 'VM-CR-026')!.claimVi).toContain('ít nhất một trong');
});

it('limits Thế–Ứng relationships to the commercial context of the cited passage', async () => {
  await ensureServerDataReady();
  for (const id of ['003', '004', '005', '006']) {
    const rule = getKbRules().find(row => row.id === 'VM-LY-' + id)!;
    expect(rule.polarity).toBe('TRUNG');
    expect(rule.claimVi).toContain('buôn bán');
    expect(rule.classicalSource).toContain('Tăng San Bốc Dịch');
    expect(rule.actionableAdviceVi).not.toMatch(/ký kết|thực thi dứt khoát|đầu tư/i);
  }
});

it('does not turn Không and Phá into unconditional timing or judgments about people', async () => {
  await ensureServerDataReady();
  const rules = getKbRules();
  for (const id of ['010', '011', '012', '022', '023', '030']) {
    const rule = rules.find(row => row.id === 'VM-LY-' + id)!;
    expect(rule.polarity).toBe('TRUNG');
    expect(rule.classicalSource).toContain('Tăng San Bốc Dịch');
    expect(rule.actionableAdviceVi).not.toMatch(/đặt cọc|ký kết|thành tựu ngay|dời lịch/i);
  }
  expect(rules.find(row => row.id === 'VM-LY-022')!.claimVi).toContain('cát hay hung');
  expect(rules.find(row => row.id === 'VM-LY-023')!.claimVi).toContain('không mặc định kết quả thuận lợi');
  const duplicate = rules.find(row => row.id === 'VM-LY-035')!;
  expect(duplicate.when).toEqual(rules.find(row => row.id === 'VM-LY-011')!.when);
  expect(duplicate.polarity).toBe('TRUNG');
  expect(duplicate.classicalStatus).toBe('editorial_synthesis');
  expect(duplicate.hanziOriginal).toBeUndefined();
  const incompleteSupport = rules.find(row => row.id === 'VM-LY-036')!;
  expect(incompleteSupport.polarity).toBe('TRUNG');
  expect(incompleteSupport.claimVi).toContain('chưa kiểm tra');
  const movingBreak = rules.find(row => row.id === 'VM-LY-037')!;
  expect(movingBreak.when).toEqual(rules.find(row => row.id === 'VM-LY-023')!.when);
  expect(movingBreak.classicalStatus).toBe('editorial_synthesis');
  expect(movingBreak.claimVi).toContain('cát hay hung');
  for (let n = 48; n <= 52; n++) {
    const maiHoa = rules.find(row => row.id === `VM-LY-${String(n).padStart(3, '0')}`)!;
    expect(maiHoa.when.op).toBe('liuyao_the_ung_relation');
    expect(maiHoa.polarity).toBe('TRUNG');
    expect(maiHoa.classicalStatus).toBe('editorial_synthesis');
    expect(maiHoa.claimVi).toContain('chưa xác lập Thể–Dụng');
  }
  const hiddenMovement = rules.find(row => row.id === 'VM-LY-043')!;
  expect(hiddenMovement.when).toEqual({ op: 'liuyao_state_flag', flag: 'theAmDong' });
  expect(hiddenMovement.claimVi).toContain('hỷ và kỵ');
  expect(hiddenMovement.classicalStatus).toBe('editorial_synthesis');
  for (const id of ['040', '041', '042']) {
    const hidden = rules.find(row => row.id === 'VM-LY-' + id)!;
    expect(hidden.polarity).toBe('TRUNG');
    expect(hidden.classicalStatus).toBe('editorial_synthesis');
    expect(hidden.claimVi).toMatch(/chưa xác định|chưa chọn/iu);
    expect(hidden.actionableAdviceVi).toContain('Dụng Thần');
  }
  for (const id of ['038', '039']) {
    const direction = rules.find(row => row.id === 'VM-LY-' + id)!;
    expect(direction.polarity).toBe('TRUNG');
    expect(direction.classicalStatus).toBe('editorial_synthesis');
    expect(direction.actionableAdviceVi).toContain('có lợi hay bất lợi');
    expect(direction.actionableAdviceVi).not.toMatch(/đầu tư|mở rộng hợp tác|thu hồi/i);
  }
});
