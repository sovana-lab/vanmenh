import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  assertApiSecurityHeaders,
  assertBuiltBundleSecurity,
  assertStateLayoutAndAxe,
  CHI_LEAK_REGEX,
  closeChartCustomize,
  createSession,
  DEMO_BIRTH_INPUT,
  DEMO_PROFILE_HASH,
  fillInput,
  openApp,
  openChartCustomize,
  openScholarlyXRay,
  switchExpertTab,
  switchExtendedSubTab,
  visibleScreenLocator,
} from './_helpers.mjs';

/**
 * V2 Cloud Loop Opaque-Box Specification Suite (`ROADMAP_V2_CLOUD_LOOP.md` V2-M1..V2-M6).
 * Strictly gated behind `--v2` (NOT executed during default V1 `pnpm test:e2e`).
 * Every check asserts concrete V2 `PROJECT.md` Interface Contracts so none pass vacuously on V1.
 */
export const V2_TESTS = [
  // =========================================================================
  // V2-M1: Bắc Phái Phi Tinh Silo & 6 Canh Tứ Hóa + Tự Hóa Ly Tâm/Hướng Tâm
  // =========================================================================
  {
    id: 'V2-M1-01',
    tier: 1,
    feature: 'R2',
    milestone: 'm1',
    name: '[V2-M1] bac-phai-phi-tinh exposes 12x12 phiCungMatrix, LY_TAM/HUONG_TAM & Lai Nhân Cung without regressing nam-phai/toan-thu',
    async fn(ctxEnv) {
      const [npRes, ttRes, bpRes] = await Promise.all([
        fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...DEMO_BIRTH_INPUT, activeSilo: 'nam-phai' }),
        }),
        fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...DEMO_BIRTH_INPUT, activeSilo: 'toan-thu' }),
        }),
        fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...DEMO_BIRTH_INPUT, activeSilo: 'bac-phai-phi-tinh' }),
        }),
      ]);
      assert.equal(npRes.status, 200);
      assert.equal(ttRes.status, 200);
      assert.equal(bpRes.status, 200);
      assertApiSecurityHeaders(bpRes, 'V2-M1-01:bac-phai-phi-tinh');

      const [np, tt, bp] = await Promise.all([npRes.json(), ttRes.json(), bpRes.json()]);
      assert.equal(np.activeSheet?.silo, 'nam-phai');
      assert.equal(np.activeSheet?.palacesByBranch?.length, 12);
      assert.match(np.chartSha256 ?? '', /^[a-f0-9]{64}$/);
      assert.equal(tt.activeSheet?.silo, 'toan-thu');
      assert.equal(tt.activeSheet?.palacesByBranch?.length, 12);
      assert.match(tt.chartSha256 ?? '', /^[a-f0-9]{64}$/);

      assert.equal(bp.activeSheet?.silo, 'bac-phai-phi-tinh');
      assert.equal(bp.activeSheet?.palacesByBranch?.length, 12);

      // Explicit V2-M1 Interface Contract fields (`PROJECT.md` §Interface Contracts 1)
      assert.ok(
        Array.isArray(bp.activeSheet?.phiCungMatrix) && bp.activeSheet.phiCungMatrix.length === 12,
        'Missing 12x12 phiCungMatrix on bac-phai-phi-tinh activeSheet',
      );
      const bpSheetJson = JSON.stringify(bp.activeSheet);
      assert.match(
        bpSheetJson,
        /\b(LY_TAM|HUONG_TAM|SONG_TU_HOA)\b/,
        'Missing LY_TAM / HUONG_TAM / SONG_TU_HOA classification on bac-phai-phi-tinh sheet',
      );
      const lnc = bp.activeSheet?.laiNhanCung;
      assert.ok(
        lnc &&
          typeof lnc.palaceGroup === 'string' &&
          lnc.palaceGroup.length > 0 &&
          Array.isArray(lnc.flights) &&
          typeof lnc.isTuHoaOnLaiNhan === 'boolean',
        'Missing expanded Lai Nhân Cung (palaceGroup, flights, isTuHoaOnLaiNhan) on bac-phai-phi-tinh sheet',
      );

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExpertTab(s.page, 'la-so');
        const screenGrid = visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid').first();
        await screenGrid.waitFor({ state: 'visible', timeout: 10_000 });
        const customSheet = await openChartCustomize(s.page);
        const siloGroup = customSheet.locator('[aria-label="Chọn trường phái Tử Vi"]').first();
        const bpBtn = siloGroup.getByRole('button', { name: /Bắc Phái/i }).first();
        assert.ok((await bpBtn.count()) > 0, 'Missing Bắc Phái silo button in UI');
        await bpBtn.click();
        await s.page.waitForFunction(() => window.location.hash.includes('silo=bac-phai-phi-tinh'));
        await closeChartCustomize(s.page);
        await screenGrid.waitFor({ state: 'visible' });
        const gridText = (await screenGrid.innerText()) ?? '';
        assert.match(gridText, /Bắc Phái|Phi Tinh|Lai Nhân/i, 'Expected Bắc Phái overlay in .laso-grid');
        await assertStateLayoutAndAxe(s.page, 'V2-M1-01:bac-phai-ui');
        s.assertClean('V2-M1-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'V2-M1-02',
    tier: 2,
    feature: 'R2',
    milestone: 'm1',
    name: '[V2-M1] 6 Canh Tứ Hóa variants yield distinct transforms and reject invalid silo/variant with 400',
    async fn(ctxEnv) {
      const variants = [
        'default',
        'duong-vu-am-dong',
        'duong-vu-dong-am',
        'duong-vu-phu-dong',
        'duong-vu-phu-tuong',
        'duong-vu-dong-tuong',
      ];
      const signatures = new Set();
      for (const gengSihuaVariant of variants) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            ...DEMO_BIRTH_INPUT,
            year: 2000, // Canh Thìn year triggers Canh Tứ Hóa variant
            month: 5,
            day: 15,
            activeSilo: 'bac-phai-phi-tinh',
            gengSihuaVariant,
          }),
        });
        assert.equal(res.status, 200, `Variant ${gengSihuaVariant} failed`);
        const json = await res.json();
        assert.match(json.chartSha256 ?? '', /^[a-f0-9]{64}$/);
        assert.equal(json.activeSheet?.silo, 'bac-phai-phi-tinh');
        signatures.add(
          JSON.stringify({
            chartSha256: json.chartSha256,
            phiCungMatrix: json.activeSheet?.phiCungMatrix ?? null,
            palacesByBranch: json.activeSheet?.palacesByBranch ?? null,
          }),
        );
      }
      assert.ok(
        signatures.size >= 5,
        `Expected >= 5 distinct Phi Tinh / Tứ Hóa transforms across 6 Canh Tứ Hóa variants, got ${signatures.size}`,
      );

      const badSilo = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, activeSilo: 'unknown-silo' }),
      });
      assert.equal(badSilo.status, 400, 'Expected 400 for unsupported activeSilo');
      assertApiSecurityHeaders(badSilo, 'V2-M1-02:badSilo');

      const badVariant = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...DEMO_BIRTH_INPUT,
          activeSilo: 'bac-phai-phi-tinh',
          gengSihuaVariant: 'invalid-canh-variant',
        }),
      });
      assert.equal(badVariant.status, 400, 'Expected 400 for unsupported gengSihuaVariant');
      assertApiSecurityHeaders(badVariant, 'V2-M1-02:badVariant');
    },
  },

  // =========================================================================
  // V2-M2: Classical Bát Tự & Lục Hào Deepening
  // =========================================================================
  {
    id: 'V2-M2-01',
    tier: 1,
    feature: 'R2',
    milestone: 'm2',
    name: '[V2-M2] Bát Tự 10 Đại Vận/Lưu Niên/Interactions/Dụng Thần synthesis & Lục Hào spirit roles surface in API & UI',
    async fn(ctxEnv) {
      const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...DEMO_BIRTH_INPUT,
          targetYear: 2026,
          customCoinLines: [7, 8, 9, 6, 7, 8],
        }),
      });
      assert.equal(res.status, 200);
      const bundle = await res.json();

      // Explicit V2-M2 BaziChartIR contract fields (`PROJECT.md` §Interface Contracts 1)
      const daiVanCycles = bundle.bazi?.daiVan ?? bundle.bazi?.daiVanList;
      assert.ok(
        Array.isArray(daiVanCycles) && daiVanCycles.length >= 10,
        `Expected >= 10 Bát Tự Đại Vận cycles (100y), got ${daiVanCycles?.length ?? 0}`,
      );
      const luuNguyet = bundle.bazi?.luuNien?.luuNguyet ?? bundle.bazi?.luuNguyet;
      assert.ok(
        bundle.bazi?.luuNien && Array.isArray(luuNguyet) && luuNguyet.length === 12,
        'Expected Bát Tự luuNien and 12 luuNguyet entries for targetYear',
      );
      assert.ok(
        bundle.bazi?.interactions &&
          (Array.isArray(bundle.bazi.interactions)
            ? bundle.bazi.interactions.length > 0
            : Object.keys(bundle.bazi.interactions).length > 0),
        'Missing V2-M2 Bát Tự stem/branch interactions',
      );
      assert.ok(bundle.bazi?.dungThanSynthesis, 'Missing V2-M2 unified Bát Tự dungThanSynthesis');

      // Explicit V2-M2 LiuyaoChartIR contract fields (`PROJECT.md` §Interface Contracts 1)
      assert.ok(bundle.liuyao?.dungThan, 'Missing V2-M2 Lục Hào dungThan');
      assert.ok(bundle.liuyao?.nguyenThan, 'Missing V2-M2 Lục Hào nguyenThan');
      assert.ok(bundle.liuyao?.kyThan, 'Missing V2-M2 Lục Hào kyThan');
      assert.ok(bundle.liuyao?.cuuThan, 'Missing V2-M2 Lục Hào cuuThan');
      const liuyaoText = JSON.stringify(bundle.liuyao);
      assert.match(
        liuyaoText,
        /tuanKhongKind|seasonStrength|Hóa Tiến|Hóa Thoái|Hồi Đầu|ungKy/i,
        'Missing V2-M2 Lục Hào seasonStrength / TuanKhong / transformation / Ứng Kỳ diagnostics',
      );

      for (const focusRelative of ['Thê Tài', 'Quan Quỷ']) {
        const focusRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            ...DEMO_BIRTH_INPUT,
            targetYear: 2026,
            customCoinLines: [7, 8, 9, 6, 7, 8],
            focusRelative,
          }),
        });
        assert.equal(focusRes.status, 200, `POST /api/chart/bundle failed for focusRelative=${focusRelative}`);
        const focusBundle = await focusRes.json();
        const dungThanJson = JSON.stringify(focusBundle.liuyao?.dungThan ?? null);
        assert.ok(
          focusBundle.liuyao?.dungThan && dungThanJson.includes(focusRelative),
          `Expected liuyao.dungThan to match focusRelative='${focusRelative}', got ${dungThanJson}`,
        );
      }

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExtendedSubTab(s.page, 'bazi-liuyao');
        await s.page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
        await visibleScreenLocator(s.page, '[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]').waitFor({
          state: 'visible',
        });

        assert.ok(
          (await visibleScreenLocator(s.page, '[aria-label="Chu kỳ Đại Vận Bát Tự"] > *').count()) >= 10,
          'Expected >= 10 Đại Vận cycles rendered in Bát Tự timeline strip',
        );
        const baziText =
          (await visibleScreenLocator(s.page, 'section[aria-labelledby="bazi-card-heading"]').innerText()) ?? '';
        assert.match(baziText, /Lục Hợp|Lục Xung|Tam Hợp|Tam Hội|Tam Hình|Lục Hại|Tương Phá|Cách Cục/i);
        assert.match(baziText, /Dụng Thần/i);
        const liuyaoSectionText =
          (await visibleScreenLocator(s.page, 'section[aria-labelledby="liuyao-drawer-heading"]').innerText()) ??
          '';
        assert.match(liuyaoSectionText, /Dụng Thần/i, 'Missing V2-M2 Lục Hào Dụng Thần in Lục Hào section');
        assert.match(liuyaoSectionText, /Nguyên Thần/i, 'Missing V2-M2 Lục Hào Nguyên Thần in Lục Hào section');
        assert.match(
          liuyaoSectionText,
          /Kỵ Thần|Cừu Thần/i,
          'Missing V2-M2 Lục Hào Kỵ Thần / Cừu Thần in Lục Hào section',
        );
        await assertStateLayoutAndAxe(s.page, 'V2-M2-01:bazi-liuyao-v2');
        s.assertClean('V2-M2-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'V2-M2-02',
    tier: 2,
    feature: 'R1,R4',
    milestone: 'm2',
    name: '[V2-M2] Deep Bát Tự (10 cycles) & Lục Hào 6-line table maintain 0px overflow & 0 Axe AA on 375x812 and 1440x900',
    async fn(ctxEnv) {
      for (const vp of [
        { width: 375, height: 812 },
        { width: 1440, height: 900 },
      ]) {
        const s = await createSession(ctxEnv, vp, { hasTouch: vp.width < 500 });
        try {
          await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
          await switchExtendedSubTab(s.page, 'bazi-liuyao');
          assert.ok(
            (await visibleScreenLocator(s.page, '[aria-label="Chu kỳ Đại Vận Bát Tự"] > *').count()) >= 10,
            `${vp.width}px: Expected >= 10 Đại Vận cycles in Bát Tự`,
          );
          await s.page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
          const liuyaoTable = visibleScreenLocator(
            s.page,
            '[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]',
          );
          await liuyaoTable.waitFor({ state: 'visible' });
          assert.equal(await liuyaoTable.locator('tbody tr').count(), 6);
          const liuyaoSectionText =
            (await visibleScreenLocator(
              s.page,
              'section[aria-labelledby="liuyao-drawer-heading"]',
            ).innerText()) ?? '';
          assert.match(
            liuyaoSectionText,
            /Nguyên Thần/i,
            'Missing V2-M2 Lục Hào Nguyên Thần badge in Lục Hào section',
          );
          assert.match(
            liuyaoSectionText,
            /Kỵ Thần|Cừu Thần/i,
            'Missing V2-M2 Lục Hào Kỵ Thần / Cừu Thần badge in Lục Hào section',
          );
          await assertStateLayoutAndAxe(s.page, `V2-M2-02:${vp.width}x${vp.height}`);
          s.assertClean(`V2-M2-02:${vp.width}`);
        } finally {
          await s.close();
        }
      }
    },
  },

  // =========================================================================
  // V2-M3: Personalized Trạch Nhật (Electional Engine + /api/trach-nhat + UI)
  // =========================================================================
  {
    id: 'V2-M3-01',
    tier: 1,
    feature: 'R2,R5',
    milestone: 'm3',
    name: '[V2-M3] POST /api/trach-nhat scores 12 Trực, 28 Tú, Hoàng/Hắc Đạo, sha256 & personal birth clash filter',
    async fn(ctxEnv) {
      const res = await fetch(`${ctxEnv.targetUrl}/api/trach-nhat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: DEMO_BIRTH_INPUT,
          startDate: '2026-06-01',
          endDate: '2026-06-14',
          activity: 'khai-truong',
        }),
      });
      assert.equal(res.status, 200, 'Expected HTTP 200 from POST /api/trach-nhat');
      assertApiSecurityHeaders(res, 'V2-M3-01:/api/trach-nhat');
      const rawText = await res.text();
      assert.equal(rawText.includes('VM-CT-') || rawText.includes('VM-PT-'), false, '/api/trach-nhat leaked internal rule ID');
      const json = JSON.parse(rawText);
      assert.match(json.sha256 ?? '', /^[a-f0-9]{64}$/, 'Missing deterministic sha256 on /api/trach-nhat report');

      const days = Array.isArray(json.days) ? json.days : json.items;
      assert.ok(Array.isArray(days) && days.length === 14, 'Expected 14 scored days for 2026-06-01..2026-06-14');
      for (const day of days) {
        assert.ok(day.truc12 || day.truc, 'Missing 12 Trực field on day entry');
        assert.ok(day.tu28 || day.tu, 'Missing 28 Tú field on day entry');
        assert.ok(
          typeof day.hoangDaoDay === 'boolean' || /Hoàng Đạo|Hắc Đạo/i.test(JSON.stringify(day)),
          'Missing Hoàng/Hắc Đạo day classification',
        );
        assert.ok(
          Array.isArray(day.hoangDaoHours) && day.hoangDaoHours.length >= 6,
          'Missing hourly Hoàng Đạo windows',
        );
        assert.ok(typeof day.score === 'number' && day.score >= 0 && day.score <= 100, `Invalid day score: ${day.score}`);
        assert.ok(Array.isArray(day.clashReasons), 'Missing clashReasons array');
        assert.ok(Array.isArray(day.auspiciousReasons), 'Missing auspiciousReasons array');
      }

      // A 14-day window traverses all 12 Earthly Branches -> personal year/day branch clash MUST trigger on >=1 day
      assert.ok(
        days.some((d) => d.clashReasons.length > 0),
        'Expected personal birth-clash filter to flag >=1 clashing day across 14 consecutive branches',
      );
    },
  },

  {
    id: 'V2-M3-02',
    tier: 2,
    feature: 'R5',
    milestone: 'm3',
    name: '[V2-M3] POST /api/trach-nhat enforces bounded date range (400), control chars (400), 405, and 413 limits',
    async fn(ctxEnv) {
      const getRes = await fetch(`${ctxEnv.targetUrl}/api/trach-nhat`, { method: 'GET' });
      assert.equal(getRes.status, 405);
      assertApiSecurityHeaders(getRes, 'V2-M3-02:405');

      const hugeRangeRes = await fetch(`${ctxEnv.targetUrl}/api/trach-nhat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: DEMO_BIRTH_INPUT,
          startDate: '2026-01-01',
          endDate: '2028-01-01',
          activity: 'khai-truong',
        }),
      });
      assert.equal(hugeRangeRes.status, 400, 'Expected 400 for oversized date range');
      assertApiSecurityHeaders(hugeRangeRes, 'V2-M3-02:hugeRange');

      const reversedRangeRes = await fetch(`${ctxEnv.targetUrl}/api/trach-nhat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: DEMO_BIRTH_INPUT,
          startDate: '2026-06-14',
          endDate: '2026-06-01',
          activity: 'khai-truong',
        }),
      });
      assert.equal(reversedRangeRes.status, 400, 'Expected 400 for endDate < startDate');

      const ctrlRes = await fetch(`${ctxEnv.targetUrl}/api/trach-nhat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: DEMO_BIRTH_INPUT,
          startDate: '2026-06-01',
          endDate: '2026-06-07',
          activity: 'khai\u0000truong',
        }),
      });
      assert.equal(ctrlRes.status, 400, 'Expected 400 for control characters in activity');

      const bigRes = await fetch(`${ctxEnv.targetUrl}/api/trach-nhat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: { ...DEMO_BIRTH_INPUT, name: 'X'.repeat(40_000) },
          startDate: '2026-06-01',
          endDate: '2026-06-07',
          activity: 'khai-truong',
        }),
      });
      assert.equal(bigRes.status, 413);
      assertApiSecurityHeaders(bigRes, 'V2-M3-02:413');
    },
  },

  {
    id: 'V2-M3-03',
    tier: 4,
    feature: 'R1,R3,R4',
    milestone: 'm3',
    name: '[V2-M3] Chọn Ngày Tốt UI renders cleanly on 375x812 & 1440x900 with >= 43.5px targets and 0 Axe AA',
    async fn(ctxEnv) {
      for (const vp of [
        { width: 375, height: 812 },
        { width: 1440, height: 900 },
      ]) {
        const s = await createSession(ctxEnv, vp, { hasTouch: vp.width < 500 });
        try {
          await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
          const topTab = s.page.locator('nav.vm-expert-tabs [role="tab"]').filter({ hasText: /Chọn Ngày Tốt|Trạch Nhật/i }).first();
          if ((await topTab.count()) > 0) {
            await topTab.click();
          } else {
            await switchExpertTab(s.page, 'mo-rong');
            const subTabOrBtn = s.page
              .locator('[role="tablist"][aria-label="Công cụ chuyên sâu và tiện ích"] [role="tab"], [role="tablist"][aria-label="Công cụ mở rộng"] [role="tab"], main#top button')
              .filter({ hasText: /Chọn Ngày Tốt|Trạch Nhật/i })
              .first();
            assert.ok((await subTabOrBtn.count()) > 0, 'Missing Chọn Ngày Tốt UI tab/panel entry in Step 3 or Công Cụ');
            await subTabOrBtn.click();
          }
          await s.page.waitForFunction(
            () => {
              const containers = Array.from(
                document.querySelectorAll('main#top [role="tabpanel"], main#top section'),
              ).filter((el) => {
                if (
                  el.closest(
                    'nav.vm-expert-tabs, [role="tablist"], [data-testid="print-full-dossier"], .vm-print-dossier',
                  )
                ) {
                  return false;
                }
                const rect = el.getBoundingClientRect();
                if (rect.height <= 0 || rect.width <= 0) return false;
                for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
                  const cs = window.getComputedStyle(cur);
                  if (cs.display === 'none' || cs.visibility === 'hidden') return false;
                }
                return true;
              });
              return containers.some((el) => {
                const clone = el.cloneNode(true);
                if (clone instanceof Element) {
                  clone
                    .querySelectorAll('nav.vm-expert-tabs, [role="tablist"], [role="tab"]')
                    .forEach((t) => t.remove());
                }
                return /12 Trực|Hoàng Đạo|28 Tú/i.test(clone.textContent ?? '');
              });
            },
            null,
            { timeout: 8_000 },
          );
          await assertStateLayoutAndAxe(s.page, `V2-M3-03:${vp.width}`);
          s.assertClean(`V2-M3-03:${vp.width}`);
        } finally {
          await s.close();
        }
      }
    },
  },

  // =========================================================================
  // V2-M4: KB 1,500+ Rules & 96-Question Age-Tiered Rectification Bank
  // =========================================================================
  {
    id: 'V2-M4-01',
    tier: 1,
    feature: 'R2,R5',
    milestone: 'm4',
    name: '[V2-M4] Scaled KB (>=1,500 rules across 12 palaces) & >=96 rectification questions surface cleanly',
    async fn(ctxEnv) {
      const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(DEMO_BIRTH_INPUT),
      });
      assert.equal(res.status, 200);
      const bundle = await res.json();
      assert.ok(
        bundle.totalKbRulesLoaded >= 1500,
        `Expected totalKbRulesLoaded >= 1500, got ${bundle.totalKbRulesLoaded}`,
      );
      assert.ok(
        bundle.totalQuestionsLoaded >= 96,
        `Expected totalQuestionsLoaded >= 96, got ${bundle.totalQuestionsLoaded}`,
      );
      const allChips = [
        ...(bundle.allProvenanceChips ?? []),
        ...((bundle.domainSections ?? []).flatMap((sec) => sec.items ?? [])),
      ];
      const domains = new Set(allChips.map((c) => c.domain).filter(Boolean));
      for (const newDomain of ['huynh_de', 'tu_tuc', 'no_boc', 'phu_mau']) {
        assert.ok(
          domains.has(newDomain),
          `Expected V2-M4 scaled KB provenance coverage for newly expanded domain '${newDomain}'`,
        );
      }
      const crossSiloChips = allChips.filter(
        (c) =>
          c.silo === 'cross' ||
          /^KBR-CR-/i.test(c.nodeId ?? '') ||
          /Tử Vi × Bát Tự|Song Kiếm Hợp Bích|Giao Thoa Cảnh Báo/i.test(`${c.badgeText ?? ''} ${c.claimVi ?? ''}`),
      );
      assert.ok(
        crossSiloChips.length >= 1,
        'Expected >= 1 cat4_cross_silo (Tử Vi × Bát Tự / silo=cross) rule in bundle allProvenanceChips or domainSections',
      );
      if (!ctxEnv.isLiveUrl && !ctxEnv.skipBundle) {
        assertBuiltBundleSecurity();
      }
    },
  },

  {
    id: 'V2-M4-02',
    tier: 2,
    feature: 'R2,R4',
    milestone: 'm4',
    name: '[V2-M4] Age-tiered rectification cohorts (<25, 25-40, >40) keep 0 Địa Chi leaks and X-Ray surfaces rarity %',
    async fn(ctxEnv) {
      const bundleRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(DEMO_BIRTH_INPUT),
      });
      assert.equal(bundleRes.status, 200);
      const bundle = await bundleRes.json();
      assert.ok(
        bundle.totalQuestionsLoaded >= 96,
        `Expected /api/chart/bundle totalQuestionsLoaded >= 96, got ${bundle.totalQuestionsLoaded}`,
      );

      const firstQuestionIds = [];
      for (const year of [2006, 1995, 1975]) {
        const initRes = await fetch(`${ctxEnv.targetUrl}/api/rectification/init`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            birthInput: { ...DEMO_BIRTH_INPUT, year, birthTimeMode: 'UNKNOWN' },
          }),
        });
        assert.equal(initRes.status, 200);
        const initRaw = await initRes.text();
        assert.equal(initRaw.includes('compiledBank'), false);
        assert.equal(initRaw.includes('questionsBank'), false);
        assert.equal(initRaw.includes('likelihoodMatrixMicro'), false);
        const initJson = JSON.parse(initRaw);

        const allQuestions = [
          ...(initJson.nextQuestion ? [initJson.nextQuestion] : []),
          ...(Array.isArray(initJson.questions) ? initJson.questions : []),
        ];
        assert.ok(allQuestions.length >= 1, `No rectification questions returned for birth year ${year}`);
        for (const q of allQuestions) {
          const prompt = q?.promptVi ?? '';
          assert.ok(prompt.length > 5, `Empty question prompt for birth year ${year}`);
          assert.equal(
            CHI_LEAK_REGEX.test(prompt),
            false,
            `Rectification prompt leaked Địa Chi for birth year ${year}: ${prompt}`,
          );
          for (const opt of q?.options ?? []) {
            assert.equal(
              CHI_LEAK_REGEX.test(opt?.labelVi ?? ''),
              false,
              `Rectification option leaked Địa Chi for birth year ${year}: ${opt?.labelVi}`,
            );
          }
        }
        firstQuestionIds.push(initJson.nextQuestion?.id ?? allQuestions[0]?.id);
      }
      assert.ok(
        new Set(firstQuestionIds).size >= 2,
        `Expected distinct age-stratified first questions across <25, 25-40, >40 cohorts, got [${firstQuestionIds.join(', ')}]`,
      );

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        const xray = await openScholarlyXRay(s.page);
        const ruleArticles = xray.locator('section[aria-labelledby="xray-classics-heading"] article');
        assert.ok((await ruleArticles.count()) >= 1, 'Expected rule-level <article> cards in ScholarlyXRayDrawer');
        const articleTexts = await ruleArticles.allInnerTexts();
        const rarityArticles = articleTexts.filter(
          (txt) => /\d+\.\d{3}%/.test(txt) && /(Độ hiếm thực nghiệm|\bbps\b)/i.test(txt),
        );
        assert.ok(
          rarityArticles.length >= 1,
          'ScholarlyXRayDrawer missing rule-level empirical rarity % badge/tag inside rule <article> entries',
        );
        await assertStateLayoutAndAxe(s.page, 'V2-M4-02:xray-rarity');
        await s.page.keyboard.press('Escape');
        await xray.waitFor({ state: 'detached' });
        s.assertClean('V2-M4-02');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // V2-M5: 100-Year Đại Vận Scrubber, 3-Mode Hợp Bàn, Lục Hào Journal
  // =========================================================================
  {
    id: 'V2-M5-01',
    tier: 1,
    feature: 'R1,R2',
    milestone: 'm5',
    name: '[V2-M5] Interactive 100-year (10-cycle) Đại Vận scrubber shifts active ĐV.Mệnh overlay on 4x4 sheet',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExpertTab(s.page, 'la-so');
        await visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid')
          .first()
          .waitFor({ state: 'visible', timeout: 10_000 });

        const customSheet = await openChartCustomize(s.page);
        await customSheet.getByRole('button', { name: /Thanh 10 Đại Vận \(100 năm\)/i }).click();
        await customSheet.getByRole('button', { name: /Hiện ĐV\.Mệnh/i }).click();
        await closeChartCustomize(s.page);

        await s.page
          .waitForFunction(
            () => {
              const isVisibleScreen = (el) => {
                if (!el || el.closest('[data-testid="print-full-dossier"], .vm-print-dossier')) return false;
                const rect = el.getBoundingClientRect();
                if (rect.height <= 0 || rect.width <= 0) return false;
                for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
                  const cs = window.getComputedStyle(cur);
                  if (cs.display === 'none' || cs.visibility === 'hidden') return false;
                }
                return true;
              };
              const btns = Array.from(
                document.querySelectorAll(
                  '[aria-label*="Đại Vận" i] button, [aria-label*="Đại Vận" i] [role="tab"]',
                ),
              ).filter(isVisibleScreen);
              if (btns.length >= 10) return true;
              const selects = Array.from(
                document.querySelectorAll('select[aria-label*="Đại Vận" i]'),
              ).filter(isVisibleScreen);
              return selects.some((sel) => sel.querySelectorAll('option').length >= 10);
            },
            null,
            { timeout: 1_500 },
          )
          .catch(() => {});

        const scrubberBtns = visibleScreenLocator(
          s.page,
          '[aria-label*="Đại Vận" i] button, [aria-label*="Đại Vận" i] [role="tab"]',
        );
        const scrubberSelect = visibleScreenLocator(s.page, 'select[aria-label*="Đại Vận" i]');
        const btnCount = await scrubberBtns.count();
        const selectOptionCount =
          (await scrubberSelect.count()) > 0 ? await scrubberSelect.first().locator('option').count() : 0;
        assert.ok(
          btnCount >= 10 || selectOptionCount >= 10,
          `Expected 10-decade (100y) interactive Đại Vận scrubber controls, got btns=${btnCount}, options=${selectOptionCount}`,
        );

        const getActiveDvMenhPalace = () =>
          visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid')
            .first()
            .locator('.laso-palace', { hasText: 'ĐV.Mệnh' })
            .first()
            .innerText()
            .catch(() => '');
        const beforeDvMenh = await getActiveDvMenhPalace();
        assert.ok(beforeDvMenh.includes('ĐV.Mệnh'), 'Expected initial ĐV.Mệnh tag on 4x4 sheet');

        if (btnCount >= 10) {
          await scrubberBtns.nth(4).click();
        } else {
          const val = await scrubberSelect.first().locator('option').nth(4).getAttribute('value');
          await scrubberSelect.first().selectOption(val ?? '');
        }
        await s.page.waitForFunction(
          (prev) => {
            const isVisible = (el) => {
              if (!el || el.closest('[data-testid="print-full-dossier"], .vm-print-dossier')) return false;
              const rect = el.getBoundingClientRect();
              if (rect.height <= 0 || rect.width <= 0) return false;
              for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
                const cs = window.getComputedStyle(cur);
                if (cs.display === 'none' || cs.visibility === 'hidden') return false;
              }
              return true;
            };
            const root = Array.from(
              document.querySelectorAll('.laso-sheet-wrap .laso-grid, .laso-grid'),
            ).find(isVisible);
            if (!root) return false;
            const cells = Array.from(root.querySelectorAll('.laso-palace'));
            const activeCell = cells.find((c) => (c.innerText ?? c.textContent ?? '').includes('ĐV.Mệnh'));
            const cur = activeCell ? (activeCell.innerText ?? activeCell.textContent ?? '') : '';
            return Boolean(cur && cur !== prev);
          },
          beforeDvMenh,
          { timeout: 4_000 },
        );
        const afterDvMenh = await getActiveDvMenhPalace();
        assert.notEqual(afterDvMenh, beforeDvMenh, 'Expected Đại Vận scrubber to move ĐV.Mệnh to another palace');
        await assertStateLayoutAndAxe(s.page, 'V2-M5-01:dai-van-scrubber');
        s.assertClean('V2-M5-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'V2-M5-02',
    tier: 1,
    feature: 'R2,R5',
    milestone: 'm5',
    name: '[V2-M5] 3-Mode Hợp Bàn includes CHA_ME_CON_CAI across /api/hop-ban and HopBanModal UI',
    async fn(ctxEnv) {
      const res = await fetch(`${ctxEnv.targetUrl}/api/hop-ban`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'CHA_ME_CON_CAI',
          personA: { ...DEMO_BIRTH_INPUT, year: 1978, name: 'Phụ Huynh' },
          personB: { ...DEMO_BIRTH_INPUT, year: 2006, name: 'Con' },
          activeSilo: 'nam-phai',
          targetYear: 2026,
        }),
      });
      assert.equal(res.status, 200);
      assertApiSecurityHeaders(res, 'V2-M5-02:/api/hop-ban');
      const report = await res.json();
      const parentChildEval =
        report.chaMeConCai ??
        report.parentChild ??
        (report.mode === 'CHA_ME_CON_CAI' ? report.evaluation ?? report.activeEvaluation : null);
      assert.ok(
        parentChildEval &&
          typeof parentChildEval.totalScore === 'number' &&
          parentChildEval.totalScore >= 15 &&
          parentChildEval.totalScore <= 99 &&
          parentChildEval.pillars?.length === 5,
        'Missing CHA_ME_CON_CAI 5-pillar evaluation in /api/hop-ban',
      );

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await s.page.getByRole('button', { name: 'Hợp bàn 2 lá số' }).click();
        await s.page.getByTestId('run-hopban-btn').click();
        await s.page.getByTestId('hopban-report-view').waitFor({ state: 'visible', timeout: 10_000 });
        const parentTab = s.page
          .locator('[role="tablist"][aria-label="Chọn góc nhìn Hợp bàn"] [role="tab"]')
          .filter({ hasText: /Cha mẹ|Con cái|Phụ mẫu|Tử tức/i })
          .first();
        assert.ok((await parentTab.count()) > 0, 'Missing 3rd Hợp Bàn tab: Cha mẹ – Con cái');
        await parentTab.click();
        assert.equal(await parentTab.getAttribute('aria-selected'), 'true');
        await assertStateLayoutAndAxe(s.page, 'V2-M5-02:hopban-3mode');
        s.assertClean('V2-M5-02');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'V2-M5-03',
    tier: 2,
    feature: 'R3,R4,R5',
    milestone: 'm5',
    name: '[V2-M5] Lục Hào Journal persists casts + notes in localStorage, exports JSON, and rejects/sanitizes malformed/XSS imports',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExtendedSubTab(s.page, 'bazi-liuyao');
        await fillInput(s.page, '#liuyao-question-input', 'Kiểm chứng lưu nhật ký quẻ');
        await s.page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
        const saveBtn = s.page.getByRole('button', { name: /Lưu quẻ|Lưu nhật ký|Lưu vào nhật ký/i }).first();
        assert.ok((await saveBtn.count()) > 0, 'Missing Lục Hào Journal save button');
        await saveBtn.click();

        const noteField = visibleScreenLocator(
          s.page,
          'textarea[aria-label*="ghi chú" i], input[aria-label*="ghi chú" i], textarea[placeholder*="ghi chú" i], input[placeholder*="ghi chú" i]',
        ).first();
        assert.ok((await noteField.count()) > 0, 'Missing Lục Hào Journal outcome note field');
        await noteField.fill('Kết quả nghiệm lý sau 1 tháng: thuận lợi.');
        const saveNoteBtn = s.page.getByRole('button', { name: /Lưu ghi chú|Cập nhật/i }).first();
        if ((await saveNoteBtn.count()) > 0) {
          await saveNoteBtn.click();
        }

        await s.page.reload({ waitUntil: 'networkidle' });
        await switchExtendedSubTab(s.page, 'bazi-liuyao');
        const mainTextAfterReload = (await s.page.locator('main#top').innerText()) ?? '';
        assert.ok(
          mainTextAfterReload.includes('Kiểm chứng lưu nhật ký quẻ'),
          'Expected Lục Hào journal question to persist across reload',
        );
        assert.ok(
          mainTextAfterReload.includes('Kết quả nghiệm lý sau 1 tháng: thuận lợi.'),
          'Expected Lục Hào outcome note to persist across reload',
        );

        // JSON Export verification
        const exportBtn = s.page.getByRole('button', { name: /Xuất JSON|Tải nhật ký/i }).first();
        assert.ok((await exportBtn.count()) > 0, 'Missing Lục Hào Journal JSON export button');
        const [dl] = await Promise.all([
          s.page.waitForEvent('download', { timeout: 5_000 }),
          exportBtn.click(),
        ]);
        const dlPath = await dl.path();
        assert.ok(dlPath, 'Expected JSON download file from Lục Hào Journal export');
        const exportedJson = JSON.parse(fs.readFileSync(dlPath, 'utf8'));
        assert.ok(
          JSON.stringify(exportedJson).includes('Kiểm chứng lưu nhật ký quẻ'),
          'Exported JSON missing saved Lục Hào entry',
        );

        // XSS & Malformed JSON Import rejection/sanitization (test XSS cleanly before malformed alert)
        const fileInput = s.page.locator('input[type="file"][accept*="json" i], input[type="file"]').first();
        assert.ok((await fileInput.count()) > 0, 'Missing JSON import file input for Lục Hào Journal');
        await s.page.evaluate(() => {
          window.__xssJournal = false;
        });
        await fileInput.setInputFiles({
          name: 'xss.json',
          mimeType: 'application/json',
          buffer: Buffer.from(
            JSON.stringify([
              {
                id: 'xss-probe',
                question: '<img src=x onerror="window.__xssJournal=true">',
                note: '<script>window.__xssJournal=true</script>',
                lines: [7, 8, 9, 7, 8, 7],
                createdAt: '2026-06-01T00:00:00Z',
              },
            ]),
            'utf8',
          ),
        });
        await s.page.waitForFunction(
          () => {
            const hasAlert = Array.from(document.querySelectorAll('[role="alert"]')).some((el) => {
              if (el.closest('[data-testid="print-full-dossier"], .vm-print-dossier')) return false;
              if (el.getBoundingClientRect().height <= 0) return false;
              for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
                const cs = window.getComputedStyle(cur);
                if (cs.display === 'none' || cs.visibility === 'hidden') return false;
              }
              return true;
            });
            const mainText = document.querySelector('main#top')?.textContent ?? '';
            const hasEscaped =
              mainText.includes('<script>window.__xssJournal=true</script>') ||
              mainText.includes('<img src=x onerror="window.__xssJournal=true">');
            return hasAlert || hasEscaped;
          },
          null,
          { timeout: 4_000 },
        );
        assert.equal(
          await s.page.evaluate(() => window.__xssJournal),
          false,
          'XSS payload executed during Lục Hào Journal JSON import',
        );
        assert.equal(
          await s.page.locator('main#top script, main#top img[onerror]').count(),
          0,
          'Unsanitized XSS DOM node injected during Lục Hào Journal JSON import',
        );

        if (await visibleScreenLocator(s.page, '[role="alert"]').count()) {
          await s.page.reload({ waitUntil: 'networkidle' });
          await switchExtendedSubTab(s.page, 'bazi-liuyao');
        }
        const malformedInput = s.page.locator('input[type="file"][accept*="json" i], input[type="file"]').first();
        await malformedInput.setInputFiles({
          name: 'malformed.json',
          mimeType: 'application/json',
          buffer: Buffer.from('{bad-json', 'utf8'),
        });
        await visibleScreenLocator(s.page, '[role="alert"]').first().waitFor({ state: 'visible', timeout: 4_000 });

        await assertStateLayoutAndAxe(s.page, 'V2-M5-03:liuyao-journal');
        s.assertClean('V2-M5-03');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // V2-M6: Offline-First PWA & Multi-Page Archival Print Dossier
  // =========================================================================
  {
    id: 'V2-M6-01',
    tier: 1,
    feature: 'R4,R5',
    milestone: 'm6',
    name: '[V2-M6] PWA manifest.webmanifest & sw.js serve cleanly and register active Service Worker with 0 errors',
    async fn(ctxEnv) {
      const manifestRes = await fetch(`${ctxEnv.targetUrl}/manifest.webmanifest`);
      assert.equal(manifestRes.status, 200);
      assert.ok((manifestRes.headers.get('content-type') ?? '').includes('json'));
      const manifest = await manifestRes.json();
      assert.ok(manifest.name && Array.isArray(manifest.icons) && manifest.icons.length >= 1);

      const swRes = await fetch(`${ctxEnv.targetUrl}/sw.js`);
      assert.equal(swRes.status, 200);
      assert.ok((swRes.headers.get('content-type') ?? '').includes('javascript'));

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        const regOk = await s.page.evaluate(async () => {
          if (!('serviceWorker' in navigator)) return false;
          const regs = await navigator.serviceWorker.getRegistrations();
          if (regs.length === 0) return false;
          const reg = await Promise.race([
            navigator.serviceWorker.ready,
            new Promise((r) => setTimeout(() => r(null), 3000)),
          ]);
          return Boolean(reg?.active);
        });
        assert.equal(regOk, true, 'Expected active PWA Service Worker registration');
        s.assertClean('V2-M6-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'V2-M6-02',
    tier: 2,
    feature: 'R5',
    milestone: 'm6',
    name: '[V2-M6] Offline PWA mode renders cached shell gracefully while keeping /api/* strictly non-cached (no-store)',
    async fn(ctxEnv) {
      const swRes = await fetch(`${ctxEnv.targetUrl}/sw.js`);
      assert.equal(swRes.status, 200);
      assert.ok(
        (swRes.headers.get('content-type') ?? '').includes('javascript'),
        'Expected valid /sw.js script before offline PWA test',
      );
      const s = await createSession(
        ctxEnv,
        { width: 1440, height: 900 },
        {
          allowRequestFailedUrlPatterns: [
            '/api/health',
            '/api/chart/bundle',
            '/API/health',
            '/%61pi/health',
          ],
        },
      );
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        const ready = await s.page.evaluate(async () => {
          if (!('serviceWorker' in navigator)) return false;
          const reg = await Promise.race([
            navigator.serviceWorker.ready,
            new Promise((r) => setTimeout(() => r(null), 3000)),
          ]);
          return Boolean(reg?.active);
        });
        assert.equal(ready, true, 'Service Worker did not activate within 3s');

        // Navigate online to /skill.md (non-HTML discovery) and verify /index.html cache is NOT poisoned
        const skillNav = await s.page.goto(`${ctxEnv.targetUrl}/skill.md`, {
          waitUntil: 'domcontentloaded',
        });
        assert.equal(skillNav?.status(), 200);
        assert.ok(
          (skillNav?.headers()['content-type'] ?? '').includes('text/markdown'),
          'Expected /skill.md to serve text/markdown',
        );
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);

        // Probe encoded / case-variant API paths online and verify NONE enter Cache Storage
        const onlineCacheAudit = await s.page.evaluate(async () => {
          await fetch('/%61pi/health').catch(() => null);
          await fetch('/API/health').catch(() => null);
          const names = await caches.keys();
          const apiHits = [];
          let indexHtmlCt = '';
          let indexHasRoot = false;
          for (const n of names) {
            const c = await caches.open(n);
            const reqs = await c.keys();
            for (const r of reqs) {
              const p = decodeURIComponent(new URL(r.url).pathname).toLowerCase();
              if (p === '/api' || p.startsWith('/api/')) {
                apiHits.push(r.url);
              }
            }
            const idxRes = await c.match('/index.html');
            if (idxRes) {
              indexHtmlCt = idxRes.headers.get('content-type') || '';
              const body = await idxRes.clone().text();
              indexHasRoot = body.includes('<div id="root">');
            }
          }
          return { apiHits, indexHtmlCt, indexHasRoot };
        });
        assert.deepEqual(
          onlineCacheAudit.apiHits,
          [],
          `Service Worker illegally cached /api/* URLs: ${onlineCacheAudit.apiHits.join(', ')}`,
        );
        assert.ok(
          onlineCacheAudit.indexHtmlCt.toLowerCase().includes('text/html'),
          `Cached /index.html content-type poisoned after /skill.md navigation: ${onlineCacheAudit.indexHtmlCt}`,
        );
        assert.equal(
          onlineCacheAudit.indexHasRoot,
          true,
          'Cached /index.html lost <div id="root"> after /skill.md navigation',
        );
        s.assertClean('V2-M6-02:online');

        await s.context.setOffline(true);
        await s.page.reload({ waitUntil: 'domcontentloaded' });
        await s.page.locator('header.vm-clean-header').waitFor({ state: 'visible', timeout: 8_000 });

        const offlineApiProbe = await s.page.evaluate(async (birthBody) => {
          const results = {};
          for (const [k, url] of [
            ['health', '/api/health'],
            ['upperApi', '/API/health'],
            ['encodedApi', '/%61pi/health'],
          ]) {
            try {
              const r = await fetch(url);
              results[k] = { ok: r.ok, status: r.status };
            } catch (err) {
              results[k] = { ok: false, error: String(err) };
            }
          }
          try {
            const bRes = await fetch('/api/chart/bundle', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(birthBody),
            });
            results.bundle = { ok: bRes.ok, status: bRes.status };
          } catch (err) {
            results.bundle = { ok: false, error: String(err) };
          }
          return results;
        }, DEMO_BIRTH_INPUT);

        assert.equal(
          offlineApiProbe.health.ok,
          false,
          `Offline GET /api/health unexpectedly succeeded from cache: ${JSON.stringify(offlineApiProbe.health)}`,
        );
        assert.equal(
          offlineApiProbe.upperApi.ok,
          false,
          `Offline GET /API/health unexpectedly succeeded from cache: ${JSON.stringify(offlineApiProbe.upperApi)}`,
        );
        assert.equal(
          offlineApiProbe.encodedApi.ok,
          false,
          `Offline GET /%61pi/health unexpectedly succeeded from cache: ${JSON.stringify(offlineApiProbe.encodedApi)}`,
        );
        assert.equal(
          offlineApiProbe.bundle.ok,
          false,
          `Offline POST /api/chart/bundle unexpectedly succeeded from cache: ${JSON.stringify(offlineApiProbe.bundle)}`,
        );
      } finally {
        await s.context.setOffline(false);
        await s.close();
      }
    },
  },

  {
    id: 'V2-M6-03',
    tier: 3,
    feature: 'R1,R4',
    milestone: 'm6',
    name: '[V2-M6] Multi-page archival @media print exposes 12-palace grid, Bát Tự, and 6-chapter Handbook simultaneously',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        // Also verify Tab 5 (Chọn Ngày Tốt) stays completely hidden under @media print
        await switchExpertTab(s.page, 'Chọn Ngày Tốt');
        await s.page.locator('.vm-tn-form').waitFor({ state: 'visible', timeout: 8_000 });
        await s.page.emulateMedia({ media: 'print' });
        const printVisibility = await s.page.evaluate(() => {
          const isElementVisible = (el) => {
            if (!el) return false;
            for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
              const cs = window.getComputedStyle(cur);
              if (cs.display === 'none' || cs.visibility === 'hidden') return false;
            }
            return true;
          };
          const hasPrintLaso = Array.from(document.querySelectorAll('.laso-grid')).some(isElementVisible);
          const hasPrintBazi = Array.from(
            document.querySelectorAll('#bazi-card-heading, [aria-label="Bảng Tứ Trụ Bát Tự"]'),
          ).some(isElementVisible);
          const visibleChaptersCount = Array.from(
            document.querySelectorAll('article[id^="chapter-"], [data-testid="print-full-dossier"] [id^="chapter-"]'),
          ).filter(isElementVisible).length;
          const tabsHidden = !Array.from(document.querySelectorAll('.vm-expert-tabs-wrap')).some(isElementVisible);
          const trachNhatHidden = !Array.from(document.querySelectorAll('.vm-tn-form')).some(isElementVisible);
          return {
            hasPrintLaso,
            hasPrintBazi,
            visibleChaptersCount,
            tabsHidden,
            trachNhatHidden,
          };
        });
        assert.equal(printVisibility.hasPrintLaso, true, 'Expected 12-palace grid visibly rendered in print media');
        assert.equal(printVisibility.hasPrintBazi, true, 'Expected Bát Tự table/heading visibly rendered in print media');
        assert.ok(
          printVisibility.visibleChaptersCount >= 6,
          `Expected >= 6 visible handbook chapters in print media, got ${printVisibility.visibleChaptersCount}`,
        );
        assert.equal(printVisibility.tabsHidden, true, 'Expected interactive tab bar hidden in print media');
        assert.equal(printVisibility.trachNhatHidden, true, 'Expected TrachNhatTab form hidden in print media');

        // Switch to Dark theme (son-mai) and assert 0 Axe WCAG 2.1 AA violations in @media print!
        await s.page.emulateMedia({ media: 'screen' });
        await s.page.locator('[data-testid="global-theme-toggle"]').click();
        await s.page.waitForFunction(
          () => document.documentElement.getAttribute('data-theme') === 'son-mai',
          null,
          { timeout: 4_000 },
        );
        await s.page.emulateMedia({ media: 'print' });
        await assertStateLayoutAndAxe(s.page, 'V2-M6-03:dark-print', { checkTouchTargets: false });

        // Open UNKNOWN (INVARIANT_ONLY) profile and verify @media print hides 12-palace grid & hourPillar
        await s.page.emulateMedia({ media: 'screen' });
        const unknownHash =
          '#name=Test+Unknown&g=male&y=1991&m=5&d=29&h=15&min=15&calin=solar&hmode=UNKNOWN&twin=SANG&loc=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=0&step=3&realm=tu-vi';
        await openApp(s.page, `${ctxEnv.targetUrl}/${unknownHash}`);
        await s.page
          .locator('[data-testid="print-invariant-cover"]')
          .waitFor({ state: 'attached', timeout: 8_000 });
        await s.page.emulateMedia({ media: 'print' });
        const invPrint = await s.page.evaluate(() => {
          const isVisible = (el) => {
            if (!el) return false;
            for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
              const cs = window.getComputedStyle(cur);
              if (cs.display === 'none' || cs.visibility === 'hidden') return false;
            }
            return true;
          };
          const dossier = document.querySelector('[data-testid="print-full-dossier"]');
          return {
            hasCover: Boolean(document.querySelector('[data-testid="print-invariant-cover"]')),
            lasoCount: document.querySelectorAll('[data-testid="print-full-dossier"] .laso-grid').length,
            dossierVisible: isVisible(dossier),
            text: dossier?.textContent ?? '',
          };
        });
        assert.equal(invPrint.dossierVisible, true, 'Expected INVARIANT_ONLY print dossier visible');
        assert.equal(invPrint.hasCover, true, 'Expected INVARIANT_ONLY archival cover in print');
        assert.equal(invPrint.lasoCount, 0, 'INVARIANT_ONLY print leaked .laso-grid');
        assert.ok(invPrint.text.includes('Chưa rõ · Chưa khóa giờ'), 'Expected masked Trụ Giờ row in INVARIANT_ONLY print');
        assert.equal(/Giờ (Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)/.test(invPrint.text), false, 'INVARIANT_ONLY print leaked shichen branch');
        await assertStateLayoutAndAxe(s.page, 'V2-M6-03:invariant-dark-print', { checkTouchTargets: false });

        s.assertClean('V2-M6-03');
      } finally {
        await s.close();
      }
    },
  },
];
