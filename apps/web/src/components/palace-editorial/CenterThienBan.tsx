import { Compass } from 'lucide-react';
import { describeTemporalBirth, type BirthHourDescription } from '../../lib/textDossier';
import { formatCalendarModeVi, type ActiveSiloMode } from '../../lib/urlState';
import type {
  WebPalaceViewModel,
  WebTemporalViewModel,
  WebZiweiSheetViewModel,
} from '../../types/viewModels';
import { formatThienBanSiloLabel, getSchoolShortLabel } from './palaceGeometry';

export interface CenterThienBanProps {
  profileName: string;
  gender: 'male' | 'female';
  sheet: WebZiweiSheetViewModel;
  temporal?: WebTemporalViewModel;
  birthHour?: BirthHourDescription;
  effectiveSilo: ActiveSiloMode;
  isPhiTinh: boolean;
  showScholarlyXRay: boolean;
  chartSha256?: string;
  effectiveTargetYear: number;
  isLuuNienActive?: boolean;
  onSwitchToThienBan?: () => void;
  onSwitchToLuuNien?: () => void;
  focusedPalace: WebPalaceViewModel | null;
  focusedLocKyFlows: NonNullable<WebPalaceViewModel['incomingPhiTinh']>;
}

export function formatMobileThienBanEyebrow(
  effectiveSilo: ActiveSiloMode,
  formattedSiloLabel: string,
): string {
  if (/TRUNG\s+CHÂU/i.test(formattedSiloLabel)) {
    return 'TỬ VI TRUNG CHÂU · 12 CUNG';
  }
  switch (effectiveSilo) {
    case 'bac-phai-phi-tinh':
      return 'TỬ VI BẮC PHÁI · 12 CUNG';
    case 'toan-thu':
      return 'TỬ VI TOÀN THƯ · 12 CUNG';
    case 'nam-phai':
    default:
      return 'TỬ VI NAM PHÁI · 12 CUNG';
  }
}

export function CenterThienBan({
  profileName,
  gender,
  sheet,
  temporal,
  birthHour = { showClock: false, label: 'Chưa rõ giờ sinh' },
  effectiveSilo,
  isPhiTinh,
  showScholarlyXRay,
  chartSha256,
  effectiveTargetYear,
  isLuuNienActive = false,
  onSwitchToThienBan,
  onSwitchToLuuNien,
  focusedPalace,
  focusedLocKyFlows,
}: CenterThienBanProps) {
  const birth = temporal && describeTemporalBirth(temporal, birthHour);
  const formattedSiloLabel = formatThienBanSiloLabel(sheet.siloLabelVi);
  const mobileEyebrowLabel = formatMobileThienBanEyebrow(effectiveSilo, formattedSiloLabel);
  const solarWallDatePart = temporal?.inputEcho?.isoWallClock.split('T')[0] ?? '';
  const solarWallDateSegments = solarWallDatePart.split('-');
  const mobileSolarDate =
    solarWallDateSegments.length === 3
      ? `${solarWallDateSegments[2]!.padStart(2, '0')}/${solarWallDateSegments[1]!.padStart(2, '0')}/${solarWallDateSegments[0]}`
      : null;
  const effectiveTimeMode = temporal?.timeMode ?? temporal?.inputEcho?.timeMode ?? 'civil';
  const isCivilMode = effectiveTimeMode !== 'true-solar';
  const wallTimePart = temporal?.inputEcho?.isoWallClock.split('T')[1] ?? '';
  const wallHour23 =
    wallTimePart.startsWith('23:') ||
    (temporal?.civilTime?.formattedTime ?? '').startsWith('23:');
  const isLateZiNextDayShift = Boolean(
    temporal &&
      birthHour.showClock &&
      temporal.inputEcho.lateZiPolicy === 'next-day' &&
      (isCivilMode ? wallHour23 : Boolean(temporal.trueSolarTime?.isLateZi)),
  );
  const isSolarDayShifted = Boolean(
    temporal &&
      birthHour.showClock &&
      !isCivilMode &&
      typeof temporal.trueSolarTime?.dayOffset === 'number' &&
      temporal.trueSolarTime.dayOffset !== 0,
  );
  const lunarYearLabel = temporal?.pillars.lunarYearPillar?.labelVi?.trim() ?? '';
  const baziYearLabel = temporal?.pillars.baziYearPillar?.labelVi?.trim() ?? '';
  const isValidCanChiLabel = (val: string) =>
    Boolean(val) && !val.includes('—') && !/chưa rõ|chưa khóa/i.test(val);
  const hasLapXuanDivergence = Boolean(
    temporal &&
      isValidCanChiLabel(lunarYearLabel) &&
      isValidCanChiLabel(baziYearLabel) &&
      lunarYearLabel !== baziYearLabel,
  );
  return (
    <div className="laso-center" data-active-silo={effectiveSilo}>
      <div className="laso-center-content">
        {/* Concise Mobile Overview Thiên Bàn */}
        <div className="laso-center-mobile-summary laso-thienban-scrim min-w-0">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', flexWrap: 'wrap' }}>
            {onSwitchToThienBan && onSwitchToLuuNien ? (
              <div
                role="group"
                aria-label="Chế độ Thiên Bàn hoặc Lưu Niên"
                data-testid="thienban-mode-toggle-mobile"
                className="inline-flex items-center rounded border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-[1px]"
              >
                <button
                  type="button"
                  aria-pressed={!isLuuNienActive}
                  onClick={onSwitchToThienBan}
                  className={`rounded-sm px-1.5 py-[1px] text-[10px] font-semibold leading-tight cursor-pointer transition-colors ${
                    !isLuuNienActive
                      ? 'bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]'
                  }`}
                >
                  ◎ Thiên Bàn
                </button>
                <button
                  type="button"
                  aria-pressed={isLuuNienActive}
                  onClick={onSwitchToLuuNien}
                  className={`rounded-sm px-1.5 py-[1px] text-[10px] font-semibold leading-tight cursor-pointer transition-colors ${
                    isLuuNienActive
                      ? 'bg-[#0F766E]/15 text-[#0F766E]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]'
                  }`}
                >
                  Lưu Niên {effectiveTargetYear}
                </button>
              </div>
            ) : (
              <span className="vm-badge vm-badge-vermilion text-[10px] leading-tight" style={{ fontSize: '10px', padding: '1px 5px' }}>
                THIÊN BÀN
              </span>
            )}
            <span
              data-testid="thienban-mobile-silo-badge"
              title={formattedSiloLabel}
              className="mono text-[10px] leading-tight whitespace-nowrap"
              style={{ fontSize: '10px', fontWeight: 700, color: 'var(--astral-gold-ink)' }}
            >
              {getSchoolShortLabel(effectiveSilo)}
            </span>
          </div>
          <strong className="laso-center-mobile-name min-w-0 text-[13px] leading-tight break-words">
            {profileName?.trim() || 'Lá Số Cá Nhân'}
          </strong>
          <div className="mono laso-center-mobile-meta min-w-0 text-[10px] leading-tight break-words">
            {gender === 'male' ? 'Nam' : 'Nữ'} ·{' '}
            <span className="whitespace-nowrap">{sheet.cucNameVi}</span>
          </div>
          {temporal && (
            <div className="mono laso-center-mobile-meta min-w-0 text-[10px] leading-tight break-words">
              {`${mobileSolarDate ? `DL ${mobileSolarDate} · ` : ''}ÂL ${temporal.lunarActive.lunarDay}/${temporal.lunarActive.lunarMonth}${temporal.lunarActive.isLeapMonth ? 'N' : ''}/${temporal.lunarActive.lunarYear}${isLateZiNextDayShift ? ' (Tý muộn)' : isSolarDayShifted ? ' (đổi ngày MT)' : ''} · `}
              <span style={{ color: 'var(--vermilion-ink)', fontWeight: 700 }}>
                {birth?.solarClock ?? birthHour.label}
              </span>
            </div>
          )}
          {hasLapXuanDivergence && (
            <div
              className="mono laso-center-mobile-meta min-w-0 text-[10px] leading-tight break-words"
              style={{ color: 'var(--astral-gold-ink)', fontWeight: 600 }}
            >
              Lệch Lập Xuân: ÂL {lunarYearLabel} · Bát Tự {baziYearLabel}
            </div>
          )}
          <div className="laso-center-mobile-meta min-w-0 text-[10px] leading-tight break-words">
            M.Chủ: {sheet.menhChu} · T.Chủ: {sheet.thanChu}
            {isPhiTinh && sheet.laiNhanCung
              ? ` · Lai Nhân: ${sheet.laiNhanCung.primaryPalaceName} (${sheet.laiNhanCung.stemVi[0]}.${sheet.laiNhanCung.primaryBranchVi})`
              : ''}
          </div>
          {isPhiTinh && focusedPalace && focusedLocKyFlows.length > 0 && (
            <div className="mono laso-center-mobile-meta min-w-0 text-[10px] leading-tight break-words" style={{ color: 'var(--vermilion-ink)', fontWeight: 600 }}>
              {focusedPalace.palaceName}: {focusedLocKyFlows.slice(0, 2).map((f) => `${f.fromPalaceName}→${f.transform.replace('Hóa ', '')}`).join(', ')}
            </div>
          )}
          <div className="laso-center-mobile-hint min-w-0 text-[10px] leading-tight">
            Chạm cung để xem sâu
          </div>
        </div>

        {/* Full Desktop / Full-Grid Thiên Bàn */}
        <div className="laso-center-desktop-wrap laso-thienban-scrim" data-testid="thienban-scrim">
          <div>
            <div className="laso-center-kicker-row">
              <span
                className="vm-section-index hidden sm:inline"
                data-testid="thienban-eyebrow-desktop"
              >
                LÁ SỐ 12 CUNG · {formattedSiloLabel}
              </span>
              <span
                className="vm-section-index sm:hidden"
                data-testid="thienban-eyebrow-mobile"
              >
                {mobileEyebrowLabel}
              </span>
              {onSwitchToThienBan && onSwitchToLuuNien ? (
                <div
                  role="group"
                  aria-label="Chuyển đổi Thiên Bàn và Lưu Niên"
                  data-testid="thienban-mode-toggle"
                  className="inline-flex items-center rounded-md border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-0.5"
                >
                  <button
                    type="button"
                    data-testid="thienban-mode-btn"
                    aria-pressed={!isLuuNienActive}
                    onClick={onSwitchToThienBan}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-bold tracking-wide cursor-pointer transition-colors ${
                      !isLuuNienActive
                        ? 'bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] border border-[var(--vermilion-border)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] border border-transparent'
                    }`}
                  >
                    <Compass size={12} strokeWidth={1.6} aria-hidden="true" />
                    <span>{showScholarlyXRay ? 'THIÊN BÀN GỐC' : 'THIÊN BÀN'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="luunien-mode-btn"
                    aria-pressed={isLuuNienActive}
                    onClick={onSwitchToLuuNien}
                    className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-bold tracking-wide cursor-pointer transition-colors ${
                      isLuuNienActive
                        ? 'bg-[#0F766E]/15 text-[#0F766E] border border-[#0F766E]/40'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] border border-transparent'
                    }`}
                  >
                    <span>LƯU NIÊN {effectiveTargetYear}</span>
                  </button>
                </div>
              ) : showScholarlyXRay ? (
                <span className="sovana-badge">
                  <Compass size={13} strokeWidth={1.5} aria-hidden="true" />
                  <span>THIÊN BÀN GỐC</span>
                </span>
              ) : (
                <span className="vm-badge vm-badge-vermilion">
                  <Compass size={13} strokeWidth={1.5} aria-hidden="true" />
                  <span>THIÊN BÀN</span>
                </span>
              )}
            </div>

            <h3 className="laso-center-title min-w-0 break-words leading-tight">
              {profileName?.trim() || 'Lá Số Cá Nhân'}
            </h3>
            <div className="mono laso-center-subtitle min-w-0 break-words text-[13px] leading-snug">
              <span className="text-[13px] leading-[1.35]" style={{ fontSize: '13px', lineHeight: 1.35 }}>
                {sheet.yinYangLabelVi ?? (gender === 'male' ? 'Nam Mạng' : 'Nữ Mạng')}
                {sheet.amDuongLyVi ? ` (${sheet.amDuongLyVi})` : ''}
                {temporal ? (
                  <>
                    {' · Năm '}
                    <span className="whitespace-nowrap">
                      {temporal.pillars.lunarYearPillar.labelVi}
                    </span>
                  </>
                ) : null}
                {' · '}
                {sheet.napAmVi}
                <br />
                <strong className="whitespace-nowrap">{sheet.cucNameVi}</strong>
                {sheet.menhCucRelationVi ? ` · ${sheet.menhCucRelationVi}` : ''}
              </span>
            </div>
          </div>

          <dl className="laso-center-desktop-dl min-w-0 text-[13px]">
            {temporal && (
              <div>
                <dt className="text-[13px]">
                  <span className="text-[13px] leading-[1.28]" style={{ fontSize: '13px', lineHeight: 1.28 }}>
                    Dương lịch:
                  </span>
                </dt>
                <dd className="mono text-[13px]">
                  <span className="text-[13px] leading-[1.3]" style={{ fontSize: '13px', lineHeight: 1.3 }}>
                    {birth?.solarDate}
                  </span>
                </dd>
              </div>
            )}
            {temporal && (
              <div>
                <dt className="text-[13px]">
                  <span className="text-[13px] leading-[1.28]" style={{ fontSize: '13px', lineHeight: 1.28 }}>
                    {birth?.solarClock ? 'Giờ MT thật:' : 'Giờ sinh:'}
                  </span>
                </dt>
                <dd className="mono laso-center-dd-highlight text-[13px]">
                  <span className="text-[13px] leading-[1.3]" style={{ fontSize: '13px', lineHeight: 1.3 }}>
                    {birth?.solarClock ?? birthHour.label}
                  </span>
                </dd>
              </div>
            )}
            {temporal && (
              <div>
                <dt className="text-[13px]">
                  <span className="text-[13px] leading-[1.28]" style={{ fontSize: '13px', lineHeight: 1.28 }}>
                    Âm lịch ({formatCalendarModeVi(temporal.lunarActive.calendarMode)}):
                  </span>
                </dt>
                <dd className="mono text-[13px]">
                  <span className="text-[13px] leading-[1.3]" style={{ fontSize: '13px', lineHeight: 1.3 }}>
                    {temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}
                    {temporal.lunarActive.isLeapMonth ? ' (Nhuận)' : ''}/{temporal.lunarActive.lunarYear}
                    {isLateZiNextDayShift ? ' (Tý muộn)' : ''}
                  </span>
                </dd>
              </div>
            )}
            {temporal && (
              <div>
                <dt className="text-[13px]">
                  <span className="text-[13px] leading-[1.28]" style={{ fontSize: '13px', lineHeight: 1.28 }}>
                    Tọa độ:
                  </span>
                </dt>
                <dd className="mono text-[13px]">
                  <span className="text-[13px] leading-[1.3]" style={{ fontSize: '13px', lineHeight: 1.3 }}>
                    {temporal.location.lat.toFixed(3)}°N, {temporal.location.lon.toFixed(3)}°E
                  </span>
                </dd>
              </div>
            )}
            <div>
              <dt className="text-[13px]">
                <span className="text-[13px] leading-[1.28]" style={{ fontSize: '13px', lineHeight: 1.28 }}>
                  Mệnh / Thân Chủ{isPhiTinh && sheet.laiNhanCung ? ' / Lai Nhân' : ''}:
                </span>
              </dt>
              <dd className="text-[13px]">
                <span className="text-[13px] leading-[1.3]" style={{ fontSize: '13px', lineHeight: 1.3 }}>
                  {sheet.menhChu} · {sheet.thanChu}
                  {isPhiTinh && sheet.laiNhanCung
                    ? ` · ${sheet.laiNhanCung.primaryPalaceName} (${sheet.laiNhanCung.stemVi[0]}.${sheet.laiNhanCung.primaryBranchVi})`
                    : ''}
                </span>
              </dd>
            </div>
            {temporal && (
              <div className="col-span-2">
                <dt className="text-[13px]">
                  <span className="text-[13px] leading-[1.28]" style={{ fontSize: '13px', lineHeight: 1.28 }}>
                    Tứ Trụ Bát Tự:
                  </span>
                </dt>
                <dd className="mono text-[13px]">
                  <span className="text-[13px] leading-[1.3]" style={{ fontSize: '13px', lineHeight: 1.3 }}>
                    <span className="whitespace-nowrap">
                      {temporal.pillars.baziYearPillar.labelVi}
                    </span>
                    {' · '}
                    <span className="whitespace-nowrap">
                      {temporal.pillars.baziMonthPillar.labelVi}
                    </span>
                    {' · '}
                    <span className="whitespace-nowrap">
                      {temporal.pillars.dayPillar.labelVi}
                    </span>
                    {' · '}
                    <span className="whitespace-nowrap">
                      {temporal.pillars.hourPillar.labelVi}
                    </span>
                  </span>
                </dd>
              </div>
            )}
          </dl>

          {hasLapXuanDivergence && (
            <div
              data-testid="thienban-lap-xuan-chip"
              className="rounded border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-2 py-0.5 text-[11px] font-semibold leading-snug text-[var(--astral-gold-ink)] break-words"
            >
              Lệch Lập Xuân: ÂL {lunarYearLabel} · Bát Tự {baziYearLabel}
            </div>
          )}

          {isPhiTinh && focusedPalace && focusedLocKyFlows.length > 0 && (
            <div className="mono laso-center-phitinh-flows text-[13px]">
              <span className="text-[13px] leading-[1.3]" style={{ fontSize: '13px', lineHeight: 1.3 }}>
                <strong>Lộc–Kỵ nhập/xung {focusedPalace.palaceName}:</strong>{' '}
                {focusedLocKyFlows
                  .slice(0, 4)
                  .map((inc) => `${inc.fromPalaceName} (${inc.fromStemVi})→${inc.transform.replace('Hóa ', '')} (${inc.starName})`)
                  .join(' · ')}
              </span>
            </div>
          )}

          <div className="mono laso-center-desktop-foot text-[13px]">
            <span className="text-[13px] leading-[1.3]" style={{ fontSize: '13px', lineHeight: 1.3 }}>
              {showScholarlyXRay && chartSha256 ? (
                `SHA-256: ${chartSha256.slice(0, 16)}…`
              ) : (
                <>
                  {`Lưu Niên ${effectiveTargetYear} · `}
                  {sheet.luuNienSummary?.yearCanChiVi ? (
                    <span
                      className="whitespace-nowrap"
                      style={{ fontSize: '13px', lineHeight: 1.3 }}
                    >
                      {sheet.luuNienSummary.yearCanChiVi}
                    </span>
                  ) : null}
                </>
              )}
            </span>
            {temporal && (
              <span className="text-[13px] leading-[1.3]" style={{ fontSize: '13px', lineHeight: 1.3 }}>
                Tiết khí: {temporal.solarTerm.termNameVi}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
