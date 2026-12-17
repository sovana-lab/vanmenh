import { useEffect } from 'react';
import type { AppRoute } from './router';

const SITE_ORIGIN = 'https://vanmenh-tuvi.vercel.app';

export interface RouteHeadMeta {
  readonly lang: 'vi' | 'en';
  readonly canonicalUrl: string;
  readonly title: string;
  readonly description: string;
  readonly ogTitle: string;
  readonly ogLocale: 'vi_VN' | 'en_US';
}

const ROUTE_HEAD_MAP: Record<AppRoute, RouteHeadMeta> = {
  landing: {
    lang: 'vi',
    canonicalUrl: `${SITE_ORIGIN}/`,
    title: 'VẬN MỆNH · Lá Số Tử Vi & Luận Giải Chuyên Gia Miễn Phí',
    description:
      'VẬN MỆNH — Lập lá số Tử Vi 12 cung & Bát Tự miễn phí 100%, luận giải 6 chương bám cổ thư minh bạch, hỗ trợ đọc theo ngày khi chưa rõ giờ sinh.',
    ogTitle: 'VẬN MỆNH · Lá Số Tử Vi, Bát Tự & Luận Giải 6 Chương Có Căn Cứ',
    ogLocale: 'vi_VN',
  },
  studio: {
    lang: 'vi',
    canonicalUrl: `${SITE_ORIGIN}/vi/east`,
    title: 'Lập Lá Số Tử Vi 12 Cung & Bát Tự | VẬN MỆNH',
    description:
      'Không gian luận giải Tử Vi Nam Phái, Toàn Thư, Bắc Phái Phi Tinh & Bát Tự 6 chương có căn cứ cổ thư, Hợp Bàn, Trạch Nhật và Lục Hào miễn phí.',
    ogTitle: 'Lập Lá Số Tử Vi 12 Cung & Bát Tự | VẬN MỆNH',
    ogLocale: 'vi_VN',
  },
  west: {
    lang: 'en',
    canonicalUrl: `${SITE_ORIGIN}/en/west`,
    title: 'SOVANA · WEST — Celestial Astrolabe, Western & Vedic Astrology',
    description:
      'Free deterministic Western & Vedic (Jyotish) astrology studio: natal chart, transits, synastry, Hellenistic dignities, profections & Vimshottari Dasha.',
    ogTitle: 'SOVANA · WEST — Celestial Astrolabe, Western & Vedic Astrology',
    ogLocale: 'en_US',
  },
  agents: {
    lang: 'vi',
    canonicalUrl: `${SITE_ORIGIN}/agents`,
    title: 'AI Agents & Remote MCP Server (2025-06-18) | VẬN MỆNH',
    description:
      'Hướng dẫn kết nối Remote MCP (/api/mcp) & Local Stdio MCP cho Claude, Cursor, VS Code và ChatGPT — 17 công cụ Tử Vi, Bát Tự, Chiêm tinh & Kỳ Môn.',
    ogTitle: 'AI Agents & Remote MCP Server | VẬN MỆNH',
    ogLocale: 'vi_VN',
  },
};

const WEST_VI_HEAD: RouteHeadMeta = {
  lang: 'vi',
  canonicalUrl: `${SITE_ORIGIN}/en/west`,
  title: 'SOVANA · TÂY PHƯƠNG — Bản Đồ Sao & Chiêm Tinh Cổ Điển',
  description:
    'Không gian Chiêm tinh Tây phương & Vedic Jyotish chuẩn lịch thiên văn: Bản đồ sao, Quá cảnh, Hợp bàn, Phẩm giá Hy Lạp cổ và Vimshottari Dasha.',
  ogTitle: 'SOVANA · TÂY PHƯƠNG — Bản Đồ Sao & Chiêm Tinh Cổ Điển',
  ogLocale: 'vi_VN',
};

export function getRouteHeadMeta(route: AppRoute, westLang?: 'en' | 'vi'): RouteHeadMeta {
  if (route === 'west' && westLang === 'vi') {
    return WEST_VI_HEAD;
  }
  return ROUTE_HEAD_MAP[route];
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyRouteHead(route: AppRoute, westLang?: 'en' | 'vi'): void {
  if (typeof document === 'undefined') return;
  const meta = getRouteHeadMeta(route, westLang);
  document.title = meta.title;
  document.documentElement.lang = meta.lang;
  upsertCanonicalLink(meta.canonicalUrl);
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('property', 'og:title', meta.ogTitle);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', meta.canonicalUrl);
  upsertMetaTag('property', 'og:locale', meta.ogLocale);
  upsertMetaTag('name', 'twitter:title', meta.ogTitle);
  upsertMetaTag('name', 'twitter:description', meta.description);
}

export function useRouteHead(route: AppRoute): void {
  useEffect(() => {
    applyRouteHead(route);
  }, [route]);
}
