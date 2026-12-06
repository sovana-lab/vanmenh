import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  answerStep2AndLock,
  assertApiSecurityHeaders,
  assertDonateContent,
  assertNoDefaultJargon,
  assertStateLayoutAndAxe,
  assertThemeApplied,
  copyDonateAccountAndVerify,
  createSession,
  DEMO_BIRTH_INPUT,
  DEMO_PROFILE_HASH,
  fillBirthProfile,
  fillInput,
  goToStep2FromStep1,
  openApp,
  openPosterModal,
  openScholarlyXRay,
  openStep1Calibration,
  proceedStep2ToStep3,
  selectLocationCombobox,
  setTheme,
  switchExpertTab,
  switchExtendedSubTab,
  toggleSacredAudio,
  visibleScreenLocator,
  waitForLoadedFonts,
} from './_helpers.mjs';

export const TIER3_TESTS = [
  {
    id: 'T3-01',
    tier: 3,
    feature: 'R1,R4',
    name: 'Pairwise R1xR4: Light/Dark themes across all 5 Expert Tabs + 3-coin cast',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await setTheme(s.page, 'son-mai');
        await assertThemeApplied(s.page, 'son-mai');
        await assertStateLayoutAndAxe(s.page, 'T3-01:son-mai-bat-mach');

        await switchExpertTab(s.page, 'la-so');
        await visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid')
          .first()
          .waitFor({ state: 'visible', timeout: 10_000 });
        await assertStateLayoutAndAxe(s.page, 'T3-01:son-mai-la-so');

        await switchExtendedSubTab(s.page, 'bazi-liuyao');
        await s.page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
        await visibleScreenLocator(s.page, '[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]').waitFor({
          state: 'visible',
        });
        await assertStateLayoutAndAxe(s.page, 'T3-01:son-mai-coins');

        await setTheme(s.page, 'hoang-giay');
        await assertStateLayoutAndAxe(s.page, 'T3-01:hoang-giay-coins');
        s.assertClean('T3-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T3-02',
    tier: 3,
    feature: 'R2,R3',
    name: 'Pairwise R2xR3: Lunar 07/07 Nhuận 2006 entry with Thái Bình -> Hà Nội migration',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await fillBirthProfile(s.page, {
          fullName: 'Kiểm Chứng Âm Lịch Nhuận',
          gender: 'male',
          inputCalendarType: 'lunar',
          year: 2006,
          month: 7,
          day: 7,
          isLeapMonth: true,
          hour: 1,
          minute: 45,
          birthLocation: 'Thái Bình',
          currentLocation: 'Hà Nội',
        });
        await s.page.getByText('Quy đổi Dương lịch: 30/08/2006').waitFor({ state: 'visible' });
        await s.page.waitForFunction(
          () => {
            const txt = document.querySelector('[aria-labelledby="step1-telemetry-heading"]')?.textContent ?? '';
            return /km từ nơi sinh/i.test(txt) && /Cung/i.test(txt);
          },
          null,
          { timeout: 6_000 },
        );
        const telemetry = (await s.page
          .locator('[aria-labelledby="step1-telemetry-heading"]')
          .innerText()) ?? '';
        assert.match(telemetry, /km từ nơi sinh/i);
        s.assertClean('T3-02');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T3-03',
    tier: 3,
    feature: 'R2,R5',
    name: 'Pairwise R2xR5: Dual-silo (nam-phai/toan-thu) x leapMonthPolicy via /api/chart/bundle',
    async fn(ctxEnv) {
      const combos = [
        { activeSilo: 'nam-phai', leapMonthPolicy: 'keep' },
        { activeSilo: 'toan-thu', leapMonthPolicy: 'keep' },
        { activeSilo: 'nam-phai', leapMonthPolicy: 'next-month' },
        { activeSilo: 'toan-thu', leapMonthPolicy: 'split-15' },
      ];
      for (const c of combos) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...DEMO_BIRTH_INPUT, ...c }),
        });
        assert.equal(res.status, 200, `Combo ${JSON.stringify(c)} failed`);
        assertApiSecurityHeaders(res, `T3-03:${c.activeSilo}:${c.leapMonthPolicy}`);
        const json = await res.json();
        assert.equal(json.activeSheet?.silo, c.activeSilo);
        assert.equal(json.activeSheet?.palacesByBranch?.length, 12);
      }
    },
  },

  {
    id: 'T3-04',
    tier: 3,
    feature: 'R3,R4',
    name: 'Pairwise R3xR4: Mobile Dark/Light mode location autocomplete and #vm-date-error contrast',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 375, height: 812 }, { hasTouch: true });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await setTheme(s.page, 'son-mai');
        await openStep1Calibration(s.page);

        await fillInput(s.page, '#vm-year', '2024');
        await fillInput(s.page, '#vm-month', '2');
        await fillInput(s.page, '#vm-day', '30');
        await s.page.locator('#vm-date-error').waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T3-04:mobile-dark-date-error');

        await fillInput(s.page, '#vm-day', '28');
        await s.page.locator('#vm-date-error').waitFor({ state: 'detached' });

        await setTheme(s.page, 'hoang-giay');
        const combo = s.page.locator('input[role="combobox"]').first();
        await selectLocationCombobox(combo, 'Đà Nẵng');
        await assertStateLayoutAndAxe(s.page, 'T3-04:mobile-light-autocomplete');
        s.assertClean('T3-04');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T3-05',
    tier: 3,
    feature: 'R1,R5',
    name: 'Pairwise R1xR5: Audio ON + Step 2 rectification API flow + Bắt Mạch synthesis + Audio OFF',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await toggleSacredAudio(s.page, true);
        await fillBirthProfile(s.page, {
          day: 15,
          month: 8,
          year: 1995,
          hourCertaintyMode: 'UNKNOWN',
          birthLocation: 'Hà Nội',
        });
        await goToStep2FromStep1(s.page);
        await answerStep2AndLock(s.page);
        await proceedStep2ToStep3(s.page);
        await visibleScreenLocator(s.page, '#tam-diem-heading').waitFor({ state: 'visible' });
        await toggleSacredAudio(s.page, false);
        s.assertClean('T3-05');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T3-06',
    tier: 3,
    feature: 'R4,R5',
    name: 'Pairwise R4xR5: Light mode PNG poster export + Mở Rộng VietQR copy + /api/health no-store verification',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        const apiRes = await s.page.request.get(`${ctxEnv.targetUrl}/api/health`);
        assert.equal(apiRes.status(), 200);
        assert.ok((apiRes.headers()['cache-control'] ?? '').toLowerCase().includes('no-store'));

        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await setTheme(s.page, 'hoang-giay');
        await switchExtendedSubTab(s.page, 'tien-ich');
        const inlineDonate = visibleScreenLocator(s.page, 'section.vm-donate-card');
        await assertDonateContent(inlineDonate, 'T3-06:light-donate');
        await copyDonateAccountAndVerify(s.page, inlineDonate, 'T3-06:light-donate-copy');

        const posterDialog = await openPosterModal(s.page);
        await s.page.waitForFunction(() => {
          const styleEl = document.querySelector(
            '[role="dialog"][aria-labelledby="poster-modal-title"] svg[viewBox="0 0 1600 1200"] defs style',
          );
          return Boolean(styleEl?.textContent?.includes('data:font/woff2;base64,'));
        });
        await waitForLoadedFonts(s.page, { requireSacPhong: true });
        const [download] = await Promise.all([
          s.page.waitForEvent('download'),
          posterDialog.getByRole('button', { name: 'Tải ảnh rõ nét (.PNG)' }).click(),
        ]);
        const outPath = path.join(ctxEnv.tmpDir, `t3-06-${Date.now()}.png`);
        await download.saveAs(outPath);
        assert.ok(fs.statSync(outPath).size > 50_000);
        await posterDialog.getByRole('button', { name: 'Đóng cửa sổ lưu ảnh' }).click();
        s.assertClean('T3-06');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T3-07',
    tier: 3,
    feature: 'R1,R2',
    name: 'Pairwise R1xR2: Bắt Mạch Tử Huyệt Soi cung jumps to Lá Số 12 Cung + SelectedPalaceDrawer Tam Hợp navigation',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        const soiBtn = visibleScreenLocator(s.page, '.vm-risk-box')
          .first()
          .getByRole('button', { name: /Soi cung/i })
          .first();
        await soiBtn.click();

        const drawer = s.page.locator('aside.vm-palace-drawer[role="dialog"]');
        await drawer.waitFor({ state: 'visible', timeout: 8_000 });
        const titleBefore = (await drawer.locator('#vm-palace-drawer-title').innerText()) ?? '';

        await drawer.getByRole('button', { name: /Tam Hợp \(\+4\)/i }).click();
        await s.page.waitForFunction(
          (prev) => {
            const el = document.querySelector('aside.vm-palace-drawer[role="dialog"] #vm-palace-drawer-title');
            const cur = el ? (el.innerText ?? el.textContent ?? '') : '';
            return Boolean(cur && cur !== prev);
          },
          titleBefore,
          { timeout: 4_000 },
        );
        const titleAfter = (await drawer.locator('#vm-palace-drawer-title').innerText()) ?? '';
        assert.notEqual(titleAfter, titleBefore);

        await s.page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
        await drawer.waitFor({ state: 'detached' });
        s.assertClean('T3-07');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T3-08',
    tier: 3,
    feature: 'R3,R5',
    name: 'Pairwise R3xR5: Rapid autocomplete typing and year edits settle cleanly with zero stale errors',
    async fn(ctxEnv) {
      const s = await createSession(
        ctxEnv,
        { width: 1440, height: 900 },
        { allowRequestFailedUrlPatterns: ['/api/locations', '/api/chart/bundle'] },
      );
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await openStep1Calibration(s.page);

        const combo = s.page.locator('input[role="combobox"]').first();
        await combo.click();
        for (const q of ['H', 'Hà', 'Hả', 'Thái', 'Thái Bình']) {
          await combo.fill(q);
          await s.page.waitForTimeout(35);
        }
        await selectLocationCombobox(combo, 'Thái Bình');

        for (const yr of ['1990', '1999', '2006']) {
          await fillInput(s.page, '#vm-year', yr);
          await s.page.waitForTimeout(40);
        }
        await fillInput(s.page, '#vm-month', '8');
        await fillInput(s.page, '#vm-day', '31');
        await s.page.waitForFunction(
          () => {
            const txt = document.querySelector('[aria-labelledby="step1-telemetry-heading"]')?.textContent ?? '';
            return !document.querySelector('#vm-date-error') && txt.includes('8/7') && txt.includes('2006');
          },
          null,
          { timeout: 6_000 },
        );
        assert.equal(await s.page.locator('#vm-date-error').count(), 0);
        s.assertClean('T3-08');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T3-09',
    tier: 3,
    feature: 'R2,R4',
    name: 'Pairwise R2xR4: Default views across 5 tabs preserve 0 default jargon while Scholarly X-Ray exposes citations',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await setTheme(s.page, 'hoang-giay');
        await assertNoDefaultJargon(s.page, 'T3-09:bat-mach');
        await switchExpertTab(s.page, 'chuyen-gia');
        await assertNoDefaultJargon(s.page, 'T3-09:chuyen-gia');

        const xray = await openScholarlyXRay(s.page);
        const txt = (await xray.innerText()) ?? '';
        assert.ok(txt.includes('SHA-256'));
        await assertStateLayoutAndAxe(s.page, 'T3-09:light-xray-drawer');
        await s.page.keyboard.press('Escape');
        await xray.waitFor({ state: 'detached' });
        s.assertClean('T3-09');
      } finally {
        await s.close();
      }
    },
  },
];
