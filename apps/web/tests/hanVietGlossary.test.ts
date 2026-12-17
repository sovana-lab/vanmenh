import { describe, expect, it } from 'vitest';
import type { WebFullBundle } from '../src/types/viewModels';
import { STAR_EVERYDAY_SYMBOLISM } from '../src/lib/everydaySymbolism';
import { STAR_ELEMENT_MAP } from '../src/lib/starMetadata';
import {
  extractChartGlossaryTerms,
  extractGlossaryStarPlacements,
  parseGlossaryStarQuery,
  GLOSSARY_CATEGORIES,
  HAN_VIET_GLOSSARY,
  lookupGlossaryTerm,
  searchGlossaryEntries,
} from '../src/lib/hanVietGlossary';
import {
  applyReadingPrefsToDocument,
  DEFAULT_READING_PREFS,
  isDefaultReadingPrefs,
  normalizeReadingPrefs,
} from '../src/lib/readingPrefs';
import { createMockBundle } from './fixtures/mockBundle';

describe('readingPrefs (mode)', () => {
  it('defaults mode to plain', () => {
    expect(DEFAULT_READING_PREFS.mode).toBe('plain');
    expect(isDefaultReadingPrefs({ ...DEFAULT_READING_PREFS })).toBe(true);
  });

  it('normalizes valid and invalid mode values safely', () => {
    expect(normalizeReadingPrefs(null).mode).toBe('plain');
    expect(normalizeReadingPrefs({}).mode).toBe('plain');
    expect(normalizeReadingPrefs({ mode: 'unknown' }).mode).toBe('plain');
    expect(normalizeReadingPrefs({ mode: 'expert' }).mode).toBe('expert');
    expect(
      isDefaultReadingPrefs({ ...DEFAULT_READING_PREFS, mode: 'expert' }),
    ).toBe(false);
  });

  it('sets dataset.readingMode on documentElement', () => {
    applyReadingPrefsToDocument({ ...DEFAULT_READING_PREFS, mode: 'expert' }, false);
    expect(document.documentElement.dataset.readingMode).toBe('expert');

    applyReadingPrefsToDocument({ ...DEFAULT_READING_PREFS, mode: 'plain' }, false);
    expect(document.documentElement.dataset.readingMode).toBe('plain');
  });
});

describe('hanVietGlossary', () => {
  it('accepts a star and Đắc together without turning the grade into a prediction', () => {
    expect(lookupGlossaryTerm('Thiên Tướng (Đắc)')?.term).toBe('Thiên Tướng');
    expect(searchGlossaryEntries('that sat dac')[0]?.term).toBe('Thất Sát');
    expect(parseGlossaryStarQuery('Thiên Tướng (Đắc)')?.brightnessTerm).toBe('Đắc địa');
    expect(lookupGlossaryTerm('Phu Thê (Đắc)')).toBeUndefined();
    const dauQuan = lookupGlossaryTerm('Đẩu Quân')!;
    expect(dauQuan.category).toBe('phu-tinh');
    expect(dauQuan.contextNotes?.find(note => note.palace === 'Quan Lộc')?.source).toContain('3.51');
    expect(dauQuan.contextNotes?.find(note => note.palace === 'Phu Thê')?.source).toContain('14.32');
  });

  it('reports actual chart positions separately from source examples, and never treats borrowed stars as resident', () => {
    const bundle = structuredClone(createMockBundle());
    const quan = bundle.activeSheet.palacesByBranch.find(p => p.palaceName === 'Quan Lộc')!;
    const phu = bundle.activeSheet.palacesByBranch.find(p => p.palaceName === 'Phu Thê')!;
    const star = { name: 'Thiên Tướng', brightness: 'D', sihuaTransform: null, isMajor: true, elementVi: 'Thủy' } as const;
    for (const palace of bundle.activeSheet.palacesByBranch) {
      palace.majorStars = []; palace.borrowedMajorStars = []; palace.minorStars = [];
    }
    quan.majorStars = [star];
    quan.minorStars = [{ ...star, name: 'Đẩu Quân', isMajor: false }];
    phu.borrowedMajorStars = [star];
    phu.minorStars = [{ ...star, name: 'Kình Dương', isMajor: false }];
    const placements = extractGlossaryStarPlacements(bundle, 'Thiên Tướng', 'Đắc địa');
    expect(placements).toMatchObject([{ palace: 'Quan Lộc', brightness: 'Đắc địa', borrowed: false, coPresent: ['Đẩu Quân'] },
      { palace: 'Phu Thê', brightness: 'Đắc địa', borrowed: true, coPresent: [] }].sort((a,b) =>
        a.palace.localeCompare(b.palace, 'vi')));
    expect(extractGlossaryStarPlacements(bundle, 'Thiên Tướng', 'Hãm địa')).toEqual([]);
    bundle.activeSheet.isInvariantMasked = true;
    expect(extractGlossaryStarPlacements(bundle, 'Thiên Tướng')).toEqual([]);
  });

  it('includes all stars from STAR_EVERYDAY_SYMBOLISM without duplicating source text', () => {
    for (const [starName, lex] of Object.entries(STAR_EVERYDAY_SYMBOLISM)) {
      const entry = lookupGlossaryTerm(starName);
      expect(entry, `Missing star ${starName}`).toBeDefined();
      expect(entry!.shortMeaningVi.toLowerCase()).toContain(
        lex.everydayVi.slice(0, 12).toLowerCase(),
      );
      expect(entry!.everydayExampleVi).toContain(lex.workHabitVi);
    }
  });

  it('covers 12 Cung + Thân, Tứ Hóa, Độ sáng, and core concepts', () => {
    const requiredTerms = [
      'Mệnh',
      'Thân',
      'Phụ Mẫu',
      'Phúc Đức',
      'Điền Trạch',
      'Quan Lộc',
      'Nô Bộc',
      'Thiên Di',
      'Tật Ách',
      'Tài Bạch',
      'Tử Tức',
      'Phu Thê',
      'Huynh Đệ',
      'Hóa Lộc',
      'Hóa Quyền',
      'Hóa Khoa',
      'Hóa Kỵ',
      'Miếu địa',
      'Vượng địa',
      'Đắc địa',
      'Bình hòa',
      'Hãm địa',
      'Tuần Trung',
      'Triệt Lộ',
      'Vô Chính Diệu',
      'Tam Hợp',
      'Xung Chiếu',
      'Đại Hạn',
      'Lưu Niên',
      'Mệnh khắc Cục',
      'Cục khắc Mệnh',
      'Sát Phá Lang',
      'Cơ Nguyệt Đồng Lương',
      'Tử Phủ Vũ Tướng',
      'Phủ Tướng Triều Viên',
    ];

    for (const term of requiredTerms) {
      expect(lookupGlossaryTerm(term), `Missing required term: ${term}`).toBeDefined();
    }
    expect(GLOSSARY_CATEGORIES.length).toBeGreaterThanOrEqual(6);
    expect(HAN_VIET_GLOSSARY.length).toBeGreaterThanOrEqual(requiredTerms.length);
  });

  it('supports accent-insensitive lookup and alias resolution', () => {
    expect(lookupGlossaryTerm('hoa ky')?.term).toBe('Hóa Kỵ');
    expect(lookupGlossaryTerm('dac dia')?.term).toBe('Đắc địa');
    expect(lookupGlossaryTerm('Đ')?.term).toBe('Đắc địa');
    expect(lookupGlossaryTerm('Cung Mệnh')?.term).toBe('Mệnh');
    expect(lookupGlossaryTerm('Giao Hữu')?.term).toBe('Nô Bộc');
    expect(lookupGlossaryTerm('vo chinh dieu')?.term).toBe('Vô Chính Diệu');
  });

  it('supports accent-insensitive search, category filtering, and on-chart filtering', () => {
    const byAccentless = searchGlossaryEntries('sat pha lang', 'all');
    expect(byAccentless[0]?.term).toBe('Sát Phá Lang');

    const byTuHoa = searchGlossaryEntries('hoa', 'tu-hoa');
    expect(byTuHoa).toHaveLength(4);
    expect(byTuHoa.every((e) => e.category === 'tu-hoa')).toBe(true);

    const chartTerms = new Set(['Tử Vi', 'Hóa Lộc', 'Vô Chính Diệu']);
    const onChart = searchGlossaryEntries('', 'on-chart', chartTerms);
    expect(onChart.map((e) => e.term).sort()).toEqual(
      ['Hóa Lộc', 'Tử Vi', 'Vô Chính Diệu'].sort(),
    );

    const onChartFiltered = searchGlossaryEntries('tu vi', 'on-chart', chartTerms);
    expect(onChartFiltered.map((e) => e.term)).toEqual(['Tử Vi']);
  });

  it('extracts glossary terms present on a chart bundle', () => {
    const mockBundle = {
      activeSheet: {
        menhCucRelationVi: 'Mệnh khắc Cục — tự chủ nhưng cần kiên nhẫn',
        palacesByBranch: [
          {
            branchIndex: 0,
            branchVi: 'Tý',
            stemIndex: 0,
            stemVi: 'Giáp',
            palaceName: 'Mệnh',
            isMenh: true,
            isThan: false,
            tuanTrung: true,
            trietLo: false,
            daiHanStartAge: 4,
            daiHanEndAge: 13,
            trangSinhLabel: 'Tràng Sinh',
            thaiTueLabel: 'Thái Tuế',
            majorStars: [
              {
                name: 'Tử Vi',
                isMajor: true,
                elementVi: 'Thổ',
                brightness: 'M',
                sihuaTransform: 'Hóa Quyền',
              },
            ],
            minorStars: [
              {
                name: 'Lộc Tồn',
                isMajor: false,
                elementVi: 'Thổ',
                brightness: null,
                sihuaTransform: null,
              },
            ],
            voChinhDieu: false,
            borrowedMajorStars: [],
            tamKhongTypes: [],
            tuLinhPresent: [],
            luuDongTinh: [],
          },
          {
            branchIndex: 6,
            branchVi: 'Ngọ',
            stemIndex: 6,
            stemVi: 'Canh',
            palaceName: 'Thiên Di',
            isMenh: false,
            isThan: true,
            tuanTrung: false,
            trietLo: true,
            daiHanStartAge: 64,
            daiHanEndAge: 73,
            trangSinhLabel: 'Suy',
            thaiTueLabel: 'Tuế Phá',
            majorStars: [],
            minorStars: [],
            voChinhDieu: true,
            borrowedMajorStars: [
              {
                name: 'Tham Lang',
                isMajor: true,
                elementVi: 'Thủy',
                brightness: 'Hãm',
                sihuaTransform: 'Hóa Kỵ',
              },
            ],
            tamKhongTypes: [],
            tuLinhPresent: [],
            luuDongTinh: [],
          },
        ],
        luuNienSihua: [
          {
            transform: 'Hóa Lộc',
            starName: 'Thiên Cơ',
            branchIndex: 2,
            palaceName: 'Phu Thê',
          },
        ],
        daiHanCycles: [
          {
            index: 0,
            branchIndex: 0,
            branchVi: 'Tý',
            stemIndex: 0,
            stemVi: 'Giáp',
            palaceName: 'Mệnh',
            startAge: 4,
            endAge: 13,
            startYear: 2000,
            endYear: 2009,
            isCurrent: true,
            transforms: [],
          },
        ],
        structuredPatterns: [
          {
            id: 'tu-phu-vu-tuong',
            nameVi: 'Tử Phủ Vũ Tướng',
            hanziOriginal: '紫府武相',
            baseLevel: 'CAT_CACH',
            effectiveLevel: 'CAT_CACH',
            isBroken: false,
            palaces: ['Mệnh'],
            classicalSource: 'Tử Vi Đẩu Số Toàn Thư',
            conditions: { required: [], bonus: [], breaking: [] },
            descriptionVi: '',
            adviceVi: '',
          },
        ],
      },
    } as unknown as WebFullBundle;

    const terms = extractChartGlossaryTerms(mockBundle);
    expect(terms.has('Mệnh')).toBe(true);
    expect(terms.has('Thân')).toBe(true);
    expect(terms.has('Thiên Di')).toBe(true);
    expect(terms.has('Tử Vi')).toBe(true);
    expect(terms.has('Lộc Tồn')).toBe(true);
    expect(terms.has('Tham Lang')).toBe(true);
    expect(terms.has('Thiên Cơ')).toBe(true);
    expect(terms.has('Hóa Quyền')).toBe(true);
    expect(terms.has('Hóa Kỵ')).toBe(true);
    expect(terms.has('Hóa Lộc')).toBe(true);
    expect(terms.has('Miếu địa')).toBe(true);
    expect(terms.has('Hãm địa')).toBe(true);
    expect(terms.has('Tuần Trung')).toBe(true);
    expect(terms.has('Triệt Lộ')).toBe(true);
    expect(terms.has('Vô Chính Diệu')).toBe(true);
    expect(terms.has('Xung Chiếu')).toBe(true);
    expect(terms.has('Đại Hạn')).toBe(true);
    expect(terms.has('Lưu Niên')).toBe(true);
    expect(terms.has('Mệnh khắc Cục')).toBe(true);
    expect(terms.has('Tử Phủ Vũ Tướng')).toBe(true);
  });

  it('covers 100% of all 105 placed Nam Phái stars in STAR_ELEMENT_MAP with tone-distinct lookup', () => {
    const tuHoa = new Set(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']);
    const placedStars = Object.keys(STAR_ELEMENT_MAP).filter((name) => !tuHoa.has(name));
    expect(placedStars.length).toBeGreaterThanOrEqual(105);

    const missingFromSymbolism: string[] = [];
    const missingFromGlossary: string[] = [];
    for (const starName of placedStars) {
      if (!STAR_EVERYDAY_SYMBOLISM[starName]) {
        missingFromSymbolism.push(starName);
      }
      if (!lookupGlossaryTerm(starName)) {
        missingFromGlossary.push(starName);
      }
    }
    expect(missingFromSymbolism).toEqual([]);
    expect(missingFromGlossary).toEqual([]);

    for (const name of tuHoa) {
      expect(lookupGlossaryTerm(name)).toBeDefined();
    }

    // Spot-check previously missing minor & ring stars
    for (const spot of [
      'Đẩu Quân',
      'dau quan',
      'Tam Thai',
      'Bát Tọa',
      'Ân Quang',
      'Thiên Quý',
      'Bác Sỹ',
      'Thái Tuế',
      'Tràng Sinh',
      'Sao Phúc Đức',
      'Cung Phúc Đức',
      'Quan Phù',
      'Quan Phủ',
    ]) {
      expect(lookupGlossaryTerm(spot), `Spot check failed for ${spot}`).toBeDefined();
    }

    // Tone-distinct star pairs must resolve distinctly and have unique glossary IDs
    const quanPhuThaiTue = lookupGlossaryTerm('Quan Phù');
    const quanPhuBacSy = lookupGlossaryTerm('Quan Phủ');
    expect(quanPhuThaiTue?.term).toBe('Quan Phù');
    expect(quanPhuBacSy?.term).toBe('Quan Phủ');
    expect(quanPhuThaiTue?.id).not.toBe(quanPhuBacSy?.id);

    const allIds = HAN_VIET_GLOSSARY.map((e) => e.id);
    expect(new Set(allIds).size).toBe(allIds.length);

    // Orthographic Vietnamese variants (y/i, Trường/Tràng) must resolve cleanly
    expect(lookupGlossaryTerm('Bác Sĩ')?.term).toBe('Bác Sỹ');
    expect(lookupGlossaryTerm('Lực Sỹ')?.term).toBe('Lực Sĩ');
    expect(lookupGlossaryTerm('Thiên Hỉ')?.term).toBe('Thiên Hỷ');
    expect(lookupGlossaryTerm('Hỉ Thần')?.term).toBe('Hỷ Thần');
    expect(lookupGlossaryTerm('Trường Sinh')?.term).toBe('Tràng Sinh');

    // Search drawer queries for ambiguous / tone-distinct terms return both distinct entries
    const quanPhuResults = searchGlossaryEntries('quan phu', 'all');
    expect(quanPhuResults.map((e) => e.term)).toEqual(
      expect.arrayContaining(['Quan Phù', 'Quan Phủ']),
    );
    const phucDucResults = searchGlossaryEntries('phuc duc', 'all');
    expect(phucDucResults.map((e) => e.id)).toEqual(
      expect.arrayContaining(['cung-phuc-duc', 'phu-tinh-phuc-duc']),
    );
  });
});
