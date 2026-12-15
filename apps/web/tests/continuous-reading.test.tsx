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
 it('omits the year context when its chart mapping is absent', () => {
  const p=props();delete p.bundle.activeSheet.luuNienSummary;
  render(<PlainReadingView {...p} />);
  expect(screen.queryByRole('heading',{name:'Theo năm'})).toBeNull();
 });
});
