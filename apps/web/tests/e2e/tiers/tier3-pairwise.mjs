import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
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
  answerStep2AndLock,
  openApp,
  openStep1Calibration,
  proceedStep2ToStep3,
  selectLocationCombobox,
  setTheme,
  toggleSacredAudio,
} from './_helpers.mjs';

const BRANCH_NAMES_VI = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ',
  'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
];

function extractBranch(text) {
  const m = /\((Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)\)/.exec(text || '');
  return m ? BRANCH_NAMES_VI.indexOf(m[1]) : -1;
}

export const TIER3_TESTS = [
  {
    id: 'T3-01',
    tier: 3,
    feature: 'R1,R4',
    name: 'Pairwise R1xR4: Light mode across 3D realms, Lá kế rotation, and 3-coin cast',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await setTheme(s.page, 'hoang-giay');
        await assertThemeApplied(s.page, 'hoang-giay');

        const nextBtn = s.page.getByRole('button', {
          name: /Xoay sang lá kế tiếp trên Kim Sách 3D|Lá kế/i,
        }).first();
        await nextBtn.click();
        await s.page.waitForTimeout(200);
        await assertStateLayoutAndAxe(s.page, 'T3-01:light-step3-tuvi');

        await s.page.getByRole('button', { name: /Gieo Xu 3D/i }).click();
        await s.page.getByRole('button', { name: /Tung 3 Xu Cảnh Hưng 3D/i }).click();
        await s.page.locator('[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]').waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T3-01:light-realm5-coins');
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
    name: 'Pairwise R3xR4: Mobile Light mode location autocomplete and #vm-date-error contrast',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 375, height: 812 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await setTheme(s.page, 'hoang-giay');
        await openStep1Calibration(s.page);

        await fillInput(s.page, '#vm-year', '2024');
        await fillInput(s.page, '#vm-month', '2');
        await fillInput(s.page, '#vm-day', '30');
        await s.page.locator('#vm-date-error').waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T3-04:mobile-light-date-error');

        await fillInput(s.page, '#vm-day', '28');
        await s.page.locator('#vm-date-error').waitFor({ state: 'detached' });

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
    name: 'Pairwise R1xR5: Audio ON + Step 2 rectification API flow + Step 3 Lá kế rotation',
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
        });
        await goToStep2FromStep1(s.page);
        await answerStep2AndLock(s.page);
        await proceedStep2ToStep3(s.page);

        const nextBtn = s.page.getByRole('button', {
          name: /Xoay sang lá kế tiếp trên Kim Sách 3D|Lá kế/i,
        }).first();
        await nextBtn.click();
        await s.page.waitForTimeout(200);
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
    name: 'Pairwise R4xR5: Light mode PNG poster export + VietQR copy + API no-store verification',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        const apiRes = await s.page.request.get(`${ctxEnv.targetUrl}/api/health`);
        assert.equal(apiRes.status(), 200);
        assert.ok(
          (apiRes.headers()['cache-control'] ?? '').toLowerCase().includes('no-store'),
          'Expected no-store on /api/health',
        );

        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await setTheme(s.page, 'hoang-giay');
        const inlineDonate = s.page.locator('section.vm-donate-card');
        await assertDonateContent(inlineDonate, 'T3-06:light-donate');
        await copyDonateAccountAndVerify(s.page, inlineDonate, 'T3-06:light-donate-copy');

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
    name: 'Pairwise R1xR2: 3D ring Lá kế syncs bidirectionally with 2D Topographic SVG and 12-palace grid',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        const anchorCard = s.page.locator('.vm-3d-viewport-anchor .vm-card').first();
        await anchorCard.waitFor({ state: 'visible' });

        await s.page.getByRole('button', {
          name: /Xoay sang lá kế tiếp trên Kim Sách 3D|Lá kế/i,
        }).first().click();
        await s.page.waitForTimeout(200);
        const branchAfterNext = extractBranch(await anchorCard.innerText());
        assert.ok(branchAfterNext >= 0);

        const topoSvg = s.page.locator('svg[viewBox="0 0 640 640"]');
        await topoSvg.waitFor({ state: 'visible' });
        const targetTopoNode = topoSvg.locator(`[role="button"][aria-label*="tại ${BRANCH_NAMES_VI[(branchAfterNext + 2) % 12]}"]`).first();
        await targetTopoNode.click();
        await s.page.waitForTimeout(150);
        const branchAfterTopo = extractBranch(await anchorCard.innerText());
        assert.equal(branchAfterTopo, (branchAfterNext + 2) % 12);

        await s.page.getByRole('tab', { name: 'Lá số 12 cung' }).click();
        const selectedGridText = (await s.page.locator('.laso-palace.selected').innerText()) ?? '';
        assert.ok(selectedGridText.includes(BRANCH_NAMES_VI[branchAfterTopo]));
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
    name: 'Pairwise R2xR4: Light mode preserves zero default jargon while Scholarly X-Ray exposes citations',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await setTheme(s.page, 'hoang-giay');
        await assertNoDefaultJargon(s.page, 'T3-09:light-default');

        await s.page
          .locator('main#top')
          .getByRole('button', { name: 'Kiểm chứng Học thuật & Cổ thư gốc' })
          .first()
          .click();
        const xray = s.page.locator('aside.vm-xray-drawer[role="dialog"]');
        await xray.waitFor({ state: 'visible' });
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
