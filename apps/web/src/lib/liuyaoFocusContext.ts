import { createContext, useContext } from 'react';
import type { LiuyaoFocusRelative } from '../types/viewModels';

export interface LiuyaoFocusOption {
  readonly value: '' | LiuyaoFocusRelative;
  readonly labelVi: string;
}

export const LIUYAO_FOCUS_OPTIONS: readonly LiuyaoFocusOption[] = [
  { value: '', labelVi: 'Tự động (theo Hào Thế)' },
  { value: 'Thê Tài', labelVi: 'Thê Tài — Tài lộc · giao dịch · hôn nhân nam' },
  { value: 'Quan Quỷ', labelVi: 'Quan Quỷ — Công danh · pháp lý · hôn nhân nữ' },
  { value: 'Phụ Mẫu', labelVi: 'Phụ Mẫu — Học hành · giấy tờ · nhà đất' },
  { value: 'Tử Tôn', labelVi: 'Tử Tôn — Giải ách · sáng tạo · con cái · khách hàng' },
  { value: 'Huynh Đệ', labelVi: 'Huynh Đệ — Đồng sự · cạnh tranh · bạn bè' },
  { value: 'Thế', labelVi: 'Thế — Bản thân người hỏi' },
  { value: 'Ứng', labelVi: 'Ứng — Đối phương · hoàn cảnh bên ngoài' },
] as const;

const VALID_FOCUS_SET: ReadonlySet<string> = new Set([
  'Thê Tài',
  'Quan Quỷ',
  'Phụ Mẫu',
  'Tử Tôn',
  'Huynh Đệ',
  'Thế',
  'Ứng',
]);

export function isValidLiuyaoFocusRelative(value: unknown): value is LiuyaoFocusRelative {
  return typeof value === 'string' && VALID_FOCUS_SET.has(value);
}

export interface LiuyaoFocusContextValue {
  readonly focusRelative: LiuyaoFocusRelative | null;
  readonly onChangeFocusRelative: (next: LiuyaoFocusRelative | null) => void;
}

export const LiuyaoFocusContext = createContext<LiuyaoFocusContextValue | null>(null);

export function useLiuyaoFocusContext(): LiuyaoFocusContextValue | null {
  return useContext(LiuyaoFocusContext);
}
