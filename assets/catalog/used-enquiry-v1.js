(() => {
  const language = document.querySelector('.language-switcher a');
  function retainUnit() {
    const unit = document.getElementById(location.hash.slice(1));
    if (language) language.hash = unit?.matches('.used-unit') ? location.hash : '';
  }
  retainUnit();
  window.addEventListener('hashchange', retainUnit);
  const fields = document.querySelector('.used-controls');
  const link = fields.querySelector('a');
  const model = fields.querySelector('[data-model]');
  const budget = fields.querySelector('[data-budget]');
  // Only mirror the general enquiry. Unit-specific buttons keep their own messages.
  const targets = [...document.links].filter(a => a.href === link.href);
  const url = new URL(link.href);
  const ru = document.documentElement.lang === 'ru';
  function update() {
    budget.value = budget.value.replace(/\D/g, '');
    const message = [fields.dataset.intro];
    if (model.value.trim()) message.push((ru ? 'Модель — ' : 'Model — ') + model.value.trim() + '.');
    if (+budget.value > 0) message.push((ru ? 'Бюджет до ' : 'Maksimum büdcə — ') + Number(budget.value) + ' AZN.');
    message.push(fields.dataset.details);
    url.searchParams.set('text', message.join(' '));
    targets.forEach(a => { a.href = url.href; });
  }
  fields.querySelectorAll('label').forEach(label => { label.hidden = false; });
  fields.addEventListener('input', update);
  window.addEventListener('pageshow', update);
  update();
})();

(() => {
  const viewer = document.querySelector('.used-viewer');
  if (typeof viewer?.showModal !== 'function') return;
  const frame = viewer.querySelector('.used-frame');
  const caption = viewer.querySelector('[role="status"]');
  let images, index, start;
  function show(position) {
    index = (position + images.length) % images.length;
    const photo = images[index].querySelector('img');
    const image = new Image();
    image.src = photo.src;
    image.alt = photo.alt;
    viewer.querySelector('[data-original]').href = images[index].href;
    frame.replaceChildren(image);
    const model = images[index].closest('article').querySelector('h2').textContent;
    caption.textContent = model + ' · ' + (index + 1) + ' / ' + images.length;
  }
  for (const gallery of document.querySelectorAll('.used-photos')) {
    gallery.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      images = [...gallery.querySelectorAll('a')];
      show(images.indexOf(link));
      viewer.showModal();
    });
  }
  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.querySelectorAll('[data-turn]').forEach(button => {
    button.addEventListener('click', () => show(index + Number(button.dataset.turn)));
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  frame.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive:true });
  frame.addEventListener('touchend', e => {
    if (!start || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy))) show(index + (dx < 0 ? 1 : -1));
    start = null;
  }, { passive:true });
})();
