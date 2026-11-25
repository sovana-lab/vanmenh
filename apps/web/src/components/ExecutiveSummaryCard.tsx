import { Briefcase, CalendarRange, Compass, HeartPulse } from 'lucide-react';
import type { BirthProfileState } from '../lib/urlState';
import type { WebFullBundle, WebPalaceViewModel, WebStarViewModel } from '../types/viewModels';

export interface ExecutiveSummaryCardProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
}

function formatStarList(stars: WebStarViewModel[]): string {
  if (stars.length === 0) return '';
  return stars
    .map((s) => {
      const bright = s.brightness ? ` (${s.brightness})` : '';
      const sihua = s.sihuaTransform ? ` · ${s.sihuaTransform}` : '';
      return `${s.name}${bright}${sihua}`;
    })
    .join(', ');
}

function describePalaceStars(
  palace: WebPalaceViewModel,
  oppositePalace?: WebPalaceViewModel,
): string {
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    return formatStarList(palace.majorStars);
  }
  const borrowed = formatStarList(palace.borrowedMajorStars);
  const oppBranch = oppositePalace ? `từ đối cung ${oppositePalace.palaceName} (${oppositePalace.branchVi})` : 'từ đối cung';
  return borrowed
    ? `Vô Chính Diệu (mượn ${borrowed} ${oppBranch})`
    : `Vô Chính Diệu (${oppBranch})`;
}

export function ExecutiveSummaryCard({ profile, bundle }: ExecutiveSummaryCardProps) {
  const { activeSheet, bazi, domainSections, temporal } = bundle;
  const palaces = activeSheet.palacesByBranch;

  const menhPalace = palaces[activeSheet.menhBranch]!;
  const oppMenhPalace = palaces[(activeSheet.menhBranch + 6) % 12]!;
  const thanPalace = palaces[activeSheet.thanBranch]!;
  const oppThanPalace = palaces[(activeSheet.thanBranch + 6) % 12]!;

  const quanPalace =
    palaces.find((p) => p.palaceName === 'Quan Lộc') ??
    palaces[(activeSheet.menhBranch + 4) % 12]!;
  const oppQuanPalace = palaces[(quanPalace.branchIndex + 6) % 12]!;

  const taiPalace =
    palaces.find((p) => p.palaceName === 'Tài Bạch') ??
    palaces[(activeSheet.menhBranch + 8) % 12]!;
  const oppTaiPalace = palaces[(taiPalace.branchIndex + 6) % 12]!;

  const phuThePalace =
    palaces.find((p) => p.palaceName === 'Phu Thê') ??
    palaces[(activeSheet.menhBranch + 10) % 12]!;
  const oppPhuThePalace = palaces[(phuThePalace.branchIndex + 6) % 12]!;

  const tatAchPalace =
    palaces.find((p) => p.palaceName === 'Tật Ách') ??
    palaces[(activeSheet.menhBranch + 5) % 12]!;

  const menhSummary = describePalaceStars(menhPalace, oppMenhPalace);
  const thanSummary = describePalaceStars(thanPalace, oppThanPalace);
  const tamKhongNote =
    menhPalace.voChinhDieu && menhPalace.tamKhongTypes.length > 0
      ? ` Hội ${menhPalace.tamKhongTypes.join(', ')} giúp chuyển hóa linh hoạt khi gặp biến động.`
      : '';
  const tuanTrietNote = [
    menhPalace.tuanTrung ? 'Tuần' : '',
    menhPalace.trietLo ? 'Triệt' : '',
  ]
    .filter(Boolean)
    .join(' và ');

  const quanSection = domainSections.find((s) => s.id === 'quan-loc');
  const taiSection = domainSections.find((s) => s.id === 'tai-dien');
  const phuTheSection = domainSections.find((s) => s.id === 'phu-the');
  const healthSection = domainSections.find((s) => s.id === 'co-dia-dieu-hau');

  const luuNienSummary = activeSheet.luuNienSummary;
  const focusYear = luuNienSummary?.targetYear ?? profile.targetYear ?? new Date().getFullYear();
  const yearCanChi = luuNienSummary?.yearCanChiVi ?? String(focusYear);
  const nominalAge = luuNienSummary?.nominalAge ?? Math.max(1, focusYear - profile.year + 1);
  const luuNienPalace =
    luuNienSummary !== undefined
      ? palaces[luuNienSummary.luuNienPalaceBranch]
      : palaces.find((p) => p.palaceName === 'Mệnh');
  const daiHanPalace =
    luuNienSummary?.activeDaiHanPalaceBranch !== null &&
    luuNienSummary?.activeDaiHanPalaceBranch !== undefined
      ? palaces[luuNienSummary.activeDaiHanPalaceBranch]
      : menhPalace;

  const sihuaText =
    activeSheet.luuNienSihua.length > 0
      ? activeSheet.luuNienSihua
          .map((sh) => `${sh.transform} tại ${sh.starName} (cung ${sh.palaceName})`)
          .join('; ')
      : 'Chưa ghi nhận chuyển hóa Lưu Niên Tứ Hóa nổi bật';

  const dieuHauNote =
    bazi.dieuHauGodsVi.length > 0
      ? `Hành cân bằng ưu tiên: ${bazi.dieuHauGodsVi.join(', ')}. `
      : '';

  return (
    <section className="vm-exec-summary" aria-labelledby="exec-summary-heading">
      <div className="vm-card-header" style={{ marginBottom: '0.75rem' }}>
        <div>
          <span className="vm-section-index">TÓM TẮT NHANH · ĐỌC TRONG 1 PHÚT</span>
          <h2 id="exec-summary-heading" className="vm-section-title" style={{ marginTop: '0.25rem' }}>
            {profile.fullName.trim()
              ? `Bức Tranh Toàn Cảnh — ${profile.fullName.trim()}`
              : 'Bức Tranh Toàn Cảnh Của Bạn'}
          </h2>
          <p className="vm-subtitle">
            Tóm tắt những nét chính về tính cách, công việc, gia đạo và vận trình năm {focusYear} bằng ngôn ngữ
            gần gũi, dễ hiểu.
          </p>
        </div>
        <span className="vm-badge vm-badge-vermilion">
          {activeSheet.cucNameVi} · {activeSheet.napAmVi}
        </span>
      </div>

      <div className="vm-exec-grid">
        {/* 01: Cốt cách Mệnh / Thân & Cục */}
        <article className="vm-exec-row" style={{ borderTop: 'none', paddingTop: 0 }}>
          <h3
            style={{
              margin: '0 0 0.45rem',
              fontSize: '1.0625rem',
              fontWeight: 700,
              color: 'var(--ink-deep)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <Compass size={17} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
            <span>Cốt cách Mệnh / Thân &amp; Cục số</span>
          </h3>
          <p style={{ margin: 0, fontSize: '0.96875rem', lineHeight: 1.65, color: 'var(--ink-secondary)' }}>
            Cung Mệnh an tại <strong>{menhPalace.stemVi} {menhPalace.branchVi}</strong> với{' '}
            <strong style={{ color: 'var(--ink-deep)' }}>{menhSummary}</strong>
            {tuanTrietNote ? ` (có ${tuanTrietNote} giữ nhịp độ ổn định)` : ''}.{tamKhongNote} Cung Thân cư{' '}
            <strong>{thanPalace.palaceName}</strong> ({thanPalace.branchVi}: {thanSummary}), cho thấy hậu vận gắn liền
            với vai trò ở cung này. Bản mệnh <strong>{activeSheet.napAmVi}</strong> phối hợp{' '}
            <strong>{activeSheet.cucNameVi}</strong>, Nhật chủ Bát Tự{' '}
            <strong>
              {bazi.dayMasterStemVi} ({bazi.dayMasterElement})
            </strong>{' '}
            ở thế <strong>{bazi.strengthLabelVi}</strong>.
          </p>
        </article>

        {/* 02: Sự nghiệp & Tài chính */}
        <article className="vm-exec-row" style={{ borderTop: 'none', paddingTop: 0 }}>
          <h3
            style={{
              margin: '0 0 0.45rem',
              fontSize: '1.0625rem',
              fontWeight: 700,
              color: 'var(--ink-deep)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <Briefcase size={17} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
            <span>Sự nghiệp &amp; Tài chính</span>
          </h3>
          <p style={{ margin: 0, fontSize: '0.96875rem', lineHeight: 1.65, color: 'var(--ink-secondary)' }}>
            Trục <strong>Quan Lộc ({quanPalace.branchVi})</strong> nổi bật với{' '}
            <strong style={{ color: 'var(--ink-deep)' }}>{describePalaceStars(quanPalace, oppQuanPalace)}</strong>, còn{' '}
            <strong>Tài Bạch ({taiPalace.branchVi})</strong> quy tụ{' '}
            <strong style={{ color: 'var(--ink-deep)' }}>{describePalaceStars(taiPalace, oppTaiPalace)}</strong>.{' '}
            {quanSection?.items[0]?.actionableAdviceVi ??
              'Sự nghiệp bền vững nhất khi đi theo hướng tích lũy chuyên môn sâu và quy trình rõ ràng.'}{' '}
            {taiSection?.items[0]?.actionableAdviceVi ?? ''}
          </p>
        </article>

        {/* 03: Gia đạo & Sức khỏe */}
        <article className="vm-exec-row">
          <h3
            style={{
              margin: '0 0 0.45rem',
              fontSize: '1.0625rem',
              fontWeight: 700,
              color: 'var(--ink-deep)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <HeartPulse size={17} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
            <span>Gia đạo &amp; Sức khỏe</span>
          </h3>
          <p style={{ margin: 0, fontSize: '0.96875rem', lineHeight: 1.65, color: 'var(--ink-secondary)' }}>
            Cung <strong>Phu Thê ({phuThePalace.branchVi})</strong> mang thế{' '}
            <strong style={{ color: 'var(--ink-deep)' }}>{describePalaceStars(phuThePalace, oppPhuThePalace)}</strong>.{' '}
            {phuTheSection?.items[0]?.actionableAdviceVi ??
              'Đời sống tình cảm hài hòa khi giữ đối thoại thẳng thắn và tôn trọng nhịp riêng của bạn đời.'}{' '}
            Về thể trạng, cung <strong>Tật Ách ({tatAchPalace.branchVi})</strong> kết hợp Tứ Trụ cho thấy:{' '}
            {dieuHauNote}
            {bazi.dieuHauSummaryVi || healthSection?.items[0]?.claimVi || 'Cần giữ nếp sinh hoạt điều độ theo mùa.'}
          </p>
        </article>

        {/* 04: Trọng tâm năm hiện tại */}
        <article className="vm-exec-row">
          <h3
            style={{
              margin: '0 0 0.45rem',
              fontSize: '1.0625rem',
              fontWeight: 700,
              color: 'var(--ink-deep)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
            }}
          >
            <CalendarRange size={17} strokeWidth={1.5} color="var(--vermilion-ink)" aria-hidden="true" />
            <span>
              Trọng tâm năm {focusYear} ({yearCanChi} · {nominalAge} tuổi Âm)
            </span>
          </h3>
          <p style={{ margin: 0, fontSize: '0.96875rem', lineHeight: 1.65, color: 'var(--ink-secondary)' }}>
            Lưu Niên đi qua cung{' '}
            <strong style={{ color: 'var(--ink-deep)' }}>
              {luuNienPalace?.palaceName ?? 'Mệnh'} ({luuNienPalace?.branchVi ?? menhPalace.branchVi})
            </strong>
            {daiHanPalace ? (
              <>
                , song hành cùng Đại Hạn tại cung{' '}
                <strong>
                  {daiHanPalace.palaceName} ({daiHanPalace.daiHanStartAge}–{daiHanPalace.daiHanEndAge} tuổi)
                </strong>
              </>
            ) : null}
            . Bốn chuyển hóa trọng tâm trong năm: <strong>{sihuaText}</strong>.
            {temporal.migration?.isSignificantMigration ? (
              <>
                {' '}
                Đang sinh sống cách nơi sinh khoảng{' '}
                <strong>{Math.round(temporal.migration.distanceMeters / 1000)} km</strong>, nên môi trường mới tác
                động thêm vào cung <strong>{palaces[temporal.migration.palaceBranch]?.palaceName}</strong>.
              </>
            ) : null}
          </p>
        </article>
      </div>
    </section>
  );
}
