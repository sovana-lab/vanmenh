import { it, expect } from 'vitest';
import { groupedEvidence } from '../src/components/expert/ReadingEvidence';
import { createMockBundle } from './fixtures/mockBundle';
import type { WebProvenanceChip } from '../src/types/viewModels';

it('keeps both polarities, orders active school and drops missing or misclassified evidence', () => {
  const bundle = createMockBundle();
  const chip = (nodeId: string, silo: string, polarity: 'CAT'|'HUNG', domain='quan'): WebProvenanceChip =>
    ({nodeId, silo, domain, polarity, stratum:1, badgeText:'', claimVi:'', classicalSource:'', premisesSummaryVi:''});
  bundle.activeSheet.silo = 'nam-phai';
  bundle.allProvenanceChips = [chip('a','toan-thu','CAT'), chip('b','nam-phai','CAT'),
    chip('c','nam-phai','HUNG'), chip('d','nam-phai','HUNG','tai')];
  bundle.conflicts = [{conflictId:'1',domain:'quan',kind:'CROSS_SILO',resolutionHintVi:'',
    positiveNodeIds:['a','b','b','c'],negativeNodeIds:['c','d','absent']}];
  const group = groupedEvidence(bundle)[0]!;
  expect(group.positive.map(c=>c.nodeId)).toEqual(['b','a']);
  expect(group.negative.map(c=>c.nodeId)).toEqual(['c']);
  expect(group.message).toContain('Ngay trong');
  bundle.allProvenanceChips[2]!.classicalStatus = 'disputed';
  expect(groupedEvidence(bundle)[0]!.negative).toEqual([]);
  bundle.allProvenanceChips[2]!.classicalStatus = 'verified';
  bundle.conflicts[0]!.negativeNodeIds = ['d'];
  expect(groupedEvidence(bundle)[0]!.message).toContain('Chưa đủ');
});
