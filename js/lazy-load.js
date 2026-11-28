/**
 * Lazy Loading Script for Farhan Parts
 * Handles image lazy loading with fade-in animation
 */
document.addEventListener('DOMContentLoaded', function() {
  const lazyImages = document.querySelectorAll('img[loading="lazy"]');
  
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          if (img.dataset.src) {
            img.src = img.dataset.src;
          }
          img.classList.add('loaded');
          observer.unobserve(img);
        }
      });
    }, {
      rootMargin: '50px 0px',
      threshold: 0.01
    });
    
    lazyImages.forEach(img => observer.observe(img));
  } else {
    // Fallback for older browsers
    lazyImages.forEach(img => {
      if (img.dataset.src) {
        img.src = img.dataset.src;
      }
      img.classList.add('loaded');
    });
  }
});

// Performance metrics
if (window.performance && window.performance.getEntriesByType) {
  window.addEventListener('load', function() {
    setTimeout(function() {
      const timing = performance.getEntriesByType('navigation')[0];
      if (timing) {
        console.log(`[Performance] Page loaded in ${Math.round(timing.loadEventEnd - timing.startTime)}ms`);
      }
    }, 0);
  });
}
