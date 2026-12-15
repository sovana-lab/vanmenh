import { focusPalaceNotes } from '../../lib/hanVietGlossary';
import type { WebFullBundle } from '../../types/viewModels';

/** Surface the individually reviewed, palace-specific conditions. */
export function careerRelationshipSourceReadings(bundle: WebFullBundle) {
  const selected = [
    { term: 'Thiên Lương', section: '8.12', palace: 'Quan Lộc' },
    { term: 'Thiên Đồng', section: '14.3', palace: 'Phu Thê' },
    { term: 'Thái Tuế', section: '14.25', palace: 'Phu Thê' },
    { term: 'Thiên Mã', section: '8.22', palace: 'Quan Lộc' },
    { term: 'Thiên Mã', section: '14.24', palace: 'Phu Thê' },
  ] as const;
  return selected.flatMap(({term, section, palace}) => focusPalaceNotes(bundle, term)
    .filter(note => note.palace === palace && note.source.includes(`mục ${section}.`))
    .map(note => ({ ...note, term, section })));
}
