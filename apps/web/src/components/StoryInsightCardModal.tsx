import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { useIsDesktop } from '../hooks/useIsDesktop';
import type { DailyPersonalBriefing } from '../lib/dailyBriefing';
import { useDialogA11y } from '../lib/useDialogA11y';
import { ARCHIVAL_COLORS, ARCHIVAL_DARK_COLORS, SACRED_COLORS } from '../styles/tokens';
import type { WebFullBundle } from '../types/viewModels';

export type StoryTheme = 'hoang-giay' | 'son-mai';

export interface StoryInsightCardModalProps {
  isOpen: boolean;
  bundle: WebFullBundle;
  briefing: DailyPersonalBriefing;
  profileName?: string;
  defaultMaskIdentity?: boolean;
  defaultTheme?: StoryTheme;
  onClose: () => void;
}

export interface StoryInsightSvgOptions {
  bundle: WebFullBundle;
  briefing: DailyPersonalBriefing;
  profileName?: string;
  maskIdentity?: boolean;
  theme?: StoryTheme;
}

const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;
const CINNABAR = '#B5352A';
const CINNABAR_SOFT = '#FAF0ED';
const PAPER_BG = '#FBF8F3';
const SHARE_URL = 'https://vanmenh-tuvi.vercel.app';
const FOOTER_TEXT = 'Lập lá số miễn phí tại vanmenh-tuvi.vercel.app';

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapTextLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  const words = normalized.split(' ');
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i]!;
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
      continue;
    }

    if (current) {
      if (lines.length + 1 >= maxLines) {
        const remaining = `${current} ${word}`;
        lines.push(`${remaining.slice(0, Math.max(1, maxCharsPerLine - 1)).trimEnd()}…`);
        return lines;
      }
      lines.push(current);
      current = word;
    } else {
      // Single very long token
      if (lines.length + 1 >= maxLines) {
        lines.push(`${word.slice(0, Math.max(1, maxCharsPerLine - 1))}…`);
        return lines;
      }
      lines.push(word.slice(0, maxCharsPerLine));
      current = word.slice(maxCharsPerLine);
    }
  }

  if (current) {
    if (lines.length >= maxLines) {
      lines[maxLines - 1] = `${lines[maxLines - 1]!.slice(0, Math.max(1, maxCharsPerLine - 1)).trimEnd()}…`;
    } else {
      lines.push(current);
    }
  }

  return lines.slice(0, maxLines);
}

function renderWrappedSvgText(
  lines: readonly string[],
  x: number,
  startY: number,
  lineHeight: number,
  attrs: string,
): string {
  return lines
    .map(
      (line, idx) =>
        `<text x="${x}" y="${startY + idx * lineHeight}" ${attrs}>${escapeXml(line)}</text>`,
    )
    .join('\n  ');
}

function resolveTargetYearAndLuuNien(bundle: WebFullBundle, briefing: DailyPersonalBriefing): {
  targetYear: number;
  luuNienLabelVi: string;
} {
  const summary = bundle.activeSheet.luuNienSummary;
  const fallbackYear = Number(briefing.solarDateVi.split('/')[2]) || new Date().getFullYear();
  const targetYear = summary?.targetYear ?? fallbackYear;

  if (summary) {
    const lnPalace = bundle.activeSheet.palacesByBranch.find(
      (p) => p.branchIndex === summary.luuNienPalaceBranch,
    );
    if (lnPalace) {
      return {
        targetYear,
        luuNienLabelVi: `Lưu Niên ${targetYear}: ${lnPalace.palaceName} (${lnPalace.branchVi})`,
      };
    }
  }

  return {
    targetYear,
    luuNienLabelVi: `Lưu Niên ${targetYear}: ${bundle.activeSheet.siloLabelVi}`,
  };
}

export function buildStoryCaptionVi({
  bundle,
  briefing,
  profileName,
  maskIdentity = false,
}: StoryInsightSvgOptions): string {
  const { targetYear } = resolveTargetYearAndLuuNien(bundle, briefing);
  const identityPrefix =
    !maskIdentity && profileName?.trim()
      ? `${profileName.trim()} · `
      : '';
  const bestHour = briefing.hoangDaoHoursVi[0]
    ? `${briefing.hoangDaoHoursVi[0].branchVi} (${briefing.hoangDaoHoursVi[0].rangeVi})`
    : 'Giờ Hoàng Đạo';
  const doLine = briefing.doListVi[0] ?? 'Giữ nhịp công việc đều đặn và chủ động.';
  const avoidLine = briefing.avoidListVi[0] ?? 'Tránh vội vàng quyết định khi chưa rõ dữ kiện.';

  return [
    `Vận Mệnh · Tóm tắt 10 giây (${briefing.solarDateVi} · Năm ${targetYear}): ${identityPrefix}${briefing.energyToneVi} · Lưu Nhật ${briefing.luuNhatPalaceName} (${briefing.luuNhatBranchVi})`,
    `Nên làm: ${doLine}`,
    `Cần tránh: ${avoidLine} · Giờ đẹp: ${bestHour}`,
    `Lập lá số miễn phí tại ${SHARE_URL}`,
  ].join('\n');
}

export function buildStoryInsightSvgMarkup({
  bundle,
  briefing,
  profileName,
  maskIdentity = false,
  theme = 'hoang-giay',
}: StoryInsightSvgOptions): string {
  const { activeSheet } = bundle;
  const { targetYear, luuNienLabelVi } = resolveTargetYearAndLuuNien(bundle, briefing);
  const isSonMai = theme === 'son-mai';
  const p = isSonMai ? ARCHIVAL_DARK_COLORS : ARCHIVAL_COLORS;

  const displayName = maskIdentity
    ? 'Hồ Sơ Ẩn Danh'
    : profileName?.trim() || 'Lá Số Cá Nhân';

  const bgTop = isSonMai ? p.bgCanvas : PAPER_BG;
  const bgBottom = isSonMai ? SACRED_COLORS.bgAbyss : p.bgCanvas;
  const accentLabel = isSonMai ? p.astralGoldInk : CINNABAR;
  const sealGradStart = isSonMai ? SACRED_COLORS.cinnabarSeal : CINNABAR;
  const sealGradEnd = isSonMai ? SACRED_COLORS.cinnabarDeep : '#8F261D';
  const footerColor = isSonMai ? p.astralGoldInk : CINNABAR;

  const mocCard = isSonMai
    ? { bg: p.elemMocBg, stroke: '#2F5E45', pill: '#1A663B' }
    : { bg: p.elemMocBg, stroke: '#9DCBB4', pill: p.elemMoc };
  const cautionCard = isSonMai
    ? { bg: p.vermilionSoft, stroke: '#783C32', pill: SACRED_COLORS.cinnabarDeep }
    : { bg: CINNABAR_SOFT, stroke: '#E0A39A', pill: CINNABAR };
  const thoCard = isSonMai
    ? { bg: p.elemThoBg, stroke: '#6B5334', pill: '#8C5A08' }
    : { bg: p.elemThoBg, stroke: '#D8C28F', pill: p.elemTho };

  const toneColors =
    briefing.energyToneVi === 'Thuận khí'
      ? { bg: p.elemMocBg, stroke: mocCard.stroke, text: p.elemMoc }
      : briefing.energyToneVi === 'Cần điềm tĩnh'
        ? { bg: cautionCard.bg, stroke: cautionCard.stroke, text: isSonMai ? p.vermilionInk : CINNABAR }
        : { bg: p.bgRecessed, stroke: p.borderStrong, text: p.inkSecondary };

  const headlineLines = wrapTextLines(briefing.headlineVi, 34, 3);
  const doLines = wrapTextLines(
    briefing.doListVi[0] ?? 'Giữ nhịp công việc ổn định, ưu tiên một mục tiêu rõ ràng.',
    38,
    3,
  );
  const avoidLines = wrapTextLines(
    briefing.avoidListVi[0] ?? 'Tránh phản ứng vội vàng hoặc ôm đồm nhiều đầu việc cùng lúc.',
    38,
    3,
  );

  const hoursSummary = briefing.hoangDaoHoursVi
    .map((h) => `${h.branchVi} (${h.rangeVi})`)
    .join('  ·  ');
  const hourLines = wrapTextLines(
    hoursSummary || 'Chọn khung giờ thanh tĩnh trong ngày để xử lý việc quan trọng.',
    40,
    2,
  );
  const energySubLine = `Thập Thần: ${briefing.tenGodVi} · Khí ngày ${briefing.dayCanChiVi} (${briefing.dayElementVi})`;

  const identityMetaLine = `${activeSheet.napAmVi} · ${activeSheet.cucNameVi}`;
  const luuNhatLine = `Lưu Nhật: ${briefing.luuNhatPalaceName} (${briefing.luuNhatBranchVi}) · ${briefing.luuNhatMajorStarsVi}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${STORY_WIDTH} ${STORY_HEIGHT}" width="${STORY_WIDTH}" height="${STORY_HEIGHT}" role="img" aria-label="Thẻ tóm tắt Vận Mệnh 9:16">
  <defs>
    <linearGradient id="storyPaperGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bgTop}"/>
      <stop offset="100%" stop-color="${bgBottom}"/>
    </linearGradient>
    <linearGradient id="storySealGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${sealGradStart}"/>
      <stop offset="100%" stop-color="${sealGradEnd}"/>
    </linearGradient>
  </defs>

  <!-- Archival / Sơn Mài Backdrop -->
  <rect x="0" y="0" width="${STORY_WIDTH}" height="${STORY_HEIGHT}" fill="url(#storyPaperGrad)"/>
  <rect x="44" y="44" width="${STORY_WIDTH - 88}" height="${STORY_HEIGHT - 88}" rx="28" fill="${p.bgSurface}" stroke="${p.borderStrong}" stroke-width="2.5"/>
  <rect x="60" y="60" width="${STORY_WIDTH - 120}" height="${STORY_HEIGHT - 120}" rx="20" fill="none" stroke="${p.borderFine}" stroke-width="1.5"/>

  <!-- Top Header Badge -->
  <rect x="96" y="106" width="560" height="58" rx="29" fill="url(#storySealGrad)"/>
  <text x="376" y="143" text-anchor="middle" fill="#FFF8F2" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="23" font-weight="700" letter-spacing="2.2">VẬN MỆNH · TÓM TẮT 10 GIÂY</text>

  <text x="984" y="143" text-anchor="end" fill="${p.inkMuted}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="24" font-weight="600">Năm ${escapeXml(String(targetYear))}</text>

  <!-- Date & Energy Strip -->
  <text x="96" y="218" fill="${p.inkSecondary}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="28" font-weight="600">Hôm nay · ${escapeXml(briefing.weekdayVi)}, ${escapeXml(briefing.solarDateVi)}</text>

  <rect x="96" y="246" width="440" height="54" rx="27" fill="${toneColors.bg}" stroke="${toneColors.stroke}" stroke-width="1.8"/>
  <text x="316" y="281" text-anchor="middle" fill="${toneColors.text}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="25" font-weight="700">${escapeXml(briefing.energyToneVi)} · ${escapeXml(briefing.dayCanChiVi)}</text>

  <!-- Identity Card -->
  <rect x="96" y="336" width="888" height="264" rx="24" fill="${p.bgRecessed}" stroke="${p.borderFine}" stroke-width="2"/>
  <text x="136" y="392" fill="${accentLabel}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="21" font-weight="700" letter-spacing="2">HỒ SƠ BẢN MỆNH</text>
  <text x="136" y="452" fill="${p.inkDeep}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="44" font-weight="700">${escapeXml(displayName.slice(0, 32))}</text>
  <text x="136" y="500" fill="${p.inkSecondary}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="26" font-weight="600">${escapeXml(identityMetaLine)}</text>
  <line x1="136" y1="524" x2="944" y2="524" stroke="${p.borderStrong}" stroke-width="1.2"/>
  <text x="136" y="560" fill="${p.inkDeep}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="23" font-weight="600">${escapeXml(luuNhatLine.slice(0, 62))}</text>
  <text x="136" y="588" fill="${p.inkMuted}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="21" font-weight="500">${escapeXml(luuNienLabelVi.slice(0, 62))}</text>

  <!-- Headline -->
  ${renderWrappedSvgText(
    headlineLines,
    96,
    668,
    52,
    `fill="${p.inkDeep}" font-family="'Chiron Sung HK Variable', Georgia, serif" font-size="38" font-weight="700"`,
  )}

  <!-- Insight 1: Nên làm -->
  <rect x="96" y="838" width="888" height="276" rx="24" fill="${mocCard.bg}" stroke="${mocCard.stroke}" stroke-width="2"/>
  <rect x="132" y="874" width="186" height="44" rx="22" fill="${mocCard.pill}"/>
  <text x="225" y="903" text-anchor="middle" fill="#FFFFFF" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="21" font-weight="700" letter-spacing="1.4">01 · NÊN LÀM</text>
  ${renderWrappedSvgText(
    doLines,
    132,
    966,
    46,
    `fill="${p.inkDeep}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="31" font-weight="500"`,
  )}

  <!-- Insight 2: Cần tránh -->
  <rect x="96" y="1148" width="888" height="276" rx="24" fill="${cautionCard.bg}" stroke="${cautionCard.stroke}" stroke-width="2"/>
  <rect x="132" y="1184" width="212" height="44" rx="22" fill="${cautionCard.pill}"/>
  <text x="238" y="1213" text-anchor="middle" fill="#FFFFFF" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="21" font-weight="700" letter-spacing="1.4">02 · CẦN TRÁNH</text>
  ${renderWrappedSvgText(
    avoidLines,
    132,
    1276,
    46,
    `fill="${p.inkDeep}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="31" font-weight="500"`,
  )}

  <!-- Insight 3: Giờ đẹp & Khí ngày -->
  <rect x="96" y="1458" width="888" height="236" rx="24" fill="${thoCard.bg}" stroke="${thoCard.stroke}" stroke-width="2"/>
  <rect x="132" y="1494" width="230" height="44" rx="22" fill="${thoCard.pill}"/>
  <text x="247" y="1523" text-anchor="middle" fill="#FFFFFF" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="21" font-weight="700" letter-spacing="1.4">03 · GIỜ HOÀNG ĐẠO</text>
  ${renderWrappedSvgText(
    hourLines,
    132,
    1586,
    44,
    `fill="${p.inkDeep}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="30" font-weight="700"`,
  )}
  <text x="132" y="1668" fill="${p.inkSecondary}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="24" font-weight="500">${escapeXml(energySubLine.length > 64 ? `${energySubLine.slice(0, 63)}…` : energySubLine)}</text>

  <!-- Clean Footer -->
  <line x1="96" y1="1748" x2="984" y2="1748" stroke="${p.borderStrong}" stroke-width="1.5"/>
  <text x="540" y="1798" text-anchor="middle" fill="${footerColor}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="27" font-weight="700">${escapeXml(FOOTER_TEXT)}</text>
  <text x="540" y="1836" text-anchor="middle" fill="${p.inkMuted}" font-family="'Be Vietnam Pro', 'Inter', system-ui, sans-serif" font-size="20" font-weight="500" letter-spacing="1.8">VẬN MỆNH · TỬ VI &amp; BÁT TỰ CÁ NHÂN</text>
</svg>`;
}

const DOWNLOAD_URL_REVOKE_DELAY_MS = 1000;

export function renderStorySvgToPngBlob(
  svgMarkup: string,
  theme: StoryTheme = 'hoang-giay',
): Promise<Blob | null> {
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
          canvas.width = STORY_WIDTH;
          canvas.height = STORY_HEIGHT;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            finish(null);
            return;
          }
          ctx.fillStyle = theme === 'son-mai' ? ARCHIVAL_DARK_COLORS.bgCanvas : PAPER_BG;
          ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
          ctx.drawImage(img, 0, 0, STORY_WIDTH, STORY_HEIGHT);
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

export function StoryInsightCardModal({
  isOpen,
  bundle,
  briefing,
  profileName,
  defaultMaskIdentity = false,
  defaultTheme = 'hoang-giay',
  onClose,
}: StoryInsightCardModalProps) {
  const isDesktop = useIsDesktop();
  const [maskIdentity, setMaskIdentity] = useState<boolean>(defaultMaskIdentity);
  const [storyTheme, setStoryTheme] = useState<StoryTheme>(defaultTheme);
  const [isRenderingPng, setIsRenderingPng] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [svgPreviewUrl, setSvgPreviewUrl] = useState<string>('');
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

  useEffect(() => {
    setMaskIdentity(defaultMaskIdentity);
  }, [defaultMaskIdentity]);

  useEffect(() => {
    setStoryTheme(defaultTheme);
  }, [defaultTheme]);

  useEffect(() => {
    if (isOpen) {
      void import('../lib/loadClassicalCjkFont')
        .then((m) => m.ensureClassicalCjkFont())
        .catch(() => {});
    } else {
      setCopiedCaption(false);
    }
  }, [isOpen]);

  const svgMarkup = useMemo(
    () =>
      isOpen
        ? buildStoryInsightSvgMarkup({
            bundle,
            briefing,
            profileName,
            maskIdentity,
            theme: storyTheme,
          })
        : '',
    [isOpen, bundle, briefing, profileName, maskIdentity, storyTheme],
  );

  const captionText = useMemo(
    () =>
      buildStoryCaptionVi({
        bundle,
        briefing,
        profileName,
        maskIdentity,
      }),
    [bundle, briefing, profileName, maskIdentity],
  );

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

  if (!isOpen) return null;

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const safeDateSlug = briefing.solarDateVi.replace(/\//g, '-');

  const scheduleRevokeObjectUrl = (url: string) => {
    const timerId = setTimeout(() => {
      pendingRevokeTimersRef.current.delete(timerId);
      URL.revokeObjectURL(url);
    }, DOWNLOAD_URL_REVOKE_DELAY_MS);
    pendingRevokeTimersRef.current.set(timerId, url);
  };

  const handleDownloadPng = async () => {
    setIsRenderingPng(true);
    try {
      const pngBlob = await renderStorySvgToPngBlob(svgMarkup, storyTheme);
      if (!isMountedRef.current) return;
      if (pngBlob) {
        const pngUrl = URL.createObjectURL(pngBlob);
        let scheduledRevoke = false;
        try {
          const a = document.createElement('a');
          a.href = pngUrl;
          a.download = `van-menh-story-${safeDateSlug}.png`;
          document.body.appendChild(a);
          try {
            a.click();
          } finally {
            a.remove();
          }
          scheduleRevokeObjectUrl(pngUrl);
          scheduledRevoke = true;
        } finally {
          if (!scheduledRevoke) {
            URL.revokeObjectURL(pngUrl);
          }
        }
      }
    } finally {
      if (isMountedRef.current) {
        setIsRenderingPng(false);
      }
    }
  };

  const handleCopyCaption = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      return;
    }
    try {
      await navigator.clipboard.writeText(captionText);
      if (isMountedRef.current) {
        setCopiedCaption(true);
      }
    } catch {
      // Ignore restricted clipboard environments
    }
  };

  const handleQuickShare = async () => {
    if (!canShare) return;
    setIsRenderingPng(true);
    try {
      const pngBlob = await renderStorySvgToPngBlob(svgMarkup, storyTheme);
      if (!isMountedRef.current) return;
      if (pngBlob && typeof navigator.canShare === 'function') {
        const file = new File([pngBlob], `van-menh-story-${safeDateSlug}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: 'Vận Mệnh · Tóm tắt 10 giây',
            text: captionText,
            files: [file],
          });
          return;
        }
      }
      await navigator.share({
        title: 'Vận Mệnh · Tóm tắt 10 giây',
        text: captionText,
        url: SHARE_URL,
      });
    } catch {
      // User cancelled share sheet
    } finally {
      if (isMountedRef.current) {
        setIsRenderingPng(false);
      }
    }
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-card-modal-title"
      data-testid="story-card-modal"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'var(--backdrop-scrim, rgba(18, 14, 11, 0.72))',
        backdropFilter: isDesktop ? 'blur(4px)' : 'none',
        WebkitBackdropFilter: isDesktop ? 'blur(4px)' : 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        overflowY: 'auto',
      }}
      onClick={onClose}
    >
      <div
        className="vm-modal-sheet"
        style={{
          maxWidth: '520px',
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          background: 'var(--bg-surface, #FCFBF8)',
          color: 'var(--ink-deep)',
          border: '1px solid var(--border-strong, #BFB5A2)',
          borderRadius: '14px',
          padding: '1rem',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '0.75rem',
            paddingBottom: '0.75rem',
            marginBottom: '0.75rem',
            borderBottom: '1px solid var(--border-fine, #DED7C8)',
          }}
        >
          <div>
            <h3
              id="story-card-modal-title"
              className="m-0 text-base font-bold text-[var(--ink-deep)]"
            >
              Thẻ Story 9:16 · Tóm Tắt 10 Giây
            </h3>
            <p className="m-0 mt-0.5 text-xs text-[var(--ink-muted)]">
              Chuẩn 1080×1920 cho TikTok, Threads, Instagram Story &amp; Zalo.
            </p>
          </div>
          <button
            type="button"
            data-testid="story-card-close-btn"
            aria-label="Đóng cửa sổ thẻ Story"
            onClick={onClose}
            style={{ minWidth: '44px', minHeight: '44px' }}
            className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-2.5 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)] cursor-pointer shrink-0"
          >
            <X size={16} aria-hidden="true" />
            <span>Đóng</span>
          </button>
        </div>

        {/* Theme & Privacy Controls */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="Chọn nền thẻ Story" className="flex flex-wrap gap-1.5">
            <button
              type="button"
              data-testid="story-theme-hoang-giay"
              aria-pressed={storyTheme === 'hoang-giay'}
              onClick={() => setStoryTheme('hoang-giay')}
              style={{ minHeight: '44px' }}
              className={`inline-flex items-center rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                storyTheme === 'hoang-giay'
                  ? 'border-[var(--ink-deep)] bg-[var(--ink-deep)] text-[var(--bg-canvas)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              Hoàng Giấy
            </button>
            <button
              type="button"
              data-testid="story-theme-son-mai"
              aria-pressed={storyTheme === 'son-mai'}
              onClick={() => setStoryTheme('son-mai')}
              style={{ minHeight: '44px' }}
              className={`inline-flex items-center rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                storyTheme === 'son-mai'
                  ? 'border-[var(--astral-gold)] bg-[var(--ink-deep)] text-[var(--bg-canvas)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              Sơn Mài
            </button>
          </div>

          <label className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 py-1.5 text-sm font-semibold text-[var(--ink-deep)] cursor-pointer">
            <input
              type="checkbox"
              data-testid="story-card-mask-checkbox"
              checked={maskIdentity}
              onChange={(e) => setMaskIdentity(e.target.checked)}
              style={{ width: '16px', height: '16px', accentColor: 'var(--vermilion-anchor, #B5352A)' }}
            />
            <span>Ẩn tên cá nhân</span>
          </label>
          <span className="mono text-[11px] text-[var(--ink-muted)]">1080×1920 px</span>
        </div>

        {/* Sandboxed 9:16 SVG Preview */}
        <div
          className="mx-auto mb-3.5 overflow-hidden rounded-xl border border-[var(--border-strong)]"
          style={{
            maxWidth: '280px',
            aspectRatio: '9 / 16',
            background: storyTheme === 'son-mai' ? ARCHIVAL_DARK_COLORS.bgCanvas : ARCHIVAL_COLORS.bgCanvas,
          }}
        >
          {svgPreviewUrl ? (
            <img
              src={svgPreviewUrl}
              alt="Xem trước thẻ Story 9:16 Vận Mệnh"
              data-testid="story-card-svg-preview"
              style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain' }}
            />
          ) : null}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-testid="story-card-download-png-btn"
            disabled={isRenderingPng}
            onClick={() => void handleDownloadPng()}
            style={{ minHeight: '44px' }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-3.5 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] cursor-pointer disabled:opacity-60"
          >
            <Download size={15} aria-hidden="true" />
            <span>
              {isRenderingPng
                ? 'Đang xuất ảnh PNG 1080×1920…'
                : 'Tải ảnh Story 9:16 (PNG 1080×1920)'}
            </span>
          </button>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="story-card-copy-caption-btn"
              onClick={() => void handleCopyCaption()}
              style={{ minHeight: '44px' }}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-3 text-sm font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              {copiedCaption ? (
                <Check size={14} aria-hidden="true" className="text-[var(--jade-ink)]" />
              ) : (
                <Copy size={14} aria-hidden="true" />
              )}
              <span>
                {copiedCaption ? 'Đã sao chép caption' : 'Sao chép caption Threads / Zalo'}
              </span>
            </button>

            {canShare && (
              <button
                type="button"
                data-testid="story-card-share-btn"
                disabled={isRenderingPng}
                onClick={() => void handleQuickShare()}
                style={{ minHeight: '44px' }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-3 text-sm font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)] cursor-pointer disabled:opacity-60"
              >
                <Share2 size={14} aria-hidden="true" />
                <span>Chia sẻ nhanh</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
