import assert from 'node:assert/strict';
import { usedMotorcycles } from './used_motorcycles.mjs';
import fs from 'node:fs';
import path from 'node:path';

const routes = {
  'motosiklet/index.html': ['motorcycle', 'az', 'Motosiklet və skuter'],
  'kvadrosikl/index.html': ['atv', 'az', 'Kvadrosikl və ATV'],
  'buggy/index.html': ['buggy', 'az', 'Buggy və UTV'],
  'ru/motocikly/index.html': ['motorcycle', 'ru', 'Мотоциклы и скутеры'],
  'ru/kvadrocikly/index.html': ['atv', 'ru', 'Квадроциклы и ATV'],
  'ru/buggy/index.html': ['buggy', 'ru', 'Багги и UTV'],
};

const families = {
  motorcycle: [
    ['adventure', 'Adventure', 'Эндуро', ['Adventure', 'Adventure Touring'], ['Эндуро', 'Туристический эндуро']],
    ['naked', 'Naked', 'Нейкед', ['Naked'], ['Нейкед']],
    ['sport', 'Sport', 'Спорт', ['Sport Racing', 'Classic Sport'], ['Спорт', 'Классический спорт']],
    ['cruiser', 'Cruiser', 'Круизер', ['Cruiser'], ['Круизер']],
    ['scooter', 'Skuter', 'Скутер', ['Scooter'], ['Скутер']],
    ['touring', 'Touring', 'Туристический', ['Touring'], ['Туристический']],
    ['dual', 'Dual Sport', 'Двойного назначения', ['Dual Sport'], ['Двойного назначения']],
    ['mini', 'Mini Bike', 'Мини-байк', ['Mini Bike'], ['Мини-байк']],
  ],
  atv: [
    ['utility', 'Utility', 'Утилитарные', ['Utility ATV'], ['Утилитарный ATV']],
    ['touring', 'Touring', 'Туристические', ['Touring ATV'], ['Туристический ATV']],
    ['premium', 'Premium', 'Премиальные', ['Premium ATV'], ['Премиальный ATV']],
    ['youth', 'Uşaq ATV', 'Детские', ['Youth ATV'], ['Детский ATV']],
  ],
  buggy: [
    ['sport', 'Sport', 'Спортивные', ['Sport SSV'], ['Спортивный SSV']],
    ['utility', 'Utility', 'Утилитарные', ['Utility SSV'], ['Утилитарный SSV']],
  ],
};

const copy = {
  az: {
    intro: 'Modellər və nağd qiymətlər.',
    filters: 'Model kateqoriyası',
    all: 'Hamısı',
    sort: 'Sıralama',
    options: ['Qiymət ↑', 'Qiymət ↓', 'Həcm ↑'],
    result: 'model göstərilir',
  },
  ru: {
    intro: 'Модели и цены при оплате наличными.',
    filters: 'Категории моделей',
    all: 'Все',
    sort: 'Сортировка',
    options: ['Цена ↑', 'Цена ↓', 'Объём ↑'],
    result: 'моделей в списке',
  },
};

const plain = html => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const emptyPhoto = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

function mobilePhoto(tag, dist, firstRow) {
  const src = tag.match(/\bsrc="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&');
  const filename = src?.match(/^\/models\/cards\/([\w-]+)\.webp(?:\?.*)?$/)?.[1];
  if (!filename) return tag;

  const thumbnail = `/assets/catalog/${filename}-v1.webp`;
  if (!fs.existsSync(path.join(dist, thumbnail))) return tag;
  const mobile = '(max-width:767px)';
  // High-density phones use the mobile image too. The original img remains
  // the desktop source, and the normal mobile source works without scripts.
  const deferred = firstRow ? '' :
    `<source media="${mobile} and (scripting:enabled)" srcset="${emptyPhoto}" data-catalog-src="${thumbnail}"/>`;
  return `<picture class="catalog-photo">${deferred}<source media="${mobile}" srcset="${thumbnail}"/>${tag}</picture>`;
}

function toolbar(groups, labels) {
  const chips = [['all', labels.all], ...groups].map(([value, label], index) =>
    `<button type="button" data-catalog-filter="${escape(value)}" aria-pressed="${index === 0}" aria-controls="catalog-cards">${escape(label)}</button>`
  ).join('');
  const optionKeys = ['price-asc', 'price-desc', 'engine'];
  const options = labels.options.map((label, index) => `<option value="${optionKeys[index]}">${label}</option>`).join('');
  return `<div class="catalog-toolbar" data-catalog-controls><div class="catalog-chips" role="group" aria-label="${labels.filters}">${chips}</div><select aria-label="${labels.sort}" aria-controls="catalog-cards"><option value="">${labels.sort}</option>${options}</select><span class="catalog-result" role="status" data-suffix="${labels.result}"></span></div>`;
}

export function applyMobileCatalog(html, name, dist) {
  const route = routes[name];
  if (!route) return html;
  const [kind, locale, title] = route;
  const labels = copy[locale];
  const groups = new Map();
  const assigned = new Set();
  for (const [key, az, ru, azSegments, ruSegments] of families[kind]) {
    for (const segment of locale === 'az' ? azSegments : ruSegments) {
      groups.set(segment, [key, locale === 'az' ? az : ru]);
    }
  }

  let introDetails;
  html = html.replace(/(<section class="content-hero">)(.*?)(<\/section>)/s, (_, open, content, close) => {
    const eyebrow = content.match(/<p class="eyebrow">.*?<\/p>/s)?.[0];
    const intro = content.match(/<\/h1>(<p>.*?<\/p>)$/s)?.[1];
    assert(eyebrow && intro, `${name}: catalog introduction changed`);
    introDetails = `<div class="catalog-intro-details">${eyebrow}${intro}</div>`;
    const updated = content
      .replace(/<h1>(.*?)<\/h1>/s, (_, heading) =>
        `<h1><span class="catalog-desktop-title">${heading}</span><span class="catalog-mobile-title">${title}</span></h1>`)
      .replace(intro, `<p class="catalog-mobile-strap">${labels.intro}</p><p class="catalog-wide-intro">${intro.slice(3)}`);
    const used = usedMotorcycles[locale];
    const link = kind === 'motorcycle'
      ? `<a class="used-entry" href="${used.path}">${used.name} <span aria-hidden="true">↗</span></a>` : '';
    return open + updated + link + close;
  });
  assert(introDetails, `${name}: catalog hero missing`);

  let cardCount = 0;
  html = html.replace(/(<section class="category-model-grid"[^>]*>)(.*?)(<\/section>)/s, (_, open, items, close) => {
    items = items.replace(/<article class="category-model-card">.*?<\/article>/gs, card => {
      const copyStart = card.indexOf('<div class="category-model-copy">');
      assert(copyStart >= 0, `${name}: catalog card copy missing`);
      const visual = card.slice(0, copyStart);
      const details = card.slice(copyStart);
      const segment = plain(visual.match(/<span>(.*?)<\/a>/s)?.[1] || '');
      const [group] = groups.get(segment) || [segment, segment];
      if (!groups.has(segment) && segment) groups.set(segment, [segment, segment]);
      if (group) assigned.add(group);
      const engine = plain(details.match(/<p>(.*?)<\/p>/s)?.[1] || '');
      const engineMatch = engine.match(/(\d[\d ,\u00a0]*)\s*(?:cc|см³)/u);
      const displacement = engineMatch?.[1].replace(/\D/g, '') || '';
      const engineTitle = engineMatch?.[0].trim() || engine.split(' · ')[1] || engine;
      const price = plain(details.match(/<strong>(.*?)<\/strong>/s)?.[1] || '');
      const amount = price.match(/(\d[\d, \u00a0]*)\s*AZN/)?.[1].replace(/\D/g, '') || '';
      const key = ` data-catalog-category="${escape(group)}" data-catalog-price="${amount}" data-catalog-engine="${displacement}"`;
      const firstRow = cardCount++ < 2;
      return visual.replace('<article class="category-model-card">', '<article class="category-model-card"' + key + '>')
        .replace(/<img\b[^>]*>/, tag => mobilePhoto(tag, dist, firstRow)) +
        details.replace(/(<p>.*?<\/p>)/s, (_, spec) => spec +
          `<p class="catalog-mobile-engine">${escape(engineTitle)}${engine.includes('GEN⁴') ? ' · GEN⁴' : ''}</p>`)
          .replace(/<strong>([^<]* AZN)( · [^<]+)<\/strong>/, '<strong>$1<span class="catalog-price-note">$2</span></strong>');
    });
    const used = new Map([...groups.values()].filter(([key]) => assigned.has(key)));
    return toolbar(used, labels) + open.replace('<section ', '<section id="catalog-cards" ') + items + close + introDetails;
  });
  assert(cardCount, `${name}: catalog grid missing`);
  return html.replace(/<body\b/, '<body data-mobile-catalog')
    .replace('</head>', '<link rel="stylesheet" href="/assets/mobile-catalog-v1.css"/>' +
      '<script src="/assets/catalog/filters-v1.js" defer></script></head>');
}
