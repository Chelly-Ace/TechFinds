import { analyticsConfig, hasConfiguredAnalytics } from './analyticsConfig';

const consentStorageKey = 'techfinds.analytics-consent.v1';
let cachedConsent;
let consentRead = false;
let analyticsInitialized = false;

export function getAnalyticsConsent() {
  if (consentRead) return cachedConsent;
  consentRead = true;

  try {
    const storedConsent = window.localStorage.getItem(consentStorageKey);
    cachedConsent = storedConsent === 'granted' || storedConsent === 'denied' ? storedConsent : null;
  } catch (error) {
    cachedConsent = null;
    console.warn('TechFinds could not read the analytics preference from local storage.', error);
  }

  return cachedConsent;
}

export function saveAnalyticsConsent(consent) {
  if (consent !== 'granted' && consent !== 'denied') {
    throw new TypeError('Analytics consent must be either granted or denied.');
  }

  consentRead = true;
  cachedConsent = consent;

  try {
    window.localStorage.setItem(consentStorageKey, consent);
  } catch (error) {
    console.warn('TechFinds could not save the analytics preference. It will apply for this visit only.', error);
  }
}

function initializeGoogleAnalytics(measurementId) {
  if (document.getElementById('techfinds-ga4')) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  window.gtag('config', measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  const script = document.createElement('script');
  script.id = 'techfinds-ga4';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  script.onerror = () => console.warn('TechFinds could not load Google Analytics. The website will continue without it.');
  document.head.appendChild(script);
}

function initializeCloudflareAnalytics(token) {
  if (document.getElementById('techfinds-cloudflare-web-analytics')) return;

  const script = document.createElement('script');
  script.id = 'techfinds-cloudflare-web-analytics';
  script.defer = true;
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.dataset.cfBeacon = JSON.stringify({ token });
  script.onerror = () => console.warn('TechFinds could not load Cloudflare Web Analytics. The website will continue without it.');
  document.head.appendChild(script);
}

export function initializeAnalytics() {
  if (analyticsInitialized || !hasConfiguredAnalytics || getAnalyticsConsent() !== 'granted') return;
  analyticsInitialized = true;

  if (analyticsConfig.ga4MeasurementId) {
    try {
      initializeGoogleAnalytics(analyticsConfig.ga4MeasurementId);
    } catch (error) {
      console.warn('TechFinds could not initialize Google Analytics. The website will continue without it.', error);
    }
  }
  if (analyticsConfig.cloudflareWebAnalyticsToken) {
    try {
      initializeCloudflareAnalytics(analyticsConfig.cloudflareWebAnalyticsToken);
    } catch (error) {
      console.warn('TechFinds could not initialize Cloudflare Web Analytics. The website will continue without it.', error);
    }
  }
}

export function getAnalyticsPageContext() {
  const url = new URL(window.location.href);
  const hashPath = window.location.hash.slice(1).split('?')[0];
  const routePath = hashPath.startsWith('/') ? `#${hashPath}` : '';
  const pagePath = `${url.pathname}${routePath}`;

  return {
    page_path: pagePath,
    page_location: `${url.origin}${pagePath}`,
  };
}

export function sendAnalyticsEvent(eventName, parameters = {}) {
  if (getAnalyticsConsent() !== 'granted' || !analyticsConfig.ga4MeasurementId) return;
  initializeAnalytics();

  if (typeof window.gtag !== 'function') return;

  try {
    window.gtag('event', eventName, {
      ...parameters,
      transport_type: 'beacon',
    });
  } catch (error) {
    console.warn(`TechFinds could not send the "${eventName}" analytics event.`, error);
  }
}
