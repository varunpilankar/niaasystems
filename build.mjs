// public/ -> dist/: inline minified CSS (with fixed /assets/fonts/ paths), defer hashed JS, preload critical fonts.
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { transformSync } from 'esbuild';

rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });

const emit = (name, ext, code) => {
  const file = `${name}.${createHash('sha256').update(code).digest('hex').slice(0, 8)}.${ext}`;
  writeFileSync(`dist/assets/${file}`, code);
  return file;
};
const read = f => readFileSync(`public/assets/${f}`, 'utf8');
const rawCss = transformSync(['shared.css', 'scenes.css', 'premium.css'].map(read).join('\n'), { loader: 'css', minify: true })
  .code.replace(/url\((['"]?)\.?\/?fonts\//g, 'url($1/assets/fonts/');
const js = emit('site', 'js', transformSync(read('site.js'), { minify: true }).code);
for (const f of ['shared.css', 'scenes.css', 'premium.css', 'site.js']) rmSync(`dist/assets/${f}`);

const preloads = '<link rel="preload" href="/assets/fonts/syne-latin-600.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/cormorant-garamond-latin-300-italic.woff2" as="font" type="font/woff2" crossorigin>';

for (const f of readdirSync('dist').filter(f => f.endsWith('.html'))) {
  let html = readFileSync(`dist/${f}`, 'utf8')
    .replace(/<link rel="stylesheet" href="\/?assets\/shared\.css[^"]*">/, `${preloads}<style>${rawCss}</style>`)
    .replace(/<link rel="stylesheet" href="\/?assets\/(scenes|premium)\.css[^"]*">/g, '')
    .replace(/<script src="(\/?assets\/)site\.js[^"]*"><\/script>/, `<script src="$1${js}" defer></script>`)
    .replace(/<img (?![^>]*(?:loading=|assets\/icons\/))/g, '<img loading="lazy" decoding="async" ');
  writeFileSync(`dist/${f}`, html);
}
