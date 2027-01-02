// Structured data and llms-full.txt, generated from the pages so they cannot drift.
import { readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://niaasystems.com';
const ORG = `${SITE}/#organization`;
const pages = [...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
const fileFor = url => (url === `${SITE}/` ? 'index' : url.slice(SITE.length + 1)) + '.html';
const pick = (html, re) => (html.match(re) || [])[1] || '';
const stripTags = s => decode(s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
const decode = s => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '’').replace(/&amp;/g, '&');

export function agentReady(file, html) {
  if (file === '404.html') return html.replace('</head>', '<meta name="robots" content="noindex"></head>');
  const url = pages.find(u => fileFor(u) === file);
  if (!url) return html;

  const graph = [
    {
      '@type': 'Organization',
      '@id': ORG,
      name: 'NIAA Systems',
      legalName: 'NIAA Systems LLP',
      url: `${SITE}/`,
      logo: `${SITE}/assets/logo.png`,
      sameAs: ['https://github.com/NIAA-Systems', 'https://www.linkedin.com/company/niaasystems'],
      address: { '@type': 'PostalAddress', addressLocality: 'Mumbai', addressRegion: 'Maharashtra', addressCountry: 'IN' },
      brand: [
        { '@type': 'Brand', name: 'OPENCORA', url: 'https://opencora.com', description: 'Open infrastructure engineering: OpenStack, Ceph, Kubernetes, and private-cloud platforms.' },
        { '@type': 'Brand', name: 'OMNICORA', url: 'https://omnicora.com', description: 'Managed cloud operations: 24/7 Kubernetes operations, DevOps transformation, reliability, security, and FinOps.' }
      ],
      knowsAbout: ['Cloud infrastructure', 'Open source', 'Kubernetes', 'OpenStack', 'Ceph', 'Managed services', 'SRE', 'FinOps'],
      contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: 'hello@niaasystems.com', url: `${SITE}/contact` },
      potentialAction: [
        { '@type': 'CommunicateAction', name: 'Contact NIAA Systems', target: `${SITE}/contact` },
        { '@type': 'JoinAction', name: 'Become a Partner', target: `${SITE}/partners` }
      ]
    },
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: decode(pick(html, /<title>(.*?)<\/title>/)),
      description: decode(pick(html, /<meta name="description" content="(.*?)"/)),
      inLanguage: 'en-GB',
      isPartOf: { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'NIAA Systems' },
      publisher: { '@id': ORG }
    }
  ];

  // Auto-generate FAQPage JSON-LD from <details><summary>...</summary>...</details> on faq.html
  if (file === 'faq.html') {
    const qa = [...html.matchAll(/<details[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)]
      .map(m => ({
        '@type': 'Question',
        name: stripTags(m[1]),
        acceptedAnswer: { '@type': 'Answer', text: stripTags(m[2]) }
      }))
      .filter(q => q.name && q.acceptedAnswer.text);
    if (qa.length) {
      graph.push({ '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: qa });
    }
  }

  const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
  return html
    .replace(/"@type": "Organization", "name": "NIAA Systems"/g, `"@type": "Organization", "@id": "${ORG}", "name": "NIAA Systems"`)
    .replace('</head>', () => `<script type="application/ld+json">${ld}</script></head>`);
}

const toText = html => decode(pick(html, /<main[^>]*>([\s\S]*)<\/main>/)
  .replace(/<svg\b[^>]*aria-label="([^"]*)"[^>]*>[\s\S]*?<\/svg>/g, ' $1 ')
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
