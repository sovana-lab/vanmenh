import { useState } from 'react';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import {
  BODY_GLYPHS,
  getWestAspectLabel,
  getWestBodyLabel,
  getWestHouseSystemLabel,
  getWestSignLabel,
} from './NatalWheelSvg';
import {
  buildProfectionInterpretation,
  ELEMENT_EN,
  ELEMENT_VI,
  formatDms,
  formatLotFormula,
  formatSignDegree,
  getDefaultProfectionYear,
  getDignityTagLabel,
  getLotLabel,
  HOUSE_THEMES_EN,
  HOUSE_THEMES_VI,
  SIGN_ORDER,
  signFromAbsLon,
  WEST_TABLE_TABS,
} from './westHelpers';
import type { WestLang, WestNatalResponse, WestTableTab } from './westTypes';

export interface WestNatalViewProps {
  chart: WestNatalResponse;
  lang: WestLang;
  profectionYear?: number;
  selectedBodyId: string | null;
  onSelectBody: (id: string | null) => void;
}

export function WestNatalView({
  chart,
  lang,
  profectionYear,
  selectedBodyId,
  onSelectBody,
}: WestNatalViewProps) {
  const [tableTab, setTableTab] = useState<WestTableTab>('planets');
  const [profectionNoteOpen, setProfectionNoteOpen] = useState<boolean>(false);

  const sun = chart.bodies.find((b) => b.id === 'sun');
  const moon = chart.bodies.find((b) => b.id === 'moon');
  const ascInfo = signFromAbsLon(chart.angles.ascDeg);
  const sunElemIdx = sun ? SIGN_ORDER.indexOf(sun.sign) % 4 : 0;
  const moonElemIdx = moon ? SIGN_ORDER.indexOf(moon.sign) % 4 : 0;
  const ascElemIdx = ascInfo.idx % 4;

  const sortedByDig = [...chart.bodies].sort(
    (a, b) => b.dignities.essentialScore - a.dignities.essentialScore,
  );
  const strongest = sortedByDig[0];
  const positiveCount = chart.bodies.filter((b) => b.dignities.essentialScore > 0).length;
  const negativeCount = chart.bodies.filter((b) => b.dignities.essentialScore < 0).length;
  const netScore = chart.bodies.reduce((acc, b) => acc + b.dignities.essentialScore, 0);

  const prof = chart.hellenistic.annualProfection;
  const lordBody = chart.bodies.find((b) => b.id === prof.lordOfTheYear);
  const houseIdx = Math.max(0, Math.min(11, prof.profectedHouse - 1));
  const houseTheme = lang === 'vi' ? HOUSE_THEMES_VI[houseIdx]! : HOUSE_THEMES_EN[houseIdx]!;

  return (
    <>
      <section
        className="west-summary-card"
        data-testid="west-natal-summary-card"
        aria-label={lang === 'vi' ? 'Tóm tắt luận giải bản đồ gốc' : 'Natal interpretive summary'}
      >
        <div>
          <p className="west-kicker" style={{ marginBottom: '0.1rem' }}>
            {lang === 'vi' ? 'Tổng Hợp Bản Đồ Gốc' : 'Natal Synthesis'}
          </p>
        </div>
        <div className="west-summary-grid">
          <div className="west-summary-item">
            <h3>{lang === 'vi' ? 'Tam Trụ Mặt Trời · Mặt Trăng · Cung Mọc' : 'Sun · Moon · Ascendant'}</h3>
            <p>
              {lang === 'vi' ? (
                <>
                  Mặt Trời tại <strong>{sun ? `${getWestSignLabel(sun.sign, 'vi')} (Nhà ${sun.house})` : '—'}</strong> (nguyên tố {ELEMENT_VI[sunElemIdx]}), Mặt Trăng tại{' '}
                  <strong>{moon ? `${getWestSignLabel(moon.sign, 'vi')} (Nhà ${moon.house})` : '—'}</strong> ({ELEMENT_VI[moonElemIdx]}), và Cung Mọc{' '}
                  <strong>{getWestSignLabel(ascInfo.sign, 'vi')}</strong> ({ELEMENT_VI[ascElemIdx]}).
                </>
              ) : (
                <>
                  Sun in <strong>{sun ? `${getWestSignLabel(sun.sign, 'en')} (H${sun.house})` : '—'}</strong> ({ELEMENT_EN[sunElemIdx]}), Moon in{' '}
                  <strong>{moon ? `${getWestSignLabel(moon.sign, 'en')} (H${moon.house})` : '—'}</strong> ({ELEMENT_EN[moonElemIdx]}), with{' '}
                  <strong>{getWestSignLabel(ascInfo.sign, 'en')}</strong> Ascendant ({ELEMENT_EN[ascElemIdx]}).
                </>
              )}
            </p>
          </div>
          <div className="west-summary-item">
            <h3>{lang === 'vi' ? 'Cân Bằng Phẩm Chất Hành Tinh' : 'Dignity Balance'}</h3>
            <p>
              {lang === 'vi' ? (
                <>
                  Tổng điểm thiết yếu: <strong className="west-mono">{netScore >= 0 ? `+${netScore}` : netScore}</strong> ({positiveCount} đắc lực, {negativeCount} suy/hãm).
                  {strongest ? ` Nổi bật: ${getWestBodyLabel(strongest.id, 'vi')} (${strongest.dignities.essentialScore >= 0 ? '+' : ''}${strongest.dignities.essentialScore} tại ${getWestSignLabel(strongest.sign, 'vi')}).` : ''}
                </>
              ) : (
                <>
                  Net essential score: <strong className="west-mono">{netScore >= 0 ? `+${netScore}` : netScore}</strong> ({positiveCount} dignified, {negativeCount} debilitated).
                  {strongest ? ` Strongest: ${getWestBodyLabel(strongest.id, 'en')} (${strongest.dignities.essentialScore >= 0 ? '+' : ''}${strongest.dignities.essentialScore} in ${getWestSignLabel(strongest.sign, 'en')}).` : ''}
                </>
              )}
            </p>
          </div>
          <div className="west-summary-item">
            <h3>
              {lang === 'vi'
                ? `Tiểu Hạn Tuổi ${prof.age} · Chủ Tinh Năm`
                : `Age ${prof.age} Profection · Lord of the Year`}
            </h3>
            <p>
              {lang === 'vi' ? (
                <>
                  Năm kích hoạt <strong>Nhà {prof.profectedHouse}</strong> ({getWestSignLabel(prof.profectedSign, 'vi')}) — trọng tâm {houseTheme}. Chủ tinh năm{' '}
                  <strong>{getWestBodyLabel(prof.lordOfTheYear, 'vi')}</strong>
                  {lordBody ? ` đặt tại Nhà ${lordBody.house} (${getWestSignLabel(lordBody.sign, 'vi')}).` : '.'}
                </>
              ) : (
                <>
                  Activating <strong>House {prof.profectedHouse}</strong> ({getWestSignLabel(prof.profectedSign, 'en')}) — focus on {houseTheme}. Lord of the Year{' '}
                  <strong>{getWestBodyLabel(prof.lordOfTheYear, 'en')}</strong>
                  {lordBody ? ` is placed in House ${lordBody.house} (${getWestSignLabel(lordBody.sign, 'en')}).` : '.'}
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      <div
        className="west-tabs"
        role="tablist"
        aria-label={lang === 'vi' ? 'Bảng phân tích bản đồ gốc' : 'Natal analysis panels'}
        style={{ marginBottom: '0.9rem' }}
      >
        {WEST_TABLE_TABS.map((t, idx) => {
          const tabLabel = lang === 'vi' ? t.vi : t.en;
          return (
            <button
              key={t.id}
              id={`west-natal-tab-${t.id}`}
              type="button"
              role="tab"
              data-testid={`west-tab-${t.id}`}
              aria-selected={tableTab === t.id}
              aria-controls="west-natal-tabpanel"
              tabIndex={tableTab === t.id ? 0 : -1}
              className={`west-tab ${tableTab === t.id ? 'active' : ''}`}
              onClick={() => setTableTab(t.id)}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, idx, WEST_TABLE_TABS.length, (nextIdx) =>
                  setTableTab(WEST_TABLE_TABS[nextIdx]!.id),
                )
              }
            >
              {t.id === 'aspects' ? `${tabLabel} (${chart.aspects.length})` : tabLabel}
            </button>
          );
        })}
      </div>

      <div
        id="west-natal-tabpanel"
        role="tabpanel"
        aria-labelledby={`west-natal-tab-${tableTab}`}
      >
        {tableTab === 'planets' && (
          <>
            <div className="west-table-wrap has-mobile-cards" data-testid="west-planets-table">
              <table className="west-table">
                <thead>
                  <tr>
                    <th>{lang === 'vi' ? 'Hành tinh' : 'Body'}</th>
                    <th>{lang === 'vi' ? 'Vị trí' : 'Position'}</th>
                    <th>{lang === 'vi' ? 'Nhà' : 'House'}</th>
                    <th>{lang === 'vi' ? 'Tốc độ' : 'Speed'}</th>
                    <th>{lang === 'vi' ? 'Xích vĩ' : 'Decl.'}</th>
                    <th>{lang === 'vi' ? 'Trạng thái' : 'Flags'}</th>
                  </tr>
                </thead>
                <tbody>
                  {chart.bodies.map((b) => {
                    const isSelected = selectedBodyId === b.id;
                    const toggleBody = () => onSelectBody(isSelected ? null : b.id);
                    const bodyName = getWestBodyLabel(b.id, lang);
                    const signName = getWestSignLabel(b.sign, lang);
                    return (
                      <tr
                        key={b.id}
                        tabIndex={0}
                        className={`west-planet-row ${isSelected ? 'is-selected' : ''}`}
                        data-selected={isSelected ? 'true' : 'false'}
                        aria-label={
                          lang === 'vi'
                            ? `Chọn ${bodyName} tại ${signName}, Nhà ${b.house}`
                            : `Select ${bodyName} in ${signName}, House ${b.house}`
                        }
                        onClick={toggleBody}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleBody();
                          }
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>
                          <strong>
                            {BODY_GLYPHS[b.id]} {bodyName}
                          </strong>
                        </td>
                        <td className="west-mono">
                          {formatDms(b.degreeInSign)} {signName}
                        </td>
                        <td className="west-mono">
                          {lang === 'vi' ? `Nhà ${b.house}` : `H${b.house}`}
                        </td>
                        <td className="west-mono">{b.speedLonDegPerDay.toFixed(3)}°</td>
                        <td className="west-mono">{b.declinationDeg.toFixed(2)}°</td>
                        <td>
                          <div className="west-badge-row">
                            {b.isRetrograde && (
                              <span className="west-badge west-badge-rose">
                                {lang === 'vi' ? 'Nghịch' : 'Rx'}
                              </span>
                            )}
                            {b.isStationary && (
                              <span className="west-badge west-badge-gold">
                                {lang === 'vi' ? 'Lưu' : 'Stat'}
                              </span>
                            )}
                            {b.isOutOfBounds && (
                              <span className="west-badge west-badge-azure">
                                {lang === 'vi' ? 'Ngoài biên' : 'OOB'}
                              </span>
                            )}
                            {!b.isRetrograde && !b.isStationary && !b.isOutOfBounds && (
                              <span className="west-badge">
                                {lang === 'vi' ? 'Thuận hành' : 'Direct'}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="west-mobile-card-list" data-testid="west-planets-mobile-cards">
              {chart.bodies.map((b) => {
                const isSelected = selectedBodyId === b.id;
                const toggleBody = () => onSelectBody(isSelected ? null : b.id);
                const bodyName = getWestBodyLabel(b.id, lang);
                const signName = getWestSignLabel(b.sign, lang);
                return (
                  <button
                    key={`mob-${b.id}`}
                    type="button"
                    className={`west-mobile-card west-mobile-card-btn ${isSelected ? 'is-selected' : ''}`}
                    data-selected={isSelected ? 'true' : 'false'}
                    aria-label={
                      lang === 'vi'
                        ? `Xem chi tiết ${bodyName} tại ${signName}`
                        : `Inspect ${bodyName} in ${signName}`
                    }
                    onClick={toggleBody}
                  >
                    <div className="west-mobile-card-head">
                      <strong>
                        {BODY_GLYPHS[b.id]} {bodyName}
                      </strong>
                      <span className="west-mono" style={{ fontSize: '0.82rem' }}>
                        {formatDms(b.degreeInSign)} {signName}
                      </span>
                    </div>
                    <div className="west-mobile-card-grid">
                      <div className="west-mobile-card-kv">
                        <span className="west-mobile-card-k">
                          {lang === 'vi' ? 'Nhà' : 'House'}
                        </span>
                        <span className="west-mobile-card-v west-mono">
                          {lang === 'vi' ? `Nhà ${b.house}` : `H${b.house}`}
                        </span>
                      </div>
                      <div className="west-mobile-card-kv">
                        <span className="west-mobile-card-k">
                          {lang === 'vi' ? 'Tốc độ / Xích vĩ' : 'Speed / Decl.'}
                        </span>
                        <span className="west-mobile-card-v west-mono">
                          {b.speedLonDegPerDay.toFixed(3)}° · {b.declinationDeg.toFixed(2)}°
                        </span>
                      </div>
                    </div>
                    <div className="west-badge-row">
                      {b.isRetrograde && (
                        <span className="west-badge west-badge-rose">
                          {lang === 'vi' ? 'Nghịch hành' : 'Rx'}
                        </span>
                      )}
                      {b.isStationary && (
                        <span className="west-badge west-badge-gold">
                          {lang === 'vi' ? 'Lưu trú' : 'Stat'}
                        </span>
                      )}
                      {b.isOutOfBounds && (
                        <span className="west-badge west-badge-azure">
                          {lang === 'vi' ? 'Ngoài giới hạn' : 'OOB'}
                        </span>
                      )}
                      {!b.isRetrograde && !b.isStationary && !b.isOutOfBounds && (
                        <span className="west-badge">
                          {lang === 'vi' ? 'Thuận hành' : 'Direct'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {tableTab === 'houses' && (
          <div className="west-table-wrap" data-testid="west-houses-table">
            <p style={{ marginTop: 0, fontSize: '0.82rem', color: 'var(--west-ink-secondary)' }}>
              {lang === 'vi' ? 'Yêu cầu:' : 'Requested:'}{' '}
              <strong className="west-mono">
                {lang === 'vi'
                  ? getWestHouseSystemLabel(chart.houses.requestedSystem, 'vi')
                  : chart.houses.requestedSystem}
              </strong>{' '}
              · {lang === 'vi' ? 'Hiệu lực:' : 'Effective:'}{' '}
              <strong className="west-mono">
                {lang === 'vi'
                  ? getWestHouseSystemLabel(chart.houses.effectiveSystem, 'vi')
                  : chart.houses.effectiveSystem}
              </strong>
              {chart.houses.houseFallbackApplied
                ? lang === 'vi'
                  ? ' (Chuyển đổi vùng cực)'
                  : ' (Polar Fallback)'
                : ''}
            </p>
            <table className="west-table">
              <thead>
                <tr>
                  <th>{lang === 'vi' ? 'Nhà' : 'House'}</th>
                  <th>{lang === 'vi' ? 'Đỉnh cung' : 'Cusp Sign'}</th>
                  <th>{lang === 'vi' ? 'Độ tuyệt đối' : 'Absolute °'}</th>
                  <th>{lang === 'vi' ? 'Hành tinh tọa thủ' : 'Occupants'}</th>
                </tr>
              </thead>
              <tbody>
                {chart.houses.cuspsDeg.map((cusp, idx) => {
                  const hNum = idx + 1;
                  const occupants = chart.bodies.filter((b) => b.house === hNum);
                  return (
                    <tr key={hNum}>
                      <td className="west-mono">
                        <strong>{lang === 'vi' ? `Nhà ${hNum}` : `House ${hNum}`}</strong>
                        {hNum === 1 ? ' (ASC)' : hNum === 4 ? ' (IC)' : hNum === 7 ? ' (DSC)' : hNum === 10 ? ' (MC)' : ''}
                      </td>
                      <td className="west-mono">{formatSignDegree(cusp, lang)}</td>
                      <td className="west-mono">{cusp.toFixed(2)}°</td>
                      <td>
                        <div className="west-badge-row">
                          {occupants.length > 0 ? (
                            occupants.map((occ) => (
                              <span key={occ.id} className="west-badge west-badge-gold">
                                {BODY_GLYPHS[occ.id]} {getWestBodyLabel(occ.id, lang)}
                              </span>
                            ))
                          ) : (
                            <span style={{ color: 'var(--west-ink-muted)' }}>—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tableTab === 'aspects' && (
          <>
            <div className="west-table-wrap has-mobile-cards" data-testid="west-aspects-table">
              <table className="west-table">
                <thead>
                  <tr>
                    <th>{lang === 'vi' ? 'Cặp hành tinh' : 'Pair'}</th>
                    <th>{lang === 'vi' ? 'Góc chiếu' : 'Aspect'}</th>
                    <th>{lang === 'vi' ? 'Sai số' : 'Orb'}</th>
                    <th>{lang === 'vi' ? 'Chuyển động' : 'Motion'}</th>
                    <th>{lang === 'vi' ? 'Quan hệ cung' : 'Sign'}</th>
                  </tr>
                </thead>
                <tbody>
                  {chart.aspects.length === 0 ? (
                    <tr data-testid="west-aspects-empty">
                      <td colSpan={5} className="west-empty-cell">
                        {lang === 'vi'
                          ? 'Không phát hiện góc chiếu chính nào trong biên độ cho phép.'
                          : 'No major natal aspects detected within configured orbs.'}
                      </td>
                    </tr>
                  ) : (
                    chart.aspects.map((asp, idx) => (
                      <tr key={`${asp.bodyA}-${asp.bodyB}-${idx}`}>
                        <td>
                          {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)} —{' '}
                          {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                        </td>
                        <td>
                          <span
                            className={`west-badge ${
                              asp.aspect === 'trine' || asp.aspect === 'sextile'
                                ? 'west-badge-emerald'
                                : asp.aspect === 'square' || asp.aspect === 'opposition'
                                  ? 'west-badge-rose'
                                  : 'west-badge-gold'
                            }`}
                          >
                            {getWestAspectLabel(asp.aspect, lang)} ({asp.exactAngleDeg}°)
                          </span>
                        </td>
                        <td className="west-mono">{asp.orbDeg.toFixed(2)}°</td>
                        <td>
                          <span className={`west-badge ${asp.applying ? 'west-badge-azure' : ''}`}>
                            {asp.applying
                              ? lang === 'vi'
                                ? 'Đang tiến tới'
                                : 'Applying'
                              : lang === 'vi'
                                ? 'Đang tách rời'
                                : 'Separating'}
                          </span>
                        </td>
                        <td>
                          {asp.outOfSign ? (
                            <span className="west-badge west-badge-rose">
                              {lang === 'vi' ? 'Khác cung' : 'Out of Sign'}
                            </span>
                          ) : (
                            <span className="west-badge">
                              {lang === 'vi' ? 'Cùng cung' : 'In Sign'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="west-mobile-card-list" data-testid="west-aspects-mobile-cards">
              {chart.aspects.length === 0 ? (
                <div className="west-empty-state">
                  <span>
                    {lang === 'vi'
                      ? 'Không phát hiện góc chiếu chính nào trong biên độ cho phép.'
                      : 'No major natal aspects detected within configured orbs.'}
                  </span>
                </div>
              ) : (
                chart.aspects.map((asp, idx) => (
                  <div key={`mob-asp-${asp.bodyA}-${asp.bodyB}-${idx}`} className="west-mobile-card">
                    <div className="west-mobile-card-head">
                      <strong>
                        {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)} —{' '}
                        {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                      </strong>
                      <span
                        className={`west-badge ${
                          asp.aspect === 'trine' || asp.aspect === 'sextile'
                            ? 'west-badge-emerald'
                            : asp.aspect === 'square' || asp.aspect === 'opposition'
                              ? 'west-badge-rose'
                              : 'west-badge-gold'
                        }`}
                      >
                        {getWestAspectLabel(asp.aspect, lang)} ({asp.exactAngleDeg}°)
                      </span>
                    </div>
                    <div className="west-mobile-card-grid">
                      <div className="west-mobile-card-kv">
                        <span className="west-mobile-card-k">
                          {lang === 'vi' ? 'Sai số' : 'Orb'}
                        </span>
                        <span className="west-mobile-card-v west-mono">
                          {asp.orbDeg.toFixed(2)}°
                        </span>
                      </div>
                      <div className="west-mobile-card-kv">
                        <span className="west-mobile-card-k">
                          {lang === 'vi' ? 'Trạng thái' : 'Motion / Sign'}
                        </span>
                        <span className="west-mobile-card-v">
                          {asp.applying
                            ? lang === 'vi'
                              ? 'Đang tiến tới'
                              : 'Applying'
                            : lang === 'vi'
                              ? 'Đang tách rời'
                              : 'Separating'}{' '}
                          ·{' '}
                          {asp.outOfSign
                            ? lang === 'vi'
                              ? 'Khác cung'
                              : 'Out of Sign'
                            : lang === 'vi'
                              ? 'Cùng cung'
                              : 'In Sign'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {tableTab === 'dignities' && (
          <div className="west-table-wrap" data-testid="west-dignities-table">
            <table className="west-table">
              <thead>
                <tr>
                  <th>{lang === 'vi' ? 'Hành tinh' : 'Body'}</th>
                  <th>{lang === 'vi' ? 'Vị trí' : 'Placement'}</th>
                  <th>{lang === 'vi' ? 'Điểm' : 'Score'}</th>
                  <th>{lang === 'vi' ? 'Thẻ phẩm chất thiết yếu' : 'Essential Tags'}</th>
                </tr>
              </thead>
              <tbody>
                {chart.bodies.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>
                        {BODY_GLYPHS[b.id]} {getWestBodyLabel(b.id, lang)}
                      </strong>
                    </td>
                    <td className="west-mono">
                      {formatDms(b.degreeInSign)} {getWestSignLabel(b.sign, lang)}
                    </td>
                    <td className="west-mono">
                      <span
                        className={`west-badge ${
                          b.dignities.essentialScore > 0
                            ? 'west-badge-emerald'
                            : b.dignities.essentialScore < 0
                              ? 'west-badge-rose'
                              : ''
                        }`}
                      >
                        {b.dignities.essentialScore > 0 ? '+' : ''}
                        {b.dignities.essentialScore}
                      </span>
                    </td>
                    <td>
                      <div className="west-badge-row">
                        {b.dignities.tags.map((tag) => (
                          <span key={tag} className="west-badge west-badge-gold">
                            {getDignityTagLabel(tag, lang)}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tableTab === 'hellenistic' && (
          <div data-testid="west-hellenistic-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="west-profection-box">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  marginBottom: '0.4rem',
                }}
              >
                <p className="west-kicker" style={{ margin: 0 }}>
                  {lang === 'vi'
                    ? `Tiểu Hạn Năm (${profectionYear ?? getDefaultProfectionYear()})`
                    : `Annual Profection (${profectionYear ?? getDefaultProfectionYear()})`}
                </p>
                <button
                  type="button"
                  className="west-btn"
                  data-testid="west-profection-toggle"
                  aria-expanded={profectionNoteOpen}
                  style={{ minHeight: '36px', fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}
                  onClick={() => setProfectionNoteOpen((v) => !v)}
                >
                  {profectionNoteOpen
                    ? lang === 'vi'
                      ? 'Ẩn giải nghĩa Tiểu Hạn'
                      : 'Hide Interpretation'
                    : lang === 'vi'
                      ? 'Xem giải nghĩa Tiểu Hạn'
                      : 'Interpret Profection'}
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'baseline' }}>
                <div>
                  <div className="west-telemetry-label">
                    {lang === 'vi' ? 'Tuổi tròn' : 'Age'}
                  </div>
                  <div className="west-telemetry-value">
                    {chart.hellenistic.annualProfection.age}{' '}
                    {lang === 'vi' ? 'tuổi' : 'yrs'}
                  </div>
                </div>
                <div>
                  <div className="west-telemetry-label">
                    {lang === 'vi' ? 'Nhà Tiểu Hạn' : 'Profected House'}
                  </div>
                  <div className="west-telemetry-value">
                    {lang === 'vi'
                      ? `Nhà ${chart.hellenistic.annualProfection.profectedHouse}`
                      : `House ${chart.hellenistic.annualProfection.profectedHouse}`}
                  </div>
                </div>
                <div>
                  <div className="west-telemetry-label">
                    {lang === 'vi' ? 'Cung Hoàng Đạo' : 'Profected Sign'}
                  </div>
                  <div className="west-telemetry-value">
                    {getWestSignLabel(chart.hellenistic.annualProfection.profectedSign, lang)}
                  </div>
                </div>
                <div>
                  <div className="west-telemetry-label">
                    {lang === 'vi' ? 'Chủ Tinh Năm' : 'Lord of the Year'}
                  </div>
                  <div className="west-telemetry-value" style={{ color: 'var(--west-gold-ink)' }}>
                    {BODY_GLYPHS[chart.hellenistic.annualProfection.lordOfTheYear]}{' '}
                    {getWestBodyLabel(
                      chart.hellenistic.annualProfection.lordOfTheYear,
                      lang,
                    )}
                  </div>
                </div>
              </div>
              {profectionNoteOpen && (
                <div
                  data-testid="west-profection-interpretation"
                  role="region"
                  aria-label={
                    lang === 'vi'
                      ? 'Giải nghĩa Tiểu Hạn Năm'
                      : 'Annual Profection interpretation'
                  }
                  style={{
                    marginTop: '0.75rem',
                    paddingTop: '0.65rem',
                    borderTop: '1px dashed var(--west-border)',
                    fontSize: '0.84rem',
                    lineHeight: 1.6,
                    color: 'var(--west-ink-secondary)',
                  }}
                >
                  {buildProfectionInterpretation(
                    chart.hellenistic.annualProfection,
                    chart,
                    lang,
                  )}
                </div>
              )}
            </div>

            <div className="west-table-wrap">
              <table className="west-table">
                <thead>
                  <tr>
                    <th>
                      {lang === 'vi'
                        ? 'Điểm Ả Rập / Hy Lạp Cổ'
                        : 'Arabic / Hellenistic Lot'}
                    </th>
                    <th>{lang === 'vi' ? 'Vị trí' : 'Position'}</th>
                    <th>{lang === 'vi' ? 'Nhà' : 'House'}</th>
                    <th>
                      {lang === 'vi'
                        ? `Công thức (${chart.sect === 'day' ? 'Ngày' : 'Đêm'})`
                        : `Sect Formula (${chart.sect})`}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {chart.hellenistic.lots.map((lot) => (
                    <tr key={lot.id}>
                      <td>
                        <strong>{getLotLabel(lot.id, lot.name, lang)}</strong>
                      </td>
                      <td className="west-mono">
                        {formatDms(lot.degreeInSign)} {getWestSignLabel(lot.sign, lang)}
                      </td>
                      <td className="west-mono">
                        {lang === 'vi' ? `Nhà ${lot.house}` : `H${lot.house}`}
                      </td>
                      <td className="west-mono" style={{ color: 'var(--west-ink-secondary)' }}>
                        {formatLotFormula(lot.formula, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
