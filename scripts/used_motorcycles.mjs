// A used bike is an individual unit. Never infer its price, photos, condition
// or finance terms from the new-model catalogue.
import assert from 'node:assert/strict';

export const usedMotorcycles = {
  az: {
    path: '/ikinci-el-motosikletler/', catalog: '/motosiklet/',
    name: 'İkinci əl motosikletlər', short: 'İkinci əl',
    title: 'Bakıda ikinci əl motosikletlər | CFMOTO Azərbaycan',
    description: 'Bakıda ikinci əl motosikletlərin qiymətini, buraxılış ilini və yürüşünü müqayisə edin. Fotolara baxın və CFMOTO satış komandası ilə əlaqə saxlayın.',
    home: 'Ana səhifə', newBikes: 'Yeni motosikletlər', crumbs: 'Naviqasiya yolu',
    question: 'Hansı motosikleti axtarırsınız?', other: 'Başqa model axtarırsınız?',
    prompt: 'Modeli və ya büdcənizi qeyd edin. Satış komandamızdan qiymət, yürüş və real fotoları soruşun.',
    model: 'Marka və model', example: 'CFMOTO 450MT', budget: 'Maksimum büdcə',
    action: 'WhatsApp-da soruş', price: 'Qiyməti soruş', year: 'Buraxılış ili', km: 'Yürüş',
    color: 'Rəng', gallery: 'Fotolar', contact: 'Satış mərkəzi',
    address: 'Babək prospekti 188, Bakı', hours: 'Hər gün 10:00–19:00',
    request: 'Salam! İkinci əl motosiklet axtarıram.',
    details: 'Mövcud variantların qiymətini, buraxılış ilini, yürüşünü və real fotolarını göndərə bilərsiniz?',
    enquiry: name => `Salam! İkinci əl ${name} ilə maraqlanıram. Hələ satışdadır? Motosikletə nə vaxt baxa bilərəm?`,
    count: n => `${n} motosiklet`, previous: 'Əvvəlki foto', next: 'Növbəti foto', close: 'Bağla',
  },
  ru: {
    path: '/ru/motocikly-s-probegom/', catalog: '/ru/motocikly/',
    name: 'Мотоциклы с пробегом', short: 'С пробегом',
    title: 'Мотоциклы с пробегом в Баку | CFMOTO Азербайджан',
    description: 'Сравните мотоциклы с пробегом в Баку по цене, году выпуска и пробегу. Посмотрите фотографии и договоритесь об осмотре с отделом продаж CFMOTO.',
    home: 'Главная', newBikes: 'Новые мотоциклы', crumbs: 'Навигация',
    question: 'Какой мотоцикл вы ищете?', other: 'Ищете другую модель?',
    prompt: 'Укажите модель или бюджет. Спросите у отдела продаж о цене, пробеге и фотографиях мотоцикла.',
    model: 'Марка и модель', example: 'CFMOTO 450MT', budget: 'Бюджет до',
    action: 'Спросить в WhatsApp', price: 'Узнать цену', year: 'Год выпуска', km: 'Пробег',
    color: 'Цвет', gallery: 'Фото', contact: 'Отдел продаж',
    address: 'Проспект Бабека, 188, Баку', hours: 'Ежедневно 10:00–19:00',
    request: 'Здравствуйте! Ищу мотоцикл с пробегом.',
    details: 'Можете прислать цены, год выпуска, пробег и фотографии доступных мотоциклов?',
    enquiry: name => `Здравствуйте! Меня интересует ${name} с пробегом. Мотоцикл ещё в продаже? Когда можно его посмотреть?`,
    count: n => `${n} ${({ one:'мотоцикл', few:'мотоцикла' })[new Intl.PluralRules('ru').select(n)] || 'мотоциклов'}`,
    previous: 'Предыдущее фото', next: 'Следующее фото', close: 'Закрыть',
  },
};

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const directoryLabel = model => escape(model.replace(/^CFMOTO /, ''))
  .replace(/ (Advanced|Touring)$/, '<span> $1</span>');
const number = value => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const contact = 'data-contact-area="sales" target="_blank" rel="noreferrer"';

// Serialize only presentation fields. Use the same records as the full
// listing page, so a sold bike also disappears from both homepages.
function usedSection(react, copy, cards) {
  const { jsx, jsxs } = react;
  const arrow = jsx('span', { 'aria-hidden':'true', children:'↗' });
  return jsxs('section', { className:'home-used', id:'ikinci-el', 'aria-labelledby':'used-title', children:[
    jsxs('div', { className:'home-used-head', children:[
      jsx('h2', { id:'used-title', children:copy.name }),
      jsxs('a', { className:'used-entry', href:copy.path, children:[copy.all, arrow] }),
    ]}),
    jsx('div', { className:'home-used-grid', children:cards.map(card =>
      jsxs('a', { className:'home-used-bike', href:copy.path + '#' + card.slug, children:[
        jsx('img', { src:card.src, width:card.width, height:card.height, alt:'', loading:'lazy', decoding:'async', fetchPriority:'low' }),
        jsxs('div', { className:'home-used-copy', children:[
          jsx('h3', { children:card.title }),
          (card.year || card.distance) && jsxs('span', { className:'home-used-spec', children:[
            card.year && jsx('span', { children:card.year }),
            card.distance && jsx('span', { children:card.distance }),
          ]}),
          jsx('strong', { children:card.price }),
          card.warranty && jsx('span', { className:'home-used-spec', children:card.warranty }),
        ]}),
      ]}, card.slug)
    )}),
  ]});
}

export function usedHome(locale, units, readSize) {
  const t = usedMotorcycles[locale];
  const ru = locale === 'ru';
  const copy = { name:t.name, path:t.path, all:ru ? 'Все объявления' : 'Bütün elanlar' };
  const cards = units.filter(b => b.photos?.length).slice(0, 4).map(b => {
    const src = b.cardPhoto || b.photos[0];
    const [width, height] = readSize(src);
    const distance = b.km == null ? '' : number(b.km) + (ru ? ' км' : ' km');
    return { slug:b.slug, title:b.model.replace(/^CFMOTO /, ''), src, width, height,
      year:b.year, distance, price:b.price ? number(b.price) + ' AZN' : t.price, warranty:b.warranty?.[locale] };
  });
  return cards.length ? '(' + usedSection.toString() + ')(c,' + JSON.stringify(copy) + ',' + JSON.stringify(cards) + ')' : '';
}

function listing(bike, i, locale, whatsapp, url) {
  const t = usedMotorcycles[locale];
  const { slug, model, color, year, km, price, photos = [], notes, warranty } = bike;
  assert(typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && typeof model === 'string' && model.trim(), 'Invalid used motorcycle');
  assert(year == null || (Number.isInteger(year) && year > 1900 && year <= new Date().getFullYear() + 1), slug);
  assert(km == null || (Number.isInteger(km) && km >= 0), slug);
  assert(price == null || (Number.isInteger(price) && price > 0), slug);
  assert(!notes || (notes.az && notes.ru), 'Used-bike notes need both languages');
  assert(!warranty || ['az', 'ru'].every(lang => typeof warranty[lang] === 'string' && warranty[lang].trim()),
    'Used-bike warranty needs both languages');
  assert(Array.isArray(photos) && photos.every(p => /^\/gallery\/used\/[\w-]+\.(webp|jpg|jpeg|png)$/.test(p)), slug);
  const paint = typeof color === 'string' ? color : color?.[locale];
  assert(!color || (typeof paint === 'string' && paint.trim()), slug + ' color');
  const distance = km == null ? null : number(km) + (locale === 'az' ? ' km' : ' км');
  const info = [[t.year, year], [t.km, distance], [t.color, paint]];
  const specs = info.filter(([, v]) => v != null).map(([k, v]) =>
    `<div><dt>${k}</dt><dd>${escape(v)}</dd></div>`).join('');
  const originals = bike.originals || photos;
  assert(originals.length === photos.length && originals.every(p => /^\/gallery\/used\/[\w-]+\.(webp|jpg|jpeg|png)$/.test(p)), slug);
  const gallery = photos.map((src, k) =>
    `<a href="${originals[k]}" target="_blank" rel="noreferrer"><img src="${src}" alt="${escape(model)} · ${k + 1}" loading="${i || k ? 'lazy' : 'eager'}" decoding="async"/></a>`).join('');
  const attributes = [year, distance, price && number(price) + ' AZN'].filter(Boolean).join(', ');
  const name = attributes ? `${model} (${attributes})` : model;
  const message = t.enquiry(name) + '\n' + url + '#' + slug;
  const cta = price ? t.action : t.price + ' · WhatsApp';
  return `<article id="${slug}" class="used-unit${gallery ? ' with-photos' : ''}">
    ${gallery ? `<div class="used-photos" role="group" aria-label="${t.gallery}">${gallery}</div>` : ''}
    <div class="used-copy"><span class="used-key">${t.short}${warranty ? ' · ' + escape(warranty[locale]) : ''}</span><h2>${escape(model)}</h2>
      ${specs ? `<dl>${specs}</dl>` : ''}${notes ? `<p>${escape(notes[locale])}</p>` : ''}
    </div>
    <div class="used-offer">${price ? `<strong>${number(price)} AZN</strong>` : ''}
      <a class="used-button" ${contact} href="${whatsapp(message)}" aria-label="${cta} · ${escape(name)}">${cta} <span aria-hidden="true">↗</span></a>
    </div></article>`;
}

export function usedPage(template, locale, bikes, origin, phone, whatsapp) {
  const t = usedMotorcycles[locale];
  const url = origin + t.path;
  const home = locale === 'az' ? '/' : '/ru/';
  const hero = '/gallery/675sr-r-3.webp';
  assert.equal(new Set(bikes.map(b => b.slug)).size, bikes.length, 'Duplicate used unit');
  const viewer = `<dialog class="used-viewer" aria-label="${t.gallery}">
    <div><span role="status"></span><a data-original target="_blank" rel="noreferrer">${locale === 'az' ? 'Orijinal' : 'Оригинал'} ↗</a><button type="button" data-close aria-label="${t.close}" autofocus>×</button></div>
    <div class="used-frame"></div>
    <div><button type="button" data-turn="-1" aria-label="${t.previous}">←</button>
    <button type="button" data-turn="1" aria-label="${t.next}">→</button></div>
  </dialog>`;
  const items = bikes.map((bike, i) => listing(bike, i, locale, whatsapp, url)).join('');
  const schema = {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: t.title,
    url, description: t.description, inLanguage: locale,
    breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.home, item: origin + home },
      { '@type': 'ListItem', position: 2, name: t.name, item: url },
    ] },
  };
  if (bikes.length) schema.mainEntity = { '@type': 'ItemList', itemListElement: bikes.map((b, i) => ({
    '@type': 'ListItem', position: i + 1, name: b.model, url: url + '#' + b.slug,
    image: b.photos?.[0] && origin + b.photos[0],
  })) };
  const main = `<main class="used-page${items ? ' has-inventory' : ''}">
    <section class="used-hero">
      <img src="${hero}" alt="" fetchpriority="high"/>
      <div><nav class="breadcrumbs" aria-label="${t.crumbs}"><a href="${home}">${t.home}</a><span aria-hidden="true">›</span><span>${t.short}</span></nav>
      <h1>${t.name}</h1>
      <a class="used-catalog" href="${t.catalog}">${t.newBikes} <span aria-hidden="true">↗</span></a></div>
    </section>
    <div class="used-wrap">
      ${items ? `<div class="used-directory"><strong>${t.count(bikes.length)}</strong><nav aria-label="${t.name}">${bikes.map(bike =>
        `<a href="#${bike.slug}" aria-label="${escape(bike.model.replace(/^CFMOTO /, ''))}">${directoryLabel(bike.model)}</a>`).join('')}</nav></div>${items}${viewer}` : ''}
      <section class="used-request">
        <div><h2>${items ? t.other : t.question}</h2><p>${t.prompt}</p></div>
        <div class="used-controls" data-intro="${t.request}" data-details="${t.details}">
          <label hidden>${t.model}<input type="text" maxlength="65" placeholder="${t.example}" autocomplete="off" data-model/></label>
          <label hidden>${t.budget}<span><input type="text" maxlength="7" inputmode="numeric" autocomplete="off" data-budget/><b>AZN</b></span></label>
          <a href="${whatsapp(t.request + ' ' + t.details)}" ${contact} class="used-button">${t.action} <span aria-hidden="true">↗</span></a>
        </div>
      </section>
      <section class="used-contact"><h2>${t.contact}</h2><a href="${phone}" data-contact-area="sales">+994 12 570 97 66</a>
        <a href="https://maps.app.goo.gl/onFPjWTaXRN92rDfA" ${contact}>${t.address} <span aria-hidden="true">↗</span></a><span>${t.hours}</span></section>
    </div>
  </main>`;
  // Keep the existing localized shell, navigation and analytics. Replace the
  // entire catalogue content and schema rather than copying new-bike offers.
  const html = template.replace(/(<a class="nav-cta" href=")https:\/\/wa\.me\/994512332484[^"]*"/,
    (_, start) => start + whatsapp(t.request + ' ' + t.details) + '"').replace(/<main>.*?<\/main>/s, () => main)
    .replace(/<title>[^<]*<\/title>/, `<title>${t.title}</title>`)
    .replace(/(<meta (?:name|property)="((?:(?:og|twitter):)?description|(?:og|twitter):(?:title|image|image:alt)|og:url)" content=")[^"]*"/g,
      (_, open, key) => open + (key.endsWith('description') ? t.description : key.endsWith('title') ? t.title :
        key.endsWith('image') ? origin + hero : key.endsWith('alt') ? t.name : url) + '"')
    .replace(/<script type="application\/ld\+json">.*?<\/script>/s,
      () => `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`)
    .replace('/assets/category.css', '/assets/used-motorcycles-v1.css?v=2')
    .replace('</head>', '<script defer src="/assets/catalog/used-enquiry-v1.js?v=2"></script></head>');
  assert(html.includes('class="used-page') && html.includes('/assets/used-motorcycles-v1.css') && html.includes('"CollectionPage"'));
  return html;
}
