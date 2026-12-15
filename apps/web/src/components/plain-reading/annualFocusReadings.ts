import type { WebFullBundle, WebPalaceViewModel } from '../../types/viewModels';
import {
  describePalacePlacement,
  formatBrightnessVi,
  type GroundedReadingNote,
} from './groundedNote';

const BRIGHT = new Set(['M', 'V', 'D', 'Miếu', 'Vượng', 'Đắc', 'Miếu địa', 'Vượng địa', 'Đắc địa']);
const DIM = new Set(['H', 'Hãm', 'Hãm địa']);
const SAT_BLOCKERS = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Hóa Kỵ',
]);

export interface AnnualFocusNote extends GroundedReadingNote {
  scopeLabelVi: string;
  targetYear: number;
}

function hasResident(palace: WebPalaceViewModel, name: string): boolean {
  return [...palace.majorStars, ...palace.minorStars].some((s) => s.name === name);
}

function isClearOfSat(palace: WebPalaceViewModel): boolean {
  return !palace.tuanTrung && !palace.trietLo &&
    ![...palace.majorStars, ...palace.minorStars].some(
      (s) => SAT_BLOCKERS.has(s.name) || s.sihuaTransform === 'Hóa Kỵ',
    );
}

/**
 * Sibling Part III decade/annual focus-star readings (III.3.2.11 Thiên Tướng, III.3.2.13 Thất Sát bright).
 * Never alters annualScopeReading() and never wires missing III.3.2.16–18 or blocked Hãm Thất Sát clauses.
 */
export function annualFocusReadings(bundle: WebFullBundle): AnnualFocusNote[] {
  const sheet = bundle.activeSheet;
  const year = sheet.luuNienSummary;
  if (!sheet || sheet.silo !== 'nam-phai' || sheet.isInvariantMasked ||
      bundle.effectiveShichenBranch == null || bundle.expertReport?.mode === 'INVARIANT_ONLY' ||
      !year || !Number.isInteger(year.targetYear) || year.activeDaiHanPalaceBranch == null) {
    return [];
  }

  const palaces = sheet.palacesByBranch;
  const decade = palaces.find((p) => p.branchIndex === year.activeDaiHanPalaceBranch);
  const annual = palaces.find((p) => p.branchIndex === year.tieuHanPalaceBranch);
  if (!decade || !annual) return [];

  const targets: Array<{ scopeLabelVi: string; palace: WebPalaceViewModel }> =
    decade.branchIndex === annual.branchIndex
      ? [{ scopeLabelVi: `Đại hạn và Tiểu hạn năm ${year.targetYear}`, palace: annual }]
      : [
          { scopeLabelVi: `Đại hạn (nền 10 năm đang xét năm ${year.targetYear})`, palace: decade },
          { scopeLabelVi: `Tiểu hạn năm ${year.targetYear}`, palace: annual },
        ];

  const out: AnnualFocusNote[] = [];

  for (const { scopeLabelVi, palace } of targets) {
    if (palace.voChinhDieu || !isClearOfSat(palace)) continue;

    const tt = palace.majorStars.find((s) => s.name === 'Thiên Tướng');
    if (tt && !(hasResident(palace, 'Thiên Khôi') && hasResident(palace, 'Thiên Hình'))) {
      const brRaw = tt.brightness ?? '';
      const brVi = formatBrightnessVi(tt.brightness);
      if (BRIGHT.has(brRaw)) {
        out.push({
          scopeLabelVi,
          targetYear: year.targetYear,
          term: 'Thiên Tướng',
          section: 'III.3.2.11',
          palace: palace.palaceName,
          condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Thiên Tướng độ ${brVi}`,
          placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, ['Thiên Tướng'])}`,
          flipConditionVi: 'Điều kiện làm đổi lời luận: nếu cung nhập hạn gặp Tuần, Triệt (cũng làm đổi nhịp nửa đầu/nửa sau theo mục III.3.1), Kình Dương, Đà La, Hỏa/Linh, Địa Không/Địa Kiếp, Hóa Kỵ hoặc bộ Thiên Khôi – Thiên Hình đồng cung thì cách đọc này bị chặn; vị trí Hãm tại Mão/Dậu đổi sắc thái; không áp dụng khi sao chỉ là sao mượn, thiếu giờ sinh hoặc đổi phái.',
          meaning: 'Thiên Tướng (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh và Tuần/Triệt: nguồn nhận xét thuận nhịp cho việc mưu sự trong phạm vi cung nhập hạn, tác động rõ nét hơn về nửa sau giai đoạn (mục III.3.1). Đây là diễn ý tham khảo, không bảo đảm kết quả hay tài lộc.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.11, 2.1 và 3.1; đối chiếu độ sáng tại phần II mục 3.11.',
        });
      } else if (DIM.has(brRaw) && ['Mão', 'Dậu'].includes(palace.branchVi)) {
        out.push({
          scopeLabelVi,
          targetYear: year.targetYear,
          term: 'Thiên Tướng',
          section: 'III.3.2.11',
          palace: palace.palaceName,
          condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Thiên Tướng độ Hãm`,
          placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, ['Thiên Tướng'])}`,
          flipConditionVi: 'Điều kiện làm đổi lời luận: nếu Thiên Tướng Hãm nhập hạn gặp thêm sát tinh (Kình/Đà/Hỏa/Linh/Không/Kiếp), Hóa Kỵ, Tuần/Triệt hoặc bộ Thiên Khôi – Thiên Hình thì mức trở ngại đổi hẳn nên quy tắc này bị chặn; khác với vị trí Miếu/Vượng/Đắc; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
          meaning: 'Thiên Tướng ở vị trí Hãm khi nhập hạn nhưng chưa gặp sát tinh, Tuần/Triệt hay Khôi–Hình đồng cung: nguồn nhận xét không đáng lo ngại khi giữ nhịp thận trọng trong phạm vi cung nhập hạn (Nam Đẩu tinh thường rõ hơn về nửa sau giai đoạn theo mục III.3.1). Đây là diễn ý có điều kiện, không dự báo biến cố.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.11, 2.1 và 3.1; đối chiếu độ Hãm tại phần II mục 3.11.',
        });
      }
    }

    const ts = palace.majorStars.find((s) => s.name === 'Thất Sát');
    if (
      ts &&
      BRIGHT.has(ts.brightness ?? '') &&
      !hasResident(palace, 'Đại Hao') &&
      !hasResident(palace, 'Tiểu Hao') &&
      !hasResident(palace, 'Thiên Hình')
    ) {
      const brVi = formatBrightnessVi(ts.brightness);
      const danThanNote = ['Dần', 'Thân'].includes(palace.branchVi)
        ? ' Tại vị trí Dần/Thân, nguồn nhấn thêm tiến độ xử lý việc trọng tâm có phần nhanh hơn.'
        : '';
      out.push({
        scopeLabelVi,
        targetYear: year.targetYear,
        term: 'Thất Sát',
        section: 'III.3.2.13',
        palace: palace.palaceName,
        condition: `${scopeLabelVi} nhập cung ${palace.palaceName} (${palace.branchVi}) có Thất Sát độ ${brVi}`,
        placementVi: `${scopeLabelVi} — ${describePalacePlacement(palace, ['Thất Sát'])}`,
        flipConditionVi: 'Điều kiện làm đổi lời luận: chỉ áp dụng khi Thất Sát ở vị trí sáng (Miếu/Vượng/Đắc); vị trí Hãm (Mão/Dậu/Thìn/Tuất) bị chặn không diễn giải; đồng thời bị chặn nếu cung nhập hạn có Kình Dương, Đà La, Hỏa/Linh, Địa Không/Địa Kiếp, Hóa Kỵ, Đại/Tiểu Hao, Thiên Hình hoặc Tuần/Triệt; không áp dụng cho sao mượn, thiếu giờ sinh hoặc đổi phái.',
        meaning: `Thất Sát (Nam Đẩu tinh) ở vị trí sáng khi nhập hạn, sạch sát tinh, Song Hao, Thiên Hình và Tuần/Triệt: nguồn nhận xét thuận cho việc giữ hòa khí và xử lý việc trọng tâm trong phạm vi cung nhập hạn, rõ nét hơn về nửa sau giai đoạn (mục III.3.1).${danThanNote} Đây là diễn ý tham khảo, không bảo đảm diễn biến xảy ra.`,
        source: 'Tử Vi Đẩu Số Tân Biên, phần III mục 3.2.13, 2.1 và 3.1; đối chiếu độ sáng tại phần II mục 3.13.',
      });
    }
  }

  return out;
}
