# TechFinds analytics and monitoring setup

TechFinds remains a static React/Vite site hosted on GitHub Pages. Analytics scripts are loaded only after a visitor accepts optional analytics. No administrator dashboard, API credential, uptime secret, or private report is embedded in the public site.

## 1. Configure public provider identifiers

The site reads these optional Vite variables:

| Variable | Provider | Where to get it |
|---|---|---|
| `VITE_GA4_MEASUREMENT_ID` | Google Analytics 4 | The GA4 web data stream's Measurement ID |
| `VITE_CF_WEB_ANALYTICS_TOKEN` | Cloudflare Web Analytics | The site's token in its Cloudflare Web Analytics snippet |

These are public identifiers, not authentication credentials. Vite embeds configured values in the public JavaScript bundle. Never put passwords, service-account keys, private API keys, or OAuth secrets in these variables.

For local development, create an ignored `.env.local` file in the project root and set whichever identifiers are available. For GitHub Pages, add repository **Actions variables** with these exact names under **Settings → Secrets and variables → Actions → Variables**. The existing deploy workflow passes them to Vite at build time. Leave a variable unset to disable that provider.

The analytics consent panel is shown only when at least one provider is configured. Until a visitor opts in, neither provider's script is loaded and no analytics events are sent. The visitor can later change their choice from **Privacy Policy → Manage analytics preferences**. Consent is stored in that browser's local storage; rejecting after previously accepting reloads the page so loaded trackers stop.

## 2. Google Analytics 4

1. Sign in to [Google Analytics](https://analytics.google.com/) with the owner's account and enable two-factor authentication.
2. Create a GA4 property and a Web data stream for the deployed TechFinds hostname.
3. Copy the stream's Measurement ID into `VITE_GA4_MEASUREMENT_ID` as described above.
4. Deploy the site and accept optional analytics in the site banner.
5. Use **Realtime** and **DebugView** in the GA4 account to confirm event collection. Browser extensions, consent choices, and network restrictions can prevent events from appearing.
6. In the web stream's Enhanced Measurement settings, disable automatic page views based on browser history, outbound-click collection, and site-search collection if enabled. TechFinds sends its own SPA page views and affiliate/search events without retailer URLs or raw search phrases; this avoids duplicate page views and separate automatic events that could include those values.

GA4 automatically supplies its standard users, sessions, device, acquisition, and engagement reporting after setup. Manual SPA `page_view` events include a sanitized route without search query text; automatic page views are disabled to avoid duplicates.

### Events sent after consent

| Event | When it is sent | Parameters |
|---|---|---|
| `page_view` | Hash-routed page changes | `page_title`, sanitized `page_path`, `page_location` |
| `affiliate_click` | Click on a valid active retailer link only | `retailer` (`shopee` or `tiktok_shop`), `product_id`, `product_name`, optional `collection_id`/`collection_name`, `button_position`, `page_location` |
| `collection_view` | A collection detail route is opened | `collection_id`, `collection_name` |
| `product_view` | A product detail view or carousel product becomes active | `product_id`, `product_name`, and collection identifiers when viewed in a collection |
| `product_carousel_navigation` | Next/previous arrow, swipe, keyboard arrow, or slide indicator changes product | `product_id`, `product_name`, `collection_id`, `navigation_method` |
| `search` | A non-empty search is submitted | `search_query_length`, `search_origin`; the search text itself is not sent |

Disabled “link coming soon” buttons never produce affiliate events. Affiliate click counts measure outbound interest, not confirmed orders, revenue, or commission.

For GA4 explorations, register event-scoped custom dimensions for `retailer`, `product_id`, `product_name`, `collection_id`, `collection_name`, `button_position`, `navigation_method`, and `search_origin`. Register `search_query_length` as a custom metric if you want to report it. Custom definitions apply to future data and may take time to appear.

Suggested owner-managed report areas:

- **Traffic overview:** users, sessions, views, engagement, acquisition channels, and device category in GA4 standard reports.
- **Affiliate performance:** filter the `affiliate_click` event and break down event counts by `retailer`, `product_id`, `collection_id`, and `button_position`. Calculate click share from the actual retailer event counts.
- **Content performance:** compare `collection_view` and `product_view` by their identifiers, and review `search` volume without collecting search terms.
- **Website health:** Cloudflare Web Analytics for available real-user performance metrics, UptimeRobot for availability history, and GitHub Actions for build/deployment outcomes.

## 3. Cloudflare Web Analytics

1. Sign in to the owner's [Cloudflare dashboard](https://dash.cloudflare.com/) and enable two-factor authentication.
2. Open **Web Analytics**, choose **Add a site**, and add the deployed hostname. This works for a site hosted elsewhere; do not change DNS or move GitHub Pages hosting for this integration.
3. Copy the token from the provided JavaScript snippet into `VITE_CF_WEB_ANALYTICS_TOKEN`.
4. Deploy, accept analytics on TechFinds, and check the Web Analytics dashboard after data has had time to arrive.

The integration loads Cloudflare's official deferred beacon only after consent. Cloudflare's dashboard is the source of truth for the performance metrics it supports; targets such as LCP ≤ 2.5 seconds, INP ≤ 200 ms, and CLS ≤ 0.1 are goals, not reported measurements. GA4 supplies the SPA route-level page views; do not assume Cloudflare records each hash-route transition as a separate page view.

## 4. UptimeRobot availability monitoring

1. Create an owner-controlled account at [UptimeRobot](https://uptimerobot.com/) and enable two-factor authentication.
2. Add an HTTP(s) monitor for the deployed TechFinds homepage URL, including its `/techfinds/` base path or the owner's configured custom domain.
3. Choose an appropriate check interval, alert contacts, and notification channels in UptimeRobot.
4. Use its account-protected dashboard for uptime, response-time history where available, downtime incidents, and recovery.

Uptime monitoring is external by design. TechFinds does not claim uptime based on a browser visit and does not expose monitor credentials or status reports on the public site.

## 5. GitHub Pages deployment health

The existing `.github/workflows/deploy.yml` remains the only Pages deployment workflow. The owner can review build logs, failures, timestamps, and deployment status from the repository's **Actions** tab while signed in to GitHub. Do not publish a workflow badge or private Actions data as an administrator dashboard unless its visibility is intentionally public.

## 6. Privacy and troubleshooting

- The site defaults to no analytics until the visitor chooses **Allow analytics**. **Reject optional analytics** prevents provider scripts from loading. Choices can be changed on the Privacy Policy page.
- If an identifier is missing, that provider stays disabled and the site remains functional.
- No analytics event contains a retailer destination URL, affiliate tracking parameter, or raw search phrase. Review provider-side automatic collection settings as noted above.
- Check the browser console for a provider-load warning if a configured script is blocked. Blocking analytics must not block navigation, product browsing, carousels, or outbound retailer links.
- Review the provider privacy notices and applicable privacy/cookie requirements for the site's audience before enabling collection; get jurisdiction-specific advice where needed.
- GA4, Cloudflare, UptimeRobot, and GitHub account access is controlled by those providers. Grant access only to trusted people and protect owner accounts with two-factor authentication.

Official references: [GA4 events](https://developers.google.com/analytics/devguides/collection/ga4/events), [GA4 SPA page views](https://developers.google.com/analytics/devguides/collection/ga4/views), [Cloudflare Web Analytics setup](https://developers.cloudflare.com/web-analytics/get-started/), [UptimeRobot](https://uptimerobot.com/).
