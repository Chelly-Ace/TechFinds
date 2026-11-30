import { articles } from '../data/articles';
import { collections } from '../data/collections';
import { products } from '../data/products';

const configuredSiteUrl = (import.meta.env.VITE_SITE_URL || '').trim();
const searchResultPath = '/discover';

function getConfiguredSiteBaseUrl() {
  if (!configuredSiteUrl) return '';

  const url = new URL(configuredSiteUrl);
  if (url.protocol !== 'https:' || url.search || url.hash) {
    throw new Error('VITE_SITE_URL must be an HTTPS base URL without a query string or fragment.');
  }

  const expectedPath = import.meta.env.BASE_URL === '/'
    ? ''
    : import.meta.env.BASE_URL.replace(/\/$/, '');
  const actualPath = url.pathname.replace(/\/$/, '');
  if (actualPath !== expectedPath) {
    throw new Error('VITE_SITE_URL path must match VITE_BASE_PATH.');
  }

  return `${url.origin}${actualPath}`;
}

const siteBaseUrl = getConfiguredSiteBaseUrl();

export const unverifiedCollectionSlugs = new Set([
  'best-laptops-for-university-students',
  'best-cameras-for-beginners',
  'latest-iphone-features',
  'best-drones-for-beginners',
  'best-hard-drives-2026',
  'best-compact-keyboards',
  'best-budget-smartphones',
]);

export const unverifiedProductSlugs = new Set(
  products.filter((product) => product.verificationStatus === 'unverified').map((product) => product.slug),
);

function normalizePath(pathname) {
  const cleanPath = `/${pathname.split('?')[0].split('/').filter(Boolean).join('/')}`;
  return cleanPath === '/' ? '/' : `${cleanPath}/`;
}

function page(title, description, { indexable = true, canonicalPath, breadcrumbs = [] } = {}) {
  return {
    title,
    description,
    indexable,
    robots: indexable ? 'index,follow' : 'noindex,follow',
    canonicalUrl: siteBaseUrl && canonicalPath ? `${siteBaseUrl}${normalizePath(canonicalPath)}` : '',
    openGraphImage: siteBaseUrl ? `${siteBaseUrl}/og-image.svg` : '',
    breadcrumbs,
  };
}

function getBreadcrumbs(items) {
  return [{ name: 'Home', path: '/' }, ...items];
}

export function getSeoMetadata(pathname = '/', search = '') {
  const routePath = normalizePath(pathname);
  const params = new URLSearchParams(search);
  const createPage = (title, description, options = {}) => page(title, description, {
    ...options,
    canonicalPath: options.canonicalPath === undefined ? routePath : options.canonicalPath,
  });

  if (routePath === '/') {
    return createPage(
      'TechFinds | Technology and Gadget Recommendations',
      'Explore thoughtfully selected gadgets, practical recommendations, and buying guides for study, work, and everyday life.',
    );
  }

  if (routePath === '/collections/') {
    return createPage(
      'Technology and Gadget Collections | TechFinds',
      'Browse product collections for smart homes, workspaces, and everyday technology.',
      { breadcrumbs: getBreadcrumbs([{ name: 'Collections', path: '/collections/' }]) },
    );
  }

  const collectionMatch = routePath.match(/^\/collections\/([^/]+)\/$/);
  if (collectionMatch) {
    const collection = collections.find((item) => item.slug === collectionMatch[1]);
    if (!collection) return createPage('Page Not Found | TechFinds', 'The requested collection could not be found.', { indexable: false, canonicalPath: null });
    const verified = !unverifiedCollectionSlugs.has(collection.slug);
    return createPage(
      `${collection.title} | TechFinds`,
      verified ? collection.description : 'Recommendations for this collection are being verified.',
      {
        indexable: verified,
        breadcrumbs: getBreadcrumbs([
          { name: 'Collections', path: '/collections/' },
          { name: collection.title, path: routePath },
        ]),
      },
    );
  }

  if (routePath === '/products/') {
    return createPage(
      'Technology Products | TechFinds',
      'Browse product details, features, and specifications for selected technology and everyday gadgets.',
      { breadcrumbs: getBreadcrumbs([{ name: 'Products', path: '/products/' }]) },
    );
  }

  const productMatch = routePath.match(/^\/products\/([^/]+)\/$/);
  if (productMatch) {
    const product = products.find((item) => item.slug === productMatch[1]);
    if (!product) return createPage('Page Not Found | TechFinds', 'The requested product could not be found.', { indexable: false, canonicalPath: null });
    const verified = !unverifiedProductSlugs.has(product.slug);
    return createPage(
      `${product.brand === 'Example Brand' ? '' : `${product.brand} `}${product.name} | TechFinds`,
      verified ? product.description : 'Product details are being verified.',
      {
        indexable: verified,
        breadcrumbs: getBreadcrumbs([
          { name: 'Products', path: '/products/' },
          { name: product.name, path: routePath },
        ]),
      },
    );
  }

  if (routePath === `${searchResultPath}/`) {
    return createPage(
      params.has('q') ? 'Search Results | TechFinds' : 'Product Categories | TechFinds',
      'Search and filter the TechFinds product catalog.',
      { indexable: false, canonicalPath: null },
    );
  }

  const articleMatch = routePath.match(/^\/(articles|guides|reviews)\/([^/]+)\/$/);
  if (articleMatch) {
    const article = articles.find((item) => item.slug === articleMatch[2]);
    if (!article) return createPage('Page Not Found | TechFinds', 'The requested article could not be found.', { indexable: false, canonicalPath: null });
    const section = articleMatch[1] === 'reviews' ? 'Reviews' : articleMatch[1] === 'guides' ? 'Buying Guides' : 'Articles';
    return createPage(
      `${article.title} | TechFinds`,
      'This article is being reviewed and will be published after its content and sources are verified.',
      {
        indexable: false,
        breadcrumbs: getBreadcrumbs([
          { name: section, path: `/${articleMatch[1]}/` },
          { name: article.title, path: routePath },
        ]),
      },
    );
  }

  const contentList = {
    '/articles/': ['Articles | TechFinds', 'TechFinds articles are being reviewed before publication.'],
    '/guides/': ['Buying Guides | TechFinds', 'TechFinds buying guides are being reviewed before publication.'],
    '/reviews/': ['Product Reviews | TechFinds', 'TechFinds product reviews are being reviewed before publication.'],
  }[routePath];
  if (contentList) return createPage(contentList[0], contentList[1], { indexable: false });

  if (routePath === '/about/') {
    return createPage(
      'About TechFinds | Technology and Gadget Recommendations',
      'Learn what TechFinds covers and how to use its product information and buying guides.',
    );
  }

  if (routePath === '/affiliate-disclosure/') {
    return createPage(
      'Affiliate Disclosure | TechFinds',
      'Learn how qualifying purchases through affiliate links may support TechFinds.',
    );
  }

  if (routePath === '/privacy-policy/') {
    return createPage('Privacy Policy | TechFinds', 'Read how TechFinds handles optional analytics and privacy preferences.');
  }

  if (routePath === '/editorial-methodology/') {
    return createPage(
      'Editorial Methodology | TechFinds',
      'TechFinds is documenting its recommendation and review methodology.',
      { indexable: false },
    );
  }

  if (routePath === '/discover/') {
    return createPage('Page Not Found | TechFinds', 'The requested page could not be found.', { indexable: false, canonicalPath: null });
  }

  return createPage('Page Not Found | TechFinds', 'The requested page could not be found.', { indexable: false, canonicalPath: null });
}

export function getStructuredData(metadata, pathname = '/') {
  if (!siteBaseUrl) return null;

  const graph = [];
  if (normalizePath(pathname) === '/') {
    const siteUrl = `${siteBaseUrl}/`;
    graph.push(
      {
        '@type': 'Organization',
        '@id': `${siteUrl}#organization`,
        name: 'TechFinds',
        url: siteUrl,
      },
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}#website`,
        name: 'TechFinds',
        url: siteUrl,
        publisher: { '@id': `${siteUrl}#organization` },
      },
    );
  }

  if (metadata.breadcrumbs.length > 1) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: metadata.breadcrumbs.map((breadcrumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: breadcrumb.name,
        item: `${siteBaseUrl}${normalizePath(breadcrumb.path)}`,
      })),
    });
  }

  return graph.length ? { '@context': 'https://schema.org', '@graph': graph } : null;
}

export function getSiteBaseUrl() {
  return siteBaseUrl;
}

export function getBasePath() {
  return import.meta.env.BASE_URL;
}

export function serializeStructuredData(structuredData) {
  return JSON.stringify(structuredData).replace(/</g, '\\u003c');
}
