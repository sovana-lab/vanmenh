import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,expect,it,vi} from 'vitest';
import * as api from '../src/lib/apiClient';
import {HopBanModal} from '../src/components/HopBanModal';
import {DEMO_PRESETS} from '../src/lib/urlState';
afterEach(()=>{cleanup();vi.restoreAllMocks()});
it.each(['estimated','legacy'] as const)('does not treat %s as a confirmed time after changing unrelated date',origin=>{
 const request=vi.spyOn(api,'fetchHopBan').mockImplementation(()=>new Promise(()=>{}));
 const a={...DEMO_PRESETS[0]!.profile,hasBirthDate:true,hasBirthTime:true,hourOrigin:origin,lockedShichenBranch:2,hospitalVerifiedHour:false};
 const b={...DEMO_PRESETS[1]!.profile,hasBirthDate:true,hasBirthTime:true,hourOrigin:'entered' as const,hospitalVerifiedHour:false};
 render(<HopBanModal isOpen currentProfile={a} initialPartnerProfile={b} onClose={vi.fn()}/>);
 fireEvent.change(document.getElementById('hopban-a-day')!,{target:{value:'12'}});
 expect(screen.getAllByText(/chưa được xác nhận/i).length).toBeGreaterThan(0);
 fireEvent.click(screen.getByRole('button',{name:/Đối chiếu Hợp bàn 2 lá số/i}));
 expect(request).not.toHaveBeenCalled();
});
it('does not treat an estimated stored clock as confirmed even with an old verification flag',()=>{
 const request=vi.spyOn(api,'fetchHopBan').mockImplementation(()=>new Promise(()=>{}));
 const a={...DEMO_PRESETS[0]!.profile,hasBirthDate:true,hasBirthTime:true,hourOrigin:'estimated' as const,lockedShichenBranch:null,hospitalVerifiedHour:true};
 const b={...DEMO_PRESETS[1]!.profile,hasBirthDate:true,hasBirthTime:true,hourOrigin:'entered' as const};
 render(<HopBanModal isOpen currentProfile={a} initialPartnerProfile={b} onClose={vi.fn()}/>);
 expect((document.getElementById('hopban-a-hour') as HTMLInputElement).value).toBe('');
 fireEvent.click(screen.getByRole('button',{name:/Đối chiếu Hợp bàn 2 lá số/i}));expect(request).not.toHaveBeenCalled();
});
