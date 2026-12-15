import { useState } from 'react';
import type { BirthProfileState } from '../lib/urlState';

type SourceChoice = 'record' | 'family' | null;
export function HourSourceCheck({ profile, onChange, onRead }: {
  profile: BirthProfileState;
  onChange: (patch: Partial<BirthProfileState>) => void;
  onRead: () => void;
}) {
  const [choice, setChoice] = useState<SourceChoice>(null);
  const [hour, setHour] = useState('');
  const [minute, setMinute] = useState('');
  const [lateZi, setLateZi] = useState<'' | 'current-day' | 'next-day'>('');
  const [error, setError] = useState(false);
  const dateOnly = () => {
    onChange({ hasBirthTime: false, hourCertaintyMode: 'UNKNOWN',
      hospitalVerifiedHour: false, lockedShichenBranch: null });
    onRead();
  };
  const useClock = () => {
    if (!/^\d{1,2}$/.test(hour) || !/^\d{1,2}$/.test(minute) || Number(hour) > 23 || Number(minute) > 59 || (Number(hour) === 23 && !lateZi)) {
      setError(true); return;
    }
    onChange({ hour: Number(hour), minute: Number(minute), hasBirthTime: true,
      hourCertaintyMode: 'EXACT_TIME', hourOrigin: 'entered', hospitalVerifiedHour: false, lockedShichenBranch: null,
      ...(Number(hour) === 23 && lateZi ? { lateZiPolicy: lateZi } : {}) });
    onRead();
  };
  return <section data-testid="hour-source-check" className="mx-auto max-w-[760px] space-y-5 px-4 py-6">
    <h1 className="vm-plain-heading">Kiểm tra giờ sinh</h1>
    <p className="vm-plain-prose">Bạn có thể kiểm tra nguồn mình biết. Ứng dụng không xác minh giấy tờ và không tự chọn giờ. Nếu chưa biết giờ, bạn vẫn đọc được phần dựa trên ngày sinh.</p>
    <div className="flex flex-col items-start gap-3">
      <button type="button" className="vm-btn" onClick={() => setChoice('record')}>Giờ ghi trong hồ sơ</button>
      <button type="button" className="vm-btn" onClick={() => setChoice('family')}>Người nhà nhớ khoảng giờ</button>
      <button type="button" className="vm-btn" onClick={dateOnly}>Chưa biết giờ</button>
    </div>
    {choice === 'record' && <div className="space-y-3">
      <p className="vm-plain-prose">Nhập giờ bạn đọc được từ hồ sơ. Nguồn này do bạn cung cấp, chưa được ứng dụng xác minh.</p>
      <div className="flex gap-4"><label>Giờ <input aria-label="Giờ" inputMode="numeric" value={hour} onChange={e=>setHour(e.target.value)} className="w-20 rounded border p-2" /></label>
        <label>Phút <input aria-label="Phút" inputMode="numeric" value={minute} onChange={e=>setMinute(e.target.value)} className="w-20 rounded border p-2" /></label></div>
      {Number(hour) === 23 && hour !== '' && <label className="block">Quy ước giờ Tý muộn
        <select aria-label="Quy ước giờ Tý muộn" value={lateZi} onChange={e=>setLateZi(e.target.value as typeof lateZi)} className="ml-2 rounded border p-2">
          <option value="">Chọn quy ước</option><option value="current-day">Giữ ngày sinh</option><option value="next-day">Tính sang ngày tiếp theo</option>
        </select></label>}
      {error && <p role="alert">Hãy nhập giờ từ 0 đến 23, phút từ 0 đến 59 và chọn quy ước nếu giờ là 23.</p>}
      <p className="vm-plain-prose">Đang dùng cách tính {profile.timeMode === 'true-solar' ? 'giờ Mặt Trời thật' : 'giờ đồng hồ'}. Quy ước Tý muộn nêu trên áp dụng cho giờ đồng hồ; giờ Mặt Trời thật có thể khác khung.</p>
      <button type="button" className="vm-btn vm-btn-primary" onClick={useClock}>Dùng giờ đã nhập</button>
    </div>}
    {choice === 'family' && <div className="space-y-3">
      <p className="vm-plain-prose">Khoảng nhớ có thể trải qua nhiều khung hoặc hai ngày. Hiện chưa có phép so sánh an toàn cho khoảng này, nên ứng dụng không tự chọn một giờ đại diện.</p>
      <button type="button" className="vm-btn vm-btn-primary" onClick={dateOnly}>Đọc theo ngày sinh</button>
    </div>}
    <button type="button" className="vm-plain-link" onClick={onRead}>Quay lại bài đọc</button>
  </section>;
}
