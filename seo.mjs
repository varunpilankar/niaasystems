// Structured data and llms-full.txt, generated from the pages so they cannot drift.
import { readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://niaasystems.com';
const ORG = `${SITE}/#organization`;
const pages = [...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
const fileFor = url => (url === `${SITE}/` ? 'index' : url.slice(SITE.length + 1)) + '.html';
const pick = (html, re) => (html.match(re) || [])[1] || '';
const decode = s => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '’').replace(/&amp;/g, '&');

export function agentReady(file, html) {
  if (file === '404.html') return html.replace('</head>', '<meta name="robots" content="noindex"></head>');
  const url = pages.find(u => fileFor(u) === file);
  if (!url) return html;
  const graph = [
    { '@type': 'Organization', '@id': ORG, name: 'NIAA Systems', url: `${SITE}/`,
      knowsAbout: ['Cloud infrastructure', 'Open source', 'Kubernetes', 'OpenStack', 'Ceph', 'Managed services'],
      contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: 'hello@niaasystems.com', url: `${SITE}/contact` },
      potentialAction: { '@type': 'CommunicateAction', name: 'Contact NIAA Systems', target: `${SITE}/contact` } },
    { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: decode(pick(html, /<title>(.*?)<\/title>/)),
      description: decode(pick(html, /<meta name="description" content="(.*?)"/)), inLanguage: 'en-GB',
      isPartOf: { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'NIAA Systems' }, publisher: { '@id': ORG } },
  ];
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return html
    .replace(/"@type": "Organization", "name": "NIAA Systems"/g, `"@type": "Organization", "@id": "${ORG}", "name": "NIAA Systems"`)
    .replace('</head>', () => `<script type="application/ld+json">${ld}</script></head>`);
}

const toText = html => decode(pick(html, /<main[^>]*>([\s\S]*)<\/main>/)
  .replace(/<svg\b[^>]*aria-label="([^"]*)"[^>]*>[\s\S]*?<\/svg>/g, ' $1 ') // wordmarks are SVG: keep the brand names
  .replace(/<(svg|script|style|form|button)\b[\s\S]*?<\/\1>/g, ' ')
  .replace(/<h([1-4])[^>]*>/g, (_, n) => `\n\n${'#'.repeat(+n + 1)} `)
  .replace(/<li[^>]*>/g, '\n- ')
  .replace(/<\/(p|h\d|div|section|ul|ol|summary|figure)>/g, '\n')
  .replace(/<[^>]+>/g, ' '))
  .replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

export function writeLlmsFull() {
  const body = pages.map(u => `---\n\nSource: ${u}\n\n${toText(readFileSync(`public/${fileFor(u)}`, 'utf8'))}`).join('\n\n');
  writeFileSync('dist/llms-full.txt', `# NIAA Systems: full site text\n\n${body}\n`);
}
