import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  answerStep2AndLock,
  assertApiContractAndHeaders,
  assertBuiltBundleSecurity,
  assertDonateContent,
  assertNoDefaultJargon,
  assertStateLayoutAndAxe,
  assertThemeApplied,
  CHI_LEAK_REGEX,
  copyDonateAccountAndVerify,
  createSession,
  DEMO_PROFILE_HASH,
  fillBirthProfile,
  getVisibleDonateContainer,
  goToStep2FromStep1,
  goToStep3FromStep1Exact,
  openApp,
  proceedStep2ToStep3,
  setTheme,
  toggleSacredAudio,
  waitForLoadedFonts,
} from './_helpers.mjs';

export const TIER4_TESTS = [
  {
    id: 'T4-01',
    tier: 4,
    feature: 'R1,R2,R3,R4,R5',
    name: 'Full Demo Profile Journey (Nguyễn Thanh Thế 2006-08-31 01:45 Thái Bình -> Hà Nội)',
    async fn(ctxEnv) {
      if (!ctxEnv.isLiveUrl && !ctxEnv.skipBundle) {
        assertBuiltBundleSecurity();
      }
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await waitForLoadedFonts(s.page);

        const heading = (await s.page.locator('#sac-phong-palace-heading').innerText()) ?? '';
        assert.ok(heading.includes('Ất Mùi'), `Expected Mệnh Ất Mùi, got '${heading}'`);
        await assertNoDefaultJargon(s.page, 'T4-01:demo-default');

        // Audio toggle ON then OFF
        await toggleSacredAudio(s.page, true);

        // 3D ring sequential rotation
        const nextBtn = s.page.getByRole('button', {
          name: /Xoay sang lá kế tiếp trên Kim Sách 3D|Lá kế/i,
        }).first();
        await nextBtn.click();
        await s.page.waitForTimeout(200);
        await s.page.getByRole('button', {
          name: /Xoay sang lá trước trên Kim Sách 3D|Lá trước/i,
        }).first().click();
        await s.page.waitForTimeout(200);

        // Toggle Light Mode and check Step 3 + 12-Palace Grid + Bát Tự + Gieo Quẻ + Poster + VietQR
        await setTheme(s.page, 'hoang-giay');
        await assertThemeApplied(s.page, 'hoang-giay');
        await assertStateLayoutAndAxe(s.page, 'T4-01:light-step3');

        await s.page.getByRole('tab', { name: 'Lá số 12 cung' }).click();
        assert.equal(await s.page.locator('.laso-palace[role="button"]').count(), 12);

        await s.page.getByRole('button', { name: /Gieo Xu 3D/i }).click();
        await s.page.getByRole('button', { name: /Tung 3 Xu Cảnh Hưng 3D/i }).click();
        await s.page.locator('[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]').waitFor({ state: 'visible' });

        await s.page.getByRole('button', { name: /Về Sắc Phong Tử Vi/i }).click();
        await assertDonateContent(s.page.locator('section.vm-donate-card'), 'T4-01:light-donate');

        // Switch back to Dark Mode & export 3200x2400 PNG Poster
        await setTheme(s.page, 'son-mai');
        await assertThemeApplied(s.page, 'son-mai');
        await s.page.getByRole('button', { name: 'Lưu ảnh' }).first().click();
        const posterDialog = s.page.locator('[role="dialog"][aria-labelledby="poster-modal-title"]');
        await posterDialog.waitFor({ state: 'visible' });
        await s.page.waitForFunction(() => {
          const styleEl = document.querySelector('svg[viewBox="0 0 1600 1200"] defs style');
          return Boolean(styleEl?.textContent?.includes('data:font/woff2;base64,'));
        });
        const [download] = await Promise.all([
          s.page.waitForEvent('download'),
          posterDialog.getByRole('button', { name: 'Tải ảnh rõ nét (.PNG)' }).click(),
        ]);
        const pngPath = path.join(ctxEnv.tmpDir, `t4-01-${Date.now()}.png`);
        await download.saveAs(pngPath);
        const bytes = fs.readFileSync(pngPath);
        assert.equal(bytes.readUInt32BE(16), 3200);
        assert.equal(bytes.readUInt32BE(20), 2400);
        await posterDialog.getByRole('button', { name: 'Đóng cửa sổ lưu ảnh' }).click();

        await toggleSacredAudio(s.page, false);
        s.assertClean('T4-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T4-02',
    tier: 4,
    feature: 'R3,R4,R5',
    name: 'Mobile First-Time Visitor Journey (Threshold -> Solar Entry -> Light Mode -> Step 3 -> VietQR Copy)',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 375, height: 812 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await waitForLoadedFonts(s.page);
        await assertStateLayoutAndAxe(s.page, 'T4-02:mobile-threshold');

        await setTheme(s.page, 'hoang-giay');
        await assertThemeApplied(s.page, 'hoang-giay');

        await fillBirthProfile(s.page, {
          fullName: 'Khách Mới Di Động',
          gender: 'female',
          day: 12,
          month: 10,
          year: 1996,
          hour: 9,
          minute: 30,
          birthLocation: 'Hà Nội',
        });
        await assertStateLayoutAndAxe(s.page, 'T4-02:mobile-light-step1');

        await goToStep3FromStep1Exact(s.page);
        await assertNoDefaultJargon(s.page, 'T4-02:mobile-light-step3');
        await assertStateLayoutAndAxe(s.page, 'T4-02:mobile-light-step3');

        const donateContainer = await getVisibleDonateContainer(s.page);
        await assertDonateContent(donateContainer, 'T4-02:mobile-light-donate');
        await copyDonateAccountAndVerify(s.page, donateContainer, 'T4-02:mobile-light-copy');
        s.assertClean('T4-02');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T4-03',
    tier: 4,
    feature: 'R1,R2,R5',
    name: 'Unknown Birth Hour Blind Rectification -> 12 Oil Lamps -> Seal Lock -> Step 3',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await fillBirthProfile(s.page, {
          fullName: 'Người Quên Giờ Sinh',
          gender: 'male',
          day: 20,
          month: 5,
          year: 1990,
          hourCertaintyMode: 'UNKNOWN',
          birthLocation: 'Đà Nẵng',
        });
        await goToStep2FromStep1(s.page);
        await s.page.getByText('12 Đèn Dầu Sinh Thần 3D').waitFor({ state: 'visible' });

        const qText = (await s.page.locator('section[aria-labelledby="step2-question-heading"]').innerText()) ?? '';
        assert.equal(CHI_LEAK_REGEX.test(qText), false, 'Step 2 leaked Địa Chi');
        assert.equal(/\bSHANNON\b|\bbits\b/i.test(qText), false, 'Step 2 leaked SHANNON/bits');

        await answerStep2AndLock(s.page);
        await proceedStep2ToStep3(s.page);
        await s.page.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T4-03:post-rectification-step3');
        s.assertClean('T4-03');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T4-04',
    tier: 4,
    feature: 'R2,R3,R4',
    name: 'Lunar Leap-Month Elder Profile (27/02 Nhuận 1985 -> 16/04/1985) + Dual-Silo + Poster Export',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await fillBirthProfile(s.page, {
          fullName: 'Trần Thanh Nhã',
          gender: 'female',
          inputCalendarType: 'lunar',
          year: 1985,
          month: 2,
          day: 27,
          isLeapMonth: true,
          hour: 6,
          minute: 58,
          birthLocation: 'Thừa Thiên Huế',
        });
        await s.page.getByText('Quy đổi Dương lịch: 16/04/1985').waitFor({ state: 'visible' });
        await goToStep3FromStep1Exact(s.page);

        await s.page.getByRole('tab', { name: 'Lá số 12 cung' }).click();
        await s.page
          .locator('[aria-label="Chọn trường phái Tử Vi"]')
          .getByRole('button', { name: 'Đẩu Số Toàn Thư', exact: true })
          .click();
        await s.page.waitForFunction(() => window.location.hash.includes('silo=toan-thu'));

        await s.page.getByRole('button', { name: 'Lưu ảnh' }).first().click();
        const dialog = s.page.locator('[role="dialog"][aria-labelledby="poster-modal-title"]');
        await dialog.waitFor({ state: 'visible' });
        await s.page.waitForFunction(() => {
          const styleEl = document.querySelector('svg[viewBox="0 0 1600 1200"] defs style');
          return Boolean(styleEl?.textContent?.includes('data:font/woff2;base64,'));
        });
        const [download] = await Promise.all([
          s.page.waitForEvent('download'),
          dialog.getByRole('button', { name: 'Tải ảnh rõ nét (.PNG)' }).click(),
        ]);
        const pngPath = path.join(ctxEnv.tmpDir, `t4-04-${Date.now()}.png`);
        await download.saveAs(pngPath);
        const bytes = fs.readFileSync(pngPath);
        assert.equal(bytes.readUInt32BE(16), 3200);
        assert.equal(bytes.readUInt32BE(20), 2400);
        await dialog.getByRole('button', { name: 'Đóng cửa sổ lưu ảnh' }).click();
        s.assertClean('T4-04');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T4-05',
    tier: 4,
    feature: 'R3,R4,R5',
    name: 'Save Profile to localStorage, Generate Masked Privacy Share (#mask=1), and Reload Cleanly',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await fillBirthProfile(s.page, {
          fullName: 'Phạm Bảo Anh',
          gender: 'female',
          day: 9,
          month: 3,
          year: 1992,
          hour: 10,
          minute: 0,
          birthLocation: 'Hà Nội',
        });
        await goToStep3FromStep1Exact(s.page);

        await s.page.getByRole('button', { name: /Đã lưu \(/i }).click();
        await s.page.locator('#saved-profiles-title').waitFor({ state: 'visible' });
        await s.page.getByRole('button', { name: 'Lưu hồ sơ hiện tại' }).click();
        await s.page.getByText('Phạm Bảo Anh').first().waitFor({ state: 'visible' });
        await s.page.getByRole('button', { name: 'Đóng sổ lưu hồ sơ' }).click();

        await s.page.getByRole('button', { name: 'Chia sẻ' }).first().click();
        const popover = s.page.locator('#vm-share-popover[role="dialog"]');
        await popover.waitFor({ state: 'visible' });
        await popover.getByLabel('Ẩn họ tên thật khi chia sẻ').check();
        await popover.getByRole('button', { name: 'Sao chép link chia sẻ' }).click();

        const sharedUrl = await s.page.evaluate(() => window.location.href);
        assert.ok(sharedUrl.includes('mask=1'));
        assert.equal(sharedUrl.includes(encodeURIComponent('Phạm Bảo Anh')), false);

        const s2 = await createSession(ctxEnv, { width: 1440, height: 900 });
        try {
          await openApp(s2.page, sharedUrl);
          const heading = (await s2.page.locator('#signature-visual-heading').innerText()) ?? '';
          assert.ok(heading.includes('Ẩn danh'), `Expected 'Ẩn danh', got '${heading}'`);
          s2.assertClean('T4-05:masked-reload');
        } finally {
          await s2.close();
        }
        s.assertClean('T4-05');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T4-06',
    tier: 4,
    feature: 'R5',
    name: 'Full API Contract, Security Headers, Negative Probes (400/405/413/429) & Bundle Isolation Smoke',
    async fn(ctxEnv) {
      if (!ctxEnv.isLiveUrl && !ctxEnv.skipBundle) {
        assertBuiltBundleSecurity();
      }
      await assertApiContractAndHeaders(ctxEnv.targetUrl, {
        testRateLimit: !ctxEnv.isLiveUrl || Boolean(ctxEnv.testRateLimit),
      });
    },
  },
];
