/// <reference types="vite/client" />

import beVietnam400Vi from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-400-normal.woff2?inline';
import beVietnam600Vi from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-600-normal.woff2?inline';
import beVietnam700Vi from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-vietnamese-700-normal.woff2?inline';
import beVietnam400Latin from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-400-normal.woff2?inline';
import beVietnam600Latin from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-600-normal.woff2?inline';
import beVietnam700Latin from '@fontsource/be-vietnam-pro/files/be-vietnam-pro-latin-700-normal.woff2?inline';

import newsreader400Vi from '@fontsource/newsreader/files/newsreader-vietnamese-400-normal.woff2?inline';
import newsreader600Vi from '@fontsource/newsreader/files/newsreader-vietnamese-600-normal.woff2?inline';
import newsreader700Vi from '@fontsource/newsreader/files/newsreader-vietnamese-700-normal.woff2?inline';
import newsreader400Latin from '@fontsource/newsreader/files/newsreader-latin-400-normal.woff2?inline';
import newsreader600Latin from '@fontsource/newsreader/files/newsreader-latin-600-normal.woff2?inline';
import newsreader700Latin from '@fontsource/newsreader/files/newsreader-latin-700-normal.woff2?inline';

import jetbrains400Vi from '@fontsource/jetbrains-mono/files/jetbrains-mono-vietnamese-400-normal.woff2?inline';
import jetbrains600Vi from '@fontsource/jetbrains-mono/files/jetbrains-mono-vietnamese-600-normal.woff2?inline';
import jetbrains400Latin from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2?inline';
import jetbrains600Latin from '@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2?inline';

const VIETNAMESE_UNICODE_RANGE =
  'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB';

const LATIN_UNICODE_RANGE =
  'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';

function face(
  family: string,
  weight: 400 | 600 | 700,
  src: string,
  unicodeRange: string,
): string {
  return `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:block;src:url('${src}') format('woff2');unicode-range:${unicodeRange};}`;
}

export function getEmbeddedPosterFontCss(): string {
  return [
    face('Be Vietnam Pro', 400, beVietnam400Vi, VIETNAMESE_UNICODE_RANGE),
    face('Be Vietnam Pro', 400, beVietnam400Latin, LATIN_UNICODE_RANGE),
    face('Be Vietnam Pro', 600, beVietnam600Vi, VIETNAMESE_UNICODE_RANGE),
    face('Be Vietnam Pro', 600, beVietnam600Latin, LATIN_UNICODE_RANGE),
    face('Be Vietnam Pro', 700, beVietnam700Vi, VIETNAMESE_UNICODE_RANGE),
    face('Be Vietnam Pro', 700, beVietnam700Latin, LATIN_UNICODE_RANGE),

    face('Newsreader', 400, newsreader400Vi, VIETNAMESE_UNICODE_RANGE),
    face('Newsreader', 400, newsreader400Latin, LATIN_UNICODE_RANGE),
    face('Newsreader', 600, newsreader600Vi, VIETNAMESE_UNICODE_RANGE),
    face('Newsreader', 600, newsreader600Latin, LATIN_UNICODE_RANGE),
    face('Newsreader', 700, newsreader700Vi, VIETNAMESE_UNICODE_RANGE),
    face('Newsreader', 700, newsreader700Latin, LATIN_UNICODE_RANGE),

    face('JetBrains Mono', 400, jetbrains400Vi, VIETNAMESE_UNICODE_RANGE),
    face('JetBrains Mono', 400, jetbrains400Latin, LATIN_UNICODE_RANGE),
    face('JetBrains Mono', 600, jetbrains600Vi, VIETNAMESE_UNICODE_RANGE),
    face('JetBrains Mono', 600, jetbrains600Latin, LATIN_UNICODE_RANGE),
  ].join('\n');
}
