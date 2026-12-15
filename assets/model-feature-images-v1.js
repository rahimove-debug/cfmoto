(() => {
  const selector = 'img[data-model-feature-sizes]';
  const reveal = image => {
    image.sizes = image.dataset.modelFeatureSizes;
    image.removeAttribute('data-model-feature-sizes');
  };
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      reveal(target);
      observer.unobserve(target);
    }
  }, { rootMargin: '240px 0px' }) : null;
  const watch = root => {
    const add = image => observer ? observer.observe(image) : reveal(image);
    if (root.matches?.(selector)) add(root);
    root.querySelectorAll?.(selector).forEach(add);
  };
  watch(document);
  new MutationObserver(records => {
    for (const record of records) record.addedNodes.forEach(watch);
  }).observe(document.body, { childList: true, subtree: true });
})();
