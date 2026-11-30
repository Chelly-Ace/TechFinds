import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Link, MemoryRouter, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { getAnalyticsConsent, initializeAnalytics, saveAnalyticsConsent } from './analytics/analytics';
import { analyticsConfig, hasConfiguredAnalytics } from './analytics/analyticsConfig';
import { trackAffiliateClick, trackCarouselNavigation, trackCollectionView, trackPageView, trackProductView, trackSearch } from './analytics/events';
import { products } from './data/products';
import { articles } from './data/articles';
import { categories } from './data/categories';
import { collections } from './data/collections';
import { getSeoMetadata, getStructuredData, serializeStructuredData, unverifiedCollectionSlugs, unverifiedProductSlugs } from './seo/metadata';
import './App.css';

const baseUrl = import.meta.env.BASE_URL;
const imageUrl = (name) => `${baseUrl}images/${name}`;
const routerBasename = baseUrl === '/' ? '/' : baseUrl.replace(/\/$/, '');
const AnalyticsPreferencesContext = createContext({ analyticsConsent: null, analyticsConfigured: false, openAnalyticsPreferences: () => {} });

function getArticlePath(article) {
  const section = article.type === 'review' ? 'reviews' : article.type === 'guide' ? 'guides' : 'articles';
  return `/${section}/${article.slug}`;
}

function getProductBrand(brand) {
  return brand === 'Example Brand' ? 'Brand details being verified' : brand;
}

function AffiliateButtons({ shopeeUrl, tiktokShopUrl, accessibilityLabels = {}, product, collection, buttonPosition }) {
  const retailers = [
    { key: 'shopee', name: 'Shopee', label: 'View on Shopee', url: shopeeUrl },
    { key: 'tiktokShop', name: 'TikTok Shop', label: 'View on TikTok Shop', url: tiktokShopUrl },
  ];

  return (
    <div className="affiliate-buttons">
      {retailers.map(({ key, name, label, url }) => {
        let href = '';
        try {
          const parsedUrl = new URL(url);
          const validProtocol = ['https:', 'http:'].includes(parsedUrl.protocol);
          const hostname = parsedUrl.hostname.toLowerCase();
          const domains = key === 'shopee'
            ? ['shopee.ph', 'shopee.sg', 'shopee.com.my', 'shopee.co.id', 'shopee.co.th', 'shopee.vn', 'shopee.tw', 'shopee.com.br', 'shopee.com.mx', 'shopee.cl', 'shopee.com.co', 'shopee.com']
            : ['tiktok.com', 'tiktokshop.com'];
          const expectedRetailer = domains.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
          if (validProtocol && expectedRetailer) href = url;
        } catch {
          href = '';
        }

        const accessibleName = href
          ? accessibilityLabels[key] || label
          : accessibilityLabels[key] ? `${accessibilityLabels[key]} - link coming soon` : `${name} link coming soon`;
        return href ? (
          <a
            className={`affiliate-button ${key}`}
            href={href}
            target="_blank"
            rel="sponsored nofollow noopener noreferrer"
            aria-label={accessibleName}
            onClick={() => trackAffiliateClick({ retailer: key, product, collection, buttonPosition })}
            key={key}
          >
            <ShoppingBag size={16} aria-hidden="true" />
            {label}
          </a>
        ) : (
          <button className={`affiliate-button ${key}`} type="button" disabled aria-label={accessibleName} key={key}>
            <ShoppingBag size={16} aria-hidden="true" />
            {name} link coming soon
          </button>
        );
      })}
    </div>
  );
}

function ProductAffiliateButtons({ product, collection, buttonPosition }) {
  const links = product.affiliateLinks || {};
  return (
    <AffiliateButtons
      shopeeUrl={links.shopee}
      tiktokShopUrl={links.tiktokShop}
      accessibilityLabels={{
        shopee: `View ${product.name} on Shopee`,
        tiktokShop: `View ${product.name} on TikTok Shop`,
      }}
      product={product}
      collection={collection}
      buttonPosition={buttonPosition}
    />
  );
}

function ProductImage({ name, image, className = '', loading = 'lazy' }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const src = imageUrl(failed ? 'product-placeholder.svg' : image);
  return (
    <img
      className={`${className} ${loaded ? 'is-loaded' : ''}`}
      src={src}
      alt={name}
      loading={loading}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
    />
  );
}

function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || !('IntersectionObserver' in window)) return undefined;
    setVisible(false);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.unobserve(node);
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -24px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return { ref, revealClass: visible ? 'is-visible' : '' };
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const search = (event, searchOrigin) => {
    event.preventDefault();
    const term = query.trim();
    trackSearch(term, searchOrigin);
    navigate(term ? `/discover?q=${encodeURIComponent(term)}` : '/discover');
  };
  const closeMenu = () => setMenuOpen(false);
  return (
    <header className="site-header">
      <div className="header-main shell">
        <Link className="brand" to="/" onClick={closeMenu}><span className="brand-mark"><ShoppingBag size={14} /></span><span>TechFinds</span></Link>
        <form className="header-search" onSubmit={(event) => search(event, 'desktop_header')}>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products or articles" aria-label="Search" />
          <button type="submit" aria-label="Submit search"><Search size={18} /></button>
        </form>
        <div className="header-actions">
          <button className="icon-button search-mobile" onClick={() => document.querySelector('.mobile-search')?.classList.toggle('open')} aria-label="Open search"><Search size={18} /></button>
          <button className="icon-button menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>{menuOpen ? <X /> : <Menu />}</button>
        </div>
      </div>
      <form className="mobile-search shell" onSubmit={(event) => search(event, 'mobile_header')}>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products or articles" aria-label="Search" />
        <button type="submit" aria-label="Submit search"><Search size={18} /></button>
      </form>
      <nav className={`nav-row shell ${menuOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <NavLink to="/" onClick={closeMenu}>Home</NavLink>
        <NavLink to="/collections" onClick={closeMenu}>Collections</NavLink>
        <NavLink to="/articles" onClick={closeMenu}>Articles</NavLink>
        <NavLink to="/reviews" onClick={closeMenu}>Reviews</NavLink>
        <NavLink to="/guides" onClick={closeMenu}>Buying Guides</NavLink>
        <NavLink to="/discover" onClick={closeMenu}>Categories</NavLink>
        <NavLink to="/about" onClick={closeMenu}>About</NavLink>
      </nav>
    </header>
  );
}

function Footer() {
  const [year] = useState(() => new Date().getFullYear());
  return (
    <footer className="footer">
      <div className="shell footer-grid">
        <div><Link className="brand" to="/"><span className="brand-mark"><ShoppingBag size={14} /></span><span>TechFinds</span></Link><p>Technology picks and buying information for everyday decisions.</p></div>
        <div><h3>Explore</h3><Link to="/collections">Collections</Link><Link to="/discover">Categories</Link><Link to="/reviews">Reviews</Link><Link to="/articles">Articles</Link><Link to="/guides">Buying Guides</Link></div>
        <div><h3>TechFinds</h3><Link to="/about">About</Link><Link to="/editorial-methodology">Editorial Methodology</Link><Link to="/affiliate-disclosure">Affiliate Disclosure</Link><Link to="/privacy-policy">Privacy Policy</Link></div>
      </div>
      <div className="shell footer-bottom"><span>© {year} TechFinds</span><span>Curated technology recommendations.</span></div>
    </footer>
  );
}

function ProductCard({ product }) {
  const { ref, revealClass } = useReveal();
  return (
    <article className={`product-card reveal ${revealClass}`} ref={ref}>
      <Link className="product-card-link" to={`/products/${product.slug}`}>
        <div className="product-image-wrap">
          {product.featured && <span className="featured-dot" aria-label="Featured" />}
          <ProductImage image={product.image} name={product.name} />
          <span className="card-arrow"><ArrowRight size={15} /></span>
        </div>
        <div className="product-card-meta">
          <p className="eyebrow"><span>{getProductBrand(product.brand)}</span> · <span>{product.category}</span></p>
          <div className="product-name-row"><h3>{product.name}</h3></div>
        </div>
      </Link>
      <ProductAffiliateButtons product={product} buttonPosition="product_card" />
    </article>
  );
}

function ArticleCard({ article, large = false }) {
  const { ref, revealClass } = useReveal();
  const articlePath = getArticlePath(article);
  return (
    <article className={`${large ? 'featured-card' : 'article-card'} reveal ${revealClass}`} ref={ref}>
      <Link className="article-image" aria-label={`Read ${article.title}`} to={articlePath}>
        <ProductImage image={article.image} name="" />
      </Link>
      {large ? (
        <div className="featured-card-body">
          <p className="eyebrow blue">{article.category}</p>
          <h2><Link to={articlePath}>{article.title}</Link></h2>
          <p>{article.excerpt}</p>
          <Link className="read-link" to={articlePath}>Read article <ArrowRight size={15} /></Link>
        </div>
      ) : (
        <div className="article-card-body">
          <p className="article-date"><span className="category-badge">{article.category}</span></p>
          <h3><Link to={articlePath}>{article.title}</Link></h3>
          <p>{article.excerpt}</p>
          <p className="verification-label">Content being verified</p>
        </div>
      )}
    </article>
  );
}

function CollectionCard({ collection, large = false, compact = false }) {
  const { ref, revealClass } = useReveal();
  const isUnverified = unverifiedCollectionSlugs.has(collection.slug);
  return (
    <Link ref={ref} className={`collection-card reveal ${revealClass} ${large ? 'large' : ''} ${compact ? 'compact' : ''}`} to={`/collections/${collection.slug}`}>
      <div className="collection-image"><ProductImage image={collection.image} name={collection.title} /></div>
      <div className="collection-card-body">
        <p className="eyebrow blue">{collection.category}</p>
        <h3>{collection.title}</h3>
        {!compact && <p>{isUnverified ? 'Recommendations for this collection are being verified.' : collection.description}</p>}
        {isUnverified && <span className="verification-label">Content being verified</span>}
        <span className="collection-arrow" aria-hidden="true"><ArrowRight size={14} /></span>
      </div>
    </Link>
  );
}

function Home() {
  const featuredReveal = useReveal();
  const picksReveal = useReveal();
  const recommendationsReveal = useReveal();
  const featured = collections.filter((item) => item.featured);
  const editorsPicks = collections.filter((item) => !item.featured).slice(0, 5);
  return (
    <>
      <main>
        <section className="hero shell">
          <h1 className="hero-title">Find the tech worth having.</h1>
          <p className="hero-copy hero-description">Thoughtfully selected gadgets, honest recommendations, and smarter choices for everyday life.</p>
          <div className="hero-actions hero-cta"><a className="button primary" href="#collections">Explore Our Picks</a></div>
        </section>
        <section className={`featured-collections shell reveal ${featuredReveal.revealClass}`} id="collections" ref={featuredReveal.ref}>
          <div className="featured-grid">
            <CollectionCard collection={featured[0]} large />
            <div className="featured-side">
              {featured.slice(1, 3).map((collection) => <CollectionCard collection={collection} key={collection.slug} />)}
            </div>
          </div>
        </section>
        <section className={`editors-picks shell reveal ${picksReveal.revealClass}`} ref={picksReveal.ref}>
          <div className="section-heading"><h2>Editor's Picks</h2><Link className="text-link" to="/collections">Explore all collections <ArrowRight size={15} /></Link></div>
          <div className="collection-row">{editorsPicks.map((collection) => <CollectionCard collection={collection} key={collection.slug} compact />)}</div>
        </section>
        <section className={`recommendation-section shell reveal ${recommendationsReveal.revealClass}`} ref={recommendationsReveal.ref}>
          <div className="section-heading"><div><p className="eyebrow blue">Browse by use</p><h2>More ways to explore</h2></div></div>
          <div className="recommendation-grid">{collections.slice(3, 7).map((collection) => <CollectionCard collection={collection} key={collection.slug} compact />)}</div>
        </section>
      </main>
    </>
  );
}

function DiscoverySection() {
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('Featured');
  const [searchParams] = useSearchParams();
  const term = searchParams.get('q')?.trim() || '';
  const visible = useMemo(() => {
    let result = [...products];
    if (term) {
      const q = term.toLowerCase();
      result = result.filter((p) => [p.name, p.brand, p.category, p.subcategory, p.description].join(' ').toLowerCase().includes(q));
    }
    if (category !== 'All') result = result.filter((p) => p.category === category || p.subcategory === category);
    if (sort === 'Price: Low to High') result.sort((a, b) => a.price - b.price);
    if (sort === 'Price: High to Low') result.sort((a, b) => b.price - a.price);
    if (sort === 'Name: A–Z') result.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'Featured') result.sort((a, b) => Number(b.featured) - Number(a.featured));
    return result;
  }, [category, sort, term]);
  return (
    <section className="discovery shell" id="discover">
      <div className="discovery-title"><p className="eyebrow blue">Curated picks</p><h2>Discover Our Product Picks</h2><p>Explore useful gadgets and carefully selected technology products.</p></div>
      {term && <p className="search-summary">Results for <strong>“{term}”</strong></p>}
      <div className="filter-row">
        <div className="category-filters" aria-label="Product categories">{categories.map((item) => <button className={category === item ? 'active' : ''} onClick={() => setCategory(item)} key={item}>{item}</button>)}</div>
        <label className="sort-select">Sort by: <select value={sort} onChange={(e) => setSort(e.target.value)}><option>Featured</option><option>Newest</option><option>Price: Low to High</option><option>Price: High to Low</option><option>Name: A–Z</option></select><ChevronDown size={14} /></label>
      </div>
      {visible.length ? <div className="product-grid">{visible.map((product) => <ProductCard product={product} key={product.slug} />)}</div> : <div className="empty-state"><Search size={30} /><h3>No matching products</h3><p>Try another search or category.</p><button className="button secondary" onClick={() => setCategory('All')}>Clear filters</button></div>}
      <p className="affiliate-note">TechFinds may earn a commission through qualifying purchases. <Link to="/affiliate-disclosure">Read the affiliate disclosure</Link>.</p>
    </section>
  );
}

function Discover() {
  return <main><DiscoverySection /></main>;
}

function CollectionsPage() {
  const [category, setCategory] = useState('All');
  const collectionCategories = ['All', ...new Set(collections.map((item) => item.category))];
  const visible = category === 'All' ? collections : collections.filter((item) => item.category === category);
  return (
    <main>
      <section className="page-hero shell"><p className="eyebrow blue">Curated collections</p><h1>Product Collections</h1><p>Browse recommendations organized around real needs and activities.</p></section>
      <section className="collections-page shell">
        <div className="category-filters" aria-label="Collection categories">{collectionCategories.map((item) => <button className={category === item ? 'active' : ''} onClick={() => setCategory(item)} key={item}>{item}</button>)}</div>
        <div className="recommendation-grid">{visible.map((collection) => <CollectionCard collection={collection} key={collection.slug} compact />)}</div>
      </section>
    </main>
  );
}

function CollectionDetail() {
  const { slug } = useParams();
  const { analyticsConsent } = useContext(AnalyticsPreferencesContext);
  const collection = collections.find((item) => item.slug === slug);
  const collectionProducts = useMemo(
    () => collection ? collection.productSlugs.map((productSlug) => products.find((product) => product.slug === productSlug)).filter(Boolean) : [],
    [collection],
  );
  const [carouselState, setCarouselState] = useState({ slug, index: 0 });
  const activeIndex = carouselState.slug === slug ? carouselState.index : 0;
  const setActiveIndex = useCallback((indexOrUpdater) => setCarouselState((current) => {
    const currentIndex = current.slug === slug ? current.index : 0;
    const nextIndex = typeof indexOrUpdater === 'function' ? indexOrUpdater(currentIndex) : indexOrUpdater;
    return { slug, index: nextIndex };
  }), [slug]);
  const product = collectionProducts[activeIndex] || collectionProducts[0];
  const [touchStart, setTouchStart] = useState(null);
  const lastViewedCollection = useRef('');
  const lastViewedProduct = useRef('');

  useEffect(() => {
    if (analyticsConsent !== 'granted' || !collection || unverifiedCollectionSlugs.has(collection.slug) || lastViewedCollection.current === collection.slug) return;
    lastViewedCollection.current = collection.slug;
    trackCollectionView(collection);
  }, [collection, analyticsConsent]);
  useEffect(() => {
    const viewKey = product && collection ? `${collection.slug}:${product.slug}` : '';
    if (analyticsConsent !== 'granted' || !collection || unverifiedCollectionSlugs.has(collection.slug) || !viewKey || lastViewedProduct.current === viewKey) return;
    lastViewedProduct.current = viewKey;
    trackProductView({ product, collection });
  }, [product, collection, analyticsConsent]);
  useEffect(() => {
    if (!collectionProducts.length) return;
    const adjacent = [
      collectionProducts[(activeIndex + 1) % collectionProducts.length],
      collectionProducts[(activeIndex - 1 + collectionProducts.length) % collectionProducts.length],
    ];
    adjacent.forEach((item) => {
      const image = new Image();
      image.src = imageUrl(item.image);
    });
  }, [activeIndex, collectionProducts]);

  if (!collection) return <NotFound />;
  if (unverifiedCollectionSlugs.has(collection.slug)) {
    return (
      <main className="collection-detail shell">
        <Link className="back-link" to="/collections"><ArrowLeft size={16} /> Back to collections</Link>
        <header className="collection-header"><p className="eyebrow blue">{collection.category}</p><h1>{collection.title}</h1></header>
        <section className="verification-notice" role="status">
          <h2>Recommendations are being verified</h2>
          <p>We are checking that the products and supporting information match this collection before publishing recommendations.</p>
        </section>
      </main>
    );
  }
  if (!product) return <NotFound />;
  const previous = (navigationMethod = 'previous_button') => {
    const index = (activeIndex - 1 + collectionProducts.length) % collectionProducts.length;
    setActiveIndex(index);
    trackCarouselNavigation({ product: collectionProducts[index], collection, navigationMethod });
  };
  const next = (navigationMethod = 'next_button') => {
    const index = (activeIndex + 1) % collectionProducts.length;
    setActiveIndex(index);
    trackCarouselNavigation({ product: collectionProducts[index], collection, navigationMethod });
  };
  const onTouchEnd = (event) => {
    if (touchStart === null) return;
    const distance = touchStart - event.changedTouches[0].clientX;
    if (Math.abs(distance) > 45) {
      if (distance > 0) next('swipe');
      else previous('swipe');
    }
    setTouchStart(null);
  };
  const onCarouselKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      next();
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      previous();
    }
  };
  const relatedCollections = collections
    .filter((item) => item.slug !== collection.slug && !unverifiedCollectionSlugs.has(item.slug))
    .map((item) => ({
      item,
      sharedProducts: item.productSlugs.filter((productSlug) => collection.productSlugs.includes(productSlug)).length,
    }))
    .filter(({ sharedProducts }) => sharedProducts > 0)
    .sort((a, b) => b.sharedProducts - a.sharedProducts)
    .slice(0, 4);

  return (
    <main className="collection-detail shell">
      <Link className="back-link" to="/collections"><ArrowLeft size={16} /> Back to collections</Link>
      <header className="collection-header"><p className="eyebrow blue">{collection.category}</p><h1>{collection.title}</h1><p>{collection.description}</p></header>
      <div className="collection-carousel">
        <div className="carousel-image-panel" tabIndex={0} aria-label="Product image carousel" onKeyDown={onCarouselKeyDown} onTouchStart={(event) => setTouchStart(event.touches[0].clientX)} onTouchEnd={onTouchEnd}>
          <button className="carousel-arrow previous" type="button" onClick={() => previous('previous_button')} aria-label="Previous product"><ArrowLeft size={18} /></button>
          <ProductImage image={product.image} name={product.name} key={product.slug} loading="eager" />
          <button className="carousel-arrow next" type="button" onClick={() => next('next_button')} aria-label="Next product"><ArrowRight size={18} /></button>
          <div className="carousel-indicators" aria-label="Product slides">{collectionProducts.map((item, index) => <button type="button" className={index === activeIndex ? 'active' : ''} onClick={() => { if (index !== activeIndex) { setActiveIndex(index); trackCarouselNavigation({ product: item, collection, navigationMethod: 'indicator' }); } }} aria-label={`Show ${item.name}`} aria-current={index === activeIndex ? 'true' : undefined} key={item.slug} />)}</div>
        </div>
        <aside className="carousel-details">
          <div className="carousel-details-content" key={product.slug}>
            <p className="eyebrow">{getProductBrand(product.brand)}</p>
            <h2>{product.name}</h2>
            <p className="carousel-description">{product.description}</p>
            <dl className="carousel-specs">{Object.entries(product.specifications).slice(0, 4).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            {product.specifications.Use && <p className="best-use"><strong>Best for:</strong> {product.specifications.Use}</p>}
            {product.pros?.length > 0 && <div className="key-advantages"><strong>Key advantages</strong><ul>{product.pros.slice(0, 3).map((advantage) => <li key={advantage}>{advantage}</li>)}</ul></div>}
            <ProductAffiliateButtons product={product} collection={collection} buttonPosition="product_carousel" />
            <p className="affiliate-note">TechFinds may earn a commission through qualifying purchases. <Link to="/affiliate-disclosure">Affiliate disclosure</Link>.</p>
          </div>
        </aside>
      </div>
      {relatedCollections.length > 0 && <section className="related-section"><div className="section-heading"><h2>Related collections</h2><Link className="text-link" to="/collections">Explore all <ArrowRight size={15} /></Link></div><div className="recommendation-grid">{relatedCollections.map(({ item }) => <CollectionCard collection={item} compact key={item.slug} />)}</div></section>}
    </main>
  );
}

function ProductsPage() {
  return <main><section className="page-hero shell"><p className="eyebrow blue">Product catalog</p><h1>Products</h1></section><DiscoverySection /></main>;
}

function ProductDetail() {
  const { slug } = useParams();
  const { analyticsConsent } = useContext(AnalyticsPreferencesContext);
  const product = products.find((item) => item.slug === slug);
  const lastViewedProduct = useRef('');
  useEffect(() => {
    if (analyticsConsent !== 'granted' || !product || unverifiedProductSlugs.has(product.slug) || lastViewedProduct.current === product.slug) return;
    lastViewedProduct.current = product.slug;
    trackProductView({ product });
  }, [product, analyticsConsent]);
  if (!product) return <NotFound />;
  if (unverifiedProductSlugs.has(product.slug)) {
    return (
      <main className="detail-page shell">
        <Link className="back-link" to="/products"><ArrowLeft size={16} /> Back to products</Link>
        <section className="verification-notice" role="status">
          <h1>{product.name}</h1>
          <h2>Product details are being verified</h2>
          <p>Brand and product information will be shown after the listing has been checked.</p>
        </section>
      </main>
    );
  }
  const related = products.filter((item) => item.slug !== product.slug && (item.category === product.category || item.category === 'Accessories')).slice(0, 3);
  return (
    <main className="detail-page shell">
      <Link className="back-link" to="/products"><ArrowLeft size={16} /> Back to products</Link>
      <div className="product-detail-layout">
        <div className="detail-image"><ProductImage image={product.image} name={product.name} loading="eager" /></div>
        <div className="detail-info"><p className="eyebrow">{getProductBrand(product.brand)} · {product.category}</p><h1>{product.name}</h1><p className="detail-description">{product.description}</p>
          {product.specifications.Use && <p className="best-use"><strong>Best for:</strong> {product.specifications.Use}</p>}
          {product.pros?.length > 0 && <div className="key-advantages"><strong>Key advantages</strong><ul>{product.pros.slice(0, 3).map((advantage) => <li key={advantage}>{advantage}</li>)}</ul></div>}
        </div>
      </div>
      <div className="detail-content">
        <section><h2>Key features</h2><ul className="feature-list">{product.features.map((feature) => <li key={feature}>{feature}</li>)}</ul></section>
        <section><h2>Specifications</h2><dl className="spec-table">{Object.entries(product.specifications).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl></section>
      </div>
      <div className="pros-grid"><section><h2>Potential strengths</h2><ul>{product.pros.map((item) => <li key={item}>{item}</li>)}</ul></section><section><h2>Considerations</h2><ul>{product.considerations.map((item) => <li key={item}>{item}</li>)}</ul></section></div>
      <ProductAffiliateButtons product={product} buttonPosition="product_detail" />
      <p className="affiliate-note">TechFinds may earn a commission through qualifying purchases. <Link to="/affiliate-disclosure">Read the affiliate disclosure</Link>.</p>
      <section className="related-section"><div className="section-heading"><h2>Related products</h2></div><div className="product-grid">{related.map((item) => <ProductCard product={item} key={item.slug} />)}</div></section>
    </main>
  );
}

function ContentListing({ type }) {
  const isReview = type === 'review';
  const isGuide = type === 'guide';
  const title = isReview ? 'Product Reviews' : isGuide ? 'Buying Guides' : 'Articles';
  const list = isReview ? articles.filter((a) => a.type === 'review') : isGuide ? articles.filter((a) => a.type === 'guide') : articles;
  return <main><section className="page-hero shell"><p className="eyebrow blue">{title}</p><h1>{title}</h1><p>{isReview ? 'Review content is being checked against product information and sources.' : isGuide ? 'Buying guides are being prepared with verified product details and useful selection advice.' : 'Articles are being reviewed before publication.'}</p></section><section className="listing-grid shell">{list.map((article) => <ArticleCard article={article} key={article.slug} />)}</section></main>;
}

function ArticleDetail() {
  const { slug } = useParams();
  const article = articles.find((item) => item.slug === slug);
  if (!article) return <NotFound />;
  const related = articles.filter((item) => item.slug !== article.slug && item.category === article.category).slice(0, 3);
  return (
    <main className="article-detail shell">
      <div className="article-header"><p className="eyebrow blue">{article.category}</p><h1>{article.title}</h1></div>
      <section className="verification-notice" role="status">
        <h2>Article content is being verified</h2>
        <p>This draft will be published after its recommendations, product details, and supporting sources have been reviewed. TechFinds does not claim hands-on testing.</p>
      </section>
      <section className="related-section"><div className="section-heading"><h2>Related articles</h2></div><div className="listing-grid compact">{related.map((item) => <ArticleCard article={item} key={item.slug} />)}</div></section>
    </main>
  );
}

function InfoPage({ type }) {
  const { analyticsConfigured, openAnalyticsPreferences } = useContext(AnalyticsPreferencesContext);
  const pages = {
    about: ['About TechFinds', 'Technology for everyday decisions', 'TechFinds brings together product information and buying guidance for technology used in study, work, and everyday life. Product pages summarize the information currently available for each item; they do not imply hands-on testing. Check retailer listings for current product options and availability.'],
    'editorial-methodology': ['Editorial Methodology', 'How recommendations are selected', 'TechFinds is documenting its recommendation criteria and source-review process. This page will be updated when the editorial process is confirmed. Product listings are not claims of hands-on testing.'],
    'affiliate-disclosure': ['Affiliate Disclosure', 'How affiliate links work', 'TechFinds may earn a commission when you purchase through qualifying affiliate links. This does not constitute a product endorsement or guarantee current price or availability. Retailer listings provide the latest purchase details.'],
    'privacy-policy': ['Privacy Policy', 'Analytics and privacy', 'TechFinds is a static website and does not operate a visitor database. If the owner configures Google Analytics 4 or Cloudflare Web Analytics, those optional services are loaded only after you opt in. Google Analytics may use cookies or similar storage after consent. When enabled, Google Analytics records page views and product, collection, search, carousel, and active affiliate-button interactions; Cloudflare provides the page and real-user performance reports it supports. TechFinds custom event values do not include search text, affiliate destination URLs, or tracking parameters. Your choice is saved in this browser so it can be remembered. Google, Cloudflare, and external retailers process data under their own privacy policies. Uptime monitoring and deployment reports are account-protected owner dashboards and are not embedded on this public site. Review the applicable provider notices and local privacy requirements before enabling analytics.'],
  };
  const [title, heading, copy] = pages[type];
  return (
    <main className="info-page shell">
      <p className="eyebrow blue">{title}</p>
      <h1>{heading}</h1>
      <p>{copy}</p>
      {type === 'editorial-methodology' && <p className="verification-label">Editorial details being verified</p>}
      {type === 'privacy-policy' && analyticsConfigured && (
        <button className="button secondary analytics-preferences-button" type="button" onClick={openAnalyticsPreferences}>
          Manage analytics preferences
        </button>
      )}
    </main>
  );
}

function NotFound() {
  return <main className="info-page shell"><p className="eyebrow blue">404</p><h1>Page not found</h1><p>The link may be outdated or the page may have moved.</p><Link className="button primary" to="/">Return home</Link></main>;
}

function setMetaTag(selector, attribute, value, attributeValue) {
  let element = document.head.querySelector(selector);
  if (!value) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, attributeValue);
    document.head.appendChild(element);
  }
  element.content = value;
}

function applyPageMetadata(metadata) {
  document.title = metadata.title;
  setMetaTag('meta[name="description"]', 'name', metadata.description, 'description');
  setMetaTag('meta[name="robots"]', 'name', metadata.robots, 'robots');
  setMetaTag('meta[property="og:type"]', 'property', 'website', 'og:type');
  setMetaTag('meta[property="og:site_name"]', 'property', 'TechFinds', 'og:site_name');
  setMetaTag('meta[property="og:title"]', 'property', metadata.title, 'og:title');
  setMetaTag('meta[property="og:description"]', 'property', metadata.description, 'og:description');
  setMetaTag('meta[property="og:url"]', 'property', metadata.canonicalUrl, 'og:url');
  setMetaTag('meta[property="og:image"]', 'property', metadata.openGraphImage, 'og:image');
  setMetaTag('meta[name="twitter:card"]', 'name', 'summary_large_image', 'twitter:card');
  setMetaTag('meta[name="twitter:title"]', 'name', metadata.title, 'twitter:title');
  setMetaTag('meta[name="twitter:description"]', 'name', metadata.description, 'twitter:description');
  setMetaTag('meta[name="twitter:image"]', 'name', metadata.openGraphImage, 'twitter:image');

  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (metadata.canonicalUrl) {
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = metadata.canonicalUrl;
  } else {
    canonical?.remove();
  }
}

function SEOHead() {
  const location = useLocation();
  const metadata = getSeoMetadata(location.pathname, location.search);
  const structuredData = getStructuredData(metadata, location.pathname);
  useEffect(() => applyPageMetadata(metadata), [location.pathname, location.search]);
  return structuredData ? (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(structuredData) }} />
  ) : null;
}

function AnalyticsConsentPanel({ onChoice, onClose, canClose, providers }) {
  const purposes = [
    providers.includes('Google Analytics 4') && 'Google Analytics 4 measures page views, product and collection engagement, searches, and active affiliate clicks',
    providers.includes('Cloudflare Web Analytics') && 'Cloudflare Web Analytics measures page use and supported performance information',
  ].filter(Boolean).join('. ');
  return (
    <aside className="analytics-consent" role="region" aria-labelledby="analytics-consent-title">
      <div>
        <h2 id="analytics-consent-title">Optional analytics</h2>
        <p>{purposes}. These services load only if you opt in; you can change your choice later in the Privacy Policy.</p>
      </div>
      <div className="analytics-consent-actions">
        <button className="button primary" type="button" onClick={() => onChoice('granted')}>Allow analytics</button>
        <button className="button secondary" type="button" onClick={() => onChoice('denied')}>Reject optional analytics</button>
        {canClose && <button className="analytics-consent-close" type="button" onClick={onClose}>Close</button>}
      </div>
    </aside>
  );
}

function AppShell() {
  const location = useLocation();
  const [analyticsConsent, setAnalyticsConsentState] = useState(getAnalyticsConsent);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [hasHydrated, setHasHydrated] = useState(false);
  const lastTrackedPage = useRef('');
  const analyticsConfigured = hasConfiguredAnalytics;
  const analyticsProviders = [
    analyticsConfig.ga4MeasurementId && 'Google Analytics 4',
    analyticsConfig.cloudflareWebAnalyticsToken && 'Cloudflare Web Analytics',
  ].filter(Boolean);
  const pageKey = `${location.pathname}${location.search}`;

  useEffect(() => setHasHydrated(true), []);
  useEffect(() => {
    if (analyticsConsent === 'granted') initializeAnalytics();
  }, [analyticsConsent]);
  useEffect(() => {
    if (analyticsConsent !== 'granted' || !analyticsConfigured || lastTrackedPage.current === pageKey) return;
    lastTrackedPage.current = pageKey;
    trackPageView();
  }, [analyticsConsent, analyticsConfigured, pageKey]);

  const openAnalyticsPreferences = useCallback(() => setPreferencesOpen(true), []);
  const chooseAnalyticsConsent = useCallback((consent) => {
    const revokeConsent = analyticsConsent === 'granted' && consent === 'denied';
    saveAnalyticsConsent(consent);
    setAnalyticsConsentState(consent);
    setPreferencesOpen(false);
    if (consent === 'granted') initializeAnalytics();
    if (revokeConsent) window.location.reload();
  }, [analyticsConsent]);
  const analyticsPreferences = useMemo(() => ({
    analyticsConsent,
    analyticsConfigured,
    openAnalyticsPreferences,
  }), [analyticsConsent, analyticsConfigured, openAnalyticsPreferences]);

  return (
    <AnalyticsPreferencesContext.Provider value={analyticsPreferences}>
      <SEOHead />
      <ScrollToTop />
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/collections" element={<CollectionsPage />} />
        <Route path="/collections/:slug" element={<CollectionDetail />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:slug" element={<ProductDetail />} />
        <Route path="/reviews" element={<ContentListing type="review" />} />
        <Route path="/reviews/:slug" element={<ArticleDetail />} />
        <Route path="/articles" element={<ContentListing type="article" />} />
        <Route path="/articles/:slug" element={<ArticleDetail />} />
        <Route path="/guides" element={<ContentListing type="guide" />} />
        <Route path="/guides/:slug" element={<ArticleDetail />} />
        <Route path="/about" element={<InfoPage type="about" />} />
        <Route path="/editorial-methodology" element={<InfoPage type="editorial-methodology" />} />
        <Route path="/affiliate-disclosure" element={<InfoPage type="affiliate-disclosure" />} />
        <Route path="/privacy-policy" element={<InfoPage type="privacy-policy" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
      {hasHydrated && analyticsConfigured && (analyticsConsent === null || preferencesOpen) && (
        <AnalyticsConsentPanel
          onChoice={chooseAnalyticsConsent}
          onClose={() => setPreferencesOpen(false)}
          canClose={analyticsConsent !== null}
          providers={analyticsProviders}
        />
      )}
    </AnalyticsPreferencesContext.Provider>
  );
}

function App({ staticPath } = {}) {
  const initialEntry = routerBasename === '/' ? staticPath : `${routerBasename}${staticPath === '/' ? '/' : staticPath || '/'}`;
  if (staticPath) {
    return <MemoryRouter basename={routerBasename} initialEntries={[initialEntry]}><AppShell /></MemoryRouter>;
  }
  return <BrowserRouter basename={routerBasename}><AppShell /></BrowserRouter>;
}

export default App;
