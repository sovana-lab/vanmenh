import assert from 'node:assert/strict';
import {
  answerStep2AndLock,
  assertApiSecurityHeaders,
  assertBuiltBundleSecurity,
  assertDonateContent,
  assertNoDefaultJargon,
  assertStateLayoutAndAxe,
  assertThemeApplied,
  captureCanvasSampleHash,
  captureFallback2DActiveSector,
  CHI_LEAK_REGEX,
  copyDonateAccountAndVerify,
  createSession,
  DEMO_BIRTH_INPUT,
  DEMO_PROFILE_HASH,
  fillBirthProfile,
  fillInput,
  FORBIDDEN_BUNDLE_IDENTIFIERS,
  goToStep2FromStep1,
  goToStep3FromStep1Exact,
  openApp,
  openStep1Calibration,
  proceedStep2ToStep3,
  selectLocationCombobox,
  setTheme,
  toggleSacredAudio,
  waitForLoadedFonts,
} from './_helpers.mjs';

const BRANCH_NAMES_VI = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ',
  'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
];

function extractBranchFromPalaceReadout(text) {
  const m = /\((Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)\)/.exec(text || '');
  return m ? BRANCH_NAMES_VI.indexOf(m[1]) : -1;
}

export const TIER1_TESTS = [
  // =========================================================================
  // R1: 3D Ring Rotation, Micro-Interactions, Dock Framing & Audio (6)
  // =========================================================================
  {
    id: 'T1-R1-01',
    tier: 1,
    feature: 'R1',
    name: '3D Sanctuary WebGL canvas or 2D fallback initializes cleanly on Threshold',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await waitForLoadedFonts(s.page);
        const stage = s.page.locator(
          '[data-testid="sacred-sanctuary-webgl"], [data-testid="sacred-sanctuary-fallback-2d"]',
        );
        assert.equal(await stage.count(), 1, 'Expected WebGL or 2D sanctuary stage');
        const webglCount = await s.page.locator('[data-testid="sacred-sanctuary-webgl"]').count();
        if (webglCount === 1) {
          const canvasBox = await s.page
            .locator('[data-testid="sacred-sanctuary-webgl"] canvas')
            .first()
            .boundingBox();
          assert.ok(
            canvasBox && canvasBox.width >= 300 && canvasBox.height >= 300,
            `Expected WebGL canvas >= 300x300, got ${JSON.stringify(canvasBox)}`,
          );
        }
        await s.page.locator('#vm-open-calibration-btn').waitFor({ state: 'visible' });
        await assertStateLayoutAndAxe(s.page, 'T1-R1-01:threshold');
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
    name: 'Clicking Lá kế rotates 3D palace ring sequentially mod 12 and syncs scroll heading',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await s.page.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });
        const anchorCard = s.page.locator('.vm-3d-viewport-anchor .vm-card').first();
        await anchorCard.waitFor({ state: 'visible' });

        const nextBtn = s.page.getByRole('button', {
          name: /Xoay sang lá kế tiếp trên Kim Sách 3D|Lá kế/i,
        }).first();

        let currentBranch = extractBranchFromPalaceReadout(await anchorCard.innerText());
        assert.ok(currentBranch >= 0 && currentBranch < 12, 'Initial branch readout missing');
        const beforeHash = await captureCanvasSampleHash(s.page);
        const beforeFallback = beforeHash ? null : await captureFallback2DActiveSector(s.page);
        assert.ok(
          beforeHash || beforeFallback,
          'Expected either WebGL canvas or 2D fallback SVG plate to be active',
        );

        for (let step = 0; step < 3; step++) {
          await nextBtn.click();
          await s.page.waitForTimeout(280);
          const expectedBranch = (currentBranch + 1) % 12;
          const afterReadout = await anchorCard.innerText();
          const newBranch = extractBranchFromPalaceReadout(afterReadout);
          assert.equal(
            newBranch,
            expectedBranch,
            `Lá kế step ${step + 1}: expected branch ${BRANCH_NAMES_VI[expectedBranch]} (${expectedBranch}), got '${afterReadout}'`,
          );
          const scrollHeading = (await s.page.locator('#sac-phong-palace-heading').innerText()) ?? '';
          assert.ok(
            scrollHeading.includes(BRANCH_NAMES_VI[expectedBranch]),
            `Expected #sac-phong-palace-heading to sync with ${BRANCH_NAMES_VI[expectedBranch]}, got '${scrollHeading}'`,
          );
          currentBranch = expectedBranch;
        }

        if (beforeHash) {
          const afterHash = await captureCanvasSampleHash(s.page);
          assert.ok(afterHash && afterHash.dataLen > 0, 'Expected WebGL canvas PNG screenshot after Lá kế');
          assert.notEqual(
            beforeHash.sha256,
            afterHash.sha256,
            'Expected WebGL canvas PNG screenshot hash to change after sequential Lá kế rotations',
          );
        } else {
          const afterFallback = await captureFallback2DActiveSector(s.page);
          assert.ok(
            afterFallback && beforeFallback,
            'Expected 2D fallback SVG active sector readout before and after Lá kế',
          );
          assert.notEqual(
            beforeFallback.label,
            afterFallback.label,
            `Expected 2D fallback active palace sector to change after Lá kế (${beforeFallback.label} vs ${afterFallback.label})`,
          );
        }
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
    name: 'Clicking Lá trước rotates 3D palace ring in reverse sequential order mod 12',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        const anchorCard = s.page.locator('.vm-3d-viewport-anchor .vm-card').first();
        await anchorCard.waitFor({ state: 'visible' });

        const nextBtn = s.page.getByRole('button', {
          name: /Xoay sang lá kế tiếp trên Kim Sách 3D|Lá kế/i,
        }).first();
        const prevBtn = s.page.getByRole('button', {
          name: /Xoay sang lá trước trên Kim Sách 3D|Lá trước/i,
        }).first();

        const startBranch = extractBranchFromPalaceReadout(await anchorCard.innerText());
        await nextBtn.click();
        await s.page.waitForTimeout(280);
        let cur = (startBranch + 1) % 12;

        const beforePrevHash = await captureCanvasSampleHash(s.page);
        const beforePrevFallback = beforePrevHash
          ? null
          : await captureFallback2DActiveSector(s.page);
        assert.ok(
          beforePrevHash || beforePrevFallback,
          'Expected either WebGL canvas or 2D fallback SVG plate to be active',
        );

        for (let i = 0; i < 2; i++) {
          await prevBtn.click();
          await s.page.waitForTimeout(280);
          const expected = (cur - 1 + 12) % 12;
          const got = extractBranchFromPalaceReadout(await anchorCard.innerText());
          assert.equal(
            got,
            expected,
            `Lá trước step ${i + 1}: expected ${BRANCH_NAMES_VI[expected]}, got ${BRANCH_NAMES_VI[got]}`,
          );
          cur = expected;
        }

        if (beforePrevHash) {
          const afterPrevHash = await captureCanvasSampleHash(s.page);
          assert.ok(
            afterPrevHash && afterPrevHash.dataLen > 0,
            'Expected WebGL canvas PNG screenshot after Lá trước',
          );
          assert.notEqual(
            beforePrevHash.sha256,
            afterPrevHash.sha256,
            'Expected WebGL canvas PNG screenshot hash to change after sequential Lá trước rotations',
          );
        } else {
          const afterPrevFallback = await captureFallback2DActiveSector(s.page);
          assert.ok(
            afterPrevFallback && beforePrevFallback,
            'Expected 2D fallback SVG active sector readout before and after Lá trước',
          );
          assert.notEqual(
            beforePrevFallback.label,
            afterPrevFallback.label,
            `Expected 2D fallback active palace sector to change after Lá trước (${beforePrevFallback.label} vs ${afterPrevFallback.label})`,
          );
        }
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
    name: 'Realm V dock card fits cleanly within viewport with zero clipping and casts 3 coins',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await s.page.getByRole('button', { name: /Gieo Xu 3D/i }).click();

        const dockCard = s.page.locator('.vm-3d-viewport-anchor .vm-card').first();
        await dockCard.waitFor({ state: 'visible' });
        const dockBox = await dockCard.boundingBox();
        const baziCard = s.page
          .locator('.vm-tuvi-spatial-split > .vm-card')
          .filter({ has: s.page.locator('#bazi-card-heading') })
          .first();
        const baziBox = await baziCard.boundingBox();

        assert.ok(dockBox, 'Realm V dock card bounding box missing');
        assert.ok(dockBox.x >= 0, `Dock card clipped on left: x=${dockBox.x}`);
        assert.ok(
          dockBox.x + dockBox.width <= 1440,
          `Dock card clipped on right: right=${dockBox.x + dockBox.width}`,
        );
        if (baziBox) {
          const overlaps =
            dockBox.x < baziBox.x + baziBox.width &&
            dockBox.x + dockBox.width > baziBox.x &&
            dockBox.y < baziBox.y + baziBox.height &&
            dockBox.y + dockBox.height > baziBox.y;
          assert.equal(overlaps, false, 'Realm V dock card overlaps Bazi/Liuyao panel');
        }

        await s.page.getByRole('button', { name: /Tung 3 Xu Cảnh Hưng 3D/i }).click();
        const table = s.page.locator('[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]');
        await table.waitFor({ state: 'visible' });
        assert.equal(await table.locator('tbody tr').count(), 6);
        await assertStateLayoutAndAxe(s.page, 'T1-R1-04:realm5-coins');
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
        const btn = s.page.locator('button[aria-label*="Âm thanh" i]').first();
        assert.equal(
          await btn.getAttribute('aria-pressed'),
          'true',
          'Audio enabled state must persist across reload',
        );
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
    name: 'Realm V switches cleanly between 4 Bát Tự steles and Tử Vi scroll',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await s.page.getByRole('button', { name: /Tứ Trụ Đá 3D/i }).click();
        await s.page.getByText('4 BIA ĐÁ THANH HÓA TỨ TRỤ 3D').waitFor({ state: 'visible' });
        await s.page.getByRole('button', { name: /Ngắm 4 Bia Đá Tứ Trụ/i }).click();
        assert.equal(
          await s.page.locator('[aria-label="Bảng Tứ Trụ Bát Tự"] > div').count(),
          4,
          'Expected 4 Bát Tự pillars rendered',
        );
        await s.page.getByRole('button', { name: /Về Sắc Phong Tử Vi/i }).click();
        await s.page.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });
        s.assertClean('T1-R1-06');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // R2: Tử Vi & Tứ Trụ Accuracy, Lunar/Leap, Dual-Silo & Bát Tự (5)
  // =========================================================================
  {
    id: 'T1-R2-01',
    tier: 1,
    feature: 'R2',
    name: 'Demo profile /api/chart/bundle matches Step 3 UI and lunar leap conversion',
    async fn(ctxEnv) {
      const bundleRes = await fetch(`${ctxEnv.targetUrl}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(DEMO_BIRTH_INPUT),
      });
      assert.equal(bundleRes.status, 200, 'POST /api/chart/bundle failed');
      const bundle = await bundleRes.json();
      assert.equal(bundle.activeSheet?.palacesByBranch?.length, 12);
      const menhPalace = bundle.activeSheet.palacesByBranch[bundle.activeSheet.menhBranch];
      assert.ok(menhPalace, 'Missing Mệnh palace in API bundle');
      assert.equal(bundle.temporal?.lunarActive?.lunarYear, 2006);
      assert.equal(bundle.temporal?.lunarActive?.lunarMonth, 7);
      assert.equal(bundle.temporal?.lunarActive?.lunarDay, 8);
      assert.equal(bundle.temporal?.lunarActive?.isLeapMonth, true);

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        const heading = (await s.page.locator('#sac-phong-palace-heading').innerText()) ?? '';
        assert.ok(
          heading.includes(menhPalace.branchVi) && heading.includes(menhPalace.stemVi),
          `Step 3 heading '${heading}' did not match API Mệnh '${menhPalace.stemVi} ${menhPalace.branchVi}'`,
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
        // 1996-05-15 10:30 Bính Tý -> yearBranch = 0 (Tý) -> 0 % 3 = 0 -> Phá Toái at 9 (Dậu), NOT 5 (Tỵ)
        {
          label: '1996 Bính Tý (mod3===0)',
          input: { ...DEMO_BIRTH_INPUT, year: 1996, month: 5, day: 15, hour: 10, minute: 30 },
          expectedBranch: 9,
          forbiddenBranch: 5,
        },
        // 2006-08-31 01:45 Bính Tuất -> yearBranch = 10 (Tuất) -> 10 % 3 = 1 -> Phá Toái at 1 (Sửu)
        {
          label: '2006 Bính Tuất (mod3===1)',
          input: DEMO_BIRTH_INPUT,
          expectedBranch: 1,
          forbiddenBranch: 9,
        },
        // 1998-05-15 10:30 Mậu Dần -> yearBranch = 2 (Dần) -> 2 % 3 = 2 -> Phá Toái at 5 (Tỵ), NOT 9 (Dậu)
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
        assert.ok((bundle.totalKbRulesLoaded ?? 0) > 0, `${tc.label}: Expected totalKbRulesLoaded > 0`);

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
    name: 'Bát Tự Tứ Trụ includes 4 pillars, Dụng Thần, Đại Vận start age & renders in Step 3',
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
        Number.isFinite(bundle.bazi.daiVanStartAge) && bundle.bazi.daiVanStartAge >= 0,
        `Invalid daiVanStartAge: ${bundle.bazi.daiVanStartAge}`,
      );
      assert.ok(
        Array.isArray(bundle.bazi.daiVanList) && bundle.bazi.daiVanList.length > 0,
        'Expected non-empty bazi.daiVanList',
      );
      assert.ok(
        (typeof bundle.bazi.dieuHauSummaryVi === 'string' &&
          bundle.bazi.dieuHauSummaryVi.trim().length > 0) ||
          (Array.isArray(bundle.bazi.dieuHauGodsVi) && bundle.bazi.dieuHauGodsVi.length > 0),
        'Expected non-empty dieuHauSummaryVi or dieuHauGodsVi',
      );

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        await s.page.getByRole('tab', { name: 'Bát Tự & Gieo quẻ' }).click();
        await s.page.locator('#bazi-card-heading').waitFor({ state: 'visible' });
        const baziText = (await s.page.locator('[aria-labelledby="bazi-card-heading"]').innerText()) ?? '';
        assert.ok(baziText.includes(bundle.bazi.dayMasterStemVi), 'UI missing Nhật Chủ stem');
        assert.ok(baziText.includes('Điều Hậu Dụng Thần'), 'UI missing Điều Hậu Dụng Thần');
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
        await s.page.getByRole('tab', { name: 'Lá số 12 cung' }).click();
        const lasoGrid = s.page.locator('.laso-grid');
        await lasoGrid.waitFor({ state: 'visible' });
        const namPhaiGridText = (await lasoGrid.innerText()) ?? '';
        assert.ok(namPhaiGridText.length > 50, 'Expected .laso-grid content in nam-phai');

        const siloGroup = s.page.locator('[aria-label="Chọn trường phái Tử Vi"]');
        await siloGroup.getByRole('button', { name: 'Đẩu Số Toàn Thư', exact: true }).click();
        await s.page.waitForFunction(() => window.location.hash.includes('silo=toan-thu'));
        await s.page.waitForFunction(
          (prev) => {
            const el = document.querySelector('.laso-grid');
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
        await s.page.waitForFunction(
          (prev) => {
            const el = document.querySelector('.laso-grid');
            return Boolean(el && el.innerText && el.innerText !== prev);
          },
          toanThuGridText,
          { timeout: 5_000 },
        );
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

  // =========================================================================
  // R3: Birth Date, Time & Location Autocomplete Input UX (5)
  // =========================================================================
  {
    id: 'T1-R3-01',
    tier: 1,
    feature: 'R3',
    name: 'Fresh Step 1 starts blank and accepts solar date/time with live lunar telemetry',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await openStep1Calibration(s.page);
        assert.equal(await s.page.locator('#vm-fullname').inputValue(), '');
        assert.equal(await s.page.locator('#vm-year').inputValue(), '');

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
        const telemetryText =
          (await s.page.locator('[aria-labelledby="step1-telemetry-heading"]').innerText()) ?? '';
        assert.ok(
          telemetryText.includes('8/7') && telemetryText.includes('2006'),
          `Expected 8/7/2006 lunar telemetry, got '${telemetryText}'`,
        );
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
    name: 'Birth time certainty modes and Shichen feedback respond accurately',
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
        const formTextBefore = (await telemetry.innerText()) ?? '';
        assert.match(formTextBefore, /Sửu/i, 'Expected Giờ Sửu for 01:45');

        await fillInput(s.page, '#vm-hour', '10');
        await s.page.waitForFunction(
          () => /Tỵ/i.test(document.querySelector('[aria-labelledby="step1-telemetry-heading"]')?.textContent ?? ''),
          null,
          { timeout: 6_000 },
        );
        const formTextAfter = (await telemetry.innerText()) ?? '';
        assert.match(formTextAfter, /Tỵ/i, 'Expected Giờ Tỵ for 10:45');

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
        assert.ok(metrics.itemPadRight >= 8, `Autocomplete item needs right padding >= 8px`);

        await selectLocationCombobox(combo, 'Thái Bình');
        await s.page.waitForFunction(
          () => /Thái Bình/i.test(document.querySelector('section[aria-labelledby="step1-form-heading"]')?.textContent ?? ''),
          null,
          { timeout: 6_000 },
        );
        const telemetry = await s.page
          .locator('section[aria-labelledby="step1-form-heading"]')
          .innerText();
        assert.match(telemetry, /Thái Bình/i);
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
    name: 'Global theme toggle switches root <html> between son-mai (Dark) and hoang-giay (Light)',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await assertThemeApplied(s.page, 'son-mai');
        await setTheme(s.page, 'hoang-giay');
        await assertThemeApplied(s.page, 'hoang-giay');
        await assertStateLayoutAndAxe(s.page, 'T1-R4-01:hoang-giay-threshold');
        await setTheme(s.page, 'son-mai');
        await assertThemeApplied(s.page, 'son-mai');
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
    name: 'Selected Light theme persists across page reload and across Steps 1, 2, and 3',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, ctxEnv.targetUrl);
        await setTheme(s.page, 'hoang-giay');
        await s.page.reload({ waitUntil: 'networkidle' });
        await assertThemeApplied(s.page, 'hoang-giay');

        await fillBirthProfile(s.page, { day: 15, month: 8, year: 1995, hour: 9, minute: 0 });
        await assertThemeApplied(s.page, 'hoang-giay');
        await assertStateLayoutAndAxe(s.page, 'T1-R4-02:step1-light');

        await goToStep2FromStep1(s.page);
        await assertThemeApplied(s.page, 'hoang-giay');
        await assertStateLayoutAndAxe(s.page, 'T1-R4-02:step2-light');

        await answerStep2AndLock(s.page);
        await proceedStep2ToStep3(s.page);
        await assertThemeApplied(s.page, 'hoang-giay');
        await assertStateLayoutAndAxe(s.page, 'T1-R4-02:step3-light');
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
    name: 'All modals and drawers pass WCAG 2.1 AA in both Light and Dark themes',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        for (const theme of ['hoang-giay', 'son-mai']) {
          await setTheme(s.page, theme);
          await assertThemeApplied(s.page, theme);

          await s.page.getByRole('button', { name: /Đã lưu \(/i }).click();
          await s.page.locator('#saved-profiles-title').waitFor({ state: 'visible' });
          await assertStateLayoutAndAxe(s.page, `T1-R4-03:${theme}:saved-modal`);
          await s.page.getByRole('button', { name: 'Đóng sổ lưu hồ sơ' }).click();

          await s.page.getByTestId('donate-trigger').click();
          const donateModal = s.page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]');
          await donateModal.waitFor({ state: 'visible' });
          await assertStateLayoutAndAxe(s.page, `T1-R4-03:${theme}:donate-modal`);
          await donateModal.getByRole('button', { name: 'Đóng cửa sổ ủng hộ' }).click();

          await s.page.locator('main#top').getByRole('button', { name: 'Kiểm chứng Học thuật & Cổ thư gốc' }).first().click();
          const xray = s.page.locator('aside.vm-xray-drawer[role="dialog"]');
          await xray.waitFor({ state: 'visible' });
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
    name: 'MB Bank VietQR card & modal remain intact with white QR paper in Light and Dark modes',
    async fn(ctxEnv) {
      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${DEMO_PROFILE_HASH}`);
        for (const theme of ['son-mai', 'hoang-giay']) {
          await setTheme(s.page, theme);
          const inlineDonate = s.page.locator('section.vm-donate-card');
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
    name: 'Archival Poster displays all palace minor stars per palace <g> without .slice(0, 6) cutoff',
    async fn(ctxEnv) {
      const SHA_STAR_NAMES = new Set([
        'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp',
        'Thiên Hình', 'Thiên Riêu', 'Cô Thần', 'Quả Tú', 'Thiên Không', 'Tang Môn',
        'Bạch Hổ', 'Điếu Khách', 'Thiên Hư', 'Thiên Khốc', 'Thiên La', 'Địa Võng',
        'Thiên Thương', 'Thiên Sứ', 'Kiếp Sát', 'Phá Toái', 'Đẩu Quân', 'Lưu Hà',
      ]);

      const candidateProfiles = [
        {
          input: DEMO_BIRTH_INPUT,
          hash: DEMO_PROFILE_HASH,
        },
        {
          input: { ...DEMO_BIRTH_INPUT, year: 1968, month: 5, day: 15, hour: 1, minute: 15, birthLocation: 'Sài Gòn' },
          hash: '#name=S%C3%A0i+G%C3%B2n+1968&g=male&y=1968&m=5&d=15&h=1&min=15&calin=solar&hmode=EXACT_TIME&loc=S%C3%A0i+G%C3%B2n&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi',
        },
        {
          input: { ...DEMO_BIRTH_INPUT, year: 1984, month: 2, day: 16, hour: 6, minute: 0, birthLocation: 'Hà Nội' },
          hash: '#name=Gi%C3%A1p+T%C3%BD+1984&g=male&y=1984&m=2&d=16&h=6&min=0&calin=solar&hmode=EXACT_TIME&loc=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi',
        },
        {
          input: { ...DEMO_BIRTH_INPUT, year: 1996, month: 5, day: 15, hour: 10, minute: 30, birthLocation: 'Hà Nội' },
          hash: '#name=H%C3%A0+N%E1%BB%99i+1996&g=male&y=1996&m=5&d=15&h=10&min=30&calin=solar&hmode=EXACT_TIME&loc=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi',
        },
      ];

      let chosenBundle = null;
      let chosenHash = DEMO_PROFILE_HASH;
      let densePalaces = [];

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
          densePalaces = found;
          break;
        }
      }
      assert.ok(
        chosenBundle && densePalaces.length >= 1,
        'Expected at least one palace in test charts with >6 cát tinh, >6 hung tinh, or >12 minor stars',
      );

      const s = await createSession(ctxEnv, { width: 1440, height: 900 });
      try {
        await openApp(s.page, `${ctxEnv.targetUrl}/${chosenHash}`);
        await s.page.getByRole('button', { name: 'Lưu ảnh' }).first().click();
        const posterDialog = s.page.locator('[role="dialog"][aria-labelledby="poster-modal-title"]');
        await posterDialog.waitFor({ state: 'visible' });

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

        // Verify all 12 palaces (including dense >6-star columns) render 100% of minor stars without truncation
        for (const palace of chosenBundle.activeSheet.palacesByBranch) {
          const canChiTag = `${palace.stemVi[0] ?? ''}.${palace.branchVi}`;
          const palaceNameUpper = palace.palaceName.toUpperCase();
          const groupText = palaceGroupTexts.find(
            (txt) => txt.includes(canChiTag) && txt.includes(palaceNameUpper),
          );
          assert.ok(
            groupText,
            `Could not locate Poster SVG <g> for palace ${canChiTag} ${palaceNameUpper}`,
          );
          const minorNames = (palace.minorStars ?? []).map((m) => m.name);
          const missing = minorNames.filter((name) => !groupText.includes(name));
          assert.deepEqual(
            missing,
            [],
            `Poster SVG truncated minor stars in ${palaceNameUpper} (${canChiTag}): missing [${missing.join(', ')}] out of ${minorNames.length}`,
          );
        }

        await posterDialog.getByRole('button', { name: 'Đóng cửa sổ lưu ảnh' }).click();
        await posterDialog.waitFor({ state: 'detached' });
        s.assertClean('T1-R4-05');
      } finally {
        await s.close();
      }
    },
  },

  // =========================================================================
  // R5: Vercel Serverless /api/*, Security Headers & Bundle Isolation (5)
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
      assert.ok(typeof hj.version === 'string' && hj.version.length > 0, 'Missing version in /api/health');
      assert.ok(
        typeof hj.timestamp === 'string' && !Number.isNaN(Date.parse(hj.timestamp)),
        'Missing valid timestamp in /api/health',
      );

      const tt = await fetch(`${ctxEnv.targetUrl}/api/thien-thoi`);
      assert.equal(tt.status, 200);
      assertApiSecurityHeaders(tt, 'T1-R5-01:/api/thien-thoi');
      const tj = await tt.json();
      assert.ok(tj.solarTerm || tj.solarTermVi, 'Missing solarTerm in /api/thien-thoi');
    },
  },

  {
    id: 'T1-R5-02',
    tier: 1,
    feature: 'R5',
    name: '/api/locations returns canonical location matches and security headers',
    async fn(ctxEnv) {
      const res = await fetch(`${ctxEnv.targetUrl}/api/locations?q=${encodeURIComponent('Thái Bình')}&limit=5`);
      assert.equal(res.status, 200);
      assertApiSecurityHeaders(res, 'T1-R5-02:/api/locations');
      const json = await res.json();
      assert.ok(Array.isArray(json.items) && json.items.length >= 1 && json.items.length <= 5);
      assert.ok(
        json.items.some((item) => JSON.stringify(item).toLowerCase().includes('thái bình')),
        'Expected Thái Bình in /api/locations response',
      );
    },
  },

  {
    id: 'T1-R5-03',
    tier: 1,
    feature: 'R5',
    name: '/api/rectification/init and /step compute Bayesian posteriors without Địa Chi leaks',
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
      const initJson = await initRes.json();
      const q = initJson.nextQuestion ?? initJson.questions?.[0];
      assert.ok(q && q.promptVi && q.options?.length >= 2, 'Invalid rectification init question');
      assert.equal(CHI_LEAK_REGEX.test(q.promptVi), false, `Prompt leaked Địa Chi: ${q.promptVi}`);
      for (const opt of q.options) {
        assert.equal(CHI_LEAK_REGEX.test(opt.labelVi ?? ''), false, `Option leaked Địa Chi: ${opt.labelVi}`);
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
      assert.ok(
        Array.isArray(stepJson.posteriorDistribution) || stepJson.topBranch !== undefined,
        'Missing posterior output from /api/rectification/step',
      );
      assert.equal(typeof stepJson.confidence, 'number', 'Missing numeric confidence in /api/rectification/step');
      if (stepJson.nextQuestion?.promptVi) {
        assert.equal(
          CHI_LEAK_REGEX.test(stepJson.nextQuestion.promptVi),
          false,
          `Step nextQuestion leaked Địa Chi: ${stepJson.nextQuestion.promptVi}`,
        );
        for (const opt of stepJson.nextQuestion.options ?? []) {
          assert.equal(
            CHI_LEAK_REGEX.test(opt.labelVi ?? ''),
            false,
            `Step option leaked Địa Chi: ${opt.labelVi}`,
          );
        }
      }
    },
  },

  {
    id: 'T1-R5-04',
    tier: 1,
    feature: 'R5',
    name: 'Built client bundle has 0 .map files, index-*.js < 280 KB, and 0 proprietary leaks',
    async fn(ctxEnv) {
      if (!ctxEnv.isLiveUrl && !ctxEnv.skipBundle) {
        assertBuiltBundleSecurity();
        return;
      }
      // Remote live check: verify HTML, <script>, & <link rel="modulepreload"> expose 0 leaks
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
        assert.equal(assetRes.status, 200, `Expected 200 fetching asset ${assetUrl}, got ${assetRes.status}`);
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
    name: 'Full app navigation enforces strict same-origin zero-external-network isolation',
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
        await s.page.getByRole('tab', { name: 'Bát Tự & Gieo quẻ' }).click();
        await s.page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
        await assertNoDefaultJargon(s.page, 'T1-R5-05');
        s.assertClean('T1-R5-05');
      } finally {
        await s.close();
      }
    },
  },
];
