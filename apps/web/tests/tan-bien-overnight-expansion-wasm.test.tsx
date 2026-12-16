/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { annualFocusReadings } from '../src/components/plain-reading/annualFocusReadings';
import { annualScopeReading } from '../src/components/plain-reading/annualScopeReading';
import { careerRelationshipSourceReadings } from '../src/components/plain-reading/careerRelationshipSourceReadings';
import { selfFocusReadings } from '../src/components/plain-reading/selfFocusReadings';
import { wealthSourceReadings } from '../src/components/plain-reading/wealthSourceReadings';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle, WebPalaceViewModel, WebStarViewModel } from '../src/types/viewModels';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

afterEach(cleanup);

const PROFILE = {
  ...createBlankBirthProfile(),
  hasBirthDate: true,
  hasBirthTime: true,
  hourOrigin: 'entered' as const,
};

const BRANCH_TO_IDX: Readonly<Record<string, number>> = {
  Tý: 0, Sửu: 1, Dần: 2, Mão: 3, Thìn: 4, Tỵ: 5,
  Ngọ: 6, Mùi: 7, Thân: 8, Dậu: 9, Tuất: 10, Hợi: 11,
};

const FORBIDDEN_PROSE_RE =
  /ung thư|phẫu thuật|đau bụng|vô sinh|tự tử|tự sát|bệnh trĩ|sẹo mặt|bệnh da|bệnh mắt|bệnh gan|bệnh thận|tim mạch|chấn thương đầu|đao thương|uống thuốc|khám bác sĩ|triệu chứng|tử vong|chết non|đoản mệnh|hình ngục|tai nạn|bệnh lý|bệnh tai|tù tội|ốm đau|chắc chắn|suốt đời|tử biệt|bỏ nhau|nên làm|nên tránh|lá số tốt|lá số xấu|3\.2\.16|3\.2\.17|3\.2\.18|II\.11|11\.2\./i;

let cachedBase: WebFullBundle | null = null;
function baseBundle(): WebFullBundle {
  if (!cachedBase) {
    const res = computeServerChartBundle({
      birthInput: {
        id: 'overnight-synthetic',
        fullName: '',
        gender: 'male' as const,
        year: 1992,
        month: 7,
        day: 18,
        hour: 9,
        minute: 30,
        birthLocation: 'Hà Nội',
        currentLocation: '',
        calendarMode: 'VN_UTC7' as const,
        leapMonthPolicy: 'keep' as const,
        lateZiPolicy: 'next-day' as const,
        timeMode: 'civil' as const,
        activeSilo: 'nam-phai' as const,
        targetYear: 2026,
        hourCertaintyMode: 'EXACT_TIME' as const,
        birthTimeWindow: 'SANG' as const,
        hospitalVerifiedHour: false,
        lockedShichenBranch: null,
        careerCategory: 'general' as const,
      },
      customCoinLines: null,
      inquiryNowMs: Date.UTC(2026, 3, 15),
      rectAnswers: [],
      rectStatus: null,
    });
    if (!res.ok) throw new Error(res.message);
    cachedBase = res.bundle as WebFullBundle;
  }
  return structuredClone(cachedBase);
}

function star(
  name: string,
  isMajor: boolean,
  brightness: string | null = 'Miếu',
  sihuaTransform: WebStarViewModel['sihuaTransform'] = null,
): WebStarViewModel {
  return {
    name,
    isMajor,
    elementVi: 'Thổ',
    brightness,
    sihuaTransform,
    altSiloBrightness: null,
    altSiloSihua: null,
    isForked: false,
  };
}

function getPalace(bundle: WebFullBundle, palaceName: string): WebPalaceViewModel {
  const p = bundle.activeSheet.palacesByBranch.find((x) => x.palaceName === palaceName);
  if (!p) throw new Error(`Missing palace ${palaceName}`);
  return p;
}

function resetPalace(
  bundle: WebFullBundle,
  palaceName: string,
  branchVi: string,
  majorStars: WebStarViewModel[],
  minorStars: WebStarViewModel[] = [],
): WebPalaceViewModel {
  const target = getPalace(bundle, palaceName);
  const newIdx = BRANCH_TO_IDX[branchVi]!;
  // Swap branchIndex/branchVi cleanly with whichever palace currently occupies newIdx so all 12 indices remain unique
  const occupant = bundle.activeSheet.palacesByBranch.find((p) => p.branchIndex === newIdx);
  if (occupant && occupant !== target) {
    occupant.branchIndex = target.branchIndex;
    occupant.branchVi = target.branchVi;
  }
  target.branchIndex = newIdx;
  target.branchVi = branchVi;
  target.tuanTrung = false;
  target.trietLo = false;
  target.voChinhDieu = majorStars.length === 0;
  target.majorStars = majorStars;
  target.minorStars = minorStars;
  target.borrowedMajorStars = [];
  target.tamKhongTypes = [];
  target.trangSinhLabel = 'Tràng Sinh';
  return target;
}

function show(bundle: WebFullBundle) {
  return render(
    createElement(PlainReadingView, {
      profile: PROFILE,
      bundle,
      isInvariantBundle: false,
      feedbackChartContext: null,
      onOpenBoard: vi.fn(),
      onOpenBaziLiuyao: vi.fn(),
      onOpenRectification: vi.fn(),
    }),
  );
}

describe('Overnight Tân Biên Expansion (100 Rules: 40 Self/Wealth + 60 Career/Love/Annual) — WASM + DOM + Counterfactuals', () => {
  describe('1) Mệnh (14 rules completing 14/14 major stars) & Phúc Đức (7 rules)', () => {
    const menhCases: Array<{
      label: string;
      starName: string;
      branch: string;
      brightness: string;
      section: string;
      blocker: 'tuan' | 'triet' | 'kinh' | 'ky' | string;
    }> = [
      { label: '4.2.1 Tử Vi Miếu Ngọ', starName: 'Tử Vi', branch: 'Ngọ', brightness: 'Miếu', section: '4.2.1', blocker: 'Địa Không' },
      { label: '4.2.1 Tử Vi Bình Tý', starName: 'Tử Vi', branch: 'Tý', brightness: 'Bình', section: '4.2.1', blocker: 'Tham Lang' },
      { label: '4.2.2 Liêm Trinh Vượng Dần', starName: 'Liêm Trinh', branch: 'Dần', brightness: 'Vượng', section: '4.2.2', blocker: 'Thiên Hình' },
      { label: '4.2.3 Thiên Đồng Hãm Ngọ', starName: 'Thiên Đồng', branch: 'Ngọ', brightness: 'Hãm', section: '4.2.3', blocker: 'Thiên Hình' },
      { label: '4.2.4 Vũ Khúc Miếu Thìn', starName: 'Vũ Khúc', branch: 'Thìn', brightness: 'Miếu', section: '4.2.4', blocker: 'tuan' },
      { label: '4.2.5 Thái Dương Miếu Ngọ', starName: 'Thái Dương', branch: 'Ngọ', brightness: 'Miếu', section: '4.2.5', blocker: 'Thiên Hình' },
      { label: '4.2.5 Thái Dương Hãm Hợi', starName: 'Thái Dương', branch: 'Hợi', brightness: 'Hãm', section: '4.2.5', blocker: 'Thiên Riêu' },
      { label: '4.2.6 Thiên Cơ Hãm Hợi', starName: 'Thiên Cơ', branch: 'Hợi', brightness: 'Hãm', section: '4.2.6', blocker: 'triet' },
      { label: '4.2.7 Thiên Phủ Đắc Tỵ', starName: 'Thiên Phủ', branch: 'Tỵ', brightness: 'Đắc', section: '4.2.7', blocker: 'Thiên Không' },
      { label: '4.2.8 Thái Âm Miếu Dậu', starName: 'Thái Âm', branch: 'Dậu', brightness: 'Miếu', section: '4.2.8', blocker: 'Thiên Hình' },
      { label: '4.2.9 Tham Lang Vượng Thìn', starName: 'Tham Lang', branch: 'Thìn', brightness: 'Vượng', section: '4.2.9', blocker: 'Thiên Riêu' },
      { label: '4.2.10 Cự Môn Miếu Mão', starName: 'Cự Môn', branch: 'Mão', brightness: 'Miếu', section: '4.2.10', blocker: 'ky' },
      { label: '4.2.12 Thiên Lương Miếu Ngọ', starName: 'Thiên Lương', branch: 'Ngọ', brightness: 'Miếu', section: '4.2.12', blocker: 'tuan' },
      { label: '4.2.14 Phá Quân Miếu Tý', starName: 'Phá Quân', branch: 'Tý', brightness: 'Miếu', section: '4.2.14', blocker: 'Thiên Hình' },
    ];

    it.each(menhCases)('$label matches, renders cleanly in DOM, and blocks on $blocker and VCD borrowed star', ({ starName, branch, brightness, section, blocker }) => {
      const b = baseBundle();
      resetPalace(b, 'Mệnh', branch, [star(starName, true, brightness)]);
      const hit = selfFocusReadings(b).find((n) => n.palace === 'Mệnh' && n.section === section);
      expect(hit).toBeDefined();
      expect(hit!.placementVi).toContain(branch);
      expect(hit!.placementVi).toContain(starName);
      expect(hit!.flipConditionVi).toContain('Điều kiện làm đổi lời luận');
      expect(`${hit!.meaning} ${hit!.practicalCueVi ?? ''} ${hit!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);

      show(b);
      const selfCh = screen.getByTestId('continuous-chapter-ban-than');
      expect(within(selfCh).getByTestId(`self-focus-source-${section}`).textContent).toContain(starName);
      cleanup();

      // Single-condition blocker turns rule OFF
      const blocked = structuredClone(b);
      const mp = getPalace(blocked, 'Mệnh');
      if (blocker === 'tuan') mp.tuanTrung = true;
      else if (blocker === 'triet') mp.trietLo = true;
      else if (blocker === 'kinh') mp.minorStars.push(star('Kình Dương', false, 'Đắc'));
      else if (blocker === 'ky') mp.minorStars.push(star('Hóa Kỵ', false, 'Bình'));
      else if (blocker === 'Tham Lang') mp.majorStars.push(star('Tham Lang', true, 'Hãm'));
      else mp.minorStars.push(star(blocker, false, null));
      expect(selfFocusReadings(blocked).some((n) => n.palace === 'Mệnh' && n.section === section)).toBe(false);

      // Borrowed star (VCD) NEVER fires direct rule
      const vcd = structuredClone(b);
      const mv = getPalace(vcd, 'Mệnh');
      mv.borrowedMajorStars = structuredClone(mv.majorStars);
      mv.majorStars = [];
      mv.voChinhDieu = true;
      expect(selfFocusReadings(vcd).some((n) => n.palace === 'Mệnh' && n.section === section)).toBe(false);
    });

    it('supports Thái Dương Hãm phản sáng (4.2.5) and Cự Môn Tý/Ngọ Thạch trung ẩn ngọc (4.2.10) Tuần/Triệt counterfactual flips', () => {
      const bSun = baseBundle();
      resetPalace(bSun, 'Mệnh', 'Hợi', [star('Thái Dương', true, 'Hãm')]);
      const sunPlain = selfFocusReadings(bSun).find((n) => n.palace === 'Mệnh' && n.section === '4.2.5')!;
      const bSunTuan = structuredClone(bSun);
      getPalace(bSunTuan, 'Mệnh').tuanTrung = true;
      const sunFlip = selfFocusReadings(bSunTuan).find((n) => n.palace === 'Mệnh' && n.section === '4.2.5')!;
      expect(sunFlip.meaning).not.toBe(sunPlain.meaning);
      expect(sunFlip.meaning).toContain('phản sáng');

      const bCu = baseBundle();
      resetPalace(bCu, 'Mệnh', 'Tý', [star('Cự Môn', true, 'Vượng')]);
      const cuPlain = selfFocusReadings(bCu).find((n) => n.palace === 'Mệnh' && n.section === '4.2.10')!;
      const bCuTuan = structuredClone(bCu);
      getPalace(bCuTuan, 'Mệnh').tuanTrung = true;
      const cuFlip = selfFocusReadings(bCuTuan).find((n) => n.palace === 'Mệnh' && n.section === '4.2.10')!;
      expect(cuFlip.meaning).not.toBe(cuPlain.meaning);
      expect(cuFlip.meaning).toContain('Thạch trung ẩn ngọc');
    });

    it('covers all 7 Phúc Đức expansion rules (6.1.1, 6.1.3×2, 6.1.7, 6.1.8, 6.1.12, 6.1.22 Hóa Lộc) with exact blockers', () => {
      const checks: Array<{
        branch: string;
        majors: WebStarViewModel[];
        minors?: WebStarViewModel[];
        section: string;
        snippet: RegExp;
        extraBlocker?: string;
      }> = [
        { branch: 'Ngọ', majors: [star('Tử Vi', true, 'Miếu')], section: '6.1.1', snippet: /vững vàng/i },
        { branch: 'Tý', majors: [star('Tử Vi', true, 'Bình')], section: '6.1.1', snippet: /ổn định vừa phải/i },
        { branch: 'Dần', majors: [star('Thiên Đồng', true, 'Miếu'), star('Thiên Lương', true, 'Vượng')], section: '6.1.3', snippet: /thanh thản/i },
        { branch: 'Tý', majors: [star('Thiên Đồng', true, 'Vượng'), star('Thái Âm', true, 'Vượng')], section: '6.1.3', snippet: /thuận lợi/i },
        { branch: 'Ngọ', majors: [star('Thiên Đồng', true, 'Hãm'), star('Thái Âm', true, 'Hãm')], section: '6.1.3', snippet: /bươn chải xa nhà/i },
        { branch: 'Hợi', majors: [star('Thiên Phủ', true, 'Đắc')], section: '6.1.7', snippet: /yên ổn/i, extraBlocker: 'Thiên Không' },
        { branch: 'Dậu', majors: [star('Thái Âm', true, 'Miếu')], section: '6.1.8', snippet: /êm ấm/i },
        { branch: 'Ngọ', majors: [star('Thiên Lương', true, 'Miếu')], section: '6.1.12', snippet: /thanh nhàn/i },
        { branch: 'Thìn', majors: [star('Vũ Khúc', true, 'Miếu', 'Hóa Lộc')], section: '6.1.22', snippet: /yên tâm/i },
      ];

      for (const c of checks) {
        const b = baseBundle();
        resetPalace(b, 'Phúc Đức', c.branch, c.majors, c.minors ?? []);
        const hit = selfFocusReadings(b).find((n) => n.palace === 'Phúc Đức' && n.section === c.section);
        expect(hit, `Phúc Đức ${c.section} @ ${c.branch}`).toBeDefined();
        expect(hit!.meaning).toMatch(c.snippet);
        expect(`${hit!.meaning} ${hit!.practicalCueVi ?? ''} ${hit!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);

        const blocked = structuredClone(b);
        const pd = getPalace(blocked, 'Phúc Đức');
        if (c.extraBlocker) pd.minorStars.push(star(c.extraBlocker, false, null));
        else pd.trietLo = true;
        expect(selfFocusReadings(blocked).some((n) => n.palace === 'Phúc Đức' && n.section === c.section)).toBe(false);
      }
    });
  });

  describe('2) Điền Trạch (8 rules) & Tài Bạch (11 rules) + strict II.7.31 block', () => {
    it('covers all 8 Điền Trạch and all 11 Tài Bạch expansion rules with counterfactual branch/blocker flips', () => {
      const checks: Array<{
        palace: 'Điền Trạch' | 'Tài Bạch';
        branch: string;
        majors: WebStarViewModel[];
        minors?: WebStarViewModel[];
        section: string;
        snippet: RegExp;
        extraBlocker?: string;
      }> = [
        // Điền Trạch (8)
        { palace: 'Điền Trạch', branch: 'Ngọ', majors: [star('Tử Vi', true, 'Miếu')], section: '7.1', snippet: /mở rộng/i },
        { palace: 'Điền Trạch', branch: 'Mão', majors: [star('Thiên Đồng', true, 'Đắc')], section: '7.3', snippet: /tự tay gây dựng/i },
        { palace: 'Điền Trạch', branch: 'Thìn', majors: [star('Thiên Đồng', true, 'Hãm')], section: '7.3', snippet: /pháp lý/i },
        { palace: 'Điền Trạch', branch: 'Thìn', majors: [star('Vũ Khúc', true, 'Miếu')], section: '7.4', snippet: /kế thừa|bền vững/i },
        { palace: 'Điền Trạch', branch: 'Tỵ', majors: [star('Thái Dương', true, 'Miếu')], section: '7.5', snippet: /bảo toàn/i },
        { palace: 'Điền Trạch', branch: 'Hợi', majors: [star('Thái Âm', true, 'Miếu')], section: '7.8', snippet: /tự gây dựng/i },
        { palace: 'Điền Trạch', branch: 'Tý', majors: [star('Thiên Lương', true, 'Vượng')], section: '7.11', snippet: /mở rộng tích lũy/i },
        { palace: 'Điền Trạch', branch: 'Dần', majors: [star('Tử Vi', true, 'Miếu'), star('Thiên Phủ', true, 'Miếu')], minors: [star('Thiên Mã', false, 'Đắc')], section: '7.26', snippet: /xa quê quán/i },
        { palace: 'Điền Trạch', branch: 'Mão', majors: [star('Vũ Khúc', true, 'Đắc')], minors: [star('Cô Thần', false, null)], section: '7.29', snippet: /giữ chỗ ở bền vững/i },
        { palace: 'Điền Trạch', branch: 'Mùi', majors: [star('Vũ Khúc', true, 'Miếu')], minors: [star('Quả Tú', false, null)], section: '7.29', snippet: /giữ chỗ ở bền vững/i },
        // Tài Bạch (11)
        { palace: 'Tài Bạch', branch: 'Ngọ', majors: [star('Tử Vi', true, 'Miếu')], section: '12.1', snippet: /dồi dào/i },
        { palace: 'Tài Bạch', branch: 'Dần', majors: [star('Liêm Trinh', true, 'Vượng')], section: '12.2', snippet: /cạnh tranh cao/i },
        { palace: 'Tài Bạch', branch: 'Thìn', majors: [star('Liêm Trinh', true, 'Miếu'), star('Thiên Phủ', true, 'Vượng')], section: '12.2', snippet: /giữ của bài bản/i },
        { palace: 'Tài Bạch', branch: 'Dần', majors: [star('Thiên Đồng', true, 'Miếu'), star('Thiên Lương', true, 'Vượng')], section: '12.3', snippet: /kinh doanh/i },
        { palace: 'Tài Bạch', branch: 'Tỵ', majors: [star('Vũ Khúc', true, 'Hãm'), star('Phá Quân', true, 'Hãm')], section: '12.4', snippet: /luân chuyển nhanh/i },
        { palace: 'Tài Bạch', branch: 'Tỵ', majors: [star('Thái Dương', true, 'Miếu')], section: '12.5', snippet: /nguồn thu minh bạch/i },
        { palace: 'Tài Bạch', branch: 'Ngọ', majors: [star('Thiên Cơ', true, 'Đắc')], section: '12.6', snippet: /tư duy linh hoạt/i },
        { palace: 'Tài Bạch', branch: 'Tỵ', majors: [star('Thiên Phủ', true, 'Đắc')], section: '12.7', snippet: /giữ của chặt chẽ/i, extraBlocker: 'Thiên Không' },
        { palace: 'Tài Bạch', branch: 'Dậu', majors: [star('Thái Âm', true, 'Miếu')], section: '12.8', snippet: /kiếm tiền và tích lũy/i },
        { palace: 'Tài Bạch', branch: 'Hợi', majors: [star('Thiên Lương', true, 'Hãm')], section: '12.12', snippet: /kỷ luật ngân sách/i },
        { palace: 'Tài Bạch', branch: 'Ngọ', majors: [star('Phá Quân', true, 'Miếu')], section: '12.14', snippet: /quyết liệt/i },
        { palace: 'Tài Bạch', branch: 'Dần', majors: [star('Liêm Trinh', true, 'Vượng')], minors: [star('Lộc Tồn', false, 'Miếu'), star('Thiên Mã', false, 'Đắc')], section: '12.39', snippet: /thương mại/i, extraBlocker: 'Đại Hao' },
      ];

      for (const c of checks) {
        const b = baseBundle();
        resetPalace(b, c.palace, c.branch, c.majors, c.minors ?? []);
        const hit = wealthSourceReadings(b).find((n) => n.palace === c.palace && n.section === c.section);
        expect(hit, `${c.palace} ${c.section} @ ${c.branch}`).toBeDefined();
        expect(hit!.reading).toMatch(c.snippet);
        expect(`${hit!.reading} ${hit!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);

        const blocked = structuredClone(b);
        const pal = getPalace(blocked, c.palace);
        if (c.extraBlocker) pal.minorStars.push(star(c.extraBlocker, false, null));
        else pal.tuanTrung = true;
        expect(wealthSourceReadings(blocked).some((n) => n.palace === c.palace && n.section === c.section)).toBe(false);
      }

      // Special flip: Nhật–Nguyệt Sửu Tài Bạch + Hóa Kỵ triggers 12.5 ngoại lệ đảo chiều (NOT 12.23 tán tài)
      const nnKy = baseBundle();
      resetPalace(
        nnKy,
        'Tài Bạch',
        'Sửu',
        [star('Thái Dương', true, 'Đắc'), star('Thái Âm', true, 'Đắc')],
        [star('Hóa Kỵ', false, 'Đắc')],
      );
      const nnNotes = wealthSourceReadings(nnKy);
      expect(nnNotes.find((n) => n.section === '12.5')?.reading).toContain('Ngoại lệ đảo chiều');
      expect(nnNotes.some((n) => n.section === '12.23')).toBe(false);

      // Rejected combos stay OFF: Liêm–Tham Tỵ (12.2), Đồng–Cự Sửu (12.3), Đẩu Quân Điền Trạch (7.31)
      const rej = baseBundle();
      resetPalace(rej, 'Tài Bạch', 'Tỵ', [star('Liêm Trinh', true, 'Hãm'), star('Tham Lang', true, 'Hãm')]);
      resetPalace(rej, 'Điền Trạch', 'Dần', [star('Tử Vi', true, 'Miếu'), star('Thiên Phủ', true, 'Miếu')], [star('Đẩu Quân', false, null)]);
      expect(wealthSourceReadings(rej).some((n) => n.section === '12.2' || n.section === '7.31')).toBe(false);
    });
  });

  describe('3) Quan Lộc (21 rules) & Phu Thê (17 rules) + cross-chapter isolation', () => {
    it('covers all 21 Quan Lộc and all 17 Phu Thê expansion rules with counterfactual flips & isolation', () => {
      const checks: Array<{
        palace: 'Quan Lộc' | 'Phu Thê';
        branch: string;
        majors: WebStarViewModel[];
        minors?: WebStarViewModel[];
        section: string;
        snippet: RegExp;
        tamPhuongStars?: string[];
      }> = [
        // Quan Lộc (21)
        { palace: 'Quan Lộc', branch: 'Dần', majors: [star('Liêm Trinh', true, 'Vượng')], section: '8.2', snippet: /kỷ luật/i },
        { palace: 'Quan Lộc', branch: 'Thìn', majors: [star('Liêm Trinh', true, 'Miếu'), star('Thiên Phủ', true, 'Vượng')], section: '8.2', snippet: /nguồn lực bền vững/i },
        { palace: 'Quan Lộc', branch: 'Mão', majors: [star('Liêm Trinh', true, 'Hãm'), star('Phá Quân', true, 'Hãm')], section: '8.2', snippet: /kỹ thuật chuyên môn/i },
        { palace: 'Quan Lộc', branch: 'Mão', majors: [star('Thiên Đồng', true, 'Đắc')], section: '8.3', snippet: /linh hoạt/i },
        { palace: 'Quan Lộc', branch: 'Dậu', majors: [star('Thiên Đồng', true, 'Hãm')], section: '8.3', snippet: /đến muộn/i },
        { palace: 'Quan Lộc', branch: 'Thìn', majors: [star('Thiên Đồng', true, 'Hãm')], section: '8.3', snippet: /di chuyển cao/i },
        { palace: 'Quan Lộc', branch: 'Tý', majors: [star('Thiên Đồng', true, 'Vượng'), star('Thái Âm', true, 'Vượng')], section: '8.3', snippet: /tham mưu/i },
        { palace: 'Quan Lộc', branch: 'Ngọ', majors: [star('Thiên Đồng', true, 'Hãm'), star('Thái Âm', true, 'Hãm')], section: '8.3', snippet: /kinh doanh thương mại/i },
        { palace: 'Quan Lộc', branch: 'Dần', majors: [star('Thiên Đồng', true, 'Miếu'), star('Thiên Lương', true, 'Vượng')], section: '8.3', snippet: /đào tạo/i },
        { palace: 'Quan Lộc', branch: 'Sửu', majors: [star('Thiên Đồng', true, 'Hãm'), star('Cự Môn', true, 'Hãm')], section: '8.3', snippet: /người đi trước/i },
        { palace: 'Quan Lộc', branch: 'Tỵ', majors: [star('Vũ Khúc', true, 'Hãm'), star('Phá Quân', true, 'Hãm')], section: '8.4', snippet: /kinh doanh, thương mại/i },
        { palace: 'Quan Lộc', branch: 'Dần', majors: [star('Thái Dương', true, 'Vượng'), star('Cự Môn', true, 'Vượng')], section: '8.5', snippet: /pháp chế/i },
        { palace: 'Quan Lộc', branch: 'Thân', majors: [star('Thái Dương', true, 'Hãm'), star('Cự Môn', true, 'Đắc')], section: '8.5', snippet: /hậu vận/i },
        { palace: 'Quan Lộc', branch: 'Mão', majors: [star('Thái Dương', true, 'Vượng'), star('Thiên Lương', true, 'Vượng')], section: '8.5', snippet: /y dược/i },
        { palace: 'Quan Lộc', branch: 'Dậu', majors: [star('Thái Dương', true, 'Hãm'), star('Thiên Lương', true, 'Hãm')], section: '8.5', snippet: /gặp thời thường chậm/i },
        { palace: 'Quan Lộc', branch: 'Sửu', majors: [star('Thái Dương', true, 'Đắc'), star('Thái Âm', true, 'Đắc')], section: '8.5', snippet: /giai đoạn trẻ/i },
        { palace: 'Quan Lộc', branch: 'Dần', majors: [star('Thiên Cơ', true, 'Hãm'), star('Thái Âm', true, 'Hãm')], section: '8.6', snippet: /y khoa/i },
        { palace: 'Quan Lộc', branch: 'Ngọ', majors: [star('Thiên Lương', true, 'Miếu')], section: '8.12', snippet: /văn chức/i },
        { palace: 'Quan Lộc', branch: 'Hợi', majors: [star('Thiên Lương', true, 'Hãm')], section: '8.12', snippet: /lưu động/i },
        { palace: 'Quan Lộc', branch: 'Hợi', majors: [star('Tham Lang', true, 'Hãm')], minors: [star('Văn Xương', false, 'Đắc')], section: '8.23', snippet: /làm dịu sắc thái/i },
        { palace: 'Quan Lộc', branch: 'Tý', majors: [star('Tử Vi', true, 'Bình')], minors: [star('Kình Dương', false, 'Đắc'), star('Lực Sĩ', false, null)], section: '8.32', snippet: /cấp trên ghi nhận/i },
        // Phu Thê (17)
        { palace: 'Phu Thê', branch: 'Mão', majors: [star('Tử Vi', true, 'Bình'), star('Tham Lang', true, 'Hãm')], section: '14.1', snippet: /ghen tuông/i },
        { palace: 'Phu Thê', branch: 'Thìn', majors: [star('Liêm Trinh', true, 'Miếu'), star('Thiên Phủ', true, 'Vượng')], section: '14.2', snippet: /cá tính mạnh/i },
        { palace: 'Phu Thê', branch: 'Mão', majors: [star('Liêm Trinh', true, 'Hãm'), star('Phá Quân', true, 'Hãm')], section: '14.2', snippet: /khoảng cách địa lý/i },
        { palace: 'Phu Thê', branch: 'Dậu', majors: [star('Thiên Đồng', true, 'Hãm')], section: '14.3', snippet: /xa cách nhau/i },
        { palace: 'Phu Thê', branch: 'Tỵ', majors: [star('Thiên Đồng', true, 'Đắc')], section: '14.3', snippet: /bén duyên nhanh/i },
        { palace: 'Phu Thê', branch: 'Dần', majors: [star('Thiên Đồng', true, 'Miếu'), star('Thiên Lương', true, 'Vượng')], section: '14.3', snippet: /quen biết sẵn có/i },
        { palace: 'Phu Thê', branch: 'Tý', majors: [star('Thiên Đồng', true, 'Vượng'), star('Thái Âm', true, 'Vượng')], section: '14.3', snippet: /gắn kết tự nhiên/i },
        { palace: 'Phu Thê', branch: 'Ngọ', majors: [star('Thiên Đồng', true, 'Hãm'), star('Thái Âm', true, 'Hãm')], section: '14.3', snippet: /chậm nhịp lập gia đình/i },
        { palace: 'Phu Thê', branch: 'Sửu', majors: [star('Thiên Đồng', true, 'Hãm'), star('Cự Môn', true, 'Hãm')], section: '14.3', snippet: /sắc sảo/i },
        { palace: 'Phu Thê', branch: 'Dần', majors: [star('Thái Dương', true, 'Vượng'), star('Cự Môn', true, 'Vượng')], section: '14.5', snippet: /bất đồng quan điểm/i },
        { palace: 'Phu Thê', branch: 'Thân', majors: [star('Thái Dương', true, 'Hãm'), star('Cự Môn', true, 'Đắc')], section: '14.5', snippet: /chậm nhịp tiến tới/i },
        { palace: 'Phu Thê', branch: 'Mão', majors: [star('Thái Dương', true, 'Vượng'), star('Thiên Lương', true, 'Vượng')], section: '14.12', snippet: /hòa hợp/i },
        { palace: 'Phu Thê', branch: 'Dậu', majors: [star('Thái Dương', true, 'Hãm'), star('Thiên Lương', true, 'Hãm')], section: '14.12', snippet: /chậm nhịp tìm hiểu/i },
        { palace: 'Phu Thê', branch: 'Thân', majors: [star('Thiên Cơ', true, 'Vượng'), star('Thái Âm', true, 'Vượng')], section: '14.6', snippet: /tương xứng về năng lực/i },
        { palace: 'Phu Thê', branch: 'Dần', majors: [star('Thiên Cơ', true, 'Hãm'), star('Thái Âm', true, 'Hãm')], section: '14.6', snippet: /trở ngại/i },
        { palace: 'Phu Thê', branch: 'Tý', majors: [star('Cự Môn', true, 'Vượng')], section: '14.36', snippet: /đồng điệu/i, tamPhuongStars: ['Hỏa Tinh', 'Linh Tinh'] },
        { palace: 'Phu Thê', branch: 'Dần', majors: [star('Liêm Trinh', true, 'Vượng', 'Hóa Lộc')], minors: [star('Thiên Mã', false, 'Đắc'), star('Thanh Long', false, null)], section: '14.48', snippet: /môi trường xa/i },
      ];

      for (const c of checks) {
        const b = baseBundle();
        const pal = resetPalace(b, c.palace, c.branch, c.majors, c.minors ?? []);
        if (c.tamPhuongStars) {
          const opp = b.activeSheet.palacesByBranch.find((p) => p.branchIndex === (pal.branchIndex + 6) % 12)!;
          opp.minorStars = [...opp.minorStars, ...c.tamPhuongStars.map((n) => star(n, false, 'Đắc'))];
        }
        const hit = careerRelationshipSourceReadings(b).find((n) => n.palace === c.palace && n.section === c.section);
        expect(hit, `${c.palace} ${c.section} @ ${c.branch}`).toBeDefined();
        expect(hit!.meaning).toMatch(c.snippet);
        expect(`${hit!.meaning} ${hit!.practicalCueVi ?? ''} ${hit!.flipConditionVi}`).not.toMatch(FORBIDDEN_PROSE_RE);
      }

      // Special counterfactual: II.8.5 Nhật–Nguyệt Sửu flips text cleanly on Tuần/Triệt, while Phu Thê DOM stays byte-identical
      const bNn = baseBundle();
      resetPalace(bNn, 'Quan Lộc', 'Sửu', [star('Thái Dương', true, 'Đắc'), star('Thái Âm', true, 'Đắc')]);
      show(bNn);
      const baseLoveDom = screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '';
      const plain85 = screen.getByTestId('career-relationship-source-8.5').textContent ?? '';
      expect(plain85).toContain('giai đoạn trẻ dễ lận đận');
      cleanup();

      const bNnTuan = structuredClone(bNn);
      getPalace(bNnTuan, 'Quan Lộc').tuanTrung = true;
      show(bNnTuan);
      const flip85 = screen.getByTestId('career-relationship-source-8.5').textContent ?? '';
      expect(flip85).toContain('Ngoại lệ đảo chiều mục 8.5');
      expect(screen.getByTestId('continuous-chapter-tinh-cam').textContent ?? '').toBe(baseLoveDom);
      cleanup();

      // Print-error guards: Cơ–Nguyệt Thân at Quan Lộc (8.6) and Thiên Đồng Hợi at Phu Thê (14.3) stay OFF
      const guard = baseBundle();
      resetPalace(guard, 'Quan Lộc', 'Thân', [star('Thiên Cơ', true, 'Vượng'), star('Thái Âm', true, 'Vượng')]);
      resetPalace(guard, 'Phu Thê', 'Hợi', [star('Thiên Đồng', true, 'Đắc')]);
      expect(careerRelationshipSourceReadings(guard).some((n) => (n.palace === 'Quan Lộc' && n.section === '8.6') || (n.palace === 'Phu Thê' && n.section === '14.3'))).toBe(false);
    });
  });

  describe('4) Theo năm (22 rules III.3.2.*) + strict absence of III.3.2.16–18, II.11, and annualScopeReading parity', () => {
    function makeAnnualBundle(
      branchVi: string,
      majors: WebStarViewModel[],
      minors: WebStarViewModel[] = [],
      extraSetup?: (b: WebFullBundle, tieu: WebPalaceViewModel) => void,
    ): WebFullBundle {
      const b = baseBundle();
      const tieuIdx = b.activeSheet.luuNienSummary!.tieuHanPalaceBranch;
      const daiIdx = b.activeSheet.luuNienSummary!.activeDaiHanPalaceBranch!;
      // Make Đại hạn & Tiểu hạn point to the same controlled palace so only our case is evaluated
      for (const p of b.activeSheet.palacesByBranch) {
        p.tuanTrung = false;
        p.trietLo = false;
        p.minorStars = [];
        p.majorStars = [];
        p.voChinhDieu = true;
        p.tamKhongTypes = [];
        p.luuDongTinh = [];
        p.trangSinhLabel = 'Tràng Sinh';
        p.thaiTueLabel = '';
      }
      const tieu = b.activeSheet.palacesByBranch.find((p) => p.branchIndex === tieuIdx)!;
      const targetIdx = BRANCH_TO_IDX[branchVi]!;
      if (targetIdx !== tieuIdx) {
        const occ = b.activeSheet.palacesByBranch.find((p) => p.branchIndex === targetIdx)!;
        occ.branchIndex = tieuIdx;
        occ.branchVi = tieu.branchVi;
        tieu.branchIndex = targetIdx;
        tieu.branchVi = branchVi;
      }
      b.activeSheet.luuNienSummary!.tieuHanPalaceBranch = targetIdx;
      b.activeSheet.luuNienSummary!.activeDaiHanPalaceBranch = targetIdx;
      // Preserve valid daiIdx reference if needed
      void daiIdx;
      tieu.majorStars = majors;
      tieu.minorStars = minors;
      tieu.voChinhDieu = majors.length === 0;
      extraSetup?.(b, tieu);
      return b;
    }

    it('covers all 22 Part III annual rules, respects ring/Tam Không/sat blockers, keeps annualScopeReading identical, and never emits III.3.2.16–18', () => {
      const annualChecks: Array<{
        label: string;
        branch: string;
        majors: WebStarViewModel[];
        minors?: WebStarViewModel[];
        section: string;
        snippet: RegExp;
        extraSetup?: (b: WebFullBundle, p: WebPalaceViewModel) => void;
        blockFn: (p: WebPalaceViewModel) => void;
      }> = [
        { label: 'III.3.2.1 Tử Vi giảm lực Mão', branch: 'Mão', majors: [star('Tử Vi', true, 'Bình')], section: 'III.3.2.1', snippet: /tiết chế/i, blockFn: (p) => { p.minorStars.push(star('Thiên Không', false, null)); } },
        {
          label: 'III.3.2.1 Tử Vi hội Khôi–Việt', branch: 'Ngọ', majors: [star('Tử Vi', true, 'Miếu')], section: 'III.3.2.1', snippet: /Thiên Khôi và Thiên Việt/i,
          extraSetup: (b, p) => {
            b.activeSheet.palacesByBranch.find((x) => x.branchIndex === (p.branchIndex + 4) % 12)!.minorStars.push(star('Thiên Khôi', false, 'Đắc'));
            b.activeSheet.palacesByBranch.find((x) => x.branchIndex === (p.branchIndex + 8) % 12)!.minorStars.push(star('Thiên Việt', false, 'Đắc'));
          },
          blockFn: (p) => { p.tuanTrung = true; },
        },
        { label: 'III.3.2.3 Thiên Đồng sáng', branch: 'Dần', majors: [star('Thiên Đồng', true, 'Miếu')], section: 'III.3.2.3', snippet: /hanh thông/i, blockFn: (p) => { p.minorStars.push(star('Hóa Kỵ', false, null)); } },
        { label: 'III.3.2.3 Thiên Đồng Hãm', branch: 'Ngọ', majors: [star('Thiên Đồng', true, 'Hãm')], section: 'III.3.2.3', snippet: /ban đầu thuận lợi/i, blockFn: (p) => { p.trietLo = true; } },
        { label: 'III.3.2.4 Vũ Khúc sáng', branch: 'Thìn', majors: [star('Vũ Khúc', true, 'Miếu')], section: 'III.3.2.4', snippet: /nửa đầu/i, blockFn: (p) => { p.minorStars.push(star('Kình Dương', false, null)); } },
        { label: 'III.3.2.5 Thái Dương sáng', branch: 'Tỵ', majors: [star('Thái Dương', true, 'Miếu')], section: 'III.3.2.5', snippet: /mở rộng uy tín/i, blockFn: (p) => { p.minorStars.push(star('Long Trì', false, null)); } },
        { label: 'III.3.2.6 Thiên Cơ sáng', branch: 'Thìn', majors: [star('Thiên Cơ', true, 'Miếu')], section: 'III.3.2.6', snippet: /điều phối công việc/i, blockFn: (p) => { p.minorStars.push(star('Tang Môn', false, null)); } },
        { label: 'III.3.2.7 Thiên Phủ sạch Tam Không', branch: 'Tỵ', majors: [star('Thiên Phủ', true, 'Đắc')], section: 'III.3.2.7', snippet: /kho tài lộc/i, blockFn: (p) => { p.tamKhongTypes = ['Thiên Không']; } },
        { label: 'III.3.2.8 Thái Âm sáng', branch: 'Dậu', majors: [star('Thái Âm', true, 'Miếu')], section: 'III.3.2.8', snippet: /nhà đất/i, blockFn: (p) => { p.minorStars.push(star('Thiên Hình', false, null)); } },
        { label: 'III.3.2.9 Tham Lang sáng', branch: 'Thìn', majors: [star('Tham Lang', true, 'Vượng')], section: 'III.3.2.9', snippet: /Tứ Mộ/i, blockFn: (p) => { p.minorStars.push(star('Bạch Hổ', false, null)); } },
        { label: 'III.3.2.10 Cự Môn sáng Hợi+Lộc', branch: 'Hợi', majors: [star('Cự Môn', true, 'Đắc', 'Hóa Lộc')], section: 'III.3.2.10', snippet: /chi Hợi gặp Lộc/i, blockFn: (p) => { p.minorStars.push(star('Tang Môn', false, null)); } },
        { label: 'III.3.2.12 Thiên Lương sáng', branch: 'Ngọ', majors: [star('Thiên Lương', true, 'Miếu')], section: 'III.3.2.12', snippet: /che chở/i, blockFn: (p) => { p.tuanTrung = true; } },
        { label: 'III.3.2.14 Phá Quân sáng', branch: 'Tý', majors: [star('Phá Quân', true, 'Miếu')], section: 'III.3.2.14', snippet: /đổi mới/i, blockFn: (p) => { p.minorStars.push(star('Phục Binh', false, null)); } },
        { label: 'III.3.2.20 Lộc Tồn sạch', branch: 'Dần', majors: [], minors: [star('Lộc Tồn', false, 'Miếu')], section: 'III.3.2.20', snippet: /dòng tiền/i, blockFn: (p) => { p.minorStars.push(star('Thái Tuế', false, null)); } },
        { label: 'III.3.2.22 Văn Xương Đắc (Mộc Dục blocks)', branch: 'Thìn', majors: [], minors: [star('Văn Xương', false, 'Đắc')], section: 'III.3.2.22', snippet: /thi cử/i, blockFn: (p) => { p.trangSinhLabel = 'Mộc Dục'; } },
        { label: 'III.3.2.25 Hóa Lộc sạch', branch: 'Mão', majors: [star('Liêm Trinh', true, 'Hãm', 'Hóa Lộc')], section: 'III.3.2.25', snippet: /giảm nhẹ vướng mắc/i, blockFn: (p) => { p.minorStars.push(star('Địa Kiếp', false, null)); } },
        { label: 'III.3.2.27 Hóa Khoa sạch', branch: 'Mão', majors: [star('Vũ Khúc', true, 'Đắc', 'Hóa Khoa')], section: 'III.3.2.27', snippet: /học vấn/i, blockFn: (p) => { p.trietLo = true; } },
        {
          label: 'III.3.2.34 Long Trì–Phượng Các xung chiếu (Thai blocks)', branch: 'Tý', majors: [], minors: [star('Long Trì', false, null)], section: 'III.3.2.34', snippet: /tin vui trong nhà/i,
          extraSetup: (b, p) => {
            b.activeSheet.palacesByBranch.find((x) => x.branchIndex === (p.branchIndex + 6) % 12)!.minorStars.push(star('Phượng Các', false, null));
          },
          blockFn: (p) => { p.trangSinhLabel = 'Thai'; },
        },
        {
          label: 'III.3.2.38 Tam Thai–Bát Tọa tam phương', branch: 'Tý', majors: [], minors: [star('Tam Thai', false, null)], section: 'III.3.2.38', snippet: /vị thế/i,
          extraSetup: (b, p) => {
            b.activeSheet.palacesByBranch.find((x) => x.branchIndex === (p.branchIndex + 4) % 12)!.minorStars.push(star('Bát Tọa', false, null));
          },
          blockFn: (p) => { p.minorStars.push(star('Đà La', false, null)); },
        },
        { label: 'III.3.2.43 Thiên Mã sạch (Tuyệt blocks)', branch: 'Dần', majors: [], minors: [star('Thiên Mã', false, 'Đắc')], section: 'III.3.2.43', snippet: /dịch chuyển/i, blockFn: (p) => { p.trangSinhLabel = 'Tuyệt'; } },
        {
          label: 'III.3.2.44 Thai Phụ–Phong Cáo tam hợp', branch: 'Dần', majors: [], minors: [star('Thai Phụ', false, null)], section: 'III.3.2.44', snippet: /bằng cấp/i,
          extraSetup: (b, p) => {
            b.activeSheet.palacesByBranch.find((x) => x.branchIndex === (p.branchIndex + 4) % 12)!.minorStars.push(star('Phong Cáo', false, null));
          },
          blockFn: (p) => { p.minorStars.push(star('Hỏa Tinh', false, null)); },
        },
        { label: 'III.3.2.45 Thiên Giải cư trực tiếp', branch: 'Mão', majors: [], minors: [star('Thiên Giải', false, null)], section: 'III.3.2.45', snippet: /hóa giải/i, blockFn: (p) => { p.tuanTrung = true; } },
      ];

      for (const c of annualChecks) {
        const b = makeAnnualBundle(c.branch, c.majors, c.minors ?? [], c.extraSetup);
        const scopeBefore = annualScopeReading(b)?.reading;
        const notes = annualFocusReadings(b);
        const hit = notes.find((n) => n.section === c.section);
        expect(hit, c.label).toBeDefined();
        expect(hit!.meaning).toMatch(c.snippet);
        expect(`${hit!.meaning} ${hit!.practicalCueVi ?? ''} ${hit!.flipConditionVi} ${hit!.source}`).not.toMatch(FORBIDDEN_PROSE_RE);

        const blocked = structuredClone(b);
        const target = blocked.activeSheet.palacesByBranch.find(
          (p) => p.branchIndex === blocked.activeSheet.luuNienSummary!.tieuHanPalaceBranch,
        )!;
        c.blockFn(target);
        expect(annualFocusReadings(blocked).some((n) => n.section === c.section), `${c.label} blocked`).toBe(false);
        expect(annualScopeReading(blocked)?.reading).toBe(scopeBefore);

        // Unknown hour & non-nam-phai abstain completely
        const noHour = structuredClone(b);
        noHour.effectiveShichenBranch = null;
        expect(annualFocusReadings(noHour)).toEqual([]);

        const toanThu = structuredClone(b);
        toanThu.activeSheet.silo = 'toan-thu';
        expect(annualFocusReadings(toanThu)).toEqual([]);
      }

      // Giải Thần (III.3.2.46) MUST NOT trigger III.3.2.45, and Thiên Lương Hãm MUST NOT trigger III.3.2.12 (only structural III.2.2 layering applies)
      const giaiThan = makeAnnualBundle('Hợi', [star('Thiên Lương', true, 'Hãm')], [star('Giải Thần', false, null)]);
      expect(annualFocusReadings(giaiThan).filter((n) => n.section !== 'III.2.2')).toEqual([]);
    });
  });
});
