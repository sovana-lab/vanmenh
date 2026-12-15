import { matchDirectPairReading } from '../../../../../shared/pairReadings';
import type { WebFullBundle } from '../../types/viewModels';

/** Narrow, source-reviewed Phúc Đức placements; projected stars never count as residents. */
export function selfSourceReading(bundle: WebFullBundle) {
  const sheet = bundle.activeSheet;
  if (sheet.silo !== 'nam-phai' || sheet.isInvariantMasked || bundle.effectiveShichenBranch == null ||
      bundle.expertReport?.mode === 'INVARIANT_ONLY') return undefined;
  const palace = sheet.palacesByBranch.find(p => p.palaceName === 'Phúc Đức');
  if (!palace || palace.voChinhDieu || palace.tuanTrung || palace.trietLo ||
      [...palace.majorStars, ...palace.minorStars].some(s => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ')) return undefined;
  const pair = matchDirectPairReading(palace);
  if (!pair || pair[1] !== 'Tử Vi' || !['Thiên Phủ', 'Thất Sát', 'Phá Quân'].includes(pair[2])) return undefined;
  return { reading: pair[5], source: `Tử Vi Đẩu Số Tân Biên, phần II mục ${pair[4]}: ${pair[1]} và ${pair[2]} đồng cung Phúc Đức. Đây là diễn ý.` };
}
