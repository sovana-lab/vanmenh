import { useState } from 'react';
import { getWestSignLabel } from './NatalWheelSvg';
import {
  computeVimshottariAntardashas,
  formatDms,
  getVedicLordLabel,
  JYOTISH_AYANAMSA_OPTIONS,
  VEDIC_DIGNITY_LABELS,
  VEDIC_GRAHA_LABELS_VI,
} from './westHelpers';
import type { JyotishAyanamsa, JyotishChartResponse, WestLang } from './westTypes';

export interface WestVedicViewProps {
  vedicData: JyotishChartResponse | null;
  vedicAyanamsa: JyotishAyanamsa;
  onChangeAyanamsa: (next: JyotishAyanamsa) => void;
  vedicTargetDate: string;
  onChangeTargetDate: (nextDate: string) => void;
  vedicClampState: { targetUtcIso: string; wasClamped: boolean; birthIso: string | null };
  loading: boolean;
  lang: WestLang;
}

export function WestVedicView({
  vedicData,
  vedicAyanamsa,
  onChangeAyanamsa,
  vedicTargetDate,
  onChangeTargetDate,
  vedicClampState,
  loading,
  lang,
}: WestVedicViewProps) {
  const [expandedMahadashaKey, setExpandedMahadashaKey] = useState<string | null>(null);

  const renderVedicSummary = (data: JyotishChartResponse) => {
    const moonGraha = data.grahas.find((g) => g.id === 'moon');
    const active = data.vimshottariDasha.activeAtTarget;
    return (
      <section
        className="west-summary-card"
        style={{ marginBottom: 0 }}
        data-testid="west-vedic-summary-card"
        aria-label={lang === 'vi' ? 'Tóm tắt Jyotish Vệ Đà' : 'Vedic Jyotish summary'}
      >
        <p className="west-kicker" style={{ marginBottom: '0.1rem' }}>
          {lang === 'vi' ? 'Tổng Hợp Jyotish Cốt Lõi' : 'Jyotish Core Synthesis'}
        </p>
        <div className="west-summary-grid">
          <div className="west-summary-item">
            <h3>{lang === 'vi' ? 'Cung Mọc (Lagna)' : 'Sidereal Lagna'}</h3>
            <p>
              {lang === 'vi' ? (
                <>
                  <strong>{data.lagna.rashiName}</strong> ({getWestSignLabel(data.lagna.signEn, 'vi')} {formatDms(data.lagna.degreeInSign)}) · Tinh tú{' '}
                  <strong>{data.lagna.nakshatraName}</strong> Chân {data.lagna.pada}.
                </>
              ) : (
                <>
                  <strong>{data.lagna.rashiName}</strong> ({getWestSignLabel(data.lagna.signEn, 'en')} {formatDms(data.lagna.degreeInSign)}) ·{' '}
                  <strong>{data.lagna.nakshatraName}</strong> Pada {data.lagna.pada}.
                </>
              )}
            </p>
          </div>
          <div className="west-summary-item">
            <h3>{lang === 'vi' ? 'Janma Nakshatra (Tú Bản Mệnh)' : 'Janma Nakshatra'}</h3>
            <p>
              {lang === 'vi' ? (
                <>
                  <strong>{data.vimshottariDasha.birthNakshatra}</strong> (Chủ tinh{' '}
                  {getVedicLordLabel(data.vimshottariDasha.birthNakshatraLord, 'vi')}, dư {data.vimshottariDasha.birthBalanceYears.toFixed(2)} năm)
                  {moonGraha ? ` · Mặt Trăng tại ${moonGraha.rashiName} (Nhà ${moonGraha.house}).` : '.'}
                </>
              ) : (
                <>
                  <strong>{data.vimshottariDasha.birthNakshatra}</strong> (Lord{' '}
                  {data.vimshottariDasha.birthNakshatraLord}, balance {data.vimshottariDasha.birthBalanceYears.toFixed(2)} yrs)
                  {moonGraha ? ` · Moon in ${moonGraha.rashiName} (H${moonGraha.house}).` : '.'}
                </>
              )}
            </p>
          </div>
          <div className="west-summary-item">
            <h3>{lang === 'vi' ? 'Đại Vận & Tiểu Vận Hiện Hành' : 'Active Mahadasha–Antardasha'}</h3>
            <p>
              {lang === 'vi' ? (
                <>
                  <strong>
                    {getVedicLordLabel(active.mahadashaLord, 'vi')} – {getVedicLordLabel(active.antardashaLord, 'vi')}
                  </strong>{' '}
                  ({active.antardashaStartUtcIso.slice(0, 10)} → {active.antardashaEndUtcIso.slice(0, 10)}).
                </>
              ) : (
                <>
                  <strong>
                    {active.mahadashaLord} – {active.antardashaLord}
                  </strong>{' '}
                  ({active.antardashaStartUtcIso.slice(0, 10)} → {active.antardashaEndUtcIso.slice(0, 10)}).
                </>
              )}
            </p>
          </div>
        </div>
      </section>
    );
  };

  return (
    <section
      className="west-card"
      data-testid="west-vedic-panel"
      aria-label={lang === 'vi' ? 'Bản đồ sao Vệ Đà Jyotish' : 'Jyotish Vedic Astrology Chart'}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          marginBottom: '0.9rem',
        }}
      >
        <div>
          <p className="west-kicker" style={{ marginBottom: '0.2rem' }}>
            {lang === 'vi'
              ? 'JYOTISH · CHIÊM TINH VỆ ĐÀ HẰNG TINH (D1 · D9 · D10 · VIMSHOTTARI DASHA)'
              : 'JYOTISH · SIDEREAL VEDIC ASTROLOGY (D1 · D9 · D10 · VIMSHOTTARI DASHA)'}
          </p>
          {vedicData && (
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--west-ink-secondary)' }}>
              {lang === 'vi' ? 'Mọc (Lagna):' : 'Lagna:'}{' '}
              <strong style={{ color: 'var(--west-ink)' }}>{vedicData.lagna.rashiName}</strong> (
              {getWestSignLabel(vedicData.lagna.signEn, lang)} {formatDms(vedicData.lagna.degreeInSign)}) ·{' '}
              {vedicData.lagna.nakshatraName}{' '}
              {lang === 'vi' ? `Chân ${vedicData.lagna.pada}` : `Pada ${vedicData.lagna.pada}`} · Ayanamsa{' '}
              <span className="west-mono">{vedicData.ayanamsaDeg.toFixed(4)}°</span>
            </p>
          )}
        </div>
        <div className="west-vedic-controls">
          <label className="west-field" style={{ minWidth: '170px' }}>
            <span className="west-label">
              {lang === 'vi' ? 'Ngày xem Dasha' : 'Dasha Target Date'}
            </span>
            <input
              type="date"
              className="west-input west-mono"
              data-testid="west-vedic-target-date"
              value={vedicTargetDate}
              onChange={(e) => onChangeTargetDate(e.target.value)}
            />
          </label>
          <label className="west-field" style={{ minWidth: '200px' }}>
            <span className="west-label">
              {lang === 'vi' ? 'Hệ Ayanamsa Hằng Tinh' : 'Sidereal Ayanamsa'}
            </span>
            <select
              className="west-select"
              data-testid="west-vedic-ayanamsa"
              value={vedicAyanamsa}
              onChange={(e) => onChangeAyanamsa(e.target.value as JyotishAyanamsa)}
            >
              {JYOTISH_AYANAMSA_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {vedicClampState.wasClamped && (
        <div className="west-clamped-note" role="status" data-testid="west-vedic-clamped-note">
          {lang === 'vi' ? (
            <>
              Ngày xem Dasha được giữ tối thiểu bằng mốc sinh (
              <span className="west-mono">{vedicClampState.targetUtcIso.slice(0, 10)}</span>) vì thời điểm yêu cầu nằm trước ngày sinh.
            </>
          ) : (
            <>
              Dasha target timestamp clamped to birth time (
              <span className="west-mono">{vedicClampState.targetUtcIso.slice(0, 10)}</span>) because the requested date precedes birth.
            </>
          )}
        </div>
      )}

      {vedicData ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {renderVedicSummary(vedicData)}

          <div
            style={{
              borderRadius: '10px',
              border: '1px solid var(--west-border-strong)',
              background: 'var(--west-bg-recessed)',
              padding: '0.8rem 0.95rem',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              gap: '0.6rem',
            }}
          >
            <div>
              <p className="west-kicker" style={{ marginBottom: '0.15rem' }}>
                {lang === 'vi' ? 'Đại Vận Vimshottari Hiện Hành' : 'Active Vimshottari Dasha'}
              </p>
              <strong style={{ fontSize: '0.95rem' }}>
                {getVedicLordLabel(vedicData.vimshottariDasha.activeAtTarget.mahadashaLord, lang)}{' '}
                {lang === 'vi' ? 'Đại vận' : 'Mahadasha'} /{' '}
                {getVedicLordLabel(vedicData.vimshottariDasha.activeAtTarget.antardashaLord, lang)}{' '}
                {lang === 'vi' ? 'Tiểu vận' : 'Antardasha'}
              </strong>
              <div
                className="west-mono"
                style={{ fontSize: '0.76rem', color: 'var(--west-ink-secondary)', marginTop: '0.15rem' }}
              >
                {lang === 'vi' ? 'Tiểu vận:' : 'Antardasha:'}{' '}
                {vedicData.vimshottariDasha.activeAtTarget.antardashaStartUtcIso.slice(0, 10)} →{' '}
                {vedicData.vimshottariDasha.activeAtTarget.antardashaEndUtcIso.slice(0, 10)}
              </div>
            </div>
            <div style={{ textAlign: 'right', fontSize: '0.78rem', color: 'var(--west-ink-secondary)' }}>
              <div>
                {lang === 'vi' ? 'Tú bản mệnh (Janma Nakshatra):' : 'Birth Janma Nakshatra:'}{' '}
                <strong style={{ color: 'var(--west-ink)' }}>
                  {vedicData.vimshottariDasha.birthNakshatra}
                </strong>{' '}
                ({getVedicLordLabel(vedicData.vimshottariDasha.birthNakshatraLord, lang)})
              </div>
              <div className="west-mono">
                {lang === 'vi' ? 'Dư vận khi sinh:' : 'Balance at birth:'}{' '}
                {vedicData.vimshottariDasha.birthBalanceYears.toFixed(2)}{' '}
                {lang === 'vi' ? 'năm' : 'yrs'}
              </div>
            </div>
          </div>

          <div className="west-table-wrap has-mobile-cards">
            <table className="west-table">
              <thead>
                <tr>
                  <th>{lang === 'vi' ? 'Hành tinh (Graha)' : 'Graha'}</th>
                  <th>{lang === 'vi' ? 'Cung Rashi (D1)' : 'D1 Rashi'}</th>
                  <th>{lang === 'vi' ? 'Độ' : 'Deg'}</th>
                  <th>{lang === 'vi' ? 'Nhà' : 'House'}</th>
                  <th>{lang === 'vi' ? 'Phẩm chất' : 'Dignity'}</th>
                  <th>{lang === 'vi' ? 'Tinh Tú Nakshatra' : 'Nakshatra · Pada'}</th>
                  <th>{lang === 'vi' ? 'Phân Cung Hôn Nhân (D9)' : 'D9 Navamsa'}</th>
                  <th>{lang === 'vi' ? 'Phân Cung Sự Nghiệp (D10)' : 'D10 Dasamsa'}</th>
                </tr>
              </thead>
              <tbody>
                {[vedicData.lagna, ...vedicData.grahas].map((g) => {
                  const digInfo = VEDIC_DIGNITY_LABELS[g.dignity];
                  const digLabel = lang === 'vi' ? digInfo.vi : digInfo.en;
                  const subLabel =
                    lang === 'vi' ? (VEDIC_GRAHA_LABELS_VI[g.id] ?? g.id) : g.id;
                  return (
                    <tr key={`vedic-${g.id}`}>
                      <td>
                        <strong>{g.sanskritName}</strong>{' '}
                        <span style={{ fontSize: '0.75rem', color: 'var(--west-ink-secondary)' }}>
                          ({subLabel}
                          {g.isRetrograde ? (lang === 'vi' ? ' · Nghịch' : ' ℞') : ''})
                        </span>
                      </td>
                      <td>
                        {g.rashiName}{' '}
                        <span style={{ fontSize: '0.75rem', color: 'var(--west-ink-secondary)' }}>
                          ({getWestSignLabel(g.signEn, lang)})
                        </span>
                      </td>
                      <td className="west-mono">{formatDms(g.degreeInSign)}</td>
                      <td className="west-mono">
                        {lang === 'vi' ? `Nhà ${g.house}` : `H${g.house}`}
                      </td>
                      <td>
                        <span
                          className={`west-badge ${
                            g.dignity === 'exalted' || g.dignity === 'own'
                              ? 'west-badge-gold'
                              : g.dignity === 'debilitated'
                                ? 'west-badge-azure'
                                : ''
                          }`}
                        >
                          {digLabel}
                        </span>
                      </td>
                      <td>
                        {g.nakshatraName}{' '}
                        {lang === 'vi' ? `Chân ${g.pada}` : `P${g.pada}`}{' '}
                        <span style={{ fontSize: '0.74rem', color: 'var(--west-ink-secondary)' }}>
                          ({getVedicLordLabel(g.nakshatraLord, lang)})
                        </span>
                      </td>
                      <td>
                        {g.d9RashiName}{' '}
                        <span className="west-mono">
                          ({lang === 'vi' ? `Nhà ${g.d9House}` : `H${g.d9House}`})
                        </span>
                      </td>
                      <td>
                        {g.d10RashiName}{' '}
                        <span className="west-mono">
                          ({lang === 'vi' ? `Nhà ${g.d10House}` : `H${g.d10House}`})
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="west-mobile-card-list" data-testid="west-vedic-mobile-cards">
            {[vedicData.lagna, ...vedicData.grahas].map((g) => {
              const digInfo = VEDIC_DIGNITY_LABELS[g.dignity];
              const digLabel = lang === 'vi' ? digInfo.vi : digInfo.en;
              const subLabel =
                lang === 'vi' ? (VEDIC_GRAHA_LABELS_VI[g.id] ?? g.id) : g.id;
              return (
                <div key={`mob-vedic-${g.id}`} className="west-mobile-card">
                  <div className="west-mobile-card-head">
                    <strong>
                      {g.sanskritName}{' '}
                      <span style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--west-ink-secondary)' }}>
                        ({subLabel}{g.isRetrograde ? (lang === 'vi' ? ' · Nghịch' : ' ℞') : ''})
                      </span>
                    </strong>
                    <span
                      className={`west-badge ${
                        g.dignity === 'exalted' || g.dignity === 'own'
                          ? 'west-badge-gold'
                          : g.dignity === 'debilitated'
                            ? 'west-badge-azure'
                            : ''
                      }`}
                    >
                      {digLabel}
                    </span>
                  </div>
                  <div className="west-mobile-card-grid">
                    <div className="west-mobile-card-kv">
                      <span className="west-mobile-card-k">
                        {lang === 'vi' ? 'Cung Rashi (D1)' : 'D1 Rashi'}
                      </span>
                      <span className="west-mobile-card-v">
                        {g.rashiName} ({getWestSignLabel(g.signEn, lang)}) ·{' '}
                        <span className="west-mono">{formatDms(g.degreeInSign)}</span> ·{' '}
                        {lang === 'vi' ? `Nhà ${g.house}` : `H${g.house}`}
                      </span>
                    </div>
                    <div className="west-mobile-card-kv">
                      <span className="west-mobile-card-k">
                        {lang === 'vi' ? 'Tinh Tú Nakshatra' : 'Nakshatra'}
                      </span>
                      <span className="west-mobile-card-v">
                        {g.nakshatraName} {lang === 'vi' ? `Chân ${g.pada}` : `P${g.pada}`} (
                        {getVedicLordLabel(g.nakshatraLord, lang)})
                      </span>
                    </div>
                    <div className="west-mobile-card-kv">
                      <span className="west-mobile-card-k">
                        {lang === 'vi' ? 'Phân Cung Hôn Nhân (D9)' : 'D9 Navamsa'}
                      </span>
                      <span className="west-mobile-card-v">
                        {g.d9RashiName} ({lang === 'vi' ? `Nhà ${g.d9House}` : `H${g.d9House}`})
                      </span>
                    </div>
                    <div className="west-mobile-card-kv">
                      <span className="west-mobile-card-k">
                        {lang === 'vi' ? 'Phân Cung Sự Nghiệp (D10)' : 'D10 Dasamsa'}
                      </span>
                      <span className="west-mobile-card-v">
                        {g.d10RashiName} ({lang === 'vi' ? `Nhà ${g.d10House}` : `H${g.d10House}`})
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {(() => {
            const selectedMdIndex = vedicData.vimshottariDasha.mahadashas.findIndex(
              (md, idx) => `${md.lord}-${idx}` === expandedMahadashaKey,
            );
            const selectedMd =
              selectedMdIndex >= 0
                ? vedicData.vimshottariDasha.mahadashas[selectedMdIndex] ?? null
                : null;
            const antardashas = selectedMd
              ? computeVimshottariAntardashas(
                  selectedMd,
                  vedicData.vimshottariDasha.yearBasisDays,
                )
              : [];
            const activeTargetMs = Date.parse(
              vedicData.vimshottariDasha.activeAtTarget.targetUtcIso,
            );

            return (
              <div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: '0.4rem',
                    marginBottom: '0.45rem',
                  }}
                >
                  <p className="west-kicker" style={{ margin: 0 }}>
                    {lang === 'vi'
                      ? 'Chu Kỳ Đại Vận Vimshottari 120 Năm'
                      : '120-Year Vimshottari Mahadasha Cycle'}
                  </p>
                  <span style={{ fontSize: '0.74rem', color: 'var(--west-ink-secondary)' }}>
                    {lang === 'vi'
                      ? 'Chạm từng Đại vận để xem 9 Tiểu vận (Antardasha / Bhukti)'
                      : 'Select any Mahadasha to expand its 9 Antardasha (Bhukti) sub-periods'}
                  </span>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                    gap: '0.5rem',
                  }}
                >
                  {vedicData.vimshottariDasha.mahadashas.map((md, idx) => {
                    const mdKey = `${md.lord}-${idx}`;
                    const isActive =
                      md.lord === vedicData.vimshottariDasha.activeAtTarget.mahadashaLord;
                    const isExpanded = expandedMahadashaKey === mdKey;
                    return (
                      <button
                        key={`md-${mdKey}`}
                        type="button"
                        data-testid={`west-mahadasha-card-${md.lord.toLowerCase()}-${idx}`}
                        data-active={isActive ? 'true' : 'false'}
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedMahadashaKey((prev) => (prev === mdKey ? null : mdKey))
                        }
                        style={{
                          borderRadius: '8px',
                          border: `1px solid ${
                            isExpanded || isActive
                              ? 'var(--west-gold-ink)'
                              : 'var(--west-border)'
                          }`,
                          background: isExpanded || isActive ? 'var(--west-bg-recessed)' : 'transparent',
                          padding: '0.55rem 0.7rem',
                          textAlign: 'left',
                          color: 'inherit',
                          font: 'inherit',
                          cursor: 'pointer',
                          minHeight: '44px',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '0.35rem',
                          }}
                        >
                          <strong>{getVedicLordLabel(md.lord, lang)}</strong>
                          <span
                            className="west-mono"
                            style={{ fontSize: '0.74rem', color: 'var(--west-gold-ink)' }}
                          >
                            {md.durationYears.toFixed(1)}
                            {lang === 'vi' ? ' năm' : 'y'} {isExpanded ? '▾' : '▸'}
                          </span>
                        </div>
                        <div
                          className="west-mono"
                          style={{
                            fontSize: '0.72rem',
                            color: 'var(--west-ink-secondary)',
                            marginTop: '0.2rem',
                          }}
                        >
                          {md.startUtcIso.slice(0, 10)} → {md.endUtcIso.slice(0, 10)}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedMd && (
                  <div
                    data-testid="west-antardasha-panel"
                    role="region"
                    aria-label={
                      lang === 'vi'
                        ? `9 Tiểu vận Antardasha trong Đại vận ${getVedicLordLabel(selectedMd.lord, 'vi')}`
                        : `9 Antardasha sub-periods within ${selectedMd.lord} Mahadasha`
                    }
                    style={{
                      marginTop: '0.75rem',
                      borderRadius: '10px',
                      border: '1px solid var(--west-border-strong)',
                      background: 'var(--west-bg-recessed)',
                      padding: '0.8rem 0.9rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        marginBottom: '0.55rem',
                      }}
                    >
                      <strong style={{ fontSize: '0.88rem', color: 'var(--west-ink)' }}>
                        {lang === 'vi'
                          ? `9 Tiểu Vận (Antardasha / Bhukti) · Đại Vận ${getVedicLordLabel(selectedMd.lord, 'vi')}`
                          : `9 Antardasha (Bhukti) Sub-Periods · ${selectedMd.lord} Mahadasha`}
                      </strong>
                      <span
                        className="west-mono"
                        style={{ fontSize: '0.74rem', color: 'var(--west-ink-secondary)' }}
                      >
                        {selectedMd.startUtcIso.slice(0, 10)} → {selectedMd.endUtcIso.slice(0, 10)}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
                        gap: '0.45rem',
                      }}
                    >
                      {antardashas.map((sub) => {
                        const subStartMs = Date.parse(sub.startUtcIso);
                        const subEndMs = Date.parse(sub.endUtcIso);
                        const isSubActive =
                          !sub.isPreBirth &&
                          selectedMd.lord ===
                            vedicData.vimshottariDasha.activeAtTarget.mahadashaLord &&
                          sub.lord ===
                            vedicData.vimshottariDasha.activeAtTarget.antardashaLord &&
                          (!Number.isFinite(activeTargetMs) ||
                            (activeTargetMs >= subStartMs - 86_400_000 &&
                              activeTargetMs <= subEndMs + 86_400_000));
                        return (
                          <div
                            key={`ad-${selectedMd.lord}-${sub.lord}`}
                            data-testid={`west-antardasha-row-${sub.lord.toLowerCase()}`}
                            data-active={isSubActive ? 'true' : 'false'}
                            style={{
                              borderRadius: '7px',
                              border: `1px solid ${
                                isSubActive ? 'var(--west-gold-ink)' : 'var(--west-border)'
                              }`,
                              padding: '0.45rem 0.6rem',
                              opacity: sub.isPreBirth ? 0.55 : 1,
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '0.3rem',
                                fontSize: '0.8rem',
                              }}
                            >
                              <strong>
                                {getVedicLordLabel(selectedMd.lord, lang)} –{' '}
                                {getVedicLordLabel(sub.lord, lang)}
                              </strong>
                              <span
                                className="west-mono"
                                style={{ fontSize: '0.72rem', color: 'var(--west-gold-ink)' }}
                              >
                                {sub.durationYears.toFixed(2)}
                                {lang === 'vi' ? ' năm' : 'y'}
                              </span>
                            </div>
                            <div
                              className="west-mono"
                              style={{
                                fontSize: '0.7rem',
                                color: 'var(--west-ink-secondary)',
                                marginTop: '0.18rem',
                              }}
                            >
                              {sub.startUtcIso.slice(0, 10)} → {sub.endUtcIso.slice(0, 10)}
                            </div>
                            {isSubActive && (
                              <span
                                className="west-badge west-badge-gold"
                                style={{ marginTop: '0.25rem', display: 'inline-block' }}
                              >
                                {lang === 'vi' ? 'Tiểu vận hiện hành' : 'Active Antardasha'}
                              </span>
                            )}
                            {sub.isPreBirth && (
                              <span
                                style={{
                                  display: 'inline-block',
                                  marginTop: '0.2rem',
                                  fontSize: '0.68rem',
                                  color: 'var(--west-ink-secondary)',
                                }}
                              >
                                {lang === 'vi' ? 'Trước ngày sinh' : 'Pre-birth'}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      ) : (
        <div
          data-testid="west-vedic-state"
          className="west-empty-state"
          aria-live="polite"
          aria-busy={loading}
        >
          {loading ? (
            <>
              <strong>
                {lang === 'vi'
                  ? 'Đang tính Vệ Đà Jyotish D1 / D9 / D10 & Đại Vận…'
                  : 'Computing Sidereal Jyotish D1 / D9 / D10 & Vimshottari Dasha…'}
              </strong>
              <span>
                {lang === 'vi'
                  ? 'Đang tính cung Rashi, 27 tinh tú Nakshatra, phân cung D9/D10 và chu kỳ Đại vận.'
                  : 'Calculating planetary rashis, 27 nakshatras, divisional charts, and dasha timeline.'}
              </span>
            </>
          ) : (
            <>
              <strong>
                {lang === 'vi'
                  ? 'Chưa tính được lá số Vệ Đà Jyotish'
                  : 'Sidereal Jyotish chart not yet computed'}
              </strong>
              <span>
                {lang === 'vi'
                  ? 'Điều chỉnh tọa độ sinh hoặc chọn Tính Lại Lá Số để lập lá số Jyotish.'
                  : 'Adjust coordinates or select Recalculate Chart to calculate Jyotish D1 / D9 / D10 & Dasha.'}
              </span>
            </>
          )}
        </div>
      )}
    </section>
  );
}
