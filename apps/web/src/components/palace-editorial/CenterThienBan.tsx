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
  focusedPalace,
  focusedLocKyFlows,
}: CenterThienBanProps) {
  const birth = temporal && describeTemporalBirth(temporal, birthHour);
  const formattedSiloLabel = formatThienBanSiloLabel(sheet.siloLabelVi);
  const mobileEyebrowLabel = formatMobileThienBanEyebrow(effectiveSilo, formattedSiloLabel);
  return (
    <div className="laso-center">
      <div className="laso-center-content">
        {/* Concise Mobile Overview Thiên Bàn */}
        <div className="laso-center-mobile-summary laso-thienban-scrim min-w-0">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', flexWrap: 'wrap' }}>
            <span className="vm-badge vm-badge-vermilion text-[10px] leading-tight" style={{ fontSize: '10px', padding: '1px 5px' }}>
              THIÊN BÀN
            </span>
            <span className="mono text-[10px] leading-tight" style={{ fontSize: '10px', fontWeight: 700, color: 'var(--astral-gold-ink)' }}>
              {getSchoolShortLabel(effectiveSilo)}
            </span>
          </div>
          <strong className="laso-center-mobile-name min-w-0 text-[13px] leading-tight break-words">
            {profileName?.trim() || 'Lá Số Cá Nhân'}
          </strong>
          <div className="mono laso-center-mobile-meta min-w-0 text-[10px] leading-tight break-words">
            {gender === 'male' ? 'Nam' : 'Nữ'} · {sheet.cucNameVi}
          </div>
          {temporal && (
            <div className="mono laso-center-mobile-meta min-w-0 text-[10px] leading-tight break-words">
              ÂL {temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}
              {temporal.lunarActive.isLeapMonth ? 'N' : ''}/{temporal.lunarActive.lunarYear} ·{' '}
              <span style={{ color: 'var(--vermilion-ink)', fontWeight: 700 }}>
                {birth?.solarClock ?? birthHour.label}
              </span>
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
              {showScholarlyXRay ? (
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
            <div className="mono laso-center-subtitle min-w-0 break-words leading-tight">
              {sheet.yinYangLabelVi ?? (gender === 'male' ? 'Nam Mạng' : 'Nữ Mạng')}
              {sheet.amDuongLyVi ? ` (${sheet.amDuongLyVi})` : ''}
              {temporal ? ` · Năm ${temporal.pillars.lunarYearPillar.labelVi}` : ''} ·{' '}
              {sheet.napAmVi} · <strong>{sheet.cucNameVi}</strong>
              {sheet.menhCucRelationVi ? ` (${sheet.menhCucRelationVi})` : ''}
            </div>
          </div>

          <dl className="laso-center-desktop-dl min-w-0">
            {temporal && (
              <div>
                <dt>Dương lịch:</dt>
                <dd className="mono">
                  {birth?.solarDate}
                </dd>
              </div>
            )}
            {temporal && (
              <div>
                <dt>{birth?.solarClock ? 'Giờ MT thật:' : 'Giờ sinh:'}</dt>
                <dd className="mono laso-center-dd-highlight">
                  {birth?.solarClock ?? birthHour.label}
                </dd>
              </div>
            )}
            {temporal && (
              <div>
                <dt>
                  Âm lịch ({formatCalendarModeVi(temporal.lunarActive.calendarMode)}):
                </dt>
                <dd className="mono">
                  {temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}
                  {temporal.lunarActive.isLeapMonth ? ' (Nhuận)' : ''}/{temporal.lunarActive.lunarYear}
                </dd>
              </div>
            )}
            {temporal && (
              <div>
                <dt>Tọa độ:</dt>
                <dd className="mono">
                  {temporal.location.lat.toFixed(3)}°N, {temporal.location.lon.toFixed(3)}°E
                </dd>
              </div>
            )}
            <div>
              <dt>
                Mệnh / Thân Chủ{isPhiTinh && sheet.laiNhanCung ? ' / Lai Nhân' : ''}:
              </dt>
              <dd>
                {sheet.menhChu} · {sheet.thanChu}
                {isPhiTinh && sheet.laiNhanCung
                  ? ` · ${sheet.laiNhanCung.primaryPalaceName} (${sheet.laiNhanCung.stemVi[0]}.${sheet.laiNhanCung.primaryBranchVi})`
                  : ''}
              </dd>
            </div>
            {temporal && (
              <div>
                <dt>Tứ Trụ Bát Tự:</dt>
                <dd className="mono">
                  {temporal.pillars.baziYearPillar.labelVi} · {temporal.pillars.baziMonthPillar.labelVi} ·{' '}
                  {temporal.pillars.dayPillar.labelVi} · {temporal.pillars.hourPillar.labelVi}
                </dd>
              </div>
            )}
          </dl>

          {isPhiTinh && focusedPalace && focusedLocKyFlows.length > 0 && (
            <div className="mono laso-center-phitinh-flows">
              <strong>Lộc–Kỵ nhập/xung {focusedPalace.palaceName}:</strong>{' '}
              {focusedLocKyFlows
                .slice(0, 4)
                .map((inc) => `${inc.fromPalaceName} (${inc.fromStemVi})→${inc.transform.replace('Hóa ', '')} (${inc.starName})`)
                .join(' · ')}
            </div>
          )}

          <div className="mono laso-center-desktop-foot">
            <span>
              {showScholarlyXRay && chartSha256
                ? `SHA-256: ${chartSha256.slice(0, 16)}…`
                : `Lưu Niên ${effectiveTargetYear} · ${sheet.luuNienSummary?.yearCanChiVi ?? ''}`}
            </span>
            {temporal && <span>Tiết khí: {temporal.solarTerm.termNameVi}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
