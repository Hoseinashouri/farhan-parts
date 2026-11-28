// Google Analytics 4 (GA4) - Inline version for <head> injection
// If using this inline method, set the ID directly below

(function() {
  var GA_ID = 'G-XXXXXXXXXX'; // ← جایگزین کنید با ID خودتان
  
  if (!GA_ID || GA_ID === 'G-XXXXXXXXXX') return;
  
  // Load gtag
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);
  
  // Init
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', GA_ID, { 
    page_title: document.title,
    page_path: window.location.pathname,
    language: 'fa'
  });
})();

// Track functions
window.gaTrack = {
  viewItem: function(id, name) {
    window.gtag && gtag('event', 'view_item', { items: [{ item_id: id, item_name: name }] });
  },
  addToCart: function(id, name, price) {
    window.gtag && gtag('event', 'add_to_cart', { items: [{ item_id: id, item_name: name, price: price }] });
  },
  removeToCart: function(id, name) {
    window.gtag && gtag('event', 'remove_from_cart', { items: [{ item_id: id, item_name: name }] });
  },
  beginCheckout: function(value) {
    window.gtag && gtag('event', 'begin_checkout', { value: value, currency: 'IRR' });
  },
  purchase: function(orderId, value, items) {
    window.gtag && gtag('event', 'purchase', { 
      transaction_id: orderId, value: value, currency: 'IRR',
      items: (items||[]).map(i => ({ item_id: i.id, item_name: i.name, price: i.price, quantity: i.qty }))
    });
  },
  search: function(query) {
    window.gtag && gtag('event', 'search', { search_term: query });
  },
  click: function(label) {
    window.gtag && gtag('event', 'click_' + label.replace(/\s/g,'_'));
  }
};
