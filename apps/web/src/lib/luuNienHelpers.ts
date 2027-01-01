import type { LuuNienLayerPrefs } from '../types/viewModels';

export const OFF_LUU_NIEN_LAYERS: LuuNienLayerPrefs = {
  showStars: false,
  showTieuHanNguyet: false,
  showSihua: false,
};

export const DEFAULT_ACTIVE_LUU_NIEN_LAYERS: LuuNienLayerPrefs = {
  showStars: true,
  showTieuHanNguyet: true,
  showSihua: false,
};

export const FULL_LUU_NIEN_LAYERS: LuuNienLayerPrefs = {
  showStars: true,
  showTieuHanNguyet: true,
  showSihua: true,
};

export function isLuuNienAnyLayerActive(layers: LuuNienLayerPrefs): boolean {
  return layers.showStars || layers.showTieuHanNguyet || layers.showSihua;
}

/**
 * Chuẩn hóa tên sao Lưu Niên sang định dạng hiển thị Nam Phái (`L. Thái Tuế`, `L. Kình Dương`, ...).
 */
export function formatLuuStarLabel(rawName: string): string {
  const trimmed = rawName.normalize('NFC').trim();
  if (/^L\.\s*/i.test(trimmed)) {
    return `L. ${trimmed.replace(/^L\.\s*/i, '').trim()}`;
  }
  if (/^Lưu\s+/i.test(trimmed)) {
    return `L. ${trimmed.replace(/^Lưu\s+/i, '').trim()}`;
  }
  return `L. ${trimmed}`;
}

const LUU_HUNG_STAR_BASES: ReadonlySet<string> = new Set([
  'kình dương',
  'đà la',
  'tang môn',
  'bạch hổ',
  'thiên khốc',
  'thiên hư',
]);

/**
 * Phân loại sao Lưu Niên thuộc nhóm sát/bại tinh (cột phải) hay cát/động tinh (cột trái).
 */
export function isLuuHungStar(rawName: string): boolean {
  const base = rawName
    .normalize('NFC')
    .replace(/^(Lưu\s+|L\.\s*)/i, '')
    .trim()
    .toLowerCase();
  return LUU_HUNG_STAR_BASES.has(base);
}

export interface PartitionedLuuStars {
  catStars: string[];
  hungStars: string[];
}

/**
 * Tách danh sách sao Lưu Niên của một cung thành 2 cột trái (cát/động) và phải (sát/bại)
 * với nhãn chuẩn hóa `L. <Tên>`.
 */
export function partitionLuuStars(rawStars: readonly string[]): PartitionedLuuStars {
  const catStars: string[] = [];
  const hungStars: string[] = [];
  for (const raw of rawStars) {
    const label = formatLuuStarLabel(raw);
    if (isLuuHungStar(raw)) {
      hungStars.push(label);
    } else {
      catStars.push(label);
    }
  }
  return { catStars, hungStars };
}
