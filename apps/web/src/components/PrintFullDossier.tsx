import type { BirthProfileState } from '../lib/urlState';
import type { WebFullBundle, WebPalaceViewModel } from '../types/viewModels';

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

function renderPrintPalace(palace: WebPalaceViewModel) {
  const [col, row] = GRID_POS_BY_BRANCH[palace.branchIndex] ?? [1, 1];
  return (
    <div
      key={palace.branchIndex}
      className={`laso-palace ${palace.isMenh ? 'menh-palace' : ''}`}
      style={{ gridColumn: col, gridRow: row }}
    >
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
          palace.majorStars.map((st) => (
            <div key={st.name} className="vm-print-major-star">
              <strong>{st.name}</strong>
              {st.brightness ? ` (${st.brightness})` : ''}
              {st.sihuaTransform ? ` [${st.sihuaTransform.replace('Hóa ', '')}]` : ''}
            </div>
          ))
        ) : (
          <div className="vm-print-vcd">
            <em>Vô Chính Diệu</em>
            {palace.borrowedMajorStars.length > 0
              ? ` · Mượn: ${palace.borrowedMajorStars.map((s) => s.name).join(', ')}`
              : ''}
          </div>
        )}
      </div>

      {palace.minorStars.length > 0 && (
        <div className="vm-print-minor-stars">
          {palace.minorStars
            .slice(0, 14)
            .map(
              (s) =>
                `${s.name}${s.brightness ? `(${s.brightness})` : ''}${s.sihuaTransform ? `[${s.sihuaTransform.replace('Hóa ', '')}]` : ''}`,
            )
            .join(' · ')}
        </div>
      )}

      <div className="laso-palace-foot">
        <span>{palace.thaiTueLabel}</span>
        <span>
          {palace.tuanTrung ? 'Tuần' : ''}
          {palace.tuanTrung && palace.trietLo ? '·' : ''}
          {palace.trietLo ? 'Triệt' : ''}
        </span>
        <span>{palace.trangSinhLabel}</span>
      </div>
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
                <strong>VẬN MỆNH · HỒ SƠ BẢO TOÀN (3 TRỤ BẤT BIẾN)</strong>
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
                Mệnh Chủ / Thân Chủ và Giờ Mặt Trời Thật để bảo đảm 0% suy đoán bừa. Chỉ lưu trữ các
                yếu tố bất biến theo ngày – tháng – năm sinh.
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
                  <dt>3 Trụ bất biến (Năm · Tháng · Ngày)</dt>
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
        ) : (
          <>
            <header className="vm-print-header">
              <div>
                <strong>VẬN MỆNH · HỒ SƠ LÁ SỐ LƯU TRỮ</strong>
                <span> · {sheet.siloLabelVi}</span>
              </div>
              <div>
                Lưu Niên {profile.targetYear} · Mã kiểm chứng {bundle.chartSha256.slice(0, 16)}
              </div>
            </header>

            <div className="laso-grid">
              {ORDERED_GRID_BRANCHES.map((bIdx) => renderPrintPalace(sheet.palacesByBranch[bIdx]!))}

              <div className="laso-center">
                <div className="vm-print-center-title">{displayName}</div>
                <div className="vm-print-center-meta">
                  {sheet.yinYangLabelVi ?? (profile.gender === 'male' ? 'Nam Mạng' : 'Nữ Mạng')}
                  {sheet.amDuongLyVi ? ` (${sheet.amDuongLyVi})` : ''} · {sheet.napAmVi} ·{' '}
                  <strong>{sheet.cucNameVi}</strong>
                </div>
                <dl className="vm-print-center-dl">
                  <div>
                    <dt>Dương lịch</dt>
                    <dd>
                      {temporal.inputEcho.isoWallClock.replace('T', ' ')} (
                      {temporal.timezone.utcOffsetLabel})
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
                    <dt>Giờ Mặt Trời Thật</dt>
                    <dd>
                      {temporal.trueSolarTime.formattedTime} (Giờ{' '}
                      {temporal.trueSolarTime.shichenBranchVi})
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
                      {sheet.laiNhanCung
                        ? ` · Lai Nhân: ${sheet.laiNhanCung.primaryPalaceName}`
                        : ''}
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
          </>
        )}
      </section>

      {/* Page 2: BaZi Four Pillars (or 3-Pillar Masked Invariant Table) */}
      <section className="vm-print-section vm-print-page-break">
        <h2 className="vm-print-h2">
          {isInvariantOnly
            ? `Bát Tự 3 Trụ Bất Biến · Nhật Chủ ${bazi.dayMasterStemVi} (${bazi.dayMasterElement} · Chế độ bảo toàn 3 trụ)`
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
                'Đang ở chế độ Bất Biến (chưa rõ giờ sinh)'}
            </h3>
            <p className="vm-print-prose">
              {expertReport?.invariantFallback?.explanationVi ??
                'Để giữ cam kết 0% suy đoán bừa, các phần phụ thuộc giờ sinh (12 cung Tử Vi, 6 chương chuyên gia, sóng 12 tháng) được tạm ẩn cho đến khi bạn khóa giờ sinh.'}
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
          </article>
        </section>
      ) : (
        <section className="vm-print-section vm-print-page-break">
          <h2 className="vm-print-h2">Cẩm Nang Luận Giải Chuyên Gia (6 Chương)</h2>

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
                  {(ch.layer1Practical.doListVi.length > 0 ||
                    ch.layer1Practical.dontListVi.length > 0) && (
                    <div className="vm-print-advice">
                      {ch.layer1Practical.doListVi.length > 0 && (
                        <div>
                          <strong>Nên làm:</strong> {ch.layer1Practical.doListVi.join(' · ')}
                        </div>
                      )}
                      {ch.layer1Practical.dontListVi.length > 0 && (
                        <div>
                          <strong>Nên tránh:</strong> {ch.layer1Practical.dontListVi.join(' · ')}
                        </div>
                      )}
                    </div>
                  )}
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
