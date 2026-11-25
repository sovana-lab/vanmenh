import { createHash } from 'node:crypto';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { AppErrorBoundary } from '../src/components/AppErrorBoundary';
import { buildPosterSvgMarkup } from '../src/components/RetinaPosterModal';
import {
  buildRectificationViewModel,
  computeFullWebBundle,
  ensureSovanaBrowserData,
  initWebRectificationState,
  preloadRectificationBank,
  preloadVanmenhKb,
  resolveRectificationBank,
  stepWebRectificationAnswer,
} from '../src/lib/engineBridge';
import { searchLocations, tryResolveLocation } from '../src/lib/locationSearch';
import { sha256Utf8Hex } from '../src/lib/sha256';
import { buildPlainTextDossier } from '../src/lib/textDossier';
import { DEMO_PRESETS, parseProfileFromUrl, serializeProfileToUrl } from '../src/lib/urlState';

describe('VẬN MỆNH Web Smoke & Integration Suite', () => {
  beforeAll(async () => {
    await ensureSovanaBrowserData();
    await Promise.all([preloadVanmenhKb(), preloadRectificationBank()]);
  });

  it('computes bit-exact pure-JS SHA-256 matching Node crypto on UTF-8 Vietnamese strings', () => {
    const samples = [
      '',
      'abc',
      'VẬN MỆNH — Đường vân của Thời gian & Tọa độ · Lịch pháp Thiên văn DE440s',
      '{"cucNameVi":"Thủy nhị cục","silo":"nam-phai","star":"Thái Âm"}',
    ];
    for (const text of samples) {
      const expected = createHash('sha256').update(text, 'utf8').digest('hex');
      expect(sha256Utf8Hex(text)).toBe(expected);
    }
  });

  it('searches across 63 legacy provinces, 34 post-2025 provinces, districts, historical names, and islands', () => {
    expect(tryResolveLocation('Sài Gòn')?.tzZone).toBe('VN_SOUTH_RVN');
    expect(tryResolveLocation('Hà Tây')?.province63Code).toBeTruthy();
    expect(tryResolveLocation('Hoàng Sa')?.matchedBy).toBe('special_zone');
    expect(tryResolveLocation('Quận Hoàn Kiếm, Hà Nội')?.matchedBy).toBe('district');

    const results = searchLocations('Da Nang', 5);
    expect(results.length).toBeGreaterThan(0);
  });

  it('evaluates all 3 reference profiles (1968 Sài Gòn UTC+8, 1985 Leap Boundary, 1996 Hà Nội -> TP.HCM Vincenty)', () => {
    // Profile 1: 1968 Sài Gòn 01:15 -> UTC+8 shifts True Solar Time back into Giờ Tý (branch 0)
    const p1 = DEMO_PRESETS[0]!.profile;
    const b1 = computeFullWebBundle(p1, null, null);
    expect(b1.temporal.timezone.utcOffsetSeconds).toBe(28_800);
    expect(b1.temporal.trueSolarTime.shichenBranch).toBe(0);
    expect(b1.activeSheet.palacesByBranch).toHaveLength(12);
    expect(b1.domainSections).toHaveLength(7);

    // Profile 2: 1985 Huế 16/04/1985 06:58 -> VN Leap Month 2 + Shichen Boundary Uncertainty
    const p2 = DEMO_PRESETS[1]!.profile;
    const b2 = computeFullWebBundle(p2, null, null);
    expect(b2.temporal.lunarActive.isLeapMonth).toBe(true);
    expect(b2.temporal.lunarCn.isLeapMonth).toBe(false);
    expect(b2.temporal.uncertainty.isShichenBoundaryAmbiguous).toBe(true);
    expect(b2.chartSha256).toMatch(/^[0-9a-f]{64}$/);

    // Profile 3: 1996 Hà Nội -> TP.HCM -> Significant Vincenty Geodesic Migration >= 1000 km
    const p3 = DEMO_PRESETS[2]!.profile;
    const b3 = computeFullWebBundle(p3, null, null);
    expect(b3.temporal.migration?.isSignificantMigration).toBe(true);
    expect((b3.temporal.migration?.distanceMeters ?? 0) / 1000).toBeGreaterThan(1000);
  });

  it('runs Bayesian birth-hour rectification step and generates Traditional/Topographic Poster SVGs + Plain-Text Dossier', async () => {
    const { loadVanmenhRulesLazy } = await import('@vanmenh/kb/lazy');
    const lazyRules = await loadVanmenhRulesLazy();
    expect(lazyRules.length).toBeGreaterThanOrEqual(550);
    expect(lazyRules.some((r) => r.hanziOriginal && r.hanViet && r.rarityPct !== undefined)).toBe(true);

    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = computeFullWebBundle(profile, null, null);
    const bank = resolveRectificationBank();
    expect(bank.length).toBeGreaterThanOrEqual(48);
    expect(bundle.totalKbRulesLoaded).toBeGreaterThanOrEqual(550);
    expect(bundle.totalQuestionsLoaded).toBeGreaterThanOrEqual(48);

    const enrichedChips = bundle.allProvenanceChips.filter(
      (c) => Boolean(c.hanziOriginal && c.hanViet && c.classicalStatus),
    );
    expect(enrichedChips.length).toBeGreaterThan(0);

    const p3Bundle = computeFullWebBundle(DEMO_PRESETS[2]!.profile, null, null);
    expect(
      p3Bundle.allProvenanceChips.some(
        (c) =>
          Boolean(c.hanziOriginal && c.hanViet && c.literalMeaningVi) &&
          typeof c.rarityPct === 'number' &&
          typeof c.frequencyBps === 'number' &&
          c.classicalStatus !== undefined,
      ),
    ).toBe(true);

    const st0 = initWebRectificationState(bundle.temporal, 58);
    const vm0 = buildRectificationViewModel(
      st0,
      st0.entropyMillibits,
      false,
      null,
      bundle.temporal.trueSolarTime.shichenBranch,
    );
    expect(vm0.nextQuestion).not.toBeNull();

    const q1 = vm0.nextQuestion!;
    const st1 = stepWebRectificationAnswer(st0, q1.id, q1.options[0]!.id);
    expect(st1.answers).toHaveLength(1);

    const posterSvg = buildPosterSvgMarkup(profile, bundle, '', {
      layout: 'traditional',
      maskIdentity: false,
    });
    expect(posterSvg).toContain('VẬN MỆNH — LÁ SỐ TỬ VI &amp; TỨ TRỤ CÁ NHÂN');
    expect(posterSvg).toContain('LÁ SỐ TỬ VI 12 CUNG');
    expect(posterSvg).toContain(profile.fullName);

    const maskedTopographicSvg = buildPosterSvgMarkup(profile, bundle, '', {
      layout: 'topographic',
      maskIdentity: true,
    });
    expect(maskedTopographicSvg).toContain('BIỂU ĐỒ 12 CUNG &amp; TỨ TRỤ');
    expect(maskedTopographicSvg).toContain('Hồ Sơ Ẩn Danh');
    expect(maskedTopographicSvg).toContain('Đã ẩn theo chế độ riêng tư');
    expect(maskedTopographicSvg).not.toContain(profile.fullName);

    const dossier = buildPlainTextDossier(profile, bundle, vm0);
    expect(dossier).toContain(bundle.chartSha256);
    expect(dossier).toContain(profile.fullName);

    const maskedDossier = buildPlainTextDossier(profile, bundle, vm0, { maskIdentity: true });
    expect(maskedDossier.toLowerCase()).toContain('ẩn danh');
    expect(maskedDossier).not.toContain(profile.fullName);

    const url = serializeProfileToUrl(profile, 3, { realm: 'tu-vi' });
    expect(url).toContain('#');
    expect(url).not.toContain('ly=1968');
    const parsed = parseProfileFromUrl(new URL(url).hash);
    expect(parsed?.step).toBe(3);
    expect(parsed?.realm).toBe('tu-vi');
    expect(parsed?.profile.birthLocation).toBe('Sài Gòn');
  });

  it('renders full <App /> cleanly on zero-form Sảnh Thiên Thời 3D threshold without runtime errors', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('VẬN MỆNH');
    expect(html).toContain('Tĩnh Thất Quan Tượng');
    expect(html).toContain('Khai Mở Mệnh Bàn');
    expect(html).not.toContain('DE440s');
    expect(html).toContain('Sài Gòn 1968');
  });

  it('renders archival <AppErrorBoundary /> fallback cleanly on initialization or runtime failure', () => {
    const html = renderToStaticMarkup(
      <AppErrorBoundary initialError={new Error('Simulated ephemeris failure')}>
        <div>Hidden content</div>
      </AppErrorBoundary>,
    );
    expect(html).toContain('Không thể hiển thị lá số tại phiên này');
    expect(html).toContain('Khôi phục phiên làm việc');
    expect(html).toContain('Tải lại toàn trang');
    expect(html).toContain('Simulated ephemeris failure');
    expect(html).not.toContain('Hidden content');
  });
});
