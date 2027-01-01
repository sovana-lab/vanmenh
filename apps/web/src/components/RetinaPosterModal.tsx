import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import { formatCalendarModeVi, type BirthProfileState } from '../lib/urlState';
import { describeBirthHour, describeTemporalBirth } from '../lib/textDossier';
import {
  BRANCH_ELEMENTS,
  SHA_STAR_NAMES,
  collectDisplayMinorStars,
  formatBrightnessShortVi,
  getPalacePolarityElementVi,
  getRelativePalaceShortName,
  getStarElement,
} from '../lib/starMetadata';
import { useDialogA11y } from '../lib/useDialogA11y';
import { ARCHIVAL_COLORS, ARCHIVAL_DARK_COLORS } from '../styles/tokens';
import { partitionLuuStars } from '../lib/luuNienHelpers';
import type { FiveElementVi, LuuNienLayerPrefs, WebFullBundle, WebPalaceViewModel, WebStarViewModel } from '../types/viewModels';

export type PosterLayoutMode = 'traditional' | 'topographic';
export type PosterOrientation = 'portrait' | 'landscape';
export type PosterTheme = 'hoang-giay' | 'son-mai';

export interface PosterRenderOptions {
  layout?: PosterLayoutMode;
  orientation?: PosterOrientation;
  theme?: PosterTheme;
  maskIdentity?: boolean;
  luuNienLayers?: LuuNienLayerPrefs;
}

export interface RetinaPosterModalProps {
  isOpen: boolean;
  profile: BirthProfileState;
  bundle: WebFullBundle;
  defaultMaskIdentity?: boolean;
  luuNienLayers?: LuuNienLayerPrefs;
  onClose: () => void;
}

type PosterPalette = typeof ARCHIVAL_COLORS | typeof ARCHIVAL_DARK_COLORS;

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
const FIVE_ELEMENTS: readonly FiveElementVi[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'] as const;

const SANS_FONT = "'Be Vietnam Pro', 'Segoe UI', system-ui, -apple-system, sans-serif";
const SERIF_FONT = "'Chiron Sung HK Variable', 'LXGW WenKai TC', Georgia, serif";

function getPalette(theme: PosterTheme): PosterPalette {
  return theme === 'son-mai' ? ARCHIVAL_DARK_COLORS : ARCHIVAL_COLORS;
}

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

function elementColor(elementVi: string, palette: PosterPalette): string {
  switch (elementVi) {
    case 'Kim':
      return palette.elemKim;
    case 'Mộc':
      return palette.elemMoc;
    case 'Thủy':
      return palette.elemThuy;
    case 'Hỏa':
      return palette.elemHoa;
    default:
      return palette.elemTho;
  }
}

function isTuanTrietVariant(name: string): boolean {
  const norm = name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  return (
    norm === 'tuần' ||
    norm === 'tuần trung' ||
    norm === 'tuần không' ||
    norm === 'triệt' ||
    norm === 'triệt lộ' ||
    norm === 'triệt không' ||
    norm === 'tuần · triệt' ||
    norm === 'tuần triệt'
  );
}

function estimateSvgTextWidth(text: string, fontSize: number): number {
  return text.length * fontSize * 0.56;
}

interface MinorRenderItem {
  label: string;
  elementVi: FiveElementVi;
  bold: boolean;
  italic?: boolean;
}

function buildMinorColumnSvg(
  items: readonly MinorRenderItem[],
  xStart: number,
  colWidth: number,
  startY: number,
  maxY: number,
  isPortrait: boolean,
  palette: PosterPalette,
): string {
  if (items.length === 0) return '';

  const tiers = isPortrait
    ? ([
        { fontSize: 13.5, rowH: 18.5, maxPerRow: 1 },
        { fontSize: 12.2, rowH: 16.5, maxPerRow: 1 },
        { fontSize: 11.2, rowH: 14.8, maxPerRow: 1 },
        { fontSize: 10.2, rowH: 13.2, maxPerRow: 1 },
        { fontSize: 9.4, rowH: 11.8, maxPerRow: 2 },
      ] as const)
    : ([
        { fontSize: 11.8, rowH: 15.5, maxPerRow: 1 },
        { fontSize: 10.6, rowH: 13.8, maxPerRow: 1 },
        { fontSize: 9.5, rowH: 12.2, maxPerRow: 2 },
        { fontSize: 8.6, rowH: 10.8, maxPerRow: 2 },
      ] as const);

  const packWithTier = (tier: (typeof tiers)[number]) => {
    const entries: { item: MinorRenderItem; x: number; y: number; text: string }[] = [];
    let rowIdx = 0;
    let i = 0;
    const gap = 5;
    while (i < items.length) {
      const y = startY + rowIdx * tier.rowH;
      let cursorX = 0;
      let countInRow = 0;
      while (i < items.length && countInRow < tier.maxPerRow) {
        const item = items[i]!;
        const w = estimateSvgTextWidth(item.label, tier.fontSize);
        if (countInRow === 0) {
          entries.push({ item, x: xStart, y, text: item.label });
          cursorX = w + gap;
          countInRow = 1;
          i++;
        } else if (cursorX + w <= colWidth) {
          entries.push({ item, x: xStart + cursorX, y, text: item.label });
          cursorX += w + gap;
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
    .filter((e) => e.y <= maxY + 2)
    .map(({ item, x, y, text }) => {
      const weight = item.bold ? '700' : '600';
      const styleAttr = item.italic ? ' font-style="italic"' : '';
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="${elementColor(item.elementVi, palette)}" font-family="${SANS_FONT}" font-size="${chosen.fontSize}" font-weight="${weight}"${styleAttr}>${escapeXml(text)}</text>`;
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

/**
 * Anchor strictly on the inner perimeter of the center 2×2 Thiên Bàn box
 * so Tam Phương Tứ Chính sightlines never slash across palace star text.
 */
function thienBanInnerAnchor(
  branchIndex: number,
  centerX: number,
  centerY: number,
  centerW: number,
  centerH: number,
): [number, number] {
  const [col, row] = GRID_POS_BY_BRANCH[branchIndex] ?? [1, 1];
  const x =
    col === 1
      ? centerX
      : col === 4
        ? centerX + centerW
        : col === 2
          ? centerX + centerW * 0.25
          : centerX + centerW * 0.75;
  const y =
    row === 1
      ? centerY
      : row === 4
        ? centerY + centerH
        : row === 2
          ? centerY + centerH * 0.25
          : centerY + centerH * 0.75;
  return [x, y];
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
    case 0: // Tý (3,4) & Sửu (2,4) — vertical seam, clear band near bottom
      return { x: gridX + cw * 2, y: gridY + ch * 4 - 46, h: 20 };
    case 2: // Dần (1,4) & Mão (1,3) — horizontal seam
      return { x: gridX + cw * (isWidePill ? 0.5 : 0.72), y: gridY + ch * 3, h: 19 };
    case 4: // Thìn (1,2) & Tỵ (1,1) — horizontal seam
      return { x: gridX + cw * (isWidePill ? 0.5 : 0.72), y: gridY + ch * 1, h: 19 };
    case 6: // Ngọ (2,1) & Mùi (3,1) — vertical seam, clear band near top
      return { x: gridX + cw * 2, y: gridY + 46, h: 20 };
    case 8: // Thân (4,1) & Dậu (4,2) — horizontal seam
      return { x: gridX + cw * (isWidePill ? 3.5 : 3.28), y: gridY + ch * 1, h: 19 };
    default: // Tuất (4,3) & Hợi (4,4) — horizontal seam
      return { x: gridX + cw * (isWidePill ? 3.5 : 3.28), y: gridY + ch * 3, h: 19 };
  }
}

function formatStarWithShortBrightness(star: WebStarViewModel): string {
  const shortBr = formatBrightnessShortVi(star.brightness);
  const brText = shortBr ? ` (${shortBr})` : '';
  const sihua = star.sihuaTransform ? ` [${star.sihuaTransform.replace('Hóa ', '')}]` : '';
  return `${star.name}${brText}${sihua}`;
}

function renderLegendFooter(
  x: number,
  y: number,
  width: number,
  height: number,
  palette: PosterPalette,
): string {
  const row1Y = y + Math.round(height * 0.42);
  const row2Y = y + Math.round(height * 0.80);
  const startSwatchX = width - 418;
  const swatches = FIVE_ELEMENTS.map((el, idx) => {
    const sx = x + startSwatchX + idx * 82;
    return `<rect x="${sx}" y="${row1Y - 10}" width="11" height="11" rx="2" fill="${elementColor(el, palette)}"/>
      <text x="${sx + 16}" y="${row1Y}" fill="${palette.inkDeep}" font-family="${SANS_FONT}" font-size="12" font-weight="600">${el}</text>`;
  }).join('\n      ');

  return `
  <rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${palette.bgSurface}" stroke="${palette.borderStrong}" stroke-width="1"/>
  <text x="${x + 16}" y="${row1Y}" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="12" font-weight="600">
    M: Miếu · V: Vượng · Đ: Đắc · B: Bình hòa · H: Hãm
  </text>
  ${swatches}
  <line x1="${x + 14}" y1="${y + Math.round(height * 0.56)}" x2="${x + width - 14}" y2="${y + Math.round(height * 0.56)}" stroke="${palette.borderFine}" stroke-width="0.8"/>
  <text x="${x + width / 2}" y="${row2Y}" text-anchor="middle" fill="${palette.inkMuted}" font-family="${SANS_FONT}" font-size="11">
    Chỉ mang tính tham khảo văn hóa · Cột trái: Cát tinh · Cột phải: Hung/Sát tinh · vanmenh-tuvi.vercel.app
  </text>`;
}

function renderVermilionSeal(x: number, y: number, size: number, palette: PosterPalette): string {
  return `
  <g transform="translate(${x}, ${y})">
    <rect width="${size}" height="${size}" rx="4" fill="${palette.vermilionAnchor}" stroke="${palette.vermilionInk}" stroke-width="1.4"/>
    <rect x="4" y="4" width="${size - 8}" height="${size - 8}" rx="2" fill="none" stroke="#FFF8F2" stroke-opacity="0.55" stroke-width="1"/>
    <text x="${size / 2}" y="${Math.round(size * 0.68)}" text-anchor="middle" fill="#FFF8F2" font-family="${SERIF_FONT}" font-size="${Math.round(size * 0.56)}" font-weight="700">命</text>
  </g>`;
}

function buildTraditionalSheetSvg(
  profile: BirthProfileState,
  bundle: WebFullBundle,
  embeddedStyleBlock: string,
  maskIdentity: boolean,
  orientation: PosterOrientation,
  theme: PosterTheme,
  luuNienLayers?: LuuNienLayerPrefs,
): string {
  const palette = getPalette(theme);
  const isPortrait = orientation === 'portrait';
  const viewW = isPortrait ? 1200 : 1600;
  const viewH = isPortrait ? 1600 : 1200;
  const gridX = isPortrait ? 32 : 40;
  const gridY = isPortrait ? 104 : 96;
  const cw = isPortrait ? 284 : 380;
  const ch = isPortrait ? 346 : 254;
  const gridW = cw * 4;
  const gridH = ch * 4;
  const centerX = gridX + cw;
  const centerY = gridY + ch;
  const centerW = cw * 2;
  const centerH = ch * 2;

  const { temporal, activeSheet, bazi } = bundle;
  const isPhiTinh = activeSheet.silo === 'bac-phai-phi-tinh';
  const displayName = maskIdentity
    ? '*****'
    : profile.fullName.trim() || 'Lá Số Cá Nhân';

  const targetYear = activeSheet.luuNienSummary?.targetYear ?? profile.targetYear;
  const luuNienBranch =
    activeSheet.luuNienSummary?.luuNienPalaceBranch ?? (((targetYear - 4) % 12) + 12) % 12;
  const activeDaiHanBranch =
    activeSheet.luuNienSummary?.activeDaiHanPalaceBranch ??
    activeSheet.palacesByBranch.find(
      (p) =>
        (activeSheet.luuNienSummary?.nominalAge ?? 0) >= p.daiHanStartAge &&
        (activeSheet.luuNienSummary?.nominalAge ?? 0) <= p.daiHanEndAge,
    )?.branchIndex ??
    null;

  const renderPalaceSvg = (palace: WebPalaceViewModel): string => {
    const [col, row] = GRID_POS_BY_BRANCH[palace.branchIndex]!;
    const px = gridX + (col - 1) * cw;
    const py = gridY + (row - 1) * ch;
    const nguyetMonth = activeSheet.nguyetHan.find(
      (nh) => nh.branchIndex === palace.branchIndex,
    )?.lunarMonth;
    const polarityElem = getPalacePolarityElementVi(palace.branchIndex);
    const branchElem = BRANCH_ELEMENTS[palace.branchIndex] ?? 'Thổ';

    const displayMinor = collectDisplayMinorStars(palace, isPhiTinh).filter(
      (s) => !isTuanTrietVariant(s.name),
    );
    const toMinorItem = (st: WebStarViewModel, isHung: boolean): MinorRenderItem => {
      const br = formatBrightnessShortVi(st.brightness);
      const tr = st.sihuaTransform ? ` [${st.sihuaTransform.replace('Hóa ', '')}]` : '';
      return {
        label: `${st.name}${br ? ` (${br})` : ''}${tr}`,
        elementVi: st.elementVi ?? getStarElement(st.name, palace.branchIndex),
        bold: isHung || Boolean(st.sihuaTransform),
      };
    };
    const catItems: MinorRenderItem[] = displayMinor
      .filter((s) => !SHA_STAR_NAMES.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ')
      .map((s) => toMinorItem(s, false));
    const hungItems: MinorRenderItem[] = displayMinor
      .filter((s) => SHA_STAR_NAMES.has(s.name) || s.sihuaTransform === 'Hóa Kỵ')
      .map((s) => toMinorItem(s, true));

    const showLnStars = luuNienLayers ? luuNienLayers.showStars : true;
    const showLnTieuHanNguyet = luuNienLayers ? luuNienLayers.showTieuHanNguyet : true;
    if (!isPhiTinh && showLnStars) {
      const luuPart = partitionLuuStars(palace.luuDongTinh);
      for (const label of luuPart.catStars) {
        catItems.push({ label, elementVi: 'Thủy', bold: false, italic: true });
      }
      for (const label of luuPart.hungStars) {
        hungItems.push({ label, elementVi: 'Mộc', bold: true, italic: true });
      }
    }

    const majorFontSize = isPortrait ? 17.5 : 15;
    const majorStartY = isPortrait ? 66 : 56;
    const majorStep = isPortrait ? 23 : 20;
    const majorMarkup =
      palace.majorStars.length > 0
        ? palace.majorStars
            .slice(0, 2)
            .map(
              (st, idx) =>
                `<text x="${cw / 2}" y="${majorStartY + idx * majorStep}" text-anchor="middle" fill="${elementColor(st.elementVi, palette)}" font-family="${SANS_FONT}" font-size="${majorFontSize}" font-weight="800">${escapeXml(formatStarWithShortBrightness(st))}</text>`,
            )
            .join('\n        ')
        : isPhiTinh || palace.borrowedMajorStars.length === 0
          ? `<text x="${cw / 2}" y="${majorStartY + 8}" text-anchor="middle" fill="${palette.inkMuted}" font-family="${SANS_FONT}" font-size="${isPortrait ? 14 : 12.5}" font-style="italic" font-weight="600">Vô Chính Diệu</text>`
          : `<text x="${cw / 2}" y="${majorStartY}" text-anchor="middle" fill="${palette.inkMuted}" font-family="${SANS_FONT}" font-size="${isPortrait ? 12.5 : 11.5}" font-style="italic" font-weight="600">Vô Chính Diệu</text>
        <text x="${cw / 2}" y="${majorStartY + 18}" text-anchor="middle" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="${isPortrait ? 11.5 : 10.5}" font-weight="600">${escapeXml(`Mượn: ${palace.borrowedMajorStars.map((s) => s.name).join(' · ')}`)}</text>`;

    const minorStartY = isPortrait ? 118 : 98;
    const minorMaxY = ch - (isPortrait ? 44 : 38);
    const colW = cw / 2 - 14;
    const catMarkup = buildMinorColumnSvg(catItems, 11, colW, minorStartY, minorMaxY, isPortrait, palette);
    const hungMarkup = buildMinorColumnSvg(hungItems, cw / 2 + 5, colW, minorStartY, minorMaxY, isPortrait, palette);

    const dvShort =
      activeDaiHanBranch !== null
        ? getRelativePalaceShortName(activeDaiHanBranch, palace.branchIndex)
        : '';
    const lnShort = getRelativePalaceShortName(luuNienBranch, palace.branchIndex);
    const cellBg = palace.isMenh ? palette.vermilionSoft : palette.bgSurface;
    const cellBorder = palace.isMenh ? palette.vermilionAnchor : palette.borderStrong;
    const cellStrokeW = palace.isMenh ? '2.2' : '1.1';
    const headerDivY = isPortrait ? 42 : 36;
    const footerLineY = ch - (isPortrait ? 31 : 27);
    const footerTextY = ch - (isPortrait ? 11 : 9);

    return `
      <g transform="translate(${px}, ${py})">
        <rect width="${cw}" height="${ch}" fill="${cellBg}" stroke="${cellBorder}" stroke-width="${cellStrokeW}"/>
        <text x="10" y="18" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="${isPortrait ? 12 : 11}" font-weight="700">${escapeXml(palace.stemVi[0] ?? '')}.${escapeXml(palace.branchVi)}</text>
        <text x="10" y="${isPortrait ? 34 : 30}" fill="${elementColor(branchElem, palette)}" font-family="${SANS_FONT}" font-size="${isPortrait ? 11 : 10}" font-weight="700">${escapeXml(polarityElem)}</text>
        <text x="${cw / 2}" y="${isPortrait ? 25 : 22}" text-anchor="middle" fill="${palace.isMenh ? palette.vermilionInk : palette.inkDeep}" font-family="${SANS_FONT}" font-size="${isPortrait ? 14.5 : 13.5}" font-weight="800">${escapeXml(palace.palaceName.toUpperCase())}${palace.isThan ? ' · THÂN' : ''}</text>
        <text x="${cw - 10}" y="18" text-anchor="end" fill="${palette.inkDeep}" font-family="${SANS_FONT}" font-size="${isPortrait ? 12 : 11}" font-weight="700">${palace.daiHanStartAge}</text>
        <line x1="8" y1="${headerDivY}" x2="${cw - 8}" y2="${headerDivY}" stroke="${palette.borderFine}" stroke-width="0.9"/>
        ${majorMarkup}
        ${catMarkup}
        ${hungMarkup}
        <line x1="8" y1="${footerLineY}" x2="${cw - 8}" y2="${footerLineY}" stroke="${palette.borderFine}" stroke-width="0.9"/>
        <text x="10" y="${footerTextY}" fill="${showLnTieuHanNguyet && activeSheet.luuNienSummary?.tieuHanPalaceBranch === palace.branchIndex ? palette.vermilionInk : dvShort === 'Mệnh' ? palette.astralGoldInk : palette.inkMuted}" font-family="${SANS_FONT}" font-size="${isPortrait ? 11.2 : 10.2}" font-weight="${showLnTieuHanNguyet && activeSheet.luuNienSummary?.tieuHanPalaceBranch === palace.branchIndex ? '800' : '600'}">${showLnTieuHanNguyet && palace.tieuHanBranchVi ? escapeXml(palace.tieuHanBranchVi) : dvShort ? `ĐV.${escapeXml(dvShort.toUpperCase())}` : ''}</text>
        <text x="${cw / 2}" y="${footerTextY}" text-anchor="middle" fill="${elementColor(getStarElement(palace.trangSinhLabel, palace.branchIndex), palette)}" font-family="${SANS_FONT}" font-size="${isPortrait ? 11.5 : 10.5}" font-weight="700">${escapeXml(palace.trangSinhLabel)}</text>
        <text x="${cw - 10}" y="${footerTextY}" text-anchor="end" fill="${showLnTieuHanNguyet && nguyetMonth !== undefined ? '#0F766E' : palace.branchIndex === luuNienBranch ? palette.vermilionInk : palette.inkMuted}" font-family="${SANS_FONT}" font-size="${isPortrait ? 11.2 : 10.2}" font-weight="${showLnTieuHanNguyet && nguyetMonth !== undefined ? '700' : '600'}">${showLnTieuHanNguyet && nguyetMonth !== undefined ? `Tháng ${nguyetMonth}` : lnShort ? `LN.${escapeXml(lnShort.toUpperCase())}` : ''}</text>
      </g>`;
  };

  // Tam Phương Tứ Chính anchored STRICTLY on Thiên Bàn inner perimeter
  const [mx, my] = thienBanInnerAnchor(activeSheet.menhBranch, centerX, centerY, centerW, centerH);
  const [qx, qy] = thienBanInnerAnchor((activeSheet.menhBranch + 4) % 12, centerX, centerY, centerW, centerH);
  const [tx, ty] = thienBanInnerAnchor((activeSheet.menhBranch + 8) % 12, centerX, centerY, centerW, centerH);
  const [dx, dy] = thienBanInnerAnchor((activeSheet.menhBranch + 6) % 12, centerX, centerY, centerW, centerH);

  const tuanStart = Math.min(activeSheet.tuanBranches[0], activeSheet.tuanBranches[1]);
  const trietStart = Math.min(activeSheet.trietBranches[0], activeSheet.trietBranches[1]);
  const sameBridge = tuanStart === trietStart;

  const renderBridgePill = (branchPairStart: number, label: string, isTriet: boolean): string => {
    const isWide = label.length > 6;
    const { x: bx, y: by, h } = getSeamPosition(branchPairStart, gridX, gridY, cw, ch, isWide);
    const w = isWide ? 104 : 60;
    const fill = isTriet ? palette.vermilionAnchor : palette.inkDeep;
    const textFill = isTriet ? '#FFF8F2' : palette.bgElevated;
    const textY = Math.round(h / 2 + 4);
    return `
      <g transform="translate(${bx - w / 2}, ${by - h / 2})">
        <rect width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${palette.bgSurface}" stroke-width="1.5"/>
        <text x="${w / 2}" y="${textY}" text-anchor="middle" fill="${textFill}" font-family="${SANS_FONT}" font-size="11" font-weight="800" letter-spacing="0.4">${escapeXml(label)}</text>
      </g>`;
  };

  const bridgeMarkup = sameBridge
    ? renderBridgePill(tuanStart, 'TUẦN · TRIỆT', true)
    : `${renderBridgePill(tuanStart, 'TUẦN', false)}\n${renderBridgePill(trietStart, 'TRIỆT', true)}`;

  const hourDesc = describeBirthHour(profile);
  const birthDesc = describeTemporalBirth(temporal, hourDesc);
  const calendarModeVi = formatCalendarModeVi(temporal.lunarActive.calendarMode);
  const eastAsianAge = activeSheet.luuNienSummary?.nominalAge;
  const ageLabel = eastAsianAge ? `, ${eastAsianAge} tuổi` : '';

  const rows: { label: string; value: string; bold?: boolean; color?: string }[] = maskIdentity
    ? [
        { label: 'Họ tên', value: '*****', bold: true },
        { label: 'Dương lịch', value: '*****' },
        { label: 'Âm lịch', value: '*****' },
        { label: 'Giờ sinh', value: '*****' },
        { label: 'Nơi sinh', value: '*****' },
      ]
    : [
        { label: 'Họ tên', value: displayName, bold: true },
        { label: 'Dương lịch', value: `${birthDesc.solarDate} · ${temporal.pillars.baziYearPillar.labelVi}` },
        {
          label: 'Âm lịch',
          value: `${temporal.lunarActive.lunarDay}/${temporal.lunarActive.lunarMonth}${temporal.lunarActive.isLeapMonth ? 'N' : ''}/${temporal.lunarActive.lunarYear} (${calendarModeVi})`,
        },
        {
          label: birthDesc.solarClock ? 'Giờ MT thật' : 'Giờ sinh',
          value: birthDesc.solarClock ?? hourDesc.label,
        },
        { label: 'Nơi sinh', value: truncateVi(temporal.location.canonicalName, 36) },
      ];

  rows.push(
    {
      label: 'Năm xem',
      value: `${targetYear} (${activeSheet.luuNienSummary?.yearCanChiVi ?? ''}${ageLabel})`,
    },
    {
      label: 'Âm dương',
      value: `${activeSheet.yinYangLabelVi ?? (profile.gender === 'male' ? 'Dương Nam' : 'Âm Nữ')}${activeSheet.amDuongLyVi ? ` · ${activeSheet.amDuongLyVi}` : ''}`,
    },
    {
      label: 'Bản mệnh',
      value: `${activeSheet.napAmVi} · ${activeSheet.cucNameVi}`,
      bold: true,
    },
    ...(activeSheet.menhCucRelationVi
      ? [{ label: 'Mệnh – Cục', value: activeSheet.menhCucRelationVi }]
      : []),
    {
      label: 'Chủ tinh',
      value: `Mệnh: ${activeSheet.menhChu} · Thân: ${activeSheet.thanChu}`,
    },
    ...(activeSheet.laiNhanCung
      ? [{ label: 'Lai Nhân', value: activeSheet.laiNhanCung.primaryPalaceName }]
      : []),
    {
      label: 'Tứ Trụ',
      value: `${temporal.pillars.baziYearPillar.labelVi} · ${temporal.pillars.baziMonthPillar.labelVi} · ${temporal.pillars.dayPillar.labelVi} · ${temporal.pillars.hourPillar.labelVi}`,
      bold: true,
    },
    {
      label: 'Nhật chủ',
      value: `${bazi.dayMasterStemVi} (${bazi.dayMasterElement}) — ${bazi.strengthLabelVi} ${(bazi.dayMasterScoreBps / 100).toFixed(1)}%`,
      color: palette.astralGoldInk,
    },
  );

  const labelX = centerX + (isPortrait ? 32 : 40);
  const valueX = centerX + (isPortrait ? 132 : 148);
  const tableStartY = centerY + (isPortrait ? 124 : 90);
  const rowStep = isPortrait ? 31 : 22;
  const rowFontSize = isPortrait ? 13.8 : 12.2;
  const maxValChars = isPortrait ? 44 : 62;

  const tableRowsMarkup = rows
    .map((r, idx) => {
      const y = tableStartY + idx * rowStep;
      return `<text x="${labelX}" y="${y}" fill="${palette.inkMuted}" font-family="${SANS_FONT}" font-size="${rowFontSize - 0.8}" font-weight="600">${escapeXml(r.label)}:</text>
        <text x="${valueX}" y="${y}" fill="${r.color ?? palette.inkDeep}" font-family="${SANS_FONT}" font-size="${rowFontSize}" font-weight="${r.bold ? '700' : '600'}">${escapeXml(truncateVi(r.value, maxValChars))}</text>`;
    })
    .join('\n  ');

  const bottomInfoY = tableStartY + rows.length * rowStep + (isPortrait ? 20 : 12);
  const luuTuHoaText = joinWholeItems(
    activeSheet.luuNienSihua.map((sh) => `${sh.transform.replace('Hóa ', '')} (${sh.starName})`),
    ' · ',
    isPortrait ? 86 : 104,
  );
  const dieuHauText = truncateVi(bazi.dieuHauSummaryVi, isPortrait ? 66 : 88);

  const mastheadSealSize = isPortrait ? 38 : 34;
  const mastheadTitleSize = isPortrait ? 34 : 30;
  const legendH = isPortrait ? 60 : 48;
  const legendY = gridY + gridH + (isPortrait ? 14 : 10);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewW} ${viewH}" width="${viewW}" height="${viewH}">
  <defs>
    ${embeddedStyleBlock}
    <radialGradient id="posterPaper" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="${palette.bgSurface}"/>
      <stop offset="100%" stop-color="${palette.bgCanvas}"/>
    </radialGradient>
  </defs>

  <rect width="${viewW}" height="${viewH}" fill="url(#posterPaper)"/>
  <rect x="16" y="16" width="${viewW - 32}" height="${viewH - 32}" rx="6" fill="none" stroke="${palette.inkDeep}" stroke-width="1.8"/>
  <rect x="22" y="22" width="${viewW - 44}" height="${viewH - 44}" rx="4" fill="none" stroke="${palette.borderFine}" stroke-width="0.9"/>

  ${renderVermilionSeal(gridX, isPortrait ? 38 : 34, mastheadSealSize, palette)}
  <text x="${gridX + mastheadSealSize + 12}" y="${isPortrait ? 68 : 61}" fill="${palette.inkDeep}" font-family="${SERIF_FONT}" font-size="${mastheadTitleSize}" font-weight="700" letter-spacing="0.8">Vận Mệnh</text>
  <text x="${gridX + mastheadSealSize + 13}" y="${isPortrait ? 88 : 80}" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="11.5" font-weight="600" letter-spacing="0.8">
    ${escapeXml(`LÁ SỐ TỬ VI 12 CUNG · ${activeSheet.siloLabelVi.toUpperCase()} · TIẾT ${temporal.solarTerm.termNameVi.toUpperCase()}`)}
  </text>

  <rect x="${gridX + gridW - 216}" y="${isPortrait ? 40 : 35}" width="216" height="34" rx="4" fill="${palette.vermilionSoft}" stroke="${palette.vermilionAnchor}" stroke-width="1.3"/>
  <text x="${gridX + gridW - 108}" y="${isPortrait ? 62 : 57}" text-anchor="middle" fill="${palette.vermilionInk}" font-family="${SANS_FONT}" font-size="12" font-weight="700" letter-spacing="0.6">
    ẤN BẢN LƯU TRỮ · ${targetYear}
  </text>

  <rect x="${gridX}" y="${gridY}" width="${gridW}" height="${gridH}" fill="${palette.bgCanvas}" stroke="${palette.inkFrame}" stroke-width="2"/>

  ${ORDERED_GRID_BRANCHES.map((bIdx) => renderPalaceSvg(activeSheet.palacesByBranch[bIdx]!)).join('\n')}

  <!-- Center 2x2 Thiên Bàn -->
  <rect x="${centerX}" y="${centerY}" width="${centerW}" height="${centerH}" fill="${palette.bgSurface}" stroke="${palette.inkFrame}" stroke-width="1.6"/>

  <!-- Tam Phương Tứ Chính Sightlines strictly inside Thiên Bàn -->
  <line x1="${mx.toFixed(1)}" y1="${my.toFixed(1)}" x2="${qx.toFixed(1)}" y2="${qy.toFixed(1)}" stroke="${palette.vermilionAnchor}" stroke-width="1.5" stroke-opacity="0.42"/>
  <line x1="${mx.toFixed(1)}" y1="${my.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${palette.vermilionAnchor}" stroke-width="1.5" stroke-opacity="0.42"/>
  <line x1="${qx.toFixed(1)}" y1="${qy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${palette.vermilionAnchor}" stroke-width="1.2" stroke-opacity="0.28"/>
  <line x1="${mx.toFixed(1)}" y1="${my.toFixed(1)}" x2="${dx.toFixed(1)}" y2="${dy.toFixed(1)}" stroke="${palette.astralGold}" stroke-width="1.6" stroke-dasharray="6 5" stroke-opacity="0.62"/>

  <text x="${centerX + centerW / 2}" y="${centerY + (isPortrait ? 52 : 42)}" text-anchor="middle" fill="${palette.vermilionInk}" font-family="${SANS_FONT}" font-size="11.5" font-weight="700" letter-spacing="1.4">
    THIÊN BÀN · LỊCH PHÁP VIỆT NAM
  </text>
  <text x="${centerX + centerW / 2}" y="${centerY + (isPortrait ? 88 : 74)}" text-anchor="middle" fill="${palette.inkDeep}" font-family="${SERIF_FONT}" font-size="${isPortrait ? 30 : 25}" font-weight="700">
    Lá Số Tử Vi
  </text>
  <line x1="${labelX}" y1="${centerY + (isPortrait ? 102 : 84)}" x2="${centerX + centerW - (isPortrait ? 32 : 40)}" y2="${centerY + (isPortrait ? 102 : 84)}" stroke="${palette.borderFine}" stroke-width="1"/>

  ${tableRowsMarkup}

  <line x1="${labelX}" y1="${bottomInfoY - 12}" x2="${centerX + centerW - (isPortrait ? 32 : 40)}" y2="${bottomInfoY - 12}" stroke="${palette.borderFine}" stroke-width="0.9"/>
  <text x="${labelX}" y="${bottomInfoY + 6}" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="${isPortrait ? 12 : 11.2}" font-weight="600">
    ${escapeXml(`Điều Hậu: ${dieuHauText}`)}
  </text>
  <text x="${labelX}" y="${bottomInfoY + 26}" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="${isPortrait ? 10.5 : 11}" font-weight="600">
    ${escapeXml(`Lưu Tứ Hóa ${targetYear}: ${luuTuHoaText}`)}
  </text>
  <text x="${labelX}" y="${centerY + centerH - (isPortrait ? 40 : 20)}" fill="${palette.inkMuted}" font-family="${SANS_FONT}" font-size="${isPortrait ? 10.8 : 10.2}">
    Tia đỏ: Tam Hợp (Mệnh – Quan – Tài) · Vàng nét đứt: Xung Chiếu
  </text>

  ${renderVermilionSeal(centerX + centerW - (isPortrait ? 72 : 66), centerY + centerH - (isPortrait ? 72 : 66), isPortrait ? 52 : 46, palette)}

  ${bridgeMarkup}

  ${renderLegendFooter(gridX, legendY, gridW, legendH, palette)}
</svg>`;
}

function buildTopographicPosterSvg(
  profile: BirthProfileState,
  bundle: WebFullBundle,
  embeddedStyleBlock: string,
  maskIdentity: boolean,
  theme: PosterTheme,
): string {
  const palette = getPalette(theme);
  const { temporal, activeSheet, bazi } = bundle;
  const isPhiTinh = activeSheet.silo === 'bac-phai-phi-tinh';
  const displayName = maskIdentity
    ? 'Hồ Sơ Ẩn Danh'
    : profile.fullName.trim() || 'Lá Số Cá Nhân';
  const cx = 370;
  const cy = 576;
  const hourBranch = describeBirthHour(profile).showClock
    ? temporal.trueSolarTime.shichenBranch
    : profile.lockedShichenBranch;

  const ringPaths: string[] = [];
  const seed = temporal.pillars.lunarYearPillar.stemIndex * 1.6 + activeSheet.cucNumber * 1.1;
  for (let rIdx = 0; rIdx < 12; rIdx++) {
    const baseR = 48 + rIdx * 17.6;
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
    const stroke = isShichen ? palette.vermilionAnchor : palette.inkDeep;
    const sw = isShichen ? '2.6' : '1.4';
    const op = isShichen ? '0.94' : (0.24 + ((11 - rIdx) / 11) * 0.62).toFixed(2);
    ringPaths.push(
      `<path d="${pts.join(' ')} Z" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${op}"/>`,
    );
  }

  const anchorR = 48 + (hourBranch ?? 0) * 17.6;
  const menhRad = (activeSheet.menhBranch * 30 * Math.PI) / 180;
  const ax = cx + anchorR * Math.sin(menhRad);
  const ay = cy - anchorR * Math.cos(menhRad);

  const palaceCards = activeSheet.palacesByBranch.map((p, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const px = 740 + col * 410;
    const py = 198 + row * 140;
    const firstMajor = p.majorStars[0];
    const majorColor = firstMajor
      ? elementColor(firstMajor.elementVi, palette)
      : palette.inkMuted;
    const majors =
      p.majorStars.length > 0
        ? p.majorStars.map((s) => formatStarWithShortBrightness(s)).join(' · ')
        : !isPhiTinh && p.borrowedMajorStars.length > 0
          ? `VCD (mượn ${p.borrowedMajorStars.map((s) => s.name).join(', ')})`
          : 'Vô Chính Diệu';
  const minorNames = collectDisplayMinorStars(p, isPhiTinh)
      .filter((s) => !isTuanTrietVariant(s.name))
      .map((s) => s.name);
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
          : 10.2;
    let minorBaseY = minorLines.length === 1 ? 73 : 69;
    let minorLineStep = 15;
    const maxLineLen = minorLines.reduce((max, l) => Math.max(max, l.length), 0);
    if (
      minorLines.length === 3 &&
      (maxLineLen > minorMaxChars || estimateSvgTextWidth('x'.repeat(maxLineLen), minorFontNum) > 362)
    ) {
      minorLines = wrapWholeItems(
        minorNames,
        ' · ',
        Math.max(76, Math.ceil(totalMinorChars / 4) + 8),
        4,
      );
      minorFontNum = 8;
      minorBaseY = 67;
      minorLineStep = 12;
    }
    const minorMarkup = minorLines
      .map(
        (line, lineIdx) =>
          `<text x="14" y="${minorBaseY + lineIdx * minorLineStep}" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="${minorFontNum}" font-weight="500">${escapeXml(line)}</text>`,
      )
      .join('\n        ');

    const borderStroke = p.isMenh ? palette.vermilionAnchor : palette.borderStrong;
    const borderWidth = p.isMenh ? '2' : '1';
    const polarityElem = getPalacePolarityElementVi(p.branchIndex);
    return `
      <g transform="translate(${px}, ${py})">
        <rect width="392" height="130" rx="5" fill="${p.isMenh ? palette.vermilionSoft : palette.bgSurface}" stroke="${borderStroke}" stroke-width="${borderWidth}"/>
        <text x="14" y="23" fill="${p.isMenh ? palette.vermilionInk : palette.inkDeep}" font-family="${SANS_FONT}" font-size="13.5" font-weight="800">
          ${escapeXml(p.palaceName.toUpperCase())}${p.isThan ? ' · THÂN' : ''} (${escapeXml(p.stemVi)} ${escapeXml(p.branchVi)} · ${escapeXml(polarityElem)})
        </text>
        <text x="378" y="23" text-anchor="end" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="11" font-weight="700">
          ĐH ${p.daiHanStartAge}–${p.daiHanEndAge}
        </text>
        <line x1="14" y1="32" x2="378" y2="32" stroke="${palette.borderFine}" stroke-width="0.9"/>
        <text x="14" y="52" fill="${majorColor}" font-family="${SANS_FONT}" font-size="13.5" font-weight="800">
          ${escapeXml(truncateVi(majors, 44))}
        </text>
        ${minorMarkup}
        <text x="14" y="120" fill="${palette.inkMuted}" font-family="${SANS_FONT}" font-size="10.8" font-weight="600">
          ${escapeXml(p.thaiTueLabel)} · ${escapeXml(p.trangSinhLabel)}${p.tuanTrung ? ' · [TUẦN]' : ''}${p.trietLo ? ' · [TRIỆT]' : ''}
        </text>
      </g>`;
  });

  const migrationLine =
    !maskIdentity && temporal.migration && temporal.migration.isSignificantMigration
      ? (() => {
          const mRad = (temporal.migration.forwardAzimuthDeg * Math.PI) / 180;
          const mx = cx + 252 * Math.sin(mRad);
          const my = cy - 252 * Math.cos(mRad);
          return `<line x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="${palette.astralGold}" stroke-width="3" stroke-dasharray="6 4"/>`;
        })()
      : '';

  const hourDesc = describeBirthHour(profile);
  const birthDesc = describeTemporalBirth(temporal, hourDesc);
  const birthMetaMarkup = maskIdentity
    ? `<text x="64" y="252" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="12.5" font-weight="600">
    Ngày giờ &amp; nơi sinh gốc: Đã ẩn theo chế độ riêng tư (${escapeXml(temporal.timezone.utcOffsetLabel)})
  </text>
  <text x="64" y="274" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="12.5" font-weight="600">
    Can Chi: Năm ${escapeXml(temporal.pillars.baziYearPillar.labelVi)} · Giờ ${escapeXml(temporal.pillars.hourPillar.labelVi)} · ${escapeXml(activeSheet.cucNameVi)}
  </text>`
    : `<text x="64" y="252" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="12.5" font-weight="600">
    ${escapeXml(`DL: ${birthDesc.solarDate} · ${birthDesc.solarClock ? `Giờ MT thật: ${birthDesc.solarClock}` : hourDesc.label}`)}
  </text>
  <text x="64" y="274" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="12.5" font-weight="600">
    Nơi sinh: ${escapeXml(temporal.location.canonicalName)} (${temporal.location.lat.toFixed(3)}°N, ${temporal.location.lon.toFixed(3)}°E) · ${escapeXml(activeSheet.cucNameVi)}
  </text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1200" width="1600" height="1200">
  <defs>
    ${embeddedStyleBlock}
    <radialGradient id="posterPaper" cx="50%" cy="45%" r="65%">
      <stop offset="0%" stop-color="${palette.bgSurface}"/>
      <stop offset="100%" stop-color="${palette.bgCanvas}"/>
    </radialGradient>
  </defs>

  <rect width="1600" height="1200" fill="url(#posterPaper)"/>
  <rect x="20" y="20" width="1560" height="1160" rx="6" fill="none" stroke="${palette.inkDeep}" stroke-width="1.8"/>
  <rect x="28" y="28" width="1544" height="1144" rx="4" fill="none" stroke="${palette.borderFine}" stroke-width="0.9"/>

  ${renderVermilionSeal(64, 48, 38, palette)}
  <text x="114" y="79" fill="${palette.inkDeep}" font-family="${SERIF_FONT}" font-size="38" font-weight="700" letter-spacing="1">Vận Mệnh</text>
  <text x="116" y="102" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="12.5" font-weight="600" letter-spacing="1">
    BẢN ĐỒ ĐỊA HÌNH 12 CUNG &amp; TỨ TRỤ · HIỆU CHUẨN GIỜ SINH VIỆT NAM
  </text>

  <rect x="1308" y="54" width="232" height="36" rx="4" fill="${palette.vermilionSoft}" stroke="${palette.vermilionAnchor}" stroke-width="1.3"/>
  <text x="1424" y="77" text-anchor="middle" fill="${palette.vermilionInk}" font-family="${SANS_FONT}" font-size="12" font-weight="700">
    ẤN BẢN LƯU TRỮ · ${profile.targetYear}
  </text>
  <line x1="64" y1="138" x2="1540" y2="138" stroke="${palette.inkDeep}" stroke-width="1.4"/>

  <text x="64" y="182" fill="${palette.vermilionInk}" font-family="${SANS_FONT}" font-size="12" font-weight="700" letter-spacing="1.2">
    HỒ SƠ NGÀY SINH
  </text>
  <text x="64" y="216" fill="${palette.inkDeep}" font-family="${SERIF_FONT}" font-size="24" font-weight="700">
    ${escapeXml(displayName)} (${profile.gender === 'male' ? 'Nam mạng' : 'Nữ mạng'})
  </text>
  ${birthMetaMarkup}

  <circle cx="${cx}" cy="${cy}" r="256" fill="${palette.bgSurface}" stroke="${palette.borderStrong}" stroke-width="1.4"/>
  <line x1="${cx}" y1="${cy - 250}" x2="${cx}" y2="${cy + 250}" stroke="${palette.inkDeep}" stroke-opacity="0.14" stroke-dasharray="4 6"/>
  <line x1="${cx - 250}" y1="${cy}" x2="${cx + 250}" y2="${cy}" stroke="${palette.inkDeep}" stroke-opacity="0.14" stroke-dasharray="4 6"/>
  ${ringPaths.join('\n  ')}
  ${migrationLine}
  <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="20" fill="${palette.vermilionAnchor}" fill-opacity="0.22"/>
  <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="11" fill="${palette.vermilionAnchor}"/>
  <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="4.5" fill="${palette.astralGold}"/>
  <circle cx="${cx}" cy="${cy}" r="5.5" fill="${palette.inkDeep}"/>

  <rect x="64" y="868" width="618" height="170" rx="5" fill="${palette.bgSurface}" stroke="${palette.borderStrong}" stroke-width="1.2"/>
  <text x="86" y="902" fill="${palette.astralGoldInk}" font-family="${SANS_FONT}" font-size="12" font-weight="700" letter-spacing="0.8">
    TỨ TRỤ BÁT TỰ · NHẬT CHỦ ${escapeXml(bazi.dayMasterStemVi.toUpperCase())} (${escapeXml(bazi.dayMasterElement.toUpperCase())} · ${escapeXml(bazi.strengthLabelVi.toUpperCase())} ${(bazi.dayMasterScoreBps / 100).toFixed(1)}%)
  </text>
  <text x="86" y="942" fill="${palette.inkDeep}" font-family="${SANS_FONT}" font-size="17" font-weight="800">
    Năm ${escapeXml(temporal.pillars.baziYearPillar.labelVi)} · Tháng ${escapeXml(temporal.pillars.baziMonthPillar.labelVi)} · Ngày ${escapeXml(temporal.pillars.dayPillar.labelVi)} · Giờ ${escapeXml(temporal.pillars.hourPillar.labelVi)}
  </text>
  <text x="86" y="978" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="12.5" font-weight="500">
    Điều Hậu: ${escapeXml(truncateVi(bazi.dieuHauSummaryVi, 64))}
  </text>
  <text x="86" y="1008" fill="${palette.inkSecondary}" font-family="${SANS_FONT}" font-size="12" font-weight="600">
    Bản mệnh: ${escapeXml(activeSheet.napAmVi)} · Mệnh Chủ: ${escapeXml(activeSheet.menhChu)} · Thân Chủ: ${escapeXml(activeSheet.thanChu)}
  </text>

  <text x="740" y="182" fill="${palette.inkDeep}" font-family="${SANS_FONT}" font-size="12.5" font-weight="800" letter-spacing="1">
    THẬP NHỊ CUNG (${escapeXml(activeSheet.siloLabelVi.toUpperCase())}) · LƯU NIÊN ${profile.targetYear}
  </text>
  ${palaceCards.join('\n')}

  ${renderLegendFooter(64, 1084, 1476, 56, palette)}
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
  const orientation: PosterOrientation =
    layout === 'topographic' ? 'landscape' : (options.orientation ?? 'portrait');
  const theme: PosterTheme = options.theme ?? 'hoang-giay';
  const maskIdentity = Boolean(options.maskIdentity);

  if (layout === 'topographic') {
    return buildTopographicPosterSvg(profile, bundle, embeddedStyleBlock, maskIdentity, theme);
  }
  return buildTraditionalSheetSvg(profile, bundle, embeddedStyleBlock, maskIdentity, orientation, theme, options.luuNienLayers);
}

const DOWNLOAD_URL_REVOKE_DELAY_MS = 1000;

function parseSvgDimensions(svgMarkup: string): { width: number; height: number } {
  const wMatch = /\bwidth="(\d+(?:\.\d+)?)"/.exec(svgMarkup);
  const hMatch = /\bheight="(\d+(?:\.\d+)?)"/.exec(svgMarkup);
  const w = wMatch ? Number(wMatch[1]) : 1600;
  const h = hMatch ? Number(hMatch[1]) : 1200;
  return {
    width: Number.isFinite(w) && w > 0 ? Math.round(w) : 1600,
    height: Number.isFinite(h) && h > 0 ? Math.round(h) : 1200,
  };
}

export function renderSvgMarkupToPngBlob(svgMarkup: string): Promise<Blob | null> {
  return new Promise((resolve) => {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const { width: baseW, height: baseH } = parseSvgDimensions(svgMarkup);
    const outW = baseW * 2;
    const outH = baseH * 2;
    const isDark = svgMarkup.includes(ARCHIVAL_DARK_COLORS.bgCanvas);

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
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            finish(null);
            return;
          }
          ctx.fillStyle = isDark ? ARCHIVAL_DARK_COLORS.bgCanvas : ARCHIVAL_COLORS.bgCanvas;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, outW, outH);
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
  luuNienLayers,
  onClose,
}: RetinaPosterModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const [layoutMode, setLayoutMode] = useState<PosterLayoutMode>('traditional');
  const [orientation, setOrientation] = useState<PosterOrientation>('portrait');
  const [posterTheme, setPosterTheme] = useState<PosterTheme>('hoang-giay');
  const [maskIdentity, setMaskIdentity] = useState<boolean>(defaultMaskIdentity);
  const [isRenderingPng, setIsRenderingPng] = useState(false);
  const [embeddedFontCss, setEmbeddedFontCss] = useState<string>('');

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  useEffect(() => {
    setMaskIdentity(defaultMaskIdentity);
  }, [defaultMaskIdentity]);

  useEffect(() => {
    if (!isOpen) return;
    void import('../lib/loadClassicalCjkFont')
      .then((mod) => mod.ensureClassicalCjkFont())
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

  const effectiveOrientation: PosterOrientation =
    layoutMode === 'topographic' ? 'landscape' : orientation;
  const exportDimsLabel = effectiveOrientation === 'portrait' ? '2400×3200 px' : '3200×2400 px';

  const svgMarkup = useMemo(
    () =>
      isOpen && !isInvariantOnly
        ? buildPosterSvgMarkup(profile, bundle, embeddedFontCss, {
            layout: layoutMode,
            orientation: effectiveOrientation,
            theme: posterTheme,
            maskIdentity,
            luuNienLayers,
          })
        : '',
    [isOpen, isInvariantOnly, profile, bundle, embeddedFontCss, layoutMode, effectiveOrientation, posterTheme, maskIdentity, luuNienLayers],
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

  const layoutSuffix = layoutMode === 'traditional' ? `thap-nhi-cung-${effectiveOrientation}` : 'dia-hinh';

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
    triggerBlobDownload(blob, `${safeSlug}-${layoutSuffix}-${posterTheme}.svg`);
  }

  async function handleDownloadRetinaPng() {
    setIsRenderingPng(true);
    try {
      const pngBlob = await renderSvgMarkupToPngBlob(svgMarkup);
      if (!isMountedRef.current) return;
      if (pngBlob) {
        triggerBlobDownload(pngBlob, `${safeSlug}-${layoutSuffix}-${posterTheme}-2x.png`);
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
      const file = new File([pngBlob], `${safeSlug}-${layoutSuffix}-${posterTheme}-2x.png`, {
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
            className="vm-modal-backdrop"
            initial={shouldReduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 100,
              background: 'var(--backdrop-scrim)',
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
          className="vm-modal-backdrop"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'var(--backdrop-scrim)',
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
            <div className="vm-card-header" style={{ marginBottom: '0.75rem', flexWrap: 'nowrap' }}>
              <div style={{ flex: '1 1 0', minWidth: 0 }}>
                <h3 id="poster-modal-title" className="vm-section-title">
                  Lưu Ảnh Lá Số Rõ Nét ({exportDimsLabel})
                </h3>
                <p className="vm-subtitle">
                  Xuất ảnh trực tiếp trên trình duyệt — sắc nét trên điện thoại &amp; in A4, không gửi dữ liệu ra ngoài.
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

            {/* Layout, Orientation, Theme & Privacy Controls */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.5rem',
                flexWrap: 'wrap',
                paddingBottom: '0.75rem',
                marginBottom: '0.75rem',
                borderBottom: '1px solid var(--border-fine)',
              }}
            >
              <div role="group" aria-label="Chọn mẫu lá số" style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  aria-pressed={layoutMode === 'traditional'}
                  className={`vm-btn vm-btn-sm ${layoutMode === 'traditional' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setLayoutMode('traditional')}
                >
                  <span>Lá Số 12 Cung</span>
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

              {layoutMode === 'traditional' && (
                <div role="group" aria-label="Chọn khổ ảnh" style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    data-testid="poster-orientation-portrait"
                    aria-pressed={orientation === 'portrait'}
                    className={`vm-btn vm-btn-sm ${orientation === 'portrait' ? 'vm-btn-ink' : ''}`}
                    style={{ minHeight: '44px' }}
                    onClick={() => setOrientation('portrait')}
                  >
                    <span>Khổ dọc 3:4</span>
                  </button>
                  <button
                    type="button"
                    data-testid="poster-orientation-landscape"
                    aria-pressed={orientation === 'landscape'}
                    className={`vm-btn vm-btn-sm ${orientation === 'landscape' ? 'vm-btn-ink' : ''}`}
                    style={{ minHeight: '44px' }}
                    onClick={() => setOrientation('landscape')}
                  >
                    <span>Khổ ngang 4:3</span>
                  </button>
                </div>
              )}

              <div role="group" aria-label="Chọn nền ảnh" style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  data-testid="poster-theme-hoang-giay"
                  aria-pressed={posterTheme === 'hoang-giay'}
                  className={`vm-btn vm-btn-sm ${posterTheme === 'hoang-giay' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setPosterTheme('hoang-giay')}
                >
                  <span>Hoàng Giấy</span>
                </button>
                <button
                  type="button"
                  data-testid="poster-theme-son-mai"
                  aria-pressed={posterTheme === 'son-mai'}
                  className={`vm-btn vm-btn-sm ${posterTheme === 'son-mai' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setPosterTheme('son-mai')}
                >
                  <span>Sơn Mài</span>
                </button>
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  minHeight: '44px',
                  padding: '0.3rem 0.65rem',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-recessed)',
                  fontSize: '0.84rem',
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
                <span>Ẩn họ tên &amp; ngày sinh gốc</span>
              </label>
            </div>

            <div
              className="vm-poster-preview"
              style={{
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                overflow: 'auto',
                maxHeight: '44vh',
                background: posterTheme === 'son-mai' ? ARCHIVAL_DARK_COLORS.bgCanvas : ARCHIVAL_COLORS.bgCanvas,
                marginBottom: '0.65rem',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'flex-start',
              }}
            >
              {svgPreviewUrl ? (
                <img
                  src={svgPreviewUrl}
                  alt="Xem trước ảnh lá số Vận Mệnh"
                  data-testid="poster-svg-preview-img"
                  style={{
                    display: 'block',
                    width: effectiveOrientation === 'portrait' ? 'auto' : '100%',
                    maxWidth: '100%',
                    maxHeight: '42vh',
                    height: 'auto',
                  }}
                />
              ) : null}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.65rem',
              }}
            >
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                Ảnh rõ nét · {exportDimsLabel} · Sẵn sàng xem điện thoại hoặc in A4
              </span>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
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
                    {isRenderingPng ? `Đang tạo ảnh ${exportDimsLabel}…` : 'Tải ảnh rõ nét (.PNG)'}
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
