import {describe,expect,it} from 'vitest';
import {createBlankBirthProfile,normalizeBirthProfile,parseProfileFromUrl,mergeBirthProfileUpdate,hasResolvedHour,DEMO_PRESETS} from '../src/lib/urlState';
import {describeBirthHour} from '../src/lib/textDossier';
describe('hour provenance and edits',()=>{
 it('does not claim demo presets were verified by a hospital',()=>{
  expect(DEMO_PRESETS.every(p=>p.profile.hospitalVerifiedHour === false)).toBe(true);
 });
 it('does not upgrade a shared link or an old saved clock into hospital verification',()=>{
  const p=parseProfileFromUrl('#y=1990&m=1&d=2&h=12&min=30&loc=Hue&hosp=1&step=3')!.profile;
  expect(p.hourOrigin).toBe('legacy');expect(p.hospitalVerifiedHour).toBe(false);
  expect(normalizeBirthProfile({...p,hospitalVerifiedHour:true}).hospitalVerifiedHour).toBe(false);
 });
 it.each([{day:3},{birthLocation:'Huế'}])('clears estimated lock on date or location edit',patch=>{
  const p={...createBlankBirthProfile(),hasBirthDate:true,hourCertaintyMode:'UNKNOWN' as const,lockedShichenBranch:2,hourOrigin:'estimated' as const};
  const result=mergeBirthProfileUpdate(p,patch);expect(result.lockedShichenBranch).toBeNull();expect(hasResolvedHour(result)).toBe(false);expect(result.hospitalVerifiedHour).toBe(false);
 });
 it('does not label a user-entered locked branch as an old record',()=>{
  expect(describeBirthHour({...createBlankBirthProfile(),lockedShichenBranch:2,hourOrigin:'entered'}).label).not.toContain('hồ sơ cũ');
 });
});
