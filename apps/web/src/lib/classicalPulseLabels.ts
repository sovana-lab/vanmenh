import type { WebExpertPalaceScore, WebExpertScoreTierVi } from '../types/viewModels';

export type ClassicalMonthlyPulseVi =
  | 'Vượng khí'
  | 'Thuận nhịp'
  | 'Bình hòa'
  | 'Chậm lại'
  | 'Áp lực cao';

export interface ClassicalPalaceProfileLike {
  strengthVi?: string | null;
  pressureVi?: string | null;
  annualPulseVi?: string | null;
  strengthLabelVi?: string | null;
  pressureLabelVi?: string | null;
  annualPulseLabelVi?: string | null;
}

export interface PalaceTwoAxisSummary {
  strengthVi: string;
  pressureVi: string;
  annualPulseVi: string;
}

const MIEU_VUONG_RE = /\((?:Miếu|Vượng)\)/i;
const DAC_RE = /\(Đắc\)/i;
const HAM_RE = /\(Hãm\)/i;

/**
 * Canonical 5-tier classical label matching the backend `scoreTierFromNumber`
 * thresholds without surfacing raw `/100` numbers to the user.
 */
export function tierFromScore(score: number): WebExpertScoreTierVi {
  if (score >= 82) return 'Đại Cát';
  if (score >= 70) return 'Thuận Lợi';
  if (score >= 56) return 'Trung Hòa';
  if (score >= 45) return 'Cần Lưu Tâm';
  return 'Báo Động';
}

/**
 * Maps a monthly Lưu Nguyệt entry to a classical Vietnamese pulse label.
 * Prefers backend-provided `pulseLabelVi` when present (SC-1/SC-2 contract),
 * falling back cleanly to deterministic classical pulse bands.
 */
export function formatMonthlyPulseVi(entry: {
  score: number;
  pulseLabelVi?: string | null;
}): string {
  const explicit = entry.pulseLabelVi?.trim();
  if (explicit) return explicit;
  if (entry.score >= 82) return 'Vượng khí';
  if (entry.score >= 70) return 'Thuận nhịp';
  if (entry.score >= 55) return 'Bình hòa';
  if (entry.score >= 42) return 'Chậm lại';
  return 'Áp lực cao';
}

/**
 * Compact classical label rendered above highlighted/selected dots on the
 * 12-month Lưu Nguyệt SVG wave (zero raw numeric digits).
 */
export function formatMonthlyWaveDotLabelVi(entry: {
  tag?: string;
  score: number;
  pulseLabelVi?: string | null;
}): string {
  if (entry.tag === 'DINH_LOC') return 'Đỉnh Lộc';
  if (entry.tag === 'DAY_HAN') return 'Đáy Hạn';
  return formatMonthlyPulseVi(entry);
}

/**
 * Converts a Lưu Niên annual delta into a clean classical tempo phrase
 * (replaces raw `+4` / `-3` delta pills).
 */
export function pulseFromDelta(annualDelta: number | null | undefined): string {
  if (annualDelta == null || annualDelta === 0) return 'Bình ổn';
  if (annualDelta >= 6) return 'Vượng sắc rõ';
  if (annualDelta >= 2) return 'Thuận khí';
  if (annualDelta > 0) return 'Khởi sắc nhẹ';
  if (annualDelta <= -6) return 'Áp lực cao';
  if (annualDelta <= -2) return 'Cần thủ';
  return 'Giữ nhịp chắc';
}

/**
 * Reads `classicalProfile` when supplied by the backend/ViewModel (SC-1/SC-2),
 * or deterministically derives the classical 2-axis summary (`Nội lực` × `Áp lực`)
 * plus separated annual pulse (`Nhịp năm`) from the palace's star structure.
 */
export function formatPalaceTwoAxisSummary(s: WebExpertPalaceScore): PalaceTwoAxisSummary {
  const profile = (
    s as WebExpertPalaceScore & { classicalProfile?: ClassicalPalaceProfileLike | null }
  ).classicalProfile;

  const explicitStrength = (profile?.strengthVi ?? profile?.strengthLabelVi)?.trim();
  const explicitPressure = (profile?.pressureVi ?? profile?.pressureLabelVi)?.trim();
  const explicitAnnualPulse = (profile?.annualPulseVi ?? profile?.annualPulseLabelVi)?.trim();

  let strengthVi = explicitStrength || '';
  if (!strengthVi) {
    if (s.isVoChinhDieu) {
      if (s.score >= 68 || (s.effectiveMajorStars.length > 0 && s.catStars.length >= 2)) {
        strengthVi = 'Mượn sáng vững';
      } else if (s.score >= 52) {
        strengthVi = 'Linh hoạt vừa';
      } else {
        strengthVi = 'Mỏng lực (VCD)';
      }
    } else {
      const hasMieuVuong = s.effectiveMajorStars.some((star) => MIEU_VUONG_RE.test(star));
      const hasDac = s.effectiveMajorStars.some((star) => DAC_RE.test(star));
      const hasHam = s.effectiveMajorStars.some((star) => HAM_RE.test(star));

      if ((hasMieuVuong && s.score >= 76) || s.score >= 82) {
        strengthVi = 'Vững mạnh';
      } else if (hasMieuVuong || hasDac || s.score >= 68) {
        strengthVi = 'Sáng vững';
      } else if (!hasHam && s.score >= 55) {
        strengthVi = 'Trung bình';
      } else if (s.score >= 44) {
        strengthVi = 'Khiêm tốn';
      } else {
        strengthVi = 'Yếu thế';
      }
    }
  }

  let pressureVi = explicitPressure || '';
  if (!pressureVi) {
    const satCount = s.satStars.length;
    const extPressureCount = s.externalPressures?.length ?? 0;
    const hasTuanTriet = s.tuanTrietFlags.length > 0;
    const hasHiddenSat = Boolean(s.catTrungTangSatVi);

    if (
      satCount >= 3 ||
      (satCount >= 2 && (extPressureCount >= 2 || s.score < 48)) ||
      s.score < 44
    ) {
      pressureVi = 'Cao';
    } else if (
      satCount >= 2 ||
      hasHiddenSat ||
      (satCount >= 1 && (hasTuanTriet || extPressureCount >= 1)) ||
      s.score < 56
    ) {
      pressureVi = 'Đáng lưu tâm';
    } else if (satCount === 1 || hasTuanTriet || extPressureCount >= 1) {
      pressureVi = 'Vừa phải';
    } else {
      pressureVi = 'Nhẹ';
    }
  }

  const annualPulseVi = explicitAnnualPulse || pulseFromDelta(s.annualDelta);

  return {
    strengthVi,
    pressureVi,
    annualPulseVi,
  };
}

/**
 * Defense-in-depth sanitizer for Tử Vi narrative strings (Q&A, fallback print chapters,
 * or pre-SC-1 payloads) so legacy `NN/100` score copy renders as classical Vietnamese
 * tiers without altering dates, percentages, or non-Tử Vi systems.
 */
export function sanitizeLegacyTuViScoreText(text: string): string {
  if (!text || !/\/\s*100\b/.test(text)) return text;
  return text
    .replace(/(^|[\s(,;·–—-])đạt\s+(\d{1,3})\s*\/\s*100\s*\(([^)]+)\)/giu, '$1thuộc bậc $3')
    .replace(/:\s*(\d{1,3})\s*\/\s*100\s*\(([^)]+)\)/gu, ': $2')
    .replace(
      /\b(\d{1,3})\s*\/\s*100\s*·\s*(Đại Cát|Thuận Lợi|Trung Hòa|Cần Lưu Tâm|Báo Động)(?![\p{L}\p{N}_])/gu,
      '$2',
    )
    .replace(
      /\b(\d{1,3})\s*\/\s*100\s*\((Đại Cát|Thuận Lợi|Trung Hòa|Cần Lưu Tâm|Báo Động)\)/gu,
      '$2',
    )
    .replace(/\b(\d{1,3})\s*\/\s*100\b/gu, (_match, rawNum: string) => tierFromScore(Number(rawNum)));
}
