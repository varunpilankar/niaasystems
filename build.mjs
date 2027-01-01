// public/ -> dist/: one minified, content-hashed CSS and JS file; public/ stays readable.
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync, appendFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { agentReady, writeLlmsFull } from './seo.mjs';
import { transformSync } from 'esbuild';

rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });

const emit = (name, ext, code) => {
  const file = `${name}.${createHash('sha256').update(code).digest('hex').slice(0, 8)}.${ext}`;
  writeFileSync(`dist/assets/${file}`, code);
  return file;
};
const read = f => readFileSync(`public/assets/${f}`, 'utf8');
const css = transformSync(read('styles.css'), { loader: 'css', minify: true }).code.trim()
  .replace(/url\((['"]?)(?!data:|\/|#)/g, 'url($1/assets/'); // inlined, so paths start at the site root
const js = emit('site', 'js', transformSync(read('site.js'), { minify: true }).code);
for (const f of ['styles.css', 'site.js']) rmSync(`dist/assets/${f}`);

for (const f of readdirSync('dist').filter(f => f.endsWith('.html'))) {
  let html = readFileSync(`dist/${f}`, 'utf8')
    .replace(/<link rel="stylesheet" href="\/?assets\/styles\.css[^"]*">/, () => `<link rel="preload" href="/assets/fonts/syne-latin-600.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/cormorant-garamond-latin-300-italic.woff2" as="font" type="font/woff2" crossorigin><style>${css}</style>`)
    .replace(/<script src="(\/?assets\/)site\.js[^"]*"/, `<script defer src="$1${js}"`)
    .replace(/<img (?![^>]*(?:loading=|assets\/icons\/))/g, '<img loading="lazy" decoding="async" ');
  const siteKey = (process.env.TURNSTILE_SITE_KEY || '').replace(/[^\w-]/g, '');
  if (siteKey) html = html.replace('</head>', `<meta name="turnstile-site-key" content="${siteKey}"></head>`);
  writeFileSync(`dist/${f}`, agentReady(f, html));
}

// Hashed files never change, so they can be cached for a year.
appendFileSync('dist/_headers', `\n/assets/${js}\n  Cache-Control: public, max-age=31536000, immutable\n\n/assets/*.svg\n  Cache-Control: public, max-age=31536000\n\n/assets/*/*.svg\n  Cache-Control: public, max-age=31536000\n\n/assets/*/*/*.svg\n  Cache-Control: public, max-age=31536000\n\n/assets/*.png\n  Cache-Control: public, max-age=31536000\n`);
writeLlmsFull();
