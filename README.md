# TechFinds

A static React and Vite technology publication and product discovery website for GitHub Pages.

## Development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

The static output, including prerendered route pages, is written to `dist/`.

## GitHub Pages

The Vite base path defaults to `/TechFinds/`, matching this repository's GitHub Pages project path. The build prerenders path-based pages so collections and product pages work when opened directly or refreshed on GitHub Pages. Existing hash URLs are redirected to their path-based equivalents. For a root user site or a different repository name, set `VITE_BASE_PATH`.

Pushes to `master` use the included GitHub Actions workflow to build and deploy `dist/`. The workflow derives the default project URL and base path from the repository owner and name. Enable GitHub Pages with **Settings → Pages → Build and deployment → GitHub Actions**. Set the Actions variable `VITE_SITE_URL` if the site uses a custom domain or a different base path. The build generates the sitemap and robots sitemap directive only when that canonical URL is configured.

## Update product data

Edit `src/data/products.js`. Add approved, product-specific retailer destinations in a product's `affiliateLinks` object, using `shopee` and/or `tiktokShop` keys. Each product always shows both retailer buttons; a missing or invalid URL produces a disabled “link coming soon” button. Valid HTTP(S) URLs on the respective retailer domains open in a new tab with sponsored, nofollow, noopener, and noreferrer attributes. Existing `lazada` data is never treated as a TikTok Shop link.

Add a local product illustration to `public/images/` and reference its filename in the product's `image` field.

## Update article data

Edit `src/data/articles.js`. Add the article fields and route through the existing reusable review, article, or guide detail template.

## Affiliate links

Never invent affiliate URLs. Add only affiliate URLs approved for the account and retailer program. Retailer links must retain the approved tracking parameters and use `sponsored nofollow noopener` link attributes.

## Analytics and monitoring

See [ANALYTICS_SETUP.md](./ANALYTICS_SETUP.md) for owner setup instructions for optional, consent-gated GA4 and Cloudflare Web Analytics, affiliate and content events, UptimeRobot, and GitHub Actions monitoring. The integrations remain disabled until public provider IDs are configured and a visitor opts in. No private dashboards or credentials are placed on the public site.

## SEO and Search Console

See [SEO_SETUP.md](./SEO_SETUP.md) for Search Console ownership verification, sitemap submission, indexing checks, the provisional keyword map, and current content-verification status. Add the public Actions variable `VITE_GOOGLE_SITE_VERIFICATION` to enable HTML-tag ownership verification. Unverified collection topics and unfinished article drafts are intentionally excluded from indexing until source material is provided.
