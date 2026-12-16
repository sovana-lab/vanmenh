import { buildDayOnlyBaziObservations } from '../../../../shared/baziZbzqEvaluators';
import { buildTanBienBirthContext } from '../../../../shared/tanBienExpandedRules';
import { collectDisplayMinorStars, getStarElement, SHA_STAR_NAMES } from '../lib/starMetadata';
import { describeBirthHour, describeTemporalBirth } from '../lib/textDossier';
import type { BirthProfileState } from '../lib/urlState';
import type { FiveElementVi, WebFullBundle, WebPalaceViewModel } from '../types/viewModels';
import { buildContinuousReadingChapters } from './plain-reading/continuousReadingChapters';

interface PrintFullDossierProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
}

const GRID_POS_BY_BRANCH: readonly [number, number][] = [
  [3, 4], // 0 Tý
  [2, 4], // 1 Sửu
  [1, 4], // 2 Dần
  [1, 3], // 3 Mão
  [1, 2], // 4 Thìn
  [1, 1], // 5 Tỵ
  [2, 1], // 6 Ngọ
  [3, 1], // 7 Mùi
  [4, 1], // 8 Thân
  [4, 2], // 9 Dậu
  [4, 3], // 10 Tuất
  [4, 4], // 11 Hợi
] as const;

const ORDERED_GRID_BRANCHES = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11] as const;
const TUAN_TRIET_VARIANTS: ReadonlySet<string> = new Set([
  'tuần',
  'tuần trung',
  'tuần không',
  'triệt',
  'triệt lộ',
  'triệt không',
  'tuần · triệt',
  'tuần triệt',
]);

function isTuanTrietVariant(label: string): boolean {
  return TUAN_TRIET_VARIANTS.has(label.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase());
}

function resolvePrintStarElement(
  starName: string,
  branchIndex: number,
  explicit?: FiveElementVi,
): FiveElementVi {
  if (explicit) return explicit;
  return getStarElement(starName.replace(/^(Lưu\s+|L\.)/i, '').trim(), branchIndex);
}

function branchInnerAnchorCoords(branchIndex: number): [number, number] {
  const [col, row] = GRID_POS_BY_BRANCH[branchIndex] ?? [1, 1];
  const x = col === 1 ? 100 : col === 4 ? 300 : (col - 0.5) * 100;
  const y = row === 1 ? 100 : row === 4 ? 300 : (row - 0.5) * 100;
  return [x, y];
}

function getPrintBridgeAnchor(
  pairFirstBranch: number,
): { hostBranch: number; style: React.CSSProperties } {
  switch (pairFirstBranch) {
    case 0:
      return { hostBranch: 1, style: { right: 0, top: '16pt', transform: 'translate(50%, 0)' } };
    case 2:
      return { hostBranch: 3, style: { left: '50%', bottom: '1pt', transform: 'translate(-50%, 15%)' } };
    case 4:
      return { hostBranch: 5, style: { left: '50%', bottom: '1pt', transform: 'translate(-50%, 15%)' } };
    case 6:
      return { hostBranch: 6, style: { right: 0, bottom: '14pt', transform: 'translate(50%, 0)' } };
    case 8:
      return { hostBranch: 8, style: { left: '50%', bottom: '1pt', transform: 'translate(-50%, 15%)' } };
    default:
      return { hostBranch: 10, style: { left: '50%', bottom: '1pt', transform: 'translate(-50%, 15%)' } };
  }
}

function printSihuaClass(sihua: string): string {
  if (sihua === 'Hóa Lộc') return 'vm-print-sh-loc';
  if (sihua === 'Hóa Quyền') return 'vm-print-sh-quyen';
  if (sihua === 'Hóa Khoa') return 'vm-print-sh-khoa';
  return 'vm-print-sh-ky';
}

function renderPrintPalace(
  palace: WebPalaceViewModel,
  sameTuanTriet: boolean,
  tuanBridgeAnchor: { hostBranch: number; style: React.CSSProperties },
  trietBridgeAnchor: { hostBranch: number; style: React.CSSProperties },
) {
  const [col, row] = GRID_POS_BY_BRANCH[palace.branchIndex] ?? [1, 1];
  const oppositeBranch = (palace.branchIndex + 6) % 12;
  // ponytail: print border seam bridges already render TUẦN/TRIỆT stamps, so strip all variants from minor stars
  const visibleMinorStars = collectDisplayMinorStars(palace, false).filter(
    (s) => !isTuanTrietVariant(s.name),
  );
  const catStars = visibleMinorStars.filter(
    (s) => !SHA_STAR_NAMES.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ',
  );
  const hungStars = visibleMinorStars.filter(
    (s) => SHA_STAR_NAMES.has(s.name) || s.sihuaTransform === 'Hóa Kỵ',
  );

  return (
    <div
      key={palace.branchIndex}
      className={`laso-palace ${palace.isMenh ? 'menh-palace' : ''}`}
      style={{ gridColumn: col, gridRow: row }}
    >
      <div className="vm-print-palace-body">
        <div className="laso-palace-head">
          <span className="laso-canchi">
            {palace.stemVi[0]}.{palace.branchVi}
          </span>
          <span className={`laso-palace-name ${palace.isMenh ? 'is-menh' : ''}`}>
            {palace.palaceName}
            {palace.isThan ? ' · THÂN' : ''}
          </span>
          <span className="laso-daihan">{palace.daiHanStartAge}</span>
        </div>

        <div className="vm-print-stars">
          {palace.majorStars.length > 0 ? (
            palace.majorStars.map((st) => {
              const elem = resolvePrintStarElement(st.name, palace.branchIndex, st.elementVi);
              return (
                <div key={st.name} className="vm-print-major-star">
                  <strong className={`elem-${elem}`}>
                    {st.name}
                    {st.brightness ? <span className="vm-print-bright"> ({st.brightness})</span> : ''}
                  </strong>
                  {st.sihuaTransform ? (
                    <span className={`vm-print-sihua ${printSihuaClass(st.sihuaTransform)}`}>
                      {st.sihuaTransform.replace('Hóa ', '')}
                    </span>
                  ) : null}
                </div>
              );
            })
          ) : (
            <div className="vm-print-vcd">
              <em>Vô Chính Diệu</em>
              {palace.borrowedMajorStars.length > 0 ? (
                <div className="vm-print-borrowed">
                  Mượn:{' '}
                  {palace.borrowedMajorStars.map((st, idx) => {
                    const elem = resolvePrintStarElement(st.name, oppositeBranch, st.elementVi);
                    return (
                      <span key={st.name}>
                        {idx > 0 ? ', ' : ''}
                        <span className={`elem-${elem}`} style={{ fontWeight: 600 }}>
                          {st.name}
                          {st.brightness ? ` (${st.brightness})` : ''}
                        </span>
                      </span>
                    );
                  })}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {(catStars.length > 0 || hungStars.length > 0) && (
          <div className="vm-print-minor-grid">
            <div className="vm-print-minor-col vm-print-minor-cat">
              {catStars.map((s, idx) => {
                const elem = resolvePrintStarElement(s.name, palace.branchIndex, s.elementVi);
                return (
                  <span key={`${s.name}-${idx}`} className={`vm-print-minor-item elem-${elem}`}>
                    {s.name}
                    {s.brightness ? <span className="vm-print-bright"> ({s.brightness})</span> : null}
                    {s.sihuaTransform ? (
                      <span className={`vm-print-sihua ${printSihuaClass(s.sihuaTransform)}`}>
                        {s.sihuaTransform.replace('Hóa ', '')}
                      </span>
                    ) : null}
                  </span>
                );
              })}
            </div>
            <div className="vm-print-minor-col vm-print-minor-hung">
              {hungStars.map((s, idx) => {
                const elem = resolvePrintStarElement(s.name, palace.branchIndex, s.elementVi);
                return (
                  <span key={`${s.name}-${idx}`} className={`vm-print-minor-item elem-${elem}`}>
                    {s.name}
                    {s.brightness ? <span className="vm-print-bright"> ({s.brightness})</span> : null}
                    {s.sihuaTransform ? (
                      <span className={`vm-print-sihua ${printSihuaClass(s.sihuaTransform)}`}>
                        {s.sihuaTransform.replace('Hóa ', '')}
                      </span>
                    ) : null}
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="laso-palace-foot">
        <span className={`elem-${resolvePrintStarElement(palace.thaiTueLabel, palace.branchIndex)}`}>
          {palace.thaiTueLabel}
        </span>
        <span className={`elem-${resolvePrintStarElement(palace.trangSinhLabel, palace.branchIndex)}`}>
          {palace.trangSinhLabel}
        </span>
      </div>

      {sameTuanTriet && tuanBridgeAnchor.hostBranch === palace.branchIndex && (
        <div className="vm-print-bridge" style={tuanBridgeAnchor.style}>
          <span className="vm-print-tt-stamp is-triet">TUẦN · TRIỆT</span>
        </div>
      )}
      {!sameTuanTriet && tuanBridgeAnchor.hostBranch === palace.branchIndex && (
        <div className="vm-print-bridge" style={tuanBridgeAnchor.style}>
          <span className="vm-print-tt-stamp">TUẦN</span>
        </div>
      )}
      {!sameTuanTriet && trietBridgeAnchor.hostBranch === palace.branchIndex && (
        <div className="vm-print-bridge" style={trietBridgeAnchor.style}>
          <span className="vm-print-tt-stamp is-triet">TRIỆT</span>
        </div>
      )}
    </div>
  );
}

/**
 * Hidden on screen (`display: none`), revealed exclusively in `@media print`
 * so Ctrl+P / Save as PDF outputs a complete multi-page A4 archival dossier:
 * Page 1: 12-Palace 4x4 Chart · Page 2: BaZi Four Pillars & 10-Decade Cycles · Page 3+: 6 Handbook Chapters.
 */
export function PrintFullDossier({ profile, bundle }: PrintFullDossierProps) {
  const { activeSheet: sheet, temporal, bazi, expertReport } = bundle;
  const birthHour = describeBirthHour(profile);
  const birth = describeTemporalBirth(temporal, birthHour);
  const chapters = expertReport?.chapters ?? [];
  const synth = bazi.dungThanSynthesis ?? bazi.phuUcDungThan;
  const displayName = profile.fullName.trim() || 'Lá Số Cá Nhân';
  const isInvariantOnly = Boolean(
    sheet.isInvariantMasked ||
      bundle.effectiveShichenBranch === null ||
      expertReport?.mode === 'INVARIANT_ONLY' ||
      sheet.palacesByBranch.length < 12,
  );
  const solarDateOnly =
    temporal.inputEcho.isoWallClock.slice(0, 10) ||
    `${String(profile.year).padStart(4, '0')}-${String(profile.month).padStart(2, '0')}-${String(profile.day).padStart(2, '0')}`;
  const dayOnlyBazi = isInvariantOnly
    ? buildDayOnlyBaziObservations(bazi, sheet.luuNienSummary?.targetYear)
    : null;
  const tanBienBirthContext = buildTanBienBirthContext({
    napAmVi: sheet.napAmVi,
    lunarMonth: temporal.lunarActive?.effectiveLunarMonth ?? temporal.lunarActive?.lunarMonth,
    calendarLunarMonth: temporal.lunarActive?.lunarMonth,
    isLeapMonth: temporal.lunarActive?.isLeapMonth,
    lunarYearCanChiVi: temporal.pillars?.lunarYearPillar?.labelVi,
    silo: sheet.silo,
  });
  const groundedChapters =
    !isInvariantOnly && sheet.silo === 'nam-phai'
      ? buildContinuousReadingChapters(bundle, profile)
      : null;

  return (
    <aside
      className="vm-print-dossier"
      data-testid="print-full-dossier"
      aria-label="Hồ sơ lá số bản in lưu trữ đầy đủ"
    >
      {/* Page 1: Traditional 4x4 Zi Wei Chart OR Archival 3-Pillar Invariant Cover */}
      <section className="vm-print-section">
        {isInvariantOnly ? (
          <>
            <header className="vm-print-header">
              <div>
                <strong>VẬN MỆNH · HỒ SƠ THEO NGÀY (CHƯA KHÓA GIỜ SINH)</strong>
              </div>
              <div>
                Lưu Niên {profile.targetYear} · Mã kiểm chứng {bundle.chartSha256.slice(0, 16)}
              </div>
            </header>

            <div className="vm-print-invariant-card" data-testid="print-invariant-cover">
              <p className="vm-print-invariant-kicker">CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH</p>
              <div className="vm-print-center-title">{displayName}</div>
              <div className="vm-print-center-meta">
                {sheet.yinYangLabelVi ?? (profile.gender === 'male' ? 'Nam Mạng' : 'Nữ Mạng')} ·{' '}
                {sheet.napAmVi}
              </div>
              <p className="vm-print-prose" style={{ marginTop: '6pt' }}>
                Giờ sinh chưa được xác nhận nên hồ sơ bản in tạm ẩn bản đồ 12 cung Tử Vi, Cục số,
                Mệnh Chủ / Thân Chủ và Giờ Mặt Trời Thật. Chỉ lưu trữ phần suy ra từ ngày – tháng –
                năm sinh, tính tại 12:00. Ba trụ này có thể đổi nếu ngày sinh gần ranh giới tiết khí
                hoặc giờ sinh nằm trong 23:00–23:59.
              </p>
              <dl className="vm-print-center-dl">
                <div>
                  <dt>Dương lịch</dt>
                  <dd>
                    {solarDateOnly} ({temporal.timezone.utcOffsetLabel}) · Chưa khóa giờ sinh
                  </dd>
                </div>
                <div>
                  <dt>Âm lịch</dt>
                  <dd>
                    {temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}
                    {temporal.lunarActive.isLeapMonth ? ' (Nhuận)' : ''}/
                    {temporal.lunarActive.lunarYear}
                  </dd>
                </div>
                <div>
                  <dt>Nơi sinh</dt>
                  <dd>{temporal.location.canonicalName}</dd>
                </div>
                <div>
                  <dt>3 trụ theo ngày (Năm · Tháng · Ngày)</dt>
                  <dd>
                    {temporal.pillars.baziYearPillar.labelVi} ·{' '}
                    {temporal.pillars.baziMonthPillar.labelVi} · {temporal.pillars.dayPillar.labelVi}
                  </dd>
                </div>
                <div>
                  <dt>Trạng thái giờ sinh</dt>
                  <dd>
                    {profile.hourCertaintyMode === 'TIME_WINDOW'
                      ? 'Khoảng giờ (chưa khóa canh giờ)'
                      : 'Chưa rõ giờ sinh'}
                  </dd>
                </div>
                <div>
                  <dt>Mã kiểm chứng SHA-256</dt>
                  <dd>{bundle.chartSha256.slice(0, 16)}</dd>
                </div>
              </dl>
            </div>
          </>
        ) : (() => {
          const tuanStart = Math.min(sheet.tuanBranches[0], sheet.tuanBranches[1]);
          const trietStart = Math.min(sheet.trietBranches[0], sheet.trietBranches[1]);
          const sameTuanTriet = tuanStart === trietStart;
          const tuanBridgeAnchor = getPrintBridgeAnchor(tuanStart);
          const trietBridgeAnchor = getPrintBridgeAnchor(trietStart);
          const mBranch = sheet.menhBranch >= 0 && sheet.menhBranch <= 11 ? sheet.menhBranch : 0;
          const [mx, my] = branchInnerAnchorCoords(mBranch);
          const [t1x, t1y] = branchInnerAnchorCoords((mBranch + 4) % 12);
          const [t2x, t2y] = branchInnerAnchorCoords((mBranch + 8) % 12);
          const [xx, xy] = branchInnerAnchorCoords((mBranch + 6) % 12);

          return (
            <>
              <header className="vm-print-header">
                <div>
                  <strong>LÁ SỐ TỬ VI · VẬN MỆNH</strong>
                  <span> · {sheet.siloLabelVi}</span>
                </div>
                <div>
                  Lưu Niên {profile.targetYear} · Mã kiểm chứng {bundle.chartSha256.slice(0, 16)}
                </div>
              </header>

              <div className="laso-grid vm-print-chart-grid">
                {ORDERED_GRID_BRANCHES.map((bIdx) =>
                  renderPrintPalace(
                    sheet.palacesByBranch[bIdx]!,
                    sameTuanTriet,
                    tuanBridgeAnchor,
                    trietBridgeAnchor,
                  ),
                )}

                <svg
                  className="vm-print-sightlines"
                  viewBox="0 0 400 400"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d={`M ${mx} ${my} L ${t1x} ${t1y}`} fill="none" stroke="#991B1B" strokeWidth="1.2" strokeOpacity="0.45" vectorEffect="non-scaling-stroke" />
                  <path d={`M ${mx} ${my} L ${t2x} ${t2y}`} fill="none" stroke="#991B1B" strokeWidth="1.2" strokeOpacity="0.45" vectorEffect="non-scaling-stroke" />
                  <path d={`M ${t1x} ${t1y} L ${t2x} ${t2y}`} fill="none" stroke="#991B1B" strokeWidth="0.9" strokeOpacity="0.28" vectorEffect="non-scaling-stroke" />
                  <path d={`M ${mx} ${my} L ${xx} ${xy}`} fill="none" stroke="#9A6F22" strokeWidth="1.2" strokeDasharray="4 4" strokeOpacity="0.62" vectorEffect="non-scaling-stroke" />
                </svg>

                <div className="laso-center">
                  <div className="vm-print-center-content">
                    <div className="vm-print-center-crest">THIÊN BÀN · LỊCH PHÁP ĐẠI VIỆT</div>
                    <div className="vm-print-center-title">{displayName}</div>
                    <div className="vm-print-center-meta">
                      {sheet.yinYangLabelVi ?? (profile.gender === 'male' ? 'Nam Mạng' : 'Nữ Mạng')}
                      {sheet.amDuongLyVi ? ` (${sheet.amDuongLyVi})` : ''} · {sheet.napAmVi} ·{' '}
                      <strong>{sheet.cucNameVi}</strong>
                      {sheet.menhCucRelationVi ? ` (${sheet.menhCucRelationVi})` : ''}
                    </div>
                    <dl className="vm-print-center-dl">
                      <div>
                        <dt>Dương lịch</dt>
                        <dd>
                          {birth.solarDate}
                        </dd>
                      </div>
                      <div>
                        <dt>Âm lịch</dt>
                        <dd>
                          {temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}
                          {temporal.lunarActive.isLeapMonth ? ' (Nhuận)' : ''}/
                          {temporal.lunarActive.lunarYear}
                        </dd>
                      </div>
                      <div>
                        <dt>{birth.solarClock ? 'Giờ Mặt Trời Thật' : 'Giờ sinh'}</dt>
                        <dd className="vm-print-tst">
                          {birth.solarClock ?? birthHour.label}
                        </dd>
                      </div>
                      <div>
                        <dt>Nơi sinh</dt>
                        <dd>{temporal.location.canonicalName}</dd>
                      </div>
                      <div>
                        <dt>Mệnh Chủ / Thân Chủ</dt>
                        <dd>
                          {sheet.menhChu} · {sheet.thanChu}
                          {sheet.laiNhanCung ? (
                            <span style={{ whiteSpace: 'nowrap' }}>
                              {' · '}Lai Nhân: {sheet.laiNhanCung.primaryPalaceName}
                            </span>
                          ) : null}
                        </dd>
                      </div>
                      <div>
                        <dt>Tứ Trụ</dt>
                        <dd>
                          {temporal.pillars.baziYearPillar.labelVi} ·{' '}
                          {temporal.pillars.baziMonthPillar.labelVi} ·{' '}
                          {temporal.pillars.dayPillar.labelVi} · {temporal.pillars.hourPillar.labelVi}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>

              <footer className="vm-print-legend">
                <span>
                  Ngũ Hành:{' '}
                  <strong className="elem-Kim">Kim</strong> ·{' '}
                  <strong className="elem-Mộc">Mộc</strong> ·{' '}
                  <strong className="elem-Thủy">Thủy</strong> ·{' '}
                  <strong className="elem-Hỏa">Hỏa</strong> ·{' '}
                  <strong className="elem-Thổ">Thổ</strong>
                </span>
                <span>Cột trái: Cát tinh · Cột phải: Hung/Sát tinh · vanmenh-tuvi.vercel.app</span>
              </footer>
            </>
          );
        })()}
      </section>

      {/* Page 2: BaZi Four Pillars (or 3-Pillar Masked Invariant Table) */}
      <section className="vm-print-section vm-print-page-break">
        <h2 className="vm-print-h2">
          {isInvariantOnly
            ? `Bát Tự 3 Trụ Theo Ngày · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement} · Chế độ bảo toàn 3 trụ)`
            : `Tứ Trụ Bát Tự · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement} · ${bazi.strengthLabelVi})`}
        </h2>

        <table aria-label="Bảng Tứ Trụ Bát Tự" className="vm-print-bazi-table">
          <thead>
            <tr>
              <th>Trụ</th>
              <th>Can Chi</th>
              <th>Thập Thần</th>
              <th>Nạp Âm</th>
              <th>Trường Sinh</th>
              <th>Tàng Can</th>
              <th>Không Vong</th>
            </tr>
          </thead>
          <tbody>
            {bazi.pillars.map((p) => {
              const isMaskedHour = isInvariantOnly && p.roleVi === 'Giờ';
              if (isMaskedHour) {
                return (
                  <tr key={p.roleVi}>
                    <td>
                      <strong>Trụ Giờ</strong>
                    </td>
                    <td>Chưa rõ · Chưa khóa giờ</td>
                    <td>Chế độ bảo toàn (3 trụ)</td>
                    <td>Chờ khóa giờ sinh</td>
                    <td>—</td>
                    <td>—</td>
                    <td>—</td>
                  </tr>
                );
              }
              return (
                <tr key={p.roleVi}>
                  <td>
                    <strong>Trụ {p.roleVi}</strong>
                  </td>
                  <td>
                    {p.stemVi} {p.branchVi}
                  </td>
                  <td>{p.tenGodStemVi}</td>
                  <td>{p.napAmVi}</td>
                  <td>{p.trangSinhVi ?? '—'}</td>
                  <td>
                    {p.hiddenStems
                      .map((hs) => `${hs.stemVi} (${hs.tenGodVi} ${hs.weightPct}%)`)
                      .join(', ')}
                  </td>
                  <td>{p.tuanKhongVi}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="vm-print-bazi-notes">
          <p>
            <strong>Điều Hậu (Cùng Thông Bảo Giám):</strong> {bazi.dieuHauSummaryVi}
          </p>
          {!isInvariantOnly && synth && (
            <p>
              <strong>Dụng Thần / Hỷ Thần / Kỵ Thần:</strong> Dụng Thần {synth.dungThanElementVi} ·
              Hỷ Thần {synth.hyThanElementVi}
              {synth.kyThanElementsVi.length > 0
                ? ` · Kỵ Thần: ${synth.kyThanElementsVi.join(', ')}`
                : ''}
              . {'benhDuocSummaryVi' in synth ? synth.benhDuocSummaryVi : synth.summaryVi}
            </p>
          )}
          {!isInvariantOnly && bazi.daiVanList.length > 0 && (
            <p>
              <strong>Chu kỳ Đại Vận 100 năm ({bazi.daiVanList.length} đại vận):</strong>{' '}
              {bazi.daiVanList
                .map((dv) => `${dv.startAge}–${dv.endAge}t: ${dv.labelVi} (${dv.tenGodVi})`)
                .join(' · ')}
            </p>
          )}
          {isInvariantOnly && (
            <p>
              <strong>Lưu ý chế độ bảo toàn:</strong> Tỷ trọng Vượng/Nhược 4 trụ, Tương tác Trụ Giờ
              và mốc khởi Đại Vận theo Tiết Khí phụ thuộc giờ sinh chính xác nên được tạm ẩn cho tới
              khi hoàn tất Khảo Giờ Sinh.
            </p>
          )}
        </div>
      </section>

      {/* Page 3+: 6-Chapter Expert Handbook OR Invariant Archival Summary */}
      {isInvariantOnly ? (
        <section className="vm-print-section vm-print-page-break">
          <h2 className="vm-print-h2">Tổng Hợp Luận Giải Bảo Toàn (Chưa Khóa Giờ Sinh)</h2>
          <article className="vm-print-chapter" data-testid="print-invariant-summary">
            <h3 className="vm-print-h3">
              {expertReport?.invariantFallback?.headlineVi ??
                'Đang đọc theo ngày (chưa rõ giờ sinh)'}
            </h3>
            <p className="vm-print-prose">
              {expertReport?.invariantFallback?.explanationVi ??
                'Các phần phụ thuộc giờ sinh (12 cung Tử Vi và phần luận theo năm) được tạm ẩn cho đến khi bạn nhập giờ sinh; phần đang in chỉ dựa trên ngày tháng năm sinh.'}
            </p>
            {expertReport?.invariantFallback &&
              expertReport.invariantFallback.baziHighlightsVi.length > 0 && (
                <ul className="vm-print-invariant-list">
                  {expertReport.invariantFallback.baziHighlightsVi.map((line, idx) => (
                    <li key={`inv-hl-${idx}`} className="vm-print-prose">
                      {line}
                    </li>
                  ))}
                </ul>
              )}
            {dayOnlyBazi && dayOnlyBazi.observations.length > 0 && (
              <div data-testid="print-day-only-bazi">
                <h4 className="vm-print-h3">Quan sát Bát Tự từ 3 trụ đã biết (Tử Bình Chân Thuyên)</h4>
                <ul className="vm-print-invariant-list">
                  {dayOnlyBazi.observations.map((obs) => (
                    <li key={obs.observationId} className="vm-print-prose">
                      <strong>{obs.titleVi}:</strong> {obs.textVi}
                    </li>
                  ))}
                </ul>
                {dayOnlyBazi.caveats.map((cav) => (
                  <p key={cav.caveatId} className="vm-print-prose">
                    <strong>{cav.titleVi}:</strong> {cav.textVi}
                  </p>
                ))}
                <p className="vm-print-citations">{dayOnlyBazi.sourceSummaryVi}</p>
              </div>
            )}
            {tanBienBirthContext && (tanBienBirthContext.seasonNote || tanBienBirthContext.napAmNote) && (
              <div data-testid="print-day-only-tan-bien">
                <h4 className="vm-print-h3">Bối cảnh Bản Mệnh và Mùa sinh (Tử Vi Đẩu Số Tân Biên)</h4>
                {tanBienBirthContext.seasonNote && (
                  <p className="vm-print-prose">
                    <strong>{tanBienBirthContext.seasonNote.titleVi}:</strong>{' '}
                    {tanBienBirthContext.seasonNote.summaryVi} {tanBienBirthContext.seasonNote.detailVi}
                  </p>
                )}
                {tanBienBirthContext.napAmNote && (
                  <p className="vm-print-prose">
                    <strong>{tanBienBirthContext.napAmNote.titleVi}:</strong>{' '}
                    {tanBienBirthContext.napAmNote.summaryVi} {tanBienBirthContext.napAmNote.detailVi}
                  </p>
                )}
                <p className="vm-print-citations">{tanBienBirthContext.sourceSummaryVi}</p>
              </div>
            )}
          </article>
        </section>
      ) : groundedChapters ? (
        <section
          className="vm-print-section vm-print-page-break"
          data-testid="print-six-chapters-grounded"
        >
          <h2 className="vm-print-h2">Luận giải 6 chương có căn cứ ({sheet.siloLabelVi})</h2>
          {groundedChapters.map((ch, idx) => {
            const verifiedAgent =
              ch.id !== 'suc-khoe' &&
              ch.groundedReading?.mode === 'agent_verified' &&
              ch.groundedReading.verified
                ? ch.groundedReading
                : undefined;
            const agentRuleById = verifiedAgent
              ? new Map(verifiedAgent.packet.matchedRules.map((r) => [r.ruleId, r]))
              : null;
            const agentExcerptById = verifiedAgent
              ? new Map(verifiedAgent.supportingExcerpts.map((e) => [e.excerptId, e]))
              : null;
            const agentSelectedExcerpts = verifiedAgent
              ? verifiedAgent.draft.supportingExcerptIds.length > 0
                ? verifiedAgent.draft.supportingExcerptIds
                    .map((id) => agentExcerptById?.get(id))
                    .filter((item): item is NonNullable<typeof item> => Boolean(item))
                : verifiedAgent.supportingExcerpts
              : [];
            return (
            <article key={ch.id} id={`chapter-print-${ch.id}`} className="vm-print-chapter">
              <h3 className="vm-print-h3">
                Chương {idx + 1} · {ch.titleVi}
              </h3>
              {ch.id === 'suc-khoe' ? (
                <>
                  {ch.healthFactualVi && <p className="vm-print-prose">{ch.healthFactualVi}</p>}
                  {ch.abstentionVi && <p className="vm-print-prose">{ch.abstentionVi}</p>}
                </>
              ) : verifiedAgent ? (
                <div data-testid={`print-verified-agent-${verifiedAgent.topic}`}>
                  {verifiedAgent.draft.claims.map((claim) => {
                    const sourceLabels = Array.from(
                      new Set(
                        claim.citedRuleIds
                          .map((rid) => agentRuleById?.get(rid)?.sourceLabelVi)
                          .filter((label): label is string => Boolean(label)),
                      ),
                    );
                    return (
                      <div key={claim.claimId}>
                        <p className="vm-print-prose">
                          <strong>{claim.summaryVi}</strong> — {claim.explanationVi}
                        </p>
                        <div className="vm-print-citations">
                          {sourceLabels.length > 0 ? `${sourceLabels.join('; ')}. ` : ''}
                          {claim.flipConditionVi}
                        </div>
                      </div>
                    );
                  })}
                  {ch.id === 'theo-nam' && verifiedAgent.draft.claims.length === 0 && ch.annual?.positionText && (
                    <p className="vm-print-prose">{ch.annual.positionText}</p>
                  )}
                  {verifiedAgent.draft.claims.length === 0 && verifiedAgent.draft.abstentionVi && (
                    <p className="vm-print-prose">{verifiedAgent.draft.abstentionVi}</p>
                  )}
                  {(verifiedAgent.draft.crossCheckSummaryVi || verifiedAgent.draft.practicalImplicationVi) && (
                    <div data-testid={`print-verified-agent-crosscheck-${verifiedAgent.topic}`}>
                      <p className="vm-print-prose">
                        {verifiedAgent.packet.crossCheck && (
                          <strong>Đối chiếu Bát Tự — {verifiedAgent.packet.crossCheck.verdictLabelVi}: </strong>
                        )}
                        {verifiedAgent.draft.crossCheckSummaryVi}{' '}
                        {verifiedAgent.draft.practicalImplicationVi}
                      </p>
                      {verifiedAgent.packet.crossCheck?.dieuHauNoteVi && (
                        <p
                          data-testid={`print-verified-agent-dieu-hau-${verifiedAgent.topic}`}
                          className="vm-print-prose"
                        >
                          <strong>Điều Hậu (Cùng Thông Bảo Giám):</strong>{' '}
                          {verifiedAgent.packet.crossCheck.dieuHauNoteVi}
                        </p>
                      )}
                      {verifiedAgent.packet.crossCheck && (
                        <div className="vm-print-citations">
                          {verifiedAgent.packet.crossCheck.baziSourceVi}{' '}
                          {verifiedAgent.packet.crossCheck.dieuHauSourceVi
                            ? `${verifiedAgent.packet.crossCheck.dieuHauSourceVi} `
                            : ''}
                          {verifiedAgent.packet.crossCheck.flipConditionVi}
                        </div>
                      )}
                    </div>
                  )}
                  {agentSelectedExcerpts.length > 0 && (
                    <div className="vm-print-citations" data-testid={`print-verified-agent-excerpts-${verifiedAgent.topic}`}>
                      <strong>Tham khảo bổ sung:</strong>
                      {agentSelectedExcerpts.map((ex) => (
                        <p key={ex.excerptId} className="vm-print-prose">
                          <strong>{ex.sourceLabelVi} — {ex.locatorVi}:</strong> {ex.excerptVi}
                        </p>
                      ))}
                    </div>
                  )}
                  {ch.id === 'ban-than' &&
                    tanBienBirthContext &&
                    (tanBienBirthContext.seasonNote || tanBienBirthContext.napAmNote) && (
                      <div data-testid="print-verified-ban-than-birth-context">
                        {tanBienBirthContext.seasonNote && (
                          <p className="vm-print-prose">
                            <strong>{tanBienBirthContext.seasonNote.titleVi}:</strong>{' '}
                            {tanBienBirthContext.seasonNote.summaryVi}{' '}
                            {tanBienBirthContext.seasonNote.detailVi}
                          </p>
                        )}
                        {tanBienBirthContext.napAmNote && (
                          <p className="vm-print-prose">
                            <strong>{tanBienBirthContext.napAmNote.titleVi}:</strong>{' '}
                            {tanBienBirthContext.napAmNote.summaryVi}{' '}
                            {tanBienBirthContext.napAmNote.detailVi}
                          </p>
                        )}
                        <div className="vm-print-citations">{tanBienBirthContext.sourceSummaryVi}</div>
                      </div>
                    )}
                </div>
              ) : (
                <>
                  {ch.menhThan && (
                    <>
                      <p className="vm-print-prose">{ch.menhThan.meaning}</p>
                      <p className="vm-print-prose">{ch.menhThan.thanText}</p>
                      <div className="vm-print-citations">{ch.menhThan.source}</div>
                    </>
                  )}
                  {ch.selfReading && (
                    <>
                      <p className="vm-print-prose">{ch.selfReading.reading}</p>
                      <div className="vm-print-citations">{ch.selfReading.source}</div>
                    </>
                  )}
                  {ch.reviewedCard && (
                    <>
                      {ch.reviewedCard.deepParagraphsVi.map((para, pIdx) => (
                        <p key={`${ch.id}-rc-${pIdx}`} className="vm-print-prose">
                          {para}
                        </p>
                      ))}
                      {ch.reviewedCard.scholarlyBasis.sourceNoteVi && (
                        <div className="vm-print-citations">
                          {ch.reviewedCard.scholarlyBasis.sourceNoteVi}
                        </div>
                      )}
                    </>
                  )}
                  {ch.notes.map((note) => (
                    <div key={`${note.palace}-${note.section}-${note.term}`}>
                      <p className="vm-print-prose">
                        <strong>{note.placementVi}</strong> — {note.meaning}
                        {note.practicalCueVi ? ` ${note.practicalCueVi}` : ''}
                      </p>
                      <div className="vm-print-citations">
                        {note.condition}. {note.source} {note.flipConditionVi}
                      </div>
                    </div>
                  ))}
                  {ch.wealth.map((note) => (
                    <div key={`${note.palace}-${note.section}-${note.star}`}>
                      <p className="vm-print-prose">
                        <strong>{note.placementVi}</strong> — {note.reading}
                      </p>
                      <div className="vm-print-citations">
                        {note.source} {note.flipConditionVi}
                      </div>
                    </div>
                  ))}
                  {ch.id === 'ban-than' &&
                    tanBienBirthContext &&
                    (tanBienBirthContext.seasonNote || tanBienBirthContext.napAmNote) && (
                      <div>
                        {tanBienBirthContext.seasonNote && (
                          <p className="vm-print-prose">
                            <strong>{tanBienBirthContext.seasonNote.titleVi}:</strong>{' '}
                            {tanBienBirthContext.seasonNote.summaryVi}{' '}
                            {tanBienBirthContext.seasonNote.detailVi}
                          </p>
                        )}
                        {tanBienBirthContext.napAmNote && (
                          <p className="vm-print-prose">
                            <strong>{tanBienBirthContext.napAmNote.titleVi}:</strong>{' '}
                            {tanBienBirthContext.napAmNote.summaryVi}{' '}
                            {tanBienBirthContext.napAmNote.detailVi}
                          </p>
                        )}
                        <div className="vm-print-citations">{tanBienBirthContext.sourceSummaryVi}</div>
                      </div>
                    )}
                  {ch.annual?.reading && (
                    <>
                      <p className="vm-print-prose">{ch.annual.reading}</p>
                      {ch.annual.source && <div className="vm-print-citations">{ch.annual.source}</div>}
                    </>
                  )}
                  {ch.annual?.positionText && <p className="vm-print-prose">{ch.annual.positionText}</p>}
                  {ch.annualFocus?.map((note) => (
                    <div key={`af-${note.section}-${note.term}`}>
                      <p className="vm-print-prose">
                        <strong>{note.placementVi}</strong> — {note.meaning}
                        {note.practicalCueVi ? ` ${note.practicalCueVi}` : ''}
                      </p>
                      <div className="vm-print-citations">
                        {note.condition}. {note.source} {note.flipConditionVi}
                      </div>
                    </div>
                  ))}
                  {ch.baziComparison && <p className="vm-print-prose">{ch.baziComparison}</p>}
                  {ch.baziCrossCheck && (
                    <div data-testid={`print-bazi-crosscheck-${ch.id}`}>
                      <p className="vm-print-prose">
                        <strong>Đối chiếu Bát Tự — {ch.baziCrossCheck.verdictLabelVi}:</strong>{' '}
                        {ch.baziCrossCheck.baziSummaryVi} {ch.baziCrossCheck.comparisonSummaryVi}{' '}
                        {ch.baziCrossCheck.practicalShiftVi}
                      </p>
                      {ch.baziCrossCheck.dieuHauNoteVi && (
                        <p data-testid={`print-bazi-dieu-hau-${ch.id}`} className="vm-print-prose">
                          <strong>Điều Hậu (Cùng Thông Bảo Giám):</strong>{' '}
                          {ch.baziCrossCheck.dieuHauNoteVi}
                        </p>
                      )}
                      <div className="vm-print-citations">
                        {ch.baziCrossCheck.baziSourceVi}{' '}
                        {ch.baziCrossCheck.dieuHauSourceVi
                          ? `${ch.baziCrossCheck.dieuHauSourceVi} `
                          : ''}
                        {ch.baziCrossCheck.flipConditionVi}
                      </div>
                    </div>
                  )}
                  {!ch.supported && ch.abstentionVi && (
                    <p className="vm-print-prose">{ch.abstentionVi}</p>
                  )}
                </>
              )}
            </article>
            );
          })}
        </section>
      ) : (
        <section className="vm-print-section vm-print-page-break">
          <h2 className="vm-print-h2">Luận giải lá số ({sheet.siloLabelVi})</h2>

          {chapters.length >= 6
            ? chapters.map((ch) => (
                <article key={ch.id} id={`chapter-print-${ch.id}`} className="vm-print-chapter">
                  <h3 className="vm-print-h3">
                    Chương {ch.number} · {ch.titleVi} ({ch.palacesLabelVi})
                  </h3>
                  <p className="vm-print-prose">
                    <strong>{ch.layer1Practical.bottomLineVi}</strong>
                  </p>
                  {ch.layer1Practical.paragraphsVi.map((para, idx) => (
                    <p key={`${ch.id}-p-${idx}`} className="vm-print-prose">
                      {para}
                    </p>
                  ))}
                  {ch.layer2Evidence.classicalCitations.length > 0 && (
                    <div className="vm-print-citations">
                      <strong>Căn cứ cổ thư:</strong>{' '}
                      {ch.layer2Evidence.classicalCitations
                        .map((c) => `${c.sourceVi} (${c.quoteVi})`)
                        .join(' · ')}
                    </div>
                  )}
                </article>
              ))
            : bundle.domainSections.map((sec, idx) => (
                <article key={sec.id} id={`chapter-print-${sec.id}`} className="vm-print-chapter">
                  <h3 className="vm-print-h3">
                    Chuyên đề {idx + 1} · {sec.titleVi}
                  </h3>
                  <p className="vm-print-prose">{sec.leadSummaryVi}</p>
                  {sec.items.slice(0, 4).map((item) => (
                    <p key={item.nodeId} className="vm-print-prose">
                      {item.claimVi}
                    </p>
                  ))}
                </article>
              ))}
        </section>
      )}
    </aside>
  );
}
