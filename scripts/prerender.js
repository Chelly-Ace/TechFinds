import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { articles } from '../src/data/articles.js';
import { collections } from '../src/data/collections.js';
import { products } from '../src/data/products.js';

const outputDirectory = path.resolve('dist');
const vite = await createServer({
  appType: 'custom',
  server: { middlewareMode: true },
});

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function upsertHeadTag(html, matcher, tag) {
  const current = html.match(matcher);
  if (tag) {
    return current ? html.replace(matcher, tag) : html.replace('</head>', `    ${tag}\n  </head>`);
  }
  return current ? html.replace(matcher, '') : html;
}

function addMetadataToHtml(html, metadata, verificationToken) {
  const tags = [
    [/<title>[^<]*<\/title>/i, `<title>${escapeHtml(metadata.title)}</title>`],
    [/<meta\s+name=["']description["'][^>]*>/i, `<meta name="description" content="${escapeHtml(metadata.description)}" />`],
    [/<meta\s+name=["']robots["'][^>]*>/i, `<meta name="robots" content="${metadata.robots}" />`],
    [/<meta\s+property=["']og:type["'][^>]*>/i, '<meta property="og:type" content="website" />'],
    [/<meta\s+property=["']og:site_name["'][^>]*>/i, '<meta property="og:site_name" content="TechFinds" />'],
    [/<meta\s+property=["']og:title["'][^>]*>/i, `<meta property="og:title" content="${escapeHtml(metadata.title)}" />`],
    [/<meta\s+property=["']og:description["'][^>]*>/i, `<meta property="og:description" content="${escapeHtml(metadata.description)}" />`],
    [/<meta\s+property=["']og:url["'][^>]*>/i, metadata.canonicalUrl ? `<meta property="og:url" content="${escapeHtml(metadata.canonicalUrl)}" />` : null],
    [/<meta\s+property=["']og:image["'][^>]*>/i, metadata.openGraphImage ? `<meta property="og:image" content="${escapeHtml(metadata.openGraphImage)}" />` : null],
    [/<meta\s+name=["']twitter:card["'][^>]*>/i, '<meta name="twitter:card" content="summary_large_image" />'],
    [/<meta\s+name=["']twitter:title["'][^>]*>/i, `<meta name="twitter:title" content="${escapeHtml(metadata.title)}" />`],
    [/<meta\s+name=["']twitter:description["'][^>]*>/i, `<meta name="twitter:description" content="${escapeHtml(metadata.description)}" />`],
    [/<meta\s+name=["']twitter:image["'][^>]*>/i, metadata.openGraphImage ? `<meta name="twitter:image" content="${escapeHtml(metadata.openGraphImage)}" />` : null],
    [/<link\s+rel=["']canonical["'][^>]*>/i, metadata.canonicalUrl ? `<link rel="canonical" href="${escapeHtml(metadata.canonicalUrl)}" />` : null],
    [/<meta\s+name=["']google-site-verification["'][^>]*>/i, verificationToken ? `<meta name="google-site-verification" content="${escapeHtml(verificationToken)}" />` : null],
  ];

  return tags.reduce((result, [expression, tag]) => upsertHeadTag(result, expression, tag), html);
}

function articlePath(article) {
  const section = article.type === 'review' ? 'reviews' : article.type === 'guide' ? 'guides' : 'articles';
  return `/${section}/${article.slug}/`;
}

const routes = [
  '/',
  '/collections/',
  '/products/',
  '/discover/',
  '/articles/',
  '/guides/',
  '/reviews/',
  '/about/',
  '/affiliate-disclosure/',
  '/privacy-policy/',
  '/editorial-methodology/',
  ...collections.map((collection) => `/collections/${collection.slug}/`),
  ...products.map((product) => `/products/${product.slug}/`),
  ...articles.map(articlePath),
];

try {
  const { default: App } = await vite.ssrLoadModule('/src/App.jsx');
  const { getSeoMetadata, getSiteBaseUrl } = await vite.ssrLoadModule('/src/seo/metadata.js');
  const template = await readFile(path.join(outputDirectory, 'index.html'), 'utf8');
  const siteBaseUrl = getSiteBaseUrl();
  const verificationToken = (process.env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();

  for (const route of routes) {
    const metadata = getSeoMetadata(route);
    const appMarkup = renderToString(createElement(App, { staticPath: route }));
    const html = addMetadataToHtml(
      template.replace('<div id="root"></div>', `<div id="root">${appMarkup}</div>`),
      metadata,
      verificationToken,
    );
    const relativeDirectory = route === '/' ? '' : route.slice(1, -1);
    const destinationDirectory = path.join(outputDirectory, relativeDirectory);
    await mkdir(destinationDirectory, { recursive: true });
    await writeFile(path.join(destinationDirectory, 'index.html'), html);
  }

  const notFound = getSeoMetadata('/__not-found/');
  const notFoundMarkup = renderToString(createElement(App, { staticPath: '/__not-found/' }));
  const notFoundHtml = addMetadataToHtml(
    template.replace('<div id="root"></div>', `<div id="root">${notFoundMarkup}</div>`),
    notFound,
    verificationToken,
  );
  await writeFile(path.join(outputDirectory, '404.html'), notFoundHtml);

  const sitemapEntries = routes
    .map((route) => ({ route, metadata: getSeoMetadata(route) }))
    .filter(({ metadata }) => metadata.indexable && metadata.canonicalUrl);
  if (siteBaseUrl) {
    const sitemap = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...sitemapEntries.map(({ metadata }) => `  <url><loc>${escapeHtml(metadata.canonicalUrl)}</loc></url>`),
      '</urlset>',
      '',
    ].join('\n');
    await writeFile(path.join(outputDirectory, 'sitemap.xml'), sitemap);
    await writeFile(
      path.join(outputDirectory, 'robots.txt'),
      `User-agent: *\nAllow: /\nSitemap: ${siteBaseUrl}/sitemap.xml\n`,
    );
  } else {
    await writeFile(path.join(outputDirectory, 'robots.txt'), 'User-agent: *\nAllow: /\n');
    console.warn('VITE_SITE_URL is unset; prerendered pages have no canonical URLs and no sitemap was generated.');
  }

  console.log(`Prerendered ${routes.length} routes and a GitHub Pages 404 page.`);
} finally {
  await vite.close();
}
