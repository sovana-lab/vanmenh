import { auxiliaryRules } from '../../../shared/auxiliaryRules';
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

it.each([
  ['Phụ Mẫu','Thiên Cơ','Thái Âm','5.2.6'],
  ['Phúc Đức','Thiên Cơ','Thái Âm','6.1.8'],
  ['Điền Trạch','Thiên Cơ','Thái Âm','7.8'],
  ['Thiên Di','Thiên Cơ','Thái Âm','10.6'],
  ['Tài Bạch','Thiên Cơ','Thái Âm','12.6'],
  ['Phu Thê','Thiên Cơ','Thái Âm','14.6'],
  ['Huynh Đệ','Thái Dương','Cự Môn','15.2.5'],
  ['Phu Thê','Thái Dương','Cự Môn','14.5'],
  ['Tài Bạch','Thái Dương','Cự Môn','12.10'],
  ['Quan Lộc','Thái Dương','Cự Môn','8.5'],
  ['Điền Trạch','Thái Dương','Cự Môn','7.5'],
  ['Phụ Mẫu','Thái Dương','Cự Môn','5.2.10'],
] as const)('distinguishes Dần and Thân in %s for %s and %s',(p,a,b,section)=>{
  const left=palaceContext(make(p,2,[a,b]));
  const right=palaceContext(make(p,8,[b,a]));
  expect(left.references).toContain('mục '+section);
  expect(right.references).toContain('mục '+section);
  expect(left.overview).not.toBe(right.overview);
  expect(palaceContext(make(p,2,[a]),[make('Khác',8,[b])]).references).not.toContain('mục '+section+')');
});

it('does not silently transfer the disputed Thìn line to Thân',()=>{
  const career=(i:number)=>palaceContext(make('Quan Lộc',i,['Thiên Cơ','Thái Âm']));
  expect(career(2).references).toContain('8.6');
  expect(career(8).references).not.toContain('8.6');
  expect(career(4).references).not.toContain('8.6');
});

it('compares Mệnh with Nô Bộc and borrows only the actual opposite for an empty palace',()=>{
  const bright=(name:string,i:number,names:string[])=>({...make(name,i,[]),
    majorStars:names.map(name=>({name,brightness:'Miếu'}))});
  const f=bright('Nô Bộc',5,['Thiên Cơ','Thiên Lương']);
  const m=bright('Mệnh',0,['Liêm Trinh','Thất Sát']);
  expect(palaceContext(f,[m]).overview).toContain('bất đồng');
  expect(palaceContext(make('Giao Hữu',5,[]),[m,{...f,branchIndex:11}]).overview).toContain('bất đồng');
  expect(palaceContext({...f,trietLo:true},[m]).references).toContain('9.2.11');
  expect(palaceContext(bright('Nô Bộc',5,['Tử Vi','Thất Sát']),[m]).overview).toContain('Chưa thể');
});

it('requires both supporting stars and keeps the obstructed solar pair local',()=>{
  const m=make('Mệnh',2,['Tử Vi','Thiên Phủ']);
  const a=make('Khác',6,[],['Tả Phụ']);
  const b=make('Khác',10,[],['Hữu Bật']);
  expect(palaceContext(m,[a]).references).not.toContain('4.2.1');
  expect(palaceContext(m,[a,b]).references).toContain('4.2.1');
  for(const key of ['trietLo','tuanTrung'] as const){
    const p=make('Quan Lộc',7,['Thái Âm','Thái Dương']);
    expect(palaceContext({...p,[key]:true}).helpfulBlock).toBe(true);
    expect(palaceContext(p,[{...b,branchIndex:1,[key]:true}]).helpfulBlock).toBe(false);
    expect(palaceContext({...p,palaceName:'Tật Ách',[key]:true}).helpfulBlock).toBe(false);
  }
});

it('prefers the specific Tang Môn combination over the general Tả Hữu reading',()=>{
  const p=make('Huynh Đệ',2,['Tử Vi','Thiên Phủ'],['Tả Phụ','Hữu Bật']);
  expect(palaceContext(p).references).toContain('15.2.35');
  const changed=palaceContext({...p,minorStars:[...p.minorStars,{name:'Tang Môn'}]});
  expect(changed.references).toContain('15.2.36');
  expect(changed.references).not.toContain('15.2.35');
  expect(changed.tension).toBe(true);
});

it('subordinates the ordinary property reading when both flags are present',()=>{
  const p=make('Điền Trạch',2,['Tử Vi','Thiên Phủ']);
  const both=palaceContext({...p,trietLo:true,tuanTrung:true});
  expect(both.references).toContain('7.33');
  expect(both.references).not.toContain('7.7');
  expect(both.adverseBlock).toBe(true);
  expect(palaceContext({...p,trietLo:true}).references).toContain('7.32');
});

it('distinguishes direct Kỵ in Thiên Di and aligns Sửu/Mùi Tuần/Triệt helpful exception (II.10.5)',()=>{
  const p=make('Thiên Di',1,['Thái Dương','Thái Âm'],['Hóa Kỵ']);
  expect(palaceContext(p).directExceptions).toContain('Hóa Kỵ');
  expect(palaceContext({...p,trietLo:true}).helpfulBlock).toBe(true);
  expect(palaceContext({...p,tuanTrung:true}).helpfulBlock).toBe(true);
});

it('enforces exact local vs tam_phuong scope for every additional auxiliary reading',()=>{
  for(const rule of auxiliaryRules){
    const i=rule.branches?.[0] ?? 1;
    const reading=(stars:string[])=>palaceContext(make(rule.palace,i,[],stars));
    if(rule.section==='8.40'){
      // Grounded II.8.40 requires at least one side directly in Quan Lộc:
      // (local Riêu+Y && trine Hình) || (local Hình && a single trine palace with Riêu+Y).
      for(const offset of [4,8]){
        expect(palaceContext(make(rule.palace,i,[],['Thiên Riêu','Thiên Y']),[make('Khác',(i+offset)%12,[],['Thiên Hình'])]).references).toContain(rule.text);
        expect(palaceContext(make(rule.palace,i,[],['Thiên Hình']),[make('Khác',(i+offset)%12,[],['Thiên Riêu','Thiên Y'])]).references).toContain(rule.text);
      }
      // Remote-only placements (neither side directly in Quan Lộc) must NOT match
      expect(palaceContext(make(rule.palace,i,[],[]),[make('Mệnh',(i+4)%12,[],['Thiên Riêu','Thiên Y']),make('Tài Bạch',(i+8)%12,[],['Thiên Hình'])]).references).not.toContain(rule.text);
      expect(palaceContext(make(rule.palace,i,[],[]),[make('Khác',(i+4)%12,[],['Thiên Hình','Thiên Riêu','Thiên Y'])]).references).not.toContain(rule.text);
      // Split Riêu / Y across palaces must NOT match
      expect(palaceContext(make(rule.palace,i,[],['Thiên Riêu']),[make('Khác',(i+4)%12,[],['Thiên Hình','Thiên Y'])]).references).not.toContain(rule.text);
      // Opposite palace (+6) and non-trine offsets must NOT match
      for(const nonTh of [1,2,3,5,6,7,9,10,11]){
        expect(palaceContext(make(rule.palace,i,[],['Thiên Hình']),[make('Khác',(i+nonTh)%12,[],['Thiên Riêu','Thiên Y'])]).references).not.toContain(rule.text);
        expect(palaceContext(make(rule.palace,i,[],['Thiên Riêu','Thiên Y']),[make('Khác',(i+nonTh)%12,[],['Thiên Hình'])]).references).not.toContain(rule.text);
      }
      continue;
    }
    expect(reading([...rule.stars].reverse()).references).toContain(rule.text);
    if(rule.scope==='tam_phuong'){
      for(let mask=0;mask<(1<<rule.stars.length)-1;mask++){
        const local=rule.stars.filter((_,bit)=>mask&(1<<bit));
        const remote=rule.stars.filter(star=>!local.includes(star));
        for(const offset of [4,6,8]){
          const other=make('Khác',(i+offset)%12,[],remote);
          expect(palaceContext(make(rule.palace,i,[],local),[other]).references).toContain(rule.text);
        }
        // Missing any star fails to match
        if(remote.length>0){
          const partial=remote.slice(1);
          expect(palaceContext(make(rule.palace,i,[],local),[make('Khác',(i+4)%12,[],partial)]).references).not.toContain(rule.text);
        }
        // Placing remaining stars on non-tam-phương offsets fails to match
        for(const nonTp of [1,2,3,5,7,9,10,11]){
          const unrelated=make('Khác',(i+nonTp)%12,[],remote);
          expect(palaceContext(make(rule.palace,i,[],local),[unrelated]).references).not.toContain(rule.text);
        }
      }
    }else if(rule.scope==='tam_hop'){
      for(let mask=0;mask<(1<<rule.stars.length)-1;mask++){
        const local=rule.stars.filter((_,bit)=>mask&(1<<bit));
        const remote=rule.stars.filter(star=>!local.includes(star));
        for(const offset of [4,8]){
          const other=make('Khác',(i+offset)%12,[],remote);
          expect(palaceContext(make(rule.palace,i,[],local),[other]).references).toContain(rule.text);
        }
        // Opposite palace (offset 6) and all non-trine offsets must NOT match tam_hop rules
        for(const nonTh of [1,2,3,5,6,7,9,10,11]){
          const unrelated=make('Khác',(i+nonTh)%12,[],remote);
          expect(palaceContext(make(rule.palace,i,[],local),[unrelated]).references).not.toContain(rule.text);
        }
      }
    }else{
      for(let mask=0;mask<(1<<rule.stars.length)-1;mask++){
        const local=rule.stars.filter((_,bit)=>mask&(1<<bit));
        const remote=rule.stars.filter(star=>!local.includes(star));
        for(const offset of [4,6,8]){
          const other=make('Khác',(i+offset)%12,[],remote);
          expect(palaceContext(make(rule.palace,i,[],local),[other]).references).not.toContain(rule.text);
        }
      }
    }
    for(let branch=0;branch<12;branch++){
      if(rule.branches && !rule.branches.includes(branch))
        expect(palaceContext(make(rule.palace,branch,[],rule.stars)).references).not.toContain(rule.text);
    }
  }
});

it('keeps the Thiên Di caution in the overview when Nhật Nguyệt and Kỵ also apply',()=>{
  const p=make('Thiên Di',1,['Thái Dương','Thái Âm'],
    ['Hóa Kỵ','Tả Phụ','Hữu Bật','Địa Không','Địa Kiếp']);
  const reading=palaceContext(p);
  expect(reading.overview).toContain('được ghi nhận');
  expect(reading.overview).toContain('kiểm tra thông tin và cam kết');
  expect(reading.references).toContain('10.5');
  expect(reading.references).toContain('10.28');
});

it('keeps 14.39 while blocking removed 14.43 and still composes first + valid warning in overview',()=>{
  // 14.43 is mathematically impossible Đà/Đào đồng cung and safety-blocked (bi_chan=yes)
  const p=make('Phu Thê',2,['Thiên Tướng'],['Hóa Kỵ','Đà La','Hồng Loan','Đào Hoa']);
  const reading=palaceContext(p);
  expect(reading.references).toContain('14.39');
  expect(reading.references).not.toContain('14.43');
  // Valid reachable warning rule (12.50 Thái Tuế + Đà La + Hóa Kỵ) composes after primary overview
  const money=make('Tài Bạch',0,['Cự Môn'],['Thái Tuế','Đà La','Hóa Kỵ']);
  const moneyReading=palaceContext(money);
  expect(moneyReading.tension).toBe(true);
  expect(moneyReading.references).toContain('12.50');
  expect(moneyReading.overview).toContain('tự tìm ra nguồn thu');
  expect(moneyReading.overview).toContain('cách chia tiền');
});

it('requires the full career combination and an eligible branch for Tân Biên 8.27',()=>{
  const quan=make('Quan Lộc',2,['Thiên Cơ','Thái Âm'],['Tả Phụ','Văn Xương']);
  const trine=make('Mệnh',6,['Thiên Đồng','Thiên Lương'],['Hữu Bật','Văn Khúc']);
  expect(palaceContext(quan,[trine]).references).toContain('8.27');
  expect(palaceContext(quan,[{...trine,minorStars:[{name:'Hữu Bật'}]}]).references).not.toContain('8.27');
  expect(palaceContext(quan,[{...trine,branchIndex:7}]).references).not.toContain('8.27');
  expect(palaceContext({...quan,branchIndex:3},[{...trine,branchIndex:7}]).references).not.toContain('8.27');
});

it('requires every companion for the separate Quan Lộc medical reading',()=>{
  const quan=make('Quan Lộc',2,['Thiên Cơ','Thái Âm'],['Tả Phụ','Hóa Khoa','Ân Quang']);
  const companions=['Hữu Bật','Thiên Quý','Thiên Quan','Thiên Phúc'];
  const other=make('Mệnh',6,['Thiên Đồng','Thiên Lương'],companions);
  const complete=palaceContext(quan,[other]);
  expect(complete.references).toContain('8.28');
  expect(complete.references).not.toContain('8.27');
  for(const star of companions){
    expect(palaceContext(quan,[{...other,minorStars:other.minorStars.filter(s=>s.name!==star)}]).references)
      .not.toContain('8.28');
  }
});

it('requires every performing-arts factor for Quan Lộc 8.36',()=>{
  const local=make('Quan Lộc',4,['Thiên Cơ'],['Hồng Loan','Đào Hoa']);
  const linked=make('Mệnh',8,['Vũ Khúc'],['Thiên Riêu','Tấu Thư']);
  expect(palaceContext(local,[linked]).references).toContain('8.36');
  expect(palaceContext(local,[{...linked,minorStars:[{name:'Tấu Thư'}]}]).references).not.toContain('8.36');
  expect(palaceContext(local,[{...linked,branchIndex:9}]).references).not.toContain('8.36');
  expect(palaceContext({...local,palaceName:'Mệnh'},[linked]).references).not.toContain('8.36');
});
