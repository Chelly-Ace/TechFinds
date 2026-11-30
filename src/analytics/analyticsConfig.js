const ga4MeasurementId = (import.meta.env.VITE_GA4_MEASUREMENT_ID || '').trim();
const cloudflareWebAnalyticsToken = (import.meta.env.VITE_CF_WEB_ANALYTICS_TOKEN || '').trim();

export const analyticsConfig = {
  ga4MeasurementId,
  cloudflareWebAnalyticsToken,
};

export const hasConfiguredAnalytics = Boolean(ga4MeasurementId || cloudflareWebAnalyticsToken);
