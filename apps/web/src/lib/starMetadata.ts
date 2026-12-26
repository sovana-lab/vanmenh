import { ARCHIVAL_COLORS } from '../styles/tokens';
import type { FiveElementVi, WebPalaceViewModel, WebStarViewModel } from '../types/viewModels';

export const STEM_ELEMENTS: readonly FiveElementVi[] = [
  'Mộc',  // 0 Giáp
  'Mộc',  // 1 Ất
  'Hỏa',  // 2 Bính
  'Hỏa',  // 3 Đinh
  'Thổ',  // 4 Mậu
  'Thổ',  // 5 Kỷ
  'Kim',  // 6 Canh
  'Kim',  // 7 Tân
  'Thủy', // 8 Nhâm
  'Thủy', // 9 Quý
] as const;

export const BRANCH_ELEMENTS: readonly FiveElementVi[] = [
  'Thủy', // 0 Tý
  'Thổ',  // 1 Sửu
  'Mộc',  // 2 Dần
  'Mộc',  // 3 Mão
  'Thổ',  // 4 Thìn
  'Hỏa',  // 5 Tỵ
  'Hỏa',  // 6 Ngọ
  'Thổ',  // 7 Mùi
  'Kim',  // 8 Thân
  'Kim',  // 9 Dậu
  'Thổ',  // 10 Tuất
  'Thủy', // 11 Hợi
] as const;

export const SHICHEN_TIME_RANGES: readonly string[] = [
  '23:00 – 01:00', // Tý
  '01:00 – 03:00', // Sửu
  '03:00 – 05:00', // Dần
  '05:00 – 07:00', // Mão
  '07:00 – 09:00', // Thìn
  '09:00 – 11:00', // Tỵ
  '11:00 – 13:00', // Ngọ
  '13:00 – 15:00', // Mùi
  '15:00 – 17:00', // Thân
  '17:00 – 19:00', // Dậu
  '19:00 – 21:00', // Tuất
  '21:00 – 23:00', // Hợi
] as const;

export const STAR_ELEMENT_MAP: Record<string, FiveElementVi> = {
  // 14 Chính Tinh
  'Tử Vi': 'Thổ',
  'Thiên Cơ': 'Mộc',
  'Thái Dương': 'Hỏa',
  'Vũ Khúc': 'Kim',
  'Thiên Đồng': 'Thủy',
  'Liêm Trinh': 'Hỏa',
  'Thiên Phủ': 'Thổ',
  'Thái Âm': 'Thủy',
  'Tham Lang': 'Thủy',
  'Cự Môn': 'Thủy',
  'Thiên Tướng': 'Thủy',
  'Thiên Lương': 'Mộc',
  'Thất Sát': 'Kim',
  'Phá Quân': 'Thủy',

  // Lục Cát, Lộc Mã & Khôi Việt
  'Tả Phụ': 'Thổ',
  'Hữu Bật': 'Thủy',
  'Văn Xương': 'Kim',
  'Văn Khúc': 'Thủy',
  'Thiên Khôi': 'Hỏa',
  'Thiên Việt': 'Hỏa',
  'Lộc Tồn': 'Thổ',
  'Thiên Mã': 'Hỏa',

  // Lục Sát & Hình Riêu Đào Hồng & Phụ Tinh Nam Phái (đủ 55 phụ/sát tinh)
  'Kình Dương': 'Kim',
  'Đà La': 'Kim',
  'Hỏa Tinh': 'Hỏa',
  'Linh Tinh': 'Hỏa',
  'Địa Không': 'Hỏa',
  'Địa Kiếp': 'Hỏa',
  'Hồng Loan': 'Thủy',
  'Thiên Hỷ': 'Thủy',
  'Thiên Hình': 'Hỏa',
  'Thiên Riêu': 'Thủy',
  'Đào Hoa': 'Mộc',
  'Cô Thần': 'Thổ',
  'Quả Tú': 'Thổ',
  'Thiên Không': 'Hỏa',
  'Nguyệt Đức': 'Hỏa',
  'Thiên Đức': 'Hỏa',
  'Long Trì': 'Thủy',
  'Phượng Các': 'Thổ',
  'Giải Thần': 'Mộc',
  'Tam Thai': 'Thủy',
  'Bát Tọa': 'Mộc',
  'Ân Quang': 'Mộc',
  'Thiên Quý': 'Thổ',
  'Thiên Hư': 'Thủy',
  'Thiên Khốc': 'Thủy',
  'Thiên Tài': 'Thổ',
  'Thiên Thọ': 'Thổ',
  'Thiên Quan': 'Hỏa',
  'Thiên Phúc': 'Hỏa',
  'Thiên Y': 'Thủy',
  'Văn Tinh': 'Hỏa',
  'Đường Phù': 'Mộc',
  'Quốc Ấn': 'Thổ',
  'Thai Phụ': 'Kim',
  'Phong Cáo': 'Thổ',
  'Thiên Giải': 'Hỏa',
  'Địa Giải': 'Thổ',
  'Thiên La': 'Thổ',
  'Địa Võng': 'Thổ',
  'Thiên Thương': 'Thổ',
  'Thiên Sứ': 'Thủy',
  'Hoa Cái': 'Kim',
  'Kiếp Sát': 'Hỏa',
  'Phá Toái': 'Hỏa',
  'Đẩu Quân': 'Hỏa',
  'Lưu Hà': 'Thủy',
  'Thiên Trù': 'Thổ',

  // Vòng Thái Tuế (12)
  'Thái Tuế': 'Hỏa',
  'Thiếu Dương': 'Hỏa',
  'Tang Môn': 'Mộc',
  'Thiếu Âm': 'Thủy',
  'Quan Phù': 'Hỏa',
  'Tử Phù': 'Hỏa',
  'Tuế Phá': 'Hỏa',
  'Long Đức': 'Thủy',
  'Bạch Hổ': 'Kim',
  'Phúc Đức': 'Thổ',
  'Điếu Khách': 'Hỏa',
  'Trực Phù': 'Hỏa',

  // Vòng Tràng Sinh (12)
  'Tràng Sinh': 'Thủy',
  'Mộc Dục': 'Thủy',
  'Quan Đới': 'Kim',
  'Lâm Quan': 'Kim',
  'Đế Vượng': 'Kim',
  'Suy': 'Thủy',
  'Bệnh': 'Hỏa',
  'Tử': 'Thủy',
  'Mộ': 'Thổ',
  'Tuyệt': 'Thổ',
  'Thai': 'Thổ',
  'Dưỡng': 'Mộc',

  // Vòng Bác Sỹ (12)
  'Bác Sỹ': 'Thủy',
  'Lực Sĩ': 'Hỏa',
  'Thanh Long': 'Thủy',
  'Tiểu Hao': 'Hỏa',
  'Tướng Quân': 'Mộc',
  'Tấu Thư': 'Kim',
  'Phi Liêm': 'Hỏa',
  'Hỷ Thần': 'Hỏa',
  'Bệnh Phù': 'Thổ',
  'Đại Hao': 'Hỏa',
  'Phục Binh': 'Hỏa',
  'Quan Phủ': 'Hỏa',

  // Tứ Hóa (4)
  'Hóa Lộc': 'Mộc',
  'Hóa Quyền': 'Mộc',
  'Hóa Khoa': 'Thủy',
  'Hóa Kỵ': 'Thủy',
};

// ponytail: single source of truth for hung/sát/bại column placement across Sheet, Drawer & Poster
export const SHA_STAR_NAMES: ReadonlySet<string> = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Thiên Riêu',
  'Cô Thần',
  'Quả Tú',
  'Thiên Không',
  // Vòng Thái Tuế (8 hung/ám tinh; 4 cát tinh Thiếu Dương/Thiếu Âm/Long Đức/Phúc Đức ở cột Cát)
  'Thái Tuế',
  'Tang Môn',
  'Quan Phù',
  'Tử Phù',
  'Tuế Phá',
  'Bạch Hổ',
  'Điếu Khách',
  'Trực Phù',
  'Thiên Hư',
  'Thiên Khốc',
  'Thiên La',
  'Địa Võng',
  'Thiên Thương',
  'Thiên Sứ',
  'Kiếp Sát',
  'Phá Toái',
  'Đẩu Quân',
  'Lưu Hà',
  // Vòng Bác Sỹ (7 hung/hao/ám tinh)
  'Tiểu Hao',
  'Tướng Quân',
  'Phi Liêm',
  'Bệnh Phù',
  'Đại Hao',
  'Phục Binh',
  'Quan Phủ',
  // Tứ Hóa hung tinh
  'Hóa Kỵ',
]);

export const PHI_TINH_AUX_STARS: ReadonlySet<string> = new Set([
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);

// ponytail: surface Vòng Thái Tuế fallback + standalone Tứ Hóa (Hóa Lộc/Quyền/Khoa/Kỵ) in Nam Phái/Toàn Thư minor columns
export function collectDisplayMinorStars(
  palace: Pick<WebPalaceViewModel, 'branchIndex' | 'majorStars' | 'minorStars' | 'thaiTueLabel'>,
  isPhiTinh: boolean,
): WebStarViewModel[] {
  if (isPhiTinh) {
    return palace.minorStars.filter((s) => PHI_TINH_AUX_STARS.has(s.name));
  }
  const result: WebStarViewModel[] = [...palace.minorStars];
  const seen = new Set(result.map((s) => s.name));
  if (palace.thaiTueLabel && !seen.has(palace.thaiTueLabel)) {
    seen.add(palace.thaiTueLabel);
    result.push({
      name: palace.thaiTueLabel,
      isMajor: false,
      elementVi: getStarElement(palace.thaiTueLabel, palace.branchIndex),
      brightness: null,
      sihuaTransform: null,
      altSiloSihua: null,
      isForked: false,
    });
  }
  for (const star of [...palace.majorStars, ...palace.minorStars]) {
    const tr = star.sihuaTransform;
    if (tr && !seen.has(tr)) {
      seen.add(tr);
      result.push({
        name: tr,
        isMajor: false,
        elementVi: getStarElement(tr, palace.branchIndex),
        brightness: null,
        sihuaTransform: null,
        altSiloSihua: null,
        isForked: false,
      });
    }
  }
  return result;
}

// Short palace names in counter-clockwise order from anchor (Mệnh = 0, Huynh = 1, ..., Phụ = 11)
export const PALACE_SHORT_NAMES_CCW: readonly string[] = [
  'Mệnh',
  'Huynh',
  'Phối',
  'Tử',
  'Tài',
  'Tật',
  'Di',
  'Nô',
  'Quan',
  'Điền',
  'Phúc',
  'Phụ',
] as const;

export function getRelativePalaceShortName(anchorBranch: number, branchIndex: number): string {
  const ccwIdx = ((anchorBranch - branchIndex) % 12 + 12) % 12;
  return PALACE_SHORT_NAMES_CCW[ccwIdx] ?? '';
}

export function getPalacePolarityElementVi(branchIndex: number): string {
  const norm = ((branchIndex % 12) + 12) % 12;
  const polarity = norm % 2 === 0 ? '+' : '-';
  const elem = BRANCH_ELEMENTS[norm] ?? 'Thổ';
  return `${polarity}${elem}`;
}

export function formatBrightnessShortVi(brightness: string | null | undefined): string {
  if (!brightness) return '';
  const norm = brightness.normalize('NFC').trim().toLowerCase();
  if (norm === 'm' || norm === 'miếu' || norm.startsWith('miếu ')) return 'M';
  if (norm === 'v' || norm === 'vượng' || norm.startsWith('vượng ')) return 'V';
  if (norm === 'đ' || norm === 'đắc' || norm.startsWith('đắc ')) return 'Đ';
  if (norm === 'b' || norm === 'bình' || norm.startsWith('bình ')) return 'B';
  if (norm === 'h' || norm === 'hãm' || norm.startsWith('hãm ')) return 'H';
  return brightness.trim();
}

export interface ClassifiedLuuDongStar {
  label: string;
  elementVi: FiveElementVi;
}

export function classifyLuuDongTinhStars(
  palace: Pick<WebPalaceViewModel, 'branchIndex' | 'luuDongTinh'>,
): { cat: ClassifiedLuuDongStar[]; hung: ClassifiedLuuDongStar[] } {
  const cat: ClassifiedLuuDongStar[] = [];
  const hung: ClassifiedLuuDongStar[] = [];
  for (const raw of palace.luuDongTinh ?? []) {
    const clean = raw.normalize('NFC').trim();
    if (!clean) continue;
    const baseName = clean.replace(/^(Lưu\s+|L\.)/i, '').trim();
    const label = clean.startsWith('L.') ? clean : `L.${baseName}`;
    const elementVi = getStarElement(baseName, palace.branchIndex);
    const item: ClassifiedLuuDongStar = { label, elementVi };
    if (SHA_STAR_NAMES.has(baseName) || baseName === 'Hóa Kỵ') {
      hung.push(item);
    } else {
      cat.push(item);
    }
  }
  return { cat, hung };
}

export function getStarElement(starName: string, branchFallback = 0): FiveElementVi {
  return STAR_ELEMENT_MAP[starName] ?? BRANCH_ELEMENTS[branchFallback % 12] ?? 'Thổ';
}

export function getElementHex(element: FiveElementVi): string {
  switch (element) {
    case 'Kim':
      return ARCHIVAL_COLORS.elemKim;
    case 'Mộc':
      return ARCHIVAL_COLORS.elemMoc;
    case 'Thủy':
      return ARCHIVAL_COLORS.elemThuy;
    case 'Hỏa':
      return ARCHIVAL_COLORS.elemHoa;
    case 'Thổ':
      return ARCHIVAL_COLORS.elemTho;
  }
}
