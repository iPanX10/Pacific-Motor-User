/* Pacific Motor 3 — lightweight progressive enhancement with Motion. */
(function () {
  'use strict';

  const root = document.querySelector('#pm3-root');
  const motion = window.Motion;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!root) return;

  const optimizeImages = (scope) => {
    const images = [];
    if (scope instanceof HTMLImageElement) images.push(scope);
    if (scope.querySelectorAll) images.push(...scope.querySelectorAll('img'));

    images.forEach((image) => {
      const isHero = image.matches('.pm3-hero-bg');
      if (isHero) {
        image.loading = 'eager';
        image.fetchPriority = 'high';
      } else if (!image.hasAttribute('loading')) {
        image.loading = 'lazy';
      }
      if (!image.hasAttribute('decoding')) image.decoding = 'async';
    });
  };

  optimizeImages(root);

  if (!motion || typeof motion.animate !== 'function' || reduceMotion || !('IntersectionObserver' in window)) {
    const imageObserver = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) optimizeImages(node);
      }));
    });
    imageObserver.observe(root, { childList: true, subtree: true });
    return;
  }

  const revealSelector = [
    '.pm3-hero-content',
    '.pm3-hero-switcher',
    '.pm3-section-head',
    '.pm3-pillar-card',
    '.pm3-bike-card',
    '.pm3-service-card',
    '.pm3-stagger-card',
    '.pm3-ahass-split',
  ].join(',');
  const observed = new WeakSet();
  let staggerIndex = 0;

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      revealObserver.unobserve(entry.target);

      const delay = (staggerIndex++ % 4) * 0.055;
      const animation = motion.animate(
        entry.target,
        { opacity: [0, 1], y: [14, 0] },
        { duration: 0.48, delay, ease: 'easeOut' }
      );

      if (animation && typeof animation.then === 'function') {
        animation.then(() => {
          entry.target.style.removeProperty('opacity');
          entry.target.style.removeProperty('transform');
        });
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });

  const enhance = (scope) => {
    optimizeImages(scope);
    const nodes = [];
    if (scope.matches && scope.matches(revealSelector)) nodes.push(scope);
    if (scope.querySelectorAll) nodes.push(...scope.querySelectorAll(revealSelector));

    nodes.forEach((node) => {
      if (observed.has(node)) return;
      observed.add(node);
      node.style.opacity = '0';
      node.style.transform = 'translateY(14px)';
      revealObserver.observe(node);
    });
  };

  enhance(root);
  const mutationObserver = new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach((node) => {
      if (node.nodeType === Node.ELEMENT_NODE) enhance(node);
    }));
  });
  mutationObserver.observe(root, { childList: true, subtree: true });
})();
