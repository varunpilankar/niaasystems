import { cpSync, rmSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });

const hash = (file) => createHash('sha256').update(readFileSync('dist/assets/' + file)).digest('hex').slice(0, 10);
const versions = { 'shared.css': hash('shared.css'), 'shared.js': hash('shared.js') };

for (const name of readdirSync('dist')) {
  if (!name.endsWith('.html')) continue;
  const html = readFileSync('dist/' + name, 'utf8')
    // Version shared assets so they can be cached for a long time.
    .replace(/assets\/(shared\.(?:css|js))(\?v=[^"']*)?/g, (_, f) => `assets/${f}?v=${versions[f]}`)
    // Link to clean URLs so Cloudflare does not redirect every .html click.
    .replace(/href="\/?([a-z0-9-]+)\.html(?=["#?])/g, (_, page) => `href="/${page === 'index' ? '' : page}`);
  writeFileSync('dist/' + name, html);
}
