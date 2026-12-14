import { expect, it } from 'vitest';
import { palaceContext } from '../../../shared/palaceContext';
import { pairReadings } from '../../../shared/pairReadings';

const make = (palaceName:string, branchIndex:number, majors:string[], minors:string[]=[]) => ({
  palaceName,branchIndex,majorStars:majors.map(name=>({name})),minorStars:minors.map(name=>({name})),
});

it.each(['Mệnh','Phụ Mẫu','Phúc Đức','Điền Trạch','Quan Lộc','Nô Bộc','Thiên Di','Tật Ách','Tài Bạch','Tử Tức','Phu Thê','Huynh Đệ'])('keeps four independent positions for %s',name=>{
  const self = {...make(name,11,[],['Địa Kiếp','Tả Phụ']),tuanTrung:true};
  const a = {...make('A',3,['Tử Vi'],['Hỏa Tinh']),trietLo:true};
  const b = make('B',7,[],['Kình Dương']);
  const c = make('C',5,['Vũ Khúc'],['Hữu Bật']);
  const ctx = palaceContext(self,[c,make('X',1,['Phá Quân']),b,self,a]);
  expect(ctx.basis).toContain('Tam hợp từ A · Tử Vi · Hỏa Tinh · Triệt');
  expect(ctx.basis).toContain('Tam hợp từ B · vô chính diệu · Kình Dương');
  expect(ctx.basis).toContain('Xung chiếu từ C · Vũ Khúc · Hữu Bật');
  expect(ctx.basis).not.toContain('Phá Quân');
  expect(ctx.basis.match(/Vũ Khúc/g)).toHaveLength(1);
  expect(ctx.explanation).toContain('Địa Kiếp');
  expect(ctx.explanation).toContain('có Tuần');
  expect(ctx.caution).toContain('hỗ trợ và trở ngại');
  expect(palaceContext(self,[a,b,c])).toEqual(ctx);
});

it('applies each pair only at the stated position, independently of order',()=>{
  for(const [p,a,b,branches,,reading] of pairReadings){
    for(let i=0;i<12;i++){
      const here = make(p,i,[b,a]);
      expect(palaceContext(here).overview === reading).toBe(branches.includes(i));
      expect(palaceContext(make(p,i,[b]),[make('Khác',(i+6)%12,[a])]).overview).not.toBe(reading);
    }
  }
});

it('scopes the section 12.5 exception to a direct transformation',()=>{
  const self = make('Tài Bạch',1,['Thái Âm','Thái Dương']);
  const ky = {name:'Thái Âm',sihuaTransform:'Hóa Kỵ'};
  const direct = palaceContext({...self,majorStars:[ky,{name:'Thái Dương'}]});
  expect(direct.explanation).toContain('hỗ trợ từ Hóa Kỵ');
  expect(direct.explanation).not.toContain('cần lưu ý Hóa Kỵ');
  const remote = palaceContext(self,[make('Khác',7,[],['Hóa Kỵ'])]);
  expect(remote.explanation).toContain('cần lưu ý Hóa Kỵ');
  expect(remote.explanation).not.toContain('hỗ trợ từ Hóa Kỵ');
});

it('distinguishes absence, direct obstruction, external obstruction and opposing branch meanings',()=>{
  const self = make('Quan Lộc',1,['Thái Âm','Thái Dương']);
  expect(palaceContext(self,[{...make('Khác',5,[]),trietLo:true}]).overview).not.toContain('vượt');
  expect(palaceContext({...self,tuanTrung:true}).overview).toContain('vượt');
  expect(palaceContext(make('Tài Bạch',2,['Thiên Cơ','Thái Âm'])).overview).toContain('chậm');
  expect(palaceContext(make('Tài Bạch',8,['Thiên Cơ','Thái Âm'])).overview).toContain('tự tạo');
  expect(palaceContext(make('Nô Bộc',1,[])).explanation).toContain('Chưa đủ');
});

it.each([
  ['Phu Thê','Cự Môn',0,'bất đồng'],
  ['Quan Lộc','Phá Quân',6,'chưa chắc ổn định'],
  ['Điền Trạch','Phá Quân',0,'giữ được'],
  ['Tài Bạch','Tham Lang',8,'khó giữ'],
  ['Thiên Di','Cự Môn',10,'tranh cãi'],
  ['Phụ Mẫu','Tham Lang',4,'hỗ trợ'],
  ['Huynh Đệ','Cự Môn',11,'khó thống nhất'],
] as const)('requires a single major for %s with %s', (p,s,i,phrase)=>{
  const self = make(p,i,[s],['Hỏa Tinh']);
  expect(palaceContext(self).overview).toContain(phrase);
  expect(palaceContext(make(p,i,[s,'Tử Vi'])).overview ?? '').not.toContain(phrase);
  expect(palaceContext(make(p,i,[]),[make('Khác',(i+4)%12,[s])]).overview).toBeUndefined();
});

it('does not infer 9.2.12 from two direct helpers and two external stars',()=>{
  const helpers=['Tả Phụ','Hữu Bật'];
  const risks=['Địa Không','Địa Kiếp'];
  const p=make('Giao Hữu',7,[],helpers);
  expect(palaceContext(p,[make('Khác',11,[],risks)]).references).not.toContain('9.2.12');
  expect(palaceContext(make('Nô Bộc',7,[],[...risks,...helpers])).references).toContain('9.2.12');
});

it('only treats direct Linh as support in the bright Tham combination',()=>{
  const self={...make('Mệnh',4,[],['Linh Tinh','Địa Kiếp']),majorStars:[{name:'Tham Lang',brightness:'Miếu'}]};
  const ctx=palaceContext(self,[make('Khác',0,[],['Hỏa Tinh'])]);
  expect(ctx.explanation).toContain('Linh Tinh trong tổ hợp mục 4.2.9');
  expect(ctx.explanation).toContain('cần lưu ý Địa Kiếp');
  expect(ctx.explanation).toContain('cần lưu ý Hỏa Tinh');
  expect(palaceContext({...self,majorStars:[{name:'Tham Lang',brightness:'Hãm'}]}).references).not.toContain('4.2.9');
});

it('distinguishes two bright trines from an opposition for an empty Mệnh',()=>{
  const empty={...make('Mệnh',1,[]),trietLo:true};
  const at=(branchIndex:number,name:string,brightness='Miếu')=>({
    ...make('Khác',branchIndex,[]), majorStars:[{name,brightness}],
  });
  const sun=at(5,'Thái Dương');
  expect(palaceContext(empty,[sun,at(9,'Thái Âm')]).overview).toContain('nắm ý nhanh');
  expect(palaceContext(empty,[sun,at(7,'Thái Âm')]).overview).toBeUndefined();
  expect(palaceContext(empty,[sun,at(9,'Thái Âm','Hãm')]).overview).toBeUndefined();
});

it('requires both external modifiers for Cự Nhật Lộc and preserves opposing interpretations',()=>{
  const self=make('Mệnh',8,['Cự Môn','Thái Dương'],['Lộc Tồn']);
  const a=make('Khác',0,[],['Phượng Các']);
  const b=make('Khác',4,[],['Hóa Quyền']);
  expect(palaceContext(self,[a]).overview).toContain('chưa chắc');
  expect(palaceContext(self,[b,a]).overview).toContain('cải thiện');
  expect(palaceContext(make('Mệnh',8,[]),[{...self,branchIndex:2}]).overview).toContain('theo kịp');
  const blocked={...make('Mệnh',5,['Thất Sát','Tử Vi'],['Hóa Quyền']),tuanTrung:true};
  expect(palaceContext(blocked).references).toMatch(/Chức danh.*uy tín/);
});
