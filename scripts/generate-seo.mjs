// Post-build SEO generation. Runs after `vite build` (see package.json).
//
// GitHub Pages serves SPAs via a 404.html fallback, which returns HTTP 404 for
// deep links — so crawlers never index subpages. This script writes a real
// index.html per route (dist/publications/index.html, dist/cv/index.html) so
// Pages serves HTTP 200, each with route-specific title/description, canonical
// URL, Open Graph/Twitter tags, and JSON-LD. Also emits sitemap.xml.
//
// Each of those files also carries the route's prerendered markup inside
// <div id="root"> (rendered here from src/entry-server.jsx), because most AI
// crawlers and link-preview bots do not run JavaScript and would otherwise see
// an empty page. The browser hydrates that markup (src/main.jsx).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { SITE, ROUTES, REDIRECTS } from '../src/seo.js';
import { publications } from '../src/data/publications.js';
import { projects } from '../src/data/projects.js';
import { teachingNotes } from '../src/data/teaching.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const template = readFileSync(join(dist, 'index.html'), 'utf8');

const BLOCK_RE = /<!-- SEO:BEGIN[\s\S]*?<!-- SEO:END -->/;
if (!BLOCK_RE.test(template)) {
  console.error('generate-seo: SEO:BEGIN/SEO:END markers not found in dist/index.html');
  process.exit(1);
}

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// GitHub Pages 301s /publications -> /publications/ (directory index), so the
// canonical form for subroutes carries a trailing slash.
const canonicalOf = (path) => SITE.origin + (path === '/' ? '/' : `${path}/`);

const absImage = SITE.origin + SITE.image;

// Stable entity ids, so every page (and fernandgobet.com) refers to the same
// Person nodes instead of repeating anonymous name strings.
const PERSON_ID = SITE.origin + '/#person';
const KNOWN_PEOPLE = {
  'Nick Oh': { '@id': PERSON_ID, url: SITE.origin + '/' },
  'Seungheon Oh': { '@id': PERSON_ID, url: SITE.origin + '/' },
  'Fernand Gobet': { '@id': 'https://fernandgobet.com/#person', url: 'https://fernandgobet.com/' },
};
const person = (name) => ({ '@type': 'Person', name, ...KNOWN_PEOPLE[name] });
const absolute = (href) => (href.startsWith('http') ? href : SITE.origin + href);

function externalUrl(pub) {
  const links = Object.values(pub.links);
  if (links.length === 0) return undefined; // JSON.stringify drops the url key
  return links.find((href) => href.startsWith('http')) ?? SITE.origin + links[0];
}

// Every other place a paper lives (proceedings page, code, models) besides its
// primary url; undefined when there are none, so the key is dropped.
function otherLinks(pub) {
  const primary = externalUrl(pub);
  const rest = Object.entries(pub.links)
    .filter(([label, href]) => href.startsWith('http') && !/^Video/.test(label) && href !== primary)
    .map(([, href]) => href);
  return rest.length ? rest : undefined;
}

function jsonLdFor(path) {
  if (path === '/') {
    return {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      '@id': SITE.origin + '/#profile',
      url: SITE.origin + '/',
      name: SITE.name,
      inLanguage: 'en',
      mainEntity: {
        '@type': 'Person',
        '@id': PERSON_ID,
        name: 'Nick (Seungheon) Oh',
        alternateName: ['Nick Oh', 'Seungheon Oh'],
        description:
          'Researcher at LSE and socius labs bridging cognitive science and machine intelligence.',
        knowsAbout: [
          'Cognitive science',
          'Metacognition',
          'Large language models',
          'Explainable AI',
          'Computational social science',
        ],
        jobTitle: 'Researcher',
        worksFor: { '@type': 'Organization', name: 'socius labs', url: 'https://socius.org' },
        affiliation: {
          '@type': 'Organization',
          name: 'Centre for Philosophy of Natural and Social Science',
          url: 'https://www.lse.ac.uk/cpnss',
          parentOrganization: {
            '@type': 'CollegeOrUniversity',
            name: 'London School of Economics and Political Science',
            url: 'https://www.lse.ac.uk/',
          },
        },
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: 'London School of Economics and Political Science',
        },
        url: SITE.origin + '/',
        image: absImage,
        sameAs: [
          'https://github.com/nick-sh-oh',
          'https://x.com/nickshoh',
          'https://www.linkedin.com/in/nick-sh-oh/',
          'https://scholar.google.com/citations?user=L0tpB4EAAAAJ',
          'https://orcid.org/0009-0003-2575-5493',
          'https://rawlog.substack.com/',
          'https://socius.org',
        ],
      },
    };
  }
  if (path === '/publications') {
    return {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Publications by Nick Oh',
      itemListElement: publications.map((pub, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'ScholarlyArticle',
          name: pub.title,
          author: pub.authors.map(person),
          datePublished: String(pub.year),
          description: pub.description,
          publication: { '@type': 'PublicationEvent', name: pub.venueFull },
          award: pub.award && (pub.awardNote ? `${pub.award}: ${pub.awardNote}` : pub.award),
          url: externalUrl(pub),
          sameAs: otherLinks(pub),
          encoding: pub.links.PDF && {
            '@type': 'MediaObject',
            contentUrl: absolute(pub.links.PDF),
            encodingFormat: 'application/pdf',
          },
        },
      })),
    };
  }
  if (path === '/teaching') {
    return {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Teaching materials by Nick Oh',
      itemListElement: teachingNotes.map((note, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'LearningResource',
          name: note.title,
          author: note.authors.map(person),
          datePublished: note.dateISO,
          url: externalUrl(note),
        },
      })),
    };
  }
  if (path === '/projects') {
    return {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Projects by Nick Oh',
      itemListElement: projects.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item:
          p.kind === 'exhibition'
            ? {
                '@type': 'VisualArtwork',
                name: p.title,
                creator: p.creators.map(person),
                dateCreated: String(p.year),
                award: p.awards?.map((a) => a.note ?? a.label),
                image: p.image ? SITE.origin + p.image : undefined,
                url: externalUrl(p),
              }
            : {
                '@type': 'SoftwareSourceCode',
                name: p.title,
                description: p.description,
                codeRepository: p.links.GitHub,
                url: externalUrl(p),
              },
      })),
    };
  }
  return null;
}

function blockFor(route) {
  const url = canonicalOf(route.path);
  const img = SITE.origin + (route.image ?? SITE.image);
  const imgAlt = route.imageAlt ?? 'Portrait of Nick (Seungheon) Oh';
  const lines = [
    '<!-- SEO:BEGIN (generated by scripts/generate-seo.mjs) -->',
    `<title>${esc(route.title)}</title>`,
    `<meta name="description" content="${esc(route.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(SITE.name)}" />`,
    `<meta property="og:title" content="${esc(route.title)}" />`,
    `<meta property="og:description" content="${esc(route.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${img}" />`,
    `<meta property="og:image:alt" content="${esc(imgAlt)}" />`,
    `<meta name="twitter:card" content="${route.image ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:site" content="${SITE.twitter}" />`,
    `<meta name="twitter:title" content="${esc(route.title)}" />`,
    `<meta name="twitter:description" content="${esc(route.description)}" />`,
    `<meta name="twitter:image" content="${img}" />`,
  ];
  const ld = jsonLdFor(route.path);
  if (ld) {
    // <-escape so the payload can never close the script tag early.
    lines.push(
      `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`
    );
  }
  lines.push('<!-- SEO:END -->');
  return lines.join('\n    ');
}

// Load the app through Vite (JSX + module resolution) and render each route to
// static markup. Production React, so the markup matches what the bundle hydrates.
process.env.NODE_ENV = 'production';
const ROOT_DIV = '<div id="root"></div>';
if (!template.includes(ROOT_DIV)) {
  console.error('generate-seo: empty <div id="root"></div> not found in dist/index.html');
  process.exit(1);
}
const vite = await createServer({
  root,
  logLevel: 'error',
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
let render;
try {
  ({ render } = await vite.ssrLoadModule('/src/entry-server.jsx'));
} catch (err) {
  await vite.close();
  throw err;
}

for (const route of ROUTES) {
  // Rendered at the URL Pages actually serves (trailing slash on subroutes).
  const markup = render(route.path === '/' ? '/' : `${route.path}/`);
  if (!markup.includes('<h1')) {
    console.error(`generate-seo: prerender of ${route.path} produced no <h1>`);
    process.exit(1);
  }
  const html = template
    .replace(BLOCK_RE, () => blockFor(route))
    .replace(ROOT_DIV, () => `<div id="root">${markup}</div>`);
  const outDir = route.path === '/' ? dist : join(dist, route.path.slice(1));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), html);
  console.log(`generate-seo: wrote ${route.path === '/' ? '' : route.path.slice(1) + '/'}index.html`);
}
await vite.close();

// Static redirect pages for retired URLs (not listed in the sitemap).
for (const { from, to } of REDIRECTS) {
  const target = canonicalOf(to);
  const html = [
    '<!doctype html>',
    '<html lang="en">',
    '  <head>',
    '    <meta charset="utf-8" />',
    `    <title>Redirecting to ${esc(target)}</title>`,
    `    <link rel="canonical" href="${target}" />`,
    `    <meta http-equiv="refresh" content="0; url=${target}" />`,
    `    <script>location.replace(${JSON.stringify(target)});</script>`,
    '  </head>',
    '  <body>',
    `    <p>This page has moved to <a href="${target}">${esc(target)}</a>.</p>`,
    '  </body>',
    '</html>',
    '',
  ].join('\n');
  const outDir = join(dist, from.slice(1));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), html);
  console.log(`generate-seo: wrote ${from.slice(1)}/index.html (redirect -> ${to})`);
}

const today = new Date().toISOString().slice(0, 10);

// <lastmod> = date of the last commit touching the route's source files, so it
// only moves when the content does (today if uncommitted changes or no git).
// Needs full history in CI (deploy.yml checks out with fetch-depth: 0).
function lastmodOf(route) {
  const files = route.sources ?? [];
  if (files.length === 0) return today;
  const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  try {
    if (git(['status', '--porcelain', '--', ...files])) return today;
    return git(['log', '-1', '--format=%cs', '--', ...files]) || today;
  } catch {
    return today;
  }
}
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...ROUTES.map((r) =>
    [`  <url>`, `    <loc>${canonicalOf(r.path)}</loc>`, `    <lastmod>${lastmodOf(r)}</lastmod>`, `  </url>`].join('\n')
  ),
  '</urlset>',
  '',
].join('\n');
writeFileSync(join(dist, 'sitemap.xml'), sitemap);
console.log('generate-seo: wrote sitemap.xml');
