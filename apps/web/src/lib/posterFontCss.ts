/// <reference types="vite/client" />

import wenkai400Vi from '@fontsource/lxgw-wenkai-tc/files/lxgw-wenkai-tc-vietnamese-400-normal.woff2?inline';
import wenkai700Vi from '@fontsource/lxgw-wenkai-tc/files/lxgw-wenkai-tc-vietnamese-700-normal.woff2?inline';
import wenkai400Latin from '@fontsource/lxgw-wenkai-tc/files/lxgw-wenkai-tc-latin-400-normal.woff2?inline';
import wenkai700Latin from '@fontsource/lxgw-wenkai-tc/files/lxgw-wenkai-tc-latin-700-normal.woff2?inline';

import chironVi from '@fontsource-variable/chiron-sung-hk/files/chiron-sung-hk-vietnamese-wght-normal.woff2?inline';
import chironLatin from '@fontsource-variable/chiron-sung-hk/files/chiron-sung-hk-latin-wght-normal.woff2?inline';

import beVietnam400Vi from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-400-normal.woff2?inline';
import beVietnam400Latin from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-400-normal.woff2?inline';
import beVietnam600Vi from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-600-normal.woff2?inline';
import beVietnam600Latin from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-600-normal.woff2?inline';

const VIETNAMESE_UNICODE_RANGE =
  'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB';

const LATIN_UNICODE_RANGE =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

function face(
  family: string,
  weight: string,
  src: string,
  unicodeRange: string,
  format = 'woff2',
): string {
  return `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:block;src:url('${src}') format('${format}');unicode-range:${unicodeRange};}`;
}

export function getEmbeddedPosterFontCss(): string {
  return [
    face('LXGW WenKai TC', '400', wenkai400Vi, VIETNAMESE_UNICODE_RANGE),
    face('LXGW WenKai TC', '400', wenkai400Latin, LATIN_UNICODE_RANGE),
    face('LXGW WenKai TC', '600', wenkai700Vi, VIETNAMESE_UNICODE_RANGE),
    face('LXGW WenKai TC', '600', wenkai700Latin, LATIN_UNICODE_RANGE),
    face('LXGW WenKai TC', '700', wenkai700Vi, VIETNAMESE_UNICODE_RANGE),
    face('LXGW WenKai TC', '700', wenkai700Latin, LATIN_UNICODE_RANGE),

    face('Chiron Sung HK Variable', '200 900', chironVi, VIETNAMESE_UNICODE_RANGE, 'woff2-variations'),
    face('Chiron Sung HK Variable', '200 900', chironLatin, LATIN_UNICODE_RANGE, 'woff2-variations'),

    face('Be Vietnam Pro', '400', beVietnam400Vi, VIETNAMESE_UNICODE_RANGE),
    face('Be Vietnam Pro', '400', beVietnam400Latin, LATIN_UNICODE_RANGE),
    face('Be Vietnam Pro', '600', beVietnam600Vi, VIETNAMESE_UNICODE_RANGE),
    face('Be Vietnam Pro', '600', beVietnam600Latin, LATIN_UNICODE_RANGE),
  ].join('\n');
}
