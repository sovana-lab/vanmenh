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
  closeChartCustomize,
  createSession,
  DEMO_PROFILE_HASH,
  fillBirthProfile,
  fillInput,
  goToStep2FromStep1,
  goToStep3FromStep1Exact,
  openApp,
  openChartCustomize,
  openPosterModal,
  openScholarlyXRay,
  openShareAndCopyUrl,
  proceedStep2ToStep3,
  setTheme,
  switchExpertTab,
  switchExtendedSubTab,
  toggleSacredAudio,
  visibleScreenLocator,
  waitForLoadedFonts,
} from './_helpers.mjs';

export const TIER4_TESTS = [
  {
    id: 'T4-01',
    tier: 4,
    feature: 'R1,R2,R3,R4,R5',
    name: 'Full Demo Profile Journey (Nguyễn Thanh Thế 2006-08-31 01:45 Thái Bình -> Hà Nội) across 5 tabs, Q&A, Hợp Bàn & Poster',
    async fn(ctxEnv) {
      if (!ctxEnv.isLiveUrl && !ctxEnv.skipBundle) {
        assertBuiltBundleSecurity();
      }
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await waitForLoadedFonts(s.page);

        await visibleScreenLocator(s.page, '#tam-diem-heading').waitFor({ state: 'visible' });
        await assertNoDefaultJargon(s.page, 'T4-01:bat-mach');
        await toggleSacredAudio(s.page, true);

        // Toggle Dark Mode and check Lá Số 12 Cung + Chuyên Gia + Hỏi Chuyên Gia + Mở Rộng
        await setTheme(s.page, 'son-mai');
        await assertThemeApplied(s.page, 'son-mai');
        await assertStateLayoutAndAxe(s.page, 'T4-01:son-mai-bat-mach');

        await switchExpertTab(s.page, 'la-so');
        const screenGrid = visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid').first();
        await screenGrid.waitFor({ state: 'visible' });
        assert.equal(await screenGrid.locator('.laso-palace[role="button"]').count(), 12);
        const menhText = (await screenGrid.locator('.laso-palace.menh-palace').innerText()) ?? '';
        assert.ok(menhText.includes('Mùi'), `Expected Mệnh at Mùi, got '${menhText}'`);

        await switchExpertTab(s.page, 'chuyen-gia');
        assert.equal(await visibleScreenLocator(s.page, 'article[id^="chapter-"]').count(), 6);
        const xray = await openScholarlyXRay(s.page);
        assert.ok(((await xray.innerText()) ?? '').includes('SHA-256'));
        await s.page.keyboard.press('Escape');
        await xray.waitFor({ state: 'detached' });

        await switchExpertTab(s.page, 'hoi-chuyen-gia');
        await fillInput(s.page, '#vm-expert-question-input', 'Năm bao nhiêu tuổi phù hợp nên duyên vợ chồng?');
        await s.page.getByRole('button', { name: /Xem Chuyên Gia Luận/i }).click();
        await visibleScreenLocator(s.page, 'article.vm-qa-answer-sheet').waitFor({
          state: 'visible',
          timeout: 12_000,
        });

        await switchExtendedSubTab(s.page, 'bazi-liuyao');
        await s.page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
        await visibleScreenLocator(s.page, '[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]').waitFor({
          state: 'visible',
        });

        await switchExtendedSubTab(s.page, 'tien-ich');
        await assertDonateContent(s.page.locator('body'), 'T4-01:dark-pure-mit');

        // Hợp Bàn 2 lá số modal
        await s.page.getByRole('button', { name: 'Hợp bàn 2 lá số' }).click();
        await s.page.getByTestId('run-hopban-btn').click();
        await s.page.getByTestId('hopban-report-view').waitFor({ state: 'visible', timeout: 10_000 });
        await s.page.getByRole('button', { name: 'Đóng cửa sổ Hợp bàn' }).click();

        // Back to Light Mode & export 3200x2400 PNG Poster
        await setTheme(s.page, 'hoang-giay');
        await assertThemeApplied(s.page, 'hoang-giay');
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
    name: 'Mobile First-Time Visitor Journey (Hero -> Solar Entry -> Bắt Mạch -> MobilePalaceDeck -> Q&A -> Pure MIT)',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 375, height: 812 }, { hasTouch: true });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await waitForLoadedFonts(s.page);
        await assertStateLayoutAndAxe(s.page, 'T4-02:mobile-landing');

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
        await assertStateLayoutAndAxe(s.page, 'T4-02:mobile-step1');

        await goToStep3FromStep1Exact(s.page);
        await assertNoDefaultJargon(s.page, 'T4-02:mobile-bat-mach');
        await assertStateLayoutAndAxe(s.page, 'T4-02:mobile-bat-mach');

        await switchExpertTab(s.page, 'la-so');
        const mobileGrid = visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid').first();
        await mobileGrid.waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T4-02:mobile-la-so');
        await mobileGrid.locator('.laso-palace[role="button"]').first().click();
        const mobileDrawer = s.page.locator('aside.vm-palace-drawer[role="dialog"]');
        await mobileDrawer.waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T4-02:mobile-drawer');
        await s.page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
        await mobileDrawer.waitFor({ state: 'detached' });

        await switchExpertTab(s.page, 'hoi-chuyen-gia');
        await s.page.getByRole('button', { name: /Luận nhanh mục/i }).click();
        await visibleScreenLocator(s.page, 'article.vm-qa-answer-sheet').waitFor({
          state: 'visible',
          timeout: 12_000,
        });

        await switchExtendedSubTab(s.page, 'tien-ich');
        await assertDonateContent(s.page.locator('body'), 'T4-02:mobile-light-pure-mit');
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
    name: 'Unknown Birth Hour Blind Rectification -> Khắc I..XII -> Seal Lock -> Bắt Mạch Reading',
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
        await s.page.getByText('Hội tụ 12 Đèn Dầu Sinh Thần').waitFor({ state: 'visible' });

        const qText = (await s.page.locator('section[aria-labelledby="step2-question-heading"]').innerText()) ?? '';
        assert.equal(CHI_LEAK_REGEX.test(qText), false, 'Step 2 leaked Địa Chi');
        assert.equal(/\bSHANNON\b|\bbits\b/i.test(qText), false, 'Step 2 leaked SHANNON/bits');

        await answerStep2AndLock(s.page);
        await proceedStep2ToStep3(s.page);
        await visibleScreenLocator(s.page, '#tam-diem-heading').waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T4-03:post-rectification-bat-mach');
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

        await switchExpertTab(s.page, 'la-so');
        const sheet = await openChartCustomize(s.page);
        await sheet
          .locator('[aria-label="Chọn trường phái Tử Vi"]')
          .getByRole('button', { name: 'Đẩu Số Toàn Thư', exact: true })
          .click();
        await s.page.waitForFunction(() => window.location.hash.includes('silo=toan-thu'));
        await closeChartCustomize(s.page);

        const dialog = await openPosterModal(s.page);
        await s.page.waitForFunction(() => {
          const styleEl = document.querySelector(
            '[role="dialog"][aria-labelledby="poster-modal-title"] svg[viewBox="0 0 1600 1200"] defs style',
          );
          return Boolean(styleEl?.textContent?.includes('data:font/woff2;base64,'));
        });
        await waitForLoadedFonts(s.page, { requireSacPhong: true });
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

        await s.page.getByRole('button', { name: /Hồ sơ đã lưu \(/i }).click();
        const savedModal = s.page.locator('[role="dialog"][aria-labelledby="saved-profiles-title"]');
        await savedModal.waitFor({ state: 'visible' });
        assert.equal(await savedModal.locator('ul li').count(), 0);
        await savedModal.getByRole('button', { name: 'Lưu hồ sơ hiện tại' }).click();
        await savedModal.locator('ul li', { hasText: 'Phạm Bảo Anh' }).first().waitFor({ state: 'visible' });
        assert.equal(await savedModal.locator('ul li').count(), 1);
        await savedModal.getByRole('button', { name: 'Đóng sổ lưu hồ sơ' }).click();
        await savedModal.waitFor({ state: 'detached' });

        await s.page.reload({ waitUntil: 'networkidle' });
        await s.page.getByRole('button', { name: /Hồ sơ đã lưu \(1\)/i }).click();
        await savedModal.waitFor({ state: 'visible' });
        await savedModal.locator('ul li', { hasText: 'Phạm Bảo Anh' }).first().waitFor({ state: 'visible' });
        await savedModal.getByRole('button', { name: 'Đóng sổ lưu hồ sơ' }).click();
        await savedModal.waitFor({ state: 'detached' });

        const sharedUrl = await openShareAndCopyUrl(s.page, { maskName: true });
        assert.ok(sharedUrl.includes('mask=1'), `Expected mask=1 in shared URL '${sharedUrl}'`);
        assert.equal(sharedUrl.includes(encodeURIComponent('Phạm Bảo Anh')), false);

        const s2 = await createSession(ctxEnv, { width: 1440, height: 900 });
        try {
          await openApp(s2.page, sharedUrl);
          const barName = (await s2.page.locator('.vm-profile-bar-name').innerText()) ?? '';
          assert.ok(barName.includes('Ẩn danh'), `Expected 'Ẩn danh', got '${barName}'`);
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
    name: 'Full 10-API Contract, Security Headers, Negative Probes (400/405/413/429) & Bundle Isolation Smoke',
    async fn(ctxEnv) {
      if (!ctxEnv.isLiveUrl && !ctxEnv.skipBundle) {
        assertBuiltBundleSecurity();
      }
      await assertApiContractAndHeaders(ctxEnv.targetUrl, {
        testRateLimit: !ctxEnv.isLiveUrl || Boolean(ctxEnv.testRateLimit),
        isLiveUrl: ctxEnv.isLiveUrl,
      });
    },
  },

  {
    id: 'T4-07',
    tier: 4,
    feature: 'R5',
    name: 'AI Agent Discovery & Deterministic Oracle Journey (/skill.md -> /llms.txt -> /api/agent JSON & Markdown)',
    async fn(ctxEnv) {
      const skillText = await (await fetch(`${ctxEnv.targetUrl}/skill.md`)).text();
      assert.ok(skillText.includes('action: "chart"') || skillText.includes('"action": "chart"'));

      const llmsText = await (await fetch(`${ctxEnv.targetUrl}/llms.txt`)).text();
      assert.ok(llmsText.includes('/api/agent'));

      const res1 = await fetch(`${ctxEnv.targetUrl}/api/agent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'chart',
          name: 'MoltSage-Agent',
          createdAt: '2026-02-01T08:30:00Z',
          targetYear: 2026,
        }),
      });
      assert.equal(res1.status, 200);
      const raw1 = await res1.text();
      assert.ok(Buffer.byteLength(raw1, 'utf8') < 12_000);
      const data1 = JSON.parse(raw1);

      const res2 = await fetch(`${ctxEnv.targetUrl}/api/agent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'chart',
          name: 'MoltSage-Agent',
          createdAt: '2026-02-01T08:30:00Z',
          targetYear: 2026,
        }),
      });
      const data2 = await res2.json();
      assert.equal(data2.verification?.chartSha256, data1.verification?.chartSha256);

      const synRes = await fetch(`${ctxEnv.targetUrl}/api/agent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'text/markdown' },
        body: JSON.stringify({
          action: 'synastry',
          agentA: { name: 'Alpha', createdAt: '2026-01-15T10:00:00Z' },
          agentB: { name: 'Beta', createdAt: '2026-02-10T18:45:00Z' },
          format: 'markdown',
        }),
      });
      assert.equal(synRes.status, 200);
      assert.ok((synRes.headers.get('content-type') ?? '').includes('text/markdown'));
      assert.ok((await synRes.text()).includes('SHA-256'));
    },
  },
];
