import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlainReadingView } from '../src/components/plain-reading';
import { createBlankBirthProfile } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

afterEach(cleanup);
const props = () => ({profile:{...createBlankBirthProfile(),hasBirthDate:true,hasBirthTime:true}, bundle:createMockBundle(), isInvariantBundle:false, feedbackChartContext:null, onOpenBoard:vi.fn(),onOpenBaziLiuyao:vi.fn(),onOpenRectification:vi.fn()});
describe('continuous reading', () => {
 it('includes the existing self and year context alongside the four subjects without a deep-reading choice', () => {
  render(<PlainReadingView {...props()} />);
  expect(screen.getByRole('heading',{name:'Bản thân'})).toBeTruthy();
  expect(screen.getByRole('heading',{name:'Theo năm'})).toBeTruthy();
  expect(screen.getAllByTestId(/^plain-life-card-/)).toHaveLength(4);
  expect(screen.queryByText(/6 chương chuyên sâu|đọc 6 chương/i)).toBeNull();
 });
 it('keeps date-only reading when the hour is missing', () => {
  const p=props();p.bundle.effectiveShichenBranch=null;
  render(<PlainReadingView {...p} />);
  expect(screen.getByTestId('plain-three-pillars')).toBeTruthy();
  expect(screen.queryByRole('heading',{name:'Theo năm'})).toBeNull();
 });
 it('keeps the sixth year heading with an explicit abstention when its chart mapping is absent', () => {
  const p=props();delete p.bundle.activeSheet.luuNienSummary;
  render(<PlainReadingView {...p} />);
  expect(screen.getAllByRole('heading',{level:2}).map(h=>h.textContent)).toEqual([
   'Bản thân','Nghề','Tài–Điền','Tình cảm','Sức khỏe/Tật Ách','Theo năm',
  ]);
  const annual=screen.getByTestId('continuous-chapter-theo-nam');
  expect(annual.textContent).toMatch(/Chưa có quy tắc nguồn hoặc dữ liệu lưu niên/i);
  expect(screen.getByTestId('chapter-abstention-theo-nam')).toBeTruthy();
  expect(screen.queryByTestId('annual-scope-reading')).toBeNull();
 });
});
