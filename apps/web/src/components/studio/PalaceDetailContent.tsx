import { useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, ChevronUp, Compass, MessageSquareText } from 'lucide-react';
import type { PalaceReadingDetailV2 } from '../../../../../shared/contracts/index.js';
import type { ReadingModeId } from '../../lib/readingPrefs';
import { GlossaryText } from '../ui/GlossaryText';
import { TermHelpPopover } from '../ui/term-help-popover';
import {
  buildPalaceEverydayCues,
  PALACE_STAR_SPECIFIC_CUES,
  STAR_EVERYDAY_SYMBOLISM,
  type EverydayCueItem,
  type PalaceEverydaySummary,
} from '../../lib/everydaySymbolism';
import { collectDisplayMinorStars, getStarElement, SHA_STAR_NAMES } from '../../lib/starMetadata';
import { isRestrictedMedicalChip, isRestrictedMedicalText } from '../../lib/textDossier';
import type {
  FiveElementVi,
  WebExpertPalaceScore,
  WebPalaceViewModel,
  WebProvenanceChip,
  WebStarViewModel,
  WebZiweiSheetViewModel,
} from '../../types/viewModels';
import {
  annualPulseBadgeClass,
  deriveClassicalPalaceProfile,
  getSchoolShortLabel,
  getTierBarColor,
} from '../palace-editorial/palaceGeometry';

const ROBOTIC_ABSTENTION_RE =
  /bị chặn không áp dụng|các quy tắc đơn thủ\/đồng cung yêu cầu|tạm dừng quy tắc nguồn|chưa nằm trong tập quy tắc nguồn|điều kiện sạch sao cho quy tắc chính tinh bị chặn/i;

const PALACE_ARCHETYPE_VI: Readonly<Record<string, string>> = {
  'Mệnh': 'bản mệnh, khí chất cốt lõi và cách bạn tự chủ trước biến động',
  'Phụ Mẫu': 'duyên với cha mẹ, nếp nhà và sự nâng đỡ từ bậc tiền bối, cấp trên',
  'Phúc Đức': 'đời sống tinh thần, sự an yên bên trong và phúc ấm gia tộc',
  'Điền Trạch': 'tổ ấm, không gian cư trú và khả năng tích lũy tài sản cố định',
  'Quan Lộc': 'con đường sự nghiệp, phong thái làm việc và vị thế chuyên môn',
  'Nô Bộc': 'mạng lưới bạn bè, đồng nghiệp, cộng sự và duyên hợp tác',
  'Giao Hữu': 'mạng lưới bạn bè, đồng nghiệp, cộng sự và duyên hợp tác',
  'Thiên Di': 'vận thế khi bước ra ngoài xã hội, đi xa và thích nghi môi trường mới',
  'Tật Ách': 'nhịp sinh hoạt hằng ngày, thói quen nghỉ ngơi và cách cân bằng áp lực tinh thần',
  'Tài Bạch': 'dòng tiền, phương thức tạo thu nhập và kỷ luật quản lý chi tiêu',
  'Tử Tức': 'duyên con cái, thế hệ kế cận và tâm huyết dìu dắt lớp sau',
  'Phu Thê': 'đường tình duyên, khí chất người phối ngẫu và nhịp chung sống vợ chồng',
  'Huynh Đệ': 'tình cảm anh chị em, bạn đồng trang lứa và hậu thuẫn ngang hàng',
};

const MAJOR_SIHUA_LEAD_VI: Readonly<Record<string, string>> = {
  'Hóa Lộc': 'được Hóa Lộc tiếp sinh khí hanh thông và lộc duyên',
  'Hóa Quyền': 'có Hóa Quyền tăng thế chủ động, tự quyết và uy thế',
  'Hóa Khoa': 'gặp Hóa Khoa nâng uy tín, lý lẽ sáng và khả năng hóa giải',
  'Hóa Kỵ': 'đi cùng Hóa Kỵ nên nhắc giữ bình tĩnh, tránh cố chấp hoặc vướng bận lời nói',
};

function formatStarTag(star: WebStarViewModel): string {
  const br = star.brightness?.trim();
  return br ? `${star.name} (${br})` : star.name;
}

function getStarPalaceEssence(starName: string, palaceName: string): string {
  const key = palaceName === 'Giao Hữu' ? 'Nô Bộc' : palaceName;
  return (
    PALACE_STAR_SPECIFIC_CUES[starName]?.[key] ??
    STAR_EVERYDAY_SYMBOLISM[starName]?.everydayVi ??
    'khí chất bản sao trong cung'
  );
}

function buildTuanTrietNarrative(palace: WebPalaceViewModel): string {
  const isPhuThe = palace.palaceName === 'Phu Thê';
  const archetype = PALACE_ARCHETYPE_VI[palace.palaceName] ?? `phương diện ${palace.palaceName}`;

  if (palace.tuanTrung && palace.trietLo) {
    return 'khi gặp cả Tuần Trung lẫn Triệt Lộ án ngữ, giai đoạn đầu đời thường phải tự bươn chải và qua nhiều lần đổi nhịp trước khi vào quỹ đạo ổn định ở hậu vận';
  }
  if (palace.trietLo) {
    return isPhuThe
      ? 'khi có Triệt Lộ án ngữ, nhân duyên thường đến muộn hoặc gặp thử thách, trắc trở nhịp đầu trước tuổi 30, rồi dịu dần về trung vận để nền chính tinh sáng phát huy trọn vẹn'
      : 'khi có Triệt Lộ án ngữ, nửa đầu cuộc đời (nhất là trước tuổi 30) thường gặp thử thách hoặc trắc trở bước đầu, rồi mở thoáng dần về trung vận để thế sao bản cung phát huy rõ nét';
  }
  if (palace.tuanTrung) {
    return isPhuThe
      ? 'khi có Tuần Trung án ngữ, chuyện tình cảm thường chín chậm, cần thời gian thử thách lòng kiên nhẫn rồi mới gắn bó bền chặt về sau'
      : 'khi có Tuần Trung án ngữ, nhịp phát triển thường chậm chắc ở bước đầu nhưng giúp điều hòa cát hung và bền vững dần về hậu vận';
  }
  return `thế sao bản cung lưu thông trực tiếp, giúp ${archetype} thể hiện rõ ràng qua từng chặng đại hạn`;
}

export function extractConciseStarManifestation(item: EverydayCueItem, branchVi: string): string {
  const prefix = `Đóng tại chi ${branchVi}, `;
  const borrowedPrefix = `Chiếu về cung tại chi ${branchVi} (mượn từ đối cung), `;
  let text = item.cueVi;
  if (text.startsWith(prefix)) text = text.slice(prefix.length);
  else if (text.startsWith(borrowedPrefix)) text = text.slice(borrowedPrefix.length);
  text = text.replace(/\.$/, '');
  const brIdx = text.indexOf('; ở thế ');
  if (brIdx !== -1) {
    const sihuaIdx = text.indexOf(' — gặp ', brIdx);
    text = sihuaIdx !== -1 ? `${text.slice(0, brIdx)}${text.slice(sihuaIdx)}` : text.slice(0, brIdx);
  }
  return text;
}

export function formatCueStarLabel(item: EverydayCueItem): string {
  const mods = [item.brightness, item.sihua].filter(Boolean).join(' · ');
  return mods ? `${item.starName} (${mods})` : item.starName;
}

export function buildMasterPalaceOverview(
  palace: WebPalaceViewModel,
  everydayCues: PalaceEverydaySummary | null,
  oppositePalace: WebPalaceViewModel | undefined,
  palaceReading: PalaceReadingDetailV2 | null,
): {
  leadVi: string;
  suppressedSummaryVi: string | null;
  catItems: readonly EverydayCueItem[];
  satItems: readonly EverydayCueItem[];
} {
  const rawServerSummary = palaceReading?.summaryVi?.trim() ?? '';
  const isRoboticSummary = Boolean(rawServerSummary && ROBOTIC_ABSTENTION_RE.test(rawServerSummary));
  const isMedicalUnsafe = Boolean(
    rawServerSummary && palace.palaceName === 'Tật Ách' && isRestrictedMedicalText(rawServerSummary),
  );
  const suppressedSummaryVi = isRoboticSummary ? rawServerSummary : null;

  let leadVi: string;
  if (rawServerSummary && !isRoboticSummary && !isMedicalUnsafe) {
    leadVi = rawServerSummary;
  } else if (palace.palaceName === 'Tật Ách') {
    const majors = palace.majorStars.length > 0 ? palace.majorStars : palace.borrowedMajorStars;
    const majorText =
      majors.length > 0
        ? majors.map(formatStarTag).join(' đồng cung ')
        : 'cấu trúc Vô Chính Diệu linh hoạt theo hoàn cảnh';
    const ttText =
      palace.tuanTrung && palace.trietLo
        ? ', có Tuần Trung và Triệt Lộ giúp tiết chế bớt xung lực căng thẳng và nhắc giữ nếp sinh hoạt điều độ'
        : palace.trietLo
          ? ', có Triệt Lộ giúp hạ bớt độ gắt và nhắc giữ nhịp nghỉ ngơi đều đặn'
          : palace.tuanTrung
            ? ', có Tuần Trung nhắc duy trì thói quen sống ổn định qua từng chặng'
            : '';
    leadVi = `Tại cung Tật Ách đóng ở chi ${palace.branchVi}, ${majorText} phản ánh ${PALACE_ARCHETYPE_VI['Tật Ách']}${ttText}. Góc nhìn cổ thư chỉ mang tính tham khảo để điều chỉnh nếp sống cân bằng, không thay thế tư vấn chuyên môn.`;
  } else {
    const tuanTrietClause = buildTuanTrietNarrative(palace);
    const activeMajors =
      palace.majorStars.length > 0 ? palace.majorStars : palace.borrowedMajorStars;
    const sihuaList = activeMajors
      .map((s) => (s.sihuaTransform ? MAJOR_SIHUA_LEAD_VI[s.sihuaTransform] : null))
      .filter((v): v is string => Boolean(v));
    const sihuaClause = sihuaList.length > 0 ? `, ${sihuaList.join(' và ')}` : '';

    if (palace.majorStars.length > 0) {
      const majorNames = palace.majorStars.map(formatStarTag).join(' đồng cung ');
      const primaryEssence = getStarPalaceEssence(palace.majorStars[0]!.name, palace.palaceName);
      const secondaryNote =
        palace.majorStars.length > 1
          ? ` kết hợp cùng nét ${getStarPalaceEssence(palace.majorStars[1]!.name, palace.palaceName)}`
          : '';
      leadVi = `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi}, ${majorNames} vốn chủ về ${primaryEssence}${secondaryNote}${sihuaClause}; ${tuanTrietClause}.`;
    } else if (palace.borrowedMajorStars.length > 0) {
      const borrowedNames = palace.borrowedMajorStars.map(formatStarTag).join(' đồng cung ');
      const borrowedEssence = getStarPalaceEssence(
        palace.borrowedMajorStars[0]!.name,
        palace.palaceName,
      );
      const oppLabel = oppositePalace
        ? `${oppositePalace.palaceName} (${oppositePalace.branchVi})`
        : 'đối cung';
      leadVi = `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi}, cung Vô Chính Diệu linh hoạt theo hoàn cảnh, mượn ánh sáng từ ${oppLabel} với ${borrowedNames} nhấn mạnh ${borrowedEssence}${sihuaClause}; ${tuanTrietClause}.`;
    } else {
      leadVi = `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi}, cung Vô Chính Diệu không có chính tinh tọa thủ nên chuyển biến nhạy theo phụ tinh đồng cung và tam phương tứ chính; ${tuanTrietClause}.`;
    }
  }

  // Gen-11 security symmetry: auxWeaveVi MUST be null on Tật Ách
  const catItems =
    palace.palaceName !== 'Tật Ách' && everydayCues ? everydayCues.catAuxItems : [];
  const satItems =
    palace.palaceName !== 'Tật Ách' && everydayCues ? everydayCues.satAuxItems : [];

  return { leadVi, suppressedSummaryVi, catItems, satItems };
}

export function formatHumanAnnualLabel(
  palaceScore: WebExpertPalaceScore,
  fallbackYear?: number | null,
): string {
  const pulse = deriveClassicalPalaceProfile(palaceScore).annualPulseVi;
  const year = palaceScore.annualYear ?? fallbackYear ?? null;
  return year ? `Nhịp năm ${year}: ${pulse}` : `Nhịp năm: ${pulse}`;
}

function strengthAxisColorClass(strengthVi: string): string {
  const norm = strengthVi.normalize('NFC').trim().toLowerCase();
  if (norm.includes('vững')) return 'text-[var(--jade-ink)]';
  if (norm.includes('mỏng') || norm.includes('yếu')) return 'text-[var(--astral-gold-ink)]';
  return 'text-[var(--ink-deep)]';
}

function pressureAxisColorClass(pressureVi: string): string {
  const norm = pressureVi.normalize('NFC').trim().toLowerCase();
  if (norm.includes('thông thoáng')) return 'text-[var(--jade-ink)]';
  if (norm.includes('áp lực cao') || norm.includes('nặng')) return 'text-[var(--vermilion-ink)]';
  if (norm.includes('cản trở')) return 'text-[var(--astral-gold-ink)]';
  return 'text-[var(--ink-secondary)]';
}

export function ClassicalPalaceAssessmentCard({
  palaceScore,
  fallbackYear = null,
  silo,
  showSummary = false,
}: {
  palaceScore: WebExpertPalaceScore;
  fallbackYear?: number | null;
  silo?: WebZiweiSheetViewModel['silo'];
  showSummary?: boolean;
}) {
  const profile = deriveClassicalPalaceProfile(palaceScore);
  const resolvedAnnualYear = palaceScore.annualYear ?? fallbackYear ?? null;
  const showAnnualRow =
    resolvedAnnualYear !== null ||
    typeof palaceScore.annualDelta === 'number' ||
    Boolean(palaceScore.classicalProfile?.annualPulseVi) ||
    Boolean(palaceScore.annualBreakdown);
  const strengthStarsText =
    profile.strengthStarsVi.length > 0
      ? profile.strengthStarsVi.join(', ')
      : palaceScore.isVoChinhDieu
        ? 'Vô Chính Diệu — nương lực tam phương, đối cung'
        : 'Chính phụ tinh phân bố ở mức trung hòa';
  const pressureStarsText =
    profile.pressureStarsVi.length > 0
      ? profile.pressureStarsVi.join(', ')
      : 'Không có sát tinh cản trở trực tiếp';

  return (
    <section
      aria-label="Đánh giá cung theo 2 trục cổ điển"
      data-testid="palace-classical-2axis-card"
      className="flex flex-col gap-2.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/80 px-3.5 py-3"
    >
      {/* Row 1 — Bậc tổng quan */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] font-bold uppercase tracking-[0.07em] text-[var(--ink-secondary)]">
            Bậc tổng quan
          </span>
          <span
            data-testid="palace-tier-badge"
            className={`${scoreTierBadgeClass(palaceScore.tierVi)} whitespace-nowrap`}
          >
            <span
              aria-hidden="true"
              className="inline-block h-2 w-2 rounded-full shrink-0"
              style={{ background: getTierBarColor(palaceScore.tierVi) }}
            />
            <span>{profile.tierLabelVi}</span>
          </span>
        </div>
        {silo && (
          <span className="mono text-[11px] font-medium text-[var(--ink-muted)] whitespace-nowrap">
            {getSchoolShortLabel(silo)}
          </span>
        )}
      </div>

      {/* Row 2 — 2 Trục Nền Bẩm Sinh (bất biến trọn đời) */}
      <div
        data-testid="palace-score-breakdown"
        aria-label="Hai trục nền bẩm sinh của cung"
        className="flex flex-col gap-1.5 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)]/85 px-3 py-2"
      >
        <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
          2 Trục Nền Bẩm Sinh · bất biến trọn đời
        </div>
        <div
          data-testid="palace-axis-strength"
          className="text-[12.5px] leading-relaxed text-[var(--ink-deep)] break-words"
        >
          <span className="font-semibold text-[var(--ink-secondary)]">Nội lực </span>
          <span className={`font-bold ${strengthAxisColorClass(profile.strengthVi)}`}>
            ({profile.strengthVi}):
          </span>{' '}
          <span>{strengthStarsText}</span>
        </div>
        <div
          data-testid="palace-axis-pressure"
          className="text-[12.5px] leading-relaxed text-[var(--ink-deep)] break-words"
        >
          <span className="font-semibold text-[var(--ink-secondary)]">Áp lực </span>
          <span className={`font-bold ${pressureAxisColorClass(profile.pressureVi)}`}>
            ({profile.pressureVi}):
          </span>{' '}
          <span className={profile.pressureStarsVi.length === 0 ? 'text-[var(--ink-secondary)]' : ''}>
            {pressureStarsText}
          </span>
        </div>
      </div>

      {/* Row 3 — Nhịp năm (tách riêng với nền bẩm sinh) */}
      {showAnnualRow && (
        <div
          data-testid="palace-annual-section"
          className="flex flex-col gap-1.5 border-t border-[var(--border-fine)] pt-2"
        >
          <div className="flex items-center justify-between flex-wrap gap-1.5">
            <span className="text-xs font-semibold text-[var(--ink-deep)]">
              {resolvedAnnualYear ? `Nhịp năm ${resolvedAnnualYear}` : 'Nhịp lưu niên'}{' '}
              <span className="font-normal text-[11px] text-[var(--ink-muted)]">
                (tách riêng nền bẩm sinh)
              </span>
            </span>
            <span
              data-testid="palace-annual-badge"
              className={`${annualPulseBadgeClass(profile.annualPulseVi)} whitespace-nowrap`}
            >
              {profile.annualPulseVi}
            </span>
          </div>

          {palaceScore.annualBreakdown && palaceScore.annualBreakdown.triggersVi.length > 0 && (
            <div
              data-testid="palace-annual-triggers"
              className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-[var(--ink-secondary)]"
            >
              <span className="font-semibold text-[var(--ink-deep)]">
                Kích hoạt năm {resolvedAnnualYear ?? ''}:
              </span>
              {palaceScore.annualBreakdown.triggersVi.map((trig, idx) => (
                <span
                  key={`${idx}-${trig}`}
                  className="inline-flex items-center rounded-full border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]"
                >
                  {trig}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {profile.stageNoteVi && (
        <p
          data-testid="palace-stage-note"
          className="m-0 text-xs italic leading-relaxed text-[var(--ink-secondary)]"
        >
          {profile.stageNoteVi}
        </p>
      )}

      {showSummary && palaceScore.summaryVi && (
        <p className="m-0 text-xs leading-relaxed text-[var(--ink-secondary)]">
          {palaceScore.summaryVi}
        </p>
      )}
    </section>
  );
}

function renderCueListItem(item: EverydayCueItem, isPlain: boolean) {
  const modifiers = [item.brightness, item.sihua].filter(Boolean).join(' · ');
  return (
    <li key={item.starName}>
      <strong>
        {item.starName}
        {modifiers ? ` (${modifiers})` : ''}:
      </strong>{' '}
      <GlossaryText text={item.cueVi} enabled={isPlain} />
    </li>
  );
}

export interface PalaceDetailContentProps {
  palace: WebPalaceViewModel;
  sheet: WebZiweiSheetViewModel;
  palaceScore?: WebExpertPalaceScore | null;
  palaceReading?: PalaceReadingDetailV2 | null;
  provenanceChips?: WebProvenanceChip[];
  readingMode?: ReadingModeId;
  showScholarlyXRay?: boolean;
  hideHeader?: boolean;
  hideAssessmentCard?: boolean;
  onSelectBranch?: (branchIndex: number) => void;
  onAskAboutPalace?: (palaceName: string, suggestedQuestion: string) => void;
}

const PALACE_TO_DOMAINS: Record<string, string[]> = {
  'Mệnh': ['menh'],
  'Huynh Đệ': ['huynh_de'],
  'Phu Thê': ['phu_the'],
  'Tử Tức': ['tu_tuc'],
  'Tài Bạch': ['tai'],
  'Tật Ách': ['tat_ach'],
  'Thiên Di': ['thien_di'],
  'Nô Bộc': ['no_boc'],
  'Giao Hữu': ['no_boc'],
  'Quan Lộc': ['quan'],
  'Điền Trạch': ['dien'],
  'Phúc Đức': ['phuc'],
  'Phụ Mẫu': ['phu_mau'],
};

function resolveStarElement(
  starName: string,
  branchIndex: number,
  explicit?: FiveElementVi,
): FiveElementVi {
  if (explicit) return explicit;
  const normalized = starName.replace(/^(Lưu\s+|L\.)/i, '').trim();
  return getStarElement(normalized, branchIndex);
}

export function scoreTierColor(tier: WebExpertPalaceScore['tierVi']): string {
  switch (tier) {
    case 'Đại Cát':
      return 'var(--jade-ink)';
    case 'Thuận Lợi':
      return 'var(--elem-thuy)';
    case 'Trung Hòa':
      return 'var(--elem-kim)';
    case 'Cần Lưu Tâm':
      return 'var(--astral-gold-ink)';
    case 'Báo Động':
      return 'var(--vermilion-ink)';
  }
}

export function scoreTierBadgeClass(tier: WebExpertPalaceScore['tierVi']): string {
  switch (tier) {
    case 'Đại Cát':
      return 'vm-badge vm-badge-consensus';
    case 'Cần Lưu Tâm':
      return 'vm-badge vm-badge-gold';
    case 'Báo Động':
      return 'vm-badge vm-badge-vermilion';
    default:
      return 'vm-badge';
  }
}

function sihuaBadgeStyle(sihua: string): React.CSSProperties {
  if (sihua === 'Hóa Lộc') {
    return {
      background: 'var(--elem-moc-bg)',
      color: 'var(--elem-moc)',
      border: '1px solid var(--border-strong)',
    };
  }
  if (sihua === 'Hóa Quyền') {
    return {
      background: 'var(--elem-hoa-bg)',
      color: 'var(--elem-hoa)',
      border: '1px solid var(--border-strong)',
    };
  }
  if (sihua === 'Hóa Khoa') {
    return {
      background: 'var(--elem-thuy-bg)',
      color: 'var(--elem-thuy)',
      border: '1px solid var(--border-strong)',
    };
  }
  return {
    background: 'var(--ink-deep)',
    color: 'var(--bg-surface)',
    border: '1px solid var(--ink-deep)',
  };
}

function renderStarPill(star: WebStarViewModel, keyPrefix: string, branchIndex: number) {
  const elem = resolveStarElement(star.name, branchIndex, star.elementVi);
  return (
    <div
      key={`${keyPrefix}-${star.name}`}
      className="flex items-center justify-between gap-2 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 py-1.5 text-sm"
    >
      <span className={`elem-${elem}`} style={{ fontWeight: star.isMajor ? 700 : 600 }}>
        {star.name}
        {star.brightness ? (
          <span className="mono text-xs font-medium ml-1">({star.brightness})</span>
        ) : null}
      </span>
      {star.sihuaTransform && (
        <span
          className="mono text-xs font-bold px-1.5 py-0.5 rounded-xs whitespace-nowrap"
          style={sihuaBadgeStyle(star.sihuaTransform)}
        >
          {star.sihuaTransform}
        </span>
      )}
    </div>
  );
}

export function PalaceDetailContent({
  palace,
  sheet,
  palaceScore = null,
  palaceReading = null,
  provenanceChips = [],
  readingMode = 'plain',
  showScholarlyXRay = false,
  hideHeader = false,
  hideAssessmentCard = false,
  onSelectBranch,
  onAskAboutPalace,
}: PalaceDetailContentProps) {
  const isPlain = readingMode === 'plain';
  const SectionHeading = hideHeader ? 'h3' : 'h4';
  // ponytail: track expanded branch directly so switching palaces auto-collapses without useEffect
  const [expandedMinorBranch, setExpandedMinorBranch] = useState<number | null>(null);
  const showMinorStars = !isPlain || expandedMinorBranch === palace.branchIndex;
  const [showAllMatchingChips, setShowAllMatchingChips] = useState(false);

  const isPhiTinh = sheet.silo === 'bac-phai-phi-tinh';
  const luuNienSummary = sheet.luuNienSummary;
  const oppositeBranch = (palace.branchIndex + 6) % 12;
  const oppositePalace = sheet.palacesByBranch[oppositeBranch];
  const tamHop1Branch = (palace.branchIndex + 4) % 12;
  const tamHop2Branch = (palace.branchIndex + 8) % 12;

  const isLuuNienHere = Boolean(luuNienSummary?.luuNienPalaceBranch === palace.branchIndex);
  const isTieuHanHere = Boolean(luuNienSummary?.tieuHanPalaceBranch === palace.branchIndex);
  const isActiveDaiHanHere = Boolean(
    luuNienSummary?.activeDaiHanPalaceBranch === palace.branchIndex,
  );

  const luuNienSihuaHere = sheet.luuNienSihua.filter(
    (item) => item.branchIndex === palace.branchIndex,
  );
  const daiHanSihuaHere = sheet.daiHanSihua
    ? sheet.daiHanSihua.transforms.filter((item) => item.branchIndex === palace.branchIndex)
    : [];
  const nguyetHanHere = sheet.nguyetHan.filter((item) => item.branchIndex === palace.branchIndex);
  const isLaiNhanHere = Boolean(
    isPhiTinh && sheet.laiNhanCung?.primaryBranchIndex === palace.branchIndex,
  );
  const isDongHanHere = Boolean(sheet.dongHan?.activeEntry?.branchIndex === palace.branchIndex);
  const selfTransformsHere = isPhiTinh ? (palace.selfTransforms ?? []) : [];
  const outwardOppositeHere = isPhiTinh ? (palace.oppositeOutwardTransforms ?? []) : [];
  const incomingPhiTinhHere = isPhiTinh
    ? (palace.incomingPhiTinh ?? []).filter(
        (inc) => inc.transform === 'Hóa Lộc' || inc.transform === 'Hóa Kỵ',
      )
    : [];

  const filteredMinorStars = collectDisplayMinorStars(palace, isPhiTinh);
  const everydayCues =
    palace.palaceName === 'Tật Ách' ? null : buildPalaceEverydayCues(palace, { isPhiTinh });
  const masterOverview = buildMasterPalaceOverview(
    palace,
    everydayCues,
    oppositePalace,
    palaceReading,
  );
  const catMinorStars = filteredMinorStars.filter(
    (s) => !SHA_STAR_NAMES.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ',
  );
  const satMinorStars = filteredMinorStars.filter(
    (s) => SHA_STAR_NAMES.has(s.name) || s.sihuaTransform === 'Hóa Kỵ',
  );

  const excludedSilo = sheet.silo === 'nam-phai' ? 'toan-thu' : 'nam-phai';
  const matchingChips = provenanceChips.filter((chip) => {
    if (isRestrictedMedicalChip(chip)) return false;
    if (chip.silo === excludedSilo) return false;
    const mappedDomains = PALACE_TO_DOMAINS[palace.palaceName];
    if (mappedDomains && chip.domain && mappedDomains.includes(chip.domain)) {
      return true;
    }
    const needle = palace.palaceName.toLowerCase();
    return (
      chip.claimVi.toLowerCase().includes(needle) ||
      chip.badgeText.toLowerCase().includes(needle)
    );
  });

  const everydayCuesBlock =
    palace.palaceName !== 'Tật Ách' && everydayCues ? (
      <section
        data-testid="palace-everyday-symbolism"
        className={
          isPlain
            ? 'rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 p-3'
            : 'pt-3 border-t border-[var(--border-fine)]'
        }
      >
        <SectionHeading className="m-0 mb-1.5 text-sm font-bold text-[var(--ink-deep)] flex items-center gap-1.5">
          <BookOpen size={15} aria-hidden="true" className="text-[var(--vermilion-anchor)]" />
          <span>Ứng tượng đời thường ({palace.palaceName})</span>
        </SectionHeading>
        <p className="m-0 mb-2 text-xs text-[var(--ink-muted)]">
          Quy chiếu từ các sao thực sự có mặt tại cung này {everydayCues.contextVi}:
        </p>
        <div className="space-y-2.5">
          {everydayCues.majorItems.length > 0 && (
            <div data-testid="palace-cues-major-group">
              <div className="mono mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--astral-gold-ink)]">
                Chính tinh chủ đạo ({everydayCues.majorItems.length})
              </div>
              <ul className="m-0 pl-4 flex flex-col gap-1.5 text-xs leading-relaxed text-[var(--ink-deep)]">
                {everydayCues.majorItems.map((item) => renderCueListItem(item, isPlain))}
              </ul>
            </div>
          )}
          {everydayCues.catAuxItems.length > 0 && (
            <div data-testid="palace-cues-cat-group">
              <div className="mono mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--jade-ink)]">
                Cát &amp; Phụ tinh trợ lực ({everydayCues.catAuxItems.length})
              </div>
              <ul className="m-0 pl-4 flex flex-col gap-1.5 text-xs leading-relaxed text-[var(--ink-deep)]">
                {everydayCues.catAuxItems.map((item) => renderCueListItem(item, isPlain))}
              </ul>
            </div>
          )}
          {everydayCues.satAuxItems.length > 0 && (
            <div data-testid="palace-cues-sat-group">
              <div className="mono mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--vermilion-ink)]">
                Sát tinh &amp; Điểm cần hóa giải ({everydayCues.satAuxItems.length})
              </div>
              <ul className="m-0 pl-4 flex flex-col gap-1.5 text-xs leading-relaxed text-[var(--ink-deep)]">
                {everydayCues.satAuxItems.map((item) => renderCueListItem(item, isPlain))}
              </ul>
            </div>
          )}
        </div>
        {everydayCues.comboNoteVi && (
          <p className="mt-2.5 mb-0 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-deep)]">
            <GlossaryText text={everydayCues.comboNoteVi} enabled={isPlain} />
          </p>
        )}
      </section>
    ) : null;

  const hasAuxWeave =
    palace.palaceName !== 'Tật Ách' &&
    (masterOverview.catItems.length > 0 || masterOverview.satItems.length > 0);

  const masterOverviewBlock = (
    <section
      data-testid="palace-master-overview"
      aria-label={`Tổng quan cung ${palace.palaceName}`}
      className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/65 p-3.5 space-y-2.5"
    >
      <SectionHeading className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-[var(--astral-gold-ink)] flex items-center gap-1.5">
        <Compass size={14} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
        <span>TỔNG QUAN CUNG</span>
      </SectionHeading>
      <p className="m-0 text-[15px] leading-relaxed text-[var(--ink-deep)] break-words">
        {masterOverview.leadVi}
      </p>
      {hasAuxWeave && (
        <p className="m-0 text-[13.5px] leading-relaxed text-[var(--ink-secondary)] break-words">
          Ngoài chính tinh, bản cung tại chi {palace.branchVi}{' '}
          {masterOverview.catItems.length > 0 && (
            <>
              còn hội tụ Cát/Phụ tinh{' '}
              {masterOverview.catItems.map((item, idx) => (
                <span key={`weave-cat-${item.starName}`}>
                  {idx > 0 ? ', ' : ''}
                  <strong className="text-[var(--ink-deep)]">
                    {formatCueStarLabel(item)}
                  </strong>{' '}
                  ({extractConciseStarManifestation(item, palace.branchVi)})
                </span>
              ))}
            </>
          )}
          {masterOverview.catItems.length > 0 && masterOverview.satItems.length > 0
            ? '; đồng thời cần lưu ý '
            : masterOverview.satItems.length > 0
              ? 'có các sao cần lưu ý gồm '
              : ''}
          {masterOverview.satItems.map((item, idx) => (
            <span key={`weave-sat-${item.starName}`}>
              {idx > 0 ? ', ' : ''}
              <strong className="text-[var(--ink-deep)]">
                {formatCueStarLabel(item)}
              </strong>{' '}
              ({extractConciseStarManifestation(item, palace.branchVi)})
            </span>
          ))}
          .
        </p>
      )}
    </section>
  );

  const scholarlyAbstentionText = palaceReading?.abstentionVi ?? null;
  const showSuppressedSummaryInAccordion = Boolean(
    masterOverview.suppressedSummaryVi &&
      (!scholarlyAbstentionText ||
        !scholarlyAbstentionText.includes(masterOverview.suppressedSummaryVi)),
  );
  const scholarlyAbstentionAccordion =
    masterOverview.suppressedSummaryVi || scholarlyAbstentionText ? (
      <details
        data-testid="palace-scholarly-abstention"
        className="min-w-0 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1"
      >
        <summary
          style={{ minHeight: '44px' }}
          className="flex cursor-pointer items-center justify-between gap-2 py-2 text-xs font-semibold text-[var(--ink-secondary)] select-none"
        >
          <span>Cơ sở học thuật &amp; Cổ thư · Ghi chú phạm vi áp dụng quy tắc</span>
        </summary>
        <div className="pb-2 text-[13px] leading-relaxed text-[var(--ink-secondary)] break-words space-y-1.5">
          {showSuppressedSummaryInAccordion && (
            <p className="m-0">{masterOverview.suppressedSummaryVi}</p>
          )}
          {scholarlyAbstentionText && (
            <p data-testid="palace-grounded-abstention" className="m-0">
              {scholarlyAbstentionText}
            </p>
          )}
        </div>
      </details>
    ) : null;

  const askPalaceBlock = onAskAboutPalace ? (
    <div>
      <button
        type="button"
        data-testid="palace-ask-ai-btn"
        style={{ minHeight: '44px' }}
        onClick={() =>
          onAskAboutPalace(
            palace.palaceName,
            `Phân tích sâu cung ${palace.palaceName} (${palace.branchVi}) trên lá số này và lời khuyên thực tế cho năm nay?`,
          )
        }
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--vermilion-ink)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
      >
        <MessageSquareText size={15} aria-hidden="true" />
        <span>Hỏi Thầy Số về cung {palace.palaceName}</span>
      </button>
    </div>
  ) : null;

  const fivePalaceGroundedBlock =
    palaceReading && palaceReading.supported ? (
      <section
        data-testid="palace-grounded-tan-bien"
        aria-label={`Đối chiếu Tân Biên cho cung ${palace.palaceName}`}
        className="min-w-0 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 p-3 flex flex-col gap-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <SectionHeading className="m-0 text-sm font-bold text-[var(--ink-deep)] flex items-center gap-1.5">
            <BookOpen size={15} aria-hidden="true" className="shrink-0 text-[var(--vermilion-anchor)]" />
            <span>Đối chiếu Tân Biên ({palace.palaceName})</span>
          </SectionHeading>
          <span className="mono text-[11px] text-[var(--ink-muted)]">Nam Phái · 1956</span>
        </div>

        {palaceReading.vcdNoticeVi && (
          <p className="m-0 rounded-xs border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[13px] leading-relaxed text-[var(--ink-secondary)] break-words">
            {palaceReading.vcdNoticeVi}
          </p>
        )}

        {palaceReading.culturalScopeNoteVi && (
          <p className="m-0 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[13px] leading-relaxed text-[var(--ink-secondary)] break-words">
            {palaceReading.culturalScopeNoteVi}
          </p>
        )}

        {palaceReading.notes.length > 0 ? (
          <div className="flex flex-col gap-2.5 min-w-0">
            {palaceReading.notes.map((note) => (
              <article
                key={note.id}
                data-rule-id={note.id}
                className="min-w-0 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] p-2.5 flex flex-col gap-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[13px] font-bold text-[var(--ink-deep)] break-words">
                    {note.term}
                  </span>
                  <span className="mono text-xs font-medium text-[var(--ink-muted)]">
                    {note.section}
                  </span>
                </div>
                <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-deep)] break-words">
                  <GlossaryText text={note.meaningVi} enabled={isPlain} />
                </p>
                {note.practicalCueVi && (
                  <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)] break-words">
                    <strong>Gợi ý thực tế:</strong>{' '}
                    <GlossaryText text={note.practicalCueVi} enabled={isPlain} />
                  </p>
                )}
                <details className="min-w-0 border-t border-dashed border-[var(--border-fine)] pt-1">
                  <summary
                    style={{ minHeight: '44px' }}
                    className="flex cursor-pointer items-center justify-between gap-2 py-2 text-[13px] font-semibold text-[var(--ink-secondary)] select-none"
                  >
                    <span>Căn cứ nguồn &amp; điều kiện làm đổi lời luận</span>
                  </summary>
                  <div className="flex flex-col gap-1.5 pb-1 text-[13px] leading-relaxed text-[var(--ink-secondary)] break-words">
                    <p className="m-0">
                      <strong>Tọa độ:</strong> {note.placementVi}
                    </p>
                    <p className="m-0">{note.flipConditionVi}</p>
                    <p className="m-0 text-[var(--ink-muted)]">
                      <strong>Nguồn:</strong> {note.sourceVi}
                    </p>
                    {note.toanThuNoteVi && (
                      <p className="m-0 rounded-xs border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 py-2 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                        {note.toanThuNoteVi}
                      </p>
                    )}
                  </div>
                </details>
              </article>
            ))}
            {scholarlyAbstentionAccordion}
          </div>
        ) : (
          scholarlyAbstentionAccordion
        )}
      </section>
    ) : (
      scholarlyAbstentionAccordion
    );

  return (
    <div className="flex flex-col gap-3.5 text-[var(--ink-deep)]">
      {/* Palace Identity Header */}
      {!hideHeader && (
        <div className="pb-2.5 border-b border-[var(--border-fine)]">
          <h3 className="font-display text-lg font-bold text-[var(--ink-deep)] m-0">
            Cung {palace.palaceName} · {palace.stemVi} {palace.branchVi}
          </h3>
          <p className="mt-1 mb-0 text-xs text-[var(--ink-secondary)]">
            {!isPlain && <>Đại hạn {palace.daiHanStartAge}–{palace.daiHanEndAge} tuổi</>}
            {!isPlain && !isPhiTinh && (
              <>
                {' · '}
                <span className={`elem-${resolveStarElement(palace.trangSinhLabel, palace.branchIndex)}`}>
                  {palace.trangSinhLabel}
                </span>
                {' · '}
                <span className={`elem-${resolveStarElement(palace.thaiTueLabel, palace.branchIndex)}`}>
                  {palace.thaiTueLabel}
                </span>
                {palace.bacSyLabel ? (
                  <>
                    {' · '}
                    <span className={`elem-${resolveStarElement(palace.bacSyLabel, palace.branchIndex)}`}>
                      {palace.bacSyLabel}
                    </span>
                  </>
                ) : null}
              </>
            )}
            {isPhiTinh ? ` · Cung Can ${palace.stemVi}` : ''}
          </p>
        </div>
      )}

      {/* Master Astrologer Overview (Both Plain & Expert Modes) */}
      {masterOverviewBlock}

      {/* Plain Mode Lead: Everyday Cues & Ask AI */}
      {isPlain && (
        <>
          {palace.palaceName !== 'Tật Ách' && everydayCuesBlock}
          {askPalaceBlock}
        </>
      )}
      {/* Classical 2-Axis Assessment Card */}
      {!hideAssessmentCard && palaceScore && (
        <ClassicalPalaceAssessmentCard
          palaceScore={palaceScore}
          fallbackYear={luuNienSummary?.targetYear ?? null}
          silo={sheet.silo}
          showSummary={!isPlain}
        />
      )}

      {/* Verified Grounded Tân Biên Readings for 5 Non-Default Palaces (Phụ Mẫu, Nô Bộc, Thiên Di, Tử Tức, Huynh Đệ) */}
      {fivePalaceGroundedBlock}

      {/* Structural Tags */}
      <div className="flex flex-wrap gap-1.5">
        {palace.isMenh && <span className="vm-badge vm-badge-vermilion">MỆNH CHỦ CỤC</span>}
        {palace.isThan && <span className="vm-badge vm-badge-gold">THÂN CƯ</span>}
        {isLaiNhanHere && (
          <span className="vm-badge vm-badge-consensus">
            LAI NHÂN CUNG ({sheet.laiNhanCung?.stemVi})
          </span>
        )}
        {isDongHanHere && sheet.dongHan?.activeEntry && (
          <span className="vm-badge vm-badge-gold">
            ĐỒNG HẠN ({sheet.dongHan.activeEntry.nominalAge} TUỔI ÂM)
          </span>
        )}
        {isActiveDaiHanHere && (
          <span className="vm-badge vm-badge-gold">
            ĐANG TRONG ĐẠI HẠN {palace.daiHanStartAge}–{palace.daiHanEndAge}t
          </span>
        )}
        {isLuuNienHere && luuNienSummary && (
          <span className="vm-badge vm-badge-vermilion">
            LƯU NIÊN {luuNienSummary.targetYear} ({luuNienSummary.yearCanChiVi})
          </span>
        )}
        {isTieuHanHere && <span className="vm-badge">TIỂU HẠN NĂM ĐANG XEM</span>}
        {palace.tuanTrung && <span className="tuan-triet-pill">TUẦN TRUNG</span>}
        {palace.trietLo && <span className="tuan-triet-pill triet">TRIỆT LỘ</span>}
        {(palace.tuanTrung || palace.trietLo) && (
          <TermHelpPopover term="Tuần và Triệt">
            Tuần và Triệt có thể làm thay đổi cách luận. Cần xét cùng các sao trong cung và các cung liên quan.
          </TermHelpPopover>
        )}
        {palace.tamKhongTypes
          .filter((tk) => tk !== 'Tuần' && tk !== 'Triệt')
          .map((tk) => (
            <span key={tk} className="vm-badge">
              {tk}
            </span>
          ))}
        {!isPhiTinh &&
          palace.tuLinhPresent.map((tl) => (
            <span key={tl} className="vm-badge vm-badge-consensus">
              Tứ Linh: {tl}
            </span>
          ))}
        {!isPhiTinh && palace.palaceName !== 'Tật Ách' && palace.trangSinhLabel?.trim() && (
          <span
            data-testid="palace-detail-trang-sinh-badge"
            className={`vm-badge elem-${resolveStarElement(palace.trangSinhLabel.trim(), palace.branchIndex)}`}
            title="Vòng Tràng Sinh tại bản cung"
          >
            Vòng Tràng Sinh · {palace.trangSinhLabel.trim()}
          </span>
        )}
      </div>

      {/* Palace-Context AI Q&A Shortcut (Expert Mode Position) */}
      {!isPlain && askPalaceBlock}

      {/* Major Stars */}
      <section className="pt-3 border-t border-[var(--border-fine)]">
        <SectionHeading className="m-0 mb-2 text-sm font-bold text-[var(--ink-deep)]">Chính Tinh Tọa Thủ</SectionHeading>
        {palace.voChinhDieu ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 self-start">
              <span className="mono rounded-xs border border-dashed border-[var(--border-strong)] bg-[var(--bg-recessed)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-deep)]">
                Vô Chính Diệu — Mượn Chính tinh đối cung ({oppositePalace?.palaceName} · {oppositePalace?.branchVi})
              </span>
              <TermHelpPopover term="Vô Chính Diệu là gì?">
                Cung không có chính tinh tọa thủ nên mượn sức mạnh từ cung đối diện. Không phải cung xấu — người có cung này thường linh hoạt, dễ thích nghi.
              </TermHelpPopover>
            </div>
            {palace.borrowedMajorStars.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {palace.borrowedMajorStars.map((st) => renderStarPill(st, 'borrowed', oppositeBranch))}
              </div>
            ) : (
              <p className="m-0 text-xs text-[var(--ink-secondary)]">
                <GlossaryText
                  text="Đối cung cũng không có Chính tinh tọa thủ; xem xét kỹ Tứ Hóa và Tuần/Triệt, Tam Không đồng hội."
                  enabled={isPlain}
                />
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {palace.majorStars.map((st) => renderStarPill(st, 'major', palace.branchIndex))}
          </div>
        )}
      </section>

      {/* Minor Stars */}
      <section className="pt-3 border-t border-[var(--border-fine)]">
        {isPlain ? (
          <div>
            <button
              type="button"
              aria-expanded={showMinorStars}
              onClick={() =>
                setExpandedMinorBranch((prev) =>
                  prev === palace.branchIndex ? null : palace.branchIndex,
                )
              }
              className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
            >
              <span>
                Xem đủ các sao trong cung ({filteredMinorStars.length} phụ tinh)
              </span>
              {showMinorStars ? (
                <ChevronUp size={15} aria-hidden="true" />
              ) : (
                <ChevronDown size={15} aria-hidden="true" />
              )}
            </button>
          </div>
        ) : (
          <SectionHeading className="m-0 mb-2 text-sm font-bold text-[var(--ink-deep)]">
            {isPhiTinh ? 'Tứ Hóa Phụ Tinh (Tả · Hữu · Xương · Khúc)' : 'Phụ Tinh & Sát Tinh'}
          </SectionHeading>
        )}
        {showMinorStars && (
          <div className={`grid grid-cols-1 @md:grid-cols-2 gap-3 ${isPlain ? 'mt-3' : ''}`}>
            <div>
              <div className="mono mb-1.5 text-[11px] font-semibold text-[var(--ink-muted)]">
                VĂN / VÕ / CÁT TINH ({catMinorStars.length})
              </div>
              <div className="flex flex-col gap-1">
                {catMinorStars.length > 0 ? (
                  catMinorStars.map((st) => renderStarPill(st, 'cat', palace.branchIndex))
                ) : (
                  <span className="text-xs text-[var(--ink-muted)]">Không có</span>
                )}
              </div>
            </div>

            {(!isPhiTinh || satMinorStars.length > 0) && (
              <div>
                <div className="mono mb-1.5 text-[11px] font-semibold text-[var(--vermilion-ink)]">
                  SÁT / HÌNH / HAO TINH ({satMinorStars.length})
                </div>
                <div className="flex flex-col gap-1">
                  {satMinorStars.length > 0 ? (
                    satMinorStars.map((st) => renderStarPill(st, 'sat', palace.branchIndex))
                  ) : (
                    <span className="text-xs text-[var(--ink-muted)]">Không có</span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Phi Tinh Section */}
      {isPhiTinh &&
        (selfTransformsHere.length > 0 ||
          outwardOppositeHere.length > 0 ||
          incomingPhiTinhHere.length > 0 ||
          (palace.tuHoaClass && palace.tuHoaClass !== 'NONE')) && (
          <section className="pt-3 border-t border-[var(--border-fine)]">
            <SectionHeading className="m-0 mb-2 text-sm font-bold text-[var(--ink-deep)]">
              Phi Tinh &amp; Tự Hóa Cung Can ({palace.stemVi})
            </SectionHeading>
            <div className="flex flex-col gap-2 text-xs">
              {palace.tuHoaClass && palace.tuHoaClass !== 'NONE' && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong>Phân loại Tự Hóa:</strong>
                  <span className="vm-badge vm-badge-gold">
                    {palace.tuHoaClass === 'SONG_TU_HOA'
                      ? 'Song Tự Hóa'
                      : palace.tuHoaClass === 'HUONG_TAM'
                        ? 'Hướng Tâm ↓'
                        : 'Ly Tâm ↑'}
                  </span>
                </div>
              )}
              {selfTransformsHere.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong>Tự Hóa bản cung:</strong>
                  {selfTransformsHere.map((th) => (
                    <span
                      key={`self-${th.transform}-${th.starName}`}
                      className={`vm-badge ${th.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : 'vm-badge-gold'}`}
                    >
                      Tự {th.transform.replace('Hóa ', '')} ↑ ({th.starName})
                    </span>
                  ))}
                </div>
              )}
              {outwardOppositeHere.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong>Phóng Hóa sang đối cung ({oppositePalace?.palaceName}):</strong>
                  {outwardOppositeHere.map((th) => (
                    <span key={`opp-${th.transform}-${th.starName}`} className="vm-badge">
                      Xuất {th.transform}: {th.starName}
                    </span>
                  ))}
                </div>
              )}
              {incomingPhiTinhHere.length > 0 && (
                <div>
                  <strong>Mạch Lộc–Kỵ Phi Tinh chiếu/nhập từ cung khác:</strong>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {incomingPhiTinhHere.slice(0, 8).map((inc, idx) => (
                      <span
                        key={`inc-${inc.fromBranchIndex}-${inc.transform}-${idx}`}
                        className={`vm-badge ${
                          inc.transform === 'Hóa Kỵ'
                            ? 'vm-badge-vermilion'
                            : inc.relation === 'NHAP_CUNG'
                              ? 'vm-badge-consensus'
                              : ''
                        }`}
                      >
                        {inc.fromPalaceName} ({inc.fromStemVi}) phi {inc.transform.replace('Hóa ', '')} ({inc.starName} ·{' '}
                        {inc.relation === 'NHAP_CUNG' ? 'nhập' : 'xung'})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

      {/* Transits */}
      {(daiHanSihuaHere.length > 0 ||
        palace.luuDongTinh.length > 0 ||
        luuNienSihuaHere.length > 0 ||
        nguyetHanHere.length > 0) && (
        <section className="pt-3 border-t border-[var(--border-fine)]">
          <div className="mb-2 flex items-center gap-1.5">
            <SectionHeading className="m-0 text-sm font-bold text-[var(--ink-deep)]">
              Tứ Hóa Vận Hạn &amp; Lưu Động Tinh Năm {luuNienSummary?.targetYear ?? ''}
            </SectionHeading>
            <TermHelpPopover term="Tứ Hóa là gì?">
              4 năng lượng nổi bật: Hóa Lộc (thuận lợi, tài lộc), Hóa Quyền (chủ động, vị thế), Hóa Khoa (học vấn, quý nhân, hóa giải) và Hóa Kỵ (trở ngại cần chú tâm).
            </TermHelpPopover>
          </div>
          <div className="flex flex-col gap-2 text-xs">
            {daiHanSihuaHere.length > 0 && sheet.daiHanSihua && (
              <div className="flex flex-wrap items-center gap-1.5">
                <strong>
                  {sheet.daiHanSihua.sourceKind === 'DONG_HAN' ? 'Đồng Hạn Tứ Hóa' : 'Đại Hạn Tứ Hóa'} (Can {sheet.daiHanSihua.stemVi}):
                </strong>
                {daiHanSihuaHere.map((s) => (
                  <span
                    key={`dh-${s.transform}-${s.starName}`}
                    className={`vm-badge ${s.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : 'vm-badge-consensus'}`}
                  >
                    ĐH {s.transform}: {s.starName}
                  </span>
                ))}
              </div>
            )}
            {palace.luuDongTinh.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <strong>Lưu Động Tinh:</strong>
                {palace.luuDongTinh.map((st, idx) => (
                  <span key={`${st}-${idx}`} className={`vm-badge elem-${resolveStarElement(st, palace.branchIndex)}`}>
                    {st}
                  </span>
                ))}
              </div>
            )}
            {luuNienSihuaHere.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <strong>Lưu Niên Tứ Hóa:</strong>
                {luuNienSihuaHere.map((s) => (
                  <span key={`${s.transform}-${s.starName}`} className="vm-badge vm-badge-vermilion">
                    {s.transform}: {s.starName}
                  </span>
                ))}
              </div>
            )}
            {nguyetHanHere.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <strong>Nguyệt Hạn ghé cung:</strong>
                {nguyetHanHere.map((nh) => (
                  <span key={nh.lunarMonth} className="vm-badge vm-badge-gold">
                    Tháng {nh.lunarMonth} ÂL
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Quick-Jump Tam Hợp & Xung Chiếu */}
      <section className="pt-3 border-t border-[var(--border-fine)]">
        <div className="mb-2 flex items-center gap-1.5">
          <SectionHeading className="m-0 text-sm font-bold text-[var(--ink-deep)] flex items-center gap-1.5">
            <Compass size={15} aria-hidden="true" />
            <span>Các cung liên quan trên Địa Bàn (Tam Hợp &amp; Đối Cung)</span>
          </SectionHeading>
          <TermHelpPopover term="Tam Phương Tứ Chính">
            Mỗi cung luôn chịu ảnh hưởng từ 3 cung liên kết: 2 cung Tam Hợp (nền tảng hỗ trợ) và 1 cung Xung Chiếu đối diện (tác động trực tiếp từ bên ngoài).
          </TermHelpPopover>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Tam Hợp (+4)', branch: tamHop1Branch },
            { label: 'Tam Hợp (+8)', branch: tamHop2Branch },
            { label: 'Xung Chiếu (+6)', branch: oppositeBranch },
          ].map(({ label, branch }) => {
            const target = sheet.palacesByBranch[branch];
            if (!target) return null;
            return (
              <button
                key={`${label}-${branch}`}
                type="button"
                onClick={() => onSelectBranch?.(branch)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-xs font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <span>
                  {label}: {target.palaceName} ({target.branchVi})
                </span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Grounded Everyday Symbolic Mapping ("Ứng Tượng Đời Thường") — Expert Mode Position */}
      {!isPlain && palace.palaceName !== 'Tật Ách' && everydayCuesBlock}

      {/* Matching Domain Provenance Chips (Expert Mode Only) */}
      {!isPlain && matchingChips.length > 0 && (() => {
        const catCount = matchingChips.filter((c) => c.polarity === 'CAT').length;
        const hungCount = matchingChips.filter((c) => c.polarity === 'HUNG').length;
        const visibleChips = showAllMatchingChips ? matchingChips : matchingChips.slice(0, 6);
        return (
          <section className="pt-3 border-t border-[var(--border-fine)]">
            <SectionHeading className="m-0 mb-2 text-sm font-bold text-[var(--ink-deep)] flex items-center gap-1.5">
              <BookOpen size={15} aria-hidden="true" />
              <span>Luận giải chi tiết cho cung này ({matchingChips.length})</span>
            </SectionHeading>
            <div
              data-testid="palace-provenance-summary"
              className="mb-2.5 flex flex-wrap items-center gap-1.5 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)]/60 px-2.5 py-1.5 text-[11px] text-[var(--ink-secondary)]"
            >
              <span className="mono font-semibold text-[var(--ink-deep)]">
                {getSchoolShortLabel(sheet.silo)} · Đối chiếu cục bộ
              </span>
              {catCount > 0 && (
                <span className="vm-badge vm-badge-consensus">{catCount} điểm thuận</span>
              )}
              {hungCount > 0 && (
                <span className="vm-badge vm-badge-vermilion">{hungCount} điểm lưu tâm</span>
              )}
              <span className="mono text-[var(--ink-muted)]">
                Tổng {matchingChips.length} căn cứ
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {visibleChips.map((chip) => (
                <div key={chip.nodeId} className="pt-2 border-t border-dashed border-[var(--border-fine)]">
                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    <span
                      className={`vm-badge ${
                        chip.polarity === 'CAT'
                          ? 'vm-badge-consensus'
                          : chip.polarity === 'HUNG'
                            ? 'vm-badge-vermilion'
                            : ''
                      }`}
                    >
                      {chip.badgeText}
                    </span>
                    {chip.rarityPct !== undefined && (
                      <span className="mono text-[11px] text-[var(--ink-muted)]">
                        Tỷ lệ gặp: {chip.rarityPct.toFixed(2)}%
                      </span>
                    )}
                  </div>
                  <p className="m-0 mb-1 text-sm leading-relaxed text-[var(--ink-deep)]">{chip.claimVi}</p>
                  {chip.actionableAdviceVi && (
                    <p className="m-0 mb-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                      <strong>Gợi ý:</strong> {chip.actionableAdviceVi}
                    </p>
                  )}
                  {showScholarlyXRay && (
                    <div className="mono mt-1 text-xs text-[var(--ink-muted)]">
                      {chip.hanziOriginal && <span lang="zh-Hant">{chip.hanziOriginal} </span>}
                      {chip.hanViet && <em>({chip.hanViet}) </em>}
                      {chip.literalMeaningVi ? `— ${chip.literalMeaningVi} · ` : ''}
                      Nguồn: {chip.classicalSource} · Mã: {chip.nodeId}
                    </div>
                  )}
                </div>
              ))}
            </div>
            {matchingChips.length > 6 && (
              <button
                type="button"
                data-testid="palace-provenance-toggle-all"
                onClick={() => setShowAllMatchingChips((prev) => !prev)}
                className="mt-2.5 inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                {showAllMatchingChips
                  ? 'Thu gọn bớt căn cứ'
                  : `Xem thêm ${matchingChips.length - 6} căn cứ còn lại`}
              </button>
            )}
          </section>
        );
      })()}
    </div>
  );
}
