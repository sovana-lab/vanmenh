import { describe, expect, it } from 'vitest';
import { focusPalaceNotes } from '../src/lib/hanVietGlossary';
import { createMockBundle } from './fixtures/mockBundle';
import type { WebStarViewModel } from '../src/types/viewModels';

const star = (name: string, major = false): WebStarViewModel => ({ name, isMajor: major, elementVi: 'Kim', brightness: null, sihuaTransform: null });
function setup(kind: 'dong' | 'sat' | 'quang') {
  const bundle = createMockBundle();
  for (const p of bundle.activeSheet.palacesByBranch) { p.palaceName = 'Khác'; p.majorStars = []; p.minorStars = []; p.borrowedMajorStars = []; }
  const palace = bundle.activeSheet.palacesByBranch[1]!;
  Object.assign(palace, { palaceName: kind === 'dong' ? 'Quan Lộc' : 'Phu Thê', branchVi: kind === 'dong' ? 'Tỵ' : 'Dần', voChinhDieu: false, tuanTrung: false, trietLo: false,
    majorStars: kind === 'quang' ? [] : [star(kind === 'dong' ? 'Thiên Đồng' : 'Thất Sát', true)],
    minorStars: kind === 'quang' ? [star('Ân Quang'), star('Thiên Quý')] : [] });
  return { bundle, palace, term: kind === 'dong' ? 'Thiên Đồng' : kind === 'sat' ? 'Thất Sát' : 'Ân Quang' };
}
const cases = [['dong','8.3'],['sat','14.13'],['quang','14.28']] as const;
describe('chapter source clauses: resident and variant conditions', () => {
  it.each(cases)('%s emits its own locator %s', (kind, section) => {
    const { bundle, term } = setup(kind); expect(focusPalaceNotes(bundle,term)[0]?.source).toContain(section);
  });
  it.each(cases)('%s omits unknown hour', kind => {
    const { bundle, term } = setup(kind); bundle.effectiveShichenBranch = null; expect(focusPalaceNotes(bundle,term)).toEqual([]);
  });
  it.each(['dong','sat'] as const)('%s omits a borrowed star or another major', kind => {
    const { bundle, palace, term } = setup(kind); palace.borrowedMajorStars = palace.majorStars; palace.majorStars = [];
    expect(focusPalaceNotes(bundle,term)).toEqual([]); palace.majorStars = [star(term,true),star('Tử Vi',true)];
    expect(focusPalaceNotes(bundle,term)).toEqual([]);
  });
  it('does not apply the Dần/Thân relationship clause at Tý, Thìn or Sửu', () => {
    const {bundle,palace,term} = setup('sat'); for (const branch of ['Tý','Thìn','Sửu']) { palace.branchVi=branch; expect(focusPalaceNotes(bundle,term)).toEqual([]); }
  });
  it('does not apply the Tỵ/Hợi work clause at Mão', () => {
    const {bundle,palace,term} = setup('dong'); palace.branchVi='Mão'; expect(focusPalaceNotes(bundle,term)).toEqual([]);
  });
  it('requires both Quang and Quý as residents', () => {
    const {bundle,palace,term} = setup('quang'); palace.minorStars.pop(); palace.borrowedMajorStars=[star('Thiên Quý',true)];
    expect(focusPalaceNotes(bundle,term)).toEqual([]);
  });
  it.each(cases)('%s omits Tuần', kind => {
    const {bundle,palace,term}=setup(kind); palace.tuanTrung=true; expect(focusPalaceNotes(bundle,term)).toEqual([]);
  });
});
