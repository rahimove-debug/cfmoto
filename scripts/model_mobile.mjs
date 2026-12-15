import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { componentModule, descendants, render, updateRscElements } from './sales_render.mjs';
import { mediaAt } from './site_media.mjs';

const element = (tag, props) => ['$', tag, null, props];
const toTree = node => Array.isArray(node) && node[0] === '$'
  ? { tag: node[1], props: { ...node[3], children: toTree(node[3].children) } }
  : Array.isArray(node) ? node.map(toTree) : node;
const hasClass = (node, name) => (node.props.className || '').split(' ').includes(name);

function startingPayment(financeFile, props, ru) {
  // Render the actual calculator's bank state to discover its limits and quote.
  const bank = componentModule(financeFile, {}, ['bank']).default(props);
  const deposit = descendants(bank, node => node.tag === 'input' && node.props.type === 'range')[0].props.min;
  const options = descendants(bank, node => hasClass(node, 'month-options'))[0].props.children;
  const term = Math.max(...options.map(node => Number(node.props.children[0])));
  const estimate = componentModule(financeFile, {}, ['bank', term, deposit, 0]).default(props);
  const result = descendants(estimate, node => hasClass(node, 'model-calc-result'))[0];
  const amount = descendants(result, node => node.tag === 'strong')[0].props.children[0];
  assert(term > 0 && deposit >= 0 && /^[\d,.]+$/.test(amount), `Invalid model bank estimate for ${props.model}`);

  return element('a', {
    className: 'model-starting-payment', href: '#odenis', 'data-model-bank-quote': '',
    'data-bank-months': term, 'data-bank-down': deposit,
    children: [
      element('strong', { children: ru ? `От ${amount} AZN в месяц` : `Ayda ${amount} AZN-dən` }),
      element('span', { className: 'model-payment-terms', children: ru
        ? `Банковский кредит · ${term} мес. · ${deposit}% взнос`
        : `Bank krediti · ${term} ay · ${deposit}% ilkin ödəniş` }),
      element('span', { className: 'model-payment-link', children: [
        ru ? 'Рассчитать платёж' : 'Ödənişi hesabla', ' ', element('span', { 'aria-hidden': 'true', children: '↘' }),
      ] }),
    ],
  });
}

function offerButton(props, ru) {
  return element('a', { href: props.href, target: props.target, rel: props.rel,
    'data-contact-area': props['data-contact-area'], children: ru ? 'Получить предложение' : 'Təklif al' });
}

function accessoryButton(slug, ru) {
  const route = ru ? '/ru/konfigurator-aksessuarov/' : '/aksesuar-konfiquratoru/';
  return element('a', { href: `${route}?model=${slug}&bike=0&lock=1`, children: ru ? 'Аксессуары' : 'Aksesuar seç' });
}

const isAccessory = href => /konfiquratoru\/|konfigurator-aksessuarov\//.test(href || '');

export function deferredFeaturePhoto(props, width) {
  // Keep the normal resource available on desktop and when scripting is off.
  // On mobile a transparent candidate buys time until the feature is nearby.
  const placeholder = 'data:image/gif;base64,R0lGODlhCAAIAIEAAAAAAAAAAAAAAAAAACH5BAEAAAAALAAAAAAIAAgAAAgPAAEIHEiwoMGDCBMqTBgQADs=';
  return {
    srcSet: `${placeholder} 8w, ${props.srcSet || `${props.src} ${width}w`}`,
    sizes: `(max-width:767px) and (scripting:enabled) 1px, ${width}px`,
    'data-model-feature-sizes': props.sizes || `${width}px`,
  };
}

export function deferStaticFeaturePhotos(html, dist) {
  const sizeOf = mediaAt(dist);
  return html.replace(/(<div class="model-feature-image">\s*)<img\b[^>]*>/g, (match, opening) => {
    const src = match.match(/\bsrc="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&');
    if (!src || !match.includes('loading="lazy"')) return match;
    const [width] = sizeOf(src);
    const img = match.slice(opening.length);
    const attrs = Object.entries(deferredFeaturePhoto({ src }, width))
      .map(([key, value]) => ` ${key.toLowerCase()}="${value.replaceAll('&', '&amp;')}"`).join('');
    return opening + img.replace(/\/?\s*>$/, end => attrs + end);
  });
}

export function addMobileModelHero(html, locale, slug, financeFile, props) {
  const ru = locale === 'ru';
  const payment = startingPayment(financeFile, props, ru);
  let hero, bar;
  html = updateRscElements(html, ([, tag, , node]) => {
    if (tag === 'section' && node.className === 'product-hero') {
      hero = true;
      const copy = node.children.find(child => child?.[3]?.className === 'product-copy');
      const campaign = copy[3].children.find(child => child?.[3]?.className?.includes('sr-november-offer'));
      if (campaign) {
        node.children.push(element('div', { className: 'product-price model-mobile-price',
          children: campaign[3].children.slice(0, 3) }));
      }
      node.children.push(payment);
    }
    if (tag === 'div' && node.className === 'model-mobile-cta') {
      bar = true;
      if (!node.children.some(child => isAccessory(child?.[3]?.href))) {
        node.children.unshift(accessoryButton(slug, ru));
      }
    }
  });
  assert(hero && bar, `Missing mobile model layout for ${locale}/${slug}`);
  return html;
}

export function addStandaloneMobileModelHero(html, locale, slug, financeFile, props) {
  const ru = locale === 'ru';
  const hero = /<section class="product-hero" id="icmal">.*?<\/section>/s;
  const bar = /<div class="model-mobile-cta[^"]*">.*?<\/div>/s;
  assert(hero.test(html) && bar.test(html), `Missing standalone model layout for ${locale}/${slug}`);
  const price = Number(html.match(/\bdata-(?:500sr|ez4)-finance\b[^>]*\bdata-price="(\d+)"/)?.[1]);
  assert(price > 0, `Missing calculator price for ${locale}/${slug}`);

  let enquiry;
  html = html.replace(hero, section => {
    // Keep the exact approved enquiry URL and attribution from the hero link.
    enquiry = section.match(/<a\b[^>]*\bhref="https:\/\/wa\.me\/[^>]*>/)?.[0];
    assert(enquiry, `Missing model enquiry for ${locale}/${slug}`);
    return section.replace('</section>', render(toTree(startingPayment(financeFile, { ...props, price }, ru))) + '</section>');
  });
  return html.replace(bar, panel => {
    const accessories = /href="([^"]+)"/g;
    const addition = [...panel.matchAll(accessories)].some(match => isAccessory(match[1]))
      ? '' : render(toTree(accessoryButton(slug, ru)));
    const attribute = name => enquiry.match(new RegExp(`\\s${name}="([^"]+)"`))?.[1];
    const offer = offerButton({ href: attribute('href').replaceAll('&amp;', '&'), target: attribute('target'),
      rel: attribute('rel'), 'data-contact-area': attribute('data-contact-area') }, ru);
    return panel.replace('</div>', addition + render(toTree(offer)) + '</div>');
  });
}

export function bundleModelStyles(html, assets) {
  return html.replace(/<head\b[^>]*>.*?<\/head>/s, head => {
    // Keep Vinext's base CSS link so the browser can reuse it during hydration.
    // The add-ons use the same asset directory and are applied in source order.
    const links = [...head.matchAll(/<link rel="stylesheet" href="\/assets\/((?!index-Cfmoto)[\w.-]+\.css)(?:\?[^"]+)?"\s*\/?>/g)];
    assert(links.some(link => link[1] === 'mobile-model-hero-v1.css'), 'Missing mobile model stylesheet');
    const css = links.map(([, file]) => {
      const source = fs.readFileSync(path.join(assets, file), 'utf8').replace(/^\uFEFF/, '');
      assert(!/@(?:charset|import)\b/i.test(source), `Cannot safely bundle ${file}`);
      return source.replace(/\/\*(?!!)[\s\S]*?\*\//g, '').trim();
    }).join('\n')
      .split(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g)
      .map((part, index) => index % 2 ? part : part.replace(/\s+/g, ' ')
        .replace(/\s*([{},;])\s*/g, '$1').replace(/:\s+/g, ':').replaceAll(';}', '}'))
      .join('');
    const revision = createHash('sha256').update(css).digest('hex').slice(0, 12);
    const bundle = `model-addons-${revision}.css`;
    const output = path.join(assets, bundle);
    if (!fs.existsSync(output)) fs.writeFileSync(output, css);

    head = head.replace(links[0][0], `<link rel="stylesheet" href="/assets/${bundle}" data-cfmoto-bundles="language-v3"/>`);
    for (const [link] of links.slice(1)) head = head.replace(link, '');
    return head;
  });
}
