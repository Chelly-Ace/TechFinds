# TechFinds SEO, Search Console, and content plan

TechFinds is a static React/Vite site intended for GitHub Pages. The build prerenders each known route into its own `index.html`, uses the repository-name project path by default, and creates `sitemap.xml` and `robots.txt` when the canonical site URL is available.

## Deployment URL and Search Console

The GitHub Actions workflow derives the default project URL from the repository owner and name as `https://OWNER.github.io/TechFinds/`. Before the first deployment, enable GitHub Pages under **Settings → Pages → Build and deployment → GitHub Actions**. If the site uses a custom domain or a different repository path, set the Actions variable `VITE_SITE_URL` to the full deployed base URL, including its path when applicable, for example `https://www.example.com/` or `https://OWNER.github.io/TechFinds/`. The value is public and is used to generate canonical URLs, the sitemap, and the robots sitemap directive.

To connect Google Search Console:

1. Deploy the site so its final URL is available.
2. Add a **URL-prefix property** in Search Console using the exact deployed base URL.
3. Verify ownership with the HTML meta-tag method. Set the supplied token as the Actions variable `VITE_GOOGLE_SITE_VERIFICATION`; the build adds it to each generated page. Do not commit credentials or verification files containing private values.
4. Open `https://YOUR-SITE/sitemap.xml` and submit that URL under **Sitemaps**.
5. Use **URL Inspection** to test the homepage and representative collection and product routes. Check the rendered HTML and indexing status after deployment.
6. Review **Page indexing** for exclusions and errors. Pages marked `noindex` are intentionally omitted from the sitemap.
7. Use **Performance → Search results** to review impressions, clicks, queries, pages, countries, and devices over an appropriate date range. Sitemap submission does not guarantee crawling or indexing.

Search Console reports how the site appears in Google Search; GA4 reports activity after a visitor reaches the site. Analytics is optional and consent-gated. Search Console verification and sitemap generation do not require enabling GA4.

## Provisional keyword map

This map uses only current product and collection labels. It is a planning aid, not a ranking promise. Topics with mismatched products stay `noindex` and out of the sitemap until the owner supplies corrections and sources.

| Page/topic | Search intent | Keyword theme | Status / internal links |
|---|---|---|---|
| Homepage | Commercial discovery | technology and gadget recommendations | Link to verified collections and product catalog |
| Smart-home collection | Commercial investigation | smart home displays and speakers | Current Nest Hub and HomePod Mini records; link to their product pages |
| Workspace collection | Commercial investigation | workspace gadgets, monitors, keyboards, and office chairs | Current monitor, keyboard, and chair records; link only to related products |
| Student laptops | Commercial investigation | laptops for university students; laptops for students in the Philippines | No laptop is listed in the collection; do not index or target until corrected |
| Cameras and drones | Commercial investigation | beginner cameras; beginner drones | No matching camera or drone product is listed; do not index or target until corrected |
| iPhone features | Informational | iPhone features and compatible accessories | No iPhone product or feature content is present; do not index or target until corrected |
| Hard drives | Commercial investigation | external hard drives and storage | No storage product is listed; do not index or target until corrected |
| Budget smartphones | Commercial investigation | budget smartphones in the Philippines | No smartphone is listed; do not index or target until corrected |
| Compact keyboards | Commercial investigation | compact mechanical keyboards | One generic keyboard record is mixed with a monitor; verify product count and brand before indexing |
| Existing guide/review entries | Informational / commercial investigation | topics named in article titles | Current detail copy is demonstration text; pages remain `noindex` until substantive, sourced content is ready |

## Recommended content roadmap

These are research briefs, not pages to publish as-is. Validate product details against current manufacturer documentation and reliable local sources before drafting. Keep articles `noindex` until they contain completed, useful content.

| Priority and intent | Topic and related terms | Proposed title and slug | Suggested outline | Internal links and visitor value |
|---|---|---|---|---|
| 1 — Comparison | Smart display vs. smart speaker; smart-home display; home speaker | **Smart Display vs. Smart Speaker: Which Fits Your Home?** `/guides/smart-display-vs-smart-speaker/` | What distinguishes the categories; screen, audio, and control trade-offs; compatibility and ecosystem considerations; privacy and regional feature availability; how to choose for a real household need | Link to the Smart Home collection, Nest Hub, and HomePod Mini. Help readers decide which form factor fits without declaring an unsupported winner. Verify current model features, support status, and Philippines availability first. |
| 2 — Informational / commercial investigation | Monitor for work or study; display size and resolution; monitor connectivity | **How to Choose a Monitor for Work and Study** `/guides/how-to-choose-a-monitor-for-work-and-study/` | Match display to tasks; size and resolution; ports and device compatibility; desk ergonomics; trade-offs and a pre-purchase checklist | Link to the Workspace collection and Studio Display product page. Explain selection criteria rather than presenting one product as suitable for everyone. Source all model-specific specifications and clarify that TechFinds has not tested products. |
| 3 — Product discovery | Workspace essentials; home-office setup; monitor, seating, and input devices | **Workspace Essentials for Focused Work and Study** `/guides/workspace-essentials-for-work-and-study/` | Start with work needs and desk constraints; consider display, seating, and input devices separately; prioritize fit and compatibility; practical setup checklist; related product alternatives | Link to the Workspace collection and only verified product pages. Resolve the generic keyboard brand/specifications before making it a recommendation. Avoid implying ergonomic or productivity outcomes that are not supported. |

Use Philippine-specific terms only where the page genuinely addresses local considerations, such as verified warranty coverage, compatibility, service, or retailer availability. Do not insert “Philippines” into every title or claim local stock, prices, or support without current evidence.

Do not add peso budgets, Philippine stock claims, retailer availability claims, rankings, test results, or product specifications without reliable evidence. Map one primary intent to each completed page and use descriptive internal links to genuinely related products and guides.

## Editorial and verification status

Several collection labels currently do not match their listed products. Those routes remain available to preserve links, but show a verification notice, carry `noindex,follow`, and are omitted from the sitemap. The generic article details and placeholder brand record are also kept out of search indexes until verified material is available.

TechFinds does not claim hands-on testing. The methodology page remains a notice until the owner confirms the actual recommendation criteria and author information. Do not add author credentials, publication dates, ratings, prices, availability, or product structured data unless those details are verified.

## Build and route behavior

- `npm run build` creates prerendered route pages and a `404.html` fallback for GitHub Pages.
- Canonicals and sitemap entries use `VITE_SITE_URL`; local builds without that value intentionally omit absolute canonical URLs and the sitemap rather than publishing a placeholder hostname.
- The sitemap includes only indexable routes. Search results, unverified collection topics, unfinished editorial pages, and the not-found page are excluded.
- Existing hash URLs are redirected client-side to their equivalent path-based URLs after deployment.
