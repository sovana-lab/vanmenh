import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  assertApiSecurityHeaders,
  assertDonateContent,
  assertStateLayoutAndAxe,
  assertThemeApplied,
  CHI_LEAK_REGEX,
  createSession,
  DEMO_BIRTH_INPUT,
  DEMO_PROFILE_HASH,
  fillBirthProfile,
  fillInput,
  getStep1Form,
  nonPrintScreenLocator,
  nonPrintVisibleFilter,
  openApp,
  openPosterModal,
  openStep1Calibration,
  setTheme,
  switchExpertTab,
  switchExtendedSubTab,
  toggleSacredAudio,
  visibleScreenLocator,
  waitForLoadedFonts,
} from './_helpers.mjs';

export const TIER2_TESTS = [
  // =========================================================================
  // R1 Boundaries (5)
  // =========================================================================
  {
    id: 'T2-R1-01',
    tier: 2,
    feature: 'R1',
    name: 'MobilePalaceDeck Tiếp/Trước wraps all 12 palaces mod 12 and toggles Thẻ đọc dọc <-> Bảng 4×4 cleanly',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 375, height: 812 }, { hasTouch: true });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExpertTab(s.page, 'la-so');
        const deckHeader = visibleScreenLocator(s.page, 'span.mono')
          .filter({ hasText: /12 CUNG ĐỌC DỌC/i })
          .first();
        await deckHeader.waitFor({ state: 'visible' });
        const startText = (await deckHeader.innerText()) ?? '';

        const nextBtn = s.page.getByRole('button', { name: 'Cung tiếp' });
        const prevBtn = s.page.getByRole('button', { name: 'Cung trước' });
        for (let i = 0; i < 14; i++) await nextBtn.click();
        for (let i = 0; i < 2; i++) await prevBtn.click();
        assert.equal((await deckHeader.innerText()) ?? '', startText, '14 forward - 2 back must wrap mod 12');

        await s.page.getByRole('button', { name: /Bảng 4×4 truyền thống/i }).click();
        await visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid')
          .first()
          .waitFor({ state: 'visible' });
        await s.page.getByRole('button', { name: /Thẻ đọc dọc/i }).click();
        await deckHeader.waitFor({ state: 'visible' });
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
    name: 'prefers-reduced-motion: reduce navigates cleanly across Landing, Step 1, 5 Tabs & Palace Drawer',
    async fn(ctxEnv) {
      const s = await createSession(
        ctxEnv,
        { width: 1440, height: 900 },
        { reducedMotion: 'reduce' },
      );
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await assertStateLayoutAndAxe(s.page, 'T2-R1-02:landing');
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await assertStateLayoutAndAxe(s.page, 'T2-R1-02:bat-mach');
        await switchExpertTab(s.page, 'la-so');
        await visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid')
          .first()
          .locator('.laso-palace.menh-palace')
          .click();
        await s.page.locator('aside.vm-palace-drawer[role="dialog"]').waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T2-R1-02:drawer');
        await s.page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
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
    name: '375x812 & 390x844 mobile 5-tab bar and Mở Rộng Bát Tự/Lục Hào stacking have zero horizontal overflow',
    async fn(ctxEnv) {
      for (const vp of [
        { width: 375, height: 812 },
        { width: 390, height: 844 },
      ]) {
        const s = await createSession(ctxEnv, vp, { hasTouch: true });
        try {
          await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
          await assertStateLayoutAndAxe(s.page, `T2-R1-03:${vp.width}:bat-mach`);
          await switchExtendedSubTab(s.page, 'bazi-liuyao');
          await s.page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
          await visibleScreenLocator(s.page, '[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]').waitFor({
            state: 'visible',
          });
          await assertStateLayoutAndAxe(s.page, `T2-R1-03:${vp.width}:bazi-liuyao`);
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
    name: 'Rapid audio Play/Mute toggling + reload resume & ExpertQaTab empty/600-char bounds work cleanly',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await toggleSacredAudio(s.page, true);
        await toggleSacredAudio(s.page, false);
        await toggleSacredAudio(s.page, true);
        await s.page.reload({ waitUntil: 'networkidle' });
        assert.equal(
          await s.page.evaluate(() => window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1')),
          '1',
        );
        await s.page.locator('#step1-form-heading').click();
        await s.page.waitForFunction(
          () => document.querySelector('[data-testid="global-audio-toggle"]')?.getAttribute('aria-pressed') === 'true',
          null,
          { timeout: 3_000 },
        );
        await toggleSacredAudio(s.page, false);

        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExpertTab(s.page, 'hoi-chuyen-gia');
        await fillInput(s.page, '#vm-expert-question-input', 'a');
        await s.page.getByRole('button', { name: /Xem Chuyên Gia Luận/i }).click();
        await visibleScreenLocator(s.page, '#hoi-chuyen-gia-error, [role="alert"]')
          .first()
          .waitFor({ state: 'visible' });

        const qInput = s.page.locator('#vm-expert-question-input');
        assert.equal(await qInput.getAttribute('maxlength'), '600');

        const longQuestion = ('Năm 2027 công danh sự nghiệp có thuận lợi để mở rộng quy mô không? '.repeat(12)).slice(0, 605);
        await fillInput(s.page, '#vm-expert-question-input', longQuestion);
        const truncatedVal = await qInput.inputValue();
        assert.equal(truncatedVal.length, 600, `Expected maxlength=600 truncation from 605 chars, got ${truncatedVal.length}`);

        const [askRes] = await Promise.all([
          s.page.waitForResponse(
            (res) => res.url().includes('/api/expert/ask') && res.request().method() === 'POST',
            { timeout: 12_000 },
          ),
          s.page.getByRole('button', { name: /Xem Chuyên Gia Luận/i }).click(),
        ]);
        assert.equal(askRes.status(), 200, `Expected HTTP 200 on 600-char Q&A submit, got ${askRes.status()}`);
        const answerSheet = visibleScreenLocator(s.page, 'article.vm-qa-answer-sheet');
        await answerSheet.waitFor({ state: 'visible', timeout: 12_000 });
        assert.match((await answerSheet.innerText()) ?? '', /Mã bài\s+VM-[A-Z0-9]+/);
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
    name: 'INVARIANT_INTERSECTION across Tabs 1–5 & /api/chart/bundle never leaks unconfirmed hours',
    async fn(ctxEnv) {
      // API wire cleanliness checks for UNKNOWN / INVARIANT_INTERSECTION
      const unknownBirthInput = {
        ...DEMO_BIRTH_INPUT,
        year: 1990,
        month: 5,
        day: 20,
        hour: 12,
        minute: 0,
        birthLocation: 'Hà Nội',
        birthTimeMode: 'UNKNOWN',
        hourCertaintyMode: 'UNKNOWN',
        hospitalVerifiedHour: false,
        lockedShichenBranch: null,
      };
      const unknownBundleRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ birthInput: unknownBirthInput }),
      });
      assert.equal(unknownBundleRes.status, 200);
      const unknownBundle = await unknownBundleRes.json();
      assert.equal(
        unknownBundle.expertReport?.mode,
        'INVARIANT_ONLY',
        `birthTimeMode=UNKNOWN without locked hour must enforce expertReport.mode==='INVARIANT_ONLY', got '${unknownBundle.expertReport?.mode}'`,
      );

      const invBundleRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: unknownBirthInput,
          rectStatus: 'INVARIANT_INTERSECTION',
          rectAnswers: [],
        }),
      });
      assert.equal(invBundleRes.status, 200);
      const invBundle = await invBundleRes.json();
      assert.equal(invBundle.expertReport?.mode, 'INVARIANT_ONLY');
      const CONCISE_BRANCH_RE = /^(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)$/;
      const hourPillarBranch = invBundle.bazi?.pillars?.find((p) => p.roleVi === 'Giờ')?.branchVi;
      assert.ok(
        invBundle.effectiveShichenBranch == null &&
          (invBundle.activeSheet == null || invBundle.activeSheet?.isInvariantMasked === true),
        `INVARIANT_INTERSECTION /api/chart/bundle leaked unconfirmed guessed effectiveShichenBranch (${invBundle.effectiveShichenBranch}) or unmasked 12-palace activeSheet on the wire`,
      );
      assert.equal(
        Boolean(hourPillarBranch && CONCISE_BRANCH_RE.test(hourPillarBranch)),
        false,
        `INVARIANT_INTERSECTION /api/chart/bundle leaked guessed Bát Tự Giờ pillar (${hourPillarBranch})`,
      );

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await fillBirthProfile(s.page, {
          day: 20,
          month: 5,
          year: 1990,
          hourCertaintyMode: 'UNKNOWN',
          birthLocation: 'Hà Nội',
        });
        await s.page.getByRole('button', { name: /Tìm giờ sinh phù hợp/i }).click();
        await s.page.locator('#step2-question-heading').waitFor({ state: 'visible' });

        // Answer all Step 2 questions with the final ("Không rõ / Không chắc") option until INVARIANT_INTERSECTION
        const qSection = s.page.locator('section[aria-labelledby="step2-question-heading"]');
        for (let i = 0; i < 6; i++) {
          if ((await qSection.locator('.vm-callout').count()) > 0) break;
          const opts = qSection
            .locator('div[style*="flex-direction: column"] button.vm-btn, button.vm-btn')
            .filter({ hasNotText: /đặt lại|bỏ qua|xem phần|xem lá số|trả lời lại/i });
          const count = await opts.count();
          if (count === 0) break;
          const prevPrompt = ((await qSection.locator('h3').first().textContent().catch(() => '')) ?? '').trim();
          await opts.last().click();
          await s.page.waitForFunction(
            (p) => {
              const sec = document.querySelector('section[aria-labelledby="step2-question-heading"]');
              if (!sec) return true;
              if (sec.querySelector('.vm-callout')) return true;
              return (sec.querySelector('h3')?.textContent ?? '').trim() !== p;
            },
            prevPrompt,
            { timeout: 6_000 },
          );
        }
        await qSection.getByRole('button', { name: /Xem phần luận giải chung/i }).click();
        await s.page
          .getByText(/CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH/i)
          .and(nonPrintVisibleFilter(s.page))
          .first()
          .waitFor({ state: 'visible' });
        const tab1Text = (await s.page.locator('main#top').innerText()) ?? '';
        assert.equal(
          /giờ\s+(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)/i.test(tab1Text),
          false,
          'INVARIANT_ONLY Bắt Mạch leaked unconfirmed hour branch',
        );
        assert.equal(/Đại Hạn \d+–\d+/i.test(tab1Text), false, 'INVARIANT_ONLY Bắt Mạch leaked Đại Hạn');
        assert.equal(
          await nonPrintScreenLocator(s.page, '#tam-diem-heading, #wave-heading, .vm-risk-box').count(),
          0,
        );

        // Tab 2 Lá Số 12 Cung MUST enforce invariant guard and never render unconfirmed guessed 12:00 sheet unwarned
        await switchExpertTab(s.page, 'la-so');
        await s.page.waitForFunction(
          () => {
            const isVisible = (el) => {
              if (!el || el.closest('[data-testid="print-full-dossier"], .vm-print-dossier')) return false;
              const rect = el.getBoundingClientRect();
              if (rect.height <= 0 || rect.width <= 0) return false;
              for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
                const style = window.getComputedStyle(cur);
                if (style.display === 'none' || style.visibility === 'hidden') return false;
              }
              return true;
            };
            const main = document.querySelector('main#top');
            if (!main) return false;
            const clone = main.cloneNode(true);
            if (clone instanceof Element) {
              clone
                .querySelectorAll('[data-testid="print-full-dossier"], .vm-print-dossier')
                .forEach((el) => el.remove());
            }
            const txt = clone.textContent ?? '';
            if (txt.includes('Đang mở bản đồ 12 cung...')) return false;
            const hasVisibleGrid = Array.from(main.querySelectorAll('.laso-grid')).some(isVisible);
            const hasDeck = Array.from(
              main.querySelectorAll('.vm-mobile-deck-visible, .vm-mobile-palace-card, .vm-palace-deck'),
            ).some(isVisible);
            const hasInvariantGuard =
              /(CHẾ ĐỘ BẢO TOÀN|CHƯA KHÓA GIỜ SINH|chưa chốt giờ sinh|chưa xác định giờ)/i.test(txt) &&
              Array.from(main.querySelectorAll('.vm-expert-card, .vm-callout')).some(isVisible);
            return hasVisibleGrid || hasDeck || hasInvariantGuard;
          },
          null,
          { timeout: 10_000 },
        );
        const tab2Text = (await s.page.locator('main#top').innerText()) ?? '';
        assert.match(
          tab2Text,
          /CHẾ ĐỘ BẢO TOÀN|CHƯA KHÓA GIỜ SINH|chưa chốt giờ sinh|chưa xác định giờ/i,
          'INVARIANT_INTERSECTION Tab 2 (Lá Số 12 Cung) rendered guessed 12:00 chart with zero invariant guard',
        );
        assert.equal(
          /1990-05-20\s+12:00|Giờ Ngọ/i.test(tab2Text),
          false,
          'INVARIANT_INTERSECTION Tab 2 leaked unconfirmed guessed 12:00 / Giờ Ngọ',
        );

        await switchExpertTab(s.page, 'chuyen-gia');
        await s.page
          .getByText(/CẨM NANG CHUYÊN GIA 6 CHƯƠNG/i)
          .and(nonPrintVisibleFilter(s.page))
          .first()
          .waitFor({ state: 'visible' });
        assert.equal(await nonPrintScreenLocator(s.page, 'article[id^="chapter-"]').count(), 0);

        await switchExpertTab(s.page, 'hoi-chuyen-gia');
        await fillInput(s.page, '#vm-expert-question-input', 'khi nào nên kết hôn');
        await s.page.getByRole('button', { name: /Xem Chuyên Gia Luận/i }).click();
        const ans = visibleScreenLocator(s.page, 'article.vm-qa-answer-sheet');
        await ans.waitFor({ state: 'visible', timeout: 10_000 });
        const ansText = (await ans.innerText()) ?? '';
        assert.equal(/Đại Hạn \d+–\d+/i.test(ansText), false);
        assert.equal(
          /cung\s+Phu Thê\s*\((Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)\)/i.test(ansText),
          false,
        );

        // Tab 5 Bát Tự MUST display invariant guard and NOT render guessed Trụ Giờ Ngọ as confirmed
        await switchExtendedSubTab(s.page, 'bazi-liuyao');
        await visibleScreenLocator(
          s.page,
          'section[aria-labelledby="bazi-card-heading"], main#top .vm-workspace-column section.vm-expert-card, main#top .vm-workspace-column',
        )
          .first()
          .waitFor({ state: 'visible', timeout: 10_000 });
        const tab5Text = await s.page.evaluate(() => {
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
          const baziSection = Array.from(
            document.querySelectorAll('section[aria-labelledby="bazi-card-heading"]'),
          ).find(isVisible);
          const baziCard = baziSection?.closest('section.vm-expert-card');
          const container =
            (baziCard && isVisible(baziCard) ? baziCard : null) ??
            baziSection ??
            Array.from(
              document.querySelectorAll('main#top .vm-workspace-column section.vm-expert-card'),
            ).find(isVisible) ??
            Array.from(document.querySelectorAll('main#top .vm-workspace-column')).find(isVisible);
          if (!container) return '';
          const clone = container.cloneNode(true);
          clone
            .querySelectorAll(
              '[data-testid="print-full-dossier"], .vm-print-dossier, .vm-profile-bar, nav.vm-expert-tabs, .vm-expert-tabs-wrap, [role="tablist"], section[aria-labelledby="liuyao-drawer-heading"]',
            )
            .forEach((el) => el.remove());
          return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
        });
        assert.match(
          tab5Text,
          /CHẾ ĐỘ BẢO TOÀN|CHƯA KHÓA GIỜ SINH|chưa chốt giờ sinh|chưa xác định giờ|chỉ có 3 trụ|ẩn trụ giờ/i,
          'INVARIANT_INTERSECTION Tab 5 (Bát Tự) rendered guessed Giờ pillar with zero invariant guard',
        );
        const hourPillarCard = visibleScreenLocator(s.page, '[aria-label="Bảng Tứ Trụ Bát Tự"] > *')
          .filter({ hasText: /Trụ Giờ/i })
          .first();
        const hourCardText =
          (await hourPillarCard.count()) > 0
            ? (await hourPillarCard.innerText().catch(() => '')) ?? ''
            : '';
        assert.equal(
          CHI_LEAK_REGEX.test(hourCardText),
          false,
          `INVARIANT_INTERSECTION Tab 5 Trụ Giờ leaked guessed branch in '${hourCardText}'`,
        );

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
    name: 'Historical VN timezone 1968 distinguishes Saigon (UTC+8) vs Hanoi (UTC+7) & /api/hop-ban handles identical charts',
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

      const twinHopRes = await fetch(`${ctxEnv.targetUrl}/api/hop-ban`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          personA: DEMO_BIRTH_INPUT,
          personB: DEMO_BIRTH_INPUT,
          activeSilo: 'nam-phai',
          targetYear: 2026,
        }),
      });
      assert.equal(twinHopRes.status, 200);
      const twinHop = await twinHopRes.json();
      assert.ok(Number.isFinite(twinHop.honNhan?.totalScore));
      assert.ok(Number.isFinite(twinHop.hopTac?.totalScore));
    },
  },

  // =========================================================================
  // R3 Boundaries (5)
  // =========================================================================
  {
    id: 'T2-R3-01',
    tier: 2,
    feature: 'R3',
    name: 'Invalid calendar dates (31/02/2000, 29/02/2001, day 32, month 13) show #vm-date-error and disable CTA',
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
        const list = s.page.locator('.vm-autocomplete-list');
        await list.waitFor({ state: 'visible', timeout: 4_000 });
        const emptyStateMetrics = await list.evaluate((el) => {
          const opts = Array.from(el.querySelectorAll('[role="option"]'));
          return {
            count: opts.length,
            scrollW: el.scrollWidth,
            clientW: el.clientWidth,
            allNonEmpty: opts.every((o) => (o.textContent ?? '').trim().length > 0),
          };
        });
        assert.ok(
          emptyStateMetrics.count >= 1 && emptyStateMetrics.count <= 10,
          `Expected 1..10 default suggestions on empty fill, got ${emptyStateMetrics.count}`,
        );
        assert.equal(emptyStateMetrics.allNonEmpty, true);
        assert.ok(emptyStateMetrics.scrollW <= emptyStateMetrics.clientW + 1);
        assert.equal(
          await s.page.getByText(/Chưa khớp chính xác/i).count(),
          0,
          'Empty query must not trigger mismatch warning',
        );

        await combo.fill('thai binh');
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
        const highlightedText = (
          (await list.locator('[role="option"][aria-selected="true"] .vm-autocomplete-name').first().innerText().catch(async () =>
            list.locator('[role="option"] .vm-autocomplete-name').first().innerText(),
          )) ?? ''
        ).trim();
        await s.page.keyboard.press('Enter');
        await list.waitFor({ state: 'detached' });
        const afterEnter = (await combo.inputValue()).trim();
        assert.notEqual(afterEnter, 'Hà', 'Enter must commit selected autocomplete option instead of leaving raw "Hà"');
        assert.ok(
          afterEnter.length > 2 &&
            (highlightedText.includes(afterEnter) || afterEnter.includes(highlightedText.split(/[—(]/)[0].trim())),
          `Expected afterEnter ('${afterEnter}') to match chosen option ('${highlightedText}')`,
        );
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
    name: 'Mobile 375x812 passes Axe WCAG 2.1 AA and touch targets across post-cast tabs in Light & Dark',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 375, height: 812 }, { hasTouch: true });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        for (const theme of ['hoang-giay', 'son-mai']) {
          await setTheme(s.page, theme);
          await assertThemeApplied(s.page, theme);
          await switchExpertTab(s.page, 'bat-mach');
          await assertStateLayoutAndAxe(s.page, `T2-R4-01:${theme}:mobile-bat-mach`);
          await switchExpertTab(s.page, 'la-so');
          await visibleScreenLocator(
            s.page,
            '.vm-mobile-deck-visible, .vm-mobile-palace-card, .laso-sheet-wrap .laso-grid, .laso-grid',
          )
            .first()
            .waitFor({ state: 'visible', timeout: 10_000 });
          await assertStateLayoutAndAxe(s.page, `T2-R4-01:${theme}:mobile-la-so`);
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
    name: 'Desktop 1440x900 Light & Dark themes maintain >= 16px / >= 1.7 line-height in Chuyên Gia (6C) and 0 Axe AA',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExpertTab(s.page, 'chuyen-gia');
        for (const theme of ['hoang-giay', 'son-mai']) {
          await setTheme(s.page, theme);
          await assertThemeApplied(s.page, theme);
          const prose = visibleScreenLocator(s.page, '.vm-reading-prose').first();
          await prose.waitFor({ state: 'visible' });
          const metrics = await prose.evaluate((el) => {
            const cs = window.getComputedStyle(el);
            return { fs: parseFloat(cs.fontSize), lh: parseFloat(cs.lineHeight) };
          });
          assert.ok(metrics.fs >= 16, `${theme}: fontSize ${metrics.fs} < 16`);
          assert.ok(metrics.lh / metrics.fs >= 1.7, `${theme}: lineHeight ratio < 1.7`);
          await assertStateLayoutAndAxe(s.page, `T2-R4-02:${theme}:chuyen-gia`);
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
    name: 'Rapid theme switching mid-modal executes with 0 errors and persists vanmenh.theme.v2',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await setTheme(s.page, 'son-mai');
        await assertThemeApplied(s.page, 'son-mai');
        await setTheme(s.page, 'hoang-giay');
        await assertThemeApplied(s.page, 'hoang-giay');
        await setTheme(s.page, 'son-mai');
        await assertThemeApplied(s.page, 'son-mai');
        await s.page.getByRole('button', { name: /Hồ sơ đã lưu \(/i }).click();
        await s.page.locator('#saved-profiles-title').waitFor({ state: 'visible' });
        await setTheme(s.page, 'hoang-giay');
        await assertThemeApplied(s.page, 'hoang-giay');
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
    name: 'Donate modal VietQR preserves crisp #FFFFFF paper & copy fallback succeeds when navigator.clipboard is unavailable',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await s.page.addInitScript(() => {
          Object.defineProperty(navigator, 'clipboard', {
            value: {
              writeText: () => Promise.reject(new Error('WebView denied')),
            },
            configurable: true,
          });
        });
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await s.page.getByTestId('donate-trigger').click();
        const modal = s.page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]');
        await modal.waitFor({ state: 'visible' });
        for (const theme of ['hoang-giay', 'son-mai']) {
          await setTheme(s.page, theme);
          await assertThemeApplied(s.page, theme);
          await assertDonateContent(modal, `T2-R4-04:${theme}`);
          await assertStateLayoutAndAxe(s.page, `T2-R4-04:${theme}:donate-modal`);
        }
        const copyBtn = modal.getByRole('button', { name: /Sao chép số tài khoản/i }).first();
        await copyBtn.click();
        await s.page.waitForFunction(
          () => /Đã sao chép STK/i.test(document.body.innerText),
          null,
          { timeout: 3_000 },
        );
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
        for (const theme of ['hoang-giay', 'son-mai']) {
          await setTheme(s.page, theme);
          await assertThemeApplied(s.page, theme);
          const dialog = await openPosterModal(s.page);
          await s.page.waitForFunction(() => {
            const styleEl = document.querySelector(
              '[role="dialog"][aria-labelledby="poster-modal-title"] svg[viewBox="0 0 1600 1200"] defs style',
            );
            return Boolean(styleEl?.textContent?.includes('data:font/woff2;base64,'));
          });
          await waitForLoadedFonts(s.page, { requireSacPhong: true });
          await assertStateLayoutAndAxe(s.page, `T2-R4-05:poster-${theme}`);

          const [download] = await Promise.all([
            s.page.waitForEvent('download'),
            dialog.getByRole('button', { name: 'Tải ảnh rõ nét (.PNG)' }).click(),
          ]);
          const pngPath = path.join(ctxEnv.tmpDir, `poster-${theme}-${Date.now()}.png`);
          await download.saveAs(pngPath);
          const bytes = fs.readFileSync(pngPath);
          assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
          assert.equal(bytes.readUInt32BE(16), 3200);
          assert.equal(bytes.readUInt32BE(20), 2400);

          await dialog.getByRole('button', { name: 'Đóng cửa sổ lưu ảnh' }).click();
          await dialog.waitFor({ state: 'detached' });
        }
        s.assertClean('T2-R4-05');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // R5 Boundaries (7)
  // =========================================================================
  {
    id: 'T2-R5-01',
    tier: 2,
    feature: 'R5',
    name: 'API rejects malformed JSON, out-of-range dates, bad /api/locations limit, and bad /api/expert/ask bounds with 400',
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

      for (const badQ of [' ', 'a', 'x'.repeat(605)]) {
        const badAsk = await fetch(`${ctxEnv.targetUrl}/api/expert/ask`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ birthInput: DEMO_BIRTH_INPUT, questionText: badQ }),
        });
        assert.equal(badAsk.status, 400, `Expected 400 for question length ${badQ.length}`);
        assertApiSecurityHeaders(badAsk, 'T2-R5-01:badAsk');
      }
    },
  },

  {
    id: 'T2-R5-02',
    tier: 2,
    feature: 'R5',
    name: 'API enforces HTTP 405 Method Not Allowed + Allow on all 10 routes and rejects /api/expert/ask control chars with 400',
    async fn(ctxEnv) {
      const checks = [
        { method: 'POST', path: '/api/health' },
        { method: 'POST', path: '/api/thien-thoi' },
        { method: 'DELETE', path: '/api/locations' },
        { method: 'GET', path: '/api/calendar/convert' },
        { method: 'GET', path: '/api/chart/bundle' },
        { method: 'GET', path: '/api/expert/ask' },
        { method: 'GET', path: '/api/hop-ban' },
        { method: 'GET', path: '/api/rectification/init' },
        { method: 'GET', path: '/api/rectification/step' },
        { method: 'DELETE', path: '/api/agent' },
      ];
      for (const c of checks) {
        const res = await fetch(`${ctxEnv.targetUrl}${c.path}`, { method: c.method });
        assert.equal(res.status, 405, `Expected 405 for ${c.method} ${c.path}, got ${res.status}`);
        assertApiSecurityHeaders(res, `T2-R5-02:${c.method} ${c.path}`);
        assert.ok((res.headers.get('allow') ?? '').length > 0, `Missing Allow header on ${c.method} ${c.path}`);
      }

      const ctrlAskRes = await fetch(`${ctxEnv.targetUrl}/api/expert/ask`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: DEMO_BIRTH_INPUT,
          topicId: 'cong-danh',
          questionText: 'Công danh\u0000\u0007 năm nay thế nào?',
        }),
      });
      assert.equal(
        ctrlAskRes.status,
        400,
        `Expected 400 for control characters in POST /api/expert/ask questionText, got ${ctrlAskRes.status}`,
      );
      assertApiSecurityHeaders(ctrlAskRes, 'T2-R5-02:ask-control-chars');
    },
  },

  {
    id: 'T2-R5-03',
    tier: 2,
    feature: 'R5',
    name: 'API enforces HTTP 413 Payload Too Large on >32KB standard & >16KB /api/agent bodies',
    async fn(ctxEnv) {
      const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, name: 'X'.repeat(300_000) }),
      });
      assert.equal(res.status, 413, `Expected 413 for oversized payload, got ${res.status}`);
      assertApiSecurityHeaders(res, 'T2-R5-03');

      const agentBig = await fetch(`${ctxEnv.targetUrl}/api/agent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'iching', question: 'Y'.repeat(20_000) }),
      });
      assert.equal(agentBig.status, 413);
    },
  },

  {
    id: 'T2-R5-04',
    tier: 2,
    feature: 'R5',
    name: 'API enforces HTTP 429 rate limit with Retry-After using isolated test IP',
    async fn(ctxEnv) {
      if (ctxEnv.isLiveUrl && !ctxEnv.testRateLimit) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/health`);
        assert.equal(res.status, 200);
        assertApiSecurityHeaders(res, 'T2-R5-04:live-safe-check');
        return;
      }

      let hit429 = null;
      const rateHeaders = ctxEnv.isLiveUrl ? {} : { 'x-vercel-forwarded-for': '198.51.100.42' };
      for (let sent = 0; sent < 105 && !hit429; sent += 35) {
        const responses = await Promise.all(
          Array.from({ length: 35 }, () =>
            fetch(`${ctxEnv.targetUrl}/api/locations?q=Ha&limit=1`, { headers: rateHeaders }),
          ),
        );
        hit429 = responses.find((r) => r.status === 429) ?? null;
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
        assert.equal(contentType.includes('application/octet-stream'), false);
        assert.equal(text.includes('PHA_TOAI_BY_BRANCH_MOD3'), false);
        assert.equal(text.includes('VM-CT-'), false);
        assert.equal(text.includes('VM-PT-'), false);
        assert.equal(text.includes('ephemeris_1900_2100.bin'), false);
        assert.equal(text.includes('sourceMappingURL'), false);
      }
    },
  },

  {
    id: 'T2-R5-06',
    tier: 2,
    feature: 'R5',
    name: 'Prototype-pollution JSON payloads (__proto__/constructor) cannot poison API handlers',
    async fn(ctxEnv) {
      const demoRaw = JSON.stringify(DEMO_BIRTH_INPUT);
      const rawPolluted = `{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},${demoRaw.slice(1)}`;
      assert.equal(rawPolluted.includes('"__proto__"'), true, 'Payload must transmit literal "__proto__" key over JSON wire');
      const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: rawPolluted,
      });
      assert.ok(res.status === 200 || res.status === 400);
      const health = await fetch(`${ctxEnv.targetUrl}/api/health`);
      assert.equal(health.status, 200);
      const hj = await health.json();
      assert.equal(hj.polluted, undefined);
    },
  },

  {
    id: 'T2-R5-07',
    tier: 2,
    feature: 'R5',
    name: '/api/agent rejects unknown action, bad ISO timestamp, invalid coins & control chars with 400 + CORS * and enforces 429',
    async fn(ctxEnv) {
      const invalidCases = [
        { action: 'hack' },
        { action: 'chart', createdAt: 'not-a-timestamp' },
        { action: 'iching', question: 'bad\u0000input' },
        { action: 'iching', coins: [5, 7, 8, 7, 8, 7] },
        { action: 'ask', date: '1996-05-15', time: '14:30', question: 'ab' },
      ];
      for (const body of invalidCases) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/agent`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        });
        assert.equal(res.status, 400, `Expected 400 for ${JSON.stringify(body)}, got ${res.status}`);
        assert.equal(res.headers.get('access-control-allow-origin'), '*');
      }

      if (!ctxEnv.isLiveUrl || ctxEnv.testRateLimit) {
        const rateHeaders = {
          'content-type': 'application/json',
          ...(ctxEnv.isLiveUrl ? {} : { 'x-vercel-forwarded-for': '198.51.100.77' }),
        };
        const agentBurst = await Promise.all(
          Array.from({ length: 30 }, () =>
            fetch(`${ctxEnv.targetUrl}/api/agent`, {
              method: 'POST',
              headers: rateHeaders,
              body: JSON.stringify({ action: 'iching', question: 'Rate check?', coins: [7, 8, 9, 7, 8, 6] }),
            }),
          ),
        );
        const hit429 = agentBurst.find((r) => r.status === 429) ?? null;
        assert.ok(hit429, 'Expected /api/agent 25-rpm rate limit to trigger HTTP 429 under 30 concurrent calls');
        assert.equal(hit429.headers.get('access-control-allow-origin'), '*');
        assert.ok((hit429.headers.get('retry-after') ?? '').length > 0, 'Missing Retry-After on /api/agent 429');
      }
    },
  },
];
