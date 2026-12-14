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
