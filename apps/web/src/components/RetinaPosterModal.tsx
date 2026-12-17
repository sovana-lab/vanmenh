import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { formatCalendarModeVi, type BirthProfileState } from '../lib/urlState';
import { describeBirthHour, describeTemporalBirth } from '../lib/textDossier';
import { SHA_STAR_NAMES } from '../lib/starMetadata';
import { useDialogA11y } from '../lib/useDialogA11y';
import { ARCHIVAL_COLORS } from '../styles/tokens';
import type { WebFullBundle, WebPalaceViewModel, WebStarViewModel } from '../types/viewModels';

export type PosterLayoutMode = 'traditional' | 'topographic';

export interface PosterRenderOptions {
  layout?: PosterLayoutMode;
  maskIdentity?: boolean;
}

export interface RetinaPosterModalProps {
  isOpen: boolean;
  profile: BirthProfileState;
  bundle: WebFullBundle;
  defaultMaskIdentity?: boolean;
  onClose: () => void;
}

const GRID_POS_BY_BRANCH: readonly [number, number][] = [
  [3, 4], // 0 Tý
  [2, 4], // 1 Sửu
  [1, 4], // 2 Dần
  [1, 3], // 3 Mão
  [1, 2], // 4 Thìn
  [1, 1], // 5 Tỵ
  [2, 1], // 6 Ngọ
  [3, 1], // 7 Mùi
  [4, 1], // 8 Thân
  [4, 2], // 9 Dậu
  [4, 3], // 10 Tuất
  [4, 4], // 11 Hợi
] as const;

const ORDERED_GRID_BRANCHES = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11] as const;

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncateVi(text: string, maxLen: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLen) return trimmed;
  const slice = trimmed.slice(0, Math.max(1, maxLen - 1));
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace >= Math.floor(maxLen * 0.55) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[·,;:\s-]+$/u, '')}…`;
}

function joinWholeItems(items: readonly string[], sep: string, maxLen: number): string {
  const kept: string[] = [];
  let currentLen = 0;
  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    const added = (kept.length > 0 ? sep.length : 0) + item.length;
    if (kept.length > 0 && currentLen + added + 1 > maxLen) {
      return `${kept.join(sep)}…`;
    }
    kept.push(item);
    currentLen += added;
  }
  return kept.join(sep);
}

function elementColor(elementVi: string): string {
  switch (elementVi) {
    case 'Kim':
      return ARCHIVAL_COLORS.elemKim;
    case 'Mộc':
      return ARCHIVAL_COLORS.elemMoc;
    case 'Thủy':
      return ARCHIVAL_COLORS.elemThuy;
    case 'Hỏa':
      return ARCHIVAL_COLORS.elemHoa;
    default:
      return ARCHIVAL_COLORS.elemTho;
  }
}

function formatStarLine(star: WebStarViewModel): string {
  const bright = star.brightness ? ` (${star.brightness})` : '';
  const sihua = star.sihuaTransform ? ` [${star.sihuaTransform.replace('Hóa ', '')}]` : '';
  return `${star.name}${bright}${sihua}`;
}

function estimateSvgTextWidth(text: string, fontSize: number): number {
  return text.length * fontSize * 0.55;
}

function layoutMinorStarColumn(
  stars: readonly WebStarViewModel[],
  xStart: number,
  colWidth: number,
  startY: number,
  maxY: number,
  isHung: boolean,
): string {
  if (stars.length === 0) return '';

  const tiers = [
    { fontSize: 11.5, rowH: 15.5, maxPerRow: stars.length > 6 ? 2 : 1 },
    { fontSize: 10.5, rowH: 14, maxPerRow: 2 },
    { fontSize: 9.5, rowH: 12.5, maxPerRow: 2 },
    { fontSize: 8.5, rowH: 11, maxPerRow: 2 },
    { fontSize: 8, rowH: 10, maxPerRow: 3 },
  ] as const;

  const itemGap = 6;

  const packWithTier = (tier: (typeof tiers)[number]) => {
    const entries: { star: WebStarViewModel; label: string; x: number; y: number }[] = [];
    let rowIdx = 0;
    let i = 0;

    while (i < stars.length) {
      const y = startY + rowIdx * tier.rowH;
      let cursorX = 0;
      let countInRow = 0;

      while (i < stars.length && countInRow < tier.maxPerRow) {
        const star = stars[i]!;
        const label = formatStarLine(star);
        const w = estimateSvgTextWidth(label, tier.fontSize);

        if (countInRow === 0) {
          entries.push({ star, label, x: xStart, y });
          cursorX = w + itemGap;
          countInRow = 1;
          i++;
        } else if (cursorX + w <= colWidth) {
          entries.push({ star, label, x: xStart + cursorX, y });
          cursorX += w + itemGap;
          countInRow++;
          i++;
        } else {
          break;
        }
      }
      rowIdx++;
    }

    const lastY = entries[entries.length - 1]?.y ?? startY;
    return { entries, lastY, fontSize: tier.fontSize };
  };

  let chosen = packWithTier(tiers[tiers.length - 1]!);
  for (const tier of tiers) {
    const candidate = packWithTier(tier);
    if (candidate.lastY <= maxY) {
      chosen = candidate;
      break;
    }
  }

  return chosen.entries
    .map(({ star, label, x, y }) => {
      const weight = isHung ? '600' : star.sihuaTransform ? '700' : '400';
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${elementColor(star.elementVi)}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="${chosen.fontSize}" font-weight="${weight}">${escapeXml(label)}</text>`;
    })
    .join('\n        ');
}

function wrapWholeItems(
  items: readonly string[],
  sep: string,
  maxCharsPerLine: number,
  maxLines: number,
): string[] {
  if (items.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    const candidate = current ? `${current}${sep}${item}` : item;
    if (current && candidate.length > maxCharsPerLine && lines.length + 1 < maxLines) {
      lines.push(current);
      current = item;
    } else {
      current = candidate;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

function getSeamPosition(
  pairFirstBranch: number,
  gridX: number,
  gridY: number,
  cw: number,
  ch: number,
  isWidePill = false,
): { x: number; y: number; h: number } {
  switch (pairFirstBranch) {
    case 0: // Tý (3,4) & Sửu (2,4) — vertical seam, clear band between minor stars & footer
      return { x: gridX + cw * 2, y: gridY + ch * 3 + 195, h: 20 };
    case 2: // Dần (1,4) & Mão (1,3) — horizontal seam
      return { x: gridX + cw * (isWidePill ? 0.5 : 0.74), y: gridY + ch * 3, h: 18 };
    case 4: // Thìn (1,2) & Tỵ (1,1) — horizontal seam
      return { x: gridX + cw * (isWidePill ? 0.5 : 0.74), y: gridY + ch * 1, h: 18 };
    case 6: // Ngọ (2,1) & Mùi (3,1) — vertical seam, clear band between minor stars & footer
      return { x: gridX + cw * 2, y: gridY + 195, h: 20 };
    case 8: // Thân (4,1) & Dậu (4,2) — horizontal seam
      return { x: gridX + cw * (isWidePill ? 3.5 : 3.26), y: gridY + ch * 1, h: 18 };
    default: // Tuất (4,3) & Hợi (4,4) — horizontal seam
      return { x: gridX + cw * (isWidePill ? 3.5 : 3.26), y: gridY + ch * 3, h: 18 };
  }
}

function posterBirthMetadata(profile: BirthProfileState, temporal: WebFullBundle['temporal']): string {
  const hour = describeBirthHour(profile);
  const birth = describeTemporalBirth(temporal, hour);
  return escapeXml(`DL: ${birth.solarDate} · ${birth.solarClock ? `Giờ Mặt Trời Thật: ${birth.solarClock}` : hour.label}`);
}

function buildTraditionalSheetSvg(
  profile: BirthProfileState,
  bundle: WebFullBundle,
  embeddedStyleBlock: string,
  maskIdentity: boolean,
): string {
  const { temporal, activeSheet, bazi } = bundle;
  const displayName = maskIdentity
    ? 'Hồ Sơ Ẩn Danh'
    : (profile.fullName.trim() || 'Lá Số Cá Nhân');
  const gridX = 64;
  const gridY = 142;
  const cw = 368;
  const ch = 236;
  const gridW = cw * 4;
  const gridH = ch * 4;

  const targetYear = activeSheet.luuNienSummary?.targetYear ?? profile.targetYear;
  const luuNienBranch =
    activeSheet.luuNienSummary?.luuNienPalaceBranch ?? (((targetYear - 4) % 12) + 12) % 12;

  const cellCenter = (branchIdx: number): [number, number] => {
    const [col, row] = GRID_POS_BY_BRANCH[branchIdx] ?? [1, 1];
    return [gridX + (col - 0.5) * cw, gridY + (row - 0.5) * ch];
  };

  const renderPalaceSvg = (palace: WebPalaceViewModel): string => {
    const [col, row] = GRID_POS_BY_BRANCH[palace.branchIndex]!;
    const px = gridX + (col - 1) * cw;
    const py = gridY + (row - 1) * ch;
    const isLuuNien = palace.branchIndex === luuNienBranch;
    const nguyetMonth = activeSheet.nguyetHan.find((nh) => nh.branchIndex === palace.branchIndex)?.lunarMonth;

    const catStars = palace.minorStars.filter(
      (s) => !SHA_STAR_NAMES.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ',
    );
    const hungStars = palace.minorStars.filter(
      (s) => SHA_STAR_NAMES.has(s.name) || s.sihuaTransform === 'Hóa Kỵ',
    );

    const majorMarkup =
      palace.majorStars.length > 0
        ? palace.majorStars
            .slice(0, 2)
            .map(
              (st, idx) =>
                `<text x="14" y="${54 + idx * 20}" fill="${elementColor(st.elementVi)}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="14.5" font-weight="700">${escapeXml(formatStarLine(st))}</text>`,
            )
            .join('\n        ')
        : `<text x="14" y="54" fill="${ARCHIVAL_COLORS.inkMuted}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="13" font-style="italic">${escapeXml(
            palace.borrowedMajorStars.length > 0
              ? `Vô Chính Diệu (Mượn: ${palace.borrowedMajorStars.map((s) => s.name).join(', ')})`
              : 'Vô Chính Diệu',
          )}</text>`;

    const catMarkup = layoutMinorStarColumn(catStars, 14, cw / 2 - 20, 90, 182, false);
    const hungMarkup = layoutMinorStarColumn(hungStars, cw / 2 + 4, cw / 2 - 20, 90, 182, true);

    const cellBg = palace.isMenh ? ARCHIVAL_COLORS.vermilionSoft : ARCHIVAL_COLORS.bgSurface;
    const cellBorder = palace.isMenh ? ARCHIVAL_COLORS.vermilionAnchor : ARCHIVAL_COLORS.borderStrong;
    const cellStrokeW = palace.isMenh ? '2' : '1';

    return `
      <g transform="translate(${px}, ${py})">
        <rect width="${cw}" height="${ch}" fill="${cellBg}" stroke="${cellBorder}" stroke-width="${cellStrokeW}"/>
        <text x="14" y="22" fill="${ARCHIVAL_COLORS.inkMuted}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="11.5" font-weight="600">${escapeXml(palace.stemVi[0] ?? '')}.${escapeXml(palace.branchVi)}</text>
        <text x="${cw / 2}" y="23" text-anchor="middle" fill="${palace.isMenh ? ARCHIVAL_COLORS.vermilionInk : ARCHIVAL_COLORS.inkDeep}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="14" font-weight="700">${escapeXml(palace.palaceName.toUpperCase())}${palace.isThan ? ' · THÂN' : ''}</text>
        <text x="${cw - 14}" y="22" text-anchor="end" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="11.5" font-weight="600">${palace.daiHanStartAge}${nguyetMonth !== undefined ? ` · Th.${nguyetMonth}` : ''}</text>
        <line x1="12" y1="31" x2="${cw - 12}" y2="31" stroke="${ARCHIVAL_COLORS.borderFine}" stroke-width="1"/>
        ${majorMarkup}
        ${catMarkup}
        ${hungMarkup}
        <line x1="12" y1="${ch - 28}" x2="${cw - 12}" y2="${ch - 28}" stroke="${ARCHIVAL_COLORS.borderFine}" stroke-width="0.8"/>
        <text x="14" y="${ch - 10}" fill="${ARCHIVAL_COLORS.inkMuted}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="11.5">${escapeXml(palace.thaiTueLabel)}</text>
        ${
          isLuuNien
            ? `<text x="${cw / 2}" y="${ch - 10}" text-anchor="middle" fill="${ARCHIVAL_COLORS.vermilionInk}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="11" font-weight="600">LN ${targetYear}</text>`
            : ''
        }
        <text x="${cw - 14}" y="${ch - 10}" text-anchor="end" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="11.5" font-weight="600">${escapeXml(palace.trangSinhLabel)}</text>
      </g>`;
  };

  const [mx, my] = cellCenter(activeSheet.menhBranch);
  const [qx, qy] = cellCenter((activeSheet.menhBranch + 4) % 12);
  const [tx, ty] = cellCenter((activeSheet.menhBranch + 8) % 12);
  const [dx, dy] = cellCenter((activeSheet.menhBranch + 6) % 12);

  const tuanStart = Math.min(activeSheet.tuanBranches[0], activeSheet.tuanBranches[1]);
  const trietStart = Math.min(activeSheet.trietBranches[0], activeSheet.trietBranches[1]);
  const sameBridge = tuanStart === trietStart;

  const renderBridgePill = (branchPairStart: number, label: string, isTriet: boolean): string => {
    const isWide = label.length > 6;
    const { x: bx, y: by, h } = getSeamPosition(branchPairStart, gridX, gridY, cw, ch, isWide);
    const w = isWide ? 98 : 56;
    const fill = isTriet ? ARCHIVAL_COLORS.vermilionAnchor : ARCHIVAL_COLORS.inkDeep;
    const textY = Math.round(h / 2 + 3.5);
    return `
      <g transform="translate(${bx - w / 2}, ${by - h / 2})">
        <rect width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${ARCHIVAL_COLORS.bgSurface}" stroke-width="1.5"/>
        <text x="${w / 2}" y="${textY}" text-anchor="middle" fill="${ARCHIVAL_COLORS.bgElevated}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="10.5" font-weight="600">${escapeXml(label)}</text>
      </g>`;
  };

  const bridgeMarkup = sameBridge
    ? renderBridgePill(tuanStart, 'TUẦN · TRIỆT', true)
    : `${renderBridgePill(tuanStart, 'TUẦN', false)}\n${renderBridgePill(trietStart, 'TRIỆT', true)}`;

  const centerX = gridX + cw;
  const centerY = gridY + ch;
  const centerW = cw * 2;
  const centerH = ch * 2;

  const calendarModeVi = formatCalendarModeVi(temporal.lunarActive.calendarMode);
  const lunarLineText = truncateVi(
    `ÂL (${calendarModeVi}): ${temporal.lunarActive.lunarDay}/${temporal.lunarActive.lunarMonth}${temporal.lunarActive.isLeapMonth ? ' Nhuận' : ''}/${temporal.lunarActive.lunarYear} (${temporal.pillars.lunarYearPillar.labelVi}) · Nơi sinh: ${temporal.location.canonicalName}`,
    84,
  );

  const birthLinesMarkup = maskIdentity
    ? `
      <text x="${centerX + 36}" y="${centerY + 126}" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="12.5">
        Thông tin ngày giờ &amp; nơi sinh gốc: Đã ẩn theo chế độ riêng tư
      </text>
      <text x="${centerX + 36}" y="${centerY + 152}" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="13" font-weight="600">
        Tứ Trụ: Năm ${escapeXml(temporal.pillars.baziYearPillar.labelVi)} · Tháng ${escapeXml(temporal.pillars.baziMonthPillar.labelVi)} · Ngày ${escapeXml(temporal.pillars.dayPillar.labelVi)} · Giờ ${escapeXml(temporal.pillars.hourPillar.labelVi)}
      </text>`
    : `
      <text x="${centerX + 36}" y="${centerY + 126}" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="12.5">
        ${posterBirthMetadata(profile, temporal)}
      </text>
      <text x="${centerX + 36}" y="${centerY + 150}" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="12.5">
        ${escapeXml(lunarLineText)}
      </text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200" width="1600" height="1200">
  <defs>
    ${embeddedStyleBlock}
    <radialGradient id="posterPaper" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="${ARCHIVAL_COLORS.bgSurface}"/>
      <stop offset="100%" stop-color="${ARCHIVAL_COLORS.bgRecessed}"/>
    </radialGradient>
  </defs>

  <rect width="1600" height="1200" fill="url(#posterPaper)"/>
  <rect x="28" y="28" width="1544" height="1144" rx="8" fill="none" stroke="${ARCHIVAL_COLORS.inkDeep}" stroke-width="2"/>
  <rect x="38" y="38" width="1524" height="1124" rx="6" fill="none" stroke="${ARCHIVAL_COLORS.borderFine}" stroke-width="1"/>

  <rect x="64" y="54" width="38" height="38" rx="3" fill="${ARCHIVAL_COLORS.vermilionAnchor}" stroke="${ARCHIVAL_COLORS.vermilionInk}" stroke-width="1.5"/>
  <rect x="68" y="58" width="30" height="30" rx="1.5" fill="none" stroke="#FFF8F2" stroke-opacity="0.45" stroke-width="1"/>
  <text x="83" y="80" text-anchor="middle" fill="#FFF8F2" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="21" font-weight="700">命</text>
  <text x="114" y="88" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'Chiron Sung HK Variable', 'LXGW WenKai TC', Georgia, serif" font-size="44" font-weight="700" letter-spacing="1.5">Vận Mệnh</text>
  <text x="66" y="118" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="13" letter-spacing="1.2">
    LÁ SỐ TỬ VI 12 CUNG (${escapeXml(activeSheet.siloLabelVi.toUpperCase())}) · HIỆU CHUẨN GIỜ SINH VIỆT NAM
  </text>

  <rect x="1296" y="58" width="240" height="40" rx="4" fill="${ARCHIVAL_COLORS.vermilionSoft}" stroke="${ARCHIVAL_COLORS.vermilionAnchor}" stroke-width="1.5"/>
  <text x="1416" y="83" text-anchor="middle" fill="${ARCHIVAL_COLORS.vermilionInk}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="12.5" font-weight="600" letter-spacing="1">
    ẤN BẢN LƯU TRỮ · ${profile.targetYear}
  </text>
  <text x="1536" y="118" text-anchor="end" fill="${ARCHIVAL_COLORS.inkMuted}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="11.5">
    Năm xem: ${profile.targetYear}
  </text>

  <rect x="${gridX}" y="${gridY}" width="${gridW}" height="${gridH}" fill="${ARCHIVAL_COLORS.bgCanvas}" stroke="${ARCHIVAL_COLORS.inkFrame}" stroke-width="2"/>

  ${ORDERED_GRID_BRANCHES.map((bIdx) => renderPalaceSvg(activeSheet.palacesByBranch[bIdx]!)).join('\n')}

  <!-- Center 2x2 Thiên Bàn -->
  <rect x="${centerX}" y="${centerY}" width="${centerW}" height="${centerH}" fill="${ARCHIVAL_COLORS.bgCanvas}" stroke="${ARCHIVAL_COLORS.inkFrame}" stroke-width="1.5"/>

  <!-- Tam Phương Tứ Chính Sightlines -->
  <line x1="${mx}" y1="${my}" x2="${qx}" y2="${qy}" stroke="${ARCHIVAL_COLORS.vermilionAnchor}" stroke-width="1.4" stroke-opacity="0.45"/>
  <line x1="${mx}" y1="${my}" x2="${tx}" y2="${ty}" stroke="${ARCHIVAL_COLORS.vermilionAnchor}" stroke-width="1.4" stroke-opacity="0.45"/>
  <line x1="${qx}" y1="${qy}" x2="${tx}" y2="${ty}" stroke="${ARCHIVAL_COLORS.vermilionAnchor}" stroke-width="1.1" stroke-opacity="0.28"/>
  <line x1="${mx}" y1="${my}" x2="${dx}" y2="${dy}" stroke="${ARCHIVAL_COLORS.astralGold}" stroke-width="1.5" stroke-dasharray="5 5" stroke-opacity="0.72"/>

  <!-- Central Dossier Sheet -->
  <rect x="${centerX + 20}" y="${centerY + 20}" width="${centerW - 40}" height="${centerH - 40}" rx="6" fill="${ARCHIVAL_COLORS.bgSurface}" fill-opacity="0.95" stroke="${ARCHIVAL_COLORS.borderStrong}" stroke-width="1.2"/>

  <text x="${centerX + 36}" y="${centerY + 54}" fill="${ARCHIVAL_COLORS.vermilionInk}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="12" font-weight="600" letter-spacing="1.2">
    ${escapeXml(truncateVi(`THIÊN BÀN · ${activeSheet.cucNameVi.toUpperCase()} · ${activeSheet.napAmVi.toUpperCase()}${activeSheet.menhCucRelationVi ? ` (${activeSheet.menhCucRelationVi.toUpperCase()})` : ''}`, 78))}
  </text>
  <text x="${centerX + 36}" y="${centerY + 92}" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="23" font-weight="700">
    ${escapeXml(truncateVi(`${displayName} (${activeSheet.yinYangLabelVi ?? (profile.gender === 'male' ? 'Nam mạng' : 'Nữ mạng')}${activeSheet.amDuongLyVi ? ` · ${activeSheet.amDuongLyVi}` : ''})`, 52))}
  </text>
  ${birthLinesMarkup}

  <line x1="${centerX + 36}" y1="${centerY + 174}" x2="${centerX + centerW - 36}" y2="${centerY + 174}" stroke="${ARCHIVAL_COLORS.borderFine}" stroke-width="1"/>

  <text x="${centerX + 36}" y="${centerY + 204}" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="13.5" font-weight="700">
    ${escapeXml(truncateVi(`Mệnh Chủ: ${activeSheet.menhChu} · Thân Chủ: ${activeSheet.thanChu}${activeSheet.laiNhanCung ? ` · Lai Nhân: ${activeSheet.laiNhanCung.primaryPalaceName}` : ''} · Tiết ${temporal.solarTerm.termNameVi}`, 76))}
  </text>
  <text x="${centerX + 36}" y="${centerY + 234}" fill="${ARCHIVAL_COLORS.astralGoldInk}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="12.5" font-weight="600">
    BÁT TỰ ĐỊNH LƯỢNG: NHẬT CHỦ ${escapeXml(bazi.dayMasterStemVi.toUpperCase())} (${escapeXml(bazi.dayMasterElement.toUpperCase())}) — ${escapeXml(bazi.strengthLabelVi.toUpperCase())} ${(bazi.dayMasterScoreBps / 100).toFixed(1)}%
  </text>
  <text x="${centerX + 36}" y="${centerY + 262}" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="14" font-weight="600">
    Năm ${escapeXml(temporal.pillars.baziYearPillar.labelVi)}  ·  Tháng ${escapeXml(temporal.pillars.baziMonthPillar.labelVi)}  ·  Ngày ${escapeXml(temporal.pillars.dayPillar.labelVi)}  ·  Giờ ${escapeXml(temporal.pillars.hourPillar.labelVi)}
  </text>
  <text x="${centerX + 36}" y="${centerY + 290}" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="13">
    Điều Hậu: ${escapeXml(truncateVi(bazi.dieuHauSummaryVi, 68))}
  </text>

  <line x1="${centerX + 36}" y1="${centerY + 316}" x2="${centerX + centerW - 36}" y2="${centerY + 316}" stroke="${ARCHIVAL_COLORS.borderFine}" stroke-width="1"/>

  <text x="${centerX + 36}" y="${centerY + 348}" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="13.5" font-weight="600">
    Lưu Niên ${targetYear} (${escapeXml(activeSheet.luuNienSummary?.yearCanChiVi ?? '')}): Cung ${escapeXml(activeSheet.palacesByBranch[luuNienBranch]?.palaceName ?? 'Mệnh')} (${escapeXml(activeSheet.palacesByBranch[luuNienBranch]?.branchVi ?? '')})
  </text>
  <text x="${centerX + 36}" y="${centerY + 376}" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="11.8">
    Lưu Tứ Hóa: ${escapeXml(
      joinWholeItems(
        activeSheet.luuNienSihua.map((sh) => `${sh.transform.replace('Hóa ', '')} (${sh.starName})`),
        ' · ',
        96,
      ),
    )}
  </text>
  <text x="${centerX + 36}" y="${centerY + 406}" fill="${ARCHIVAL_COLORS.inkMuted}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="11.5">
    Chú thích tia chiếu: Đỏ Chu Sa = Tam Hợp (Mệnh – Quan – Tài)
  </text>
  <text x="${centerX + 36}" y="${centerY + 425}" fill="${ARCHIVAL_COLORS.inkMuted}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="11.5">
    Vàng Đồng nét đứt = Xung Chiếu (Thiên Di)
  </text>

  ${bridgeMarkup}

  <text x="800" y="1128" text-anchor="middle" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="13.5" font-weight="600" letter-spacing="2">
    VẬN MỆNH — LÁ SỐ TỬ VI &amp; TỨ TRỤ CÁ NHÂN
  </text>
</svg>`;
}

function buildTopographicPosterSvg(
  profile: BirthProfileState,
  bundle: WebFullBundle,
  embeddedStyleBlock: string,
  maskIdentity: boolean,
): string {
  const { temporal, activeSheet, bazi } = bundle;
  const displayName = maskIdentity
    ? 'Hồ Sơ Ẩn Danh'
    : (profile.fullName.trim() || 'Lá Số Cá Nhân');
  const cx = 370;
  const cy = 570;
  const hourBranch = describeBirthHour(profile).showClock
    ? temporal.trueSolarTime.shichenBranch : profile.lockedShichenBranch;

  const ringPaths: string[] = [];
  const seed = temporal.pillars.lunarYearPillar.stemIndex * 1.6 + activeSheet.cucNumber * 1.1;
  for (let rIdx = 0; rIdx < 12; rIdx++) {
    const baseR = 56 + rIdx * 19.5;
    const pts: string[] = [];
    for (let s = 0; s < 64; s++) {
      const th = (s / 64) * Math.PI * 2;
      const dr =
        Math.sin(th * 2 + seed * 0.4 + rIdx * 0.5) * 2.8 +
        Math.cos(th * 3 - rIdx * 0.35) * 1.6;
      const r = baseR + dr;
      const x = cx + r * 1.02 * Math.sin(th);
      const y = cy - r * 0.97 * Math.cos(th);
      pts.push(`${s === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    const isShichen = rIdx === hourBranch;
    const stroke = isShichen ? ARCHIVAL_COLORS.vermilionAnchor : ARCHIVAL_COLORS.inkDeep;
    const sw = isShichen ? '2.6' : '1.4';
    const op = isShichen ? '0.92' : (0.24 + ((11 - rIdx) / 11) * 0.62).toFixed(2);
    ringPaths.push(
      `<path d="${pts.join(' ')} Z" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${op}"/>`,
    );
  }

  const anchorR = 56 + (hourBranch ?? 0) * 19.5;
  const menhRad = (activeSheet.menhBranch * 30 * Math.PI) / 180;
  const ax = cx + anchorR * Math.sin(menhRad);
  const ay = cy - anchorR * Math.cos(menhRad);

  const palaceCards = activeSheet.palacesByBranch.map((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const px = 740 + col * 410;
    const py = 206 + row * 138;
    const majors =
      p.majorStars.length > 0
        ? p.majorStars
            .map(
              (s) =>
                `${s.name}${s.brightness ? ` (${s.brightness})` : ''}${
                  s.sihuaTransform ? ` · ${s.sihuaTransform.replace('Hóa ', '')}` : ''
                }`,
            )
            .join(', ')
        : p.borrowedMajorStars.length > 0
          ? `VCD (mượn ${p.borrowedMajorStars.map((s) => s.name).join(', ')})`
          : 'Vô Chính Diệu';
    const minorNames = p.minorStars.map((s) => s.name);
    const totalMinorChars = minorNames.join(' · ').length;
    const minorMaxChars = totalMinorChars > 195 ? 76 : totalMinorChars > 170 ? 68 : totalMinorChars > 110 ? 60 : 54;
    let minorLines = wrapWholeItems(minorNames, ' · ', minorMaxChars, 3);
    let minorFontNum =
      minorLines.length >= 3
        ? totalMinorChars > 195
          ? 8.5
          : 9
        : minorLines.length === 2
          ? 9.5
          : 10.5;
    let minorBaseY = minorLines.length === 1 ? 73 : 69;
    let minorLineStep = 15;

    const maxLineLen = minorLines.reduce((max, l) => Math.max(max, l.length), 0);
    if (minorLines.length === 3 && (maxLineLen > minorMaxChars || estimateSvgTextWidth('x'.repeat(maxLineLen), minorFontNum) > 356)) {
      if (minorFontNum > 8 && estimateSvgTextWidth('x'.repeat(maxLineLen), 8) <= 356) {
        minorFontNum = 8;
      } else {
        minorLines = wrapWholeItems(minorNames, ' · ', Math.max(76, Math.ceil(totalMinorChars / 4) + 6), 4);
        minorFontNum = 8;
        minorBaseY = 67;
        minorLineStep = 12;
      }
    }

    const minorFontSize = String(minorFontNum);
    const minorMarkup = minorLines
      .map(
        (line, lineIdx) =>
          `<text x="16" y="${minorBaseY + lineIdx * minorLineStep}" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="${minorFontSize}">${escapeXml(line)}</text>`,
      )
      .join('\n        ');

    const borderStroke = p.isMenh ? ARCHIVAL_COLORS.vermilionAnchor : ARCHIVAL_COLORS.borderStrong;
    const borderWidth = p.isMenh ? '2' : '1';
    return `
      <g transform="translate(${px}, ${py})">
        <rect width="392" height="128" rx="6" fill="${ARCHIVAL_COLORS.bgSurface}" stroke="${borderStroke}" stroke-width="${borderWidth}"/>
        <text x="16" y="24" fill="${p.isMenh ? ARCHIVAL_COLORS.vermilionInk : ARCHIVAL_COLORS.inkDeep}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="14.5" font-weight="700">
          ${escapeXml(p.palaceName.toUpperCase())}${p.isThan ? ' · THÂN' : ''} (${escapeXml(p.stemVi)} ${escapeXml(p.branchVi)})
        </text>
        <text x="376" y="24" text-anchor="end" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="11.5" font-weight="600">
          ĐH ${p.daiHanStartAge}–${p.daiHanEndAge}
        </text>
        <line x1="16" y1="33" x2="376" y2="33" stroke="${ARCHIVAL_COLORS.borderFine}" stroke-width="1"/>
        <text x="16" y="52" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="13.5" font-weight="600">
          ${escapeXml(truncateVi(majors, 44))}
        </text>
        ${minorMarkup}
        <text x="16" y="117" fill="${ARCHIVAL_COLORS.inkMuted}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="11.5">
          ${escapeXml(p.thaiTueLabel)} · ${escapeXml(p.trangSinhLabel)}${p.tuanTrung ? ' · [TUẦN]' : ''}${p.trietLo ? ' · [TRIỆT]' : ''}
        </text>
      </g>
    `;
  });

  const migrationLine =
    !maskIdentity && temporal.migration && temporal.migration.isSignificantMigration
      ? (() => {
          const mRad = (temporal.migration.forwardAzimuthDeg * Math.PI) / 180;
          const mx = cx + 285 * Math.sin(mRad);
          const my = cy - 285 * Math.cos(mRad);
          return `<line x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="${ARCHIVAL_COLORS.astralGold}" stroke-width="3" stroke-dasharray="6 4"/>`;
        })()
      : '';

  const birthMetaMarkup = maskIdentity
    ? `
  <text x="72" y="260" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="13">
    Ngày giờ &amp; tọa độ khai sinh: Đã ẩn theo chế độ riêng tư (${escapeXml(temporal.timezone.utcOffsetLabel)})
  </text>
  <text x="72" y="284" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="13">
    Can Chi: Năm ${escapeXml(temporal.pillars.baziYearPillar.labelVi)} · Giờ ${escapeXml(temporal.pillars.hourPillar.labelVi)} · ${escapeXml(activeSheet.cucNameVi)}
  </text>`
    : `
  <text x="72" y="260" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="13">
    ${posterBirthMetadata(profile, temporal)}
  </text>
  <text x="72" y="284" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="13">
    Nơi sinh: ${escapeXml(temporal.location.canonicalName)} (${temporal.location.lat.toFixed(4)}°N, ${temporal.location.lon.toFixed(4)}°E) · ${escapeXml(activeSheet.cucNameVi)}
  </text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200" width="1600" height="1200">
  <defs>
    ${embeddedStyleBlock}
    <radialGradient id="posterPaper" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="${ARCHIVAL_COLORS.bgSurface}"/>
      <stop offset="100%" stop-color="${ARCHIVAL_COLORS.bgRecessed}"/>
    </radialGradient>
  </defs>

  <rect width="1600" height="1200" fill="url(#posterPaper)"/>
  <rect x="28" y="28" width="1544" height="1144" rx="8" fill="none" stroke="${ARCHIVAL_COLORS.inkDeep}" stroke-width="2"/>
  <rect x="38" y="38" width="1524" height="1124" rx="6" fill="none" stroke="${ARCHIVAL_COLORS.borderFine}" stroke-width="1"/>

  <rect x="72" y="60" width="40" height="40" rx="3" fill="${ARCHIVAL_COLORS.vermilionAnchor}" stroke="${ARCHIVAL_COLORS.vermilionInk}" stroke-width="1.5"/>
  <rect x="76" y="64" width="32" height="32" rx="1.5" fill="none" stroke="#FFF8F2" stroke-opacity="0.45" stroke-width="1"/>
  <text x="92" y="88" text-anchor="middle" fill="#FFF8F2" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="22" font-weight="700">命</text>
  <text x="124" y="96" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'Chiron Sung HK Variable', 'LXGW WenKai TC', Georgia, serif" font-size="48" font-weight="700" letter-spacing="1.5">Vận Mệnh</text>
  <text x="74" y="128" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="14" letter-spacing="1.5">
    BIỂU ĐỒ 12 CUNG &amp; TỨ TRỤ · HIỆU CHUẨN GIỜ SINH VIỆT NAM
  </text>

  <rect x="1284" y="66" width="244" height="38" rx="4" fill="${ARCHIVAL_COLORS.vermilionSoft}" stroke="${ARCHIVAL_COLORS.vermilionAnchor}" stroke-width="1.5"/>
  <text x="1406" y="90" text-anchor="middle" fill="${ARCHIVAL_COLORS.vermilionInk}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="12.5" font-weight="600" letter-spacing="1.2">
    ẤN BẢN LƯU TRỮ · ${profile.targetYear}
  </text>
  <text x="1528" y="126" text-anchor="end" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="12">
    Năm xem: ${profile.targetYear}
  </text>

  <line x1="72" y1="156" x2="1528" y2="156" stroke="${ARCHIVAL_COLORS.inkDeep}" stroke-width="1.5"/>

  <text x="72" y="200" fill="${ARCHIVAL_COLORS.vermilionInk}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="13" font-weight="600" letter-spacing="1.4">
    HỒ SƠ NGÀY SINH
  </text>
  <text x="72" y="232" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="24" font-weight="700">
    ${escapeXml(displayName)} (${profile.gender === 'male' ? 'Nam mạng' : 'Nữ mạng'})
  </text>
  ${birthMetaMarkup}

  <circle cx="${cx}" cy="${cy}" r="286" fill="${ARCHIVAL_COLORS.bgSurface}" stroke="${ARCHIVAL_COLORS.borderFine}" stroke-width="1.5"/>
  <line x1="${cx}" y1="${cy - 280}" x2="${cx}" y2="${cy + 280}" stroke="${ARCHIVAL_COLORS.inkDeep}" stroke-opacity="0.12" stroke-dasharray="4 6"/>
  <line x1="${cx - 280}" y1="${cy}" x2="${cx + 280}" y2="${cy}" stroke="${ARCHIVAL_COLORS.inkDeep}" stroke-opacity="0.12" stroke-dasharray="4 6"/>
  ${ringPaths.join('\n  ')}
  ${migrationLine}
  <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="22" fill="${ARCHIVAL_COLORS.vermilionAnchor}" fill-opacity="0.20"/>
  <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="12" fill="${ARCHIVAL_COLORS.vermilionAnchor}"/>
  <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="5" fill="${ARCHIVAL_COLORS.astralGold}"/>
  <circle cx="${cx}" cy="${cy}" r="6" fill="${ARCHIVAL_COLORS.inkDeep}"/>

  <rect x="72" y="890" width="610" height="164" rx="6" fill="${ARCHIVAL_COLORS.bgSurface}" stroke="${ARCHIVAL_COLORS.borderStrong}" stroke-width="1.2"/>
  <text x="94" y="922" fill="${ARCHIVAL_COLORS.astralGoldInk}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="12" font-weight="600" letter-spacing="1.2">
    TỨ TRỤ BÁT TỰ ĐỊNH LƯỢNG · NHẬT CHỦ ${escapeXml(bazi.dayMasterStemVi.toUpperCase())} (${escapeXml(bazi.strengthLabelVi.toUpperCase())} ${(bazi.dayMasterScoreBps / 100).toFixed(1)}%)
  </text>
  <text x="94" y="956" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="18" font-weight="700">
    Năm ${escapeXml(temporal.pillars.baziYearPillar.labelVi)}  ·  Tháng ${escapeXml(temporal.pillars.baziMonthPillar.labelVi)}  ·  Ngày ${escapeXml(temporal.pillars.dayPillar.labelVi)}  ·  Giờ ${escapeXml(temporal.pillars.hourPillar.labelVi)}
  </text>
  <text x="94" y="988" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'LXGW WenKai TC', 'Chiron Sung HK Variable', Georgia, serif" font-size="13">
    Điều Hậu Cùng Thông Bảo Giám: ${escapeXml(truncateVi(bazi.dieuHauSummaryVi, 56))}
  </text>
  <text x="94" y="1016" fill="${ARCHIVAL_COLORS.inkSecondary}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="12">
    Bản mệnh Nạp Âm: ${escapeXml(activeSheet.napAmVi)} · Mệnh Chủ: ${escapeXml(activeSheet.menhChu)} · Thân Chủ: ${escapeXml(activeSheet.thanChu)}
  </text>

  <text x="740" y="194" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="13" font-weight="600" letter-spacing="1.2">
    THẬP NHỊ CUNG (${escapeXml(activeSheet.siloLabelVi.toUpperCase())}) · LƯU NIÊN ${profile.targetYear}
  </text>
  ${palaceCards.join('\n')}

  <line x1="72" y1="1096" x2="1528" y2="1096" stroke="${ARCHIVAL_COLORS.borderFine}" stroke-width="1.2"/>
  <text x="800" y="1132" text-anchor="middle" fill="${ARCHIVAL_COLORS.inkDeep}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="14" font-weight="600" letter-spacing="2">
    VẬN MỆNH — LÁ SỐ TỬ VI &amp; TỨ TRỤ CÁ NHÂN
  </text>
</svg>`;
}

export function buildPosterSvgMarkup(
  profile: BirthProfileState,
  bundle: WebFullBundle,
  fontCss = '',
  options: PosterRenderOptions = {},
): string {
  const embeddedStyleBlock = fontCss.trim() ? `<style>${fontCss}</style>` : '';
  const layout = options.layout ?? 'traditional';
  const maskIdentity = Boolean(options.maskIdentity);

  if (layout === 'topographic') {
    return buildTopographicPosterSvg(profile, bundle, embeddedStyleBlock, maskIdentity);
  }
  return buildTraditionalSheetSvg(profile, bundle, embeddedStyleBlock, maskIdentity);
}

const DOWNLOAD_URL_REVOKE_DELAY_MS = 1000;

export function renderSvgMarkupToPngBlob(svgMarkup: string): Promise<Blob | null> {
  return new Promise((resolve) => {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    let settled = false;
    let revoked = false;
    const revokeOnce = () => {
      if (revoked) return;
      revoked = true;
      URL.revokeObjectURL(url);
    };
    const finish = (blob: Blob | null) => {
      if (settled) return;
      settled = true;
      resolve(blob);
    };

    try {
      const img = new Image();
      img.onload = () => {
        let delegatedToBlob = false;
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 3200;
          canvas.height = 2400;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            finish(null);
            return;
          }
          ctx.fillStyle = ARCHIVAL_COLORS.bgCanvas;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, 3200, 2400);
          delegatedToBlob = true;
          canvas.toBlob((pngBlob) => {
            finish(pngBlob);
          }, 'image/png');
        } catch {
          delegatedToBlob = false;
          finish(null);
        } finally {
          revokeOnce();
          if (!delegatedToBlob) {
            finish(null);
          }
        }
      };
      img.onerror = () => {
        revokeOnce();
        finish(null);
      };
      img.src = url;
    } catch {
      revokeOnce();
      finish(null);
    }
  });
}

export function RetinaPosterModal({
  isOpen,
  profile,
  bundle,
  defaultMaskIdentity = false,
  onClose,
}: RetinaPosterModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const [layoutMode, setLayoutMode] = useState<PosterLayoutMode>('traditional');
  const [maskIdentity, setMaskIdentity] = useState<boolean>(defaultMaskIdentity);
  const [isRenderingPng, setIsRenderingPng] = useState(false);
  const [embeddedFontCss, setEmbeddedFontCss] = useState<string>('');

  const canShareFiles =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof navigator.canShare === 'function';

  useEffect(() => {
    setMaskIdentity(defaultMaskIdentity);
  }, [defaultMaskIdentity]);

  useEffect(() => {
    if (!isOpen) return;
    void import('../lib/loadClassicalCjkFont')
      .then((m) => m.ensureClassicalCjkFont())
      .catch(() => {});
    if (embeddedFontCss) return;
    let cancelled = false;
    void import('../lib/posterFontCss')
      .then((mod) => {
        if (!cancelled) {
          setEmbeddedFontCss(mod.getEmbeddedPosterFontCss());
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, embeddedFontCss]);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const isMountedRef = useRef(true);
  const pendingRevokeTimersRef = useRef<Map<ReturnType<typeof setTimeout>, string>>(new Map());
  useDialogA11y(isOpen, onClose, dialogRef);

  useEffect(() => {
    isMountedRef.current = true;
    const pendingTimers = pendingRevokeTimersRef.current;
    return () => {
      isMountedRef.current = false;
      for (const [timerId, url] of pendingTimers) {
        clearTimeout(timerId);
        URL.revokeObjectURL(url);
      }
      pendingTimers.clear();
    };
  }, []);

  const isInvariantOnly = Boolean(
    bundle.activeSheet.isInvariantMasked ||
      bundle.effectiveShichenBranch === null ||
      bundle.expertReport?.mode === 'INVARIANT_ONLY' ||
      bundle.activeSheet.palacesByBranch.length < 12,
  );

  const svgMarkup = useMemo(
    () =>
      isOpen && !isInvariantOnly
        ? buildPosterSvgMarkup(profile, bundle, embeddedFontCss, {
            layout: layoutMode,
            maskIdentity,
          })
        : '',
    [isOpen, isInvariantOnly, profile, bundle, embeddedFontCss, layoutMode, maskIdentity],
  );

  const [svgPreviewUrl, setSvgPreviewUrl] = useState<string>('');

  useEffect(() => {
    if (!svgMarkup) {
      setSvgPreviewUrl('');
      return;
    }
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      setSvgPreviewUrl(objectUrl);
      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    }
    setSvgPreviewUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`);
  }, [svgMarkup]);

  const safeSlug = maskIdentity
    ? 'van-menh-an-danh'
    : profile.fullName
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/gi, 'd')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'van-menh-la-so';

  const layoutSuffix = layoutMode === 'traditional' ? 'thap-nhi-cung' : 'dia-hinh';

  function scheduleRevokeObjectUrl(url: string) {
    const timerId = setTimeout(() => {
      pendingRevokeTimersRef.current.delete(timerId);
      URL.revokeObjectURL(url);
    }, DOWNLOAD_URL_REVOKE_DELAY_MS);
    pendingRevokeTimersRef.current.set(timerId, url);
  }

  function triggerBlobDownload(blob: Blob, filename: string) {
    const downloadUrl = URL.createObjectURL(blob);
    let scheduledRevoke = false;
    try {
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);
      try {
        a.click();
      } finally {
        a.remove();
      }
      scheduleRevokeObjectUrl(downloadUrl);
      scheduledRevoke = true;
    } finally {
      if (!scheduledRevoke) {
        URL.revokeObjectURL(downloadUrl);
      }
    }
  }

  function handleDownloadSvg() {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    triggerBlobDownload(blob, `${safeSlug}-${layoutSuffix}.svg`);
  }

  async function handleDownloadRetinaPng() {
    setIsRenderingPng(true);
    try {
      const pngBlob = await renderSvgMarkupToPngBlob(svgMarkup);
      if (!isMountedRef.current) return;
      if (pngBlob) {
        triggerBlobDownload(pngBlob, `${safeSlug}-${layoutSuffix}-2x.png`);
      }
    } finally {
      if (isMountedRef.current) {
        setIsRenderingPng(false);
      }
    }
  }

  async function handleNativeSharePng() {
    if (!canShareFiles) return;
    setIsRenderingPng(true);
    try {
      const pngBlob = await renderSvgMarkupToPngBlob(svgMarkup);
      if (!isMountedRef.current || !pngBlob) return;
      const file = new File([pngBlob], `${safeSlug}-${layoutSuffix}-2x.png`, {
        type: 'image/png',
      });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Lá số Vận Mệnh',
          files: [file],
        });
      }
    } catch {
      // User cancelled share sheet
    } finally {
      if (isMountedRef.current) {
        setIsRenderingPng(false);
      }
    }
  }

  if (isInvariantOnly) {
    return (
      <AnimatePresence>
        {isOpen && (
          <m.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="poster-modal-title"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 100,
              background: 'var(--backdrop-scrim)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1rem',
            }}
            onClick={onClose}
          >
            <div
              className="vm-expert-card"
              style={{ maxWidth: '480px', width: '100%' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'nowrap' }}>
                <h2 id="poster-modal-title" className="vm-expert-h3" style={{ margin: 0, flex: '1 1 0', minWidth: 0 }}>
                  Chưa thể xuất ảnh lá số 12 cung
                </h2>
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minWidth: '44px', minHeight: '44px', flexShrink: 0 }}
                  aria-label="Đóng hộp thoại"
                  onClick={onClose}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <p className="vm-reading-prose" style={{ marginTop: '0.7rem' }}>
                Hồ sơ đang ở chế độ Bảo toàn (chưa khóa giờ sinh). Vui lòng hoàn tất Khảo Giờ Sinh để xác nhận 12 cung Tử Vi trước khi lưu ảnh lá số.
              </p>
              <button
                type="button"
                className="vm-btn vm-btn-primary"
                style={{ minHeight: '44px' }}
                onClick={onClose}
              >
                Đã hiểu
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="poster-modal-title"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'var(--backdrop-scrim)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={onClose}
        >
          <m.div
            className="vm-modal-sheet"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: 8 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="vm-card-header" style={{ marginBottom: '0.85rem', flexWrap: 'nowrap' }}>
              <div style={{ flex: '1 1 0', minWidth: 0 }}>
                <h3 id="poster-modal-title" className="vm-section-title">
                  Lưu Ảnh Lá Số Rõ Nét (3200×2400 px)
                </h3>
                <p className="vm-subtitle">
                  Tạo ảnh ngay trên trình duyệt với chữ tiếng Việt rõ nét, không gửi thông tin ra ngoài.
                </p>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                style={{ minWidth: '44px', minHeight: '44px', flexShrink: 0 }}
                aria-label="Đóng cửa sổ lưu ảnh"
                onClick={onClose}
              >
                <X size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>Đóng</span>
              </button>
            </div>

            {/* Layout Mode & Privacy Controls */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
                flexWrap: 'wrap',
                paddingBottom: '0.85rem',
                marginBottom: '0.85rem',
                borderBottom: '1px solid var(--border-fine)',
              }}
            >
              <div role="group" aria-label="Chọn bố cục ảnh xuất" style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  aria-pressed={layoutMode === 'traditional'}
                  className={`vm-btn vm-btn-sm ${layoutMode === 'traditional' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setLayoutMode('traditional')}
                >
                  <span>Lá Số 12 Cung Truyền Thống</span>
                </button>
                <button
                  type="button"
                  aria-pressed={layoutMode === 'topographic'}
                  className={`vm-btn vm-btn-sm ${layoutMode === 'topographic' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setLayoutMode('topographic')}
                >
                  <span>Bản Đồ Địa Hình &amp; Tứ Trụ</span>
                </button>
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  minHeight: '46px',
                  padding: '0.35rem 0.75rem',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-recessed)',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: 'var(--ink-deep)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  data-testid="poster-mask-identity-checkbox"
                  checked={maskIdentity}
                  onChange={(e) => setMaskIdentity(e.target.checked)}
                  style={{ width: '18px', height: '18px', accentColor: 'var(--vermilion-anchor)' }}
                />
                <span>Ẩn họ tên &amp; ngày sinh gốc trên ảnh</span>
              </label>
            </div>

            <div
              className="vm-poster-preview"
              style={{
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                overflow: 'hidden',
                background: 'var(--bg-canvas)',
                marginBottom: '1rem',
              }}
            >
              {svgPreviewUrl ? (
                <img
                  src={svgPreviewUrl}
                  alt="Xem trước ảnh lá số Vận Mệnh"
                  data-testid="poster-svg-preview-img"
                  style={{ display: 'block', width: '100%', height: 'auto' }}
                />
              ) : null}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                Ảnh rõ nét · 3200×2400 px · Sẵn sàng lưu điện thoại hoặc in ấn
              </span>
              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="vm-btn"
                  style={{ minHeight: '44px' }}
                  onClick={handleDownloadSvg}
                >
                  <Download size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>Tải file in khổ lớn (.SVG)</span>
                </button>
                {canShareFiles && (
                  <button
                    type="button"
                    className="vm-btn"
                    style={{ minHeight: '44px' }}
                    disabled={isRenderingPng}
                    onClick={() => void handleNativeSharePng()}
                  >
                    <Share2 size={16} strokeWidth={1.5} aria-hidden="true" />
                    <span>Chia sẻ Ảnh</span>
                  </button>
                )}
                <button
                  type="button"
                  className="vm-btn vm-btn-primary"
                  style={{ minHeight: '44px' }}
                  disabled={isRenderingPng}
                  onClick={() => void handleDownloadRetinaPng()}
                >
                  <Download size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>
                    {isRenderingPng ? 'Đang tạo ảnh 3200×2400px…' : 'Tải ảnh rõ nét (.PNG)'}
                  </span>
                </button>
              </div>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
