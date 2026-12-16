import type { GroundedTopicReading } from '../../../../../shared/groundedReadingTypes';
import type { BirthProfileState } from '../../lib/urlState';
import type { WebFullBundle } from '../../types/viewModels';
import { annualFocusReadings, type AnnualFocusNote } from './annualFocusReadings';
import { annualScopeReading } from './annualScopeReading';
import {
  evaluateAnnualCrossCheck,
  evaluateCareerCrossCheck,
  evaluateRelationshipCrossCheck,
  evaluateSelfCrossCheck,
  evaluateWealthCrossCheck,
  type IndependentCrossCheck,
} from './baziCrossCheck';
import { careerMonthFacts, careerSourceComparison } from './careerSourceComparison';
import { careerRelationshipSourceReadings } from './careerRelationshipSourceReadings';
import { describeHealthCulturalFacts, describePalaceAbstention, describePalacesAbstention } from './groundedNote';
import { menhThanReading } from './menhThanReading';
import { buildPlainReadingModel, type PlainLifeCard } from './plainVietnameseTranslator';
import { relationshipSourceComparison } from './relationshipSourceComparison';
import { selfFocusReadings } from './selfFocusReadings';
import { selfSourceReading } from './selfSourceReading';
import { wealthSourceReadings } from './wealthSourceReadings';

export type ContinuousChapterId = 'ban-than' | 'nghe' | 'tai-dien' | 'tinh-cam' | 'suc-khoe' | 'theo-nam';

export interface ContinuousChapter {
  id: ContinuousChapterId;
  titleVi: string;
  supported: boolean;
  abstentionVi?: string;
  menhThan?: ReturnType<typeof menhThanReading>;
  selfReading?: ReturnType<typeof selfSourceReading>;
  reviewedCard?: PlainLifeCard;
  notes: ReturnType<typeof careerRelationshipSourceReadings>;
  wealth: ReturnType<typeof wealthSourceReadings>;
  baziComparison?: string;
  baziCrossCheck?: IndependentCrossCheck;
  groundedReading?: GroundedTopicReading;
  healthBranchVi?: string;
  healthFactualVi?: string;
  annual?: { reading?: string; source?: string; positionText?: string };
  annualFocus?: AnnualFocusNote[];
}

function reviewedCard(card: PlainLifeCard | undefined): PlainLifeCard | undefined {
  if (!card || !card.scholarlyBasis.sourceNoteVi || card.deepParagraphsVi.length === 0) return undefined;
  return card;
}

export function buildContinuousReadingChapters(bundle: WebFullBundle, profile: BirthProfileState): ContinuousChapter[] {
  const model = buildPlainReadingModel(bundle, profile);
  const card = (id: PlainLifeCard['id']) => model.lifeCards.find((entry) => entry.id === id);
  const notes = careerRelationshipSourceReadings(bundle);
  const hasHour = bundle.effectiveShichenBranch != null && !bundle.activeSheet.isInvariantMasked &&
    bundle.expertReport?.mode !== 'INVARIANT_ONLY';
  const isNamPhai = bundle.activeSheet.silo === 'nam-phai';

  const palaceByName = (name: string) => bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === name);

  const SELF_STRUCTURAL_BG_SECTIONS = new Set(['4.1.2', '4.1.3', '16.2', '16.3.1']);
  const menhThan = menhThanReading(bundle);
  const selfReading = selfSourceReading(bundle);
  const selfFocus = selfFocusReadings(bundle);
  const selfSupported = Boolean(
    menhThan || selfReading || selfFocus.some((note) => !SELF_STRUCTURAL_BG_SECTIONS.has(note.section)),
  );
  const hasAnySelfContent = Boolean(menhThan || selfReading || selfFocus.length > 0);
  const selfCrossCheck = hasAnySelfContent && hasHour
    ? evaluateSelfCrossCheck(bundle, menhThan, selfReading, selfFocus, true)
    : undefined;
  const selfGrounded = hasHour && isNamPhai ? bundle.groundedReadings?.['ban-than'] : undefined;
  const chapters: ContinuousChapter[] = [{
    id: 'ban-than',
    titleVi: 'Bản thân',
    supported: selfSupported,
    abstentionVi: selfSupported ? undefined
      : describePalacesAbstention([palaceByName('Mệnh'), palaceByName('Phúc Đức')], 'Mệnh, Thân hoặc Phúc Đức'),
    menhThan, selfReading, notes: selfFocus, wealth: [],
    baziCrossCheck: selfCrossCheck,
    groundedReading: selfGrounded,
  }];

  const CAREER_CROSS_PALACE_SECTIONS = new Set(['20.8', '20.9', '20.12', '20.13']);
  const careerCard = reviewedCard(card('su-nghiep'));
  const careerNotes = notes.filter((note) => note.palace === 'Quan Lộc');
  const careerSupported = Boolean(
    careerCard || careerNotes.some((note) => !CAREER_CROSS_PALACE_SECTIONS.has(note.section)),
  );
  const hasAnyCareerContent = Boolean(careerCard || careerNotes.length > 0);
  const careerComparison = hasAnyCareerContent && hasHour
    ? careerSourceComparison(bundle.bazi, true, true) ?? careerMonthFacts(bundle.bazi, true, true)
    : undefined;
  const careerCrossCheck = hasAnyCareerContent && hasHour
    ? evaluateCareerCrossCheck(bundle, careerCard, careerNotes, true)
    : undefined;
  const careerGrounded = hasHour && isNamPhai ? bundle.groundedReadings?.['nghe-nghiep'] : undefined;
  chapters.push({
    id: 'nghe', titleVi: 'Nghề', supported: careerSupported,
    abstentionVi: careerSupported ? undefined : describePalaceAbstention(palaceByName('Quan Lộc'), 'chủ đề nghề'),
    reviewedCard: careerCard, notes: careerNotes, wealth: [], baziComparison: careerComparison, baziCrossCheck: careerCrossCheck,
    groundedReading: careerGrounded,
  });

  const wealth = wealthSourceReadings(bundle);
  const wealthCrossCheck = wealth.length > 0 && hasHour
    ? evaluateWealthCrossCheck(bundle, wealth, true)
    : undefined;
  const wealthGrounded = hasHour && isNamPhai ? bundle.groundedReadings?.['tai-dien'] : undefined;
  chapters.push({
    id: 'tai-dien', titleVi: 'Tài–Điền', supported: wealth.length > 0,
    abstentionVi: wealth.length > 0 ? undefined
      : describePalacesAbstention([palaceByName('Tài Bạch'), palaceByName('Điền Trạch')], 'Tài Bạch hoặc Điền Trạch'),
    notes: [], wealth,
    baziCrossCheck: wealthCrossCheck,
    groundedReading: wealthGrounded,
  });

  const relationshipCard = reviewedCard(card('tinh-cam'));
  const relationshipNotes = notes.filter((note) => note.palace === 'Phu Thê');
  const relationshipSupported = Boolean(relationshipCard || relationshipNotes.length > 0);
  const relationshipComparison = relationshipSupported && hasHour
    ? relationshipSourceComparison(bundle.bazi, true, true)
    : undefined;
  const relationshipCrossCheck = relationshipSupported && hasHour
    ? evaluateRelationshipCrossCheck(bundle, relationshipCard, relationshipNotes, true)
    : undefined;
  const relationshipGrounded = hasHour && isNamPhai ? bundle.groundedReadings?.['phu-the'] : undefined;
  chapters.push({
    id: 'tinh-cam', titleVi: 'Tình cảm', supported: relationshipSupported,
    abstentionVi: relationshipSupported ? undefined : describePalaceAbstention(palaceByName('Phu Thê'), 'Phu Thê'),
    reviewedCard: relationshipCard, notes: relationshipNotes, wealth: [], baziComparison: relationshipComparison, baziCrossCheck: relationshipCrossCheck,
    groundedReading: relationshipGrounded,
  });

  const healthPalace = palaceByName('Tật Ách');
  chapters.push({
    id: 'suc-khoe', titleVi: 'Sức khỏe/Tật Ách', supported: false,
    abstentionVi: isNamPhai
      ? 'Chưa có quy tắc nguồn đã rà cho Tật Ách ở lá số này; không suy diễn bệnh tật hay lời khuyên y tế. Theo Tử Vi Đẩu Số Tân Biên (phần II mục 11), cung này vốn cần phối chiếu cùng Mệnh, Thân và Phúc Đức và các mục chi tiết thiên về mô tả tật bệnh truyền thống nên hệ thống chỉ nêu dữ kiện cung, không diễn giải thành nhận định sức khỏe.'
      : 'Chưa có quy tắc nguồn đã rà cho Tật Ách ở lá số này; không suy diễn bệnh tật hay lời khuyên y tế. Hệ thống chỉ nêu dữ kiện vị trí cung theo hệ phái đang chọn, không áp dụng chéo quy tắc từ hệ phái khác và không diễn giải thành nhận định sức khỏe.',
    healthBranchVi: healthPalace?.branchVi,
    healthFactualVi: describeHealthCulturalFacts(healthPalace),
    notes: [], wealth: [],
  });

  const year = bundle.activeSheet.luuNienSummary;
  const annualPalace = year && bundle.activeSheet.palacesByBranch.find((palace) => palace.branchIndex === year.luuNienPalaceBranch);
  const minorPalace = year && bundle.activeSheet.palacesByBranch.find((palace) => palace.branchIndex === year.tieuHanPalaceBranch);
  const annualScope = annualScopeReading(bundle);
  const annualFocus = annualFocusReadings(bundle);
  const annualCrossCheck = hasHour && (annualScope || (year && annualPalace && minorPalace))
    ? evaluateAnnualCrossCheck(bundle, annualFocus, true)
    : undefined;
  const annualGrounded = hasHour && isNamPhai ? bundle.groundedReadings?.['theo-nam'] : undefined;
  if (annualScope) {
    chapters.push({
      id: 'theo-nam', titleVi: 'Theo năm', supported: true,
      annual: { reading: annualScope.reading, source: annualScope.source },
      annualFocus,
      notes: [], wealth: [],
      baziCrossCheck: annualCrossCheck,
      groundedReading: annualGrounded,
    });
  } else if (year && annualPalace && minorPalace) {
    chapters.push({
      id: 'theo-nam', titleVi: 'Theo năm', supported: true,
      annual: { positionText: `Năm ${year.targetYear} (${year.yearCanChiVi}), lưu niên ở cung ${annualPalace.palaceName} (${annualPalace.branchVi}); tiểu hạn ở cung ${minorPalace.palaceName} (${minorPalace.branchVi}). Đây là vị trí trên lá số, chưa đủ để kết luận diễn biến của năm.` },
      annualFocus,
      notes: [], wealth: [],
      baziCrossCheck: annualCrossCheck,
      groundedReading: annualGrounded,
    });
  } else {
    chapters.push({
      id: 'theo-nam', titleVi: 'Theo năm', supported: false,
      abstentionVi: 'Chưa có quy tắc nguồn hoặc dữ liệu lưu niên–tiểu hạn đã xác định cho phần Theo năm ở lá số này.',
      annualFocus: [],
      notes: [], wealth: [],
      groundedReading: annualGrounded,
    });
  }
  return chapters;
}
