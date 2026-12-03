// Splits the Google Fonts request into two stylesheets so the page renders exactly as before but lays out much faster.
//
// Why: the Noto CJK/Thai/Devanagari families are served by Google as hundreds of `unicode-range` slices
// (~900 KB of CSS). Chrome must match every slice during layout and relayout as each slice arrives, which cost
// ~2.7 s of main-thread Layout on a 4x-throttled phone. Every visible string on this page is static (no user text
// input), so these families are requested with `text=` containing every character the page can render. Google
// then returns one small file per weight holding the same glyphs from the same font, so the fallback chain and
// glyph shapes are unchanged. Latin families (Inter, Playfair Display, Cinzel, JetBrains Mono) keep the normal
// request.
//
// Usage: node tools/build-fonts.mjs          -> rewrites the subset <link> in index.html
//        node tools/build-fonts.mjs --check  -> exit 1 if the subset is missing characters (used by audit)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = path.join(root, 'index.html');
export const SUBSET_FAMILIES = 'family=Noto+Sans+KR:wght@700;900&family=Noto+Sans+Thai:wght@700;800;900&family=Noto+Sans+SC:wght@700;900&family=Noto+Sans+JP:wght@700;900&family=Noto+Sans+Devanagari:wght@700;900&family=Noto+Serif+SC:wght@700;900';
const MARK = 'data-font-subset';

// Every character that can be drawn by the page: markup, CSS `content`, and strings in inline scripts.
// The embedded intro font data and data: URIs are binary payloads, not text, so they are excluded.
export function pageCharacters(html) {
  const text = html
    .replace(/<style id="intro-fonts">[\s\S]*?<\/style>/, '')
    .replace(/<link\b[^>]*\bdata-font-subset\b[^>]*>/, '')
    .replace(/data:[a-z0-9.+/-]+;base64,[A-Za-z0-9+/=]+/gi, '');
  const chars = new Set();
  for (const ch of text) { const cp = ch.codePointAt(0); if (cp >= 0x20 && cp !== 0x7f) chars.add(ch); }
  // Decode HTML numeric entities and JS \u escapes so characters written indirectly are covered too.
  for (const m of text.matchAll(/&#x([0-9a-f]+);|&#(\d+);|\\u\{([0-9a-f]+)\}|\\u([0-9a-f]{4})/gi)) {
    const cp = parseInt(m[1] || m[3] || m[4], 16) || +m[2];
    if (cp >= 0x20 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff)) chars.add(String.fromCodePoint(cp));
  }
  return [...chars].sort((a, b) => a.codePointAt(0) - b.codePointAt(0)).join('');
}

export const subsetHref = chars => `https://fonts.googleapis.com/css2?${SUBSET_FAMILIES}&display=swap&text=${encodeURIComponent(chars)}`;

export function currentSubset(html) {
  const tag = html.match(/<link\b[^>]*\bdata-font-subset\b[^>]*>/)?.[0];
  const href = tag?.match(/href="([^"]+)"/)?.[1];
  if (!href) return null;
  return new URL(href.replaceAll('&amp;', '&')).searchParams.get('text');
}

export function missingCharacters(html) {
  const have = new Set(currentSubset(html) ?? '');
  return [...pageCharacters(html)].filter(ch => !have.has(ch));
}

function build() {
  const html = fs.readFileSync(file, 'utf8');
  const href = subsetHref(pageCharacters(html)).replaceAll('&', '&amp;');
  const tag = `<link ${MARK} href="${href}" rel="preload" as="style" onload="this.onload=null;this.rel='stylesheet'">`;
  let out;
  if (/<link\b[^>]*\bdata-font-subset\b[^>]*>/.test(html)) out = html.replace(/<link\b[^>]*\bdata-font-subset\b[^>]*>/, tag);
  else {
    // First run: remove the subset families from the main request and insert the subset link right after it.
    const main = /<link href="https:\/\/fonts\.googleapis\.com\/css2\?([^"]*)"([^>]*)>/;
    const m = html.match(main);
    if (!m) throw Error('Google Fonts <link> not found');
    const latin = m[1].split('&').filter(p => !/^family=Noto\+/.test(p)).join('&');
    out = html.replace(main, `<link href="https://fonts.googleapis.com/css2?${latin}"${m[2]}>\n    ${tag}`);
  }
  if (out !== html) fs.writeFileSync(file, out);
  console.log(`Font subset: ${[...pageCharacters(out)].length} characters, ${out === html ? 'unchanged' : 'index.html updated'}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) {
    const missing = missingCharacters(fs.readFileSync(file, 'utf8'));
    if (missing.length) { console.error('Font subset is stale; run npm run build:fonts. Missing: ' + missing.join(' ')); process.exit(1); }
    console.log('PASS: font subset covers every page character.');
  } else build();
}
