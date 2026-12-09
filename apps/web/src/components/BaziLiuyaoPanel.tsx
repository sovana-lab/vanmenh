import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Coins,
  Columns3,
  X,
} from 'lucide-react';
import { m, useReducedMotion } from 'motion/react';
import { sacredAudio } from '../lib/sacredAudio';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import type { LiuyaoLineValue, WebBaziViewModel, WebLiuyaoViewModel } from '../types/viewModels';
import { LiuyaoCoinRitual3D } from './LiuyaoCoinRitual3D';
import { TermHelpPopover } from './ui/term-help-popover';
import type { LiuyaoJournalPanelProps } from './LiuyaoJournalPanel';
import {
  BRANCH_HANZI,
  DayMasterStrengthGaugeSvg,
  ELEMENT_VISUAL_META,
  FiveElementsPentagonSvg,
  STEM_HANZI,
} from './BaziVisualizations';

// ponytail: keep LiuyaoJournalPanel + liuyaoJournal in a separate lazy chunk (~0 B in entry index-*.js),
// while caching the resolved module once preloaded so post-reload rendering has zero Suspense race.
let resolvedJournalComponent: ComponentType<LiuyaoJournalPanelProps> | null = null;
let journalLoaderPromise: Promise<{ default: ComponentType<LiuyaoJournalPanelProps> }> | null = null;

function loadLiuyaoJournalChunk(): Promise<{ default: ComponentType<LiuyaoJournalPanelProps> }> {
  if (!journalLoaderPromise) {
    journalLoaderPromise = import('./LiuyaoJournalPanel')
      .then((mod) => {
        resolvedJournalComponent = mod.LiuyaoJournalPanel;
        return { default: mod.LiuyaoJournalPanel };
      })
      .catch((err) => {
        journalLoaderPromise = null;
        lazyJournalComponent = lazy(loadLiuyaoJournalChunk);
        throw err;
      });
  }
  return journalLoaderPromise;
}

export function preloadLiuyaoJournal(): void {
  void loadLiuyaoJournalChunk().catch(() => {
    // Swallow transient preload failures so no unhandledrejection fires; next retry re-imports cleanly
  });
}

let lazyJournalComponent = lazy(loadLiuyaoJournalChunk);

export interface BaziLiuyaoPanelProps {
  bazi: WebBaziViewModel;
  liuyao: WebLiuyaoViewModel;
  castMode: 'mai-hoa' | 'coin-cast';
  onCastMaiHoa: () => void;
  onCastThreeCoins: () => void;
  onReplayLiuyaoLines?: (lines: readonly LiuyaoLineValue[]) => void;
  showScholarlyXRay?: boolean;
  defaultLiuyaoOpen?: boolean;
  hasBirthDate?: boolean;
  isInvariantOnly?: boolean;
  onOpenCalibration?: () => void;
  /** 'realm5' renders the explicit segmented tab switch (Gieo Quẻ | Tứ Trụ); 'stacked' keeps both for Step 3 2D tab. */
  mode?: 'realm5' | 'stacked';
  activeSection?: 'gieo-que' | 'bat-tu';
  onChangeSection?: (section: 'gieo-que' | 'bat-tu') => void;
  /** Incremented when an external dock button explicitly casts 3 coins so the 6-line table reveals immediately. */
  revealDetailTrigger?: number;
}

const PHU_UC_METHOD_LABEL: Record<
  NonNullable<WebBaziViewModel['phuUcDungThan']>['method'],
  string
> = {
  THONG_QUAN: 'Thông Quan Phù Ức',
  PHU_UC: 'Phù Ức Cân Bằng',
  CAN_BANG_DIEU_TIET: 'Trung Hòa Điều Tiết',
};

const PILLAR_POS_LABEL: Record<'year' | 'month' | 'day' | 'hour', string> = {
  year: 'Năm',
  month: 'Tháng',
  day: 'Ngày',
  hour: 'Giờ',
};

const BRANCH_INTERACTION_LABEL: Record<string, string> = {
  LUC_HOP: 'Lục Hợp',
  LUC_XUNG: 'Lục Xung',
  TAM_HOP: 'Tam Hợp',
  BAN_TAM_HOP: 'Bán Tam Hợp',
  TAM_HOI: 'Tam Hội',
  TAM_HINH: 'Tam Hình',
  LUC_HAI: 'Lục Hại',
  TUONG_PHA: 'Tương Phá',
};

const STEM_INTERACTION_LABEL: Record<string, string> = {
  NGU_HOP: 'Ngũ Hợp',
  THIEN_CAN_XUNG: 'Thiên Can Xung',
};

const SYNTHESIS_MODE_LABEL: Record<string, string> = {
  CONVERGENT: 'Phù Ức & Điều Hậu Đồng Quy',
  DIEU_HAU_PRIMARY: 'Ưu tiên Điều Hậu',
  PHU_UC_PRIMARY: 'Ưu tiên Phù Ức',
  TONG_CACH: 'Tòng Cách / Chuyên Vượng',
};

const LIUYAO_SUMMARY_TAG_LABEL: Record<string, string> = {
  QUE_LUC_HOP: 'Quẻ Lục Hợp',
  QUE_LUC_XUNG: 'Quẻ Lục Xung',
  HOA_LUC_HOP: 'Quẻ Biến Lục Hợp',
  HOA_LUC_XUNG: 'Quẻ Biến Lục Xung',
  XUNG_HOA_HOP: 'Xung Phùng Hợp',
  HOP_HOA_XUNG: 'Hợp Phùng Xung',
  PHAN_NGAM: 'Phản Ngâm',
  PHUC_NGAM: 'Phục Ngâm',
  DU_HON: 'Quẻ Du Hồn',
  QUY_HON: 'Quẻ Quy Hồn',
  TINH_QUAI: 'Quẻ Tĩnh',
};

function buildPlainLiuyaoVerdict(liuyao: WebLiuyaoViewModel, topic: string): {
  titleLine: string;
  natureLine: string;
  actionLine: string;
} {
  const movingLines = liuyao.linesBottomToTop.filter((ln) => ln.isMoving);
  const theLine = liuyao.linesBottomToTop.find((ln) => ln.isThe);
  const ungLine = liuyao.linesBottomToTop.find((ln) => ln.isUng);

  const titleLine = liuyao.transformedNameVi
    ? `Quẻ ${liuyao.primaryNameVi} chuyển biến sang ${liuyao.transformedNameVi} (họ ${liuyao.primaryHouseVi}).`
    : `Quẻ ${liuyao.primaryNameVi} — Quẻ Tĩnh (họ ${liuyao.primaryHouseVi}).`;

  const theDesc = theLine ? `${theLine.relativeVi} (hành ${theLine.elementVi})` : 'bản thân người hỏi';
  const ungDesc = ungLine ? `${ungLine.relativeVi} (hành ${ungLine.elementVi})` : 'hoàn cảnh bên ngoài';

  let natureLine: string;
  let actionLine: string;

  if (movingLines.length === 0) {
    natureLine = `Cục diện đang ổn định, ít biến cố đột ngột; vị thế của bạn nghiêng về ${theDesc} đối ứng với ${ungDesc}.`;
    actionLine = topic
      ? `Với việc "${topic}", nên giữ nhịp đều, củng cố nền tảng sẵn có thay vì đổi hướng gấp.`
      : 'Nên giữ nhịp ổn định, ưu tiên hoàn thiện việc đang làm trước khi mở thêm cam kết mới.';
  } else if (movingLines.length <= 2) {
    const movingNums = movingLines.map((ln) => `Hào ${ln.lineNumber}`).join(' & ');
    natureLine = `Có chuyển nhịp tập trung tại ${movingNums}, báo hiệu sự việc đang bước sang giai đoạn ${liuyao.transformedNameVi ?? 'mới'} với trọng tâm quanh ${theDesc}.`;
    actionLine = topic
      ? `Với việc "${topic}", có thể chủ động tiến từng bước có kiểm chứng, đặc biệt chú ý yếu tố ${ungDesc}.`
      : `Thuận lợi để chủ động gỡ nút thắt then chốt; nên đối chiếu rõ ràng điều kiện từ phía ${ungDesc} trước khi chốt.`;
  } else {
    natureLine = `Có ${movingLines.length} hào cùng chuyển động — bối cảnh biến hóa nhanh, kết cục nghiêng mạnh về xu hướng của quẻ biến ${liuyao.transformedNameVi ?? liuyao.primaryNameVi}.`;
    actionLine = topic
      ? `Với việc "${topic}", chưa nên đặt cược toàn lực trong một lần; hãy chia nhỏ quyết định và chừa đường lùi an toàn.`
      : 'Tránh quyết định nóng vội khi nhiều biến số đang dịch chuyển; hãy quan sát thêm nhịp thực tế và giữ biên an toàn.';
  }

  return { titleLine, natureLine, actionLine };
}

export function BaziLiuyaoPanel({
  bazi,
  liuyao,
  castMode,
  onCastMaiHoa,
  onCastThreeCoins,
  onReplayLiuyaoLines,
  showScholarlyXRay = false,
  defaultLiuyaoOpen = false,
  hasBirthDate = true,
  isInvariantOnly = false,
  onOpenCalibration,
  mode = 'stacked',
  activeSection,
  onChangeSection,
  revealDetailTrigger = 0,
}: BaziLiuyaoPanelProps) {
  const shouldReduceMotion = useReducedMotion();
  const [internalSection, setInternalSection] = useState<'gieo-que' | 'bat-tu'>(
    defaultLiuyaoOpen ? 'gieo-que' : hasBirthDate ? 'bat-tu' : 'gieo-que',
  );
  // Collapsed by default in Realm V so users read the 3-line plain Vietnamese verdict first
  const [detailTableOpen, setDetailTableOpen] = useState(false);
  const [strengthBreakdownOpen, setStrengthBreakdownOpen] = useState(false);
  const [zhouyiAllLinesOpen, setZhouyiAllLinesOpen] = useState(false);
  const [showZhouyiHanzi, setShowZhouyiHanzi] = useState(false);
  const [inquiryTopic, setInquiryTopic] = useState('');
  const [JournalComponent] = useState<ComponentType<LiuyaoJournalPanelProps>>(
    () => resolvedJournalComponent ?? lazyJournalComponent,
  );

  const currentSection = activeSection ?? internalSection;
  const strengthBreakdown = bazi.strengthBreakdown as
    | (NonNullable<WebBaziViewModel['strengthBreakdown']> & {
        supportScoreBps?: number;
        tietHaoKhacScoreBps?: number;
        interactionAdjustmentBps?: number;
      })
    | undefined;
  const effectiveScoreBps =
    strengthBreakdown?.effectiveDayMasterScoreBps ?? bazi.dayMasterScoreBps;
  const scorePct = (effectiveScoreBps / 100).toFixed(1);
  const strengthRatio = Math.min(1, Math.max(0.04, effectiveScoreBps / 10000));
  const isBorderlineStrength = effectiveScoreBps >= 4600 && effectiveScoreBps <= 5400;

  useEffect(() => {
    if (revealDetailTrigger > 0) {
      setDetailTableOpen(true);
    }
  }, [revealDetailTrigger]);

  const handleSwitchSection = (next: 'gieo-que' | 'bat-tu') => {
    sacredAudio.playWoodblockTap();
    if (onChangeSection) {
      onChangeSection(next);
    } else {
      setInternalSection(next);
    }
  };

  const verdict = buildPlainLiuyaoVerdict(liuyao, inquiryTopic.trim());
  const showLiuyao = mode === 'stacked' || currentSection === 'gieo-que';
  const showBazi = mode === 'stacked' || currentSection === 'bat-tu';

  const renderBaziMissingPrompt = () => (
    <section aria-labelledby="bazi-missing-heading" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      <div className="vm-card-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="vm-section-index">Tứ Trụ Bát Tự · Cá nhân hóa</span>
          <h2 id="bazi-missing-heading" className="vm-section-title" style={{ marginTop: '0.2rem' }}>
            Khắc ngày giờ sinh để lập chính xác 4 Bia Đá Tứ Trụ cá nhân
          </h2>
          <p className="vm-subtitle">
            Tứ Trụ Tử Bình cần chính xác ngày, tháng, năm và giờ sinh thật của bạn để tính Nhật Chủ,
            Ngũ Hành Dụng Thần và chu kỳ Đại Vận 10 năm.
          </p>
        </div>
      </div>

      {onOpenCalibration && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <button
            type="button"
            className="vm-btn vm-btn-primary"
            style={{ minHeight: '44px' }}
            onClick={() => {
              sacredAudio.playWoodblockTap();
              onOpenCalibration();
            }}
          >
            <span>Khắc ngày giờ sinh</span>
            <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
          </button>

          {mode === 'realm5' && (
            <button
              type="button"
              className="vm-btn"
              style={{ minHeight: '44px' }}
              onClick={() => handleSwitchSection('gieo-que')}
            >
              <Coins size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Quay lại Gieo Quẻ hỏi việc</span>
            </button>
          )}
        </div>
      )}
    </section>
  );

  const renderBaziContent = () => {
    const visibleStemInteractions = (bazi.interactions?.stemInteractions ?? []).filter(
      (si) => !isInvariantOnly || !si.positions.includes('hour'),
    );
    const visibleBranchInteractions = (bazi.interactions?.branchInteractions ?? []).filter(
      (bi) => !isInvariantOnly || !bi.positions.includes('hour'),
    );
    const invariantBranchByPos: Record<'year' | 'month' | 'day', string> = {
      year: bazi.pillars[0]?.branchVi ?? '',
      month: bazi.pillars[1]?.branchVi ?? '',
      day: bazi.pillars[2]?.branchVi ?? '',
    };
    const visibleThanSat = (bazi.thanSat ?? []).flatMap((ts) => {
      if (!isInvariantOnly) return [ts];
      const invPositions = ts.pillarPositions.filter(
        (pos): pos is 'year' | 'month' | 'day' => pos !== 'hour',
      );
      if (invPositions.length === 0) return [];
      const invBranches = Array.from(
        new Set(invPositions.map((pos) => invariantBranchByPos[pos]).filter(Boolean)),
      );
      return [{ ...ts, pillarPositions: invPositions, branchesVi: invBranches }];
    });

    return (
      <section aria-labelledby="bazi-card-heading">
        <div className="vm-card-header">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 id="bazi-card-heading" className="vm-section-title">
                <span className="vm-section-index" style={{ marginRight: '0.55rem' }}>
                  Bát Tự
                </span>
                Tứ Trụ Tử Bình · Nhật Chủ {bazi.dayMasterStemVi} ({bazi.dayMasterElement})
              </h3>
              <TermHelpPopover term="Tứ Trụ Tử Bình · Nhật Chủ">
                Bát Tự quy đổi Năm–Tháng–Ngày–Giờ sinh thành 4 cặp Can Chi (8 chữ). Nhật Chủ là hành của ngày sinh, đại diện cho chính bạn.
              </TermHelpPopover>
            </div>
            <p className="vm-subtitle">
              Đo lường vượng suy nguyên khí bản mệnh, xác định Dụng Thần cân bằng Ngũ Hành và cách ứng dụng vào nhịp sống thường ngày.
            </p>
          </div>
          {isInvariantOnly ? (
            <div className="inline-flex items-center gap-1.5">
              <span className="vm-badge vm-badge-gold">Chế độ bảo toàn · 3 trụ bất biến</span>
              <TermHelpPopover term="Chế độ bảo toàn · 3 trụ bất biến">
                Khi chưa khóa giờ sinh, hệ thống chỉ hiện phần chắc chắn đúng theo ngày tháng năm sinh và tạm ẩn Trụ Giờ để tránh luận đoán sai lệch.
              </TermHelpPopover>
            </div>
          ) : (
            <span
              className={`vm-badge ${
                bazi.strengthClass === 'THAN_VUONG'
                  ? 'vm-badge-vermilion'
                  : bazi.strengthClass === 'THAN_NHUOC'
                    ? 'vm-badge-gold'
                    : 'vm-badge-consensus'
              }`}
            >
              {bazi.strengthLabelVi} · {scorePct}%
              {showScholarlyXRay ? ` (${effectiveScoreBps} bps)` : ''}
            </span>
          )}
        </div>

        {isInvariantOnly && (
          <div
            className="vm-callout vm-callout-gold"
            role="status"
            style={{ marginBottom: '0.9rem', fontSize: '0.9rem' }}
          >
            <strong>CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH:</strong> Chỉ hiển thị 3 trụ bất biến (Năm – Tháng – Ngày) và ẩn Trụ Giờ cho tới khi bạn hoàn tất Khảo Giờ Sinh.
          </div>
        )}

        {/* Strength Bar (GPU scaleX only) — hidden when hour is unconfirmed */}
        {!isInvariantOnly && (
          <div style={{ marginBottom: '1.1rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '0.5rem',
                flexWrap: 'wrap',
                fontSize: '0.75rem',
                marginBottom: '0.35rem',
              }}
            >
              <span className="mono" style={{ color: 'var(--ink-muted)' }}>
                Thân Nhược (&le;44%)
              </span>
              <span className="mono" style={{ fontWeight: 600, color: 'var(--ink-deep)' }}>
                Độ mạnh của bản mệnh: {scorePct}%
              </span>
              <span className="mono" style={{ color: 'var(--ink-muted)' }}>
                Thân Vượng (&ge;52%)
              </span>
            </div>
            <div
              style={{
                height: '8px',
                background: 'var(--bg-recessed)',
                borderRadius: 'var(--radius-xs)',
                overflow: 'hidden',
                position: 'relative',
                border: '1px solid var(--border-fine)',
              }}
            >
              <m.div
                initial={shouldReduceMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: strengthRatio }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.35,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{
                  width: '100%',
                  height: '100%',
                  transformOrigin: 'left center',
                  background:
                    bazi.strengthClass === 'THAN_VUONG'
                      ? 'var(--vermilion-anchor)'
                      : bazi.strengthClass === 'THAN_NHUOC'
                        ? 'var(--astral-gold)'
                        : 'var(--elem-moc)',
                }}
              />
            </div>

            {strengthBreakdown && (() => {
              const supportBps = strengthBreakdown.supportScoreBps ?? bazi.dayMasterScoreBps;
              const oppBps =
                strengthBreakdown.tietHaoKhacScoreBps ?? Math.max(0, 10000 - supportBps);
              const adjBps =
                strengthBreakdown.interactionAdjustmentBps ??
                effectiveScoreBps - bazi.dayMasterScoreBps;
              const adjSign = adjBps > 0 ? '+' : adjBps < 0 ? '−' : '';
              const adjPctLabel = `${adjSign}${(Math.abs(adjBps) / 100).toFixed(1)}%`;
              const rootedLabels = strengthBreakdown.rootedPositions.map(
                (pos) => PILLAR_POS_LABEL[pos as keyof typeof PILLAR_POS_LABEL] ?? pos,
              );

              return (
                <div
                  style={{
                    marginTop: '0.65rem',
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-fine)',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={strengthBreakdownOpen}
                    aria-controls="bazi-strength-breakdown-body"
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      setStrengthBreakdownOpen((prev) => !prev);
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.6rem',
                      padding: '0.62rem 0.85rem',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      color: 'var(--ink-deep)',
                    }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem' }}>
                      <strong style={{ fontSize: '0.875rem' }}>
                        Giải trình Vượng Suy (Đắc Lệnh · Đắc Địa · Đắc Thế · Hợp Hóa)
                      </strong>
                      <span
                        className={`vm-badge ${
                          strengthBreakdown.dacLenh ? 'vm-badge-consensus' : ''
                        }`}
                        style={{ fontSize: '0.72rem' }}
                      >
                        {strengthBreakdown.dacLenh ? 'Đắc Lệnh' : 'Thất Lệnh'}
                      </span>
                      <span
                        className={`vm-badge ${
                          strengthBreakdown.dacDia ? 'vm-badge-consensus' : ''
                        }`}
                        style={{ fontSize: '0.72rem' }}
                      >
                        {strengthBreakdown.dacDia ? 'Đắc Địa' : 'Thất Địa'}
                      </span>
                      <span
                        className={`vm-badge ${
                          strengthBreakdown.dacTro ? 'vm-badge-consensus' : ''
                        }`}
                        style={{ fontSize: '0.72rem' }}
                      >
                        {strengthBreakdown.dacTro ? 'Đắc Thế' : 'Thất Thế'}
                      </span>
                      {adjBps !== 0 && (
                        <span
                          className={`vm-badge ${
                            adjBps > 0 ? 'vm-badge-gold' : 'vm-badge-vermilion'
                          }`}
                          style={{ fontSize: '0.72rem' }}
                        >
                          Hợp Hóa: {adjPctLabel}
                        </span>
                      )}
                    </div>
                    {strengthBreakdownOpen ? (
                      <ChevronUp size={16} strokeWidth={1.6} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={16} strokeWidth={1.6} aria-hidden="true" />
                    )}
                  </button>

                  {isBorderlineStrength && (
                    <div
                      role="note"
                      style={{
                        margin: '0 0.85rem 0.65rem',
                        padding: '0.5rem 0.7rem',
                        borderRadius: 'var(--radius-xs)',
                        background: 'var(--astral-gold-soft)',
                        border: '1px solid var(--astral-gold-border)',
                        fontSize: '0.8125rem',
                        color: 'var(--ink-deep)',
                      }}
                    >
                      <strong>Lưu ý vùng giáp ranh (46%–54%):</strong> Điểm hiệu dụng đạt{' '}
                      <span className="mono">{scorePct}%</span> nằm sát ngưỡng phân định Thân Nhược / Thân Vượng — nên đối chiếu thêm Đại Vận, Lưu Niên và Điều Hậu trước khi chốt Dụng Thần.
                    </div>
                  )}

                  {strengthBreakdownOpen && (
                    <div
                      id="bazi-strength-breakdown-body"
                      style={{
                        padding: '0.75rem 0.85rem 0.85rem',
                        borderTop: '1px dashed var(--border-fine)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.65rem',
                      }}
                    >
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(min(175px, 100%), 1fr))',
                          gap: '0.55rem',
                        }}
                      >
                        <div
                          style={{
                            padding: '0.55rem 0.7rem',
                            borderRadius: 'var(--radius-xs)',
                            background: 'var(--bg-recessed)',
                            border: '1px solid var(--border-fine)',
                          }}
                        >
                          <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                            1. Đắc Lệnh (Nguyệt Lệnh)
                          </div>
                          <div style={{ fontSize: '0.875rem', fontWeight: 700, marginTop: '0.15rem', color: 'var(--ink-deep)' }}>
                            {strengthBreakdown.dacLenh ? 'Đắc Lệnh' : 'Thất Lệnh'} · {strengthBreakdown.monthPhaseVi || '—'}
                          </div>
                        </div>

                        <div
                          style={{
                            padding: '0.55rem 0.7rem',
                            borderRadius: 'var(--radius-xs)',
                            background: 'var(--bg-recessed)',
                            border: '1px solid var(--border-fine)',
                          }}
                        >
                          <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                            2. Đắc Địa (Thông Căn)
                          </div>
                          <div style={{ fontSize: '0.875rem', fontWeight: 700, marginTop: '0.15rem', color: 'var(--ink-deep)' }}>
                            {strengthBreakdown.dacDia
                              ? `Có gốc (${rootedLabels.join(', ')})`
                              : 'Không có gốc mạnh'}
                          </div>
                        </div>

                        <div
                          style={{
                            padding: '0.55rem 0.7rem',
                            borderRadius: 'var(--radius-xs)',
                            background: 'var(--bg-recessed)',
                            border: '1px solid var(--border-fine)',
                          }}
                        >
                          <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                            3. Đắc Thế (Sinh Trợ / Khắc Tiết)
                          </div>
                          <div style={{ fontSize: '0.875rem', fontWeight: 700, marginTop: '0.15rem', color: 'var(--ink-deep)' }}>
                            {strengthBreakdown.dacTro ? 'Đắc Thế' : 'Thất Thế'}
                          </div>
                          <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)', marginTop: '0.12rem' }}>
                            Sinh trợ {(supportBps / 100).toFixed(1)}% · Khắc/Tiết {(oppBps / 100).toFixed(1)}%
                          </div>
                        </div>

                        <div
                          style={{
                            padding: '0.55rem 0.7rem',
                            borderRadius: 'var(--radius-xs)',
                            background: 'var(--bg-recessed)',
                            border: '1px solid var(--border-fine)',
                          }}
                        >
                          <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                            4. Hợp Hóa &amp; Hiệu Dụng
                          </div>
                          <div style={{ fontSize: '0.875rem', fontWeight: 700, marginTop: '0.15rem', color: 'var(--ink-deep)' }}>
                            Điều chỉnh: {adjPctLabel}
                          </div>
                          <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)', marginTop: '0.12rem' }}>
                            Gốc {(bazi.dayMasterScoreBps / 100).toFixed(1)}% {adjBps >= 0 ? '+' : '−'}{' '}
                            {(Math.abs(adjBps) / 100).toFixed(1)}% = <strong>{scorePct}%</strong>
                          </div>
                        </div>
                      </div>

                      {strengthBreakdown.specialPattern &&
                        strengthBreakdown.specialPattern !== 'NONE' && (
                          <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                            Đặc cách nhận diện:{' '}
                            <strong>{strengthBreakdown.specialPatternLabelVi}</strong>
                          </div>
                        )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* 4 Pillars Responsive Grid (2x2 on < 640px, 4 cols on >= 640px — 0px horizontal overflow) */}
        <div
          role="region"
          aria-label="Bảng Tứ Trụ Bát Tự"
          tabIndex={0}
          className="vm-bazi-pillars-grid"
        >
          {bazi.pillars.map((p) => {
            const isMaskedHourPillar = isInvariantOnly && p.roleVi === 'Giờ';
            if (isMaskedHourPillar) {
              return (
                <div
                  key={p.roleVi}
                  style={{
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-fine)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.72rem 0.65rem',
                    textAlign: 'center',
                    minWidth: 0,
                  }}
                >
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    Trụ Giờ
                  </div>
                  <div className="vm-badge" style={{ marginTop: '0.3rem', fontSize: '0.75rem' }}>
                    Chế độ bảo toàn (3 trụ)
                  </div>
                  <div
                    style={{
                      margin: '0.45rem 0',
                      fontSize: '1.05rem',
                      fontWeight: 700,
                      fontFamily: 'var(--font-display)',
                    }}
                  >
                    <span style={{ color: 'var(--ink-muted)' }}>Chưa rõ · Chưa khóa giờ</span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                    Chờ khóa giờ sinh
                  </div>
                  {showScholarlyXRay && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: '0.2rem' }}>
                      Không vong: —
                    </div>
                  )}
                </div>
              );
            }

            const isDayMasterPillar = p.roleVi === 'Ngày';
            const stemMeta = p.stemElement !== '—' ? ELEMENT_VISUAL_META[p.stemElement] : null;
            const branchMeta = p.branchElement !== '—' ? ELEMENT_VISUAL_META[p.branchElement] : null;
            const stemHan = STEM_HANZI[p.stemVi] ?? p.stemVi[0] ?? '';
            const branchHan = BRANCH_HANZI[p.branchVi] ?? p.branchVi[0] ?? '';

            return (
              <div
                key={p.roleVi}
                data-testid={isDayMasterPillar ? 'bazi-day-master-pillar' : undefined}
                style={{
                  background: isDayMasterPillar ? 'var(--astral-gold-soft)' : 'var(--bg-canvas)',
                  border: isDayMasterPillar
                    ? '1.5px solid var(--astral-gold-border)'
                    : '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.78rem 0.65rem',
                  textAlign: 'center',
                  minWidth: 0,
                  boxShadow: isDayMasterPillar ? 'var(--shadow-card)' : undefined,
                }}
              >
                <div
                  className="mono"
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: isDayMasterPillar ? 700 : 600,
                    color: isDayMasterPillar ? 'var(--astral-gold-ink)' : 'var(--ink-muted)',
                    letterSpacing: isDayMasterPillar ? '0.06em' : undefined,
                  }}
                >
                  {isDayMasterPillar ? 'TRỤ NGÀY · BẠN' : `Trụ ${p.roleVi}`}
                </div>
                <div
                  className={`vm-badge ${isDayMasterPillar ? 'vm-badge-gold' : ''}`}
                  style={{ marginTop: '0.3rem', fontSize: '0.75rem' }}
                >
                  {p.tenGodStemVi}
                </div>
                <div
                  style={{
                    margin: '0.55rem 0 0.45rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.55rem',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
                    <span
                      aria-hidden="true"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '36px',
                        height: '36px',
                        borderRadius: '999px',
                        background: stemMeta?.softBg ?? 'var(--bg-recessed)',
                        border: `1.5px solid ${stemMeta?.color ?? 'var(--border-strong)'}`,
                        color: stemMeta?.color ?? 'var(--ink-deep)',
                        fontFamily: 'var(--font-display)',
                        fontSize: '1.15rem',
                        fontWeight: 700,
                      }}
                    >
                      {stemHan}
                    </span>
                    <span className={`elem-${p.stemElement}`} style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                      {p.stemVi}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.2rem' }}>
                    <span
                      aria-hidden="true"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '36px',
                        height: '36px',
                        borderRadius: '999px',
                        background: branchMeta?.softBg ?? 'var(--bg-recessed)',
                        border: `1.5px solid ${branchMeta?.color ?? 'var(--border-strong)'}`,
                        color: branchMeta?.color ?? 'var(--ink-deep)',
                        fontFamily: 'var(--font-display)',
                        fontSize: '1.15rem',
                        fontWeight: 700,
                      }}
                    >
                      {branchHan}
                    </span>
                    <span className={`elem-${p.branchElement}`} style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                      {p.branchVi}
                    </span>
                  </div>
                </div>
                <div style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)', fontWeight: 500 }}>
                  {p.napAmVi}
                </div>
                {showScholarlyXRay && (
                  <div
                    className="mono"
                    style={{
                      fontSize: '0.75rem',
                      color: isDayMasterPillar ? 'var(--ink-secondary)' : 'var(--ink-muted)',
                      marginTop: '0.2rem',
                    }}
                  >
                    Không vong: {p.tuanKhongVi}
                  </div>
                )}
                {p.trangSinhVi && (
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)', marginTop: '0.15rem' }}>
                    Trường Sinh: <strong>{p.trangSinhVi}</strong>
                  </div>
                )}

                {/* Hidden Stems */}
                <div
                  style={{
                    marginTop: '0.5rem',
                    paddingTop: '0.42rem',
                    borderTop: '1px dashed var(--border-fine)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.2rem',
                    fontSize: '0.75rem',
                  }}
                >
                  {p.hiddenStems.map((hs) => (
                    <div key={hs.stemVi} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.25rem' }}>
                      <span className={`elem-${hs.elementVi}`} style={{ fontWeight: 600 }}>
                        {hs.stemVi} ({hs.tenGodVi})
                      </span>
                      <span
                        className="mono"
                        style={{ color: isDayMasterPillar ? 'var(--ink-secondary)' : 'var(--ink-muted)' }}
                      >
                        {hs.weightPct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Visual Telemetry: Semicircular Strength Gauge + Interactive 5-Elements Sinh/Khắc Pentagon */}
        <div
          style={{
            marginTop: '1rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
            gap: '0.75rem',
          }}
        >
          {!isInvariantOnly && (
            <DayMasterStrengthGaugeSvg
              scoreBps={effectiveScoreBps}
              strengthClass={bazi.strengthClass}
              strengthLabelVi={bazi.strengthLabelVi}
              dayMasterStemVi={bazi.dayMasterStemVi}
              dayMasterElement={bazi.dayMasterElement}
            />
          )}
          <FiveElementsPentagonSvg bazi={bazi} isInvariantOnly={isInvariantOnly} />
        </div>

        {/* Cùng Thông Bảo Giám Điều Hậu */}
        <div
          className="vm-callout vm-callout-gold"
          style={{
            marginTop: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
            fontSize: '0.9375rem',
          }}
        >
          <div>
            <span className="inline-flex items-center gap-1.5 mr-1 align-middle">
              <strong>Điều Hậu Dụng Thần (Cùng Thông Bảo Giám):</strong>
              <TermHelpPopover term="Điều Hậu & Dụng Thần">
                Dụng Thần là ngũ hành lá số đang cần nhất để cân bằng (như mùa hè nóng cần Thủy — gọi là Điều Hậu). Hỷ Thần hỗ trợ thêm, còn Kỵ Thần là hành đang dư cần tiết chế.
              </TermHelpPopover>
            </span>{' '}
            {bazi.dieuHauGodsVi.length > 0 && (
              <span className="vm-badge vm-badge-gold" style={{ marginRight: '0.45rem' }}>
                Ưu tiên: {bazi.dieuHauGodsVi.join(' · ')}
              </span>
            )}
            <span>{bazi.dieuHauSummaryVi}</span>
          </div>
          {bazi.climateAuditNoteVi && (
            <div style={{ fontSize: '0.875rem', color: 'var(--ink-secondary)' }}>
              <strong>Gợi ý theo khí hậu nơi sinh:</strong> {bazi.climateAuditNoteVi}
            </div>
          )}
        </div>

        {/* Phù Ức / Thông Quan / Tổng Hợp Dụng Thần — hidden when hour is unconfirmed */}
        {!isInvariantOnly && (bazi.dungThanSynthesis || bazi.phuUcDungThan) && (
          <div
            className="vm-callout"
            style={{
              marginTop: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div className="inline-flex items-center gap-1.5">
                <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
                  Dụng Thần &amp; Hỷ Kỵ Thần
                </strong>
                <TermHelpPopover term="Dụng Thần & Hỷ Kỵ Thần">
                  Dụng Thần là ngũ hành lá số đang cần nhất để cân bằng (như mùa hè nóng cần Thủy — gọi là Điều Hậu). Hỷ Thần hỗ trợ thêm, còn Kỵ Thần là hành đang dư cần tiết chế.
                </TermHelpPopover>
              </div>
              <span className="vm-badge vm-badge-gold">
                {bazi.dungThanSynthesis
                  ? (SYNTHESIS_MODE_LABEL[bazi.dungThanSynthesis.priorityMode] ?? 'Tổng hợp Bát Tự')
                  : PHU_UC_METHOD_LABEL[bazi.phuUcDungThan!.method]}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
              <span className={`vm-badge elem-pill-${(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.dungThanElementVi}`}>
                Dụng Thần: {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.dungThanElementVi}
              </span>
              <span className={`vm-badge elem-pill-${(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.hyThanElementVi}`}>
                Hỷ Thần: {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.hyThanElementVi}
              </span>
              {bazi.dungThanSynthesis?.nhanThanElementVi && (
                <span className="vm-badge">
                  Nhàn Thần: {bazi.dungThanSynthesis.nhanThanElementVi}
                </span>
              )}
              {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.kyThanElementsVi.length > 0 && (
                <span className="vm-badge vm-badge-vermilion">
                  Kỵ Thần: {(bazi.dungThanSynthesis ?? bazi.phuUcDungThan)!.kyThanElementsVi.join(', ')}
                </span>
              )}
              {bazi.phuUcDungThan && bazi.phuUcDungThan.thieuHanhElementsVi.length > 0 && (
                <span className="vm-badge">
                  Thiếu hành: {bazi.phuUcDungThan.thieuHanhElementsVi.join(', ')}
                </span>
              )}
            </div>

            <p style={{ margin: 0, fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
              {bazi.dungThanSynthesis?.benhDuocSummaryVi || bazi.phuUcDungThan?.summaryVi}
            </p>
          </div>
        )}

        {/* Tương tác Can Chi (Hợp – Xung – Hình – Hại – Phá) & Cách Cục Bát Tự */}
        {(bazi.interactions || bazi.strengthBreakdown) && (
          <div
            className="vm-callout"
            style={{
              marginTop: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.45rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
              <strong style={{ color: 'var(--ink-deep)', fontSize: '0.9375rem' }}>
                Tương Tác Can Chi &amp; Cách Cục Bát Tự
              </strong>
              {bazi.strengthBreakdown?.monthPhaseVi && (
                <span className="vm-badge">
                  Nguyệt Lệnh: {bazi.strengthBreakdown.monthPhaseVi}
                  {!isInvariantOnly &&
                  bazi.strengthBreakdown.specialPatternLabelVi &&
                  bazi.strengthBreakdown.specialPattern !== 'NONE'
                    ? ` · ${bazi.strengthBreakdown.specialPatternLabelVi}`
                    : ''}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {visibleStemInteractions.map((si, idx) => (
                <span key={`si-${idx}`} className="vm-badge">
                  {STEM_INTERACTION_LABEL[si.kind] ?? si.kind}: {si.stemsVi.join('–')}
                  {si.resultElementVi ? ` (${si.resultElementVi})` : ''}
                </span>
              ))}
              {visibleBranchInteractions.map((bi, idx) => (
                <span
                  key={`bi-${idx}`}
                  className={`vm-badge ${
                    bi.kind === 'LUC_XUNG' || bi.kind === 'TAM_HINH' || bi.kind === 'LUC_HAI'
                      ? 'vm-badge-vermilion'
                      : 'vm-badge-gold'
                  }`}
                >
                  {BRANCH_INTERACTION_LABEL[bi.kind] ?? bi.kind}: {bi.branchesVi.join('–')}
                  {bi.resultElementVi ? ` → ${bi.resultElementVi}` : ''}
                </span>
              ))}
              {visibleStemInteractions.length === 0 && visibleBranchInteractions.length === 0 && (
                <span className="vm-badge">
                  Cách Cục bình hòa (không xung hình mạnh trong {isInvariantOnly ? '3 trụ bất biến' : 'nội cục'})
                </span>
              )}
            </div>
            {bazi.luuNien && (
              <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                Lưu Niên {bazi.luuNien.targetYear}: <strong>{bazi.luuNien.pillar.labelVi}</strong> (
                {bazi.luuNien.stemTenGod} · {bazi.luuNien.napAmVi} · {bazi.luuNien.truongSinhVi})
                {bazi.luuNguyet && bazi.luuNguyet.length === 12
                  ? ` · Đủ 12 Lưu Nguyệt theo Tiết Khí`
                  : ''}
              </div>
            )}
          </div>
        )}

        {/* Thai Nguyên, Mệnh Cung & Khởi Đại Vận */}
        {(bazi.taiYuan || (!isInvariantOnly && (bazi.mingGong || bazi.daiVanStartAge > 0 || bazi.daiVanStartDetail))) && (
          <div
            style={{
              marginTop: '0.85rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(170px, 100%), 1fr))',
              gap: '0.6rem',
            }}
          >
            {bazi.taiYuan && (
              <div
                style={{
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.7rem 0.85rem',
                }}
              >
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  Thai Nguyên
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', marginTop: '0.2rem' }}>
                  {bazi.taiYuan.labelVi}
                </div>
              </div>
            )}

            {!isInvariantOnly && bazi.mingGong && (
              <div
                style={{
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.7rem 0.85rem',
                }}
              >
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  Mệnh Cung (Tử Bình)
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink-deep)', marginTop: '0.2rem' }}>
                  {bazi.mingGong.labelVi}
                </div>
              </div>
            )}

            {!isInvariantOnly && (
              <div
                style={{
                  background: 'var(--bg-canvas)',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.7rem 0.85rem',
                }}
              >
                <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  Khởi Đại Vận
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--vermilion-ink)', marginTop: '0.2rem' }}>
                  {bazi.daiVanStartDetail?.nominalStartAge ?? bazi.daiVanStartAge} tuổi mụ
                </div>
                {bazi.daiVanStartDetail && (
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)', marginTop: '0.15rem' }}>
                    {bazi.daiVanStartDetail.years} năm {bazi.daiVanStartDetail.months} tháng{' '}
                    {bazi.daiVanStartDetail.days} ngày · từ {bazi.daiVanStartDetail.startSolarIso}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Chu kỳ Đại Vận 10 năm — hidden when hour is unconfirmed */}
        {!isInvariantOnly && bazi.daiVanList.length > 0 && (
          <div style={{ marginTop: '0.95rem' }}>
            <div
              className="mono flex items-center gap-1.5"
              style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.45rem' }}
            >
              <span>Chu kỳ Đại Vận 10 năm</span>
              <TermHelpPopover term="Chu kỳ Đại Vận 10 năm">
                Mỗi thẻ là một chặng 10 năm với bối cảnh năng lượng khác nhau. Gặp Đại Vận mang hành Dụng/Hỷ Thần thường hanh thông hơn.
              </TermHelpPopover>
            </div>
            <div
              role="region"
              aria-label="Chu kỳ Đại Vận Bát Tự"
              tabIndex={0}
              className="vm-timeline-strip"
              style={{ gap: '0.6rem', padding: '0.55rem' }}
            >
              {bazi.daiVanList.map((dv) => (
                <div
                  key={`${dv.startAge}-${dv.labelVi}`}
                  style={{
                    minWidth: '148px',
                    flexShrink: 0,
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-fine)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.6rem 0.75rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.2rem',
                  }}
                >
                  <div className="mono" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-deep)' }}>
                    {dv.startAge}–{dv.endAge} tuổi
                  </div>
                  {dv.startYear !== undefined && dv.endYear !== undefined && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--astral-gold-ink)' }}>
                      {dv.startYear}–{dv.endYear}
                    </div>
                  )}
                  <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                    {dv.labelVi} · <span style={{ fontWeight: 500, fontSize: '0.8125rem', color: 'var(--ink-secondary)' }}>{dv.tenGodVi}</span>
                  </div>
                  {dv.napAmVi && (
                    <div style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                      {dv.napAmVi}
                    </div>
                  )}
                  {showScholarlyXRay && dv.tuanKhongVi && (
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      Không vong: {dv.tuanKhongVi}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Thần Sát Bát Tự */}
        {visibleThanSat.length > 0 && (
          <div style={{ marginTop: '0.95rem' }}>
            <div className="mono" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--ink-muted)', marginBottom: '0.45rem' }}>
              {isInvariantOnly ? 'Thần Sát trong 3 Trụ Bất Biến' : 'Thần Sát trong Tứ Trụ'}
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
                gap: '0.6rem',
              }}
            >
              {visibleThanSat.map((ts) => {
                const badgeClass =
                  ts.category === 'cat'
                    ? 'vm-badge-consensus'
                    : ts.category === 'hung'
                      ? 'vm-badge-vermilion'
                      : 'vm-badge-gold';
                const pillarText = ts.pillarPositions.map((pos) => PILLAR_POS_LABEL[pos] ?? pos).join(', ');
                return (
                  <div
                    key={`${ts.nameVi}-${ts.branchesVi.join('-')}`}
                    style={{
                      background: 'var(--bg-canvas)',
                      border: '1px solid var(--border-fine)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '0.7rem 0.85rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                      <span className={`vm-badge ${badgeClass}`}>{ts.nameVi}</span>
                      <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        Trụ {pillarText} ({ts.branchesVi.join(', ')})
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
                      {ts.meaningVi}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    );
  };

  const renderLiuyaoContent = () => (
    <section
      aria-labelledby="liuyao-drawer-heading"
      style={
        mode === 'stacked' && hasBirthDate
          ? { paddingTop: '1.2rem', borderTop: '1px solid var(--border-fine)' }
          : undefined
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div>
          <h3 id="liuyao-drawer-heading" className="vm-section-title">
            <span className="vm-section-index" style={{ marginRight: '0.55rem' }}>
              Chu Dịch
            </span>
            Quẻ {liuyao.primaryNameVi}
            {liuyao.transformedNameVi ? (
              <>
                {' '}
                <ArrowRight
                  size={16}
                  strokeWidth={1.5}
                  style={{ display: 'inline', verticalAlign: 'middle' }}
                  aria-hidden="true"
                />{' '}
                Biến {liuyao.transformedNameVi}
              </>
            ) : (
              ' (Quẻ Tĩnh)'
            )}
          </h3>
          <p
            className="mono"
            style={{
              margin: '0.35rem 0 0',
              fontSize: '0.75rem',
              color: 'var(--ink-muted)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.4rem',
              flexWrap: 'nowrap',
            }}
          >
            <Clock
              size={14}
              strokeWidth={1.5}
              color="var(--vermilion-ink)"
              style={{ flexShrink: 0, marginTop: '2px' }}
              aria-hidden="true"
            />
            <span>
              <strong>Gieo quẻ hỏi việc theo thời khắc hiện tại</strong> (không dùng giờ sinh) —{' '}
              {liuyao.inquiryTimeLabelVi}
            </span>
          </p>
        </div>

        {/* Question Context Input ABOVE the Coin Cast Button */}
        <div style={{ maxWidth: '560px' }}>
          <label className="vm-label" htmlFor="liuyao-question-input">
            <span>Câu hỏi muốn gieo quẻ (tùy chọn)</span>
          </label>
          <input
            id="liuyao-question-input"
            type="text"
            className="vm-input"
            placeholder="Nhập câu hỏi cần gieo quẻ..."
            value={inquiryTopic}
            onChange={(e) => setInquiryTopic(e.target.value)}
            style={{ marginTop: '0.3rem' }}
          />
        </div>

        {/* Interactive 3D Bronze Coin Toss Ritual & Instant Cast */}
        <LiuyaoCoinRitual3D
          onCompleteLines={(lines) => {
            if (onReplayLiuyaoLines) {
              onReplayLiuyaoLines(lines);
            } else {
              onCastThreeCoins();
            }
            setDetailTableOpen(true);
          }}
          onCastMaiHoa={() => {
            sacredAudio.playBellHarmonic();
            onCastMaiHoa();
          }}
        />

        {/* Clean 3-Line Plain-Vietnamese Hexagram Verdict Summary */}
        <div className="vm-liuyao-verdict" aria-label="Tóm tắt ý nghĩa quẻ Chu Dịch">
          {inquiryTopic.trim() && (
            <p className="vm-liuyao-verdict-row">
              <strong>Việc đang hỏi:</strong> {inquiryTopic.trim()}
            </p>
          )}
          <p className="vm-liuyao-verdict-row">
            <strong>Tên quẻ:</strong> {verdict.titleLine}
            {liuyao.zhouyiClassic?.primary.coreThemeVi
              ? ` — ${liuyao.zhouyiClassic.primary.coreThemeVi}.`
              : ''}
          </p>
          <p className="vm-liuyao-verdict-row">
            <strong>Bản chất thời vận:</strong>{' '}
            {liuyao.zhouyiClassic?.primary.modernInterpretationVi || verdict.natureLine}
          </p>
          <p className="vm-liuyao-verdict-row">
            <strong>Gợi ý hành động:</strong>{' '}
            {liuyao.zhouyiClassic?.primary.actionableAdviceVi || verdict.actionLine}
          </p>
          {liuyao.dungThan && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.4rem',
                marginTop: '0.45rem',
                paddingTop: '0.45rem',
                borderTop: '1px dashed var(--border-fine)',
              }}
              aria-label="Hệ quy chiếu Dụng Thần Lục Hào"
            >
              <span className={`vm-badge elem-pill-${liuyao.dungThan.elementVi}`}>
                Dụng Thần: {liuyao.dungThan.relativeVi} ({liuyao.dungThan.elementVi})
              </span>
              {liuyao.nguyenThan && (
                <span className="vm-badge vm-badge-consensus">
                  Nguyên Thần: {liuyao.nguyenThan.relativeVi} ({liuyao.nguyenThan.elementVi})
                </span>
              )}
              {liuyao.kyThan && (
                <span className="vm-badge vm-badge-vermilion">
                  Kỵ Thần: {liuyao.kyThan.relativeVi} ({liuyao.kyThan.elementVi})
                </span>
              )}
              {liuyao.cuuThan && (
                <span className="vm-badge vm-badge-gold">
                  Cừu Thần: {liuyao.cuuThan.relativeVi} ({liuyao.cuuThan.elementVi})
                </span>
              )}
              {liuyao.hexagramDiagnostics?.summaryTags?.map((tag) => (
                <span key={`diag-${tag}`} className="vm-badge">
                  {LIUYAO_SUMMARY_TAG_LABEL[tag] ?? tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Classical Zhouyi 64 Hexagrams & 384 Lines Reading Card */}
        {liuyao.zhouyiClassic && (
          <section
            aria-label="Kinh Dịch Cổ Thư — Quái Từ, Đại Tượng và Hào Từ"
            className="rounded-xl border border-[var(--border-fine)] p-3.5 sm:p-4"
            style={{ background: 'var(--bg-canvas)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-fine)]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--vermilion)]">
                  Chu Dịch · Quẻ #{liuyao.zhouyiClassic.primary.kingWenNumber}
                </span>
                <span className="text-sm font-semibold text-[var(--ink-deep)]">
                  {liuyao.zhouyiClassic.primary.nameVi} ({liuyao.zhouyiClassic.primary.nameZh})
                </span>
                <span
                  className={`vm-badge ${
                    liuyao.zhouyiClassic.primary.polarity === 'CAT'
                      ? 'vm-badge-consensus'
                      : liuyao.zhouyiClassic.primary.polarity === 'HUNG'
                        ? 'vm-badge-vermilion'
                        : 'vm-badge-gold'
                  }`}
                >
                  {liuyao.zhouyiClassic.primary.polarity === 'CAT'
                    ? 'Cát'
                    : liuyao.zhouyiClassic.primary.polarity === 'HUNG'
                      ? 'Thận trọng'
                      : 'Trung bình'}
                </span>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                aria-pressed={showZhouyiHanzi}
                onClick={() => setShowZhouyiHanzi((v) => !v)}
              >
                {showZhouyiHanzi ? 'Ẩn nguyên văn Hán tự' : 'Hiện nguyên văn Hán tự'}
              </button>
            </div>

            <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--ink-deep)]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                  Quái Từ (Lời Quẻ)
                </p>
                <p className="mt-0.5 text-[var(--ink-deep)]">{liuyao.zhouyiClassic.primary.quaiTuVi}</p>
                {showZhouyiHanzi && (
                  <p className="mt-0.5 font-code text-xs text-[var(--ink-secondary)]">
                    {liuyao.zhouyiClassic.primary.quaiTuZh}
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                  Đại Tượng Truyện (Tâm Pháp Xử Thế)
                </p>
                <p className="mt-0.5 text-[var(--ink-deep)]">{liuyao.zhouyiClassic.primary.daiTuongVi}</p>
                {showZhouyiHanzi && (
                  <p className="mt-0.5 font-code text-xs text-[var(--ink-secondary)]">
                    {liuyao.zhouyiClassic.primary.daiTuongZh}
                  </p>
                )}
              </div>

              {liuyao.zhouyiClassic.primary.phanBoiChauExcerptVi && (
                <div
                  className="rounded-lg border border-[var(--border-fine)] p-2.5"
                  style={{ background: 'var(--bg-recessed)' }}
                  data-testid="zhouyi-phan-boi-chau-card"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--vermilion)]">
                    Chu Dịch Quốc Văn Diễn Giải · Phan Bội Châu
                  </p>
                  <p className="mt-0.5 text-[var(--ink-deep)]">
                    {liuyao.zhouyiClassic.primary.phanBoiChauExcerptVi}
                  </p>
                  {liuyao.zhouyiClassic.primary.phanBoiChauRef && (
                    <p className="mt-1 font-code text-[11px] text-[var(--ink-muted)]">
                      {liuyao.zhouyiClassic.primary.phanBoiChauRef}
                    </p>
                  )}
                </div>
              )}

              {liuyao.zhouyiClassic.primary.everydaySymbolsVi.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                    Ứng Tượng Đời Thường
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {liuyao.zhouyiClassic.primary.everydaySymbolsVi.map((sym, idx) => (
                      <span key={`sym-${idx}`} className="vm-badge">
                        {sym}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Moving Lines Focus */}
              {liuyao.zhouyiClassic.movingLineTexts.length > 0 && (
                <div className="pt-2 border-t border-[var(--border-fine)]">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--vermilion)]">
                      Hào Động Trọng Tâm ({liuyao.zhouyiClassic.movingLineTexts.length} hào)
                    </p>
                    <TermHelpPopover term="Hào Động Trọng Tâm">
                      Quẻ Dịch gồm 6 hào từ dưới lên. Hào Động là hào đang biến chuyển — điểm nhấn quan trọng nhất cho biết sự việc sắp đổi hướng thế nào.
                    </TermHelpPopover>
                  </div>
                  <div className="mt-2 space-y-2">
                    {liuyao.zhouyiClassic.movingLineTexts.map((ln) => (
                      <div
                        key={`mv-${ln.lineNumber}`}
                        className="rounded-lg border border-[var(--border-fine)] p-2.5"
                        style={{ background: 'var(--vermilion-soft)' }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-xs font-bold text-[var(--ink-deep)]">
                            Hào {ln.lineNumber} · {ln.lineTitleVi}
                          </span>
                          <span className="vm-badge">
                            {ln.polarity === 'CAT' ? 'Cát' : ln.polarity === 'HUNG' ? 'Cảnh báo' : 'Trung'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-[var(--ink-deep)]">{ln.haoTuVi}</p>
                        {showZhouyiHanzi && (
                          <p className="mt-0.5 font-code text-[11px] text-[var(--ink-secondary)]">
                            {ln.haoTuZh}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-[var(--ink-secondary)]">{ln.modernAdviceVi}</p>
                      </div>
                    ))}
                    {liuyao.zhouyiClassic.extraLine && (
                      <div
                        className="rounded-lg border border-[var(--border-fine)] p-2.5"
                        style={{ background: 'var(--bg-paper)' }}
                      >
                        <span className="text-xs font-bold text-[var(--vermilion)]">
                          {liuyao.zhouyiClassic.extraLine.lineTitleVi} (6 hào toàn động)
                        </span>
                        <p className="mt-1 text-xs font-medium text-[var(--ink-deep)]">
                          {liuyao.zhouyiClassic.extraLine.haoTuVi}
                        </p>
                        {showZhouyiHanzi && (
                          <p className="mt-0.5 font-code text-[11px] text-[var(--ink-secondary)]">
                            {liuyao.zhouyiClassic.extraLine.haoTuZh}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                          {liuyao.zhouyiClassic.extraLine.modernAdviceVi}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Transformed Hexagram Direction */}
              {liuyao.zhouyiClassic.transformed && (
                <div
                  className="rounded-lg border border-[var(--border-fine)] p-2.5"
                  style={{ background: 'var(--bg-paper)' }}
                >
                  <p className="text-xs font-semibold text-[var(--ink-deep)]">
                    Xu hướng Quẻ Biến · #{liuyao.zhouyiClassic.transformed.kingWenNumber}{' '}
                    {liuyao.zhouyiClassic.transformed.nameVi} ({liuyao.zhouyiClassic.transformed.nameZh}):{' '}
                    <span className="font-normal text-[var(--ink-secondary)]">
                      {liuyao.zhouyiClassic.transformed.coreThemeVi}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    {liuyao.zhouyiClassic.transformed.modernInterpretationVi}
                  </p>
                </div>
              )}

              {/* Toggle all 6 lines of primary hexagram */}
              <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  aria-expanded={zhouyiAllLinesOpen}
                  onClick={() => setZhouyiAllLinesOpen((open) => !open)}
                >
                  <span>
                    {zhouyiAllLinesOpen
                      ? 'Ẩn trọn bộ 6 Hào Từ của quẻ'
                      : 'Tra cứu trọn bộ 6 Hào Từ của quẻ'}
                  </span>
                  {zhouyiAllLinesOpen ? (
                    <ChevronUp size={14} strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={14} strokeWidth={1.5} aria-hidden="true" />
                  )}
                </button>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  Nguồn: {liuyao.zhouyiClassic.classicalSource}
                </span>
              </div>

              {zhouyiAllLinesOpen && (
                <div className="mt-2 space-y-1.5 border-t border-[var(--border-fine)] pt-2.5">
                  {[...liuyao.zhouyiClassic.allLines].reverse().map((ln) => {
                    const isMoving = liuyao.movingLines.includes(ln.lineNumber);
                    return (
                      <div
                        key={`zy-all-${ln.lineNumber}`}
                        className="rounded-lg border border-[var(--border-fine)] p-2 text-xs"
                        style={{ background: isMoving ? 'var(--vermilion-soft)' : 'var(--bg-paper)' }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-semibold text-[var(--ink-deep)]">
                            Hào {ln.lineNumber} · {ln.lineTitleVi}
                            {isMoving ? ' (Động)' : ''}
                          </span>
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            {ln.polarity === 'CAT' ? 'Cát' : ln.polarity === 'HUNG' ? 'Thận trọng' : 'Trung'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[var(--ink-deep)]">{ln.haoTuVi}</p>
                        {showZhouyiHanzi && (
                          <p className="mt-0.5 font-code text-[11px] text-[var(--ink-secondary)]">
                            {ln.haoTuZh}
                          </p>
                        )}
                        <p className="mt-0.5 text-[var(--ink-secondary)]">{ln.modernAdviceVi}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Collapsed-by-Default Scholarly 6-Line Table Toggle */}
        <div>
          <button
            type="button"
            className="vm-btn vm-btn-sm"
            aria-expanded={detailTableOpen}
            onClick={() => {
              sacredAudio.playWoodblockTap();
              setDetailTableOpen((open) => !open);
            }}
          >
            <span>{detailTableOpen ? 'Thu gọn bảng học thuật 6 hào' : 'Xem bảng học thuật 6 hào'}</span>
            {detailTableOpen ? (
              <ChevronUp size={15} strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>

        {detailTableOpen && (
          <div style={{ borderTop: '1px solid var(--border-fine)', paddingTop: '0.85rem' }}>
            <div
              className="mono"
              style={{
                display: 'flex',
                gap: '0.65rem 1.05rem',
                flexWrap: 'wrap',
                fontSize: '0.75rem',
                color: 'var(--ink-secondary)',
                marginBottom: '0.8rem',
              }}
            >
              <span>
                Phương thức: {castMode === 'coin-cast' ? 'Gieo 3 Đồng Xu (6 Hào)' : 'Mai Hoa Tiên Thiên Thời Khắc'}
              </span>
              <span>Thời khắc: {liuyao.inquiryTimeLabelVi}</span>
              <span>Họ quẻ: {liuyao.primaryHouseVi}</span>
              <span>Nhật thần: {liuyao.nhatThanBranchVi}</span>
              <span>Nguyệt phá: {liuyao.nguyetPhaBranchVi}</span>
              <span>Tuần không: {liuyao.tuanKhongVi}</span>
            </div>

            {/* Mobile (< 640px) zero-clipping 6-line card layout */}
            <div className="flex flex-col gap-2 sm:hidden" role="region" aria-label="Bảng 6 Hào Chu Dịch trên di động">
              {[...liuyao.linesBottomToTop].reverse().map((ln) => (
                <div
                  key={`mob-${ln.lineNumber}`}
                  className="min-w-0 rounded-lg border border-[var(--border-fine)] p-2.5 text-xs"
                  style={{ background: ln.isMoving ? 'var(--vermilion-soft)' : 'var(--bg-canvas)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-2 font-code font-semibold text-[var(--ink-deep)]">
                      <span>Hào {ln.lineNumber}</span>
                      <span>{ln.isYang ? '━━━━━' : '━━ ━━'}</span>
                      {ln.isMoving &&
                        (ln.isYang ? (
                          <Circle size={12} strokeWidth={2} aria-label="Hào dương động" />
                        ) : (
                          <X size={13} strokeWidth={2} aria-label="Hào âm động" />
                        ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[var(--ink-muted)]">{ln.sixBeastVi}</span>
                      {ln.isThe && <span className="vm-badge vm-badge-vermilion">Thế</span>}
                      {!ln.isThe && ln.isUng && <span className="vm-badge">Ứng</span>}
                    </div>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-1">
                    <span className={`font-semibold elem-${ln.elementVi}`}>
                      {ln.relativeVi} · {ln.stemVi} {ln.branchVi} ({ln.elementVi})
                    </span>
                    {ln.phucThanVi && (
                      <span className="font-code text-[11px] text-[var(--ink-muted)]">
                        Phục: {ln.phucThanVi}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[var(--ink-secondary)]">
                    {ln.isMoving && ln.transformedRelativeVi ? (
                      <span className="inline-flex flex-wrap items-center gap-1">
                        <ArrowRight size={12} strokeWidth={1.5} aria-hidden="true" />
                        <span>
                          {ln.transformedRelativeVi} ({ln.transformedBranchVi})
                        </span>
                        {ln.transformationTags && ln.transformationTags.length > 0 && (
                          <span className="font-code text-[11px] text-[var(--vermilion-ink)]">
                            · {ln.transformationTags.join(', ')}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span>
                        Tĩnh{ln.seasonStrength ? ` (${ln.seasonStrength})` : ''}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div role="region" aria-label="Bảng 6 Hào Chu Dịch" tabIndex={0} className="hidden sm:block" style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.875rem',
                }}
              >
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-strong)', textAlign: 'left' }}>
                    <th style={{ padding: '0.45rem' }}>Hào</th>
                    <th style={{ padding: '0.45rem' }}>Lục Thú</th>
                    <th style={{ padding: '0.45rem' }}>Phục Thần</th>
                    <th style={{ padding: '0.45rem' }}>Tượng Hào</th>
                    <th style={{ padding: '0.45rem' }}>Lục Thân · Nạp Giáp</th>
                    <th style={{ padding: '0.45rem' }}>Thế / Ứng</th>
                    <th style={{ padding: '0.45rem' }}>Hào Biến</th>
                  </tr>
                </thead>
                <tbody>
                  {[...liuyao.linesBottomToTop].reverse().map((ln) => (
                    <tr
                      key={ln.lineNumber}
                      style={{
                        borderBottom: '1px solid var(--border-fine)',
                        background: ln.isMoving ? 'var(--vermilion-soft)' : 'transparent',
                      }}
                    >
                      <td className="mono" style={{ padding: '0.48rem 0.45rem', fontWeight: 600 }}>
                        Hào {ln.lineNumber}
                      </td>
                      <td style={{ padding: '0.48rem 0.45rem', color: 'var(--ink-muted)' }}>{ln.sixBeastVi}</td>
                      <td className="mono" style={{ padding: '0.48rem 0.45rem', fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        {ln.phucThanVi ?? '—'}
                      </td>
                      <td className="mono" style={{ padding: '0.48rem 0.45rem', fontWeight: 700 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                          <span>{ln.isYang ? '━━━━━' : '━━ ━━'}</span>
                          {ln.isMoving &&
                            (ln.isYang ? (
                              <Circle size={12} strokeWidth={2} aria-label="Hào dương động" />
                            ) : (
                              <X size={13} strokeWidth={2} aria-label="Hào âm động" />
                            ))}
                        </span>
                      </td>
                      <td style={{ padding: '0.48rem 0.45rem', fontWeight: 600 }}>
                        <span className={`elem-${ln.elementVi}`}>
                          {ln.relativeVi} · {ln.stemVi} {ln.branchVi} ({ln.elementVi})
                        </span>
                      </td>
                      <td className="mono" style={{ padding: '0.48rem 0.45rem' }}>
                        {ln.isThe ? (
                          <span className="vm-badge vm-badge-vermilion">Thế</span>
                        ) : ln.isUng ? (
                          <span className="vm-badge">Ứng</span>
                        ) : (
                          ''
                        )}
                      </td>
                      <td style={{ padding: '0.48rem 0.45rem', fontSize: '0.8125rem' }}>
                        {ln.isMoving && ln.transformedRelativeVi ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', flexWrap: 'wrap' }}>
                            <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
                            <span>
                              {ln.transformedRelativeVi} ({ln.transformedBranchVi})
                            </span>
                            {ln.transformationTags && ln.transformationTags.length > 0 && (
                              <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--vermilion-ink)' }}>
                                · {ln.transformationTags.join(', ')}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span>
                            Tĩnh
                            {ln.seasonStrength ? ` (${ln.seasonStrength})` : ''}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {/* Directly Visible Local-Only I Ching Empirical Outcome Journal (Lazy Chunk) */}
        {(() => {
          const handleReplay = onReplayLiuyaoLines
            ? (lines: readonly LiuyaoLineValue[], question: string) => {
                setInquiryTopic(question);
                onReplayLiuyaoLines(lines);
                setDetailTableOpen(true);
              }
            : undefined;
          return (
            <Suspense
              fallback={
                <div className="vm-journal-section" aria-busy="true">
                  Đang mở nhật ký gieo quẻ nghiệm lý...
                </div>
              }
            >
              <JournalComponent
                liuyao={liuyao}
                castMode={castMode}
                inquiryTopic={inquiryTopic}
                onReplayEntry={handleReplay}
              />
            </Suspense>
          );
        })()}
      </div>
    </section>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* Realm V Segmented Mode Switcher (Gieo Quẻ Chu Dịch | Tứ Trụ Bát Tự) */}
      {mode === 'realm5' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.65rem',
            paddingBottom: '0.65rem',
            borderBottom: '1px solid var(--border-fine)',
          }}
        >
          <h1 className="vm-section-title" style={{ fontSize: '1.25rem' }}>
            {currentSection === 'gieo-que' ? 'Gieo Quẻ Chu Dịch' : 'Tứ Trụ Bát Tự'}
          </h1>
          <div className="vm-tab-list vm-realm5-tabs" role="tablist" aria-label="Chuyển đổi Gieo Quẻ và Tứ Trụ Bát Tự" style={{ borderBottom: 'none', paddingBottom: 0 }}>
            <button
              type="button"
              role="tab"
              aria-selected={currentSection === 'gieo-que'}
              tabIndex={currentSection === 'gieo-que' ? 0 : -1}
              className={`vm-tab-btn ${currentSection === 'gieo-que' ? 'active' : ''}`}
              onClick={() => handleSwitchSection('gieo-que')}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, 0, 2, (nextIdx) =>
                  handleSwitchSection(nextIdx === 0 ? 'gieo-que' : 'bat-tu'),
                )
              }
            >
              {currentSection === 'gieo-que' && (
                <m.span
                  layoutId="realm5-section-pill"
                  className="vm-tab-pill"
                  transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 30 }}
                />
              )}
              <Coins size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Gieo Quẻ Chu Dịch</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={currentSection === 'bat-tu'}
              tabIndex={currentSection === 'bat-tu' ? 0 : -1}
              className={`vm-tab-btn ${currentSection === 'bat-tu' ? 'active' : ''}`}
              onClick={() => handleSwitchSection('bat-tu')}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, 1, 2, (nextIdx) =>
                  handleSwitchSection(nextIdx === 0 ? 'gieo-que' : 'bat-tu'),
                )
              }
            >
              {currentSection === 'bat-tu' && (
                <m.span
                  layoutId="realm5-section-pill"
                  className="vm-tab-pill"
                  transition={shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 30 }}
                />
              )}
              <Columns3 size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Tứ Trụ Bát Tự</span>
            </button>
          </div>
        </div>
      )}

      {/* In Realm V: show active tab only; never render bogus 1995-01-01 Bát Tự when !hasBirthDate */}
      {showBazi && (hasBirthDate ? renderBaziContent() : renderBaziMissingPrompt())}
      {showLiuyao && renderLiuyaoContent()}
    </div>
  );
}
