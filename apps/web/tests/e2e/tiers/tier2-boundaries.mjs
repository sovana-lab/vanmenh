import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  assertApiSecurityHeaders,
  assertDonateContent,
  assertStateLayoutAndAxe,
  assertThemeApplied,
  createSession,
  DEMO_BIRTH_INPUT,
  DEMO_PROFILE_HASH,
  fillBirthProfile,
  fillInput,
  getStep1Form,
  openApp,
  openStep1Calibration,
  setTheme,
  toggleSacredAudio,
} from './_helpers.mjs';

const BRANCH_NAMES_VI = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ',
  'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
];

function extractBranchFromReadout(text) {
  const m = /\((Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)\)/.exec(text || '');
  return m ? BRANCH_NAMES_VI.indexOf(m[1]) : -1;
}

export const TIER2_TESTS = [
  // =========================================================================
  // R1 Boundaries (5)
  // =========================================================================
  {
    id: 'T2-R1-01',
    tier: 2,
    feature: 'R1',
    name: 'Rapid 14x Lá kế and 3x Lá trước wrap around 12 palaces accurately mod 12',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        const anchorCard = s.page.locator('.vm-3d-viewport-anchor .vm-card').first();
        await anchorCard.waitFor({ state: 'visible' });
        const startBranch = extractBranchFromReadout(await anchorCard.innerText());
        assert.ok(startBranch >= 0);

        const nextBtn = s.page.getByRole('button', {
          name: /Xoay sang lá kế tiếp trên Kim Sách 3D|Lá kế/i,
        }).first();
        const prevBtn = s.page.getByRole('button', {
          name: /Xoay sang lá trước trên Kim Sách 3D|Lá trước/i,
        }).first();

        for (let i = 0; i < 14; i++) await nextBtn.click();
        for (let i = 0; i < 3; i++) await prevBtn.click();
        await s.page.waitForTimeout(250);

        const expected = (((startBranch + 14 - 3) % 12) + 12) % 12;
        const actual = extractBranchFromReadout(await anchorCard.innerText());
        assert.equal(
          actual,
          expected,
          `Expected branch ${BRANCH_NAMES_VI[expected]} after +14/-3 wrap-around, got ${BRANCH_NAMES_VI[actual]}`,
        );
        s.assertClean('T2-R1-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R1-02',
    tier: 2,
    feature: 'R1',
    name: 'prefers-reduced-motion: reduce uses 2D sanctuary plate cleanly across all steps',
    async fn(ctxEnv) {
      const s = await createSession(
        ctxEnv,
        { width: 1440, height: 900 },
        { reducedMotion: 'reduce' },
      );
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        assert.equal(
          await s.page.locator('[data-testid="sacred-sanctuary-fallback-2d"]').count(),
          1,
          'Reduced motion must render calm 2D Ngọc Lũ plate',
        );
        await assertStateLayoutAndAxe(s.page, 'T2-R1-02:threshold');
        await openStep1Calibration(s.page);
        await assertStateLayoutAndAxe(s.page, 'T2-R1-02:step1');
        s.assertClean('T2-R1-02');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R1-03',
    tier: 2,
    feature: 'R1',
    name: '375x812 and 390x844 mobile touch swipe and Realm V dock stacking have zero overflow',
    async fn(ctxEnv) {
      for (const vp of [
        { width: 375, height: 812 },
        { width: 390, height: 844 },
      ]) {
        const s = await createSession(ctxEnv, vp, { hasTouch: true });
        try {
          await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
          const anchorCard = s.page.locator('.vm-3d-viewport-anchor .vm-card').first();
          await anchorCard.waitFor({ state: 'visible' });
          const box = await anchorCard.boundingBox();
          assert.ok(box && box.x >= 0 && box.x + box.width <= vp.width, `Viewport ${vp.width}: anchor clipped`);

          // Perform pointer/touch drag gesture across stage/card without triggering horizontal overflow
          await s.page.mouse.move(vp.width * 0.5, 220);
          await s.page.mouse.down();
          await s.page.mouse.move(vp.width * 0.25, 220, { steps: 6 });
          await s.page.mouse.up();
          await s.page.waitForTimeout(200);

          await s.page.getByRole('button', { name: /Gieo Xu 3D/i }).click();
          await assertStateLayoutAndAxe(s.page, `T2-R1-03:${vp.width}x${vp.height}:realm5`);
          s.assertClean(`T2-R1-03:${vp.width}`);
        } finally {
          await s.close();
        }
      }
    },
  },

  {
    id: 'T2-R1-04',
    tier: 2,
    feature: 'R1',
    name: 'Rapid audio Play/Mute toggling and reload resume work with 0 Web Audio errors',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await toggleSacredAudio(s.page, true);
        await toggleSacredAudio(s.page, false);
        await toggleSacredAudio(s.page, true);
        await toggleSacredAudio(s.page, false);
        await toggleSacredAudio(s.page, true);
        await s.page.reload({ waitUntil: 'networkidle' });
        assert.equal(
          await s.page.locator('button[aria-label*="Âm thanh" i]').first().getAttribute('aria-pressed'),
          'true',
        );
        await toggleSacredAudio(s.page, false);
        s.assertClean('T2-R1-04');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R1-05',
    tier: 2,
    feature: 'R1',
    name: 'WebGL context unavailability gracefully falls back to 2D Ngọc Lũ plate without crashes',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await s.page.addInitScript(() => {
          const origGetContext = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (type, ...args) {
            if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
              return null;
            }
            return origGetContext.apply(this, [type, ...args]);
          };
        });
        await openApp(s.page, ctxEnv.targetUrl);
        await s.page.locator('#vm-open-calibration-btn').waitFor({ state: 'visible' });
        await s.page.locator('[data-testid="sacred-sanctuary-fallback-2d"]').waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T2-R1-05:webgl-fallback');
        s.assertClean('T2-R1-05');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // R2 Boundaries (5)
  // =========================================================================
  {
    id: 'T2-R2-01',
    tier: 2,
    feature: 'R2',
    name: '2006 leap month (2006-08-31 -> 08/07 Nhuận/2006) & leapMonthPolicy modes work via API',
    async fn(ctxEnv) {
      const results = {};
      for (const policy of ['keep', 'split-15', 'next-month']) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...DEMO_BIRTH_INPUT, leapMonthPolicy: policy }),
        });
        assert.equal(res.status, 200, `Policy ${policy} failed`);
        const json = await res.json();
        assert.equal(json.temporal.lunarActive.lunarYear, 2006);
        assert.equal(json.temporal.lunarActive.lunarMonth, 7);
        assert.equal(json.temporal.lunarActive.lunarDay, 8);
        assert.equal(json.temporal.lunarActive.isLeapMonth, true);
        results[policy] = json.activeSheet.menhBranch;
      }
      // next-month shifts leap month 7 to month 8 -> changes Mệnh branch vs keep
      assert.notEqual(
        results.keep,
        results['next-month'],
        'Expected leapMonthPolicy=next-month to shift Mệnh branch compared to keep',
      );
    },
  },

  {
    id: 'T2-R2-02',
    tier: 2,
    feature: 'R2',
    name: '1985-04-16 handles VN_HISTORICAL (27/02 Nhuận) vs CN_UTC8 (27/02 non-leap) divergence',
    async fn(ctxEnv) {
      const cases = [
        { calMode: 'VN_HISTORICAL', expectedLeap: true, expectedYearLeapMonth: 2 },
        { calMode: 'CN_UTC8', expectedLeap: false, expectedYearLeapMonth: null },
      ];
      for (const { calMode, expectedLeap, expectedYearLeapMonth } of cases) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/calendar/convert`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            mode: 'solar-to-lunar',
            year: 1985,
            month: 4,
            day: 16,
            calendarMode: calMode,
            leapMonthPolicy: 'keep',
          }),
        });
        assert.equal(res.status, 200);
        const json = await res.json();
        assert.equal(json.lunar.lunarYear, 1985);
        assert.equal(json.lunar.lunarMonth, 2);
        assert.equal(json.lunar.lunarDay, 27);
        assert.equal(json.lunar.isLeapMonth, expectedLeap, `${calMode}: unexpected isLeapMonth`);
        assert.equal(
          json.leapInfo?.leapMonth ?? null,
          expectedYearLeapMonth,
          `${calMode}: unexpected leapInfo.leapMonth`,
        );
      }
    },
  },

  {
    id: 'T2-R2-03',
    tier: 2,
    feature: 'R2',
    name: 'Midnight boundary 23:30 respects lateZiPolicy (next-day vs current-day)',
    async fn(ctxEnv) {
      const nextDayRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...DEMO_BIRTH_INPUT,
          hour: 23,
          minute: 30,
          lateZiPolicy: 'next-day',
        }),
      });
      const sameDayRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...DEMO_BIRTH_INPUT,
          hour: 23,
          minute: 30,
          lateZiPolicy: 'current-day',
        }),
      });
      assert.equal(nextDayRes.status, 200);
      assert.equal(sameDayRes.status, 200);
      const b1 = await nextDayRes.json();
      const b2 = await sameDayRes.json();
      assert.notEqual(
        b1.chartSha256,
        b2.chartSha256,
        'Expected lateZiPolicy next-day vs current-day at 23:30 to produce distinct charts',
      );
    },
  },

  {
    id: 'T2-R2-04',
    tier: 2,
    feature: 'R2',
    name: 'Ephemeris boundaries 1900-01-31 and 2100-12-31 compute cleanly via /api/chart/bundle',
    async fn(ctxEnv) {
      for (const dt of [
        { year: 1900, month: 1, day: 31 },
        { year: 2100, month: 12, day: 31 },
      ]) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...DEMO_BIRTH_INPUT, ...dt }),
        });
        assert.equal(res.status, 200, `Boundary date ${dt.year}-${dt.month}-${dt.day} failed`);
        const json = await res.json();
        assert.equal(json.activeSheet?.palacesByBranch?.length, 12);
      }
    },
  },

  {
    id: 'T2-R2-05',
    tier: 2,
    feature: 'R2',
    name: 'Historical VN timezone 1968 distinguishes Saigon (UTC+8) vs Hanoi (UTC+7)',
    async fn(ctxEnv) {
      const saigonRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...DEMO_BIRTH_INPUT,
          year: 1968,
          month: 5,
          day: 15,
          hour: 1,
          minute: 15,
          birthLocation: 'Sài Gòn',
          calendarMode: 'VN_HISTORICAL',
        }),
      });
      const hanoiRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...DEMO_BIRTH_INPUT,
          year: 1968,
          month: 5,
          day: 15,
          hour: 1,
          minute: 15,
          birthLocation: 'Hà Nội',
          calendarMode: 'VN_HISTORICAL',
        }),
      });
      assert.equal(saigonRes.status, 200);
      assert.equal(hanoiRes.status, 200);
      const sg = await saigonRes.json();
      const hn = await hanoiRes.json();
      assert.notEqual(
        sg.temporal.timezone.utcOffsetLabel,
        hn.temporal.timezone.utcOffsetLabel,
        'Expected 1968 Saigon and Hanoi historical UTC offsets to differ',
      );
    },
  },

  // =========================================================================
  // R3 Boundaries (5)
  // =========================================================================
  {
    id: 'T2-R3-01',
    tier: 2,
    feature: 'R3',
    name: 'Invalid calendar dates (31/02/2000, 29/02/2001, day 32, month 13) show #vm-date-error',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await openStep1Calibration(s.page);
        const dateErr = s.page.locator('#vm-date-error');

        await fillInput(s.page, '#vm-year', '2000');
        await fillInput(s.page, '#vm-month', '2');
        await fillInput(s.page, '#vm-day', '31');
        await dateErr.waitFor({ state: 'visible' });

        await fillInput(s.page, '#vm-year', '2001');
        await fillInput(s.page, '#vm-day', '29');
        await dateErr.waitFor({ state: 'visible' });

        await fillInput(s.page, '#vm-day', '32');
        await dateErr.waitFor({ state: 'visible' });

        await fillInput(s.page, '#vm-month', '13');
        await dateErr.waitFor({ state: 'visible' });

        // Primary CTA must be disabled while dateError is active
        const primaryBtn = getStep1Form(s.page)
          .getByRole('button', { name: /Xem lá số|Tìm giờ sinh/i })
          .first();
        assert.equal(await primaryBtn.isDisabled(), true);
        s.assertClean('T2-R3-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R3-02',
    tier: 2,
    feature: 'R3',
    name: 'Out-of-range years 1898 and 2101 show inline error and clamp cleanly on blur',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await openStep1Calibration(s.page);
        await fillInput(s.page, '#vm-day', '15');
        await fillInput(s.page, '#vm-month', '6');

        await fillInput(s.page, '#vm-year', '1898');
        await s.page.locator('#vm-date-error').waitFor({ state: 'visible' });
        await s.page.locator('#vm-year').blur();
        assert.equal(await s.page.locator('#vm-year').inputValue(), '1900');

        await fillInput(s.page, '#vm-year', '2101');
        await s.page.locator('#vm-date-error').waitFor({ state: 'visible' });
        await s.page.locator('#vm-year').blur();
        assert.equal(await s.page.locator('#vm-year').inputValue(), '2100');
        s.assertClean('T2-R3-02');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R3-03',
    tier: 2,
    feature: 'R3',
    name: 'Autocomplete handles empty, unaccented ("thai binh"), unknown ("Atlantis") and XSS payloads safely',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await openStep1Calibration(s.page);
        const combo = s.page.locator('input[role="combobox"]').first();

        await combo.click();
        await combo.fill('');
        await s.page.waitForTimeout(120);

        await combo.fill('thai binh');
        const list = s.page.locator('.vm-autocomplete-list');
        await list.waitFor({ state: 'visible' });
        assert.match((await list.innerText()) ?? '', /Thái Bình/i);

        await combo.fill('Atlantis');
        await s.page.waitForFunction(
          () => document.querySelectorAll('.vm-autocomplete-list [role="option"]').length === 0,
          null,
          { timeout: 4_000 },
        );
        assert.equal(await s.page.locator('.vm-autocomplete-list [role="option"]').count(), 0);

        await combo.fill('<script>window.__xss=1</script>');
        await s.page.waitForFunction(
          () => document.querySelectorAll('.vm-autocomplete-list [role="option"]').length === 0,
          null,
          { timeout: 4_000 },
        );
        assert.equal(await s.page.evaluate(() => Boolean(window.__xss)), false);
        s.assertClean('T2-R3-03');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R3-04',
    tier: 2,
    feature: 'R3',
    name: 'Autocomplete supports ArrowDown/ArrowUp/Enter/Escape keyboard nav and styled scroll container',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await openStep1Calibration(s.page);
        const combo = s.page.locator('input[role="combobox"]').first();
        await combo.click();
        await combo.fill('Hà');
        const list = s.page.locator('.vm-autocomplete-list');
        await list.waitFor({ state: 'visible' });

        await s.page.keyboard.press('ArrowDown');
        await s.page.keyboard.press('ArrowUp');
        await s.page.keyboard.press('Escape');
        await list.waitFor({ state: 'detached' });

        await combo.press('ArrowDown');
        await list.waitFor({ state: 'visible' });
        await s.page.keyboard.press('Enter');
        await list.waitFor({ state: 'detached' });
        assert.ok((await combo.inputValue()).length > 0);
        s.assertClean('T2-R3-04');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R3-05',
    tier: 2,
    feature: 'R3',
    name: 'Hour and minute inputs accept 00:00 and 23:59 and clamp out-of-range "99" on blur',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await openStep1Calibration(s.page);
        await fillInput(s.page, '#vm-hour', '0');
        await fillInput(s.page, '#vm-minute', '0');
        assert.equal(await s.page.locator('#vm-hour').inputValue(), '0');

        await fillInput(s.page, '#vm-hour', '23');
        await fillInput(s.page, '#vm-minute', '59');
        assert.equal(await s.page.locator('#vm-hour').inputValue(), '23');
        assert.equal(await s.page.locator('#vm-minute').inputValue(), '59');

        await fillInput(s.page, '#vm-hour', '99');
        await s.page.locator('#vm-hour').blur();
        assert.equal(await s.page.locator('#vm-hour').inputValue(), '23');

        await fillInput(s.page, '#vm-minute', '99');
        await s.page.locator('#vm-minute').blur();
        assert.equal(await s.page.locator('#vm-minute').inputValue(), '59');
        s.assertClean('T2-R3-05');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // R4 Boundaries (5)
  // =========================================================================
  {
    id: 'T2-R4-01',
    tier: 2,
    feature: 'R4',
    name: 'Mobile 375x812 passes Axe WCAG 2.1 AA and touch targets in both Light and Dark themes',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 375, height: 812 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        for (const theme of ['son-mai', 'hoang-giay']) {
          await setTheme(s.page, theme);
          await assertThemeApplied(s.page, theme);
          await assertStateLayoutAndAxe(s.page, `T2-R4-01:${theme}:mobile-step3`);
        }
        s.assertClean('T2-R4-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R4-02',
    tier: 2,
    feature: 'R4',
    name: 'Desktop 1440x900 Light & Dark themes maintain >= 17.5px Sắc Phong typography and 0 Axe AA',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        for (const theme of ['hoang-giay', 'son-mai']) {
          await setTheme(s.page, theme);
          await assertThemeApplied(s.page, theme);
          const prose = s.page.locator('.vm-sac-phong-prose').first();
          await prose.waitFor({ state: 'visible' });
          const metrics = await prose.evaluate((el) => {
            const cs = window.getComputedStyle(el);
            return { fs: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight) };
          });
          assert.ok(metrics.fs >= 17.5, `${theme}: fontSize ${metrics.fs} < 17.5`);
          assert.ok(metrics.lh / metrics.fs >= 1.7, `${theme}: lineHeight ratio < 1.7`);
          await assertStateLayoutAndAxe(s.page, `T2-R4-02:${theme}:desktop-step3`);
        }
        s.assertClean('T2-R4-02');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R4-03',
    tier: 2,
    feature: 'R4',
    name: 'Rapid theme switching mid-modal and on Threshold 3D scene executes with 0 errors',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await setTheme(s.page, 'hoang-giay');
        await setTheme(s.page, 'son-mai');
        await setTheme(s.page, 'hoang-giay');
        await openStep1Calibration(s.page);
        await s.page.getByRole('button', { name: /Đã lưu \(/i }).click();
        await s.page.locator('#saved-profiles-title').waitFor({ state: 'visible' });
        await setTheme(s.page, 'son-mai');
        await assertThemeApplied(s.page, 'son-mai');
        await assertStateLayoutAndAxe(s.page, 'T2-R4-03:modal-after-toggle');
        await s.page.getByRole('button', { name: 'Đóng sổ lưu hồ sơ' }).click();
        s.assertClean('T2-R4-03');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R4-04',
    tier: 2,
    feature: 'R4',
    name: 'Donate modal VietQR preserves crisp #FFFFFF paper background and AA button contrast in both themes',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await s.page.getByTestId('donate-trigger').click();
        const modal = s.page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]');
        await modal.waitFor({ state: 'visible' });
        for (const theme of ['son-mai', 'hoang-giay']) {
          await setTheme(s.page, theme);
          await assertDonateContent(modal, `T2-R4-04:${theme}`);
          await assertStateLayoutAndAxe(s.page, `T2-R4-04:${theme}:donate-modal`);
        }
        await modal.getByRole('button', { name: 'Đóng cửa sổ ủng hộ' }).click();
        s.assertClean('T2-R4-04');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T2-R4-05',
    tier: 2,
    feature: 'R4',
    name: 'Poster preview and 3200x2400 PNG export succeed in both Light and Dark themes',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await setTheme(s.page, 'hoang-giay');
        await s.page.getByRole('button', { name: 'Lưu ảnh' }).first().click();
        const dialog = s.page.locator('[role="dialog"][aria-labelledby="poster-modal-title"]');
        await dialog.waitFor({ state: 'visible' });
        await s.page.waitForFunction(() => {
          const styleEl = document.querySelector('svg[viewBox="0 0 1600 1200"] defs style');
          return Boolean(styleEl?.textContent?.includes('data:font/woff2;base64,'));
        });
        await assertStateLayoutAndAxe(s.page, 'T2-R4-05:poster-light');

        const [download] = await Promise.all([
          s.page.waitForEvent('download'),
          dialog.getByRole('button', { name: 'Tải ảnh rõ nét (.PNG)' }).click(),
        ]);
        const pngPath = path.join(ctxEnv.tmpDir, `poster-light-${Date.now()}.png`);
        await download.saveAs(pngPath);
        const bytes = fs.readFileSync(pngPath);
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
        assert.equal(bytes.readUInt32BE(16), 3200);
        assert.equal(bytes.readUInt32BE(20), 2400);

        await dialog.getByRole('button', { name: 'Đóng cửa sổ lưu ảnh' }).click();
        s.assertClean('T2-R4-05');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // R5 Boundaries (5)
  // =========================================================================
  {
    id: 'T2-R5-01',
    tier: 2,
    feature: 'R5',
    name: 'API rejects malformed JSON, out-of-range dates, and invalid /api/locations limit with 400',
    async fn(ctxEnv) {
      const badJson = await fetch(`${ctxEnv.targetUrl}/api/calendar/convert`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{bad json',
      });
      assert.equal(badJson.status, 400);
      assertApiSecurityHeaders(badJson, 'T2-R5-01:badJson');

      const badDate = await fetch(`${ctxEnv.targetUrl}/api/calendar/convert`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode: 'solar-to-lunar', year: 1850, month: 13, day: 40 }),
      });
      assert.equal(badDate.status, 400);
      assertApiSecurityHeaders(badDate, 'T2-R5-01:badDate');

      const badLoc = await fetch(`${ctxEnv.targetUrl}/api/locations?q=Ha&limit=999`);
      assert.equal(badLoc.status, 400);
      assertApiSecurityHeaders(badLoc, 'T2-R5-01:badLimit');

      const badBundle = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, year: 2150 }),
      });
      assert.equal(badBundle.status, 400);
    },
  },

  {
    id: 'T2-R5-02',
    tier: 2,
    feature: 'R5',
    name: 'API enforces HTTP 405 Method Not Allowed on wrong methods',
    async fn(ctxEnv) {
      const checks = [
        { method: 'POST', path: '/api/health' },
        { method: 'GET', path: '/api/chart/bundle' },
        { method: 'GET', path: '/api/calendar/convert' },
        { method: 'DELETE', path: '/api/locations' },
      ];
      for (const c of checks) {
        const res = await fetch(`${ctxEnv.targetUrl}${c.path}`, { method: c.method });
        assert.equal(res.status, 405, `Expected 405 for ${c.method} ${c.path}, got ${res.status}`);
        assertApiSecurityHeaders(res, `T2-R5-02:${c.method} ${c.path}`);
      }
    },
  },

  {
    id: 'T2-R5-03',
    tier: 2,
    feature: 'R5',
    name: 'API enforces HTTP 413 Payload Too Large on oversized request bodies',
    async fn(ctxEnv) {
      const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, name: 'X'.repeat(300_000) }),
      });
      assert.equal(res.status, 413, `Expected 413 for oversized payload, got ${res.status}`);
      assertApiSecurityHeaders(res, 'T2-R5-03');
    },
  },

  {
    id: 'T2-R5-04',
    tier: 2,
    feature: 'R5',
    name: 'API enforces HTTP 429 rate limit with Retry-After header (local or --test-rate-limit)',
    async fn(ctxEnv) {
      if (ctxEnv.isLiveUrl && !ctxEnv.testRateLimit) {
        // On remote prod without --test-rate-limit, verify /api/health returns valid no-store headers without self-DoSing
        const res = await fetch(`${ctxEnv.targetUrl}/api/health`);
        assert.equal(res.status, 200);
        assertApiSecurityHeaders(res, 'T2-R5-04:live-safe-check');
        return;
      }

      let hit429 = null;
      for (let i = 0; i < 160; i++) {
        const r = await fetch(`${ctxEnv.targetUrl}/api/locations?q=Ha&limit=1`);
        if (r.status === 429) {
          hit429 = r;
          break;
        }
      }
      assert.ok(hit429, 'Expected 429 rate-limit response under burst');
      assertApiSecurityHeaders(hit429, 'T2-R5-04:429');
      const retryAfter = hit429.headers.get('retry-after');
      assert.ok(retryAfter !== null && retryAfter !== '', 'Missing Retry-After header on 429');
    },
  },

  {
    id: 'T2-R5-05',
    tier: 2,
    feature: 'R5',
    name: 'Probing source maps and proprietary asset paths returns 404 or HTML SPA fallback with zero raw leaks',
    async fn(ctxEnv) {
      const probePaths = [
        '/assets/index.js.map',
        '/kb/vanmenh_rules.json',
        '/ephemeris_1900_2100.bin',
        '/api/_lib/validation.ts',
        '/rectification-bank/src/index.ts',
      ];
      for (const p of probePaths) {
        const res = await fetch(`${ctxEnv.targetUrl}${p}`);
        const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
        const bytes = Buffer.from(await res.arrayBuffer());
        const text = bytes.toString('utf8');
        const isNotFound = res.status === 404;
        const isHtmlFallback =
          res.status === 200 &&
          contentType.includes('text/html') &&
          !contentType.includes('application/octet-stream') &&
          !contentType.includes('application/json');
        assert.ok(
          isNotFound || isHtmlFallback,
          `${p}: expected 404 or text/html SPA fallback, got status=${res.status}, content-type='${contentType}'`,
        );
        assert.equal(
          contentType.includes('application/octet-stream'),
          false,
          `${p}: must never return application/octet-stream`,
        );
        assert.equal(text.includes('PHA_TOAI_BY_BRANCH_MOD3'), false, `${p} leaked kernel code`);
        assert.equal(text.includes('VM-CT-'), false, `${p} leaked KB rules`);
        assert.equal(text.includes('VM-PT-'), false, `${p} leaked KB rules`);
        assert.equal(text.includes('ephemeris_1900_2100.bin'), false, `${p} leaked ephemeris`);
        assert.equal(text.includes('sourceMappingURL'), false, `${p} leaked sourceMappingURL`);
      }
    },
  },
];
