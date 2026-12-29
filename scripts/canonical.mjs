/**
 * Write each page's canonical address, and sitemap.xml, from the pages here.
 *
 * GitHub Pages answers one page at several addresses: / and /index.html,
 * /about and /about.html, /license/ and /license/index.html. The canonical
 * link tells a search engine which one to keep.
 *
 *   node scripts/canonical.mjs            write
 *   node scripts/canonical.mjs --check    exit 1 if anything is out of date
 *
 * Run it after adding a page.
 */

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = `https://${readFileSync(join(root, 'CNAME'), 'utf8').trim()}`;

const pages = [...readdirSync(root).filter((f) => f.endsWith('.html')).sort(), 'license/index.html'];

/** A directory's index is cited by the directory; every other page by its file. */
const address = (page) => `${ORIGIN}/${page.replace(/(^|\/)index\.html$/, '$1')}`;

const outputs = new Map();

for (const page of pages) {
  const before = readFileSync(join(root, page), 'utf8');
  const link = `  <link rel="canonical" href="${address(page)}">\n`;
  const bare = before.replace(/[ \t]*<link rel="canonical"[^>]*>\r?\n/g, '');
  const at = bare.indexOf('  <link rel="icon"');
  if (at === -1) throw new Error(`${page}: no icon link to place the canonical link before`);
  outputs.set(page, bare.slice(0, at) + link + bare.slice(at));
}

const urls = pages.map(address).sort();
outputs.set(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`,
);

const stale = [...outputs].filter(([file, text]) => {
  const path = join(root, file);
  return !existsSync(path) || readFileSync(path, 'utf8') !== text;
});

if (process.argv.includes('--check')) {
  if (stale.length) {
    console.error(`out of date: ${stale.map(([file]) => file).join(', ')}\nrun: node scripts/canonical.mjs`);
    process.exit(1);
  }
  console.log('canonical links and sitemap.xml are up to date');
} else {
  for (const [file, text] of stale) writeFileSync(join(root, file), text);
  console.log(`${stale.length} file(s) written`);
}
