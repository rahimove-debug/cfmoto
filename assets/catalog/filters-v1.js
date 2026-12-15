(() => {
  const toolbar = document.querySelector('[data-catalog-controls]');
  const grid = document.querySelector('#catalog-cards');
  if (!toolbar || !grid) return;

  const narrower = window.matchMedia('(max-width: 767px)');
  const buttons = [...toolbar.querySelectorAll('[data-catalog-filter]')];
  const sort = toolbar.querySelector('select');
  const status = toolbar.querySelector('[role="status"]');
  const summary = document.querySelector('.category-summary');
  const credit = document.querySelector('.category-credit-link');
  const intro = document.querySelector('.catalog-intro-details');
  const details = [summary, credit].filter(Boolean);
  const cards = [...grid.children].map((node, index) => ({
    node, index,
    family: node.dataset.catalogCategory,
    price: node.dataset.catalogPrice ? Number(node.dataset.catalogPrice) : null,
    engine: node.dataset.catalogEngine ? Number(node.dataset.catalogEngine) : null,
  }));

  let family = 'all';
  const compare = (key, direction) => (left, right) => {
    if (left[key] === null) return right[key] === null ? left.index - right.index : 1;
    if (right[key] === null) return -1;
    return direction * (left[key] - right[key]) || left.index - right.index;
  };
  const orders = {
    'price-asc': compare('price', 1),
    'price-desc': compare('price', -1),
    engine: compare('engine', 1),
  };

  const update = (revealResults = false) => {
    const mobile = narrower.matches;
    const ordered = [...cards];
    const aboveGrid = grid.getBoundingClientRect().top < toolbar.getBoundingClientRect().bottom - 1;
    if (mobile && orders[sort.value]) ordered.sort(orders[sort.value]);

    let visible = 0;
    for (const { node, family: category } of ordered) {
      node.hidden = mobile && family !== 'all' && family !== category;
      if (!node.hidden) visible++;
    }
    const positions = [...grid.children];
    if (ordered.some(({ node }, index) => node !== positions[index])) grid.append(...ordered.map(({ node }) => node));
    status.textContent = `${visible} ${status.dataset.suffix}`;
    if (mobile && revealResults && aboveGrid) grid.scrollIntoView({ block: 'start', behavior: 'instant' });
  };

  const resize = () => {
    // Align keyboard order with the mobile layout and restore the desktop order.
    if (narrower.matches) intro.after(...details);
    else toolbar.before(...details);
    update();
  };
  for (const button of buttons) {
    button.addEventListener('click', () => {
      family = button.dataset.catalogFilter;
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
      update(true);
    });
  }
  sort.addEventListener('change', () => update(true));
  narrower.addEventListener('change', resize);
  toolbar.dataset.ready = '';
  resize();

  const deferred = Array.from(grid.querySelectorAll('source[data-catalog-src]'),
    source => source.parentElement.querySelector('img'));
  const reveal = image => {
    const source = image.parentElement.querySelector('source[data-catalog-src]');
    source.srcset = source.dataset.catalogSrc;
  };
  if ('IntersectionObserver' in window) {
    const visiblePart = 0.25;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < visiblePart) continue;
        reveal(entry.target);
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -48px 0px', threshold: visiblePart });
    deferred.forEach(image => observer.observe(image));
  } else {
    deferred.forEach(reveal);
  }
})();
