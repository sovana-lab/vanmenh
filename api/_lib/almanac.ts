import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALMANAC_FIRST_YEAR,
  ALMANAC_LAST_YEAR,
  findDay,
  findNgayLeByDayMonth,
  findTuviTronDoi,
  findVanKhan,
  listVanKhanGroups,
  parseIsoDate,
  type AlmanacCity,
  type AlmanacDay,
  type AlmanacYearFile,
  type BoiPhuongDongEntry,
  type BoiPhuongTayEntry,
  type DanhNgonEntry,
  type MbtiFile,
  type NgayLeEntry,
  type SaoEntry,
  type SpecialDayEntry,
  type TuviTronDoiEntry,
  type VanKhanEntry,
} from '@vanmenh/kb/almanac';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR_CANDIDATES = [
  path.resolve(process.cwd(), 'kb', 'almanac', 'data'),
  path.resolve(__dirname, '..', '..', 'kb', 'almanac', 'data'),
];

let dataDirCache: string | null = null;

function dataDir(): string {
  if (dataDirCache) return dataDirCache;
  for (const dir of DATA_DIR_CANDIDATES) {
    if (fs.existsSync(path.join(dir, '_meta.json'))) {
      dataDirCache = dir;
      return dir;
    }
  }
  throw new Error('Almanac dataset not found (kb/almanac/data/_meta.json missing).');
}

const jsonCache = new Map<string, unknown>();

function readJson<T>(rel: string): T {
  const cached = jsonCache.get(rel);
  if (cached !== undefined) return cached as T;
  const file = path.join(dataDir(), rel);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  jsonCache.set(rel, parsed);
  return parsed;
}

export function loadAlmanacYear(year: number): AlmanacYearFile {
  if (!Number.isInteger(year) || year < ALMANAC_FIRST_YEAR || year > ALMANAC_LAST_YEAR) {
    throw new RangeError('Năm ngoài phạm vi lịch Vạn Niên (1930–2029).');
  }
  return readJson<AlmanacYearFile>(path.join('days', `${year}.json`));
}

export function loadVanKhan(): VanKhanEntry[] {
  return readJson<VanKhanEntry[]>('van-khan.json');
}

export function loadNgayLe(): NgayLeEntry[] {
  return readJson<NgayLeEntry[]>('ngay-le.json');
}

export function loadTuviTronDoi(): TuviTronDoiEntry[] {
  return readJson<TuviTronDoiEntry[]>('tuvi-tron-doi.json');
}

export function loadSao(): SaoEntry[] {
  return readJson<SaoEntry[]>('sao.json');
}

export function loadMbti(): MbtiFile {
  return readJson<MbtiFile>('mbti.json');
}

export function loadBoiPhuongDong(): BoiPhuongDongEntry[] {
  return readJson<BoiPhuongDongEntry[]>('boi-phuong-dong.json');
}

export function loadBoiPhuongTay(): BoiPhuongTayEntry[] {
  return readJson<BoiPhuongTayEntry[]>('boi-phuong-tay.json');
}

export function loadDanhNgon(): DanhNgonEntry[] {
  return readJson<DanhNgonEntry[]>('danh-ngon.json');
}

export function loadSpecialDays(): SpecialDayEntry[] {
  return readJson<SpecialDayEntry[]>('special-day.json');
}

export function loadCities(): AlmanacCity[] {
  return readJson<AlmanacCity[]>('cities.json');
}

export interface AlmanacDayResponse {
  date: string;
  day: AlmanacDay;
  /** Lunar feasts that fall on this lunar day/month (ngay-le.json). */
  lunarFestivals: NgayLeEntry[];
  /** Fixed solar dates (special-day.json), e.g. 02/09, 30/04. */
  solarObservances: SpecialDayEntry[];
}

export function buildAlmanacDay(rawDate: string): AlmanacDayResponse | null {
  const parsed = parseIsoDate(rawDate);
  if (!parsed) return null;
  const file = loadAlmanacYear(parsed.year);
  const day = findDay(file, `${parsed.year}-${String(parsed.month).padStart(2, '0')}-${String(parsed.day).padStart(2, '0')}`);
  if (!day) return null;

  const lunarParts = day.lunar.split('/').map((x) => x.trim());
  const lunarDay = Number(lunarParts[0]);
  const lunarMonth = Number(lunarParts[1]);
  const lunarFestivals = Number.isFinite(lunarDay) && Number.isFinite(lunarMonth)
    ? findNgayLeByDayMonth(loadNgayLe(), lunarDay, lunarMonth)
    : [];

  const ddmm = `${String(parsed.day).padStart(2, '0')}/${String(parsed.month).padStart(2, '0')}`;
  const solarObservances = loadSpecialDays().filter((s) => s.solar && s.date === ddmm);

  return { date: day.date, day, lunarFestivals, solarObservances };
}

export function buildTuviTronDoi(query: string | number, gender?: number): TuviTronDoiEntry | null {
  return findTuviTronDoi(loadTuviTronDoi(), query, gender);
}

export { findVanKhan, listVanKhanGroups };
