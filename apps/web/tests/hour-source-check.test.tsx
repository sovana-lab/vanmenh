import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HourSourceCheck } from '../src/components/HourSourceCheck';
import { createBlankBirthProfile } from '../src/lib/urlState';

afterEach(cleanup);
describe('hour source check',()=>{
 it('does not choose, lock or verify an hour on entry',()=>{
  const update=vi.fn();render(<HourSourceCheck profile={createBlankBirthProfile()} onChange={update} onRead={vi.fn()}/>);
  expect(screen.getByText(/Kiểm tra giờ sinh/)).toBeTruthy();expect(screen.queryByText(/mốc cuộc đời|bỏ qua câu hỏi|%/i)).toBeNull();expect(update).not.toHaveBeenCalled();
 });
 it('requires explicit complete clock and does not mark hospital verified',()=>{
  const update=vi.fn();const read=vi.fn();render(<HourSourceCheck profile={createBlankBirthProfile()} onChange={update} onRead={read}/>);
  fireEvent.click(screen.getByRole('button',{name:/Giờ ghi trong hồ sơ/i}));
  fireEvent.change(screen.getByLabelText('Giờ'),{target:{value:'23'}});
  fireEvent.click(screen.getByRole('button',{name:/Dùng giờ đã nhập/i}));expect(update).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Phút'),{target:{value:'30'}});
  fireEvent.click(screen.getByRole('button',{name:/Dùng giờ đã nhập/i}));
  expect(update).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Quy ước giờ Tý muộn'), {target:{value:'current-day'}});
  fireEvent.click(screen.getByRole('button',{name:/Dùng giờ đã nhập/i}));
  expect(update).toHaveBeenCalledWith(expect.objectContaining({hour:23,minute:30,hasBirthTime:true,hourCertaintyMode:'EXACT_TIME',hourOrigin:'entered',hospitalVerifiedHour:false,lockedShichenBranch:null}));expect(read).toHaveBeenCalledOnce();
 });
 it('keeps an uncertain range on date-only without inventing a single hour',()=>{
  const update=vi.fn();const read=vi.fn();render(<HourSourceCheck profile={{...createBlankBirthProfile(),lockedShichenBranch:0,hourOrigin:'estimated'}} onChange={update} onRead={read}/>);
  fireEvent.click(screen.getByRole('button',{name:/Người nhà nhớ khoảng/i}));
  expect(update).not.toHaveBeenCalled();expect(screen.getByText(/không tự chọn một giờ/i)).toBeTruthy();
  expect(screen.queryByLabelText(/Từ giờ|Đến giờ/)).toBeNull();
  expect(screen.queryByText(/xếp hạng|khả năng cao nhất/i)).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:/Đọc theo ngày sinh/i}));
  expect(update).toHaveBeenCalledWith(expect.objectContaining({hasBirthTime:false,hourCertaintyMode:'UNKNOWN',lockedShichenBranch:null,hospitalVerifiedHour:false}));
  expect(read).toHaveBeenCalledOnce();
 });
 it('goes straight to the date reading when the hour is unknown',()=>{
  const update=vi.fn();const read=vi.fn();render(<HourSourceCheck profile={createBlankBirthProfile()} onChange={update} onRead={read}/>);
  fireEvent.click(screen.getByRole('button',{name:/Chưa biết giờ/i}));
  expect(update).toHaveBeenCalledWith(expect.objectContaining({hasBirthTime:false,hourCertaintyMode:'UNKNOWN',lockedShichenBranch:null,hospitalVerifiedHour:false}));
  expect(read).toHaveBeenCalledOnce();
 });
});
