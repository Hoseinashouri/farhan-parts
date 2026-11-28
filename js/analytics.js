// Google Analytics 4 (GA4) Configuration
// Replace 'G-XXXXXXXXXX' with your actual Measurement ID from https://analytics.google.com/

const GA_MEASUREMENT_ID = 'G-XXXXXXXXXX'; // ← جایگزین کنید با ID خودتان

function initGA() {
  if (!GA_MEASUREMENT_ID || GA_MEASUREMENT_ID === 'G-XXXXXXXXXX') {
    console.log('[Analytics] GA not configured — replace GA_MEASUREMENT_ID in js/analytics.js');
    return;
  }
  
  // Load gtag.js
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(s);
  
  // Initialize
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', GA_MEASUREMENT_ID, {
    page_title: document.title,
    page_path: window.location.pathname,
    language: 'fa',
    country: 'ir'
  });
}

// Track events
function trackEvent(eventName, params = {}) {
  if (!window.gtag) return;
  gtag('event', eventName, {
    ...params,
    event_category: 'FarhanParts',
    event_label: eventName
  });
}

// Predefined events
const gaTrack = {
  productView: (productId, productName) => {
    trackEvent('view_item', {
      items: [{ item_id: productId, item_name: productName }]
    });
  },
  addToCart: (productId, productName, price) => {
    trackEvent('add_to_cart', {
      items: [{ item_id: productId, item_name: productName, price }]
    });
  },
  removeToCart: (productId, productName) => {
    trackEvent('remove_from_cart', {
      items: [{ item_id: productId, item_name: productName }]
    });
  },
  beginCheckout: (total) => {
    trackEvent('begin_checkout', { value: total, currency: 'IRR' });
  },
  purchase: (orderId, total, items) => {
    trackEvent('purchase', {
      transaction_id: orderId,
      value: total,
      currency: 'IRR',
      items: items?.map(i => ({
        item_id: i.product_id,
        item_name: i.name,
        price: i.price,
        quantity: i.quantity
      })) || []
    });
  },
  search: (query, resultsCount) => {
    trackEvent('search', { search_term: query, total_results: resultsCount });
  },
  filterCategory: (category) => {
    trackEvent('filter', { category });
  },
  contactClick: (type) => {
    trackEvent('contact_click', { method: type });
  }
};

// Auto-track page views (already handled by gtag config)
document.addEventListener('DOMContentLoaded', initGA);
