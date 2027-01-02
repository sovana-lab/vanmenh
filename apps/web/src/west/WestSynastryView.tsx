import { useState } from 'react';
import {
  BODY_GLYPHS,
  getWestAspectLabel,
  getWestBodyLabel,
  getWestSignLabel,
} from './NatalWheelSvg';
import { formatDms } from './westHelpers';
import type { WestLang, WestSynastryResponse } from './westTypes';

export interface WestSynastryViewProps {
  synastryData: WestSynastryResponse | null;
  loading: boolean;
  lang: WestLang;
}

export function WestSynastryView({
  synastryData,
  loading,
  lang,
}: WestSynastryViewProps) {
  const [showAllSynastryAspects, setShowAllSynastryAspects] = useState<boolean>(false);

  if (!synastryData) {
    return (
      <div
        className="west-empty-state"
        data-testid="west-synastry-state"
        aria-live="polite"
        aria-busy={loading}
      >
        {loading ? (
          <>
            <strong>
              {lang === 'vi'
                ? 'Đang tính Hợp Bàn & Trung Điểm…'
                : 'Computing Synastry & Composite…'}
            </strong>
            <span>
              {lang === 'vi'
                ? 'Đang tính toán góc chiếu tương tác vòng đôi và các trung điểm hợp bàn.'
                : 'Calculating bi-wheel inter-chart aspects and composite midpoints.'}
            </span>
          </>
        ) : (
          <>
            <strong>
              {lang === 'vi'
                ? 'Chưa có dữ liệu Hợp Bàn'
                : 'Synastry comparison not yet computed'}
            </strong>
            <span>
              {lang === 'vi'
                ? 'Kiểm tra tọa độ Lá Số B hoặc chọn Tính Lại Lá Số để so sánh.'
                : 'Verify Chart B coordinates or select Recalculate Chart to compare charts.'}
            </span>
          </>
        )}
      </div>
    );
  }

  const displayedSynastryAspects = showAllSynastryAspects
    ? synastryData.interAspects
    : synastryData.interAspects.slice(0, 24);

  return (
    <div data-testid="west-synastry-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="west-aspect-bar">
        <div>
          <p className="west-kicker">
            {lang === 'vi' ? 'So Sánh Vòng Đôi' : 'Bi-Wheel Comparison'}
          </p>
          <h2 className="west-section-title" style={{ marginBottom: 0 }}>
            {lang === 'vi'
              ? `Góc Chiếu Tương Tác (${synastryData.interAspects.length})`
              : `Inter-Chart Aspects (${synastryData.interAspects.length})`}
          </h2>
        </div>
        {synastryData.interAspects.length > 24 && (
          <button
            type="button"
            className="west-btn"
            data-testid="west-synastry-toggle-all-aspects"
            onClick={() => setShowAllSynastryAspects((prev) => !prev)}
          >
            {showAllSynastryAspects
              ? lang === 'vi'
                ? 'Thu gọn 24 góc sát nhất'
                : 'Show Top 24'
              : lang === 'vi'
                ? `Xem tất cả (${synastryData.interAspects.length})`
                : `Show All (${synastryData.interAspects.length})`}
          </button>
        )}
      </div>

      <div className="west-table-wrap has-mobile-cards">
        <table className="west-table">
          <thead>
            <tr>
              <th>{lang === 'vi' ? 'Lá Số A' : 'Chart A'}</th>
              <th>{lang === 'vi' ? 'Góc chiếu' : 'Aspect'}</th>
              <th>{lang === 'vi' ? 'Lá Số B' : 'Chart B'}</th>
              <th>{lang === 'vi' ? 'Sai số' : 'Orb'}</th>
            </tr>
          </thead>
          <tbody>
            {synastryData.interAspects.length === 0 ? (
              <tr data-testid="west-synastry-aspects-empty">
                <td colSpan={4} className="west-empty-cell">
                  {lang === 'vi'
                    ? 'Không phát hiện góc chiếu tương tác nào giữa Lá Số A và B.'
                    : 'No inter-chart aspects detected between Chart A and Chart B.'}
                </td>
              </tr>
            ) : (
              displayedSynastryAspects.map((asp, idx) => (
                <tr key={`syn-${asp.bodyA}-${asp.bodyB}-${idx}`}>
                  <td>
                    {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)}
                  </td>
                  <td>
                    <span className="west-badge west-badge-gold">
                      {getWestAspectLabel(asp.aspect, lang)}
                    </span>
                  </td>
                  <td>
                    {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                  </td>
                  <td className="west-mono">{asp.orbDeg.toFixed(2)}°</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="west-mobile-card-list" data-testid="west-synastry-mobile-cards">
        {synastryData.interAspects.length === 0 ? (
          <div className="west-empty-state">
            <span>
              {lang === 'vi'
                ? 'Không phát hiện góc chiếu tương tác nào giữa Lá Số A và B.'
                : 'No inter-chart aspects detected between Chart A and Chart B.'}
            </span>
          </div>
        ) : (
          displayedSynastryAspects.map((asp, idx) => (
            <div key={`mob-syn-${asp.bodyA}-${asp.bodyB}-${idx}`} className="west-mobile-card">
              <div className="west-mobile-card-head">
                <strong>
                  {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)} ↔{' '}
                  {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                </strong>
                <span className="west-badge west-badge-gold">
                  {getWestAspectLabel(asp.aspect, lang)}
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
              </div>
            </div>
          ))
        )}
      </div>

      <div>
        <p className="west-kicker">
          {lang === 'vi' ? 'Trung Điểm Hợp Bàn' : 'Composite Midpoints'}
        </p>
        <div className="west-table-wrap">
          <table className="west-table">
            <thead>
              <tr>
                <th>{lang === 'vi' ? 'Hành tinh' : 'Body'}</th>
                <th>{lang === 'vi' ? 'Vị trí trung điểm' : 'Composite Position'}</th>
                <th>{lang === 'vi' ? 'Nhà trung điểm' : 'Composite House'}</th>
              </tr>
            </thead>
            <tbody>
              {synastryData.compositeMidpoints.map((mp) => (
                <tr key={mp.id}>
                  <td>
                    {BODY_GLYPHS[mp.id]} {getWestBodyLabel(mp.id, lang)}
                  </td>
                  <td className="west-mono">
                    {formatDms(mp.degreeInSign)} {getWestSignLabel(mp.sign, lang)}
                  </td>
                  <td className="west-mono">
                    {mp.house ? (lang === 'vi' ? `Nhà ${mp.house}` : `H${mp.house}`) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
