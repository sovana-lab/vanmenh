import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  answerStep2AndLock,
  assertApiSecurityHeaders,
  assertBuiltBundleSecurity,
  assertDonateContent,
  assertNoDefaultJargon,
  assertStateLayoutAndAxe,
  assertThemeApplied,
  branchCenterCoords,
  CHI_LEAK_REGEX,
  copyDonateAccountAndVerify,
  createSession,
  DEMO_BIRTH_INPUT,
  DEMO_PROFILE_HASH,
  fillBirthProfile,
  fillInput,
  FORBIDDEN_BUNDLE_IDENTIFIERS,
  goToStep2FromStep1,
  openApp,
  openPosterModal,
  openScholarlyXRay,
  openStep1Calibration,
  ORDERED_GRID_BRANCHES,
  proceedStep2ToStep3,
  selectLocationCombobox,
  setTheme,
  switchExpertTab,
  switchExtendedSubTab,
  toggleSacredAudio,
  visibleScreenLocator,
  waitForLoadedFonts,
} from './_helpers.mjs';

const BRANCH_NAMES_VI = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ',
  'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
];

export const TIER1_TESTS = [
  // =========================================================================
  // R1: Paper Sanctuary, 5-Tab Workspace, Modals & Sacred Audio (6)
  // =========================================================================
  {
    id: 'T1-R1-01',
    tier: 1,
    feature: 'R1',
    name: 'Root / opens Paper Sanctuary Hero + Step 1 Form (0 Three.js/WebGL) and supports instant Gieo Quẻ bypass',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await waitForLoadedFonts(s.page);

        await s.page.locator('header.vm-clean-header').waitFor({ state: 'visible' });
        await s.page.locator('section.vm-hero-banner').waitFor({ state: 'visible' });
        await s.page.locator('#step1-form-heading').waitFor({ state: 'visible' });
        assert.equal(await s.page.locator('[data-testid="sacred-sanctuary-webgl"]').count(), 0);
        assert.equal(await s.page.locator('[data-testid="sacred-sanctuary-fallback-2d"]').count(), 0);
        await assertNoDefaultJargon(s.page, 'T1-R1-01:landing');
        await assertStateLayoutAndAxe(s.page, 'T1-R1-01:landing');

        await s.page.getByRole('button', { name: /Gieo Quẻ Hỏi Việc Ngay/i }).click();
        await s.page.locator('nav.vm-expert-tabs').waitFor({ state: 'visible' });
        await s.page.locator('#bazi-missing-heading').waitFor({ state: 'visible' });
        await s.page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T1-R1-01:instant-divination');
        s.assertClean('T1-R1-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R1-02',
    tier: 1,
    feature: 'R1',
    name: 'Tab 1 Bắt Mạch renders Tâm Điểm 30s, Tử Huyệt, 6 aspects, 3 past years, 5+7 scores & 12-month wave',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await visibleScreenLocator(s.page, '#tam-diem-heading').waitFor({ state: 'visible' });
        await visibleScreenLocator(s.page, '#six-aspects-heading').waitFor({ state: 'visible' });
        await visibleScreenLocator(s.page, '#past-years-heading').waitFor({ state: 'visible' });
        await visibleScreenLocator(s.page, '#scores-heading').waitFor({ state: 'visible' });
        await visibleScreenLocator(s.page, '#wave-heading').waitFor({ state: 'visible' });

        // Expand 5 -> 12 palace scores
        assert.equal(await visibleScreenLocator(s.page, 'button.vm-score-row').count(), 5);
        await s.page.getByRole('button', { name: /Xem tiếp chỉ số 7 cung còn lại/i }).click();
        assert.equal(await visibleScreenLocator(s.page, 'button.vm-score-row').count(), 12);

        // Monthly wave month switcher
        const waveSection = visibleScreenLocator(s.page, 'section[aria-labelledby="wave-heading"]');
        const m8Btn = waveSection.locator('button.vm-quick-city-pill', { hasText: /^T8/ }).first();
        await m8Btn.click();
        assert.match((await waveSection.innerText()) ?? '', /Tháng 8/i);
        await assertNoDefaultJargon(s.page, 'T1-R1-02:bat-mach');
        await assertStateLayoutAndAxe(s.page, 'T1-R1-02:bat-mach');
        s.assertClean('T1-R1-02');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R1-03',
    tier: 1,
    feature: 'R1',
    name: 'Tab 2 Lá Số 12 Cung renders 4x4 grid, Tam Phương sightlines, Vô Chính Diệu & SelectedPalaceDrawer',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        // 1992-03-09 10:00 produces Mệnh Vô Chính Diệu borrowing Thiên Cơ & Thiên Lương
        await openApp(s.page, ctxEnv.targetUrl);
        await fillBirthProfile(s.page, {
          fullName: 'Kiểm Tra Mệnh VCD',
          gender: 'female',
          day: 9,
          month: 3,
          year: 1992,
          hour: 10,
          minute: 0,
          birthLocation: 'Hà Nội',
        });
        await s.page.getByRole('button', { name: /Xem lá số & luận giải ngay/i }).first().click();
        await switchExpertTab(s.page, 'la-so');

        const screenGrid = visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid').first();
        await screenGrid.waitFor({ state: 'visible' });
        const palaceCells = screenGrid.locator('.laso-palace[role="button"]');
        await palaceCells.first().waitFor({ state: 'visible' });
        assert.equal(await palaceCells.count(), 12);

        const menhCell = screenGrid.locator('.laso-palace.menh-palace');
        const menhText = (await menhCell.innerText()) ?? '';
        assert.ok(menhText.includes('Vô Chính Diệu'));
        assert.ok(menhText.includes('Mượn:'));
        assert.ok(menhText.includes('Thiên Cơ') && menhText.includes('Thiên Lương'));
        assert.ok((await menhCell.locator('.tuan-triet-pill', { hasText: 'T' }).count()) >= 1);

        // Verify all 12 cells + geodesic Tam Phương Tứ Chính SVG paths + Drawer
        for (let idx = 0; idx < 12; idx++) {
          const cell = palaceCells.nth(idx);
          const isMenh = await cell.evaluate((el) => el.classList.contains('menh-palace'));
          await cell.click();
          const sightlinePaths = screenGrid.locator('svg[viewBox="0 0 400 400"] path');
          assert.equal(await sightlinePaths.count(), 4);
          const branch = ORDERED_GRID_BRANCHES[idx];
          const [sx, sy] = branchCenterCoords(branch);
          const [t1x, t1y] = branchCenterCoords((branch + 4) % 12);
          const [t2x, t2y] = branchCenterCoords((branch + 8) % 12);
          const [xx, xy] = branchCenterCoords((branch + 6) % 12);
          assert.equal(await sightlinePaths.nth(0).getAttribute('d'), `M ${sx} ${sy} L ${t1x} ${t1y}`);
          assert.equal(await sightlinePaths.nth(1).getAttribute('d'), `M ${sx} ${sy} L ${t2x} ${t2y}`);
          assert.equal(await sightlinePaths.nth(2).getAttribute('d'), `M ${t1x} ${t1y} L ${t2x} ${t2y}`);
          assert.equal(await sightlinePaths.nth(3).getAttribute('d'), `M ${sx} ${sy} L ${xx} ${xy}`);
          assert.equal(await sightlinePaths.nth(3).getAttribute('stroke'), 'var(--astral-gold)');

          const drawer = s.page.locator('aside.vm-palace-drawer[role="dialog"]');
          await drawer.waitFor({ state: 'visible' });
          if (isMenh) {
            await assertStateLayoutAndAxe(s.page, 'T1-R1-03:palace-drawer-vcd');
          }
          await s.page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
          await drawer.waitFor({ state: 'detached' });
        }

        // Zoom selector check
        await s.page.locator('[aria-label="Thu phóng bản đồ 12 cung"]').getByRole('button', { name: '125%' }).click();
        assert.equal(
          await s.page.locator('[aria-label="Thu phóng bản đồ 12 cung"]').getByRole('button', { name: '125%' }).getAttribute('aria-pressed'),
          'true',
        );
        await s.page.locator('[aria-label="Thu phóng bản đồ 12 cung"]').getByRole('button', { name: '100%' }).click();
        await assertNoDefaultJargon(s.page, 'T1-R1-03:la-so');
        s.assertClean('T1-R1-03');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R1-04',
    tier: 1,
    feature: 'R1',
    name: 'Tabs 3 & 4 Chuyên Gia (6C) + X-Ray Drawer + Hỏi Chuyên Gia live Q&A execute cleanly',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);

        // Tab 3: Chuyên Gia (6C)
        await switchExpertTab(s.page, 'chuyen-gia');
        assert.equal(await visibleScreenLocator(s.page, 'article[id^="chapter-"]').count(), 6);
        await s.page.getByRole('button', { name: /Hiện sẵn nguồn cổ thư ở mọi chương/i }).click();
        await assertNoDefaultJargon(s.page, 'T1-R1-04:chuyen-gia');
        await assertStateLayoutAndAxe(s.page, 'T1-R1-04:chuyen-gia');

        // Plain-text dossier copy check (0 raw enums)
        await s.page.getByRole('button', { name: /Chép bản chữ/i }).click();
        await s.page.waitForFunction(
          () =>
            Array.from(document.querySelectorAll('button')).some(
              (b) =>
                !b.closest('[data-testid="print-full-dossier"], .vm-print-dossier') &&
                /Đã chép toàn bài/i.test(b.textContent ?? ''),
            ),
          null,
          { timeout: 4_000 },
        );
        const dossierText = await s.page.evaluate(() => navigator.clipboard.readText());
        assert.ok(dossierText.includes('SHA-256'), 'Copied text dossier missing SHA-256');
        assert.equal(/\b(HOSPITAL_VERIFIED|INVARIANT_INTERSECTION|IN_PROGRESS|VN_HISTORICAL)\b/.test(dossierText), false, 'Copied dossier leaked raw enum');

        // Scholarly X-Ray Drawer
        const xray = await openScholarlyXRay(s.page);
        const xrayText = (await xray.innerText()) ?? '';
        assert.ok(xrayText.includes('SHA-256'));
        assert.ok((await xray.locator('[lang="zh-Hant"]').count()) >= 1);
        assert.ok((await xray.locator('em').count()) >= 1);
        assert.match(xrayText, /\d+\.\d{3}%/);
        await assertStateLayoutAndAxe(s.page, 'T1-R1-04:xray-drawer');
        await s.page.keyboard.press('Escape');
        await xray.waitFor({ state: 'detached' });

        // Tab 4: Hỏi Chuyên Gia
        await switchExpertTab(s.page, 'hoi-chuyen-gia');
        assert.equal(
          await s.page.locator('[role="group"][aria-label="Chọn chủ đề hỏi chuyên gia"] button').count(),
          7,
        );
        await fillInput(s.page, '#vm-expert-question-input', 'Năm 2028 có nên mua nhà không?');
        await s.page.getByRole('button', { name: /Xem Chuyên Gia Luận/i }).click();
        const answerSheet = visibleScreenLocator(s.page, 'article.vm-qa-answer-sheet');
        await answerSheet.waitFor({ state: 'visible', timeout: 12_000 });
        const ansText = (await answerSheet.innerText()) ?? '';
        assert.match(ansText, /Mã bài\s+VM-[A-Z0-9]+/);
        await assertNoDefaultJargon(s.page, 'T1-R1-04:hoi-chuyen-gia');
        await assertStateLayoutAndAxe(s.page, 'T1-R1-04:hoi-chuyen-gia');
        s.assertClean('T1-R1-04');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R1-05',
    tier: 1,
    feature: 'R1',
    name: 'Background audio Play/Mute button toggles state and persists across reload',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await toggleSacredAudio(s.page, true);
        await s.page.reload({ waitUntil: 'networkidle' });
        assert.equal(
          await s.page.evaluate(() => window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1')),
          '1',
          'Audio preference must persist across reload',
        );
        // Browser autoplay policy suspends Web Audio until the first post-reload user gesture
        await s.page.locator('#step1-form-heading').click();
        const btn = s.page.locator('[data-testid="global-audio-toggle"]').first();
        await s.page.waitForFunction(
          () => document.querySelector('[data-testid="global-audio-toggle"]')?.getAttribute('aria-pressed') === 'true',
          null,
          { timeout: 3_000 },
        );
        assert.equal(await btn.getAttribute('aria-pressed'), 'true');
        await toggleSacredAudio(s.page, false);
        s.assertClean('T1-R1-05');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R1-06',
    tier: 1,
    feature: 'R1',
    name: 'Tab 5 Mở Rộng switches cleanly across Bát Tự/Lục Hào, Khảo Giờ Sinh & Tiện ích sub-tabs',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExtendedSubTab(s.page, 'bazi-liuyao');
        await visibleScreenLocator(s.page, '#bazi-card-heading').waitFor({ state: 'visible' });
        await s.page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
        const table = visibleScreenLocator(s.page, '[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]');
        await table.waitFor({ state: 'visible' });
        assert.equal(await table.locator('tbody tr').count(), 6);

        await switchExtendedSubTab(s.page, 'khao-gio');
        await s.page.getByRole('button', { name: /Bắt đầu bài Khảo Giờ Sinh ngay/i }).click();
        await s.page.locator('#step2-question-heading').waitFor({ state: 'visible' });

        await switchExtendedSubTab(s.page, 'tien-ich');
        await s.page.getByRole('button', { name: /Hợp Bàn Vợ Chồng/i }).waitFor({ state: 'visible' });
        await assertDonateContent(visibleScreenLocator(s.page, 'section.vm-donate-card'), 'T1-R1-06:inline-donate');
        await assertNoDefaultJargon(s.page, 'T1-R1-06:tien-ich');
        s.assertClean('T1-R1-06');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // R2: Tử Vi & Tứ Trụ Accuracy, Lunar/Leap, Dual-Silo & Q&A/Hợp Bàn (6)
  // =========================================================================
  {
    id: 'T1-R2-01',
    tier: 1,
    feature: 'R2',
    name: 'Demo profile /api/chart/bundle matches Lá Số Thiên Bàn and lunar leap conversion',
    async fn(ctxEnv) {
      const bundleRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(DEMO_BIRTH_INPUT),
      });
      assert.equal(bundleRes.status, 200, 'POST /api/chart/bundle failed');
      const bundle = await bundleRes.json();
      assert.equal(bundle.activeSheet?.palacesByBranch?.length, 12);
      assert.equal(bundle.expertReport?.mode, 'FULL');
      const menhPalace = bundle.activeSheet.palacesByBranch[bundle.activeSheet.menhBranch];
      assert.ok(menhPalace, 'Missing Mệnh palace in API bundle');
      assert.equal(bundle.temporal?.lunarActive?.lunarYear, 2006);
      assert.equal(bundle.temporal?.lunarActive?.lunarMonth, 7);
      assert.equal(bundle.temporal?.lunarActive?.lunarDay, 8);
      assert.equal(bundle.temporal?.lunarActive?.isLeapMonth, true);

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExpertTab(s.page, 'la-so');
        const menhCell = visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid')
          .first()
          .locator('.laso-palace.menh-palace');
        const menhText = (await menhCell.innerText()) ?? '';
        assert.ok(
          menhText.includes(menhPalace.branchVi) && menhText.includes(`${menhPalace.stemVi[0]}.${menhPalace.branchVi}`),
          `Lá Số Mệnh cell '${menhText}' did not match API Mệnh '${menhPalace.stemVi} ${menhPalace.branchVi}'`,
        );
        s.assertClean('T1-R2-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R2-02',
    tier: 1,
    feature: 'R2',
    name: 'Phá Toái placement follows [9,1,5] across all mod-3 branches, Đắc stars have grounded claims, and 0 "giao际"',
    async fn(ctxEnv) {
      const cases = [
        {
          label: '1996 Bính Tý (mod3===0)',
          input: { ...DEMO_BIRTH_INPUT, year: 1996, month: 5, day: 15, hour: 10, minute: 30 },
          expectedBranch: 9,
          forbiddenBranch: 5,
        },
        {
          label: '2006 Bính Tuất (mod3===1)',
          input: DEMO_BIRTH_INPUT,
          expectedBranch: 1,
          forbiddenBranch: 9,
        },
        {
          label: '1998 Mậu Dần (mod3===2)',
          input: { ...DEMO_BIRTH_INPUT, year: 1998, month: 5, day: 15, hour: 10, minute: 30 },
          expectedBranch: 5,
          forbiddenBranch: 9,
        },
      ];

      let totalDacStars = 0;
      let matchedDacInterpretation = false;

      for (const tc of cases) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(tc.input),
        });
        assert.equal(res.status, 200, `${tc.label} /api/chart/bundle failed`);
        const rawText = await res.text();
        assert.equal(rawText.includes('giao际'), false, `${tc.label}: Bundle leaked CJK typo giao际`);
        const bundle = JSON.parse(rawText);
        assert.ok((bundle.totalKbRulesLoaded ?? 0) >= 550, `${tc.label}: Expected totalKbRulesLoaded >= 550`);

        const getPalaceStars = (branchIdx) => {
          const p = bundle.activeSheet.palacesByBranch[branchIdx];
          return [...(p.majorStars ?? []), ...(p.minorStars ?? [])].map((st) => st.name);
        };
        const expectedStars = getPalaceStars(tc.expectedBranch);
        const forbiddenStars = getPalaceStars(tc.forbiddenBranch);
        assert.ok(
          expectedStars.includes('Phá Toái'),
          `${tc.label}: Expected Phá Toái at branch ${tc.expectedBranch} (${BRANCH_NAMES_VI[tc.expectedBranch]}), got [${expectedStars.join(', ')}]`,
        );
        assert.equal(
          forbiddenStars.includes('Phá Toái'),
          false,
          `${tc.label}: Phá Toái must NOT be at branch ${tc.forbiddenBranch} (${BRANCH_NAMES_VI[tc.forbiddenBranch]})`,
        );

        const dacStarsInChart = [];
        for (const p of bundle.activeSheet.palacesByBranch) {
          for (const st of p.majorStars ?? []) {
            if (st.brightness === 'Đắc') {
              dacStarsInChart.push({ starName: st.name, palaceName: p.palaceName });
            }
          }
        }
        totalDacStars += dacStarsInChart.length;
        const chips = [
          ...(bundle.allProvenanceChips ?? []),
          ...((bundle.domainSections ?? []).flatMap((sec) => sec.items ?? [])),
        ];
        for (const dac of dacStarsInChart) {
          const hasClaim = chips.some(
            (c) =>
              typeof c.claimVi === 'string' &&
              c.claimVi.trim().length > 10 &&
              typeof c.classicalSource === 'string' &&
              c.classicalSource.trim().length > 0 &&
              (`${c.premisesSummaryVi ?? ''} ${c.badgeText ?? ''} ${c.claimVi}`.includes(dac.starName)),
          );
          if (hasClaim) {
            matchedDacInterpretation = true;
          }
        }
      }

      assert.ok(totalDacStars > 0, 'Expected at least one major star with "Đắc" brightness across test charts');
      assert.equal(
        matchedDacInterpretation,
        true,
        'Expected at least one "Đắc" brightness star to have a non-empty grounded interpretation chip',
      );
    },
  },

  {
    id: 'T1-R2-03',
    tier: 1,
    feature: 'R2',
    name: 'Bát Tự Tứ Trụ includes 4 pillars, Dụng Thần, Đại Vận start age & renders in Mở Rộng tab',
    async fn(ctxEnv) {
      const res = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(DEMO_BIRTH_INPUT),
      });
      assert.equal(res.status, 200);
      const bundle = await res.json();
      assert.equal(bundle.bazi?.pillars?.length, 4, 'Expected 4 Bát Tự pillars');
      assert.ok(bundle.bazi.dayMasterStemVi, 'Missing dayMasterStemVi');
      assert.equal(typeof bundle.bazi.daiVanStartAge, 'number', 'Expected numeric bazi.daiVanStartAge');
      assert.ok(
        Array.isArray(bundle.bazi.daiVanList) && bundle.bazi.daiVanList.length > 0,
        'Expected non-empty bazi.daiVanList',
      );
      assert.ok(bundle.bazi.phuUcDungThan?.dungThanElementVi, 'Missing Phù Ức Dụng Thần');

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExtendedSubTab(s.page, 'bazi-liuyao');
        await visibleScreenLocator(s.page, '#bazi-card-heading').waitFor({ state: 'visible' });
        const baziText =
          (await visibleScreenLocator(
            s.page,
            'section[aria-labelledby="bazi-card-heading"], [aria-labelledby="bazi-card-heading"]',
          ).innerText()) ?? '';
        assert.ok(baziText.includes(bundle.bazi.dayMasterStemVi), 'UI missing Nhật Chủ stem');
        assert.ok(baziText.includes('Điều Hậu Dụng Thần'), 'UI missing Điều Hậu Dụng Thần');
        assert.ok(baziText.includes('Dụng Thần'), 'UI missing Dụng Thần');
        s.assertClean('T1-R2-03');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R2-04',
    tier: 1,
    feature: 'R2',
    name: 'Dual-silo Nam Phái / Đẩu Số Toàn Thư toggle updates URL hash and .laso-grid content',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExpertTab(s.page, 'la-so');
        const lasoGrid = visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid').first();
        await lasoGrid.waitFor({ state: 'visible' });
        const namPhaiGridText = (await lasoGrid.innerText()) ?? '';
        assert.ok(namPhaiGridText.length > 50, 'Expected .laso-grid content in nam-phai');

        const siloGroup = s.page.locator('[aria-label="Chọn trường phái Tử Vi"]');
        await siloGroup.getByRole('button', { name: 'Đẩu Số Toàn Thư', exact: true }).click();
        await s.page.waitForFunction(() => window.location.hash.includes('silo=toan-thu'));
        await s.page.waitForFunction(
          (prev) => {
            const isVisible = (el) => {
              if (!el || el.closest('[data-testid="print-full-dossier"], .vm-print-dossier')) {
                return false;
              }
              const rect = el.getBoundingClientRect();
              if (rect.height <= 0 || rect.width <= 0) return false;
              for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
                const cs = window.getComputedStyle(cur);
                if (cs.display === 'none' || cs.visibility === 'hidden') return false;
              }
              return true;
            };
            const el = Array.from(
              document.querySelectorAll('.laso-sheet-wrap .laso-grid, .laso-grid'),
            ).find(isVisible);
            return Boolean(el && el.innerText && el.innerText !== prev);
          },
          namPhaiGridText,
          { timeout: 5_000 },
        );
        const toanThuGridText = (await lasoGrid.innerText()) ?? '';
        assert.notEqual(
          toanThuGridText,
          namPhaiGridText,
          'Expected .laso-grid content to update between nam-phai and toan-thu',
        );

        const diffBtn = s.page.getByRole('button', { name: /So sánh Nam \/ Bắc Phái/i }).first();
        await diffBtn.waitFor({ state: 'visible', timeout: 5_000 });
        await diffBtn.click();
        await s.page
          .getByRole('button', { name: /Đang so sánh 2 trường phái/i })
          .waitFor({ state: 'visible', timeout: 5_000 });

        await siloGroup.getByRole('button', { name: 'Nam Phái (VN)', exact: true }).click();
        await s.page.waitForFunction(() => window.location.hash.includes('silo=nam-phai'));
        s.assertClean('T1-R2-04');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R2-05',
    tier: 1,
    feature: 'R2',
    name: '/api/calendar/convert converts solar dates to accurate VN lunar dates',
    async fn(ctxEnv) {
      const cases = [
        { year: 2006, month: 8, day: 31, ly: 2006, lm: 7, ld: 8, leap: true },
        { year: 1985, month: 4, day: 16, ly: 1985, lm: 2, ld: 27, leap: true },
        { year: 1992, month: 3, day: 9, ly: 1992, lm: 2, ld: 6, leap: false },
      ];
      for (const c of cases) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/calendar/convert`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            mode: 'solar-to-lunar',
            year: c.year,
            month: c.month,
            day: c.day,
            calendarMode: 'VN_HISTORICAL',
            leapMonthPolicy: 'keep',
          }),
        });
        assert.equal(res.status, 200, `Failed for ${c.year}-${c.month}-${c.day}`);
        const json = await res.json();
        const lunar = json.lunar;
        assert.equal(lunar.lunarYear, c.ly);
        assert.equal(lunar.lunarMonth, c.lm);
        assert.equal(lunar.lunarDay, c.ld);
        assert.equal(Boolean(lunar.isLeapMonth), c.leap);
      }
    },
  },

  {
    id: 'T1-R2-06',
    tier: 1,
    feature: 'R2',
    name: '/api/expert/ask (all 7 topics) and /api/hop-ban compute deterministic readings with 0 leaks',
    async fn(ctxEnv) {
      for (const topicId of [
        'cong-danh',
        'tien-bac',
        'tinh-duyen',
        'nha-dat',
        'suc-khoe',
        'con-cai',
        'nam-hien-tai',
      ]) {
        const askRes = await fetch(`${ctxEnv.targetUrl}/api/expert/ask`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            birthInput: DEMO_BIRTH_INPUT,
            topicId,
            questionText: `Luận giúp tôi chủ đề ${topicId} năm 2027`,
          }),
        });
        assert.equal(askRes.status, 200, `Topic ${topicId} failed`);
        const raw = await askRes.text();
        assert.equal(raw.includes('VM-CT-'), false);
        assert.equal(raw.includes('VM-PT-'), false);
        const parsed = JSON.parse(raw);
        assert.equal(parsed.answer?.mode, 'FULL');
        assert.match(parsed.answer?.code ?? '', /^VM-[A-Z0-9]+$/);
      }

      const hopRes = await fetch(`${ctxEnv.targetUrl}/api/hop-ban`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          personA: DEMO_BIRTH_INPUT,
          personB: { ...DEMO_BIRTH_INPUT, gender: 'female', year: 2007, month: 4, day: 16 },
          activeSilo: 'nam-phai',
          targetYear: 2026,
        }),
      });
      assert.equal(hopRes.status, 200);
      const hopJson = await hopRes.json();
      assert.equal(hopJson.crossPhiHoaFlights?.length, 8);
      assert.ok(hopJson.honNhan?.totalScore >= 15 && hopJson.hopTac?.totalScore >= 15);
    },
  },

  // =========================================================================
  // R3: Birth Date, Time & Location Autocomplete Input UX (5)
  // =========================================================================
  {
    id: 'T1-R3-01',
    tier: 1,
    feature: 'R3',
    name: 'Fresh Step 1 starts blank, supports 3 presets + reset, and renders live lunar telemetry',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await openStep1Calibration(s.page);
        assert.equal(await s.page.locator('#vm-fullname').inputValue(), '');
        assert.equal(await s.page.locator('#vm-year').inputValue(), '');

        await s.page.getByRole('button', { name: 'Sài Gòn 1968' }).click();
        await s.page.waitForFunction(
          () =>
            (document.querySelector('#vm-year')?.value ?? '') === '1968' &&
            (document.querySelector('#vm-fullname')?.value ?? '').includes('Sài Gòn 1968'),
          null,
          { timeout: 4_000 },
        );

        await s.page.getByRole('button', { name: /Huế 1985/i }).click();
        await s.page.waitForFunction(
          () =>
            (document.querySelector('#vm-year')?.value ?? '') === '1985' &&
            (document.querySelector('#vm-month')?.value ?? '') === '4' &&
            (document.querySelector('#vm-day')?.value ?? '') === '16' &&
            (document.querySelector('#vm-fullname')?.value ?? '').includes('Huế 1985'),
          null,
          { timeout: 4_000 },
        );

        await s.page.getByRole('button', { name: /Hà Nội → TP\.HCM 1996/i }).click();
        await s.page.waitForFunction(
          () =>
            (document.querySelector('#vm-year')?.value ?? '') === '1996' &&
            (document.querySelector('#vm-month')?.value ?? '') === '10' &&
            (document.querySelector('#vm-day')?.value ?? '') === '12' &&
            (document.querySelector('#vm-fullname')?.value ?? '').includes('Hà Nội → TP.HCM'),
          null,
          { timeout: 4_000 },
        );

        await s.page.getByRole('button', { name: /Xóa mẫu/i }).click();
        await s.page.waitForFunction(
          () =>
            (document.querySelector('#vm-year')?.value ?? '') === '' &&
            (document.querySelector('#vm-fullname')?.value ?? '') === '' &&
            (document.querySelector('#vm-day')?.value ?? '') === '' &&
            (document.querySelector('#vm-month')?.value ?? '') === '',
          null,
          { timeout: 4_000 },
        );
        assert.equal(await s.page.locator('#vm-year').inputValue(), '');
        assert.equal(await s.page.locator('#vm-fullname').inputValue(), '');
        assert.equal(await s.page.locator('#vm-day').inputValue(), '');
        assert.equal(await s.page.locator('#vm-month').inputValue(), '');

        await fillInput(s.page, '#vm-day', '31');
        await fillInput(s.page, '#vm-month', '8');
        await fillInput(s.page, '#vm-year', '2006');
        await fillInput(s.page, '#vm-hour', '1');
        await fillInput(s.page, '#vm-minute', '45');
        await s.page.waitForFunction(
          () => {
            const text = document.querySelector('[aria-labelledby="step1-telemetry-heading"]')?.textContent ?? '';
            return !document.querySelector('#vm-date-error') && text.includes('8/7') && text.includes('2006');
          },
          null,
          { timeout: 6_000 },
        );
        assert.equal(await s.page.locator('#vm-date-error').count(), 0);
        s.assertClean('T1-R3-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R3-02',
    tier: 1,
    feature: 'R3',
    name: 'Birth time certainty modes, Shichen quick-selector and telemetry respond accurately',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await fillBirthProfile(s.page, { day: 31, month: 8, year: 2006, hour: 1, minute: 45 });

        const telemetry = s.page.locator('[aria-labelledby="step1-telemetry-heading"]');
        await s.page.waitForFunction(
          () => /Sửu/i.test(document.querySelector('[aria-labelledby="step1-telemetry-heading"]')?.textContent ?? ''),
          null,
          { timeout: 6_000 },
        );
        assert.match((await telemetry.innerText()) ?? '', /Sửu/i, 'Expected Giờ Sửu for 01:45');

        await fillInput(s.page, '#vm-hour', '10');
        await s.page.waitForFunction(
          () => /Tỵ/i.test(document.querySelector('[aria-labelledby="step1-telemetry-heading"]')?.textContent ?? ''),
          null,
          { timeout: 6_000 },
        );
        assert.match((await telemetry.innerText()) ?? '', /Tỵ/i, 'Expected Giờ Tỵ for 10:45');

        // Quick 12-shichen select
        assert.ok((await s.page.locator('#vm-shichen-quick option').count()) >= 13);

        await s.page.getByRole('button', { name: 'Khoảng buổi' }).click();
        assert.equal(await s.page.locator('#vm-hour').count(), 0);
        assert.equal(
          await s.page.locator('[aria-label="Chọn khoảng buổi sinh"] button').count(),
          5,
        );

        await s.page.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' }).click();
        assert.equal(await s.page.locator('#vm-hour').count(), 0);
        await s.page.getByRole('button', { name: 'Giờ chính xác' }).click();
        await s.page.locator('#vm-hour').waitFor({ state: 'visible' });
        s.assertClean('T1-R3-02');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R3-03',
    tier: 1,
    feature: 'R3',
    name: 'Lunar input with leap month checkbox converts accurately back to solar date',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await openStep1Calibration(s.page);
        await s.page.getByRole('button', { name: 'Âm lịch', exact: true }).click();
        await fillInput(s.page, '#vm-year', '1985');
        await fillInput(s.page, '#vm-month', '2');
        await fillInput(s.page, '#vm-day', '27');
        const leapCb = s.page.locator('#vm-lunar-leap');
        await s.page.waitForFunction(
          () => {
            const el = document.querySelector('#vm-lunar-leap');
            return el instanceof HTMLInputElement && !el.disabled;
          },
          null,
          { timeout: 6_000 },
        );
        assert.equal(await leapCb.isDisabled(), false);
        await leapCb.check();
        await s.page.getByText('Quy đổi Dương lịch: 16/04/1985').waitFor({ state: 'visible' });

        await fillInput(s.page, '#vm-month', '3');
        await s.page.waitForFunction(
          () => {
            const el = document.querySelector('#vm-lunar-leap');
            return el instanceof HTMLInputElement && el.disabled;
          },
          null,
          { timeout: 6_000 },
        );
        assert.equal(await leapCb.isChecked(), false);
        s.assertClean('T1-R3-03');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R3-04',
    tier: 1,
    feature: 'R3',
    name: 'Location autocomplete dropdown renders cleanly without clipping and commits selection',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await openStep1Calibration(s.page);
        const combo = s.page.locator('input[role="combobox"]').first();
        await combo.click();
        await combo.fill('Thái');
        const list = s.page.locator('.vm-autocomplete-list');
        await list.waitFor({ state: 'visible' });
        const metrics = await list.evaluate((el) => {
          const cs = window.getComputedStyle(el);
          const firstItem = el.querySelector('.vm-autocomplete-item');
          const itemCs = firstItem ? window.getComputedStyle(firstItem) : null;
          return {
            overflowY: cs.overflowY,
            scrollW: el.scrollWidth,
            clientW: el.clientWidth,
            itemPadRight: itemCs ? parseFloat(itemCs.paddingRight) : 0,
            count: el.querySelectorAll('[role="option"]').length,
          };
        });
        assert.ok(metrics.count >= 1, 'Expected >= 1 location suggestion');
        assert.ok(
          metrics.scrollW <= metrics.clientW + 1,
          `Autocomplete dropdown horizontal overflow: ${metrics.scrollW} > ${metrics.clientW}`,
        );
        assert.ok(metrics.itemPadRight >= 8, 'Autocomplete item needs right padding >= 8px');

        await selectLocationCombobox(combo, 'Thái Bình');
        await s.page.waitForFunction(
          () => /Thái Bình/i.test(document.querySelector('section[aria-labelledby="step1-form-heading"]')?.textContent ?? ''),
          null,
          { timeout: 6_000 },
        );
        s.assertClean('T1-R3-04');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R3-05',
    tier: 1,
    feature: 'R3',
    name: 'Current location migration distance and target palace display in Step 1 telemetry',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await fillBirthProfile(s.page, {
          day: 31,
          month: 8,
          year: 2006,
          hour: 1,
          minute: 45,
          birthLocation: 'Thái Bình',
          currentLocation: 'Hà Nội',
        });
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
        assert.match(telemetry, /Cung/i);
        s.assertClean('T1-R3-05');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // R4: System-Wide Light & Dark Mode, VietQR & Poster Completeness (5)
  // =========================================================================
  {
    id: 'T1-R4-01',
    tier: 1,
    feature: 'R4',
    name: 'Default hoang-giay theme toggles cleanly to son-mai (Dark) and back across root <html>',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await assertThemeApplied(s.page, 'hoang-giay');
        await setTheme(s.page, 'son-mai');
        await assertThemeApplied(s.page, 'son-mai');
        await assertStateLayoutAndAxe(s.page, 'T1-R4-01:son-mai-landing');
        await setTheme(s.page, 'hoang-giay');
        await assertThemeApplied(s.page, 'hoang-giay');
        s.assertClean('T1-R4-01');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R4-02',
    tier: 1,
    feature: 'R4',
    name: 'Selected son-mai Dark theme persists across reload, Khảo Giờ Sinh, and all 5 Expert Tabs',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await setTheme(s.page, 'son-mai');
        await s.page.reload({ waitUntil: 'networkidle' });
        await assertThemeApplied(s.page, 'son-mai');

        await fillBirthProfile(s.page, { day: 15, month: 8, year: 1995, hour: 9, minute: 0 });
        await assertThemeApplied(s.page, 'son-mai');
        await assertStateLayoutAndAxe(s.page, 'T1-R4-02:step1-dark');

        await goToStep2FromStep1(s.page);
        await assertThemeApplied(s.page, 'son-mai');
        await assertStateLayoutAndAxe(s.page, 'T1-R4-02:step2-dark');

        await answerStep2AndLock(s.page);
        await proceedStep2ToStep3(s.page);
        await assertThemeApplied(s.page, 'son-mai');
        await assertStateLayoutAndAxe(s.page, 'T1-R4-02:bat-mach-dark');
        s.assertClean('T1-R4-02');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R4-03',
    tier: 1,
    feature: 'R4',
    name: 'All modals and drawers (Saved, Donate, Hợp Bàn, X-Ray) pass WCAG 2.1 AA in both themes',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        for (const theme of ['hoang-giay', 'son-mai']) {
          await setTheme(s.page, theme);
          await assertThemeApplied(s.page, theme);

          await s.page.getByRole('button', { name: /Hồ sơ đã lưu \(/i }).click();
          await s.page.locator('#saved-profiles-title').waitFor({ state: 'visible' });
          await assertStateLayoutAndAxe(s.page, `T1-R4-03:${theme}:saved-modal`);
          await s.page.getByRole('button', { name: 'Đóng sổ lưu hồ sơ' }).click();

          await s.page.getByTestId('donate-trigger').click();
          const donateModal = s.page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]');
          await donateModal.waitFor({ state: 'visible' });
          await assertStateLayoutAndAxe(s.page, `T1-R4-03:${theme}:donate-modal`);
          await donateModal.getByRole('button', { name: 'Đóng cửa sổ ủng hộ' }).click();

          await s.page.getByRole('button', { name: 'Hợp bàn 2 lá số' }).click();
          await s.page.getByTestId('run-hopban-btn').click();
          await s.page.getByTestId('hopban-report-view').waitFor({ state: 'visible', timeout: 10_000 });
          await assertStateLayoutAndAxe(s.page, `T1-R4-03:${theme}:hopban-modal`);
          await s.page.getByRole('button', { name: 'Đóng cửa sổ Hợp bàn' }).click();

          const xray = await openScholarlyXRay(s.page);
          await assertStateLayoutAndAxe(s.page, `T1-R4-03:${theme}:xray-drawer`);
          await s.page.keyboard.press('Escape');
          await xray.waitFor({ state: 'detached' });
        }
        s.assertClean('T1-R4-03');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R4-04',
    tier: 1,
    feature: 'R4',
    name: 'MB Bank VietQR modal & Mở Rộng inline card stay crisp white (#FFFFFF) in Light and Dark modes',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await switchExtendedSubTab(s.page, 'tien-ich');
        for (const theme of ['hoang-giay', 'son-mai']) {
          await setTheme(s.page, theme);
          await assertThemeApplied(s.page, theme);
          const inlineDonate = visibleScreenLocator(s.page, 'section.vm-donate-card');
          await assertDonateContent(inlineDonate, `T1-R4-04:${theme}:inline`);
          await copyDonateAccountAndVerify(s.page, inlineDonate, `T1-R4-04:${theme}:inline-copy`);

          await s.page.getByTestId('donate-trigger').click();
          const donateModal = s.page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]');
          await donateModal.waitFor({ state: 'visible' });
          await assertDonateContent(donateModal, `T1-R4-04:${theme}:modal`);
          await copyDonateAccountAndVerify(s.page, donateModal, `T1-R4-04:${theme}:modal-copy`);
          await donateModal.getByRole('button', { name: 'Đóng cửa sổ ủng hộ' }).click();
          await donateModal.waitFor({ state: 'detached' });
        }
        s.assertClean('T1-R4-04');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R4-05',
    tier: 1,
    feature: 'R4',
    name: 'Archival Poster loads LXGW WenKai TC, displays all palace minor stars without cutoff, and exports 3200x2400 PNG',
    async fn(ctxEnv) {
      const SHA_STAR_NAMES = new Set([
        'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp',
        'Thiên Hình', 'Thiên Riêu', 'Cô Thần', 'Quả Tú', 'Thiên Không', 'Tang Môn',
        'Bạch Hổ', 'Điếu Khách', 'Thiên Hư', 'Thiên Khốc', 'Thiên La', 'Địa Võng',
        'Thiên Thương', 'Thiên Sứ', 'Kiếp Sát', 'Phá Toái', 'Đẩu Quân', 'Lưu Hà',
      ]);

      const candidateProfiles = [
        { input: DEMO_BIRTH_INPUT, hash: DEMO_PROFILE_HASH },
        {
          input: { ...DEMO_BIRTH_INPUT, year: 1968, month: 5, day: 15, hour: 1, minute: 15, birthLocation: 'Sài Gòn' },
          hash: '#name=S%C3%A0i+G%C3%B2n+1968&g=male&y=1968&m=5&d=15&h=1&min=15&calin=solar&hmode=EXACT_TIME&loc=S%C3%A0i+G%C3%B2n&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi',
        },
        {
          input: { ...DEMO_BIRTH_INPUT, year: 1984, month: 2, day: 16, hour: 6, minute: 0, birthLocation: 'Hà Nội' },
          hash: '#name=Gi%C3%A1p+T%C3%BD+1984&g=male&y=1984&m=2&d=16&h=6&min=0&calin=solar&hmode=EXACT_TIME&loc=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi',
        },
      ];

      let chosenBundle = null;
      let chosenHash = DEMO_PROFILE_HASH;
      for (const cand of candidateProfiles) {
        const bundleRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(cand.input),
        });
        assert.equal(bundleRes.status, 200);
        const bundle = await bundleRes.json();
        const found = bundle.activeSheet.palacesByBranch.filter((p) => {
          const minors = p.minorStars ?? [];
          const catCount = minors.filter((st) => !SHA_STAR_NAMES.has(st.name) && st.sihuaTransform !== 'Hóa Kỵ').length;
          const hungCount = minors.filter((st) => SHA_STAR_NAMES.has(st.name) || st.sihuaTransform === 'Hóa Kỵ').length;
          return catCount > 6 || hungCount > 6 || minors.length > 12;
        });
        if (found.length >= 1) {
          chosenBundle = bundle;
          chosenHash = cand.hash;
          break;
        }
      }
      assert.ok(chosenBundle, 'Expected at least one dense palace across candidate profiles');

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${chosenHash}`);
        const posterDialog = await openPosterModal(s.page);
        await s.page.waitForFunction(() => {
          const styleEl = document.querySelector(
            '[role="dialog"][aria-labelledby="poster-modal-title"] svg[viewBox="0 0 1600 1200"] defs style',
          );
          return Boolean(styleEl?.textContent?.includes('data:font/woff2;base64,'));
        });
        await waitForLoadedFonts(s.page, { requireSacPhong: true });

        const palaceGroupTexts = await posterDialog
          .locator('svg[viewBox="0 0 1600 1200"]')
          .evaluate((svg) => {
            const groups = Array.from(svg.querySelectorAll('g[transform^="translate("]'));
            return groups
              .filter((g) => {
                const rect = g.querySelector('rect');
                return rect && rect.getAttribute('width') === '368' && rect.getAttribute('height') === '236';
              })
              .map((g) => g.textContent ?? '');
          });
        assert.equal(palaceGroupTexts.length, 12, 'Expected 12 palace <g> groups inside Poster SVG');

        for (const palace of chosenBundle.activeSheet.palacesByBranch) {
          const canChiTag = `${palace.stemVi[0] ?? ''}.${palace.branchVi}`;
          const palaceNameUpper = palace.palaceName.toUpperCase();
          const groupText = palaceGroupTexts.find(
            (txt) => txt.includes(canChiTag) && txt.includes(palaceNameUpper),
          );
          assert.ok(groupText, `Could not locate Poster SVG <g> for ${canChiTag} ${palaceNameUpper}`);
          const minorNames = (palace.minorStars ?? []).map((m) => m.name);
          const missing = minorNames.filter((name) => !groupText.includes(name));
          assert.deepEqual(
            missing,
            [],
            `Poster SVG truncated minor stars in ${palaceNameUpper} (${canChiTag}): missing [${missing.join(', ')}]`,
          );
        }

        await posterDialog.getByLabel('Ẩn họ tên & ngày sinh gốc trên ảnh').check();
        const maskedText = (await posterDialog.locator('svg[viewBox="0 0 1600 1200"]').textContent()) ?? '';
        assert.ok(maskedText.toLowerCase().includes('hồ sơ ẩn danh'));

        const [download] = await Promise.all([
          s.page.waitForEvent('download'),
          posterDialog.getByRole('button', { name: 'Tải ảnh rõ nét (.PNG)' }).click(),
        ]);
        const pngPath = path.join(ctxEnv.tmpDir, `t1-r4-05-${Date.now()}.png`);
        await download.saveAs(pngPath);
        const bytes = fs.readFileSync(pngPath);
        assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
        assert.equal(bytes.readUInt32BE(16), 3200);
        assert.equal(bytes.readUInt32BE(20), 2400);

        await posterDialog.getByRole('button', { name: 'Đóng cửa sổ lưu ảnh' }).click();
        await posterDialog.waitFor({ state: 'detached' });
        s.assertClean('T1-R4-05');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // R5: Vercel Serverless /api/*, Agent Oracle, Headers & Bundle Isolation (6)
  // =========================================================================
  {
    id: 'T1-R5-01',
    tier: 1,
    feature: 'R5',
    name: '/api/health and /api/thien-thoi return 200 with strict security headers and valid schemas',
    async fn(ctxEnv) {
      const health = await fetch(`${ctxEnv.targetUrl}/api/health`);
      assert.equal(health.status, 200);
      assertApiSecurityHeaders(health, 'T1-R5-01:/api/health');
      const hj = await health.json();
      assert.equal(hj.ok, true);
      assert.ok(typeof hj.version === 'string' && hj.version.length > 0);
      assert.ok(typeof hj.timestamp === 'string' && !Number.isNaN(Date.parse(hj.timestamp)));

      const tt = await fetch(`${ctxEnv.targetUrl}/api/thien-thoi`);
      assert.equal(tt.status, 200);
      assertApiSecurityHeaders(tt, 'T1-R5-01:/api/thien-thoi');
      const tj = await tt.json();
      assert.ok(tj.solarTerm || tj.solarTermVi);
    },
  },

  {
    id: 'T1-R5-02',
    tier: 1,
    feature: 'R5',
    name: '/api/locations resolves 63 legacy, 34 post-2025, islands & districts without searchTokens leak',
    async fn(ctxEnv) {
      for (const q of ['Sài Gòn', 'Hà Tây', 'Hoàng Sa', 'Quận Hoàn Kiếm, Hà Nội']) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/locations?q=${encodeURIComponent(q)}&limit=5`);
        assert.equal(res.status, 200);
        assertApiSecurityHeaders(res, `T1-R5-02:${q}`);
        const raw = await res.text();
        assert.equal(raw.includes('searchTokens'), false, `Leaked searchTokens for '${q}'`);
        const json = JSON.parse(raw);
        assert.ok(Array.isArray(json.items) && json.items.length >= 1 && json.items.length <= 5);
      }
    },
  },

  {
    id: 'T1-R5-03',
    tier: 1,
    feature: 'R5',
    name: '/api/rectification/init and /step compute Bayesian posteriors without Địa Chi or bank leaks',
    async fn(ctxEnv) {
      const initRes = await fetch(`${ctxEnv.targetUrl}/api/rectification/init`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: { ...DEMO_BIRTH_INPUT, birthTimeMode: 'UNKNOWN' },
        }),
      });
      assert.equal(initRes.status, 200);
      assertApiSecurityHeaders(initRes, 'T1-R5-03:/api/rectification/init');
      const initRaw = await initRes.text();
      assert.equal(initRaw.includes('likelihoodMatrixMicro'), false);
      assert.equal(initRaw.includes('compiledBank'), false);
      const initJson = JSON.parse(initRaw);
      const q = initJson.nextQuestion ?? initJson.questions?.[0];
      assert.ok(q && q.promptVi && q.options?.length >= 2);
      assert.equal(CHI_LEAK_REGEX.test(q.promptVi), false);
      for (const opt of q.options) {
        assert.equal(CHI_LEAK_REGEX.test(opt.labelVi ?? ''), false);
      }

      const stepRes = await fetch(`${ctxEnv.targetUrl}/api/rectification/step`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: { ...DEMO_BIRTH_INPUT, birthTimeMode: 'UNKNOWN' },
          answers: [{ questionId: q.id, optionId: q.options[0].id }],
        }),
      });
      assert.equal(stepRes.status, 200);
      assertApiSecurityHeaders(stepRes, 'T1-R5-03:/api/rectification/step');
      const stepJson = await stepRes.json();
      assert.ok(Array.isArray(stepJson.posteriorDistribution));
      assert.equal(typeof stepJson.confidence, 'number');
    },
  },

  {
    id: 'T1-R5-04',
    tier: 1,
    feature: 'R5',
    name: 'Built client bundle has 0 .map files, index-*.js < 280 KB, 0 Three.js chunks & 0 proprietary leaks',
    async fn(ctxEnv) {
      if (!ctxEnv.isLiveUrl && !ctxEnv.skipBundle) {
        assertBuiltBundleSecurity();
        return;
      }
      const htmlRes = await fetch(`${ctxEnv.targetUrl}/`);
      assert.equal(htmlRes.status, 200);
      const html = await htmlRes.text();
      assert.equal(html.includes('.map'), false, 'Live HTML references .map file');
      const scriptMatches = [...html.matchAll(/<script[^>]+src="([^"]+\.js)"/gi)].map((m) => m[1]);
      const preloadMatches1 = [...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+\.js)"/gi)].map(
        (m) => m[1],
      );
      const preloadMatches2 = [...html.matchAll(/<link[^>]+href="([^"]+\.js)"[^>]+rel="modulepreload"/gi)].map(
        (m) => m[1],
      );
      const assetRefs = Array.from(new Set([...scriptMatches, ...preloadMatches1, ...preloadMatches2]));
      assert.ok(assetRefs.length >= 1, 'Expected JS bundle script/modulepreload tags in HTML');
      for (const src of assetRefs) {
        const assetUrl = src.startsWith('http')
          ? src
          : `${ctxEnv.targetUrl}${src.startsWith('/') ? '' : '/'}${src}`;
        const assetRes = await fetch(assetUrl);
        assert.equal(assetRes.status, 200, `Expected 200 fetching asset ${assetUrl}`);
        const jsText = await assetRes.text();
        for (const ident of FORBIDDEN_BUNDLE_IDENTIFIERS) {
          assert.equal(jsText.includes(ident), false, `${src} leaked forbidden identifier '${ident}'`);
        }
      }
    },
  },

  {
    id: 'T1-R5-05',
    tier: 1,
    feature: 'R5',
    name: 'Full 5-tab navigation enforces strict same-origin zero-external-network isolation',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await waitForLoadedFonts(s.page);
        await fillBirthProfile(s.page, {
          fullName: 'Kiểm Tra Cách Ly',
          day: 15,
          month: 8,
          year: 1995,
          hour: 9,
          minute: 0,
          birthLocation: 'Hà Nội',
        });
        await goToStep2FromStep1(s.page);
        await answerStep2AndLock(s.page);
        await proceedStep2ToStep3(s.page);
        await visibleScreenLocator(s.page, '#tam-diem-heading').waitFor({ state: 'visible' });

        await switchExpertTab(s.page, 'la-so');
        const screenGrid = visibleScreenLocator(s.page, '.laso-sheet-wrap .laso-grid, .laso-grid').first();
        await screenGrid.waitFor({ state: 'visible' });
        assert.equal(await screenGrid.locator('.laso-palace[role="button"]').count(), 12);

        await switchExpertTab(s.page, 'chuyen-gia');
        await visibleScreenLocator(s.page, 'article[id^="chapter-"]').first().waitFor({ state: 'visible' });

        await switchExpertTab(s.page, 'hoi-chuyen-gia');
        await fillInput(s.page, '#vm-expert-question-input', 'Công danh năm 2027 có thuận lợi không?');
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
        await assertDonateContent(
          visibleScreenLocator(s.page, 'section.vm-donate-card'),
          'T1-R5-05:tien-ich-vietqr',
        );

        await assertNoDefaultJargon(s.page, 'T1-R5-05');
        s.assertClean('T1-R5-05');
      } finally {
        await s.close();
      }
    },
  },

  {
    id: 'T1-R5-06',
    tier: 1,
    feature: 'R5',
    name: '/api/agent (GET/OPTIONS/POST JSON & Markdown), /skill.md, and /llms.txt satisfy AI Agent oracle contracts',
    async fn(ctxEnv) {
      const skillRes = await fetch(`${ctxEnv.targetUrl}/skill.md`);
      assert.equal(skillRes.status, 200);
      assert.ok((await skillRes.text()).includes('/api/agent'));

      const llmsRes = await fetch(`${ctxEnv.targetUrl}/llms.txt`);
      assert.equal(llmsRes.status, 200);
      assert.ok((await llmsRes.text()).includes('/skill.md'));

      const opt = await fetch(`${ctxEnv.targetUrl}/api/agent`, { method: 'OPTIONS' });
      assert.equal(opt.status, 204);
      assert.equal(opt.headers.get('access-control-allow-origin'), '*');

      const manifestRes = await fetch(`${ctxEnv.targetUrl}/api/agent`);
      assert.equal(manifestRes.status, 200);
      const manifest = await manifestRes.json();
      assert.equal(manifest.pricing, 'free');

      for (const actionBody of [
        { action: 'chart', name: 'OpenClaw-T1', createdAt: '2026-02-01T08:30:00Z' },
        {
          action: 'synastry',
          agentA: { name: 'A', createdAt: '2026-01-15T10:00:00Z' },
          agentB: { name: 'B', createdAt: '2026-02-10T18:45:00Z' },
        },
        { action: 'iching', question: 'Ship?', coins: [7, 8, 9, 7, 8, 6] },
        { action: 'ask', date: '1996-05-15', time: '14:30', topic: 'career', question: 'Launch tool?' },
      ]) {
        const res = await fetch(`${ctxEnv.targetUrl}/api/agent`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(actionBody),
        });
        assert.equal(res.status, 200, `Agent action '${actionBody.action}' failed`);
        const raw = await res.text();
        assert.ok(Buffer.byteLength(raw, 'utf8') < 12_000, `Payload >= 12KB for ${actionBody.action}`);
        const json = JSON.parse(raw);
        assert.equal(json.ok, true);
      }

      const mdRes = await fetch(`${ctxEnv.targetUrl}/api/agent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'text/markdown' },
        body: JSON.stringify({ action: 'chart', createdAt: '2026-02-01T08:30:00Z' }),
      });
      assert.equal(mdRes.status, 200);
      assert.ok((mdRes.headers.get('content-type') ?? '').includes('text/markdown'));
      assert.ok((await mdRes.text()).includes('SHA-256'));
    },
  },
];
