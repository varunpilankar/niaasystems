// public/ -> dist/: one minified, content-hashed CSS and JS file; public/ stays readable.
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync, appendFileSync } from 'node:fs';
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
const css = emit('site', 'css', transformSync(['shared.css', 'scenes.css', 'premium.css'].map(read).join('\n'), { loader: 'css', minify: true }).code);
const js = emit('site', 'js', transformSync(read('site.js'), { minify: true }).code);
for (const f of ['shared.css', 'scenes.css', 'premium.css', 'site.js']) rmSync(`dist/assets/${f}`);

const preloads = '<link rel="preload" href="assets/fonts/syne-latin-600.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="assets/fonts/cormorant-garamond-latin-300-italic.woff2" as="font" type="font/woff2" crossorigin>';

for (const f of readdirSync('dist').filter(f => f.endsWith('.html'))) {
  let html = readFileSync(`dist/${f}`, 'utf8')
    .replace(/(<link rel="stylesheet" href="\/?assets\/)shared\.css[^"]*"/, `${preloads}$1${css}"`)
    .replace(/<link rel="stylesheet" href="\/?assets\/(scenes|premium)\.css[^"]*">/g, '')
    .replace(/(src="\/?assets\/)site\.js[^"]*"/, `$1${js}"`)
    .replace(/<img (?![^>]*(?:loading=|assets\/icons\/))/g, '<img loading="lazy" decoding="async" ');
  writeFileSync(`dist/${f}`, html);
}

// Hashed files and static icons/images can be cached for a year.
appendFileSync('dist/_headers', `\n/assets/${css}\n  Cache-Control: public, max-age=31536000, immutable\n\n/assets/${js}\n  Cache-Control: public, max-age=31536000, immutable\n\n/assets/*.svg\n  Cache-Control: public, max-age=31536000\n\n/assets/*/*.svg\n  Cache-Control: public, max-age=31536000\n\n/assets/*/*/*.svg\n  Cache-Control: public, max-age=31536000\n\n/assets/*.png\n  Cache-Control: public, max-age=31536000\n`);
