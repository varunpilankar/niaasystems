import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync, appendFileSync, existsSync } from 'node:fs';
import { agentReady, writeLlmsFull } from './seo.mjs';

rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });

for (const f of readdirSync('dist').filter(f => f.endsWith('.html'))) {
  const html = agentReady(f, readFileSync(`dist/${f}`, 'utf8'));
  writeFileSync(`dist/${f}`, html);
}

writeLlmsFull();

if (existsSync('dist/_headers')) {
  appendFileSync('dist/_headers', `\n/assets/*.svg\n  Cache-Control: public, max-age=31536000\n\n/assets/*/*.svg\n  Cache-Control: public, max-age=31536000\n\n/assets/*/*/*.svg\n  Cache-Control: public, max-age=31536000\n\n/assets/*.png\n  Cache-Control: public, max-age=31536000\n\n/assets/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
}
