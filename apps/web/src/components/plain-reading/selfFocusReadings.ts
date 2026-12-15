import { matchDirectPairReading } from '../../../../../shared/pairReadings';
import type { WebFullBundle, WebPalaceViewModel } from '../../types/viewModels';
import {
  buildFlipCondition,
  describePalacePlacement,
  formatBrightnessVi,
  type GroundedReadingNote,
} from './groundedNote';

const BRIGHT = new Set(['M', 'V', 'D', 'Miếu', 'Vượng', 'Đắc', 'Miếu địa', 'Vượng địa', 'Đắc địa']);
const DIM = new Set(['H', 'Hãm', 'Hãm địa']);
const HOA_KY_DAC_BRANCHES = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);

function hasResident(palace: WebPalaceViewModel, name: string): boolean {
  return [...palace.majorStars, ...palace.minorStars].some((s) => s.name === name);
}

function isPalaceClear(palace: WebPalaceViewModel, extraBlockers: readonly string[] = []): boolean {
  return !palace.tuanTrung && !palace.trietLo &&
    ![...palace.majorStars, ...palace.minorStars].some(
      (s) =>
        s.name === 'Kình Dương' ||
        s.name === 'Hóa Kỵ' ||
        s.sihuaTransform === 'Hóa Kỵ' ||
        extraBlockers.includes(s.name),
    );
}

/**
 * Sibling focus-star and guarded pair readings for Mệnh (II.4.2.11, II.4.2.13, II.4.1.1)
 * and Phúc Đức (II.6.1.11, II.6.1.13, II.6.1.25, II.6.1.43, and reviewed pairReadings).
 * Kept separate from menhThanReading() and selfSourceReading() to preserve their exact contracts.
 */
export function selfFocusReadings(bundle: WebFullBundle): GroundedReadingNote[] {
  const sheet = bundle.activeSheet;
  if (!sheet || sheet.silo !== 'nam-phai' || sheet.isInvariantMasked ||
      bundle.effectiveShichenBranch == null || bundle.expertReport?.mode === 'INVARIANT_ONLY') {
    return [];
  }

  const out: GroundedReadingNote[] = [];
  const seen = new Set<string>();
  const push = (note: GroundedReadingNote) => {
    const key = `${note.palace}|${note.section}|${note.term}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(note);
    }
  };

  // 1. Mệnh focus stars (II.4.2.11 Thiên Tướng, II.4.2.13 Thất Sát) + Thân framing (II.4.1.1)
  const menh = sheet.palacesByBranch.find((p) => p.isMenh && p.palaceName === 'Mệnh');
  const than = sheet.palacesByBranch.find((p) => p.isThan);
  const thanCue = than
    ? than.palaceName === 'Mệnh'
      ? 'Thân đồng cung Mệnh: theo mục 4.1.1, khi xem giai đoạn từ 30 tuổi trở đi, nguồn vẫn tập trung ngay tại cung Mệnh.'
      : `Thân cư cung ${than.palaceName} (${than.branchVi}): theo mục 4.1.1, từ 30 tuổi trở đi cần xét thêm cung Thân nhưng vẫn giữ gốc cung Mệnh.`
    : undefined;

  if (menh && !menh.voChinhDieu && isPalaceClear(menh, ['Thiên Hình'])) {
    const tt = menh.majorStars.find((s) => s.name === 'Thiên Tướng');
    if (tt) {
      const brRaw = tt.brightness ?? '';
      const brVi = formatBrightnessVi(tt.brightness);
      if (BRIGHT.has(brRaw)) {
        push({
          term: 'Thiên Tướng',
          section: '4.2.11',
          palace: 'Mệnh',
          condition: `Thiên Tướng cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi}`,
          placementVi: describePalacePlacement(menh, ['Thiên Tướng']),
          flipConditionVi: buildFlipCondition('Thiên Tướng sáng (Miếu/Vượng/Đắc) khác với vị trí Hãm tại Mão/Dậu; đồng thời bị chặn hoặc đổi hướng nếu có Thiên Hình đồng cung'),
          practicalCueVi: thanCue,
          meaning: 'Nguồn mô tả khí chất thiên về đôn hậu, thẳng thắn, coi trọng chừng mực và hình thức; chuộng sự rõ ràng trong cách cư xử. Đây là diễn ý tính cách tham khảo, không gán nhãn cố định hay dự báo giàu sang, tuổi thọ.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.11 và 4.1.1; đối chiếu độ sáng tại mục 3.11.',
        });
      } else if (DIM.has(brRaw) && ['Mão', 'Dậu'].includes(menh.branchVi)) {
        push({
          term: 'Thiên Tướng',
          section: '4.2.11',
          palace: 'Mệnh',
          condition: `Thiên Tướng cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm`,
          placementVi: describePalacePlacement(menh, ['Thiên Tướng']),
          flipConditionVi: buildFlipCondition('Thiên Tướng Hãm tại Mão/Dậu khác với các vị trí Miếu/Vượng/Đắc; đồng thời bị chặn nếu có Thiên Hình đồng cung'),
          practicalCueVi: thanCue,
          meaning: 'Nguồn mô tả bản tính vẫn có nét đôn hậu nhưng dễ đam mê nhất thời và đôi lúc thiếu tính toán đường dài nếu không tự giữ kỷ luật. Đây là diễn ý có điều kiện, không dự báo cuộc đời.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.11 và 4.1.1; đối chiếu độ Hãm tại mục 3.11.',
        });
      }
    }

    const ts = menh.majorStars.find((s) => s.name === 'Thất Sát');
    if (ts) {
      const brRaw = ts.brightness ?? '';
      const brVi = formatBrightnessVi(ts.brightness);
      if (BRIGHT.has(brRaw)) {
        const posture = ['Dần', 'Thân'].includes(menh.branchVi)
          ? ' (tại Dần/Thân nguồn xếp thế Triều Đẩu)'
          : ['Tý', 'Ngọ'].includes(menh.branchVi)
            ? ' (tại Tý/Ngọ nguồn xếp thế Ngưỡng Đẩu)'
            : '';
        push({
          term: 'Thất Sát',
          section: '4.2.13',
          palace: 'Mệnh',
          condition: `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ ${brVi}`,
          placementVi: describePalacePlacement(menh, ['Thất Sát']),
          flipConditionVi: buildFlipCondition('Thất Sát Miếu/Vượng/Đắc khác với vị trí Hãm tại Mão/Dậu/Thìn/Tuất (riêng Mão/Dậu tuổi can Ất/Tân có nhánh giảm bất lợi); đồng thời bị chặn nếu có Thiên Hình đồng cung'),
          practicalCueVi: thanCue,
          meaning: `Nguồn mô tả khí chất can đảm, cương nghị, dám gánh việc khó nhưng nhịp đời thường có nhiều bước lên xuống mạnh${posture}. Đây là diễn ý tính cách tham khảo, không dự báo biến cố hay tuổi thọ.`,
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.13 và 4.1.1; đối chiếu độ sáng tại mục 3.13.',
        });
      } else if (DIM.has(brRaw) && ['Mão', 'Dậu', 'Thìn', 'Tuất'].includes(menh.branchVi)) {
        const lunarStem = bundle.temporal?.pillars?.lunarYearPillar?.stemVi ?? '';
        const isAtTanMaoDau = ['Mão', 'Dậu'].includes(menh.branchVi) && ['Ất', 'Tân'].includes(lunarStem);
        push({
          term: 'Thất Sát',
          section: '4.2.13',
          palace: 'Mệnh',
          condition: isAtTanMaoDau
            ? `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm, tuổi can ${lunarStem}`
            : `Thất Sát cư trực tiếp tại Mệnh ${menh.branchVi}, độ Hãm`,
          placementVi: describePalacePlacement(menh, ['Thất Sát']),
          flipConditionVi: buildFlipCondition(
            isAtTanMaoDau
              ? 'nhánh giảm bất lợi này chỉ áp dụng khi Thất Sát Hãm tại Mão/Dậu gặp tuổi can Ất hoặc Tân; ở can năm khác hoặc tại Thìn/Tuất sẽ đổi sang nhánh Hãm thông thường, và bị chặn nếu có Thiên Hình đồng cung'
              : 'tại Mão/Dậu nếu thuộc tuổi can Ất hoặc Tân thì nguồn ghi nhận yếu tố ứng hợp đỡ bất lợi hơn; khác hẳn các vị trí Miếu/Vượng/Đắc và bị chặn nếu có Thiên Hình đồng cung',
          ),
          practicalCueVi: thanCue,
          meaning: isAtTanMaoDau
            ? 'Nguồn lưu ý Thất Sát ở vị trí Hãm thường nhiều vất vả, nhưng riêng tại Mão/Dậu với tuổi can Ất hoặc Tân thì có yếu tố ứng hợp giúp giảm bớt phần bất lợi so với các can tuổi khác. Đây là diễn ý có điều kiện, không dự báo biến cố hay tuổi thọ.'
            : 'Nguồn lưu ý Thất Sát ở vị trí Hãm dễ tạo cảm giác vất vả, thiếu điểm tựa ổn định và phải tự xoay xở nhiều hơn so với các vị trí sáng. Đây là diễn ý tham khảo, không suy diễn tai họa hay số phận cố định.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 4.2.13 và 4.1.1; đối chiếu độ Hãm tại mục 3.13.',
        });
      }
    }
  }

  // 2. Phúc Đức focus stars (II.6.1.11, II.6.1.13), reviewed pairs, and Hóa Kỵ (II.6.1.43 vs II.6.1.25)
  const pd = sheet.palacesByBranch.find((p) => p.palaceName === 'Phúc Đức');
  if (pd) {
    const pdMajors = pd.majorStars;
    const pdNames = new Set(pdMajors.map((s) => s.name));

    if (!pd.voChinhDieu && isPalaceClear(pd)) {
      // II.6.1.11 Thiên Tướng
      if (pdMajors.length === 1 && pdMajors[0]?.name === 'Thiên Tướng') {
        const br = formatBrightnessVi(pdMajors[0].brightness);
        if (['Tỵ', 'Hợi', 'Sửu', 'Mùi'].includes(pd.branchVi) && br === 'Đắc') {
          push({
            term: 'Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Thiên Tướng đơn thủ tại Phúc Đức ${pd.branchVi}, độ Đắc`,
            placementVi: describePalacePlacement(pd, ['Thiên Tướng']),
            flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Tỵ/Hợi/Sửu/Mùi (Đắc) khác với Mão/Dậu (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn mô tả nền tinh thần và không khí họ hàng tương đối yên ổn, có điểm tựa để giữ sự bình tâm. Đây là diễn ý tham khảo, không dự báo tuổi thọ hay kết cục.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11; đối chiếu độ Đắc tại mục 3.11.',
          });
        } else if (['Mão', 'Dậu'].includes(pd.branchVi) && br === 'Hãm') {
          push({
            term: 'Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Thiên Tướng đơn thủ tại Phúc Đức ${pd.branchVi}, độ Hãm`,
            placementVi: describePalacePlacement(pd, ['Thiên Tướng']),
            flipConditionVi: buildFlipCondition('Thiên Tướng đơn thủ tại Mão/Dậu (Hãm) khác với Tỵ/Hợi/Sửu/Mùi (Đắc) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn lưu ý giai đoạn đầu dễ có trắc trở hoặc kém yên tâm về nền tinh thần, về sau có xu hướng thuận ổn hơn. Đây là diễn ý có điều kiện, không dự báo cố định.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11; đối chiếu độ Hãm tại mục 3.11.',
          });
        }
      } else if (pdMajors.length === 2 && pdNames.has('Thiên Tướng')) {
        if (pdNames.has('Liêm Trinh') && ['Tý', 'Ngọ'].includes(pd.branchVi)) {
          push({
            term: 'Liêm Trinh – Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Liêm Trinh và Thiên Tướng đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, ['Liêm Trinh', 'Thiên Tướng']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Liêm Trinh và Thiên Tướng cùng cư trực tiếp tại Tý/Ngọ; khác với đơn thủ hay cặp Tử–Tướng, Vũ–Tướng'),
            meaning: 'Nguồn lưu ý đời sống tinh thần dễ vướng bận lo toan và khó giữ nhịp nhàn tĩnh nếu ôm nhiều việc cùng lúc. Đây là diễn ý tham khảo, không gán nhãn cố định.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11.',
          });
        } else if (pdNames.has('Vũ Khúc') && ['Dần', 'Thân'].includes(pd.branchVi)) {
          push({
            term: 'Vũ Khúc – Thiên Tướng',
            section: '6.1.11',
            palace: 'Phúc Đức',
            condition: `Vũ Khúc và Thiên Tướng đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, ['Vũ Khúc', 'Thiên Tướng']),
            flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thiên Tướng cùng cư trực tiếp tại Dần/Thân; khác với đơn thủ hay cặp Tử–Tướng, Liêm–Tướng'),
            meaning: 'Nguồn ghi nhận nền tảng gia đình và đời sống tinh thần có chỗ dựa thực tế, dễ duy trì nhịp sinh hoạt ngăn nắp. Đây là diễn ý tham khảo, không bảo đảm vật chất hay tuổi thọ.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.11.',
          });
        }
      }

      // II.6.1.13 Thất Sát (skip Tử–Sát Tỵ/Hợi already in selfSourceReading 6.1.1; Liêm–Sát uses pairReadings 6.1.2 below)
      if (pdMajors.length === 1 && pdMajors[0]?.name === 'Thất Sát') {
        const br = formatBrightnessVi(pdMajors[0].brightness);
        if (['Dần', 'Thân'].includes(pd.branchVi) && br === 'Miếu') {
          push({
            term: 'Thất Sát',
            section: '6.1.13',
            palace: 'Phúc Đức',
            condition: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Miếu`,
            placementVi: describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Dần/Thân (Miếu) khác với Tý/Ngọ (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn nhấn vào xu hướng tự lập, dễ tạo chỗ đứng riêng khi đi xa quê hoặc rời môi trường quen thuộc; họ hàng thường sống phân tán hơn là ở gần nhau. Đây là diễn ý tham khảo.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Miếu tại mục 3.13.',
          });
        } else if (['Tý', 'Ngọ'].includes(pd.branchVi) && br === 'Miếu') {
          push({
            term: 'Thất Sát',
            section: '6.1.13',
            palace: 'Phúc Đức',
            condition: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Miếu`,
            placementVi: describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Tý/Ngọ (Miếu) khác với Dần/Thân (Miếu), Thìn/Tuất (Hãm) hoặc khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn mô tả thuận lợi và trắc trở dễ đan xen, khuynh hướng tự lập xa nhà rõ nét hơn là dựa vào nền sẵn có. Đây là diễn ý có điều kiện, không dự báo biến cố.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Miếu tại mục 3.13.',
          });
        } else if (['Thìn', 'Tuất'].includes(pd.branchVi) && br === 'Hãm') {
          push({
            term: 'Thất Sát',
            section: '6.1.13',
            palace: 'Phúc Đức',
            condition: `Thất Sát đơn thủ tại Phúc Đức ${pd.branchVi}, độ Hãm`,
            placementVi: describePalacePlacement(pd, ['Thất Sát']),
            flipConditionVi: buildFlipCondition('Thất Sát đơn thủ tại Thìn/Tuất (Hãm) nặng áp lực lo toan hơn Dần/Thân hay Tý/Ngọ (Miếu), và đổi hướng khi đồng cung Tử Vi, Liêm Trinh, Vũ Khúc'),
            meaning: 'Nguồn lưu ý đời sống tinh thần dễ chịu nhiều thử thách và áp lực lo toan hơn so với các vị trí sáng; cần chủ động giữ nhịp nghỉ ngơi và chỗ dựa lành mạnh. Không suy diễn tai họa hay tuổi thọ.',
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13; đối chiếu độ Hãm tại mục 3.13.',
          });
        }
      } else if (pdMajors.length === 2 && pdNames.has('Thất Sát') && pdNames.has('Vũ Khúc') && ['Mão', 'Dậu'].includes(pd.branchVi)) {
        push({
          term: 'Vũ Khúc – Thất Sát',
          section: '6.1.13',
          palace: 'Phúc Đức',
          condition: `Vũ Khúc và Thất Sát đồng cung tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, ['Vũ Khúc', 'Thất Sát']),
          flipConditionVi: buildFlipCondition('chỉ áp dụng khi Vũ Khúc và Thất Sát cùng cư trực tiếp tại Mão/Dậu; khác với đơn thủ hay cặp Tử–Sát, Liêm–Sát'),
          meaning: 'Nguồn lưu ý tâm thế dễ căng thẳng và nhiều lo toan khi tự gánh vác nhiều việc; nên tách rạch ròi giữa công việc và thời gian hồi phục tinh thần. Không suy diễn biến cố hay tuổi thọ.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.13.',
        });
      }

      // Unwired reviewed pairReadings for Phúc Đức (skipping Tử–Phủ, Tử–Sát, Tử–Phá already in selfSourceReading)
      if (pdMajors.length === 2) {
        const pair = matchDirectPairReading(pd, 'Phúc Đức');
        if (pair && !(pair[1] === 'Tử Vi' && ['Thiên Phủ', 'Thất Sát', 'Phá Quân'].includes(pair[2]))) {
          const [, first, second, , section, reading] = pair;
          const extraFlip = first === 'Thái Dương' && second === 'Thái Âm'
            ? `chỉ áp dụng khi cặp Thái Dương – Thái Âm cư trực tiếp tại ${pd.branchVi} mà không có Hóa Kỵ; nếu thêm Hóa Kỵ đồng cung tại Sửu/Mùi thì nguồn đổi sang ngoại lệ mục 6.1.43`
            : `chỉ áp dụng khi đúng cặp ${first} – ${second} cùng cư trực tiếp tại chi ${pd.branchVi}; nếu tách thành đơn thủ hoặc đổi cung thì cách đọc khác đi`;
          push({
            term: `${first} – ${second}`,
            section,
            palace: 'Phúc Đức',
            condition: `${first} và ${second} đồng cung tại Phúc Đức ${pd.branchVi}`,
            placementVi: describePalacePlacement(pd, [first, second]),
            flipConditionVi: buildFlipCondition(extraFlip),
            meaning: `${reading} Đây là diễn ý theo tổ hợp tại cung Phúc Đức, không dự báo số phận.`,
            source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${section}.`,
          });
        }
      }
    }

    // Hóa Kỵ at Phúc Đức: II.6.1.43 (Nhật–Nguyệt–Kỵ Sửu/Mùi positive flip) vs II.6.1.25 (general)
    const pdResidents = [...pd.majorStars, ...pd.minorStars];
    const kyStar = pdResidents.find((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
    if (kyStar && !pd.tuanTrung && !pd.trietLo) {
      const isNhatNguyetSuuMui =
        ['Sửu', 'Mùi'].includes(pd.branchVi) &&
        pdNames.has('Thái Dương') &&
        pdNames.has('Thái Âm');
      if (isNhatNguyetSuuMui) {
        push({
          term: 'Thái Dương – Thái Âm – Hóa Kỵ',
          section: '6.1.43',
          palace: 'Phúc Đức',
          condition: `Hóa Kỵ đồng cung Thái Dương và Thái Âm tại Phúc Đức ${pd.branchVi}`,
          placementVi: describePalacePlacement(pd, ['Thái Dương', 'Thái Âm', 'Hóa Kỵ']),
          flipConditionVi: buildFlipCondition('ngoại lệ thuận này chỉ áp dụng khi Hóa Kỵ cùng Thái Dương và Thái Âm cư trực tiếp tại Sửu/Mùi; nếu thiếu một chính tinh hoặc khác chi sẽ đổi sang mục 6.1.25'),
          meaning: 'Ngoại lệ thuận tại Phúc Đức: nguồn ghi nhận đời sống tinh thần dễ giữ được nền ổn định, đi xa quê có thể dễ xoay xở hơn dù họ hàng khó gần gũi thường xuyên. Đây là diễn ý có điều kiện, không dự báo tuổi thọ.',
          source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.43; đối chiếu mục 3.26.',
        });
      } else {
        const hasCompoundKyClause =
          pdNames.has('Cự Môn') ||
          hasResident(pd, 'Kình Dương') ||
          hasResident(pd, 'Đà La') ||
          (hasResident(pd, 'Địa Không') && hasResident(pd, 'Địa Kiếp'));
        if (!hasCompoundKyClause) {
          const dacNote = HOA_KY_DAC_BRANCHES.has(pd.branchVi)
            ? ` Tại chi ${pd.branchVi}, mục 3.26 xếp Hóa Kỵ ở vị trí Đắc địa (đỡ nặng phần trở ngại hơn các chi khác).`
            : '';
          push({
            term: 'Hóa Kỵ',
            section: '6.1.25',
            palace: 'Phúc Đức',
            condition: `Hóa Kỵ cư trực tiếp tại Phúc Đức ${pd.branchVi}${kyStar.name !== 'Hóa Kỵ' ? ` (gắn với ${kyStar.name})` : ''}`,
            placementVi: describePalacePlacement(pd, ['Hóa Kỵ']),
            flipConditionVi: 'Điều kiện làm đổi lời luận: nếu Hóa Kỵ đồng cung Thái Dương và Thái Âm tại Sửu/Mùi thì nguồn đổi sang ngoại lệ thuận mục 6.1.43; nếu gặp thêm Cự Môn, Kình Dương, Đà La, Không–Kiếp hoặc Tuần/Triệt thì rơi vào các điều kiện khác; đồng thời không áp dụng khi sao chỉ chiếu từ đối cung, thiếu giờ sinh hoặc đổi phái.',
            meaning: `Nguồn lưu ý Hóa Kỵ tại Phúc Đức dễ đi cùng tâm lý bận lòng hoặc bất hòa trong quan hệ họ hàng.${dacNote} Một phụ tinh đơn lẻ không ấn định toàn bộ đời sống tinh thần hay tuổi thọ.`,
            source: 'Tử Vi Đẩu Số Tân Biên, phần II mục 6.1.25; đối chiếu mục 3.26.',
          });
        }
      }
    }
  }

  return out;
}
