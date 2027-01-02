import { useState } from 'react';
import {
  BODY_GLYPHS,
  getWestAspectLabel,
  getWestBodyLabel,
  getWestSignLabel,
} from './NatalWheelSvg';
import { buildTransitAspectInterpretation, formatDms } from './westHelpers';
import type { WestLang, WestNatalResponse, WestTransitsResponse } from './westTypes';

export interface WestTransitsViewProps {
  transitsData: WestTransitsResponse | null;
  natalData: WestNatalResponse | null;
  loading: boolean;
  lang: WestLang;
}

export function WestTransitsView({
  transitsData,
  natalData,
  loading,
  lang,
}: WestTransitsViewProps) {
  const [showAllTransitAspects, setShowAllTransitAspects] = useState<boolean>(false);
  const [selectedTransitKey, setSelectedTransitKey] = useState<string | null>(null);

  if (!transitsData) {
    return (
      <div
        className="west-empty-state"
        data-testid="west-transits-state"
        aria-live="polite"
        aria-busy={loading}
      >
        {loading ? (
          <>
            <strong>
              {lang === 'vi' ? 'Đang tính Lớp Quá Cảnh…' : 'Computing Transit Overlay…'}
            </strong>
            <span>
              {lang === 'vi'
                ? 'Đang xác định tọa độ hành tinh quá cảnh và góc chiếu với bản đồ gốc.'
                : 'Calculating transit positions and natal-to-transit aspect chords.'}
            </span>
          </>
        ) : (
          <>
            <strong>
              {lang === 'vi' ? 'Chưa có dữ liệu Quá Cảnh' : 'Transit overlay not yet computed'}
            </strong>
            <span>
              {lang === 'vi'
                ? 'Điều chỉnh thời điểm quá cảnh hoặc chọn Tính Lại Lá Số để tải dữ liệu.'
                : 'Adjust the transit epoch or select Recalculate Chart to load transits.'}
            </span>
          </>
        )}
      </div>
    );
  }

  const tightest = [...transitsData.natalToTransitAspects]
    .sort((a, b) => a.orbDeg - b.orbDeg)
    .slice(0, 3);

  const displayedTransitAspects = showAllTransitAspects
    ? transitsData.natalToTransitAspects
    : transitsData.natalToTransitAspects.slice(0, 24);

  const selectedTransitAspect = selectedTransitKey
    ? displayedTransitAspects.find(
        (asp, idx) => `${asp.bodyA}-${asp.aspect}-${asp.bodyB}-${idx}` === selectedTransitKey,
      ) ?? null
    : null;

  return (
    <div data-testid="west-transits-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <section
        className="west-summary-card"
        style={{ marginBottom: 0 }}
        data-testid="west-transits-summary-card"
        aria-label={lang === 'vi' ? 'Tóm tắt quá cảnh nổi bật' : 'Tightest transits summary'}
      >
        <p className="west-kicker" style={{ marginBottom: '0.1rem' }}>
          {lang === 'vi' ? '3 Góc Chiếu Quá Cảnh Sát Nhất' : 'Top 3 Tightest Transits'}
        </p>
        {tightest.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--west-ink-secondary)' }}>
            {lang === 'vi'
              ? 'Không có góc chiếu quá cảnh chặt nào tại thời điểm này.'
              : 'No tight natal-to-transit aspects detected for this epoch.'}
          </p>
        ) : (
          <div className="west-summary-grid">
            {tightest.map((asp, idx) => (
              <div key={`tr-sum-${asp.bodyA}-${asp.bodyB}-${idx}`} className="west-summary-item">
                <h3>
                  #{idx + 1} · {getWestAspectLabel(asp.aspect, lang)} ({asp.orbDeg.toFixed(2)}°)
                </h3>
                <p>
                  {lang === 'vi' ? (
                    <>
                      Quá cảnh <strong>{getWestBodyLabel(asp.bodyA, 'vi')}</strong> {getWestAspectLabel(asp.aspect, 'vi')}{' '}
                      <strong>{getWestBodyLabel(asp.bodyB, 'vi')}</strong> gốc ({asp.applying ? 'Đang tiến tới' : 'Đang tách rời'}).
                    </>
                  ) : (
                    <>
                      Transit <strong>{getWestBodyLabel(asp.bodyA, 'en')}</strong> {asp.aspect} natal{' '}
                      <strong>{getWestBodyLabel(asp.bodyB, 'en')}</strong> ({asp.applying ? 'Applying' : 'Separating'}).
                    </>
                  )}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="west-aspect-bar">
        <div>
          <p className="west-kicker">
            {lang === 'vi'
              ? `Thời điểm quá cảnh · ${transitsData.transitUtcIso}`
              : `Transit Snapshot · ${transitsData.transitUtcIso}`}
          </p>
          <h2 className="west-section-title" style={{ marginBottom: 0 }}>
            {lang === 'vi'
              ? `Góc Chiếu Gốc–Quá Cảnh (${transitsData.natalToTransitAspects.length})`
              : `Natal-to-Transit Aspects (${transitsData.natalToTransitAspects.length})`}
          </h2>
        </div>
        {transitsData.natalToTransitAspects.length > 24 && (
          <button
            type="button"
            className="west-btn"
            data-testid="west-transits-toggle-all-aspects"
            onClick={() => setShowAllTransitAspects((prev) => !prev)}
          >
            {showAllTransitAspects
              ? lang === 'vi'
                ? 'Thu gọn 24 góc sát nhất'
                : 'Show Top 24'
              : lang === 'vi'
                ? `Xem tất cả (${transitsData.natalToTransitAspects.length})`
                : `Show All (${transitsData.natalToTransitAspects.length})`}
          </button>
        )}
      </div>

      {selectedTransitAspect && (
        <div
          data-testid="west-transit-interpretation"
          role="region"
          aria-label={
            lang === 'vi'
              ? 'Giải nghĩa góc chiếu quá cảnh đã chọn'
              : 'Selected transit aspect interpretation'
          }
          style={{
            borderRadius: '10px',
            border: '1px solid var(--west-gold-ink)',
            background: 'var(--west-bg-recessed)',
            padding: '0.75rem 0.9rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.4rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            <strong style={{ fontSize: '0.88rem', color: 'var(--west-ink)' }}>
              {BODY_GLYPHS[selectedTransitAspect.bodyA]}{' '}
              {getWestBodyLabel(selectedTransitAspect.bodyA, lang)}{' '}
              {getWestAspectLabel(selectedTransitAspect.aspect, lang)}{' '}
              {BODY_GLYPHS[selectedTransitAspect.bodyB]}{' '}
              {getWestBodyLabel(selectedTransitAspect.bodyB, lang)}{' '}
              <span className="west-mono" style={{ color: 'var(--west-gold-ink)' }}>
                ({selectedTransitAspect.orbDeg.toFixed(2)}°)
              </span>
            </strong>
            <button
              type="button"
              className="west-btn"
              style={{ minHeight: '32px', fontSize: '0.75rem', padding: '0.2rem 0.55rem' }}
              onClick={() => setSelectedTransitKey(null)}
            >
              {lang === 'vi' ? 'Đóng' : 'Close'}
            </button>
          </div>
          <p
            style={{
              margin: 0,
              fontSize: '0.84rem',
              lineHeight: 1.6,
              color: 'var(--west-ink-secondary)',
            }}
          >
            {buildTransitAspectInterpretation(
              selectedTransitAspect,
              transitsData,
              natalData,
              lang,
            )}
          </p>
        </div>
      )}

      <div className="west-table-wrap has-mobile-cards">
        <table className="west-table">
          <thead>
            <tr>
              <th>{lang === 'vi' ? 'Hành tinh quá cảnh' : 'Transit Body'}</th>
              <th>{lang === 'vi' ? 'Góc chiếu' : 'Aspect'}</th>
              <th>{lang === 'vi' ? 'Hành tinh gốc' : 'Natal Body'}</th>
              <th>{lang === 'vi' ? 'Sai số' : 'Orb'}</th>
              <th>{lang === 'vi' ? 'Chuyển động' : 'Motion'}</th>
            </tr>
          </thead>
          <tbody>
            {transitsData.natalToTransitAspects.length === 0 ? (
              <tr data-testid="west-transits-aspects-empty">
                <td colSpan={5} className="west-empty-cell">
                  {lang === 'vi'
                    ? 'Không phát hiện góc chiếu quá cảnh nào cho thời điểm này.'
                    : 'No natal-to-transit aspects detected for this epoch.'}
                </td>
              </tr>
            ) : (
              displayedTransitAspects.map((asp, idx) => {
                const rowKey = `${asp.bodyA}-${asp.aspect}-${asp.bodyB}-${idx}`;
                const isSelected = selectedTransitKey === rowKey;
                return (
                  <tr
                    key={`tr-${rowKey}`}
                    className={`west-planet-row${isSelected ? ' is-selected' : ''}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      setSelectedTransitKey((prev) => (prev === rowKey ? null : rowKey))
                    }
                  >
                    <td>
                      <button
                        type="button"
                        data-testid={`west-transit-aspect-btn-${idx}`}
                        aria-expanded={isSelected}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTransitKey((prev) =>
                            prev === rowKey ? null : rowKey,
                          );
                        }}
                        style={{
                          background: 'transparent',
                          border: 0,
                          padding: 0,
                          color: 'inherit',
                          font: 'inherit',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)}
                      </button>
                    </td>
                    <td>
                      <span className="west-badge west-badge-azure">
                        {getWestAspectLabel(asp.aspect, lang)}
                      </span>
                    </td>
                    <td>
                      {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                    </td>
                    <td className="west-mono">{asp.orbDeg.toFixed(2)}°</td>
                    <td>
                      <span className="west-badge">
                        {asp.applying
                          ? lang === 'vi'
                            ? 'Đang tiến tới'
                            : 'Applying'
                          : lang === 'vi'
                            ? 'Đang tách rời'
                            : 'Separating'}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="west-mobile-card-list" data-testid="west-transits-mobile-cards">
        {transitsData.natalToTransitAspects.length === 0 ? (
          <div className="west-empty-state">
            <span>
              {lang === 'vi'
                ? 'Không phát hiện góc chiếu quá cảnh nào cho thời điểm này.'
                : 'No natal-to-transit aspects detected for this epoch.'}
            </span>
          </div>
        ) : (
          displayedTransitAspects.map((asp, idx) => {
            const rowKey = `${asp.bodyA}-${asp.aspect}-${asp.bodyB}-${idx}`;
            const isSelected = selectedTransitKey === rowKey;
            return (
              <button
                key={`mob-tr-${rowKey}`}
                type="button"
                data-testid={`west-transit-mobile-btn-${idx}`}
                aria-expanded={isSelected}
                onClick={() =>
                  setSelectedTransitKey((prev) => (prev === rowKey ? null : rowKey))
                }
                className={`west-mobile-card west-mobile-card-btn${isSelected ? ' is-selected' : ''}`}
              >
                <div className="west-mobile-card-head">
                  <strong>
                    {BODY_GLYPHS[asp.bodyA]} {getWestBodyLabel(asp.bodyA, lang)} →{' '}
                    {BODY_GLYPHS[asp.bodyB]} {getWestBodyLabel(asp.bodyB, lang)}
                  </strong>
                  <span className="west-badge west-badge-azure">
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
                  <div className="west-mobile-card-kv">
                    <span className="west-mobile-card-k">
                      {lang === 'vi' ? 'Chuyển động' : 'Motion'}
                    </span>
                    <span className="west-mobile-card-v">
                      {asp.applying
                        ? lang === 'vi'
                          ? 'Đang tiến tới'
                          : 'Applying'
                        : lang === 'vi'
                          ? 'Đang tách rời'
                          : 'Separating'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      <div>
        <p className="west-kicker">
          {lang === 'vi'
            ? 'Vị Trí Quá Cảnh Trong Các Nhà Gốc'
            : 'Transit Positions in Natal Houses'}
        </p>
        <div className="west-table-wrap">
          <table className="west-table">
            <thead>
              <tr>
                <th>{lang === 'vi' ? 'Hành tinh quá cảnh' : 'Transit Body'}</th>
                <th>{lang === 'vi' ? 'Vị trí' : 'Position'}</th>
                <th>{lang === 'vi' ? 'Nhà gốc' : 'Natal House'}</th>
                <th>{lang === 'vi' ? 'Trạng thái' : 'Status'}</th>
              </tr>
            </thead>
            <tbody>
              {transitsData.transitBodies.map((tb) => (
                <tr key={tb.id}>
                  <td>
                    {BODY_GLYPHS[tb.id]} {getWestBodyLabel(tb.id, lang)}
                  </td>
                  <td className="west-mono">
                    {formatDms(tb.degreeInSign)} {getWestSignLabel(tb.sign, lang)}
                  </td>
                  <td className="west-mono">
                    {lang === 'vi' ? `Nhà ${tb.house}` : `H${tb.house}`}
                  </td>
                  <td>
                    {tb.isRetrograde ? (
                      <span className="west-badge west-badge-rose">
                        {lang === 'vi' ? 'Nghịch' : 'Rx'}
                      </span>
                    ) : (
                      <span className="west-badge">
                        {lang === 'vi' ? 'Thuận hành' : 'Direct'}
                      </span>
                    )}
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
