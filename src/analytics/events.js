import { getAnalyticsPageContext, sendAnalyticsEvent } from './analytics';

export const analyticsEventNames = {
  pageView: 'page_view',
  affiliateClick: 'affiliate_click',
  productView: 'product_view',
  collectionView: 'collection_view',
  carouselNavigation: 'product_carousel_navigation',
  search: 'search',
};

function getCollectionParameters(collection) {
  return collection ? {
    collection_id: collection.slug,
    collection_name: collection.title,
  } : {};
}

export function trackPageView() {
  sendAnalyticsEvent(analyticsEventNames.pageView, {
    page_title: document.title,
    ...getAnalyticsPageContext(),
  });
}

export function trackAffiliateClick({ retailer, product, collection, buttonPosition }) {
  sendAnalyticsEvent(analyticsEventNames.affiliateClick, {
    retailer: retailer === 'tiktokShop' ? 'tiktok_shop' : 'shopee',
    product_id: product.slug,
    product_name: product.name,
    ...getCollectionParameters(collection),
    button_position: buttonPosition,
    page_location: getAnalyticsPageContext().page_location,
  });
}

export function trackProductView({ product, collection }) {
  sendAnalyticsEvent(analyticsEventNames.productView, {
    product_id: product.slug,
    product_name: product.name,
    ...getCollectionParameters(collection),
  });
}

export function trackCollectionView(collection) {
  sendAnalyticsEvent(analyticsEventNames.collectionView, {
    collection_id: collection.slug,
    collection_name: collection.title,
  });
}

export function trackCarouselNavigation({ product, collection, navigationMethod }) {
  sendAnalyticsEvent(analyticsEventNames.carouselNavigation, {
    product_id: product.slug,
    product_name: product.name,
    collection_id: collection.slug,
    navigation_method: navigationMethod,
  });
}

export function trackSearch(query, searchOrigin) {
  const searchLength = query.trim().length;
  if (!searchLength) return;

  sendAnalyticsEvent(analyticsEventNames.search, {
    search_query_length: searchLength,
    search_origin: searchOrigin,
  });
}
