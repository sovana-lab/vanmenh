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
  expect(screen.queryByText(/xếp hạng|khả năng cao nhất/i)).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:/Đọc theo ngày sinh/i}));
  expect(update).toHaveBeenCalledWith(expect.objectContaining({hasBirthTime:false,hourCertaintyMode:'UNKNOWN',lockedShichenBranch:null,hospitalVerifiedHour:false}));
  expect(read).toHaveBeenCalledOnce();
 });
 it('lists overlapping civil canh for a remembered same-day range without callbacks',()=>{
  const update=vi.fn();const read=vi.fn();render(<HourSourceCheck profile={createBlankBirthProfile()} onChange={update} onRead={read}/>);
  fireEvent.click(screen.getByRole('button',{name:/Người nhà nhớ khoảng/i}));
  fireEvent.change(screen.getByLabelText('Từ giờ'),{target:{value:'06:30'}});
  fireEvent.change(screen.getByLabelText('Đến giờ'),{target:{value:'08:10'}});
  const result=screen.getByTestId('family-range-result');
  expect(result.textContent).toMatch(/Mão 06:30–06:59/);
  expect(result.textContent).toMatch(/Thìn 07:00–08:10/);
  expect(result.textContent).not.toMatch(/Dần|Tỵ/);
  expect(update).not.toHaveBeenCalled();expect(read).not.toHaveBeenCalled();
 });
 it('assigns exact 07:00 to Thìn and handles inclusive boundaries',()=>{
  render(<HourSourceCheck profile={createBlankBirthProfile()} onChange={vi.fn()} onRead={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button',{name:/Người nhà nhớ khoảng/i}));
  fireEvent.change(screen.getByLabelText('Từ giờ'),{target:{value:'07:00'}});
  fireEvent.change(screen.getByLabelText('Đến giờ'),{target:{value:'07:00'}});
  expect(screen.getByTestId('family-range-result').textContent).toBe('Thìn 07:00–07:00');
  fireEvent.change(screen.getByLabelText('Từ giờ'),{target:{value:'06:59'}});
  fireEvent.change(screen.getByLabelText('Đến giờ'),{target:{value:'07:00'}});
  const both=screen.getByTestId('family-range-result').textContent;
  expect(both).toMatch(/Mão 06:59–06:59/);expect(both).toMatch(/Thìn 07:00–07:00/);
  fireEvent.change(screen.getByLabelText('Từ giờ'),{target:{value:'00:00'}});
  fireEvent.change(screen.getByLabelText('Đến giờ'),{target:{value:'00:00'}});
  expect(screen.getByTestId('family-range-result').textContent).toBe('Tý 00:00–00:00');
 });
 it('drops invalid and reversed daytime ranges, wraps valid overnight ranges, and clears stale results',()=>{
  render(<HourSourceCheck profile={createBlankBirthProfile()} onChange={vi.fn()} onRead={vi.fn()}/>);
  fireEvent.click(screen.getByRole('button',{name:/Người nhà nhớ khoảng/i}));
  fireEvent.change(screen.getByLabelText('Từ giờ'),{target:{value:'06:30'}});
  fireEvent.change(screen.getByLabelText('Đến giờ'),{target:{value:'08:10'}});
  expect(screen.getByTestId('family-range-result')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Từ giờ'),{target:{value:'08:10'}});
  fireEvent.change(screen.getByLabelText('Đến giờ'),{target:{value:'06:30'}});
  expect(screen.queryByTestId('family-range-result')).toBeNull();
  fireEvent.change(screen.getByLabelText('Từ giờ'),{target:{value:'23:00'}});
  fireEvent.change(screen.getByLabelText('Đến giờ'),{target:{value:'01:00'}});
  expect(screen.getByTestId('family-range-result').textContent).toMatch(/Tý 23:00–23:59.*Tý 00:00–00:59.*Sửu 01:00–01:00/);
  fireEvent.change(screen.getByLabelText('Từ giờ'),{target:{value:''}});
  fireEvent.change(screen.getByLabelText('Đến giờ'),{target:{value:''}});
  expect(screen.queryByTestId('family-range-result')).toBeNull();
 });
 it('marks late Tý with a caveat and labels true-solar as civil guide only',()=>{
  const update=vi.fn();const read=vi.fn();render(<HourSourceCheck profile={{...createBlankBirthProfile(),timeMode:'true-solar'}} onChange={update} onRead={read}/>);
  fireEvent.click(screen.getByRole('button',{name:/Người nhà nhớ khoảng/i}));
  expect(screen.getAllByText(/chỉ là hướng dẫn.*giờ đồng hồ/i)).toHaveLength(1);
  fireEvent.change(screen.getByLabelText('Từ giờ'),{target:{value:'22:30'}});
  fireEvent.change(screen.getByLabelText('Đến giờ'),{target:{value:'23:30'}});
  const result=screen.getByTestId('family-range-result').textContent;
  expect(result).toMatch(/Hợi 22:30–22:59/);
  expect(result).toMatch(/Tý 23:00–23:30/);
  expect(result).toMatch(/Tý muộn/);
  expect(result).not.toMatch(/chỉ là hướng dẫn.*giờ đồng hồ|civil guide/i);
  expect(screen.getAllByText(/chỉ là hướng dẫn.*giờ đồng hồ/i)).toHaveLength(1);
  expect(update).not.toHaveBeenCalled();expect(read).not.toHaveBeenCalled();
 });
 it('goes straight to the date reading when the hour is unknown',()=>{
  const update=vi.fn();const read=vi.fn();render(<HourSourceCheck profile={createBlankBirthProfile()} onChange={update} onRead={read}/>);
  fireEvent.click(screen.getByRole('button',{name:/Chưa biết giờ/i}));
  expect(update).toHaveBeenCalledWith(expect.objectContaining({hasBirthTime:false,hourCertaintyMode:'UNKNOWN',lockedShichenBranch:null,hospitalVerifiedHour:false}));
  expect(read).toHaveBeenCalledOnce();
 });
});
